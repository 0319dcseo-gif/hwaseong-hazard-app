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
    pendingAfterRotate: null,
    _advancing: false,
    _submitting: false,
    _hotspotConfirmWarned: false
  };

  /**
   * [v17.0.0 문헌 근거 PRT 5단계 채점 + 전조 인지 존중]
   * - Green(2000) Expected/Unexpected PRT & AASHTO(2018) 2.5초 기준 + 모바일 터치 보정 반영:
   *   <=0.85s: 5점(선제) / <=1.40s: 4점(안정) / <=2.10s: 3점(다소 지연) / <=2.85s: 2점(지연) / >2.85s: 1점(후행)
   * - 위험 시작 전(t < onsetSec) 신중한 클릭: 감점·상한·실격 없이 '예비 주의(pre_alert)' 긍정 기록 & 영상 계속 재생
   * - Anti-Cheat: 0.50초 내 3회 이상 기계적 연타 또는 한 문항 내 6회 이상 난사 시에만 무효 처리
   */
  function evaluateReactionScoringWindow(nowElapsed, onsetSec, speedKmh, clickTimes, earlyCount) {
    var allClicks = clickTimes || [];
    var recentBurst = allClicks.filter(function (t) { return nowElapsed - t <= 0.50; }).length;
    if (recentBurst >= 3 || allClicks.length >= 6) {
      return {
        status: 'anticheat',
        points: 0,
        grade: '연속 연타 감지 (무효)',
        anticipationType: 'anticheat',
        reactionMs: null,
        elapsedAtClickSec: Number(nowElapsed.toFixed(2)),
        onsetSec: Number((onsetSec || 0).toFixed(2)),
        stoppingDistM: null,
        precursorAnticipated: false
      };
    }

    if (nowElapsed < 0.25) {
      return { status: 'too_early', nextEarly: earlyCount || 0 };
    }

    var elapsedRounded = Number(nowElapsed.toFixed(2));
    var onsetRounded = Number((onsetSec || 0).toFixed(2));
    var curEarly = earlyCount || 0;
    if (nowElapsed < onsetSec) {
      var leadSec = Number((onsetSec - nowElapsed).toFixed(2));
      return {
        status: 'pre_alert',
        points: 0,
        elapsedAtClickSec: elapsedRounded,
        onsetSec: onsetRounded,
        leadSec: leadSec,
        nextEarly: curEarly + 1
      };
    }

    var mps = (speedKmh || 45) / 3.6;
    var deltaSec = Math.max(0, nowElapsed - onsetSec);
    var deltaRounded = Number(deltaSec.toFixed(2));
    var reactionMs = Math.max(120, Math.round(deltaSec * 1000));
    var distM = Number((mps * (reactionMs / 1000)).toFixed(1));
    var rawPts = 1;
    var rawGrade = '후행 인지 · 주의 (1점)';
    var rawAntType = 'late';
    var rawPrecursor = false;
    if (deltaSec <= 0.85) {
      rawPts = 5; rawGrade = '선제 위험 인지 (5점)'; rawAntType = 'anticipated'; rawPrecursor = true;
    } else if (deltaSec <= 1.40) {
      rawPts = 4; rawGrade = '안정 위험 인지 (4점)'; rawAntType = 'fast_reaction';
    } else if (deltaSec <= 2.10) {
      rawPts = 3; rawGrade = '인지 다소 지연 (3점)'; rawAntType = 'reflex';
    } else if (deltaSec <= 2.85) {
      rawPts = 2; rawGrade = '인지 지연 · 주의 (2점)'; rawAntType = 'delayed';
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
      cappedByPreAlerts: false
    };
  }

  /**
   * 차종별 핵심 위험 요소 가중치 (버스: 승객·미러 / 화물: 언더미러·적재·갓길 / 택시: 개문·우측이륜·취객 / 일반: 잠재위험·미러)
   */
  function getHazardWeight(vehicleId, hz) {
    if (!hz) return 1.0;
    var z = hz.zone || 'front';
    var actor = hz.actor || '';
    var rk = hz.riskType || 'visible';
    if (vehicleId === 'bus') {
      if (z === 'mirror' || ['mirror_bus_passenger', 'mirror_moto_right', 'under_mirror_child'].indexOf(actor) >= 0) return 1.5;
      if (rk === 'latent' || z === 'right_blind') return 1.2;
      return 1.0;
    }
    if (vehicleId === 'truck') {
      if (z === 'mirror' || ['under_mirror_worker', 'under_mirror_child', 'mirror_truck_left', 'shoulder_car', 'shoulder_driver_step'].indexOf(actor) >= 0) return 1.5;
      if (rk === 'latent' || z === 'right_blind') return 1.2;
      return 1.0;
    }
    if (vehicleId === 'taxi') {
      if (z === 'mirror' || ['open_door_taxi', 'door_opening_car', 'mirror_moto_right', 'drunk_ped', 'ped_phone'].indexOf(actor) >= 0) return 1.5;
      if (rk === 'latent' || z === 'right_blind') return 1.2;
      return 1.0;
    }
    if (z === 'mirror' || rk === 'latent' || ['child_chasing', 'dog_child_dash', 'rolling_ball', 'bus_front_ped', 'kickboard_right_cross'].indexOf(actor) >= 0) return 1.5;
    if (z === 'right_blind') return 1.2;
    return 1.0;
  }

  function getVehicleLineSvg(vehicleId) {
    var icons = {
      bus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16"/><path d="M8 18v2"/><path d="M16 18v2"/><circle cx="8" cy="14.5" r="0.8" fill="currentColor"/><circle cx="16" cy="14.5" r="0.8" fill="currentColor"/></svg>',
      truck: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="13" height="10" rx="1.5"/><path d="M15 9h4l3 3.5V16h-7V9z"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="18" cy="17.5" r="2"/></svg>',
      taxi: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4h5v2.5h-5z"/><path d="M4.5 11l2-4.5h11l2 4.5"/><rect x="3" y="11" width="18" height="6" rx="2"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
      general: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5l2.2-5h10.6l2.2 5"/><rect x="3" y="11.5" width="18" height="5.5" rx="2"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>'
    };
    return icons[vehicleId] || icons.general;
  }

  function normalizeAgeOrBirthYear(raw, refYear) {
    var digits = String(raw == null ? '' : raw).replace(/[^0-9]/g, '');
    if (!digits) return null;
    var n = parseInt(digits, 10);
    var yr = parseInt(refYear, 10) || new Date().getFullYear();
    if (digits.length === 4 && n >= 1920 && n <= yr - 14) {
      return yr - n;
    }
    if (isFinite(n) && n >= 15 && n <= 99) return n;
    return null;
  }

  function computeAgeGroupFromAge(ageVal) {
    var n = normalizeAgeOrBirthYear(ageVal);
    if (!isFinite(n) || n <= 0) return '';
    if (n < 40) return '20·30대';
    if (n < 50) return '40대';
    if (n < 60) return '50대';
    if (n < 70) return '60대';
    return '70대 이상';
  }

  // 자동 검증 및 공용 참조용 export
  window.HazardScoring = {
    normalizeAgeOrBirthYear: normalizeAgeOrBirthYear,
    computeAgeGroupFromAge: computeAgeGroupFromAge,
    evaluateReactionScoringWindow: evaluateReactionScoringWindow,
    getHazardWeight: getHazardWeight,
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
    renderEntrySeatGrid();
    bindEntryEvents();
    applyUrlPresets();
    updateAgePreview();
    checkResumeDraftBanner();
    checkAutoMatchPreBanner();
    refreshEntrySeatStatus();

    // 원격 설정/문항 비동기 동기화 및 미전송 큐 플러시
    Sync.syncRemoteConfigAndQuestions().then(function () {
      state.settings = Sync.getEffectiveSettings();
      if (!state.settings.requireAgeGroup && $('ageFieldBox')) {
        $('ageFieldBox').style.display = 'none';
      }
      refreshEntrySeatStatus();
    });
    Sync.flushPendingQueue();
  }

  var seatFetchTimer = null;
  function getActiveCohortKeyFromInputs() {
    var cNo = Sync.normalizeNumberInput(els.cohortInput && els.cohortInput.value);
    if (cNo === '' || cNo === '0') return '';
    return Sync.buildCohortKey(state.year, state.vehicleId, cNo);
  }

  function renderEntrySeatGrid() {
    var grid = $('entrySeatGrid');
    if (!grid) return;
    var curNo = Sync.normalizeNumberInput(els.studentNoInput && els.studentNoInput.value);
    var seats = state.cohortSeatStatus || {};
    var isPost = state.phase === 'post';
    var html = '';
    var preWaitCount = 0;
    for (var i = 1; i <= 36; i++) {
      var k = String(i);
      var st = seats[k] || { pre: false, post: false };
      var cls = 'entry-seat-btn';
      var title = i + '번';
      if (curNo === k) cls += ' selected';
      if (isPost && st.pre && !st.post) {
        cls += ' pre-waiting';
        title += ' (오전 제출 · 사후 대기)';
        preWaitCount++;
      } else if ((isPost && st.post) || (!isPost && st.pre)) {
        cls += ' already-done';
        title += ' (이미 제출됨)';
      }
      html += '<button type="button" class="' + cls + '" data-seat-no="' + i + '" title="' + title + '">' + i + '</button>';
    }
    grid.innerHTML = html;
    Array.prototype.forEach.call(grid.querySelectorAll('[data-seat-no]'), function (btn) {
      btn.addEventListener('click', function () {
        if (els.studentNoInput && els.studentNoInput.readOnly) return;
        var chosen = btn.getAttribute('data-seat-no');
        els.studentNoInput.value = chosen;
        state.studentNo = chosen;
        renderEntrySeatGrid();
        checkExistingSubmissionHint();
      });
    });
    var legend = $('entrySeatLegend');
    if (legend) {
      if (isPost && preWaitCount > 0) {
        legend.innerHTML = '<span style="color:#059669;font-weight:800;">초록 테두리: 오전 제출 완료(' + preWaitCount + '명)</span> · 회색 점: 제출됨';
      } else {
        legend.textContent = '숫자를 누르거나 위 칸에 직접 입력';
      }
    }
  }

  function refreshEntrySeatStatus() {
    if (seatFetchTimer) clearTimeout(seatFetchTimer);
    seatFetchTimer = setTimeout(function () {
      var ck = getActiveCohortKeyFromInputs();
      if (!ck || !Sync.fetchCohortSeatStatus) {
        state.cohortSeatStatus = {};
        renderEntrySeatGrid();
        return;
      }
      Sync.fetchCohortSeatStatus(ck).then(function (res) {
        if (res && res.seats) {
          state.cohortSeatStatus = res.seats;
          renderEntrySeatGrid();
          checkExistingSubmissionHint();
        }
      });
    }, 260);
  }

  function checkResumeDraftBanner() {
    var banner = $('resumeDraftBanner');
    var txt = $('resumeDraftText');
    if (!banner || !txt || !Sync.getQuizDraft) return;
    var draft = Sync.getQuizDraft();
    if (!draft || !Array.isArray(draft.results) || !draft.qIndex || draft.qIndex >= 10) {
      banner.style.display = 'none';
      return;
    }
    var vMeta = Sync.getVehicleMeta(draft.vehicleId);
    var phTxt = draft.phase === 'post' ? '교육 후' : '교육 전';
    txt.innerHTML = '<strong>진행 중이던 훈련 기록이 있습니다!</strong><br>' +
      vMeta.shortName + ' ' + draft.cohortNo + '기 · <strong>' + draft.studentNo + '번</strong> (' + phTxt + ') — <strong>' + (draft.qIndex + 1) + '/10번 문항부터</strong> 바로 이어서 풀 수 있습니다.';
    banner.style.display = 'block';
  }

  function resumeFromSavedDraft() {
    var draft = Sync.getQuizDraft && Sync.getQuizDraft();
    if (!draft) {
      checkResumeDraftBanner();
      return;
    }
    state.vehicleId = draft.vehicleId || state.vehicleId;
    state.phase = draft.phase || state.phase;
    state.year = draft.year || state.year;
    state.eduDate = draft.eduDate || state.eduDate;
    state.cohortNo = String(draft.cohortNo || '');
    state.studentNo = String(draft.studentNo || '');
    state.age = draft.age || '';
    state.ageGroup = draft.ageGroup || computeAgeGroupFromAge(draft.age) || '50대';
    state.isTestMode = !!draft.isTestMode;
    state.settings = Sync.getEffectiveSettings();

    var bank = Sync.getEffectiveQuestionBank();
    var qList = (bank.vehicles && bank.vehicles[state.vehicleId]) || [];
    state.questions = qList.map(function (q) {
      return Sync.resolveQuestionForPhase ? Sync.resolveQuestionForPhase(q, state.phase) : JSON.parse(JSON.stringify(q));
    });
    state.results = Array.isArray(draft.results) ? draft.results.slice(0) : [];
    state.qIndex = Math.max(0, Math.min(state.questions.length - 1, Number(draft.qIndex || 0)));
    state.isPracticeMode = false;
    state.resumeRealPartAfterPractice = 0;
    state.hasConfirmedLandscape = false;
    state._advancing = false;
    state._submitting = false;
    if ($('resumeDraftBanner')) $('resumeDraftBanner').style.display = 'none';
    preloadSessionMedia(bank);

    var targetQ = state.questions[state.qIndex];
    if (targetQ && targetQ.type === 'hotspot' && state.qIndex === 5) {
      showPartGuide(2);
    } else {
      enterQuizWithAutoRotate(function () {
        startCurrentQuestion();
      });
    }
  }

  function checkAutoMatchPreBanner() {
    var banner = $('autoMatchPreBanner');
    var txt = $('autoMatchPreText');
    if (!banner || !txt || !Sync.getTraineeProfile) return;
    if (state.phase !== 'post') {
      banner.style.display = 'none';
      return;
    }
    var prof = Sync.getTraineeProfile();
    if (!prof || !prof.studentNo || !prof.cohortNo) {
      banner.style.display = 'none';
      return;
    }
    var curCohort = Sync.normalizeNumberInput(els.cohortInput && els.cohortInput.value);
    var matchesCourse = (prof.vehicleId === state.vehicleId && prof.eduDate === state.eduDate);
    var matchesCohort = (curCohort !== '' && String(prof.cohortNo) === curCohort && prof.vehicleId === state.vehicleId);
    if (!matchesCourse && !matchesCohort) {
      banner.style.display = 'none';
      return;
    }
    if (els.cohortInput && !els.cohortInput.value && !els.cohortInput.readOnly) {
      els.cohortInput.value = String(prof.cohortNo);
      state.cohortNo = String(prof.cohortNo);
    }
    if (els.studentNoInput && !els.studentNoInput.value && !els.studentNoInput.readOnly) {
      els.studentNoInput.value = String(prof.studentNo);
      state.studentNo = String(prof.studentNo);
    }
    if (els.ageInput && !els.ageInput.value && prof.age) {
      els.ageInput.value = String(prof.age);
      updateAgePreview();
    }
    renderEntrySeatGrid();
    var vMeta = Sync.getVehicleMeta(prof.vehicleId);
    txt.innerHTML = '<strong>오전(교육 전) 기록 자동 연결!</strong><br>' +
      vMeta.shortName + ' ' + prof.cohortNo + '기 · <strong>' + prof.studentNo + '번</strong>' +
      (prof.age ? ' · ' + prof.age + '세(' + (prof.ageGroup || '') + ')' : '') + ' 정보로 바로 교육 후를 시작할 수 있습니다.';
    banner.style.display = 'block';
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
        '<span class="v-icon">' + getVehicleLineSvg(v.id) + '</span>' +
        '<span class="v-label">' + (v.shortName || v.name) + '</span>';
      btn.addEventListener('click', function () {
        state.vehicleId = v.id;
        Array.prototype.forEach.call(els.vehicleGrid.querySelectorAll('.vehicle-btn'), function (b) {
          b.classList.toggle('active', b.getAttribute('data-vehicle') === v.id);
        });
        checkExistingSubmissionHint();
        refreshEntrySeatStatus();
        checkAutoMatchPreBanner();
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
        if (pLock) els.eduDateInput.readOnly = true;
      }
      applied.push(pDate);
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
        $('cohortFieldBox').style.opacity = '0.8';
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
      els.presetBanner.style.display = 'flex';
      els.presetBanner.innerHTML =
        '<div><strong>강의실 QR 자동 입력 완료:</strong> [' + applied.join(' · ') + ']<br>' +
        (pStudent ? '본인의 <strong>나이</strong>를 입력한 뒤 바로 시작하세요!' : '본인의 <strong>교육생 번호(출석번호)</strong>와 나이를 입력하고 바로 시작하세요!') + '</div>';
      setTimeout(function () { (pStudent && els.ageInput ? els.ageInput : els.studentNoInput).focus(); }, 150);
    }
  }

  function setPhase(phase) {
    state.phase = phase;
    Array.prototype.forEach.call(document.querySelectorAll('.phase-btn'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-phase') === phase);
    });
    checkAutoMatchPreBanner();
    renderEntrySeatGrid();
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
      refreshEntrySeatStatus();
      checkAutoMatchPreBanner();
      checkExistingSubmissionHint();
    });

    els.studentNoInput.addEventListener('input', function () {
      els.studentNoInput.value = els.studentNoInput.value.replace(/[^0-9]/g, '');
      renderEntrySeatGrid();
      checkExistingSubmissionHint();
    });

    if ($('resumeDraftBtn')) {
      $('resumeDraftBtn').addEventListener('click', resumeFromSavedDraft);
    }
    if ($('discardDraftBtn')) {
      $('discardDraftBtn').addEventListener('click', function () {
        if (Sync.clearQuizDraft) Sync.clearQuizDraft();
        if ($('resumeDraftBanner')) $('resumeDraftBanner').style.display = 'none';
      });
    }
    if ($('autoMatchStartBtn')) {
      $('autoMatchStartBtn').addEventListener('click', function () {
        tryStartSession(false);
      });
    }
    if ($('autoMatchEditBtn')) {
      $('autoMatchEditBtn').addEventListener('click', function () {
        if ($('autoMatchPreBanner')) $('autoMatchPreBanner').style.display = 'none';
        if (els.studentNoInput) els.studentNoInput.focus();
      });
    }
    if ($('entryConfirmCancelBtn')) {
      $('entryConfirmCancelBtn').addEventListener('click', function () {
        if ($('entryConfirmModal')) $('entryConfirmModal').classList.remove('open');
        state._pendingStartValidated = false;
        if (els.studentNoInput && !els.studentNoInput.readOnly) els.studentNoInput.focus();
      });
    }
    if ($('entryConfirmOkBtn')) {
      $('entryConfirmOkBtn').addEventListener('click', function () {
        if ($('entryConfirmModal')) $('entryConfirmModal').classList.remove('open');
        if (state._pendingStartValidated) {
          state._pendingStartValidated = false;
          launchValidatedSession();
        }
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
        if (!state.isPracticeMode && (state.qIndex > 0 || state.results.length > 0)) {
          if (!confirm('지금까지 푼 진행 내역이 초기화됩니다. 처음 화면으로 돌아가시겠습니까?')) return;
          if (Sync.clearQuizDraft) Sync.clearQuizDraft();
        }
        cancelLoop();
        state.isPracticeMode = false;
        state._advancing = false;
        state._submitting = false;
        showScreen('entry');
        checkResumeDraftBanner();
      });
    }

    if ($('replayCrashBtn')) {
      $('replayCrashBtn').addEventListener('click', function () {
        if (state.isPracticeMode) {
          startCurrentQuestion();
          return;
        }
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
      document.body.classList.toggle('force-css-landscape-ccw');
    }
    if ($('rotateFlipBtn')) {
      $('rotateFlipBtn').addEventListener('click', toggleCssLandscapeDirection);
    }
    if ($('quizFlipRotateBtn')) {
      $('quizFlipRotateBtn').addEventListener('click', toggleCssLandscapeDirection);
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
      if (state.hotspotClicks.length === 0 && !state._hotspotConfirmWarned) {
        state._hotspotConfirmWarned = true;
        var toast = $('quizLiveToast');
        if (toast) {
          toast.className = 'banner warn';
          toast.textContent = '위험 위치를 1곳 이상 터치한 뒤 선택 완료를 누르세요. (그대로 넘어가려면 한 번 더 누르세요)';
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
        btn.textContent = '서버 재전송하기';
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
        btn.textContent = '서버 재전송하기';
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
      if (els.screenQuiz && els.screenQuiz.style.display === 'block' && !state.qFinished) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // 안드로이드 뒤로가기 버튼 오조작 방어
    window.addEventListener('popstate', function () {
      var inQuiz = els.screenQuiz && els.screenQuiz.style.display === 'flex';
      if (!inQuiz || state.isPracticeMode) return;
      var ok = confirm('현재 훈련 풀이 중입니다. 정말 나가시겠습니까?\n(확인 시 진행 중인 문항은 자동 저장되어 이어풀기 가능합니다.)');
      if (!ok) {
        try {
          if (window.history && window.history.pushState) {
            window.history.pushState({ hptQuiz: true }, '');
          }
        } catch (he) {}
      } else {
        cancelLoop();
        showScreen('entry');
        checkResumeDraftBanner();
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
    var raw = els.ageInput.value.replace(/[^0-9]/g, '');
    var resolvedAge = normalizeAgeOrBirthYear(raw);
    var grp = resolvedAge ? computeAgeGroupFromAge(resolvedAge) : '';
    var isBirth = (raw.length === 4 && resolvedAge !== null);
    state.age = resolvedAge ? String(resolvedAge) : '';
    if (grp) state.ageGroup = grp;
    if (els.autoAgeGroupBadge) {
      if (isBirth) {
        els.autoAgeGroupBadge.textContent = resolvedAge + '세 · ' + grp;
      } else {
        els.autoAgeGroupBadge.textContent = grp ? grp : '';
      }
      els.autoAgeGroupBadge.style.display = grp ? 'inline-block' : 'none';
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
        '<strong>' + dup.cohortLabel + ' ' + sNo + '번</strong> 교육생의 <strong>[' + phaseName + ']</strong> 제출 기록이 이미 있습니다. ' +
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
          '해당 번호(<strong>' + sNo + '번</strong>)의 교육 전 기록이 이 기기에 없습니다. 출석번호가 맞는지 한 번 더 확인해 주세요.';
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
    var ageRaw = els.ageInput ? els.ageInput.value.replace(/[^0-9]/g, '') : '';
    var ageNum = parseInt(ageRaw, 10);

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
      var convAge = normalizeAgeOrBirthYear(ageRaw);
      if (!ageRaw || !convAge) {
        showEntryError('나이(예: 54) 또는 출생연도 4자리(예: 1972)를 입력해 주세요.');
        els.ageInput.focus();
        return;
      }
      state.age = convAge;
      state.ageGroup = computeAgeGroupFromAge(convAge) || '50대';
    } else if (ageRaw) {
      var optAge = normalizeAgeOrBirthYear(ageRaw);
      if (optAge) {
        state.age = optAge;
        state.ageGroup = computeAgeGroupFromAge(optAge) || state.ageGroup;
      }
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

    // 1탭 최종 확인 + 중복 번호 2단계 경고 모달 표시
    var confirmModal = $('entryConfirmModal');
    if (confirmModal) {
      var vMeta = Sync.getVehicleMeta(state.vehicleId);
      var phaseTxt = state.phase === 'post' ? '교육 후' : '교육 전';
      var cKey = Sync.buildCohortKey(state.year, state.vehicleId, cNo);
      var localDup = findExistingLocalRecord(cKey, sNo, state.phase);
      var seatSt = (state.cohortSeatStatus && state.cohortSeatStatus[String(sNo)]) || null;
      var hasDup = !!(localDup || (seatSt && (state.phase === 'post' ? seatSt.post : seatSt.pre)));
      if ($('entryConfirmTitle')) $('entryConfirmTitle').textContent = hasDup ? '⚠️ 이미 제출된 번호입니다!' : '입력 정보가 맞나요?';
      if ($('entryConfirmBody')) {
        $('entryConfirmBody').innerHTML =
          '<div class="confirm-summary-line"><strong>' + vMeta.shortName + ' ' + cNo + '기</strong> · <strong style="color:#1d4ed8; font-size:22px;">' + sNo + '번</strong></div>' +
          '<div class="confirm-summary-sub">' + (state.age ? state.age + '세 (' + state.ageGroup + ')' : state.ageGroup) + ' · <strong>' + phaseTxt + '</strong></div>';
      }
      var dupWarnEl = $('entryConfirmDupWarn');
      if (dupWarnEl) {
        if (hasDup) {
          dupWarnEl.style.display = 'block';
          dupWarnEl.innerHTML = '<strong>' + sNo + '번</strong>의 <strong>[' + phaseTxt + ']</strong> 제출 기록이 이미 있습니다.<br>옆자리 번호를 잘못 선택하셨다면 <strong>[수정하기]</strong>를 눌러주세요.<br>본인 재응시가 맞다면 <strong>[네, 맞습니다]</strong>를 누르세요.';
        } else {
          dupWarnEl.style.display = 'none';
        }
      }
      if ($('entryConfirmOkBtn')) {
        $('entryConfirmOkBtn').textContent = hasDup ? '재응시 시작하기 ▶' : '네, 맞습니다 ▶';
      }
      state._pendingStartValidated = true;
      confirmModal.classList.add('open');
      return;
    }

    launchValidatedSession();
  }

  function launchValidatedSession() {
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
    if (Sync.clearQuizDraft) Sync.clearQuizDraft();
    if ($('resumeDraftBanner')) $('resumeDraftBanner').style.display = 'none';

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
      var iu = (obj.media && obj.media.imageUrl) || obj.imageUrl || obj.customImageUrl || '';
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
    if (!isPortrait) document.body.classList.remove('force-css-landscape-ccw');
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
        '화면 회전 잠금을 푸실 필요 없이 <strong>가로 화면</strong>으로 전환했습니다.<br>' +
        '스마트폰을 <strong>옆으로 편하게 눕혀 잡으신 뒤</strong> 아래 확인 버튼을 눌러주세요.';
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

    // 3. 이미 이번 훈련에서 가로 화면을 확인했으면(예: PART 2 전환) 바로 진행, 처음이면 어른용 확인 게이트 표시!
    var gate = $('rotateGateOverlay');
    if (!gate || state.hasConfirmedLandscape) {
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
    els.entryErrorBox.textContent = msg;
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

    if (isQuiz && !state.isPracticeMode) {
      try {
        if (window.history && window.history.pushState) {
          window.history.pushState({ hptQuiz: true }, '');
        }
      } catch (he) {}
    }

    els.screenEntry.style.display = name === 'entry' ? 'block' : 'none';
    els.screenGuide.style.display = name === 'guide' ? 'block' : 'none';
    els.screenQuiz.style.display = isQuiz ? 'flex' : 'none';
    els.screenPreComplete.style.display = name === 'pre_complete' ? 'block' : 'none';
    els.screenResult.style.display = name === 'result' ? 'block' : 'none';
    window.scrollTo(0, 0);
  }

  function showPartGuide(partNo) {
    state._advancing = false;
    state.currentGuidePartNo = partNo;
    var vMeta = Sync.getVehicleMeta(state.vehicleId);
    if ($('guideTryExampleBtn')) {
      $('guideTryExampleBtn').style.display = partNo === 1 ? 'inline-block' : 'none';
    }
    if ($('guideIdentityStrip')) {
      var cLbl = Sync.formatCohortLabel(state.year, state.vehicleId, state.cohortNo);
      var phaseTxt = state.phase === 'post' ? '교육 후' : '교육 전';
      var idMsg = '현재 응시 정보: <strong>' + cLbl + ' · ' + state.studentNo + '번</strong>' +
        (state.age ? ' (' + state.age + '세 · ' + state.ageGroup + ')' : '') + ' · <strong>' + phaseTxt + '</strong>';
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
    if (partNo === 1) {
      $('guideBadge').className = 'q-badge reaction';
      $('guideBadge').textContent = (vMeta.shortName || vMeta.name) + ' · 1단계 (1~5번)';
      $('guideTitle').textContent = '실제 위험 인지 시점 측정';
      $('guideDesc').innerHTML =
        '사람·차량이 <strong>단순히 보일 때가 아니라</strong>,<br>' +
        '실제로 차도로 움직이거나 위험하게 접근하는 순간 <strong>[위험 인지]</strong> 버튼을 누르세요.';
      $('guideTipBox').innerHTML =
        '<div><strong>진행 안내</strong><br>' +
        '• <strong>조금 일찍 눌러도 감점이나 실격이 없습니다.</strong> 실제 움직임이 시작될 때 한 번 더 눌러주세요.<br>' +
        '• 늦게 눌러도 실패 처리 대신 <strong>어느 구역에서 인지가 늦었는지</strong> 알려드립니다.<br>' +
        '• <strong>전방 도로</strong>와 <strong>좌·우 사이드미러·룸미러·언더미러</strong>를 함께 확인하세요.' +
        '</div>';
    } else {
      $('guideBadge').className = 'q-badge hotspot';
      $('guideBadge').textContent = (vMeta.shortName || vMeta.name) + ' · 2단계 (6~10번)';
      $('guideTitle').textContent = '화면 속 위험 위치 직접 찾기';
      $('guideDesc').innerHTML =
        '정답 개수는 미리 알려드리지 않습니다.<br>' +
        '운전석 화면에서 <strong>위험하다고 판단되는 곳을 모두 터치</strong>한 뒤 선택 완료를 누르세요.';
      $('guideTipBox').innerHTML =
        '<div><strong>진행 안내</strong><br>' +
        '• 전방 도로뿐 아니라 <strong>사이드미러·룸미러·언더미러</strong>까지 함께 확인하세요.<br>' +
        '• 잘못 누른 위치는 다시 누르거나 <strong>[취소]</strong>로 지울 수 있습니다.<br>' +
        '• 모두 찾았다고 생각되면 <strong>[선택 완료]</strong>를 눌러 다음으로 넘어갑니다.</div>';
    }
    showScreen('guide');
    if (window.SoundFX) {
      window.SoundFX.speak(partNo === 1
        ? '파트 일, 실제 위험 인지 시점 측정입니다. 준비되시면 아래 시작하기 버튼을 눌러주세요.'
        : '파트 이, 화면 속 핵심 위험 두 곳을 손가락으로 직접 터치해 주세요.');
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
    var iUrl = (q.media && q.media.imageUrl) || q.imageUrl || q.customImageUrl || '';
    if (vUrl && Scene.resetVideoToStart) Scene.resetVideoToStart(vUrl);
    else if (vUrl && Scene.preloadVideo) Scene.preloadVideo(vUrl, true);
    if (iUrl && Scene.preloadImage) Scene.preloadImage(iUrl);
    var lookAheadItems = [];
    for (var lookAhead = 1; lookAhead <= 2; lookAhead++) {
      var nextQ = state.questions && state.questions[state.qIndex + lookAhead];
      if (!nextQ) continue;
      var nvUrl = (nextQ.media && nextQ.media.videoUrl) || nextQ.videoUrl || '';
      var niUrl = (nextQ.media && nextQ.media.imageUrl) || nextQ.imageUrl || nextQ.customImageUrl || '';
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
    }
    if ($('exitPracticeBtn')) {
      $('exitPracticeBtn').style.display = state.isPracticeMode ? 'inline-block' : 'none';
    }

    var vMeta = Sync.getVehicleMeta(state.vehicleId);
    if ($('quizContextBanner')) {
      var sit = q.situation || ((q.env && q.env.speedKmh ? '시속 ' + q.env.speedKmh + 'km/h 주행 중' : '전방 주행 중'));
      $('quizContextBanner').innerHTML =
        '<span><strong>주행상황:</strong> ' + sit + '</span>' +
        '<span style="font-size:12.5px; color:#fde68a;">전방 도로 + 좌·우·룸미러 함께 확인</span>';
    }

    if (q.type === 'reaction') {
      $('quizTypeBadge').className = 'q-badge reaction';
      $('quizTypeBadge').textContent = '위험 인지 측정';
      $('quizInstructionText').textContent = '실제로 움직이거나 돌발 위험이 시작되는 순간 [위험 인지]를 누르세요.';
      $('quizClickQuotaText').textContent = '';
      $('reactionControls').style.display = 'block';
      $('hotspotControls').style.display = 'none';
      $('brakeReactionBtn').disabled = false;
      $('brakeReactionBtn').textContent = '위험 인지 (터치)';
      if (window.SoundFX && !state.isPracticeMode) {
        window.SoundFX.speak((state.qIndex + 1) + '번 문제, 실제 위험 움직임이 시작되면 위험 인지 버튼을 누르세요.');
      }
    } else {
      $('quizTypeBadge').className = 'q-badge hotspot';
      $('quizTypeBadge').textContent = '위험위치 탐색';
      $('quizInstructionText').textContent = '화면에서 위험하다고 판단되는 곳을 모두 터치하세요. (미러 포함)';
      $('reactionControls').style.display = 'none';
      $('hotspotControls').style.display = 'flex';
      updateHotspotQuotaUI();
      if (window.SoundFX && !state.isPracticeMode) {
        window.SoundFX.speak((state.qIndex + 1) + '번 문제, 위험하다고 판단되는 곳을 모두 터치한 뒤 선택 완료를 누르세요.');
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

      var limit = q.type === 'reaction'
        ? Number(q.durationSec || state.settings.reactionDurationSec || 4.8)
        : Number(q.timeLimitSec || state.settings.hotspotTimeLimitSec || 22);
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

    state.rafId = requestAnimationFrame(tick);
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
    var deltaTxt = (sc && typeof sc.deltaSec === 'number') ? ('+' + sc.deltaSec.toFixed(2) + '초') : ('+' + (reactionMs / 1000).toFixed(2) + '초');
    var ptsTxt = (sc && sc.points) ? (' · ' + sc.points + '점/5점') : '';
    var titleTxt = (sc && sc.points >= 5)
      ? '즉각 위험 인지'
      : ((sc && sc.points === 4) ? '안정 위험 인지' : '위험 인지 기록 (지연)');
    state.brakeSuccessBanner = {
      title: titleTxt,
      sub: deltaTxt + ptsTxt
    };

    var startBrk = performance.now();
    function brakeTick(now) {
      var dt = (now - startBrk) / 1000;
      redrawCurrentScene(false, {});
      if (dt < 0.62) {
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
    var maxEarly = Number(state.settings.maxEarlyClicksAllowed ?? 1);
    var speedKmh = (q.env && q.env.speedKmh) || 45;

    state.reactionClickTimes.push(nowElapsed);
    var evRes = evaluateReactionScoringWindow(
      nowElapsed, onset, speedKmh, state.reactionClickTimes, state.earlyClicks, maxEarly
    );

    if (evRes.status === 'too_early') {
      return;
    }

    if (evRes.status === 'pre_alert') {
      state.earlyClicks = evRes.nextEarly;
      if (!Array.isArray(state.preAlertTimes)) state.preAlertTimes = [];
      state.preAlertTimes.push(evRes.elapsedAtClickSec);
      var toast = $('quizLiveToast');
      if (toast) {
        toast.className = 'banner info';
        toast.textContent = '전조를 먼저 확인했습니다 — 실제 위험 움직임이 시작될 때 한 번 더 눌러주세요';
        toast.style.display = 'block';
        clearTimeout(state._preAlertToastTimer);
        state._preAlertToastTimer = setTimeout(function () {
          if (!state.qFinished && toast) toast.style.display = 'none';
        }, 2300);
      }
      return;
    }

    if (evRes.status === 'anticheat') {
      finishReactionQuestion(false, null, true, evRes);
      return;
    }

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
    persistActiveQuizDraft();

    function shortTip(txt) {
      var clean = String(txt || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^교통위험학 핵심 사례:\s*/g, '').replace(/^도로교통법 제\d+조(?: 제\d+항)?:\s*/g, '').replace(/^화성센터[^:]*:\s*/g, '').replace(/^(?:[:：·\-]\s*)+/, '').trim();
      var first = clean.split(/[.!?](?:\s|$)/)[0].trim();
      if (first.length > 84) first = first.slice(0, 82).replace(/\s+\S*$/, '') + '…';
      return first || clean.slice(0, 82);
    }

    var afterAnim = function () {
      var showFb = state.isPracticeMode || state.isTestMode || (state.phase === 'post' && !!state.settings.showFeedbackOnPost);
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
              '<div class="fb-head"><strong>' + sc.grade + '</strong> · +' + deltaDisp + '초</div>' +
              '<div class="fb-meta">확인 구역: <strong>' + zMeta.label + '</strong></div>' +
              '<div class="fb-tip">핵심: ' + coreTip + '</div>' +
            '</div>';
        } else {
          fbBanner.className = 'banner warn';
          var missTitle = sc.status === 'anticheat'
            ? '연속 광클 감지 (무효)'
            : ('시간 내 미인지 (' + zMeta.short + ')');
          fbBanner.innerHTML =
            '<div class="fb-compact">' +
              '<div class="fb-head"><strong>' + missTitle + '</strong></div>' +
              '<div class="fb-meta">' + ((q.cueActor && q.cueActor.label) || q.title) + '</div>' +
              '<div class="fb-tip">핵심: ' + coreTip + '</div>' +
            '</div>';
        }
        if (state.isPracticeMode && state.qIndex === state.questions.length - 1) {
          $('nextQuestionBtn').textContent = state.resumeRealPartAfterPractice ? '연습 완료 · 본 문항 시작 ▶' : '연습 완료 · 돌아가기 →';
        }
        if ($('nextQuestionBtn')) $('nextQuestionBtn').disabled = false;
        $('reactionControls').style.display = 'none';
        setFeedbackVisible(true);
      } else {
        setTimeout(advanceNextStep, 180);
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
    var cnt = state.hotspotClicks.length;
    $('quizClickQuotaText').textContent = cnt + '곳 선택';
    var submitBtn = $('submitSpotsBtn');
    if (submitBtn) {
      submitBtn.textContent = cnt ? (cnt + '곳 선택 완료') : '선택 완료';
    }
  }

  function handleHotspotTap(nx, ny) {
    if (!state.mediaReady) return;
    var q = state.questions[state.qIndex];
    var nowMs = Math.round(performance.now() - state.qStartPerf);
    state._hotspotConfirmWarned = false;

    // 이미 찍은 마커 근처를 다시 누르면 취소(토글) 처리
    for (var i = 0; i < state.hotspotClicks.length; i++) {
      var prev = state.hotspotClicks[i];
      var dPrev = Math.hypot(nx - prev.x, (ny - prev.y) * (9 / 16));
      if (dPrev < 0.045) {
        state.hotspotClicks.splice(i, 1);
        updateHotspotQuotaUI();
        redrawCurrentScene();
        return;
      }
    }

    var maxClicks = 6;
    if (state.hotspotClicks.length >= maxClicks) {
      var toast = $('quizLiveToast');
      toast.className = 'banner warn';
      toast.style.display = 'block';
      toast.textContent = '최대 6곳까지 선택할 수 있습니다. 수정하려면 번호를 다시 누르거나 [취소]를 누르세요.';
      return;
    }

    $('quizLiveToast').style.display = 'none';
    state.hotspotClicks.push({ x: nx, y: ny, timeMs: nowMs });
    updateHotspotQuotaUI();
    redrawCurrentScene();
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

    state.hotspotClicks.forEach(function (click) {
      var bestHz = null;
      var bestDist = 999;
      hazards.forEach(function (hz) {
        if (hitMap[hz.id]) return;
        // 16:9 화면비를 고려한 정규화 유클리드 거리 계산 + 실사 지면 접지 좌표(_screenX/_screenY) 및 altPoints 병행 판정
        var targetX = typeof hz._screenX === 'number' ? hz._screenX : hz.x;
        var targetY = typeof hz._screenY === 'number' ? hz._screenY : hz.y;
        var baseR = hz.r || 0.105;
        var tol = hazards.length >= 4
          ? Math.min(Math.max(baseR, 0.096), 0.115)
          : (hazards.length === 3 ? Math.min(Math.max(baseR, 0.095), 0.11) : Math.max(baseR, 0.105));
        var ptsToTest = [{ x: targetX, y: targetY, r: tol }];
        if (Array.isArray(hz.altPoints)) {
          hz.altPoints.forEach(function (ap) {
            if (ap && typeof ap.x === 'number' && typeof ap.y === 'number') {
              ptsToTest.push({ x: ap.x, y: ap.y, r: ap.r || tol });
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
          weight: getHazardWeight(state.vehicleId, bestHz),
          detectedMs: click.timeMs,
          order: foundHazards.length + 1
        });
      } else {
        falseClicks++;
      }
    });

    var missedHazards = hazards
      .filter(function (hz) { return !hitMap[hz.id]; })
      .map(function (hz) {
        return {
          id: hz.id,
          label: hz.label,
          zone: hz.zone || 'front',
          riskType: hz.riskType || 'visible',
          weight: getHazardWeight(state.vehicleId, hz)
        };
      });
    var missedLabels = missedHazards.map(function (hz) { return hz.label; });

    state.results.push({
      qNo: q.no,
      type: 'hotspot',
      title: q.title,
      hitCount: foundHazards.length,
      targetCount: hazards.length,
      falseClicks: falseClicks,
      foundHazards: foundHazards,
      missedLabels: missedLabels,
      missedHazards: missedHazards
    });
    persistActiveQuizDraft();

    state.lastHitMap = hitMap;
    // 교육전(pre)에는 정답 유출 방지를 위해 숨기되, 연습 모드 · 0기(테스트 모드) · 교육후에는 즉시 피드백 허용
    var showFb = state.isPracticeMode || state.isTestMode || (state.phase === 'post' && !!state.settings.showFeedbackOnPost);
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
          (missedLabels.length ? '<div class="fb-meta" style="color:#b91c1c;">미인지: ' + missedLabels.join(', ') + '</div>' : '') +
          '<div class="fb-tip">핵심: ' + cleanEx + '</div>' +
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
    var preAlertQuestionCount = 0;
    var scoringPointsTotal = 0;
    var anticipationCount = 0;
    var reflexCount = 0;
    var antiCheatCount = 0;
    var hsHits = 0;
    var hsTotal = 0;
    var weightedHits = 0;
    var weightedTotal = 0;
    var speedBonusPts = 0;
    var scanTimes = [];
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
        preAlertTotal += res.preAlertCount || 0;
        if ((res.preAlertCount || 0) > 0) preAlertQuestionCount++;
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
        var qScanSum = 0;
        var qScanCnt = 0;
        (res.foundHazards || []).forEach(function (fh) {
          foundById[fh.id] = fh;
          if (typeof fh.detectedMs === 'number' && fh.detectedMs > 0) {
            scanTimes.push(fh.detectedMs);
            qScanSum += fh.detectedMs;
            qScanCnt++;
          }
        });
        if (hzList.length > 0 && (res.hitCount || 0) === hzList.length && qScanCnt > 0 && (qScanSum / qScanCnt) <= 12000) {
          speedBonusPts += 1;
        }

        hzList.forEach(function (hz) {
          var w = getHazardWeight(state.vehicleId, hz);
          weightedTotal += w;
          var z2 = hz.zone || 'front';
          var rk2 = hz.riskType || 'visible';
          if (zoneStats[z2]) { zoneStats[z2].total++; zoneStats[z2].scanTotal++; }
          if (riskStats[rk2]) { riskStats[rk2].total++; riskStats[rk2].scanTotal++; }
          var matched = foundById[hz.id];
          if (matched) {
            weightedHits += w;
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
    var avgScanMs = scanTimes.length
      ? Math.round(scanTimes.reduce(function (a, b) { return a + b; }, 0) / scanTimes.length)
      : null;

    // Part 1: PRT 문헌 근거 5점 척도(25점 만점 -> 50점 환산)
    // Part 2: 차종별 핵심 위험 가중치(50점) + 100% 정탐 속도 가산(+1점/문항, 최대 +5) - 초반 2회 면제 후 오터치 감점(-2점/회, 최대 -10)
    var reactionScore = (scoringPointsTotal / 25) * 50;
    var baseHotspotScore = weightedTotal > 0 ? (weightedHits / weightedTotal) * 50 : 0;
    speedBonusPts = Math.min(5, speedBonusPts);
    var excessFalse = Math.max(0, falseTotal - 2);
    var falsePenalty = Math.min(10, excessFalse * 2);
    var hotspotScore = Math.max(0, Math.min(50, baseHotspotScore + speedBonusPts - falsePenalty));
    var totalScore = Math.max(0, Math.min(100, Math.round(reactionScore + hotspotScore)));

    var summary = {
      totalScore: totalScore,
      part1Score: Math.round(reactionScore),
      part2Score: Math.round(hotspotScore),
      formType: state.phase === 'post' ? 'FormB' : 'FormA',
      reactionHitCount: rHits,
      avgReactionMs: avgRt,
      avgScanMs: avgScanMs,
      scoringPointsTotal: scoringPointsTotal,
      scoringPointsMax: 25,
      anticipationCount: anticipationCount,
      preAlertQuestionCount: preAlertQuestionCount,
      reflexCount: reflexCount,
      antiCheatCount: antiCheatCount,
      totalEarlyClicks: earlyTotal,
      totalPreAlerts: preAlertTotal,
      hotspotHitCount: hsHits,
      hotspotTotalCount: hsTotal,
      weightedHotspotPct: weightedTotal > 0 ? Math.round((weightedHits / weightedTotal) * 100) : 0,
      speedBonusPts: speedBonusPts,
      falsePenalty: falsePenalty,
      totalFalseClicks: falseTotal,
      zoneStats: zoneStats,
      riskStats: riskStats
    };
    summary.style = Sync.classifyDriverStyle(summary);

    var cohortKey = Sync.buildCohortKey(state.year, state.vehicleId, state.cohortNo);
    var cohortLabel = Sync.formatCohortLabel(state.year, state.vehicleId, state.cohortNo);
    var bankVer = (Sync.getEffectiveQuestionBank() && Sync.getEffectiveQuestionBank().version) || '16.2.0';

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
    if (Sync.clearQuizDraft) Sync.clearQuizDraft();
    if (!record.isTestMode && Sync.saveTraineeProfile) {
      Sync.saveTraineeProfile({
        cohortKey: record.cohortKey,
        vehicleId: record.vehicleId,
        cohortNo: record.cohortNo,
        eduDate: record.eduDate,
        studentNo: record.studentNo,
        age: record.age,
        ageGroup: record.ageGroup,
        phase: record.phase
      });
    }
    renderCompletionStamp('preCompletionStamp', record, null);
    renderCompletionStamp('postCompletionStamp', record, null);

    // [핵심] 정규 기수의 교육 전(pre) 완료 시에는 점수·정답 스포일러 없이 제출완료 화면만 표시! (0기 테스트 모드는 즉시 결과지 확인 가능)
    if (record.phase === 'pre' && !record.isTestMode) {
      $('preCompleteMeta').textContent = Sync.formatStudentCode(record.year, record.cohortNo, record.studentNo) + ' (' + record.cohortLabel + ')';
      var pBanner = $('preSyncStatusBanner');
      pBanner.className = 'banner info';
      pBanner.textContent = '사전진단 데이터를 저장 중입니다...';
      showScreen('pre_complete');
      Sync.submitTrainingRecord(record).then(function (res) {
        updateSyncBanner(res);
      });
      return;
    }

    // [교육 후(post) 또는 0기 테스트] 완료 시: 그래픽 정밀 분석 결과지 렌더링!
    showScreen('result');
    var syncBanner = $('syncStatusBanner');
    syncBanner.className = 'banner info';
    syncBanner.textContent = '결과를 정리하고 있습니다...';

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

  function persistActiveQuizDraft() {
    if (state.isPracticeMode || !Sync.saveQuizDraft) return;
    Sync.saveQuizDraft({
      cohortKey: Sync.buildCohortKey(state.year, state.vehicleId, state.cohortNo),
      vehicleId: state.vehicleId,
      cohortNo: state.cohortNo,
      eduDate: state.eduDate,
      year: state.year,
      studentNo: state.studentNo,
      age: state.age || '',
      ageGroup: state.ageGroup || '',
      phase: state.phase,
      isTestMode: !!state.isTestMode,
      qIndex: state.qIndex + 1,
      results: state.results,
      savedAt: Date.now()
    });
  }

  function renderCompletionStamp(elId, record, syncRes) {
    var box = $(elId);
    if (!box || !record) return;
    var phTxt = record.phase === 'post' ? '교육 후' : '교육 전';
    var vMeta = Sync.getVehicleMeta(record.vehicleId);
    var nowTime = new Date().toTimeString().slice(0, 8);
    var syncBadge = '<span class="stamp-sync-pill info">저장 확인 중…</span>';
    if (syncRes) {
      if (syncRes.ok) {
        if (syncRes.mode === 'cloud') syncBadge = '<span class="stamp-sync-pill ok">서버 전송 완료 ✓</span>';
        else if (syncRes.mode === 'test_mode') syncBadge = '<span class="stamp-sync-pill ok">0기 테스트 저장 ✓</span>';
        else syncBadge = '<span class="stamp-sync-pill ok">기기 저장 완료 ✓</span>';
      } else {
        syncBadge = '<span class="stamp-sync-pill warn">재전송 대기 (기기 보관)</span>';
      }
    }
    box.innerHTML =
      '<div class="stamp-check-row"><span class="stamp-big-no">' + record.studentNo + '번</span>' +
      '<span class="stamp-phase-pill">' + phTxt + ' 제출 완료 ✓</span></div>' +
      '<div class="stamp-meta-row">' + vMeta.shortName + ' ' + record.cohortNo + '기 · ' + nowTime + ' · ' + syncBadge + '</div>';
  }

  function updateSyncBanner(res) {
    var isPreHidden = state.lastSavedRecord && state.lastSavedRecord.phase === 'pre' && !state.lastSavedRecord.isTestMode;
    renderCompletionStamp('preCompletionStamp', state.lastSavedRecord, res);
    renderCompletionStamp('postCompletionStamp', state.lastSavedRecord, res);
    var syncBanner = $(isPreHidden ? 'preSyncStatusBanner' : 'syncStatusBanner');
    var retryBtn = $(isPreHidden ? 'preRetryUploadBtn' : 'retryUploadBtn');
    var codeTxt = Sync.formatStudentCode(state.lastSavedRecord.year, state.lastSavedRecord.cohortNo, state.lastSavedRecord.studentNo);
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
