/**
 * TS 화성교통안전체험교육센터 위험예측훈련 웹앱 — 중복 통합 공유 실사 MP4 자동 매핑 스크립트
 * 사용법: node scripts/apply-shared-videos.js
 *
 * 40문항을 일일이 40개 새로 만들 필요 없이:
 * 1) 이미 보유한 공식 [교통위험학] MP4와 1:1/공유 매칭되는 문항 자동 연결 (0원)
 * 2) Google Flow로 제작해 videos/ 폴더에 넣은 핵심 7편(flow_*.mp4)을 유사 문항들까지 자동 공유 매핑!
 * 3) 파일이 아직 없는 문항은 기존 3D 시뮬레이션 폴백을 안전하게 유지합니다.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const videosDir = path.join(root, 'videos');
const qPath = path.join(root, 'questions.json');
const dqPath = path.join(root, 'assets', 'default-questions.js');

fs.mkdirSync(videosDir, { recursive: true });

// 유사 문항 공유 매핑 테이블: 하나의 고품질 실사 MP4를 여러 차종/문항에서 재사용!
const SHARED_PRE_MAP = {
  // [Google Flow 신규 제작 핵심 5편 (사전 Form A)]
  bus_q1: 'flow_bus_stop_phone.mp4',
  bus_q3: 'flow_bus_cabin_mirror.mp4',
  truck_q1: 'flow_truck_falling_cargo.mp4',
  truck_q4: 'flow_truck_undermirror.mp4',
  taxi_q2: 'flow_dilemma_left_turn.mp4',

  // [기존 공식 교통위험학 MP4 공유 매핑]
  bus_q4: 'bus_q4.mp4',
  gen_q4: 'bus_q4.mp4', // 앞 택시 급정거 공유
  bus_q5: 'bus_q5.mp4',
  gen_q2: 'bus_q5.mp4', // 정차 학원차/유치원 어린이 돌출 공유
  truck_q2: 'truck_q2.mp4',
  gen_q8: 'truck_q2.mp4', // 고속도로 합류 공유
  truck_q3: 'truck_q3.mp4',
  gen_q3: 'truck_q3.mp4', // 고속도로 터널/정체 공유
  truck_q5: 'truck_q5.mp4',
  bus_q8: 'truck_q5.mp4', // 야간 정차차량 옆 통과 공유
  truck_q7: 'truck_q7.mp4',
  taxi_q3: 'taxi_q3.mp4',
  taxi_q7: 'taxi_q3.mp4', // 주차차량 개문·이면도로 공유
  taxi_q6: 'taxi_q6.mp4',
  gen_q10: 'taxi_q6.mp4', // 정차 버스 앞 무단횡단 공유
  bus_q7: 'taxi_q6.mp4',
  gen_q1: 'gen_q1.mp4',
  gen_q7: 'gen_q7.mp4',
  bus_q9: 'gen_q7.mp4' // 스쿨존 어린이·공 공유
};

const SHARED_POST_MAP = {
  // [Google Flow 신규 제작 핵심 2편 (화성센터 시가지 고유 사후 동형)]
  taxi_q2: 'flow_roundabout_cutin.mp4',
  gen_q1: 'flow_roundabout_cutin.mp4', // 회전교차로 양보 위반 공유
  bus_q5: 'flow_school_dog_child.mp4',
  gen_q2: 'flow_school_dog_child.mp4',
  taxi_q5: 'flow_school_dog_child.mp4',
  bus_q9: 'flow_school_dog_child.mp4',
  truck_q7: 'flow_school_dog_child.mp4',
  gen_q7: 'flow_school_dog_child.mp4' // 스쿨존 지그재그 + 강아지·어린이 공유
};

function readMp4DurationSec(filePath) {
  try {
    const b = fs.readFileSync(filePath);
    const i = b.indexOf('mvhd');
    if (i < 0) return null;
    const ver = b[i + 4];
    const sec = ver === 0
      ? b.readUInt32BE(i + 20) / b.readUInt32BE(i + 16)
      : Number(b.readBigUInt64BE(i + 28)) / b.readUInt32BE(i + 24);
    return isFinite(sec) && sec > 1 ? Number(sec.toFixed(1)) : null;
  } catch (e) {
    return null;
  }
}

const bank = JSON.parse(fs.readFileSync(qPath, 'utf8'));
let mappedPre = 0;
let mappedPost = 0;

['bus', 'truck', 'taxi', 'general'].forEach((vid) => {
  (bank.vehicles[vid] || []).forEach((q) => {
    // 1. 개별 파일(<id>.mp4) 최우선, 없으면 공유 매핑(SHARED_PRE_MAP) 적용
    const exactPre = q.id + '.mp4';
    const sharedPre = SHARED_PRE_MAP[q.id];
    const chosenPre = fs.existsSync(path.join(videosDir, exactPre))
      ? exactPre
      : (sharedPre && fs.existsSync(path.join(videosDir, sharedPre)) ? sharedPre : null);

    if (chosenPre) {
      const dur = readMp4DurationSec(path.join(videosDir, chosenPre));
      q.media = Object.assign({}, q.media || {}, { type: 'video', videoUrl: './videos/' + chosenPre, durationSec: dur || q.durationSec });
      if (q.type === 'reaction' && dur) {
        q.durationSec = dur;
        if (dur >= 9.0 && q.onsetSec < 3.5) {
          q.onsetSec = Number(Math.max(3.5, Math.min(dur - 3.5, dur * 0.42)).toFixed(1));
        }
      }
      mappedPre++;
    }

    if (q.postVariant) {
      const exactPost = q.id + '_post.mp4';
      const sharedPost = SHARED_POST_MAP[q.id];
      const chosenPost = fs.existsSync(path.join(videosDir, exactPost))
        ? exactPost
        : (sharedPost && fs.existsSync(path.join(videosDir, sharedPost)) ? sharedPost : null);

      if (chosenPost) {
        const durP = readMp4DurationSec(path.join(videosDir, chosenPost));
        q.postVariant.media = Object.assign({}, q.postVariant.media || {}, { type: 'video', videoUrl: './videos/' + chosenPost, durationSec: durP || q.postVariant.durationSec });
        if (q.type === 'reaction' && durP) {
          q.postVariant.durationSec = durP;
        }
        mappedPost++;
      }
    }
  });
});

fs.writeFileSync(qPath, JSON.stringify(bank, null, 2), 'utf8');
const dqContent =
  '/**\n' +
  ' * 화성교통안전체험교육센터 4대 과정(버스·화물·택시·일반) 실전 위험예측 기본 문항 데이터 (v11.0.0 + 공유 MP4 하이브리드)\n' +
  ' */\n' +
  '(function () {\n' +
  '  window.DEFAULT_QUESTION_BANK = ' + JSON.stringify(bank, null, 2) + ';\n' +
  '})();\n';
fs.writeFileSync(dqPath, dqContent, 'utf8');

console.log('[DONE] Shared MP4 Mapping Complete -> Form A: ' + mappedPre + '/40, Form B: ' + mappedPost + '/40');
