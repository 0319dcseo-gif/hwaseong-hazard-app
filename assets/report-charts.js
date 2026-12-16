/**
 * TS 화성교통안전체험교육센터 — 고가독성 그래픽 결과지 & 개인별 정밀 분석 레포트 렌더러 (ReportCharts)
 * - 교육생 완료 화면(#screenResult) 및 관리자 교육생 상세보기 모달(#studentDetailModal) 공통 시각화 모듈
 * - 도넛 게이지, 교육 전/후 비교 막대 차트, 시야 4영역 SVG 레이더 차트, 1~5번 반응시간 막대 차트, 6~10번 탐색 타임라인 제공
 */
(function () {
  'use strict';

  var ZONE_ORDER = ['front', 'right_blind', 'mirror', 'left_blind'];
  var ZONE_SHORT = {
    front: '전방 주시',
    right_blind: '우측 사각',
    mirror: '사이드·룸미러',
    left_blind: '좌측·대향'
  };
  var ZONE_COLORS = {
    front: '#2563eb',
    right_blind: '#ef4444',
    mirror: '#7c3aed',
    left_blind: '#f59e0b'
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanTitle(s) {
    return String(s == null ? '' : s)
      .replace(/^\[[^\]]+\]\s*/g, '')
      .trim();
  }

  function clamp(v, lo, hi) {
    if (!isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function renderDonutSvg(value, maxVal, color, unitLabel, subText) {
    var numVal = parseFloat(String(value == null ? '' : value).replace(/[^0-9.-]/g, ''));
    var pct = (maxVal > 0 && isFinite(numVal)) ? clamp(numVal / maxVal, 0, 1) : 0;
    var r = 44;
    var c = 2 * Math.PI * r;
    var dash = (pct * c).toFixed(1);
    return (
      '<div style="display:flex;align-items:center;gap:14px;">' +
        '<svg width="106" height="106" viewBox="0 0 110 110" style="flex-shrink:0;">' +
          '<circle cx="55" cy="55" r="' + r + '" fill="none" stroke="#e2e8f0" stroke-width="11" />' +
          '<circle cx="55" cy="55" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="11" ' +
            'stroke-linecap="round" stroke-dasharray="' + dash + ' ' + c.toFixed(1) + '" transform="rotate(-90 55 55)" />' +
          '<text x="55" y="53" text-anchor="middle" font-size="22" font-weight="900" fill="#0f172a">' + esc(value) + '</text>' +
          '<text x="55" y="70" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">' + esc(unitLabel) + '</text>' +
        '</svg>' +
        '<div style="min-width:0;">' + subText + '</div>' +
      '</div>'
    );
  }

  /**
   * 시야 4영역 SVG 레이더(다이아몬드 스파이더) 차트 (교육전 점선 + 교육후 실선 동시 중첩 지원)
   */
  function renderZoneRadarSvg(postZoneStats, preZoneStats) {
    var cx = 170, cy = 126, maxR = 72;
    // 상(전방), 우(우측사각), 하(미러), 좌(좌측대향) — 좌·우 라벨 잘림 방지를 위해 viewBox 폭 확장
    var dirs = [
      { key: 'front',       dx: 0,  dy: -1, lx: 170, ly: 24,  anchor: 'middle' },
      { key: 'right_blind', dx: 1,  dy: 0,  lx: 252, ly: 130, anchor: 'start'  },
      { key: 'mirror',      dx: 0,  dy: 1,  lx: 170, ly: 230, anchor: 'middle' },
      { key: 'left_blind',  dx: -1, dy: 0,  lx: 88,  ly: 130, anchor: 'end'    }
    ];

    function polyPoints(zStats) {
      return dirs.map(function (d) {
        var st = (zStats && zStats[d.key]) || { total: 0, hits: 0 };
        var rate = st.total > 0 ? clamp(st.hits / st.total, 0.08, 1) : 0.08;
        var px = cx + d.dx * maxR * rate;
        var py = cy + d.dy * maxR * rate;
        return px.toFixed(1) + ',' + py.toFixed(1);
      }).join(' ');
    }

    var gridHtml = [0.25, 0.5, 0.75, 1.0].map(function (lv) {
      var r = maxR * lv;
      var pts = [
        cx + ',' + (cy - r),
        (cx + r) + ',' + cy,
        cx + ',' + (cy + r),
        (cx - r) + ',' + cy
      ].join(' ');
      return '<polygon points="' + pts + '" fill="none" stroke="#e2e8f0" stroke-width="1.2" />';
    }).join('');

    var axisHtml = dirs.map(function (d) {
      var st = (postZoneStats && postZoneStats[d.key]) || { total: 0, hits: 0 };
      var pct = st.total > 0 ? Math.round((st.hits / st.total) * 100) : 0;
      return (
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + d.dx * maxR) + '" y2="' + (cy + d.dy * maxR) + '" stroke="#cbd5e1" stroke-width="1.2" />' +
        '<text x="' + d.lx + '" y="' + d.ly + '" text-anchor="' + d.anchor + '" font-size="11.5" font-weight="800" fill="#1e293b">' +
          ZONE_SHORT[d.key] + ' ' + pct + '%' +
        '</text>'
      );
    }).join('');

    var prePoly = preZoneStats
      ? '<polygon points="' + polyPoints(preZoneStats) + '" fill="rgba(148,163,184,0.18)" stroke="#64748b" stroke-width="2" stroke-dasharray="4 3" />'
      : '';

    var postPoly = '<polygon points="' + polyPoints(postZoneStats) + '" fill="rgba(37,99,235,0.24)" stroke="#2563eb" stroke-width="2.8" />';

    var dots = dirs.map(function (d) {
      var st = (postZoneStats && postZoneStats[d.key]) || { total: 0, hits: 0 };
      var rate = st.total > 0 ? clamp(st.hits / st.total, 0.08, 1) : 0.08;
      var px = cx + d.dx * maxR * rate;
      var py = cy + d.dy * maxR * rate;
      return '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4.5" fill="#1d4ed8" stroke="#fff" stroke-width="1.5" />';
    }).join('');

    return (
      '<svg width="100%" height="246" viewBox="0 0 340 246" style="display:block;margin:0 auto;max-width:340px;">' +
        gridHtml + axisHtml + prePoly + postPoly + dots +
      '</svg>' +
      (preZoneStats
        ? '<div style="text-align:center;font-size:11.5px;color:#64748b;margin-top:-4px;">' +
            '<span style="display:inline-block;width:10px;height:3px;background:#64748b;vertical-align:middle;margin-right:4px;"></span>교육 전 &nbsp;&nbsp;' +
            '<span style="display:inline-block;width:10px;height:3px;background:#2563eb;vertical-align:middle;margin-right:4px;"></span>교육 후' +
          '</div>'
        : '')
    );
  }

  /**
   * 시야 영역별 평균 인지 도달시간(초) 비교 가로 막대그래프
   */
  function renderZoneSpeedBars(zoneStats) {
    return ZONE_ORDER.map(function (zk) {
      var st = (zoneStats && zoneStats[zk]) || { total: 0, hits: 0, sumMs: 0 };
      var rate = st.total > 0 ? Math.round((st.hits / st.total) * 100) : 0;
      var hasSep = typeof st.reactionHits === 'number';
      var dynSec = hasSep
        ? (st.reactionHits > 0 ? (st.reactionSumMs / st.reactionHits / 1000) : null)
        : (st.hits > 0 ? (st.sumMs / st.hits / 1000) : null);
      var scanSec = (hasSep && st.scanHits > 0) ? (st.scanSumMs / st.scanHits / 1000) : null;

      var widthPct = 100;
      var barColor = '#cbd5e1';
      if (dynSec !== null) {
        var maxDyn = hasSep ? 3.0 : 8.0;
        widthPct = clamp((dynSec / maxDyn) * 100, 8, 100);
        barColor = dynSec <= (hasSep ? 1.0 : 2.2) ? '#16a34a' : dynSec <= (hasSep ? 1.8 : 4.5) ? '#2563eb' : '#ea580c';
      } else if (scanSec !== null) {
        widthPct = clamp((scanSec / 15.0) * 100, 8, 100);
        barColor = scanSec <= 6.0 ? '#16a34a' : scanSec <= 10.0 ? '#2563eb' : '#ea580c';
      }

      var timeTxt = '<strong style="color:#dc2626;">미인지</strong>';
      if (hasSep) {
        if (dynSec !== null && scanSec !== null) {
          timeTxt = '반응 <strong>' + dynSec.toFixed(2) + '초</strong> · 탐색 ' + scanSec.toFixed(1) + '초';
        } else if (dynSec !== null) {
          timeTxt = '반응 <strong>' + dynSec.toFixed(2) + '초</strong>';
        } else if (scanSec !== null) {
          timeTxt = '탐색 <strong>' + scanSec.toFixed(1) + '초</strong>';
        }
      } else if (dynSec !== null) {
        timeTxt = '평균 <strong>' + dynSec.toFixed(2) + '초</strong>';
      }

      return (
        '<div style="margin-bottom:13px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;color:#1e293b;">' +
            '<span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + ZONE_COLORS[zk] + ';margin-right:6px;"></span>' + ZONE_SHORT[zk] + '</span>' +
            '<span>' + timeTxt +
              ' <span style="color:#64748b;font-weight:600;">(전체 인지 ' + st.hits + '/' + st.total + ' · ' + rate + '%)</span></span>' +
          '</div>' +
          '<div style="height:11px;background:#f1f5f9;border-radius:999px;overflow:hidden;border:1px solid #e2e8f0;">' +
            '<div style="height:100%;width:' + widthPct.toFixed(1) + '%;background:' + barColor + ';border-radius:999px;"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /**
   * 1~5번 동적 인지반응 시간 세로 막대그래프 (1.0초 우수 기준선 포함)
   */
  function renderReactionBarChartSvg(details) {
    var rItems = (details || []).filter(function (d) { return d.type === 'reaction'; });
    if (!rItems.length) return '';

    var maxSec = 2.6;
    var chartH = 130;
    var baseLineY = 26 + chartH;
    var ref1SecY = baseLineY - (1.0 / maxSec) * chartH;

    var bars = rItems.map(function (d, i) {
      var x = 42 + i * 74;
      var sec = d.hit && d.reactionMs ? d.reactionMs / 1000 : null;
      var bh = sec !== null ? clamp((sec / maxSec) * chartH, 12, chartH) : chartH * 0.88;
      var by = baseLineY - bh;
      var col = sec === null ? '#ef4444' : (sec <= 0.85 ? '#16a34a' : sec <= 1.25 ? '#f59e0b' : '#ea580c');
      var ptsTag = typeof d.scoringPoints === 'number' ? (' (' + d.scoringPoints + '점)') : '';
      var topTxt = sec !== null ? sec.toFixed(2) + '초' + ptsTag : (d.antiCheatFlag ? '연타무효' : '미인지');

      return (
        '<rect x="' + x + '" y="' + by.toFixed(1) + '" width="38" height="' + bh.toFixed(1) + '" rx="6" fill="' + col + '" opacity="' + (sec === null ? '0.32' : '0.92') + '" />' +
        '<text x="' + (x + 19) + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="' + col + '">' + topTxt + '</text>' +
        '<text x="' + (x + 19) + '" y="' + (baseLineY + 17) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#334155">' + d.qNo + '번</text>' +
        '<text x="' + (x + 19) + '" y="' + (baseLineY + 31) + '" text-anchor="middle" font-size="10" fill="#64748b">' + esc(ZONE_SHORT[d.hazardZone || 'front'] || '전방') + '</text>'
      );
    }).join('');

    return (
      '<svg width="100%" height="196" viewBox="0 0 420 196" style="display:block;">' +
        '<line x1="24" y1="' + baseLineY + '" x2="404" y2="' + baseLineY + '" stroke="#cbd5e1" stroke-width="1.5" />' +
        '<line x1="24" y1="' + ref1SecY.toFixed(1) + '" x2="404" y2="' + ref1SecY.toFixed(1) + '" stroke="#16a34a" stroke-width="1.3" stroke-dasharray="5 4" />' +
        '<text x="402" y="' + (ref1SecY - 4).toFixed(1) + '" text-anchor="end" font-size="10" font-weight="800" fill="#15803d">안전 기준 1.00초</text>' +
        bars +
      '</svg>'
    );
  }

  /**
   * 6~10번 복합 위험 탐색 타임라인 및 인지 매트릭스
   */
  function renderHotspotTimelineRows(details) {
    var hItems = (details || []).filter(function (d) { return d.type === 'hotspot'; });
    if (!hItems.length) return '';

    return hItems.map(function (d) {
      var ratioPct = d.targetCount > 0 ? Math.round((d.hitCount / d.targetCount) * 100) : 0;
      var chips = (d.foundHazards || []).map(function (fh) {
        var zc = ZONE_COLORS[fh.zone] || '#2563eb';
        return (
          '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:#fff;border:1.5px solid ' + zc + ';font-size:11.5px;font-weight:700;color:#1e293b;">' +
            '<strong style="color:' + zc + ';">' + fh.order + '순위</strong> ' + esc(ZONE_SHORT[fh.zone] || fh.zone) + ' · ' + (fh.detectedMs / 1000).toFixed(1) + '초' +
          '</span>'
        );
      }).join(' ');

      var missCount = Math.max(0, (d.targetCount || 0) - (d.hitCount || 0));
      var missChip = missCount > 0
        ? ' <span style="display:inline-block;padding:3px 8px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:11.5px;font-weight:800;">미인지 ' + missCount + '곳</span>'
        : '';
      var falseChip = d.falseClicks > 0
        ? ' <span style="display:inline-block;padding:3px 8px;border-radius:999px;background:#fef3c7;color:#b45309;font-size:11.5px;font-weight:800;">오선택 ' + d.falseClicks + '회</span>'
        : '';

      return (
        '<div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
            '<strong style="font-size:13px;color:#0f172a;min-width:0;">' + d.qNo + '번 · ' + esc(cleanTitle(d.title)) + '</strong>' +
            '<span class="badge ' + (ratioPct === 100 && !d.falseClicks ? 'ok' : ratioPct >= 65 ? 'warn' : 'danger') + '" style="white-space:nowrap;flex-shrink:0;">' +
              d.hitCount + '/' + d.targetCount + ' (' + ratioPct + '%)' +
            '</span>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
            (chips || '<span style="font-size:12px;color:#94a3b8;">인지된 위험 없음</span>') + missChip + falseChip +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /**
   * 교육 전 vs 교육 후 핵심 지표 비교 막대 카드 (전/후 데이터가 모두 있을 때 자동 표시)
   */
  function renderPrePostComparisonCard(preRec, postRec) {
    if (!preRec || !postRec || !preRec.summary || !postRec.summary) return '';
    var s1 = preRec.summary;
    var s2 = postRec.summary;

    var scoreDiff = s2.totalScore - s1.totalScore;
    var hasPreRt = (s1.reactionHitCount > 0 && s1.avgReactionMs != null);
    var hasPostRt = (s2.reactionHitCount > 0 && s2.avgReactionMs != null);
    var rtDiffSec = (hasPreRt && hasPostRt)
      ? (Number((s1.avgReactionMs / 1000).toFixed(2)) - Number((s2.avgReactionMs / 1000).toFixed(2)))
      : null;
    var preHsPct = s1.hotspotTotalCount ? Math.round((s1.hotspotHitCount / s1.hotspotTotalCount) * 100) : 0;
    var postHsPct = s2.hotspotTotalCount ? Math.round((s2.hotspotHitCount / s2.hotspotTotalCount) * 100) : 0;
    var hsDiff = postHsPct - preHsPct;

    function cmpBar(label, vPre, vPost, unit, maxV, invertGood) {
      var w1 = clamp((vPre / maxV) * 100, 6, 100);
      var w2 = clamp((vPost / maxV) * 100, 6, 100);
      var delta = vPost - vPre;
      var good = invertGood ? delta <= 0 : delta >= 0;
      var deltaUnit = unit === '%' ? '%p' : unit;
      var deltaStr = (delta > 0 ? '+' : '') + (unit === '초' ? delta.toFixed(2) : Math.round(delta)) + deltaUnit;
      var preDisp = unit === '초' ? vPre.toFixed(2) : vPre;
      var postDisp = unit === '초' ? vPost.toFixed(2) : vPost;

      return (
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">' +
            '<strong style="font-size:13px;color:#334155;">' + esc(label) + '</strong>' +
            '<span class="badge ' + (good ? 'ok' : 'warn') + '" style="white-space:nowrap;flex-shrink:0;">' + esc(deltaStr) + '</span>' +
          '</div>' +
          '<div style="font-size:11.5px;color:#64748b;margin-bottom:3px;">교육 전: <strong>' + esc(preDisp + unit) + '</strong></div>' +
          '<div style="height:8px;background:#e2e8f0;border-radius:99px;margin-bottom:7px;overflow:hidden;"><div style="height:100%;width:' + w1 + '%;background:#94a3b8;"></div></div>' +
          '<div style="font-size:11.5px;color:#1e3a8a;margin-bottom:3px;">교육 후: <strong>' + esc(postDisp + unit) + '</strong></div>' +
          '<div style="height:10px;background:#dbeafe;border-radius:99px;overflow:hidden;"><div style="height:100%;width:' + w2 + '%;background:#2563eb;"></div></div>' +
        '</div>'
      );
    }

    var rtCmpCard = (hasPreRt && hasPostRt)
      ? cmpBar('평균 인지반응 시간', Number((s1.avgReactionMs / 1000).toFixed(2)), Number((s2.avgReactionMs / 1000).toFixed(2)), '초', 2.2, true)
      : ('<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;">' +
          '<strong style="font-size:13px;color:#334155;">평균 인지반응 시간</strong>' +
          '<div style="font-size:12px;color:#64748b;margin-top:10px;">교육 전: ' + (hasPreRt ? (s1.avgReactionMs / 1000).toFixed(2) + '초' : '미인지') + ' / 교육 후: ' + (hasPostRt ? (s2.avgReactionMs / 1000).toFixed(2) + '초' : '미인지') + '</div>' +
        '</div>');

    var hasScalePts = (typeof s1.scoringPointsTotal === 'number' && typeof s2.scoringPointsTotal === 'number');
    var part1CmpCard = hasScalePts
      ? cmpBar('Part 1 동적 인지 (5점 척도)', s1.scoringPointsTotal, s2.scoringPointsTotal, '점', 25, false)
      : '';

    return (
      '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:15px;padding:16px;margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
          '<strong style="font-size:15px;color:#1e3a8a;">교육 전·후 핵심 역량 변화</strong>' +
          '<span style="font-size:12.5px;font-weight:800;color:#1d4ed8;">종합 ' +
            (scoreDiff >= 0 ? '+' + scoreDiff : scoreDiff) + '점' +
            (rtDiffSec !== null ? (' · 반응시간 ' + (rtDiffSec >= 0 ? rtDiffSec.toFixed(2) + '초 단축' : Math.abs(rtDiffSec).toFixed(2) + '초 지연')) : '') +
            ' · Part 2 ' + (hsDiff >= 0 ? '+' + hsDiff : hsDiff) + '%p' +
          '</span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">' +
          cmpBar('종합 위험예측 점수', s1.totalScore, s2.totalScore, '점', 100, false) +
          part1CmpCard +
          rtCmpCard +
          cmpBar('Part 2 위험 인지율', preHsPct, postHsPct, '%', 100, false) +
        '</div>' +
        '<div style="font-size:11.5px;color:#475569;margin-top:9px;">※ 교육 전(Form A)과 교육 후(Form B)는 암기 방지를 위해 서로 다른 실사 문항으로 구성되어 있으며, 반응시간·시야별 인지율 중심으로 변화를 확인하세요.</div>' +
      '</div>'
    );
  }

  /**
   * 통합 그래픽 분석 레포트 HTML 생성 (교육생 완료 화면 & 관리자 상세 모달 공용)
   */
  function buildVisualReportHtml(mainRec, preRec, questionsForTips, opts) {
    var o = opts || {};
    if (!mainRec || !mainRec.summary) {
      return '<div class="banner info">표시할 분석 데이터가 없습니다.</div>';
    }

    var sum = mainRec.summary;
    var style = sum.style || { label: '분석 완료', cls: 'ok', desc: '' };
    var hsPct = sum.hotspotTotalCount > 0 ? Math.round((sum.hotspotHitCount / sum.hotspotTotalCount) * 100) : 0;
    var hasRt = (sum.reactionHitCount > 0 && sum.avgReactionMs != null);
    var rtSec = hasRt ? (sum.avgReactionMs / 1000).toFixed(2) : '-';
    var idCode = (mainRec.year || '') + ' - ' + (mainRec.cohortNo ?? '') + ' - ' + (mainRec.studentNo || '');
    var vMeta = window.HazardSync ? window.HazardSync.getVehicleMeta(mainRec.vehicleId) : { name: mainRec.vehicleId, icon: '🚗' };

    // 가장 취약한 시야 영역 및 가장 느린 영역 자동 도출 (동적 반응시간과 정지 탐색시간 분리 비교)
    var weakZone = '-', weakZoneKey = 'right_blind', weakRate = 101, slowZone = '-', slowSec = -1;
    ZONE_ORDER.forEach(function (zk) {
      var st = (sum.zoneStats && sum.zoneStats[zk]) || { total: 0, hits: 0, sumMs: 0 };
      if (st.total > 0) {
        var r = Math.round((st.hits / st.total) * 100);
        if (r < weakRate) { weakRate = r; weakZone = ZONE_SHORT[zk]; weakZoneKey = zk; }
        var dynSecVal = typeof st.reactionHits === 'number'
          ? (st.reactionHits > 0 ? (st.reactionSumMs / st.reactionHits / 1000) : null)
          : (st.hits > 0 ? (st.sumMs / st.hits / 1000) : null);
        if (dynSecVal !== null && dynSecVal > slowSec) {
          slowSec = dynSecVal;
          slowZone = ZONE_SHORT[zk];
        }
      }
    });

    // 화성센터 실차 시가지 주행·위험회피 코스 맞춤형 처방 생성
    function buildHwaseongPrescriptionCard() {
      var isHeavyVehicle = (mainRec.vehicleId === 'bus' || mainRec.vehicleId === 'truck');
      var zoneCourseMap = {
        front: {
          title: '전방 전조 예측 & 커버 브레이킹 집중 처방',
          course: '화성센터 시가지 주행 체험 · 긴급제동·위험회피 코스',
          action: '갓길 사고차·스쿨존 무신호 횡단보도·딜레마존 황색신호 구간에서 전조 발견 즉시 브레이크에 발을 올리는 커버 브레이킹을 집중 연습하세요.'
        },
        right_blind: {
          title: '우측 사각지대·A필러·보행자 돌출 집중 처방',
          course: '화성센터 시가지 주행 체험 · 교차로 우회전 사각 체험 코스',
          action: '우회전 및 아파트 출입구·정류장·통학버스 통과 시 고개를 앞뒤로 움직여 A필러 사각을 해소하고 횡단보도 앞 완전 일시정지를 실천하세요.'
        },
        left_blind: {
          title: '좌측 대향차·회전교차로·비보호 좌회전 집중 처방',
          course: '화성센터 시가지 주행 체험 · 회전교차로·교차로 통행 코스',
          action: '회전교차로 진입(좌측 깜빡이·회전차 양보) 및 비보호 좌회전·중앙선 무단횡단 구간에서 좌측 A필러 뒤와 맞은편 차로 끝까지 시야를 넓히세요.'
        },
        mirror: isHeavyVehicle
          ? {
              title: '사이드미러·룸미러·전방 언더미러 360° 점검 처방',
              course: '화성센터 대형차 사각지대 체험 · 시가지 차로변경 코스',
              action: '차로 변경·우회전·정류장 출발 전 2초 여유를 두고 좌/우 사이드미러·언더미러(버스는 차내 중문 룸미러)와 숄더체크를 습관화하세요.'
            }
          : {
              title: '사이드미러·룸미러·숄더체크 사각지대 점검 처방',
              course: '화성센터 시가지 주행 체험 · 교차로 사각지대 코스',
              action: '차로 변경·우회전·정차 출발 전 좌/우 사이드미러와 룸미러, 숄더체크를 병행하여 사각지대 이륜차와 후속 차량을 확인하세요.'
            }
      };
      var isPerfectZones = weakRate >= 100;
      var p = isPerfectZones
        ? {
            title: '우수 주시 습관 유지 — 실차 체험 심화 적용',
            course: isHeavyVehicle ? '화성센터 대형차 실차 종합 체험 코스' : '화성센터 시가지·위험회피 실차 종합 코스',
            action: '전 시야 영역(전방·우측·좌측·미러) 위험 요소를 놓치지 않고 균형 있게 포착했습니다. 실차 주행에서도 2초 전 선제 감속과 미러 확인 루틴을 유지하세요.'
          }
        : (zoneCourseMap[weakZoneKey] || zoneCourseMap.right_blind);
      var badgeLabel = isPerfectZones
        ? '전 영역 100% 달성 (우수 유지)'
        : ('보완 영역: ' + esc(weakZone) + ' (' + (weakRate <= 100 ? weakRate + '%' : '-') + ')');
      var scPts = typeof sum.scoringPointsTotal === 'number' ? sum.scoringPointsTotal : null;
      var antCnt = typeof sum.anticipationCount === 'number' ? sum.anticipationCount : null;
      var antLine = scPts !== null
        ? ('<div style="font-size:12.5px;color:#1e3a8a;margin-top:6px;"><strong>인지 점수 상세:</strong> 5점 척도 <strong>' + scPts + ' / 25점</strong> (빠른 인지 ' + antCnt + '회 · 지연 인지 ' + (sum.reflexCount || 0) + '회' + (sum.antiCheatCount ? ' · 연타제외 ' + sum.antiCheatCount + '회' : '') + ')</div>')
        : '';

      return (
        '<div style="background:linear-gradient(135deg,#f0fdf4 0%,#ecfeff 100%);border:2px solid #16a34a;border-radius:15px;padding:15px 17px;margin-bottom:16px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
            '<strong style="font-size:15px;color:#14532d;">화성센터 실차 체험 코스 맞춤형 처방전</strong>' +
            '<span class="badge ok">' + badgeLabel + '</span>' +
          '</div>' +
          '<div style="font-size:13.5px;font-weight:900;color:#0f172a;margin-bottom:4px;">' + esc(p.title) + ' — <span style="color:#1d4ed8;">' + esc(p.course) + '</span></div>' +
          '<div style="font-size:13px;color:#334155;line-height:1.55;">' + esc(p.action) + '</div>' +
          antLine +
        '</div>'
      );
    }

    var latentSt = (sum.riskStats && sum.riskStats.latent) || { total: 0, hits: 0 };
    var latentPct = latentSt.total > 0 ? Math.round((latentSt.hits / latentSt.total) * 100) : 0;

    var scoreColor = sum.totalScore >= 80 ? '#16a34a' : sum.totalScore >= 65 ? '#2563eb' : '#ea580c';
    var hsColor = hsPct >= 80 ? '#16a34a' : hsPct >= 60 ? '#7c3aed' : '#dc2626';

    // 상단 헤더 배너
    var headerHtml =
      '<div style="background:linear-gradient(135deg,#0f172a 0%,#1e3a8a 100%);color:#fff;border-radius:16px;padding:18px 20px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
        '<div>' +
          '<div style="font-size:12.5px;color:#93c5fd;font-weight:700;">' +
            (mainRec.isTestMode ? '[테스트] ' : '') +
            esc(mainRec.eduDate || '-') + ' · ' + esc(vMeta.name) + ' · ' + esc(mainRec.age ? (mainRec.age + '세 (' + (mainRec.ageGroup || '') + ')') : (mainRec.ageGroup || '')) +
          '</div>' +
          '<div style="font-size:21px;font-weight:900;margin-top:2px;">식별번호: ' + esc(idCode) + ' <span style="font-size:14px;font-weight:700;color:#cbd5e1;">(' + (mainRec.phase === 'post' ? '교육 후 종합진단' : '사전진단') + ')</span></div>' +
          '<div style="font-size:13px;color:#e2e8f0;margin-top:4px;">' + esc(style.desc) + '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<span style="display:inline-block;padding:7px 14px;border-radius:999px;background:#fbbf24;color:#0f172a;font-size:14px;font-weight:900;">' + esc(style.label) + '</span>' +
        '</div>' +
      '</div>';

    // 핵심 3대 지표 도넛 & 게이지 카드
    var kpiCardsHtml =
      '<div class="report-kpi-grid">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">' +
          renderDonutSvg(sum.totalScore, 100, scoreColor, '종합점수',
            '<div style="font-size:13px;font-weight:800;color:#0f172a;">종합 위험예측 역량</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:3px;">잠재 위험 인지율 <strong>' + latentPct + '%</strong></div>' +
            (typeof sum.scoringPointsTotal === 'number'
              ? '<div style="font-size:11.5px;color:#15803d;font-weight:800;margin-top:3px;">5점 척도 점수: ' + sum.scoringPointsTotal + ' / 25점</div>'
              : '')
          ) +
        '</div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">' +
          renderDonutSvg(rtSec, 2.2, hasRt ? (sum.avgReactionMs <= 1050 ? '#16a34a' : '#f59e0b') : '#94a3b8', '평균반응(초)',
            '<div style="font-size:13px;font-weight:800;color:#0f172a;">실제 위험 인지반응 속도</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:3px;">5문항 중 <strong>' + sum.reactionHitCount + '회 인지</strong> · 예비 주의 ' + (sum.totalPreAlerts != null ? sum.totalPreAlerts : (sum.totalEarlyClicks || 0)) + '회</div>' +
            '<div style="font-size:11.5px;color:#1d4ed8;font-weight:700;margin-top:3px;">시속 50km 공주거리 약 ' + (hasRt ? ((50 / 3.6) * (sum.avgReactionMs / 1000)).toFixed(1) + 'm' : '-') + '</div>'
          ) +
        '</div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">' +
          renderDonutSvg(hsPct + '%', 100, hsColor, '위치인지율',
            '<div style="font-size:13px;font-weight:800;color:#0f172a;">복합위험 탐색 정확도</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:3px;">총 ' + sum.hotspotTotalCount + '곳 중 <strong>' + sum.hotspotHitCount + '곳 인지</strong></div>' +
            '<div style="font-size:11.5px;color:#b45309;font-weight:700;margin-top:3px;">오선택 ' + sum.totalFalseClicks + '회</div>'
          ) +
        '</div>' +
      '</div>';

    // 전/후 비교 섹션
    var prePostHtml = (preRec && mainRec.phase === 'post')
      ? renderPrePostComparisonCard(preRec, mainRec)
      : '';

    // 시야 4영역 레이더 차트 + 영역별 인지 도달시간 가로 차트 (2열)
    var zoneChartsHtml =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;margin-bottom:16px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">' +
          '<div style="font-size:14.5px;font-weight:900;color:#0f172a;margin-bottom:4px;">시야 4영역 인지 균형</div>' +
          '<div style="font-size:12px;color:#64748b;margin-bottom:6px;">외곽 사각형에 가까울수록 사각지대 없이 고르게 확인합니다.</div>' +
          renderZoneRadarSvg(sum.zoneStats, preRec && preRec.summary ? preRec.summary.zoneStats : null) +
        '</div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">' +
          '<div style="font-size:14.5px;font-weight:900;color:#0f172a;margin-bottom:4px;">방향별 평균 인지 시간</div>' +
          '<div style="font-size:12px;color:#64748b;margin-bottom:12px;">막대가 짧을수록 해당 방향의 위험을 빠르게 포착합니다.</div>' +
          renderZoneSpeedBars(sum.zoneStats) +
          '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#92400e;margin-top:10px;">' +
            '<strong>핵심 코칭:</strong> 가장 취약한 영역은 <strong>' + esc(weakZone) + ' (' + (weakRate <= 100 ? weakRate + '%' : '-') + ')</strong>, ' +
            '가장 늦은 방향은 <strong>' + esc(slowZone) + (slowSec > 0 ? ' · 평균 ' + slowSec.toFixed(2) + '초' : '') + '</strong>입니다.' +
          '</div>' +
        '</div>' +
      '</div>';

    // 문항별 그래프 (1~5번 반응시간 막대 차트 + 6~10번 탐색 순서 타임라인)
    var qChartsHtml =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:14px;margin-bottom:14px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">' +
          '<div style="font-size:14.5px;font-weight:900;color:#0f172a;margin-bottom:4px;">1~5번 위험 인지 시간</div>' +
          '<div style="font-size:12px;color:#64748b;margin-bottom:8px;">기준선(1.00초) 이하일수록 안전한 제동 여유가 확보됩니다.</div>' +
          renderReactionBarChartSvg(mainRec.details) +
        '</div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;">' +
          '<div style="font-size:14.5px;font-weight:900;color:#0f172a;margin-bottom:4px;">6~10번 복합 위험 인지 순서</div>' +
          '<div style="font-size:12px;color:#64748b;margin-bottom:10px;">문항별로 어떤 방향을 몇 번째로 찾았는지 보여줍니다.</div>' +
          renderHotspotTimelineRows(mainRec.details) +
        '</div>' +
      '</div>';

    // 문항별 방어운전 핵심 해설 (깔끔한 접기/펼치기 아코디언)
    var tipsHtml = '';
    if (Array.isArray(questionsForTips) && questionsForTips.length) {
      var tipRows = questionsForTips.map(function (q, idx) {
        var d = (mainRec.details || [])[idx];
        var ok = d ? (d.type === 'reaction' ? d.hit : (d.hitCount === d.targetCount && !d.falseClicks)) : false;
        return (
          '<div style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;">' +
            '<div style="font-weight:800;color:' + (ok ? '#15803d' : '#b91c1c') + ';">' +
              (ok ? '[인지] ' : '[보완] ') + q.no + '번 · ' + esc(cleanTitle(q.title)) +
            '</div>' +
            (q.precursor ? '<div style="color:#1e40af;font-size:12.5px;margin-top:3px;"><strong>예측 단서:</strong> ' + esc(q.precursor) + '</div>' : '') +
            '<div style="color:#475569;margin-top:3px;"><strong>방어운전:</strong> ' + esc(q.explanation) + '</div>' +
          '</div>'
        );
      }).join('');

      tipsHtml =
        '<details style="background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:12px 16px;margin-top:8px;" ' + (o.expandTips ? 'open' : '') + '>' +
          '<summary style="cursor:pointer;font-weight:800;font-size:14px;color:#1e3a8a;">문항별 방어운전 해설 보기 (1~10번)</summary>' +
          '<div style="margin-top:10px;">' + tipRows + '</div>' +
        '</details>';
    }

    // 모바일에서도 스크롤 없이 3초 만에 확인하는 핵심 3줄 요약 카드
    var scoreDeltaTxt = (preRec && preRec.summary)
      ? (' (교육 전 대비 ' + ((sum.totalScore - preRec.summary.totalScore) >= 0 ? '+' : '') + (sum.totalScore - preRec.summary.totalScore) + '점)')
      : '';
    var weakLineTxt = weakRate >= 100
      ? '전 시야 영역 100% 포착 — 우수한 방어운전 시선 습관 유지'
      : (esc(weakZone) + ' (' + (weakRate <= 100 ? weakRate + '%' : '-') + ') 집중 확인 필요');
    var quickSummaryHtml =
      '<div class="quick-summary-card">' +
        '<div class="qs-title">📌 한눈에 보는 나의 핵심 요약</div>' +
        '<ul class="qs-list">' +
          '<li><strong>종합 점수:</strong> <span style="color:' + scoreColor + ';font-weight:900;">' + sum.totalScore + '점</span>' + esc(scoreDeltaTxt) + ' · 평균 반응 <strong>' + (hasRt ? rtSec + '초' : '미인지') + '</strong></li>' +
          '<li><strong>취약 시야:</strong> ' + weakLineTxt + '</li>' +
          '<li><strong>인지 성향:</strong> <strong>' + esc(style.label) + '</strong> — ' + esc(style.desc || '') + '</li>' +
        '</ul>' +
      '</div>';

    return headerHtml + quickSummaryHtml + prePostHtml + buildHwaseongPrescriptionCard() + kpiCardsHtml + zoneChartsHtml + qChartsHtml + tipsHtml;
  }

  window.ReportCharts = {
    buildVisualReportHtml: buildVisualReportHtml
  };
})();
