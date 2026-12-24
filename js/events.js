// ============================================================================
// 별빛 연대기 · Starlight Chronicle — life events, choices, milestones
// All texts are bilingual objects { ko, en }.
// ============================================================================

// ---- Yearly story beats (no choice, just narrative) -------------------------
// { id, age:[min,max], once?, cd? (cooldown yrs), w, cond?(s), text:{ko,en} }
export const BEATS = [
  // childhood
  { id: 'b_toddle', age: [1, 2], once: true, w: 3, text: { ko: '첫 걸음마를 뗐다. 세상이 두 걸음 넓어졌다.', en: 'Took a first step. The world grew two steps wider.' } },
  { id: 'b_word', age: [1, 2], once: true, w: 3, text: { ko: '첫 낱말을 냈다. 가족이 한참을 웃었다.', en: 'A first word came out. The family laughed for a long while.' } },
  { id: 'b_hu', age: [2, 4], once: true, w: 2, cond: (s) => s.wealthTier <= 1, text: { ko: '배고픈 밤이 잦았지만, 어머니의 노래는 늘 있었다.', en: 'Many nights were hungry, but mother\'s song was always there.' } },
  { id: 'b_play', age: [2, 4], once: true, w: 2, cond: (s) => s.wealthTier >= 2, text: { ko: '동네의 작은 놀이터가 세상의 전부였다.', en: 'The little playground nearby was the whole world.' } },
  { id: 'b_firstfriend', age: [4, 6], once: true, w: 3, text: { ko: '첫 친구가 생겼다. 하루가 짧게 느껴졌다.', en: 'A first friend appeared. Days felt shorter.' } },
  { id: 'b_move_house', age: [3, 6], once: true, w: 1, text: { ko: '가족이 낯선 동네로 이사했다.', en: 'The family moved to an unfamiliar neighbourhood.' } },
  // school
  { id: 'b_school_no', age: [6, 9], once: true, w: 3, cond: (s) => s.wealthTier <= 1 && s.country.edu < 8, text: { ko: '학교 대신 밭과 가게를 드나들었다.', en: 'Went to the fields and shops instead of school.' } },
  { id: 'b_school_yes', age: [6, 8], once: true, w: 3, cond: (s) => !(s.wealthTier <= 1 && s.country.edu < 8), text: { ko: '새 가방을 메고 학교 문을 열었다.', en: 'With a new bag, opened the school gate.' } },
  { id: 'b_exam', age: [8, 14], once: true, w: 2, text: { ko: '시험지의 빨간 동그라미에 가슴이 뛰었다.', en: 'The red marks on the test paper set the heart racing.' } },
  { id: 'b_sports_day', age: [9, 15], cd: 5, w: 2, text: { ko: '운동장의 흙먼지와 함성이 즐거웠다.', en: 'The dust and cheers of the school field were joy itself.' } },
  { id: 'b_festival', age: [7, 16], cd: 6, w: 1.5, text: { ko: '마을의 명절 불빛이 밤하늘을 채웠다.', en: 'Festival lights of the town filled the night sky.' } },
  { id: 'b_voice_change', age: [12, 14], once: true, w: 2, text: { ko: '목소리가 변하고, 세상이 갑자기 낯설어졌다.', en: 'The voice changed, and the world suddenly felt strange.' } },
  { id: 'b_nightsky', age: [14, 17], once: true, w: 3, text: { ko: '고향의 밤하늘이 유난히 맑았던 날이 있었다.', en: 'There was a night the hometown sky was unusually clear.' } },
  { id: 'b_dream_talk', age: [15, 18], once: true, w: 2, text: { ko: '친구와 미래를 밤새 이야기했다.', en: 'Talked about the future with a friend until dawn.' } },
  // young adult
  { id: 'b_18', age: [18, 19], once: true, w: 3, text: { ko: '성인의 문턱에 섰다. 세상이 넓고도 낯설었다.', en: 'Stood at the threshold of adulthood. The world was wide and strange.' } },
  { id: 'b_city_light', age: [18, 24], once: true, w: 2, cond: (s) => s.country.urb > 40, text: { ko: '도시의 불빛을 처음으로 밟아 보았다.', en: 'Stepped into the lights of the city for the first time.' } },
  { id: 'b_first_pay', age: [19, 26], once: true, w: 2.5, text: { ko: '첫 월급으로 가족에게 작은 선물을 샀다.', en: 'Bought a small gift for family with the first pay.' } },
  { id: 'b_first_room', age: [21, 29], once: true, w: 2, text: { ko: '작은 방 하나가 첫 자취방이었다.', en: 'A single small room was the first home of one\'s own.' } },
  { id: 'b_old_friend', age: [26, 40], cd: 10, w: 1.5, text: { ko: '오래된 친구와 다시 만나 밤늦게까지 웃었다.', en: 'Met an old friend again and laughed late into the night.' } },
  // adult
  { id: 'b_late_dinner', age: [28, 45], cd: 7, w: 2, text: { ko: '늦은 저녁, 도시의 불빛 아래에서 밥을 먹었다.', en: 'A late dinner under the city lights.' } },
  { id: 'b_child_laugh', age: [28, 45], once: true, w: 3, cond: (s) => s.children > 0, text: { ko: '아이의 첫 웃음소리가 집을 가득 채웠다.', en: 'A child\'s first laugh filled the whole house.' } },
  { id: 'b_body_warns', age: [35, 50], once: true, w: 2, text: { ko: '몸이 먼저 쉬어 달라고 말했다.', en: 'The body was the first to ask for rest.' } },
  { id: 'b_mirror', age: [40, 46], once: true, w: 2, text: { ko: '거울 속 얼굴이 낯설 만큼 어른이 되어 있었다.', en: 'The face in the mirror had become a stranger adult.' } },
  { id: 'b_parents_grey', age: [40, 56], once: true, w: 2, text: { ko: '부모님의 머리칼이 하얗게 변해 있었다.', en: 'A parent\'s hair had turned white.' } },
  { id: 'b_spouse_quarrel', age: [30, 55], cd: 9, w: 2, cond: (s) => s.married || s.partnered, text: { ko: '배우자와 사소한 일로 다퉜다. 밤이 되어 서로 웃었다.', en: 'Quarrelled over something small; by night, laughed together.' } },
  { id: 'b_work_praise', age: [27, 58], cd: 8, w: 2, text: { ko: '일터에서 인정받아 작은 상을 받았다.', en: 'Recognised at work and given a small award.' } },
  { id: 'b_read_book', age: [22, 70], cd: 9, w: 1.5, text: { ko: '오랜만에 책 한 권을 끝까지 읽었다.', en: 'Finished a whole book for the first time in a long while.' } },
  // older
  { id: 'b_50_view', age: [49, 52], once: true, w: 3, text: { ko: '지나온 길이 한 폭의 그림처럼 보였다.', en: 'The road behind looked like a single painted scroll.' } },
  { id: 'b_child_wed', age: [48, 66], once: true, w: 2, cond: (s) => s.children > 0, text: { ko: '아이의 결혼식에서 눈물이 났다.', en: 'Tears came at a child\'s wedding.' } },
  { id: 'b_tea_friend', age: [52, 72], cd: 8, w: 2, text: { ko: '오래된 친구와 차를 마시며 젊은 날을 이야기했다.', en: 'Drank tea with an old friend and talked of younger days.' } },
  { id: 'b_grandchild', age: [56, 70], once: true, w: 2.5, cond: (s) => s.children > 0, text: { ko: '첫 손주가 무릎 위에서 잠이 들었다.', en: 'A first grandchild fell asleep on the lap.' } },
  { id: 'b_morning_walk', age: [62, 80], cd: 6, w: 2, text: { ko: '아침 산책길의 공기가 유난히 맑았다.', en: 'The morning walk was unusually crisp and clear.' } },
  { id: 'b_obituary', age: [68, 88], cd: 7, w: 1.5, text: { ko: '오래된 친구의 부고를 받았다. 한참을 앉아 있었다.', en: 'News came that an old friend had passed. Sat still for a long while.' } },
  { id: 'b_photo', age: [72, 90], cd: 5, w: 2, text: { ko: '창가에 앉아 오래된 사진을 들여다보았다.', en: 'Sat by the window and looked long at an old photograph.' } },
  { id: 'b_quiet_days', age: [82, 110], cd: 4, w: 2, text: { ko: '하루의 대부분을 조용히, 창밖을 보며 보냈다.', en: 'Most of the day passed quietly, watching the window.' } },
  // conditional flavour
  { id: 'b_migrant_home', age: [26, 85], cd: 9, w: 1.5, cond: (s) => s.migrated, text: { ko: '고국의 소식을 들으며 잠시 창밖을 보았다.', en: 'Heard news from the old country and looked out of the window awhile.' } },
  { id: 'b_urban_night', age: [25, 80], cd: 10, w: 1, cond: (s) => s.urban, text: { ko: '도시의 밤은 늘 불이 꺼지지 않는다.', en: 'The city night never quite turns its lights off.' } },
  { id: 'b_rural_season', age: [8, 85], cd: 8, w: 1, cond: (s) => !s.urban, text: { ko: '계절의 냄새로 한 해가 지나가는 것이 느껴졌다.', en: 'A year could be felt passing by the smell of the seasons.' } },
  { id: 'b_region_asia', age: [6, 80], cd: 9, w: 1, cond: (s) => s.country.region === 'asia', text: { ko: '명절이면 온 가족이 한 상에 둘러앉았다.', en: 'At the festival, the whole family sat around one table.' } },
  { id: 'b_region_africa', age: [6, 80], cd: 9, w: 1, cond: (s) => s.country.region === 'africa', text: { ko: '장마가 지나간 들판에 초록이 올라왔다.', en: 'After the rains, green rose over the fields.' } },
  { id: 'b_region_europe', age: [6, 80], cd: 9, w: 1, cond: (s) => s.country.region === 'europe', text: { ko: '겨울의 긴 밤을 난로 곁에서 보냈다.', en: 'Passed a long winter night by the hearth.' } },
  { id: 'b_region_americas', age: [6, 80], cd: 9, w: 1, cond: (s) => s.country.region === 'americas', text: { ko: '축제의 북소리가 광장을 울렸다.', en: 'Festival drums rang across the square.' } },
  { id: 'b_region_oceania', age: [6, 80], cd: 9, w: 1, cond: (s) => s.country.region === 'oceania', text: { ko: '바다 바람이 마을을 스치고 지나갔다.', en: 'Sea wind brushed across the town.' } },
  { id: 'b_drought', age: [10, 70], cd: 9, w: 1.5, cond: (s) => s.country.gdp < 4000, text: { ko: '가뭄이 든 해에는 물을 아껴 썼다.', en: 'In a dry year, water was used with care.' } },
  { id: 'b_snow', age: [8, 75], cd: 10, w: 1, cond: (s) => Math.abs(s.country.lat) > 35, text: { ko: '첫눈이 내린 날, 마을이 조용해졌다.', en: 'On the day of the first snow, the town went quiet.' } },
];

