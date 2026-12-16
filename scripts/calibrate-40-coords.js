/**
 * 시각 검수된 88종 실사 운전석 미디어(Form A 40 + Form B 40 + 전용 예시 8) 정밀 좌표·타이밍 통합 보정 스크립트
 * 실행: node scripts/calibrate-40-coords.js
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const qPath = path.join(root, 'questions.json');
const dqPath = path.join(root, 'assets', 'default-questions.js');

// 1. Form A (교육 전 · 40종) 시각 검수 좌표·타이밍 (v13.3 실제 위험 행동 시작 onsetSec 전수 보정)
const CALIBRATION_A = {
  bus_q1: { onsetSec: 1.7, durationSec: 4.6, cueX: 0.82, cueY: 0.56 },
  bus_q2: { onsetSec: 2.0, durationSec: 6.8, cueX: 0.93, cueY: 0.48 },
  bus_q3: { onsetSec: 2.8, durationSec: 5.0, cueX: 0.53, cueY: 0.20,
    title: '정류장 출발 직전 차내 룸미러 승객 낙상 사고',
    precursor: '전방 노선버스 정차 직후 상단 차내 룸미러 속 하차문 부근에서 승객이 균형을 잃고 넘어지는 순간을 포착하세요.',
    explanation: '출발 직전 차내 룸미러로 하차문 부근 승객 착석·넘어짐 여부를 확인해야 2차 인사사고를 막을 수 있습니다.' },
  bus_q4: { onsetSec: 1.8, durationSec: 4.9, cueX: 0.51, cueY: 0.52 },
  bus_q5: { onsetSec: 2.0, durationSec: 5.5, cueX: 0.58, cueY: 0.58,
    title: '어린이보호구역 노면 위 어린이 돌발 횡단',
    precursor: '스쿨존 적색 노면 도로 우측에서 어린이가 차도로 갑자기 뛰어나오는 움직임을 포착하세요.',
    explanation: '어린이보호구역 서행 구간에서는 보도 경계 어린이가 방향을 틀어 차도로 뛰어드는 순간 즉시 정지해야 합니다.' },
  bus_q6: { hazards: { h1: { x: 0.725, y: 0.575, r: 0.11 }, h2: { x: 0.81, y: 0.395, r: 0.105 } } },
  bus_q7: { hazards: { h1: { x: 0.63, y: 0.54, r: 0.105 }, h2: { x: 0.94, y: 0.48, r: 0.105 } } },
  bus_q8: {
    title: '정차 화물차 사각 보행자 · 전동킥보드 · 우측 미러 이륜차 탐색',
    env: { weather: 'day' },
    precursor: '주차 트럭 뒤 보행자, 우측 전동킥보드, 우측 사이드미러 배달 오토바이 3곳을 차례로 찾으세요.',
    explanation: '정차 대형차 주변에서는 전방 좌우 사각지대와 우측 미러 접근 이륜차를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.43, y: 0.58, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'truck_hidden_ped', label: '주차 트럭 뒤 보행자' },
      { id: 'h2', x: 0.68, y: 0.61, r: 0.11, zone: 'front', riskType: 'visible', actor: 'kickboard_dark', label: '전방 우측 전동킥보드' },
      { id: 'h3', x: 0.885, y: 0.435, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 배달 오토바이' }
    ]
  },
  bus_q9: {
    title: '스쿨존 축구공 · 추적 어린이 · 언더미러 사각 어린이 탐색',
    precursor: '전방 도로 축구공, 우측 보도에서 뛰어오는 어린이, 우상단 언더미러 앞 어린이 3곳을 차례로 찾으세요.',
    explanation: '스쿨존 정차 전후에는 전방 노면, 보도, 전면 범퍼 아래 언더미러 사각을 함께 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.63, y: 0.71, r: 0.105, zone: 'front', riskType: 'visible', actor: 'rolling_ball', label: '전방 도로 굴러온 축구공' },
      { id: 'h2', x: 0.76, y: 0.58, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'child_chasing', label: '우측 보도 공 쫓아오는 어린이' },
      { id: 'h3', x: 0.78, y: 0.24, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'under_mirror_child', label: '우상단 언더미러 앞 어린이' }
    ]
  },
  bus_q10: {
    title: '좌측 급끼어들기 · 차내 룸미러 승객 · 우산 보행자 · 우측 미러 이륜차 탐색',
    precursor: '좌측 급끼어들기 승용차, 상단 룸미러 입석 승객, 우측 우산 보행자, 우측 미러 오토바이 4곳을 모두 찾으세요.',
    explanation: '간선도로 주행 시 전방 좌우 차량·보행자와 차내 룸미러 승객, 우측 미러 사각 이륜차를 함께 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.26, y: 0.57, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'cutin_sedan', label: '좌측 급끼어들기 승용차' },
      { id: 'h2', x: 0.56, y: 0.19, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_bus_passenger', label: '상단 룸미러 입석 승객' },
      { id: 'h3', x: 0.72, y: 0.52, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_umbrella', label: '우측 연석 우산 보행자' },
      { id: 'h4', x: 0.92, y: 0.39, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 배달 오토바이' }
    ]
  },

  truck_q1: { onsetSec: 2.5, durationSec: 8.0, cueX: 0.58, cueY: 0.48 },
  truck_q2: { onsetSec: 2.0, durationSec: 8.0, cueX: 0.55, cueY: 0.55 },
  truck_q3: { onsetSec: 2.0, durationSec: 6.0, cueX: 0.52, cueY: 0.54 },
  truck_q4: { onsetSec: 1.0, durationSec: 8.0, cueX: 0.65, cueY: 0.42 },
  truck_q5: { onsetSec: 2.0, durationSec: 5.5, cueX: 0.67, cueY: 0.54 },
  truck_q6: { hazards: { h1: { x: 0.42, y: 0.54, r: 0.105 }, h2: { x: 0.11, y: 0.46, r: 0.105 } } },
  truck_q7: { hazards: { h1: { x: 0.78, y: 0.31, r: 0.105 }, h2: { x: 0.705, y: 0.63, r: 0.105 } } },
  truck_q8: {
    title: '도로공사 라바콘 · 중앙선 침범 SUV · 좌측 미러 추월차 탐색',
    precursor: '우측 공사 라바콘·신호수, 중앙선 침범 마주 오는 SUV, 좌측 사이드미러 추월차 3곳을 차례로 찾으세요.',
    explanation: '편도 1차로 공사 구간 통과 시 전방 공사물과 대향차 침범, 좌측 사각 추월차를 동시에 살펴야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.72, y: 0.49, r: 0.11, zone: 'right_blind', riskType: 'visible', actor: 'road_cones', label: '우측 도로공사 라바콘·신호수' },
      { id: 'h2', x: 0.51, y: 0.465, r: 0.095, zone: 'left_blind', riskType: 'visible', actor: 'car_oncoming', label: '중앙선 침범 마주 오는 SUV' },
      { id: 'h3', x: 0.142, y: 0.422, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '좌측 사이드미러·창밖 추월 승용차' }
    ]
  },
  truck_q9: {
    title: '골목 시장 손수레 · 후진 출차 SUV · 좌측 화물차 문열림 탐색',
    precursor: '우측 시장 손수레 상인, 전방 후진등 켜진 출차 SUV, 좌측 화물차 열린 문 3곳을 차례로 찾으세요.',
    explanation: '혼잡 시장·골목 구간에서는 우측 손수레와 전방 후진차, 좌측 개문 위험을 동시에 예측해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.80, y: 0.56, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'handcart_vendor', label: '우측 시장 손수레 상인' },
      { id: 'h2', x: 0.61, y: 0.44, r: 0.105, zone: 'front', riskType: 'visible', actor: 'reversing_car', label: '전방 후진등 점등 출차 SUV' },
      { id: 'h3', x: 0.34, y: 0.52, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'door_opening_car', label: '좌측 정차 화물차 열린 문' }
    ]
  },
  truck_q10: {
    title: '야간 저속 경운기 · 좌측 미러 접근차 · 갓길 보행자 · 대향 탑차 탐색',
    precursor: '전방 어두운 경운기, 좌측 미러 고속 접근차, 우측 갓길 보행자, 중앙선 침범 대향 탑차 4곳을 모두 찾으세요.',
    explanation: '야간 외곽 국도에서는 전방 저속 농기계와 갓길 보행자, 좌측 추월차 및 대향차를 동시에 경계해야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.53, y: 0.42, r: 0.105, zone: 'front', riskType: 'visible', actor: 'slow_tractor', label: '전방 초저속 어두운 경운기' },
      { id: 'h2', x: 0.08, y: 0.48, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '좌측 사이드미러 고속 접근차' },
      { id: 'h3', x: 0.69, y: 0.49, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'dark_ped_shoulder', label: '우측 갓길 어두운 옷 보행자' },
      { id: 'h4', x: 0.35, y: 0.40, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'car_oncoming', label: '중앙선 침범 마주 오는 탑차' }
    ]
  },

  taxi_q1: { onsetSec: 3.5, durationSec: 6.3, cueX: 0.92, cueY: 0.61 },
  taxi_q2: { onsetSec: 0.5, durationSec: 4.5, cueX: 0.65, cueY: 0.48,
    precursor: '전방 교차로에서 흰색 SUV가 차로를 가로질러 진입하는 순간을 포착하세요.',
    explanation: '교차로 접근 시 맞은편 차량이 전조등을 켠 채 진로를 가로질러 진입하면 즉시 감속·방어제동해야 합니다.' },
  taxi_q3: { onsetSec: 2.3, durationSec: 5.5, cueX: 0.63, cueY: 0.51 },
  taxi_q4: { onsetSec: 2.7, durationSec: 5.8, cueX: 0.32, cueY: 0.51 },
  taxi_q5: { onsetSec: 1.9, durationSec: 5.2, cueX: 0.77, cueY: 0.51 },
  taxi_q6: {
    title: '정류장 정차 버스 앞 무단횡단 & 우측 미러 이륜차 탐색',
    hazards: { h1: { x: 0.44, y: 0.45, r: 0.105 }, h2: { x: 0.91, y: 0.61, r: 0.11 } }
  },
  taxi_q7: { hazards: { h1: { x: 0.68, y: 0.56, r: 0.105 }, h2: { x: 0.37, y: 0.55, r: 0.105 } } },
  taxi_q8: {
    title: '급끼어들기 택시 · 스마트폰 보행자 · 우측 사각 오토바이 탐색',
    precursor: '전방 급끼어들기 택시, 우측 연석 스마트폰 보행자, 우측 사각·미러 오토바이 3곳을 차례로 찾으세요.',
    explanation: '도심 합류 구간에서는 급차선변경 차량과 우측 보도 보행자, 우측 미러 이륜차를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.32, y: 0.47, r: 0.12, zone: 'left_blind', riskType: 'visible', actor: 'cutin_sedan', label: '전방 급끼어들기 주황색 택시' },
      { id: 'h2', x: 0.675, y: 0.425, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_phone', label: '우측 연석 스마트폰 보행자' },
      { id: 'h3', x: 0.95, y: 0.605, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사각·미러 추월 오토바이' }
    ]
  },
  taxi_q9: {
    title: '황색신호 급정거 차 · 우측 미러 오토바이 · 횡단보도 보행자 탐색',
    precursor: '전방 급정거 승용차, 우측 사각·미러 오토바이, 우측 횡단보도 진입 보행자 3곳을 차례로 찾으세요.',
    explanation: '교차로 황색신호 전환 시 선행차 급정거와 우측 미러 이륜차, 횡단보도 진입 보행자를 동시에 예측해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.47, y: 0.41, r: 0.105, zone: 'front', riskType: 'visible', actor: 'stopped_brake_car', label: '황색신호 급정거 선행 승용차' },
      { id: 'h2', x: 0.87, y: 0.59, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사각·미러 추월 오토바이' },
      { id: 'h3', x: 0.92, y: 0.41, r: 0.11, zone: 'right_blind', riskType: 'visible', actor: 'ped_curb', label: '우측 횡단보도 진입 보행자' }
    ]
  },
  taxi_q10: {
    title: '룸미러 후방 접근차 · 빗물 포트홀 · 우산 보행자 · 우측 오토바이 탐색',
    precursor: '룸미러 후방 접근차, 전방 빗물 포트홀, 우측 우산 보행자, 우측 사각 배달 오토바이 4곳을 모두 찾으세요.',
    explanation: '빗길 주행 시 후방 추종차와 노면 포트홀, 우측 보행자와 배달 오토바이를 함께 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.46, y: 0.22, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'cutin_sedan', label: '룸미러 후방 근접 추종 차량' },
      { id: 'h2', x: 0.48, y: 0.52, r: 0.105, zone: 'front', riskType: 'visible', actor: 'pothole_puddle', label: '전방 노면 빗물 대형 포트홀' },
      { id: 'h3', x: 0.66, y: 0.43, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_umbrella', label: '우측 우산 쓰고 진입하는 보행자' },
      { id: 'h4', x: 0.92, y: 0.48, r: 0.115, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사각·미러 배달 오토바이' }
    ]
  },

  gen_q1: { onsetSec: 1.2, durationSec: 5.0, cueX: 0.82, cueY: 0.43 },
  gen_q2: { onsetSec: 1.5, durationSec: 5.0, cueX: 0.55, cueY: 0.50,
    cueLabel: '정차 어린이 통학버스 앞에서 차도로 뛰어나오는 어린이' },
  gen_q3: { onsetSec: 2.5, durationSec: 6.5, cueX: 0.62, cueY: 0.40 },
  gen_q4: { onsetSec: 2.3, durationSec: 5.5, cueX: 0.51, cueY: 0.49 },
  gen_q5: { onsetSec: 1.0, durationSec: 5.5, cueX: 0.58, cueY: 0.45,
    precursor: '빗길 교차로 전방 우측 인도에서 노란 우산을 쓴 보행자가 횡단보도로 뛰어드는 순간을 포착하세요.',
    explanation: '빗길에는 운전자의 전방 시야와 제동거리가 불리해지므로 횡단보도 부근 보행자 진입 시 즉시 감속해야 합니다.' },
  gen_q6: {
    explanation: '우회전 시 전방 횡단보도 보행자 보호(일시정지)와 우측 사이드미러 사각 이륜차·킥보드 확인이 필수입니다.',
    hazards: { h1: { x: 0.77, y: 0.41, r: 0.105 }, h2: { x: 0.935, y: 0.59, r: 0.11 } }
  },
  gen_q7: { hazards: { h1: { x: 0.56, y: 0.62, r: 0.105 }, h2: { x: 0.745, y: 0.60, r: 0.105 } } },
  gen_q8: {
    title: '좌측 미러 추월 SUV · 전방 급감속 SUV · 우측 합류차 탐색',
    precursor: '좌측 사각·미러 추월 SUV, 전방 비상등 급감속 SUV, 우측 안전지대 합류차 3곳을 차례로 찾으세요.',
    explanation: '고속도로 분기점에서는 전방 급감속 차량과 우측 합류차, 좌측 추월 차량을 동시에 경계해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.115, y: 0.61, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '좌측 사각·미러 추월 SUV' },
      { id: 'h2', x: 0.535, y: 0.45, r: 0.11, zone: 'front', riskType: 'visible', actor: 'stopped_brake_car', label: '전방 비상등 급감속 SUV' },
      { id: 'h3', x: 0.795, y: 0.47, r: 0.12, zone: 'right_blind', riskType: 'visible', actor: 'merging_car_right', label: '우측 안전지대 침범 합류차' }
    ]
  },
  gen_q9: {
    title: '화물차 옆 무단횡단 · 후진 출차 승용차 · 우측 미러 오토바이 탐색',
    precursor: '좌측 주차 화물차 옆 무단횡단자, 우측 후진 출차 승용차, 우측 사이드미러 배달 오토바이 3곳을 차례로 찾으세요.',
    explanation: '상가 이면도로에서는 주차차 사각 보행자와 후진등 출차 차량, 우측 사각 이륜차를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.34, y: 0.49, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'jaywalker_left', label: '좌측 주차 화물차 옆 무단횡단자' },
      { id: 'h2', x: 0.64, y: 0.49, r: 0.105, zone: 'front', riskType: 'visible', actor: 'reversing_car', label: '우측 노상주차 후진 출차 승용차' },
      { id: 'h3', x: 0.94, y: 0.61, r: 0.115, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 배달 오토바이' }
    ]
  },
  gen_q10: {
    title: '좌측 미러 접근차 · 버스 앞 보행자 · 공사 라바콘 · 룸미러 SUV 탐색',
    precursor: '좌측 사이드미러 접근차, 정차 버스 앞 우산 보행자, 우측 공사 라바콘, 룸미러 후방 SUV 4곳을 모두 찾으세요.',
    explanation: '악천후 정류장 구간에서는 버스 앞 보행자와 우측 공사 구간, 좌·후방 접근 차량을 동시에 파악해야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.165, y: 0.695, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '좌측 사이드미러 고속 접근차' },
      { id: 'h2', x: 0.655, y: 0.455, r: 0.095, zone: 'front', riskType: 'visible', actor: 'bus_front_ped', label: '정차 시내버스 앞 우산 보행자' },
      { id: 'h3', x: 0.925, y: 0.625, r: 0.10, zone: 'right_blind', riskType: 'visible', actor: 'road_cones', label: '우측 차로 도로공사 라바콘' },
      { id: 'h4', x: 0.855, y: 0.165, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'cutin_sedan', label: '룸미러 후방 근접 추종 SUV' }
    ]
  }
};

// 2. Form B (교육 후 동형 변형 · 40종) 시각 검수 좌표·타이밍 (v13.3 실제 위험 행동 시작 onsetSec 전수 보정)
const CALIBRATION_B = {
  bus_q1: { onsetSec: 1.5, durationSec: 6.0, cueX: 0.80, cueY: 0.56 },
  bus_q2: { onsetSec: 0.8, durationSec: 3.58, cueX: 0.90, cueY: 0.53,
    title: '교차로 우회전 시 우측 사각 PM(전동킥보드) 충돌 위험',
    precursor: '교차로 우회전 진입 중 우측 횡단보도 방면에서 전동킥보드가 직진 접근하며 내륜차 진로와 겹치는 순간을 포착하세요.',
    explanation: '대형버스 우회전 시 핸들을 꺾기 전 우측 사이드미러로 직진 전동킥보드·이륜차를 확인해 먼저 정지해야 합니다.' },
  bus_q3: { onsetSec: 2.2, durationSec: 5.5, cueX: 0.59, cueY: 0.25 },
  bus_q4: { onsetSec: 1.8, durationSec: 5.2, cueX: 0.50, cueY: 0.51 },
  bus_q5: { onsetSec: 1.3, durationSec: 5.8, cueX: 0.79, cueY: 0.67 },
  bus_q6: { hazards: { h1: { x: 0.69, y: 0.56, r: 0.105 }, h2: { x: 0.88, y: 0.56, r: 0.11 } } },
  bus_q7: { hazards: { h1: { x: 0.64, y: 0.59, r: 0.105 }, h2: { x: 0.14, y: 0.48, r: 0.11 } } },
  bus_q8: {
    title: '좌측 무단횡단 · 우측 차량 문열림 · 룸미러 승객 탐색',
    precursor: '좌측 보도 무단횡단 보행자, 우측 정차 승용차 문열림, 상단 룸미러 중문 승객 3곳을 차례로 찾으세요.',
    explanation: '편도 좁은 시가지 통과 시 좌우 돌발 보행자·개문 차량과 차내 룸미러 승객 움직임을 동시에 살펴야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.22, y: 0.56, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'jaywalker_left', label: '좌측 보도 무단횡단 보행자' },
      { id: 'h2', x: 0.69, y: 0.58, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'door_opening_car', label: '우측 정차 승용차 문열림' },
      { id: 'h3', x: 0.66, y: 0.21, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_bus_passenger', label: '상단 룸미러 중문 부근 승객' }
    ]
  },
  bus_q9: {
    title: '정차 통학버스 · 어린이와 반려견 · 언더미러 사각 어린이 탐색',
    precursor: '전방 어린이 통학버스, 우측 보도 어린이와 반려견, 우상단 언더미러 앞 어린이 3곳을 차례로 찾으세요.',
    explanation: '스쿨존 통학버스 부근에서는 전방 정차차량, 보도 돌발 이동, 전면 범퍼 아래 언더미러 사각을 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.265, y: 0.405, r: 0.115, zone: 'front', riskType: 'visible', actor: 'yellow_van', label: '전방 정차 어린이 통학버스' },
      { id: 'h2', x: 0.71, y: 0.61, r: 0.115, zone: 'right_blind', riskType: 'visible', actor: 'dog_child_dash', label: '우측 보도 어린이와 반려견' },
      { id: 'h3', x: 0.81, y: 0.215, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'under_mirror_child', label: '우상단 언더미러 앞 어린이' }
    ]
  },
  bus_q10: {
    title: '좌측 급끼어들기 · 차내 룸미러 승객 · 우측 SUV 개문 · 전동킥보드 탐색',
    precursor: '좌측 급끼어들기 승용차, 상단 룸미러 승객, 우측 SUV 문열림, 전방 우측 전동킥보드 4곳을 모두 찾으세요.',
    explanation: '야간 시가지 정류장 주변에서는 끼어들기 차량, 차내 승객, 우측 개문과 킥보드를 동시에 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.32, y: 0.50, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'cutin_sedan', label: '좌측 급끼어들기 승용차' },
      { id: 'h2', x: 0.68, y: 0.21, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_bus_passenger', label: '상단 룸미러 중문 부근 승객' },
      { id: 'h3', x: 0.65, y: 0.48, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'door_opening_car', label: '우측 정차 SUV 문열림' },
      { id: 'h4', x: 0.89, y: 0.54, r: 0.105, zone: 'front', riskType: 'visible', actor: 'kickboard_dark', label: '전방 우측 무등화 전동킥보드' }
    ]
  },

  truck_q1: { onsetSec: 3.2, durationSec: 6.7, cueX: 0.62, cueY: 0.46 },
  truck_q2: { onsetSec: 2.8, durationSec: 6.3, cueX: 0.66, cueY: 0.54 },
  truck_q3: { onsetSec: 1.3, durationSec: 6.8, cueX: 0.61, cueY: 0.47 },
  truck_q4: { onsetSec: 1.0, durationSec: 5.5, cueX: 0.76, cueY: 0.41 },
  truck_q5: { onsetSec: 2.6, durationSec: 4.8, cueX: 0.60, cueY: 0.53 },
  truck_q6: { hazards: { h1: { x: 0.37, y: 0.52, r: 0.105 }, h2: { x: 0.68, y: 0.52, r: 0.11 } } },
  truck_q7: { hazards: { h1: { x: 0.73, y: 0.43, r: 0.11 }, h2: { x: 0.78, y: 0.65, r: 0.105 } } },
  truck_q8: {
    title: '공사 라바콘 · 비보호 좌회전 차 · 언더미러 사각 보행자 탐색',
    precursor: '전방 공사 라바콘, 맞은편 비보호 좌회전 승용차, 우상단 언더미러 앞 보행자 3곳을 차례로 찾으세요.',
    explanation: '교차로 공사 구간에서는 전방 통제시설과 맞은편 회전 차량, 우상단 언더미러 범퍼 앞 보행자를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.68, y: 0.49, r: 0.105, zone: 'front', riskType: 'visible', actor: 'road_cones', label: '전방 우측 공사 라바콘·방호벽' },
      { id: 'h2', x: 0.37, y: 0.52, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'oncoming_left_turn', label: '맞은편 비보호 좌회전 승용차' },
      { id: 'h3', x: 0.91, y: 0.24, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'under_mirror_worker', label: '우상단 언더미러 범퍼 앞 보행자' }
    ]
  },
  truck_q9: {
    title: '빗길 시장 손수레 · 좌측 승용차 문열림 · 언더미러 보행자 탐색',
    precursor: '우측 빗길 손수레 상인, 좌측 승용차 문열림, 우상단 언더미러 우산 보행자 3곳을 차례로 찾으세요.',
    explanation: '빗길 혼잡 이면도로에서는 좌우 개문과 손수레, 화물차 전면 언더미러 사각 보행자를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.81, y: 0.72, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'handcart_vendor', label: '우측 빗길 손수레 상인' },
      { id: 'h2', x: 0.42, y: 0.67, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'door_opening_car', label: '좌측 정차 승용차 문열림' },
      { id: 'h3', x: 0.85, y: 0.23, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'under_mirror_worker', label: '우상단 언더미러 우산 보행자' }
    ]
  },
  truck_q10: {
    title: '갓길 고장차 · 운전자 하차 · 좌측 미러 추월차 · 공사 라바콘 탐색',
    precursor: '우측 갓길 고장차, 차로 경계 고장차 운전자, 좌측 미러 고속 추월차, 전방 공사 라바콘 4곳을 모두 찾으세요.',
    explanation: '고속도로 갓길 사고·공사 동시 구간에서는 우측 고장차·운전자와 전방 공사물, 좌측 미러 추월차를 동시에 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.79, y: 0.55, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'shoulder_car', label: '우측 갓길 고장차·안전삼각대' },
      { id: 'h2', x: 0.70, y: 0.48, r: 0.085, zone: 'right_blind', riskType: 'visible', actor: 'shoulder_driver_step', label: '갓길 차로 경계 고장차 운전자' },
      { id: 'h3', x: 0.115, y: 0.42, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '좌측 사이드미러 고속 추월차' },
      { id: 'h4', x: 0.62, y: 0.48, r: 0.09, zone: 'front', riskType: 'visible', actor: 'road_cones', label: '전방 차로 도로공사 라바콘' }
    ]
  },

  taxi_q1: { onsetSec: 1.0, durationSec: 5.0, cueX: 0.92, cueY: 0.44 },
  taxi_q2: { onsetSec: 1.3, durationSec: 4.8, cueX: 0.72, cueY: 0.47 },
  taxi_q3: { onsetSec: 3.4, durationSec: 5.5, cueX: 0.62, cueY: 0.50 },
  taxi_q4: { onsetSec: 1.2, durationSec: 4.6, cueX: 0.31, cueY: 0.52 },
  taxi_q5: { onsetSec: 3.3, durationSec: 6.2, cueX: 0.64, cueY: 0.51 },
  taxi_q6: { hazards: { h1: { x: 0.61, y: 0.50, r: 0.105 }, h2: { x: 0.75, y: 0.23, r: 0.11 } } },
  taxi_q7: { hazards: { h1: { x: 0.34, y: 0.54, r: 0.105 }, h2: { x: 0.70, y: 0.51, r: 0.105 } } },
  taxi_q8: {
    title: '좌측 A필러 사각 차량 · 횡단보도 보행자 · 우측 택시 개문 탐색',
    precursor: '좌측 A필러 사각 승용차, 전방 횡단보도 보행자, 우측 정차 택시 문열림 3곳을 차례로 찾으세요.',
    explanation: '야간 교차로 진출 시 좌측 A필러 사각 차량과 전방 보행자, 우측 정차 택시 승객 하차를 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.28, y: 0.51, r: 0.12, zone: 'left_blind', riskType: 'visible', actor: 'mirror_truck_left', label: '좌측 A필러 사각 침범 승용차' },
      { id: 'h2', x: 0.585, y: 0.47, r: 0.105, zone: 'front', riskType: 'visible', actor: 'luggage_ped', label: '전방 횡단보도 보행자' },
      { id: 'h3', x: 0.74, y: 0.51, r: 0.11, zone: 'right_blind', riskType: 'visible', actor: 'open_door_taxi', label: '우측 정차 택시 승객 하차·개문' }
    ]
  },
  taxi_q9: {
    title: '비보호 좌회전 차 · 우측 횡단보도 보행자 · 룸미러 후방 접근차 탐색',
    precursor: '좌측 비보호 좌회전 승용차, 우측 횡단보도 진입 보행자, 룸미러 후방 상향등 차량 3곳을 차례로 찾으세요.',
    explanation: '교차로 진입 시 좌측 회전 차량, 우측 횡단보도 보행자와 룸미러 후방 근접 차량을 동시에 확인해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.38, y: 0.54, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'oncoming_left_turn', label: '좌측 비보호 좌회전 진입 승용차' },
      { id: 'h2', x: 0.85, y: 0.54, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_curb', label: '우측 횡단보도 진입 보행자' },
      { id: 'h3', x: 0.75, y: 0.29, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'cutin_sedan', label: '룸미러 후방 근접 상향등 차량' }
    ]
  },
  taxi_q10: {
    title: '좌측 사각 SUV · 공사 바리케이드 · 택시 뒷문 열림 · 차도 진입 보행자 탐색',
    precursor: '좌측 사각 검은색 SUV, 전방 공사 바리케이드, 우측 택시 뒷문 열림, 차도 진입 보행자 4곳을 모두 찾으세요.',
    explanation: '빗길 야간 도로공사·승하차 혼재 구간에서는 전방 바리케이드와 우측 개문·보행자, 좌측 추월 SUV를 동시에 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.31, y: 0.47, r: 0.115, zone: 'left_blind', riskType: 'visible', actor: 'mirror_truck_left', label: '좌측 사각 추월 검은색 SUV' },
      { id: 'h2', x: 0.515, y: 0.445, r: 0.105, zone: 'front', riskType: 'visible', actor: 'road_cones', label: '전방 빗길 도로공사 바리케이드' },
      { id: 'h3', x: 0.635, y: 0.48, r: 0.11, zone: 'right_blind', riskType: 'visible', actor: 'open_door_taxi', label: '우측 정차 택시 뒷문 열림' },
      { id: 'h4', x: 0.755, y: 0.48, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'drunk_ped', label: '우측 택시 앞 차도 진입 보행자' }
    ]
  },

  gen_q1: { onsetSec: 0.8, durationSec: 4.3, cueX: 0.62, cueY: 0.40 },
  gen_q2: { onsetSec: 2.6, durationSec: 6.0, cueX: 0.72, cueY: 0.55 },
  gen_q3: { onsetSec: 2.4, durationSec: 4.79, cueX: 0.60, cueY: 0.54 },
  gen_q4: { onsetSec: 2.7, durationSec: 6.0, cueX: 0.50, cueY: 0.52 },
  gen_q5: { onsetSec: 2.3, durationSec: 4.7, cueX: 0.72, cueY: 0.50 },
  gen_q6: { hazards: { h1: { x: 0.69, y: 0.47, r: 0.105 }, h2: { x: 0.94, y: 0.64, r: 0.115 } } },
  gen_q7: {
    title: '스쿨존 횡단보도 보행자 & 정차 차량 사각 탐색',
    situation: '어린이보호구역 횡단보도 서행 접근 중',
    hazards: { h1: { x: 0.69, y: 0.46, r: 0.11 }, h2: { x: 0.38, y: 0.55, r: 0.105 } }
  },
  gen_q8: {
    title: '빗길 미끄럼 소형차 · 룸미러 대형화물차 · 갓길 고장차 탐색',
    precursor: '전방 좌측 빗길 소형차, 룸미러 후방 대형화물차, 우측 갓길 고장차·삼각대 3곳을 차례로 찾으세요.',
    explanation: '빗길 고속도로에서는 미끄럼 차량과 갓길 고장차뿐 아니라 룸미러 후방 대형화물차의 추돌 위험도 살펴야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.35, y: 0.46, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'cutin_sedan', label: '전방 좌측 빗길 미끄럼 소형차' },
      { id: 'h2', x: 0.51, y: 0.28, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_truck_left', label: '룸미러 후방 근접 대형화물차' },
      { id: 'h3', x: 0.77, y: 0.45, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'shoulder_car', label: '우측 갓길 고장차·안전삼각대' }
    ]
  },
  gen_q9: {
    title: '야간 무단횡단 보행자 · 중앙선 대향차 · 우측 SUV 급개문 탐색',
    precursor: '좌측 야간 무단횡단 보행자, 중앙선 마주 오는 상향등 차량, 우측 주차 SUV 급개문 3곳을 차례로 찾으세요.',
    explanation: '야간 편도 1차로에서는 상향등 눈부심 속 무단횡단 보행자와 우측 주차차 문열림을 동시에 경계해야 합니다.',
    timeLimitSec: 30,
    hazards: [
      { id: 'h1', x: 0.26, y: 0.52, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'jaywalker_left', label: '전방 좌측 야간 무단횡단 보행자' },
      { id: 'h2', x: 0.45, y: 0.48, r: 0.105, zone: 'front', riskType: 'visible', actor: 'car_oncoming', label: '중앙선 부근 마주 오는 상향등 차량' },
      { id: 'h3', x: 0.72, y: 0.51, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'door_opening_car', label: '우측 주차 SUV 급개문' }
    ]
  },
  gen_q10: {
    title: '중앙선 대향차 · 버스 앞 보행자 · 룸미러 SUV · 우측 전동킥보드 탐색',
    precursor: '중앙선 침범 승용차, 정차 버스 앞 보행자, 룸미러 후방 SUV, 우측 진입 전동킥보드 4곳을 모두 찾으세요.',
    explanation: '혼잡 도심 정류장 통과 시 대향차와 버스 앞 사각 보행자, 우측 킥보드, 후방 추종 SUV를 동시에 살펴야 합니다.',
    timeLimitSec: 35,
    hazards: [
      { id: 'h1', x: 0.29, y: 0.45, r: 0.105, zone: 'left_blind', riskType: 'visible', actor: 'car_oncoming', label: '중앙선 침범 마주 오는 승용차' },
      { id: 'h2', x: 0.68, y: 0.44, r: 0.11, zone: 'front', riskType: 'visible', actor: 'bus_front_ped', label: '정차 버스 앞 무단횡단 보행자' },
      { id: 'h3', x: 0.71, y: 0.23, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'cutin_sedan', label: '룸미러 후방 근접 추종 SUV' },
      { id: 'h4', x: 0.91, y: 0.50, r: 0.115, zone: 'right_blind', riskType: 'visible', actor: 'kickboard_right_cross', label: '우측 경계 진입 전동킥보드' }
    ]
  }
};

// 3. 전용 연습 예시 8종 (Form A/B와 완전 분리된 독립 미디어 + 시각 검수 좌표·타이밍)
const CALIBRATION_EXAMPLES = {
  bus: [
    {
      videoUrl: './videos/bus_ex1.mp4',
      title: '[예시 1 · 인지반응] 스쿨존 정차 학원차량 뒤 축구공 & 어린이 돌발 출현',
      situation: '스쿨존 시속 30km/h 서행 중 · 우측 흰색 학원차량 비상등 정차',
      precursor: '정차한 학원차량 뒤쪽에서 축구공이 먼저 굴러나오며 초록 후드를 입은 어린이가 공을 쫓아 차도로 뛰어듭니다.',
      explanation: '정차 차량 뒤에서 굴러나오는 공과 어린이가 실제로 차도로 뛰어나오기 시작하는 순간 아래 [위험 인지] 버튼을 누르세요.',
      onsetSec: 3.2, durationSec: 7.0, cueX: 0.85, cueY: 0.75,
      cueLabel: '정차 학원차량 뒤에서 공을 쫓아 차도로 뛰어드는 어린이'
    },
    {
      imageUrl: './images/bus_ex2.jpg',
      title: '교차로 우회전 보행자 · 역주행 오토바이 · 우측 미러 이륜차',
      situation: '흐린 날 교차로 우회전 진입 대기 중',
      precursor: '우측 횡단보도 보행자, 전방 역주행 노란 오토바이, 우측 사이드미러 이륜차 3곳을 차례로 찾아 터치하세요.',
      explanation: '버스 우회전 시 전방 횡단보도 보행자와 정면 역주행 오토바이, 우측 사이드미러 사각 이륜차를 반드시 함께 확인해야 합니다.',
      timeLimitSec: 30,
      hazards: [
        { id: 'h1', x: 0.81, y: 0.45, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_phone', label: '우측 코너 횡단보도 빨간 우산 보행자' },
        { id: 'h2', x: 0.90, y: 0.39, r: 0.105, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 속 접근하는 노란 배달오토바이' },
        { id: 'h3', x: 0.69, y: 0.57, r: 0.105, zone: 'front', riskType: 'visible', actor: 'mirror_moto_right', label: '전방 차로 역주행 접근 노란 배달오토바이' }
      ]
    }
  ],
  truck: [
    {
      videoUrl: './videos/truck_ex1.mp4',
      title: '[예시 1 · 인지반응] 고속도로 우측 합류구간 빨간 승용차 급끼어들기',
      situation: '고속도로 본선 시속 62km/h 주행 중 · 우측 합류차로 접근',
      precursor: '우측 합류차로의 빨간 승용차가 좌측 깜빡이를 켠 채 가속차로 끝단에서 화물차 앞으로 급진입합니다.',
      explanation: '[연습 체험] 대형 화물차는 제동거리가 길므로 합류차로 차량의 깜빡이와 속도 변화를 미리 읽고 선제 감속해야 합니다.',
      onsetSec: 1.3, durationSec: 5.0, cueX: 0.66, cueY: 0.54,
      cueLabel: '우측 합류차로에서 화물차 앞으로 급끼어들기 하는 빨간 승용차'
    },
    {
      imageUrl: './images/truck_ex2.jpg',
      title: '[예시 2 · 위치탐색] 교차로 우회전 언더미러 어린이 & 우측 횡단보도 자전거',
      situation: '도심 교차로 우회전 일시정지 중',
      precursor: '우측 상단 원형 언더미러 속 범퍼 앞 어린이와 우측 횡단보도로 진입하는 자전거 2곳을 함께 터치하세요.',
      explanation: '[연습 체험] 화물차 전면 범퍼 바로 앞은 앞유리로 절대 보이지 않으므로 상단 원형 언더미러와 우측 횡단보도를 동시에 확인해야 합니다.',
      hazards: [
        { id: 'h1', x: 0.72, y: 0.37, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'under_mirror_child', label: '우측 상단 원형 언더미러 속 범퍼 앞 어린이' },
        { id: 'h2', x: 0.74, y: 0.62, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_phone', label: '우측 횡단보도로 진입하는 자전거' }
      ]
    }
  ],
  taxi: [
    {
      videoUrl: './videos/taxi_ex1.mp4',
      title: '[예시 1 · 인지반응] 상가 주차장 출구 우측 인도 자전거 돌발 횡단',
      situation: '상가 출구 시속 18km/h 진출 중 · 보도 횡단보도 접근',
      precursor: '출구 우측 A필러 바깥 보도에서 주황 조끼를 입은 배달 자전거가 횡단보도로 빠르게 튀어나옵니다.',
      explanation: '[연습 체험] 건물 출구에서 보도로 진입할 때는 보도 직전 일시정지하여 우측 A필러 사각에서 오는 자전거·킥보드를 반드시 확인하세요.',
      onsetSec: 2.7, durationSec: 5.8, cueX: 0.75, cueY: 0.47,
      cueLabel: '우측 인도에서 출구 앞 횡단보도로 급진입하는 배달 자전거'
    },
    {
      imageUrl: './images/taxi_ex2.jpg',
      title: '[예시 2 · 위치탐색] 교차로 황색신호 급정지 흰 세단 & 우측 미러 킥보드',
      situation: '도심 사거리 황색신호 접근 중',
      precursor: '전방 정지선 앞에서 브레이크등을 켠 흰 세단과 우측 사이드미러 속 전동킥보드 2곳을 함께 찾아 터치하세요.',
      explanation: '[연습 체험] 황색신호에서는 선행차 급정지와 우측 사각 이륜차·킥보드를 동시에 파악해 안전하게 정지해야 합니다.',
      hazards: [
        { id: 'h1', x: 0.505, y: 0.52, r: 0.105, zone: 'front', riskType: 'visible', actor: 'stopped_brake_car', label: '황색신호 정지선 앞 급제동 흰 세단' },
        { id: 'h2', x: 0.955, y: 0.645, r: 0.11, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 속 갓길 직진 전동킥보드' }
      ]
    }
  ],
  general: [
    {
      videoUrl: './videos/gen_ex1.mp4',
      title: '[예시 1 · 인지반응] 주거지 이면도로 정차 흰 SUV 뒤 어린이 돌발 출현',
      situation: '주거지 이면도로 시속 30km/h 주행 중 · 우측 흰 SUV 비상등 정차',
      precursor: '우측에 정차된 흰 SUV 뒤 사각지대에서 파란 재킷을 입은 어린이가 갑자기 차로로 뛰어듭니다.',
      explanation: '[연습 체험] 이면도로 정차 차량 뒤는 어린이·보행자 사각지대입니다. 정차 차량 통과 시 서행하며 브레이크에 발을 올려두세요.',
      onsetSec: 2.2, durationSec: 5.2, cueX: 0.70, cueY: 0.59,
      cueLabel: '정차 흰 SUV 뒤 사각지대에서 차도로 뛰어드는 어린이'
    },
    {
      imageUrl: './images/gen_ex2.jpg',
      title: '[예시 2 · 위치탐색] 교차로 우회전 어르신 보행자 & 우측 미러 배달오토바이',
      situation: '도심 교차로 우회전 일시정지 준비 중',
      precursor: '전방 우측 횡단보도에 발을 내딛는 어르신 보행자와 우측 사이드미러 속 배달오토바이 2곳을 함께 찾아 터치하세요.',
      explanation: '[연습 체험] 우회전 시에는 전방 횡단보도 보행자 보호(일시정지)와 우측 사이드미러 사각 이륜차 확인이 필수입니다.',
      hazards: [
        { id: 'h1', x: 0.62, y: 0.48, r: 0.105, zone: 'right_blind', riskType: 'visible', actor: 'ped_phone', label: '우측 횡단보도로 진입하는 지팡이 어르신 보행자' },
        { id: 'h2', x: 0.91, y: 0.66, r: 0.115, zone: 'mirror', riskType: 'latent', actor: 'mirror_moto_right', label: '우측 사이드미러 속 접근하는 배달오토바이' }
      ]
    }
  ]
};

const bank = JSON.parse(fs.readFileSync(qPath, 'utf8'));
let cntA = 0, cntB = 0, cntEx = 0;

['bus', 'truck', 'taxi', 'general'].forEach((vid) => {
  (bank.vehicles[vid] || []).forEach((q) => {
    // Form A
    const calA = CALIBRATION_A[q.id];
    if (calA) {
      if (q.type === 'reaction') {
        q.media = { type: 'video', videoUrl: './videos/' + q.id + '.mp4', durationSec: calA.durationSec };
        q.onsetSec = calA.onsetSec;
        q.durationSec = calA.durationSec;
        if (q.cueActor) {
          q.cueActor.preX = calA.cueX; q.cueActor.preY = calA.cueY;
          q.cueActor.postX = calA.cueX; q.cueActor.postY = calA.cueY;
          if (calA.cueLabel) q.cueActor.label = calA.cueLabel;
        }
      } else if (q.type === 'hotspot') {
        q.media = { type: 'image', imageUrl: './images/' + q.id + '.jpg' };
        if (calA.env) q.env = Object.assign({}, q.env || {}, calA.env);
        if (calA.title) q.title = calA.title;
        if (calA.precursor) q.precursor = calA.precursor;
        if (calA.explanation) q.explanation = calA.explanation;
        if (calA.timeLimitSec) q.timeLimitSec = calA.timeLimitSec;
        else if (q.id.endsWith('_q6') || q.id.endsWith('_q7')) q.timeLimitSec = 25;
        if (Array.isArray(calA.hazards)) {
          q.hazards = JSON.parse(JSON.stringify(calA.hazards));
        } else {
          (q.hazards || []).forEach((hz) => {
            const hc = calA.hazards && calA.hazards[hz.id];
            if (hc) { hz.x = hc.x; hz.y = hc.y; hz.r = hc.r; }
          });
        }
      }
      cntA++;
    }

    // Form B (postVariant) — 완전 독립 사후 미디어 + 검수 좌표·타이밍!
    const calB = CALIBRATION_B[q.id];
    if (calB && q.postVariant) {
      const pv = q.postVariant;
      if (q.type === 'reaction') {
        pv.media = { type: 'video', videoUrl: './videos/' + q.id + '_post.mp4', durationSec: calB.durationSec };
        pv.onsetSec = calB.onsetSec;
        pv.durationSec = calB.durationSec;
        if (pv.cueActor) {
          pv.cueActor.preX = calB.cueX; pv.cueActor.preY = calB.cueY;
          pv.cueActor.postX = calB.cueX; pv.cueActor.postY = calB.cueY;
        }
      } else if (q.type === 'hotspot') {
        pv.media = { type: 'image', imageUrl: './images/' + q.id + '_post.jpg' };
        if (calB.title) pv.title = calB.title;
        if (calB.situation) pv.situation = calB.situation;
        if (calB.precursor) pv.precursor = calB.precursor;
        if (calB.explanation) pv.explanation = calB.explanation;
        if (calB.timeLimitSec) pv.timeLimitSec = calB.timeLimitSec;
        else if (q.id.endsWith('_q6') || q.id.endsWith('_q7')) pv.timeLimitSec = 25;
        if (Array.isArray(calB.hazards)) {
          pv.hazards = JSON.parse(JSON.stringify(calB.hazards));
        } else {
          (pv.hazards || []).forEach((hz) => {
            const hc = calB.hazards && calB.hazards[hz.id];
            if (hc) { hz.x = hc.x; hz.y = hc.y; hz.r = hc.r; }
          });
        }
      }
      cntB++;
    }
  });

  // 전용 연습 예시 2종
  const exDefs = CALIBRATION_EXAMPLES[vid] || [];
  (bank.examples && bank.examples[vid] || []).forEach((ex, idx) => {
    const def = exDefs[idx];
    if (!def) return;
    ex.title = def.title;
    ex.situation = def.situation;
    ex.precursor = def.precursor;
    ex.explanation = def.explanation;
    if (ex.type === 'reaction') {
      ex.media = { type: 'video', videoUrl: def.videoUrl, durationSec: def.durationSec };
      ex.onsetSec = def.onsetSec;
      ex.durationSec = def.durationSec;
      if (ex.cueActor) {
        ex.cueActor.preX = def.cueX; ex.cueActor.preY = def.cueY;
        ex.cueActor.postX = def.cueX; ex.cueActor.postY = def.cueY;
        ex.cueActor.label = def.cueLabel;
      }
    } else {
      ex.media = { type: 'image', imageUrl: def.imageUrl };
      ex.hazards = JSON.parse(JSON.stringify(def.hazards));
    }
    cntEx++;
  });
});

// 재촬영으로 시나리오가 더욱 현실화된 문항 텍스트 및 좌/우 보도 일치 동기화
const COPY_UPDATES = {
  taxi_q3: {
    title: '심야 상가도로 정차 택시 운전석 뒷자리 승객 문 열림 (개문사고/도어링)',
    precursor: '우측에 정차한 택시의 비상등과 뒷좌석 실내등이 켜져 하차 준비 중임을 알리고, 운전석 뒷자리(좌측 뒷문)가 차로 쪽으로 확 열립니다.',
    cueLabel: '우측 정차 택시에서 갑자기 열리는 운전석 뒷자리 승객문',
    postTitle: '[사후 동형] 빗길 야간 정차 택시 운전석 뒷자리 승객 문 열림 (도어링)',
    postPrecursor: '빗길 야간 우측 정차 택시의 비상등·실내등이 켜진 상태에서 운전석 뒷자리 승객이 우산을 들고 차로 쪽 뒷문을 엽니다.'
  },
  taxi_q4: {
    title: '야간 빗길 횡단보도 좌측 보도 보행자 돌발 횡단',
    precursor: '야간 빗길 난반사 속 전방 횡단보도 좌측 보도에서 보행자가 갑자기 차로로 뛰어듭니다.',
    postTitle: '[사후 동형] 황혼 횡단보도 좌측 보도 보행자 돌발 진입',
    postPrecursor: '해 질 녘 어두운 시야 속 전방 횡단보도 좌측 보도에서 보행자가 갑자기 횡단보도로 뛰어듭니다.'
  },
  taxi_q5: {
    postTitle: '[사후 동형] 스쿨존 아파트 출입구 우회전 중 A필러 사각 어린이 돌출',
    postPrecursor: '우측 보도에서 대기하던 빨간 조끼 어린이가 횡단보도로 갑자기 뛰어듭니다.'
  },
  gen_q1: {
    title: '전방 횡단보도 우측 보도 스마트폰 보행자 돌발 진입'
  },
  gen_q3: {
    title: '고속도로 선행차 급회피 직후 정면 정지 도로공사 차량·라바콘 출현',
    precursor: '앞선 SUV가 갑자기 좌측으로 급차선 변경하며 회피하는 순간, 정면 차로에 정지해 있던 노란 도로공사 차량과 라바콘이 드러납니다.',
    postTitle: '[사후 동형] 고속도로 선행차 급회피 직후 정면 정지 사고차량·운전자 출현 (비.트.밖.스.)',
    postPrecursor: '선행 승용차가 급히 좌측으로 피하자 정면 차로에 비상등을 켠 채 멈춰 선 고장 사고차량과 경고 중인 운전자가 나타납니다.'
  },
  gen_q5: {
    precursor: '젖은 노면과 어두운 시야 속 전방 횡단보도 우측 보도에서 어두운 복장의 보행자가 내 차로를 향해 건너오고 있습니다.'
  }
};

['bus', 'truck', 'taxi', 'general'].forEach((vid) => {
  (bank.vehicles[vid] || []).forEach((q) => {
    const cu = COPY_UPDATES[q.id];
    if (cu) {
      if (cu.title && !CALIBRATION_A[q.id]?.title) q.title = cu.title;
      if (cu.precursor && !CALIBRATION_A[q.id]?.precursor) q.precursor = cu.precursor;
      if (cu.cueLabel && q.cueActor) q.cueActor.label = cu.cueLabel;
      if (q.postVariant) {
        if (cu.postTitle && !CALIBRATION_B[q.id]?.title) q.postVariant.title = cu.postTitle;
        if (cu.postPrecursor && !CALIBRATION_B[q.id]?.precursor) q.postVariant.precursor = cu.postPrecursor;
      }
    }
  });
});

// v14.0.0: 전역 텍스트 정리 (사후 동형 / 예시 태그 / 장식 이모지 제거)
function cleanV14Copy(str) {
  return String(str || '')
    .replace(/^\[[^\]]+\]\s*/g, '')
    .replace(/\[(?:사후\s*동형|연습\s*체험|예시[^\]]*)\]\s*/g, '')
    .replace(/화성센터\s*시가지\s*상황\([^)]*\)(?:·\([^)]*\))*\s*:?\s*/g, '')
    .replace(/^(?:[:：·\-]\s*)+/, '')
    .replace(/[👀💡🎯💥🚨⚠️✅🟢🟡🟠🔴⏱️🚌🚛🚕🚗🎬📽️🔒]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
['bus', 'truck', 'taxi', 'general'].forEach((vid) => {
  (bank.examples[vid] || []).forEach((ex) => {
    ex.title = cleanV14Copy(ex.title);
    ex.precursor = cleanV14Copy(ex.precursor);
    ex.explanation = cleanV14Copy(ex.explanation);
    if (CALIBRATION_EXAMPLES[vid]) {
      const ce = CALIBRATION_EXAMPLES[vid].find((item) =>
        (ex.media && ((item.videoUrl && ex.media.videoUrl === item.videoUrl) || (item.imageUrl && ex.media.imageUrl === item.imageUrl)))
      );
      if (ce && ce.timeLimitSec) ex.timeLimitSec = ce.timeLimitSec;
      if (ce && Array.isArray(ce.hazards)) ex.hazards = JSON.parse(JSON.stringify(ce.hazards));
    }
  });
  (bank.vehicles[vid] || []).forEach((q) => {
    const calA = CALIBRATION_A[q.id] || {};
    const calB = CALIBRATION_B[q.id] || {};
    if (calA.title) q.title = calA.title;
    if (calA.precursor) q.precursor = calA.precursor;
    if (calA.explanation) q.explanation = calA.explanation;
    q.title = cleanV14Copy(q.title);
    q.precursor = cleanV14Copy(q.precursor);
    q.explanation = cleanV14Copy(q.explanation);
    if (q.postVariant) {
      if (calB.title) q.postVariant.title = calB.title;
      if (calB.situation) q.postVariant.situation = calB.situation;
      if (calB.precursor) q.postVariant.precursor = calB.precursor;
      if (calB.explanation) q.postVariant.explanation = calB.explanation;
      q.postVariant.title = cleanV14Copy(q.postVariant.title || q.title);
      q.postVariant.precursor = cleanV14Copy(q.postVariant.precursor || q.precursor);
      q.postVariant.explanation = cleanV14Copy(q.postVariant.explanation || q.explanation);
    }
  });
});

bank.version = '15.2.0';
bank.updatedAt = '2026-12-16';

fs.writeFileSync(qPath, JSON.stringify(bank, null, 2), 'utf8');
const dqContent =
  '/**\n' +
  ' * 화성교통안전체험교육센터 4대 과정(버스·화물·택시·일반) 실전 위험예측 기본 문항 데이터 (v13.0.0 Form A 40 + Form B 40 + 전용 예시 8 = 88종 완전체)\n' +
  ' */\n' +
  '(function () {\n' +
  '  window.DEFAULT_QUESTION_BANK = ' + JSON.stringify(bank, null, 2) + ';\n' +
  '})();\n';
fs.writeFileSync(dqPath, dqContent, 'utf8');
console.log('[OK] Calibrated Form A: ' + cntA + '/40, Form B: ' + cntB + '/40, Dedicated Examples: ' + cntEx + '/8 (Total 88/88, v' + bank.version + ')');
