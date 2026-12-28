/**
 * TS 화성교통안전체험교육센터 — 모바일 친화 성장 중심 결과지 렌더러 (ReportCharts v17.0.0)
 * - 교육생 완료 화면(#screenResult) 및 관리자 상세보기 모달(#studentDetailModal) 공용
 * - 시험 성적표 대신 [반응시간 단축 · 제동 여유 거리 · 놓친 위험 요소]를 최우선으로 배치하고,
 *   종합 점수는 보조 참고 지표로 표시합니다.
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
    front: '#3182f6',
    right_blind: '#f04452',
    mirror: '#6b5ce7',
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

  /**
   * 시야 4영역 SVG 레이더 차트 (교육 전 점선 + 교육 후 실선)
   */
  function renderZoneRadarSvg(postZoneStats, preZoneStats) {
    var cx = 170, cy = 126, maxR = 72;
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
        return (cx + d.dx * maxR * rate).toFixed(1) + ',' + (cy + d.dy * maxR * rate).toFixed(1);
      }).join(' ');
    }

    var gridHtml = [0.25, 0.5, 0.75, 1.0].map(function (lv) {
      var r = maxR * lv;
      var pts = [cx + ',' + (cy - r), (cx + r) + ',' + cy, cx + ',' + (cy + r), (cx - r) + ',' + cy].join(' ');
      return '<polygon points="' + pts + '" fill="none" stroke="#e5e8eb" stroke-width="1.2" />';
    }).join('');

    var axisHtml = dirs.map(function (d) {
      var st = (postZoneStats && postZoneStats[d.key]) || { total: 0, hits: 0 };
      var pct = st.total > 0 ? Math.round((st.hits / st.total) * 100) : 0;
      return (
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + d.dx * maxR) + '" y2="' + (cy + d.dy * maxR) + '" stroke="#d1d6db" stroke-width="1.2" />' +
        '<text x="' + d.lx + '" y="' + d.ly + '" text-anchor="' + d.anchor + '" font-size="11.5" font-weight="700" fill="#333d4b">' +
          ZONE_SHORT[d.key] + ' ' + pct + '%' +
        '</text>'
      );
    }).join('');

    var prePoly = preZoneStats
      ? '<polygon points="' + polyPoints(preZoneStats) + '" fill="rgba(139,149,161,0.14)" stroke="#8b95a1" stroke-width="1.8" stroke-dasharray="4 3" />'
      : '';
    var postPoly = '<polygon points="' + polyPoints(postZoneStats) + '" fill="rgba(49,130,246,0.18)" stroke="#3182f6" stroke-width="2.4" />';

    var dots = dirs.map(function (d) {
      var st = (postZoneStats && postZoneStats[d.key]) || { total: 0, hits: 0 };
      var rate = st.total > 0 ? clamp(st.hits / st.total, 0.08, 1) : 0.08;
      return '<circle cx="' + (cx + d.dx * maxR * rate).toFixed(1) + '" cy="' + (cy + d.dy * maxR * rate).toFixed(1) + '" r="4" fill="#3182f6" stroke="#fff" stroke-width="1.5" />';
    }).join('');

    return (
      '<svg width="100%" height="246" viewBox="0 0 340 246" style="display:block;margin:0 auto;max-width:340px;">' +
        gridHtml + axisHtml + prePoly + postPoly + dots +
      '</svg>' +
      (preZoneStats
        ? '<div style="text-align:center;font-size:11.5px;color:#6b7684;margin-top:-2px;">' +
            '<span style="display:inline-block;width:10px;height:2.5px;background:#8b95a1;vertical-align:middle;margin-right:4px;"></span>교육 전 &nbsp;&nbsp;' +
            '<span style="display:inline-block;width:10px;height:2.5px;background:#3182f6;vertical-align:middle;margin-right:4px;"></span>교육 후' +
          '</div>'
        : '')
    );
  }

  /**
   * 시야 영역별 평균 인지 시간(초) 가로 막대 (동적 반응시간 / 정지 탐색시간 분리 표시)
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

      var widthPct = st.total > 0 ? clamp(rate, 4, 100) : 0;
      var barColor = rate >= 80 ? '#03b26c' : rate >= 55 ? '#3182f6' : '#f04452';

      var timeTxt = '미인지';
      if (hasSep) {
        if (dynSec !== null && scanSec !== null) {
          timeTxt = '반응 ' + dynSec.toFixed(2) + '초 · 탐색 ' + scanSec.toFixed(1) + '초';
        } else if (dynSec !== null) {
          timeTxt = '반응 ' + dynSec.toFixed(2) + '초';
        } else if (scanSec !== null) {
          timeTxt = '탐색 ' + scanSec.toFixed(1) + '초';
        }
      } else if (dynSec !== null) {
        timeTxt = '평균 ' + dynSec.toFixed(2) + '초';
      }

      return (
        '<div style="margin-bottom:12px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:5px;color:#333d4b;">' +
            '<span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + ZONE_COLORS[zk] + ';margin-right:6px;"></span>' + ZONE_SHORT[zk] + '</span>' +
            '<span style="font-size:12px;color:#4e5968;">' + esc(timeTxt) + ' · <strong>' + rate + '%</strong> (' + st.hits + '/' + st.total + ')</span>' +
          '</div>' +
          '<div style="height:8px;background:#f2f4f6;border-radius:999px;overflow:hidden;">' +
            '<div style="height:100%;width:' + widthPct.toFixed(1) + '%;background:' + barColor + ';border-radius:999px;"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /**
   * 1~5번 동적 인지반응 시간 막대 차트 (0.85초 선제 / 1.40초 안정 문헌 기준선)
   */
  function renderReactionBarChartSvg(details) {
    var rItems = (details || []).filter(function (d) { return d.type === 'reaction'; });
    if (!rItems.length) return '';

    var maxSec = 3.0;
    var chartH = 128;
    var baseLineY = 26 + chartH;
    var refFastY = baseLineY - (0.85 / maxSec) * chartH;
    var refStdY = baseLineY - (1.40 / maxSec) * chartH;

    var bars = rItems.map(function (d, i) {
      var x = 42 + i * 74;
      var sec = d.hit && d.reactionMs ? d.reactionMs / 1000 : null;
      var bh = sec !== null ? clamp((sec / maxSec) * chartH, 10, chartH) : chartH * 0.85;
      var by = baseLineY - bh;
      var col = sec === null ? '#f04452' : (sec <= 0.85 ? '#03b26c' : sec <= 1.40 ? '#3182f6' : sec <= 2.10 ? '#f59e0b' : '#ea580c');
      var topTxt = sec !== null ? sec.toFixed(2) + '초' : (d.antiCheatFlag ? '연타무효' : '미인지');

      return (
        '<rect x="' + x + '" y="' + by.toFixed(1) + '" width="36" height="' + bh.toFixed(1) + '" rx="6" fill="' + col + '" opacity="' + (sec === null ? '0.28' : '0.92') + '" />' +
        '<text x="' + (x + 18) + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + col + '">' + topTxt + '</text>' +
        '<text x="' + (x + 18) + '" y="' + (baseLineY + 16) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#333d4b">' + d.qNo + '번</text>' +
        '<text x="' + (x + 18) + '" y="' + (baseLineY + 30) + '" text-anchor="middle" font-size="10" fill="#8b95a1">' + esc(ZONE_SHORT[d.hazardZone || 'front'] || '전방') + '</text>'
      );
    }).join('');

    return (
      '<svg width="100%" height="196" viewBox="0 0 420 196" style="display:block;">' +
        '<line x1="24" y1="' + baseLineY + '" x2="404" y2="' + baseLineY + '" stroke="#d1d6db" stroke-width="1.2" />' +
        '<line x1="24" y1="' + refFastY.toFixed(1) + '" x2="404" y2="' + refFastY.toFixed(1) + '" stroke="#03b26c" stroke-width="1.1" stroke-dasharray="4 3" />' +
        '<text x="402" y="' + (refFastY - 3).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#027a48">선제 0.85초</text>' +
        '<line x1="24" y1="' + refStdY.toFixed(1) + '" x2="404" y2="' + refStdY.toFixed(1) + '" stroke="#3182f6" stroke-width="1.1" stroke-dasharray="4 3" />' +
        '<text x="402" y="' + (refStdY - 3).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#1b64da">안정 1.40초</text>' +
        bars +
      '</svg>'
    );
  }

  /**
   * 6~10번 복합 위험 탐색 순서 및 미인지 현황
   */
  function renderHotspotTimelineRows(details) {
    var hItems = (details || []).filter(function (d) { return d.type === 'hotspot'; });
    if (!hItems.length) return '';

    return hItems.map(function (d) {
      var ratioPct = d.targetCount > 0 ? Math.round((d.hitCount / d.targetCount) * 100) : 0;
      var chips = (d.foundHazards || []).map(function (fh) {
        var zc = ZONE_COLORS[fh.zone] || '#3182f6';
        return (
          '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:8px;background:#f9fafb;border:1px solid #e5e8eb;font-size:11.5px;font-weight:600;color:#333d4b;">' +
            '<strong style="color:' + zc + ';">' + fh.order + '</strong> ' + esc(ZONE_SHORT[fh.zone] || fh.zone) + ' ' + (fh.detectedMs / 1000).toFixed(1) + '초' +
          '</span>'
        );
      }).join(' ');

      var missCount = Math.max(0, (d.targetCount || 0) - (d.hitCount || 0));
      var missChip = missCount > 0
        ? ' <span style="display:inline-block;padding:3px 8px;border-radius:8px;background:#ffebee;color:#c92a2a;font-size:11.5px;font-weight:700;">놓침 ' + missCount + '곳</span>'
        : '';
      var falseChip = d.falseClicks > 0
        ? ' <span style="display:inline-block;padding:3px 8px;border-radius:8px;background:#fff6e6;color:#9a5b00;font-size:11.5px;font-weight:700;">오선택 ' + d.falseClicks + '</span>'
        : '';

      return (
        '<div style="padding:10px 12px;border:1px solid #eef0f2;border-radius:12px;background:#f9fafb;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
            '<strong style="font-size:13px;color:#191f28;">' + d.qNo + '번 · ' + esc(cleanTitle(d.title)) + '</strong>' +
            '<span style="font-size:12px;font-weight:700;color:' + (ratioPct === 100 ? '#027a48' : '#4e5968') + ';flex-shrink:0;">' +
              d.hitCount + '/' + d.targetCount +
            '</span>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
            (chips || '<span style="font-size:12px;color:#8b95a1;">선택된 위험 없음</span>') + missChip + falseChip +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /**
   * 꼭 다시 확인할 놓친·지연 위험 요소 목록
   */
  function renderMissedHazardsCard(mainRec, questionsForTips) {
    var items = [];
    (mainRec.details || []).forEach(function (d, idx) {
      var qTip = (Array.isArray(questionsForTips) && questionsForTips[idx] && questionsForTips[idx].explanation) || '';
      var shortTip = String(qTip).replace(/^\[[^\]]+\]\s*/, '').split(/[.!?](?:\s|$)/)[0].trim();
      if (d.type === 'reaction') {
        var pts = typeof d.scoringPoints === 'number' ? d.scoringPoints : (d.hit ? 4 : 0);
        if (!d.hit || pts <= 2) {
          items.push({
            tag: !d.hit ? '미인지' : '인지 지연',
            qNo: d.qNo,
            title: cleanTitle(d.title),
            tip: shortTip,
            zone: ZONE_SHORT[d.hazardZone || 'front'] || '전방 주시'
          });
        }
      } else {
        var mList = Array.isArray(d.missedHazards) && d.missedHazards.length
          ? d.missedHazards
          : (Array.isArray(d.missedLabels) ? d.missedLabels.map(function (lb) { return { label: lb, zone: 'front' }; }) : []);
        mList.forEach(function (mh) {
          items.push({
            tag: '놓침',
            qNo: d.qNo,
            title: mh.label || cleanTitle(d.title),
            tip: shortTip,
            zone: ZONE_SHORT[mh.zone || 'front'] || '전방 주시'
          });
        });
      }
    });

    if (!items.length) {
      return (
        '<div class="hpt-section-card" style="background:#e6f7f0;border-color:#bbf7d0;">' +
          '<h3 class="hpt-section-title" style="color:#027a48;">놓친 위험 없이 모두 확인했어요</h3>' +
          '<p style="margin:4px 0 0;font-size:13.5px;color:#027a48;">전방과 사각지대, 미러까지 균형 있게 살펴본 좋은 결과입니다.</p>' +
        '</div>'
      );
    }

    var rowsHtml = items.slice(0, 8).map(function (it) {
      return (
        '<div class="hpt-miss-row">' +
          '<span class="hpt-dot-red"></span>' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="font-size:13.5px;font-weight:700;color:#191f28;">' +
              it.qNo + '번 · ' + esc(it.title) +
              ' <span style="font-size:11.5px;font-weight:700;color:#c92a2a;background:#ffebee;padding:2px 6px;border-radius:6px;margin-left:4px;">' + esc(it.zone) + ' · ' + esc(it.tag) + '</span>' +
            '</div>' +
            (it.tip ? '<div style="font-size:12.5px;color:#4e5968;margin-top:3px;line-height:1.45;">' + esc(it.tip) + '</div>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="hpt-section-card">' +
        '<h3 class="hpt-section-title">꼭 다시 확인할 위험 (' + items.length + '건)</h3>' +
        '<p class="hpt-section-desc">놓치거나 반응이 늦었던 장면입니다. 실제 도로에서 한 번 더 살펴보세요.</p>' +
        rowsHtml +
      '</div>'
    );
  }

  /**
   * 실제 도로 운행 시 기억할 핵심 수칙 (실차 트랙 여부와 무관하게 현장 적용 가능)
   */
  function buildRoadSafetyGuideCard(mainRec, weakZoneKey, weakZone, weakRate) {
    var isHeavyVehicle = (mainRec.vehicleId === 'bus' || mainRec.vehicleId === 'truck');
    var sum = mainRec.summary || {};
    var isPerfectZones = weakRate >= 100;

    var guideMap = {
      front: {
        title: '전방 전조 확인과 여유 감속',
        action: '갓길 정차 차량, 무신호 횡단보도, 황색신호 접근 시 이상 징후가 보이는 즉시 브레이크에 발을 올려 제동 여유를 확보하세요.'
      },
      right_blind: {
        title: '우측 사각지대와 A필러 확인',
        action: '우회전, 정류장, 이면도로 진입 전 고개를 앞뒤로 움직여 A필러 사각을 확인하고 횡단보도 앞에서 일시정지하세요.'
      },
      left_blind: {
        title: '좌측 대향차와 회전구간 시야 확보',
        action: '회전교차로 진입과 비보호 좌회전 시 좌측 A필러 뒤와 반대 차로 끝까지 시야를 넓히고 양보 후 진입하세요.'
      },
      mirror: isHeavyVehicle
        ? {
            title: '사이드미러·룸미러·언더미러 순환 확인',
            action: '우회전, 차로 변경, 정류장 출발 전 2초 여유를 두고 우측 사이드미러와 언더미러(버스는 차내 중문 룸미러)를 반드시 함께 확인하세요.'
          }
        : {
            title: '사이드미러·룸미러·고개 돌려 확인',
            action: '차로 변경과 우회전, 승하차 출발 전 미러와 함께 사각지대를 직접 확인해 이륜차와 보행자 접촉을 예방하세요.'
          }
    };

    var p = isPerfectZones
      ? {
          title: '전 영역 균형 확인 습관 유지',
          action: '전방·우측·좌측·미러 모든 방향의 위험을 고르게 확인했습니다. 실제 도로에서도 2초 앞선 예측 감속과 미러 순환 확인을 유지하세요.'
        }
      : (guideMap[weakZoneKey] || guideMap.right_blind);

    var preQ = typeof sum.preAlertQuestionCount === 'number' ? sum.preAlertQuestionCount : null;
    var bonusTxt = (typeof sum.speedBonusPts === 'number' && sum.speedBonusPts > 0) ? (' · 빠른 확인 가산 +' + sum.speedBonusPts + '점') : '';
    var metaLine = preQ !== null
      ? ('<div style="font-size:12px;color:#4e5968;margin-top:8px;">위험 시작 전 전조 포착 <strong>' + preQ + '/5문항</strong>' + bonusTxt + '</div>')
      : '';

    return (
      '<div class="hpt-guide-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
          '<strong style="font-size:15px;color:#1b64da;">실제 도로 운행 시 기억할 핵심 수칙</strong>' +
          '<span style="font-size:11.5px;font-weight:700;color:#1b64da;background:#e8f3ff;padding:3px 8px;border-radius:7px;">' +
            (isPerfectZones ? '전 방향 양호' : ('집중 확인: ' + esc(weakZone) + ' ' + weakRate + '%')) +
          '</span>' +
        '</div>' +
        '<div style="font-size:14.5px;font-weight:800;color:#191f28;margin-bottom:4px;">' + esc(p.title) + '</div>' +
        '<div style="font-size:13.5px;color:#333d4b;line-height:1.55;">' + esc(p.action) + '</div>' +
        metaLine +
      '</div>'
    );
  }

  /**
   * 통합 그래픽 분석 레포트 HTML 생성
   */
  function buildVisualReportHtml(mainRec, preRec, questionsForTips, opts) {
    var o = opts || {};
    if (!mainRec || !mainRec.summary) {
      return '<div class="banner info">표시할 분석 데이터가 없습니다.</div>';
    }

    var sum = mainRec.summary;
    var hasRt = (sum.reactionHitCount > 0 && sum.avgReactionMs != null);
    var rtSecNum = hasRt ? Number((sum.avgReactionMs / 1000).toFixed(2)) : null;
    var rtDistM = hasRt ? ((50 / 3.6) * (sum.avgReactionMs / 1000)) : null;
    var missedCnt = Math.max(0, (sum.hotspotTotalCount || 0) - (sum.hotspotHitCount || 0));
    var idCode = (mainRec.year || '') + ' - ' + (mainRec.cohortNo != null ? mainRec.cohortNo : '') + ' - ' + (mainRec.studentNo || '');
    var vMeta = window.HazardSync ? window.HazardSync.getVehicleMeta(mainRec.vehicleId) : { name: mainRec.vehicleId };

    var weakZone = '-', weakZoneKey = 'right_blind', weakRate = 101;
    ZONE_ORDER.forEach(function (zk) {
      var st = (sum.zoneStats && sum.zoneStats[zk]) || { total: 0, hits: 0 };
      if (st.total > 0) {
        var r = Math.round((st.hits / st.total) * 100);
        if (r < weakRate) { weakRate = r; weakZone = ZONE_SHORT[zk]; weakZoneKey = zk; }
      }
    });

    // 교육 전·후 비교 수치
    var hasPre = !!(preRec && preRec.summary && mainRec.phase === 'post');
    var sPre = hasPre ? preRec.summary : null;
    var preHasRt = hasPre && sPre.reactionHitCount > 0 && sPre.avgReactionMs != null;
    var preRtSecNum = preHasRt ? Number((sPre.avgReactionMs / 1000).toFixed(2)) : null;
    var rtDiffSec = (preHasRt && hasRt) ? Number(((sPre.avgReactionMs - sum.avgReactionMs) / 1000).toFixed(2)) : null;
    var stopSaveM = rtDiffSec !== null ? Number(((50 / 3.6) * rtDiffSec).toFixed(1)) : null;
    var preMissedCnt = hasPre ? Math.max(0, (sPre.hotspotTotalCount || 0) - (sPre.hotspotHitCount || 0)) : null;
    var missedDiff = preMissedCnt !== null ? (preMissedCnt - missedCnt) : null;
    var scoreDiff = hasPre ? (sum.totalScore - sPre.totalScore) : null;

    // 1줄 성장 헤드라인
    var headline = '';
    var subline = '';
    if (hasPre) {
      if (rtDiffSec !== null && rtDiffSec >= 0.08) {
        headline = '교육 전보다 ' + rtDiffSec.toFixed(2) + '초 더 빨리 위험을 발견했어요';
        subline = '시속 50km 기준 약 ' + stopSaveM.toFixed(1) + 'm 먼저 멈출 수 있어요';
      } else if (missedDiff !== null && missedDiff > 0) {
        headline = '교육 전보다 놓친 위험이 ' + missedDiff + '곳 줄었어요';
        subline = '사각지대와 미러 확인 범위가 넓어졌습니다';
      } else if (scoreDiff !== null && scoreDiff >= 3) {
        headline = '교육 전보다 위험예측 대응이 좋아졌어요';
        subline = '아래에서 놓친 위험 요소를 한 번 더 확인해 보세요';
      } else {
        headline = '교육 전후 주행 위험 확인 결과를 정리했어요';
        subline = '실제 도로에서 놓치기 쉬운 구역을 아래에서 확인하세요';
      }
    } else {
      headline = missedCnt === 0
        ? '화면 속 모든 위험 요소를 빠짐없이 찾았어요'
        : ('놓친 위험 ' + missedCnt + '곳을 확인하고 넘어갈까요?');
      subline = hasRt
        ? ('실제 위험 시작 후 평균 ' + rtSecNum.toFixed(2) + '초 만에 반응했습니다')
        : '아래 시야별 확인 현황과 놓친 위험을 살펴보세요';
    }

    var speedTileVal = hasPre && preHasRt && hasRt
      ? (preRtSecNum.toFixed(2) + '초 → ' + rtSecNum.toFixed(2) + '초')
      : (hasRt ? (rtSecNum.toFixed(2) + '초') : '미인지');
    var speedTileDelta = rtDiffSec !== null
      ? (rtDiffSec >= 0 ? (rtDiffSec.toFixed(2) + '초 단축') : (Math.abs(rtDiffSec).toFixed(2) + '초 지연'))
      : (hasRt ? ('5건 중 ' + sum.reactionHitCount + '건 인지') : '');

    var brakeTileVal = stopSaveM !== null
      ? (stopSaveM >= 0 ? (stopSaveM.toFixed(1) + 'm 단축') : ('+' + Math.abs(stopSaveM).toFixed(1) + 'm'))
      : (hasRt ? ('약 ' + rtDistM.toFixed(1) + 'm') : '-');
    var brakeTileDelta = stopSaveM !== null ? '시속 50km 기준' : (hasRt ? '반응 중 이동 거리' : '');

    var missTileVal = hasPre
      ? (preMissedCnt + '곳 → ' + missedCnt + '곳')
      : (missedCnt + '곳');
    var missTileDelta = missedDiff !== null
      ? (missedDiff > 0 ? (missedDiff + '곳 감소') : (missedDiff === 0 ? '동일' : (Math.abs(missedDiff) + '곳 증가')))
      : ('전체 ' + (sum.hotspotTotalCount || 0) + '곳 중');

    var footnoteScore = hasPre
      ? ('참고 종합 지표: <strong>' + sPre.totalScore + '점 → ' + sum.totalScore + '점</strong> (' + (scoreDiff >= 0 ? '+' + scoreDiff : scoreDiff) + '점)')
      : ('참고 종합 지표: <strong>' + sum.totalScore + '점</strong>');
    var styleLbl = (sum.style && sum.style.label) ? sum.style.label : '';

    var heroCardHtml =
      '<div class="hpt-hero-card">' +
        '<div class="hpt-meta-line">' +
          (mainRec.isTestMode ? '[테스트] ' : '') +
          esc(mainRec.eduDate || '-') + ' · ' + esc(vMeta.name) + ' · ' + esc(idCode) +
          (mainRec.age ? (' (' + esc(mainRec.age) + '세)') : '') +
        '</div>' +
        '<h2 class="hpt-hero-headline">' + esc(headline) + '</h2>' +
        '<div class="hpt-hero-sub">' + esc(subline) + '</div>' +
        '<div class="hpt-kpi-grid">' +
          '<div class="hpt-kpi-tile">' +
            '<div class="hpt-kpi-label">위험 인지 속도</div>' +
            '<div class="hpt-kpi-value">' + esc(speedTileVal) + '</div>' +
            (speedTileDelta ? '<div class="hpt-kpi-delta' + (rtDiffSec !== null && rtDiffSec < 0 ? ' warn' : '') + '">' + esc(speedTileDelta) + '</div>' : '') +
          '</div>' +
          '<div class="hpt-kpi-tile">' +
            '<div class="hpt-kpi-label">제동 여유 (50km/h)</div>' +
            '<div class="hpt-kpi-value">' + esc(brakeTileVal) + '</div>' +
            (brakeTileDelta ? '<div class="hpt-kpi-delta' + (stopSaveM !== null && stopSaveM < 0 ? ' warn' : '') + '">' + esc(brakeTileDelta) + '</div>' : '') +
          '</div>' +
          '<div class="hpt-kpi-tile">' +
            '<div class="hpt-kpi-label">놓친 위험</div>' +
            '<div class="hpt-kpi-value">' + esc(missTileVal) + '</div>' +
            (missTileDelta ? '<div class="hpt-kpi-delta' + (missedDiff !== null && missedDiff < 0 ? ' warn' : '') + '">' + esc(missTileDelta) + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="hpt-score-footnote">' +
          '<span>' + footnoteScore + '</span>' +
          (styleLbl ? '<span style="font-weight:700;color:#333d4b;">' + esc(styleLbl) + '</span>' : '') +
        '</div>' +
      '</div>';

    var missedCardHtml = renderMissedHazardsCard(mainRec, questionsForTips);
    var guideCardHtml = buildRoadSafetyGuideCard(mainRec, weakZoneKey, weakZone, weakRate <= 100 ? weakRate : 0);

    var zoneCardHtml =
      '<div class="hpt-section-card">' +
        '<h3 class="hpt-section-title">시야 방향별 확인 현황</h3>' +
        '<p class="hpt-section-desc">어느 방향에서 반응이 빠르고 늦었는지 확인할 수 있습니다.</p>' +
        renderZoneSpeedBars(sum.zoneStats) +
        '<div style="margin-top:8px;">' +
          renderZoneRadarSvg(sum.zoneStats, hasPre ? sPre.zoneStats : null) +
        '</div>' +
      '</div>';

    var detailTipsHtml = '';
    if (Array.isArray(questionsForTips) && questionsForTips.length) {
      var tipRows = questionsForTips.map(function (q, idx) {
        var d = (mainRec.details || [])[idx];
        var ok = d ? (d.type === 'reaction' ? d.hit : (d.hitCount === d.targetCount && !d.falseClicks)) : false;
        return (
          '<div style="padding:10px 0;border-bottom:1px solid #f2f4f6;font-size:13px;">' +
            '<div style="font-weight:700;color:' + (ok ? '#027a48' : '#c92a2a') + ';">' +
              (ok ? '확인 · ' : '보완 · ') + q.no + '번 ' + esc(cleanTitle(q.title)) +
            '</div>' +
            (q.precursor ? '<div style="color:#4e5968;font-size:12.5px;margin-top:3px;">전조 단서: ' + esc(q.precursor) + '</div>' : '') +
            '<div style="color:#333d4b;margin-top:2px;">방어운전: ' + esc(q.explanation) + '</div>' +
          '</div>'
        );
      }).join('');
      detailTipsHtml = '<div style="margin-top:12px;">' + tipRows + '</div>';
    }

    var accordionHtml =
      '<details class="hpt-section-card" ' + (o.expandTips ? 'open' : '') + '>' +
        '<summary style="cursor:pointer;font-weight:800;font-size:15px;color:#191f28;">문항별 상세 기록 보기 (1~10번)</summary>' +
        '<div style="margin-top:14px;">' +
          '<div style="font-size:13px;font-weight:700;color:#333d4b;margin-bottom:6px;">1~5번 위험 인지 시간</div>' +
          renderReactionBarChartSvg(mainRec.details) +
          '<div style="font-size:13px;font-weight:700;color:#333d4b;margin:14px 0 8px;">6~10번 위험 탐색 순서</div>' +
          renderHotspotTimelineRows(mainRec.details) +
          detailTipsHtml +
        '</div>' +
      '</details>';

    return '<div class="hpt-report">' + heroCardHtml + missedCardHtml + guideCardHtml + zoneCardHtml + accordionHtml + '</div>';
  }

  window.ReportCharts = {
    buildVisualReportHtml: buildVisualReportHtml
  };
})();