// ---- Choice offers ---------------------------------------------------------
// effects: health, happy, know, rel (points), money (× one year of baseline income),
//          incomeMult (multiplier on future earnings), set {...flags}, special strings
export const OFFERS = [
  {
    id: 'school_focus', ages: [7, 13], once: true, w: 3,
    title: { ko: '학교에서의 하루', en: 'A day at school' },
    text: { ko: '수업이 끝난 뒤, 무엇에 마음을 쓸까요?', en: 'After class, where will you put your heart?' },
    options: [
      { id: 'study', label: { ko: '공부에 몰두한다', en: 'Dive into study' }, desc: { ko: '지식이 크게 오르지만 노는 시간은 줄어든다.', en: 'Knowledge rises, playtime shrinks.' }, out: { ko: '책상 앞에 앉아 있는 시간이 길어졌다.', en: 'Long hours at the desk followed.' }, fx: { know: 7, happy: -2, rel: -1 } },
      { id: 'friends', label: { ko: '친구들과 어울린다', en: 'Stay close to friends' }, desc: { ko: '관계와 행복이 오른다.', en: 'Relationships and happiness rise.' }, out: { ko: '웃음소리가 끊이지 않는 방과 후였다.', en: 'After-school hours full of laughter.' }, fx: { rel: 6, happy: 3, know: -1 } },
      { id: 'sport', label: { ko: '몸을 움직인다', en: 'Move your body' }, desc: { ko: '건강이 오르고 기분이 좋아진다.', en: 'Health and mood improve.' }, out: { ko: '해 질 녘 운동장을 달렸다.', en: 'Ran the field at sunset.' }, fx: { health: 5, happy: 2 } },
      { id: 'chores', label: { ko: '집안일을 돕는다', en: 'Help the family' }, desc: { ko: '가계에 보탬이 되지만 배움은 조금 줄어든다.', en: 'Helps the household, costs a little learning.' }, cond: (s) => s.wealthTier <= 2, out: { ko: '작은 손으로 물통과 장바구니를 날랐다.', en: 'Small hands carried water and shopping bags.' }, fx: { money: 0.12, rel: 3, know: -2, health: -1 } },
    ],
  },
  {
    id: 'talent_spark', ages: [10, 15], once: true, w: 2.5,
    title: { ko: '타고난 별의 씨앗', en: 'The seed of your innate star' },
    text: { ko: '타고난 재능이 조금씩 모습을 드러냅니다. 이 씨앗을 어떻게 할까요?', en: 'Your innate gift begins to show. What will you do with the seed?' },
    options: [
      { id: 'pursue', label: { ko: '재능을 키운다', en: 'Nurture the gift' }, desc: { ko: '시간과 노력이 드는 대신 재능이 꽃핀다.', en: 'Costs time and effort; the gift blooms.' }, out: { ko: '좋아하는 일을 매일 조금씩 해 보았다.', en: 'Did the thing you loved, a little every day.' }, fx: { know: 4, happy: 4, set: { talentBoost: 1 } } },
      { id: 'realistic', label: { ko: '현실을 택한다', en: 'Choose the practical path' }, desc: { ko: '지금의 생활을 돕는 쪽을 택한다.', en: 'Pick what helps daily life now.' }, out: { ko: '재능은 마음 깊은 곳에 조용히 접어 두었다.', en: 'Folded the gift quietly away for now.' }, fx: { money: 0.1, happy: -1, know: 1 } },
    ],
  },
  {
    id: 'teen_path', ages: [16, 17], once: true, w: 4,
    title: { ko: '앞날의 씨앗', en: 'A seed for the years ahead' },
    text: { ko: '곧 성인이 됩니다. 어떤 길을 바라보고 있나요?', en: 'Adulthood is near. Which road are you looking towards?' },
    options: [
      { id: 'academic', label: { ko: '대학 진학을 준비한다', en: 'Prepare for university' }, desc: { ko: '지식이 오르고 더 넓은 세상이 열린다.', en: 'Knowledge rises; a wider world opens.' }, out: { ko: '밤늦게까지 책과 씨름하는 날이 늘었다.', en: 'More late nights bent over books.' }, fx: { know: 6, happy: -1, set: { ambition: 'academic' } } },
      { id: 'vocational', label: { ko: '기술을 배운다', en: 'Learn a trade' }, desc: { ko: '손에 잡히는 기술이 평생의 밥이 된다.', en: 'A skill in hand becomes lifelong bread.' }, out: { ko: '공구와 기계를 다루는 법을 배우기 시작했다.', en: 'Began learning tools and machines.' }, fx: { know: 3, happy: 1, incomeMult: 1.06, set: { ambition: 'vocational' } } },
      { id: 'work', label: { ko: '일찍 일을 시작한다', en: 'Start earning early' }, desc: { ko: '지금부터 돈을 벌어 가계를 돕는다.', en: 'Earn from now and help the household.' }, out: { ko: '어린 나이에 어깨가 조금 무거워졌다.', en: 'At a young age, the shoulders grew a little heavier.' }, fx: { money: 0.3, know: -1, rel: 1, set: { ambition: 'work' } } },
      { id: 'art', label: { ko: '예술·운동의 길을 본다', en: 'Look to art or sport' }, desc: { ko: '행복과 관계가 오른다. 안정은 불확실하다.', en: 'Happiness and bonds rise; stability less sure.' }, out: { ko: '무대 위에서 가슴이 뛰는 것을 처음 느꼈다.', en: 'Felt the heart pound on a stage for the first time.' }, fx: { happy: 5, rel: 2, incomeMult: 0.98, set: { ambition: 'art' } } },
    ],
  },
  {
    id: 'higher_ed', ages: [18, 20], once: true, w: 6,
    title: { ko: '성인이 되어', en: 'Coming of age' },
    text: { ko: '성인의 첫 갈림길입니다. 무엇을 택할까요?', en: 'The first fork of adulthood. What will you choose?' },
    options: [
      { id: 'university', label: { ko: '대학에 간다', en: 'Go to university' }, desc: { ko: '학비가 들지만 지식과 앞날이 크게 열린다.', en: 'Costs tuition, but opens knowledge and future.' }, cond: (s) => s.ambition === 'academic' || s.stats.know >= 50, out: { ko: '낯선 캠퍼스의 강의실에서 첫 강의를 들었다.', en: 'Sat in a first lecture on an unfamiliar campus.' }, fx: { know: 9, happy: 3, rel: 3, money: -0.35, incomeMult: 1.22, set: { college: true, eduLevel: 'university' } } },
      { id: 'vocational', label: { ko: '직업학교·기술 훈련', en: 'Vocational training' }, desc: { ko: '기간이 짧고 바로 일할 수 있다.', en: 'Short course, into work quickly.' }, out: { ko: '학원과 현장을 오가며 기술을 익혔다.', en: 'Moved between workshop and site to learn a trade.' }, fx: { know: 5, incomeMult: 1.1, set: { eduLevel: 'vocational' } } },
      { id: 'work', label: { ko: '바로 일한다', en: 'Go straight to work' }, desc: { ko: '지금부터 경력과 소득이 쌓인다.', en: 'Experience and income start accruing now.' }, out: { ko: '첫 직장의 출근길이 시작되었다.', en: 'The commute to a first job began.' }, fx: { money: 0.3, rel: 1, incomeMult: 1.02, set: { eduLevel: 'highschool' } } },
    ],
  },
  {
    id: 'first_love', ages: [19, 28], once: true, w: 3.5,
    title: { ko: '인연의 실', en: 'A thread of affection' },
    text: { ko: '마음이 가는 사람이 생겼습니다.', en: 'Someone has caught your heart.' },
    options: [
      { id: 'confess', label: { ko: '마음을 고백한다', en: 'Speak your heart' }, desc: { ko: '관계와 행복이 오른다.', en: 'Bonds and happiness rise.' }, out: { ko: '떨리는 목소리로 마음을 전했고, 손을 잡았다.', en: 'With a trembling voice spoke the heart — and hands met.' }, fx: { rel: 6, happy: 5, set: { love: true } } },
      { id: 'wait', label: { ko: '나를 먼저 키운다', en: 'Grow yourself first' }, desc: { ko: '지식이 오르고 마음은 차분해진다.', en: 'Knowledge rises, the heart grows calm.' }, out: { ko: '그 마음을 접어 두고 지금의 일에 집중했다.', en: 'Folded the feeling away and focused on the present.' }, fx: { know: 4, happy: 1 } },
    ],
  },
  {
    id: 'migration', ages: [20, 34], once: true, w: 2.5,
    cond: (s) => !s.migrated && s.country.code !== 'ROW',
    title: { ko: '국경 너머의 별', en: 'Stars beyond the border' },
    text: { ko: '이 땅을 떠나 다른 나라에서 살아 볼 기회가 왔습니다. 배움과 손끝이 있다면 넘을 수 있을지도 모릅니다.', en: 'A chance comes to leave this land and live elsewhere. With learning and skill, the crossing may be possible.' },
    options: [
      { id: 'stay', label: { ko: '이 땅에 남는다', en: 'Stay on this land' }, desc: { ko: '곁의 사람들과 함께 뿌리를 내린다.', en: 'Put down roots beside the people here.' }, out: { ko: '떠나지 않았다. 고향의 흙 위에서 계속 걸었다.', en: 'Did not leave. Kept walking on the soil of home.' }, fx: { rel: 4, happy: 2 } },
      { id: 'move', label: { ko: '국경을 넘어 본다', en: 'Try crossing the border' }, desc: { ko: '성공하면 소득과 세상이 바뀐다. 실패하면 적지 않은 것을 잃는다.', en: 'Success changes income and world; failure costs a fair deal.' }, out: { ko: '낯선 나라의 공항에 내렸다.', en: 'Landed at an unfamiliar airport.' }, fx: { special: 'migrate' } },
    ],
  },
  {
    id: 'marriage', ages: [26, 39], once: true, w: 4.5,
    cond: (s) => !s.married && !s.partnered,
    title: { ko: '인생의 동반자', en: 'A companion for life' },
    text: { ko: '한 사람과 오래 걷는 이야기가 찾아왔습니다.', en: 'A story of walking long with someone has arrived.' },
    options: [
      { id: 'marry', label: { ko: '결혼한다', en: 'Marry' }, desc: { ko: '관계와 행복이 크게 오른다. 결혼식 비용이 든다.', en: 'Bonds and happiness rise a lot; a wedding costs.' }, out: { ko: '작은 결혼식에서 서로의 손을 잡았다.', en: 'Held each other\'s hands at a small wedding.' }, fx: { rel: 7, happy: 5, money: -0.4, set: { married: true } } },
      { id: 'together', label: { ko: '함께 살아 본다', en: 'Live together first' }, desc: { ko: '자유롭게 서로를 알아 간다.', en: 'Learn each other without a vow.' }, out: { ko: '두 사람의 물건이 한 집에 섞였다.', en: 'Two persons\' things mixed in one home.' }, fx: { rel: 5, happy: 3, set: { partnered: true } } },
      { id: 'alone', label: { ko: '혼자 걷는다', en: 'Walk alone' }, desc: { ko: '자유와 배움이 오른다.', en: 'Freedom and learning rise.' }, out: { ko: '혼자만의 길을 가기로 했다.', en: 'Chose to walk a road of one\'s own.' }, fx: { know: 3, happy: 1, rel: -1, set: { solo: true } } },
    ],
  },
  {
    id: 'children', ages: [27, 42], maxTimes: 2, w: 2.6,
    cond: (s) => (s.married || s.partnered) && s.children < 2,
    title: { ko: '새 생명의 실', en: 'A thread of new life' },
    text: { ko: '가정에 새 식구를 맞이할 수 있습니다.', en: 'A new member could join the household.' },
    options: [
      { id: 'have', label: { ko: '아이를 맞이한다', en: 'Welcome a child' }, desc: { ko: '기쁨이 크지만 시간과 돈이 든다.', en: 'Great joy, but costs time and money.' }, out: { ko: '집 안에 갓난아기의 울음소리가 울렸다.', en: 'A newborn\'s cry rang through the house.' }, fx: { happy: 6, rel: 4, money: -0.3, set: { _child: +1 } } },
      { id: 'none', label: { ko: '아이 없이 산다', en: 'Live without children' }, desc: { ko: '둘만의 시간과 여유를 지킨다.', en: 'Keep time and ease for two.' }, out: { ko: '아이 없는 둘만의 삶을 택했다.', en: 'Chose a life without children.' }, fx: { money: 0.2, happy: 1, rel: -1, set: { noMoreKids: true } } },
    ],
  },
  {
    id: 'career', ages: [25, 45], once: true, w: 4,
    title: { ko: '일의 갈림길', en: 'A fork at work' },
    text: { ko: '지금 하는 일을 넘어설 기회가 보입니다.', en: 'A chance to go beyond your present work appears.' },
    options: [
      { id: 'stable', label: { ko: '안정된 자리를 택한다', en: 'Take the steady post' }, desc: { ko: '소득이 조금 늘고 마음이 편하다.', en: 'A little more income and peace of mind.' }, out: { ko: '한 자리에서 묵묵히 일하기로 했다.', en: 'Chose to work quietly in one place.' }, fx: { happy: 3, health: 2, incomeMult: 1.08 } },
      { id: 'venture', label: { ko: '도전한다 (창업·이직)', en: 'Take the leap (venture or jump)' }, desc: { ko: '성공하면 크게 열리고, 실패하면 흔들린다.', en: 'Big if it works; shaken if it fails.' }, out: { ko: '새로운 일에 뛰어들었다.', en: 'Leapt into something new.' }, fx: { special: 'venture' } },
      { id: 'craft', label: { ko: '재능·손끝의 길', en: 'The path of your craft' }, desc: { ko: '좋아하는 일로 먹고산다.', en: 'Earn a living by what you love.' }, out: { ko: '손끝으로 만드는 일이 일이 되었다.', en: 'What the hands made became the work.' }, fx: { know: 3, happy: 4, incomeMult: 1.14 } },
    ],
  },
  {
    id: 'health_turn', ages: [32, 56], once: true, w: 2.5,
    title: { ko: '몸의 소식을 듣는다', en: 'The body sends word' },
    text: { ko: '몸이 보내는 작은 신호를 어떻게 할까요?', en: 'What will you do with the small signals the body sends?' },
    options: [
      { id: 'exercise', label: { ko: '운동을 시작한다', en: 'Start exercising' }, desc: { ko: '건강과 기분이 오른다.', en: 'Health and mood rise.' }, out: { ko: '매일 아침 몇 바퀴를 걷기 시작했다.', en: 'Began walking a few laps each morning.' }, fx: { health: 9, happy: 2 } },
      { id: 'checkup', label: { ko: '정기 검진을 받는다', en: 'Get a check-up' }, desc: { ko: '건강이 오르고 작은 비용이 든다.', en: 'Health rises for a modest cost.' }, out: { ko: '병원에서 나온 결과를 차분히 읽었다.', en: 'Read the clinic results calmly.' }, fx: { health: 6, happy: 1, money: -0.12 } },
      { id: 'ignore', label: { ko: '바쁜 일상에 맡긴다', en: 'Leave it to busy days' }, desc: { ko: '지금은 가벼이 지나가지만 건강이 조금 줄어든다.', en: 'Passes for now, but health slips a little.' }, out: { ko: '바쁘다는 핑계로 미루었다.', en: 'Put it off, saying there was no time.' }, fx: { money: 0.15, health: -5 } },
    ],
  },
  {
    id: 'disaster', ages: [12, 65], once: true, w: 1.8,
    cond: (s) => ['africa', 'asia'].includes(s.country.region) || s.country.gdp < 6000 || s.country.region === 'oceania',
    title: { ko: '계절의 분노', en: 'The season\'s fury' },
    text: { ko: '큰 비와 바람이 마을을 덮쳤습니다. 집과 이웃이 흔들립니다.', en: 'Heavy rain and wind have struck the town. Homes and neighbours stagger.' },
    options: [
      { id: 'help', label: { ko: '마을과 함께 견딘다', en: 'Stand with the town' }, desc: { ko: '관계가 오르지만 조금 다치고 잃는다.', en: 'Bonds rise; you lose a little and get hurt a little.' }, out: { ko: '이웃의 지붕을 함께 고쳐 주었다.', en: 'Helped mend a neighbour\'s roof.' }, fx: { rel: 7, happy: 1, health: -3, money: -0.18 } },
      { id: 'family', label: { ko: '가족만 챙긴다', en: 'Guard only your family' }, desc: { ko: '가족은 지켜 냈지만 이웃과 멀어졌다.', en: 'Family kept safe, but neighbours drift away.' }, out: { ko: '가족을 안고 낮은 방에 모여 밤을 지새웠다.', en: 'Held family close in a low room through the night.' }, fx: { rel: -2, health: 1, happy: -1 } },
      { id: 'evacuate', label: { ko: '잠시 피해 간다', en: 'Shelter elsewhere for a while' }, desc: { ko: '몸은 무사하지만 비용이 든다.', en: 'Safe body, but it costs.' }, out: { ko: '먼 친척 집에서 며칠을 보냈다.', en: 'Spent days at a distant relative\'s home.' }, fx: { health: 3, money: -0.22, know: 1 } },
    ],
  },
  {
    id: 'midlife', ages: [45, 59], once: true, w: 3.2,
    title: { ko: '중년의 나침반', en: 'A compass at midlife' },
    text: { ko: '남은 절반의 삶을 어디에 둘까요?', en: 'Where will you place the second half of life?' },
    options: [
      { id: 'learn', label: { ko: '새로운 것을 배운다', en: 'Learn something new' }, desc: { ko: '지식과 행복이 오른다.', en: 'Knowledge and happiness rise.' }, out: { ko: '오래 미뤄 둔 배움을 다시 시작했다.', en: 'Took up the learning long postponed.' }, fx: { know: 8, happy: 3, money: -0.1 } },
      { id: 'family', label: { ko: '가족 곁에 머문다', en: 'Stay close to family' }, desc: { ko: '관계와 행복이 오른다.', en: 'Bonds and happiness rise.' }, out: { ko: '저녁 식탁에 앉는 시간이 늘었다.', en: 'More evenings spent at the dinner table.' }, fx: { rel: 8, happy: 4 } },
      { id: 'work', label: { ko: '일에 모든 것을 쏟는다', en: 'Pour everything into work' }, desc: { ko: '소득이 오르지만 몸과 가족이 멀어진다.', en: 'Income rises; body and family drift.' }, out: { ko: '야근이 일상이 되었다.', en: 'Late nights at work became routine.' }, fx: { incomeMult: 1.12, health: -5, rel: -4, happy: -1 } },
    ],
  },
  {
    id: 'parents', ages: [38, 62], once: true, w: 2.2,
    title: { ko: '부모님의 황혼', en: 'A parent\'s twilight' },
    text: { ko: '나를 키워 준 분이 이제 돌봄이 필요합니다.', en: 'The one who raised you now needs care.' },
    options: [
      { id: 'stay', label: { ko: '곁을 지킨다', en: 'Stay by their side' }, desc: { ko: '시간과 돈이 들지만 마음이 깊어진다.', en: 'Costs time and money; the heart deepens.' }, out: { ko: '매일 저녁 곁에 앉아 이야기를 들었다.', en: 'Sat beside them each evening and listened.' }, fx: { rel: 7, happy: 2, money: -0.25 } },
      { id: 'treat', label: { ko: '최선의 치료를 한다', en: 'Seek the best care' }, desc: { ko: '큰 지출이지만 함께한 시간이 남는다.', en: 'Heavy cost, but time together remains.' }, out: { ko: '가능한 모든 방법을 찾아다녔다.', en: 'Sought every means available.' }, fx: { rel: 5, happy: 1, money: -0.8 } },
      { id: 'far', label: { ko: '멀리서 마음을 전한다', en: 'Send love from afar' }, desc: { ko: '작은 마음의 빚이 남는다.', en: 'A small debt of the heart remains.' }, out: { ko: '전화 너머로 안부를 물었다.', en: 'Asked after them over the phone.' }, fx: { rel: 2, happy: -1, money: -0.05 } },
    ],
  },
  {
    id: 'retire', ages: [62, 70], once: true, w: 5,
    title: { ko: '은퇴 후의 시간', en: 'The time after work' },
    text: { ko: '일터를 벗어났습니다. 남은 시간을 어떻게 보낼까요?', en: 'You have stepped away from work. How will the remaining time be spent?' },
    options: [
      { id: 'family', label: { ko: '가족·손주 곁에서', en: 'With family and grandchildren' }, desc: { ko: '관계와 행복이 오른다.', en: 'Bonds and happiness rise.' }, out: { ko: '손주를 데리고 동네를 한 바퀴 돌았다.', en: 'Took a grandchild around the neighbourhood.' }, fx: { rel: 8, happy: 5 } },
      { id: 'volunteer', label: { ko: '마을과 이웃을 돕는다', en: 'Help the town and neighbours' }, desc: { ko: '관계·행복·건강이 고루 오른다.', en: 'Bonds, happiness and health all rise.' }, out: { ko: '동네의 작은 일을 맡아 움직였다.', en: 'Took on small chores for the neighbourhood.' }, fx: { rel: 5, happy: 4, health: 2 } },
      { id: 'travel', label: { ko: '배움과 여행', en: 'Learning and travel' }, desc: { ko: '지식과 행복이 오르지만 비용이 든다.', en: 'Knowledge and happiness rise for a cost.' }, out: { ko: '가 보지 못한 도시의 거리를 걸었다.', en: 'Walked streets of cities never seen before.' }, fx: { know: 6, happy: 6, health: 2, money: -0.3 } },
      { id: 'quiet', label: { ko: '조용히 쉰다', en: 'Rest quietly' }, desc: { ko: '건강과 평온이 오른다.', en: 'Health and calm rise.' }, out: { ko: '아침 햇살을 오래 바라보았다.', en: 'Watched the morning light for a long while.' }, fx: { health: 5, happy: 2 } },
    ],
  },
  {
    id: 'late_care', ages: [70, 86], once: true, w: 2.2,
    title: { ko: '남은 시간의 약속', en: 'A promise for the time left' },
    text: { ko: '몸이 예전 같지 않습니다.', en: 'The body is not what it was.' },
    options: [
      { id: 'care', label: { ko: '건강을 돌본다', en: 'Care for your health' }, desc: { ko: '건강이 오르고 비용이 든다.', en: 'Health rises, it costs.' }, out: { ko: '약과 산책을 하루의 일과로 삼았다.', en: 'Made medicine and a walk the daily routine.' }, fx: { health: 8, money: -0.2 } },
      { id: 'family', label: { ko: '가족과 시간을 보낸다', en: 'Spend time with family' }, desc: { ko: '관계와 행복이 오른다.', en: 'Bonds and happiness rise.' }, out: { ko: '가족의 얼굴을 오래 들여다보았다.', en: 'Looked long at the faces of family.' }, fx: { rel: 6, happy: 5 } },
      { id: 'accept', label: { ko: '순리를 받아들인다', en: 'Accept what comes' }, desc: { ko: '마음이 고요해진다.', en: 'The mind grows still.' }, out: { ko: '창밖의 계절을 천천히 받아들였다.', en: 'Slowly let the seasons outside the window come.' }, fx: { happy: 4, health: -2, know: 2 } },
    ],
  },
  {
    id: 'old_wish', ages: [76, 92], once: true, w: 1.5,
    title: { ko: '마지막 소원', en: 'A last wish' },
    text: { ko: '한 가지 소원을 들어도 된다면, 무엇을 하시겠어요?', en: 'If one wish were granted, what would it be?' },
    options: [
      { id: 'place', label: { ko: '그리운 곳을 다시 본다', en: 'See a cherished place once more' }, desc: { ko: '행복이 크게 오르고 비용이 든다.', en: 'Happiness rises much, for a cost.' }, out: { ko: '오래 꿈꾸던 곳의 공기를 들이마셨다.', en: 'Breathed the air of a long-dreamt place.' }, fx: { happy: 7, money: -0.15 } },
      { id: 'forgive', label: { ko: '오래 미워한 이를 용서한다', en: 'Forgive an old resentment' }, desc: { ko: '마음의 짐이 가벼워진다.', en: 'A weight lifts from the heart.' }, out: { ko: '오래 묵은 마음의 매듭을 풀었다.', en: 'Untied a knot held for many years.' }, fx: { happy: 6, rel: 4 } },
      { id: 'write', label: { ko: '삶을 적어 남긴다', en: 'Write your life down' }, desc: { ko: '지식과 관계, 행복이 오른다.', en: 'Knowledge, bonds and happiness rise.' }, out: { ko: '공책 한 권을 끝까지 채웠다.', en: 'Filled a whole notebook to the last page.' }, fx: { know: 4, rel: 3, happy: 3 } },
    ],
  },
];

// ---- Milestone reflection questions ----------------------------------------
export const MILESTONES = {
  5:  { ko: '다섯 살. 당신의 첫 기억은 어떤 빛깔인가요?', en: 'Age five. What colour is your very first memory?' },
  15: { ko: '열다섯 살. 지금까지의 삶을 한 줄로 남긴다면?', en: 'Age fifteen. If you left one line about your life so far?' },
  30: { ko: '서른 살. 지금 가장 아끼는 것은 무엇인가요?', en: 'Age thirty. What do you cherish most right now?' },
  50: { ko: '쉰 살. 지나온 길에서 가장 고마운 사람은 누구인가요?', en: 'Age fifty. Who are you most grateful to on the road behind you?' },
  70: { ko: '일흔 살. 아직 가 보지 못한 곳이 있다면 어디인가요?', en: 'Age seventy. If there is a place you have not yet been, where is it?' },
};
