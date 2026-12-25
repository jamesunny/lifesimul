# 인생여권 · 나의 인생 시뮬레이션 (Life Passport)

어디서 태어나는지부터 삶의 끝까지 — **Phaser 3** 기반 모바일 세로뷰 인생 시뮬레이션.

- 라이브 (Vercel): https://lifesimul.vercel.app/
- 라이브 (GitHub Pages): https://jamesunny.github.io/lifesimul/
- 저장소: https://github.com/jamesunny/lifesimul

## 게임 소개

8살, 초등학교에 입학하는 순간부터 한 사람의 인생을 살아가는 모바일 세로뷰 게임입니다.
시작할 때 **어디서 태어나는지**가 정해집니다. 전 세계 86개국 + 기타의 실제 출생 통계
(UN WPP 2024 출생아 수 비중)로 출생 국가가 뽑히고, 그 나라의 도시화율·소득 분포로
**도시/시골**과 **가정 형편(0~4단계)** 이 정해져 여권 첫 도장으로 찍힙니다.
출생지는 첫 스탯(건강·행복·지능)과 첫 저축(용돈)에 반영되고, 여권 헤더와 엔딩에 평생 남습니다.
인트로에서 **🎲 출생 통계로 뽑기**(기본) 또는 **📍 나라 직접 고르기**(86개국 목록·인기 나라·검색) 중 하나를 골라 시작할 수 있습니다.
직접 고른 나라도 도시/시골과 가정 형편은 그 나라 통계 분포대로 정해집니다.

### 게임 시스템
- **인생여권 헤더** — 이름·나이·생애 단계·출생지, 건강/행복/매력/지능, 현금, 총자산(현금+부동산+차량+주식+수집품), ⚡ 행동력
- **활동** — 공부·놀기·운동·특기·동아리·봉사·아르바이트·자격증·수학여행 (성인: 일·승진·자기계발·여행·취미·파티 등)
- **건강** — 검진·병원·휴식·자기관리·헬스·상담·수술, 질병 진단/치료 분기
- **관계** — 친구·반려동물·소개팅·연애·프로포즈·이별·이혼·아이 갖기
- **재산** — 취업/퇴사, 창업, 부동산(매매·임대), 자동차, 주식, 수집품
- **다음 해로 넘어가기** — 부동산 시세·임대수익·차량 감가/유지비·재산세·자동차세·주식 변동·사업 수익·질병 진행·랜덤 이벤트·스토리 체인
- **업적 70+종**, 엔딩 등급, 인생 점수, 기기 내 최고 기록(localStorage)
- **Phaser 3 장면** — 생애 단계(초등학생 → 중·고등학생 → 청년기 → 성인기 → 중년기 → 노년기)별 배경 일러스트, **Higgsfield 2D 일러스트 캐릭터(남/여 × 6단계 = 12종)**, 파티클, 탭 반응, 능력치 변화 플로팅 텍스트, 단계 전환 배너·스탬프 연출
- **모바일 안전 레이아웃** — `height:100dvh`(+`100vh` 폴백)와 `env(safe-area-inset-bottom)`로 iOS Safari 하단 플로팅 주소창·홈 인디케이터에 '다음 해로 넘어가기' 버튼이 가리지 않음. 짧은 뷰포트(≤760px)에서는 헤더·무대·로그·하단 도크를 압축해 4개 행동 버튼과 다음 해 버튼이 한 화면에 들어옴

## 출생지 데이터

`js/countries.js` — 86개국 + 기타. 출생아 수(백만/년), 인구, 성별 기대수명, 영아·5세 미만 사망률,
1인당 GDP(PPP), 지니계수, 평균 교육연수, 대학 취학률, 합계출산율, 삶의 만족도, 도시화율, 농업 고용 비중,
의료비 본인부담률, HIV·살인·자살·흡연·교통사고 사망률, 모성사망비, 주요 도시 목록.

출처: UN WPP 2024, UN IGME, World Bank WDI, WHO GHE, UNESCO UIS, UNDP HDR, ILO, UNAIDS, UNODC,
UNICEF, World Happiness Report 2024 (2023–24년 어림값). 세계 지도는 Natural Earth 1:110m(공공영역) 격자.

`js/birth.js` — 출생 통계 가중 추첨, 도시/시골 추첨, 가정 형편(로그정규 소득 분포) 추첨,
출생지 초기 보정(`birthStartBonus`), 출생지 세계 지도(`drawBirthMap`).

## 아트

`assets/art/` 의 모든 이미지는 Higgsfield(`higgsfield.ai`) **Nano Banana Unlimited 모드**로 생성한
일러스트를 WebP(품질 80~85)로 압축한 것입니다. 텍스트·워터마크 없음.

