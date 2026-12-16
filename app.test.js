'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function createBrowserSandbox() {
  const storageMap = new Map();
  const makeStorage = () => ({
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear()
  });
  const noop = () => {};
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    location: { protocol: 'http:', href: 'http://localhost:3000/index.html', search: '' },
    navigator: { userAgent: 'node-test' },
    document: {
      addEventListener: noop,
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, setAttribute: noop, appendChild: noop })
    },
    addEventListener: noop,
    removeEventListener: noop
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  return sandbox;
}

function loadScriptInSandbox(sandbox, relPath) {
  const abs = path.join(__dirname, relPath);
  const code = fs.readFileSync(abs, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: relPath });
}

test('questions.json and assets/default-questions.js are 100% synced and structurally valid', () => {
  const jsonBank = JSON.parse(fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8'));
  const sb = createBrowserSandbox();
  loadScriptInSandbox(sb, 'assets/default-questions.js');
  const jsBank = JSON.parse(JSON.stringify(sb.window.DEFAULT_QUESTION_BANK));

  assert.deepEqual(jsBank, jsonBank, 'default-questions.js must match questions.json exactly');

  const vehicles = ['bus', 'truck', 'taxi', 'general'];
  for (const vid of vehicles) {
    assert.equal(jsonBank.vehicles[vid].length, 10, `${vid} should have 10 questions`);
    assert.equal(jsonBank.examples[vid].length, 2, `${vid} should have 2 examples`);

    for (const ex of jsonBank.examples[vid]) {
      const rel = ex.media && (ex.media.videoUrl || ex.media.imageUrl);
      assert.ok(rel, `example ${ex.id} must have media`);
      const fullPath = path.join(__dirname, rel.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(fullPath), `missing media file: ${rel}`);
    }

    for (const q of jsonBank.vehicles[vid]) {
      const rel = q.media && (q.media.videoUrl || q.media.imageUrl);
      assert.ok(rel, `${q.id} must have Form A media`);
      assert.ok(fs.existsSync(path.join(__dirname, rel.replace(/^\.\//, ''))), `missing Form A media: ${rel}`);

      const pv = q.postVariant;
      assert.ok(pv, `${q.id} must have postVariant`);
      const postRel = pv.media && (pv.media.videoUrl || pv.media.imageUrl);
      assert.ok(postRel, `${q.id} must have Form B media`);
      assert.ok(fs.existsSync(path.join(__dirname, postRel.replace(/^\.\//, ''))), `missing Form B media: ${postRel}`);

      if (pv.title && pv.title !== q.title) {
        assert.notEqual(pv.explanation, q.explanation, `${q.id} postVariant.explanation must not be copy-pasted from Form A`);
      }

      if (q.type === 'reaction') {
        assert.ok(q.durationSec >= q.onsetSec + 2.0, `${q.id} Form A scoring window should be >= 2.0s`);
        assert.ok(pv.durationSec >= pv.onsetSec + 2.0, `${q.id} Form B scoring window should be >= 2.0s`);
      }

      if (q.type === 'hotspot') {
        const checkHotspots = (list, label) => {
          assert.ok(Array.isArray(list) && list.length >= 2, `${label} must have >= 2 hotspots`);
          for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
              const a = list[i];
              const b = list[j];
              const d = Math.hypot(a.x - b.x, (a.y - b.y) * (9 / 16));
              assert.ok(d >= 0.085, `${label} hotspots ${a.id} and ${b.id} overlap too closely (d=${d.toFixed(3)})`);
            }
          }
        };
        checkHotspots(q.hazards, `${q.id} Form A`);
        checkHotspots(pv.hazards, `${q.id} Form B`);
      }
    }
  }
});

test('config.js & static assets satisfy security and cleanliness invariants', () => {
  const sb = createBrowserSandbox();
  loadScriptInSandbox(sb, 'config.js');
  const cfg = sb.window.HAZARD_CONFIG;

  assert.equal(cfg.VERSION, '15.2.0');
  assert.equal(cfg.ADMIN_PASSWORD, '', 'ADMIN_PASSWORD must not store a plaintext password');
  const expected1130 = crypto.createHash('sha256').update('1130').digest('hex');
  assert.equal(cfg.ADMIN_PASSWORD_HASH, expected1130);
  assert.equal(cfg.DEFAULT_SETTINGS.maxEarlyClicksAllowed, 2);

  assert.equal(fs.existsSync(path.join(__dirname, 'videos/text')), false);
  assert.equal(fs.existsSync(path.join(__dirname, 'assets/real-media')), false);

  const syncSrc = fs.readFileSync(path.join(__dirname, 'assets/storage-sync.js'), 'utf8');
  assert.equal(syncSrc.includes('&adminPassword='), false, 'adminPassword must not be sent in GET query strings');

  const adminSrc = fs.readFileSync(path.join(__dirname, 'assets/admin-app.js'), 'utf8');
  assert.equal(/\balert\s*\(/.test(adminSrc), false, 'admin-app.js must not call window.alert');
  assert.equal(/\bconfirm\s*\(/.test(adminSrc), false, 'admin-app.js must not call window.confirm');
  assert.equal(adminSrc.includes("'1130'"), false, 'admin-app.js must not hardcode fallback password');

  const traineeSrc = fs.readFileSync(path.join(__dirname, 'assets/trainee-app.js'), 'utf8');
  assert.equal(/\bconfirm\s*\(/.test(traineeSrc), false, 'trainee-app.js must not call window.confirm');
  assert.equal(/\balert\s*\(/.test(traineeSrc), false, 'trainee-app.js must not call window.alert');

  const idxHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const admHtml = fs.readFileSync(path.join(__dirname, 'admin.html'), 'utf8');
  assert.equal(idxHtml.includes('three.min.js'), false);
  assert.equal(admHtml.includes('three.min.js'), false);
});

test('HazardScoring evaluates reaction windows, anti-cheat, and Part 2 floor clamping accurately', () => {
  const sb = createBrowserSandbox();
  loadScriptInSandbox(sb, 'config.js');
  loadScriptInSandbox(sb, 'assets/default-questions.js');
  loadScriptInSandbox(sb, 'assets/storage-sync.js');
  loadScriptInSandbox(sb, 'assets/trainee-app.js');

  const Scoring = sb.window.HazardScoring;
  assert.ok(Scoring, 'window.HazardScoring should be exported');

  // 1) Tap < 0.25s returns too_early and does not mutate clickTimes
  const clickTimes = [];
  const resIgnore = Scoring.evaluateReactionScoringWindow(0.12, 1.5, 45, clickTimes, 0, 2);
  assert.equal(resIgnore.status, 'too_early');
  assert.equal(clickTimes.length, 0);

  // 2) Honor custom maxEarly = 5 (allows 5 pre_alerts, disqualifies on 6th)
  for (let i = 0; i < 5; i++) {
    const r = Scoring.evaluateReactionScoringWindow(0.4 + i * 0.25, 2.0, 45, [], i, 5);
    assert.equal(r.status, 'pre_alert', `early click #${i + 1} with maxEarly=5 should be pre_alert`);
    assert.equal(r.nextEarly, i + 1);
  }
  const r6 = Scoring.evaluateReactionScoringWindow(1.8, 2.0, 45, [], 5, 5);
  assert.equal(r6.status, 'anticheat');
  assert.equal(r6.grade, '반복 사전 클릭 감지 (무효)');

  // 3) Default maxEarly = 2 caps at 3pts on 2nd early click, disqualifies on 3rd
  const rCap = Scoring.evaluateReactionScoringWindow(1.75, 1.5, 45, [], 2, 2);
  assert.equal(rCap.status, 'hit');
  assert.equal(rCap.points, 3);
  assert.equal(rCap.deltaSec, Number((rCap.reactionMs / 1000).toFixed(2)));

  // 4) Timely 5-point hit
  const r5 = Scoring.evaluateReactionScoringWindow(1.823, 1.5, 45, [], 0, 2);
  assert.equal(r5.status, 'hit');
  assert.equal(r5.points, 5);
  assert.equal(r5.reactionMs, 323);
  assert.equal(r5.deltaSec, 0.32);

  // 5) Rapid spam >= 6 clicks triggers anticheat
  const spam = [1.0, 1.15, 1.3, 1.45, 1.6, 1.7];
  const rSpam = Scoring.evaluateReactionScoringWindow(1.75, 1.5, 45, spam, 0, 5);
  assert.equal(rSpam.status, 'anticheat');
  assert.equal(rSpam.grade, '연속 광클·난사 감지 (무효)');

  // 6) Part 2 negative false clicks must NOT reduce Part 1 score
  const sClamped = Scoring.computeSessionScores(25, 0, 15, 5);
  assert.equal(sClamped.part1Score, 50);
  assert.equal(sClamped.part2Score, 0);
  assert.equal(sClamped.totalScore, 50);

  // 7) Perfect score
  const sPerfect = Scoring.computeSessionScores(25, 15, 15, 0);
  assert.equal(sPerfect.totalScore, 100);
});

test('Human-factors helpers handle birth-year conversion, pre-test blind mode, and mobile hotspot tolerance', () => {
  const sb = createBrowserSandbox();
  loadScriptInSandbox(sb, 'config.js');
  loadScriptInSandbox(sb, 'assets/default-questions.js');
  loadScriptInSandbox(sb, 'assets/storage-sync.js');
  loadScriptInSandbox(sb, 'assets/trainee-app.js');

  const Scoring = sb.window.HazardScoring;

  // 1) Birth-year vs direct age parsing
  const birth66 = Scoring.parseAgeOrBirthYear('1966', 2026);
  assert.equal(birth66.valid, true);
  assert.equal(birth66.age, 60);
  assert.equal(birth66.ageGroup, '60대');
  assert.equal(birth66.convertedFromBirthYear, 1966);

  const directAge = Scoring.parseAgeOrBirthYear('54세', 2026);
  assert.equal(directAge.valid, true);
  assert.equal(directAge.age, 54);
  assert.equal(directAge.ageGroup, '50대');
  assert.equal(directAge.convertedFromBirthYear, null);

  const emptyAge = Scoring.parseAgeOrBirthYear('', 2026);
  assert.equal(emptyAge.valid, false);
  assert.equal(emptyAge.errorType, 'empty');

  const outOfRange = Scoring.parseAgeOrBirthYear('12', 2026);
  assert.equal(outOfRange.valid, false);
  assert.equal(outOfRange.errorType, 'range');

  // 2) Pre-test blind feedback rule
  assert.equal(Scoring.shouldHidePreFeedback('pre', false, false, { showFeedbackOnPre: false }), true);
  assert.equal(Scoring.shouldHidePreFeedback('pre', false, false, { showFeedbackOnPre: true }), false);
  assert.equal(Scoring.shouldHidePreFeedback('pre', true, false, { showFeedbackOnPre: false }), false);
  assert.equal(Scoring.shouldHidePreFeedback('pre', false, true, { showFeedbackOnPre: false }), false);
  assert.equal(Scoring.shouldHidePreFeedback('post', false, false, { showFeedbackOnPre: false }), false);

  // 3) Mobile fat-finger hotspot tolerance bonus
  const desktopR = Scoring.computeHotspotHitTolerance(0.09, 3, false);
  const mobileR = Scoring.computeHotspotHitTolerance(0.09, 3, true);
  assert.ok(mobileR > desktopR, `mobile hit radius (${mobileR}) should exceed desktop (${desktopR})`);
  assert.ok(Math.abs((mobileR - desktopR) - 0.015) < 0.001);

  // 4) Viewport allows accessibility pinch-zoom (no user-scalable=no)
  const idxHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.equal(idxHtml.includes('user-scalable=no'), false, 'index.html must not block user pinch-zoom');
});

test('loadDemoDataset generates all 4 vehicle types with separated reaction/scan metrics', () => {
  const sb = createBrowserSandbox();
  loadScriptInSandbox(sb, 'config.js');
  loadScriptInSandbox(sb, 'assets/default-questions.js');
  loadScriptInSandbox(sb, 'assets/storage-sync.js');

  const cnt = sb.window.HazardSync.loadDemoDataset();
  assert.ok(cnt >= 80, `expected >= 80 demo records across 4 vehicles, got ${cnt}`);
  const recs = sb.window.HazardSync.getLocalRecords();
  const vehiclesPresent = new Set(recs.map((r) => r.vehicleId));
  assert.deepEqual([...vehiclesPresent].sort(), ['bus', 'general', 'taxi', 'truck']);

  for (const r of recs) {
    assert.ok(typeof r.summary.part1Score === 'number');
    assert.ok(typeof r.summary.part2Score === 'number');
    assert.ok(r.summary.part2Score >= 0);
    assert.ok(r.summary.riskStats.latent.total > 0);
    for (const zk of Object.keys(r.summary.zoneStats)) {
      const z = r.summary.zoneStats[zk];
      assert.equal(typeof z.reactionHits, 'number');
      assert.equal(typeof z.scanHits, 'number');
      if (z.reactionHits > 0) {
        const avgDynSec = z.reactionSumMs / z.reactionHits / 1000;
        assert.ok(avgDynSec > 0.2 && avgDynSec < 2.5, `reaction time should stay realistic (got ${avgDynSec}s)`);
      }
    }
  }
});
