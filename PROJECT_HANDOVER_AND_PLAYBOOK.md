# TS 화성교통안전체험교육센터 위험예측훈련(HPT) — 프로젝트 인수인계서 & 원샷(One-Shot) 제작 플레이북

> **작성일**: 2026-12-06 (v15.2.0 갱신: 2026-12-16)  
> **프로젝트 위치**: `hwaseong-hazard-app/`  
> **문서 목적**:  
> 1. 다른 PC · 다른 AI 세션 · 다른 담당자가 이 폴더만 열어도 **지금까지의 진행 상황·파일 구조·남은 작업**을 1분 안에 파악하고 즉시 이어서 작업할 수 있게 정리  
> 2. 지금까지 겪은 시행착오를 분석해, **앞으로 유사 프로젝트나 미디어 제작을 처음부터 "한 번에" 끝내는 원샷(One-Shot) 표준 공정과 마스터 프롬프트**를 정립

---

## 1. 프로젝트 현황 요약 (한눈에 보기)

| 항목 | 현재 상태 | 핵심 파일 |
| :--- | :--- | :--- |
| **웹앱 시스템 (v15.2.0)** | **실전 브라우저 E2E + 88종 미디어 전수 QA 완료** (v15.1.0 웹앱·채점·대시보드·SVG 수정 유지 + v15.2.0 불필요한 라바콘·탄력봉 제거, 미러 정합성, `bus_q8` 주간 환경 동기화, `truck_q8`/`taxi_q9` 히트박스 단일 정밀화) | `index.html`, `admin.html`, `config.js`, `assets/*.js`, `assets/style.css`, `google-apps-script/Code.gs` |
| **40문항 시나리오 DB (v15.2.0)** | **완료** (4대 과정 × 10문항 Form A/B + 전용 예시 8문항 = 88종, Form B 40문항 해설 100% 탑재, `bus_q8` 주간 전환 및 신규 미디어 좌표·`onsetSec` 재보정, 44편 반응창 ≥2.0s·고속 `faststart` MP4 + HD JPG) | `questions.json`, `assets/default-questions.js` |
| **Google Flow 실사 제작 설계서** | **완료** — 18mm 무왜곡 광각 1인칭 운전석 + 미러 포함 40+48문항, 22편 재촬영, v14 29편, v15.2 무라바콘·물리개선 23편 | **`FLOW_COCKPIT_PROMPTS_40.md`**, **`FLOW_FORMB_AND_EXAMPLES_48.md`**, **`FLOW_RESHOOT_22.md`**, **`FLOW_V14_UPDATES_29.md`**, **`FLOW_V15_2_RESHOOT_23.md`** |
| **실사 미디어 제작 상태** | **v15.2.0 갱신 — 88/88 고유 실사 (총 40.2 MB, 중복 0건)** (정지사진 14종 + 동영상 7종 신규 교체·QA 통과, `truck_q2.mp4`[초반 1~1.5s 경미 겹침 후 정상 끼어들기 유지]·`bus_q3.mp4`[백업 1.8~4.88s 무결함 미러 낙상 트림·연장 복원]은 크레딧 0개[12/16 16:38 리셋 예정] 소진으로 20크레딧 추가 다듬기 대기) | `videos/*.mp4`, `images/*.jpg`, 백업 `backup/pre_v15.2_media/` · `backup/pre_v15.1_update/` · `backup/pre_v15_update/` · `backup/pre_v14_update/` · `backup/pre_final_audit_v13.3/` |
| **코드 연동 & 검증** | **완료 (`verify_v12.js`, `verify_40_media.js`, `e2e_smoke.js` 통과)** — `calibrate-40-coords.js` v15.2.0 | `assets/scene-engine.js`, `assets/trainee-app.js`, `assets/admin-app.js`, `assets/report-charts.js`, `assets/storage-sync.js`, `scripts/calibrate-40-coords.js` |

---

## 2. 폴더 및 파일 전체 인벤토리 (유지 파일 vs 구버전·임시 파일)

### ✅ A. 핵심 운영 파일 (반드시 유지)

