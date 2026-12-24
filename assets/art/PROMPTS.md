# 인생여권 아트 프롬프트 (Higgsfield · Nano Banana Unlimited)

모든 이미지는 `higgsfield.ai` 의 **Nano Banana (무제한 모드)** 로 생성한 뒤 WebP (q80–82) 로 압축했습니다.
텍스트·워터마크가 없는 원본 PNG 는 `/workspace/work/art-src/lifesimul/` 에 보관했습니다.

공통 스타일: hand-painted gouache + risograph grain, cream paper, mustard yellow / brick red / deep teal,
nostalgic mid-century picture-book style. (모든 프롬프트에 `No text, no letters, no numbers, no watermark, no logos, no people.`)

| 파일 | 비율 | 프롬프트 요약 |
| --- | --- | --- |
| `hero.webp` | 9:16 | 별과 초승달, 금빛 별자리 실, 빛나는 지구, 펼친 여권에서 별로 이어지는 운명의 실, 여행가방·나침반·종이비행기. 아래 1/4은 제목 오버레이용 어두운 그라데이션 |
| `og.webp` | 16:9 | 크림색 책상 위 펼친 여권, 인생의 황금 길이 언덕·도시·바다·일출로 이어지는 와이드 배너, 우표·나침반·종이비행기 |
| `cover.webp` | 3.2:1 | `og-src.png` 에서 여권·황금 길·나침반 부분을 잘라 인트로 상단 커버로 사용 |
| `stage-child.webp` | 3:4 | 햇살 좋은 오전, 작은 동네 — 시계탑 초등학교, 미끄럼틀, 벚꽃 가지와 종이학, 지붕 낮은 집들, 흙길 |
| `stage-teen.webp` | 3:4 | 조용한 밤 창가 책상 — 쌓인 교과서, 스탠드 불빛, 의자 위 교복 재킷, 헤드폰, 코코아, 창밖 초승달과 별 |
| `stage-youth.webp` | 3:4 | 황혼의 도시 옥상 테라스 — 대학 캠퍼스와 스카이라인, 자전거, 커피잔, 화분과 스트링 라이트, 흩날리는 벚꽃잎 |
| `stage-adult.webp` | 3:4 | 노을빛 도시 거리 모퉁이 — 작은 상점과 사무실 창가(노트북·커피), 배달 스쿠터, 버스 정류장, 화분, 긴 그림자 |
| `stage-mid.webp` | 3:4 | 황금빛 오후의 교외 주택 베란다 — 꽃밭과 물뿌리개, 나무 그네, 가족사진·티컵, 진입로의 세단, 조용한 동네 길 |
| `stage-elder.webp` | 3:4 | 가을 공원의 나무 벤치 — 은행나무 낙엽, 오리 연못, 정자, 가로등에 매인 빨간 풍선, 따뜻한 석양 |

## 캐릭터 (`char-*.webp`, `face-*.webp`)

무대 위 캐릭터는 배경과 같은 화풍의 **2D 전신 일러스트**입니다. 흰 배경으로 생성한 `char-{m,f}-{stage}-src.png`
(864×1152)에서 테두리에 연결된 흰 배경만 제거해 투명 WebP(높이 420px, 약 17~20KB)로 만들고,
같은 원본에서 얼굴을 정사각 크롭해 헤더 아바타 `face-*.webp`(200×200)를 만듭니다.
아동(child)을 기준으로 `--edit` 로 나이를 먹여 같은 인물의 얼굴·화풍을 유지했습니다.

| 캐릭터 | 나이 | 의상 요약 |
| --- | --- | --- |
| `*-child` | 8~12세 | 남: 초록 카디건·크림 셔츠·갈색 반바지·노란 책가방 / 여: 초록 카디건·크림 블라우스·갈색 주름치마·노란 책가방 |
| `*-teen` | 13~18세 | 짙은 청록 교복 재킷·흰 셔츠·노란 책가방 |
| `*-youth` | 19~29세 | 남: 벽돌색 재킷·크림 티·청바지 / 여: 벽돌색 재킷·청바지·노란 크로스백 |
| `*-adult` | 30~49세 | 남: 따뜻한 갈색 재킷·슬랙스·가방 / 여: 캐러멜 브레이저·슬랙스·가죽 핸드백 |
| `*-mid` | 50~64세 | 갈색·회색 머리 칼레이, 둥근 안경, 올리브/청록 니트 |
| `*-elder` | 65세~ | 백발·은발, 둥근 안경, 베이지 조끼 / 더스티 로즈 카디건 |

공통 접미사: `Hand-painted gouache with soft risograph grain, nostalgic mid-century picture-book storybook style, warm palette of mustard yellow, brick red, deep teal. Entire body visible from head to toe, centered, standing straight, arms relaxed at sides. Plain solid pure white background, isolated character with no ground shadow, no scenery, no border. No text, no letters, no numbers, no watermark, no logos.`

처리 스크립트: `work/art-src/lifesimul/process_chars.py` (원본 PNG → 투명 WebP + 얼굴 크롭).
