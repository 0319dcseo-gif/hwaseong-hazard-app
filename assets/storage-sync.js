/**
 * 화성교통안전체험교육센터 위험예측훈련 — 데이터 정규화 · 로컬/클라우드(Google Sheets) 동기화 모듈
 */
(function () {
  'use strict';

  var LS_RECORDS = 'hwaseong_hpt_records_v2';
  var LS_PENDING = 'hwaseong_hpt_pending_v2';
  var LS_CUSTOM_BANK = 'hwaseong_hpt_custom_bank_v2';
  var LS_CUSTOM_SETTINGS = 'hwaseong_hpt_custom_settings_v2';
  var LS_ADMIN_URL_OVERRIDE = 'hwaseong_hpt_api_url_v2';
  var LS_TRAINEE_PROFILE = 'hwaseong_hpt_trainee_profile_v1';
  var LS_DEVICE_ID = 'hwaseong_hpt_device_id_v1';
  var LS_QUIZ_DRAFT = 'hwaseong_hpt_quiz_draft_v1';

  function getConfig() {
    return window.HAZARD_CONFIG || {};
  }

  function getApiUrl() {
    var ov = localStorage.getItem(LS_ADMIN_URL_OVERRIDE);
    if (ov && ov.indexOf('https://script.google.com/macros/s/') === 0) return ov.trim();
    var cfgUrl = (getConfig().API_URL || '').trim();
    return cfgUrl;
  }

  function setApiUrlOverride(url) {
    if (!url) localStorage.removeItem(LS_ADMIN_URL_OVERRIDE);
    else localStorage.setItem(LS_ADMIN_URL_OVERRIDE, url.trim());
  }

  function isCloudConfigured() {
    var url = getApiUrl();
    return (
      typeof url === 'string' &&
      url.indexOf('https://script.google.com/macros/s/') === 0 &&
      url.indexOf('YOUR_GOOGLE_APPS_SCRIPT') === -1
    );
  }

  function getTodayIso() {
    var d = new Date();
    return (
      d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  /**
   * "0", "48", "048", "48기" -> 숫자 문자열 ("0", "48") 정규화
   */
  function normalizeNumberInput(raw) {
    var digits = String(raw == null ? '' : raw).replace(/[^0-9]/g, '');
    if (!digits) return '';
    return String(parseInt(digits, 10));
  }

  function getVehicleMeta(vehicleId) {
    var list = getConfig().VEHICLES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === vehicleId) return list[i];
    }
    return { id: vehicleId || 'bus', name: '버스 과정', shortName: '버스', icon: '🚌' };
  }

  function buildCohortKey(year, vehicleId, cohortNo) {
    var y = String(year || new Date().getFullYear());
    var c = normalizeNumberInput(cohortNo);
    if (c === '') c = '1';
    return y + '-' + (vehicleId || 'bus') + '-' + c;
  }

  function formatCohortLabel(year, vehicleId, cohortNo) {
    var v = getVehicleMeta(vehicleId);
    var c = normalizeNumberInput(cohortNo);
    if (c === '0') {
      return '🧪 ' + year + ' - 0기 [테스트] (' + v.shortName + ')';
    }
    return year + ' - ' + c + '기 (' + v.shortName + ')';
  }

  function formatStudentCode(year, cohortNo, studentNo) {
    return String(year || '') + ' - ' + normalizeNumberInput(cohortNo) + ' - ' + normalizeNumberInput(studentNo);
  }

  /* ------------------------------------------------------------------
   * 설정 및 문항 DB 로드/저장
   * ------------------------------------------------------------------ */
  function getEffectiveSettings() {
    var base = Object.assign({}, getConfig().DEFAULT_SETTINGS || {});
    try {
      var saved = JSON.parse(localStorage.getItem(LS_CUSTOM_SETTINGS) || 'null');
      if (saved && typeof saved === 'object') {
        Object.assign(base, saved);
      }
    } catch (e) {}
    return base;
  }

  function getEffectiveQuestionBank() {
    var def = window.DEFAULT_QUESTION_BANK || { vehicles: {}, examples: {} };
    try {
      var saved = JSON.parse(localStorage.getItem(LS_CUSTOM_BANK) || 'null');
      if (saved && saved.vehicles) {
        // 기본 DB 메이저/실사 버전이 업그레이드되었으면 구버전(3D) 로컬 캐시를 자동 갱신
        if (def.version && saved.version !== def.version) {
          localStorage.removeItem(LS_CUSTOM_BANK);
          return JSON.parse(JSON.stringify(def));
        }
        if (!saved.examples && def.examples) {
          saved.examples = JSON.parse(JSON.stringify(def.examples));
        }
        // 기존 커스텀 저장본에도 신규 situation / precursor 해설 및 실사 media URL이 비어 있으면 자동 보완
        Object.keys(saved.vehicles).forEach(function (vid) {
          var defList = (def.vehicles && def.vehicles[vid]) || [];
          (saved.vehicles[vid] || []).forEach(function (q, idx) {
            var dq = defList[idx];
            if (dq) {
              if (!q.situation && dq.situation) q.situation = dq.situation;
              if (!q.precursor && dq.precursor) q.precursor = dq.precursor;
              if ((!q.media || (!q.media.videoUrl && !q.media.imageUrl)) && dq.media) {
                q.media = JSON.parse(JSON.stringify(dq.media));
              }
              if (dq.postVariant && dq.postVariant.media) {
                if (!q.postVariant) q.postVariant = JSON.parse(JSON.stringify(dq.postVariant));
                else if (!q.postVariant.media || (!q.postVariant.media.videoUrl && !q.postVariant.media.imageUrl)) {
                  q.postVariant.media = JSON.parse(JSON.stringify(dq.postVariant.media));
                }
              }
            }
          });
        });
        if (def.examples) {
          Object.keys(def.examples).forEach(function (vid) {
            var defExList = def.examples[vid] || [];
            if (!saved.examples[vid]) {
              saved.examples[vid] = JSON.parse(JSON.stringify(defExList));
            } else {
              saved.examples[vid].forEach(function (ex, idx) {
                var dex = defExList[idx];
                if (dex && (!ex.media || (!ex.media.videoUrl && !ex.media.imageUrl)) && dex.media) {
                  ex.media = JSON.parse(JSON.stringify(dex.media));
                }
              });
            }
          });
        }
        return saved;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(def));
  }

  function saveLocalCustomization(bank, settings) {
    if (bank && bank.vehicles) {
      localStorage.setItem(LS_CUSTOM_BANK, JSON.stringify(bank));
    }
    if (settings && typeof settings === 'object') {
      localStorage.setItem(LS_CUSTOM_SETTINGS, JSON.stringify(settings));
    }
  }

  function resetLocalCustomization() {
    localStorage.removeItem(LS_CUSTOM_BANK);
    localStorage.removeItem(LS_CUSTOM_SETTINGS);
  }

  /**
   * 원격 설정/문항 동기화 (1순위: Google Apps Script 원격 설정, 2순위: questions.json, 3순위: 로컬/기본값)
   */
  function syncRemoteConfigAndQuestions() {
    var jobs = [];

    if (window.location.protocol.indexOf('http') === 0) {
      jobs.push(
        fetch('./questions.json?v=' + Date.now())
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (qjson) {
            if (qjson && qjson.vehicles) {
              window.DEFAULT_QUESTION_BANK = qjson;
              try {
                var savedBank = JSON.parse(localStorage.getItem(LS_CUSTOM_BANK) || 'null');
                if (savedBank && qjson.version && savedBank.version !== qjson.version) {
                  localStorage.removeItem(LS_CUSTOM_BANK);
                }
              } catch (ignore) {}
            }
          })
          .catch(function () {})
      );
    }

    if (isCloudConfigured()) {
      jobs.push(
        fetch(getApiUrl() + '?action=getConfig&t=' + Date.now(), { method: 'GET', redirect: 'follow' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (res) {
            if (res && res.ok) {
              var defVer = (window.DEFAULT_QUESTION_BANK && window.DEFAULT_QUESTION_BANK.version) || '';
              if (res.questionBank && res.questionBank.vehicles && (!defVer || res.questionBank.version === defVer)) {
                localStorage.setItem(LS_CUSTOM_BANK, JSON.stringify(res.questionBank));
              }
              if (res.settings && typeof res.settings === 'object') {
                localStorage.setItem(LS_CUSTOM_SETTINGS, JSON.stringify(res.settings));
              }
            }
          })
          .catch(function () {})
      );
    }

    return Promise.all(jobs);
  }

  /* ------------------------------------------------------------------
   * 훈련 결과 레코드 로컬 저장 · 클라우드 전송 · 조회
   * ------------------------------------------------------------------ */
  function getLocalRecords() {
    try {
      var arr = JSON.parse(localStorage.getItem(LS_RECORDS) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalRecords(list) {
    localStorage.setItem(LS_RECORDS, JSON.stringify(list || []));
  }

  function upsertLocalRecord(record) {
    var list = getLocalRecords();
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].submissionId === record.submissionId) {
        idx = i;
        break;
      }
    }
    if (idx >= 0) list[idx] = record;
    else list.push(record);
    saveLocalRecords(list);
  }

  function getSessionAdminPassword() {
    try {
      var sPw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('hwaseong_hpt_admin_pw') : '';
      if (sPw) return sPw;
    } catch (e) {}
    return getConfig().ADMIN_PASSWORD || '';
  }

  function deleteRecordById(submissionId) {
    var list = getLocalRecords().filter(function (r) {
      return r.submissionId !== submissionId;
    });
    saveLocalRecords(list);

    if (isCloudConfigured()) {
      return fetch(getApiUrl(), {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'deleteRecord',
          adminPassword: getSessionAdminPassword(),
          submissionId: submissionId
        })
      }).then(function (r) { return r.json(); }).catch(function () { return { ok: false }; });
    }
    return Promise.resolve({ ok: true, localOnly: true });
  }

  function computeAgeGroupLocal(ageVal) {
    var n = parseInt(String(ageVal || '').replace(/[^0-9]/g, ''), 10);
    if (!isFinite(n) || n <= 0) return '';
    if (n < 40) return '20·30대';
    if (n < 50) return '40대';
    if (n < 60) return '50대';
    if (n < 70) return '60대';
    return '70대 이상';
  }

  function updateRecordMeta(submissionId, patch) {
    var p = patch || {};
    var list = getLocalRecords();
    var updatedRec = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].submissionId === submissionId) {
        var r = Object.assign({}, list[i]);
        if (p.studentNo != null && String(p.studentNo).trim() !== '') {
          var normNo = normalizeNumberInput(p.studentNo);
          if (normNo) r.studentNo = normNo;
        }
        if (p.age != null && String(p.age).trim() !== '') {
          var ageN = parseInt(String(p.age).replace(/[^0-9]/g, ''), 10);
          if (isFinite(ageN) && ageN >= 15 && ageN <= 99) {
            r.age = String(ageN);
            r.ageGroup = computeAgeGroupLocal(ageN);
          }
        } else if (p.ageGroup) {
          r.ageGroup = String(p.ageGroup);
        }
        if (p.phase === 'pre' || p.phase === 'post') {
          r.phase = p.phase;
        }
        r.updatedAt = new Date().toISOString();
        list[i] = r;
        updatedRec = r;
        break;
      }
    }
    if (updatedRec) {
      saveLocalRecords(list);
    }

    if (isCloudConfigured() && (!updatedRec || (!updatedRec.isDemoData && !updatedRec.isTestMode))) {
      return fetch(getApiUrl(), {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'updateRecord',
          adminPassword: getSessionAdminPassword(),
          submissionId: submissionId,
          patch: p
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok && data.record) {
            upsertLocalRecord(data.record);
            return data;
          }
          return data || { ok: false };
        })
        .catch(function (err) {
          return { ok: false, localUpdated: !!updatedRec, error: err && err.message };
        });
    }
    return Promise.resolve({ ok: !!updatedRec, localOnly: true, record: updatedRec });
  }

  function getOrCreateDeviceId() {
    try {
      var id = localStorage.getItem(LS_DEVICE_ID);
      if (id) return id;
      id = 'DEV-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(LS_DEVICE_ID, id);
      return id;
    } catch (e) {
      return 'DEV-LOCAL';
    }
  }

  function saveTraineeProfile(profile) {
    try {
      if (!profile) return;
      var payload = Object.assign({}, profile, {
        deviceId: profile.deviceId || getOrCreateDeviceId(),
        savedAt: Date.now()
      });
      localStorage.setItem(LS_TRAINEE_PROFILE, JSON.stringify(payload));
    } catch (e) {}
  }

  function getTraineeProfile() {
    try {
      var p = JSON.parse(localStorage.getItem(LS_TRAINEE_PROFILE) || 'null');
      if (!p || typeof p !== 'object') return null;
      return p;
    } catch (e) {
      return null;
    }
  }

  function saveQuizDraft(draft) {
    try {
      if (!draft) return;
      var payload = Object.assign({}, draft, { savedAt: draft.savedAt || Date.now() });
      localStorage.setItem(LS_QUIZ_DRAFT, JSON.stringify(payload));
    } catch (e) {}
  }

  function getQuizDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(LS_QUIZ_DRAFT) || 'null');
      if (!d || typeof d !== 'object') return null;
      // 8시간 지난 임시저장은 자동 만료 처리
      if (d.savedAt && (Date.now() - Number(d.savedAt)) > 8 * 60 * 60 * 1000) {
        localStorage.removeItem(LS_QUIZ_DRAFT);
        return null;
      }
      return d;
    } catch (e) {
      return null;
    }
  }

  function clearQuizDraft() {
    try { localStorage.removeItem(LS_QUIZ_DRAFT); } catch (e) {}
  }

  function fetchCohortSeatStatus(cohortKey) {
    var seats = {};
    var ck = String(cohortKey || '').trim();
    if (!ck) return Promise.resolve({ ok: true, seats: seats, source: 'empty' });
    getLocalRecords().forEach(function (r) {
      if (!r || r.cohortKey !== ck || r.isDemoData || r.isTestMode || String(r.cohortNo) === '0') return;
      var sNo = normalizeNumberInput(r.studentNo);
      if (!sNo) return;
      if (!seats[sNo]) seats[sNo] = { pre: false, post: false, preCount: 0, postCount: 0 };
      if (r.phase === 'post') {
        seats[sNo].post = true;
        seats[sNo].postCount++;
      } else {
        seats[sNo].pre = true;
        seats[sNo].preCount++;
      }
    });
    if (!isCloudConfigured()) {
      return Promise.resolve({ ok: true, seats: seats, source: 'local' });
    }
    var url = getApiUrl() + '?action=cohortSeatStatus&cohortKey=' + encodeURIComponent(ck) + '&t=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.ok && data.seats && typeof data.seats === 'object') {
          Object.keys(data.seats).forEach(function (k) {
            var s = data.seats[k] || {};
            if (!seats[k]) seats[k] = { pre: false, post: false, preCount: 0, postCount: 0 };
            seats[k].pre = seats[k].pre || !!s.pre;
            seats[k].post = seats[k].post || !!s.post;
            seats[k].preCount = Math.max(seats[k].preCount, Number(s.preCount || 0));
            seats[k].postCount = Math.max(seats[k].postCount, Number(s.postCount || 0));
          });
          return { ok: true, seats: seats, source: 'cloud' };
        }
        return { ok: true, seats: seats, source: 'local_fallback' };
      })
      .catch(function () {
        return { ok: true, seats: seats, source: 'local_fallback' };
      });
  }

  function addPendingQueue(record) {
    try {
      var q = JSON.parse(localStorage.getItem(LS_PENDING) || '[]');
      q = q.filter(function (x) { return x.submissionId !== record.submissionId; });
      q.push(record);
      localStorage.setItem(LS_PENDING, JSON.stringify(q));
    } catch (e) {}
  }

  function getPendingQueue() {
    try {
      return JSON.parse(localStorage.getItem(LS_PENDING) || '[]') || [];
    } catch (e) {
      return [];
    }
  }

  function removePendingById(submissionId) {
    var q = getPendingQueue().filter(function (x) { return x.submissionId !== submissionId; });
    localStorage.setItem(LS_PENDING, JSON.stringify(q));
  }

  function submitTrainingRecord(record) {
    upsertLocalRecord(record);

    // 0번 기수(테스트 모드)는 정규 구글시트 통계 오염 방지를 위해 로컬 테스트 기록으로만 저장
    if (record.isTestMode || String(record.cohortNo) === '0') {
      return Promise.resolve({ ok: true, mode: 'test_mode' });
    }

    if (!isCloudConfigured()) {
      return Promise.resolve({ ok: true, mode: 'local_demo' });
    }

    var payloadStr = JSON.stringify(Object.assign({ action: 'submitResult' }, record));
    function attemptSend(retryLeft) {
      return fetch(getApiUrl(), {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: payloadStr
      })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          if (data && data.ok) {
            removePendingById(record.submissionId);
            return { ok: true, mode: 'cloud', sheet: data.sheet, row: data.row };
          }
          throw new Error((data && data.error) || '서버 응답 오류');
        })
        .catch(function (err) {
          // 강의실 40명 동시 제출 시 일시적 Lock/네트워크 지연을 지수 백오프 + 지터로 자동 재시도!
          if (retryLeft > 0) {
            var delayMs = (3 - retryLeft) * 850 + Math.round(Math.random() * 450);
            return new Promise(function (resolve) {
              setTimeout(function () { resolve(attemptSend(retryLeft - 1)); }, delayMs);
            });
          }
          addPendingQueue(record);
          return { ok: false, queued: true, error: err.message };
        });
    }
    return attemptSend(2);
  }

  function flushPendingQueue() {
    var q = getPendingQueue();
    if (!q.length || !isCloudConfigured()) return Promise.resolve({ sent: 0, remain: q.length });
    var chain = Promise.resolve(0);
    q.forEach(function (rec) {
      chain = chain.then(function (cnt) {
        return submitTrainingRecord(rec).then(function (res) {
          return res.ok ? cnt + 1 : cnt;
        });
      });
    });
    return chain.then(function (sent) {
      return { sent: sent, remain: getPendingQueue().length };
    });
  }

  /**
   * 관리자용 전체 데이터 수집 (클라우드 데이터 + 로컬 레코드 병합 중복 제거)
   */
  function fetchAllRecordsForAdmin(options) {
    var opts = options || {};
    var cohortKey = opts.cohortKey && opts.cohortKey !== 'ALL' ? String(opts.cohortKey).trim() : '';
    var limit = opts.limit ? Math.max(1, Math.min(2000, parseInt(opts.limit, 10) || 500)) : 500;
    var local = getLocalRecords();
    if (!isCloudConfigured()) {
      return Promise.resolve({ ok: true, source: 'local', records: local });
    }

    var reqUrl = getApiUrl() + '?action=listResults&limit=' + limit + '&t=' + Date.now();
    if (cohortKey) reqUrl += '&cohortKey=' + encodeURIComponent(cohortKey);
    var adminPw = getSessionAdminPassword();
    if (adminPw) reqUrl += '&adminPassword=' + encodeURIComponent(adminPw);

    return fetch(reqUrl, {
      method: 'GET',
      redirect: 'follow'
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.records)) {
          throw new Error((data && data.error) || '데이터 형식 오류');
        }
        var map = {};
        var pendingIds = {};
        getPendingQueue().forEach(function (pr) { if (pr && pr.submissionId) pendingIds[pr.submissionId] = true; });
        // 기수 필터 조회 시에는 다른 기수의 기존 캐시를 보존하고 해당 기수의 서버 기록만 최신화
        local.forEach(function (r) {
          if (!r || !r.submissionId) return;
          var keepLocal = r.isTestMode || String(r.cohortNo) === '0' || pendingIds[r.submissionId];
          if (cohortKey && r.cohortKey !== cohortKey) keepLocal = true;
          if (keepLocal) {
            map[r.submissionId] = r;
          }
        });
        data.records.forEach(function (r) { if (r && r.submissionId) map[r.submissionId] = r; });
        var merged = Object.keys(map).map(function (k) { return map[k]; });
        saveLocalRecords(merged);
        return { ok: true, source: 'cloud', records: merged, totalRows: data.totalRows };
      })
      .catch(function (err) {
        return { ok: false, source: 'local_fallback', error: err.message, records: local };
      });
  }

  function pushConfigToCloud(bank, settings) {
    saveLocalCustomization(bank, settings);
    if (!isCloudConfigured()) {
      return Promise.resolve({ ok: false, reason: 'not_configured' });
    }
    return fetch(getApiUrl(), {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'saveConfig',
        adminPassword: getSessionAdminPassword(),
        questionBank: bank,
        settings: settings
      })
    }).then(function (r) { return r.json(); });
  }

  /* ------------------------------------------------------------------
   * 교육생 인지 성향 4사분면 판정 유틸
   * ------------------------------------------------------------------ */
  function classifyDriverStyle(summary) {
    var acc = Number(summary.totalScore || 0);
    var hasRt = (summary.avgReactionMs != null && Number(summary.avgReactionMs) > 0 && Number(summary.reactionHitCount || 0) > 0);
    var rt = hasRt ? Number(summary.avgReactionMs) : 2500;
    var falseAlarms = Number(summary.totalFalseClicks || 0);

    if (acc >= 75 && rt <= 1400 && falseAlarms <= 3) {
      return { code: 'fast_accurate', label: '선제·안정 대응형', cls: 'ok', desc: '위험 징후를 빠르게 포착하고 사각지대 확인도 안정적입니다.' };
    }
    if (acc >= 75 && rt <= 1400) {
      return { code: 'fast_overtap', label: '신속·오선택 주의형', cls: 'warn', desc: '인지 속도는 빠르지만 오선택이 잦아 차분한 확인이 필요합니다.' };
    }
    if (acc >= 75) {
      return { code: 'careful_accurate', label: '신중·정확형', cls: 'pre', desc: '위험 위치 확인은 정확하나 돌발 상황 초기 반응이 다소 늦습니다.' };
    }
    if (rt <= 1200 || falseAlarms >= 4) {
      return { code: 'hasty_error', label: '성급·탐색부족형', cls: 'warn', desc: '일부 구간만 보고 서둘러 판단하거나 사각지대 누락이 있습니다.' };
    }
    return { code: 'delayed_miss', label: '인지지연·보완필요형', cls: 'danger', desc: '잠재 위험 예측과 미러 사각지대 확인을 집중적으로 보완해 보세요.' };
  }

  /* ------------------------------------------------------------------
   * 시연·검증용 현실적 샘플 데이터 생성기 (버스 48기 전/후 + 화물 12기 + 택시 31기)
   * ------------------------------------------------------------------ */
  function loadDemoDataset() {
    var year = new Date().getFullYear();
    var bank = getEffectiveQuestionBank();
    var ages = ['30대', '40대', '50대', '60대', '70대 이상'];
    var demoList = [];

    function makeRecord(vehicleId, cohortNo, studentNo, phase, skillBias, speedBias, seed) {
      var qs = (bank.vehicles && bank.vehicles[vehicleId]) || [];
      var isPost = phase === 'post';
      var boost = isPost ? 0.24 : 0;
      var qDetails = [];
      var rTimes = [];
      var rHits = 0;
      var earlyTotal = 0;
      var hsHits = 0;
      var hsTotal = 0;
      var falseClicks = 0;
      var zoneStats = {
        front: { total: 0, hits: 0, sumMs: 0 },
        right_blind: { total: 0, hits: 0, sumMs: 0 },
        left_blind: { total: 0, hits: 0, sumMs: 0 },
        mirror: { total: 0, hits: 0, sumMs: 0 }
      };
      var riskStats = {
        visible: { total: 0, hits: 0, sumMs: 0 },
        latent: { total: 0, hits: 0, sumMs: 0 }
      };

      qs.forEach(function (q, qi) {
        var pseudo = ((seed * 31 + qi * 17) % 100) / 100;
        if (q.type === 'reaction') {
          var zone = q.hazardZone || 'front';
          var mirrorPenalty = (zone === 'mirror' && !isPost) ? 0.25 : 0;
          var hitProb = Math.min(0.96, Math.max(0.25, skillBias + boost - mirrorPenalty));
          var isHit = pseudo < hitProb;
          var early = (!isHit && pseudo > 0.86) ? 2 : (pseudo > 0.78 && !isPost ? 1 : 0);
          earlyTotal += early;
          var rtMs = isHit ? Math.round(680 + (1 - speedBias) * 680 + (isPost ? -190 : 80) + (zone === 'mirror' ? 240 : 0) + (qi * 43)) : null;
          if (isHit && rtMs) {
            rHits++;
            rTimes.push(rtMs);
          }
          zoneStats[zone].total++;
          if (isHit) {
            zoneStats[zone].hits++;
            zoneStats[zone].sumMs += rtMs;
          }
          qDetails.push({
            qNo: q.no,
            type: 'reaction',
            title: q.title,
            hit: isHit,
            reactionMs: rtMs,
            earlyClicks: early,
            hazardZone: zone
          });
        } else {
          var hList = q.hazards || [];
          var found = [];
          hList.forEach(function (hz, hi) {
            hsTotal++;
            var z = hz.zone || 'front';
            var rt = hz.riskType || 'visible';
            zoneStats[z].total++;
            riskStats[rt].total++;

            var zDifficulty = z === 'mirror' ? 0.28 : (z === 'right_blind' ? 0.14 : 0.03);
            var latentDiff = rt === 'latent' ? 0.12 : 0;
            var p = ((seed * 19 + qi * 13 + hi * 29) % 100) / 100;
            var prob = Math.min(0.97, Math.max(0.20, skillBias + boost - zDifficulty - latentDiff));
            if (p < prob) {
              var detectMs = Math.round(
                1900 +
                (z === 'front' ? 600 : z === 'mirror' ? 5400 : 3100) +
                (isPost ? -1400 : 600) +
                (1 - speedBias) * 2200 +
                hi * 650
              );
              hsHits++;
              zoneStats[z].hits++;
              zoneStats[z].sumMs += detectMs;
              riskStats[rt].hits++;
              riskStats[rt].sumMs += detectMs;
              found.push({ id: hz.id, zone: z, riskType: rt, detectedMs: detectMs, order: found.length + 1 });
            }
          });
          var fc = (!isPost && ((seed + qi) % 4 === 0)) ? 1 : 0;
          falseClicks += fc;
          qDetails.push({
            qNo: q.no,
            type: 'hotspot',
            title: q.title,
            hitCount: found.length,
            targetCount: hList.length,
            falseClicks: fc,
            foundHazards: found
          });
        }
      });

      var avgRt = rTimes.length
        ? Math.round(rTimes.reduce(function (a, b) { return a + b; }, 0) / rTimes.length)
        : null;

      var scoringPts = qDetails.filter(function (d) { return d.type === 'reaction' && d.hit; })
        .reduce(function (acc, d) {
          var s = (d.reactionMs || 1500) / 1000;
          return acc + (s <= 0.65 ? 5 : s <= 1.25 ? 4 : s <= 2.0 ? 3 : 2);
        }, 0);
      var reactionScore = (scoringPts / 25) * 50;
      var hotspotScore = hsTotal > 0 ? (hsHits / hsTotal) * 50 - Math.min(12, falseClicks * 2.5) : 0;
      var totalScore = Math.max(0, Math.min(100, Math.round(reactionScore + hotspotScore)));

      var ageNum = 34 + ((seed * 7) % 39);
      var ageGrp = ageNum < 40 ? '20·30대' : ageNum < 50 ? '40대' : ageNum < 60 ? '50대' : ageNum < 70 ? '60대' : '70대 이상';

      var summary = {
        totalScore: totalScore,
        reactionHitCount: rHits,
        avgReactionMs: avgRt,
        scoringPointsTotal: scoringPts,
        scoringPointsMax: 25,
        totalEarlyClicks: earlyTotal,
        totalPreAlerts: earlyTotal,
        hotspotHitCount: hsHits,
        hotspotTotalCount: hsTotal,
        totalFalseClicks: falseClicks,
        zoneStats: zoneStats,
        riskStats: riskStats
      };
      summary.style = classifyDriverStyle(summary);

      return {
        submissionId: 'DEMO-' + vehicleId + '-' + cohortNo + '-' + studentNo + '-' + phase,
        isDemoData: true,
        submittedAt: new Date(Date.now() - (40 - studentNo) * 120000 + (isPost ? 7200000 : 0)).toISOString(),
        eduDate: getTodayIso(),
        year: year,
        vehicleId: vehicleId,
        cohortNo: String(cohortNo),
        cohortKey: buildCohortKey(year, vehicleId, cohortNo),
        cohortLabel: formatCohortLabel(year, vehicleId, cohortNo),
        studentNo: String(studentNo),
        age: String(ageNum),
        ageGroup: ageGrp,
        phase: phase,
        summary: summary,
        details: qDetails
      };
    }

    // 버스 48기: 1~18번 교육생 (일부 번호 결번 예: 7번은 교육후 미제출로 미제출 감지 시연!)
    for (var s = 1; s <= 18; s++) {
      var skill = 0.55 + ((s * 7) % 35) / 100;
      var spd = 0.40 + ((s * 11) % 50) / 100;
      demoList.push(makeRecord('bus', 48, s, 'pre', skill, spd, s));
      if (s !== 7 && s !== 14) {
        demoList.push(makeRecord('bus', 48, s, 'post', skill, spd, s + 3));
      }
    }
    // 화물 12기: 1~10번
    for (var t = 1; t <= 10; t++) {
      var tSkill = 0.52 + ((t * 9) % 36) / 100;
      var tSpd = 0.38 + ((t * 13) % 48) / 100;
      demoList.push(makeRecord('truck', 12, t, 'pre', tSkill, tSpd, t + 20));
      demoList.push(makeRecord('truck', 12, t, 'post', tSkill, tSpd, t + 25));
    }
    // 택시 31기: 1~10번
    for (var x = 1; x <= 10; x++) {
      var xSkill = 0.50 + ((x * 11) % 38) / 100;
      var xSpd = 0.45 + ((x * 7) % 45) / 100;
      demoList.push(makeRecord('taxi', 31, x, 'pre', xSkill, xSpd, x + 40));
      demoList.push(makeRecord('taxi', 31, x, 'post', xSkill, xSpd, x + 44));
    }

    var existing = getLocalRecords().filter(function (r) { return !r.isDemoData; });
    saveLocalRecords(existing.concat(demoList));
    return demoList.length;
  }

  function clearDemoDataset() {
    var clean = getLocalRecords().filter(function (r) { return !r.isDemoData; });
    saveLocalRecords(clean);
  }

  function fetchStudentPreRecord(cohortKey, studentNo) {
    var local = getLocalRecords();
    for (var i = local.length - 1; i >= 0; i--) {
      var r = local[i];
      if (r.cohortKey === cohortKey && String(r.studentNo) === String(studentNo) && r.phase === 'pre' && !r.isDemoData) {
        return Promise.resolve(r);
      }
    }
    if (!isCloudConfigured()) return Promise.resolve(null);
    var url = getApiUrl() + '?action=getStudentPre&cohortKey=' + encodeURIComponent(cohortKey) + '&studentNo=' + encodeURIComponent(studentNo) + '&t=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { return (data && data.ok && data.preRecord) ? data.preRecord : null; })
      .catch(function () { return null; });
  }

  /**
   * 사전진단(Form A) vs 사후진단(Form B 동형 변형: postVariant) 문항 해소
   * - 동일한 위험 원리·평가 구역은 유지하되, 사후에는 날씨·시점·배치를 바꿔 단순 암기를 방지합니다.
   */
  function resolveQuestionForPhase(q, phase) {
    if (!q) return q;
    var base = JSON.parse(JSON.stringify(q));
    if (phase === 'post' && base.postVariant && typeof base.postVariant === 'object') {
      var pv = base.postVariant;
      // 사후 전용 실사 미디어(_post)가 별도 존재하거나 기본 문항 자체가 3D일 때만 postVariant 시각/좌표 덮어쓰기.
      // 실사 운전석 미디어(40종)가 연결된 상태에서는 사후에도 실사 영상/사진과 일치하는 정밀 좌표·해설을 유지!
      var hasBaseRealMedia = !!(base.media && (base.media.videoUrl || base.media.imageUrl));
      var hasPostRealMedia = !!(pv.media && (pv.media.videoUrl || pv.media.imageUrl));
      if (!hasBaseRealMedia || hasPostRealMedia) {
        ['title', 'env', 'onsetSec', 'durationSec', 'situation', 'precursor', 'explanation', 'cueActor', 'ambient', 'hazards', 'pptRef', 'factorTags'].forEach(function (k) {
          if (pv[k] !== undefined && pv[k] !== '') base[k] = JSON.parse(JSON.stringify(pv[k]));
        });
        if (hasPostRealMedia) {
          base.media = JSON.parse(JSON.stringify(pv.media));
        }
      }
      base._formType = 'B';
    } else {
      base._formType = 'A';
    }
    return base;
  }

  window.HazardSync = {
    getConfig: getConfig,
    getApiUrl: getApiUrl,
    setApiUrlOverride: setApiUrlOverride,
    isCloudConfigured: isCloudConfigured,
    getTodayIso: getTodayIso,
    normalizeNumberInput: normalizeNumberInput,
    getVehicleMeta: getVehicleMeta,
    buildCohortKey: buildCohortKey,
    formatCohortLabel: formatCohortLabel,
    formatStudentCode: formatStudentCode,
    getEffectiveSettings: getEffectiveSettings,
    getEffectiveQuestionBank: getEffectiveQuestionBank,
    resolveQuestionForPhase: resolveQuestionForPhase,
    saveLocalCustomization: saveLocalCustomization,
    resetLocalCustomization: resetLocalCustomization,
    syncRemoteConfigAndQuestions: syncRemoteConfigAndQuestions,
    getLocalRecords: getLocalRecords,
    submitTrainingRecord: submitTrainingRecord,
    flushPendingQueue: flushPendingQueue,
    getPendingQueue: getPendingQueue,
    fetchAllRecordsForAdmin: fetchAllRecordsForAdmin,
    fetchStudentPreRecord: fetchStudentPreRecord,
    pushConfigToCloud: pushConfigToCloud,
    deleteRecordById: deleteRecordById,
    updateRecordMeta: updateRecordMeta,
    getOrCreateDeviceId: getOrCreateDeviceId,
    saveTraineeProfile: saveTraineeProfile,
    getTraineeProfile: getTraineeProfile,
    saveQuizDraft: saveQuizDraft,
    getQuizDraft: getQuizDraft,
    clearQuizDraft: clearQuizDraft,
    fetchCohortSeatStatus: fetchCohortSeatStatus,
    classifyDriverStyle: classifyDriverStyle,
    loadDemoDataset: loadDemoDataset,
    clearDemoDataset: clearDemoDataset
  };
})();