| 경로 | 역할 |
| :--- | :--- |
| `index.html` | 교육생용 모바일 웹앱 (QR 입실, `0기`=테스트 모드, 1~5번 반응시간 / 6~10번 위치탐색, 사후 화성센터 실차 처방전) |
| `admin.html` | 강사·관리자용 PC 프로젝터 포털 (16:9 브리핑 무대, 실시간 출석번호 관제판, 기수 분석, A4 PDF 보고서, 문항 편집기) |
| `config.js` | Apps Script `API_URL`, `SPREADSHEET_URL`, `ADMIN_PASSWORD`, 차종·시야영역 메타데이터 |
| `questions.json` | 40문항 원본 시나리오 DB (JSON) |
| `assets/default-questions.js` | 로컬/오프라인 즉시 실행용 내장 40문항 DB (`questions.json`과 항상 동기화 필요) |
| `assets/scene-engine.js` | **핵심 렌더링 엔진** — 실사 MP4/사진 하이브리드 + 미연결 문항 3D 자동 폴백 + 차종별 콕핏/미러 |
| `assets/trainee-app.js` | 교육생 평가 진행, DVSA 5→1 Scoring Window, Anti-Cheat, TTS, 가로회전 좌표 보정 |
| `assets/admin-app.js` | 관리자 포털 로직 (브리핑 1~3단계 해설 연동, Form A/B 전환, 문항 편집기, CSV/인쇄) |
| `assets/storage-sync.js` | `연도-기수-번호` 정규화, 0기 분리, Google Sheets 양방향 동기화 |
| `assets/report-charts.js` | 도넛 게이지, 사전/사후 비교 차트, 4영역 레이더, 반응시간 차트 |
| `assets/sound-fx.js`, `assets/qrcode-mini.js`, `assets/style.css` | 효과음, 강의실 QR 생성기, 반응형/A4 인쇄 스타일시트 |
| `google-apps-script/Code.gs` | 구글 스프레드시트 중앙 DB 스크립트 (`setupSheets`, 동시접속 Lock) |
| `README.md` | 무료 배포(Google Sheets + GitHub Pages) 및 현장 운영 10분 매뉴얼 |

### ⭐ B. 현재 실사 제작 기준 문서 (앞으로 이것만 사용)

| 경로 | 역할 |
| :--- | :--- |
| **`FLOW_COCKPIT_PROMPTS_40.md`** | **최종 마스터 제작서.** Google Flow 2단계(사진→영상) 공정, 4개 차종 콕핏/미러 템플릿, 5대 오류방지 규칙, 40문항 전체 영문 프롬프트 수록 |
| **`PROJECT_HANDOVER_AND_PLAYBOOK.md`** | 본 인수인계서 & 원샷 제작 플레이북 |

### 🗂️ C. 기존 제작 스크립트 및 구버전·보존 자산 (참고/정리 대상)

| 경로 | 현재 상태 및 처리 가이드 |
| :--- | :--- |
| `scripts/apply-videos.js` | `videos/<id>.mp4`를 스캔해 순수 Node MP4 `mvhd` 파서로 길이를 읽고 `questions.json` + `default-questions.js`에 자동 매핑하는 스크립트 (향후 `images/<id>.jpg` 지원 추가 예정) |
| `scripts/apply-shared-videos.js` | 구 임시방편: 기존 `[교통위험학]` 공용 MP4 10개를 19개 문항에 공유 매핑하던 스크립트 *(신규 40종 교체 시 사용 안 함)* |
| `videos/*.mp4` (현재 10개) | 기존 `[교통위험학]` 참고 영상 10개 (`bus_q4`, `bus_q5`, `gen_q1`, `gen_q7`, `taxi_q3`, `taxi_q6`, `truck_q2`, `truck_q3`, `truck_q5`, `truck_q7`). 신규 Flow 영상 제작 시 해당 파일명으로 덮어쓰기 |
| `AI_VIDEO_PROMPTS_40.md`, `GOOGLE_FLOW_GUIDE.md` | **구버전 프롬프트/가이드** (미러 없는 단순 블랙박스 시점 및 초기 시행착오 버전 — 참고만 하고 실제 제작은 `FLOW_COCKPIT_PROMPTS_40.md` 사용) |
| `flow_assets/*.jpg` (6장), `assets/real-media/*` (17장), `scripts/free_ai_video_colab.ipynb` | **폐기된 초기 실험 산출물** (구버전 정지 시작프레임, 2D 스프라이트 실험, 무료 Colab 실험) |
| `index_12.05_v1.html`, `index_v2.html`, `index_v3.html`, `index_v4.html` | **⚠️ 사용자 원본 백업 파일 — 절대 삭제·수정 금지** |

---

## 3. 바로 이어서 진행할 작업 (Next Steps — 다른 세션에서 그대로 지시 가능)

