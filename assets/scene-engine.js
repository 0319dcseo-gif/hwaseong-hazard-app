/**
 * TS 화성교통안전체험교육센터 — 둥글둥글 고시인성 클린 3D 주행 & 위험예측 시뮬레이션 엔진 (SceneEngine v9.0)
 *
 * [v9.0 핵심 설계]
 * 1. 시인성 최우선 · 부드럽고 둥글둥글한 클린 3D 애니메이션:
 *    - 인위적 텍스처·각진 박스·가짜 흰 연기 제거 -> 부드러운 라운드 베벨 차체, 둥근 캡슐형 다관절 보행자/어린이,
 *      밝고 깨끗한 슬레이트 도로 + 선명한 한국형 다차로 차선으로 고령 교육생과 스마트폰에서도 사물이 한눈에 들어옴
 * 2. 버스 차내 룸미러(승객·중문 시점) 현실 고증:
 *    - 버스 과정 상단 룸미러에는 뒷차량이 아니라 버스 실내 통로·파란 좌석·노란 손잡이·입석 승객·중문(하차문)이 표시됨
 *    - 화물 과정 상단은 후방 카메라 모니터, 택시·일반 과정은 일반 룸미러로 차종별 완전 차별화
 * 3. 6~10번 탐색(Hotspot) 정지 관측 vs 관리자 사고전개 시연 분리:
 *    - 탐색 풀이 시에는 내 차와 도로·배경이 움직이지 않고 고정되어 어지럽지 않으며, 위험 요소(뛰는 보행자·자전거·공·깜빡이·열리는 문)만 생동감 있게 동작
 *    - 관리자 화면에서 [🎬 실제 사고 발생 과정 시연] 실행 시 차량이 실제로 주행하며 사고 전개 과정을 보여줌
 * 4. 사이드미러 · A필러 겹침 완전 해소 & 전 차종 3D 바운딩박스 비겹침 보장:
 *    - 좌·우 사이드미러를 A필러 바깥쪽 도어 창문 영역(x=6..104 / x=856..954)에 독립 배치해 A필러와 겹침 0px
 *    - 탐색 문항 배경 통행차 제거 + 차량 3D 충돌 방지 보정으로 버스·화물·택시·일반 전 과정 차량 겹침 0건
 *    - 화물 5번 갓길 고장차 운전자 & 어린이 보호차량 어린이는 반드시 차량 앞범퍼 전방에서 출현
 * 5. 연기 없는 깔끔한 제동등 접근 & 제동 성공 시 화면 중앙 [✅ 제동 성공! + 반응시간] 깔끔 배지 표시
 */
