/**
 * 화성교통안전체험교육센터 위험예측훈련 — 관리자 통합 포털 컨트롤러 (AdminApp)
 */
(function () {
  'use strict';

  var Sync = window.HazardSync;
  var Scene = window.SceneEngine;
  var cfg = Sync.getConfig();

  var state = {
    records: [],
    bank: Sync.getEffectiveQuestionBank(),
    settings: Sync.getEffectiveSettings(),
    edVehicle: 'bus',
    edQIdx: 0,
    edHotspotIdx: 0,
    studentPairRows: [],
    livePollTimer: null,
    livePollActive: false,
    brief: {
      vehicleId: 'bus',
      phaseForm: 'pre', // 'pre' (Form A 강의용) | 'post' (Form B 사후 동형)
      selectedKey: 'ex_0', // 'ex_0', 'ex_1' 또는 'q_0'..'q_9'
      playing: true,
      elapsedSec: 0,
      reveal: false,
      explainOpen: false,
      braking: false,
      crashed: false,
      simulateAccident: false,
      brakeSuccessBanner: null,
      crashElapsedSec: 0,
      clicks: [],
      rafId: null,
      lastTick: 0
    }
  };

  function $(id) { return document.getElementById(id); }

  function init() {
    var gate = $('adminLoginGate');
    var main = $('adminMainWrap');
    var pwInput = $('adminPwInput');
    var expectedPw = String(cfg.ADMIN_PASSWORD || '');
    var expectedHash = String(cfg.ADMIN_PASSWORD_HASH || '').trim().toLowerCase();

    function unlock(rawPw) {
      if (rawPw != null) {
        try { sessionStorage.setItem('hwaseong_hpt_admin_pw', String(rawPw)); } catch (e) {}
      }
      gate.style.display = 'none';
      main.style.display = 'block';
      $('topRefreshBtn').style.display = 'inline-block';
      bootAdminPortal();
    }

    if (sessionStorage.getItem('hwaseong_hpt_admin_ok') === '1') {
      unlock();
    } else {
      setTimeout(function () { pwInput.focus(); }, 80);
    }

    function sha256HexSync(ascii) {
      function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
      var utf8 = unescape(encodeURIComponent(String(ascii == null ? '' : ascii)));
      var mathPow = Math.pow, maxWord = mathPow(2, 32), i, j, result = '';
      var words = [], asciiBitLength = utf8.length * 8;
      var hash = sha256HexSync.h = sha256HexSync.h || [];
      var k = sha256HexSync.k = sha256HexSync.k || [];
      var primeCounter = k.length, isComposite = {};
      for (var candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
          for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
          hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
          k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        }
      }
      utf8 += '\x80';
      while (utf8.length % 64 - 56) utf8 += '\x00';
      for (i = 0; i < utf8.length; i++) {
        j = utf8.charCodeAt(i);
        words[i >> 2] |= j << ((3 - i) % 4) * 8;
      }
      words[words.length] = ((asciiBitLength / maxWord) | 0);
      words[words.length] = (asciiBitLength);
      for (j = 0; j < words.length;) {
        var w = words.slice(j, j += 16), oldHash = hash;
        hash = hash.slice(0, 8);
        for (i = 0; i < 64; i++) {
          var w15 = w[i - 15], w2 = w[i - 2];
          var a = hash[0], e = hash[4];
          var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
          var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
          hash = [(temp1 + temp2) | 0].concat(hash);
          hash[4] = (hash[4] + temp1) | 0;
        }
        for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
      }
      for (i = 0; i < 8; i++) {
        for (j = 3; j + 1; j--) {
          var b = (hash[i] >> (j * 8)) & 255;
          result += ((b < 16) ? '0' : '') + b.toString(16);
        }
      }
      return result;
    }
    window.HPTAdminCrypto = { sha256HexSync: sha256HexSync };

    function sha256Hex(str) {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) {
            return ('00' + b.toString(16)).slice(-2);
          }).join('');
        }).catch(function () { return sha256HexSync(str); });
      }
      return Promise.resolve(sha256HexSync(str));
    }

    function tryLogin() {
      var val = pwInput.value;
      var finishLogin = function (ok) {
        if (ok) {
          sessionStorage.setItem('hwaseong_hpt_admin_ok', '1');
          unlock(val);
        } else {
          $('adminLoginErr').style.display = 'block';
          $('adminLoginErr').textContent = '비밀번호가 일치하지 않습니다. (config.js의 ADMIN_PASSWORD_HASH 확인)';
        }
      };
      if (expectedHash) {
        sha256Hex(val).then(function (h) {
          finishLogin(h === expectedHash);
        });
      } else {
        finishLogin(!!expectedPw && val === expectedPw);
      }
    }

    $('adminLoginBtn').addEventListener('click', tryLogin);
    pwInput.addEventListener('keydown', function (e) {
      $('adminLoginErr').style.display = 'none';
      if (e.key === 'Enter') tryLogin();
    });
  }

  function bootAdminPortal() {
    bindTabs();
    bindClassroomFlowBar();
    bindTopToolbar();
    bindDashboardFilters();
    bindStudentTabEvents();
    bindQrGenerator();
    bindBriefingEvents();
    bindEditorEvents();
    bindSeatAndOutcomeModals();

    // 스프레드시트 바로가기 버튼 설정
    var sheetUrl = (cfg.SPREADSHEET_URL || '').trim();
    if (sheetUrl.indexOf('https://docs.google.com/spreadsheets/') === 0 && sheetUrl.indexOf('YOUR_SPREADSHEET') === -1) {
      $('openSheetLink').href = sheetUrl;
      $('openSheetLink').style.display = 'inline-block';
    }

    Sync.syncRemoteConfigAndQuestions().then(function () {
      state.bank = Sync.getEffectiveQuestionBank();
      state.settings = Sync.getEffectiveSettings();
      populateSettingsForm();
      renderEditorQuestionList();
      renderEditorDetail();
      renderBriefingChips();
      renderBriefingDetail(true);
      refreshAllRecords();
    });

    updateQrPreview();
  }

  function switchAdminTab(key) {
    var btns = Array.prototype.slice.call(document.querySelectorAll('.admin-tab'));
    var map = {
      dashboard: $('tabDashboard'),
      students: $('tabStudents'),
      qr: $('tabQr'),
      briefing: $('tabBriefing'),
      editor: $('tabEditor')
    };
    btns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === key); });
    Object.keys(map).forEach(function (k) {
      if (map[k]) map[k].style.display = k === key ? 'block' : 'none';
    });
    if (key === 'qr') updateQrPreview();
    if (key === 'editor') {
      stopBriefingLoop();
      redrawEditorCanvas();
    } else if (key === 'briefing') {
      renderBriefingChips();
      renderBriefingDetail(true);
    } else {
      stopBriefingLoop();
    }
  }

  function bindTabs() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('.admin-tab'));
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchAdminTab(btn.getAttribute('data-tab'));
      });
    });
  }

  function bindTopToolbar() {
    $('topRefreshBtn').addEventListener('click', function () {
      refreshAllRecords();
    });

    if ($('quickOpenBriefingBtn')) {
      $('quickOpenBriefingBtn').addEventListener('click', function () {
        openQuestionInBriefing(state.brief.vehicleId || 'bus', 'ex_0');
      });
    }

    $('loadDemoBtn').addEventListener('click', function () {
      var cnt = Sync.loadDemoDataset();
      refreshAllRecords().then(function () {
        alert('시연용 샘플 데이터 ' + cnt + '건(버스 48기 전/후 · 화물 12기 · 택시 31기)을 불러왔습니다.\n기수 자동집계, 미제출 번호 감지, 시야 영역별 인지속도 분석을 바로 확인해 보세요.');
      });
    });

    $('clearDemoBtn').addEventListener('click', function () {
      Sync.clearDemoDataset();
      refreshAllRecords();
    });
  }

  function refreshAllRecords(opts) {
    return Sync.fetchAllRecordsForAdmin(opts).then(function (res) {
      state.records = res.records || [];
      var badge = $('cloudConnBadge');
      if (Sync.isCloudConfigured() && res.source === 'cloud') {
        badge.className = 'badge ok';
        badge.textContent = '구글 시트 실시간 연동 중';
      } else if (Sync.isCloudConfigured() && res.source === 'local_fallback') {
        badge.className = 'badge danger';
        badge.textContent = '서버 응답 지연 (로컬 캐시 표시)';
      } else {
        badge.className = 'badge warn';
        badge.textContent = '로컬/시연 모드 (서버 미연결)';
      }
      $('recordCountSummary').textContent = '총 수집 데이터 ' + state.records.length + '건';

      populateCohortDropdowns();
      renderDashboardAnalytics();
      renderStudentsTable();
      updateQrFullscreenLiveCount();
    });
  }

  function populateCohortDropdowns() {
    var cohortMap = {};
    state.records.forEach(function (r) {
      if (r.cohortKey) {
        cohortMap[r.cohortKey] = r.cohortLabel || r.cohortKey;
      }
    });
    var keys = Object.keys(cohortMap).sort();

    ['fltCohort', 'stuFltCohort'].forEach(function (selId) {
      var sel = $(selId);
      var prev = sel.value;
      sel.innerHTML = '<option value="all">자동집계 기수 전체 (' + keys.length + '개 기수)</option>';
      keys.forEach(function (k) {
        var opt = document.createElement('option');
        opt.value = k;
        opt.textContent = cohortMap[k];
        sel.appendChild(opt);
      });
      if (keys.indexOf(prev) >= 0) sel.value = prev;
    });
  }

  /* ------------------------------------------------------------------
   * TAB 1: 기수별 평균 · 문제점 자동 진단 대시보드
   * ------------------------------------------------------------------ */
  function bindDashboardFilters() {
    ['fltVehicle', 'fltCohort', 'fltPhase', 'fltExcludeTest'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', renderDashboardAnalytics);
    });
  }

  /**
   * 동일 교육생(기수+번호+단계)이 중복 제출한 경우 가장 최신 응답 1건만 집계하여 인원·평균 왜곡 방지
   */
  function deduplicateLatestPerPhase(records) {
    var map = {};
    records.forEach(function (r) {
      var k = (r.cohortKey || '') + '__' + String(r.studentNo || '') + '__' + (r.phase || 'pre');
      var prev = map[k];
      if (!prev || String(r.submittedAt || '') >= String(prev.submittedAt || '')) {
        map[k] = r;
      }
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function renderDashboardAnalytics() {
    var vFlt = $('fltVehicle').value;
    var cFlt = $('fltCohort').value;
    var pFlt = $('fltPhase').value;
    var excludeTest = $('fltExcludeTest') ? $('fltExcludeTest').checked : true;

    var dedupedAll = deduplicateLatestPerPhase(state.records).filter(function (r) {
      var cNum = parseInt(r.cohortNo, 10);
      if (excludeTest && cFlt === 'all' && (cNum === 0 || cNum >= 900 || r.isTestMode)) return false;
      return true;
    });

    var filtered = dedupedAll.filter(function (r) {
      if (vFlt !== 'all' && r.vehicleId !== vFlt) return false;
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return false;
      if (pFlt !== 'all' && r.phase !== pFlt) return false;
      return true;
    });

    // 교육전/후 비교용 (단계 필터 무시하고 차량·기수 일치분)
    var cohortScoped = dedupedAll.filter(function (r) {
      if (vFlt !== 'all' && r.vehicleId !== vFlt) return false;
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return false;
      return true;
    });

    if (!filtered.length) {
      $('cohortDiagnosisBox').className = 'banner info';
      $('cohortDiagnosisBox').innerHTML =
        '<div>💡 <strong>아직 선택 조건에 해당하는 훈련 기록이 없습니다.</strong><br>' +
        '교육생이 QR코드를 찍고 제출하면 별도 기수 등록 없이 자동으로 이 화면에 기수가 생성됩니다. 지금 바로 기능을 확인하려면 우측 상단 <strong>[🧪 시연용 샘플 데이터 불러오기]</strong> 버튼을 눌러보세요!</div>';
      $('admKpiCount').textContent = '0명';
      $('admKpiCountSub').textContent = '데이터 없음';
      $('admKpiScore').textContent = '-';
      $('admKpiScoreSub').textContent = '-';
      $('admKpiReaction').textContent = '-';
      $('admKpiReactionSub').textContent = '-';
      $('admKpiLatent').textContent = '-';
      $('admKpiLatentSub').textContent = '-';
      $('admZoneAnalysis').innerHTML = '<p style="color:#64748b;font-size:13px;">데이터가 없습니다.</p>';
      $('admStyleDist').innerHTML = '<p style="color:#64748b;font-size:13px;">데이터가 없습니다.</p>';
      $('admQuestionTable').querySelector('tbody').innerHTML = '';
      renderLiveClassroomBoard([], []);
      renderWeakTop3Cards([]);
      return;
    }

    var rawCohortScoped = state.records.filter(function (r) {
      var cNum = parseInt(r.cohortNo, 10);
      if (excludeTest && cFlt === 'all' && (cNum === 0 || cNum >= 900 || r.isTestMode)) return false;
      if (vFlt !== 'all' && r.vehicleId !== vFlt) return false;
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return false;
      return true;
    });
    renderLiveClassroomBoard(cohortScoped, rawCohortScoped);

    var preRecs = cohortScoped.filter(function (r) { return r.phase === 'pre'; });
    var postRecs = cohortScoped.filter(function (r) { return r.phase === 'post'; });
    var uniqueCohorts = {};
    cohortScoped.forEach(function (r) { uniqueCohorts[r.cohortKey] = true; });

    function avgMetric(arr, fn) {
      var vals = arr.map(fn).filter(function (v) { return typeof v === 'number' && !isNaN(v); });
      if (!vals.length) return null;
      return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    }

    var preAvgScore = avgMetric(preRecs, function (r) { return r.summary.totalScore; });
    var postAvgScore = avgMetric(postRecs, function (r) { return r.summary.totalScore; });
    var preAvgRt = avgMetric(preRecs, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
    var postAvgRt = avgMetric(postRecs, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });

    $('admKpiCount').textContent = '전 ' + preRecs.length + '명 / 후 ' + postRecs.length + '명';
    $('admKpiCountSub').textContent = '자동 분류 기수 ' + Object.keys(uniqueCohorts).length + '개';

    if (preAvgScore !== null && postAvgScore !== null) {
      var sDiff = postAvgScore - preAvgScore;
      $('admKpiScore').textContent = preAvgScore.toFixed(1) + ' → ' + postAvgScore.toFixed(1) + '점';
      $('admKpiScoreSub').textContent = (sDiff >= 0 ? '▲ +' : '▼ ') + sDiff.toFixed(1) + '점 교육 효과';
    } else {
      var curScore = avgMetric(filtered, function (r) { return r.summary.totalScore; });
      $('admKpiScore').textContent = curScore !== null ? curScore.toFixed(1) + '점' : '-';
      $('admKpiScoreSub').textContent = '단일 단계 평균';
    }

    if (preAvgRt !== null && postAvgRt !== null) {
      var rDiffSec = (preAvgRt - postAvgRt) / 1000;
      $('admKpiReaction').textContent = (preAvgRt / 1000).toFixed(2) + '초 → ' + (postAvgRt / 1000).toFixed(2) + '초';
      $('admKpiReactionSub').textContent = rDiffSec >= 0 ? '⚡ ' + rDiffSec.toFixed(2) + '초 단축' : '지연 ' + Math.abs(rDiffSec).toFixed(2) + '초';
    } else {
      var curRt = avgMetric(filtered, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
      $('admKpiReaction').textContent = curRt !== null ? (curRt / 1000).toFixed(2) + '초' : '-';
      $('admKpiReactionSub').textContent = '선택 데이터 기준';
    }

    // 영역별 집계 & 잠재위험 집계
    var zoneAgg = {
      front: { total: 0, hits: 0, sumMs: 0, reactionHits: 0, reactionSumMs: 0, scanHits: 0, scanSumMs: 0 },
      right_blind: { total: 0, hits: 0, sumMs: 0, reactionHits: 0, reactionSumMs: 0, scanHits: 0, scanSumMs: 0 },
      left_blind: { total: 0, hits: 0, sumMs: 0, reactionHits: 0, reactionSumMs: 0, scanHits: 0, scanSumMs: 0 },
      mirror: { total: 0, hits: 0, sumMs: 0, reactionHits: 0, reactionSumMs: 0, scanHits: 0, scanSumMs: 0 }
    };
    var latentTotal = 0, latentHits = 0, falseSum = 0;
    var styleBuckets = {
      fast_accurate: { label: '신속·정확형 (우수)', cls: 'ok', list: [] },
      careful_accurate: { label: '신중·정확형', cls: 'pre', list: [] },
      hasty_error: { label: '성급·오판형 (주의)', cls: 'warn', list: [] },
      delayed_miss: { label: '인지지연·누락형 (집중코칭)', cls: 'danger', list: [] }
    };

    filtered.forEach(function (r) {
      var zs = (r.summary && r.summary.zoneStats) || {};
      Object.keys(zoneAgg).forEach(function (zk) {
        if (zs[zk]) {
          zoneAgg[zk].total += zs[zk].total || 0;
          zoneAgg[zk].hits += zs[zk].hits || 0;
          if (typeof zs[zk].reactionHits === 'number') {
            zoneAgg[zk].reactionHits += zs[zk].reactionHits || 0;
            zoneAgg[zk].reactionSumMs += zs[zk].reactionSumMs || 0;
            zoneAgg[zk].scanHits += zs[zk].scanHits || 0;
            zoneAgg[zk].scanSumMs += zs[zk].scanSumMs || 0;
          } else {
            zoneAgg[zk].sumMs += zs[zk].sumMs || 0;
          }
        }
      });
      var rs = (r.summary && r.summary.riskStats && r.summary.riskStats.latent) || null;
      if (rs) {
        latentTotal += rs.total || 0;
        latentHits += rs.hits || 0;
      }
      falseSum += Number(r.summary.totalFalseClicks || 0);

      var stObj = (r.summary && r.summary.style) || Sync.classifyDriverStyle(r.summary || {});
      var bucket = styleBuckets[stObj.code] || styleBuckets.delayed_miss;
      bucket.list.push(r.cohortNo + '기-' + r.studentNo + '번(' + (r.phase === 'post' ? '후' : '전') + ')');
    });

    var latentRate = latentTotal ? Math.round((latentHits / latentTotal) * 100) : 0;
    $('admKpiLatent').textContent = latentRate + '%';
    $('admKpiLatentSub').textContent = '1인당 평균 오선택 클릭 ' + (falseSum / filtered.length).toFixed(1) + '회';

    // 시야 영역별 바 렌더링 (동적 반응시간과 정지 탐색시간 분리 집계)
    var zHtml = '';
    var worstZoneName = '';
    var worstZoneRate = 101;
    var slowestZoneName = '';
    var slowestZoneSec = 0;

    Object.keys(cfg.ZONES).forEach(function (zk) {
      var meta = cfg.ZONES[zk];
      var ag = zoneAgg[zk];
      var rate = ag.total ? Math.round((ag.hits / ag.total) * 100) : 0;
      var dynSec = ag.reactionHits > 0
        ? (ag.reactionSumMs / ag.reactionHits / 1000)
        : (ag.scanHits === 0 && ag.hits > 0 && ag.sumMs > 0 ? (ag.sumMs / ag.hits / 1000) : 0);
      var scanSec = ag.scanHits > 0 ? (ag.scanSumMs / ag.scanHits / 1000) : 0;
      var reachParts = [];
      if (dynSec > 0) reachParts.push('반응 ' + dynSec.toFixed(2) + '초');
      if (scanSec > 0) reachParts.push('탐색 ' + scanSec.toFixed(1) + '초');
      var reachStr = reachParts.length ? reachParts.join(' · ') : '-';
      if (ag.total && rate < worstZoneRate) { worstZoneRate = rate; worstZoneName = meta.label; }
      if (dynSec > slowestZoneSec) { slowestZoneSec = dynSec; slowestZoneName = meta.label; }

      zHtml +=
        '<div class="zone-bar-row">' +
          '<div class="zone-bar-head">' +
            '<span>' + meta.label + '</span>' +
            '<span>탐지율 <strong>' + rate + '%</strong> · 평균 도달 <strong>' + reachStr + '</strong></span>' +
          '</div>' +
          '<div class="zone-bar-bg"><div class="zone-bar-fill" style="width:' + rate + '%; background:' + meta.color + ';"></div></div>' +
        '</div>';
    });
    $('admZoneAnalysis').innerHTML = zHtml;

    // 4사분면 성향 분포 렌더링
    var stHtml = '';
    Object.keys(styleBuckets).forEach(function (sk) {
      var b = styleBuckets[sk];
      var pct = Math.round((b.list.length / filtered.length) * 100);
      var sampleNos = b.list.slice(0, 8).join(', ') + (b.list.length > 8 ? ' 외 ' + (b.list.length - 8) + '명' : '');
      stHtml +=
        '<div style="padding:10px 12px; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:8px; background:#f8fafc;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center;">' +
            '<span class="badge ' + b.cls + '">' + b.label + '</span>' +
            '<strong>' + b.list.length + '건 (' + pct + '%)</strong>' +
          '</div>' +
          ((sk === 'hasty_error' || sk === 'delayed_miss') && b.list.length
            ? '<div style="font-size:12px; color:#b91c1c; margin-top:5px;">대상자: ' + sampleNos + '</div>'
            : '') +
        '</div>';
    });
    $('admStyleDist').innerHTML = stHtml;

    // 문항별 취약도 테이블 집계 (차종이 1개 선택됐거나 단일 기수 선택 시 해당 차종 기준, 전체면 문항번호+차종 기준)
    var qAggMap = {};
    filtered.forEach(function (r) {
      var vQuestions = (state.bank.vehicles && state.bank.vehicles[r.vehicleId]) || [];
      (r.details || []).forEach(function (d, idx) {
        var qMeta = vQuestions[idx] || {};
        var key = r.vehicleId + '_q' + d.qNo;
        if (!qAggMap[key]) {
          qAggMap[key] = {
            vehicleId: r.vehicleId,
            qNo: d.qNo,
            type: d.type,
            title: d.title || qMeta.title || ('문항 ' + d.qNo),
            zoneLabel: d.type === 'reaction'
              ? ((cfg.ZONES[d.hazardZone || qMeta.hazardZone || 'front'] || {}).short || '전방')
              : '360° 복합',
            runs: 0,
            earnedRatioSum: 0,
            msList: [],
            falseCount: 0
          };
        }
        var qa = qAggMap[key];
        qa.runs++;
        if (d.type === 'reaction') {
          qa.earnedRatioSum += d.hit ? 1 : 0;
          if (d.hit && d.reactionMs) qa.msList.push(d.reactionMs);
          qa.falseCount += d.earlyClicks || 0;
        } else {
          var ratio = d.targetCount ? (d.hitCount / d.targetCount) : 0;
          qa.earnedRatioSum += ratio;
          (d.foundHazards || []).forEach(function (fh) {
            if (fh.detectedMs) qa.msList.push(fh.detectedMs);
          });
          qa.falseCount += d.falseClicks || 0;
        }
      });
    });

    var qRows = Object.keys(qAggMap).map(function (k) { return qAggMap[k]; }).sort(function (a, b) {
      if (a.vehicleId !== b.vehicleId) return a.vehicleId.localeCompare(b.vehicleId);
      return a.qNo - b.qNo;
    });

    var tbody = $('admQuestionTable').querySelector('tbody');
    tbody.innerHTML = '';
    var weakestQuestions = [];

    qRows.forEach(function (qr) {
      var hitPct = qr.runs ? Math.round((qr.earnedRatioSum / qr.runs) * 100) : 0;
      var avgMs = qr.msList.length
        ? (qr.msList.reduce(function (a, b) { return a + b; }, 0) / qr.msList.length / 1000).toFixed(2) + '초'
        : '-';
      var vShort = Sync.getVehicleMeta(qr.vehicleId).shortName;
      weakestQuestions.push({ label: '[' + vShort + ' ' + qr.qNo + '번] ' + qr.title, pct: hitPct });

      var statusHtml = hitPct < 65
        ? '<span class="badge danger">취약 · 집중피드백</span>'
        : hitPct < 82
          ? '<span class="badge warn">보통</span>'
          : '<span class="badge ok">우수</span>';

      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><strong>' + vShort + ' ' + qr.qNo + '번</strong></td>' +
        '<td>' + (qr.type === 'reaction' ? '인지반응' : '위치탐색') + '</td>' +
        '<td style="text-align:left;">' + qr.title + '</td>' +
        '<td>' + qr.zoneLabel + '</td>' +
        '<td>' + qr.runs + '명</td>' +
        '<td><strong>' + hitPct + '%</strong></td>' +
        '<td>' + avgMs + '</td>' +
        '<td>' + (qr.falseCount / qr.runs).toFixed(1) + '회</td>' +
        '<td>' + statusHtml + '</td>' +
        '<td><button type="button" class="btn-secondary" data-brief-veh="' + qr.vehicleId + '" data-brief-qidx="' + (qr.qNo - 1) + '" style="padding:5px 10px; font-size:12px; border-color:#93c5fd; color:#1d4ed8;">화면 설명</button></td>';
      var briefBtn = tr.querySelector('[data-brief-veh]');
      if (briefBtn) {
        briefBtn.addEventListener('click', function () {
          openQuestionInBriefing(qr.vehicleId, 'q_' + (qr.qNo - 1));
        });
      }
      tbody.appendChild(tr);
    });

    weakestQuestions.sort(function (a, b) { return a.pct - b.pct; });
    var topWeakText = weakestQuestions.slice(0, 2).map(function (w) {
      return w.label + '(' + w.pct + '%)';
    }).join(', ');
    renderWeakTop3Cards(qRows);

    // 특정 기수 선택 시 결번(미제출 번호) 자동 탐지
    var missingNotice = '';
    if (cFlt !== 'all') {
      var preNos = {};
      var postNos = {};
      var maxNo = 0;
      cohortScoped.forEach(function (r) {
        var n = parseInt(r.studentNo, 10);
        if (n > 0 && n <= 200) {
          if (n > maxNo) maxNo = n;
          if (r.phase === 'pre') preNos[n] = true;
          if (r.phase === 'post') postNos[n] = true;
        }
      });
      var missPre = [], missPost = [];
      for (var n = 1; n <= maxNo; n++) {
        if (!preNos[n]) missPre.push(n + '번');
        if (Object.keys(postNos).length > 0 && !postNos[n]) missPost.push(n + '번');
      }
      if (missPre.length || missPost.length) {
        missingNotice = '<br>• 📋 <strong>출석번호 기준 미제출 자동 감지 (1~' + maxNo + '번 중):</strong> ' +
          (missPre.length ? '교육전 미제출 [' + missPre.join(', ') + '] ' : '') +
          (missPost.length ? '교육후 미제출 [' + missPost.join(', ') + ']' : '');
      }
    }

    $('cohortDiagnosisBox').className = 'banner warn';
    $('cohortDiagnosisBox').innerHTML =
      '<div>🚨 <strong>선택 집단 핵심 문제점 자동 진단 요약</strong><br>' +
      '• <strong>가장 많이 놓치는 시야 영역:</strong> ' + (worstZoneName || '-') + ' (탐지율 <strong>' + worstZoneRate + '%</strong>) / ' +
      '<strong>인지가 가장 느린 영역:</strong> ' + (slowestZoneName || '-') + ' (평균 <strong>' + slowestZoneSec.toFixed(2) + '초</strong>)<br>' +
      '• <strong>최다 오답 취약 문항:</strong> ' + (topWeakText || '-') +
      missingNotice + '</div>';
  }

  /* ------------------------------------------------------------------
   * TAB 2: 교육생 개별 데이터 · 전후 매칭 · X-Ray 모달 · CSV 출력
   * ------------------------------------------------------------------ */
  function bindStudentTabEvents() {
    $('stuFltCohort').addEventListener('change', renderStudentsTable);
    $('stuFltRiskOnly').addEventListener('change', renderStudentsTable);
    $('stuSearchNo').addEventListener('input', renderStudentsTable);
    $('exportCsvBtn').addEventListener('click', exportStudentsCsv);
    $('closeModalBtn').addEventListener('click', function () {
      $('studentDetailModal').classList.remove('open');
    });
    if ($('printStudentReportBtn')) {
      $('printStudentReportBtn').addEventListener('click', function () {
        window.print();
      });
    }
  }

  function renderStudentsTable() {
    var cFlt = $('stuFltCohort').value;
    var riskOnly = $('stuFltRiskOnly').value === 'risk';
    var qNoStr = Sync.normalizeNumberInput($('stuSearchNo').value);

    // (cohortKey + studentNo) 단위로 최신 교육전/교육후 자동 페어링 (이전 중복 제출 덮어쓰기 방지!)
    var pairMap = {};
    deduplicateLatestPerPhase(state.records).forEach(function (r) {
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return;
      if (qNoStr && String(r.studentNo) !== qNoStr) return;
      var pk = r.cohortKey + '__' + r.studentNo;
      if (!pairMap[pk]) {
        pairMap[pk] = {
          pairKey: pk,
          year: r.year || new Date().getFullYear(),
          cohortNo: r.cohortNo,
          cohortKey: r.cohortKey,
          cohortLabel: r.cohortLabel,
          eduDate: r.eduDate || (r.submittedAt ? r.submittedAt.slice(0, 10) : '-'),
          studentNo: parseInt(r.studentNo, 10) || 0,
          age: r.age || '',
          ageGroup: r.ageGroup || '-',
          pre: null,
          post: null
        };
      }
      if (r.phase === 'post') pairMap[pk].post = r;
      else pairMap[pk].pre = r;
      if (r.age) pairMap[pk].age = r.age;
      if (r.ageGroup) pairMap[pk].ageGroup = r.ageGroup;
    });

    var rows = Object.keys(pairMap).map(function (k) {
      var item = pairMap[k];
      var latest = item.post || item.pre;
      var styleObj = (latest.summary && latest.summary.style) || Sync.classifyDriverStyle(latest.summary || {});
      item.latestStyle = styleObj;

      // 가장 취약한 시야 영역 계산
      var zs = (latest.summary && latest.summary.zoneStats) || {};
      var wLabel = '-';
      var wScore = 999;
      Object.keys(cfg.ZONES).forEach(function (zk) {
        var s = zs[zk];
        if (s && s.total) {
          var r = s.hits / s.total;
          if (r < wScore) { wScore = r; wLabel = cfg.ZONES[zk].short + ' (' + Math.round(r * 100) + '%)'; }
        }
      });
      item.weakZoneText = wLabel;
      return item;
    }).filter(function (item) {
      if (!riskOnly) return true;
      return item.latestStyle.code === 'hasty_error' || item.latestStyle.code === 'delayed_miss';
    }).sort(function (a, b) {
      if (a.cohortKey !== b.cohortKey) return a.cohortKey.localeCompare(b.cohortKey);
      return a.studentNo - b.studentNo;
    });

    state.studentPairRows = rows;
    var tbody = $('admStudentTable').querySelector('tbody');
    tbody.innerHTML = '';

    rows.forEach(function (row) {
      var preRtTxt = (row.pre && row.pre.summary && row.pre.summary.reactionHitCount > 0 && row.pre.summary.avgReactionMs != null)
        ? (row.pre.summary.avgReactionMs / 1000).toFixed(2) + '초' : '미인지';
      var postRtTxt = (row.post && row.post.summary && row.post.summary.reactionHitCount > 0 && row.post.summary.avgReactionMs != null)
        ? (row.post.summary.avgReactionMs / 1000).toFixed(2) + '초' : '미인지';
      var preTxt = row.pre ? ('<strong>' + row.pre.summary.totalScore + '점</strong> <span style="color:#64748b;font-size:12px;">(' + preRtTxt + ')</span>') : '-';
      var postTxt = row.post ? ('<strong>' + row.post.summary.totalScore + '점</strong> <span style="color:#64748b;font-size:12px;">(' + postRtTxt + ')</span>') : '-';
      var diffHtml = '-';
      if (row.pre && row.post) {
        var d = row.post.summary.totalScore - row.pre.summary.totalScore;
        diffHtml = '<strong style="color:' + (d >= 0 ? '#15803d' : '#b91c1c') + ';">' + (d >= 0 ? '+' + d : d) + '점</strong>';
      }
      var stuCode = Sync.formatStudentCode(row.year, row.cohortNo, row.studentNo);

      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><strong>' + row.cohortLabel + '</strong></td>' +
        '<td><strong style="color:#1d4ed8;">' + stuCode + '</strong></td>' +
        '<td>' + row.eduDate + '</td>' +
        '<td>' + row.ageGroup + '</td>' +
        '<td>' + preTxt + '</td>' +
        '<td>' + postTxt + '</td>' +
        '<td>' + diffHtml + '</td>' +
        '<td>' + row.weakZoneText + '</td>' +
        '<td><span class="badge ' + row.latestStyle.cls + '">' + row.latestStyle.label + '</span></td>' +
        '<td><button type="button" class="btn-primary" style="width:auto;padding:6px 12px;font-size:12px;">📊 정밀 분석</button></td>';

      tr.querySelector('button').addEventListener('click', function () {
        openStudentModal(row);
      });
      tbody.appendChild(tr);
    });
  }

  function openStudentModal(pairRow) {
    var stuCode = Sync.formatStudentCode(pairRow.year, pairRow.cohortNo, pairRow.studentNo);
    $('modalStudentTitle').textContent = '📊 교육생 정밀 분석 레포트 (' + stuCode + ')';
    var body = $('modalStudentBody');

    var activePhase = pairRow.post ? 'post' : 'pre';

    function drawModalReport() {
      var targetRec = activePhase === 'post' ? pairRow.post : pairRow.pre;
      var baselinePre = activePhase === 'post' ? pairRow.pre : null;
      var rawQs = (state.bank.vehicles && targetRec && state.bank.vehicles[targetRec.vehicleId]) || [];
      var vQuestions = rawQs.map(function (q) {
        return Sync.resolveQuestionForPhase ? Sync.resolveQuestionForPhase(q, activePhase) : q;
      });

      var topControls =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
          '<div style="display:flex;gap:6px;">' +
            (pairRow.post
              ? '<button type="button" data-view-phase="post" class="' + (activePhase === 'post' ? 'admin-tab active' : 'admin-tab') + '" style="padding:8px 14px;font-size:13px;">🟩 교육 후 종합 (전·후 비교 그래프)</button>'
              : '') +
            (pairRow.pre
              ? '<button type="button" data-view-phase="pre" class="' + (activePhase === 'pre' ? 'admin-tab active' : 'admin-tab') + '" style="padding:8px 14px;font-size:13px;">🟦 교육 전 단독 기록</button>'
              : '') +
          '</div>' +
          (targetRec
            ? '<button type="button" class="btn-danger" data-del-id="' + targetRec.submissionId + '" style="padding:7px 12px;font-size:12px;">🗑️ 현재 보고 있는 기록 삭제</button>'
            : '') +
        '</div>';

      var chartHtml = window.ReportCharts
        ? window.ReportCharts.buildVisualReportHtml(targetRec, baselinePre, vQuestions, { expandTips: true })
        : '';

      body.innerHTML = topControls + chartHtml;

      Array.prototype.forEach.call(body.querySelectorAll('[data-view-phase]'), function (b) {
        b.addEventListener('click', function () {
          activePhase = b.getAttribute('data-view-phase');
          drawModalReport();
        });
      });

      Array.prototype.forEach.call(body.querySelectorAll('[data-del-id]'), function (btn) {
        btn.addEventListener('click', function () {
          var subId = btn.getAttribute('data-del-id');
          if (!confirm('오입력 또는 테스트 기록을 삭제하시겠습니까?')) return;
          Sync.deleteRecordById(subId).then(function () {
            $('studentDetailModal').classList.remove('open');
            refreshAllRecords();
          });
        });
      });
    }

    drawModalReport();
    $('studentDetailModal').classList.add('open');
  }

  function exportStudentsCsv() {
    if (!state.studentPairRows.length) {
      alert('내보낼 교육생 데이터가 없습니다.');
      return;
    }
    var headers = [
      '기수구분', '식별코드(연도-기수-번호)', '교육일자', '나이', '연령대',
      '교육전_점수', '교육전_5점척도(/25)', '교육전_반응초', '교육전_위치인지(%)',
      '교육후_점수', '교육후_5점척도(/25)', '교육후_반응초', '교육후_위치인지(%)',
      '점수향상', '예비주의(회)', '취약시야영역', '인지성향'
    ];
    var lines = [headers.join(',')];
    state.studentPairRows.forEach(function (r) {
      var preSum = r.pre && r.pre.summary;
      var postSum = r.post && r.post.summary;
      var preS = preSum ? preSum.totalScore : '';
      var prePts = (preSum && preSum.scoringPointsTotal != null) ? preSum.scoringPointsTotal : '';
      var preR = (preSum && preSum.reactionHitCount > 0 && preSum.avgReactionMs != null) ? (preSum.avgReactionMs / 1000).toFixed(2) : '';
      var preHs = (preSum && preSum.hotspotTotalCount > 0) ? Math.round((preSum.hotspotHitCount / preSum.hotspotTotalCount) * 100) : '';
      var postS = postSum ? postSum.totalScore : '';
      var postPts = (postSum && postSum.scoringPointsTotal != null) ? postSum.scoringPointsTotal : '';
      var postR = (postSum && postSum.reactionHitCount > 0 && postSum.avgReactionMs != null) ? (postSum.avgReactionMs / 1000).toFixed(2) : '';
      var postHs = (postSum && postSum.hotspotTotalCount > 0) ? Math.round((postSum.hotspotHitCount / postSum.hotspotTotalCount) * 100) : '';
      var diff = (preSum && postSum) ? (postSum.totalScore - preSum.totalScore) : '';
      var latestSum = postSum || preSum || {};
      var preAlerts = (latestSum.totalPreAlerts != null) ? latestSum.totalPreAlerts : (latestSum.totalEarlyClicks || 0);
      var stuCode = Sync.formatStudentCode(r.year, r.cohortNo, r.studentNo);
      var cols = [
        r.cohortLabel, stuCode, r.eduDate, r.age || '', r.ageGroup,
        preS, prePts, preR, preHs,
        postS, postPts, postR, postHs,
        diff, preAlerts, r.weakZoneText, r.latestStyle.label
      ].map(function (c) {
        return '"' + String(c).replace(/"/g, '""') + '"';
      });
      lines.push(cols.join(','));
    });

    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '화성센터_위험예측훈련_분석결과_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
  }

  /* ------------------------------------------------------------------
   * TAB 3: 강의실 QR 코드 및 포스터 생성기
   * ------------------------------------------------------------------ */
  function bindQrGenerator() {
    if ($('qrDateInput') && !$('qrDateInput').value) {
      $('qrDateInput').value = Sync.getTodayIso();
    }
    ['qrModeSelect', 'qrVehicleSelect', 'qrDateInput', 'qrCohortInput', 'qrPhaseSelect'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('change', updateQrPreview);
      el.addEventListener('input', updateQrPreview);
    });

    $('copyQrUrlBtn').addEventListener('click', function () {
      var input = $('qrTargetUrlInput');
      input.select();
      if (navigator.clipboard) navigator.clipboard.writeText(input.value);
      alert('접속 링크가 복사되었습니다!');
    });

    $('printPosterBtn').addEventListener('click', function () {
      window.print();
    });

    if ($('qrToBriefingBtn')) {
      $('qrToBriefingBtn').addEventListener('click', function () {
        var selV = ($('qrVehicleSelect') && $('qrVehicleSelect').value) || 'bus';
        openQuestionInBriefing(selV, 'ex_0');
      });
    }
    if ($('openQrFullscreenBtn')) {
      $('openQrFullscreenBtn').addEventListener('click', openQrFullscreenOverlay);
    }
    if ($('qrFsCloseBtn')) {
      $('qrFsCloseBtn').addEventListener('click', closeQrFullscreenOverlay);
    }
    if ($('qrFsRefreshBtn')) {
      $('qrFsRefreshBtn').addEventListener('click', function () {
        refreshAllRecords().then(updateQrFullscreenLiveCount);
      });
    }
    if ($('qrFsAutoPollBtn')) {
      $('qrFsAutoPollBtn').addEventListener('click', function () {
        if ($('liveMonitorToggleBtn')) $('liveMonitorToggleBtn').click();
        syncQrAutoPollLabel();
      });
    }
  }

  function syncQrAutoPollLabel() {
    if ($('qrFsAutoPollBtn')) {
      $('qrFsAutoPollBtn').textContent = state.livePollActive ? '자동갱신 ON (15초)' : '자동갱신 OFF';
      $('qrFsAutoPollBtn').style.background = state.livePollActive ? '#15803d' : '#1e293b';
      $('qrFsAutoPollBtn').style.color = '#ffffff';
    }
  }

  function openQrFullscreenOverlay() {
    updateQrPreview();
    var ov = $('qrFullscreenOverlay');
    if (ov) ov.style.display = 'flex';
    var finalUrl = ($('qrTargetUrlInput') && $('qrTargetUrlInput').value) || '';
    if ($('qrFsSubBadge') && $('posterSubBadge')) {
      $('qrFsSubBadge').textContent = $('posterSubBadge').textContent;
    }
    if ($('qrFsTitle') && $('posterMainTitle')) {
      $('qrFsTitle').textContent = $('posterMainTitle').textContent;
    }
    if ($('qrFsCanvasBox') && window.QRHelper && finalUrl) {
      window.QRHelper.render($('qrFsCanvasBox'), finalUrl, 340);
    }
    syncQrAutoPollLabel();
    updateQrFullscreenLiveCount();
  }

  function closeQrFullscreenOverlay() {
    var ov = $('qrFullscreenOverlay');
    if (ov) ov.style.display = 'none';
  }

  function updateQrFullscreenLiveCount() {
    var countEl = $('qrFsLiveCount');
    var metaEl = $('qrFsLiveMeta');
    if (!countEl || !metaEl) return;
    var mode = ($('qrModeSelect') && $('qrModeSelect').value) || 'preset';
    var expected = Math.max(5, Math.min(60, parseInt(($('liveExpectedCount') && $('liveExpectedCount').value) || '36', 10) || 36));
    if (mode !== 'preset') {
      countEl.textContent = state.records.length + '건 누적';
      metaEl.textContent = '상시 통합 QR 모드 (전체 수집 건수)';
      return;
    }
    var v = ($('qrVehicleSelect') && $('qrVehicleSelect').value) || 'bus';
    var rawC = Sync.normalizeNumberInput($('qrCohortInput') && $('qrCohortInput').value);
    var c = rawC === '' ? '1' : rawC;
    var p = ($('qrPhaseSelect') && $('qrPhaseSelect').value) || 'pre';
    var qDate = ($('qrDateInput') && $('qrDateInput').value) || Sync.getTodayIso();
    var year = parseInt(qDate.slice(0, 4), 10) || new Date().getFullYear();
    var targetKey = Sync.buildCohortKey(year, v, c);
    var doneSet = {};
    state.records.forEach(function (r) {
      if (r && r.cohortKey === targetKey && r.phase === p && !r.isDemoData) {
        doneSet[String(r.studentNo)] = true;
      }
    });
    // 시연 데이터 포함 표시 fallback
    var doneCnt = Object.keys(doneSet).length;
    if (doneCnt === 0) {
      state.records.forEach(function (r) {
        if (r && r.cohortKey === targetKey && r.phase === p) doneSet[String(r.studentNo)] = true;
      });
      doneCnt = Object.keys(doneSet).length;
    }
    countEl.textContent = doneCnt + ' / ' + expected + '명';
    metaEl.textContent = (p === 'post' ? '교육 후' : '교육 전') + ' 제출 완료 · 갱신 ' + new Date().toTimeString().slice(0, 8);
  }

  function bindClassroomFlowBar() {
    if ($('flowStepBriefBtn')) {
      $('flowStepBriefBtn').addEventListener('click', function () {
        var v = ($('qrVehicleSelect') && $('qrVehicleSelect').value) || state.brief.vehicleId || 'bus';
        openQuestionInBriefing(v, 'ex_0');
      });
    }
    if ($('flowStepQrBtn')) {
      $('flowStepQrBtn').addEventListener('click', function () {
        openQrFullscreenOverlay();
      });
    }
    if ($('flowStepLiveBtn')) {
      $('flowStepLiveBtn').addEventListener('click', function () {
        switchAdminTab('dashboard');
        var card = $('liveClassroomBoardCard');
        if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    if ($('flowStepDebriefBtn')) {
      $('flowStepDebriefBtn').addEventListener('click', function () {
        switchAdminTab('dashboard');
        var card = $('cohortWeakTop3Card');
        if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        closeQrFullscreenOverlay();
        if ($('seatEditModal')) $('seatEditModal').classList.remove('open');
        if ($('outcomeSlideModal')) $('outcomeSlideModal').classList.remove('open');
      }
    });
  }

  function bindSeatAndOutcomeModals() {
    if ($('seatEditCloseBtn')) {
      $('seatEditCloseBtn').addEventListener('click', function () {
        $('seatEditModal').classList.remove('open');
      });
    }
    if ($('openOutcomeSlideBtn')) {
      $('openOutcomeSlideBtn').addEventListener('click', openOutcomeSlideModal);
    }
    if ($('outcomeSlideCloseBtn')) {
      $('outcomeSlideCloseBtn').addEventListener('click', function () {
        $('outcomeSlideModal').classList.remove('open');
      });
    }
    if ($('outcomeSlideFullscreenBtn')) {
      $('outcomeSlideFullscreenBtn').addEventListener('click', function () {
        var modalCard = $('outcomeSlideModal') && $('outcomeSlideModal').querySelector('.outcome-slide-card');
        if (modalCard && modalCard.requestFullscreen) {
          modalCard.requestFullscreen().catch(function () {});
        }
      });
    }
  }

  function updateQrPreview() {
    var base = window.location.href.split('?')[0].split('#')[0].replace(/admin\.html$/i, 'index.html');
    if (!/index\.html$/i.test(base) && base.slice(-1) !== '/') {
      base += '/index.html';
    }
    var mode = $('qrModeSelect').value;
    var v = $('qrVehicleSelect').value;
    var rawC = Sync.normalizeNumberInput($('qrCohortInput').value);
    var c = rawC === '' ? '1' : rawC;
    var p = $('qrPhaseSelect').value;
    var qDate = ($('qrDateInput') && $('qrDateInput').value) || Sync.getTodayIso();
    var year = parseInt(qDate.slice(0, 4), 10) || new Date().getFullYear();

    var finalUrl = base;
    if (mode === 'preset') {
      finalUrl = base + '?vehicle=' + encodeURIComponent(v) + '&date=' + encodeURIComponent(qDate) + '&year=' + year + '&cohort=' + c + '&phase=' + p + '&lock=1';
      $('posterSubBadge').textContent = Sync.formatCohortLabel(year, v, c) + ' · ' + qDate + ' · ' + (p === 'pre' ? '교육 전 사전진단' : '교육 후 향상측정');
    } else {
      $('posterSubBadge').textContent = '전 차종 통합 상시 입장용 QR (일자·기수·번호 입력)';
    }

    $('qrTargetUrlInput').value = finalUrl;
    window.QRHelper.render($('qrCodeBox'), finalUrl, 230);
    updateQrFullscreenLiveCount();
  }

  /* ------------------------------------------------------------------
   * TAB 4: 강의실 프로젝터용 예시문제 시연 & 전 문항 상황 설명기
   * ------------------------------------------------------------------ */
  function getBriefingQuestion() {
    var vid = state.brief.vehicleId || 'bus';
    var sk = state.brief.selectedKey || 'ex_0';
    if (sk.indexOf('ex_') === 0) {
      var exIdx = parseInt(sk.slice(3), 10) || 0;
      var exArr = (state.bank.examples && state.bank.examples[vid])
        || (window.DEFAULT_QUESTION_BANK && window.DEFAULT_QUESTION_BANK.examples && window.DEFAULT_QUESTION_BANK.examples[vid])
        || [];
      return exArr[exIdx] || null;
    }
    var qIdx = parseInt(sk.slice(2), 10) || 0;
    var qArr = (state.bank.vehicles && state.bank.vehicles[vid]) || [];
    var rawQ = qArr[qIdx] || null;
    if (!rawQ) return null;
    return Sync.resolveQuestionForPhase ? Sync.resolveQuestionForPhase(rawQ, state.brief.phaseForm || 'pre') : rawQ;
  }

  function getBriefMaxSec(q) {
    if (!q) return 5.8;
    return q.type === 'reaction' ? Number(q.durationSec || 5.6) : 9.6;
  }

  function openQuestionInBriefing(vehicleId, selectedKey) {
    state.brief.vehicleId = vehicleId || 'bus';
    state.brief.selectedKey = selectedKey || 'ex_0';
    if ($('briefVehicleSelect')) $('briefVehicleSelect').value = state.brief.vehicleId;
    switchAdminTab('briefing');
  }

  function stopBriefingLoop() {
    if (state.brief.rafId) {
      cancelAnimationFrame(state.brief.rafId);
      state.brief.rafId = null;
    }
  }

  function startBriefingLoop() {
    stopBriefingLoop();
    state.brief.lastTick = performance.now();
    function step(now) {
      var tabEl = $('tabBriefing');
      if (!tabEl || tabEl.style.display === 'none') {
        stopBriefingLoop();
        return;
      }
      var dt = Math.min(0.06, Math.max(0, (now - state.brief.lastTick) / 1000));
      state.brief.lastTick = now;

      var q = getBriefingQuestion();
      if (q) {
        var maxS = getBriefMaxSec(q);
        // 정지 사진(위치탐색)은 절대 시간이 흐르지 않도록 고정!
        if (q.type === 'hotspot') {
          state.brief.playing = false;
          state.brief.elapsedSec = 0;
        } else if (state.brief.playing) {
          var nextT = state.brief.elapsedSec + dt;
          if (nextT >= maxS) {
            state.brief.elapsedSec = maxS;
            state.brief.playing = false;
          } else {
            state.brief.elapsedSec = nextT;
          }
        }
        updateBriefSliderUI(maxS, q);
        drawBriefingFrame(q);
      }
      state.brief.rafId = requestAnimationFrame(step);
    }
    state.brief.rafId = requestAnimationFrame(step);
  }

  function updateBriefSliderUI(maxS, q) {
    var curQ = q || getBriefingQuestion();
    var isPhoto = curQ && curQ.type === 'hotspot';
    if ($('briefTimeWrap')) $('briefTimeWrap').style.display = isPhoto ? 'none' : 'flex';
    if ($('briefPlayPauseBtn')) {
      $('briefPlayPauseBtn').style.display = isPhoto ? 'none' : 'inline-block';
      $('briefPlayPauseBtn').textContent = state.brief.playing ? '⏸ 일시정지' : '▶ 재생';
    }
    var rng = $('briefTimeRange');
    var lbl = $('briefTimeLabel');
    if (rng && !isPhoto) {
      rng.max = String(maxS);
      rng.value = String(Math.min(maxS, state.brief.elapsedSec).toFixed(2));
    }
    if (lbl && !isPhoto) {
      lbl.textContent = state.brief.elapsedSec.toFixed(1) + '초 / ' + maxS.toFixed(1) + '초';
    }
  }

  function drawBriefingFrame(q) {
    var canvas = $('briefCanvas');
    if (!canvas || !q) return;

    var hitMap = {};
    if (q.type === 'hotspot' && Array.isArray(q.hazards)) {
      state.brief.clicks.forEach(function (c) {
        if (c.matchedHazardId) hitMap[c.matchedHazardId] = true;
      });
      if (state.brief.reveal) {
        q.hazards.forEach(function (hz) { hitMap[hz.id] = true; });
      }
    }

    Scene.renderScene(canvas, state.brief.vehicleId, q, {
      elapsedSec: state.brief.elapsedSec,
      effectiveOnsetSec: q.onsetSec || 1.75,
      paused: q.type === 'hotspot' ? true : !state.brief.playing,
      braking: false,
      crashed: false,
      simulateAccident: false,
      brakeSuccessBanner: null,
      crashElapsedSec: 0,
      reveal: state.brief.reveal,
      briefFactorOverlay: false,
      hitIds: hitMap,
      clicks: state.brief.clicks,
      practiceGuideSpot: null
    });
  }

  function renderBriefingChips() {
    var wrap = $('briefQuestionChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    var vid = state.brief.vehicleId || 'bus';
    var exArr = (state.bank.examples && state.bank.examples[vid])
      || (window.DEFAULT_QUESTION_BANK && window.DEFAULT_QUESTION_BANK.examples && window.DEFAULT_QUESTION_BANK.examples[vid])
      || [];
    var qArr = (state.bank.vehicles && state.bank.vehicles[vid]) || [];

    exArr.forEach(function (ex, idx) {
      var key = 'ex_' + idx;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'brief-q-chip example' + (state.brief.selectedKey === key ? ' active' : '');
      btn.textContent = idx === 0 ? '예시 1 (위험 인지)' : '예시 2 (위치 탐색)';
      btn.addEventListener('click', function () {
        state.brief.selectedKey = key;
        renderBriefingChips();
        renderBriefingDetail(true);
      });
      wrap.appendChild(btn);
    });

    qArr.forEach(function (q, idx) {
      var key = 'q_' + idx;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'brief-q-chip' + (state.brief.selectedKey === key ? ' active' : '');
      btn.textContent = q.no + '번 (' + (q.type === 'reaction' ? '반응' : '탐색') + ')';
      btn.addEventListener('click', function () {
        state.brief.selectedKey = key;
        renderBriefingChips();
        renderBriefingDetail(true);
      });
      wrap.appendChild(btn);
    });
  }

  function restartBriefingMedia(autoPlay) {
    var q = getBriefingQuestion();
    if (!q) return;
    var vUrl = (q.media && q.media.videoUrl) || q.videoUrl || '';
    if (vUrl && Scene.resetVideoToStart) {
      Scene.resetVideoToStart(vUrl);
    }
    state.brief.elapsedSec = 0;
    state.brief.braking = false;
    state.brief.crashed = false;
    state.brief.simulateAccident = false;
    state.brief.brakeSuccessBanner = null;
    state.brief.crashElapsedSec = 0;
    state.brief.clicks = [];
    state.brief.playing = q.type === 'reaction' ? !!autoPlay : false;
    if ($('briefLiveFeedbackToast')) $('briefLiveFeedbackToast').style.display = 'none';
    updateBriefSliderUI(getBriefMaxSec(q), q);
    drawBriefingFrame(q);
  }

  function renderBriefingDetail(resetTime) {
    var q = getBriefingQuestion();
    if (!q) return;

    if (resetTime) {
      state.brief.reveal = false;
      state.brief.explainOpen = false;
      restartBriefingMedia(false);
    }

    var vMeta = Sync.getVehicleMeta(state.brief.vehicleId);
    var cleanT = String(q.title || '').replace(/^\[[^\]]+\]\s*/g, '').trim();
    var badge = $('briefTypeBadge');
    if (badge) {
      badge.className = 'q-badge ' + (q.type === 'reaction' ? 'reaction' : 'hotspot');
      badge.textContent = (q.isExample ? '입실 전 예시 · ' : (vMeta.shortName + ' ' + q.no + '번 · ')) +
        (q.type === 'reaction' ? '위험 인지 측정' : '위험 위치 탐색');
    }
    if ($('briefTitle')) $('briefTitle').textContent = cleanT;
    if ($('briefToggleAnswerBtn')) {
      $('briefToggleAnswerBtn').textContent = state.brief.reveal ? '위험 위치 숨기기' : '위험 위치 표시';
    }

    var promptBox = $('briefInstructorPromptBox');
    if (promptBox) {
      var sitLine = q.situation || '';
      var cueLine = q.precursor || '';
      var tipLine = q.explanation || '';
      promptBox.innerHTML =
        '<div style="font-size:13px; font-weight:900; color:#1e3a8a; margin-bottom:6px;">교수 설명 가이드 (강의 멘트)</div>' +
        '<div style="font-size:14px; line-height:1.55; color:#1e293b;">' +
          (sitLine ? '<div><strong>1. 상황 설명:</strong> ' + sitLine + '</div>' : '') +
          (cueLine ? '<div style="margin-top:3px;"><strong>2. 시선 포인트:</strong> ' + cueLine + '</div>' : '') +
          (tipLine ? '<div style="margin-top:3px;"><strong>3. 교육 핵심:</strong> ' + tipLine + '</div>' : '') +
        '</div>';
    }

    updateBriefSliderUI(getBriefMaxSec(q), q);
    startBriefingLoop();
  }

  function bindBriefingEvents() {
    if (!$('briefVehicleSelect')) return;

    var syncBriefSoundLabel = function () {
      if (!$('briefSoundBtn')) return;
      var m = window.SoundFX && window.SoundFX.isMuted();
      $('briefSoundBtn').textContent = m ? '효과음 OFF' : '효과음 ON';
    };
    syncBriefSoundLabel();

    $('briefSoundBtn').addEventListener('click', function () {
      if (window.SoundFX) window.SoundFX.toggleMute();
      syncBriefSoundLabel();
    });

    $('briefVehicleSelect').addEventListener('change', function () {
      state.brief.vehicleId = $('briefVehicleSelect').value;
      renderBriefingChips();
      renderBriefingDetail(true);
    });

    if ($('briefFormSelect')) {
      $('briefFormSelect').addEventListener('change', function () {
        state.brief.phaseForm = $('briefFormSelect').value || 'pre';
        renderBriefingDetail(true);
      });
    }

    if ($('briefPlayPauseBtn')) {
      $('briefPlayPauseBtn').addEventListener('click', function () {
        var q = getBriefingQuestion();
        if (!q || q.type !== 'reaction') return;
        var maxS = getBriefMaxSec(q);
        if (!state.brief.playing && state.brief.elapsedSec >= maxS - 0.12) {
          restartBriefingMedia(true);
          return;
        }
        state.brief.playing = !state.brief.playing;
        updateBriefSliderUI(maxS, q);
        drawBriefingFrame(q);
      });
    }

    if ($('briefRestartBtn')) {
      $('briefRestartBtn').addEventListener('click', function () {
        var q = getBriefingQuestion();
        restartBriefingMedia(q && q.type === 'reaction');
      });
    }

    if ($('briefTimeRange')) {
      $('briefTimeRange').addEventListener('input', function () {
        var q = getBriefingQuestion();
        if (!q || q.type === 'hotspot') return;
        state.brief.playing = false;
        state.brief.elapsedSec = Number($('briefTimeRange').value) || 0;
        updateBriefSliderUI(getBriefMaxSec(q), q);
        drawBriefingFrame(q);
      });
    }

    $('briefToggleAnswerBtn').addEventListener('click', function () {
      state.brief.reveal = !state.brief.reveal;
      $('briefToggleAnswerBtn').textContent = state.brief.reveal ? '위험 위치 숨기기' : '위험 위치 표시';
      drawBriefingFrame(getBriefingQuestion());
    });

    if ($('briefFullscreenBtn') && $('briefProjectorStage')) {
      var syncFullscreenBtn = function () {
        var stage = $('briefProjectorStage');
        var isFull = stage.classList.contains('is-fullscreen');
        $('briefFullscreenBtn').textContent = isFull ? '전체화면 닫기 (ESC)' : '전체화면';
      };

      $('briefFullscreenBtn').addEventListener('click', function () {
        var stage = $('briefProjectorStage');
        var willOpen = !stage.classList.contains('is-fullscreen');
        stage.classList.toggle('is-fullscreen', willOpen);
        syncFullscreenBtn();
        try {
          if (willOpen && stage.requestFullscreen) {
            stage.requestFullscreen().catch(function () {});
          } else if (!willOpen && document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(function () {});
          }
        } catch (e) {}
      });

      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && $('briefProjectorStage') && $('briefProjectorStage').classList.contains('is-fullscreen')) {
          $('briefProjectorStage').classList.remove('is-fullscreen');
          syncFullscreenBtn();
          return;
        }
        var briefPanel = $('tabBriefing');
        if (!briefPanel || briefPanel.style.display === 'none') return;
        var tgt = ev.target;
        var tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (ev.code === 'Space') {
          ev.preventDefault();
          if ($('briefPlayPauseBtn')) $('briefPlayPauseBtn').click();
        } else if (ev.code === 'KeyR') {
          ev.preventDefault();
          if ($('briefRestartBtn')) $('briefRestartBtn').click();
        } else if (ev.code === 'KeyH') {
          ev.preventDefault();
          if ($('briefToggleAnswerBtn')) $('briefToggleAnswerBtn').click();
        }
      });

      document.addEventListener('fullscreenchange', function () {
        if (!document.fullscreenElement && $('briefProjectorStage') && $('briefProjectorStage').classList.contains('is-fullscreen')) {
          $('briefProjectorStage').classList.remove('is-fullscreen');
          syncFullscreenBtn();
        }
      });
    }

    // 시연 화면 직접 클릭: 동영상은 재생/일시정지 토글, 사진은 위치 마킹 시연
    $('briefCanvas').addEventListener('pointerdown', function (ev) {
      var q = getBriefingQuestion();
      if (!q) return;
      var rect = $('briefCanvas').getBoundingClientRect();
      var nx = Math.max(0.01, Math.min(0.99, (ev.clientX - rect.left) / rect.width));
      var ny = Math.max(0.01, Math.min(0.99, (ev.clientY - rect.top) / rect.height));
      var toast = $('briefLiveFeedbackToast');

      if (q.type === 'reaction') {
        var maxS = getBriefMaxSec(q);
        if (!state.brief.playing && state.brief.elapsedSec >= maxS - 0.12) {
          restartBriefingMedia(true);
        } else {
          state.brief.playing = !state.brief.playing;
          updateBriefSliderUI(maxS, q);
          drawBriefingFrame(q);
        }
      } else {
        for (var i = 0; i < state.brief.clicks.length; i++) {
          var prev = state.brief.clicks[i];
          if (Math.hypot(nx - prev.x, (ny - prev.y) * (9 / 16)) < 0.045) {
            state.brief.clicks.splice(i, 1);
            if (toast) toast.style.display = 'none';
            drawBriefingFrame(q);
            return;
          }
        }
        var matchedHz = null;
        var bestD = 999;
        (q.hazards || []).forEach(function (hz) {
          var tx = typeof hz._screenX === 'number' ? hz._screenX : hz.x;
          var ty = typeof hz._screenY === 'number' ? hz._screenY : hz.y;
          var d = Math.hypot(nx - tx, (ny - ty) * (9 / 16));
          if (d <= 0.115 && d < bestD) { bestD = d; matchedHz = hz; }
        });
        state.brief.clicks.push({ x: nx, y: ny, matchedHazardId: matchedHz ? matchedHz.id : null });
        if (toast) {
          toast.style.display = 'block';
          toast.className = matchedHz ? 'banner ok' : 'banner warn';
          toast.innerHTML = matchedHz
            ? '<strong>인지 확인 (' + state.brief.clicks.length + '번):</strong> ' + matchedHz.label
            : '<strong>위치 표시됨 (' + state.brief.clicks.length + '번):</strong> 위험 위치가 맞는지 다시 확인해 보세요.';
        }
        drawBriefingFrame(q);
      }
    });
  }

  /* ------------------------------------------------------------------
   * TAB 4: 문항 비주얼 편집기 & 클라우드 설정 배포
   * ------------------------------------------------------------------ */
  function populateSettingsForm() {
    var s = state.settings;
    $('cfgApiUrlInput').value = Sync.isCloudConfigured() ? Sync.getApiUrl() : '';
    $('setReactionSec').value = s.reactionDurationSec || 8;
    $('setHotspotSec').value = s.hotspotTimeLimitSec || 25;
    $('setMaxEarly').value = s.maxEarlyClicksAllowed ?? 1;
    $('setExtraClicks').value = s.extraHotspotClicksAllowed ?? 1;
    $('setFbPre').value = String(!!s.showFeedbackOnPre);
    $('setFbPost').value = String(!!s.showFeedbackOnPost);
  }

  function collectSettingsFromForm() {
    return {
      reactionDurationSec: Number($('setReactionSec').value) || 8,
      hotspotTimeLimitSec: Number($('setHotspotSec').value) || 25,
      maxEarlyClicksAllowed: Number($('setMaxEarly').value || 0),
      extraHotspotClicksAllowed: Number($('setExtraClicks').value || 0),
      showFeedbackOnPre: $('setFbPre').value === 'true',
      showFeedbackOnPost: $('setFbPost').value === 'true',
      requireAgeGroup: true
    };
  }

  function bindEditorEvents() {
    $('pingServerBtn').addEventListener('click', function () {
      var url = $('cfgApiUrlInput').value.trim();
      var banner = $('serverDiagBanner');
      banner.style.display = 'block';
      if (url.indexOf('https://script.google.com/macros/s/') !== 0) {
        banner.className = 'banner danger';
        banner.textContent = '❌ 올바른 Apps Script 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 입력해 주세요.';
        return;
      }
      Sync.setApiUrlOverride(url);
      banner.className = 'banner info';
      banner.textContent = '⏳ 구글 시트 서버와 연결을 확인하는 중입니다...';

      fetch(url + '?action=ping&t=' + Date.now(), { method: 'GET', redirect: 'follow' })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok) {
            banner.className = 'banner ok';
            banner.innerHTML = '✅ <strong>서버 연결 성공!</strong> 연결된 시트: <strong>' + data.spreadsheetTitle + '</strong> (누적 기록 ' + data.totalRecords + '건)';
            refreshAllRecords();
          } else {
            throw new Error((data && data.error) || '응답 오류');
          }
        })
        .catch(function (err) {
          banner.className = 'banner danger';
          banner.textContent = '❌ 연결 확인 실패 (' + err.message + ') — Apps Script 배포 시 [액세스 권한: 모든 사용자]로 설정했는지 확인하세요.';
        });
    });

    $('saveAllSettingsBtn').addEventListener('click', function () {
      var urlVal = $('cfgApiUrlInput').value.trim();
      if (urlVal.indexOf('https://script.google.com/macros/s/') === 0) {
        Sync.setApiUrlOverride(urlVal);
      }
      state.settings = collectSettingsFromForm();
      var banner = $('serverDiagBanner');
      banner.style.display = 'block';
      banner.className = 'banner info';
      banner.textContent = '⏳ 문항과 설정을 저장하는 중입니다...';

      Sync.pushConfigToCloud(state.bank, state.settings).then(function (res) {
        if (res && res.ok) {
          banner.className = 'banner ok';
          banner.textContent = '✅ 중앙 서버(Google Sheets) 및 로컬에 저장 완료! 이제 QR로 접속하는 모든 교육생 스마트폰에 변경된 문항·설정이 즉시 적용됩니다.';
        } else {
          banner.className = 'banner ok';
          banner.textContent = '✅ 현재 브라우저에 저장되었습니다! (전 교육생 스마트폰 공통 적용을 원하시면 Google Apps Script URL을 연결하거나 questions.json을 다운로드해 GitHub에 반영하세요.)';
        }
      });
    });

    $('downloadJsonBtn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state.bank, null, 2)], { type: 'application/json;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'questions.json';
      a.click();
    });

    $('resetDefaultBankBtn').addEventListener('click', function () {
      if (!confirm('수정한 문항과 설정을 초기 기본 40문항 상태로 복원하시겠습니까?')) return;
      Sync.resetLocalCustomization();
      location.reload();
    });

    $('editorVehicleSelect').addEventListener('change', function () {
      state.edVehicle = $('editorVehicleSelect').value;
      state.edQIdx = 0;
      state.edHotspotIdx = 0;
      renderEditorQuestionList();
      renderEditorDetail();
    });

    // 필터/모달 이벤트 바인딩 (실시간 관제 & 기수 PDF 보고서 포함)
    if ($('liveExpectedCount')) {
      $('liveExpectedCount').addEventListener('change', renderDashboardAnalytics);
    }
    if ($('liveMonitorToggleBtn')) {
      $('liveMonitorToggleBtn').addEventListener('click', function () {
        state.livePollActive = !state.livePollActive;
        if (state.livePollTimer) {
          clearInterval(state.livePollTimer);
          state.livePollTimer = null;
        }
        if (state.livePollActive) {
          $('liveMonitorToggleBtn').textContent = '실시간 자동갱신 ON (15초)';
          $('liveMonitorToggleBtn').style.background = '#dcfce7';
          $('liveMonitorToggleBtn').style.color = '#15803d';
          var runLivePoll = function () {
            if (typeof document !== 'undefined' && document.hidden) return;
            var selCohort = $('fltCohort') ? $('fltCohort').value : 'ALL';
            refreshAllRecords(selCohort && selCohort !== 'ALL' ? { cohortKey: selCohort } : undefined);
          };
          runLivePoll();
          state.livePollTimer = setInterval(runLivePoll, 15000);
        } else {
          $('liveMonitorToggleBtn').textContent = '실시간 자동갱신 OFF';
          $('liveMonitorToggleBtn').style.background = '';
          $('liveMonitorToggleBtn').style.color = '#0369a1';
        }
      });
    }
    if ($('printCohortReportBtn')) {
      $('printCohortReportBtn').addEventListener('click', openCohortPrintReportModal);
    }
    if ($('closeCohortReportBtn')) {
      $('closeCohortReportBtn').addEventListener('click', function () {
        $('cohortReportModal').classList.remove('open');
      });
    }
    if ($('execCohortPrintBtn')) {
      $('execCohortPrintBtn').addEventListener('click', function () {
        document.body.classList.add('printing-cohort-report');
        setTimeout(function () {
          window.print();
          setTimeout(function () {
            document.body.classList.remove('printing-cohort-report');
          }, 500);
        }, 60);
      });
    }

    // 문항 텍스트/속성 실시간 반영
    ['edTitle', 'edWeather', 'edSpeed', 'edOnsetSec', 'edReactionZone', 'edCueLabel', 'edSituation', 'edPrecursor', 'edExplanation', 'edVideoUrl'].forEach(function (id) {
      if (!$(id)) return;
      $(id).addEventListener('input', syncCurrentQuestionFromInputs);
      $(id).addEventListener('change', syncCurrentQuestionFromInputs);
    });

    // 미리보기 캔버스 클릭 → 위험 좌표 즉시 이동
    $('editorCanvas').addEventListener('pointerdown', function (ev) {
      var q = getCurrentEditQuestion();
      if (!q) return;
      var rect = $('editorCanvas').getBoundingClientRect();
      var nx = Number(((ev.clientX - rect.left) / rect.width).toFixed(3));
      var ny = Number(((ev.clientY - rect.top) / rect.height).toFixed(3));

      if (q.type === 'reaction') {
        if (!q.cueActor) q.cueActor = { kind: 'ped_phone', preX: nx, preY: ny, postX: nx, postY: ny, label: q.title };
        q.cueActor.postX = nx;
        q.cueActor.postY = ny;
      } else {
        if (!Array.isArray(q.hazards) || !q.hazards.length) return;
        var target = q.hazards[state.edHotspotIdx] || q.hazards[0];
        target.x = nx;
        target.y = ny;
        renderHotspotRows(q);
      }
      redrawEditorCanvas();
    });

    $('edAddHotspotBtn').addEventListener('click', function () {
      var q = getCurrentEditQuestion();
      if (!q || q.type !== 'hotspot') return;
      q.hazards = q.hazards || [];
      q.hazards.push({
        id: 'h' + (Date.now() % 10000),
        x: 0.55,
        y: 0.52,
        r: 0.085,
        zone: 'front',
        riskType: 'latent',
        actor: 'ped_curb',
        label: '신규 위험 요소'
      });
      state.edHotspotIdx = q.hazards.length - 1;
      renderHotspotRows(q);
      redrawEditorCanvas();
    });

    // 현장 사진 업로드 → 960x540 자동 압축 DataURL 변환
    $('edImageFile').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (loadEv) {
        var img = new Image();
        img.onload = function () {
          var off = document.createElement('canvas');
          off.width = 960;
          off.height = 540;
          var octx = off.getContext('2d');
          octx.drawImage(img, 0, 0, 960, 540);
          var q = getCurrentEditQuestion();
          if (q) {
            q.customImageUrl = off.toDataURL('image/jpeg', 0.78);
            redrawEditorCanvas();
          }
        };
        img.src = loadEv.target.result;
      };
      reader.readAsDataURL(file);
    });

    $('edClearImageBtn').addEventListener('click', function () {
      var q = getCurrentEditQuestion();
      if (q) {
        delete q.customImageUrl;
        $('edImageFile').value = '';
        redrawEditorCanvas();
      }
    });

    if ($('edVideoLocalFile')) {
      $('edVideoLocalFile').addEventListener('change', function (ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        var q = getCurrentEditQuestion();
        if (!q) return;
        var blobUrl = URL.createObjectURL(file);
        q.media = Object.assign({}, q.media || {}, { type: 'video', videoUrl: blobUrl });
        if ($('edVideoUrl')) $('edVideoUrl').value = blobUrl;
        if (Scene.preloadVideo) {
          var vRec = Scene.preloadVideo(blobUrl);
          if (vRec && vRec.el) {
            vRec.el.addEventListener('loadeddata', function () { redrawEditorCanvas(); }, { once: true });
          }
        }
        setTimeout(redrawEditorCanvas, 260);
      });
    }

    if ($('edClearVideoBtn')) {
      $('edClearVideoBtn').addEventListener('click', function () {
        var q = getCurrentEditQuestion();
        if (q) {
          delete q.videoUrl;
          if (q.media) delete q.media.videoUrl;
          if ($('edVideoUrl')) $('edVideoUrl').value = '';
          if ($('edVideoLocalFile')) $('edVideoLocalFile').value = '';
          redrawEditorCanvas();
        }
      });
    }
  }

  /**
   * 실시간 강의실 출석번호별 응시 현황판 (1번~정원 번호 타일)
   */
  function renderLiveClassroomBoard(cohortRecords, rawCohortRecords) {
    var grid = $('liveSeatGrid');
    var meta = $('liveMonitorMeta');
    var missBanner = $('liveMissingBanner');
    var overflowBox = $('liveOverflowSeats');
    if (!grid || !meta) return;
    var expected = Math.max(5, Math.min(60, parseInt(($('liveExpectedCount') && $('liveExpectedCount').value) || '36', 10) || 36));
    var rawList = Array.isArray(rawCohortRecords) ? rawCohortRecords : (cohortRecords || []);

    var byNo = {};
    var rawByNo = {};
    var maxSeenNo = 0;
    (cohortRecords || []).forEach(function (r) {
      var n = parseInt(r.studentNo, 10);
      if (!n || n <= 0) return;
      if (n > maxSeenNo) maxSeenNo = n;
      if (!byNo[n]) byNo[n] = { pre: false, post: false };
      if (r.phase === 'pre') byNo[n].pre = true;
      if (r.phase === 'post') byNo[n].post = true;
    });
    rawList.forEach(function (r) {
      var n = parseInt(r.studentNo, 10);
      if (!n || n <= 0) return;
      if (!rawByNo[n]) rawByNo[n] = [];
      rawByNo[n].push(r);
    });

    var limit = expected;
    var cntBoth = 0, cntPreOnly = 0, cntPostOnly = 0, cntNone = 0, cntDup = 0;
    var missPreList = [], missPostList = [];
    var hasAnyPost = (cohortRecords || []).some(function (r) { return r.phase === 'post'; });
    var html = '';
    for (var i = 1; i <= limit; i++) {
      var st = byNo[i] || { pre: false, post: false };
      var seatRaws = rawByNo[i] || [];
      var preRawCnt = seatRaws.filter(function (x) { return x.phase !== 'post'; }).length;
      var postRawCnt = seatRaws.filter(function (x) { return x.phase === 'post'; }).length;
      var isDup = preRawCnt > 1 || postRawCnt > 1;
      if (isDup) cntDup++;

      var cls = 'none';
      var lbl = '미제출';
      if (st.pre && st.post) { cls = 'both'; lbl = '전·후✓'; cntBoth++; }
      else if (st.pre) { cls = 'pre'; lbl = '사전✓'; cntPreOnly++; }
      else if (st.post) { cls = 'post'; lbl = '사후✓'; cntPostOnly++; }
      else { cntNone++; }

      if (!st.pre) missPreList.push(i);
      if (hasAnyPost && !st.post) missPostList.push(i);

      html += '<button type="button" class="seat-tile seat-tile-btn ' + cls + (isDup ? ' is-dup' : '') + '" data-edit-seat="' + i + '" title="' + i + '번 교육생: ' + lbl + (isDup ? ' (중복 제출)' : '') + ' — 클릭하여 수정">' +
        '<strong>' + i + '</strong><span>' + lbl + '</span>' +
        (isDup ? '<em class="seat-dup-badge">중복</em>' : '') +
        '</button>';
    }
    grid.innerHTML = html;

    // 정원 외 번호(오입력 의심: 예 51번, 1965번) 별도 표시
    if (overflowBox) {
      var overflowNos = Object.keys(rawByNo).map(function (x) { return parseInt(x, 10); }).filter(function (n) { return n > limit; }).sort(function (a, b) { return a - b; });
      if (overflowNos.length) {
        overflowBox.style.display = 'flex';
        overflowBox.innerHTML = '<strong style="color:#b91c1c;">정원 외 입력 번호(오입력 확인):</strong> ' +
          overflowNos.map(function (n) {
            return '<button type="button" class="btn-secondary" data-edit-seat="' + n + '" style="padding:3px 9px; font-size:12.5px; border-color:#ef4444; color:#b91c1c; font-weight:800;">' + n + '번 (' + rawByNo[n].length + '건)</button>';
          }).join(' ');
      } else {
        overflowBox.style.display = 'none';
        overflowBox.innerHTML = '';
      }
    }

    // 타일 클릭 -> 상세·중복정리·재매칭 수정 모달 열기
    var clickTargets = [];
    Array.prototype.forEach.call(grid.querySelectorAll('[data-edit-seat]'), function (el) { clickTargets.push(el); });
    if (overflowBox) {
      Array.prototype.forEach.call(overflowBox.querySelectorAll('[data-edit-seat]'), function (el) { clickTargets.push(el); });
    }
    clickTargets.forEach(function (el) {
      el.addEventListener('click', function () {
        var sNo = parseInt(el.getAttribute('data-edit-seat'), 10);
        openSeatEditModal(sNo, rawByNo[sNo] || []);
      });
    });

    if (missBanner) {
      var activeMiss = hasAnyPost ? missPostList : missPreList;
      if ((cohortRecords || []).length > 0 && activeMiss.length > 0 && activeMiss.length <= 36) {
        missBanner.style.display = 'block';
        var labelPhase = hasAnyPost ? '교육 후 미제출' : '교육 전 미제출';
        var previewNos = activeMiss.slice(0, 18).map(function (n) { return n + '번'; }).join(', ') + (activeMiss.length > 18 ? ' 외 ' + (activeMiss.length - 18) + '명' : '');
        missBanner.innerHTML = '<strong>' + labelPhase + ' (' + activeMiss.length + '명):</strong> ' + previewNos;
      } else {
        missBanner.style.display = 'none';
      }
    }

    var nowTime = new Date().toTimeString().slice(0, 8);
    meta.innerHTML = '정원 <strong>' + limit + '명</strong> 기준 · 전·후 완료 <strong style="color:#15803d;">' + cntBoth + '명</strong> · 사전만 완료 <strong style="color:#1d4ed8;">' + cntPreOnly + '명</strong> · 사후만 완료 <strong style="color:#0f766e;">' + cntPostOnly + '명</strong> · 미제출 <strong style="color:#b91c1c;">' + cntNone + '명</strong>' + (cntDup ? ' · 중복 <strong style="color:#dc2626;">' + cntDup + '개 좌석</strong>' : '') + ' (갱신 ' + nowTime + ')';
  }

  function openSeatEditModal(seatNo, recordsForSeat) {
    var modal = $('seatEditModal');
    var titleEl = $('seatEditTitle');
    var listEl = $('seatEditRecordsList');
    if (!modal || !titleEl || !listEl) return;
    titleEl.textContent = seatNo + '번 교육생 기록 확인 · 오입력 수정 (' + recordsForSeat.length + '건)';
    if (!recordsForSeat.length) {
      listEl.innerHTML = '<div class="banner info">아직 ' + seatNo + '번으로 제출된 기록이 없습니다.</div>';
      modal.classList.add('open');
      return;
    }
    var sorted = recordsForSeat.slice(0).sort(function (a, b) {
      return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
    });
    var html = sorted.map(function (r, idx) {
      var phLbl = r.phase === 'post' ? '교육 후' : '교육 전';
      var tStr = r.submittedAt ? String(r.submittedAt).slice(11, 19) : '-';
      var sc = (r.summary && r.summary.totalScore != null) ? r.summary.totalScore + '점' : '-';
      return '<div class="seat-edit-row" data-sub-id="' + r.submissionId + '">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">' +
          '<div><span class="badge ' + (r.phase === 'post' ? 'ok' : 'pre') + '">' + phLbl + '</span> <strong>' + (r.cohortLabel || '') + '</strong> · 점수 <strong>' + sc + '</strong> · 시각 ' + tStr + '</div>' +
          '<button type="button" class="btn-danger" data-seat-del="' + r.submissionId + '" style="padding:5px 10px; font-size:12px;">기록 삭제</button>' +
        '</div>' +
        '<div class="seat-edit-inputs">' +
          '<label>번호 <input type="number" min="1" max="200" data-f-no value="' + (r.studentNo || '') + '" /></label>' +
          '<label>나이 <input type="number" min="15" max="99" data-f-age value="' + (r.age || '') + '" /></label>' +
          '<label>단계 <select data-f-phase><option value="pre"' + (r.phase !== 'post' ? ' selected' : '') + '>교육 전</option><option value="post"' + (r.phase === 'post' ? ' selected' : '') + '>교육 후</option></select></label>' +
          '<button type="button" class="btn-primary" data-seat-save="' + r.submissionId + '" style="width:auto; padding:8px 14px; font-size:13px;">저장·재매칭</button>' +
        '</div>' +
      '</div>';
    }).join('');
    listEl.innerHTML = html;

    Array.prototype.forEach.call(listEl.querySelectorAll('[data-seat-save]'), function (btn) {
      btn.addEventListener('click', function () {
        var subId = btn.getAttribute('data-seat-save');
        var rowEl = btn.closest('.seat-edit-row');
        var newNo = rowEl.querySelector('[data-f-no]').value.trim();
        var newAge = rowEl.querySelector('[data-f-age]').value.trim();
        var newPhase = rowEl.querySelector('[data-f-phase]').value;
        btn.disabled = true;
        btn.textContent = '저장 중…';
        Sync.updateRecordMeta(subId, { studentNo: newNo, age: newAge, phase: newPhase }).then(function (res) {
          btn.disabled = false;
          btn.textContent = '저장·재매칭';
          if (res && res.ok) {
            refreshAllRecords().then(function () {
              modal.classList.remove('open');
            });
          } else {
            alert('수정 실패: ' + ((res && res.error) || '서버 연결 또는 비밀번호를 확인하세요.'));
          }
        });
      });
    });

    Array.prototype.forEach.call(listEl.querySelectorAll('[data-seat-del]'), function (btn) {
      btn.addEventListener('click', function () {
        var subId = btn.getAttribute('data-seat-del');
        if (!confirm('이 제출 기록을 영구 삭제하시겠습니까?')) return;
        Sync.deleteRecordById(subId).then(function () {
          refreshAllRecords().then(function () {
            modal.classList.remove('open');
          });
        });
      });
    });
    modal.classList.add('open');
  }

  function renderWeakTop3Cards(qRows) {
    var box = $('cohortWeakTop3List');
    if (!box) return;
    if (!qRows || !qRows.length) {
      box.innerHTML = '<div style="color:#64748b; font-size:13px;">데이터를 불러오면 취약 문항 TOP 3가 자동 표시됩니다.</div>';
      return;
    }
    var sorted = qRows.slice(0).sort(function (a, b) {
      var pa = a.runs ? (a.earnedRatioSum / a.runs) : 1;
      var pb = b.runs ? (b.earnedRatioSum / b.runs) : 1;
      return pa - pb;
    }).slice(0, 3);

    box.innerHTML = sorted.map(function (qr, idx) {
      var hitPct = qr.runs ? Math.round((qr.earnedRatioSum / qr.runs) * 100) : 0;
      var avgSec = qr.msList.length ? (qr.msList.reduce(function (a, b) { return a + b; }, 0) / qr.msList.length / 1000).toFixed(2) + '초' : '-';
      var vShort = Sync.getVehicleMeta(qr.vehicleId).shortName;
      return '<button type="button" class="weak-top3-card" data-top3-veh="' + qr.vehicleId + '" data-top3-qidx="' + (qr.qNo - 1) + '">' +
        '<div class="weak-rank">취약 ' + (idx + 1) + '위 · ' + vShort + ' ' + qr.qNo + '번</div>' +
        '<div class="weak-title">' + qr.title + '</div>' +
        '<div class="weak-metrics">인지율 <strong>' + hitPct + '%</strong> · 평균 ' + avgSec + ' · 클릭해 해설 열기 ▶</div>' +
      '</button>';
    }).join('');

    Array.prototype.forEach.call(box.querySelectorAll('[data-top3-veh]'), function (btn) {
      btn.addEventListener('click', function () {
        openQuestionInBriefing(btn.getAttribute('data-top3-veh'), 'q_' + btn.getAttribute('data-top3-qidx'));
      });
    });
  }

  function openOutcomeSlideModal() {
    var modal = $('outcomeSlideModal');
    var body = $('outcomeSlideBody');
    if (!modal || !body) return;
    var vFlt = $('fltVehicle').value;
    var cFlt = $('fltCohort').value;
    var deduped = deduplicateLatestPerPhase(state.records).filter(function (r) {
      if ($('fltExcludeTest').checked && isTestCohortRecord(r)) return false;
      if (vFlt !== 'all' && r.vehicleId !== vFlt) return false;
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return false;
      return true;
    });
    var preList = deduped.filter(function (r) { return r.phase === 'pre'; });
    var postList = deduped.filter(function (r) { return r.phase === 'post'; });
    function avgOf(arr, fn) {
      var vs = arr.map(fn).filter(function (x) { return typeof x === 'number' && !isNaN(x); });
      return vs.length ? vs.reduce(function (a, b) { return a + b; }, 0) / vs.length : null;
    }
    var preSc = avgOf(preList, function (r) { return r.summary && r.summary.totalScore; });
    var postSc = avgOf(postList, function (r) { return r.summary && r.summary.totalScore; });
    var preRt = avgOf(preList, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
    var postRt = avgOf(postList, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
    var scDiff = (preSc !== null && postSc !== null) ? (postSc - preSc) : null;
    var rtDiff = (preRt !== null && postRt !== null) ? ((preRt - postRt) / 1000) : null;
    var titleTxt = cFlt !== 'all' ? cFlt : (vFlt !== 'all' ? Sync.getVehicleMeta(vFlt).name : '전체 기수');

    // 영역별 전/후 인지율 비교 막대
    var zHtml = Object.keys(cfg.ZONES).map(function (zk) {
      var meta = cfg.ZONES[zk];
      function zPct(list) {
        var t = 0, h = 0;
        list.forEach(function (r) {
          var s = r.summary && r.summary.zoneStats && r.summary.zoneStats[zk];
          if (s) { t += s.total || 0; h += s.hits || 0; }
        });
        return t ? Math.round((h / t) * 100) : null;
      }
      var p1 = zPct(preList), p2 = zPct(postList);
      var diffStr = (p1 !== null && p2 !== null) ? ((p2 - p1 >= 0 ? '+' : '') + (p2 - p1) + '%p') : '-';
      return '<div class="slide-zone-row">' +
        '<div class="slide-zone-label">' + meta.short + '</div>' +
        '<div class="slide-zone-bars">' +
          '<div class="slide-bar pre" style="width:' + (p1 || 0) + '%;"><span>전 ' + (p1 !== null ? p1 + '%' : '-') + '</span></div>' +
          '<div class="slide-bar post" style="width:' + (p2 || 0) + '%;"><span>후 ' + (p2 !== null ? p2 + '%' : '-') + '</span></div>' +
        '</div>' +
        '<div class="slide-zone-diff">' + diffStr + '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      '<div class="slide-hero">' +
        '<div style="font-size:15px; font-weight:800; color:#93c5fd;">TS 화성교통안전체험교육센터 · ' + titleTxt + '</div>' +
        '<h2 style="margin:6px 0 0; font-size:32px; font-weight:900; color:#fff;">위험예측훈련 교육 전·후 변화 리포트</h2>' +
      '</div>' +
      '<div class="slide-kpi-row">' +
        '<div class="slide-kpi-card"><div class="sk-lbl">종합 안전점수 변화</div><div class="sk-val">' +
          (preSc !== null ? preSc.toFixed(1) : '-') + ' → ' + (postSc !== null ? postSc.toFixed(1) : '-') + '점</div>' +
          '<div class="sk-sub">' + (scDiff !== null ? ((scDiff >= 0 ? '▲ +' : '▼ ') + scDiff.toFixed(1) + '점 향상') : '교육 전/후 동시 응시 시 비교') + '</div></div>' +
        '<div class="slide-kpi-card"><div class="sk-lbl">평균 위험 인지속도</div><div class="sk-val">' +
          (preRt !== null ? (preRt / 1000).toFixed(2) : '-') + ' → ' + (postRt !== null ? (postRt / 1000).toFixed(2) : '-') + '초</div>' +
          '<div class="sk-sub">' + (rtDiff !== null ? (rtDiff >= 0 ? '⚡ ' + rtDiff.toFixed(2) + '초 단축' : '지연 ' + Math.abs(rtDiff).toFixed(2) + '초') : '사전·사후 비교 대기') + '</div></div>' +
        '<div class="slide-kpi-card"><div class="sk-lbl">참여 인원</div><div class="sk-val">전 ' + preList.length + ' / 후 ' + postList.length + '명</div>' +
          '<div class="sk-sub">오늘 배운 방어운전 원칙을 현장에 적용하세요</div></div>' +
      '</div>' +
      '<div class="slide-zones-box">' + zHtml + '</div>';
    modal.classList.add('open');
  }

  /**
   * 원클릭 기수 종합 결과보고서 (A4 공식 보고서 · PDF 저장/인쇄)
   */
  function openCohortPrintReportModal() {
    var vFlt = $('fltVehicle').value;
    var cFlt = $('fltCohort').value;
    var deduped = deduplicateLatestPerPhase(state.records).filter(function (r) {
      if ($('fltExcludeTest').checked && isTestCohortRecord(r)) return false;
      if (vFlt !== 'all' && r.vehicleId !== vFlt) return false;
      if (cFlt !== 'all' && r.cohortKey !== cFlt) return false;
      return true;
    });

    var preList = deduped.filter(function (r) { return r.phase === 'pre'; });
    var postList = deduped.filter(function (r) { return r.phase === 'post'; });
    function avgOf(arr, fn) {
      var vs = arr.map(fn).filter(function (x) { return typeof x === 'number' && !isNaN(x); });
      return vs.length ? vs.reduce(function (a, b) { return a + b; }, 0) / vs.length : null;
    }

    var preScore = avgOf(preList, function (r) { return r.summary && r.summary.totalScore; });
    var postScore = avgOf(postList, function (r) { return r.summary && r.summary.totalScore; });
    var preRt = avgOf(preList, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
    var postRt = avgOf(postList, function (r) { return (r.summary && r.summary.reactionHitCount > 0) ? r.summary.avgReactionMs : null; });
    var preAnt = avgOf(preList, function (r) { return r.summary && typeof r.summary.scoringPointsTotal === 'number' ? r.summary.scoringPointsTotal : null; });
    var postAnt = avgOf(postList, function (r) { return r.summary && typeof r.summary.scoringPointsTotal === 'number' ? r.summary.scoringPointsTotal : null; });

    var cohortTitle = cFlt !== 'all' ? cFlt : (vFlt !== 'all' ? Sync.getVehicleMeta(vFlt).name + ' 전체 기수' : '전 차종 통합 기수');
    var todayStr = Sync.getTodayIso();

    // 연령대별 집계
    var ageBuckets = {};
    deduped.forEach(function (r) {
      var ag = r.ageGroup || '미상';
      if (!ageBuckets[ag]) ageBuckets[ag] = { pre: [], post: [] };
      ageBuckets[ag][r.phase === 'post' ? 'post' : 'pre'].push(r.summary ? r.summary.totalScore : 0);
    });
    var ageRowsHtml = Object.keys(ageBuckets).sort().map(function (ag) {
      var p1 = ageBuckets[ag].pre.length ? (ageBuckets[ag].pre.reduce(function (a, b) { return a + b; }, 0) / ageBuckets[ag].pre.length).toFixed(1) + '점 (' + ageBuckets[ag].pre.length + '명)' : '-';
      var p2 = ageBuckets[ag].post.length ? (ageBuckets[ag].post.reduce(function (a, b) { return a + b; }, 0) / ageBuckets[ag].post.length).toFixed(1) + '점 (' + ageBuckets[ag].post.length + '명)' : '-';
      return '<tr><td><strong>' + ag + '</strong></td><td>' + p1 + '</td><td>' + p2 + '</td></tr>';
    }).join('');

    // 취약 문항 TOP 3 추출
    var qMap = {};
    deduped.forEach(function (r) {
      (r.details || []).forEach(function (d) {
        var k = r.vehicleId + '_' + d.qNo;
        if (!qMap[k]) qMap[k] = { label: Sync.getVehicleMeta(r.vehicleId).shortName + ' ' + d.qNo + '번 · ' + d.title, n: 0, sum: 0 };
        qMap[k].n++;
        qMap[k].sum += d.type === 'reaction' ? (d.hit ? 1 : 0) : (d.targetCount ? d.hitCount / d.targetCount : 0);
      });
    });
    var weakTop3 = Object.keys(qMap).map(function (k) {
      return { label: qMap[k].label, pct: Math.round((qMap[k].sum / qMap[k].n) * 100), n: qMap[k].n };
    }).sort(function (a, b) { return a.pct - b.pct; }).slice(0, 3);

    var weakHtml = weakTop3.length
      ? weakTop3.map(function (w, idx) {
          return '<li style="margin-bottom:5px;"><strong>' + (idx + 1) + '위:</strong> ' + w.label + ' — 평균 인지율 <strong style="color:#b91c1c;">' + w.pct + '%</strong> (' + w.n + '명)</li>';
        }).join('')
      : '<li>데이터가 없습니다.</li>';

    $('cohortReportPrintable').innerHTML =
      '<div style="border:2px solid #0f172a; border-radius:12px; padding:22px 24px; color:#0f172a;">' +
        '<div style="display:flex; justify-content:space-between; align-items:flex-end; border-bottom:3px solid #1e3a8a; padding-bottom:12px; margin-bottom:16px;">' +
          '<div>' +
            '<div style="font-size:12.5px; font-weight:800; color:#1d4ed8;">TS 한국교통안전공단 화성교통안전체험교육센터</div>' +
            '<h2 style="margin:3px 0 0; font-size:22px; font-weight:900;">위험예측훈련 기수 종합 결과보고서</h2>' +
          '</div>' +
          '<div style="text-align:right; font-size:12.5px; color:#475569;">' +
            '<div><strong>대상 기수:</strong> ' + cohortTitle + '</div>' +
            '<div><strong>출력 일자:</strong> ' + todayStr + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:16px;">' +
          '<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px; text-align:center;">' +
            '<div style="font-size:12px; color:#64748b; font-weight:700;">응시 인원 (전 / 후)</div>' +
            '<div style="font-size:19px; font-weight:900; margin-top:4px;">' + preList.length + '명 / ' + postList.length + '명</div>' +
          '</div>' +
          '<div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:12px; text-align:center;">' +
            '<div style="font-size:12px; color:#1e40af; font-weight:700;">평균 종합점수 (전 → 후)</div>' +
            '<div style="font-size:19px; font-weight:900; color:#1d4ed8; margin-top:4px;">' + (preScore != null ? preScore.toFixed(1) : '-') + ' → ' + (postScore != null ? postScore.toFixed(1) : '-') + '점</div>' +
          '</div>' +
          '<div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:12px; text-align:center;">' +
            '<div style="font-size:12px; color:#166534; font-weight:700;">평균 반응시간 (전 → 후)</div>' +
            '<div style="font-size:19px; font-weight:900; color:#15803d; margin-top:4px;">' + (preRt != null ? (preRt / 1000).toFixed(2) + '초' : '-') + ' → ' + (postRt != null ? (postRt / 1000).toFixed(2) + '초' : '-') + '</div>' +
          '</div>' +
          '<div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:12px; text-align:center;">' +
            '<div style="font-size:12px; color:#92400e; font-weight:700;">5점 연속 예측력 (25점 만점)</div>' +
            '<div style="font-size:19px; font-weight:900; color:#b45309; margin-top:4px;">' + (preAnt != null ? preAnt.toFixed(1) : '-') + ' → ' + (postAnt != null ? postAnt.toFixed(1) : '-') + '점</div>' +
          '</div>' +
        '</div>' +
        '<div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:13px 16px; margin-bottom:16px;">' +
          '<div style="font-size:14px; font-weight:900; color:#991b1b; margin-bottom:6px;">⚠️ 기수 공통 취약 문항 TOP 3 (실차 시가지 주행 집중 피드백 대상)</div>' +
          '<ul style="margin:0; padding-left:18px; font-size:13.5px; line-height:1.6;">' + weakHtml + '</ul>' +
        '</div>' +
        '<h4 style="margin:0 0 8px; font-size:14.5px; font-weight:900;">📊 연령대별 교육 전·후 평균 점수 비교</h4>' +
        '<table class="data-table" style="border:1px solid #cbd5e1; margin-bottom:14px;">' +
          '<thead><tr><th>연령대</th><th>교육 전 (Form A)</th><th>교육 후 (Form B)</th></tr></thead>' +
          '<tbody>' + (ageRowsHtml || '<tr><td colspan="3">집계된 데이터가 없습니다.</td></tr>') + '</tbody>' +
        '</table>' +
        '<div style="font-size:12px; color:#64748b; text-align:right; border-top:1px solid #e2e8f0; padding-top:8px;">' +
          '본 보고서는 TS 화성교통안전체험교육센터 위험예측훈련 시스템(HPT v15.0 · Part 1 동적 반응 / Part 2 위험 탐색 분리 집계)에서 자동 생성되었습니다.' +
        '</div>' +
      '</div>';

    $('cohortReportModal').classList.add('open');
  }

  function getCurrentEditQuestion() {
    var list = (state.bank.vehicles && state.bank.vehicles[state.edVehicle]) || [];
    return list[state.edQIdx] || null;
  }

  function renderEditorQuestionList() {
    var wrap = $('editorQuestionList');
    wrap.innerHTML = '';
    var list = (state.bank.vehicles && state.bank.vehicles[state.edVehicle]) || [];
    list.forEach(function (q, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-list-item' + (idx === state.edQIdx ? ' active' : '');
      btn.innerHTML =
        '<div style="font-size:12px;font-weight:800;color:' + (q.type === 'reaction' ? '#b45309' : '#6d28d9') + ';">' +
          q.no + '번 · ' + (q.type === 'reaction' ? '⚡ 인지반응' : '🎯 위치탐색 (' + (q.hazards || []).length + '곳)') +
        '</div>' +
        '<div style="font-size:13px;font-weight:700;margin-top:2px;">' + q.title + '</div>';
      btn.addEventListener('click', function () {
        state.edQIdx = idx;
        state.edHotspotIdx = 0;
        renderEditorQuestionList();
        renderEditorDetail();
      });
      wrap.appendChild(btn);
    });
  }

  function renderEditorDetail() {
    var q = getCurrentEditQuestion();
    if (!q) return;

    $('edTitle').value = q.title || '';
    $('edWeather').value = (q.env && q.env.weather) || 'day';
    $('edSpeed').value = (q.env && q.env.speedKmh) || 40;
    if ($('edVideoUrl')) $('edVideoUrl').value = (q.media && q.media.videoUrl) || q.videoUrl || '';
    if ($('edSituation')) $('edSituation').value = q.situation || '';
    if ($('edPrecursor')) $('edPrecursor').value = q.precursor || '';
    $('edExplanation').value = q.explanation || '';

    if (q.type === 'reaction') {
      $('edReactionFields').style.display = 'grid';
      $('edHotspotFields').style.display = 'none';
      $('edOnsetSec').value = q.onsetSec || 3.0;
      $('edReactionZone').value = q.hazardZone || 'front';
      $('edCueLabel').value = (q.cueActor && q.cueActor.label) || '';
      $('editorCanvasHint').textContent = '💡 위 미리보기 화면을 클릭하면 돌발 위험이 출현하는 목표 지점이 즉시 변경됩니다.';
    } else {
      $('edReactionFields').style.display = 'none';
      $('edHotspotFields').style.display = 'block';
      $('editorCanvasHint').textContent = '💡 아래 위험 목록에서 항목을 고른 뒤 위 미리보기 화면을 클릭하면 해당 위험 위치(x, y)가 이동합니다.';
      renderHotspotRows(q);
    }

    redrawEditorCanvas();
  }

  function renderHotspotRows(q) {
    var wrap = $('edHotspotList');
    wrap.innerHTML = '';
    (q.hazards || []).forEach(function (hz, idx) {
      var active = idx === state.edHotspotIdx;
      var box = document.createElement('div');
      box.style.cssText = 'padding:10px; border-radius:10px; margin-bottom:8px; background:#fff; border:2px solid ' + (active ? '#2563eb' : '#e2e8f0') + ';';
      box.innerHTML =
        '<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">' +
          '<button type="button" class="btn-secondary" data-sel="' + idx + '" style="padding:4px 10px; font-size:12px;">' +
            (active ? '● 선택됨 (위험' + (idx + 1) + ')' : '위험' + (idx + 1) + ' 위치편집') +
          '</button>' +
          '<select data-zone="' + idx + '" style="padding:5px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px;">' +
            '<option value="front"' + (hz.zone === 'front' ? ' selected' : '') + '>전방 주시</option>' +
            '<option value="right_blind"' + (hz.zone === 'right_blind' ? ' selected' : '') + '>우측 사각·보도</option>' +
            '<option value="left_blind"' + (hz.zone === 'left_blind' ? ' selected' : '') + '>좌측·대향차선</option>' +
            '<option value="mirror"' + (hz.zone === 'mirror' ? ' selected' : '') + '>사이드·룸미러</option>' +
          '</select>' +
          '<select data-risk="' + idx + '" style="padding:5px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px;">' +
            '<option value="visible"' + (hz.riskType === 'visible' ? ' selected' : '') + '>현존 위험</option>' +
            '<option value="latent"' + (hz.riskType === 'latent' ? ' selected' : '') + '>잠재·은폐 위험</option>' +
          '</select>' +
          '<span style="font-size:12px;color:#64748b;">좌표(' + Math.round(hz.x * 100) + '%, ' + Math.round(hz.y * 100) + '%)</span>' +
          '<button type="button" class="btn-danger" data-rm="' + idx + '" style="margin-left:auto; padding:4px 9px; font-size:12px;">삭제</button>' +
        '</div>' +
        '<input type="text" data-lbl="' + idx + '" value="' + String(hz.label || '').replace(/"/g, '&quot;') + '" style="width:100%; padding:7px 9px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;" />';

      box.querySelector('[data-sel]').addEventListener('click', function () {
        state.edHotspotIdx = idx;
        renderHotspotRows(q);
      });
      box.querySelector('[data-zone]').addEventListener('change', function (e) {
        hz.zone = e.target.value;
        redrawEditorCanvas();
      });
      box.querySelector('[data-risk]').addEventListener('change', function (e) {
        hz.riskType = e.target.value;
      });
      box.querySelector('[data-lbl]').addEventListener('input', function (e) {
        hz.label = e.target.value;
      });
      box.querySelector('[data-rm]').addEventListener('click', function () {
        if ((q.hazards || []).length <= 1) {
          alert('최소 1개 이상의 위험 요소가 필요합니다.');
          return;
        }
        q.hazards.splice(idx, 1);
        state.edHotspotIdx = 0;
        renderHotspotRows(q);
        renderEditorQuestionList();
        redrawEditorCanvas();
      });
      wrap.appendChild(box);
    });
  }

  function syncCurrentQuestionFromInputs() {
    var q = getCurrentEditQuestion();
    if (!q) return;
    q.title = $('edTitle').value;
    q.env = q.env || {};
    q.env.weather = $('edWeather').value;
    q.env.speedKmh = Number($('edSpeed').value) || 40;
    if ($('edVideoUrl')) {
      var vUrlVal = $('edVideoUrl').value.trim();
      if (vUrlVal) {
        q.media = Object.assign({}, q.media || {}, { type: 'video', videoUrl: vUrlVal });
        if (Scene.preloadVideo) Scene.preloadVideo(vUrlVal);
      } else {
        delete q.videoUrl;
        if (q.media) delete q.media.videoUrl;
      }
    }
    if ($('edSituation')) q.situation = $('edSituation').value;
    if ($('edPrecursor')) q.precursor = $('edPrecursor').value;
    q.explanation = $('edExplanation').value;

    if (q.type === 'reaction') {
      q.onsetSec = Number($('edOnsetSec').value) || 3.0;
      q.hazardZone = $('edReactionZone').value;
      if (q.cueActor) q.cueActor.label = $('edCueLabel').value;
    }
    renderEditorQuestionList();
    redrawEditorCanvas();
  }

  function redrawEditorCanvas() {
    var q = getCurrentEditQuestion();
    if (!q) return;
    Scene.renderScene($('editorCanvas'), state.edVehicle, q, {
      elapsedSec: 4.5,
      editorMode: true
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