| 파일 | 용도 | 크기 |
| --- | --- | --- |
| `hero.webp` | 타이틀 스플래시 배경 (preload, `fetchpriority=high`) | 860×1600 |
| `cover.webp` | 인트로 상단 여권 커버 | 640×200 |
| `stage-child.webp` | 초등학생 배경 | 720×960 |
| `stage-teen.webp` | 중·고등학생 배경 | 720×960 |
| `stage-youth.webp` | 청년기 배경 | 720×960 |
| `stage-adult.webp` | 성인기(직장·창업) 배경 | 720×960 |
| `stage-mid.webp` | 중년기 배경 | 720×960 |
| `stage-elder.webp` | 노년기 배경 | 720×960 |
| `og.webp` | OG/공유 카드 이미지 | 1200×630 |
| `char-{m,f}-{child,teen,youth,adult,mid,elder}.webp` | 무대 위 2D 캐릭터 (성별 × 생애 6단계, 투명 WebP) | 높이 420 |
| `face-{m,f}-{child,teen,youth,adult,mid,elder}.webp` | 여권 헤더 프로필 아이콘 (같은 캐릭터 얼굴 크롭) | 200×200 |
| `evt-*.webp` (17종) | 이벤트 팝업·스토리/진단 시트·스탬프·엔딩용 2D 일러스트 (31개 카테고리 → 17종 매핑) | 640×270 |

- 히어로는 `<link rel="preload" as="image" fetchpriority="high">`, 나머지 DOM 이미지는 `loading="lazy" decoding="async"` + 고정 `width/height`(CLS 0).
- 생애 단계 배경과 12종 캐릭터는 Phaser 텍스처로 로드됩니다. 캐릭터는 흰 배경 원본에서 배경을 제거한 투명 WebP(약 17~20KB)이고, 나이가 단계 경계(13·19·30·50·65세)를 넘으면 scene.js 가 해당 단계 캐릭터로 교체합니다. 헤더 아바타도 같은 캐릭터의 얼굴 크롭(face-*.webp)으로 바뀝니다. SVG/벡터 폴백은 두지 않으며 모든 일러스트는 Higgsfield 2D WebP만 사용합니다.
- 이벤트·바텀시트·스탬프·엔딩의 `illustrationCard()`는 옛 픽셀 SVG 다이오라마를 버리고 `evt-*.webp` 를 고정 비율(`aspect-ratio: 640 / 270`) + `object-fit: cover` 로 렌더링합니다. 카테고리 매핑은 `js/game.js` 의 `EVT_ART`(예: study·school→evt-study, health·diagnosis→evt-health, generic·danger·weather→evt-unexpected, death→evt-death).

## 기술 스택

- **Phaser 3.90** (`vendor/phaser.min.js`, Arcade Physics 빌드) — 장면·캐릭터·파티클·전환 (세로 430×900, `Phaser.Scale.FIT`)
- **DOM/CSS HUD** — 선명한 한글 UI(여권 헤더·로그·바텀시트·출생 공개·엔딩). `.phone` 프레임(최대 430px) 안에 캔버스와 HUD 결합
- 정적 사이트 (빌드 도구 없음), Web Audio API 합성 효과음, `localStorage` 설정/기록
- 폰트: Galmuri, Do Hyeon, Gowun Dodum, Nanum Gothic (외부 CSS)

## 파일 구조

```
index.html            # 타이틀·인트로·출생 공개·여권 헤더·스테이지·로그·독·시트
css/app.css           # 모바일 세로뷰 UI 스타일
js/countries.js       # 세계 출생 데이터 + 세계 지도 마스크
js/birth.js           # 출생지 추첨 · 초기 보정 · 출생지 지도
js/game.js            # 인생 시뮬레이션 엔진 + DOM HUD (원본 인생여권 로직 100%)
js/scene.js           # Phaser 3 장면(배경·캐릭터·파티클·탭 반응·단계 전환)
vendor/phaser.min.js  # Phaser 3.90.0 (Arcade Physics min)
assets/art/*.webp     # Higgsfield 일러스트 (WebP)
tools/test_flow.py    # 로컬 E2E (Playwright, 모바일 390×844 + Safari 가용 높이 390×660 + 데스크톱 1320×900)
tools/test_live.py    # 라이브 스모크 (Playwright, 모바일 390×844 + 390×660)
```

## 로컬 실행

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## 테스트

```bash
python3 tools/test_flow.py                                # 로컬 E2E
python3 tools/test_live.py https://lifesimul.vercel.app/   # 라이브 스모크
```

## 라이선스

MIT