(function () {
  'use strict';

  var W = 960;
  var H = 540;

  var gl = {
    ready: false,
    failed: false,
    renderer: null,
    glCanvas: null,
    scene: null,
    mainCam: null,
    mirrorCamL: null,
    mirrorCamR: null,
    mirrorCamRear: null,
    underCam: null,
    roadMesh: null,
    roadMatUrban: null,
    roadMatHighway: null,
    roadMatSchool: null,
    curbGroup: null,
    cityBlocks: [],
    highwayGroup: null,
    hwyPortals: [],
    hwyPosts: [],
    schoolFence: null,
    tunnelGroup: null,
    rainGroup: null,
    contextGroup: null,
    dynamicGroup: null,
    fxGroup: null,
    sparks: [],
    debris: [],
    hemiLight: null,
    sunLight: null,
    headLightL: null,
    headLightR: null,
    egoBody: null,
    textures: {},
    activeKey: null,
    actors: []
  };

  var customImgCache = {};
  var waitTimer = null;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function posMod(v, m) {
    return ((v % m) + m) % m;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInOutQuad(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ------------------------------------------------------------------
   * 사이드미러 · 룸미러 · 언더미러 좌표 (A필러와 단 1px도 겹치지 않도록 독립 배치!)
   * 좌측 미러: x=6..102 | 좌측 A필러 외곽선(미러 높이 y=150..300): x=112..120
   * 우측 미러: x=858..954 | 우측 A필러 외곽선: x=840..848
   * ------------------------------------------------------------------ */
  function getCabinMirrors(vehicleId) {
    var isLarge = vehicleId === 'bus' || vehicleId === 'truck';
    return {
      left:  isLarge ? { x: 6,   y: 152, w: 96, h: 152 } : { x: 6,   y: 196, w: 98, h: 82 },
      right: isLarge ? { x: 858, y: 152, w: 96, h: 152 } : { x: 856, y: 196, w: 98, h: 82 },
      rear:  vehicleId === 'bus'
        ? { x: 372, y: 14, w: 216, h: 68 }
        : { x: 382, y: 14, w: 196, h: 62 },
      under: isLarge ? { x: 742, y: 108, w: 88, h: 88 } : null
    };
  }

  /* ------------------------------------------------------------------
   * 1. 밝고 시인성 높은 클린 텍스처 (스카이 · 한국형 다차로 차선 · 고속도로 표지판 · 소프트 그림자)
   * ------------------------------------------------------------------ */
  function createCleanSkyTexture(mode) {
    var THREE = window.THREE;
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    var g = c.getContext('2d');

    var grad = g.createLinearGradient(0, 0, 0, 512);
    if (mode === 'night') {
      grad.addColorStop(0.0, '#0b1428');
      grad.addColorStop(0.42, '#18294a');
      grad.addColorStop(0.51, '#2a3c5e');
      grad.addColorStop(1.0, '#0f172a');
    } else if (mode === 'rain') {
      grad.addColorStop(0.0, '#64748b');
      grad.addColorStop(0.42, '#94a3b8');
      grad.addColorStop(0.51, '#cbd5e1');
      grad.addColorStop(1.0, '#475569');
    } else {
      // 맑고 화사한 고시인성 파스텔 스카이
      grad.addColorStop(0.0, '#3b82f6');
      grad.addColorStop(0.32, '#7dd3fc');
      grad.addColorStop(0.49, '#e0f2fe');
      grad.addColorStop(0.53, '#94a3b8');
      grad.addColorStop(1.0, '#475569');
    }
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);

    // 둥글둥글 포근한 구름
    if (mode !== 'night') {
      g.fillStyle = mode === 'rain' ? 'rgba(226,232,240,0.45)' : 'rgba(255,255,255,0.78)';
      for (var ci = 0; ci < 18; ci++) {
        var cx = (ci * 117 + 30) % 1024;
        var cy = 110 + (ci * 31) % 95;
        g.beginPath();
        g.arc(cx, cy, 26, 0, Math.PI * 2);
        g.arc(cx + 22, cy - 8, 22, 0, Math.PI * 2);
        g.arc(cx + 42, cy, 24, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 완만한 둥근 원경 언덕 실루엣
    g.fillStyle = mode === 'night' ? '#13203b' : (mode === 'rain' ? '#64748b' : '#86b599');
    g.beginPath();
    g.moveTo(0, 262);
    for (var mx = 0; mx <= 1024; mx += 32) {
      g.lineTo(mx, 246 - Math.sin(mx * 0.012) * 11 - Math.cos(mx * 0.025) * 6);
    }
    g.lineTo(1024, 272); g.lineTo(0, 272); g.closePath(); g.fill();

    var tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
  }

  /**
   * 고시인성 한국형 다차로 도로 텍스처 (차선 대비 극대화 · 모든 시나리오에 선명하게 표시!)
   * 폭 16.0m (x = -8.0 .. +8.0) -> px(wx) = ((wx + 8.0) / 16.0) * 1024
   */
  function createCleanRoadTexture(roadStyle) {
    var THREE = window.THREE;
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    var g = c.getContext('2d');

    function x2px(wx) { return ((wx + 8.0) / 16.0) * 1024; }

    // 깨끗하고 눈이 편한 중간 톤 슬레이트 아스팔트 (차량·보행자·차선 시인성 최고!)
    g.fillStyle = '#47515f';
    g.fillRect(0, 0, 1024, 1024);

    // 부드러운 미세 노면 텍스처
    for (var i = 0; i < 6500; i++) {
      var ax = (i * 197 + (i % 7) * 13) % 1024;
      var ay = (i * 313 + Math.floor(i / 4)) % 1024;
      var v = 64 + (i % 20);
      g.fillStyle = 'rgb(' + v + ',' + (v + 7) + ',' + (v + 16) + ')';
      g.fillRect(ax, ay, 3, 3);
    }

    if (roadStyle === 'school') {
      g.fillStyle = '#b44343';
      g.fillRect(x2px(-3.35), 0, x2px(4.05) - x2px(-3.35), 1024);
      // 화성센터 시가지 주행 PPT 상황(5): 어린이보호구역 황색 지그재그 서행 노면표시!
      g.save();
      g.strokeStyle = '#facc15';
      g.lineWidth = 14;
      g.lineJoin = 'miter';
      [3.78, -3.10].forEach(function (baseWx) {
        g.beginPath();
        var zSteps = 8;
        var segH = 1024 / zSteps;
        for (var zi = 0; zi <= zSteps; zi++) {
          var zx = x2px(baseWx + (zi % 2 === 0 ? 0.24 : -0.24));
          var zy = zi * segH;
          if (zi === 0) g.moveTo(zx, zy);
          else g.lineTo(zx, zy);
        }
        g.stroke();
      });
      var scx = x2px(1.85);
      g.fillStyle = '#fef08a';
      g.font = '900 32px sans-serif'; g.textAlign = 'center';
      g.fillText('어린이보호구역', scx, 260);
      g.strokeStyle = '#ffffff'; g.lineWidth = 10;
      g.beginPath(); g.arc(scx, 420, 62, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffffff'; g.font = '900 66px sans-serif';
      g.fillText('30', scx, 444);
      g.restore();
    }

    function drawSolidLine(wx, wPx, col) {
      g.fillStyle = col;
      g.fillRect(x2px(wx) - wPx / 2, 0, wPx, 1024);
    }
    function drawDashedLine(wx, wPx, col, cnt) {
      g.fillStyle = col;
      var step = 1024 / cnt;
      for (var d = 0; d < cnt; d++) {
        g.fillRect(x2px(wx) - wPx / 2, d * step + 28, wPx, step * 0.48);
      }
    }
    function drawArrow(wx, py) {
      var cx = x2px(wx);
      g.save();
      g.fillStyle = 'rgba(255,255,255,0.78)';
      g.beginPath();
      g.moveTo(cx, py - 54); g.lineTo(cx + 24, py - 14); g.lineTo(cx + 9, py - 14);
      g.lineTo(cx + 9, py + 54); g.lineTo(cx - 9, py + 54); g.lineTo(cx - 9, py - 14);
      g.lineTo(cx - 24, py - 14); g.closePath(); g.fill();
      g.restore();
    }

    if (roadStyle === 'highway') {
      drawSolidLine(-7.15, 12, '#facc15');
      drawDashedLine(-3.60, 14, '#ffffff', 3);
      drawDashedLine(0.0, 15, '#ffffff', 3);
      drawDashedLine(3.75, 15, '#ffffff', 4);
      drawSolidLine(7.45, 13, '#ffffff');
      drawArrow(1.85, 720);
      drawArrow(-1.80, 320);
    } else {
      drawSolidLine(-7.20, 11, '#ffffff');
      drawDashedLine(-5.40, 11, '#ffffff', 3);
      drawSolidLine(-3.72, 10, '#facc15');
      drawSolidLine(-3.38, 10, '#facc15');
      drawDashedLine(0.0, 15, '#ffffff', 3);
      drawSolidLine(3.92, 12, '#ffffff');
      if (roadStyle !== 'school') {
        drawArrow(1.85, 760);
        drawArrow(-1.75, 280);
      }
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 16);
    tex.anisotropy = 8;
    return tex;
  }

  function createContactShadowTexture() {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 14, 64, 64, 60);
    rg.addColorStop(0.0, 'rgba(15, 23, 42, 0.56)');
    rg.addColorStop(0.6, 'rgba(15, 23, 42, 0.24)');
    rg.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createGlowTexture(innerRgba, midRgba) {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    rg.addColorStop(0.0, innerRgba);
    rg.addColorStop(0.32, midRgba);
    rg.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createHighwaySignTexture() {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 512; c.height = 160;
    var g = c.getContext('2d');
    g.fillStyle = '#059669'; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#ffffff'; g.lineWidth = 7; rr(g, 8, 8, 496, 144, 14); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 32px sans-serif'; g.textAlign = 'center';
    g.fillText('서울 · 안산', 170, 58);
    g.font = 'bold 20px sans-serif'; g.fillStyle = '#d1fae5'; g.fillText('Seoul / Ansan', 170, 88);
    g.fillStyle = '#ffffff'; g.font = '900 38px sans-serif'; g.fillText('↑   ↑', 170, 134);
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(328, 20); g.lineTo(328, 140); g.stroke();
    g.fillStyle = '#fef08a'; g.font = '900 28px sans-serif'; g.fillText('화성 IC', 418, 56);
    g.fillStyle = '#ffffff'; g.font = '900 26px sans-serif'; g.fillText('500m', 418, 92);
    g.font = '900 34px sans-serif'; g.fillText('↗', 418, 134);
    return new THREE.CanvasTexture(c);
  }

  function createCleanBuildingTexture(style, isNight) {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 256; c.height = 512;
    var g = c.getContext('2d');
    var palette = isNight ? ['#1e293b', '#273244', '#1f2937', '#263042'] : ['#f1f5f9', '#e2e8f0', '#f5ebe0', '#e0ecfa'];
    g.fillStyle = palette[style % 4];
    g.fillRect(0, 0, 256, 512);

    // 깔끔하고 둥근 모던 창문 격자 (배경이 튀지 않아 도로·차량 시인성 극대화!)
    for (var y = 20; y < 428; y += 38) {
      for (var x = 18; x < 236; x += 44) {
        var lit = isNight && ((x + y) % 5 === 0);
        g.fillStyle = isNight ? (lit ? '#fde68a' : '#0f172a') : '#94a3b8';
        rr(g, x, y, 28, 22, 5); g.fill();
      }
    }
    var signs = ['#2563eb', '#059669', '#d97706', '#7c3aed'];
    var labels = ['편의점 24시', '온누리 약국', '화성 식당', '안전 학원'];
    g.fillStyle = signs[style % 4];
    rr(g, 8, 438, 240, 30, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 16px sans-serif'; g.textAlign = 'center';
    g.fillText(labels[style % 4], 128, 458);
    g.fillStyle = isNight ? '#fef3c7' : '#bae6fd';
    rr(g, 12, 474, 232, 34, 6); g.fill();
    return new THREE.CanvasTexture(c);
  }

  function createPlateTexture(isComm, customText) {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = isComm ? '#facc15' : '#ffffff';
    rr(g, 0, 0, 256, 64, 8); g.fill();
    g.strokeStyle = '#1e293b'; g.lineWidth = 5; rr(g, 3, 3, 250, 58, 7); g.stroke();
    g.fillStyle = '#0f172a'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(customText || (isComm ? '경기72바 4821' : '128가 5492'), 128, 34);
    return new THREE.CanvasTexture(c);
  }

  /**
   * 클래식 흑백 오각형 축구공 텍스처 (흰 골프공 느낌 완전 해소!)
   */
  function createSoccerBallTexture() {
    var THREE = window.THREE;
    var c = document.createElement('canvas'); c.width = 256; c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);

    function drawPentagon(cx, cy, r) {
      g.beginPath();
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        var px = cx + Math.cos(a) * r;
        var py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fillStyle = '#111827'; g.fill();
    }

    // 위/아래/중단 오각형 검정 패치 & 육각형 이음선
    g.strokeStyle = '#64748b'; g.lineWidth = 2;
    [32, 96, 160, 224].forEach(function (x) {
      drawPentagon(x, 38, 15);
      drawPentagon(x + 32, 90, 15);
      g.beginPath(); g.moveTo(x, 38); g.lineTo(x + 32, 90); g.stroke();
      g.beginPath(); g.moveTo(x, 38); g.lineTo(x - 32, 90); g.stroke();
    });
    drawPentagon(128, 6, 14);
    drawPentagon(128, 122, 14);
    return new THREE.CanvasTexture(c);
  }

  function addGroundShadow(parent, w, len) {
    var THREE = window.THREE;
    var sh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshBasicMaterial({ map: gl.textures.shadow, transparent: true, depthWrite: false, opacity: 0.85 })
    );
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.025;
    parent.add(sh);
    return sh;
  }

  function makeGlowSprite(tex, sx, sy) {
    var THREE = window.THREE;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sp.scale.set(sx, sy || sx, 1);
    return sp;
  }

  /**
   * 둥글둥글 포근한 다층 3D 수목 (깔끔한 모던 일러스트 스타일)
   */
  function buildRoundedTree(trunkMat, leafMat1, leafMat2) {
    var THREE = window.THREE;
    var tree = new THREE.Group();
    var trk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 2.7, 10), trunkMat);
    trk.position.y = 1.35; trk.castShadow = true;
    var c1 = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 14), leafMat1);
    c1.position.set(0, 3.6, 0); c1.scale.set(1.05, 0.92, 1.05); c1.castShadow = true;
    var c2 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), leafMat2);
    c2.position.set(0.65, 4.15, 0.35);
    var c3 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), leafMat2);
    c3.position.set(-0.62, 3.95, -0.25);
    tree.add(trk, c1, c2, c3);
    return tree;
  }

  /* ------------------------------------------------------------------
   * 2. Three.js 월드 초기화 (부드러운 파스텔 광원 · 선명한 도로 시인성)
   * ------------------------------------------------------------------ */
  function initThreeEngine() {
    if (gl.ready) return true;
    if (gl.failed || typeof window.THREE === 'undefined') return false;

    try {
      var THREE = window.THREE;
      var glCanvas = document.createElement('canvas');
      glCanvas.width = W; glCanvas.height = H;

      var renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(W, H, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.autoClear = false;

      var scene = new THREE.Scene();

      gl.textures.skyDay = createCleanSkyTexture('day');
      gl.textures.skyRain = createCleanSkyTexture('rain');
      gl.textures.skyNight = createCleanSkyTexture('night');
      gl.textures.shadow = createContactShadowTexture();
      gl.textures.hwySign = createHighwaySignTexture();
      gl.textures.plateYellow = createPlateTexture(true);
      gl.textures.plateWhite = createPlateTexture(false);
      gl.textures.schoolBadge = createPlateTexture(true, '어린이보호차량');
      gl.textures.soccerBall = createSoccerBallTexture();
      gl.textures.glowRed = createGlowTexture('rgba(255,150,150,1)', 'rgba(239,68,68,0.72)');
      gl.textures.glowAmber = createGlowTexture('rgba(255,240,160,1)', 'rgba(245,158,11,0.72)');
      gl.textures.glowWhite = createGlowTexture('rgba(255,255,255,1)', 'rgba(224,242,254,0.65)');

      gl.textures.roadUrban = createCleanRoadTexture('urban');
      gl.textures.roadHighway = createCleanRoadTexture('highway');
      gl.textures.roadSchool = createCleanRoadTexture('school');
      gl.textures.bDay = [0, 1, 2, 3].map(function (i) { return createCleanBuildingTexture(i, false); });
      gl.textures.bNight = [0, 1, 2, 3].map(function (i) { return createCleanBuildingTexture(i, true); });

      scene.background = gl.textures.skyDay;
      scene.fog = new THREE.FogExp2(0xdbeafe, 0.0014);

      var mainCam = new THREE.PerspectiveCamera(41, W / H, 0.25, 320);
      var mirrorCamL = new THREE.PerspectiveCamera(24, 1.2, 0.3, 120);
      var mirrorCamR = new THREE.PerspectiveCamera(24, 1.2, 0.3, 120);
      var mirrorCamRear = new THREE.PerspectiveCamera(26, 3.0, 0.3, 130);
      var underCam = new THREE.PerspectiveCamera(62, 1.0, 0.2, 18);

      // 부드럽고 화사한 클린 애니메이션 조명
      var hemi = new THREE.HemisphereLight(0xf0f9ff, 0x64748b, 1.02);
      scene.add(hemi);

      var sun = new THREE.DirectionalLight(0xfffbeb, 0.92);
      sun.position.set(24, 52, 24);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 4; sun.shadow.camera.far = 130;
      sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
      sun.shadow.camera.top = 48; sun.shadow.camera.bottom = -38;
      scene.add(sun);

      var hlL = new THREE.SpotLight(0xfffbeb, 0, 90, Math.PI * 0.26, 0.45, 1.0);
      var hlR = new THREE.SpotLight(0xfffbeb, 0, 90, Math.PI * 0.26, 0.45, 1.0);
      hlL.position.set(1.1, 0.9, 0.1); hlL.target.position.set(1.2, 0, -36);
      hlR.position.set(2.5, 0.9, 0.1); hlR.target.position.set(2.5, 0, -36);
      scene.add(hlL, hlL.target, hlR, hlR.target);

      gl.roadMatUrban = new THREE.MeshLambertMaterial({ map: gl.textures.roadUrban });
      gl.roadMatHighway = new THREE.MeshLambertMaterial({ map: gl.textures.roadHighway });
      gl.roadMatSchool = new THREE.MeshLambertMaterial({ map: gl.textures.roadSchool });

      var roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 360), gl.roadMatUrban);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(0.0, 0, -110);
      roadMesh.receiveShadow = true;
      scene.add(roadMesh);

      var curbGroup = new THREE.Group();
      var swMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
      var curbMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      var swR = new THREE.Mesh(new THREE.BoxGeometry(14, 0.22, 360), swMat);
      swR.position.set(11.35, 0.11, -110); swR.receiveShadow = true;
      var curbR = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 360), curbMat);
      curbR.position.set(4.28, 0.12, -110);
      var swL = new THREE.Mesh(new THREE.BoxGeometry(14, 0.22, 360), swMat);
      swL.position.set(-14.65, 0.11, -110); swL.receiveShadow = true;
      var curbL = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 360), curbMat);
      curbL.position.set(-7.58, 0.12, -110);
      curbGroup.add(swR, curbR, swL, curbL);
      scene.add(curbGroup);

      // 고속도로 전용 인프라
      var highwayGroup = new THREE.Group();
      var railMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      var concreteMat = new THREE.MeshLambertMaterial({ color: 0xb0bac6 });
      var grassMat = new THREE.MeshLambertMaterial({ color: 0x6ba368 });
      var grassL = new THREE.Mesh(new THREE.PlaneGeometry(40, 360), grassMat);
      grassL.rotation.x = -Math.PI / 2; grassL.position.set(-28, -0.02, -110);
      var grassR = new THREE.Mesh(new THREE.PlaneGeometry(40, 360), grassMat);
      grassR.rotation.x = -Math.PI / 2; grassR.position.set(28, -0.02, -110);
      var median = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 360), concreteMat); median.position.set(-7.65, 0.52, -110);
      var rBeam1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 360), railMat); rBeam1.position.set(7.90, 0.72, -110);
      var rBeam2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 360), railMat); rBeam2.position.set(7.90, 0.40, -110);
      highwayGroup.add(grassL, grassR, median, rBeam1, rBeam2);

      var hwyPosts = [];
      for (var hp = 0; hp < 24; hp++) {
        var pz = 20 - hp * 12;
        var pg = new THREE.Group(); pg.position.z = pz;
        var postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), railMat); postR.position.set(7.95, 0.44, 0);
        var refl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); refl.position.set(7.80, 0.72, 0);
        pg.add(postR, refl);
        highwayGroup.add(pg);
        hwyPosts.push({ group: pg, baseZ: pz });
      }

      var hwyPortals = [];
      var signMat = new THREE.MeshBasicMaterial({ map: gl.textures.hwySign });
      [-48, -168].forEach(function (portalZ) {
        var pGroup = new THREE.Group(); pGroup.position.z = portalZ;
        var legL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.0, 10), railMat); legL.position.set(-7.8, 4.0, 0);
        var legR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.0, 10), railMat); legR.position.set(8.2, 4.0, 0);
        var truss = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.34, 0.34), railMat); truss.position.set(0.2, 7.6, 0);
        var board = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.4, 0.16), signMat); board.position.set(0.5, 7.5, 0.20);
        pGroup.add(legL, legR, truss, board);
        highwayGroup.add(pGroup);
        hwyPortals.push({ group: pGroup, baseZ: portalZ });
      });
      highwayGroup.visible = false;
      scene.add(highwayGroup);

      // 스쿨존 노란 안전펜스
      var schoolFence = new THREE.Group();
      var yFenceMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
      for (var fi = 0; fi < 18; fi++) {
        var fz = 12 - fi * 6.5;
        var fp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), yFenceMat); fp.position.set(4.52, 0.65, fz);
        var fbar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 6.4), yFenceMat); fbar.position.set(4.52, 0.98, fz - 3.2);
        schoolFence.add(fp, fbar);
      }
      schoolFence.visible = false;
      scene.add(schoolFence);

      // 클린 도심 빌딩 + 둥글둥글 가로수 블록
      var cityBlocks = [];
      var trunkMat = new THREE.MeshLambertMaterial({ color: 0x7c5840 });
      var leafMat1 = new THREE.MeshLambertMaterial({ color: 0x4caf6e });
      var leafMat2 = new THREE.MeshLambertMaterial({ color: 0x66c285 });
      var poleMat = new THREE.MeshLambertMaterial({ color: 0x64748b });

      for (var bi = 0; bi < 14; bi++) {
        var bz = 32 - bi * 22;
        var blk = new THREE.Group(); blk.position.z = bz;

        var hL = 17 + ((bi * 13) % 24);
        var bMatL = new THREE.MeshLambertMaterial({ map: gl.textures.bDay[bi % 4] });
        var bL = new THREE.Mesh(new THREE.BoxGeometry(14, hL, 16.5), bMatL); bL.position.set(-16.4, hL / 2, 0);
        blk.add(bL);

        var hR = 15 + ((bi * 17) % 26);
        var bMatR = new THREE.MeshLambertMaterial({ map: gl.textures.bDay[(bi + 1) % 4] });
        var bR = new THREE.Mesh(new THREE.BoxGeometry(14, hR, 16.5), bMatR); bR.position.set(13.4, hR / 2, 0);
        blk.add(bR);

        var crossRd = new THREE.Mesh(new THREE.PlaneGeometry(34, 5.2), new THREE.MeshLambertMaterial({ color: 0x525d6d }));
        crossRd.rotation.x = -Math.PI / 2; crossRd.position.set(-1.5, 0.22, 10.8);
        blk.add(crossRd);

        [-8.5, 5.5].forEach(function (tx) {
          var t = buildRoundedTree(trunkMat, leafMat1, leafMat2);
          t.position.set(tx, 0.20, -2.5);
          blk.add(t);
        });

        [-7.7, 4.6].forEach(function (px) {
          var p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.8, 8), poleMat); p.position.set(px, 3.4, 5.5);
          var arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.08), poleMat); arm.position.set(px > 0 ? px - 0.85 : px + 0.85, 6.75, 5.5);
          var head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
          head.position.set(px > 0 ? px - 1.6 : px + 1.6, 6.70, 5.5);
          blk.add(p, arm, head);
        });

        scene.add(blk);
        cityBlocks.push({ group: blk, baseZ: bz, bMatL: bMatL, bMatR: bMatR, idx: bi });
      }

      var egoBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.98, 1.48, 4.8),
        new THREE.MeshLambertMaterial({ color: 0x3b82f6 })
      );
      egoBody.position.set(1.85, 0.80, 2.5);
      scene.add(egoBody);

      var tunnelGroup = new THREE.Group();
      var arch = new THREE.Mesh(
        new THREE.CylinderGeometry(9.6, 9.6, 320, 24, 1, true, 0, Math.PI),
        new THREE.MeshLambertMaterial({ color: 0x334155, side: THREE.BackSide })
      );
      arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.set(0.0, 0.2, -100);
      tunnelGroup.add(arch);
      for (var ti = 0; ti < 24; ti++) {
        var strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 3.8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        strip.position.set(-2.6, 7.6, 24 - ti * 12);
        var strip2 = strip.clone(); strip2.position.x = 2.6;
        tunnelGroup.add(strip, strip2);
      }
      tunnelGroup.visible = false;
      scene.add(tunnelGroup);

      var rainGroup = new THREE.Group();
      var rMat = new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.50 });
      for (var ri = 0; ri < 140; ri++) {
        var rGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.95, 0.28)]);
        var rLine = new THREE.Line(rGeo, rMat);
        rLine.position.set((ri % 14) - 6.5 + (ri % 3) * 0.25, (ri % 7) * 0.9, -((ri * 3.1) % 34));
        rainGroup.add(rLine);
      }
      rainGroup.visible = false;
      scene.add(rainGroup);

      // 충돌 전용 특수효과 풀 (가짜 흰 연기 완전 제거 — 충돌 시 스파크·파편만 사용!)
      var fxGroup = new THREE.Group(); scene.add(fxGroup);
      var sparks = [];
      var sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      for (var k = 0; k < 36; k++) {
        var sp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), sparkMat);
        sp.visible = false; fxGroup.add(sp); sparks.push({ mesh: sp, seed: k });
      }
      var debris = [];
      var debColors = [0x334155, 0xef4444, 0xf8fafc, 0xfacc15];
      for (var db = 0; db < 24; db++) {
        var shard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.28), new THREE.MeshLambertMaterial({ color: debColors[db % 4] }));
        shard.visible = false; fxGroup.add(shard); debris.push({ mesh: shard, seed: db });
      }

      var contextGroup = new THREE.Group(); scene.add(contextGroup);
      var dynamicGroup = new THREE.Group(); scene.add(dynamicGroup);

      gl.renderer = renderer; gl.glCanvas = glCanvas; gl.scene = scene;
      gl.mainCam = mainCam; gl.mirrorCamL = mirrorCamL; gl.mirrorCamR = mirrorCamR;
      gl.mirrorCamRear = mirrorCamRear; gl.underCam = underCam;
      gl.roadMesh = roadMesh; gl.curbGroup = curbGroup; gl.cityBlocks = cityBlocks;
      gl.highwayGroup = highwayGroup; gl.hwyPortals = hwyPortals; gl.hwyPosts = hwyPosts;
      gl.schoolFence = schoolFence; gl.tunnelGroup = tunnelGroup; gl.rainGroup = rainGroup;
      gl.contextGroup = contextGroup; gl.dynamicGroup = dynamicGroup;
      gl.fxGroup = fxGroup; gl.sparks = sparks; gl.debris = debris;
      gl.hemiLight = hemi; gl.sunLight = sun; gl.headLightL = hlL; gl.headLightR = hlR;
      gl.egoBody = egoBody; gl.ready = true;
      return true;
    } catch (e) {
      gl.failed = true;
      return false;
    }
  }

  /* ------------------------------------------------------------------
   * 3. 둥글둥글하고 시인성 높은 클린 3D 차량 · 캡슐형 보행자/어린이 모델러
   * ------------------------------------------------------------------ */
  function createRoundedRectExtrude(w, h, len, rad) {
    var THREE = window.THREE;
    var r = Math.min(rad || 0.22, h * 0.4, len * 0.2);
    var hl = len / 2;
    var s = new THREE.Shape();
    s.moveTo(-hl + r, 0);
    s.lineTo(hl - r, 0);
    s.quadraticCurveTo(hl, 0, hl, r);
    s.lineTo(hl, h - r);
    s.quadraticCurveTo(hl, h, hl - r, h);
    s.lineTo(-hl + r, h);
    s.quadraticCurveTo(-hl, h, -hl, h - r);
    s.lineTo(-hl, r);
    s.quadraticCurveTo(-hl, 0, -hl + r, 0);

    var geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.2, w - r * 1.4),
      bevelEnabled: true,
      bevelThickness: r * 0.7,
      bevelSize: r * 0.65,
      bevelSegments: 5
    });
    geo.rotateY(Math.PI / 2);
    geo.center();
    return geo;
  }

  function buildRoundedVehicle(opts) {
    var THREE = window.THREE;
    var o = opts || {};
    var g = new THREE.Group();
    var bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    var w = (o.width || 1.88) * 1.04;
    var h = (o.height || 1.48) * 1.04;
    var len = (o.length || 4.45) * 1.02;
    var colHex = o.color || 0xf1f5f9;
    var isCommercial = !!(o.isTaxi || o.isBus || o.isVan || o.isCargoTruck || o.isSignCar);

    addGroundShadow(g, w * 1.24, len * 1.16);

    var paintMat = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.56, metalness: 0.08 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.25 });
    var darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var tireMat = new THREE.MeshLambertMaterial({ color: 0x1e242d });
    var rimMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });

    if (o.isBus || o.isVan) {
      var bh = h - 0.34;
      var mainGeo = createRoundedRectExtrude(w, bh, len, 0.28);
      var mainMesh = new THREE.Mesh(mainGeo, paintMat);
      mainMesh.position.y = 0.34 + bh / 2;
      mainMesh.castShadow = true;
      bodyGroup.add(mainMesh);

      // 둥근 파노라마 유리창 (전·후·좌·우)
      var winBand = new THREE.Mesh(createRoundedRectExtrude(w + 0.04, bh * 0.38, len * 0.90, 0.14), glassMat);
      winBand.position.y = 0.34 + bh * 0.67;
      var rearGlass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, bh * 0.36, 0.08), glassMat);
      rearGlass.position.set(0, 0.34 + bh * 0.67, len / 2 + 0.02);
      var frontGlass = rearGlass.clone(); frontGlass.position.z = -len / 2 - 0.02;
      var bumper = new THREE.Mesh(createRoundedRectExtrude(w + 0.06, 0.28, len + 0.08, 0.10), darkMat);
      bumper.position.y = 0.36;
      bodyGroup.add(winBand, rearGlass, frontGlass, bumper);

      if (o.isVan && colHex === 0xfacc15) {
        // 화성센터 시가지 상황(7): 어린이통학버스 상단 적색·황색 점멸등(제51조) + 좌측 정지(STOP) 표지판!
        var badgePlane = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, 0.28), new THREE.MeshBasicMaterial({ map: gl.textures.schoolBadge }));
        badgePlane.position.set(0, h + 0.14, len / 2 + 0.02);
        var redDomeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        var ambDomeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        var domeRL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), redDomeMat); domeRL.position.set(-w * 0.36, h + 0.12, len * 0.42);
        var domeAL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), ambDomeMat); domeAL.position.set(-w * 0.21, h + 0.11, len * 0.42);
        var domeAR = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), ambDomeMat); domeAR.position.set(w * 0.21, h + 0.11, len * 0.42);
        var domeRR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), redDomeMat); domeRR.position.set(w * 0.36, h + 0.12, len * 0.42);
        var bL = makeGlowSprite(gl.textures.glowRed, 0.95, 0.95); bL.position.set(-w * 0.36, h + 0.14, len * 0.44);
        var bR = makeGlowSprite(gl.textures.glowRed, 0.95, 0.95); bR.position.set(w * 0.36, h + 0.14, len * 0.44);
        // 좌측 측면 펼침 정지(STOP) 표지판
        var stopSign = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
        stopSign.rotation.x = Math.PI / 2;
        stopSign.position.set(-w / 2 - 0.24, h * 0.58, -len * 0.18);
        bodyGroup.add(badgePlane, domeRL, domeAL, domeAR, domeRR, bL, bR, stopSign);
      } else if (o.isBus) {
        var stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.22, len * 0.96), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
        stripe.position.y = 0.34 + bh * 0.36;
        var roofAc = new THREE.Mesh(createRoundedRectExtrude(w * 0.56, 0.22, len * 0.36, 0.08), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
        roofAc.position.set(0, h + 0.10, -0.2);
        bodyGroup.add(stripe, roofAc);
      }
    } else if (o.isCargoTruck) {
      var cab = new THREE.Mesh(createRoundedRectExtrude(w * 0.96, 1.95, 1.85, 0.22), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));
      cab.position.set(0, 1.32, -len / 2 + 0.92); cab.castShadow = true;
      var cabWin = new THREE.Mesh(createRoundedRectExtrude(w * 0.98, 0.70, 1.42, 0.10), glassMat);
      cabWin.position.set(0, 1.76, -len / 2 + 0.88);
      var bed = new THREE.Mesh(createRoundedRectExtrude(w + 0.04, 0.70, len - 1.95, 0.12), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 }));
      bed.position.set(0, 0.76, 0.92); bed.castShadow = true;

      var cargoLoad = new THREE.Group();
      var pipeMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
      for (var pi = -1; pi <= 1; pi++) {
        var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, len - 2.2, 12), pipeMat);
        pipe.rotation.x = Math.PI / 2; pipe.position.set(pi * 0.44, 1.30, 0.92);
        cargoLoad.add(pipe);
      }
      var crate = new THREE.Mesh(createRoundedRectExtrude(w * 0.74, 0.82, 1.55, 0.10), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
      crate.position.set(0, 1.56, 0.50);
      cargoLoad.add(crate);
      bodyGroup.add(cab, cabWin, bed, cargoLoad);
      g.userData.cargoLoad = cargoLoad;
    } else {
      // 둥글둥글 친근하고 세련된 승용차/택시/사인카 2단 라운드 조형
      var lowerH = h * 0.48;
      var lowerMesh = new THREE.Mesh(createRoundedRectExtrude(w, lowerH, len, 0.22), paintMat);
      lowerMesh.position.y = 0.30 + lowerH / 2;
      lowerMesh.castShadow = true;

      var cabinH = h * 0.44;
      var cabinMesh = new THREE.Mesh(createRoundedRectExtrude(w * 0.82, cabinH, len * 0.56, 0.22), paintMat);
      cabinMesh.position.set(0, 0.30 + lowerH + cabinH / 2 - 0.08, 0.14);
      cabinMesh.castShadow = true;

      // 둥근 유리창 띠 (캐빈 사방)
      var cGlass = new THREE.Mesh(createRoundedRectExtrude(w * 0.85, cabinH * 0.66, len * 0.52, 0.12), glassMat);
      cGlass.position.set(0, 0.30 + lowerH + cabinH * 0.44, 0.14);

      var bumper2 = new THREE.Mesh(createRoundedRectExtrude(w + 0.04, 0.22, len + 0.06, 0.09), darkMat);
      bumper2.position.y = 0.34;
      bodyGroup.add(lowerMesh, cabinMesh, cGlass, bumper2);

      // 둥근 사이드미러 귀
      [-w / 2 - 0.08, w / 2 + 0.08].forEach(function (mx) {
        var wing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), paintMat);
        wing.scale.set(1.2, 0.75, 1.3);
        wing.position.set(mx, 0.30 + lowerH + 0.06, -len * 0.12);
        bodyGroup.add(wing);
      });

      if (o.isTaxi) {
        var taxiCap = new THREE.Mesh(createRoundedRectExtrude(0.62, 0.22, 0.28, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        taxiCap.position.set(0, h + 0.10, 0.12);
        bodyGroup.add(taxiCap);
      }

      if (o.isSignCar) {
        var board = new THREE.Mesh(createRoundedRectExtrude(w * 1.02, 1.15, 0.16, 0.08), darkMat);
        board.position.set(0, h + 0.56, 0.35);
        bodyGroup.add(board);
        var arrSprites = [];
        for (var ai = -1; ai <= 1; ai++) {
          var ag = makeGlowSprite(gl.textures.glowAmber, 0.85, 0.85);
          ag.position.set(ai * 0.52, h + 0.56, 0.52);
          bodyGroup.add(ag); arrSprites.push(ag);
        }
        g.userData.arrowSprites = arrSprites;
        var coneMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
        [-0.82, 0.0, 0.82].forEach(function (cx, ci) {
          var cn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.78, 12), coneMat);
          cn.position.set(cx, 0.39, len / 2 + 1.55 + ci * 0.32);
          bodyGroup.add(cn);
        });
      }
    }

    // 전·후면 번호판
    var pMat = new THREE.MeshBasicMaterial({ map: isCommercial ? gl.textures.plateYellow : gl.textures.plateWhite });
    var plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), pMat); plateR.position.set(0, 0.54, len / 2 + 0.06);
    var plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), pMat); plateF.rotation.y = Math.PI; plateF.position.set(0, 0.48, -len / 2 - 0.06);
    bodyGroup.add(plateR, plateF);

    // 4개 둥근 타이어 + 휠캡
    var wheels = [];
    var wRad = (o.isBus || o.isCargoTruck) ? 0.42 : 0.35;
    var wGeo = new THREE.CylinderGeometry(wRad, wRad, 0.25, 18); wGeo.rotateZ(Math.PI / 2);
    var rGeo = new THREE.CylinderGeometry(wRad * 0.58, wRad * 0.58, 0.27, 14); rGeo.rotateZ(Math.PI / 2);
    [[-w / 2 + 0.06, -len * 0.30], [w / 2 - 0.06, -len * 0.30], [-w / 2 + 0.06, len * 0.30], [w / 2 - 0.06, len * 0.30]].forEach(function (wp, wIdx) {
      var wg = new THREE.Group(); wg.position.set(wp[0], wRad, wp[1]);
      wg.add(new THREE.Mesh(wGeo, tireMat), new THREE.Mesh(rGeo, rimMat));
      // 화성센터 시가지 상황(6): 정차 버스 앞바퀴 좌측 꺾임(진출 대기 전조!)
      if (o.steerLeft && wIdx < 2) wg.rotation.y = 0.34;
      g.add(wg); wheels.push(wg);
    });
    g.userData.wheels = wheels;
    g.userData.bodyGroup = bodyGroup;
    g.userData.halfLen = len / 2;
    g.userData.halfW = w / 2;

    // 둥글고 또렷한 전조등 · 브레이크등 · 깜빡이 · 후진등
    var hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var fL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hlMat); fL.scale.set(1.4, 0.75, 0.5); fL.position.set(-w * 0.34, 0.66, -len / 2 - 0.02);
    var fR = fL.clone(); fR.position.x = w * 0.34;
    var hlGlowL = makeGlowSprite(gl.textures.glowWhite, 0.95, 0.75); hlGlowL.position.set(-w * 0.34, 0.66, -len / 2 - 0.10);
    var hlGlowR = makeGlowSprite(gl.textures.glowWhite, 0.95, 0.75); hlGlowR.position.set(w * 0.34, 0.66, -len / 2 - 0.10);
    bodyGroup.add(fL, fR, hlGlowL, hlGlowR);

    var brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    var rL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), brakeMat); rL.scale.set(1.5, 0.72, 0.5); rL.position.set(-w * 0.34, 0.76, len / 2 + 0.02);
    var rR = rL.clone(); rR.position.x = w * 0.34;
    var bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.07, 0.06), brakeMat); bar.position.set(0, h * 0.82, len * 0.42);
    var brkGlowL = makeGlowSprite(gl.textures.glowRed, 1.45, 1.05); brkGlowL.position.set(-w * 0.34, 0.76, len / 2 + 0.14);
    var brkGlowR = makeGlowSprite(gl.textures.glowRed, 1.45, 1.05); brkGlowR.position.set(w * 0.34, 0.76, len / 2 + 0.14);
    var brkGlowC = makeGlowSprite(gl.textures.glowRed, 1.10, 0.60); brkGlowC.position.set(0, h * 0.82, len * 0.46);
    brkGlowL.visible = false; brkGlowR.visible = false; brkGlowC.visible = false;
    bodyGroup.add(rL, rR, bar, brkGlowL, brkGlowR, brkGlowC);
    g.userData.brakeMat = brakeMat;
    g.userData.brakeGlows = [brkGlowL, brkGlowR, brkGlowC];

    var blinkRL = makeGlowSprite(gl.textures.glowAmber, 1.0, 1.0); blinkRL.position.set(-w * 0.42, 0.70, len / 2 + 0.14);
    var blinkRR = makeGlowSprite(gl.textures.glowAmber, 1.0, 1.0); blinkRR.position.set(w * 0.42, 0.70, len / 2 + 0.14);
    var blinkFL = makeGlowSprite(gl.textures.glowAmber, 1.0, 1.0); blinkFL.position.set(-w * 0.42, 0.66, -len / 2 - 0.12);
    var blinkFR = makeGlowSprite(gl.textures.glowAmber, 1.0, 1.0); blinkFR.position.set(w * 0.42, 0.66, -len / 2 - 0.12);
    blinkRL.visible = false; blinkRR.visible = false; blinkFL.visible = false; blinkFR.visible = false;
    bodyGroup.add(blinkRL, blinkRR, blinkFL, blinkFR);
    g.userData.blinkers = { rl: blinkRL, rr: blinkRR, fl: blinkFL, fr: blinkFR };

    var revL = makeGlowSprite(gl.textures.glowWhite, 1.05, 0.85); revL.position.set(-w * 0.20, 0.74, len / 2 + 0.14);
    var revR = makeGlowSprite(gl.textures.glowWhite, 1.05, 0.85); revR.position.set(w * 0.20, 0.74, len / 2 + 0.14);
    revL.visible = !!(o.isReversing); revR.visible = !!(o.isReversing);
    bodyGroup.add(revL, revR);

    var doorPivot = new THREE.Group();
    doorPivot.position.set(-w / 2 - 0.02, 0.72, -0.35);
    var doorMesh = new THREE.Mesh(createRoundedRectExtrude(0.10, 0.74, 1.12, 0.04), paintMat);
    doorMesh.position.set(0, 0, 0.56);
    var doorWarn = makeGlowSprite(gl.textures.glowRed, 0.72, 0.72); doorWarn.position.set(-0.06, -0.1, 1.08);
    doorPivot.add(doorMesh, doorWarn);
    doorPivot.visible = false;
    bodyGroup.add(doorPivot);
    g.userData.doorPivot = doorPivot;

    return g;
  }

  /**
   * 둥글둥글 친근한 캡슐형 다관절 보행자·어린이 빌더 (각진 관절 제거, 시인성 극대화!)
   */
  function buildRoundedHuman(opts) {
    var THREE = window.THREE;
    var o = opts || {};
    var s = o.isChild ? 0.94 : 1.16;
    var g = new THREE.Group();
    addGroundShadow(g, 0.92 * s, 0.92 * s);

    var root = new THREE.Group();
    root.scale.set(s, s, s);
    g.add(root);

    var skin = new THREE.MeshLambertMaterial({ color: 0xfcd5b0 });
    var hair = new THREE.MeshLambertMaterial({ color: o.isChild ? 0xfacc15 : 0x262b36 });
    var coat = new THREE.MeshLambertMaterial({ color: o.coatColor || 0xf97316 });
    var pants = new THREE.MeshLambertMaterial({ color: o.pantsColor || 0x2563eb });
    var shoe = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    var pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), pants);
    pelvis.scale.set(1.05, 0.72, 0.85); pelvis.position.y = 0.84;
    root.add(pelvis);

    var waist = new THREE.Group(); waist.position.y = 0.88; root.add(waist);

    // 둥글둥글 캡슐형 몸통
    var torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), coat);
    torso.scale.set(0.95, 1.25, 0.70); torso.position.y = 0.27; torso.castShadow = true;
    waist.add(torso);

    var headGroup = new THREE.Group(); headGroup.position.set(0, 0.65, 0);
    var head = new THREE.Mesh(new THREE.SphereGeometry(o.isChild ? 0.17 : 0.15, 16, 14), skin);
    head.castShadow = true;
    var cap = new THREE.Mesh(new THREE.SphereGeometry(o.isChild ? 0.178 : 0.158, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hair);
    cap.position.y = 0.014;
    headGroup.add(head, cap);
    if (o.isChild) {
      var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9), hair);
      brim.position.set(0, 0.03, 0.08);
      headGroup.add(brim);
      var bag = new THREE.Mesh(createRoundedRectExtrude(0.32, 0.36, 0.18, 0.06), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
      bag.position.set(0, 0.26, -0.19);
      waist.add(bag);
    }
    waist.add(headGroup);

    function makeRoundedLeg(sideX) {
      var hip = new THREE.Group(); hip.position.set(sideX, 0.83, 0);
      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.070, 0.38, 12), pants); thigh.position.y = -0.19;
      var kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.070, 10, 8), pants); kneeCap.position.y = -0.38;
      hip.add(thigh, kneeCap);

      var knee = new THREE.Group(); knee.position.set(0, -0.38, 0);
      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.38, 12), pants); shin.position.y = -0.19;
      var snk = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), shoe);
      snk.scale.set(0.85, 0.65, 1.55); snk.position.set(0, -0.39, 0.05);
      knee.add(shin, snk);
      hip.add(knee);
      root.add(hip);
      return { hip: hip, knee: knee };
    }

    function makeRoundedArm(sideX) {
      var shoulder = new THREE.Group(); shoulder.position.set(sideX, 0.46, 0);
      var sCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), coat);
      var upper = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.052, 0.26, 10), coat); upper.position.y = -0.13;
      var eCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), coat); eCap.position.y = -0.26;
      shoulder.add(sCap, upper, eCap);

      var elbow = new THREE.Group(); elbow.position.set(0, -0.26, 0);
      var fore = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.044, 0.24, 10), coat); fore.position.y = -0.12;
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skin); hand.position.y = -0.25;
      elbow.add(fore, hand);
      shoulder.add(elbow);
      waist.add(shoulder);
      return { shoulder: shoulder, elbow: elbow, hand: hand };
    }

    var legL = makeRoundedLeg(-0.105);
    var legR = makeRoundedLeg(0.105);
    var armL = makeRoundedArm(-0.24);
    var armR = makeRoundedArm(0.24);

    if (o.holdingPhone) {
      var phone = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      phone.position.set(0, -0.27, 0.08); phone.rotation.x = -0.5;
      var pGlow = makeGlowSprite(gl.textures.glowWhite, 0.42, 0.42); pGlow.position.set(0, -0.27, 0.11);
      armR.elbow.add(phone, pGlow);
    }
    if (o.hasUmbrella) {
      var umb = new THREE.Group();
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.76, 8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })); shaft.position.y = 0.25;
      var canopy = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), new THREE.MeshLambertMaterial({ color: 0x3b82f6, side: THREE.DoubleSide }));
      canopy.position.y = 0.52;
      umb.add(shaft, canopy); umb.position.set(0, -0.22, 0.16); umb.rotation.x = 0.35;
      armR.elbow.add(umb);
    }
    if (o.hasHandcart) {
      var cart = new THREE.Group();
      var tray = new THREE.Mesh(createRoundedRectExtrude(0.84, 0.24, 1.10, 0.06), new THREE.MeshLambertMaterial({ color: 0x64748b })); tray.position.set(0, 0.46, 0.90);
      var cBox = new THREE.Mesh(createRoundedRectExtrude(0.68, 0.48, 0.74, 0.06), new THREE.MeshLambertMaterial({ color: 0xf59e0b })); cBox.position.set(0, 0.80, 0.90);
      var cwGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14); cwGeo.rotateZ(Math.PI / 2);
      var cwL = new THREE.Mesh(cwGeo, new THREE.MeshLambertMaterial({ color: 0x1e293b })); cwL.position.set(-0.46, 0.28, 0.90);
      var cwR = cwL.clone(); cwR.position.x = 0.46;
      cart.add(tray, cBox, cwL, cwR); root.add(cart);
    }
    if (o.hasLuggage) {
      var lug = new THREE.Mesh(createRoundedRectExtrude(0.36, 0.60, 0.24, 0.06), new THREE.MeshLambertMaterial({ color: 0xf43f5e }));
      lug.position.set(0.40, 0.34, 0.22); root.add(lug);
    }

    var rig = { root: root, waist: waist, head: headGroup, legL: legL, legR: legR, armL: armL, armR: armR, poseMode: o.poseMode || 'walk' };
    g.userData.rig = rig;
    applyHumanPose(rig, 0, true);
    return g;
  }

  function applyHumanPose(rig, t, intense) {
    if (!rig) return;
    var mode = rig.poseMode;
    var spd = intense ? 10.5 : 6.2;
    var s = Math.sin(t * spd);

    if (mode === 'child_peek_dart') {
      rig.waist.rotation.x = intense ? 0.48 : 0.38;
      rig.head.rotation.x = -0.26;
      rig.root.position.y = Math.abs(s) * (intense ? 0.11 : 0.04);
      var stride = intense ? s * 0.88 : 0.48 + Math.sin(t * 4.5) * 0.16;
      rig.legL.hip.rotation.x = -stride; rig.legL.knee.rotation.x = stride < 0 ? 1.05 : 0.38;
      rig.legR.hip.rotation.x = stride * 0.85; rig.legR.knee.rotation.x = stride > 0 ? 1.12 : 0.44;
      rig.armL.shoulder.rotation.x = -0.80 - Math.sin(t * 6) * 0.20; rig.armL.elbow.rotation.x = -0.45;
      rig.armR.shoulder.rotation.x = 0.58; rig.armR.elbow.rotation.x = -1.05;
    } else if (mode === 'sprint') {
      rig.waist.rotation.x = 0.44;
      rig.head.rotation.x = -0.18;
      rig.root.position.y = Math.abs(s) * 0.10;
      rig.legL.hip.rotation.x = s * 0.84; rig.legL.knee.rotation.x = Math.max(0.20, -s * 1.15 + 0.38);
      rig.legR.hip.rotation.x = -s * 0.84; rig.legR.knee.rotation.x = Math.max(0.20, s * 1.15 + 0.38);
      rig.armL.shoulder.rotation.x = -s * 0.88; rig.armL.elbow.rotation.x = -1.22;
      rig.armR.shoulder.rotation.x = s * 0.88; rig.armR.elbow.rotation.x = -1.22;
    } else if (mode === 'phone_walk') {
      rig.waist.rotation.x = 0.16;
      rig.head.rotation.x = 0.52;
      rig.legL.hip.rotation.x = s * 0.48 - 0.14; rig.legL.knee.rotation.x = Math.max(0.10, -s * 0.46);
      rig.legR.hip.rotation.x = -s * 0.48 + 0.14; rig.legR.knee.rotation.x = Math.max(0.10, s * 0.46);
      rig.armR.shoulder.rotation.x = -0.66; rig.armR.elbow.rotation.x = -1.08;
      rig.armL.shoulder.rotation.x = s * 0.30; rig.armL.elbow.rotation.x = -0.30;
    } else if (mode === 'hail_wave') {
      rig.waist.rotation.z = -0.12; rig.waist.rotation.x = 0.12;
      rig.armR.shoulder.rotation.x = -2.42;
      rig.armR.shoulder.rotation.z = -0.35 + Math.sin(t * 8.5) * 0.36;
      rig.armR.elbow.rotation.x = -0.22;
    } else if (mode === 'drunk_sway') {
      rig.waist.rotation.z = Math.sin(t * 3.0) * 0.28;
      rig.waist.rotation.x = 0.28 + Math.cos(t * 2.4) * 0.12;
      rig.legL.hip.rotation.x = -0.26; rig.legL.knee.rotation.x = 0.42;
      rig.legR.hip.rotation.x = 0.24; rig.legR.knee.rotation.x = 0.36;
    } else if (mode === 'push_cart') {
      rig.waist.rotation.x = 0.34;
      rig.legL.hip.rotation.x = s * 0.44; rig.legL.knee.rotation.x = 0.28;
      rig.legR.hip.rotation.x = -s * 0.44; rig.legR.knee.rotation.x = 0.28;
      rig.armL.shoulder.rotation.x = -0.74; rig.armL.elbow.rotation.x = -0.42;
      rig.armR.shoulder.rotation.x = -0.74; rig.armR.elbow.rotation.x = -0.42;
    } else {
      rig.waist.rotation.x = 0.24;
      rig.legL.hip.rotation.x = s * 0.58; rig.legL.knee.rotation.x = Math.max(0.14, -s * 0.74);
      rig.legR.hip.rotation.x = -s * 0.58; rig.legR.knee.rotation.x = Math.max(0.14, s * 0.74);
      rig.armL.shoulder.rotation.x = -s * 0.56; rig.armL.elbow.rotation.x = -0.76;
      rig.armR.shoulder.rotation.x = s * 0.56; rig.armR.elbow.rotation.x = -0.76;
    }
  }

  function buildMotorcycle(isKickboard, isBicycle) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var sc = 1.22;
    addGroundShadow(g, 0.90 * sc, 1.85 * sc);
    var inner = new THREE.Group(); inner.scale.set(sc, sc, sc); g.add(inner);

    var mat = new THREE.MeshLambertMaterial({ color: isBicycle ? 0x22c55e : (isKickboard ? 0x0ea5e9 : 0xef4444) });
    var tire = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var r = isKickboard ? 0.17 : (isBicycle ? 0.34 : 0.31);
    var wg = new THREE.TorusGeometry(r, isBicycle ? 0.045 : 0.085, 10, 18); wg.rotateY(Math.PI / 2);
    var wf = new THREE.Mesh(wg, tire); wf.position.set(0, r, -0.58);
    var wr = new THREE.Mesh(wg, tire); wr.position.set(0, r, 0.58);
    inner.add(wf, wr);

    if (isKickboard) {
      var deck = new THREE.Mesh(createRoundedRectExtrude(0.32, 0.08, 1.12, 0.03), mat); deck.position.set(0, 0.18, 0);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8), mat); stem.position.set(0, 0.68, -0.48);
      var bar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.04), mat); bar.position.set(0, 1.18, -0.48);
      inner.add(deck, stem, bar);
    } else if (isBicycle) {
      var frame = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), mat); frame.rotation.x = Math.PI / 2.3; frame.position.set(0, 0.58, 0);
      var bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 8), mat); bStem.position.set(0, 0.82, -0.48);
      inner.add(frame, bStem);
    } else {
      var body = new THREE.Mesh(createRoundedRectExtrude(0.46, 0.56, 1.30, 0.12), mat); body.position.set(0, 0.56, 0);
      var box = new THREE.Mesh(createRoundedRectExtrude(0.52, 0.46, 0.48, 0.08), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); box.position.set(0, 1.00, 0.48);
      var hlGlow = makeGlowSprite(gl.textures.glowWhite, 1.35, 1.35); hlGlow.position.set(0, 0.84, -0.72);
      inner.add(body, box, hlGlow);
    }

    var rider = buildRoundedHuman({ coatColor: isKickboard ? 0x334155 : (isBicycle ? 0x0284c7 : 0x1e293b), pantsColor: 0x1e293b, poseMode: isKickboard ? 'walk' : 'push_cart' });
    rider.scale.set(0.82, 0.82, 0.82); rider.position.set(0, isKickboard ? 0.16 : 0.12, 0.06);
    inner.add(rider);
    return g;
  }

  function buildSlowTractor() {
    var THREE = window.THREE;
    var g = new THREE.Group();
    addGroundShadow(g, 2.3, 4.2);
    var eng = new THREE.Mesh(createRoundedRectExtrude(1.1, 0.85, 1.4, 0.14), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); eng.position.set(0, 0.72, -1.1);
    var trailer = new THREE.Mesh(createRoundedRectExtrude(1.75, 0.65, 2.1, 0.10), new THREE.MeshLambertMaterial({ color: 0x92400e })); trailer.position.set(0, 0.68, 0.85);
    var tri = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 3), new THREE.MeshBasicMaterial({ color: 0xf97316 })); tri.rotation.x = Math.PI / 2; tri.position.set(0, 0.82, 1.94);
    var bigW = new THREE.CylinderGeometry(0.50, 0.50, 0.26, 16); bigW.rotateZ(Math.PI / 2);
    var darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var wl = new THREE.Mesh(bigW, darkMat); wl.position.set(-0.92, 0.50, 0.75);
    var wr = wl.clone(); wr.position.x = 0.92;
    var driver = buildRoundedHuman({ coatColor: 0x475569, poseMode: 'push_cart' }); driver.scale.set(0.84, 0.84, 0.84); driver.position.set(0, 0.55, -0.2);
    g.add(eng, trailer, tri, wl, wr, driver);
    return g;
  }

  function buildPotholePuddle() {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var rim = new THREE.Mesh(new THREE.CylinderGeometry(1.30, 1.40, 0.05, 18), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
    rim.scale.set(1.15, 1, 0.85); rim.position.y = 0.025;
    var water = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.06, 18), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
    water.scale.set(1.15, 1, 0.85); water.position.y = 0.03;
    g.add(rim, water);
    return g;
  }

  function buildDangerousFallingCargo() {
    var THREE = window.THREE;
    var g = new THREE.Group();
    addGroundShadow(g, 2.2, 2.2);
    var box = new THREE.Mesh(createRoundedRectExtrude(1.14, 0.84, 1.14, 0.10), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
    var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 12), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    pipe.rotation.z = 0.35; pipe.position.set(0.25, 0.42, 0);
    var tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.15, 10, 16), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
    tire.position.set(-0.50, 0.15, 0.28);
    g.add(box, pipe, tire);
    return g;
  }

  function buildZebraCrosswalk(zPos) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var stopLine = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.48), wMat);
    stopLine.rotation.x = -Math.PI / 2; stopLine.position.set(0.2, 0.024, zPos + 3.4);
    g.add(stopLine);
    for (var sx = -7.0; sx <= 3.7; sx += 0.95) {
      var bar = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 3.8), wMat);
      bar.rotation.x = -Math.PI / 2; bar.position.set(sx, 0.024, zPos);
      g.add(bar);
    }
    return g;
  }

  function buildTrafficSignalGantry(zPos, isYellow) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var poleMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 6.6, 10), poleMat); post.position.set(4.55, 3.3, zPos);
    var arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.16), poleMat); arm.position.set(1.85, 6.25, zPos);
    var box = new THREE.Mesh(createRoundedRectExtrude(1.45, 0.46, 0.32, 0.08), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
    box.position.set(1.45, 6.25, zPos + 0.16);
    g.add(post, arm, box);
    var lampGlow = makeGlowSprite(isYellow ? gl.textures.glowAmber : gl.textures.glowWhite, 1.35, 1.35);
    lampGlow.position.set(isYellow ? 1.45 : 1.88, 6.25, zPos + 0.38);
    if (!isYellow) lampGlow.material.color.setHex(0x22c55e);
    g.add(lampGlow);
    return g;
  }

  function buildBusStopShelter(zPos) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var frameMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    var glass = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.35, 4.6), new THREE.MeshLambertMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 }));
    glass.position.set(5.65, 1.38, zPos);
    var roof = new THREE.Mesh(createRoundedRectExtrude(1.65, 0.16, 5.0, 0.06), frameMat); roof.position.set(5.15, 2.60, zPos);
    var signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8), frameMat); signPole.position.set(4.55, 1.35, zPos + 2.8);
    var signTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
    signTop.rotation.z = Math.PI / 2; signTop.position.set(4.55, 2.75, zPos + 2.8);
    g.add(glass, roof, signPole, signTop);
    return g;
  }

  /* ------------------------------------------------------------------
   * 4. 좌표 매핑 · 자동 3D 비겹침 검사 · 곡선 접선 궤적
   * ------------------------------------------------------------------ */
  function mapNormToWorldXZ(nx, ny, isMirror, roadType) {
    if (isMirror) {
      if (nx < 0.25) return { x: -1.75, z: 7.2, yaw: 0, mirrorSlot: 'left' };
      if (nx > 0.72 && ny > 0.36) return { x: 3.85, z: 6.4, yaw: 0, mirrorSlot: 'right' };
      if (nx > 0.72 && ny <= 0.36) return { x: 1.95, z: -2.05, yaw: -Math.PI / 2, mirrorSlot: 'under' };
      return { x: 1.85, z: 7.8, yaw: 0, mirrorSlot: 'rear' };
    }

    var depthT = clamp((ny - 0.43) / 0.23, 0, 1);
    var wz = lerp(-21.5, -8.5, depthT);

    var wx;
    if (roadType === 'highway' && nx > 0.68) {
      wx = lerp(5.15, 5.85, clamp((nx - 0.68) / 0.18, 0, 1));
    } else if (nx >= 0.55) {
      wx = lerp(1.85, 4.15, clamp((nx - 0.55) / 0.27, 0, 1.1));
    } else {
      wx = lerp(-4.4, 1.85, clamp((nx - 0.30) / 0.25, -0.15, 1));
    }
    return { x: wx, z: wz, yaw: (wx < -3.2 && roadType !== 'highway') ? Math.PI : 0, mirrorSlot: null };
  }

  function spawnActorByKind(kind, roadType) {
    switch (kind) {
      case 'taxi_brake_ahead':
        return { mesh: buildRoundedVehicle({ color: 0xf97316, isTaxi: true }), cls: 'lead_brake', motionType: 'traffic', isVeh: true };
      case 'stopped_brake_car':
        return { mesh: buildRoundedVehicle({ color: 0xef4444 }), cls: 'stopped_hazard', alwaysBrake: true, hazardBlink: true, motionType: 'road_fixed', isVeh: true };
      case 'tunnel_stopped_car':
        return { mesh: buildRoundedVehicle({ color: 0xfacc15, isSignCar: true }), cls: 'sign_car_fixed', alwaysBrake: true, hazardBlink: true, motionType: 'road_locked', isVeh: true };
      case 'shoulder_car': {
        // 화물 5번: 갓길에 완전히 정차한 고장차 + 뒤쪽 반사 안전삼각대(도로 고정!)
        var scMesh = buildRoundedVehicle({ color: 0x64748b });
        var THREE3 = window.THREE;
        var triG = new THREE3.Group();
        var triOuter = new THREE3.Mesh(new THREE3.ConeGeometry(0.46, 0.72, 3), new THREE3.MeshBasicMaterial({ color: 0xef4444 }));
        triOuter.position.set(0, 0.38, 4.4);
        var triGlow = makeGlowSprite(gl.textures.glowRed, 1.15, 1.15);
        triGlow.position.set(0, 0.42, 4.55);
        triG.add(triOuter, triGlow);
        scMesh.add(triG);
        return { mesh: scMesh, cls: 'shoulder_occluder', hazardBlink: true, motionType: 'road_locked', isVeh: true };
      }
      case 'reversing_car':
        return { mesh: buildRoundedVehicle({ color: 0xf1f5f9, isReversing: true }), cls: 'reversing_car', motionType: 'road_fixed', isVeh: true };
      case 'bus_stopped_ahead':
      case 'bus_front_ped':
        return { mesh: buildRoundedVehicle({ color: 0x2563eb, isBus: true, steerLeft: true, width: 2.30, height: 2.80, length: 7.8 }), cls: 'bus_occluder', hazardBlink: true, frontPed: kind === 'bus_front_ped', motionType: 'road_fixed', isVeh: true };
      case 'yellow_van':
        return { mesh: buildRoundedVehicle({ color: 0xfacc15, isVan: true, width: 1.94, height: 2.00, length: 4.8 }), cls: 'school_van', hazardBlink: true, motionType: 'road_fixed', isVeh: true };
      case 'roundabout_cutin':
        return { mesh: buildRoundedVehicle({ color: 0x38bdf8 }), cls: 'highway_merge', motionType: 'traffic', isVeh: true };
      case 'road_debris': {
        // 화성센터 시가지 상황(1): 갓길 사고차 주변 파편 잔해물 (도로 고정!)
        var THREEd = window.THREE;
        var dg = new THREEd.Group();
        addGroundShadow(dg, 2.2, 1.4);
        var dMat1 = new THREEd.MeshLambertMaterial({ color: 0xe2e8f0 });
        var dMat2 = new THREEd.MeshLambertMaterial({ color: 0x334155 });
        var bumperFrag = new THREEd.Mesh(new THREEd.BoxGeometry(1.15, 0.22, 0.34), dMat1);
        bumperFrag.position.set(-0.3, 0.14, 0.2); bumperFrag.rotation.y = 0.42;
        var wheelFrag = new THREEd.Mesh(new THREEd.CylinderGeometry(0.28, 0.28, 0.16, 14), dMat2);
        wheelFrag.position.set(0.55, 0.10, -0.25);
        var coneFrag = new THREEd.Mesh(new THREEd.ConeGeometry(0.24, 0.65, 10), new THREEd.MeshLambertMaterial({ color: 0xf97316 }));
        coneFrag.position.set(0.12, 0.18, 0.55); coneFrag.rotation.z = 1.25;
        dg.add(bumperFrag, wheelFrag, coneFrag);
        return { mesh: dg, cls: 'prop', motionType: 'road_locked' };
      }
      case 'cargo_truck_ahead':
        return { mesh: buildRoundedVehicle({ isCargoTruck: true, width: 2.12, height: 2.42, length: 5.9 }), cls: 'cargo_truck', motionType: 'traffic', isVeh: true };
      case 'slow_tractor':
        return { mesh: buildSlowTractor(), cls: 'tractor', motionType: 'slow_ahead', isVeh: true };
      case 'falling_cargo':
        return { mesh: buildDangerousFallingCargo(), cls: 'cargo', emitsSparksOnCue: true, motionType: 'traffic' };
      case 'car_oncoming':
        return { mesh: buildRoundedVehicle({ color: 0x475569 }), cls: 'oncoming', motionType: 'oncoming', isVeh: true };
      case 'oncoming_left_turn':
      case 'uturn_car':
        return { mesh: buildRoundedVehicle({ color: 0xef4444 }), cls: 'oncoming_turn', motionType: 'curved_turn', isVeh: true };
      case 'alley_headlight':
      case 'merging_car_right':
        return {
          mesh: buildRoundedVehicle({ color: 0x0ea5e9 }),
          cls: roadType === 'highway' ? 'highway_merge' : 'side_car',
          motionType: roadType === 'highway' ? 'traffic' : 'curved_side',
          isVeh: true
        };
      case 'cutin_sedan':
        return { mesh: buildRoundedVehicle({ color: 0xf43f5e }), cls: 'cutin_car', motionType: 'traffic', isVeh: true };
      case 'door_opening_car':
      case 'open_door_taxi':
        return { mesh: buildRoundedVehicle({ color: 0x64748b, isTaxi: kind === 'open_door_taxi' }), cls: 'door_car', alwaysOpen: kind === 'open_door_taxi', alwaysBrake: true, motionType: 'road_fixed', isVeh: true };
      case 'parked_suv_ped':
      case 'truck_hidden_ped':
        return { mesh: buildRoundedVehicle({ color: 0x64748b, isVan: true, height: 1.86 }), cls: 'occluder_ped', motionType: 'road_fixed', isVeh: true };
      case 'child_from_van':
      case 'child_chasing':
      case 'under_mirror_child':
        return { mesh: buildRoundedHuman({ isChild: true, coatColor: 0xf97316, pantsColor: 0x2563eb, poseMode: 'child_peek_dart' }), cls: 'human', motionType: 'road_fixed' };
      case 'dog_child_dash': {
        // 화성센터 시가지 상황(8): 강아지가 먼저 튀어나오고 어린이가 따라 뛰어나오는 3D 동반 액터!
        var THREEdog = window.THREE;
        var childMesh = buildRoundedHuman({ isChild: true, coatColor: 0xf59e0b, pantsColor: 0x1d4ed8, poseMode: 'child_peek_dart' });
        var dogG = new THREEdog.Group();
        var dogFur = new THREEdog.MeshLambertMaterial({ color: 0xd97706 });
        var dogLight = new THREEdog.MeshLambertMaterial({ color: 0xfef3c7 });
        var dBody = new THREEdog.Mesh(new THREEdog.BoxGeometry(0.32, 0.28, 0.58), dogFur);
        dBody.position.set(0, 0.34, 0);
        var dHead = new THREEdog.Mesh(new THREEdog.SphereGeometry(0.17, 12, 10), dogFur);
        dHead.position.set(0, 0.52, -0.30);
        var dSnout = new THREEdog.Mesh(new THREEdog.SphereGeometry(0.08, 8, 8), dogLight);
        dSnout.position.set(0, 0.48, -0.44);
        var dTail = new THREEdog.Mesh(new THREEdog.CylinderGeometry(0.03, 0.04, 0.26, 8), dogFur);
        dTail.position.set(0, 0.48, 0.32); dTail.rotation.x = -0.55;
        var dCollar = new THREEdog.Mesh(new THREEdog.TorusGeometry(0.12, 0.03, 6, 12), new THREEdog.MeshBasicMaterial({ color: 0xef4444 }));
        dCollar.position.set(0, 0.44, -0.18); dCollar.rotation.x = Math.PI / 2;
        [[-0.10, -0.18], [0.10, -0.18], [-0.10, 0.18], [0.10, 0.18]].forEach(function (lp) {
          var leg = new THREEdog.Mesh(new THREEdog.CylinderGeometry(0.04, 0.04, 0.24, 8), dogFur);
          leg.position.set(lp[0], 0.12, lp[1]); dogG.add(leg);
        });
        dogG.add(dBody, dHead, dSnout, dTail, dCollar);
        dogG.position.set(0, 0, -1.05); // 어린이 1m 앞쪽에서 먼저 뛰어나감!
        childMesh.add(dogG);
        return { mesh: childMesh, cls: 'human', isChildDash: true, motionType: 'road_fixed' };
      }
      case 'cyclist_cross':
        return { mesh: buildMotorcycle(false, true), cls: 'rider', motionType: 'road_fixed' };
      case 'kickboard_dark':
      case 'kickboard_right_cross':
      case 'mirror_kickboard_right':
        return { mesh: buildMotorcycle(true, false), cls: 'rider', motionType: 'road_fixed' };
      case 'mirror_moto_right':
        return { mesh: buildMotorcycle(false, false), cls: 'rider', motionType: 'mirror' };
      case 'mirror_truck_left':
        return { mesh: buildRoundedVehicle({ isCargoTruck: true, width: 2.12, height: 2.42, length: 5.8 }), cls: 'vehicle', motionType: 'mirror', isVeh: true };
      case 'mirror_bus_passenger':
        return { mesh: new window.THREE.Group(), cls: 'bus_interior', motionType: 'mirror' };
      case 'rolling_ball': {
        var THREE = window.THREE;
        var bg = new THREE.Group();
        addGroundShadow(bg, 0.96, 0.96);
        var b = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 22, 16),
          new THREE.MeshLambertMaterial({ map: gl.textures.soccerBall })
        );
        b.position.y = 0.42; // 노면에 정확히 닿아 굴러가는 클래식 축구공!
        bg.add(b); bg.userData.ballMesh = b;
        return { mesh: bg, cls: 'ball', motionType: 'road_fixed' };
      }
      case 'pothole_puddle':
        return { mesh: buildPotholePuddle(), cls: 'prop', motionType: 'road_fixed' };
      case 'road_cones': {
        var THREE2 = window.THREE;
        var cg = new THREE2.Group();
        addGroundShadow(cg, 2.4, 1.6);
        var cm = new THREE2.MeshLambertMaterial({ color: 0xf97316 });
        var wm = new THREE2.MeshBasicMaterial({ color: 0xffffff });
        for (var i = -1; i <= 1; i++) {
          var cn = new THREE2.Mesh(new THREE2.ConeGeometry(0.32, 0.90, 14), cm);
          cn.position.set(i * 0.80, 0.45, i * 0.30);
          var ring = new THREE2.Mesh(new THREE2.CylinderGeometry(0.17, 0.23, 0.17, 14), wm);
          ring.position.set(i * 0.80, 0.53, i * 0.30);
          cg.add(cn, ring);
        }
        return { mesh: cg, cls: 'prop', motionType: 'road_fixed' };
      }
      case 'ped_phone':
        return { mesh: buildRoundedHuman({ coatColor: 0x0ea5e9, holdingPhone: true, poseMode: 'phone_walk' }), cls: 'human', motionType: 'road_fixed' };
      case 'ped_waving':
        return { mesh: buildRoundedHuman({ coatColor: 0xf43f5e, poseMode: 'hail_wave' }), cls: 'human', motionType: 'road_fixed' };
      case 'ped_umbrella':
        return { mesh: buildRoundedHuman({ coatColor: 0xf59e0b, hasUmbrella: true, poseMode: 'walk' }), cls: 'human', motionType: 'road_fixed' };
      case 'handcart_vendor':
        return { mesh: buildRoundedHuman({ coatColor: 0x10b981, hasHandcart: true, poseMode: 'push_cart' }), cls: 'human', motionType: 'road_fixed' };
      case 'luggage_ped':
        return { mesh: buildRoundedHuman({ coatColor: 0x8b5cf6, hasLuggage: true, poseMode: 'walk' }), cls: 'human', motionType: 'road_fixed' };
      case 'drunk_ped':
        return { mesh: buildRoundedHuman({ coatColor: 0xf59e0b, poseMode: 'drunk_sway' }), cls: 'human', motionType: 'road_fixed' };
      case 'jaywalker_left':
      case 'mirror_door_runner':
      case 'shoulder_driver_step':
        return { mesh: buildRoundedHuman({ coatColor: kind === 'jaywalker_left' ? 0x334155 : 0xf97316, poseMode: 'sprint' }), cls: 'human', motionType: 'road_fixed' };
      case 'ped_curb':
      case 'senior_step':
      case 'dark_ped_shoulder':
      case 'under_mirror_worker': {
        var dk = kind === 'dark_ped_shoulder';
        return { mesh: buildRoundedHuman({ coatColor: dk ? 0x334155 : 0xf59e0b, poseMode: kind === 'senior_step' ? 'push_cart' : 'sprint' }), cls: 'human', motionType: 'road_fixed' };
      }
      default:
        return { mesh: buildRoundedVehicle({ color: 0xe2e8f0 }), cls: 'vehicle', motionType: 'traffic', isVeh: true };
    }
  }

  /**
   * 3D 차량 간 바운딩박스 겹침 자동 방지 (버스·화물·택시·일반 전 과정 6~10번 탐색 문항 완벽 분리!)
   */
  function enforceNonOverlap(hotspotActors) {
    var vehs = hotspotActors.filter(function (a) { return !a.isMirror && a.sp && a.sp.isVeh; });
    for (var pass = 0; pass < 3; pass++) {
      for (var i = 0; i < vehs.length; i++) {
        for (var j = i + 1; j < vehs.length; j++) {
          var a = vehs[i], b = vehs[j];
          var hwA = (a.mesh.userData && a.mesh.userData.halfW) || 1.05;
          var hlA = (a.mesh.userData && a.mesh.userData.halfLen) || 2.4;
          var hwB = (b.mesh.userData && b.mesh.userData.halfW) || 1.05;
          var hlB = (b.mesh.userData && b.mesh.userData.halfLen) || 2.4;
          var minX = hwA + hwB + 0.85;
          var minZ = hlA + hlB + 1.40;
          if (Math.abs(a.baseX - b.baseX) < minX && Math.abs(a.baseZ - b.baseZ) < minZ) {
            // 더 멀리 있는 차량을 Z 방향으로 깔끔하게 뒤로 분리!
            if (a.baseZ <= b.baseZ) a.baseZ = b.baseZ - minZ - 0.5;
            else b.baseZ = a.baseZ - minZ - 0.5;
            a.mesh.position.set(a.baseX, 0, a.baseZ);
            b.mesh.position.set(b.baseX, 0, b.baseZ);
          }
        }
      }
    }
  }

  function setupScenarioObjects(question, vehicleId) {
    var key = vehicleId + '__' + question.id;
    if (gl.activeKey === key) return;
    gl.activeKey = key;

    while (gl.dynamicGroup.children.length > 0) gl.dynamicGroup.remove(gl.dynamicGroup.children[0]);
    while (gl.contextGroup.children.length > 0) gl.contextGroup.remove(gl.contextGroup.children[0]);
    gl.actors = [];

    var env = question.env || {};
    var weather = env.weather || 'day';
    var roadType = env.road || 'urban';
    var isNight = weather === 'night' || weather === 'night_rain';
    var isRain = weather === 'rain' || weather === 'night_rain';
    var isTunnel = weather === 'tunnel';

    if (isTunnel) {
      gl.scene.background = gl.textures.skyNight;
      gl.scene.fog.color.setHex(0x1e293b); gl.scene.fog.density = 0.0045;
      gl.hemiLight.intensity = 0.68; gl.sunLight.intensity = 0.35;
    } else if (isNight) {
      gl.scene.background = gl.textures.skyNight;
      gl.scene.fog.color.setHex(0x162238); gl.scene.fog.density = 0.0032;
      gl.hemiLight.intensity = 0.58; gl.sunLight.intensity = 0.32;
    } else if (isRain) {
      gl.scene.background = gl.textures.skyRain;
      gl.scene.fog.color.setHex(0x94a3b8); gl.scene.fog.density = 0.0028;
      gl.hemiLight.intensity = 0.88; gl.sunLight.intensity = 0.55;
    } else {
      gl.scene.background = gl.textures.skyDay;
      gl.scene.fog.color.setHex(0xdbeafe); gl.scene.fog.density = 0.0014;
      gl.hemiLight.intensity = 1.02; gl.sunLight.intensity = 0.92;
    }

    gl.roadMesh.material = roadType === 'highway'
      ? gl.roadMatHighway
      : (roadType === 'school' ? gl.roadMatSchool : gl.roadMatUrban);

    gl.tunnelGroup.visible = isTunnel;
    gl.rainGroup.visible = isRain;
    gl.highwayGroup.visible = (roadType === 'highway') && !isTunnel;
    gl.curbGroup.visible = (roadType !== 'highway') && !isTunnel;
    gl.schoolFence.visible = (roadType === 'school');
    gl.headLightL.intensity = (isNight || isTunnel) ? 2.8 : 0;
    gl.headLightR.intensity = (isNight || isTunnel) ? 2.8 : 0;

    gl.cityBlocks.forEach(function (cb) {
      cb.group.visible = !isTunnel && (roadType !== 'highway');
      var tSet = isNight ? gl.textures.bNight : gl.textures.bDay;
      cb.bMatL.map = tSet[cb.idx % 4];
      cb.bMatR.map = tSet[(cb.idx + 1) % 4];
      cb.bMatL.needsUpdate = true; cb.bMatR.needsUpdate = true;
    });

    var hasYellowSignal = false;
    (question.ambient || []).forEach(function (a) { if (a.kind === 'yellow_signal') hasYellowSignal = true; });

    if (roadType === 'intersection' || roadType === 'school') {
      var cw = buildZebraCrosswalk(-13.8); gl.contextGroup.add(cw);
      gl.actors.push({ role: 'road_prop', mesh: cw, baseX: 0, baseZ: -13.8 });
      var sig = buildTrafficSignalGantry(-15.8, hasYellowSignal); gl.contextGroup.add(sig);
      gl.actors.push({ role: 'road_prop', mesh: sig, baseX: 0, baseZ: -15.8 });
    } else if (roadType === 'bus_stop') {
      var sh = buildBusStopShelter(-14.2); gl.contextGroup.add(sh);
      gl.actors.push({ role: 'road_prop', mesh: sh, baseX: 0, baseZ: -14.2 });
    }

    var egoHex = { bus: 0x2563eb, truck: 0xf8fafc, taxi: 0xf97316, general: 0x334155 };
    gl.egoBody.material.color.setHex(egoHex[vehicleId] || 0x334155);

    function isMirrorStr(s) {
      var k = String(s || '');
      return k.indexOf('mirror_') === 0 || k.indexOf('under_mirror_') === 0;
    }

    // 배경 통행차는 1~5번 동적 반응 문항에서만 배치 (6~10번 탐색 문항에서는 차량 겹침 원천 차단!)
    if (question.type === 'reaction') {
      if (roadType === 'highway') {
        [-5.4, -1.8].forEach(function (lx, idx) {
          var bgH = buildRoundedVehicle({ color: idx === 0 ? 0x334155 : 0xf1f5f9 });
          gl.dynamicGroup.add(bgH);
          gl.actors.push({ role: 'bg_same', mesh: bgH, baseX: lx, baseZ: -38 - idx * 46, relSpeed: idx === 0 ? -4.5 : -2.5 });
        });
      } else {
        [-5.4, -5.4].forEach(function (lx, idx) {
          var bg = buildRoundedVehicle({ color: idx === 0 ? 0x334155 : 0xf8fafc });
          bg.rotation.y = Math.PI;
          gl.dynamicGroup.add(bg);
          gl.actors.push({ role: 'bg', mesh: bg, baseX: lx, baseZ: -38 - idx * 46, speed: 12 + idx * 2 });
        });
      }
    }

    var occluderForCue = null;

    (question.ambient || []).forEach(function (a) {
      if (a.kind === 'crosswalk') {
        var cw2 = buildZebraCrosswalk(-13.5); gl.contextGroup.add(cw2);
        gl.actors.push({ role: 'road_prop', mesh: cw2, baseX: 0, baseZ: -13.5 });
        return;
      }
      if (a.kind === 'bus_shelter' || a.kind === 'yellow_signal' || a.kind === 'mirror_bus_passenger') return;
      var m = isMirrorStr(a.kind);
      var p = mapNormToWorldXZ(a.x, a.y, m, roadType);
      if (a.kind === 'yellow_van') p.x = 3.55;
      if (a.kind === 'shoulder_car') p.x = roadType === 'highway' ? 5.55 : 3.75;
      var sp = spawnActorByKind(a.kind, roadType);
      sp.mesh.position.set(p.x, 0, p.z);
      sp.mesh.rotation.y = p.yaw;
      gl.dynamicGroup.add(sp.mesh);
      var entry = {
        role: 'ambient', kind: a.kind, isMirror: m, mirrorSlot: p.mirrorSlot,
        sp: sp, mesh: sp.mesh, baseX: p.x, baseZ: p.z, baseYaw: p.yaw
      };
      if (a.kind === 'yellow_van' || a.kind === 'shoulder_car') occluderForCue = entry;
      gl.actors.push(entry);
    });

    if (question.type === 'reaction' && question.cueActor) {
      var ca = question.cueActor;
      var mc = isMirrorStr(ca.kind);
      var p1 = mapNormToWorldXZ(ca.preX, ca.preY, mc, roadType);
      var p2 = mapNormToWorldXZ(ca.postX, ca.postY, mc, roadType);
      var cueSp = spawnActorByKind(ca.kind, roadType);
      gl.dynamicGroup.add(cueSp.mesh);
      var shouldCouple = (ca.kind === 'child_from_van' || ca.kind === 'shoulder_driver_step') && occluderForCue;
      gl.actors.push({
        role: 'cue', kind: ca.kind, isMirror: mc, mirrorSlot: p2.mirrorSlot || p1.mirrorSlot,
        sp: cueSp, mesh: cueSp.mesh, preP: p1, postP: p2, burstSec: Number(ca.burstSec || 0.52),
        coupledOccluder: shouldCouple ? occluderForCue : null
      });
    }

    if (question.type === 'hotspot' && Array.isArray(question.hazards)) {
      var hsList = [];
      question.hazards.forEach(function (hz) {
        var mh = hz.zone === 'mirror' || isMirrorStr(hz.actor);
        var ph = mapNormToWorldXZ(hz.x, hz.y, mh, roadType);
        var hSp = spawnActorByKind(hz.actor || 'ped_curb', roadType);

        if (hSp.cls === 'reversing_car') ph.yaw = -0.26;
        else if (hSp.cls === 'highway_merge') { ph.x = 5.45; ph.yaw = 0.22; }
        else if (hSp.cls === 'oncoming_turn') { ph.x = -3.8; ph.yaw = Math.PI * 0.82; }
        else if (hSp.cls === 'side_car') { ph.yaw = ph.x > 1.8 ? 0.55 : -0.55; }
        else if (hSp.cls === 'cutin_car') { ph.x = -1.35; ph.yaw = -0.22; }
        else if ((hSp.cls === 'human' || hSp.cls === 'rider') && !mh) ph.yaw = ph.x > 1.8 ? -Math.PI / 2 : Math.PI / 2;

        if (hSp.alwaysOpen && hSp.mesh.userData.doorPivot) {
          hSp.mesh.userData.doorPivot.visible = true;
          hSp.mesh.userData.doorPivot.rotation.y = 1.05;
        }
        if (hSp.frontPed || hSp.cls === 'occluder_ped') {
          var halfL = (hSp.mesh.userData && hSp.mesh.userData.halfLen) || 2.6;
          var sub = buildRoundedHuman({ coatColor: 0xf97316, poseMode: 'child_peek_dart' });
          sub.position.set(ph.x > 1.5 ? -1.25 : 1.25, 0, -(halfL + 0.85));
          sub.rotation.y = ph.x > 1.5 ? -Math.PI / 2 : Math.PI / 2;
          hSp.mesh.add(sub);
          hSp.mesh.userData.subHuman = sub;
        }
        hSp.mesh.position.set(ph.x, 0, ph.z);
        hSp.mesh.rotation.y = ph.yaw;
        gl.dynamicGroup.add(hSp.mesh);
        var entryHs = {
          role: 'hotspot', hzId: hz.id, kind: hz.actor, isMirror: mh, mirrorSlot: ph.mirrorSlot,
          sp: hSp, mesh: hSp.mesh, baseX: ph.x, baseZ: ph.z, baseYaw: ph.yaw
        };
        gl.actors.push(entryHs);
        hsList.push(entryHs);
      });
      enforceNonOverlap(hsList);
    }
  }

  function spinVehicleWheels(mesh, rad) {
    var wheels = mesh && mesh.userData && mesh.userData.wheels;
    if (!wheels) return;
    for (var i = 0; i < wheels.length; i++) wheels[i].rotation.x = -rad;
  }

  function setVehicleLights(mesh, brakeOn, blinkLeft, blinkRight) {
    if (!mesh || !mesh.userData) return;
    if (mesh.userData.brakeMat) mesh.userData.brakeMat.color.setHex(brakeOn ? 0xff2222 : 0x991b1b);
    if (mesh.userData.brakeGlows) mesh.userData.brakeGlows.forEach(function (g) { g.visible = !!brakeOn; });
    if (mesh.userData.blinkers) {
      var b = mesh.userData.blinkers;
      b.rl.visible = !!blinkLeft; b.fl.visible = !!blinkLeft;
      b.rr.visible = !!blinkRight; b.fr.visible = !!blinkRight;
    }
  }

  function evalBezierPose(p0, p1, p2, t) {
    var u = clamp(t, 0, 1);
    var omt = 1 - u;
    var x = omt * omt * p0.x + 2 * omt * u * p1.x + u * u * p2.x;
    var z = omt * omt * p0.z + 2 * omt * u * p1.z + u * u * p2.z;
    var dx = 2 * omt * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
    var dz = 2 * omt * (p1.z - p0.z) + 2 * u * (p2.z - p1.z);
    return { x: x, z: z, yaw: Math.atan2(-dx, -dz) };
  }

  function updateFxParticles(originX, originZ, showSparks, showCrashDebris, fxTime) {
    gl.sparks.forEach(function (s, idx) {
      if (!showSparks) { s.mesh.visible = false; return; }
      s.mesh.visible = true;
      var cyc = (fxTime * 2.8 + idx * 0.13) % 1;
      var ang = (idx * 2.399) + fxTime;
      var spd = 2.4 + (idx % 5) * 1.0;
      s.mesh.position.set(
        originX + Math.cos(ang) * spd * cyc,
        Math.max(0.06, Math.sin(cyc * Math.PI) * (1.15 + (idx % 3) * 0.5)),
        originZ + Math.sin(ang) * spd * cyc + cyc * 3.2
      );
    });
    gl.debris.forEach(function (db, idx) {
      if (!showCrashDebris) { db.mesh.visible = false; return; }
      db.mesh.visible = true;
      var t = clamp(fxTime, 0, 1.4);
      var vx = Math.cos(idx * 1.7) * (3.2 + (idx % 4) * 1.9);
      var vy = 4.0 + (idx % 5) * 1.1;
      var vz = -1.8 - (idx % 6) * 1.6;
      var py = Math.max(0.06, 0.9 + vy * t - 9.8 * t * t * 0.85);
      db.mesh.position.set(originX + vx * t, py, originZ + vz * t);
      db.mesh.rotation.set(t * 8 + idx, t * 6, t * 9);
    });
  }

  /* ------------------------------------------------------------------
   * 5. 버스 전용 [차내 룸미러 (탑승 승객 · 손잡이 · 중문)] 실감 일러스트 렌더러!
   * ------------------------------------------------------------------ */
  function drawBusInteriorCabinMirror(ctx, rect, question, elapsedSec, hazardActive) {
    if (!rect) return;
    var x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    var qId = (question && question.id) || '';
    var isDoorHazard = qId === 'bus_q3';
    var isStandingHazard = qId === 'bus_q10' || qId === 'bus_q4';

    ctx.save();
    rr(ctx, x, y, w, h, 8);
    ctx.clip();

    // 버스 실내 천장 · 벽면 · 바닥 원근
    var bgG = ctx.createLinearGradient(x, y, x, y + h);
    bgG.addColorStop(0, '#e2e8f0');
    bgG.addColorStop(0.45, '#cbd5e1');
    bgG.addColorStop(1, '#64748b');
    ctx.fillStyle = bgG;
    ctx.fillRect(x, y, w, h);

    // 실내 형광등 2줄
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y); ctx.lineTo(x + w * 0.42, y + h * 0.42);
    ctx.moveTo(x + w * 0.76, y); ctx.lineTo(x + w * 0.58, y + h * 0.42);
    ctx.stroke();

    // 중앙 통로 바닥
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34, y + h); ctx.lineTo(x + w * 0.44, y + h * 0.46);
    ctx.lineTo(x + w * 0.56, y + h * 0.46); ctx.lineTo(x + w * 0.66, y + h);
    ctx.closePath(); ctx.fill();

    // 좌·우 파란 버스 좌석 열 & 착석 승객(둥근 실루엣)
    [0.14, 0.27, 0.73, 0.86].forEach(function (rx, idx) {
      var sx = x + w * rx;
      ctx.fillStyle = '#2563eb';
      rr(ctx, sx - 11, y + h * 0.52, 22, h * 0.44, 5); ctx.fill();
      if (idx === 0 || idx === 3) {
        // 착석 승객 머리·어깨
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.arc(sx, y + h * 0.62, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fcd5b0';
        ctx.beginPath(); ctx.arc(sx, y + h * 0.46, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    });

    // 우측 중문(하차문) 유리 프레임
    ctx.fillStyle = isDoorHazard && hazardActive ? '#fee2e2' : '#bae6fd';
    rr(ctx, x + w * 0.78, y + h * 0.16, w * 0.18, h * 0.68, 4); ctx.fill();
    ctx.strokeStyle = isDoorHazard && hazardActive ? '#dc2626' : '#334155';
    ctx.lineWidth = 2; ctx.stroke();

    // 노란 입석 손잡이 줄
    var sway = Math.sin(elapsedSec * 3.5) * 3;
    [0.34, 0.46, 0.58, 0.68].forEach(function (gx) {
      var hx = x + w * gx;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx, y + 4); ctx.lineTo(hx + sway * 0.6, y + 18); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(hx + sway * 0.6, y + 22, 4, 0, Math.PI * 2); ctx.stroke();
    });

    // 핵심 위험 승객 연출 (버스 과정 현실 고증!)
    if (isDoorHazard) {
      // bus_q3: 중문(우측) 쪽으로 뛰어 내려가며 문에 근접·끼임 위험 승객!
      var px = x + w * (hazardActive ? 0.80 : 0.62 + Math.sin(elapsedSec * 4) * 0.04);
      var py = y + h * 0.56;
      ctx.fillStyle = '#ef4444';
      rr(ctx, px - 8, py - 4, 16, 26, 6); ctx.fill();
      ctx.fillStyle = '#fcd5b0';
      ctx.beginPath(); ctx.arc(px, py - 11, 7, 0, Math.PI * 2); ctx.fill();
      if (hazardActive) {
        ctx.fillStyle = 'rgba(220,38,38,0.92)';
        rr(ctx, x + w * 0.50, y + h - 18, w * 0.46, 15, 4); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '900 9.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('⚠️ 중문 승객 위험!', x + w * 0.73, y + h - 7.5);
      }
    } else if (isStandingHazard) {
      // bus_q10 / bus_q4: 통로 중앙에서 손잡이를 놓치고 비틀거리는 입석 승객!
      var tilt = Math.sin(elapsedSec * 5.2) * 5;
      var cxp = x + w * 0.50 + tilt;
      ctx.fillStyle = '#f97316';
      rr(ctx, cxp - 9, y + h * 0.46, 18, 30, 7); ctx.fill();
      ctx.fillStyle = '#fcd5b0';
      ctx.beginPath(); ctx.arc(cxp + tilt * 0.3, y + h * 0.34, 7.5, 0, Math.PI * 2); ctx.fill();
      // 팔을 벌려 균형 잡으려는 모습
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cxp - 8, y + h * 0.54); ctx.lineTo(cxp - 19, y + h * 0.44);
      ctx.moveTo(cxp + 8, y + h * 0.54); ctx.lineTo(cxp + 19, y + h * 0.44);
      ctx.stroke();
    } else {
      // 일반 버스 주행: 손잡이를 잡고 서 있는 차내 승객
      var cx2 = x + w * 0.50 + sway * 0.4;
      ctx.fillStyle = '#0ea5e9';
      rr(ctx, cx2 - 7, y + h * 0.50, 14, 24, 5); ctx.fill();
      ctx.fillStyle = '#fcd5b0';
      ctx.beginPath(); ctx.arc(cx2, y + h * 0.40, 6, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------
   * 6. 깔끔하고 둥글둥글한 풀-캐빈 운전석 (A필러 · 사이드미러 겹침 ZERO!)
   * ------------------------------------------------------------------ */
  function drawCleanDriverCabin(ctx, vehicleId, question, elapsedSec, mirrors, hazardAlertActive, crashed) {
    var env = (question && question.env) || {};
    var speed = env.speedKmh || 40;
    var sig = env.turnSignal || 'none';
    var blink = Math.floor(elapsedSec * 3.4) % 2 === 0;
    var isLarge = vehicleId === 'bus' || vehicleId === 'truck';

    if (env.weather === 'rain' || env.weather === 'night_rain') {
      var sweep = Math.abs(Math.sin(elapsedSec * 3.2));
      var ang = -Math.PI * 0.92 + sweep * Math.PI * 0.56;
      ctx.save();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.80)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      [255, 565].forEach(function (px) {
        ctx.beginPath(); ctx.moveTo(px, 372);
        ctx.lineTo(px + Math.cos(ang) * 230, 372 + Math.sin(ang) * 230); ctx.stroke();
      });
      ctx.restore();
    }

    if (crashed) drawShatteredWindshield(ctx, W * 0.48, H * 0.38);

    // 1) 상단 루프 헤드라이너
    ctx.fillStyle = '#1e2430';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 18);
    ctx.quadraticCurveTo(W * 0.5, 5, 0, 18); ctx.closePath(); ctx.fill();
    ctx.fillRect(474, 5, 12, 12);

    // 2) 좌·우 슬림 A필러 (사이드미러 x=6..104 / x=856..954 바깥과 절대 겹치지 않도록 x=112..144 안쪽 배치!)
    function drawNonOverlappingPillar(isLeft) {
      ctx.save();
      var g = ctx.createLinearGradient(isLeft ? 80 : W - 80, 0, isLeft ? 150 : W - 150, 360);
      g.addColorStop(0, '#475569'); g.addColorStop(0.5, '#334155'); g.addColorStop(1, '#1e293b');
      ctx.fillStyle = g;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(74, 0); ctx.lineTo(106, 0);
        ctx.quadraticCurveTo(126, 160, 146, 372);
        ctx.lineTo(116, 376);
        ctx.quadraticCurveTo(102, 175, 74, 0);
      } else {
        ctx.moveTo(W - 74, 0); ctx.lineTo(W - 106, 0);
        ctx.quadraticCurveTo(W - 126, 160, W - 146, 372);
        ctx.lineTo(W - 116, 376);
        ctx.quadraticCurveTo(W - 102, 175, W - 74, 0);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawNonOverlappingPillar(true);
    drawNonOverlappingPillar(false);

    // 3) 좌·우 도어 하단 트림
    ['left', 'right'].forEach(function (side) {
      var isL = side === 'left';
      ctx.fillStyle = '#252c38';
      ctx.beginPath();
      if (isL) { ctx.moveTo(0, 344); ctx.lineTo(120, 378); ctx.lineTo(110, H); ctx.lineTo(0, H); }
      else { ctx.moveTo(W, 344); ctx.lineTo(W - 120, 378); ctx.lineTo(W - 110, H); ctx.lineTo(W, H); }
      ctx.closePath(); ctx.fill();
    });

    // 4) 둥글고 깔끔한 대시보드
    var dashTopY = vehicleId === 'truck' ? 364 : 374;
    var dashG = ctx.createLinearGradient(0, dashTopY - 10, 0, H);
    dashG.addColorStop(0, '#334155'); dashG.addColorStop(0.25, '#242c3a'); dashG.addColorStop(1, '#151b26');
    ctx.fillStyle = dashG;
    ctx.beginPath();
    ctx.moveTo(104, 386);
    ctx.lineTo(144, dashTopY);
    ctx.quadraticCurveTo(278, dashTopY - 30, 398, dashTopY - 2);
    ctx.lineTo(816, dashTopY);
    ctx.lineTo(856, 386);
    ctx.lineTo(856, H); ctx.lineTo(104, H);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = hazardAlertActive ? '#ef4444' : 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(116, 422); ctx.lineTo(396, 422);
    ctx.moveTo(564, 422); ctx.lineTo(844, 422);
    ctx.stroke();

    // 5) 깔끔한 계기판 & 둥근 스티어링 휠
    var wheelCx = 278;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wheelCx, 414, 88, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(wheelCx + 88, 446); ctx.lineTo(wheelCx - 88, 446); ctx.closePath(); ctx.fill();

    drawCleanGauge(ctx, wheelCx - 40, 398, 25, speed / 140, String(speed), 'km/h');
    drawCleanGauge(ctx, wheelCx + 40, 398, 25, isLarge ? 0.78 : 0.34, isLarge ? '8.9' : '2.1', isLarge ? 'BAR' : 'RPM');

    ctx.font = '900 14px sans-serif';
    ctx.fillStyle = (sig === 'left' || sig === 'both') && blink ? '#22c55e' : '#334155';
    ctx.fillText('◀', wheelCx - 16, 382);
    ctx.fillStyle = (sig === 'right' || sig === 'both') && blink ? '#22c55e' : '#334155';
    ctx.fillText('▶', wheelCx + 4, 382);

    drawCleanConsole(ctx, vehicleId, speed, hazardAlertActive, crashed);
    drawRoundedWheel(ctx, wheelCx, 446, 86, 16);

    // 6) 외장 사이드미러 베젤 (A필러 바깥쪽 독립 장착!) + 룸미러(버스는 차내 승객!) + 언더미러
    drawSideMirrorBezel(ctx, 'left', mirrors.left, isLarge);
    drawSideMirrorBezel(ctx, 'right', mirrors.right, isLarge);

    if (vehicleId === 'bus') {
      drawBusInteriorCabinMirror(ctx, mirrors.rear, question, elapsedSec, hazardAlertActive);
    }
    var rearLabel = vehicleId === 'bus' ? '차내 룸미러 (승객·중문)' : (vehicleId === 'truck' ? '후방 모니터' : '룸미러');
    drawRearMirrorBezel(ctx, mirrors.rear, rearLabel);
    if (mirrors.under) drawUnderMirrorBezel(ctx, mirrors.under);
  }

  function drawCleanGauge(ctx, cx, cy, r, ratio, valTxt, subTxt) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1220'; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#64748b'; ctx.stroke();
    var ang = Math.PI * 0.75 + clamp(ratio, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r - 5), cy + Math.sin(ang) * (r - 5)); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 10.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(valTxt, cx, cy + 11);
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 7px sans-serif';
    ctx.fillText(subTxt, cx, cy + 18.5);
    ctx.restore();
  }

  function drawCleanConsole(ctx, vehicleId, speed, hazardAlert, crashed) {
    ctx.fillStyle = '#1b2230';
    ctx.beginPath();
    ctx.moveTo(410, 376); ctx.lineTo(550, 376); ctx.lineTo(536, H); ctx.lineTo(424, H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0f172a';
    rr(ctx, 420, 386, 120, 74, 10); ctx.fill();
    ctx.strokeStyle = crashed || hazardAlert ? '#ef4444' : '#475569';
    ctx.lineWidth = 1.8; ctx.stroke();

    ctx.save(); ctx.textAlign = 'center';
    if (crashed) {
      ctx.fillStyle = '#f87171'; ctx.font = '900 13px sans-serif'; ctx.fillText('💥 충돌 발생!', 480, 420);
      ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('제동 거리 부족', 480, 438);
    } else if (vehicleId === 'taxi') {
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('● TAXI 빈차/주행', 480, 405);
      ctx.fillStyle = '#fbbf24'; ctx.font = '900 17px monospace'; ctx.fillText('₩ 4,800', 480, 428);
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 9.5px sans-serif'; ctx.fillText('호출 내비 연동', 480, 446);
    } else if (vehicleId === 'bus') {
      ctx.fillStyle = '#4ade80'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('● 전문 · 중문 감시', 480, 405);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '900 12.5px sans-serif'; ctx.fillText('대형버스 안전운행', 480, 428);
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 9.5px sans-serif'; ctx.fillText('승객전도 주의 · ' + speed + 'km/h', 480, 446);
    } else if (vehicleId === 'truck') {
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('DTG · 적재 운행중', 480, 405);
      ctx.fillStyle = '#f8fafc'; ctx.font = '900 12.5px sans-serif'; ctx.fillText('배기브레이크 대기', 480, 428);
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 9.5px sans-serif'; ctx.fillText('제동거리 주의 · ' + speed + 'km/h', 480, 446);
    } else {
      ctx.strokeStyle = hazardAlert ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(450, 440); ctx.lineTo(466, 408); ctx.moveTo(510, 440); ctx.lineTo(494, 408); ctx.stroke();
      ctx.fillStyle = hazardAlert ? '#ef4444' : '#e2e8f0'; rr(ctx, 471, 396, 18, 22, 4); ctx.fill();
      ctx.font = 'bold 9.5px sans-serif'; ctx.fillStyle = hazardAlert ? '#fca5a5' : '#94a3b8';
      ctx.fillText(hazardAlert ? '⚠️ 전방/측방 주의' : '주행보조 모니터', 480, 452);
    }
    ctx.restore();
  }

  function drawRoundedWheel(ctx, cx, cy, r, rimW) {
    ctx.save();
    ctx.fillStyle = '#27303f';
    ctx.beginPath();
    ctx.moveTo(cx - r + 10, cy - 13); ctx.lineTo(cx + r - 10, cy - 13);
    ctx.lineTo(cx + r - 14, cy + 13); ctx.lineTo(cx + 18, cy + 19);
    ctx.lineTo(cx + 14, cy + r - 10); ctx.lineTo(cx - 14, cy + r - 10);
    ctx.lineTo(cx - 18, cy + 19); ctx.lineTo(cx - r + 14, cy + 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#334155';
    rr(ctx, cx - 32, cy - 16, 64, 42, 12); ctx.fill();
    ctx.strokeStyle = '#181e29'; ctx.lineWidth = rimW;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawSideMirrorBezel(ctx, side, rect, isLarge) {
    if (!rect) return;
    ctx.save();
    // 미러 하단 코너에서 A필러 하단으로만 이어지는 짧은 연결 암 (A필러와 겹침 ZERO!)
    ctx.fillStyle = '#1e2430';
    if (side === 'left') {
      ctx.fillRect(rect.x + rect.w, rect.y + rect.h - 22, 16, 12);
    } else {
      ctx.fillRect(rect.x - 16, rect.y + rect.h - 22, 16, 12);
    }
    ctx.strokeStyle = '#1e2430'; ctx.lineWidth = 7;
    rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, isLarge ? 12 : 18); ctx.stroke();
    if (isLarge) {
      ctx.beginPath(); ctx.moveTo(rect.x, rect.y + rect.h * 0.72); ctx.lineTo(rect.x + rect.w, rect.y + rect.h * 0.72); ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, isLarge ? 10 : 16); ctx.stroke();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    rr(ctx, rect.x + 5, rect.y + 5, 56, 17, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px sans-serif';
    ctx.fillText(side === 'left' ? '좌측 미러' : '우측 미러', rect.x + 11, rect.y + 16.5);
    ctx.restore();
  }

  function drawRearMirrorBezel(ctx, rect, label) {
    if (!rect) return;
    ctx.save();
    ctx.strokeStyle = '#1e2430'; ctx.lineWidth = 7;
    rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12); ctx.stroke();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.stroke();
    ctx.font = 'bold 9.5px sans-serif';
    var lw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    rr(ctx, rect.x + 6, rect.y + 4, lw, 16, 5); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(label, rect.x + 13, rect.y + 15);
    ctx.restore();
  }

  function drawUnderMirrorBezel(ctx, rect) {
    var cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2, r = rect.w / 2;
    ctx.save();
    ctx.strokeStyle = '#1e2430'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(W - 122, cy - 26); ctx.lineTo(cx + r * 0.65, cy - r * 0.5); ctx.stroke();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    rr(ctx, cx - 32, rect.y + rect.h - 19, 64, 16, 5); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 9.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('전방언더미러', cx, rect.y + rect.h - 8);
    ctx.restore();
  }

  function drawDrivingContextHud(ctx, vehicleId, question, elapsedSec) {
    var env = (question && question.env) || {};
    var speed = env.speedKmh || 40;
    var sig = env.turnSignal || 'none';
    var weather = env.weather || 'day';
    var blink = Math.floor(elapsedSec * 3.4) % 2 === 0;
    var weatherIcon = weather === 'rain' ? '🌧️ 빗길 · ' : (weather === 'night' ? '🌙 야간 · ' : (weather === 'night_rain' ? '⛈️ 야간빗길 · ' : (weather === 'tunnel' ? '🚇 터널 · ' : '')));
    var maneuverTxt = (question && question.situation) || ('시속 ' + speed + 'km/h 전방 주행 중');

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
    rr(ctx, 118, 18, 240, 34, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.40)'; ctx.lineWidth = 1.2; ctx.stroke();

    ctx.fillStyle = '#38bdf8'; ctx.font = '900 11.5px sans-serif';
    ctx.fillText('📍 ' + weatherIcon + speed + 'km/h' + (question.type === 'hotspot' ? ' · 위험 탐색' : ' · 주행 중'), 128, 32.5);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(maneuverTxt.slice(0, 22), 128, 46.5);

    if (sig === 'right' || sig === 'left') {
      ctx.fillStyle = blink ? 'rgba(22, 163, 74, 0.92)' : 'rgba(15, 23, 42, 0.78)';
      rr(ctx, 608, 18, 146, 30, 9); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(sig === 'right' ? '우측 깜빡이 ON ▶' : '◀ 좌측 깜빡이 ON', 681, 37);
    }
    ctx.restore();
  }

  function drawBrakeSuccessOverlay(ctx, banner) {
    if (!banner) return;
    ctx.save();
    var bw = 320, bh = 74;
    var bx = (W - bw) / 2, by = 48;
    ctx.fillStyle = 'rgba(22, 163, 74, 0.94)';
    rr(ctx, bx, by, bw, bh, 16); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(banner.title || '즉각 위험 인지', W / 2, by + 32);
    ctx.font = '800 15px sans-serif';
    ctx.fillStyle = '#dcfce7';
    ctx.fillText(banner.sub || '', W / 2, by + 57);
    ctx.restore();
  }

  function drawShatteredWindshield(ctx, ix, iy) {
    ctx.save();
    var rg = ctx.createRadialGradient(ix, iy, 30, W / 2, H / 2, W * 0.65);
    rg.addColorStop(0, 'rgba(255,255,255,0.34)');
    rg.addColorStop(0.35, 'rgba(220,38,38,0.18)');
    rg.addColorStop(1, 'rgba(185,28,28,0.40)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)'; ctx.lineWidth = 1.8;
    for (var i = 0; i < 18; i++) {
      var a = (i / 18) * Math.PI * 2 + (i % 3) * 0.08;
      var len = 115 + (i * 37) % 185;
      ctx.beginPath(); ctx.moveTo(ix, iy);
      ctx.lineTo(ix + Math.cos(a + 0.06) * (len * 0.5), iy + Math.sin(a + 0.06) * (len * 0.5));
      ctx.lineTo(ix + Math.cos(a) * len, iy + Math.sin(a) * len); ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------
   * 7. 공개 렌더링 엔트리포인트
   *    - 6~10번 탐색: 차량 정지 + 위험 상황만 동작!
   *    - 관리자 사고전개 시연(state.simulateAccident) 또는 충돌 시: 실제 주행 전개!
   * ------------------------------------------------------------------ */
  window.SceneEngine = {
    WIDTH: W,
    HEIGHT: H,
    getCabinMirrors: getCabinMirrors,

    renderScene: function (canvas, vehicleId, question, state) {
      if (!canvas || !question) return;
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
      var ctx = canvas.getContext('2d');

      var elapsed = (state && typeof state.elapsedSec === 'number') ? state.elapsedSec : 0;
      var reveal = !!(state && state.reveal);
      var editorMode = !!(state && state.editorMode);
      var isPaused = !!(state && state.paused);
      var braking = !!(state && state.braking);
      var crashed = !!(state && state.crashed);
      var simulateAccident = !!(state && state.simulateAccident);
      var crashTime = (state && typeof state.crashElapsedSec === 'number') ? state.crashElapsedSec : 0;

      ctx.clearRect(0, 0, W, H);

      var cueScreenPt = null;
      var hzScreenPts = {};
      var hazardAlertActive = false;
      var onset = Number(state && state.effectiveOnsetSec ? state.effectiveOnsetSec : (question.onsetSec || 1.65));

      // [v12.1 하이브리드 미디어 엔진] 1순위: 실사 MP4 영상 -> 2순위: 실사 운전석 사진 -> 미설정·오류 시 3D 자동 폴백!
      var videoUrl = (question.media && question.media.videoUrl) || question.videoUrl || '';
      var imageUrl = (question.media && question.media.imageUrl) || question.imageUrl || question.customImageUrl || '';
      var videoDrawn = false;
      var photoDrawn = false;
      var mediaPending = false;
      if (videoUrl && typeof document !== 'undefined') {
        var vRec = getOrCreateVideoMedia(videoUrl, function () {
          try { window.SceneEngine.renderScene(canvas, vehicleId, question, state); } catch (e) {}
        }, true);
        if (vRec && !vRec.failed && vRec.el && (vRec.el.readyState >= 2 || vRec.hasFrame)) {
          var vEl = vRec.el;
          var dur = (isFinite(vEl.duration) && vEl.duration > 0.2) ? vEl.duration : 10;
          var targetT = Math.max(0, Math.min(dur - 0.05, elapsed));
          var wantPlay = !isPaused && !braking && !crashed && !editorMode && !reveal && targetT < dur - 0.12;
          if (wantPlay) {
            if (Math.abs((vEl.currentTime || 0) - targetT) > 0.45) {
              try { vEl.currentTime = targetT; } catch (e) {}
            }
            if (vEl.paused) {
              try { var pp = vEl.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {}
            }
          } else {
            if (!vEl.paused) { try { vEl.pause(); } catch (e) {} }
            if ((isPaused || editorMode || !vRec.hasFrame) && Math.abs((vEl.currentTime || 0) - targetT) > 0.08) {
              try { vEl.currentTime = targetT; } catch (e) {}
            }
          }
          // 16:9 비율 유지 크롭(Cover) 렌더링 + 마지막 프레임 스냅샷 보존(시크 중 검은화면 0%)
          if (vEl.readyState >= 2 && vEl.videoWidth > 0) {
            var vw = vEl.videoWidth || W;
            var vh = vEl.videoHeight || H;
            var sRatio = Math.max(W / vw, H / vh);
            var dw = vw * sRatio;
            var dh = vh * sRatio;
            ctx.drawImage(vEl, (W - dw) / 2, (H - dh) / 2, dw, dh);
            try {
              if (!vRec.lastFrame) {
                vRec.lastFrame = document.createElement('canvas');
                vRec.lastFrame.width = W;
                vRec.lastFrame.height = H;
              }
              var lfCtx = vRec.lastFrame.getContext('2d');
              if (lfCtx) {
                lfCtx.drawImage(vEl, (W - dw) / 2, (H - dh) / 2, dw, dh);
                vRec.hasFrame = true;
              }
            } catch (e) {}
            videoDrawn = true;
          } else if (vRec.hasFrame && vRec.lastFrame) {
            ctx.drawImage(vRec.lastFrame, 0, 0, W, H);
            videoDrawn = true;
          }

          if (videoDrawn) {
            // 실사 영상 모드: JSON 메타데이터 좌표 그대로 투사 (정답 콜아웃·터치 판정 100% 연동)
            if (question.type === 'reaction' && question.cueActor) {
              var actP = elapsed >= onset ? clamp((elapsed - onset) / 0.85, 0, 1) : 0;
              var cxN = lerp(question.cueActor.preX || 0.5, question.cueActor.postX || 0.5, actP);
              var cyN = lerp(question.cueActor.preY || 0.5, question.cueActor.postY || 0.5, actP);
              cueScreenPt = { x: cxN * W, y: cyN * H };
            }
            if (question.type === 'hotspot' && Array.isArray(question.hazards)) {
              question.hazards.forEach(function (hz) {
                hz._screenX = hz.x;
                hz._screenY = hz.y;
                hzScreenPts[hz.id] = { x: hz.x * W, y: hz.y * H };
              });
            }
            if (braking) {
              ctx.save();
              ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
              ctx.fillRect(0, 0, W, H);
              ctx.restore();
            } else if (crashed) {
              ctx.save();
              ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
              ctx.fillRect(0, 0, W, H);
              ctx.restore();
            }
          }
        } else if (vRec && !vRec.failed) {
          mediaPending = true;
          ctx.save();
          ctx.fillStyle = '#090d14';
          ctx.fillRect(0, 0, W, H);
          var ang = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) / 240) % (Math.PI * 2);
          ctx.beginPath();
          ctx.arc(W / 2, H / 2 - 26, 20, ang, ang + Math.PI * 1.45);
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '800 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🎬 실사 운전석 영상 준비 중...', W / 2, H / 2 + 18);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 14px sans-serif';
          ctx.fillText('잠시만 기다려 주세요 (영상 준비 완료 후 타이머가 시작됩니다)', W / 2, H / 2 + 44);
          ctx.restore();
        }
      }

      if (videoDrawn || mediaPending) {
        // 실사 영상 프레임 렌더링 또는 로딩 대기 중 (3D 깜빡임 방지)
      } else if (imageUrl && typeof Image !== 'undefined') {
        var ld = getOrCreateImageMedia(imageUrl, function () {
          try { window.SceneEngine.renderScene(canvas, vehicleId, question, state); } catch (e) {}
        });
        if (ld && !ld._failed && ld.complete && ld.naturalWidth > 0) {
          var iw = ld.naturalWidth || W;
          var ih = ld.naturalHeight || H;
          var iRatio = Math.max(W / iw, H / ih);
          var idw = iw * iRatio;
          var idh = ih * iRatio;
          ctx.drawImage(ld, (W - idw) / 2, (H - idh) / 2, idw, idh);
          photoDrawn = true;

          // 실사 사진 모드: JSON 메타데이터 좌표 그대로 투사 (터치 판정·해설 콜아웃 100% 연동)
          if (question.type === 'reaction' && question.cueActor) {
            var pActP = elapsed >= onset ? clamp((elapsed - onset) / 0.85, 0, 1) : 0;
            cueScreenPt = {
              x: lerp(question.cueActor.preX || 0.5, question.cueActor.postX || 0.5, pActP) * W,
              y: lerp(question.cueActor.preY || 0.5, question.cueActor.postY || 0.5, pActP) * H
            };
          }
          if (question.type === 'hotspot' && Array.isArray(question.hazards)) {
            question.hazards.forEach(function (hz) {
              hz._screenX = hz.x;
              hz._screenY = hz.y;
              hzScreenPts[hz.id] = { x: hz.x * W, y: hz.y * H };
            });
          }
          if (braking) {
            ctx.save();
            ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
          } else if (crashed) {
            ctx.save();
            ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
          }
        } else if (ld && !ld._failed) {
          mediaPending = true;
          ctx.save();
          ctx.fillStyle = '#090d14';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '800 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('📷 실사 운전석 화면 불러오는 중...', W / 2, H / 2);
          ctx.restore();
        }
      }

      if (videoDrawn || photoDrawn || mediaPending) {
        // 실사 영상/사진 렌더링 또는 로딩 중
      } else if (videoUrl || imageUrl) {
        // 실사 미디어가 지정된 문항은 네트워크/캐시 오류 시에도 예전 3D 폴리곤으로 절대 폴백하지 않음!
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('실사 운전석 화면을 불러오지 못했습니다', W / 2, H / 2 - 8);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 15px sans-serif';
        ctx.fillText('네트워크 연결을 확인한 뒤 잠시 후 다시 시도해 주세요', W / 2, H / 2 + 24);
        ctx.restore();
      } else if (initThreeEngine()) {
        var THREE = window.THREE;
        setupScenarioObjects(question, vehicleId);

        var env = question.env || {};
        var speedKmh = env.speedKmh || 45;
        var isHotspot = question.type === 'hotspot';

        // 핵심 변경: 6~10번 탐색(Hotspot)은 기본적으로 내 차·도로 정지(egoMps=0)!
        // 단, 관리자 사고전개 시연(simulateAccident)이나 충돌(crashed)일 때만 주행 이동!
        var hotspotMoving = isHotspot && (simulateAccident || crashed);
        var egoMps = isHotspot
          ? (hotspotMoving ? Math.max(6.5, Math.min(11.0, speedKmh * 0.24)) : 0)
          : Math.max(8.0, Math.min(19.0, speedKmh / 3.5));
        if (braking) egoMps *= 0.14;
        if (crashed) egoMps *= Math.max(0, 1 - crashTime * 2.5);

        var simTime = hotspotMoving ? (crashed ? crashTime : (elapsed % 4.2)) : elapsed;
        var travelDist = simTime * egoMps;

        var roadOffset = posMod(travelDist / 22.5, 1.0);
        gl.textures.roadUrban.offset.y = roadOffset;
        gl.textures.roadHighway.offset.y = roadOffset;
        gl.textures.roadSchool.offset.y = roadOffset;

        gl.cityBlocks.forEach(function (cb) {
          cb.group.position.z = posMod(cb.baseZ + travelDist + 260, 308) - 260;
        });
        if (gl.highwayGroup.visible) {
          gl.hwyPosts.forEach(function (hp) {
            hp.group.position.z = posMod(hp.baseZ + travelDist + 240, 288) - 240;
          });
          gl.hwyPortals.forEach(function (pt) {
            pt.group.position.z = posMod(pt.baseZ + travelDist + 220, 240) - 220;
          });
        }

        if (gl.rainGroup.visible) {
          gl.rainGroup.children.forEach(function (rl, idx) {
            rl.position.y = 6.5 - ((elapsed * 16 + idx * 0.41) % 6.5);
          });
        }

        var camEyeY = vehicleId === 'truck' ? 2.48 : (vehicleId === 'bus' ? 2.22 : 1.32);
        var camEyeX = (vehicleId === 'bus' || vehicleId === 'truck') ? 1.28 : 1.42;
        var lookY = vehicleId === 'truck' ? 1.24 : (vehicleId === 'bus' ? 1.16 : 1.02);
        if (braking) lookY -= 0.22;

        var shakeX = 0, shakeY = 0, camRoll = 0;
        if (crashed) {
          var damp = Math.exp(-crashTime * 4.2);
          shakeX = Math.sin(crashTime * 54) * 0.38 * damp;
          shakeY = Math.cos(crashTime * 44) * 0.28 * damp;
          camRoll = Math.sin(crashTime * 30) * 0.08 * damp;
        }

        gl.mainCam.position.set(camEyeX + shakeX, camEyeY + shakeY, 0);
        gl.mainCam.lookAt(1.85, lookY, -24);
        gl.mainCam.rotation.z = camRoll;
        gl.mainCam.updateMatrixWorld();

        gl.mirrorCamL.position.set(0.65, camEyeY * 0.86, 0.2);
        gl.mirrorCamL.lookAt(-1.75, 0.96, 12);
        gl.mirrorCamR.position.set(3.05, camEyeY * 0.86, 0.2);
        gl.mirrorCamR.lookAt(3.85, 0.96, 12);
        gl.mirrorCamRear.position.set(1.85, camEyeY * 0.94, 0.4);
        gl.mirrorCamRear.lookAt(1.85, 1.04, 16);
        gl.underCam.position.set(2.35, camEyeY * 0.90, -0.35);
        gl.underCam.lookAt(1.95, 0.15, -2.15);

        var mirrors = getCabinMirrors(vehicleId);
        var fxOriginX = 1.85, fxOriginZ = -9, wantSparks = false;
        var hazardBlinkOn = Math.floor(elapsed * 4.0) % 2 === 0;
        var wheelSpinRad = elapsed * (egoMps > 0 ? egoMps * 2.4 : 4.0);
        var simT = clamp((simTime % 3.4) / 3.4, 0, 1);

        // 1패스: 도로 시설물 & 배경 & ambient 갱신
        gl.actors.forEach(function (a) {
          if (a.role === 'road_prop') {
            var propApproach = isHotspot
              ? (hotspotMoving ? lerp(0, 7.5, simT) : 0)
              : Math.min(14.0, (elapsed - onset) * 5.8 + 4.5);
            a.mesh.position.z = a.baseZ + propApproach;
            return;
          }
          if (a.role === 'bg') {
            var bz = posMod(a.baseZ + elapsed * (egoMps + a.speed) + 150, 190) - 150;
            a.mesh.position.set(a.baseX, 0, bz);
            spinVehicleWheels(a.mesh, elapsed * a.speed * 2.5);
            return;
          }
          if (a.role === 'bg_same') {
            var bz2 = posMod(a.baseZ + elapsed * a.relSpeed + 160, 180) - 160;
            a.mesh.position.set(a.baseX, 0, bz2);
            spinVehicleWheels(a.mesh, wheelSpinRad * 1.15);
            return;
          }
          if (a.role === 'ambient') {
            if (a.isMirror) {
              a.mesh.position.set(a.baseX, 0, a.baseZ - Math.sin(elapsed * 1.8) * 0.8);
              spinVehicleWheels(a.mesh, wheelSpinRad);
            } else if (a.sp.cls === 'oncoming') {
              a.mesh.position.set(a.baseX, 0, a.baseZ + elapsed * 9.5);
              spinVehicleWheels(a.mesh, wheelSpinRad * 1.3);
            } else if (a.sp.motionType === 'traffic') {
              a.mesh.position.set(a.baseX + Math.sin(elapsed * 2.0) * 0.06, 0, a.baseZ);
              spinVehicleWheels(a.mesh, wheelSpinRad);
              if (a.mesh.userData.cargoLoad) {
                a.mesh.userData.cargoLoad.rotation.z = Math.sin(elapsed * 9.0) * 0.06;
              }
            } else if (a.sp.cls === 'ball') {
              var vanForBall = gl.actors.find(function (x) { return x.kind === 'yellow_van'; });
              if (vanForBall) {
                var vbHalfL = (vanForBall.mesh.userData && vanForBall.mesh.userData.halfLen) || 2.5;
                var ballRollT = clamp(elapsed / Math.max(onset, 1.0), 0, 1.2);
                a.mesh.position.set(lerp(2.75, 1.05, ballRollT), 0, vanForBall.mesh.position.z - vbHalfL - 0.85);
                if (a.mesh.userData.ballMesh) {
                  a.mesh.userData.ballMesh.position.y = 0.42; // 둥둥 뜨지 않고 바닥에서 자연스럽게 굴러감!
                  a.mesh.userData.ballMesh.rotation.z = elapsed * 6.5;
                  a.mesh.userData.ballMesh.rotation.x = elapsed * 2.5;
                }
              }
            } else if (a.sp.motionType === 'road_locked') {
              // 갓길 완전 정차 고장차: 도로·가드레일과 100% 동일 속도로 접근해 차가 완전히 서 있음이 명확히 느껴짐!
              var zAtOnsetLock = -17.5;
              var zInitLock = zAtOnsetLock - onset * egoMps;
              a.mesh.position.set(a.baseX, 0, Math.min(-4.2, zInitLock + travelDist));
              setVehicleLights(a.mesh, true, hazardBlinkOn, hazardBlinkOn);
            } else {
              var ambApproach = lerp(-7.5, 3.2, clamp(elapsed / Math.max(onset + 1.0, 1.8), 0, 1.15));
              a.mesh.position.set(a.baseX, 0, a.baseZ + ambApproach);
              if (a.sp.hazardBlink) setVehicleLights(a.mesh, !!a.sp.alwaysBrake, hazardBlinkOn, hazardBlinkOn);
              if (a.sp.cls === 'human' && a.mesh.userData.rig) applyHumanPose(a.mesh.userData.rig, elapsed, true);
            }
          }
        });

        // 2패스: cue & hotspot 액터 갱신
        gl.actors.forEach(function (a) {
          if (a.role === 'cue') {
            var active = (elapsed >= onset) || reveal || editorMode || crashed;
            var preRatio = clamp(elapsed / Math.max(0.4, onset), 0, 1);
            hazardAlertActive = active;
            var rawP = (reveal || editorMode) ? 0.90 : clamp((elapsed - onset) / a.burstSec, 0, 1);
            var prog = easeOutCubic(rawP);

            var wx = a.preP.x, wz = a.preP.z;

            if (a.kind === 'mirror_bus_passenger') {
              // 버스 차내 룸미러 승객 위험!
              var rBox = mirrors.rear;
              cueScreenPt = { x: rBox.x + rBox.w / 2, y: rBox.y + rBox.h / 2 };
              return;
            } else if (a.isMirror) {
              wx = a.postP.x;
              if (a.mirrorSlot === 'under') {
                wx = active ? lerp(3.0, 1.95, prog) : lerp(3.6, 3.0, preRatio);
                wz = -2.05;
              } else {
                wz = active ? lerp(6.8, crashed ? 1.8 : 3.6, prog) : lerp(12.2, 6.8, preRatio);
                spinVehicleWheels(a.mesh, wheelSpinRad * 1.3);
              }
            } else if (a.coupledOccluder) {
              // 어린이 통학차량(어린이는 확 튀어나옴) vs 화물 5번 완전정차 갓길 고장차(성인 운전자는 일정한 속도로 걸어 나옴!)
              var occPos = a.coupledOccluder.mesh.position;
              var occHalfL = (a.coupledOccluder.mesh.userData && a.coupledOccluder.mesh.userData.halfLen) || 2.55;
              var occHalfW = (a.coupledOccluder.mesh.userData && a.coupledOccluder.mesh.userData.halfW) || 1.05;
              wz = occPos.z - occHalfL - 0.90;
              var startX = occPos.x - occHalfW + 0.05;
              var isAdultDriver = a.kind === 'shoulder_driver_step';
              var endX = isAdultDriver ? 2.55 : 1.65;
              if (isAdultDriver) {
                // 성인: 정차된 갓길 고장차 앞에서 일정한 걸음 속도로 차로 쪽으로 걸어 나옴
                var steadyT = clamp((elapsed - onset * 0.45) / 1.45, 0, 1);
                wx = lerp(startX + 0.45, endX, steadyT);
              } else {
                // 어린이: 차 앞에서 갑자기 확 뛰어나옴
                wx = active ? lerp(startX, endX, prog) : lerp(startX + 0.55, startX, preRatio);
              }
              if (crashed) { wz = lerp(wz, -2.5, clamp(crashTime * 3, 0, 1)); wx = lerp(wx, 1.85, 0.5); }
            } else if (a.sp.cls === 'sign_car_fixed') {
              wx = 1.85;
              var zInit = -22.0 - onset * egoMps;
              wz = crashed ? lerp(-6.5, -2.5, clamp(crashTime * 3, 0, 1)) : Math.min(braking ? -6.0 : -5.2, zInit + travelDist);
              setVehicleLights(a.mesh, true, hazardBlinkOn, hazardBlinkOn);
              if (a.mesh.userData.arrowSprites) {
                var phIdx = Math.floor(elapsed * 5) % 3;
                a.mesh.userData.arrowSprites.forEach(function (sp, idx) { sp.visible = idx <= phIdx; });
              }
            } else if (a.sp.cls === 'highway_merge') {
              // 화물 2번: 우측 합류차로에서 나란히 전방 주행하다가 부드러운 대각 각도(최대 ~11°)로 자연스럽게 차로 변경 + 제동등 점등!
              var mergeT = active ? easeInOutQuad(clamp((elapsed - onset) / 1.35, 0, 1)) : 0;
              var preGlide = preRatio * 0.35;
              wx = active ? lerp(5.35 - preGlide, 2.00, mergeT) : (5.35 - preGlide);
              wz = active
                ? lerp(-13.8, crashed ? -2.6 : (braking ? -6.2 : -5.4), clamp((elapsed - onset) / 1.55, 0, 1))
                : lerp(-17.5, -13.8, preRatio);
              // 차체 방향: 세로로 꺾이지 않고 자연스러운 합류 각도(sin 곡선 0 -> +0.20rad -> 0) 유지!
              a.mesh.rotation.y = active ? Math.sin(mergeT * Math.PI) * 0.20 : 0.04;
              spinVehicleWheels(a.mesh, wheelSpinRad);
              setVehicleLights(a.mesh, active && mergeT > 0.35, hazardBlinkOn, false);
            } else if (a.sp.cls === 'oncoming_turn') {
              var tp0 = { x: -4.8, z: -24.0 }, tp1 = { x: -3.2, z: -14.0 }, tp2 = { x: 2.2, z: -11.5 };
              var tU = active ? lerp(0.36, 0.95, prog) : lerp(0.0, 0.36, preRatio);
              var tPose = evalBezierPose(tp0, tp1, tp2, tU);
              wx = tPose.x; wz = crashed ? lerp(tPose.z, -2.5, clamp(crashTime * 3, 0, 1)) : tPose.z;
              a.mesh.rotation.y = tPose.yaw;
              spinVehicleWheels(a.mesh, wheelSpinRad);
              setVehicleLights(a.mesh, false, hazardBlinkOn, false);
            } else if (a.sp.motionType === 'traffic') {
              if (a.kind === 'taxi_brake_ahead') {
                var preDrift = preRatio > 0.55 ? easeInOutQuad((preRatio - 0.55) / 0.45) * 0.26 : 0;
                wx = 1.85 + preDrift;
                wz = active
                  ? lerp(-13.2, crashed ? -2.4 : (braking ? -5.6 : -4.6), clamp((elapsed - onset) / 1.35, 0, 1))
                  : lerp(-15.0, -13.2, preRatio);
                spinVehicleWheels(a.mesh, active ? wheelSpinRad * 0.20 : wheelSpinRad);
                setVehicleLights(a.mesh, active, false, (preRatio > 0.50 || active) && hazardBlinkOn);
                if (a.mesh.userData.bodyGroup) a.mesh.userData.bodyGroup.rotation.x = active ? 0.055 : 0;
              } else if (a.kind === 'falling_cargo') {
                wx = active ? lerp(a.preP.x, a.postP.x, prog) : a.preP.x;
                wz = active ? lerp(-13.8, crashed ? -2.3 : -4.6, clamp((elapsed - onset) / 1.25, 0, 1)) : -14.5;
              } else {
                var preCreep = preRatio * 0.42;
                wx = active ? lerp(a.preP.x - preCreep, a.postP.x, prog) : lerp(a.preP.x + 0.35, a.preP.x - preCreep, preRatio);
                wz = active ? lerp(-12.5, crashed ? -2.4 : -5.0, clamp((elapsed - onset) / 1.35, 0, 1)) : lerp(-18.5, -12.5, preRatio);
                spinVehicleWheels(a.mesh, wheelSpinRad * 1.15);
                setVehicleLights(a.mesh, active, a.postP.x < a.preP.x && hazardBlinkOn, a.postP.x > a.preP.x && hazardBlinkOn);
              }
            } else {
              // 일반 성인 보행자는 일정 속도로 자연스럽게 진입, 어린이/강아지(dog_child_dash)는 돌발 진입!
              var isQuickChild = (a.sp.cls === 'human' && (a.kind === 'child_from_van' || a.kind === 'dog_child_dash'));
              if (a.sp.cls === 'human' && !isQuickChild) {
                var adultWalkT = clamp((elapsed - onset * 0.35) / 1.65, 0, 1);
                wx = lerp(a.preP.x, a.postP.x, adultWalkT);
              } else {
                var preCreepX = (a.sp.cls === 'rider') ? lerp(0, (a.postP.x - a.preP.x) * 0.20, preRatio) : 0;
                wx = active ? lerp(a.preP.x + preCreepX, a.postP.x, prog) : (a.preP.x + preCreepX);
              }
              var zAtOnset = Math.min(-9.5, a.postP.z - 2.0);
              var zStart = zAtOnset - 9.0;
              if (!active) wz = lerp(zStart, zAtOnset, preRatio);
              else if (crashed) { wz = lerp(zAtOnset, -2.3, clamp(crashTime * 3.0, 0, 1)); wx = lerp(wx, 1.85, 0.55); }
              else if (braking) wz = Math.min(-5.0, zAtOnset + (elapsed - onset) * 1.8);
              else wz = Math.min(-4.4, lerp(zAtOnset, -4.4, clamp((elapsed - onset) / 1.45, 0, 1)));
            }

            a.mesh.position.set(wx, 0, wz);
            fxOriginX = wx; fxOriginZ = wz;
            if (active && a.sp.emitsSparksOnCue) wantSparks = true;

            if (a.kind === 'falling_cargo') {
              a.mesh.visible = active;
              a.mesh.position.y = active ? Math.max(0.38, (1 - prog) * 1.85 + Math.abs(Math.sin(prog * 9)) * 0.50) : 1.85;
              a.mesh.rotation.set(prog * 4.2, prog * 2.5, prog * 3.1);
            } else if (a.sp.cls === 'door_car') {
              setVehicleLights(a.mesh, true, hazardBlinkOn, false);
              if (a.mesh.userData.doorPivot) {
                a.mesh.userData.doorPivot.visible = preRatio > 0.65 || active;
                a.mesh.userData.doorPivot.rotation.y = active ? (0.18 + prog * 1.05) : (preRatio > 0.65 ? 0.16 : 0);
              }
            } else if (a.sp.cls === 'human') {
              a.mesh.rotation.y = a.postP.x < a.preP.x ? -Math.PI / 2 : (a.mirrorSlot === 'under' ? -Math.PI / 2 : Math.PI / 2);
              var isChildActor = (a.kind === 'child_from_van' || a.kind === 'child_chasing' || a.kind === 'under_mirror_child' || a.kind === 'dog_child_dash');
              applyHumanPose(a.mesh.userData.rig, elapsed, isChildActor ? active : false);
            } else if (a.sp.cls === 'rider') {
              a.mesh.rotation.y = (!a.isMirror && a.postP.x < a.preP.x) ? -Math.PI * 0.36 : 0;
            }

            if (crashed && !a.isMirror) {
              var imp = clamp(crashTime * 2.2, 0, 1);
              a.mesh.rotation.y += imp * 0.80;
              a.mesh.rotation.z = imp * 0.20;
              a.mesh.position.y = Math.sin(imp * Math.PI) * 0.32;
              wantSparks = true;
            } else {
              a.mesh.rotation.z = 0;
            }

            if (a.isMirror) {
              var mBox = mirrors[a.mirrorSlot || 'right'] || mirrors.right;
              cueScreenPt = { x: mBox.x + mBox.w / 2, y: mBox.y + mBox.h / 2 };
            } else {
              var cp = new THREE.Vector3(wx, 1.1, wz).project(gl.mainCam);
              cueScreenPt = { x: (cp.x * 0.5 + 0.5) * W, y: (-cp.y * 0.5 + 0.5) * H };
            }
            return;
          }

          if (a.role === 'hotspot') {
            if (a.kind === 'mirror_bus_passenger') {
              var rb = mirrors.rear;
              hzScreenPts[a.hzId] = { x: rb.x + rb.w / 2, y: rb.y + rb.h / 2 };
              return;
            }

            var hx = a.baseX, hz = a.baseZ;

            if (!hotspotMoving) {
              // [핵심] 6~10번 일반 탐색 모드: 차량은 절대 움직이거나 겹치지 않고 제자리 고정, 위험 요소(사람·자전거·공·깜빡이·문열림)만 살아 움직임!
              a.mesh.rotation.y = a.baseYaw;
              a.mesh.rotation.z = 0;

              if (a.sp.cls === 'human') {
                // 제자리에서 달리기·발 내딛기·손짓·튀어나오기 자세만 생생하게 애니메이션!
                hx = a.baseX + (a.baseX > 1.85 ? -1 : 1) * Math.sin(elapsed * 2.5) * 0.14;
                applyHumanPose(a.mesh.userData.rig, elapsed, true);
              } else if (a.sp.cls === 'rider') {
                hx = a.baseX + (a.isMirror ? 0 : (a.baseX > 1.85 ? -1 : 1) * Math.sin(elapsed * 2.8) * 0.16);
                a.mesh.position.y = Math.abs(Math.sin(elapsed * 5.0)) * 0.04;
              } else if (a.sp.cls === 'ball') {
                hx = a.baseX + Math.sin(elapsed * 2.4) * 0.22;
                if (a.mesh.userData.ballMesh) {
                  a.mesh.userData.ballMesh.position.y = 0.42; // 바닥에 붙어 자연스럽게 굴러가는 축구공!
                  a.mesh.userData.ballMesh.rotation.z = elapsed * 4.5;
                }
              } else if (a.sp.cls === 'door_car') {
                setVehicleLights(a.mesh, true, hazardBlinkOn, false);
                if (a.mesh.userData.doorPivot) {
                  a.mesh.userData.doorPivot.visible = true;
                  a.mesh.userData.doorPivot.rotation.y = 0.72 + Math.sin(elapsed * 3.0) * 0.25;
                }
              } else if (a.sp.cls === 'cutin_car' || a.sp.cls === 'highway_merge' || a.sp.cls === 'oncoming_turn' || a.sp.cls === 'side_car') {
                // 차량은 제자리 고정, 바퀴 살짝 회전 + 방향지시등 점멸로 진입 의도 명확히 표시!
                spinVehicleWheels(a.mesh, elapsed * 3.5);
                var blinkL = (a.sp.cls === 'highway_merge' || a.sp.cls === 'oncoming_turn' || (a.sp.cls === 'side_car' && a.baseX > 1.8));
                setVehicleLights(a.mesh, false, blinkL && hazardBlinkOn, !blinkL && hazardBlinkOn);
              } else if (a.sp.cls === 'stopped_hazard' || a.sp.cls === 'bus_occluder' || a.sp.cls === 'school_van') {
                setVehicleLights(a.mesh, true, hazardBlinkOn, hazardBlinkOn);
                if (a.mesh.userData.subHuman && a.mesh.userData.subHuman.userData.rig) {
                  applyHumanPose(a.mesh.userData.subHuman.userData.rig, elapsed, true);
                  a.mesh.userData.subHuman.position.x = (a.baseX > 1.5 ? -1.25 : 1.25) + (a.baseX > 1.5 ? -1 : 1) * Math.sin(elapsed * 2.8) * 0.18;
                }
              } else if (a.sp.cls === 'occluder_ped') {
                if (a.mesh.userData.subHuman && a.mesh.userData.subHuman.userData.rig) {
                  applyHumanPose(a.mesh.userData.subHuman.userData.rig, elapsed, true);
                  a.mesh.userData.subHuman.position.x = (a.baseX > 1.5 ? -1.25 : 1.25) + (a.baseX > 1.5 ? -1 : 1) * Math.sin(elapsed * 2.8) * 0.18;
                }
              } else if (a.sp.cls === 'reversing_car') {
                setVehicleLights(a.mesh, false, hazardBlinkOn, hazardBlinkOn);
              }
            } else {
              // [관리자 사고 발생 과정 시연 모드] 실제로 차량과 위험 요소가 주행·진입하며 사고가 어떻게 발생하는지 역동적으로 전개!
              var accT = crashed ? clamp(crashTime * 1.6, 0, 1) : simT;
              if (a.isMirror) {
                hz = lerp(a.baseZ + 2.0, 2.2, accT);
                spinVehicleWheels(a.mesh, wheelSpinRad * 1.3);
              } else if (a.sp.cls === 'oncoming_turn') {
                var up = evalBezierPose({ x: -4.2, z: a.baseZ - 2.5 }, { x: -2.4, z: a.baseZ + 1.5 }, { x: 1.6, z: Math.min(-3.8, a.baseZ + 4.5) }, accT);
                hx = up.x; hz = up.z; a.mesh.rotation.y = up.yaw;
                spinVehicleWheels(a.mesh, wheelSpinRad); setVehicleLights(a.mesh, false, hazardBlinkOn, false);
              } else if (a.sp.cls === 'highway_merge') {
                var mp = evalBezierPose({ x: 5.5, z: a.baseZ + 1.0 }, { x: 4.2, z: a.baseZ - 1.5 }, { x: 2.0, z: a.baseZ - 4.0 }, accT);
                hx = mp.x; hz = mp.z; a.mesh.rotation.y = mp.yaw;
                spinVehicleWheels(a.mesh, wheelSpinRad); setVehicleLights(a.mesh, false, hazardBlinkOn, false);
              } else if (a.sp.cls === 'cutin_car') {
                var cp2 = evalBezierPose({ x: -1.4, z: a.baseZ + 1.2 }, { x: 0.2, z: a.baseZ - 0.5 }, { x: 1.85, z: a.baseZ - 2.2 }, accT);
                hx = cp2.x; hz = cp2.z; a.mesh.rotation.y = cp2.yaw;
                spinVehicleWheels(a.mesh, wheelSpinRad); setVehicleLights(a.mesh, false, false, hazardBlinkOn);
              } else if (a.sp.cls === 'human' || a.sp.cls === 'rider') {
                hx = lerp(a.baseX, 1.85, accT * 0.85);
                hz = Math.min(-3.2, a.baseZ + accT * 5.2);
                if (a.sp.cls === 'human') applyHumanPose(a.mesh.userData.rig, elapsed, true);
              } else {
                hz = Math.min(-3.5, a.baseZ + accT * 6.0);
                setVehicleLights(a.mesh, true, hazardBlinkOn, hazardBlinkOn);
              }
              if (crashed && !a.isMirror && a.hzId === 'h1') {
                hx = lerp(hx, 1.85, 0.7); hz = lerp(hz, -2.6, 0.8);
                a.mesh.rotation.y += clamp(crashTime * 1.6, 0, 0.75);
                fxOriginX = hx; fxOriginZ = hz; wantSparks = true;
              }
            }

            a.mesh.position.set(hx, a.sp.cls === 'rider' && !hotspotMoving ? Math.abs(Math.sin(elapsed * 5.0)) * 0.04 : 0, hz);

            if (a.isMirror) {
              var hm = mirrors[a.mirrorSlot || 'right'] || mirrors.right;
              hzScreenPts[a.hzId] = { x: hm.x + hm.w / 2, y: hm.y + hm.h / 2 };
            } else {
              var targetLocalPos = new THREE.Vector3(a.mesh.position.x, 1.05, a.mesh.position.z);
              if (a.mesh.userData && a.mesh.userData.subHuman) {
                a.mesh.userData.subHuman.getWorldPosition(targetLocalPos);
                targetLocalPos.y += 1.0;
              }
              var hp = targetLocalPos.project(gl.mainCam);
              hzScreenPts[a.hzId] = { x: (hp.x * 0.5 + 0.5) * W, y: (-hp.y * 0.5 + 0.5) * H };
            }
          }
        });

        updateFxParticles(fxOriginX, fxOriginZ, wantSparks, crashed, crashed ? crashTime : elapsed);

        if (question.type === 'hotspot' && Array.isArray(question.hazards)) {
          question.hazards.forEach(function (hz) {
            var pt = hzScreenPts[hz.id];
            if (pt) {
              hz._screenX = clamp(pt.x / W, 0.04, 0.96);
              hz._screenY = clamp(pt.y / H, 0.06, 0.92);
            }
          });
        }

        // 메인 3D 전방 렌더링
        var rdr = gl.renderer;
        rdr.setViewport(0, 0, W, H);
        rdr.setScissorTest(false);
        rdr.clear();
        gl.egoBody.visible = false;
        rdr.render(gl.scene, gl.mainCam);

        // 미러 3D 렌더링 (버스 상단 룸미러는 외부 도로 대신 차내 승객 일러스트로 그리므로 제외!)
        gl.egoBody.visible = true;
        rdr.setScissorTest(true);
        function renderMirrorCam(rect, cam) {
          if (!rect) return;
          var vy = H - rect.y - rect.h;
          cam.aspect = rect.w / rect.h;
          cam.updateProjectionMatrix();
          rdr.setViewport(rect.x, vy, rect.w, rect.h);
          rdr.setScissor(rect.x, vy, rect.w, rect.h);
          rdr.clearDepth();
          rdr.render(gl.scene, cam);
        }
        renderMirrorCam(mirrors.left, gl.mirrorCamL);
        renderMirrorCam(mirrors.right, gl.mirrorCamR);
        if (vehicleId !== 'bus') renderMirrorCam(mirrors.rear, gl.mirrorCamRear);
        if (mirrors.under) renderMirrorCam(mirrors.under, gl.underCam);
        rdr.setScissorTest(false);

        ctx.drawImage(gl.glCanvas, 0, 0, W, H);
        drawCleanDriverCabin(ctx, vehicleId, question, elapsed, mirrors, hazardAlertActive, crashed);
        if (!crashed) drawDrivingContextHud(ctx, vehicleId, question, elapsed);
      } else {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('3D 주행 시뮬레이터를 불러오는 중입니다...', W / 2, H / 2); ctx.textAlign = 'left';
        if (!waitTimer) {
          waitTimer = setTimeout(function () {
            waitTimer = null;
            window.SceneEngine.renderScene(canvas, vehicleId, question, state);
          }, 180);
        }
      }

      // 제동 성공 시: 연기·효과음 없이 깔끔한 [✅ 제동 성공! + 반응시간] 배지 표시!
      if (state && state.brakeSuccessBanner) {
        drawBrakeSuccessOverlay(ctx, state.brakeSuccessBanner);
      }

      // 정답 해설 콜아웃
      if (reveal || editorMode) {
        if (question.type === 'reaction' && question.cueActor) {
          var rc = cueScreenPt || { x: W * 0.5, y: H * 0.48 };
          var shortCue = (question.cueActor.label || '핵심 위험요인').slice(0, 38);
          drawKytdCallout(ctx, rc.x, rc.y, 50, '#ef4444', '핵심위험: ' + shortCue);
        }
        if (question.type === 'hotspot' && Array.isArray(question.hazards)) {
          var hitIds = (state && state.hitIds) || {};
          var letters = ['A', 'B', 'C', 'D', 'E'];
          var showFullFactor = !!(state && state.briefFactorOverlay);
          question.hazards.forEach(function (hz, idx) {
            var hc = hzScreenPts[hz.id] || { x: hz.x * W, y: hz.y * H };
            var matched = !!hitIds[hz.id];
            var col = editorMode ? '#f59e0b' : (showFullFactor ? '#2563eb' : (matched ? '#16a34a' : '#dc2626'));
            var tag = showFullFactor
              ? ('위험 ' + (letters[idx] || (idx + 1)) + ': ' + (hz.label || '').slice(0, 36))
              : ('위험 ' + (letters[idx] || (idx + 1)) + (editorMode ? '' : (matched ? ' (인지✓)' : ' (놓침!)')));
            drawKytdCallout(ctx, hc.x, hc.y, 48, col, tag);
          });
        }
      }

      // 관리자 프로젝터 [📖 1~3단계 해설 펼치기] 연동: 대시보드 영역에 각 위험 요인 HUD 카드 오버레이 (시야·미러 0% 가림!)
      if (state && state.briefFactorOverlay) {
        drawBriefingFactorOverlay(ctx, question);
      }

      if (state && state.practiceGuideSpot) {
        var pg = state.practiceGuideSpot;
        var gx = (pg.useCue && cueScreenPt) ? cueScreenPt.x : (pg.hzId && hzScreenPts[pg.hzId] ? hzScreenPts[pg.hzId].x : pg.x * W);
        var gy = (pg.useCue && cueScreenPt) ? cueScreenPt.y : (pg.hzId && hzScreenPts[pg.hzId] ? hzScreenPts[pg.hzId].y : pg.y * H);
        var pulseR = 46 + Math.sin(elapsed * 7) * 7;
        ctx.save();
        ctx.beginPath(); ctx.arc(gx, gy, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)'; ctx.fill();
        if (pg.label) {
          ctx.font = '900 13px sans-serif';
          var pw = ctx.measureText(pg.label).width + 20;
          var px = clamp(gx - pw / 2, 8, W - pw - 8);
          var py = gy - pulseR - 32 > 8 ? gy - pulseR - 32 : gy + pulseR + 8;
          ctx.fillStyle = '#0f172a'; rr(ctx, px, py, pw, 25, 10); ctx.fill();
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#fef08a'; ctx.fillText(pg.label, px + 10, py + 17);
        }
        ctx.restore();
      }

      if (state && Array.isArray(state.clicks)) {
        state.clicks.forEach(function (c, i) {
          var cx2 = c.x * W, cy2 = c.y * H;
          ctx.save();
          ctx.beginPath(); ctx.arc(cx2, cy2, 20, 0, Math.PI * 2);
          ctx.fillStyle = reveal
            ? (c.matchedHazardId ? 'rgba(22, 163, 74, 0.94)' : 'rgba(220, 38, 38, 0.94)')
            : 'rgba(37, 99, 235, 0.94)';
          ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.font = '900 15px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1), cx2, cy2 + 1);
          ctx.restore();
        });
      }
    },
    preloadVideo: function (url, immediate) {
      return url ? getOrCreateVideoMedia(url, null, !!immediate) : null;
    },
    isVideoReady: function (url) {
      var r = url && videoMediaCache[url];
      return !!(r && !r.failed && r.el && r.el.readyState >= 2);
    },
    isVideoFailed: function (url) {
      var r = url && videoMediaCache[url];
      return !!(r && r.failed);
    },
    getVideoTime: function (url) {
      var r = url && videoMediaCache[url];
      if (!r || r.failed || !r.el || r.el.readyState < 2 || r.el.paused) return null;
      return isFinite(r.el.currentTime) ? r.el.currentTime : null;
    },
    resetVideoToStart: function (url) {
      if (!url) return null;
      var r = getOrCreateVideoMedia(url, null, true);
      if (r && r.el) {
        r.hasFrame = false;
        try {
          if (!r.el.paused) r.el.pause();
          if (r.el.readyState >= 1 && r.el.currentTime > 0.04) {
            r.el.currentTime = 0;
          }
        } catch (e) {}
      }
      return r;
    },
    preloadImage: function (url) {
      return url ? getOrCreateImageMedia(url) : null;
    },
    isImageReady: function (url) {
      var im = url && customImgCache[url];
      return !!(im && !im._failed && im.complete && im.naturalWidth > 0);
    },
    isImageFailed: function (url) {
      var im = url && customImgCache[url];
      return !!(im && im._failed);
    },
    preloadMediaBatch: function (items, prioritize) {
      if (!Array.isArray(items) || !items.length) return;
      var seen = {};
      var cleaned = [];
      items.forEach(function (it) {
        if (!it || !it.url || seen[it.url]) return;
        seen[it.url] = true;
        cleaned.push({ type: it.type === 'video' ? 'video' : 'image', url: it.url });
      });
      if (!cleaned.length) return;

      if (prioritize) {
        // 긴급 다음 문항은 비디오 페치 큐 및 배치 대기열 최상단으로 승격
        var urgentUrls = {};
        cleaned.forEach(function (it) { urgentUrls[it.url] = true; });
        var urgentJobs = [];
        var restJobs = [];
        videoFetchQueue.forEach(function (job) {
          if (job && urgentUrls[job.url]) urgentJobs.push(job);
          else restJobs.push(job);
        });
        videoFetchQueue = urgentJobs.concat(restJobs);
        mediaBatchQueue = cleaned.concat(mediaBatchQueue.filter(function (q) { return !urgentUrls[q.url]; }));
        pumpVideoFetchQueue();
      } else {
        var queuedMap = {};
        mediaBatchQueue.forEach(function (q) { queuedMap[q.url] = true; });
        cleaned.forEach(function (it) {
          if (!queuedMap[it.url]) {
            mediaBatchQueue.push(it);
            queuedMap[it.url] = true;
          }
        });
      }

      // 첫 2건만 즉시 시작하고 나머지는 교실 Wi-Fi 스파이크 분산을 위해 시차 스케줄링
      dispatchMediaBatchSlots(prioritize ? 2 : 2);
    },
    prioritizeMediaUrls: function (items) {
      this.preloadMediaBatch(items, true);
    }
  };

  function getOrCreateImageMedia(url, onLoadCb) {
    if (!url || typeof Image === 'undefined') return null;
    if (customImgCache[url]) {
      var existing = customImgCache[url];
      if (existing._failed && onLoadCb && (Date.now() - (existing._failedAt || 0) > 2000)) {
        delete customImgCache[url];
      } else {
        if (onLoadCb && !existing.complete && !existing._failed) {
          existing.addEventListener('load', onLoadCb, { once: true });
        }
        return existing;
      }
    }
    var im = new Image();
    im._failed = false;
    im._retries = 0;
    im._failedAt = 0;
    if (onLoadCb) im.addEventListener('load', onLoadCb, { once: true });
    im.onerror = function () {
      if (im._retries < 2) {
        im._retries++;
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        setTimeout(function () {
          if (!im.complete || !im.naturalWidth) {
            im.src = url + sep + '_r=' + im._retries + '_' + Date.now();
          }
        }, 450 * im._retries);
        return;
      }
      im._failed = true;
      im._failedAt = Date.now();
    };
    im.src = url;
    customImgCache[url] = im;
    return im;
  }

  var videoMediaCache = {};
  var videoFetchQueue = [];
  var activeVideoFetches = 0;
  var MAX_VIDEO_FETCH_CONCURRENCY = 2;
  var mediaBatchQueue = [];
  var mediaBatchTimer = null;

  function dispatchMediaBatchSlots(maxImmediate) {
    var count = 0;
    while (count < (maxImmediate || 2) && mediaBatchQueue.length > 0) {
      var it = mediaBatchQueue.shift();
      if (!it || !it.url) continue;
      if (it.type === 'video') {
        if (videoMediaCache[it.url]) continue;
        getOrCreateVideoMedia(it.url, null, false);
        count++;
      } else {
        if (customImgCache[it.url]) continue;
        getOrCreateImageMedia(it.url);
        count++;
      }
    }
    if (mediaBatchQueue.length > 0 && !mediaBatchTimer) {
      var jitterDelay = 200 + Math.floor(Math.random() * 250);
      mediaBatchTimer = setTimeout(function () {
        mediaBatchTimer = null;
        dispatchMediaBatchSlots(2);
      }, jitterDelay);
    }
  }

  function isHttpOrigin() {
    return typeof window !== 'undefined' && window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  }

  function pumpVideoFetchQueue() {
    if (typeof fetch !== 'function' || typeof URL === 'undefined' || !URL.createObjectURL) return;
    while (activeVideoFetches < MAX_VIDEO_FETCH_CONCURRENCY && videoFetchQueue.length > 0) {
      var job = videoFetchQueue.shift();
      if (!job || !job.rec || job.rec.blobUrl || job.rec.failed || job.rec.ready) continue;
      (function (rec, url) {
        activeVideoFetches++;
        fetch(url, { cache: 'force-cache' })
          .then(function (resp) {
            if (!resp || !resp.ok) throw new Error('HTTP ' + (resp && resp.status));
            return resp.blob();
          })
          .then(function (blob) {
            rec.blobUrl = URL.createObjectURL(blob);
            // 아직 재생 시작 전이라면 메모리 Blob URL로 교체하여 0ms 즉시 디코딩!
            if (!rec.failed && !rec.ready && rec.el && (!rec.el.currentTime || rec.el.paused)) {
              rec.el.src = rec.blobUrl;
              try { rec.el.load(); } catch (e) {}
            }
          })
          .catch(function () {
            // Blob 프리페치 실패 시 일반 스트리밍 src로 자동 폴백
            if (!rec.failed && rec.el && !rec.el.getAttribute('src')) {
              rec.el.src = url;
              try { rec.el.load(); } catch (e) {}
            }
          })
          .then(function () {
            activeVideoFetches--;
            pumpVideoFetchQueue();
          });
      })(job.rec, job.url);
    }
  }

  function getOrCreateVideoMedia(url, onReadyCb, immediate) {
    if (!url || typeof document === 'undefined') return null;
    if (videoMediaCache[url]) {
      var existing = videoMediaCache[url];
      if (onReadyCb && !existing.ready) {
        existing.onReadyCbs.push(onReadyCb);
      }
      // 백그라운드 프리페치 대기 중이던 영상을 지금 당장 재생해야 한다면 즉시 faststart 스트리밍 시작!
      if (immediate && !existing.failed && existing.el && !existing.el.getAttribute('src')) {
        existing.el.src = existing.blobUrl || url;
        try { existing.el.load(); } catch (e) {}
      }
      return existing;
    }
    var v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.preload = 'auto';
    // file:/// 로컬 실행 시 crossOrigin='anonymous'를 넣으면 브라우저 CORS 차단으로 실패하므로 외부 http(s) URL에만 적용!
    var isExternalHttp = /^https?:\/\//i.test(url) && isHttpOrigin();
    if (isExternalHttp) {
      v.crossOrigin = 'anonymous';
    }
    var rec = {
      el: v,
      failed: false,
      failedAt: 0,
      retries: 0,
      ready: false,
      hasFrame: false,
      lastFrame: null,
      blobUrl: null,
      onReadyCbs: onReadyCb ? [onReadyCb] : []
    };
    function fireReady() {
      if (v.readyState >= 2) {
        rec.ready = true;
        var cbs = rec.onReadyCbs.slice();
        rec.onReadyCbs = [];
        cbs.forEach(function (fn) { try { fn(); } catch (e) {} });
      }
    }
    v.addEventListener('loadeddata', fireReady);
    v.addEventListener('canplay', fireReady);
    v.addEventListener('seeked', fireReady);
    v.addEventListener('error', function () {
      // Blob URL에서 간혹 오류 시 원본 URL로 1회 폴백
      if (rec.blobUrl && v.src === rec.blobUrl) {
        rec.blobUrl = null;
        v.src = url;
        try { v.load(); } catch (e) {}
        return;
      }
      if (rec.retries < 2) {
        rec.retries++;
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        setTimeout(function () {
          if (!rec.ready) {
            v.src = url + sep + '_r=' + rec.retries + '_' + Date.now();
            try { v.load(); } catch (e) {}
          }
        }, 450 * rec.retries);
        return;
      }
      rec.failed = true;
      rec.failedAt = Date.now();
    });
    videoMediaCache[url] = rec;

    // 모바일(iOS Safari/Android Chrome)은 백그라운드 <video preload="auto">를 무시하므로
    // HTTP(S) 환경에서는 fetch()->Blob으로 실제 메모리 선제 다운로드를 강제 수행!
    if (isHttpOrigin() && !immediate && typeof fetch === 'function') {
      videoFetchQueue.push({ rec: rec, url: url });
      pumpVideoFetchQueue();
    } else {
      v.src = url;
      try { v.load(); } catch (e) {}
      if (isHttpOrigin() && typeof fetch === 'function') {
        videoFetchQueue.unshift({ rec: rec, url: url });
        pumpVideoFetchQueue();
      }
    }
    return rec;
  }

  function drawBriefingFactorOverlay(ctx, question) {
    if (!question) return;
    var tags = Array.isArray(question.factorTags) && question.factorTags.length
      ? question.factorTags
      : (question.type === 'reaction'
        ? [(question.cueActor && question.cueActor.label) || question.title]
        : (question.hazards || []).map(function (h) { return h.label; }));

    var boxW = 736;
    var boxH = 128;
    var bx = (W - boxW) / 2;
    var by = H - boxH - 10;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    rr(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // 상단 헤더 바 (핵심 위험 요인 + 화성센터 시가지 연계 배지)
    ctx.fillStyle = '#f59e0b';
    rr(ctx, bx + 12, by + 10, 148, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📌 핵심 위험 요인', bx + 22, by + 22);

    if (question.pptRef) {
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 13px sans-serif';
      ctx.fillText('· ' + String(question.pptRef).slice(0, 44), bx + 168, by + 22);
    }

    // 위험 요인 항목 1~2개 (크고 선명하게 빔프로젝터 가독성 극대화)
    var nums = ['①', '②', '③'];
    tags.slice(0, 2).forEach(function (t, i) {
      var ty = by + 54 + i * 25;
      ctx.fillStyle = i === 0 ? '#fca5a5' : '#93c5fd';
      ctx.font = '900 15px sans-serif';
      ctx.fillText((nums[i] || '•') + ' ' + String(t).slice(0, 46), bx + 16, ty);
    });

    // 하단 전조 단서 1줄 요약
    var preLine = question.precursor || question.explanation || '';
    if (preLine) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 13px sans-serif';
      ctx.fillText('👀 전조: ' + String(preLine).slice(0, 56) + (preLine.length > 56 ? '…' : ''), bx + 16, by + 108);
    }
    ctx.restore();
  }

  function drawKytdCallout(ctx, x, y, r, color, label) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.setLineDash([8, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = color + '26'; ctx.fill();

    ctx.font = '900 13px sans-serif';
    var tw = ctx.measureText(label).width + 20;
    if (tw > W - 20) {
      ctx.font = '900 11.5px sans-serif';
      tw = ctx.measureText(label).width + 18;
    }
    var lx = clamp(x - tw / 2, 6, W - tw - 6);
    var ly = y - r - 30 > 6 ? y - r - 30 : y + r + 8;
    ctx.fillStyle = color;
    rr(ctx, lx, ly, tw, 25, 11); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, lx + 10, ly + 17);
    ctx.restore();
  }
})();
