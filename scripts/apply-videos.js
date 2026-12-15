/**
 * TS 화성교통안전체험교육센터 위험예측훈련 웹앱 — 실사 운전석 영상(MP4) + 사진(PNG/JPG) 통합 자동 매핑 스크립트
 * 사용법: node scripts/apply-videos.js
 *
 * 기능:
 * 1. videos/*.mp4 (1~5번 동적 반응 문항) & images/*.{png,jpg,jpeg,webp} (6~10번 정적 위치탐색 문항) 스캔
 * 2. ffmpeg 설치 시 2MB 초과 또는 720p 초과 영상을 720p H.264(-an, +faststart)로 압축 (원본 videos_raw/ 백업)
 * 3. questions.json 및 assets/default-questions.js에 1:1 실사 미디어 자동 매핑 (오래된 공용 매핑 정리 포함)
 *    - videos/<id>.mp4            -> Form A (media.type='video', videoUrl='./videos/<id>.mp4')
 *    - images/<id>.(png|jpg|webp) -> Form A (media.type='image', imageUrl='./images/<id>...')
 *    - *_post.mp4 / *_post.png    -> Form B (postVariant.media)
 *    - 파일이 없는 문항은 기존 3D 시뮬레이션 폴백 유지
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const videosDir = path.join(root, 'videos');
const imagesDir = path.join(root, 'images');
const rawBackupDir = path.join(root, 'videos_raw');
const qPath = path.join(root, 'questions.json');
const dqPath = path.join(root, 'assets', 'default-questions.js');

if (!fs.existsSync(videosDir)) fs.mkdirSync(videosDir, { recursive: true });
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

function hasCommand(cmd) {
  try {
    execFileSync(cmd, ['-version'], { stdio: 'ignore' });
    return true;
  } catch (e) {
    return false;
  }
}

const hasFfmpeg = hasCommand('ffmpeg');
const hasFfprobe = hasCommand('ffprobe');

function getVideoHeight(filePath) {
  if (!hasFfprobe) return null;
  try {
    const out = execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=height', '-of', 'csv=p=0', filePath
    ], { encoding: 'utf8' }).trim();
    return parseInt(out, 10) || null;
  } catch (e) {
    return null;
  }
}

const mp4Files = fs.readdirSync(videosDir).filter((f) => f.toLowerCase().endsWith('.mp4'));
const imgFiles = fs.readdirSync(imagesDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
console.log('[INFO] Found ' + mp4Files.length + ' MP4(s) in videos/, ' + imgFiles.length + ' image(s) in images/ (ffmpeg=' + hasFfmpeg + ')');

// 1. 대용량(>2MB) 또는 고해상도(>720p) 웹 최적화 압축 (ffmpeg 설치 시)
const compressedLog = [];
mp4Files.forEach((fname) => {
  const fullPath = path.join(videosDir, fname);
  const sizeMB = fs.statSync(fullPath).size / (1024 * 1024);
  const height = getVideoHeight(fullPath);
  const needsOptimize = sizeMB > 2.0 || (height !== null && height > 720);
  if (needsOptimize && hasFfmpeg) {
    if (!fs.existsSync(rawBackupDir)) fs.mkdirSync(rawBackupDir, { recursive: true });
    const backupPath = path.join(rawBackupDir, fname);
    if (!fs.existsSync(backupPath)) fs.copyFileSync(fullPath, backupPath);
    const tmpOut = path.join(videosDir, '__opt_' + fname);
    execFileSync('ffmpeg', [
      '-y', '-i', fullPath,
      '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '26',
      '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart',
      tmpOut
    ], { stdio: 'ignore' });
    fs.renameSync(tmpOut, fullPath);
    const newMB = fs.statSync(fullPath).size / (1024 * 1024);
    compressedLog.push({ fname, beforeMB: sizeMB.toFixed(2), afterMB: newMB.toFixed(2) });
  }
});

// 2. 인덱스 구축
const videoByStem = {};
mp4Files.forEach((f) => { videoByStem[path.basename(f, path.extname(f)).toLowerCase()] = f; });
const imageByStem = {};
imgFiles.forEach((f) => { imageByStem[path.basename(f, path.extname(f)).toLowerCase()] = f; });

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

// 실측 검수된 대표 클립 커스텀 타이밍 보정 (8초 Flow 3박자 클립 기준)
const calibratedTiming = {
  bus_q1: { onsetSec: 1.5, durationSec: 4.8 },
  bus_q2: { onsetSec: 2.0, durationSec: 6.8 }
};

const bank = JSON.parse(fs.readFileSync(qPath, 'utf8'));
let mappedVideoA = 0;
let mappedImageA = 0;
let mappedPost = 0;
const summaryRows = [];

['bus', 'truck', 'taxi', 'general'].forEach((vid) => {
  (bank.vehicles[vid] || []).forEach((q) => {
    const stemA = q.id.toLowerCase();
    const stemB = (q.id + '_post').toLowerCase();

    let preState = '3D 폴백';
    let postState = '3D 폴백 (동형변형)';

    // Form A: 1~5번은 MP4 우선, 6~10번은 실사 이미지 우선
    if (q.type === 'reaction' && videoByStem[stemA]) {
      const fname = videoByStem[stemA];
      const dur = readMp4DurationSec(path.join(videosDir, fname));
      const cal = calibratedTiming[stemA];
      const finalDur = cal ? cal.durationSec : (dur ? Number(Math.min(7.5, dur).toFixed(1)) : q.durationSec);
      const finalOnset = cal ? cal.onsetSec : 2.0;
      q.media = { type: 'video', videoUrl: './videos/' + fname, durationSec: finalDur };
      q.durationSec = finalDur;
      q.onsetSec = finalOnset;
      mappedVideoA++;
      preState = '🎬 실사 MP4 (' + fname + ' · ' + finalDur + 's / 전조 ' + finalOnset + 's)';
    } else if (imageByStem[stemA]) {
      const fname = imageByStem[stemA];
      q.media = { type: 'image', imageUrl: './images/' + fname };
      mappedImageA++;
      preState = '📷 실사 사진 (' + fname + ')';
    } else if (videoByStem[stemA]) {
      const fname = videoByStem[stemA];
      const dur = readMp4DurationSec(path.join(videosDir, fname));
      q.media = { type: 'video', videoUrl: './videos/' + fname, durationSec: dur || q.durationSec };
      mappedVideoA++;
      preState = '🎬 실사 MP4 (' + fname + ')';
    } else {
      // 일치하는 전용 파일이 없으면 기존 오래된 공유 매핑 정리 후 3D 폴백 유지
      if (q.media) delete q.media;
    }

    // Form B (postVariant)
    if (q.postVariant) {
      if (videoByStem[stemB]) {
        const fnameP = videoByStem[stemB];
        const durP = readMp4DurationSec(path.join(videosDir, fnameP));
        q.postVariant.media = { type: 'video', videoUrl: './videos/' + fnameP, durationSec: durP || q.postVariant.durationSec };
        if (q.type === 'reaction' && durP) q.postVariant.durationSec = Number(Math.min(7.5, durP).toFixed(1));
        mappedPost++;
        postState = '🎬 실사 MP4 (' + fnameP + ')';
      } else if (imageByStem[stemB]) {
        const fnameP = imageByStem[stemB];
        q.postVariant.media = { type: 'image', imageUrl: './images/' + fnameP };
        mappedPost++;
        postState = '📷 실사 사진 (' + fnameP + ')';
      } else {
        // 사후 전용 파일이 없으면 Form B는 3D 동형 변형 폴백 유지 (Form A 영상 재사용 방지)
        if (q.postVariant.media) delete q.postVariant.media;
      }
    }

    summaryRows.push({ vid, id: q.id, no: q.no, type: q.type, preState, postState });
  });
});

fs.writeFileSync(qPath, JSON.stringify(bank, null, 2), 'utf8');
const dqContent =
  '/**\n' +
  ' * 화성교통안전체험교육센터 4대 과정(버스·화물·택시·일반) 실전 위험예측 기본 문항 데이터 (v12.1 실사 운전석 40종 하이브리드)\n' +
  ' */\n' +
  '(function () {\n' +
  '  window.DEFAULT_QUESTION_BANK = ' + JSON.stringify(bank, null, 2) + ';\n' +
  '})();\n';
fs.writeFileSync(dqPath, dqContent, 'utf8');

console.log('[DONE] Mapped Form A -> MP4: ' + mappedVideoA + '/20, Photo: ' + mappedImageA + '/20 (Total ' + (mappedVideoA + mappedImageA) + '/40), Form B: ' + mappedPost + '/40');
if (compressedLog.length) console.log('[OPT]', compressedLog);
