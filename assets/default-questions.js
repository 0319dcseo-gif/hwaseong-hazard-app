/**
 * 화성교통안전체험교육센터 4대 과정(버스·화물·택시·일반) 실전 위험예측 기본 문항 데이터 (v13.0.0 Form A 40 + Form B 40 + 전용 예시 8 = 88종 완전체)
 */
(function () {
  window.DEFAULT_QUESTION_BANK = {
  "version": "15.1.0",
  "updatedAt": "2026-12-15",
  "vehicles": {
    "bus": [
      {
        "id": "bus_q1",
        "no": 1,
        "type": "reaction",
        "title": "정류장 진입 중 스마트폰 보행자 차도 발디딤",
        "env": {
          "weather": "day",
          "road": "bus_stop",
          "turnSignal": "right",
          "speedKmh": 35
        },
        "durationSec": 4.6,
        "onsetSec": 1.7,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "ped_phone",
          "preX": 0.82,
          "preY": 0.56,
          "postX": 0.82,
          "postY": 0.56,
          "label": "스마트폰 보며 차도로 내려서는 승객",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "bus_shelter",
            "x": 0.83,
            "y": 0.48
          },
          {
            "kind": "car_ahead",
            "x": 0.56,
            "y": 0.44
          }
        ],
        "explanation": "정류장 진입 시 버스를 보지 않고 스마트폰을 본 채 연석 아래 차도로 미리 내려서는 승객이 많습니다. 진입 30m 전부터 감속 및 경음기·방어 제동 준비가 필수입니다.",
        "situation": "시속 35km/h · 우측 깜빡이 켜고 버스정류장 진입 중",
        "precursor": "정류장 표지판 앞에서 보행자가 고개를 푹 숙인 채 밝게 켜진 스마트폰만 보며 연석 끝으로 걸어 나오는 전조 자세가 보입니다.",
        "pptRef": "화성센터 시가지 상황(6) · 정류장 접근 & 승객·바퀴 전조",
        "factorTags": [
          "정류장 스마트폰 보행자 연석 하강",
          "진입 30m 전 감속·커버 브레이킹"
        ],
        "postVariant": {
          "title": "빗길 정류장 진입 중 우산 쓴 환승 승객 차도 돌출",
          "env": {
            "weather": "rain",
            "road": "bus_stop",
            "turnSignal": "right",
            "speedKmh": 35
          },
          "onsetSec": 1.5,
          "situation": "빗길 시속 35km/h · 우측 깜빡이 켜고 정류장 진입 중",
          "precursor": "빗길 정류장에서 우산을 깊게 숙여 쓴 승객이 버스를 보지 못한 채 연석 끝으로 걸어 내려옵니다.",
          "cueActor": {
            "kind": "ped_curb",
            "preX": 0.8,
            "preY": 0.56,
            "postX": 0.8,
            "postY": 0.56,
            "label": "빗길 우산 시야 가림 승객 차도 발디딤",
            "burstSec": 0.5
          },
          "explanation": "빗길에는 우산 때문에 승객의 좌우 시야가 좁아지고 제동거리도 1.5배 길어집니다. 정류장 30m 전 사전 감속과 방어 제동 준비가 필수입니다.",
          "factorTags": [
            "빗길 우산 시야 가림 보행자",
            "제동거리 증가 대비 사전 감속"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/bus_q1_post.mp4",
            "durationSec": 6
          },
          "durationSec": 6
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_q1.mp4",
          "durationSec": 4.6
        }
      },
      {
        "id": "bus_q2",
        "no": 2,
        "type": "reaction",
        "title": "우회전 진입 중 우측 사이드미러 배달 이륜차 급접근",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 25
        },
        "durationSec": 6.8,
        "onsetSec": 2,
        "hazardZone": "mirror",
        "riskType": "latent",
        "cueActor": {
          "kind": "mirror_moto_right",
          "preX": 0.93,
          "preY": 0.48,
          "postX": 0.93,
          "postY": 0.48,
          "label": "우측 사이드미러로 급격히 파고드는 배달 오토바이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "crosswalk",
            "x": 0.55,
            "y": 0.58
          },
          {
            "kind": "car_oncoming",
            "x": 0.4,
            "y": 0.45
          }
        ],
        "explanation": "대형버스는 우회전 시 내륜차 공간을 노리고 우측 틈새로 파고드는 이륜차 사고가 빈번합니다. 회전 직전 반드시 우측 사이드미러 하단까지 재확인해야 합니다.",
        "situation": "시속 25km/h · 교차로 우회전 진입 중 (우측 깜빡이 ON)",
        "precursor": "우회전으로 차체 우측 공간이 넓어지는 순간, 우측 사이드미러 뒤쪽에서 전조등을 켠 배달 오토바이가 연석 틈새로 빠르게 붙는 모습이 먼저 포착됩니다.",
        "pptRef": "화성센터 시가지 상황(2) · 대형차 우측 사각지대 & 횡단보도 보호",
        "factorTags": [
          "대형버스 우회전 내륜차·우측 사각",
          "우측 사이드미러 하단 재확인 필수"
        ],
        "postVariant": {
          "title": "교차로 우회전 시 우측 사각 PM(전동킥보드) 충돌 위험",
          "env": {
            "weather": "night",
            "road": "intersection",
            "turnSignal": "right",
            "speedKmh": 25
          },
          "onsetSec": 1,
          "situation": "야간 시속 25km/h · 교차로 우회전 진입 중 (우측 깜빡이 ON)",
          "precursor": "교차로 우회전 진입 중 우측 횡단보도 방면에서 전동킥보드가 직진 접근하며 내륜차 진로와 겹치는 순간을 포착하세요.",
          "cueActor": {
            "kind": "mirror_kickboard_right",
            "preX": 0.75,
            "preY": 0.5,
            "postX": 0.75,
            "postY": 0.5,
            "label": "야간 우측 사이드미러 사각으로 진입하는 전동킥보드",
            "burstSec": 0.48
          },
          "explanation": "대형버스 우회전 시 핸들을 꺾기 전 우측 사이드미러로 직진 전동킥보드·이륜차를 확인해 먼저 정지해야 합니다.",
          "factorTags": [
            "야간 우측 미러 전동킥보드 사각",
            "도로교통법 제27조 일시정지 후 우회전"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/bus_q2_post.mp4",
            "durationSec": 4.5
          },
          "durationSec": 4.5
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_q2.mp4",
          "durationSec": 6.8
        }
      },
      {
        "id": "bus_q3",
        "no": 3,
        "type": "reaction",
        "title": "정류장 출발 직전 차내 룸미러 승객 낙상 사고",
        "env": {
          "weather": "day",
          "road": "bus_stop",
          "turnSignal": "left",
          "speedKmh": 15
        },
        "durationSec": 4.7,
        "onsetSec": 1.9,
        "hazardZone": "mirror",
        "riskType": "visible",
        "cueActor": {
          "kind": "mirror_bus_passenger",
          "preX": 0.52,
          "preY": 0.22,
          "postX": 0.52,
          "postY": 0.22,
          "label": "차내 룸미러에 포착된 중문(하차문) 부근 이동·끼임 위험 승객",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          },
          {
            "kind": "car_ahead",
            "x": 0.55,
            "y": 0.46
          }
        ],
        "explanation": "출발 직전 차내 룸미러로 하차문 부근 승객 착석·넘어짐 여부를 확인해야 2차 인사사고를 막을 수 있습니다.",
        "situation": "시속 15km/h · 정류장 승하차 후 좌측 깜빡이 켜고 출발 중",
        "precursor": "전방 노선버스 정차 직후 상단 차내 룸미러 속 하차문 부근에서 승객이 균형을 잃고 넘어지는 순간을 포착하세요.",
        "pptRef": "화성센터 시가지 상황(6) · 정류장 출발 전 좌측 깜빡이 & 차내 확인",
        "factorTags": [
          "차내 룸미러 중문 승객 끼임·이동",
          "출발 전 문 닫힘·손잡이 파지 확인"
        ],
        "postVariant": {
          "title": "빗길 정류장 출발 직전 차내 룸미러 중문 부근 승객 이동",
          "env": {
            "weather": "rain",
            "road": "bus_stop",
            "turnSignal": "left",
            "speedKmh": 15
          },
          "onsetSec": 2.2,
          "situation": "빗길 시속 15km/h · 정류장 좌측 깜빡이 켜고 출발 직후",
          "precursor": "빗길에 바닥이 미끄러운 상태에서 차내 룸미러를 보면 중문(하차문) 쪽 승객이 손잡이를 놓친 채 움직이고 있습니다.",
          "cueActor": {
            "kind": "mirror_bus_passenger",
            "preX": 0.59,
            "preY": 0.25,
            "postX": 0.59,
            "postY": 0.25,
            "label": "빗길 차내 룸미러 중문 승객 미끄럼·끼임 위험",
            "burstSec": 0.48
          },
          "explanation": "버스 룸미러는 외부 후방이 아니라 차내 승객·중문 안전 확인용입니다. 출발 전 좌측 깜빡이 점등과 함께 룸미러로 중문 승객 착석을 확인하세요.",
          "factorTags": [
            "차내 룸미러 중문 승객 미끄럼 위험",
            "출발 2초 여유 확인 후 완속 출발"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/bus_q3_post.mp4",
            "durationSec": 5.5
          },
          "durationSec": 5.5
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_q3.mp4",
          "durationSec": 4.7
        }
      },
      {
        "id": "bus_q4",
        "no": 4,
        "type": "reaction",
        "title": "전방 택시 승객 발견 급정거 & 타이어 스키드",
        "env": {
          "weather": "rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 45
        },
        "durationSec": 4.9,
        "onsetSec": 1.8,
        "hazardZone": "front",
        "riskType": "visible",
        "cueActor": {
          "kind": "taxi_brake_ahead",
          "preX": 0.51,
          "preY": 0.52,
          "postX": 0.51,
          "postY": 0.52,
          "label": "보도 손님을 보고 방향지시등 없이 급제동하는 앞 택시",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "ped_waving",
            "x": 0.78,
            "y": 0.49
          },
          {
            "kind": "mirror_bus_passenger",
            "x": 0.5,
            "y": 0.085
          }
        ],
        "explanation": "교통위험학 핵심 사례: 우측 보도의 손님을 본 선행 택시는 방향지시등 없이 급제동합니다. 버스가 뒤늦게 급브레이크를 밟으면 추돌 또는 차내 승객 전도 중상해가 발생합니다.",
        "situation": "빗길 시속 45km/h · 도심 차로 직진 추종 주행 중",
        "precursor": "우측 보도블록 끝에서 빨간 옷 승객이 팔을 높이 흔들며 택시를 부르고, 앞 택시의 우측 깜빡이가 켜지며 우측으로 차체가 쏠리는 전조가 먼저 나타납니다.",
        "pptRef": "화성센터 시가지 상황(3)·(6) · 승객 손짓 급정거 & 주정차 금지",
        "factorTags": [
          "우측 승객 손짓 보고 선행 택시 급정거",
          "빗길 차간거리 확보·차내 전도 예방"
        ],
        "postVariant": {
          "title": "야간 시가지 교차로 모퉁이 선행 차량 갑작스런 급정차",
          "env": {
            "weather": "night",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 45
          },
          "onsetSec": 1.8,
          "situation": "야간 시속 45km/h · 시가지 교차로 모퉁이 접근 추종 중",
          "precursor": "교차로 모퉁이(5m 이내 주정차 금지구역)에서 보행자가 손을 흔들자 앞서가던 차량이 비상등 없이 급제동합니다.",
          "cueActor": {
            "kind": "stopped_brake_car",
            "preX": 0.5,
            "preY": 0.51,
            "postX": 0.5,
            "postY": 0.51,
            "label": "교차로 모퉁이 승객 탑승을 위해 급정지하는 선행차",
            "burstSec": 0.48
          },
          "explanation": "교차로 모퉁이 5m 이내는 6대 절대 주정차 금지구역이지만 돌발 승하차 급정거가 잦습니다. 전방 보행자의 손짓을 선행차보다 먼저 읽고 예비 제동하세요.",
          "factorTags": [
            "교차로 모퉁이 5m 불법 급정차",
            "전방 보행자 손짓 사전 예측"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/bus_q4_post.mp4",
            "durationSec": 5.2
          },
          "durationSec": 5.2
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_q4.mp4",
          "durationSec": 4.9
        }
      },
      {
        "id": "bus_q5",
        "no": 5,
        "type": "reaction",
        "title": "어린이보호구역 노면 위 어린이 돌발 횡단",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "durationSec": 5.5,
        "onsetSec": 2.5,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "child_from_van",
          "preX": 0.62,
          "preY": 0.6,
          "postX": 0.62,
          "postY": 0.6,
          "label": "정차 학원 승합차 앞에서 갑자기 뛰어나오는 어린이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.75,
            "y": 0.54
          },
          {
            "kind": "car_oncoming",
            "x": 0.39,
            "y": 0.47
          }
        ],
        "explanation": "어린이보호구역 서행 구간에서는 보도 경계 어린이가 방향을 틀어 차도로 뛰어드는 순간 즉시 정지해야 합니다.",
        "situation": "시속 30km/h · 어린이보호구역(스쿨존) 직진 통과 중",
        "precursor": "스쿨존 적색 노면 도로 우측에서 어린이가 차도로 갑자기 뛰어나오는 움직임을 포착하세요.",
        "pptRef": "화성센터 시가지 상황(5)·(7) · 통학버스 제51조 & 스쿨존 지그재그",
        "factorTags": [
          "어린이통학버스 적색 점멸등·STOP 표지",
          "도로교통법 제51조 일시정지·앞지르기 금지"
        ],
        "postVariant": {
          "title": "스쿨존 지그재그 무신호 횡단보도 강아지·어린이 동반 돌출",
          "env": {
            "weather": "dusk",
            "road": "school",
            "turnSignal": "none",
            "speedKmh": 30
          },
          "onsetSec": 1.3,
          "situation": "황혼 시속 30km/h · 어린이보호구역 지그재그 노면 무신호 횡단보도 접근",
          "precursor": "적색 포장·황색 지그재그 노면표시 끝 우측 보도에서 강아지가 먼저 뛰어나오며 뒤이어 어린이가 차도로 따라 뛰어듭니다.",
          "cueActor": {
            "kind": "dog_child_dash",
            "preX": 0.79,
            "preY": 0.67,
            "postX": 0.79,
            "postY": 0.67,
            "label": "강아지를 쫓아 무신호 횡단보도로 뛰어드는 어린이",
            "burstSec": 0.48
          },
          "ambient": [
            {
              "kind": "crosswalk",
              "x": 0.54,
              "y": 0.58
            },
            {
              "kind": "yellow_van",
              "x": 0.78,
              "y": 0.48
            }
          ],
          "explanation": "도로교통법 제27조 제7항: 어린이보호구역 무신호 횡단보도 앞에서는 보행자 유무와 관계없이 무조건 일시정지해야 합니다. 강아지가 나오면 어린이도 함께 튀어나옵니다.",
          "factorTags": [
            "스쿨존 지그재그 노면·무신호 횡단보도",
            "도로교통법 제27조 제7항 무조건 일시정지"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/bus_q5_post.mp4",
            "durationSec": 5.8
          },
          "durationSec": 5.8
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_q5.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "bus_q6",
        "no": 6,
        "type": "hotspot",
        "title": "교차로 우회전 내륜차·리어스윙 복합 위험 탐색",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.62,
            "y": 0.52,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "latent",
            "actor": "ped_curb",
            "label": "우측 연석 끝단 보행자 (내륜차 보도침범 위험)"
          },
          {
            "id": "h2",
            "x": 0.87,
            "y": 0.46,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_kickboard_right",
            "label": "우측 사이드미러 속 접근 전동킥보드"
          }
        ],
        "explanation": "대형버스 우회전 시에는 ①전방 횡단보도뿐 아니라 ②우측 연석 내륜차 궤적, ③우측 미러 이륜차/PM, ④좌측 후미 리어스윙(최대 60cm 바깥 돌출) 4대 사각을 동시에 점검해야 합니다.",
        "situation": "시속 20km/h · 사거리 교차로 우회전 진행 중 (우측 깜빡이 ON)",
        "precursor": "① 우측 연석 끝단 보행자 (내륜차 보도침범 위험) ② 우측 사이드미러 속 접근 전동킥보드 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(2) · A필러·대형차 사각지대 & 횡단보도",
        "factorTags": [
          "우회전 횡단보도 대기 보행자",
          "우측 미러 사각 전동킥보드"
        ],
        "postVariant": {
          "title": "빗길 교차로 우회전 보행자·이륜차 사각지대 탐색",
          "env": {
            "weather": "rain",
            "road": "intersection",
            "turnSignal": "right",
            "speedKmh": 20
          },
          "situation": "빗길 시속 20km/h · 교차로 우회전 횡단보도 앞 서행 중",
          "precursor": "빗길 교차로에서 우측 보도 보행자와 우측 사이드미러 사각의 배달 오토바이가 동시에 접근하고 있습니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "우측 횡단보도 진입 대기 보행자 (제27조 일시정지)",
              "x": 0.69,
              "y": 0.56,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "ped_phone"
            },
            {
              "id": "h2",
              "label": "우측 사이드미러 사각 파고드는 배달 오토바이",
              "x": 0.88,
              "y": 0.56,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_moto_right"
            }
          ],
          "factorTags": [
            "도로교통법 제27조 횡단보도 일시정지",
            "우측 미러 이륜차 내륜차 협착 주의"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/bus_q6_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "대형버스 우회전 시에는 ①전방 횡단보도뿐 아니라 ②우측 연석 내륜차 궤적, ③우측 미러 이륜차/PM, ④좌측 후미 리어스윙(최대 60cm 바깥 돌출) 4대 사각을 동시에 점검해야 합니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_q6.jpg"
        }
      },
      {
        "id": "bus_q7",
        "no": 7,
        "type": "hotspot",
        "title": "정류장 불법주정차로 인한 이격 정차 시 위험 탐색",
        "env": {
          "weather": "day",
          "road": "bus_stop",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.63,
            "y": 0.54,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "latent",
            "actor": "parked_suv_ped",
            "label": "정류장 앞 불법주정차 SUV 뒤 은폐 보행자"
          },
          {
            "id": "h2",
            "x": 0.94,
            "y": 0.48,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "이격된 틈새(우측 미러)로 파고드는 배달 이륜차"
          }
        ],
        "explanation": "버스정류소 10m 이내는 6대 절대 주정차 금지구역(황색복선·실선 구간)입니다. 불법주정차 차량 앞 보행자와 좌측으로 바퀴가 꺾인 출발 버스를 함께 예측해야 합니다.",
        "situation": "시속 20km/h · 정류장 불법주정차 때문에 보도와 떨어져 이격 정차 진입 중",
        "precursor": "① 정류장 앞 불법주정차 SUV 뒤 은폐 보행자 ② 이격된 틈새(우측 미러)로 파고드는 배달 이륜차 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(3)·(6)·(10) · 정류장 10m 주정차 금지 & 버스 바퀴",
        "factorTags": [
          "정류장 10m 불법주정차 사각 보행자",
          "우측 미러 틈새 접근 이륜차"
        ],
        "postVariant": {
          "title": "황혼 정류장 정차 버스 진출 전조 & 사각 보행자 탐색",
          "env": {
            "weather": "dusk",
            "road": "bus_stop",
            "turnSignal": "right",
            "speedKmh": 28
          },
          "situation": "황혼 시속 28km/h · 버스정류장 정차 구간 서행 접근 중",
          "precursor": "정류장 앞 정차 버스의 앞바퀴가 좌측으로 꺾이고 좌측 깜빡이가 켜져 진출 대기 중이며, 버스 앞쪽에서 환승 보행자가 무단횡단을 시도합니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "정차 버스 앞 사각지대 무단횡단 환승 보행자",
              "x": 0.64,
              "y": 0.59,
              "r": 0.105,
              "zone": "front",
              "riskType": "latent",
              "actor": "bus_front_ped"
            },
            {
              "id": "h2",
              "label": "좌측 사이드미러로 빠르게 추월 진입하는 차량",
              "x": 0.14,
              "y": 0.48,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_car_left_close"
            }
          ],
          "factorTags": [
            "버스 좌측 깜빡이·바퀴 꺾임 = 출발 전조",
            "버스 앞쪽 사각지대 환승 보행자 주의"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/bus_q7_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "버스정류소 10m 이내는 6대 절대 주정차 금지구역(황색복선·실선 구간)입니다. 불법주정차 차량 앞 보행자와 좌측으로 바퀴가 꺾인 출발 버스를 함께 예측해야 합니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_q7.jpg"
        }
      },
      {
        "id": "bus_q8",
        "no": 8,
        "type": "hotspot",
        "title": "정차 화물차 사각 보행자 · 전동킥보드 · 우측 미러 이륜차 탐색",
        "env": {
          "weather": "night",
          "road": "alley",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.43,
            "y": 0.55,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "truck_hidden_ped",
            "label": "주차 트럭 뒤 보행자"
          },
          {
            "id": "h2",
            "x": 0.64,
            "y": 0.54,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "kickboard_dark",
            "label": "전방 우측 무등화 전동킥보드"
          },
          {
            "id": "h3",
            "x": 0.9,
            "y": 0.43,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 배달 오토바이"
          }
        ],
        "explanation": "정차 대형차 주변에서는 전방 좌우 사각지대와 우측 미러 접근 이륜차를 동시에 확인해야 합니다.",
        "situation": "야간 시속 30km/h · 상가·이면도로 직진 주행 중",
        "precursor": "주차 트럭 뒤 보행자, 우측 무등화 전동킥보드, 우측 사이드미러 배달 오토바이 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(3) · 이면도로·아파트 입구 사각지대",
        "factorTags": [
          "주차 화물차 뒤 은폐 보행자",
          "야간 무등화 전동킥보드"
        ],
        "postVariant": {
          "title": "좌측 무단횡단 · 우측 차량 문열림 · 룸미러 승객 탐색",
          "env": {
            "weather": "night",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 22
          },
          "situation": "야간 시속 22km/h · 아파트 출입구 인접 편도 1차로 서행 중",
          "precursor": "좌측 보도 무단횡단 보행자, 우측 정차 승용차 문열림, 상단 룸미러 중문 승객 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.22,
              "y": 0.56,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "jaywalker_left",
              "label": "좌측 보도 무단횡단 보행자"
            },
            {
              "id": "h2",
              "x": 0.69,
              "y": 0.58,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "door_opening_car",
              "label": "우측 정차 승용차 문열림"
            },
            {
              "id": "h3",
              "x": 0.66,
              "y": 0.21,
              "r": 0.105,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_bus_passenger",
              "label": "상단 룸미러 중문 부근 승객"
            }
          ],
          "factorTags": [
            "아파트 출입구·교차로 모퉁이 5m 돌발",
            "정차차 개문 + 좌측 어두운 보행자"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/bus_q8_post.jpg"
          },
          "explanation": "편도 좁은 시가지 통과 시 좌우 돌발 보행자·개문 차량과 차내 룸미러 승객 움직임을 동시에 살펴야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_q8.jpg"
        }
      },
      {
        "id": "bus_q9",
        "no": 9,
        "type": "hotspot",
        "title": "스쿨존 축구공 · 추적 어린이 · 언더미러 사각 어린이 탐색",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.63,
            "y": 0.71,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "rolling_ball",
            "label": "전방 도로 굴러온 축구공"
          },
          {
            "id": "h2",
            "x": 0.76,
            "y": 0.58,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "child_chasing",
            "label": "우측 보도 공 쫓아오는 어린이"
          },
          {
            "id": "h3",
            "x": 0.78,
            "y": 0.24,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "under_mirror_child",
            "label": "우상단 언더미러 앞 어린이"
          }
        ],
        "explanation": "스쿨존 정차 전후에는 전방 노면, 보도, 전면 범퍼 아래 언더미러 사각을 함께 확인해야 합니다.",
        "situation": "시속 25km/h · 하교 시간 스쿨존 서행 주행 중",
        "precursor": "전방 도로 축구공, 우측 보도에서 뛰어오는 어린이, 우상단 언더미러 앞 어린이 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(5)·(7)·(9) · 스쿨존 지그재그 · 축구공 · 언더미러",
        "factorTags": [
          "스쿨존 굴러오는 축구공(어린이 전조)",
          "대형차 전방 언더미러 사각 어린이"
        ],
        "postVariant": {
          "title": "정차 통학버스 · 어린이와 반려견 · 언더미러 사각 어린이 탐색",
          "env": {
            "weather": "day",
            "road": "school",
            "turnSignal": "none",
            "speedKmh": 20
          },
          "situation": "시속 20km/h · 어린이보호구역 통학버스 정차 및 지그재그 구간",
          "precursor": "전방 어린이 통학버스, 우측 보도 어린이와 반려견, 우상단 언더미러 앞 어린이 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.36,
              "y": 0.47,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "yellow_van",
              "label": "전방 정차 어린이 통학버스"
            },
            {
              "id": "h2",
              "x": 0.74,
              "y": 0.62,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "dog_child_dash",
              "label": "우측 보도 어린이와 반려견"
            },
            {
              "id": "h3",
              "x": 0.88,
              "y": 0.19,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "under_mirror_child",
              "label": "우상단 언더미러 앞 어린이"
            }
          ],
          "factorTags": [
            "어린이통학버스 적색점멸등 = 일시정지",
            "강아지·어린이 동반 돌출 & 언더미러 확인"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/bus_q9_post.jpg"
          },
          "explanation": "스쿨존 통학버스 부근에서는 전방 정차차량, 보도 돌발 이동, 전면 범퍼 아래 언더미러 사각을 동시에 확인해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_q9.jpg"
        }
      },
      {
        "id": "bus_q10",
        "no": 10,
        "type": "hotspot",
        "title": "좌측 급끼어들기 · 차내 룸미러 승객 · 우산 보행자 · 우측 미러 이륜차 탐색",
        "env": {
          "weather": "rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 45
        },
        "timeLimitSec": 35,
        "hazards": [
          {
            "id": "h1",
            "x": 0.26,
            "y": 0.57,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "cutin_sedan",
            "label": "좌측 급끼어들기 승용차"
          },
          {
            "id": "h2",
            "x": 0.56,
            "y": 0.19,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_bus_passenger",
            "label": "상단 룸미러 입석 승객"
          },
          {
            "id": "h3",
            "x": 0.72,
            "y": 0.52,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_umbrella",
            "label": "우측 연석 우산 보행자"
          },
          {
            "id": "h4",
            "x": 0.92,
            "y": 0.39,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 배달 오토바이"
          }
        ],
        "explanation": "간선도로 주행 시 전방 좌우 차량·보행자와 차내 룸미러 승객, 우측 미러 사각 이륜차를 함께 살펴야 합니다.",
        "situation": "빗길 시속 45km/h · 우천 도심 간선도로 주행 중",
        "precursor": "좌측 급끼어들기 승용차, 상단 룸미러 입석 승객, 우측 우산 보행자, 우측 미러 오토바이 4곳을 모두 찾으세요.",
        "pptRef": "화성센터 시가지 상황(6)·(10) · 전용차로 끼어들기 & 차내 승객 안전",
        "factorTags": [
          "좌측 차로 불법 끼어들기 승용차",
          "차내 룸미러 하차 대기 승객 전도 위험"
        ],
        "postVariant": {
          "title": "좌측 급끼어들기 · 차내 룸미러 승객 · 우측 SUV 개문 · 전동킥보드 탐색",
          "env": {
            "weather": "night",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 50
          },
          "situation": "야간 시속 50km/h · 간선도로 버스전용차로 주행 중",
          "precursor": "좌측 급끼어들기 승용차, 상단 룸미러 승객, 우측 SUV 문열림, 전방 우측 전동킥보드 4곳을 모두 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.32,
              "y": 0.5,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "cutin_sedan",
              "label": "좌측 급끼어들기 승용차"
            },
            {
              "id": "h2",
              "x": 0.68,
              "y": 0.21,
              "r": 0.105,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_bus_passenger",
              "label": "상단 룸미러 중문 부근 승객"
            },
            {
              "id": "h3",
              "x": 0.65,
              "y": 0.48,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "door_opening_car",
              "label": "우측 정차 SUV 문열림"
            },
            {
              "id": "h4",
              "x": 0.89,
              "y": 0.54,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "kickboard_dark",
              "label": "전방 우측 무등화 전동킥보드"
            }
          ],
          "factorTags": [
            "전용차로 끼어들기 대비 선제 감속",
            "급브레이크 시 차내 승객 2차 부상 예방"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/bus_q10_post.jpg"
          },
          "explanation": "야간 시가지 정류장 주변에서는 끼어들기 차량, 차내 승객, 우측 개문과 킥보드를 동시에 살펴야 합니다.",
          "timeLimitSec": 35
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_q10.jpg"
        }
      }
    ],
    "truck": [
      {
        "id": "truck_q1",
        "no": 1,
        "type": "reaction",
        "title": "고속도로 선행 화물차 철재 파이프·적재물 연쇄 낙하",
        "env": {
          "weather": "day",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 85
        },
        "durationSec": 6.5,
        "onsetSec": 2.2,
        "hazardZone": "front",
        "riskType": "latent",
        "cueActor": {
          "kind": "falling_cargo",
          "preX": 0.52,
          "preY": 0.5,
          "postX": 0.52,
          "postY": 0.5,
          "label": "선행 화물차 적재함에서 도로로 떨어지는 대형 박스",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "cargo_truck_ahead",
            "x": 0.55,
            "y": 0.46
          },
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          }
        ],
        "explanation": "결속 불량 화물차에서 철재 파이프·타이어·박스가 아스팔트에 불꽃을 튀기며 튕겨 나올 때 급핸들을 꺾으면 대형 화물차 전복(롤오버)으로 이어집니다. 즉시 비상등 점등 및 직진 급감속이 원칙입니다.",
        "situation": "시속 85km/h · 고속도로 본선 선행 화물차 추종 주행 중",
        "precursor": "앞 화물차 적재함 위의 철재 파이프 다발과 나무 팔레트 박스가 결속이 풀려 좌우로 심하게 흔들리는 전조 징후가 먼저 보입니다.",
        "pptRef": "화성센터 시가지 상황(1) · 사고차·적재물 잔해물 회피 원칙",
        "factorTags": [
          "선행 화물차 적재물(파이프·박스) 낙하",
          "급핸들 전복 금지 · 비상등 직진 감속"
        ],
        "postVariant": {
          "title": "빗길 고속도로 선행 화물차 적재물 낙하 & 잔해물 회피",
          "env": {
            "weather": "rain",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 80
          },
          "onsetSec": 3.2,
          "situation": "빗길 시속 80km/h · 고속도로 선행 화물차 추종 주행 중",
          "precursor": "빗길 앞 화물차 적재함 덮개가 펄럭이며 철재 파이프와 박스가 차로 위로 떨어질 조짐이 보입니다.",
          "cueActor": {
            "kind": "falling_cargo",
            "preX": 0.62,
            "preY": 0.46,
            "postX": 0.62,
            "postY": 0.46,
            "label": "빗길 선행 화물차 낙하물·잔해물 돌발 출현",
            "burstSec": 0.5
          },
          "explanation": "빗길 대형화물차가 낙하물을 피하려 급핸들을 꺾으면 전복·잭나이프 사고가 발생합니다. 비상등 점등 후 직진 방향 제동이 원칙입니다.",
          "factorTags": [
            "빗길 적재물 낙하 · 잔해물 위험",
            "급조향 금지 · 비상등 직진 감속"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/truck_q1_post.mp4",
            "durationSec": 6.7
          },
          "durationSec": 6.7
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_q1.mp4",
          "durationSec": 6.5
        }
      },
      {
        "id": "truck_q2",
        "no": 2,
        "type": "reaction",
        "title": "고속도로 우측 합류구간 승용차 사각지대 무리한 진입",
        "env": {
          "weather": "day",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 80
        },
        "durationSec": 4.5,
        "onsetSec": 0.9,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "merging_car_right",
          "preX": 0.64,
          "preY": 0.48,
          "postX": 0.64,
          "postY": 0.48,
          "label": "가속차로 끝단에서 화물차 우측 사각으로 급진입하는 승용차",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "car_ahead",
            "x": 0.53,
            "y": 0.43
          },
          {
            "kind": "mirror_moto_right",
            "x": 0.935,
            "y": 0.44
          }
        ],
        "explanation": "화물차 조수석 하단 사각지대(B필러~전륜 옆)는 승용차가 통째로 가려집니다. IC 합류 구간 통과 전 미리 우측 가속차로 차량 유무를 살피고 방어 감속해야 합니다.",
        "situation": "시속 80km/h · 고속도로 IC 우측 합류구간 통과 중",
        "precursor": "우측 가속차로에서 나란히 달리던 승용차가 좌측 깜빡이를 켜고 본선으로 부드럽게 끼어들며 앞쪽에서 제동등을 점등합니다.",
        "pptRef": "화성센터 시가지 상황(2)·(4) · 합류차로 양보 & 대형화물차 우측 사각",
        "factorTags": [
          "고속도로 우측 합류차 사각 진입",
          "합류부 100m 전 선제 감속·차로 여유"
        ],
        "postVariant": {
          "title": "황혼 고속도로 우측 합류 승용차 감속 없는 무리한 진입",
          "env": {
            "weather": "dusk",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 80
          },
          "onsetSec": 2.8,
          "situation": "황혼 시속 80km/h · 고속도로 본선 우측 합류구간 통과 중",
          "precursor": "황혼 시간대 우측 가속차로의 승용차가 속도를 줄이지 않고 화물차 우측 사각지대 앞으로 파고듭니다.",
          "cueActor": {
            "kind": "merging_car_right",
            "preX": 0.66,
            "preY": 0.54,
            "postX": 0.66,
            "postY": 0.54,
            "label": "황혼 합류구간 우측 사각 진입 승용차",
            "burstSec": 0.55
          },
          "explanation": "화물차 우측 하단은 승용차가 완전히 가려지는 거대 사각지대입니다. 합류 표지판 확인 즉시 속도를 줄여 안전한 합류 공간을 열어주세요.",
          "factorTags": [
            "황혼 고속도로 합류차 우측 사각",
            "합류부 사전 감속 및 양보 운전"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/truck_q2_post.mp4",
            "durationSec": 6.3
          },
          "durationSec": 6.3
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_q2.mp4",
          "durationSec": 4.5
        }
      },
      {
        "id": "truck_q3",
        "no": 3,
        "type": "reaction",
        "title": "터널 진입 직후 암순응 구간 내 비상등 정체 후미 차량",
        "env": {
          "weather": "tunnel",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 80
        },
        "durationSec": 6,
        "onsetSec": 2,
        "hazardZone": "front",
        "riskType": "latent",
        "cueActor": {
          "kind": "tunnel_stopped_car",
          "preX": 0.52,
          "preY": 0.54,
          "postX": 0.52,
          "postY": 0.54,
          "label": "어두운 터널 내부에 비상등 켜고 완전 정지한 정체 꼬리 차량",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          }
        ],
        "explanation": "밝은 외부에서 터널로 진입할 때 약 2~3초간 시력이 급감(암순응)하며, 제동거리가 긴 적재 화물차는 터널 내 정체 후미 추돌 위험이 매우 큽니다. 진입 전 감속이 필수입니다.",
        "situation": "시속 80km/h · 고속도로 터널 진입 직후 암순응 구간",
        "precursor": "어두운 터널 안쪽 전방에 황색 유도등과 비상등을 점멸하며 완전히 멈춰 서 있는 정체 꼬리/사인카 차량이 시야에 급격히 가까워집니다.",
        "pptRef": "화성센터 시가지 상황(1)·(10) · 사고다발·터널 정체 & 비상등 알림",
        "factorTags": [
          "터널 암순응 구간 정체 후미 추돌",
          "진입 전 선글라스 해제·비상등·감속"
        ],
        "postVariant": {
          "title": "야간 고속도로 급정체 후미 비상등 차량 추돌 위험",
          "env": {
            "weather": "night",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 85
          },
          "onsetSec": 1.3,
          "situation": "야간 시속 85km/h · 고속도로 사고다발구간 직진 주행 중",
          "precursor": "어두운 고속도로 전방에서 비상등을 켠 채 완전히 멈춰 선 정체 후미 차량이 빠르게 가까워집니다.",
          "cueActor": {
            "kind": "tunnel_stopped_car",
            "preX": 0.61,
            "preY": 0.47,
            "postX": 0.61,
            "postY": 0.47,
            "label": "야간 고속도로 비상등 정체 후미 차량",
            "burstSec": 0.5
          },
          "explanation": "야간 고속도로에서는 정지 차량과의 거리 감각이 크게 둔해집니다. 전방 비상등이 보이면 즉시 비상등을 함께 켜 후속차에 알리고 감속하세요.",
          "factorTags": [
            "야간 고속도로 정체 후미 거리 착시",
            "비상등 연동 점등 · 충분한 안전거리"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/truck_q3_post.mp4",
            "durationSec": 6.8
          },
          "durationSec": 6.8
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_q3.mp4",
          "durationSec": 6
        }
      },
      {
        "id": "truck_q4",
        "no": 4,
        "type": "reaction",
        "title": "물류창고 출차 중 전방 언더미러 사각 작업자 진입",
        "env": {
          "weather": "day",
          "road": "urban",
          "turnSignal": "right",
          "speedKmh": 10
        },
        "durationSec": 5.5,
        "onsetSec": 1.2,
        "hazardZone": "mirror",
        "riskType": "latent",
        "cueActor": {
          "kind": "under_mirror_worker",
          "preX": 0.8,
          "preY": 0.3,
          "postX": 0.8,
          "postY": 0.3,
          "label": "전방 하단 사각거울(언더미러)에 나타난 범퍼 앞 보행 작업자",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "parked_suv_ped",
            "x": 0.33,
            "y": 0.52
          }
        ],
        "explanation": "고상 캡오버 화물차는 운전석 앞 유리만으로는 전방 1.5~2m 아래 보행자가 전혀 보이지 않습니다. 출발 직전 전방 언더미러 확인을 습관화해야 합니다.",
        "situation": "시속 10km/h · 물류현장 우회전 출발 중 (우측 깜빡이 ON)",
        "precursor": "높은 화물차 전면유리 너머로는 안 보이지만, 우측 상단 원형 전방 언더미러(사각거울) 안으로 작업자가 범퍼 바로 앞을 걸어 지나가는 모습이 보입니다.",
        "pptRef": "화성센터 시가지 상황(2) · 대형화물차 전방·우측 사각지대",
        "factorTags": [
          "대형화물차 전방 직하 언더미러 사각",
          "출발 전 경적·언더미러 2초 확인"
        ],
        "postVariant": {
          "title": "황혼 상가·하역장 출발 중 전방 언더미러 사각 보행자",
          "env": {
            "weather": "dusk",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 10
          },
          "onsetSec": 1,
          "situation": "황혼 시속 10km/h · 상가 하역장 정차 후 출발 직전",
          "precursor": "전방 창문으로는 보이지 않지만 상단 전방 언더미러에 범퍼 바로 앞을 지나가는 보행자가 포착됩니다.",
          "cueActor": {
            "kind": "under_mirror_worker",
            "preX": 0.76,
            "preY": 0.41,
            "postX": 0.76,
            "postY": 0.41,
            "label": "전방 언더미러 사각지대로 진입하는 보행자",
            "burstSec": 0.48
          },
          "explanation": "대형화물차 앞 범퍼 2.5m 이내는 운전석에서 육안으로 전혀 보이지 않습니다. 출발 전 언더미러 확인을 습관화해야 합니다.",
          "factorTags": [
            "대형차 앞 범퍼 2.5m 절대 사각지대",
            "출발 전 언더미러·사이드미러 360도 점검"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/truck_q4_post.mp4",
            "durationSec": 5.5
          },
          "durationSec": 5.5
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_q4.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "truck_q5",
        "no": 5,
        "type": "reaction",
        "title": "야간 고속도로 갓길 정차 고장차 앞 운전자 보행 (2차 사고 위험)",
        "env": {
          "weather": "night",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 85
        },
        "durationSec": 5.5,
        "onsetSec": 2,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "shoulder_driver_step",
          "preX": 0.67,
          "preY": 0.54,
          "postX": 0.67,
          "postY": 0.54,
          "label": "완전 정차된 갓길 고장차 앞에서 차로 쪽으로 걸어 나오는 운전자",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "shoulder_car",
            "x": 0.8,
            "y": 0.54
          },
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          }
        ],
        "explanation": "화성센터 핵심 [비.트.밖.스.]: 고장·사고 시 ①비상등 켜고 ②트렁크 열고 ③가드레일 밖 대피 ④스마트폰 신고(1588-2504/112/119). 도로교통법 시행규칙 제40조상 후방 접근차가 식별할 위치에 안전삼각대를 설치해야 하며, 통과 차량은 비상등 점등 후 서행하며 잔해물과 돌출 보행자를 경계해야 합니다.",
        "situation": "야간 시속 85km/h · 고속도로 본선 주행 중 우측 갓길 정차차량 접근",
        "precursor": "우측 갓길에 비상등과 안전삼각대를 세우고 완전히 멈춰 선 고장 승용차 앞쪽으로, 점검 중이던 운전자가 차로 가장자리로 걸어 나옵니다.",
        "pptRef": "화성센터 시가지 상황(1) · 갓길 사고차 · 비.트.밖.스. & 삼각대(제40조)",
        "factorTags": [
          "갓길 고장차·삼각대(제40조) & 돌출 운전자",
          "사고 시 비.트.밖.스. · 통과 시 비상등 서행"
        ],
        "postVariant": {
          "title": "주간 편도도로 갓길 사고차 잔해물 & 주변 사람 돌출 (비.트.밖.스.)",
          "env": {
            "weather": "day",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 75
          },
          "onsetSec": 2.6,
          "situation": "주간 시속 75km/h · 갓길 사고차량 및 안전삼각대 구간 통과 중",
          "precursor": "갓길에 비상등을 켜고 멈춘 사고 차량 뒤로 안전삼각대와 파편 잔해물이 보이고, 차체 앞에서 운전자가 차로 쪽으로 걸어 나옵니다.",
          "cueActor": {
            "kind": "shoulder_driver_step",
            "preX": 0.6,
            "preY": 0.53,
            "postX": 0.6,
            "postY": 0.53,
            "label": "갓길 사고차량 앞 사각에서 차로로 나오는 운전자",
            "burstSec": 0.52
          },
          "ambient": [
            {
              "kind": "shoulder_car",
              "x": 0.76,
              "y": 0.54
            },
            {
              "kind": "road_debris",
              "x": 0.66,
              "y": 0.57
            }
          ],
          "explanation": "주간이라도 갓길 사고차 주변에는 차량 잔해물이 떨어져 있고 운전자가 갑작스레 차로로 나올 수 있습니다. 비상등 점등·서행 통과 및 사고 시 [비.트.밖.스.] 대피가 생명선입니다.",
          "factorTags": [
            "갓길 사고차 잔해물 + 보행자 돌출",
            "비상등 서행 통과 & 비.트.밖.스. 원칙"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/truck_q5_post.mp4",
            "durationSec": 4.8
          },
          "durationSec": 4.8
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_q5.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "truck_q6",
        "no": 6,
        "type": "hotspot",
        "title": "고속도로 IC 분기점 급차로 변경 및 갓길 복합 위험",
        "env": {
          "weather": "day",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 80
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.42,
            "y": 0.54,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "cutin_sedan",
            "label": "출구를 놓쳐 1차로에서 대각선 급진입하는 승용차"
          },
          {
            "id": "h2",
            "x": 0.11,
            "y": 0.46,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "visible",
            "actor": "mirror_truck_left",
            "label": "좌측 사이드미러 밀착 주행 대형트럭 (급회피 불가)"
          }
        ],
        "explanation": "IC 분기점 앞 500m는 급끼어들기와 램프 정체가 동시에 발생합니다. 좌측 차로에 대형트럭이 나란히 있으면 급핸들 회피도 불가능하므로 사전 감속만이 유일한 해법입니다.",
        "situation": "시속 80km/h · 고속도로 IC 출구 분기점 통과 중",
        "precursor": "① 출구를 놓쳐 1차로에서 대각선 급진입하는 승용차 ② 좌측 사이드미러 밀착 주행 대형트럭 (급회피 불가) — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(1)·(2) · 분기점 급끼어들기 & 대형차 좌측 사각",
        "factorTags": [
          "IC 분기점 좌측 급끼어들기 승용차",
          "좌측 사이드미러 대형차 추월 접근"
        ],
        "postVariant": {
          "title": "빗길 고속도로 분기점 급차로변경 & 갓길 정차차 탐색",
          "env": {
            "weather": "rain",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 80
          },
          "situation": "빗길 시속 80km/h · 고속도로 분기점 구간 직진 주행 중",
          "precursor": "좌측에서 출구로 급히 끼어드는 차량과 우측 갓길 비상등 정차 차량이 동시에 위험을 형성합니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "좌측 차로에서 급히 끼어드는 승용차",
              "x": 0.37,
              "y": 0.52,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "latent",
              "actor": "cutin_sedan"
            },
            {
              "id": "h2",
              "label": "우측 갓길 비상등 정차 고장차량 (비.트.밖.스.)",
              "x": 0.68,
              "y": 0.52,
              "r": 0.11,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "shoulder_car"
            }
          ],
          "factorTags": [
            "빗길 분기점 끼어들기 제동거리 확보",
            "갓길 정차차 주변 잔해물·사람 경계"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/truck_q6_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "IC 분기점 앞 500m는 급끼어들기와 램프 정체가 동시에 발생합니다. 좌측 차로에 대형트럭이 나란히 있으면 급핸들 회피도 불가능하므로 사전 감속만이 유일한 해법입니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_q6.jpg"
        }
      },
      {
        "id": "truck_q7",
        "no": 7,
        "type": "hotspot",
        "title": "도심 교차로 우회전 대형화물차 4대 사각지대 탐색",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 15
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.78,
            "y": 0.31,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "under_mirror_child",
            "label": "전방 언더미러 속 범퍼 바로 앞 보행자"
          },
          {
            "id": "h2",
            "x": 0.705,
            "y": 0.63,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "child_chasing",
            "label": "점멸 신호에 뛰어 건너오는 우측 횡단보도 학생"
          }
        ],
        "explanation": "어린이는 체구가 작아 대형화물차 운전석에서 전혀 보이지 않으며, 활동적이고 충동적으로 도로에 뛰어듭니다. 횡단보도 앞 완전 일시정지와 언더미러 확인이 필수입니다.",
        "situation": "시속 15km/h · 도심 교차로 우회전 진입 중 (우측 깜빡이 ON)",
        "precursor": "① 전방 언더미러 속 범퍼 바로 앞 보행자 ② 점멸 신호에 뛰어 건너오는 우측 횡단보도 학생 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(2) · 대형차량 4대 사각지대 & 어린이 행동특성",
        "factorTags": [
          "대형화물차 전방 언더미러 사각 어린이",
          "우측 횡단보도 진입 어린이(행동특성)"
        ],
        "postVariant": {
          "title": "스쿨존 교차로 우회전 언더미러 & 강아지·어린이 탐색",
          "env": {
            "weather": "dusk",
            "road": "school",
            "turnSignal": "right",
            "speedKmh": 18
          },
          "situation": "황혼 시속 18km/h · 어린이보호구역 지그재그 횡단보도 우회전 중",
          "precursor": "우측 보도에서 강아지를 쫓는 어린이와 전방 언더미러 아래 사각지대 어린이가 동시에 접근합니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "전방 언더미러 하단 사각지대 어린이",
              "x": 0.73,
              "y": 0.43,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "under_mirror_child"
            },
            {
              "id": "h2",
              "label": "우측 보도에서 강아지 따라 나오는 어린이",
              "x": 0.78,
              "y": 0.65,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "latent",
              "actor": "dog_child_dash"
            }
          ],
          "factorTags": [
            "대형차 전방·우측 절대 사각지대",
            "스쿨존 무신호 횡단보도 무조건 일시정지"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/truck_q7_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "어린이는 체구가 작아 대형화물차 운전석에서 전혀 보이지 않으며, 활동적이고 충동적으로 도로에 뛰어듭니다. 횡단보도 앞 완전 일시정지와 언더미러 확인이 필수입니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_q7.jpg"
        }
      },
      {
        "id": "truck_q8",
        "no": 8,
        "type": "hotspot",
        "title": "도로공사 라바콘 · 중앙선 침범 SUV · 좌측 미러 추월차 탐색",
        "env": {
          "weather": "rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 60
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.66,
            "y": 0.43,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "road_cones",
            "label": "우측 도로공사 라바콘·신호수"
          },
          {
            "id": "h2",
            "x": 0.46,
            "y": 0.41,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "car_oncoming",
            "label": "중앙선 침범 마주 오는 SUV"
          },
          {
            "id": "h3",
            "x": 0.06,
            "y": 0.45,
            "r": 0.11,
            "altPoints": [
              {
                "x": 0.17,
                "y": 0.48,
                "r": 0.11
              }
            ],
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_truck_left",
            "label": "좌측 사이드미러·창밖 추월 승용차"
          }
        ],
        "explanation": "편도 1차로 공사 구간 통과 시 전방 공사물과 대향차 침범, 좌측 사각 추월차를 동시에 살펴야 합니다.",
        "situation": "빗길 시속 60km/h · 우천 도로 공사구간 접근 중",
        "precursor": "우측 공사 라바콘·신호수, 중앙선 침범 마주 오는 SUV, 좌측 사이드미러 추월차 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(10) · 사고다발구역 서행 & 중앙선 침범 대비",
        "factorTags": [
          "전방 도로공사 라바콘 차로 축소",
          "맞은편 불법 유턴 차량 중앙선 침범"
        ],
        "postVariant": {
          "title": "공사 라바콘 · 비보호 좌회전 차 · 언더미러 사각 보행자 탐색",
          "env": {
            "weather": "night",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 45
          },
          "situation": "야간 시속 45km/h · 사고다발구역 공사구간 접근 중",
          "precursor": "전방 공사 라바콘, 맞은편 비보호 좌회전 승용차, 우상단 언더미러 앞 보행자 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.68,
              "y": 0.49,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "road_cones",
              "label": "전방 우측 공사 라바콘·방호벽"
            },
            {
              "id": "h2",
              "x": 0.37,
              "y": 0.52,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "oncoming_left_turn",
              "label": "맞은편 비보호 좌회전 승용차"
            },
            {
              "id": "h3",
              "x": 0.91,
              "y": 0.24,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "under_mirror_worker",
              "label": "우상단 언더미러 범퍼 앞 보행자"
            }
          ],
          "factorTags": [
            "사고다발구역 안전거리 확보·서행",
            "공사구간 전방 차로축소 + 대향 좌회전"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/truck_q8_post.jpg"
          },
          "explanation": "교차로 공사 구간에서는 전방 통제시설과 맞은편 회전 차량, 우상단 언더미러 범퍼 앞 보행자를 동시에 확인해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_q8.jpg"
        }
      },
      {
        "id": "truck_q9",
        "no": 9,
        "type": "hotspot",
        "title": "골목 시장 손수레 · 후진 출차 SUV · 좌측 화물차 문열림 탐색",
        "env": {
          "weather": "day",
          "road": "alley",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.8,
            "y": 0.56,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "handcart_vendor",
            "label": "우측 시장 손수레 상인"
          },
          {
            "id": "h2",
            "x": 0.61,
            "y": 0.44,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "reversing_car",
            "label": "전방 후진등 점등 출차 SUV"
          },
          {
            "id": "h3",
            "x": 0.34,
            "y": 0.52,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "door_opening_car",
            "label": "좌측 정차 화물차 열린 문"
          }
        ],
        "explanation": "혼잡 시장·골목 구간에서는 우측 손수레와 전방 후진차, 좌측 개문 위험을 동시에 예측해야 합니다.",
        "situation": "시속 25km/h · 상가·전통시장 하역 혼잡 도로 서행 중",
        "precursor": "우측 시장 손수레 상인, 전방 후진등 켜진 출차 SUV, 좌측 화물차 열린 문 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(3)·(10) · 상가 주정차 구역 & 후진 차량",
        "factorTags": [
          "우측 상가 리어카·보행자 돌출",
          "전방 상가 출차 후진등 차량"
        ],
        "postVariant": {
          "title": "빗길 시장 손수레 · 좌측 승용차 문열림 · 언더미러 보행자 탐색",
          "env": {
            "weather": "rain",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 18
          },
          "situation": "빗길 시속 18km/h · 상가 밀집 이면도로 서행 중",
          "precursor": "우측 빗길 손수레 상인, 좌측 승용차 문열림, 우상단 언더미러 우산 보행자 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.81,
              "y": 0.72,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "handcart_vendor",
              "label": "우측 빗길 손수레 상인"
            },
            {
              "id": "h2",
              "x": 0.42,
              "y": 0.67,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "door_opening_car",
              "label": "좌측 정차 승용차 문열림"
            },
            {
              "id": "h3",
              "x": 0.85,
              "y": 0.23,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "under_mirror_worker",
              "label": "우상단 언더미러 우산 보행자"
            }
          ],
          "factorTags": [
            "보차혼용 이면도로 보행자 우선 서행",
            "불법주정차 개문(도어링) 사고 대비"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/truck_q9_post.jpg"
          },
          "explanation": "빗길 혼잡 이면도로에서는 좌우 개문과 손수레, 화물차 전면 언더미러 사각 보행자를 동시에 확인해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_q9.jpg"
        }
      },
      {
        "id": "truck_q10",
        "no": 10,
        "type": "hotspot",
        "title": "야간 저속 경운기 · 좌측 미러 접근차 · 갓길 보행자 · 대향 탑차 탐색",
        "env": {
          "weather": "night",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 65
        },
        "timeLimitSec": 35,
        "hazards": [
          {
            "id": "h1",
            "x": 0.53,
            "y": 0.42,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "slow_tractor",
            "label": "전방 초저속 어두운 경운기"
          },
          {
            "id": "h2",
            "x": 0.08,
            "y": 0.48,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_truck_left",
            "label": "좌측 사이드미러 고속 접근차"
          },
          {
            "id": "h3",
            "x": 0.69,
            "y": 0.49,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "dark_ped_shoulder",
            "label": "우측 갓길 어두운 옷 보행자"
          },
          {
            "id": "h4",
            "x": 0.35,
            "y": 0.4,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "car_oncoming",
            "label": "중앙선 침범 마주 오는 탑차"
          }
        ],
        "explanation": "야간 외곽 국도에서는 전방 저속 농기계와 갓길 보행자, 좌측 추월차 및 대향차를 동시에 경계해야 합니다.",
        "situation": "야간 시속 65km/h · 외곽 국도 직진 주행 중",
        "precursor": "전방 어두운 경운기, 좌측 미러 고속 접근차, 우측 갓길 보행자, 중앙선 침범 대향 탑차 4곳을 모두 찾으세요.",
        "pptRef": "화성센터 시가지 상황(1)·(10) · 야간 외곽국도 저속차 & 후방추돌",
        "factorTags": [
          "야간 미등 불량 저속 농기계 추돌",
          "후방 모니터·룸미러 고속 접근 차량"
        ],
        "postVariant": {
          "title": "갓길 고장차 · 운전자 하차 · 좌측 미러 추월차 · 공사 라바콘 탐색",
          "env": {
            "weather": "night_rain",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 55
          },
          "situation": "야간 빗길 시속 55km/h · 외곽 간선도로 주행 중",
          "precursor": "우측 갓길 고장차, 차로 경계 고장차 운전자, 좌측 미러 고속 추월차, 전방 공사 라바콘 4곳을 모두 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.77,
              "y": 0.49,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "shoulder_car",
              "label": "우측 갓길 고장차·안전삼각대"
            },
            {
              "id": "h2",
              "x": 0.67,
              "y": 0.43,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "shoulder_driver_step",
              "label": "갓길 차로 경계 고장차 운전자"
            },
            {
              "id": "h3",
              "x": 0.11,
              "y": 0.43,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_truck_left",
              "label": "좌측 사이드미러 고속 추월차"
            },
            {
              "id": "h4",
              "x": 0.48,
              "y": 0.44,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "road_cones",
              "label": "전방 차로 도로공사 라바콘"
            }
          ],
          "factorTags": [
            "야간 빗길 갓길 정차차 조기 인지",
            "급제동 전 후방 차량 간격 확인"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/truck_q10_post.jpg"
          },
          "explanation": "고속도로 갓길 사고·공사 동시 구간에서는 우측 고장차·운전자와 전방 공사물, 좌측 미러 추월차를 동시에 살펴야 합니다.",
          "timeLimitSec": 35
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_q10.jpg"
        }
      }
    ],
    "taxi": [
      {
        "id": "taxi_q1",
        "no": 1,
        "type": "reaction",
        "title": "승차 손님 발견 후 우측 차로 변경 중 이륜차 사각 출현",
        "env": {
          "weather": "day",
          "road": "urban",
          "turnSignal": "right",
          "speedKmh": 45
        },
        "durationSec": 6.3,
        "onsetSec": 3.5,
        "hazardZone": "mirror",
        "riskType": "latent",
        "cueActor": {
          "kind": "mirror_moto_right",
          "preX": 0.92,
          "preY": 0.61,
          "postX": 0.92,
          "postY": 0.61,
          "label": "우측 사이드미러로 빠르게 진입하는 오토바이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "ped_waving",
            "x": 0.79,
            "y": 0.52
          },
          {
            "kind": "car_ahead",
            "x": 0.54,
            "y": 0.45
          }
        ],
        "explanation": "교차로 모퉁이 5m·버스정류소 10m·횡단보도 10m 이내는 6대 절대 주정차 금지구역입니다. 손님 손짓을 보고 급히 우측 차로로 꺾기 전 우측 사이드미러 사각의 이륜차를 반드시 확인하세요.",
        "situation": "시속 45km/h · 우측 보도 손님 발견 후 우측 차로 변경 중 (우측 깜빡이 ON)",
        "precursor": "보도에서 손 흔드는 승객에게 시선이 쏠리기 쉽지만, 우측 사이드미러를 보면 뒤쪽에서 밝은 전조등을 켠 배달 오토바이가 빠르게 접근 중입니다.",
        "pptRef": "화성센터 시가지 상황(3)·(6) · 승객 손짓 우측 진입 & 6대 주정차 금지",
        "factorTags": [
          "승객 손짓 보고 급우측 진입 시 사각 이륜차",
          "6대 주정차 금지구역(5m·10m) 확인"
        ],
        "postVariant": {
          "title": "야간 정류장 부근 승객 손짓 우측 진입 중 전동킥보드 사각",
          "env": {
            "weather": "night",
            "road": "bus_stop",
            "turnSignal": "right",
            "speedKmh": 35
          },
          "onsetSec": 3.7,
          "situation": "야간 시속 35km/h · 승객 손짓 보고 우측 차로 변경 시도 중",
          "precursor": "야간 버스정류장 부근 승객에게 다가가려 우측 깜빡이를 켠 순간, 우측 사이드미러 사각에서 전동킥보드가 빠르게 올라옵니다.",
          "cueActor": {
            "kind": "mirror_kickboard_right",
            "preX": 0.7,
            "preY": 0.52,
            "postX": 0.7,
            "postY": 0.52,
            "label": "우측 사이드미러 사각으로 올라오는 전동킥보드",
            "burstSec": 0.48
          },
          "explanation": "정류장 10m 이내는 절대 주정차 금지구역이며, 승객을 태우려 우측으로 급선회할 때 사이드미러 사각 이륜차·PM과 충돌하는 사고가 매우 잦습니다.",
          "factorTags": [
            "정류장 10m 주정차 금지 & 안전한 승차 위치",
            "우측 미러 + 숄더체크 후 진입"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/taxi_q1_post.mp4",
            "durationSec": 7
          },
          "durationSec": 7
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_q1.mp4",
          "durationSec": 6.3
        }
      },
      {
        "id": "taxi_q2",
        "no": 2,
        "type": "reaction",
        "title": "교차로 딜레마존 맞은편 중앙선 침범 돌발 좌회전",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "none",
          "speedKmh": 50
        },
        "durationSec": 4.5,
        "onsetSec": 0.5,
        "hazardZone": "left_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "oncoming_left_turn",
          "preX": 0.65,
          "preY": 0.48,
          "postX": 0.65,
          "postY": 0.48,
          "label": "황색신호 변환 순간 맞은편에서 급좌회전하는 차량",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_signal",
            "x": 0.54,
            "y": 0.22
          },
          {
            "kind": "ped_curb",
            "x": 0.78,
            "y": 0.55
          }
        ],
        "explanation": "교차로 접근 시 맞은편 차량이 전조등을 켠 채 진로를 가로질러 진입하면 즉시 감속·방어제동해야 합니다.",
        "situation": "시속 50km/h · 도심 사거리 교차로 직진 진입 중 (전방 황색신호)",
        "precursor": "전방 교차로에서 흰색 SUV가 차로를 가로질러 진입하는 순간을 포착하세요.",
        "pptRef": "화성센터 시가지 상황(8)·(9) · 신호등 딜레마존 & 비보호 좌회전",
        "factorTags": [
          "교차로 딜레마존 맞은편 무리한 좌회전",
          "황색신호 정지 준비 & 비보호 좌회전 원칙"
        ],
        "postVariant": {
          "title": "회전교차로 진입 중 양보선 무시 급진입 차량 돌발 출현",
          "env": {
            "weather": "day",
            "road": "intersection",
            "turnSignal": "left",
            "speedKmh": 25
          },
          "onsetSec": 1.3,
          "situation": "시속 25km/h · 회전교차로 회전 주행 중 (회전 차량 통행 우선)",
          "precursor": "우측 진입로 역삼각형 양보 표시 앞에 있던 차량이 회전 차량(내 차)에게 양보하지 않고 그대로 밀고 들어옵니다.",
          "cueActor": {
            "kind": "roundabout_cutin",
            "preX": 0.72,
            "preY": 0.47,
            "postX": 0.72,
            "postY": 0.47,
            "label": "회전교차로 양보 표시 무시하고 급진입하는 차량",
            "burstSec": 0.5
          },
          "explanation": "화성센터 시가지 핵심 [회전교차로]: 회전 중인 차량이 우선이며 진입 시 좌측·진출 시 우측 깜빡이가 원칙이지만, 양보 의무를 모르는 진입 차량에 대비해 항상 서행·제동 준비를 해야 합니다.",
          "factorTags": [
            "회전교차로 양보(▽) 무시 진입 차량",
            "진입 좌측·진출 우측 깜빡이 & 서행 통과"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/taxi_q2_post.mp4",
            "durationSec": 4.8
          },
          "durationSec": 4.8
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_q2.mp4",
          "durationSec": 4.5
        }
      },
      {
        "id": "taxi_q3",
        "no": 3,
        "type": "reaction",
        "title": "심야 상가도로 정차 택시 운전석 뒷자리 승객 문 열림 (개문사고/도어링)",
        "env": {
          "weather": "night",
          "road": "alley",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "durationSec": 5.5,
        "onsetSec": 2.3,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "door_opening_car",
          "preX": 0.63,
          "preY": 0.51,
          "postX": 0.63,
          "postY": 0.51,
          "label": "우측 정차 택시에서 갑자기 열리는 운전석 뒷자리 승객문",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "car_oncoming",
            "x": 0.38,
            "y": 0.47
          },
          {
            "kind": "mirror_car_rear",
            "x": 0.5,
            "y": 0.085
          }
        ],
        "explanation": "실내등이나 브레이크등이 켜진 정차 차량은 언제든 문이 열릴 수 있습니다. 최소 1m 이상 측면 안전거리를 띄우거나 서행 통과해야 개문사고를 막을 수 있습니다.",
        "situation": "야간 시속 30km/h · 심야 상가·유흥가 도로 통과 중",
        "precursor": "우측에 정차한 택시의 비상등과 뒷좌석 실내등이 켜져 하차 준비 중임을 알리고, 운전석 뒷자리(좌측 뒷문)가 차로 쪽으로 확 열립니다.",
        "pptRef": "화성센터 시가지 상황(10) · 황색복선·실선 주정차 금지 & 개문사고",
        "factorTags": [
          "심야 불법주정차 차량 갑작스런 문 열림",
          "정차차 통과 시 1m 이상 측방 여유"
        ],
        "postVariant": {
          "title": "빗길 야간 정차 택시 운전석 뒷자리 승객 문 열림 (도어링)",
          "env": {
            "weather": "night_rain",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 25
          },
          "onsetSec": 3.4,
          "situation": "야간 빗길 시속 25km/h · 상가 이면도로 정차 차량 옆 통과 중",
          "precursor": "빗길 야간 우측 정차 택시의 비상등·실내등이 켜진 상태에서 운전석 뒷자리 승객이 우산을 들고 차로 쪽 뒷문을 엽니다.",
          "cueActor": {
            "kind": "door_opening_car",
            "preX": 0.62,
            "preY": 0.5,
            "postX": 0.62,
            "postY": 0.5,
            "label": "빗길 정차 차량 갑작스런 도어 개방",
            "burstSec": 0.45
          },
          "explanation": "빗길에는 탑승자가 비를 피하려 주변 확인 없이 급히 문을 여는 경우가 많습니다. 비상등·브레이크등이 켜진 정차차 옆을 지날 때는 반드시 1m 이상 거리를 두고 서행하세요.",
          "factorTags": [
            "빗길 정차차 실내등·비상등 = 개문 전조",
            "측방 1m 이상 이격 및 서행"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/taxi_q3_post.mp4",
            "durationSec": 5.5
          },
          "durationSec": 5.5
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_q3.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "taxi_q4",
        "no": 4,
        "type": "reaction",
        "title": "야간 빗길 횡단보도 좌측 보도 보행자 돌발 횡단",
        "env": {
          "weather": "night_rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 50
        },
        "durationSec": 5.8,
        "onsetSec": 2.7,
        "hazardZone": "left_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "jaywalker_left",
          "preX": 0.32,
          "preY": 0.51,
          "postX": 0.32,
          "postY": 0.51,
          "label": "야간 빗길 대향 전조등 불빛 사이로 뛰어드는 검은 옷 보행자",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "car_oncoming",
            "x": 0.39,
            "y": 0.46
          }
        ],
        "explanation": "야간 빗길에는 젖은 노면 난반사와 맞은편 전조등 눈부심(현혹)으로 좌측 무단횡단자가 직전까지 보이지 않습니다. 유흥가·역세권 야간 빗길은 규정속도보다 20% 이상 감속하세요.",
        "situation": "야간 빗길 시속 50km/h · 도심 간선도로 주행 중",
        "precursor": "야간 빗길 난반사 속 전방 횡단보도 좌측 보도에서 보행자가 갑자기 차로로 뛰어듭니다.",
        "pptRef": "화성센터 시가지 상황(8) · 야간 빗길 시야저하 & 무단횡단 예측",
        "factorTags": [
          "야간 빗길 난반사 어두운 옷 무단횡단",
          "빗길 20~50% 감속·중앙분리대 주시"
        ],
        "postVariant": {
          "title": "황혼 횡단보도 좌측 보도 보행자 돌발 진입",
          "env": {
            "weather": "dusk",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 50
          },
          "onsetSec": 1.2,
          "situation": "황혼 시속 50km/h · 간선도로 1차로 직진 주행 중",
          "precursor": "해 질 녘 어두운 시야 속 전방 횡단보도 좌측 보도에서 보행자가 갑자기 횡단보도로 뛰어듭니다.",
          "cueActor": {
            "kind": "jaywalker_left",
            "preX": 0.31,
            "preY": 0.52,
            "postX": 0.31,
            "postY": 0.52,
            "label": "황혼 시간대 좌측 중앙선 무단횡단 보행자",
            "burstSec": 0.48
          },
          "explanation": "일몰 직후 황혼(박명) 시간대는 보행자 사망사고가 가장 많이 발생하는 취약 시간대입니다. 전조등 조기 점등과 중앙선 측 사각 주시가 필수입니다.",
          "factorTags": [
            "일몰·황혼(박명) 시간대 보행자 시인성 급감",
            "전조등 조기 점등 & 선제 감속"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/taxi_q4_post.mp4",
            "durationSec": 4.6
          },
          "durationSec": 4.6
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_q4.mp4",
          "durationSec": 5.8
        }
      },
      {
        "id": "taxi_q5",
        "no": 5,
        "type": "reaction",
        "title": "아파트 단지 출구 우회전 중 우측 A필러 전동킥보드 출현",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 15
        },
        "durationSec": 5.2,
        "onsetSec": 1.9,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "kickboard_right_cross",
          "preX": 0.77,
          "preY": 0.51,
          "postX": 0.77,
          "postY": 0.51,
          "label": "우측 A필러 사각에서 인도를 타고 빠르게 진입하는 전동킥보드",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "crosswalk",
            "x": 0.56,
            "y": 0.6
          },
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          }
        ],
        "explanation": "아파트 단지 출입구·교차로 모퉁이는 A필러 사각지대에 사람·자전거·킥보드가 완전히 가려집니다. 고개를 앞뒤로 움직여 A필러 뒤를 확인하고 횡단보도 앞 일시정지하세요.",
        "situation": "시속 15km/h · 단지/골목 출구에서 대로변 우회전 진입 중 (우측 깜빡이 ON)",
        "precursor": "전방 횡단보도 우측 보도 방향(우측 A필러 부근)에서 전동킥보드가 속도를 줄이지 않고 횡단보도로 미끄러지듯 진입해 들어옵니다.",
        "pptRef": "화성센터 시가지 상황(2)·(3) · A필러 사각지대 & 아파트 출입구",
        "factorTags": [
          "아파트 출구 A필러 사각 전동킥보드",
          "고개 움직여 A필러 사각 해소·일시정지"
        ],
        "postVariant": {
          "title": "스쿨존 아파트 출입구 우회전 중 A필러 사각 어린이 돌출",
          "env": {
            "weather": "day",
            "road": "school",
            "turnSignal": "right",
            "speedKmh": 20
          },
          "onsetSec": 3.3,
          "situation": "시속 20km/h · 아파트 단지 인접 스쿨존 지그재그 구간 우회전 중",
          "precursor": "우측 보도에서 대기하던 빨간 조끼 어린이가 횡단보도로 갑자기 뛰어듭니다.",
          "cueActor": {
            "kind": "dog_child_dash",
            "preX": 0.64,
            "preY": 0.51,
            "postX": 0.64,
            "postY": 0.51,
            "label": "아파트 출입구 A필러 사각에서 나오는 강아지와 어린이",
            "burstSec": 0.48
          },
          "explanation": "아파트 단지 출입구와 스쿨존이 맞물린 곳에서는 A필러에 어린이가 완벽히 가려집니다. 지그재그 노면 확인 즉시 서행하고 횡단보도 앞 완전 일시정지하세요.",
          "factorTags": [
            "A필러 사각지대 + 어린이 돌출 특성",
            "아파트 출구·스쿨존 무조건 일시정지"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/taxi_q5_post.mp4",
            "durationSec": 6.2
          },
          "durationSec": 6.2
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_q5.mp4",
          "durationSec": 5.2
        }
      },
      {
        "id": "taxi_q6",
        "no": 6,
        "type": "hotspot",
        "title": "정류장 정차 버스 앞 무단횡단 & 우측 미러 이륜차 탐색",
        "env": {
          "weather": "day",
          "road": "urban",
          "turnSignal": "right",
          "speedKmh": 15
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.62,
            "y": 0.51,
            "r": 0.105,
            "zone": "front",
            "riskType": "latent",
            "actor": "bus_front_ped",
            "label": "전방 정차 시내버스 앞에서 고개 내미는 무단횡단자"
          },
          {
            "id": "h2",
            "x": 0.94,
            "y": 0.65,
            "r": 0.115,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러로 차와 보도 사이를 파고드는 배달 오토바이"
          }
        ],
        "explanation": "정차 버스의 우측/비상등은 승하차 중, 좌측 깜빡이와 좌측으로 꺾인 바퀴는 진출 대기 신호입니다. 정류장 앞쪽 사각지대 무단횡단 보행자와 우측 이륜차를 동시에 경계하세요.",
        "situation": "시속 15km/h · 보도 승하차 정차 접근 중 (우측 깜빡이 ON)",
        "precursor": "① 전방 정차 시내버스 앞에서 고개 내미는 무단횡단자 ② 우측 사이드미러로 차와 보도 사이를 파고드는 배달 오토바이 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(6) · 버스 바퀴 꺾임/깜빡이 & 버스 앞 무단횡단",
        "factorTags": [
          "정차 버스 앞 사각지대 무단횡단",
          "우측 미러 사각 통과 이륜차"
        ],
        "postVariant": {
          "title": "빗길 정류장 정차 버스 진출 전조 & 후속차 탐색",
          "env": {
            "weather": "rain",
            "road": "bus_stop",
            "turnSignal": "none",
            "speedKmh": 32
          },
          "situation": "빗길 시속 32km/h · 정차 버스 옆 통과 중",
          "precursor": "정차 버스의 앞바퀴가 좌측으로 꺾이고 버스 앞 사각에서 보행자가 나오려 하며, 룸미러 후속차가 바짝 따라옵니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "정차 버스 앞 사각지대 무단횡단 보행자",
              "x": 0.61,
              "y": 0.5,
              "r": 0.105,
              "zone": "front",
              "riskType": "latent",
              "actor": "bus_front_ped"
            },
            {
              "id": "h2",
              "label": "룸미러에 바짝 붙어오는 후속 차량 (급제동 추돌 위험)",
              "x": 0.75,
              "y": 0.23,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_car_rear"
            }
          ],
          "factorTags": [
            "정차 버스 바퀴·깜빡이 진출 전조",
            "앞 사각 무단횡단 + 후방 추돌 동시 대비"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/taxi_q6_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "정차 버스의 우측/비상등은 승하차 중, 좌측 깜빡이와 좌측으로 꺾인 바퀴는 진출 대기 신호입니다. 정류장 앞쪽 사각지대 무단횡단 보행자와 우측 이륜차를 동시에 경계하세요."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_q6.jpg"
        }
      },
      {
        "id": "taxi_q7",
        "no": 7,
        "type": "hotspot",
        "title": "심야 먹자골목·유흥가 복합 위험 탐색",
        "env": {
          "weather": "night",
          "road": "alley",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.68,
            "y": 0.56,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "drunk_ped",
            "label": "차도 가장자리에 비틀거리며 앉아/서 있는 취객"
          },
          {
            "id": "h2",
            "x": 0.37,
            "y": 0.55,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "latent",
            "actor": "open_door_taxi",
            "label": "좌측 정차 차량의 반쯤 열린 뒷문(도어링 위험)"
          }
        ],
        "explanation": "심야 유흥가에서는 뒤차의 재촉에 흔들리지 말고 노면 위 스텔스 취객(누워 있거나 쪼그려 앉은 보행자)과 정차 차량 문 열림을 최우선 경계해야 합니다.",
        "situation": "야간 시속 25km/h · 심야 먹자골목 서행 주행 중",
        "precursor": "① 차도 가장자리에 비틀거리며 앉아/서 있는 취객 ② 좌측 정차 차량의 반쯤 열린 뒷문(도어링 위험) — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(3)·(10) · 심야 불법주정차(황색복선) & 개문·취객",
        "factorTags": [
          "심야 유흥가 우측 취객 차도 진입",
          "좌측 불법정차 택시 개문(도어링)"
        ],
        "postVariant": {
          "title": "심야 빗길 유흥가 보행자 & 후진 출차 차량 탐색",
          "env": {
            "weather": "night_rain",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 20
          },
          "situation": "심야 빗길 시속 20km/h · 상가 먹자골목 서행 중",
          "precursor": "좌측 상가 앞 후진등을 켠 출차 차량과 우측 보도에서 비틀거리는 보행자가 동시에 보입니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "전방 좌측 후진등 켜고 나오는 출차 차량",
              "x": 0.34,
              "y": 0.54,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "reversing_car"
            },
            {
              "id": "h2",
              "label": "우측 상가 앞 차도로 발 딛는 심야 보행자",
              "x": 0.7,
              "y": 0.51,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "latent",
              "actor": "drunk_ped"
            }
          ],
          "factorTags": [
            "심야 빗길 후진등(백색등) 즉시 포착",
            "취객·우산 보행자 예측 불가 행동 대비"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/taxi_q7_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "심야 유흥가에서는 뒤차의 재촉에 흔들리지 말고 노면 위 스텔스 취객(누워 있거나 쪼그려 앉은 보행자)과 정차 차량 문 열림을 최우선 경계해야 합니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_q7.jpg"
        }
      },
      {
        "id": "taxi_q8",
        "no": 8,
        "type": "hotspot",
        "title": "급끼어들기 택시 · 스마트폰 보행자 · 우측 사각 오토바이 탐색",
        "env": {
          "weather": "day",
          "road": "bus_stop",
          "turnSignal": "right",
          "speedKmh": 25
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.39,
            "y": 0.52,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "cutin_sedan",
            "label": "전방 급끼어들기 주황색 택시"
          },
          {
            "id": "h2",
            "x": 0.72,
            "y": 0.49,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_phone",
            "label": "우측 연석 스마트폰 보행자"
          },
          {
            "id": "h3",
            "x": 0.92,
            "y": 0.54,
            "r": 0.12,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사각·미러 추월 오토바이"
          }
        ],
        "explanation": "도심 합류 구간에서는 급차선변경 차량과 우측 보도 보행자, 우측 미러 이륜차를 동시에 확인해야 합니다.",
        "situation": "시속 25km/h · 역세권 호출 승객 탑승지 진입 중 (우측 깜빡이 ON)",
        "precursor": "전방 급끼어들기 택시, 우측 연석 스마트폰 보행자, 우측 사각·미러 오토바이 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(3)·(6)·(10) · 정류장 10m 주정차 금지 & 차선별 규정",
        "factorTags": [
          "우측 호출 스마트폰 보행자 돌출",
          "좌측 차로 급끼어들기 승용차"
        ],
        "postVariant": {
          "title": "좌측 A필러 사각 차량 · 횡단보도 보행자 · 우측 택시 개문 탐색",
          "env": {
            "weather": "dusk",
            "road": "bus_stop",
            "turnSignal": "right",
            "speedKmh": 26
          },
          "situation": "황혼 시속 26km/h · 역세권 황색실선 승하차 구간 접근 중",
          "precursor": "좌측 A필러 사각 승용차, 전방 횡단보도 보행자, 우측 정차 택시 문열림 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.24,
              "y": 0.5,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "mirror_truck_left",
              "label": "좌측 A필러 사각 침범 승용차"
            },
            {
              "id": "h2",
              "x": 0.49,
              "y": 0.48,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "luggage_ped",
              "label": "전방 횡단보도 보행자"
            },
            {
              "id": "h3",
              "x": 0.75,
              "y": 0.5,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "open_door_taxi",
              "label": "우측 정차 택시 승객 하차·개문"
            }
          ],
          "factorTags": [
            "황색실선·복선 주정차 금지 규정 준수",
            "우측 개문 + 좌측 추월차 동시 경계"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/taxi_q8_post.jpg"
          },
          "explanation": "야간 교차로 진출 시 좌측 A필러 사각 차량과 전방 보행자, 우측 정차 택시 승객 하차를 동시에 확인해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_q8.jpg"
        }
      },
      {
        "id": "taxi_q9",
        "no": 9,
        "type": "hotspot",
        "title": "황색신호 급정거 차 · 우측 미러 오토바이 · 횡단보도 보행자 탐색",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 35
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.48,
            "y": 0.48,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "stopped_brake_car",
            "label": "황색신호 급정거 선행 승용차"
          },
          {
            "id": "h2",
            "x": 0.76,
            "y": 0.53,
            "r": 0.105,
            "altPoints": [
              {
                "x": 0.9,
                "y": 0.56,
                "r": 0.11
              }
            ],
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사각·미러 추월 오토바이"
          },
          {
            "id": "h3",
            "x": 0.94,
            "y": 0.52,
            "r": 0.115,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_curb",
            "label": "우측 횡단보도 진입 보행자"
          }
        ],
        "explanation": "교차로 황색신호 전환 시 선행차 급정거와 우측 미러 이륜차, 횡단보도 진입 보행자를 동시에 예측해야 합니다.",
        "situation": "시속 35km/h · 도심 사거리 교차로 우회전 접근 중 (우측 깜빡이 ON)",
        "precursor": "전방 급정거 승용차, 우측 사각·미러 오토바이, 우측 횡단보도 진입 보행자 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(4)·(8) · 딜레마존 & 회전교차로·교차로 우선권",
        "factorTags": [
          "교차로 딜레마존 급정지 선행차",
          "우측 미러 사각 통과 이륜차"
        ],
        "postVariant": {
          "title": "비보호 좌회전 차 · 우측 횡단보도 보행자 · 룸미러 후방 접근차 탐색",
          "env": {
            "weather": "night",
            "road": "intersection",
            "turnSignal": "none",
            "speedKmh": 38
          },
          "situation": "야간 시속 38km/h · 신호등 교차로(정지·비보호 표지) 접근 중",
          "precursor": "좌측 비보호 좌회전 승용차, 우측 횡단보도 진입 보행자, 룸미러 후방 상향등 차량 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.38,
              "y": 0.54,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "oncoming_left_turn",
              "label": "좌측 비보호 좌회전 진입 승용차"
            },
            {
              "id": "h2",
              "x": 0.85,
              "y": 0.54,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "ped_curb",
              "label": "우측 횡단보도 진입 보행자"
            },
            {
              "id": "h3",
              "x": 0.75,
              "y": 0.29,
              "r": 0.105,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "cutin_sedan",
              "label": "룸미러 후방 근접 상향등 차량"
            }
          ],
          "factorTags": [
            "황색신호 딜레마존 커버 브레이킹",
            "비보호 좌회전 대향차 + 횡단보도 보행자"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/taxi_q9_post.jpg"
          },
          "explanation": "교차로 진입 시 좌측 회전 차량, 우측 횡단보도 보행자와 룸미러 후방 근접 차량을 동시에 확인해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_q9.jpg"
        }
      },
      {
        "id": "taxi_q10",
        "no": 10,
        "type": "hotspot",
        "title": "룸미러 후방 접근차 · 빗물 포트홀 · 우산 보행자 · 우측 오토바이 탐색",
        "env": {
          "weather": "rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 40
        },
        "timeLimitSec": 35,
        "hazards": [
          {
            "id": "h1",
            "x": 0.46,
            "y": 0.22,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "cutin_sedan",
            "label": "룸미러 후방 근접 추종 차량"
          },
          {
            "id": "h2",
            "x": 0.48,
            "y": 0.52,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "pothole_puddle",
            "label": "전방 노면 빗물 대형 포트홀"
          },
          {
            "id": "h3",
            "x": 0.66,
            "y": 0.43,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_umbrella",
            "label": "우측 우산 쓰고 진입하는 보행자"
          },
          {
            "id": "h4",
            "x": 0.92,
            "y": 0.48,
            "r": 0.115,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사각·미러 배달 오토바이"
          }
        ],
        "explanation": "빗길 주행 시 후방 추종차와 노면 포트홀, 우측 보행자와 배달 오토바이를 함께 살펴야 합니다.",
        "situation": "빗길 시속 40km/h · 우천 상가도로 직진 주행 중",
        "precursor": "룸미러 후방 접근차, 전방 빗물 포트홀, 우측 우산 보행자, 우측 사각 배달 오토바이 4곳을 모두 찾으세요.",
        "pptRef": "화성센터 시가지 상황(10) · 빗길 노면 위험 & 안전거리 확보",
        "factorTags": [
          "빗길 깊은 물웅덩이·포트홀(수막현상)",
          "룸미러 후속차 근접 추돌 위험"
        ],
        "postVariant": {
          "title": "좌측 사각 SUV · 공사 바리케이드 · 택시 뒷문 열림 · 차도 진입 보행자 탐색",
          "env": {
            "weather": "night_rain",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 42
          },
          "situation": "야간 빗길 시속 42km/h · 도심 상가도로 직진 주행 중",
          "precursor": "좌측 사각 검은색 SUV, 전방 공사 바리케이드, 우측 택시 뒷문 열림, 차도 진입 보행자 4곳을 모두 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.21,
              "y": 0.5,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "mirror_truck_left",
              "label": "좌측 사각 추월 검은색 SUV"
            },
            {
              "id": "h2",
              "x": 0.5,
              "y": 0.5,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "road_cones",
              "label": "전방 빗길 도로공사 바리케이드"
            },
            {
              "id": "h3",
              "x": 0.67,
              "y": 0.51,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "open_door_taxi",
              "label": "우측 정차 택시 뒷문 열림"
            },
            {
              "id": "h4",
              "x": 0.87,
              "y": 0.51,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "drunk_ped",
              "label": "우측 택시 앞 차도 진입 보행자"
            }
          ],
          "factorTags": [
            "야간 빗길 공사구간 조기 발견",
            "차로 변경 전 좌측 미러 3초 확인"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/taxi_q10_post.jpg"
          },
          "explanation": "빗길 야간 도로공사·승하차 혼재 구간에서는 전방 바리케이드와 우측 개문·보행자, 좌측 추월 SUV를 동시에 살펴야 합니다.",
          "timeLimitSec": 35
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_q10.jpg"
        }
      }
    ],
    "general": [
      {
        "id": "gen_q1",
        "no": 1,
        "type": "reaction",
        "title": "전방 횡단보도 우측 보도 스마트폰 보행자 돌발 진입",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "durationSec": 5,
        "onsetSec": 1.2,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "ped_phone",
          "preX": 0.82,
          "preY": 0.43,
          "postX": 0.82,
          "postY": 0.43,
          "label": "우회전 횡단보도 우측에서 뛰어 들어오는 보행자",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "crosswalk",
            "x": 0.56,
            "y": 0.59
          },
          {
            "kind": "car_oncoming",
            "x": 0.4,
            "y": 0.46
          }
        ],
        "explanation": "도로교통법 제27조: 보행자가 횡단보도를 통행하고 있거나 통행하려고 하는 때에는 반드시 횡단보도 앞 정지선에서 일시정지해야 합니다. A필러에 가려진 보행자도 고개를 움직여 확인하세요.",
        "situation": "시속 20km/h · 교차로 우회전 횡단보도 진입 중 (우측 깜빡이 ON)",
        "precursor": "전방 횡단보도 우측 보도에서 스마트폰에 시선이 팔린 보행자가 좌우를 보지 않고 차도 쪽으로 걸음을 내딛고 있습니다.",
        "pptRef": "화성센터 시가지 상황(2) · 교차로 횡단보도 일시정지(제27조) & A필러",
        "factorTags": [
          "교차로 횡단보도 스마트폰 보행자 진입",
          "도로교통법 제27조 횡단보도 앞 일시정지"
        ],
        "postVariant": {
          "title": "회전교차로 진입 중 양보선 무시 급진입 승용차",
          "env": {
            "weather": "day",
            "road": "intersection",
            "turnSignal": "left",
            "speedKmh": 25
          },
          "onsetSec": 0.8,
          "situation": "시속 25km/h · 회전교차로 진입 후 회전 주행 중",
          "precursor": "우측 진입로 바닥의 역삼각형(▽ 양보) 표시에도 불구하고 진입 차량이 멈추지 않고 회전 차로로 끼어듭니다.",
          "cueActor": {
            "kind": "roundabout_cutin",
            "preX": 0.62,
            "preY": 0.4,
            "postX": 0.62,
            "postY": 0.4,
            "label": "회전교차로 양보(▽) 무시하고 급진입하는 차량",
            "burstSec": 0.5
          },
          "explanation": "①접근 서행 ②진입 좌측 깜빡이·회전차 양보 ③회전 중 멈추지 말고 서행 ④진출 우측 깜빡이·보행자 양보!",
          "factorTags": [
            "회전교차로 양보(▽) 무시 급진입",
            "진입 좌측·진출 우측 깜빡이 · 회전차 우선"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/gen_q1_post.mp4",
            "durationSec": 4.3
          },
          "durationSec": 4.3
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_q1.mp4",
          "durationSec": 5
        }
      },
      {
        "id": "gen_q2",
        "no": 2,
        "type": "reaction",
        "title": "이면도로 주차 차량 사이 어린이 돌발 출현",
        "env": {
          "weather": "day",
          "road": "alley",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "durationSec": 5,
        "onsetSec": 1.5,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "child_from_van",
          "preX": 0.55,
          "preY": 0.5,
          "postX": 0.55,
          "postY": 0.5,
          "label": "정차 어린이 통학버스 앞에서 차도로 뛰어나오는 어린이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.77,
            "y": 0.55
          },
          {
            "kind": "parked_suv_ped",
            "x": 0.31,
            "y": 0.49
          }
        ],
        "explanation": "도로교통법 제51조: 적색 점멸등이 켜진 어린이통학버스 옆을 지날 때는 반드시 일시정지 후 안전을 확인하고 서행해야 합니다(앞지르기 금지). 어린이는 체구가 작고 충동적으로 뛰어듭니다.",
        "situation": "시속 25km/h · 주거지 양측 주차 이면도로 통과 중",
        "precursor": "우측에 정차된 노란 승합차(비상등 점멸)로 인해 시야가 가려져 있으며, 차체 앞쪽 바닥 그림자와 함께 어린이가 상체를 숙여 뛰어나옵니다.",
        "pptRef": "화성센터 시가지 상황(5)·(7) · 어린이통학버스 제51조 & 어린이 행동특성",
        "factorTags": [
          "어린이통학버스 적색점멸등 앞 어린이 돌출",
          "도로교통법 제51조 일시정지·앞지르기 금지"
        ],
        "postVariant": {
          "title": "스쿨존 지그재그 무신호 횡단보도 강아지·어린이 동반 돌출",
          "env": {
            "weather": "dusk",
            "road": "school",
            "turnSignal": "none",
            "speedKmh": 25
          },
          "onsetSec": 2.6,
          "situation": "황혼 시속 25km/h · 어린이보호구역 지그재그 무신호 횡단보도 접근",
          "precursor": "적색 포장·황색 지그재그 노면 앞 우측 보도에서 강아지가 먼저 튀어나오고 뒤이어 어린이가 횡단보도로 뛰어듭니다.",
          "cueActor": {
            "kind": "dog_child_dash",
            "preX": 0.72,
            "preY": 0.55,
            "postX": 0.72,
            "postY": 0.55,
            "label": "강아지를 따라 무신호 횡단보도로 뛰어나오는 어린이",
            "burstSec": 0.48
          },
          "ambient": [
            {
              "kind": "crosswalk",
              "x": 0.54,
              "y": 0.58
            },
            {
              "kind": "yellow_van",
              "x": 0.78,
              "y": 0.48
            }
          ],
          "explanation": "강아지가 뛰어나오면 어린이도 반드시 따라 나옵니다. 스쿨존 무신호 횡단보도는 보행자 유무와 무관하게 일시정지(제27조 제7항)가 의무입니다.",
          "factorTags": [
            "스쿨존 지그재그·무신호 횡단보도 일시정지",
            "강아지 출현 = 어린이 동반 돌출 전조"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/gen_q2_post.mp4",
            "durationSec": 6
          },
          "durationSec": 6
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_q2.mp4",
          "durationSec": 5
        }
      },
      {
        "id": "gen_q3",
        "no": 3,
        "type": "reaction",
        "title": "고속도로 선행차 급회피 직후 정면 정지 도로공사 차량·라바콘 출현",
        "env": {
          "weather": "day",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 95
        },
        "durationSec": 4.6,
        "onsetSec": 1,
        "hazardZone": "front",
        "riskType": "latent",
        "cueActor": {
          "kind": "tunnel_stopped_car",
          "preX": 0.59,
          "preY": 0.45,
          "postX": 0.59,
          "postY": 0.45,
          "label": "앞차가 빠진 직후 드러난 차로 통제 사인카·라바콘",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "mirror_car_left",
            "x": 0.065,
            "y": 0.44
          }
        ],
        "explanation": "사고·공사차량 주변에는 잔해물이 떨어져 있고 사람이 갑자기 나올 수 있습니다. 비상등 점등 후 서행하며, 내 차 사고 시 [비.트.밖.스.]와 삼각대(제40조)를 기억하세요.",
        "situation": "시속 95km/h · 고속도로 본선 고속 주행 중",
        "precursor": "앞선 SUV가 갑자기 좌측으로 급차선 변경하며 회피하는 순간, 정면 차로에 정지해 있던 노란 도로공사 차량과 라바콘이 드러납니다.",
        "pptRef": "화성센터 시가지 상황(1) · 갓길 사고차 · 잔해물 & 비.트.밖.스.",
        "factorTags": [
          "고속도로 전방 정차 공사·사고차",
          "비상등 점등 감속 & 사고 시 비.트.밖.스."
        ],
        "postVariant": {
          "title": "고속도로 선행차 급회피 직후 정면 정지 사고차량·운전자 출현 (비.트.밖.스.)",
          "env": {
            "weather": "day",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 80
          },
          "onsetSec": 1.2,
          "situation": "주간 시속 80km/h · 갓길 사고차량 및 안전삼각대 구간 접근 중",
          "precursor": "선행 승용차가 급히 좌측으로 피하자 정면 차로에 비상등을 켠 채 멈춰 선 고장 사고차량과 경고 중인 운전자가 나타납니다.",
          "cueActor": {
            "kind": "shoulder_driver_step",
            "preX": 0.5,
            "preY": 0.46,
            "postX": 0.5,
            "postY": 0.46,
            "label": "갓길 사고차 주변에서 갑자기 나오는 사람",
            "burstSec": 0.52
          },
          "ambient": [
            {
              "kind": "shoulder_car",
              "x": 0.76,
              "y": 0.54
            },
            {
              "kind": "road_debris",
              "x": 0.66,
              "y": 0.57
            }
          ],
          "explanation": "갓길 사고차 주변에는 잔해물이 떨어져 있고 사람이 갑자기 튀어나올 수 있습니다. 비상등으로 뒤차에 알리고 서행 통과하며, 사고 당사자는 [비.트.밖.스.]로 즉시 대피해야 합니다.",
          "factorTags": [
            "갓길 사고차 잔해물 + 보행자 돌출",
            "비상등 서행 & 비.트.밖.스.(제40조 삼각대)"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/gen_q3_post.mp4",
            "durationSec": 4.1
          },
          "durationSec": 4.1
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_q3.mp4",
          "durationSec": 4.6
        }
      },
      {
        "id": "gen_q4",
        "no": 4,
        "type": "reaction",
        "title": "우측 승객 손짓 보고 앞 택시 방향지시등 없이 급정거",
        "situation": "시속 45km/h · 도심 2차로 선행 택시 추종 주행 중",
        "precursor": "우측 보도 끝에서 승객이 팔을 높이 흔들며 택시를 부르는 모습이 먼저 보이고, 직후 선행 택시가 우측으로 살짝 쏠리며 브레이크등이 강하게 점등됩니다.",
        "env": {
          "weather": "day",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 45
        },
        "durationSec": 5.5,
        "onsetSec": 2.3,
        "hazardZone": "front",
        "riskType": "visible",
        "cueActor": {
          "kind": "taxi_brake_ahead",
          "preX": 0.51,
          "preY": 0.49,
          "postX": 0.51,
          "postY": 0.49,
          "label": "우측 보도 손님을 보고 차로 한가운데서 급제동하는 앞 택시",
          "burstSec": 0.46
        },
        "ambient": [
          {
            "kind": "ped_waving",
            "x": 0.78,
            "y": 0.53
          },
          {
            "kind": "mirror_car_rear",
            "x": 0.5,
            "y": 0.085
          }
        ],
        "explanation": "도심에서 앞서가는 빈 택시와 우측 보도에서 손을 흔드는 승객이 함께 보이면, 택시는 예고 없이 급정거합니다. 브레이크등이 켜진 뒤 반응하지 말고 손님을 본 순간 미리 발을 브레이크로 옮기세요.",
        "pptRef": "화성센터 시가지 상황(3)·(6) · 승객 손짓 급정거 & 주정차 금지구역",
        "factorTags": [
          "우측 승객 손짓 보고 선행 택시 급정거",
          "보행자 행동 먼저 읽고 예비 제동"
        ],
        "postVariant": {
          "title": "빗길 시가지 교차로 모퉁이 선행 차량 급정거",
          "env": {
            "weather": "rain",
            "road": "urban",
            "turnSignal": "none",
            "speedKmh": 45
          },
          "onsetSec": 2.7,
          "situation": "빗길 시속 45km/h · 시가지 편도 2차로 선행 차량 추종 중",
          "precursor": "빗길 교차로 모퉁이(5m 주정차 금지구역)에서 우산 쓴 승객이 손을 흔들자 앞차가 방향지시등 없이 급제동합니다.",
          "cueActor": {
            "kind": "stopped_brake_car",
            "preX": 0.5,
            "preY": 0.52,
            "postX": 0.5,
            "postY": 0.52,
            "label": "빗길 교차로 모퉁이 급정지하는 선행 차량",
            "burstSec": 0.48
          },
          "explanation": "빗길에는 제동거리가 길어져 앞차의 돌발 정차에 추돌하기 쉽습니다. 교차로 모퉁이 보행자의 움직임을 미리 보고 안전거리를 2배로 늘리세요.",
          "factorTags": [
            "빗길 제동거리 증가 · 안전거리 2배",
            "교차로 모퉁이 승하차 급정거 예측"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/gen_q4_post.mp4",
            "durationSec": 6
          },
          "durationSec": 6
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_q4.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "gen_q5",
        "no": 5,
        "type": "reaction",
        "title": "야간 빗길 횡단보도 어두운 우산 보행자 출현",
        "env": {
          "weather": "night_rain",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 45
        },
        "durationSec": 5.5,
        "onsetSec": 1,
        "hazardZone": "front",
        "riskType": "latent",
        "cueActor": {
          "kind": "jaywalker_left",
          "preX": 0.58,
          "preY": 0.45,
          "postX": 0.58,
          "postY": 0.45,
          "label": "신호 없는 야간 빗길 횡단보도에 진입한 보행자",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "crosswalk",
            "x": 0.55,
            "y": 0.6
          }
        ],
        "explanation": "빗길에는 운전자의 전방 시야와 제동거리가 불리해지므로 횡단보도 부근 보행자 진입 시 즉시 감속해야 합니다.",
        "situation": "야간 빗길 시속 45km/h · 신호 없는 도심 횡단보도 접근 중",
        "precursor": "빗길 교차로 전방 우측 인도에서 노란 우산을 쓴 보행자가 횡단보도로 뛰어드는 순간을 포착하세요.",
        "pptRef": "화성센터 시가지 상황(8) · 야간 빗길 횡단보도 & 딜레마존",
        "factorTags": [
          "야간 빗길 횡단보도 어두운 보행자",
          "빗길 감속 및 횡단보도 앞 커버 브레이킹"
        ],
        "postVariant": {
          "title": "야간 교차로 딜레마존 맞은편 비보호 좌회전 돌발 진입",
          "env": {
            "weather": "night",
            "road": "intersection",
            "turnSignal": "none",
            "speedKmh": 45
          },
          "onsetSec": 2.3,
          "situation": "야간 시속 45km/h · 교차로 녹색신호 끝자락(딜레마존) 접근 중",
          "precursor": "신호가 황색으로 바뀌려는 딜레마존 순간, 맞은편에서 비보호 좌회전 차량이 급하게 차로로 꺾어 들어옵니다.",
          "cueActor": {
            "kind": "oncoming_left_turn",
            "preX": 0.72,
            "preY": 0.5,
            "postX": 0.72,
            "postY": 0.5,
            "label": "딜레마존 맞은편 급좌회전 차량",
            "burstSec": 0.5
          },
          "explanation": "언제든 황색신호로 바뀔 수 있다는 생각으로 브레이크에 발을 올리고, 맞은편 비보호 좌회전 차량의 움직임을 주시하세요.",
          "factorTags": [
            "신호등 딜레마존 황색신호 대비 제동 준비",
            "맞은편 비보호 좌회전 충돌 예측"
          ],
          "media": {
            "type": "video",
            "videoUrl": "./videos/gen_q5_post.mp4",
            "durationSec": 4.7
          },
          "durationSec": 4.7
        },
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_q5.mp4",
          "durationSec": 5.5
        }
      },
      {
        "id": "gen_q6",
        "no": 6,
        "type": "hotspot",
        "title": "도심 교차로 우회전 및 개인형 이동장치(PM) 복합 탐색",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.73,
            "y": 0.51,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_phone",
            "label": "우측 횡단보도 진입 직전 스마트폰 보행자"
          },
          {
            "id": "h2",
            "x": 0.945,
            "y": 0.64,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_kickboard_right",
            "label": "우측 사이드미러 속 갓길 직진 전동킥보드"
          }
        ],
        "explanation": "우회전 시 전방 횡단보도 보행자 보호(일시정지)와 우측 사이드미러 사각 이륜차·킥보드 확인이 필수입니다.",
        "situation": "시속 20km/h · 교차로 우회전 진행 중 (우측 깜빡이 ON)",
        "precursor": "① 우측 횡단보도 진입 직전 스마트폰 보행자 ② 우측 사이드미러 속 갓길 직진 전동킥보드 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(2) · A필러 사각지대 & 횡단보도 보행자 보호",
        "factorTags": [
          "우회전 횡단보도 스마트폰 보행자",
          "우측 미러 사각 전동킥보드"
        ],
        "postVariant": {
          "title": "빗길 교차로 우회전 보행자 & 배달 이륜차 탐색",
          "env": {
            "weather": "rain",
            "road": "intersection",
            "turnSignal": "right",
            "speedKmh": 20
          },
          "situation": "빗길 시속 20km/h · 교차로 우회전 횡단보도 접근 중",
          "precursor": "빗길 우회전 직전 우측 보도 보행자와 우측 사이드미러 사각의 배달 오토바이가 동시에 접근합니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "우측 횡단보도 진입 대기 보행자 (제27조 일시정지)",
              "x": 0.69,
              "y": 0.47,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "ped_curb"
            },
            {
              "id": "h2",
              "label": "우측 사이드미러 사각으로 접근하는 배달 오토바이",
              "x": 0.94,
              "y": 0.64,
              "r": 0.115,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_moto_right"
            }
          ],
          "factorTags": [
            "도로교통법 제27조 횡단보도 앞 일시정지",
            "A필러 + 우측 미러 사각 이중 확인"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/gen_q6_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "우회전 시 전방 횡단보도 보행자 보호(일시정지)와 우측 사이드미러 사각 이륜차·킥보드 확인이 필수입니다."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_q6.jpg"
        }
      },
      {
        "id": "gen_q7",
        "no": 7,
        "type": "hotspot",
        "title": "어린이보호구역·주거지 이면도로 잠재 위험 탐색",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "timeLimitSec": 25,
        "hazards": [
          {
            "id": "h1",
            "x": 0.56,
            "y": 0.62,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "rolling_ball",
            "label": "차도 중앙으로 굴러나온 공"
          },
          {
            "id": "h2",
            "x": 0.745,
            "y": 0.6,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "latent",
            "actor": "child_chasing",
            "label": "정차 차량 뒤에서 공을 쫓아 나오려는 어린이"
          }
        ],
        "explanation": "굴러오는 축구공 등 평상시 없던 물체가 보이면 반드시 어린이가 튀어나옵니다. 적색 포장·지그재그 노면 스쿨존 무신호 횡단보도 앞에서는 무조건 일시정지하세요.",
        "situation": "시속 25km/h · 스쿨존 겸 주거지 도로 서행 주행 중",
        "precursor": "① 차도 중앙으로 굴러나온 공 ② 정차 차량 뒤에서 공을 쫓아 나오려는 어린이 — 두 핵심 위험을 한눈에 구분해 클릭해 보세요.",
        "pptRef": "화성센터 시가지 상황(5)·(9) · 스쿨존 지그재그 · 축구공 & 어린이",
        "factorTags": [
          "차도로 굴러오는 축구공 (어린이 전조)",
          "공을 쫓아 뛰어드는 어린이"
        ],
        "postVariant": {
          "title": "스쿨존 횡단보도 보행자 & 정차 차량 사각 탐색",
          "env": {
            "weather": "dusk",
            "road": "school",
            "turnSignal": "none",
            "speedKmh": 20
          },
          "situation": "어린이보호구역 횡단보도 서행 접근 중",
          "precursor": "우측에 적색 점멸등을 켠 어린이통학버스가 서 있고, 보도에서 강아지와 어린이가 나오려 합니다.",
          "hazards": [
            {
              "id": "h1",
              "label": "우측 정차 어린이통학버스 적색점멸등 (제51조 일시정지)",
              "x": 0.69,
              "y": 0.46,
              "r": 0.11,
              "zone": "front",
              "riskType": "visible",
              "actor": "yellow_van"
            },
            {
              "id": "h2",
              "label": "강아지를 쫓아 차도로 나오는 어린이",
              "x": 0.38,
              "y": 0.55,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "latent",
              "actor": "dog_child_dash"
            }
          ],
          "factorTags": [
            "어린이통학버스 적색점멸등 = 일시정지·추월금지",
            "강아지·어린이 동반 돌출 경계"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/gen_q7_post.jpg"
          },
          "timeLimitSec": 25,
          "explanation": "굴러오는 축구공 등 평상시 없던 물체가 보이면 반드시 어린이가 튀어나옵니다. 적색 포장·지그재그 노면 스쿨존 무신호 횡단보도 앞에서는 무조건 일시정지하세요."
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_q7.jpg"
        }
      },
      {
        "id": "gen_q8",
        "no": 8,
        "type": "hotspot",
        "title": "좌측 미러 추월 SUV · 전방 급감속 SUV · 우측 합류차 탐색",
        "env": {
          "weather": "day",
          "road": "highway",
          "turnSignal": "none",
          "speedKmh": 85
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.13,
            "y": 0.43,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_truck_left",
            "label": "좌측 사각·미러 추월 SUV"
          },
          {
            "id": "h2",
            "x": 0.51,
            "y": 0.37,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "stopped_brake_car",
            "label": "전방 비상등 급감속 SUV"
          },
          {
            "id": "h3",
            "x": 0.85,
            "y": 0.43,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "merging_car_right",
            "label": "우측 안전지대 침범 합류차"
          }
        ],
        "explanation": "고속도로 분기점에서는 전방 급감속 차량과 우측 합류차, 좌측 추월 차량을 동시에 경계해야 합니다.",
        "situation": "시속 85km/h · 고속도로 본선 합류·정체 구간 주행 중",
        "precursor": "좌측 사각·미러 추월 SUV, 전방 비상등 급감속 SUV, 우측 안전지대 합류차 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(1)·(4) · 고속도로 정체 & 합류차량 양보",
        "factorTags": [
          "전방 비상등 정체 급정지 차량",
          "우측 합류차로 사각 진입 차량"
        ],
        "postVariant": {
          "title": "빗길 미끄럼 소형차 · 룸미러 대형화물차 · 갓길 고장차 탐색",
          "env": {
            "weather": "rain",
            "road": "highway",
            "turnSignal": "none",
            "speedKmh": 80
          },
          "situation": "빗길 시속 80km/h · 고속도로 본선 주행 중",
          "precursor": "전방 좌측 빗길 소형차, 룸미러 후방 대형화물차, 우측 갓길 고장차·삼각대 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.35,
              "y": 0.46,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "cutin_sedan",
              "label": "전방 좌측 빗길 미끄럼 소형차"
            },
            {
              "id": "h2",
              "x": 0.51,
              "y": 0.28,
              "r": 0.105,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "mirror_truck_left",
              "label": "룸미러 후방 근접 대형화물차"
            },
            {
              "id": "h3",
              "x": 0.77,
              "y": 0.45,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "shoulder_car",
              "label": "우측 갓길 고장차·안전삼각대"
            }
          ],
          "factorTags": [
            "빗길 갓길 사고차 잔해물·사람 경계",
            "좌측 급끼어들기 선제 감속"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/gen_q8_post.jpg"
          },
          "explanation": "빗길 고속도로에서는 미끄럼 차량과 갓길 고장차뿐 아니라 룸미러 후방 대형화물차의 추돌 위험도 살펴야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_q8.jpg"
        }
      },
      {
        "id": "gen_q9",
        "no": 9,
        "type": "hotspot",
        "title": "화물차 옆 무단횡단 · 후진 출차 승용차 · 우측 미러 오토바이 탐색",
        "env": {
          "weather": "night",
          "road": "urban",
          "turnSignal": "none",
          "speedKmh": 35
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.34,
            "y": 0.49,
            "r": 0.105,
            "zone": "left_blind",
            "riskType": "visible",
            "actor": "jaywalker_left",
            "label": "좌측 주차 화물차 옆 무단횡단자"
          },
          {
            "id": "h2",
            "x": 0.64,
            "y": 0.49,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "reversing_car",
            "label": "우측 노상주차 후진 출차 승용차"
          },
          {
            "id": "h3",
            "x": 0.94,
            "y": 0.61,
            "r": 0.115,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 배달 오토바이"
          }
        ],
        "explanation": "상가 이면도로에서는 주차차 사각 보행자와 후진등 출차 차량, 우측 사각 이륜차를 동시에 확인해야 합니다.",
        "situation": "야간 시속 35km/h · 야간 상가 밀집 도로 주행 중",
        "precursor": "좌측 주차 화물차 옆 무단횡단자, 우측 후진 출차 승용차, 우측 사이드미러 배달 오토바이 3곳을 차례로 찾으세요.",
        "pptRef": "화성센터 시가지 상황(3)·(10) · 야간 상가 불법주정차 & 후진출차",
        "factorTags": [
          "좌측 주차 화물차 뒤 은폐 보행자",
          "전방 상가 후진등 출차 차량"
        ],
        "postVariant": {
          "title": "야간 무단횡단 보행자 · 중앙선 대향차 · 우측 SUV 급개문 탐색",
          "env": {
            "weather": "night",
            "road": "alley",
            "turnSignal": "none",
            "speedKmh": 22
          },
          "situation": "야간 시속 22km/h · 황색실선 상가 밀집 도로 서행 중",
          "precursor": "좌측 야간 무단횡단 보행자, 중앙선 마주 오는 상향등 차량, 우측 주차 SUV 급개문 3곳을 차례로 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.26,
              "y": 0.52,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "jaywalker_left",
              "label": "전방 좌측 야간 무단횡단 보행자"
            },
            {
              "id": "h2",
              "x": 0.45,
              "y": 0.48,
              "r": 0.105,
              "zone": "front",
              "riskType": "visible",
              "actor": "car_oncoming",
              "label": "중앙선 부근 마주 오는 상향등 차량"
            },
            {
              "id": "h3",
              "x": 0.72,
              "y": 0.51,
              "r": 0.105,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "door_opening_car",
              "label": "우측 주차 SUV 급개문"
            }
          ],
          "factorTags": [
            "야간 황색실선 불법정차 개문 위험",
            "좌측 어두운 옷 무단횡단 보행자"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/gen_q9_post.jpg"
          },
          "explanation": "야간 편도 1차로에서는 상향등 눈부심 속 무단횡단 보행자와 우측 주차차 문열림을 동시에 경계해야 합니다.",
          "timeLimitSec": 30
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_q9.jpg"
        }
      },
      {
        "id": "gen_q10",
        "no": 10,
        "type": "hotspot",
        "title": "좌측 미러 접근차 · 버스 앞 보행자 · 공사 라바콘 · 룸미러 SUV 탐색",
        "env": {
          "weather": "rain",
          "road": "bus_stop",
          "turnSignal": "left",
          "speedKmh": 40
        },
        "timeLimitSec": 35,
        "hazards": [
          {
            "id": "h1",
            "x": 0.11,
            "y": 0.59,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_truck_left",
            "label": "좌측 사이드미러 고속 접근차"
          },
          {
            "id": "h2",
            "x": 0.48,
            "y": 0.41,
            "r": 0.125,
            "zone": "front",
            "riskType": "visible",
            "actor": "bus_front_ped",
            "label": "정차 시내버스 앞 우산 보행자"
          },
          {
            "id": "h3",
            "x": 0.74,
            "y": 0.47,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "road_cones",
            "label": "우측 차로 도로공사 라바콘"
          },
          {
            "id": "h4",
            "x": 0.78,
            "y": 0.27,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "cutin_sedan",
            "label": "룸미러 후방 근접 추종 SUV"
          }
        ],
        "explanation": "악천후 정류장 구간에서는 버스 앞 보행자와 우측 공사 구간, 좌·후방 접근 차량을 동시에 파악해야 합니다.",
        "situation": "빗길 시속 40km/h · 정차 버스를 피해 좌측 차로 변경 준비 중 (좌측 깜빡이 ON)",
        "precursor": "좌측 사이드미러 접근차, 정차 버스 앞 우산 보행자, 우측 공사 라바콘, 룸미러 후방 SUV 4곳을 모두 찾으세요.",
        "pptRef": "화성센터 시가지 상황(6)·(10) · 버스 바퀴/깜빡이 전조 & 정류장 10m",
        "factorTags": [
          "정차 버스 앞 사각 무단횡단 보행자",
          "좌측 미러 근접 추월 차량"
        ],
        "postVariant": {
          "title": "중앙선 대향차 · 버스 앞 보행자 · 룸미러 SUV · 우측 전동킥보드 탐색",
          "env": {
            "weather": "dusk",
            "road": "bus_stop",
            "turnSignal": "none",
            "speedKmh": 35
          },
          "situation": "황혼 시속 35km/h · 버스정류장 정차 구간 통과 중",
          "precursor": "중앙선 침범 승용차, 정차 버스 앞 보행자, 룸미러 후방 SUV, 우측 진입 전동킥보드 4곳을 모두 찾으세요.",
          "hazards": [
            {
              "id": "h1",
              "x": 0.29,
              "y": 0.45,
              "r": 0.105,
              "zone": "left_blind",
              "riskType": "visible",
              "actor": "car_oncoming",
              "label": "중앙선 침범 마주 오는 승용차"
            },
            {
              "id": "h2",
              "x": 0.68,
              "y": 0.44,
              "r": 0.11,
              "zone": "front",
              "riskType": "visible",
              "actor": "bus_front_ped",
              "label": "정차 버스 앞 무단횡단 보행자"
            },
            {
              "id": "h3",
              "x": 0.71,
              "y": 0.23,
              "r": 0.11,
              "zone": "mirror",
              "riskType": "latent",
              "actor": "cutin_sedan",
              "label": "룸미러 후방 근접 추종 SUV"
            },
            {
              "id": "h4",
              "x": 0.91,
              "y": 0.5,
              "r": 0.115,
              "zone": "right_blind",
              "riskType": "visible",
              "actor": "kickboard_right_cross",
              "label": "우측 경계 진입 전동킥보드"
            }
          ],
          "factorTags": [
            "버스 좌측 깜빡이·바퀴 꺾임 = 출발 전조",
            "전방 무단횡단 + 후방 추돌 동시 예방"
          ],
          "media": {
            "type": "image",
            "imageUrl": "./images/gen_q10_post.jpg"
          },
          "explanation": "혼잡 도심 정류장 통과 시 대향차와 버스 앞 사각 보행자, 우측 킥보드, 후방 추종 SUV를 동시에 살펴야 합니다.",
          "timeLimitSec": 35
        },
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_q10.jpg"
        }
      }
    ]
  },
  "examples": {
    "bus": [
      {
        "id": "bus_ex1",
        "no": "예시 1",
        "isExample": true,
        "type": "reaction",
        "title": "스쿨존 정차 학원차량 뒤 축구공 & 어린이 돌발 출현",
        "situation": "스쿨존 시속 30km/h 서행 중 · 우측 흰색 학원차량 비상등 정차",
        "precursor": "정차한 학원차량 뒤쪽에서 축구공이 먼저 굴러나오며 초록 후드를 입은 어린이가 공을 쫓아 차도로 뛰어듭니다.",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 25
        },
        "durationSec": 7,
        "onsetSec": 3.2,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "child_from_van",
          "preX": 0.85,
          "preY": 0.75,
          "postX": 0.85,
          "postY": 0.75,
          "label": "정차 학원차량 뒤에서 공을 쫓아 차도로 뛰어드는 어린이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.76,
            "y": 0.55
          },
          {
            "kind": "rolling_ball",
            "x": 0.63,
            "y": 0.61
          }
        ],
        "explanation": "정차 차량 뒤에서 굴러나오는 공과 어린이가 실제로 차도로 뛰어나오기 시작하는 순간 아래 [위험 인지] 버튼을 누르세요.",
        "pptRef": "화성센터 시가지 상황(5)·(7)·(9) · 통학버스 제51조 & 축구공 전조",
        "factorTags": [
          "어린이통학버스 적색 점멸등·STOP 표지",
          "도로교통법 제51조 일시정지·앞지르기 금지"
        ],
        "media": {
          "type": "video",
          "videoUrl": "./videos/bus_ex1.mp4",
          "durationSec": 7
        }
      },
      {
        "id": "bus_ex2",
        "no": "예시 2",
        "isExample": true,
        "type": "hotspot",
        "title": "교차로 우회전 보행자 · 역주행 오토바이 · 우측 미러 이륜차",
        "situation": "흐린 날 교차로 우회전 진입 대기 중",
        "precursor": "우측 횡단보도 보행자, 전방 역주행 노란 오토바이, 우측 사이드미러 이륜차 3곳을 차례로 찾아 터치하세요.",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "timeLimitSec": 30,
        "hazards": [
          {
            "id": "h1",
            "x": 0.81,
            "y": 0.45,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_phone",
            "label": "우측 코너 횡단보도 빨간 우산 보행자"
          },
          {
            "id": "h2",
            "x": 0.9,
            "y": 0.39,
            "r": 0.105,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 속 접근하는 노란 배달오토바이"
          },
          {
            "id": "h3",
            "x": 0.69,
            "y": 0.57,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "mirror_moto_right",
            "label": "전방 차로 역주행 접근 노란 배달오토바이"
          }
        ],
        "explanation": "버스 우회전 시 전방 횡단보도 보행자와 정면 역주행 오토바이, 우측 사이드미러 사각 이륜차를 반드시 함께 확인해야 합니다.",
        "pptRef": "화성센터 시가지 상황(2)·(6) · 정차 버스 사각지대 & 사이드미러",
        "factorTags": [
          "우회전 횡단보도 대기 보행자",
          "우측 미러 사각 전동킥보드"
        ],
        "media": {
          "type": "image",
          "imageUrl": "./images/bus_ex2.jpg"
        }
      }
    ],
    "truck": [
      {
        "id": "truck_ex1",
        "no": "예시 1",
        "isExample": true,
        "type": "reaction",
        "title": "고속도로 우측 합류구간 빨간 승용차 급끼어들기",
        "situation": "고속도로 본선 시속 62km/h 주행 중 · 우측 합류차로 접근",
        "precursor": "우측 합류차로의 빨간 승용차가 좌측 깜빡이를 켠 채 가속차로 끝단에서 화물차 앞으로 급진입합니다.",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "durationSec": 5,
        "onsetSec": 1.3,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "merging_car_right",
          "preX": 0.66,
          "preY": 0.54,
          "postX": 0.66,
          "postY": 0.54,
          "label": "우측 합류차로에서 화물차 앞으로 급끼어들기 하는 빨간 승용차",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.76,
            "y": 0.55
          },
          {
            "kind": "rolling_ball",
            "x": 0.63,
            "y": 0.61
          }
        ],
        "explanation": "대형 화물차는 제동거리가 길므로 합류차로 차량의 깜빡이와 속도 변화를 미리 읽고 선제 감속해야 합니다.",
        "pptRef": "화성센터 시가지 상황(5)·(7)·(9) · 통학버스 제51조 & 축구공 전조",
        "factorTags": [
          "고속도로 우측 합류차 사각 진입",
          "합류부 100m 전 선제 감속·차로 여유"
        ],
        "media": {
          "type": "video",
          "videoUrl": "./videos/truck_ex1.mp4",
          "durationSec": 5
        }
      },
      {
        "id": "truck_ex2",
        "no": "예시 2",
        "isExample": true,
        "type": "hotspot",
        "title": "교차로 우회전 언더미러 어린이 & 우측 횡단보도 자전거",
        "situation": "도심 교차로 우회전 일시정지 중",
        "precursor": "우측 상단 원형 언더미러 속 범퍼 앞 어린이와 우측 횡단보도로 진입하는 자전거 2곳을 함께 터치하세요.",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 20
        },
        "timeLimitSec": 28,
        "hazards": [
          {
            "id": "h1",
            "x": 0.72,
            "y": 0.37,
            "r": 0.11,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "under_mirror_child",
            "label": "우측 상단 원형 언더미러 속 범퍼 앞 어린이"
          },
          {
            "id": "h2",
            "x": 0.74,
            "y": 0.62,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_phone",
            "label": "우측 횡단보도로 진입하는 자전거"
          }
        ],
        "explanation": "화물차 전면 범퍼 바로 앞은 앞유리로 절대 보이지 않으므로 상단 원형 언더미러와 우측 횡단보도를 동시에 확인해야 합니다.",
        "pptRef": "화성센터 시가지 상황(2)·(6) · 정차 버스 사각지대 & 사이드미러",
        "factorTags": [
          "대형화물차 전방 언더미러 사각 어린이",
          "우측 횡단보도 진입 어린이(행동특성)"
        ],
        "media": {
          "type": "image",
          "imageUrl": "./images/truck_ex2.jpg"
        }
      }
    ],
    "taxi": [
      {
        "id": "taxi_ex1",
        "no": "예시 1",
        "isExample": true,
        "type": "reaction",
        "title": "상가 주차장 출구 우측 인도 자전거 돌발 횡단",
        "situation": "상가 출구 시속 18km/h 진출 중 · 보도 횡단보도 접근",
        "precursor": "출구 우측 A필러 바깥 보도에서 주황 조끼를 입은 배달 자전거가 횡단보도로 빠르게 튀어나옵니다.",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "durationSec": 5.8,
        "onsetSec": 2.7,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "kickboard_right_cross",
          "preX": 0.75,
          "preY": 0.47,
          "postX": 0.75,
          "postY": 0.47,
          "label": "우측 인도에서 출구 앞 횡단보도로 급진입하는 배달 자전거",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.76,
            "y": 0.55
          },
          {
            "kind": "rolling_ball",
            "x": 0.63,
            "y": 0.61
          }
        ],
        "explanation": "건물 출구에서 보도로 진입할 때는 보도 직전 일시정지하여 우측 A필러 사각에서 오는 자전거·킥보드를 반드시 확인하세요.",
        "pptRef": "화성센터 시가지 상황(5)·(7)·(9) · 통학버스 제51조 & 축구공 전조",
        "factorTags": [
          "아파트 출구 A필러 사각 전동킥보드",
          "고개 움직여 A필러 사각 해소·일시정지"
        ],
        "media": {
          "type": "video",
          "videoUrl": "./videos/taxi_ex1.mp4",
          "durationSec": 5.8
        }
      },
      {
        "id": "taxi_ex2",
        "no": "예시 2",
        "isExample": true,
        "type": "hotspot",
        "title": "교차로 황색신호 급정지 흰 세단 & 우측 미러 킥보드",
        "situation": "도심 사거리 황색신호 접근 중",
        "precursor": "전방 정지선 앞에서 브레이크등을 켠 흰 세단과 우측 사이드미러 속 전동킥보드 2곳을 함께 찾아 터치하세요.",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 25
        },
        "timeLimitSec": 28,
        "hazards": [
          {
            "id": "h1",
            "x": 0.52,
            "y": 0.5,
            "r": 0.105,
            "zone": "front",
            "riskType": "visible",
            "actor": "stopped_brake_car",
            "label": "황색신호 정지선 앞 급제동 흰 세단"
          },
          {
            "id": "h2",
            "x": 0.92,
            "y": 0.68,
            "r": 0.115,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 속 갓길 직진 전동킥보드"
          }
        ],
        "explanation": "황색신호에서는 선행차 급정지와 우측 사각 이륜차·킥보드를 동시에 파악해 안전하게 정지해야 합니다.",
        "pptRef": "화성센터 시가지 상황(2)·(6) · 정차 버스 사각지대 & 사이드미러",
        "factorTags": [
          "교차로 딜레마존 급정지 선행차",
          "우측 미러 사각 통과 이륜차"
        ],
        "media": {
          "type": "image",
          "imageUrl": "./images/taxi_ex2.jpg"
        }
      }
    ],
    "general": [
      {
        "id": "general_ex1",
        "no": "예시 1",
        "isExample": true,
        "type": "reaction",
        "title": "주거지 이면도로 정차 흰 SUV 뒤 어린이 돌발 출현",
        "situation": "주거지 이면도로 시속 30km/h 주행 중 · 우측 흰 SUV 비상등 정차",
        "precursor": "우측에 정차된 흰 SUV 뒤 사각지대에서 파란 재킷을 입은 어린이가 갑자기 차로로 뛰어듭니다.",
        "env": {
          "weather": "day",
          "road": "school",
          "turnSignal": "none",
          "speedKmh": 30
        },
        "durationSec": 5.2,
        "onsetSec": 2.2,
        "hazardZone": "right_blind",
        "riskType": "latent",
        "cueActor": {
          "kind": "child_from_van",
          "preX": 0.7,
          "preY": 0.59,
          "postX": 0.7,
          "postY": 0.59,
          "label": "정차 흰 SUV 뒤 사각지대에서 차도로 뛰어드는 어린이",
          "burstSec": 0.48
        },
        "ambient": [
          {
            "kind": "yellow_van",
            "x": 0.76,
            "y": 0.55
          },
          {
            "kind": "rolling_ball",
            "x": 0.63,
            "y": 0.61
          }
        ],
        "explanation": "이면도로 정차 차량 뒤는 어린이·보행자 사각지대입니다. 정차 차량 통과 시 서행하며 브레이크에 발을 올려두세요.",
        "pptRef": "화성센터 시가지 상황(5)·(7)·(9) · 통학버스 제51조 & 축구공 전조",
        "factorTags": [
          "어린이통학버스 적색점멸등 앞 어린이 돌출",
          "도로교통법 제51조 일시정지·앞지르기 금지"
        ],
        "media": {
          "type": "video",
          "videoUrl": "./videos/gen_ex1.mp4",
          "durationSec": 5.2
        }
      },
      {
        "id": "general_ex2",
        "no": "예시 2",
        "isExample": true,
        "type": "hotspot",
        "title": "교차로 우회전 어르신 보행자 & 우측 미러 배달오토바이",
        "situation": "도심 교차로 우회전 일시정지 준비 중",
        "precursor": "전방 우측 횡단보도에 발을 내딛는 어르신 보행자와 우측 사이드미러 속 배달오토바이 2곳을 함께 찾아 터치하세요.",
        "env": {
          "weather": "day",
          "road": "intersection",
          "turnSignal": "right",
          "speedKmh": 25
        },
        "timeLimitSec": 28,
        "hazards": [
          {
            "id": "h1",
            "x": 0.62,
            "y": 0.48,
            "r": 0.105,
            "zone": "right_blind",
            "riskType": "visible",
            "actor": "ped_phone",
            "label": "우측 횡단보도로 진입하는 지팡이 어르신 보행자"
          },
          {
            "id": "h2",
            "x": 0.91,
            "y": 0.66,
            "r": 0.115,
            "zone": "mirror",
            "riskType": "latent",
            "actor": "mirror_moto_right",
            "label": "우측 사이드미러 속 접근하는 배달오토바이"
          }
        ],
        "explanation": "우회전 시에는 전방 횡단보도 보행자 보호(일시정지)와 우측 사이드미러 사각 이륜차 확인이 필수입니다.",
        "pptRef": "화성센터 시가지 상황(2)·(6) · 정차 버스 사각지대 & 사이드미러",
        "factorTags": [
          "우회전 횡단보도 스마트폰 보행자",
          "우측 미러 사각 전동킥보드"
        ],
        "media": {
          "type": "image",
          "imageUrl": "./images/gen_ex2.jpg"
        }
      }
    ]
  }
};
})();
