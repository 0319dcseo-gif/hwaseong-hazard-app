/**
 * 화성교통안전체험교육센터 차세대 위험예측훈련 시스템 (HPT v2.0) — 환경 설정 파일
 *
 * [배포 후 입력할 항목]
 * 1. API_URL: Google Apps Script 웹 앱 배포 URL (https://script.google.com/macros/s/.../exec)
 * 2. SPREADSHEET_URL: 연결된 구글 스프레드시트 편집 URL (관리자 페이지 바로가기용)
 * 3. ADMIN_PASSWORD: 관리자 페이지(🔒) 접속 비밀번호
 */
window.HAZARD_CONFIG = {
  CENTER_NAME: 'TS 화성교통안전체험교육센터',
  APP_TITLE: '차종별 실전 위험예측훈련 (HPT)',
  VERSION: '17.0.1',

  // 1단계 Apps Script 배포 후 발급받은 웹 앱 URL을 아래에 붙여넣으세요.
  API_URL: 'https://script.google.com/macros/s/AKfycbwAlS4jNRqKW6LZ5YK6JqmaGBSSE6YKR7oFb_ZIlAjz_qTjrkiAXSBNIJ9_dmTEA1yR/exec',

  // 구글 스프레드시트 원본 주소 (관리자 페이지 [구글 시트 열기] 버튼용)
  SPREADSHEET_URL: 'https://docs.google.com/spreadsheets/d/1i3wM4nyt0Yko0hMALjcTvq4GuNZKpwoo8LuU5vW6BlA/edit?gid=384343419#gid=384343419',

  // 관리자 페이지 비밀번호는 공개 저장소 보안 강화를 위해 평문을 제거하고 SHA-256 해시로 검증합니다.
  // (Apps Script 확장 > 스크립트 속성 ADMIN_PASSWORD 에는 실제 비밀번호를 저장해 일치시키세요.)
  ADMIN_PASSWORD: '',
  ADMIN_PASSWORD_HASH: '78c0781a0697b8212d21711580c2c60616f80ab66ec717ecdbb8200be03407f8',

  // 기본 훈련 설정값 (관리자 페이지 [문항·설정 관리] 탭에서 실시간 변경 가능)
  DEFAULT_SETTINGS: {
    reactionDurationSec: 5.6,       // 1~5번 동적 인지반응 문항 재생 시간(초) — 전조 확인 및 반응 골든타임
    hotspotTimeLimitSec: 25,        // 6~10번 위험위치 클릭 문항 제한시간(초)
    maxEarlyClicksAllowed: 1,       // 위험 발생 전 성급한 클릭 허용 횟수 (초과 시 해당 문항 오답)
    extraHotspotClicksAllowed: 1,   // 정답 개수 외 추가 터치 허용 여유 횟수 (무작위 난사 방지)
    showFeedbackOnPre: false,       // 교육전(pre) 평가 시 문항별 정답·결과 완전 비공개 (교육후 스포일러 차단)
    showFeedbackOnPost: true,       // 교육후(post) 훈련 시 문항별 정답 및 종합 결과지 공개
    requireAgeGroup: true           // 입실 시 연령대 버튼 선택 표시 여부
  },

  // 지원 차종(교육과정) 정의
  VEHICLES: [
    {
      id: 'bus',
      name: '버스 과정',
      shortName: '버스',
      icon: '🚌',
      color: '#2563eb',
      desc: '정류장 승하차 · 내륜차/리어스윙 · 우측 이륜차 사각 · 차내 전도 예방'
    },
    {
      id: 'truck',
      name: '화물 과정',
      shortName: '화물',
      icon: '🚛',
      color: '#ea580c',
      desc: '고속도로 합류/낙하물 · 터널 정체 · 전방 하단 언더미러 사각 · 2차 사고'
    },
    {
      id: 'taxi',
      name: '택시 과정',
      shortName: '택시',
      icon: '🚕',
      color: '#d97706',
      desc: '승하차 개문사고(도어링) · 딜레마존 · 심야 유흥가 · 급차로 변경 사각'
    },
    {
      id: 'general',
      name: '일반·승용 과정',
      shortName: '일반',
      icon: '🚗',
      color: '#059669',
      desc: '우회전 일시정지 · 스쿨존 · 야간 빗길 · PM(킥보드) · ADAS 과신 주의'
    }
  ],

  // 시야 영역 분류 메타데이터
  ZONES: {
    front: { label: '전방 주시 영역', short: '전방', color: '#3b82f6' },
    right_blind: { label: '우측 사각·보도', short: '우측사각', color: '#ef4444' },
    left_blind: { label: '좌측·대향차선', short: '좌측/대향', color: '#f59e0b' },
    mirror: { label: '사이드·룸미러(후방)', short: '미러(후방)', color: '#8b5cf6' }
  }
};
