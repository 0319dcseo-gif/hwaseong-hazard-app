/**
 * 화성교통안전체험교육센터 교육생용 위험예측훈련 앱 컨트롤러 (TraineeApp)
 */
(function () {
  'use strict';

  var Sync = window.HazardSync;
  var Scene = window.SceneEngine;
  var cfg = Sync.getConfig();

  var state = {
    eduDate: Sync.getTodayIso(),
    year: new Date().getFullYear(),
    vehicleId: 'bus',
    phase: 'pre',
    cohortNo: '',
    studentNo: '',
    age: '',
    ageGroup: '50대',
    isTestMode: false,
    isPracticeMode: false,
    resumeRealPartAfterPractice: 0,
    questions: [],
    settings: Sync.getEffectiveSettings(),
    qIndex: 0,
    results: [],
    rafId: null,
    qStartPerf: 0,
    qElapsedSec: 0,
    qFinished: false,
    earlyClicks: 0,
    reactionClickTimes: [],
    hotspotClicks: [],
    lastSavedRecord: null,
    hasConfirmedLandscape: false,
    preferCcwLandscape: true,
    pendingAfterRotate: null,
    triedExamplePart1: false,
    isHotspotZoomed: false,
    prepTimerId: null,
    _advancing: false,
    _submitting: false,
    _hotspotConfirmWarned: false
  };

  var DRAFT_STORAGE_KEY = 'hwaseong_hpt_draft_v1';
  var LAST_RESULT_KEY = 'hwaseong_hpt_last_result_v1';
  var DRAFT_TTL_MS = 30 * 60 * 1000;
  var LAST_RESULT_TTL_MS = 24 * 60 * 60 * 1000;

  function triggerHaptic(pattern) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern || 28);
      }
    } catch (e) {}
  }

  function formatKoreanDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
    var p = iso.split('-');
    return p[0] + '년 ' + parseInt(p[1], 10) + '월 ' + parseInt(p[2], 10) + '일';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * [v15.2 실제 위험 행동 시작 시점(onsetSec) 기준 + 비종료 다중 클릭 측정]
   * - 위험 시작 전(t < onsetSec) 클릭 시: maxEarly 허용 범위 내 '예비 주의(pre_alert)' 기록, 초과 시 무효 처리
   * - 실제 위험 행동 시작 이후(t >= onsetSec) 첫 클릭 시: 순수 반응시간(delta = t - onsetSec)으로 5->1점 정밀 채점
   * - Anti-Cheat: 0.50초 내 4회 이상 연타 또는 한 문항 내 6회 이상 무작위 난사 시 무효 처리
   */
  function evaluateReactionScoringWindow(nowElapsed, onsetSec, speedKmh, clickTimes, earlyCount, maxEarly) {
    if (nowElapsed < 0.25) {
      return { status: 'too_early', nextEarly: earlyCount || 0 };
    }

    var allClicks = clickTimes || [];
    var recentBurst = allClicks.filter(function (t) { return nowElapsed - t <= 0.50; }).length;
    if (recentBurst >= 4 || allClicks.length >= 6) {
      return {
        status: 'anticheat',
        points: 0,
        grade: '연속 광클·난사 감지 (무효)',
        anticipationType: 'anticheat',
        reactionMs: null,
        elapsedAtClickSec: Number(nowElapsed.toFixed(2)),
        onsetSec: Number((onsetSec || 0).toFixed(2)),
        stoppingDistM: null,
        precursorAnticipated: false
      };
    }

    var maxAllowed = (typeof maxEarly === 'number' && isFinite(maxEarly) && maxEarly >= 0) ? Math.floor(maxEarly) : 2;
    var elapsedRounded = Number(nowElapsed.toFixed(2));
    var onsetRounded = Number((onsetSec || 0).toFixed(2));
    var curEarly = earlyCount || 0;
    if (nowElapsed < onsetSec) {
      var nextEarly = curEarly + 1;
      if (nextEarly > maxAllowed) {
        return {
          status: 'anticheat',
          points: 0,
          grade: '반복 사전 클릭 감지 (무효)',
          anticipationType: 'anticheat',
          reactionMs: null,
          elapsedAtClickSec: elapsedRounded,
          onsetSec: onsetRounded,
          stoppingDistM: null,
          precursorAnticipated: false,
          nextEarly: nextEarly
        };
      }
      var leadSec = Number((onsetSec - nowElapsed).toFixed(2));
      return {
        status: 'pre_alert',
        points: 0,
        elapsedAtClickSec: elapsedRounded,
        onsetSec: onsetRounded,
        leadSec: leadSec,
        nextEarly: nextEarly,
        maxAllowed: maxAllowed
      };
    }

    if (curEarly > maxAllowed) {
      return {
        status: 'anticheat',
        points: 0,
        grade: '반복 사전 클릭 감지 (무효)',
        anticipationType: 'anticheat',
        reactionMs: null,
        elapsedAtClickSec: elapsedRounded,
        onsetSec: onsetRounded,
        stoppingDistM: null,
        precursorAnticipated: false
      };
    }

    var mps = (speedKmh || 45) / 3.6;
    var deltaSec = Math.max(0, nowElapsed - onsetSec);
    var reactionMs = Math.max(120, Math.round(deltaSec * 1000));
    var deltaRounded = Number((reactionMs / 1000).toFixed(2));
    var distM = Number((mps * (reactionMs / 1000)).toFixed(1));
    var rawPts = 1;
    var rawGrade = '후행 인지 · 주의 (1점)';
    var rawAntType = 'late';
    var rawPrecursor = false;
    if (deltaSec <= 0.65) {
      rawPts = 5; rawGrade = '즉각 위험 인지 (5점)'; rawAntType = 'anticipated'; rawPrecursor = true;
    } else if (deltaSec <= 1.25) {
      rawPts = 4; rawGrade = '안정 위험 인지 (4점)'; rawAntType = 'fast_reaction';
    } else if (deltaSec <= 2.00) {
      rawPts = 3; rawGrade = '인지 다소 지연 (3점)'; rawAntType = 'reflex';
    } else if (deltaSec <= 2.80) {
      rawPts = 2; rawGrade = '인지 지연 · 주의 (2점)'; rawAntType = 'delayed';
    }

    var cappedByPreAlerts = false;
    if (maxAllowed >= 2 && curEarly >= maxAllowed) {
      var cappedPts = Math.min(rawPts, 3);
      if (cappedPts < rawPts) {
        rawPts = cappedPts;
        rawGrade = '인지 기록 (사전 ' + curEarly + '회 · ' + cappedPts + '점 제한)';
        rawPrecursor = false;
        cappedByPreAlerts = true;
      }
    }

    return {
      status: 'hit',
      points: rawPts,
      grade: rawGrade,
      anticipationType: rawAntType,
      reactionMs: reactionMs,
      deltaSec: deltaRounded,
      onsetSec: onsetRounded,
      elapsedAtClickSec: elapsedRounded,
      stoppingDistM: distM,
      precursorAnticipated: rawPrecursor,
      cappedByPreAlerts: cappedByPreAlerts
    };
  }

  function computeSessionScores(scoringPointsTotal, hsHits, hsTotal, falseTotal) {
    var reactionScore = (Math.max(0, scoringPointsTotal || 0) / 25) * 50;
    var rawHotspotScore = hsTotal > 0 ? (hsHits / hsTotal) * 50 - Math.min(12, (falseTotal || 0) * 2.5) : 0;
    var clampedHotspotScore = Math.max(0, rawHotspotScore);
    var part1Score = Math.round(reactionScore);
    var part2Score = Math.round(clampedHotspotScore);
    var totalScore = Math.max(0, Math.min(100, Math.round(reactionScore + clampedHotspotScore)));
    return {
      reactionScore: reactionScore,
      hotspotScore: clampedHotspotScore,
      part1Score: part1Score,
      part2Score: part2Score,
      totalScore: totalScore
    };
  }

  function computeAgeGroupFromAge(ageVal) {
    var n = parseInt(String(ageVal || '').replace(/[^0-9]/g, ''), 10);
    if (!isFinite(n) || n <= 0) return '';
    if (n < 40) return '20·30대';
    if (n < 50) return '40대';
    if (n < 60) return '50대';
    if (n < 70) return '60대';
    return '70대 이상';
  }

  function parseAgeOrBirthYear(rawInput, refYear) {
    var digits = String(rawInput == null ? '' : rawInput).replace(/[^0-9]/g, '');
    if (!digits) {
      return { valid: false, errorType: 'empty', age: null, ageGroup: '', convertedFromBirthYear: null };
    }
    var curYear = (typeof refYear === 'number' && isFinite(refYear) && refYear >= 2000)
      ? refYear
      : new Date().getFullYear();
    var num = parseInt(digits, 10);
    var convertedFromBirthYear = null;
    if (digits.length === 4 && num >= 1920 && num <= curYear - 15) {
      convertedFromBirthYear = num;
      num = curYear - num;
    }
    if (!isFinite(num) || num < 15 || num > 99) {
      return { valid: false, errorType: 'range', age: null, ageGroup: '', convertedFromBirthYear: convertedFromBirthYear };
    }
    return {
      valid: true,
      errorType: null,
      age: num,
      ageGroup: computeAgeGroupFromAge(num) || '50대',
      convertedFromBirthYear: convertedFromBirthYear
    };
  }

  function shouldHidePreFeedback(phase, isPracticeMode, isTestMode, settings) {
    if (isPracticeMode || isTestMode) return false;
    if (phase === 'pre') return !(settings && settings.showFeedbackOnPre);
    return false;
  }

  function computeHotspotHitTolerance(baseR, hazardCount, isMobileCompact) {
    var r = baseR || 0.105;
    var tol = hazardCount >= 4
      ? Math.min(Math.max(r, 0.096), 0.115)
      : (hazardCount === 3 ? Math.min(Math.max(r, 0.095), 0.11) : Math.max(r, 0.105));
    if (isMobileCompact) {
      tol = Math.min(0.14, tol + 0.015);
    }
    return tol;
  }

  // 자동 검증 및 공용 참조용 export
  window.HazardScoring = {
    computeAgeGroupFromAge: computeAgeGroupFromAge,
    parseAgeOrBirthYear: parseAgeOrBirthYear,
    shouldHidePreFeedback: shouldHidePreFeedback,
    computeHotspotHitTolerance: computeHotspotHitTolerance,
    computeSessionScores: computeSessionScores,
    evaluateReactionScoringWindow: evaluateReactionScoringWindow,
    mapCanvasTouchCoords: function (clientX, clientY, rect, isForcedCssLandscape, isCcw) {
      var rawX, rawY;
      if (isForcedCssLandscape) {
        if (isCcw) {
          rawX = 1 - (clientY - rect.top) / rect.height;
          rawY = (clientX - rect.left) / rect.width;
        } else {
          rawX = (clientY - rect.top) / rect.height;
          rawY = 1 - (clientX - rect.left) / rect.width;
        }
      } else {
        rawX = (clientX - rect.left) / rect.width;
        rawY = (clientY - rect.top) / rect.height;
      }
      return {
        nx: Math.max(0.01, Math.min(0.99, rawX)),
        ny: Math.max(0.01, Math.min(0.99, rawY))
      };
    }
  };

  var els = {};
  function $(id) { return document.getElementById(id); }

  function init() {
    els.screenEntry = $('screenEntry');
    els.screenGuide = $('screenGuide');
    els.screenQuiz = $('screenQuiz');
    els.screenPreComplete = $('screenPreComplete');
    els.screenResult = $('screenResult');
    els.vehicleGrid = $('vehicleGrid');
    els.eduDateInput = $('eduDateInput');
    els.cohortInput = $('cohortInput');
    els.studentNoInput = $('studentNoInput');
    els.ageInput = $('ageInput');
    els.autoAgeGroupBadge = $('autoAgeGroupBadge');
    els.entryErrorBox = $('entryErrorBox');
    els.presetBanner = $('presetBanner');
    els.duplicateBanner = $('duplicateBanner');
    els.canvas = $('sceneCanvas');

    if (els.eduDateInput) {
      els.eduDateInput.value = state.eduDate;
    }

    renderVehicleButtons();
    bindEntryEvents();
    applyUrlPresets();
    updateAgePreview();
    renderDraftResumeBanner();
    renderLastResultRecall();

    // 원격 설정/문항 비동기 동기화 및 미전송 큐 플러시
    Sync.syncRemoteConfigAndQuestions().then(function () {
      state.settings = Sync.getEffectiveSettings();
      if (!state.settings.requireAgeGroup && $('ageFieldBox')) {
        $('ageFieldBox').style.display = 'none';
      }
    });
    Sync.flushPendingQueue();
  }

  function renderVehicleButtons() {
    var vehicles = cfg.VEHICLES || [];
    els.vehicleGrid.innerHTML = '';
    vehicles.forEach(function (v) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vehicle-btn vehicle-icon-btn' + (v.id === state.vehicleId ? ' active' : '');
      btn.setAttribute('data-vehicle', v.id);
      btn.innerHTML =
        '<span class="v-icon">' + v.icon + '</span>' +
        '<span class="v-label">' + (v.shortName || v.name) + '</span>';
      btn.addEventListener('click', function () {
        state.vehicleId = v.id;
        Array.prototype.forEach.call(els.vehicleGrid.querySelectorAll('.vehicle-btn'), function (b) {
          b.classList.toggle('active', b.getAttribute('data-vehicle') === v.id);
        });
        checkExistingSubmissionHint();
      });
      els.vehicleGrid.appendChild(btn);
    });
  }

  function applyUrlPresets() {
    var params = new URLSearchParams(window.location.search);
    var pVehicle = params.get('vehicle');
    var pCohort = Sync.normalizeNumberInput(params.get('cohort'));
    var pStudent = Sync.normalizeNumberInput(params.get('student'));
    var pPhase = params.get('phase');
    var pDate = params.get('date');
    var pYear = Sync.normalizeNumberInput(params.get('year'));
    var pLock = params.get('lock') === '1';

    var applied = [];
    if (pDate && /^\d{4}-\d{2}-\d{2}$/.test(pDate)) {
      state.eduDate = pDate;
      state.year = parseInt(pDate.slice(0, 4), 10);
      if (els.eduDateInput) {
        els.eduDateInput.value = pDate;
        if (pLock) {
          els.eduDateInput.readOnly = true;
          if ($('dateFieldBox')) $('dateFieldBox').style.display = 'none';
        }
      }
      applied.push(formatKoreanDate(pDate));
    } else if (pYear && pYear.length === 4) {
      state.year = parseInt(pYear, 10);
    }
    if (pVehicle && ['bus', 'truck', 'taxi', 'general'].indexOf(pVehicle) >= 0) {
      state.vehicleId = pVehicle;
      renderVehicleButtons();
      applied.push(Sync.getVehicleMeta(pVehicle).name);
      if (pLock) $('vehicleSelectBlock').style.display = 'none';
    }
    if (pPhase === 'pre' || pPhase === 'post') {
      setPhase(pPhase);
      applied.push(pPhase === 'pre' ? '교육 전' : '교육 후');
      if (pLock) $('phaseSelectBlock').style.display = 'none';
    }
    if (pCohort) {
      state.cohortNo = pCohort;
      els.cohortInput.value = pCohort;
      applied.push(pCohort + '기');
      if (pLock) {
        els.cohortInput.readOnly = true;
        if ($('cohortFieldBox')) $('cohortFieldBox').style.display = 'none';
      }
    }
    if (pStudent) {
      state.studentNo = pStudent;
      els.studentNoInput.value = pStudent;
      applied.push(pStudent + '번');
      if (pLock) {
        els.studentNoInput.readOnly = true;
        $('studentNoFieldBox').style.opacity = '0.8';
      }
    }

    if (applied.length > 0) {
      // 강의실 QR로 들어온 교육생은 상단 관리자 버튼 오터치 방지
      if ($('adminLinkBtn')) $('adminLinkBtn').style.display = 'none';
      els.presetBanner.style.display = 'block';
      els.presetBanner.innerHTML =
        '<div><strong>강의실 QR 자동 설정 완료</strong><br>' +
        '<span style="font-weight:800; color:#14532d;">' + escHtml(applied.join(' · ')) + '</span><br>' +
        (pStudent ? '본인의 <strong>나이(또는 출생연도)</strong>를 입력하고 바로 시작하세요.' : '본인의 <strong>교육생 번호</strong>와 <strong>나이(또는 출생연도)</strong>만 입력하고 바로 시작하세요.') + '</div>';
      setTimeout(function () { (pStudent && els.ageInput ? els.ageInput : els.studentNoInput).focus(); }, 150);
    }
  }

  function saveSessionDraft() {
    if (state.isPracticeMode || !state.questions || !state.questions.length) return;
    if (state.results.length <= 0 || state.results.length >= state.questions.length) return;
    try {
      var draft = {
        savedAt: Date.now(),
        eduDate: state.eduDate,
        year: state.year,
        vehicleId: state.vehicleId,
        phase: state.phase,
        cohortNo: state.cohortNo,
        studentNo: state.studentNo,
        age: state.age,
        ageGroup: state.ageGroup,
        isTestMode: state.isTestMode,
        qIndex: state.results.length,
        results: state.results
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch (e) {}
  }

  function loadSessionDraft() {
    try {
      var raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.results) || !d.results.length || d.results.length >= 10) return null;
      if (!d.savedAt || (Date.now() - d.savedAt) > DRAFT_TTL_MS) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        return null;
      }
      return d;
    } catch (e) {
      return null;
    }
  }

  function clearSessionDraft() {
    try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch (e) {}
    if ($('draftResumeBanner')) $('draftResumeBanner').style.display = 'none';
  }

  function renderDraftResumeBanner() {
    var box = $('draftResumeBanner');
    if (!box) return;
    var draft = loadSessionDraft();
    if (!draft) {
      box.style.display = 'none';
      return;
    }
    var vMeta = Sync.getVehicleMeta(draft.vehicleId);
    var phTxt = draft.phase === 'post' ? '교육 후' : '교육 전';
    box.style.display = 'block';
    box.innerHTML =
      '<div style="display:flex; flex-direction:column; gap:8px;">' +
        '<div><strong>📌 중단된 훈련 기록이 남아 있습니다</strong><br>' +
        '<span style="font-size:13.5px;">' + escHtml(vMeta.name) + ' · ' + escHtml(draft.cohortNo) + '기 · ' + escHtml(draft.studentNo) + '번 (' + phTxt + ') — <strong>' + draft.results.length + ' / 10문항 완료</strong></span></div>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          '<button type="button" id="resumeDraftBtn" class="btn-primary" style="flex:1; padding:9px 12px; font-size:14px;">' + (draft.results.length + 1) + '번부터 이어서 풀기 ▶</button>' +
          '<button type="button" id="discardDraftBtn" class="btn-secondary" style="padding:9px 12px; font-size:13.5px;">새로 시작</button>' +
        '</div>' +
      '</div>';
    if ($('resumeDraftBtn')) {
      $('resumeDraftBtn').addEventListener('click', function () {
        resumeFromDraft(draft);
      });
    }
    if ($('discardDraftBtn')) {
      $('discardDraftBtn').addEventListener('click', function () {
        clearSessionDraft();
      });
    }
  }

  function resumeFromDraft(draft) {
    var bank = Sync.getEffectiveQuestionBank();
    var qList = (bank.vehicles && bank.vehicles[draft.vehicleId]) || [];
    if (!qList.length) { clearSessionDraft(); return; }
    state.eduDate = draft.eduDate || Sync.getTodayIso();
    state.year = draft.year || new Date().getFullYear();
    state.vehicleId = draft.vehicleId;
    state.phase = draft.phase || 'pre';
    state.cohortNo = draft.cohortNo;
    state.studentNo = draft.studentNo;
    state.age = draft.age || '';
    state.ageGroup = draft.ageGroup || '50대';
    state.isTestMode = !!draft.isTestMode;
    state.settings = Sync.getEffectiveSettings();
    state.questions = qList.map(function (q) {
      return Sync.resolveQuestionForPhase ? Sync.resolveQuestionForPhase(q, state.phase) : JSON.parse(JSON.stringify(q));
    });
    state.isPracticeMode = false;
    state.resumeRealPartAfterPractice = 0;
    state.results = draft.results.slice();
    state.qIndex = Math.min(state.results.length, state.questions.length - 1);
    state.hasConfirmedLandscape = false;
    state._advancing = false;
    state._submitting = false;
    preloadSessionMedia(bank);
    var curQ = state.questions[state.qIndex];
    if (curQ && curQ.type === 'hotspot' && state.qIndex === 5) {
      showPartGuide(2);
    } else {
      enterQuizWithAutoRotate(function () { startCurrentQuestion(); });
    }
  }

  function saveLastResultRecall(record) {
    if (!record || !record.submissionId) return;
    try {
      localStorage.setItem(LAST_RESULT_KEY, JSON.stringify({
        savedAt: Date.now(),
        record: record
      }));
    } catch (e) {}
  }

  function loadLastResultRecall() {
    try {
      var raw = localStorage.getItem(LAST_RESULT_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.record || !obj.savedAt || (Date.now() - obj.savedAt) > LAST_RESULT_TTL_MS) {
        localStorage.removeItem(LAST_RESULT_KEY);
        return null;
      }
      return obj.record;
    } catch (e) {
      return null;
    }
  }

  function renderLastResultRecall() {
    var box = $('lastResultRecallBox');
    var btn = $('openLastResultBtn');
    if (!box || !btn) return;
    var rec = loadLastResultRecall();
    if (!rec) {
      box.style.display = 'none';
      return;
    }
    var vMeta = Sync.getVehicleMeta(rec.vehicleId);
    btn.textContent = '📄 방금 완료한 내 결과지 다시 보기 (' + vMeta.shortName + ' ' + rec.cohortNo + '기 · ' + rec.studentNo + '번 · ' + rec.summary.totalScore + '점)';
    box.style.display = 'block';
  }

  function setPhase(phase) {
    state.phase = phase;
    Array.prototype.forEach.call(document.querySelectorAll('.phase-btn'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-phase') === phase);
    });
    checkExistingSubmissionHint();
  }

  function bindEntryEvents() {
    Array.prototype.forEach.call(document.querySelectorAll('.phase-btn'), function (btn) {
      btn.addEventListener('click', function () {
        setPhase(btn.getAttribute('data-phase'));
      });
    });

    if (els.ageInput) {
      els.ageInput.addEventListener('input', function () {
        els.ageInput.value = els.ageInput.value.replace(/[^0-9]/g, '');
        updateAgePreview();
      });
    }

    if (els.eduDateInput) {
      els.eduDateInput.addEventListener('change', function () {
        if (els.eduDateInput.value) {
          state.eduDate = els.eduDateInput.value;
          state.year = parseInt(state.eduDate.slice(0, 4), 10) || new Date().getFullYear();
        }
        checkExistingSubmissionHint();
      });
    }

    els.cohortInput.addEventListener('input', function () {
      els.cohortInput.value = els.cohortInput.value.replace(/[^0-9]/g, '');
      checkExistingSubmissionHint();
    });

    els.studentNoInput.addEventListener('input', function () {
      els.studentNoInput.value = els.studentNoInput.value.replace(/[^0-9]/g, '');
      checkExistingSubmissionHint();
    });

    // 상단 관리자 링크 오터치 방지 (2회 연속 클릭 시 이동)
    if ($('adminLinkBtn')) {
      $('adminLinkBtn').addEventListener('click', function (ev) {
        if (!state._adminLinkArmed) {
          ev.preventDefault();
          state._adminLinkArmed = true;
          var t = $('entryAdminToast');
          if (t) {
            t.textContent = '관리자 전용 메뉴입니다. 담당자라면 우측 상단 [관리자]를 한 번 더 누르세요.';
            t.style.display = 'block';
          }
          clearTimeout(state._adminLinkTimer);
          state._adminLinkTimer = setTimeout(function () {
            state._adminLinkArmed = false;
            if (t) t.style.display = 'none';
          }, 3000);
        }
      });
    }

    if ($('openLastResultBtn')) {
      $('openLastResultBtn').addEventListener('click', function () {
        var rec = loadLastResultRecall();
        if (!rec) return;
        state.lastSavedRecord = rec;
        showScreen('result');
        var syncBanner = $('syncStatusBanner');
        if (syncBanner) {
          syncBanner.className = 'banner ok';
          syncBanner.innerHTML = '<strong>최근 완료한 결과지를 다시 불러왔습니다.</strong> (' + escHtml(rec.cohortLabel) + ' · ' + escHtml(rec.studentNo) + '번)';
        }
        if (rec.phase === 'post') {
          Sync.fetchStudentPreRecord(rec.cohortKey, rec.studentNo).then(function (preRec) {
            renderReportUI(rec, preRec);
          });
        } else {
          renderReportUI(rec, null);
        }
      });
    }

    if ($('printMyResultBtn')) {
      $('printMyResultBtn').addEventListener('click', function () {
        window.print();
      });
    }

    $('startTrainingBtn').addEventListener('click', function () {
      tryStartSession(false);
    });

    if ($('guideTryExampleBtn')) {
      $('guideTryExampleBtn').addEventListener('click', function () {
        startPracticeSession(state.currentGuidePartNo || 1);
      });
    }

    if ($('exitPracticeBtn')) {
      $('exitPracticeBtn').addEventListener('click', function () {
        cancelLoop();
        state.isPracticeMode = false;
        showScreen('entry');
      });
    }

    if ($('guideBackBtn')) {
      $('guideBackBtn').addEventListener('click', function () {
        cancelLoop();
        state.isPracticeMode = false;
        showScreen('entry');
      });
    }

    if ($('quizBackBtn')) {
      $('quizBackBtn').addEventListener('click', function () {
        if (!state.isPracticeMode && (state.qIndex > 0 || state.results.length > 0) && !state._backConfirmArmed) {
          state._backConfirmArmed = true;
          var toast = $('quizLiveToast');
          if (toast) {
            toast.className = 'banner warn';
            toast.textContent = '⚠️ 진행 내역이 초기화됩니다. 처음 화면으로 돌아가려면 [← 뒤로] 버튼을 한 번 더 누르세요.';
            toast.style.display = 'block';
          }
          clearTimeout(state._backConfirmTimer);
          state._backConfirmTimer = setTimeout(function () {
            state._backConfirmArmed = false;
            if (!state.qFinished && toast) toast.style.display = 'none';
          }, 3500);
          return;
        }
        state._backConfirmArmed = false;
        clearTimeout(state._backConfirmTimer);
        cancelLoop();
        clearSessionDraft();
        state.isPracticeMode = false;
        state._advancing = false;
        state._submitting = false;
        showScreen('entry');
      });
    }

    // 안드로이드 뒤로가기 제스처 실수 방어
    window.addEventListener('popstate', function () {
      if (els.screenQuiz && els.screenQuiz.style.display !== 'none' && !state.isPracticeMode) {
        if (!state._popBackArmed) {
          state._popBackArmed = true;
          try { history.pushState({ hptQuiz: true }, ''); } catch (e) {}
          var toast = $('quizLiveToast');
          if (toast) {
            toast.className = 'banner warn';
            toast.textContent = '⚠️ 훈련 중 뒤로가기가 눌렸습니다. 종료하려면 한 번 더 뒤로가기를 누르세요. (진행 기록은 임시 저장됩니다)';
            toast.style.display = 'block';
          }
          saveSessionDraft();
          clearTimeout(state._popBackTimer);
          state._popBackTimer = setTimeout(function () {
            state._popBackArmed = false;
            if (!state.qFinished && toast) toast.style.display = 'none';
          }, 3000);
          return;
        }
        state._popBackArmed = false;
        cancelLoop();
        saveSessionDraft();
        showScreen('entry');
      }
    });

    if ($('replayCrashBtn')) {
      $('replayCrashBtn').addEventListener('click', function () {
        if (state.isPracticeMode) {
          startCurrentQuestion();
          return;
        }
        var curQ = state.questions[state.qIndex];
        if (!curQ || curQ.type !== 'reaction') return;
        setFeedbackVisible(false);
        playCalmReplaySequence(state.lastHitMap || {}, function () {
          redrawCurrentScene(true, state.lastHitMap || {});
          setFeedbackVisible(true);
        });
      });
    }

    $('guideConfirmBtn').addEventListener('click', function () {
      enterQuizWithAutoRotate(function () {
        startCurrentQuestion();
      });
    });

    if ($('rotateConfirmBtn')) {
      $('rotateConfirmBtn').addEventListener('click', function () {
        state.hasConfirmedLandscape = true;
        if ($('rotateGateOverlay')) $('rotateGateOverlay').style.display = 'none';
        var cb = state.pendingAfterRotate;
        state.pendingAfterRotate = null;
        if (typeof cb === 'function') cb();
      });
    }

    if ($('rotateBackBtn')) {
      $('rotateBackBtn').addEventListener('click', function () {
        state.pendingAfterRotate = null;
        if ($('rotateGateOverlay')) $('rotateGateOverlay').style.display = 'none';
        cancelLoop();
        state.isPracticeMode = false;
        showScreen('entry');
      });
    }

    function toggleCssLandscapeDirection() {
      if (!document.body.classList.contains('force-css-landscape')) return;
      state.preferCcwLandscape = !state.preferCcwLandscape;
      document.body.classList.toggle('force-css-landscape-ccw', state.preferCcwLandscape);
    }
    if ($('rotateFlipBtn')) {
      $('rotateFlipBtn').addEventListener('click', toggleCssLandscapeDirection);
    }
    if ($('quizFlipRotateBtn')) {
      $('quizFlipRotateBtn').addEventListener('click', toggleCssLandscapeDirection);
    }

    if ($('hotspotZoomBtn')) {
      $('hotspotZoomBtn').addEventListener('click', function () {
        state.isHotspotZoomed = !state.isHotspotZoomed;
        var stage = document.querySelector('.quiz-stage-area');
        var wrap = $('viewportWrap');
        if (stage) stage.classList.toggle('hs-zoom-scroll', state.isHotspotZoomed);
        if (wrap) wrap.classList.toggle('hs-zoomed', state.isHotspotZoomed);
        $('hotspotZoomBtn').textContent = state.isHotspotZoomed ? '🔍 축소' : '🔍 확대';
        $('hotspotZoomBtn').classList.toggle('active-zoom', state.isHotspotZoomed);
        triggerHaptic(18);
      });
    }

    // 실제 기기 회전/크기 변화 감지 시 가상 CSS 90도 회전 자동 동기화
    window.addEventListener('resize', syncCssLandscapeFallback);
    window.addEventListener('orientationchange', function () {
      setTimeout(syncCssLandscapeFallback, 120);
    });

    $('brakeReactionBtn').addEventListener('click', function () {
      handleReactionTrigger();
    });

    // 캔버스 터치: 1~5번은 위험 인지 반응, 6~10번은 위험 위치 마킹
    els.canvas.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var q = state.questions[state.qIndex];
      if (!q || state.qFinished || !state.mediaReady) return;
      if (q.type === 'reaction') {
        handleReactionTrigger();
      } else {
        var rect = els.canvas.getBoundingClientRect();
        var mapped = window.HazardScoring.mapCanvasTouchCoords(
          ev.clientX, ev.clientY, rect,
          document.body.classList.contains('force-css-landscape'),
          document.body.classList.contains('force-css-landscape-ccw')
        );
        handleHotspotTap(mapped.nx, mapped.ny);
      }
    });

    $('undoSpotBtn').addEventListener('click', function () {
      if (state.qFinished || !state.hotspotClicks.length) return;
      state.hotspotClicks.pop();
      state._hotspotConfirmWarned = false;
      $('quizLiveToast').style.display = 'none';
      updateHotspotQuotaUI();
      redrawCurrentScene();
    });

    $('submitSpotsBtn').addEventListener('click', function () {
      if (state.qFinished) return;
      var q = state.questions[state.qIndex];
      var targetCnt = (q && q.hazards && q.hazards.length) || 2;
      if (state.hotspotClicks.length < targetCnt && !state._hotspotConfirmWarned) {
        state._hotspotConfirmWarned = true;
        var toast = $('quizLiveToast');
        if (toast) {
          toast.className = 'banner warn';
          toast.textContent = '⚠️ 핵심 위험 ' + targetCnt + '곳 중 ' + state.hotspotClicks.length + '곳만 선택했습니다. 더 찾거나 그대로 넘어가려면 [선택 완료]를 한 번 더 누르세요.';
          toast.style.display = 'block';
        }
        return;
      }
      finishHotspotQuestion(false);
    });

    $('nextQuestionBtn').addEventListener('click', function () {
      advanceNextStep();
    });

    $('preRetryUploadBtn').addEventListener('click', function () {
      if (!state.lastSavedRecord) return;
      var btn = $('preRetryUploadBtn');
      btn.disabled = true;
      btn.textContent = '전송 중...';
      Sync.submitTrainingRecord(state.lastSavedRecord).then(function (res) {
        btn.disabled = false;
        btn.textContent = '🔄 서버 재전송하기';
        updateSyncBanner(res);
      });
    });

    $('preDoneHomeBtn').addEventListener('click', function () {
      els.studentNoInput.value = '';
      if (els.ageInput) {
        els.ageInput.value = '';
        state.age = '';
        updateAgePreview();
      }
      els.duplicateBanner.style.display = 'none';
      state._submitting = false;
      state._advancing = false;
      showScreen('entry');
    });

    $('retryUploadBtn').addEventListener('click', function () {
      if (!state.lastSavedRecord) return;
      var btn = $('retryUploadBtn');
      btn.disabled = true;
      btn.textContent = '전송 중...';
      Sync.submitTrainingRecord(state.lastSavedRecord).then(function (res) {
        btn.disabled = false;
        btn.textContent = '🔄 서버 재전송하기';
        updateSyncBanner(res);
      });
    });

    $('resetHomeBtn').addEventListener('click', function () {
      els.studentNoInput.value = '';
      if (els.ageInput) {
        els.ageInput.value = '';
        state.age = '';
        updateAgePreview();
      }
      els.duplicateBanner.style.display = 'none';
      state._submitting = false;
      state._advancing = false;
      showScreen('entry');
    });

    window.addEventListener('beforeunload', function (e) {
      if (els.screenQuiz && els.screenQuiz.style.display !== 'none' && !state.isPracticeMode && !state.qFinished) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  function findExistingLocalRecord(cohortKey, studentNo, phase) {
    var list = Sync.getLocalRecords();
    for (var i = list.length - 1; i >= 0; i--) {
      var r = list[i];
      if (r.cohortKey === cohortKey && String(r.studentNo) === String(studentNo) && r.phase === phase && !r.isDemoData) {
        return r;
      }
    }
    return null;
  }

  function setFeedbackVisible(visible) {
    if ($('questionFeedbackBox')) {
      $('questionFeedbackBox').style.display = visible ? 'flex' : 'none';
    }
    if (els.screenQuiz) {
      els.screenQuiz.classList.toggle('has-feedback', !!visible);
    }
  }

  function updateAgePreview() {
    if (!els.ageInput) return;
    var parsed = parseAgeOrBirthYear(els.ageInput.value, state.year);
    if (parsed.valid) {
      state.age = parsed.age;
      state.ageGroup = parsed.ageGroup;
      if (els.autoAgeGroupBadge) {
        els.autoAgeGroupBadge.textContent = parsed.convertedFromBirthYear
          ? ('→ ' + parsed.age + '세 (' + parsed.ageGroup + ')')
          : parsed.ageGroup;
        els.autoAgeGroupBadge.style.display = 'inline-block';
      }
    } else {
      state.age = '';
      if (els.autoAgeGroupBadge) {
        els.autoAgeGroupBadge.textContent = '';
        els.autoAgeGroupBadge.style.display = 'none';
      }
    }
  }

  function checkExistingSubmissionHint() {
    els.entryErrorBox.style.display = 'none';
    var cNo = Sync.normalizeNumberInput(els.cohortInput.value);
    var sNo = Sync.normalizeNumberInput(els.studentNoInput.value);
    if (cNo === '' || !sNo) {
      els.duplicateBanner.style.display = 'none';
      return;
    }
    var cKey = Sync.buildCohortKey(state.year, state.vehicleId, cNo);
    var dup = findExistingLocalRecord(cKey, sNo, state.phase);
    if (dup) {
      var phaseName = state.phase === 'pre' ? '교육 전' : '교육 후';
      els.duplicateBanner.className = 'banner warn';
      els.duplicateBanner.style.display = 'block';
      els.duplicateBanner.innerHTML =
        '<strong>' + escHtml(dup.cohortLabel) + ' ' + escHtml(sNo) + '번</strong> 교육생의 <strong>[' + phaseName + ']</strong> 제출 기록이 이미 있습니다. ' +
        (state.phase === 'pre'
          ? '교육이 끝난 뒤에는 <strong>[교육 후]</strong>를 선택해 진행해 주세요.'
          : '다시 진행하면 최신 기록으로 업데이트됩니다.');
    } else if (state.phase === 'post') {
      var list = Sync.getLocalRecords();
      var hasAnyCohortPre = list.some(function (r) { return r && r.cohortKey === cKey && r.phase === 'pre' && !r.isDemoData; });
      var hasMyPre = findExistingLocalRecord(cKey, sNo, 'pre');
      if (hasAnyCohortPre && !hasMyPre) {
        els.duplicateBanner.className = 'banner info';
        els.duplicateBanner.style.display = 'block';
        els.duplicateBanner.innerHTML =
          '해당 번호(<strong>' + escHtml(sNo) + '번</strong>)의 교육 전 기록이 이 기기에 없습니다. 출석번호가 맞는지 한 번 더 확인해 주세요.';
      } else {
        els.duplicateBanner.style.display = 'none';
      }
    } else {
      els.duplicateBanner.style.display = 'none';
    }
  }

  function tryStartSession(skipRangeWarn) {
    if (els.eduDateInput && els.eduDateInput.value) {
      state.eduDate = els.eduDateInput.value;
      state.year = parseInt(state.eduDate.slice(0, 4), 10) || new Date().getFullYear();
    }
    var cNo = Sync.normalizeNumberInput(els.cohortInput.value);
    var sNo = Sync.normalizeNumberInput(els.studentNoInput.value);
    var parsedAge = parseAgeOrBirthYear(els.ageInput ? els.ageInput.value : '', state.year);

    if (cNo === '') {
      showEntryError('교육기수를 숫자로 입력해 주세요. (예: 48)');
      els.cohortInput.focus();
      return;
    }
    if (sNo === '') {
      showEntryError('교육생 번호를 숫자로 입력해 주세요. (예: 15)');
      els.studentNoInput.focus();
      return;
    }
    if (state.settings.requireAgeGroup !== false && els.ageInput) {
      if (!parsedAge.valid) {
        showEntryError(parsedAge.errorType === 'empty'
          ? '나이 또는 출생연도 4자리를 입력해 주세요. (예: 54 또는 1972)'
          : '나이는 15세~99세(또는 출생연도 4자리)로 입력해 주세요. (예: 54 또는 1972)');
        els.ageInput.focus();
        return;
      }
      state.age = parsedAge.age;
      state.ageGroup = parsedAge.ageGroup;
    } else if (parsedAge.valid) {
      state.age = parsedAge.age;
      state.ageGroup = parsedAge.ageGroup;
    }

    state.isTestMode = (cNo === '0');

    // 생년월일(예: 1965)이나 전화번호를 기수·출석번호 칸에 잘못 넣는 고령 교육생 실수 방지
    var warnKey = cNo + ':' + sNo;
    if (!skipRangeWarn && state._confirmedRangeKey !== warnKey) {
      if (parseInt(cNo, 10) > 300) {
        state._confirmedRangeKey = warnKey;
        showEntryError('입력하신 기수가 [' + cNo + '기]가 맞나요? 생년월일이 아닌 [교육 기수]를 입력해 주세요. 맞다면 시작 버튼을 한 번 더 눌러주세요.');
        return;
      }
      if (parseInt(sNo, 10) > 200) {
        state._confirmedRangeKey = warnKey;
        showEntryError('출석번호가 [' + sNo + '번]이 맞나요? 전화번호나 생년이 아닌 [교실 출석번호]를 확인해 주세요. 맞다면 시작 버튼을 한 번 더 눌러주세요.');
        return;
      }
    }

    state.cohortNo = cNo;
    state.studentNo = sNo;
    state.settings = Sync.getEffectiveSettings();

    var bank = Sync.getEffectiveQuestionBank();
    var qList = (bank.vehicles && bank.vehicles[state.vehicleId]) || [];
    if (!qList.length) {
      showEntryError('선택한 차종의 문항 데이터를 불러올 수 없습니다.');
      return;
    }

    // 사전진단(Form A) vs 사후진단(Form B 동형 변형) 자동 적용!
    state.questions = qList.map(function (q) {
      return Sync.resolveQuestionForPhase ? Sync.resolveQuestionForPhase(q, state.phase) : JSON.parse(JSON.stringify(q));
    });
    state.isPracticeMode = false;
    state.resumeRealPartAfterPractice = 0;
    state.qIndex = 0;
    state.results = [];
    state.hasConfirmedLandscape = false;
    state._advancing = false;
    state._submitting = false;
    state._hotspotConfirmWarned = false;

    // 안내 화면을 읽는 동안 현재 과정의 예시 + Q1~Q10 경량 미디어를 백그라운드 선제 캐싱!
    preloadSessionMedia(bank);

    showPartGuide(1);
  }

  function preloadSessionMedia(bank) {
    if (!Scene || !Scene.preloadMediaBatch) return;
    var items = [];
    var seenUrl = {};
    function pushQMedia(obj) {
      if (!obj) return;
      var vu = (obj.media && obj.media.videoUrl) || obj.videoUrl || '';
      var iu = obj.customImageUrl || (obj.media && obj.media.imageUrl) || obj.imageUrl || '';
      if (vu && !seenUrl[vu]) { seenUrl[vu] = true; items.push({ type: 'video', url: vu }); }
      if (iu && !seenUrl[iu]) { seenUrl[iu] = true; items.push({ type: 'image', url: iu }); }
    }
    var exList = (bank && bank.examples && bank.examples[state.vehicleId]) || [];
    var qList = state.questions || [];
    // 최우선 순위: 예시 1번 -> 실전 1~2번 -> 나머지 실전 -> 나머지 예시
    if (exList[0]) pushQMedia(exList[0]);
    if (qList[0]) pushQMedia(qList[0]);
    if (qList[1]) pushQMedia(qList[1]);
    qList.slice(2).forEach(pushQMedia);
    exList.slice(1).forEach(pushQMedia);
    Scene.preloadMediaBatch(items, false);
  }

  /**
   * 처음 문제를 접하는 교육생이 번호 입력 없이도 조작법과 예측 원리를 바로 익히는 [예시 2문항 체험 모드]
   */
  function startPracticeSession(resumePartNo) {
    var bank = Sync.getEffectiveQuestionBank();
    var exList = (bank.examples && bank.examples[state.vehicleId]) || [];
    if (!exList.length) {
      var fallbackList = (bank.vehicles && bank.vehicles[state.vehicleId]) || [];
      if (fallbackList.length >= 6) exList = [fallbackList[0], fallbackList[5]];
    }
    if (!exList.length) return;

    state.isPracticeMode = true;
    state.resumeRealPartAfterPractice = resumePartNo || 0;
    state.realQuestionsBackup = resumePartNo ? state.questions : null;
    state.realQIndexBackup = resumePartNo ? state.qIndex : 0;
    state.questions = JSON.parse(JSON.stringify(exList));
    state.qIndex = 0;
    state.results = [];
    enterQuizWithAutoRotate(function () {
      startCurrentQuestion();
    });
  }

  /**
   * 50~60대 어른용 자동 가로 회전 + 확인 버튼 게이트
   * - Android: Fullscreen + screen.orientation.lock('landscape')로 물리 화면 자동 회전 시도
   * - iOS / 회전잠금 폰: CSS 90° 자동 가로 회전(.force-css-landscape) 즉시 적용 (설정 건드릴 필요 없음!)
   * - 회전 후 [확인] 버튼을 누르면 비로소 타이머와 문제가 시작됩니다.
   */
  function syncCssLandscapeFallback() {
    var inQuiz = document.body.classList.contains('quiz-fullscreen-mode');
    if (!inQuiz) {
      document.body.classList.remove('force-css-landscape');
      document.body.classList.remove('force-css-landscape-ccw');
      if ($('rotateFlipBtn')) $('rotateFlipBtn').style.display = 'none';
      if ($('quizFlipRotateBtn')) $('quizFlipRotateBtn').style.display = 'none';
      return;
    }
    var isPortrait = window.innerHeight > window.innerWidth;
    document.body.classList.toggle('force-css-landscape', isPortrait);
    document.body.classList.toggle('force-css-landscape-ccw', isPortrait && state.preferCcwLandscape);
    if ($('rotateFlipBtn')) $('rotateFlipBtn').style.display = isPortrait ? 'inline-block' : 'none';
    if ($('quizFlipRotateBtn')) $('quizFlipRotateBtn').style.display = isPortrait ? 'inline-block' : 'none';
    updateRotateGateCopy(isPortrait);
  }

  function updateRotateGateCopy(isForcedCss) {
    var titleEl = $('rotateGateStatusTitle');
    var descEl = $('rotateGateStatusDesc');
    if (!titleEl || !descEl) return;
    if (isForcedCss) {
      titleEl.textContent = '화면을 가로로 전환했습니다';
      descEl.innerHTML =
        '스마트폰 <strong>윗부분(카메라)이 왼쪽으로 가도록</strong> 눕혀 잡으시면 바로 보입니다.<br>' +
        '반대 방향이 편하시면 아래 <strong>[화면 방향 뒤집기]</strong>를 눌러주세요.';
    } else {
      titleEl.textContent = '가로 화면 준비 완료';
      descEl.innerHTML =
        '운전석 시야가 넓게 보이도록 <strong>가로 화면</strong>으로 전환되었습니다.<br>' +
        '화면이 가로로 잘 보이신다면 아래 <strong>확인</strong> 버튼을 눌러 시작하세요.';
    }
  }

  function enterQuizWithAutoRotate(onReady) {
    // 직전 회차(예시·이전 문항) 화면 잔상 비우기
    cancelLoop();
    if (els.canvas && els.canvas.getContext) {
      try { els.canvas.getContext('2d').clearRect(0, 0, els.canvas.width, els.canvas.height); } catch (e) {}
    }
    setFeedbackVisible(false);
    if ($('quizLiveToast')) $('quizLiveToast').style.display = 'none';
    if ($('reactionControls')) $('reactionControls').style.display = 'none';
    if ($('hotspotControls')) $('hotspotControls').style.display = 'none';
    if ($('quizCounterText')) {
      $('quizCounterText').textContent = state.isPracticeMode
        ? '연습 체험 준비 중'
        : ('문제 1 / ' + ((state.questions && state.questions.length) || 10));
    }
    if ($('quizTypeBadge')) {
      $('quizTypeBadge').className = 'q-badge';
      $('quizTypeBadge').textContent = state.isPracticeMode ? '연습 체험' : '평가 준비';
    }
    if ($('quizContextBanner')) $('quizContextBanner').innerHTML = '';
    if ($('quizClickQuotaText')) $('quizClickQuotaText').textContent = '';
    if ($('quizTimerPill')) {
      $('quizTimerPill').textContent = '준비중';
      $('quizTimerPill').className = 'timer-pill';
    }
    showScreen('quiz');
    try { history.pushState({ hptQuiz: true }, ''); } catch (e) {}
    // 1. 네이티브 전체화면 + 가로 고정 시도 (Android Chrome / 삼성인터넷에서 실제 자동 회전!)
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        var fsProm = document.documentElement.requestFullscreen();
        if (fsProm && fsProm.then) {
          fsProm.then(function () {
            try {
              if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(function () {});
              }
            } catch (e) {}
            setTimeout(syncCssLandscapeFallback, 150);
          }).catch(function () {
            syncCssLandscapeFallback();
          });
        }
      } else if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(function () {});
      }
    } catch (e) {}

    // 2. 회전잠금·iOS 등 세로 상태 기기에는 즉시 CSS 자동 90° 가로 회전 적용
    syncCssLandscapeFallback();

    // 3. 데스크톱 넓은 가로 화면(900px 이상 가로)이나 이미 가로 확인을 마친 경우 바로 시작, 모바일·세로 화면에서만 확인 게이트 표시
    var isDesktopLandscape = window.innerWidth >= 900 && window.innerWidth > window.innerHeight && !document.body.classList.contains('force-css-landscape');
    var gate = $('rotateGateOverlay');
    if (!gate || state.hasConfirmedLandscape || isDesktopLandscape) {
      state.hasConfirmedLandscape = true;
      if (gate) gate.style.display = 'none';
      if (typeof onReady === 'function') onReady();
      return;
    }
    state.pendingAfterRotate = onReady;
    gate.style.display = 'flex';
    if (window.SoundFX) {
      window.SoundFX.speak('화면이 가로로 전환되었습니다. 스마트폰을 옆으로 잡으신 뒤 초록색 확인 버튼을 눌러주세요.');
    }
  }

  function showEntryError(msg) {
    els.entryErrorBox.textContent = '❌ ' + msg;
    els.entryErrorBox.style.display = 'block';
  }

  function showScreen(name) {
    state._advancing = false;
    var isQuiz = name === 'quiz';
    document.body.classList.toggle('quiz-fullscreen-mode', isQuiz);
    if (!isQuiz) {
      setFeedbackVisible(false);
      document.body.classList.remove('force-css-landscape');
      document.body.classList.remove('force-css-landscape-ccw');
      if ($('rotateGateOverlay')) $('rotateGateOverlay').style.display = 'none';
      try {
        if (screen.orientation && screen.orientation.unlock) {
          screen.orientation.unlock();
        }
      } catch (e) {}
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
      } catch (e) {}
    }

    els.screenEntry.style.display = name === 'entry' ? 'block' : 'none';
    els.screenGuide.style.display = name === 'guide' ? 'block' : 'none';
    els.screenQuiz.style.display = isQuiz ? 'flex' : 'none';
    els.screenPreComplete.style.display = name === 'pre_complete' ? 'block' : 'none';
    els.screenResult.style.display = name === 'result' ? 'block' : 'none';
    document.body.classList.toggle('result-wide-mode', name === 'result');
    if (name === 'entry') {
      renderDraftResumeBanner();
      renderLastResultRecall();
    }
    window.scrollTo(0, 0);
  }

  function showPartGuide(partNo) {
    state._advancing = false;
    state.currentGuidePartNo = partNo;
    var vMeta = Sync.getVehicleMeta(state.vehicleId);
    var hidePre = shouldHidePreFeedback(state.phase, false, state.isTestMode, state.settings);
    if ($('guideTryExampleBtn')) {
      var exBtn = $('guideTryExampleBtn');
      exBtn.style.display = partNo === 1 ? 'inline-block' : 'none';
      if (partNo === 1) {
        if (state.triedExamplePart1) {
          exBtn.textContent = '✓ 예시 체험 완료 (다시 해보기)';
          exBtn.classList.remove('btn-example-highlight');
        } else {
          exBtn.textContent = '★ 처음이라면 먼저! 예시 1회 체험 (30초)';
          exBtn.classList.add('btn-example-highlight');
        }
      }
    }
    if ($('guideIdentityStrip')) {
      var cLbl = Sync.formatCohortLabel(state.year, state.vehicleId, state.cohortNo);
      var phaseTxt = state.phase === 'post' ? '교육 후' : '교육 전';
      var idMsg = '현재 응시 정보: <strong>' + escHtml(cLbl) + ' · ' + escHtml(state.studentNo) + '번</strong>' +
        (state.age ? ' (' + escHtml(state.age) + '세 · ' + escHtml(state.ageGroup) + ')' : '') + ' · <strong>' + phaseTxt + '</strong>';
      if (state.phase === 'post' && state.cohortNo !== '0') {
        var cKey = Sync.buildCohortKey(state.year, state.vehicleId, state.cohortNo);
        var hasLocalPre = !!findExistingLocalRecord(cKey, state.studentNo, 'pre');
        if (!hasLocalPre) {
          idMsg += '<br><span style="color:#b45309;">본인의 출석번호·기수가 교육 전과 동일한지 확인하세요.</span>';
        }
      }
      $('guideIdentityStrip').innerHTML = idMsg;
      $('guideIdentityStrip').style.display = 'block';
    }
    var maxEarlyCfg = Number(state.settings.maxEarlyClicksAllowed ?? 2);
    if (partNo === 1) {
      $('guideBadge').className = 'q-badge reaction';
      $('guideBadge').textContent = vMeta.name + ' · PART 1 (1~5번)';
      $('guideTitle').textContent = '실제 위험 인지 시점 측정';
      $('guideDesc').innerHTML =
        '사람·차량이 <strong>단순히 보일 때가 아니라</strong>,<br>' +
        '실제로 차도로 움직이거나·화물이 낙하하거나·위험하게 접근하는 순간 <strong>[위험 인지]</strong> 버튼을 누르세요.';
      var feedbackRuleLine = hidePre
        ? '• <strong>교육 전(사전진단)</strong>은 정확한 측정을 위해 문항별 점수·해설을 숨기며, 터치 시 <strong>[접수 완료]</strong> 표시 후 다음 문항으로 이동합니다.'
        : '• 늦게 눌러도 빨간 실패 화면 대신 <strong>어느 구역에서 인지가 늦었는지</strong>를 바로 알려드립니다.';
      $('guideTipBox').innerHTML =
        '<div><strong>확인 사항</strong><br>' +
        '• 위험 시작 전 조기 터치는 예비 주의로 안내되며, <strong>반복 사전 클릭(' + (maxEarlyCfg + 1) + '회 이상) 시 무효 처리</strong>됩니다.<br>' +
        feedbackRuleLine + '<br>' +
        '• <strong>전방 도로</strong>뿐 아니라 <strong>좌·우 사이드미러·룸미러·언더미러</strong>에서도 위험이 시작됩니다.' +
        '</div>';
    } else {
      $('guideBadge').className = 'q-badge hotspot';
      $('guideBadge').textContent = vMeta.name + ' · PART 2 (6~10번)';
      $('guideTitle').textContent = '핵심 위험 위치 직접 터치하기';
      $('guideDesc').innerHTML =
        '문항마다 <strong>2곳(6~7번) · 3곳(8~9번) · 4곳(10번)</strong>의 위험을 손가락으로 직접 터치하세요.<br>' +
        '전방 도로, 사각지대, 사이드·룸미러를 함께 살펴보세요.';
      $('guideTipBox').innerHTML =
        '<div><strong>조작 방법 (중요!)</strong><br>' +
        '• <strong>위험을 모두 터치한 뒤 반드시 아래 초록색 [선택 완료] 버튼</strong>을 눌러야 다음 문항으로 넘어갑니다.<br>' +
        '• 작은 미러·보행자가 잘 안 보이면 <strong>[🔍 확대]</strong> 버튼을 눌러 크게 보실 수 있습니다.<br>' +
        '• 잘못 찍었으면 <strong>[↩ 되돌리기]</strong>를 누르거나 찍은 번호를 다시 누르면 지워집니다.</div>';
    }
    showScreen('guide');
    if (window.SoundFX) {
      window.SoundFX.speak(partNo === 1
        ? '파트 일, 실제 위험 인지 시점 측정입니다. 준비되시면 아래 시작하기 버튼을 눌러주세요.'
        : '파트 이, 화면 속 핵심 위험 위치를 손가락으로 직접 터치한 뒤 선택 완료 버튼을 눌러주세요.');
    }
  }

  /* ------------------------------------------------------------------
   * 문항 실행 루프 (Part 1 동적 반응 & Part 2 위치 클릭)
   * ------------------------------------------------------------------ */
  function cancelLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.prepTimerId) {
      clearTimeout(state.prepTimerId);
      state.prepTimerId = null;
    }
    if ($('quizPrepOverlay')) $('quizPrepOverlay').style.display = 'none';
  }

  function startCurrentQuestion() {
    cancelLoop();
    state._advancing = false;
    state._hotspotConfirmWarned = false;
    if ($('nextQuestionBtn')) $('nextQuestionBtn').disabled = false;
    var q = state.questions[state.qIndex];
    var totalQ = state.questions.length;

    state.qFinished = false;
    state.braking = false;
    state.crashed = false;
    state.brakeSuccessBanner = null;
    state.crashElapsedSec = 0;
    state.lastHitMap = {};
    state.qElapsedSec = 0;
    state.lastVideoTime = 0;
    state.earlyClicks = 0;
    state.preAlertTimes = [];
    state.reactionClickTimes = [];
    state.hotspotClicks = [];
    state.mediaReady = false;
    state.mediaWaitStartPerf = performance.now();
    // 실사 영상(MP4) / 실사 사진(JPG·PNG) 즉시 로드 및 0초 리셋 (+ 다음 2문항 선제 프리로드)
    var vUrl = (q.media && q.media.videoUrl) || q.videoUrl || '';
    var iUrl = q.customImageUrl || (q.media && q.media.imageUrl) || q.imageUrl || '';
    if (vUrl && Scene.resetVideoToStart) Scene.resetVideoToStart(vUrl);
    else if (vUrl && Scene.preloadVideo) Scene.preloadVideo(vUrl, true);
    if (iUrl && Scene.preloadImage) Scene.preloadImage(iUrl);
    var lookAheadItems = [];
    for (var lookAhead = 1; lookAhead <= 2; lookAhead++) {
      var nextQ = state.questions && state.questions[state.qIndex + lookAhead];
      if (!nextQ) continue;
      var nvUrl = (nextQ.media && nextQ.media.videoUrl) || nextQ.videoUrl || '';
      var niUrl = nextQ.customImageUrl || (nextQ.media && nextQ.media.imageUrl) || nextQ.imageUrl || '';
      if (nvUrl) lookAheadItems.push({ type: 'video', url: nvUrl });
      if (niUrl) lookAheadItems.push({ type: 'image', url: niUrl });
    }
    if (lookAheadItems.length && Scene.preloadMediaBatch) {
      Scene.preloadMediaBatch(lookAheadItems, true);
    }
    // 3D 모드는 미세 타이밍 변동(±0.16초), 고정 실사 MP4는 영상 내 실제 전조 시각(baseOnset) 정확히 유지
    var baseOnset = Number(q.onsetSec || 1.65);
    state.effectiveOnsetSec = vUrl
      ? baseOnset
      : Math.max(0.95, Number((baseOnset + (Math.random() * 0.32 - 0.16)).toFixed(2)));
    state.qStartPerf = performance.now();

    $('quizCounterText').textContent = state.isPracticeMode
      ? ('연습 체험 ' + (state.qIndex + 1) + ' / ' + totalQ + ' (시간 제한 없음)')
      : ('문제 ' + (state.qIndex + 1) + ' / ' + totalQ);
    $('quizProgressFill').style.width = Math.round(((state.qIndex + 1) / totalQ) * 100) + '%';
    setFeedbackVisible(false);
    $('quizLiveToast').style.display = 'none';
    $('nextQuestionBtn').textContent = '다음 문항 →';
    if ($('replayCrashBtn')) {
      $('replayCrashBtn').textContent = state.isPracticeMode ? '다시하기' : '장면 다시보기';
      $('replayCrashBtn').style.display = (state.isPracticeMode || q.type === 'reaction') ? 'inline-block' : 'none';
    }
    if ($('exitPracticeBtn')) {
      $('exitPracticeBtn').style.display = state.isPracticeMode ? 'inline-block' : 'none';
    }

    // 확대 상태 초기화
    state.isHotspotZoomed = false;
    var stageArea = document.querySelector('.quiz-stage-area');
    if (stageArea) stageArea.classList.remove('hs-zoom-scroll');
    if ($('viewportWrap')) $('viewportWrap').classList.remove('hs-zoomed');
    if ($('hotspotZoomBtn')) {
      $('hotspotZoomBtn').textContent = '🔍 확대';
      $('hotspotZoomBtn').classList.remove('active-zoom');
    }

    var sit = q.situation || ((q.env && q.env.speedKmh ? '시속 ' + q.env.speedKmh + 'km/h 주행 중' : '전방 주행 중'));
    if ($('quizContextBanner')) {
      $('quizContextBanner').innerHTML =
        '<span><strong>주행상황:</strong> ' + escHtml(sit) + '</span>' +
        '<span style="font-size:12.5px; color:#fde68a;">전방 도로 + 좌·우·룸미러 함께 확인</span>';
    }
    if ($('quizStageSitChip')) {
      $('quizStageSitChip').textContent = sit;
      $('quizStageSitChip').style.display = 'inline-block';
    }

    if (q.type === 'reaction') {
      $('quizTypeBadge').className = 'q-badge reaction';
      $('quizTypeBadge').textContent = '위험 인지 측정';
      $('quizInstructionText').textContent = '실제로 움직이거나 돌발 위험이 시작되는 순간 [위험 인지]를 누르세요.';
      $('quizClickQuotaText').textContent = '';
      if ($('quizHudQuotaBadge')) $('quizHudQuotaBadge').style.display = 'none';
      $('reactionControls').style.display = 'block';
      $('hotspotControls').style.display = 'none';
      $('brakeReactionBtn').disabled = true;
      $('brakeReactionBtn').textContent = '상황 준비 중...';
      if (window.SoundFX && !state.isPracticeMode) {
        window.SoundFX.speak((state.qIndex + 1) + '번 문제, 실제 위험 움직임이 시작되면 위험 인지 버튼을 누르세요.');
      }
    } else {
      $('quizTypeBadge').className = 'q-badge hotspot';
      $('quizTypeBadge').textContent = '위험위치 탐색';
      var targetCnt = (q.hazards || []).length;
      $('quizInstructionText').textContent = '화면 속 핵심 위험 ' + targetCnt + '곳을 찾아 직접 터치하세요. (미러 포함)';
      $('reactionControls').style.display = 'none';
      $('hotspotControls').style.display = 'flex';
      updateHotspotQuotaUI();
      if (window.SoundFX && !state.isPracticeMode) {
        window.SoundFX.speak((state.qIndex + 1) + '번 문제, 핵심 위험 ' + targetCnt + '곳을 터치하세요.');
      }
    }

    function checkMediaReady(now) {
      if (vUrl) {
        if (Scene.isVideoReady && Scene.isVideoReady(vUrl)) return true;
        if (Scene.isVideoFailed && Scene.isVideoFailed(vUrl)) return true;
        if (now - state.mediaWaitStartPerf > 10000) return true;
        return false;
      }
      if (iUrl) {
        if (Scene.isImageReady && Scene.isImageReady(iUrl)) return true;
        if (Scene.isImageFailed && Scene.isImageFailed(iUrl)) return true;
        if (now - state.mediaWaitStartPerf > 8000) return true;
        return false;
      }
      return true;
    }

    function tick(now) {
      if (state.qFinished) return;

      // [핵심] 영상·사진이 실제로 준비되어 첫 프레임이 뜨기 전에는 타이머를 절대 차감하지 않음!
      if (!state.mediaReady) {
        if (!checkMediaReady(now)) {
          state.qElapsedSec = 0;
          state.qStartPerf = now;
          var pill = $('quizTimerPill');
          if (pill) {
            pill.textContent = '준비중';
            pill.className = 'timer-pill';
          }
          if (q.type === 'reaction' && $('brakeReactionBtn')) {
            $('brakeReactionBtn').disabled = true;
            $('brakeReactionBtn').textContent = '영상 준비 중...';
          }
          redrawCurrentScene();
          state.rafId = requestAnimationFrame(tick);
          return;
        }
        state.mediaReady = true;
        state.qStartPerf = now;
        state.qElapsedSec = 0;
        if (q.type === 'reaction' && $('brakeReactionBtn')) {
          $('brakeReactionBtn').disabled = false;
          $('brakeReactionBtn').textContent = '위험 인지 (터치)';
        }
      }

      var wallElapsed = (now - state.qStartPerf) / 1000;
      if (q.type === 'reaction' && vUrl && Scene.getVideoTime) {
        var vt = Scene.getVideoTime(vUrl);
        if (vt !== null && vt >= 0) {
          if (vt >= state.lastVideoTime - 0.15) state.lastVideoTime = vt;
          state.qElapsedSec = state.lastVideoTime;
        } else if (Scene.isVideoFailed && Scene.isVideoFailed(vUrl)) {
          state.qElapsedSec = wallElapsed;
        } else if (state.lastVideoTime > 0) {
          state.qElapsedSec = state.lastVideoTime;
        } else {
          state.qElapsedSec = wallElapsed > 1.2 ? wallElapsed : 0;
        }
      } else {
        state.qElapsedSec = wallElapsed;
      }

      var defSettings = (cfg && cfg.DEFAULT_SETTINGS) || {};
      var customReactionOverride = state.settings.reactionDurationSec && Number(state.settings.reactionDurationSec) !== Number(defSettings.reactionDurationSec || 5.6);
      var customHotspotOverride = state.settings.hotspotTimeLimitSec && Number(state.settings.hotspotTimeLimitSec) !== Number(defSettings.hotspotTimeLimitSec || 25);
      var limit = q.type === 'reaction'
        ? Number((customReactionOverride ? state.settings.reactionDurationSec : q.durationSec) || state.settings.reactionDurationSec || 5.6)
        : Number((customHotspotOverride ? state.settings.hotspotTimeLimitSec : q.timeLimitSec) || state.settings.hotspotTimeLimitSec || 25);
      var remain = Math.max(0, limit - state.qElapsedSec);

      // 연습 체험 모드에서는 시간 초과 실격 없이 영상이 처음부터 자동 반복 재생!
      if (state.isPracticeMode) {
        var pillPr = $('quizTimerPill');
        if (pillPr) {
          pillPr.textContent = '연습';
          pillPr.className = 'timer-pill';
        }
        if (q.type === 'reaction' && remain <= 0.06) {
          if (vUrl && Scene.resetVideoToStart) Scene.resetVideoToStart(vUrl);
          state.qStartPerf = now;
          state.qElapsedSec = 0;
          state.lastVideoTime = 0;
          state.earlyClicks = 0;
          state.preAlertTimes = [];
          state.reactionClickTimes = [];
          var repToast = $('quizLiveToast');
          if (repToast) {
            repToast.className = 'banner info';
            repToast.textContent = '영상이 처음부터 다시 재생됩니다 — 실제 위험 움직임이 시작될 때 눌러보세요';
            repToast.style.display = 'block';
            clearTimeout(state._preAlertToastTimer);
            state._preAlertToastTimer = setTimeout(function () {
              if (!state.qFinished && repToast) repToast.style.display = 'none';
            }, 2200);
          }
          redrawCurrentScene();
          state.rafId = requestAnimationFrame(tick);
          return;
        }
        redrawCurrentScene();
        state.rafId = requestAnimationFrame(tick);
        return;
      }

      updateTimerPill(remain);
      redrawCurrentScene();

      if (remain <= 0) {
        if (q.type === 'reaction') {
          finishReactionQuestion(false, null, false);
        } else {
          finishHotspotQuestion(true);
        }
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    }

    // Part 1 실전 문항은 영상 시작 전 0.9초 짧은 준비 호흡으로 상황 문구 확인 및 시선 정착을 도움
    if (q.type === 'reaction' && !state.isPracticeMode && $('quizPrepOverlay')) {
      var prepOv = $('quizPrepOverlay');
      if ($('quizPrepBadge')) $('quizPrepBadge').textContent = '문제 ' + (state.qIndex + 1) + ' / ' + totalQ + ' 준비';
      if ($('quizPrepTitle')) $('quizPrepTitle').textContent = sit;
      if ($('quizPrepDesc')) $('quizPrepDesc').textContent = '잠시 후 영상이 시작됩니다 · 도로와 미러를 함께 주시하세요';
      prepOv.style.display = 'flex';
      if ($('quizTimerPill')) {
        $('quizTimerPill').textContent = '준비';
        $('quizTimerPill').className = 'timer-pill';
      }
      state.prepTimerId = setTimeout(function () {
        state.prepTimerId = null;
        if (state.qFinished) return;
        prepOv.style.display = 'none';
        if (vUrl && Scene.resetVideoToStart) Scene.resetVideoToStart(vUrl);
        state.mediaWaitStartPerf = performance.now();
        state.qStartPerf = performance.now();
        state.rafId = requestAnimationFrame(tick);
      }, 900);
    } else {
      state.rafId = requestAnimationFrame(tick);
    }
  }

  function updateTimerPill(remainSec) {
    var pill = $('quizTimerPill');
    pill.textContent = remainSec.toFixed(1) + '초';
    pill.className = 'timer-pill' + (remainSec <= 5 ? ' urgent' : remainSec <= 10 ? ' warn' : '');
  }

  function redrawCurrentScene(revealOverride, hitIdsOverride) {
    var q = state.questions[state.qIndex];
    var guideSpot = null;
    if (state.isPracticeMode && !state.qFinished && !revealOverride && q) {
      var onset = Number(state.effectiveOnsetSec || q.onsetSec || 1.8);
      if (q.type === 'reaction') {
        var cxG = (q.cueActor && typeof q.cueActor.preX === 'number') ? q.cueActor.preX : 0.62;
        var cyG = (q.cueActor && typeof q.cueActor.preY === 'number') ? q.cueActor.preY : 0.54;
        guideSpot = state.qElapsedSec < onset
          ? { x: cxG, y: cyG, label: '실제 움직임이 시작될 때 버튼을 누르세요' }
          : { useCue: true, x: cxG, y: cyG, label: '지금 실제 위험 시작! 아래 [위험 인지] 터치' };
      } else if (Array.isArray(q.hazards) && state.hotspotClicks.length < q.hazards.length) {
        var nextHz = q.hazards[state.hotspotClicks.length] || q.hazards[0];
        if (nextHz) {
          guideSpot = {
            hzId: nextHz.id,
            x: nextHz.x,
            y: nextHz.y,
            label: '연습 가이드 (' + (state.hotspotClicks.length + 1) + '/' + q.hazards.length + '): 여기를 터치하세요'
          };
        }
      }
    }

    Scene.renderScene(els.canvas, state.vehicleId, q, {
      elapsedSec: state.qElapsedSec,
      effectiveOnsetSec: state.effectiveOnsetSec,
      braking: state.braking,
      crashed: state.crashed,
      crashElapsedSec: state.crashElapsedSec || 0,
      reveal: !!revealOverride,
      hitIds: hitIdsOverride || {},
      clicks: state.hotspotClicks,
      practiceGuideSpot: guideSpot,
      brakeSuccessBanner: state.brakeSuccessBanner || null
    });
  }

  /**
   * [다시 보기] 클릭 시: 빨간 충돌 연출 없이 해당 영상을 0초부터 차분히 재생해 위험 출현 시점을 복습
   */
  function playCalmReplaySequence(hitMapForAfter, onDone) {
    cancelLoop();
    var q = state.questions[state.qIndex];
    var vUrl = q && ((q.media && q.media.videoUrl) || q.videoUrl || '');
    if (vUrl && Scene.resetVideoToStart) {
      Scene.resetVideoToStart(vUrl);
    }
    var replayLimit = q && q.type === 'reaction' ? Math.min(Number(q.durationSec || 5.0), 6.5) : 1.5;
    state.crashed = false;
    state.braking = false;
    state.brakeSuccessBanner = null;
    state.qElapsedSec = 0;
    state.lastVideoTime = 0;
    if ($('quizTimerPill')) {
      $('quizTimerPill').textContent = '다시보기';
      $('quizTimerPill').className = 'timer-pill';
    }

    var startTs = performance.now();
    function replayTick(now) {
      var dt = (now - startTs) / 1000;
      if (vUrl && Scene.getVideoTime) {
        var vtR = Scene.getVideoTime(vUrl);
        state.qElapsedSec = (vtR !== null && vtR >= 0) ? vtR : dt;
      } else {
        state.qElapsedSec = dt;
      }
      redrawCurrentScene(false, hitMapForAfter);
      if (dt < replayLimit) {
        state.rafId = requestAnimationFrame(replayTick);
      } else {
        cancelLoop();
        if ($('quizTimerPill')) $('quizTimerPill').textContent = '복습완료';
        if (onDone) onDone();
      }
    }
    state.rafId = requestAnimationFrame(replayTick);
  }

  /**
   * 위험 인지 터치 시: 차분하게 [👀 위험 인지 기록! + 인지 시점·진단]을 화면에 0.65초간 표시
   */
  function playEmergencyBrakeSequence(reactionMs, onDone, sc) {
    cancelLoop();
    state.braking = true;
    state.crashed = false;
    var hidePre = shouldHidePreFeedback(state.phase, state.isPracticeMode, state.isTestMode, state.settings);
    if (hidePre) {
      // 교육 전 비공개 모드: 점수·반응시간 스포일러 없이 안정적인 접수 확인만 표시
      state.brakeSuccessBanner = {
        title: '✓ 인지 접수 완료',
        sub: '다음 문항으로 이동합니다'
      };
    } else {
      var deltaTxt = (sc && typeof sc.deltaSec === 'number') ? ('+' + sc.deltaSec.toFixed(2) + '초') : ('+' + (reactionMs / 1000).toFixed(2) + '초');
      var ptsTxt = (sc && sc.points) ? (' · ' + sc.points + '점/5점') : '';
      var titleTxt = (sc && sc.points >= 5)
        ? '즉각 위험 인지'
        : ((sc && sc.points === 4) ? '안정 위험 인지' : '위험 인지 기록 (지연)');
      state.brakeSuccessBanner = {
        title: titleTxt,
        sub: deltaTxt + ptsTxt
      };
    }

    var startBrk = performance.now();
    var holdDur = hidePre ? 0.48 : 0.62;
    function brakeTick(now) {
      var dt = (now - startBrk) / 1000;
      redrawCurrentScene(false, {});
      if (dt < holdDur) {
        state.rafId = requestAnimationFrame(brakeTick);
      } else {
        cancelLoop();
        if (onDone) onDone();
      }
    }
    state.rafId = requestAnimationFrame(brakeTick);
  }

  /* ------------------------------------------------------------------
   * Part 1: 위험 인지 시점 측정 (조기 실격·빨간 사고 없음 · 지연 구역 진단)
   * ------------------------------------------------------------------ */
  function handleReactionTrigger() {
    if (state.qFinished || !state.mediaReady) return;
    var q = state.questions[state.qIndex];
    var nowElapsed = (state.qElapsedSec > 0) ? state.qElapsedSec : ((performance.now() - state.qStartPerf) / 1000);
    var onset = Number(state.effectiveOnsetSec || q.onsetSec || 1.45);
    var maxEarly = Number(state.settings.maxEarlyClicksAllowed ?? 2);
    var speedKmh = (q.env && q.env.speedKmh) || 45;

    if (nowElapsed < 0.25) {
      return;
    }

    // 무음 환경에서도 교육생이 터치 접수를 체감할 수 있도록 햅틱 진동 + 버튼 플래시 제공
    var brkBtn = $('brakeReactionBtn');
    if (brkBtn) {
      brkBtn.classList.remove('brake-pressed-flash');
      void brkBtn.offsetWidth;
      brkBtn.classList.add('brake-pressed-flash');
    }

    state.reactionClickTimes.push(nowElapsed);
    var evRes = evaluateReactionScoringWindow(
      nowElapsed, onset, speedKmh, state.reactionClickTimes, state.earlyClicks, maxEarly
    );

    if (evRes.status === 'too_early') {
      return;
    }

    if (evRes.status === 'pre_alert') {
      triggerHaptic([35, 35, 35]);
      state.earlyClicks = evRes.nextEarly;
      if (!Array.isArray(state.preAlertTimes)) state.preAlertTimes = [];
      state.preAlertTimes.push(evRes.elapsedAtClickSec);
      var toast = $('quizLiveToast');
      if (toast) {
        var isLastChance = evRes.nextEarly >= evRes.maxAllowed;
        toast.className = isLastChance ? 'banner warn' : 'banner info';
        toast.textContent = isLastChance
          ? ('사전 클릭 ' + evRes.nextEarly + '회 — 한 번 더 미리 누르면 무효 처리됩니다. 실제 위험 시작 시 1번만 누르세요')
          : '예비 주의 확인 — 실제 위험 움직임이 시작되면 한 번 더 눌러주세요';
        toast.style.display = 'block';
        clearTimeout(state._preAlertToastTimer);
        state._preAlertToastTimer = setTimeout(function () {
          if (!state.qFinished && toast) toast.style.display = 'none';
        }, 2300);
      }
      return;
    }

    if (evRes.status === 'anticheat') {
      triggerHaptic([60, 40, 60]);
      finishReactionQuestion(false, null, true, evRes);
      return;
    }

    triggerHaptic(32);
    finishReactionQuestion(evRes.status === 'hit', evRes.reactionMs, false, evRes);
  }

  function finishReactionQuestion(isHit, reactionMs, disqualifiedEarly, scoringInfo) {
    state.qFinished = true;
    cancelLoop();
    $('brakeReactionBtn').disabled = true;
    $('quizLiveToast').style.display = 'none';

    var q = state.questions[state.qIndex];
    var zMeta = (cfg.ZONES && cfg.ZONES[q.hazardZone || 'front']) || { label: '전방 주시 영역', short: '전방' };
    var sc = scoringInfo || {
      points: 0,
      grade: '시간 내 미인지 (0점)',
      anticipationType: 'miss',
      elapsedAtClickSec: null,
      stoppingDistM: null,
      precursorAnticipated: false
    };

    var rec = {
      qNo: q.no,
      type: 'reaction',
      title: q.title,
      hit: isHit,
      reactionMs: isHit ? reactionMs : null,
      elapsedAtClickSec: sc.elapsedAtClickSec != null ? sc.elapsedAtClickSec : null,
      scoringPoints: isHit ? (sc.points || 0) : 0,
      scoringGrade: sc.grade || '',
      anticipationType: sc.anticipationType || 'miss',
      precursorAnticipated: !!sc.precursorAnticipated,
      precursorLeadSec: sc.precursorLeadSec || 0,
      onsetSec: sc.onsetSec != null ? sc.onsetSec : Number((state.effectiveOnsetSec || q.onsetSec || 0).toFixed(2)),
      preAlertSec: (state.preAlertTimes && state.preAlertTimes.length) ? state.preAlertTimes[0] : null,
      preAlertCount: (state.preAlertTimes && state.preAlertTimes.length) || 0,
      stoppingDistM: sc.stoppingDistM || null,
      antiCheatFlag: sc.status === 'anticheat',
      earlyClicks: state.earlyClicks || 0,
      disqualifiedEarly: !!disqualifiedEarly,
      hazardZone: q.hazardZone || 'front',
      riskType: q.riskType || 'latent'
    };
    state.results.push(rec);
    saveSessionDraft();

    function shortTip(txt) {
      var clean = String(txt || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^교통위험학 핵심 사례:\s*/g, '').replace(/^도로교통법 제\d+조(?: 제\d+항)?:\s*/g, '').replace(/^화성센터[^:]*:\s*/g, '').replace(/^(?:[:：·\-]\s*)+/, '').trim();
      var first = clean.split(/[.!?](?:\s|$)/)[0].trim();
      if (first.length > 84) first = first.slice(0, 82).replace(/\s+\S*$/, '') + '…';
      return first || clean.slice(0, 82);
    }

    var afterAnim = function () {
      var showFb = !shouldHidePreFeedback(state.phase, state.isPracticeMode, state.isTestMode, state.settings)
        && (state.isPracticeMode || state.isTestMode || state.phase === 'pre' || !!state.settings.showFeedbackOnPost);
      if (showFb) {
        state.crashed = false;
        redrawCurrentScene(true, {});
        var fbBanner = $('questionFeedbackBanner');
        var coreTip = shortTip(q.explanation);
        if (isHit) {
          fbBanner.className = sc.points >= 4 ? 'banner ok' : 'banner warn';
          var deltaDisp = (sc.deltaSec != null ? sc.deltaSec : (reactionMs / 1000)).toFixed(2);
          fbBanner.innerHTML =
            '<div class="fb-compact">' +
              '<div class="fb-head"><strong>' + escHtml(sc.grade) + '</strong> · +' + escHtml(deltaDisp) + '초</div>' +
              '<div class="fb-meta">확인 구역: <strong>' + escHtml(zMeta.label) + '</strong></div>' +
              '<div class="fb-tip">핵심: ' + escHtml(coreTip) + '</div>' +
            '</div>';
        } else {
          fbBanner.className = 'banner warn';
          var missTitle = sc.status === 'anticheat'
            ? (sc.grade || '반복 클릭 감지 (무효)')
            : ('시간 내 미인지 (' + zMeta.short + ')');
          fbBanner.innerHTML =
            '<div class="fb-compact">' +
              '<div class="fb-head"><strong>' + escHtml(missTitle) + '</strong></div>' +
              '<div class="fb-meta">' + escHtml((q.cueActor && q.cueActor.label) || q.title) + '</div>' +
              '<div class="fb-tip">핵심: ' + escHtml(coreTip) + '</div>' +
            '</div>';
        }
        if (state.isPracticeMode && state.qIndex === state.questions.length - 1) {
          $('nextQuestionBtn').textContent = state.resumeRealPartAfterPractice ? '연습 완료 · 본 문항 시작 ▶' : '연습 완료 · 돌아가기 →';
        }
        if ($('nextQuestionBtn')) $('nextQuestionBtn').disabled = false;
        $('reactionControls').style.display = 'none';
        setFeedbackVisible(true);
      } else {
        if (!isHit) {
          var t = $('quizLiveToast');
          if (t) {
            t.className = 'banner info';
            t.textContent = sc.status === 'anticheat'
              ? '반복 사전 클릭으로 해당 문항이 종료되었습니다 · 다음 문항으로 이동합니다'
              : '문항 시간이 종료되었습니다 · 다음 문항으로 이동합니다';
            t.style.display = 'block';
          }
          setTimeout(advanceNextStep, 480);
        } else {
          setTimeout(advanceNextStep, 120);
        }
      }
    };

    if (isHit) {
      playEmergencyBrakeSequence(reactionMs, afterAnim, sc);
    } else {
      afterAnim();
    }
  }

  /* ------------------------------------------------------------------
   * Part 2: 위험 위치 직접 터치(Hotspot) 처리
   * ------------------------------------------------------------------ */
  function updateHotspotQuotaUI() {
    var q = state.questions[state.qIndex];
    var targetCnt = (q.hazards || []).length;
    var maxClicks = targetCnt + Number(state.settings.extraHotspotClicksAllowed ?? 1);
    var curCnt = state.hotspotClicks.length;
    var remainClicks = Math.max(0, maxClicks - curCnt);
    $('quizClickQuotaText').textContent = '선택: ' + curCnt + ' / 최대 ' + maxClicks + '회 (여유 ' + remainClicks + '회)';
    if ($('quizHudQuotaBadge')) {
      $('quizHudQuotaBadge').textContent = '위험 ' + curCnt + '/' + targetCnt + ' · 최대 ' + maxClicks + '회';
      $('quizHudQuotaBadge').style.display = 'inline-block';
      $('quizHudQuotaBadge').classList.toggle('ready', curCnt >= targetCnt);
    }
    var submitBtn = $('submitSpotsBtn');
    if (submitBtn) {
      var isReady = curCnt >= targetCnt;
      submitBtn.classList.toggle('hs-submit-ready', isReady);
      submitBtn.textContent = !isReady
        ? (curCnt === 0 ? ('위험 ' + targetCnt + '곳 터치하세요') : (curCnt + '/' + targetCnt + ' 선택 중 · ' + (targetCnt - curCnt) + '곳 더'))
        : ('✓ ' + curCnt + '곳 완료 · 여기를 눌러 제출 →');
    }
  }

  function handleHotspotTap(nx, ny) {
    if (!state.mediaReady) return;
    var q = state.questions[state.qIndex];
    var nowMs = Math.round(performance.now() - state.qStartPerf);
    state._hotspotConfirmWarned = false;

    // 이미 찍은 마커 근처를 다시 누르면 취소(토글) 처리 + 명확한 알림
    for (var i = 0; i < state.hotspotClicks.length; i++) {
      var prev = state.hotspotClicks[i];
      var dPrev = Math.hypot(nx - prev.x, (ny - prev.y) * (9 / 16));
      if (dPrev < 0.045) {
        var removedNo = i + 1;
        state.hotspotClicks.splice(i, 1);
        triggerHaptic([18, 28, 18]);
        updateHotspotQuotaUI();
        redrawCurrentScene();
        var cancelToast = $('quizLiveToast');
        if (cancelToast) {
          cancelToast.className = 'banner info';
          cancelToast.textContent = '선택한 ' + removedNo + '번 마커를 취소했습니다.';
          cancelToast.style.display = 'block';
          clearTimeout(state._preAlertToastTimer);
          state._preAlertToastTimer = setTimeout(function () {
            if (!state.qFinished && cancelToast) cancelToast.style.display = 'none';
          }, 1800);
        }
        return;
      }
    }

    var targetCnt = (q.hazards || []).length;
    var maxClicks = targetCnt + Number(state.settings.extraHotspotClicksAllowed ?? 1);
    if (state.hotspotClicks.length >= maxClicks) {
      triggerHaptic([40, 35, 40]);
      var toast = $('quizLiveToast');
      toast.className = 'banner warn';
      toast.style.display = 'block';
      toast.textContent = '⚠️ 최대 터치 횟수(' + maxClicks + '회)에 도달했습니다. 수정하려면 기존 번호를 다시 누르거나 [↩ 되돌리기]를 누르세요.';
      return;
    }

    triggerHaptic(22);
    state.hotspotClicks.push({ x: nx, y: ny, timeMs: nowMs });
    updateHotspotQuotaUI();
    redrawCurrentScene();

    var readyToast = $('quizLiveToast');
    if (readyToast) {
      if (state.hotspotClicks.length === targetCnt) {
        readyToast.className = 'banner ok';
        readyToast.textContent = '✓ ' + targetCnt + '곳 선택 완료! 아래 초록색 [제출] 버튼을 눌러 다음 문항으로 이동하세요.';
        readyToast.style.display = 'block';
        clearTimeout(state._preAlertToastTimer);
        state._preAlertToastTimer = setTimeout(function () {
          if (!state.qFinished && readyToast) readyToast.style.display = 'none';
        }, 3200);
      } else {
        readyToast.style.display = 'none';
      }
    }
  }

  function finishHotspotQuestion() {
    state.qFinished = true;
    cancelLoop();
    $('quizLiveToast').style.display = 'none';

    var q = state.questions[state.qIndex];
    var hazards = q.hazards || [];
    var hitMap = {};
    var foundHazards = [];
    var falseClicks = 0;
    var isMobileCompact = document.body.classList.contains('force-css-landscape') || window.innerWidth <= 900;

    state.hotspotClicks.forEach(function (click) {
      var bestHz = null;
      var bestDist = 999;
      hazards.forEach(function (hz) {
        if (hitMap[hz.id]) return;
        // 16:9 화면비를 고려한 정규화 유클리드 거리 계산 + 모바일 터치 오차 보정
        var targetX = typeof hz._screenX === 'number' ? hz._screenX : hz.x;
        var targetY = typeof hz._screenY === 'number' ? hz._screenY : hz.y;
        var tol = computeHotspotHitTolerance(hz.r, hazards.length, isMobileCompact);
        var ptsToTest = [{ x: targetX, y: targetY, r: tol }];
        if (Array.isArray(hz.altPoints)) {
          hz.altPoints.forEach(function (ap) {
            if (ap && typeof ap.x === 'number' && typeof ap.y === 'number') {
              var apR = ap.r ? (isMobileCompact ? Math.min(0.14, ap.r + 0.015) : ap.r) : tol;
              ptsToTest.push({ x: ap.x, y: ap.y, r: apR });
            }
          });
        }
        ptsToTest.forEach(function (pt) {
          var dx = click.x - pt.x;
          var dy = (click.y - pt.y) * (9 / 16);
          var dist = Math.hypot(dx, dy);
          if (dist <= pt.r && dist < bestDist) {
            bestDist = dist;
            bestHz = hz;
          }
        });
      });

      if (bestHz) {
        hitMap[bestHz.id] = true;
        click.matchedHazardId = bestHz.id;
        foundHazards.push({
          id: bestHz.id,
          label: bestHz.label,
          zone: bestHz.zone || 'front',
          riskType: bestHz.riskType || 'visible',
          detectedMs: click.timeMs,
          order: foundHazards.length + 1
        });
      } else {
        falseClicks++;
      }
    });

    var missedLabels = hazards
      .filter(function (hz) { return !hitMap[hz.id]; })
      .map(function (hz) { return hz.label; });

    state.results.push({
      qNo: q.no,
      type: 'hotspot',
      title: q.title,
      hitCount: foundHazards.length,
      targetCount: hazards.length,
      falseClicks: falseClicks,
      foundHazards: foundHazards,
      missedLabels: missedLabels
    });
    saveSessionDraft();

    state.lastHitMap = hitMap;
    // 교육전(pre)에는 기본 비공개이지만 관리자 설정(showFeedbackOnPre) 켜짐·연습·0기·교육후에는 즉시 피드백 표시
    var showFb = !shouldHidePreFeedback(state.phase, state.isPracticeMode, state.isTestMode, state.settings)
      && (state.isPracticeMode || state.isTestMode || state.phase === 'pre' || !!state.settings.showFeedbackOnPost);
    if (showFb) {
      state.crashed = false;
      redrawCurrentScene(true, hitMap);
      var fbBanner = $('questionFeedbackBanner');
      var allFound = foundHazards.length === hazards.length && falseClicks === 0;
      var cleanEx = String(q.explanation || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^(?:[:：·\-]\s*)+/, '').split(/[.!?](?:\s|$)/)[0].trim();
      if (cleanEx.length > 84) cleanEx = cleanEx.slice(0, 82).replace(/\s+\S*$/, '') + '…';
      fbBanner.className = allFound ? 'banner ok' : 'banner warn';
      fbBanner.innerHTML =
        '<div class="fb-compact">' +
          '<div class="fb-head"><strong>' + hazards.length + '곳 중 ' + foundHazards.length + '곳 인지</strong>' +
          (falseClicks > 0 ? ' (오선택 ' + falseClicks + '회)' : '') + '</div>' +
          (missedLabels.length ? '<div class="fb-meta" style="color:#b91c1c;">미인지: ' + escHtml(missedLabels.join(', ')) + '</div>' : '') +
          '<div class="fb-tip">핵심: ' + escHtml(cleanEx) + '</div>' +
        '</div>';
      if (state.isPracticeMode && state.qIndex === state.questions.length - 1) {
        $('nextQuestionBtn').textContent = state.resumeRealPartAfterPractice ? '연습 완료 · 본 문항 시작 ▶' : '연습 완료 · 돌아가기 →';
      }
      if ($('nextQuestionBtn')) $('nextQuestionBtn').disabled = false;
      $('hotspotControls').style.display = 'none';
      setFeedbackVisible(true);
    } else {
      advanceNextStep();
    }
  }

  function advanceNextStep() {
    if (state._advancing) return;
    state._advancing = true;
    if ($('nextQuestionBtn')) $('nextQuestionBtn').disabled = true;
    var prevQ = state.questions[state.qIndex];
    state.qIndex++;
    if (state.qIndex >= state.questions.length) {
      if (state.isPracticeMode) {
        state.isPracticeMode = false;
        state.triedExamplePart1 = true;
        state.results = [];
        state._advancing = false;
        if (state.resumeRealPartAfterPractice && state.realQuestionsBackup) {
          state.questions = state.realQuestionsBackup;
          state.qIndex = state.realQIndexBackup || 0;
          var rp = state.resumeRealPartAfterPractice;
          state.resumeRealPartAfterPractice = 0;
          showPartGuide(rp);
        } else {
          showScreen('entry');
        }
        return;
      }
      finalizeAndRenderReport();
      return;
    }
    var nextQ = state.questions[state.qIndex];
    if (!state.isPracticeMode && prevQ.type === 'reaction' && nextQ.type === 'hotspot') {
      showPartGuide(2);
    } else {
      startCurrentQuestion();
    }
  }

  /* ------------------------------------------------------------------
   * 세션 집계 · 자동 기수 저장 · 개인 정밀 리포트 렌더링
   * ------------------------------------------------------------------ */
  function finalizeAndRenderReport() {
    if (state._submitting) return;
    state._submitting = true;
    var zoneStats = {
      front: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 },
      right_blind: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 },
      left_blind: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 },
      mirror: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 }
    };
    var riskStats = {
      visible: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 },
      latent: { total: 0, hits: 0, sumMs: 0, reactionTotal: 0, reactionHits: 0, reactionSumMs: 0, scanTotal: 0, scanHits: 0, scanSumMs: 0 }
    };

    var rHits = 0;
    var rTimes = [];
    var earlyTotal = 0;
    var preAlertTotal = 0;
    var scoringPointsTotal = 0;
    var anticipationCount = 0;
    var reflexCount = 0;
    var antiCheatCount = 0;
    var hsHits = 0;
    var hsTotal = 0;
    var falseTotal = 0;

    state.questions.forEach(function (q, idx) {
      var res = state.results[idx];
      if (!res) return;
      if (q.type === 'reaction') {
        var z = q.hazardZone || 'front';
        var rk = q.riskType || 'latent';
        if (zoneStats[z]) { zoneStats[z].total++; zoneStats[z].reactionTotal++; }
        if (riskStats[rk]) { riskStats[rk].total++; riskStats[rk].reactionTotal++; }
        earlyTotal += res.earlyClicks || 0;
        if (!res.antiCheatFlag) preAlertTotal += res.preAlertCount || 0;
        if (res.antiCheatFlag) antiCheatCount++;
        var pts = typeof res.scoringPoints === 'number' ? res.scoringPoints : (res.hit ? 4 : 0);
        scoringPointsTotal += pts;
        if (pts >= 4) anticipationCount++;
        else if (pts >= 1) reflexCount++;
        if (res.hit && res.reactionMs) {
          rHits++;
          rTimes.push(res.reactionMs);
          if (zoneStats[z]) {
            zoneStats[z].hits++;
            zoneStats[z].reactionHits++;
            zoneStats[z].reactionSumMs += res.reactionMs;
            zoneStats[z].sumMs += res.reactionMs;
          }
          if (riskStats[rk]) {
            riskStats[rk].hits++;
            riskStats[rk].reactionHits++;
            riskStats[rk].reactionSumMs += res.reactionMs;
            riskStats[rk].sumMs += res.reactionMs;
          }
        }
      } else {
        var hzList = q.hazards || [];
        hsTotal += hzList.length;
        hsHits += res.hitCount || 0;
        falseTotal += res.falseClicks || 0;

        var foundById = {};
        (res.foundHazards || []).forEach(function (fh) { foundById[fh.id] = fh; });

        hzList.forEach(function (hz) {
          var z2 = hz.zone || 'front';
          var rk2 = hz.riskType || 'visible';
          if (zoneStats[z2]) { zoneStats[z2].total++; zoneStats[z2].scanTotal++; }
          if (riskStats[rk2]) { riskStats[rk2].total++; riskStats[rk2].scanTotal++; }
          var matched = foundById[hz.id];
          if (matched) {
            if (zoneStats[z2]) {
              zoneStats[z2].hits++;
              zoneStats[z2].scanHits++;
              zoneStats[z2].scanSumMs += matched.detectedMs;
            }
            if (riskStats[rk2]) {
              riskStats[rk2].hits++;
              riskStats[rk2].scanHits++;
              riskStats[rk2].scanSumMs += matched.detectedMs;
            }
          }
        });
      }
    });

    var avgRt = rTimes.length
      ? Math.round(rTimes.reduce(function (a, b) { return a + b; }, 0) / rTimes.length)
      : null;

    // 5점->1점 실제 위험 시작 기준 채점(25점 만점 -> 50점 환산) + 위치탐색(50점, 0점 하한 보장으로 Part 1 점수 침식 방지)
    var scoreObj = computeSessionScores(scoringPointsTotal, hsHits, hsTotal, falseTotal);

    var summary = {
      totalScore: scoreObj.totalScore,
      part1Score: scoreObj.part1Score,
      part2Score: scoreObj.part2Score,
      formType: state.phase === 'post' ? 'FormB' : 'FormA',
      reactionHitCount: rHits,
      avgReactionMs: avgRt,
      scoringPointsTotal: scoringPointsTotal,
      scoringPointsMax: 25,
      anticipationCount: anticipationCount,
      reflexCount: reflexCount,
      antiCheatCount: antiCheatCount,
      totalEarlyClicks: earlyTotal,
      totalPreAlerts: preAlertTotal,
      hotspotHitCount: hsHits,
      hotspotTotalCount: hsTotal,
      totalFalseClicks: falseTotal,
      zoneStats: zoneStats,
      riskStats: riskStats
    };
    summary.style = Sync.classifyDriverStyle(summary);

    var cohortKey = Sync.buildCohortKey(state.year, state.vehicleId, state.cohortNo);
    var cohortLabel = Sync.formatCohortLabel(state.year, state.vehicleId, state.cohortNo);
    var bankVer = (Sync.getEffectiveQuestionBank() && Sync.getEffectiveQuestionBank().version) || '15.2.0';

    var record = {
      submissionId: 'HPT-' + cohortKey + '-S' + state.studentNo + '-' + state.phase + '-' + Date.now().toString(36),
      submittedAt: new Date().toISOString(),
      appVersion: bankVer,
      eduDate: state.eduDate,
      year: state.year,
      vehicleId: state.vehicleId,
      cohortNo: state.cohortNo,
      cohortKey: cohortKey,
      cohortLabel: cohortLabel,
      studentNo: state.studentNo,
      age: state.age || null,
      ageGroup: state.ageGroup,
      phase: state.phase,
      isTestMode: !!state.isTestMode,
      summary: summary,
      details: state.results
    };
    state.lastSavedRecord = record;
    clearSessionDraft();

    // [핵심] 정규 기수의 교육 전(pre) 완료 시 기본은 스포일러 차단(관리자 설정 showFeedbackOnPre가 켜져 있거나 0기 테스트면 결과지 공개)
    var hidePreResult = shouldHidePreFeedback(record.phase, false, record.isTestMode, state.settings);
    if (hidePreResult) {
      $('preCompleteMeta').textContent = Sync.formatStudentCode(record.year, record.cohortNo, record.studentNo) + ' (' + record.cohortLabel + ')';
      var pBanner = $('preSyncStatusBanner');
      pBanner.className = 'banner info';
      pBanner.textContent = '⏳ 사전진단 데이터를 중앙 서버로 안전하게 저장 중입니다...';
      showScreen('pre_complete');
      Sync.submitTrainingRecord(record).then(function (res) {
        updateSyncBanner(res);
      });
      return;
    }

    // 결과지 재열람 지원 (실수로 처음 화면으로 나가도 다시 볼 수 있도록 저장)
    saveLastResultRecall(record);

    // [교육 후(post), 0기 테스트, 또는 showFeedbackOnPre=true] 완료 시: 그래픽 정밀 분석 결과지 렌더링!
    showScreen('result');
    var syncBanner = $('syncStatusBanner');
    syncBanner.className = 'banner info';
    syncBanner.textContent = '⏳ 훈련 결과를 분석하고 있습니다...';

    if (record.phase === 'post') {
      Sync.fetchStudentPreRecord(record.cohortKey, record.studentNo).then(function (preRec) {
        renderReportUI(record, preRec);
      });
    } else {
      renderReportUI(record, null);
    }

    Sync.submitTrainingRecord(record).then(function (res) {
      updateSyncBanner(res);
    });
  }

  function updateSyncBanner(res) {
    var isPreHidden = state.lastSavedRecord && state.lastSavedRecord.phase === 'pre' && !state.lastSavedRecord.isTestMode && !state.settings.showFeedbackOnPre;
    var syncBanner = $(isPreHidden ? 'preSyncStatusBanner' : 'syncStatusBanner');
    var retryBtn = $(isPreHidden ? 'preRetryUploadBtn' : 'retryUploadBtn');
    var codeTxt = escHtml(Sync.formatStudentCode(state.lastSavedRecord.year, state.lastSavedRecord.cohortNo, state.lastSavedRecord.studentNo));
    if (res && res.ok) {
      retryBtn.style.display = 'none';
      syncBanner.className = 'banner ok';
      if (res.mode === 'test_mode') {
        syncBanner.innerHTML = '<strong>[0기 테스트 모드] 분석 완료</strong> — 정규 기수 통계에는 합산되지 않습니다.';
      } else if (res.mode === 'cloud') {
        syncBanner.innerHTML = '<strong>제출 완료</strong> (식별코드: <strong>' + codeTxt + '</strong>)';
      } else {
        syncBanner.innerHTML = '<strong>훈련 기록 저장 완료</strong> (식별코드: <strong>' + codeTxt + '</strong>)';
      }
    } else {
      retryBtn.style.display = 'inline-block';
      syncBanner.className = 'banner warn';
      syncBanner.innerHTML = '<strong>기기 내부에 임시 저장되었습니다.</strong> 연결 확인 후 [서버 재전송하기]를 눌러주세요.';
    }
  }

  function renderReportUI(record, preRec) {
    var container = $('visualReportContainer');
    if (container && window.ReportCharts) {
      container.innerHTML = window.ReportCharts.buildVisualReportHtml(record, preRec, state.questions, { expandTips: false });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