### Step 1. Google Flow 대표 3종 검증 (`FLOW_COCKPIT_PROMPTS_40.md` 참고)
40개를 한꺼번에 돌리기 전, 아래 **3개만 먼저 생성해 구도·미러·물리 오류를 검증**합니다.
1. `bus_q1` (전방 도로형 영상): Images 16:9 생성 → Frames to Video(`Veo 3.1 Lite`, 10크레딧)
2. `bus_q2` (우측 사이드미러 이륜차 영상): 미러 반사 왜곡 여부 확인
3. `bus_q6` (정지 사진형 2개 위험요소 — 전방 + 우측 미러): 고화질 사진만으로 위험 인지가 선명한지 확인

### Step 2. 40문항 실사 자산 생성 및 폴더 저장
- **Q1~Q5 반응시간 문항 (20문항)** → `hwaseong-hazard-app/videos/<문항ID>.mp4`  
  *(예: `bus_q1.mp4` ~ `bus_q5.mp4`, `truck_q1.mp4` ~ `truck_q5.mp4`, `taxi_q1.mp4` ~ `taxi_q5.mp4`, `gen_q1.mp4` ~ `gen_q5.mp4`)*  
  - 예상 소모 크레딧: 20문항 × 10크레딧(`Veo 3.1 Lite`) = **약 200크레딧** (재생성 여유 포함 350~500크레딧으로 1,038크레딧 내 여유 제작)
- **Q6~Q10 위치탐색 문항 (20문항)** → `hwaseong-hazard-app/images/<문항ID>.jpg`  
  *(예: `bus_q6.jpg` ~ `bus_q10.jpg`, `truck_q6.jpg` ~ `truck_q10.jpg`, `taxi_q6.jpg` ~ `taxi_q10.jpg`, `gen_q6.jpg` ~ `gen_q10.jpg`)*  
  - 정지 고화질 운전석 사진 사용 시 **클릭 좌표 고정(정확도↑) + 크레딧 대폭 절감**

### Step 3. 웹앱 코드 보완 및 자동 매핑 (파일 저장 후 AI에게 지시)
> ⚠️ **코드 점검에서 이미 발견된 필수 수정 사항 2건 (`assets/scene-engine.js`)**
> 1. **사진 모드(Q6~Q10) 터치 좌표 매핑 누락 (`scene-engine.js` ~2179행)**: 현재 `customImageUrl` 렌더링 시 `hz._screenX` / `hz._screenY` / `hzScreenPts`를 채우지 않고 `question.media.imageUrl` (`type: "image"`)도 미지원 상태입니다. 사진 투입 시 16:9 Cover 렌더링 + 터치 좌표 매핑 + 해설 콜아웃 + `📷 실사 운전석 시점` 배지를 추가해야 합니다.
> 2. **영상 모드 `onset` 변수 호이스팅 버그 (`scene-engine.js` ~2144행 vs ~2258행)**: `var onset`이 3D 분기(2258행) 안에서 선언되어, 위쪽 영상 분기(2144행)에서 `onset`이 `undefined`가 되어 `cueScreenPt` 계산 시 `actP`가 항상 `0`이 됩니다. `var onset = ...` 선언을 `videoUrl` 분기 위로 올려야 합니다.
> 3. **자동 매핑 & 검증**: `videos/*.mp4` + `images/*.jpg` 스캔 매핑 스크립트 실행 → `admin.html` 문항 편집기에서 실제 사진/영상 위 미러·위험물 `(x, y)` 좌표 미세조정 → 검증 스크립트 실행 후 GitHub Pages 배포.

### 📌 다른 세션(또는 다른 AI)에서 바로 이어가는 복붙 지시문
```text
hwaseong-hazard-app/PROJECT_HANDOVER_AND_PLAYBOOK.md 와 FLOW_COCKPIT_PROMPTS_40.md 를 읽고 현재 상태를 파악해 줘.
[원하는 작업 선택]
- (A) 방금 만든 대표 3종(bus_q1, bus_q2, bus_q6) 결과를 검수하고 프롬프트를 다듬어 줘.
- (B) videos/ 와 images/ 에 완성된 파일을 넣어두었으니 scene-engine.js 의 2가지 버그(사진모드 좌표매핑, 영상모드 onset 호이스팅)를 수정하고 자동 매핑 후 검증해 줘.
```

---

## 4. 회고: 왜 여러 번 돌아갔는가? (시행착오 원인 분석)

지금까지 많은 단계를 거친 이유는 **작업이 어려워서가 아니라, 초반에 "제작 조건(예산·툴·시점·포맷)"이 단계적으로 드러났기 때문**입니다.

| 단계 | 당시 시도 | 왜 다시 해야 했는가? (원인) | 얻은 핵심 교훈 |
| :---: | :--- | :--- | :--- |
| 1 | 2D 배경 + 컷아웃 스프라이트 | 사진 위에 스티커를 얹은 느낌이라 현장 몰입감 부족 | 실사화할 거면 처음부터 통합 실사(AI 사진/영상)로 가야 함 |
| 2 | 기존 `[교통위험학]` 영상 공유 매핑 | 40문항 중 일부만 맞고, 운전석 미러 시점이 아닌 단순 블랙박스 영상 | 위험예측훈련의 핵심인 **미러(사이드·룸·언더미러) 탐색**이 빠져 교육 본질과 어긋남 |
| 3 | Kling AI MCP 연동 시도 | 플러그인 설치 후 조회하니 보유 크레딧 `0.0` | **생성 툴과 잔여 크레딧·비용을 가장 먼저 확인**해야 함 |
| 4 | 무료 방식(Colab 등) 탐색 → Google Flow 전환 | 로컬/무료 툴은 화질·속도 한계, 실제로는 Google Flow 크레딧 1,038개 보유 중이었음 | 보유한 도구·크레딧 자산을 첫 요청에 명시하면 탐색 시간 0분 |
| 5 | Flow 1차 테스트 (단순 블랙박스 + 근거리 보행자) | 보행자가 버스 2~3m 앞에 있어 **즉시 충돌 + 사람 2명 복제 + 한글 간판 깨짐 + 미러 미노출** | AI 영상은 **① 18mm 무왜곡 광각 운전석 사진 선고정 ② 20~25m 안전거리 ③ 인물 1명 색깔 고정 ④ 일정 속도 유지(자동 제동·회피·충돌 금지, 접촉 전 종료) ⑤ 텍스트 제거** 규칙이 필수 |
| 6 | 화성센터 시가지 재현 집착 해제 | 굳이 화성센터 배경을 억지로 맞출 필요 없이 "현실 한국 도로 + 위험요소 + 미러"가 본질임을 확정 | **교육 본질(위험 인지 단서)과 부차 요소(특정 건물 배경)를 첫 단계에 분리**해야 프롬프트 정확도가 3배 올라감 |

---

## 5. 앞으로 "한 번에" 끝내는 원샷(One-Shot) 표준 공정

앞으로 비슷한 실사 교육 콘텐츠(위험예측, 안전체험, VR/영상 시나리오 등)를 만들 때는 아래 **3단계 원샷 공식**만 따르면 시행착오 없이 1~2회 턴 안에 설계부터 제작까지 끝납니다.

### 1단계. 착수 전 1분 의사결정 체크리스트 (5가지만 먼저 확정)
작업 시작 전에 아래 5가지를 메모하고 AI에게 한 번에 전달합니다.
1. **교육 핵심 목적 (Must-Have 1줄)**: 무엇을 보고 판단해야 하는가? *(예: 1인칭 운전석에서 전방+사이드미러+룸미러로 위험 전조 인지)*
2. **버려도 되는 요소 (Won't-Have 1줄)**: 억지로 맞출 필요 없는 것은? *(예: 특정 기관 건물/간판 재현 불필요, 한글 텍스트 전부 제거)*
3. **사용 툴 & 예산/크레딧**: 현재 가진 도구와 한도는? *(예: Google Flow 1,038크레딧, 로컬 ffmpeg 없음)*
4. **문항 유형별 미디어 분리**: 굳이 전부 영상일 필요가 있는가?
   - 움직임·타이밍이 핵심(반응시간형) → **짧은 5~8초 MP4 (2단계: 이미지 먼저 생성 → 영상화)**
   - 정밀 탐색·좌표 클릭이 핵심(위치탐색형) → **초고화질 16:9 정지 사진(JPG)** *(비용 1/10, 클릭 정확도 100%)*
5. **표준 파일명 & 연동 규격**: `<id>.mp4` / `<id>.jpg` 규칙을 처음부터 정해두고, 웹앱 엔진이 그 폴더만 스캔해 자동 반영되게 설계

### 2단계. AI 영상/사진 오류 0%를 위한 "5대 불변 프롬프트 공식"
Google Flow(Imagen + Veo) 등 생성형 AI에 운전석·안전 시나리오를 넣을 때 **무조건 포함하는 5가지 제약조건**입니다.
1. **시점·렌즈 고정**: `wide-angle 18mm rectilinear (zero fisheye distortion) first-person driver-seat cockpit POV` (어안 왜곡으로 보행자가 너무 작아지는 것을 막으면서도 좌·우 사이드미러와 상단 미러를 16:9 한 화면에 수납)
2. **차종별 미러 명시**:
   - 버스: 좌/우 세로형 사이드미러 + 상단 **차내 승객 룸미러** (+ 필요 시 우측 언더미러)
   - 화물: 좌/우 2단 세로형 사이드미러 + 상단 **후방카메라 LCD 모니터** + **우측 원형 전방 언더미러**
   - 택시/승용: 좌/우 가로형 사이드미러 + 상단 **실내 룸미러**
3. **거리·개체수 잠금 + 프레임 QA**: 시작 프레임에서 위험물까지 **20~25m 빈 도로 확보**, `ONLY ONE person wearing [구체적 옷 색상], NO second person spawns` + 생성 후 육안 QA 및 실제 전조 시각(`onsetSec`) 기록
4. **자동 제동 금지 · 접촉 전 자연 종료**: `maintains constant speed with NO braking, NO swerving, and NO collision, ending cleanly BEFORE any contact` *(영상 속 차가 알아서 멈추면 정답 스포일러가 되므로, 실제 제동 정지·적색 위험선은 웹 앱이 교육생 터치 시점에 처리)*
5. **텍스트 깨짐 차단**: `clean blank signage, no readable Korean or English text, no subtitles, no watermark` *(한글 표지/안내는 웹 앱 HUD·오버레이로 제공)*

### 3단계. 다음 프로젝트에서 그대로 복붙하는 "원샷 마스터 요청 프롬프트"

앞으로 새 교육 콘텐츠를 제작할 때, 첫 메시지에 아래 양식만 채워 넣으면 **기획 → 앱 코드 보완 → 파일명 규격 → 40문항 프롬프트 → 3종 파일럿 검증 → 일괄 자동 매핑**까지 한 번에 설계됩니다.

```markdown
[프로젝트 원샷 제작 요청]
1. 대상 시스템/폴더: (예: hwaseong-hazard-app/, 기존 questions.json 40문항 기준)
2. 교육 본질(필수 요소): 1인칭 운전석 시점(좌·우 사이드미러, 차종별 룸미러/모니터/언더미러 포함)에서 위험 전조를 인지하는 실사 자료 제작
3. 제외 요소(신경 쓰지 말 것): 특정 지역/센터 실제 배경 재현 불필요, 화면 내 읽히는 글자/간판 전부 제거
4. 사용 툴 및 보유 자원: Google Flow (보유 크레딧: 약 1,000개), 로컬 PC(Windows, ffmpeg 미설치)
5. 미디어 전략:
   - 동적 반응 문항(Q1~Q5): 2단계 공정(Images 16:9 시작프레임 → Veo 3.1 Lite Frames to Video) → videos/<id>.mp4
   - 정적 탐색 문항(Q6~Q10): 고화질 16:9 운전석 실사 사진 → images/<id>.jpg
6. AI 오류 방지 규칙 적용: 18mm 무왜곡 광각 미러 노출, 시작거리 20~25m 확보, 위험 대상 1명/1대 색상 고정(복제 금지), 일정 속도 유지(자동 제동·충돌 금지, 접촉 전 종료), 생성 후 전조 시각(onsetSec) 실측 반영, 텍스트/워터마크 제거
7. 한 번에 산출해 줄 것:
   ① 대표 3종 파일럿 테스트용 프롬프트 + 40문항 전체 복붙 프롬프트 문서(.md)
   ② videos/*.mp4 와 images/*.jpg 를 웹앱에 자동 연결·렌더링·좌표인식까지 완료하는 엔진 수정 및 자동 매핑 스크립트
   ③ 파일 투입 후 원클릭 검증 명령어
```

---

## 6. 핵심 운영 불변 규칙 (절대 깨뜨리면 안 되는 앱 사양)

1. **`교육 전(pre)` 무스포일러**: 사전 평가 제출 시 정답·점수·해설을 절대 노출하지 않음 (`showFeedbackOnPre: false`).
2. **`0기` = 테스트 모드**: 강사/점검용 데이터는 `0기`로 입력해 실교육 기수 통계와 자동 분리.
3. **버스 상단 룸미러 = 차내 승객 확인용**: 대형 버스는 후면 유리가 없으므로 상단 룸미러는 외부 도로가 아니라 **통로·승객·하차문**을 비춰야 함.
4. **백업 파일 보존**: `index_12.05_v1.html`, `index_v2.html`, `index_v3.html`, `index_v4.html`은 절대 수정·삭제 금지.
5. **파일 수정 시 양방향 동기화**: `questions.json`을 수정하면 반드시 `assets/default-questions.js`도 함께 갱신해야 오프라인/로컬 환경에서도 동일하게 동작함.
