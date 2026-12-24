// ============================================================================
// 별빛 연대기 · Starlight Chronicle — dataset
// Statistics compiled from public sources (UN WPP 2024, UN IGME, World Bank WDI,
// WHO GHE, UNESCO UIS, UNDP HDR, ILO, UNAIDS, UNODC, UNICEF, World Happiness
// Report 2024). Values are rounded approximations for the years 2023–2024.
//
// Field order (pipe separated):
// code|ko|en|region|lat|lon|pop(m)|births(m/yr)|lifeM|lifeF|imr(‰)|u5mr(‰)|gdpPPP$|gini|eduYears|tertiary%|fertility|happiness(0-10)|urban%|agri%|oop%|hiv%|homicide(/100k)|suicide(/100k)|smoke%|road(/100k)|maternal(/100k)|cities(ko:en;...)
// ============================================================================

const RAW = `
IND|인도|India|asia|28.6|77.2|1440|23.2|70.5|73.5|25.8|32|9200|35|6.6|34|2.0|4.0|36|43|48|0.2|4.0|11|27|15|103|뭄바이:Mumbai;델리:Delhi;콜카타:Kolkata;첸나이:Chennai;방갈로르:Bengaluru
CHN|중국|China|asia|35.9|104.2|1410|9.0|75.8|81.3|5.8|7|24500|38|8.1|65|1.0|5.3|65|24|34|0.1|0.5|7|26|18|16|베이징:Beijing;상하이:Shanghai;광저우:Guangzhou;청두:Chengdu;시안:Xi'an
USA|미국|United States|americas|39.8|-98.6|342|3.6|75.8|81.1|5.4|7|82700|41|13.7|88|1.7|6.7|83|1.4|11|0.2|6.3|14|14|12|21|뉴욕:New York;로스앤젤레스:Los Angeles;시카고:Chicago;휴스턴:Houston;시애틀:Seattle
IDN|인도네시아|Indonesia|asia|-0.8|113.9|283|4.4|68.2|72.4|16.4|21|14200|37|8.8|37|2.1|5.2|58|28|34|0.4|0.3|3|32|12|173|자카르타:Jakarta;수라바야:Surabaya;반둥:Bandung;메단:Medan
PAK|파키스탄|Pakistan|asia|30.4|69.3|245|6.4|66.0|68.8|56|68|6500|30|5.5|12|3.5|4.6|38|37|56|0.1|4.0|10|20|15|154|카라치:Karachi;라호르:Lahore;이슬라마바드:Islamabad;페샤와르:Peshawar
NGA|나이지리아|Nigeria|africa|9.1|8.7|229|8.0|53.6|54.6|68|107|6000|35|6.9|16|4.5|4.7|54|35|77|1.3|15|3|6|20|1047|라고스:Lagos;아부자:Abuja;카노:Kano;이바단:Ibadan
BRA|브라질|Brazil|americas|-14.2|-51.9|217|2.6|72.4|79.4|12.4|14|18500|52|8.6|55|1.6|6.3|87|8|25|0.6|21|8|12|16|72|상파울루:São Paulo;리우데자네이루:Rio de Janeiro;브라질리아:Brasília;살바도르:Salvador
BGD|방글라데시|Bangladesh|asia|23.7|90.4|173|3.4|72.3|74.9|24|30|9000|33|7.4|20|2.0|4.8|40|35|68|0.1|2.5|5|35|14|123|다카:Dhaka;치타공:Chattogram;실렛:Sylhet;쿨나:Khulna
RUS|러시아|Russia|europe|61.5|105.3|144|1.2|68.2|78.0|4.5|5|36000|36|12.7|65|1.5|5.8|75|6|11|1.0|6.5|21|28|12|14|모스크바:Moscow;상트페테르부르크:St. Petersburg;노보시비르스크:Novosibirsk;카잔:Kazan
MEX|멕시코|Mexico|americas|23.6|-102.6|129|1.8|72.1|77.9|12.7|15|22500|43|9.6|42|1.8|6.0|81|12|42|0.3|26|6|14|13|59|멕시코시티:Mexico City;과달라하라:Guadalajara;몬테레이:Monterrey;푸에블라:Puebla
ETH|에티오피아|Ethiopia|africa|9.1|40.5|129|3.9|64.3|68.6|34|50|3600|35|3.2|10|3.9|4.1|23|63|32|0.9|8|6|4|25|195|아디스아바바:Addis Ababa;디레다와:Dire Dawa;메켈:Mekelle;곤다르:Gondar
JPN|일본|Japan|asia|36.2|138.3|123|0.73|81.1|87.1|1.8|2|51000|33|13.4|64|1.2|6.1|92|3|12|0.02|0.2|17|17|5|4|도쿄:Tokyo;오사카:Osaka;교토:Kyoto;삿포로:Sapporo
PHL|필리핀|Philippines|asia|12.9|121.8|117|2.0|68.7|74.2|21|26|10500|40|9.4|36|1.9|5.0|48|22|47|0.2|4.0|5|20|12|78|마닐라:Manila;세부:Cebu City;다바오:Davao City;케손시티:Quezon City
EGY|이집트|Egypt|africa|26.8|30.8|114|2.2|68.9|73.6|17|21|17000|32|10.2|35|2.7|4.0|43|22|57|0.1|2.0|4|24|12|17|카이로:Cairo;알렉산드리아:Alexandria;기자:Giza;룩소르:Luxor
COD|콩고민주공화국|DR Congo|africa|-4.0|21.8|105|4.2|60.0|65.0|60|82|1600|42|6.8|8|6.0|3.7|47|55|35|0.6|12|6|5|20|547|킨샤사:Kinshasa;루붐바시:Lubumbashi;고마:Goma;키상가니:Kisangani
VNM|베트남|Vietnam|asia|14.1|108.3|100|1.45|70.0|79.1|12.9|15|14500|36|8.6|36|1.9|6.0|40|25|35|0.3|1.5|5|22|18|46|하노이:Hanoi;호찌민시:Ho Chi Minh City;다낭:Da Nang;후에:Hue
IRN|이란|Iran|asia|32.4|53.7|89|1.05|72.2|77.5|11|14|16500|40|10.8|60|1.6|4.9|78|17|38|0.1|2.0|5|15|20|22|테헤란:Tehran;이스파한:Isfahan;마슈하드:Mashhad;시라즈:Shiraz
TUR|튀르키예|Türkiye|asia|39.0|35.2|86|0.95|75.2|80.5|7.8|9|41000|44|9.2|66|1.6|5.4|78|16|22|0.1|2.0|5|27|10|15|이스탄불:Istanbul;앙카라:Ankara;이즈미르:Izmir;부르사:Bursa
DEU|독일|Germany|europe|51.2|10.4|84|0.70|78.9|83.6|3.0|4|63000|32|14.1|70|1.5|6.9|78|1.2|13|0.1|0.8|12|20|4|3|베를린:Berlin;뮌헨:Munich;함부르크:Hamburg;쾰른:Cologne
THA|태국|Thailand|asia|15.9|101.0|72|0.55|72.4|80.2|7.5|9|22000|35|9.7|45|1.3|6.0|53|30|25|0.9|3.0|10|22|20|30|방콕:Bangkok;치앙마이:Chiang Mai;푸껫:Phuket;코랏:Khorat
GBR|영국|United Kingdom|europe|54.0|-2.0|69|0.68|79.0|82.9|3.8|4|56000|33|14.6|68|1.5|6.8|84|1.0|17|0.2|1.1|8|13|4|6|런던:London;맨체스터:Manchester;에든버러:Edinburgh;리버풀:Liverpool
TZA|탄자니아|Tanzania|africa|-6.4|34.9|68|2.4|63.0|66.5|38|55|3500|41|6.3|9|4.5|4.1|38|60|25|1.3|4.0|5|5|25|238|다르에스살람:Dar es Salaam;아루샤:Arusha;므완자:Mwanza;잔지바르:Zanzibar City
FRA|프랑스|France|europe|46.6|2.4|66|0.65|79.9|85.6|3.5|4|60000|32|14.2|68|1.7|6.8|82|2.0|10|0.2|1.2|14|22|5|8|파리:Paris;리옹:Lyon;마르세유:Marseille;보르도:Bordeaux
ITA|이탈리아|Italy|europe|41.9|12.6|59|0.39|80.6|85.3|2.8|3|54000|35|14.0|64|1.2|6.5|72|4.0|20|0.2|0.5|8|19|5|5|로마:Rome;밀라노:Milan;나폴리:Naples;베네치아:Venice
ZAF|남아프리카공화국|South Africa|africa|-29.0|24.0|61|1.0|62.0|68.5|26|33|16000|63|10.2|24|2.2|5.2|68|6.0|8|12.0|45|15|22|22|127|요하네스버그:Johannesburg;케이프타운:Cape Town;더반:Durban;프리토리아:Pretoria
MMR|미얀마|Myanmar|asia|21.9|95.9|55|0.90|64.1|70.2|33|42|5000|38|6.4|20|2.1|4.0|32|50|70|0.7|5.0|5|30|22|179|양곤:Yangon;만달레이:Mandalay;네피도:Naypyidaw
KEN|케냐|Kenya|africa|0.2|38.0|56|1.5|62.5|67.6|28|38|6300|39|8.2|24|3.2|4.6|29|33|24|2.4|6.0|6|9|28|342|나이로비:Nairobi;몸바사:Mombasa;키수무:Kisumu;나쿠루:Nakuru
KOR|대한민국|South Korea|asia|36.5|127.9|52|0.23|80.6|86.6|2.5|3|54000|32|12.5|100|0.72|6.0|81|5.0|30|0.05|0.7|25|20|6|8|서울:Seoul;부산:Busan;인천:Incheon;대구:Daegu;제주:Jeju
COL|콜롬비아|Colombia|americas|4.6|-74.1|52|0.63|73.5|79.5|11.5|13|21000|54|9.5|55|1.6|5.7|82|15|16|0.5|26|6|8|16|75|보고타:Bogotá;메데인:Medellín;칼리:Cali;카르타헤나:Cartagena
ESP|스페인|Spain|europe|40.5|-3.7|48|0.35|80.7|86.1|2.5|3|52000|34|12.3|68|1.2|6.5|81|4.0|10|0.3|0.6|8|20|4|4|마드리드:Madrid;바르셀로나:Barcelona;발렌시아:Valencia;세비야:Seville
UGA|우간다|Uganda|africa|1.4|32.3|50|1.9|62.2|67.0|36|50|3200|43|6.8|8|4.3|4.4|27|65|38|5.2|10|6|6|30|284|캄팔라:Kampala;구루:Gulu;음바라:Mbarara
ARG|아르헨티나|Argentina|americas|-38.4|-63.6|46|0.50|74.5|80.5|8.6|10|27000|42|11.1|75|1.5|6.2|92|6.0|20|0.4|5.0|9|22|14|45|부에노스아이레스:Buenos Aires;코르도바:Córdoba;로사리오:Rosario;멘도사:Mendoza
SDN|수단|Sudan|africa|15.5|30.2|49|1.3|65.5|70.5|40|58|3600|34|4.4|15|4.3|3.9|36|38|65|0.3|10|5|8|22|295|하르툼:Khartoum;옴두르만:Omdurman;포트수단:Port Sudan
DZA|알제리|Algeria|africa|28.0|1.7|46|0.85|74.5|78.5|18|22|15500|28|9.7|55|2.7|5.3|76|10|37|0.1|2.0|5|16|20|78|알제:Algiers;오랑:Oran;콘스탄틴:Constantine
IRQ|이라크|Iraq|asia|33.2|43.7|45|1.0|69.5|74.5|20|25|12000|30|7.9|20|3.3|4.6|71|17|55|0.1|10|4|22|18|76|바그다드:Baghdad;바스라:Basra;에르빌:Erbil;모술:Mosul
AFG|아프가니스탄|Afghanistan|asia|34.5|69.2|43|1.4|62.0|66.0|44|58|2200|34|3.9|10|4.4|3.0|26|45|70|0.1|5.0|5|8|18|620|카불:Kabul;헤라트:Herat;칸다하르:Kandahar
CAN|캐나다|Canada|americas|56.1|-106.3|40|0.37|79.8|84.0|4.0|5|58000|34|13.3|62|1.4|7.0|82|2.0|14|0.1|2.0|12|12|4|8|토론토:Toronto;밴쿠버:Vancouver;몬트리올:Montreal;캘거리:Calgary
POL|폴란드|Poland|europe|52.1|19.4|37|0.30|74.9|82.0|3.7|4|43000|29|13.2|68|1.3|6.3|60|9.0|20|0.1|0.7|12|24|10|4|바르샤바:Warsaw;크라쿠프:Krakow;그단스크:Gdansk;브로츠와프:Wroclaw
MAR|모로코|Morocco|africa|31.8|-7.1|38|0.75|73.4|77.8|15|19|10000|40|6.8|42|2.3|5.0|65|28|48|0.1|1.5|7|14|18|72|카사블랑카:Casablanca;라바트:Rabat;마라케시:Marrakesh;페스:Fez
SAU|사우디아라비아|Saudi Arabia|asia|24.0|45.1|37|0.55|76.9|81.5|6.0|7|60000|45|11.3|70|2.4|6.5|85|3.0|15|0.05|0.8|5|15|25|16|리야드:Riyadh;제다:Jeddah;메카:Mecca;담맘:Dammam
UZB|우즈베키스탄|Uzbekistan|asia|41.4|64.6|36|0.90|70.8|76.2|15|18|10500|34|12.1|40|3.0|5.5|50|25|30|0.15|2.0|7|15|12|30|타슈켄트:Tashkent;사마르칸트:Samarkand;부하라:Bukhara
PER|페루|Peru|americas|-9.2|-75.0|34|0.55|73.5|78.7|10.5|13|15500|40|9.7|70|1.9|5.5|79|25|30|0.4|6.0|6|8|15|69|리마:Lima;아레키파:Arequipa;쿠스코:Cusco
MYS|말레이시아|Malaysia|asia|3.1|101.9|34|0.45|73.2|78.4|6.5|8|37000|41|10.7|48|1.6|6.1|78|10|33|0.4|1.0|6|20|22|29|쿠알라룸푸르:Kuala Lumpur;조지타운:George Town;조호바루:Johor Bahru
AGO|앙골라|Angola|africa|-11.2|17.9|37|1.2|60.8|65.8|48|72|7500|51|5.4|10|5.0|3.9|68|45|50|1.8|15|5|8|25|222|루안다:Luanda;벵겔라:Benguela;우암보:Huambo
MOZ|모잠비크|Mozambique|africa|-18.7|35.5|34|1.2|57.5|63.5|50|70|1400|54|3.9|7|4.7|4.0|38|70|25|10.5|8.0|5|8|28|127|마푸투:Maputo;베이라:Beira;나мпу라:Nampula
GHA|가나|Ghana|africa|7.9|-1.0|34|0.90|63.7|67.8|30|40|6800|44|9.7|18|3.6|4.7|59|33|40|1.5|3.0|5|6|26|263|아크라:Accra;쿠마시:Kumasi;타말레:Tamale
YEM|예멘|Yemen|asia|15.6|48.0|35|0.90|63.5|68.5|34|48|2300|37|4.6|12|4.3|3.6|39|30|60|0.1|5.0|5|10|20|183|사나:Sanaa;아덴:Aden;타이즈:Taiz
NPL|네팔|Nepal|asia|28.4|84.1|31|0.55|70.5|73.0|26|33|5500|33|6.2|20|1.9|5.1|22|60|55|0.1|2.0|9|25|16|151|카트만두:Kathmandu;포카라:Pokhara;라리트푸르:Lalitpur
VEN|베네수엘라|Venezuela|americas|7.0|-66.0|28|0.45|70.0|76.5|14|18|8000|45|10.5|60|2.0|5.0|88|8.0|30|0.5|30|6|9|25|60|카라카스:Caracas;마라카이보:Maracaibo;발렌시아:Valencia
MDG|마다가스카르|Madagascar|africa|-18.8|46.9|31|0.95|63.0|67.5|38|55|1700|42|6.2|6|4.0|4.0|40|65|40|0.2|7.0|5|8|22|392|안타나나리보:Antananarivo;토아마시나:Toamasina;안치라베:Antsirabe
CMR|카메룬|Cameroon|africa|5.7|12.7|29|0.95|60.2|64.5|48|70|3900|43|6.3|15|4.3|4.2|58|45|70|2.7|5.0|6|7|27|438|두알라:Douala;야운데:Yaoundé;바푸삼:Bafoussam
CIV|코트디부아르|Côte d'Ivoire|africa|7.5|-5.5|29|0.95|60.0|64.5|50|75|6000|41|5.6|12|4.2|4.5|53|45|60|2.2|8.0|6|8|27|480|아비장:Abidjan;야무수크로:Yamoussoukro;부아케:Bouaké
NER|니제르|Niger|africa|17.6|8.1|27|1.1|60.0|63.0|55|100|1600|34|2.1|5|6.6|4.5|17|75|45|0.3|8.0|5|5|25|441|니아메:Niamey;잔데르:Zinder;마라디:Maradi
AUS|호주|Australia|oceania|-25.3|133.8|27|0.29|81.2|85.3|3.0|4|63000|34|12.7|80|1.6|7.1|86|2.0|15|0.1|1.0|12|11|5|6|시드니:Sydney;멜버른:Melbourne;브리즈번:Brisbane;퍼스:Perth
PRK|조선민주주의인민공화국|North Korea|asia|40.3|127.5|26|0.35|70.5|77.5|15|20|1700|30|10.8|35|1.8|3.5|63|30|0|0.01|1.0|10|20|20|90|평양:Pyongyang;함흥:Hamhung;청진:Chongjin
TWN|대만|Taiwan|asia|23.7|121.0|23|0.13|77.9|84.3|3.5|4|55000|34|12.0|90|0.9|6.5|80|5.0|30|0.05|0.8|13|18|8|10|타이베이:Taipei;가오슝:Kaohsiung;타이중:Taichung
MLI|말리|Mali|africa|17.6|-4.0|24|0.80|58.5|61.5|60|95|2400|36|2.4|6|6.0|4.0|45|65|50|0.8|12|5|6|24|440|바마코:Bamako;시카소:Sikasso;몹티:Mopti
BFA|부르키나파소|Burkina Faso|africa|12.4|-1.6|23|0.75|58.0|62.0|55|85|2600|39|2.9|7|5.0|4.2|32|70|50|0.7|12|5|8|25|264|와가두구:Ouagadougou;보보디울라소:Bobo-Dioulasso
SYR|시리아|Syria|asia|35.0|38.5|24|0.45|69.0|74.5|18|22|3500|40|5.6|22|2.7|3.4|56|20|60|0.1|6.0|4|20|22|30|다마스쿠스:Damascus;알레포:Aleppo;홈스:Homs
MWI|말라위|Malawi|africa|-13.3|34.0|21|0.65|60.5|66.0|32|45|1700|38|5.0|7|4.0|4.0|18|62|20|7.7|4.0|7|8|25|381|릴롱궤:Lilongwe;블랜타이어:Blantyre;음주주:Mzuzu
CHL|칠레|Chile|americas|-31.8|-71.5|19|0.20|77.5|82.8|6.0|7|29000|43|10.9|90|1.2|6.2|88|8.0|20|0.6|5.0|9|20|12|15|산티아고:Santiago;발파라이소:Valparaíso;콘셉시온:Concepción
KAZ|카자흐스탄|Kazakhstan|asia|48.0|66.9|20|0.40|70.8|78.0|8.5|10|34000|30|12.3|60|3.0|6.0|58|14|30|0.4|3.0|15|22|18|13|알마티:Almaty;아스타나:Astana;심켄트:Shymkent
ZMB|잠비아|Zambia|africa|-13.1|27.8|21|0.65|59.5|65.0|40|58|3900|57|7.0|9|4.2|4.1|46|50|30|10.8|5.0|6|9|25|224|루사카:Lusaka;은돌라:Ndola;키트웨:Kitwe
ECU|에콰도르|Ecuador|americas|-1.8|-78.2|18|0.25|73.5|79.0|11|14|13500|45|9.6|45|1.8|5.7|65|25|30|0.4|6.0|8|9|20|66|키토:Quito;과야킬:Guayaquil;쿠엥카:Cuenca
ROU|루마니아|Romania|europe|45.9|25.0|19|0.16|72.5|79.5|5.5|7|41000|34|11.1|55|1.6|6.1|54|20|18|0.1|1.3|10|24|12|10|부쿠레슈티:Bucharest;클루지나포카:Cluj-Napoca;팀쇼아라:Timișoara
SOM|소말리아|Somalia|africa|5.2|46.2|19|0.70|55.5|60.0|65|100|1500|36|2.0|4|6.3|3.8|47|40|65|0.1|6.0|5|5|20|621|모가디슈:Mogadishu;하르게이사:Hargeisa;키스마요:Kismayo
GTM|과테말라|Guatemala|americas|15.8|-90.2|18|0.28|70.0|76.0|19|24|9500|48|6.5|25|2.3|5.5|55|30|50|0.3|20|5|8|18|96|과테말라시티:Guatemala City;케살테낭고:Quetzaltenango
SEN|세네갈|Senegal|africa|14.5|-14.5|18|0.55|65.0|69.5|28|40|4000|40|5.0|15|3.8|4.5|49|40|50|0.5|4.0|5|8|25|261|다카르:Dakar;티에스:Thiès;생루이:Saint-Louis
NLD|네덜란드|Netherlands|europe|52.2|5.3|18|0.17|80.5|83.6|3.5|4|64000|28|12.6|65|1.5|7.3|93|2.0|10|0.1|0.6|10|15|4|4|암스테르담:Amsterdam;로테르담:Rotterdam;위트레흐트:Utrecht
TCD|차드|Chad|africa|15.4|18.7|20|0.70|57.5|61.0|65|100|2000|37|2.5|5|6.0|3.9|24|70|55|1.1|9.0|5|6|25|658|은자메나:N'Djamena;문두:Moundou
KHM|캄보디아|Cambodia|asia|12.6|105.0|17|0.30|67.5|73.5|20|25|5500|37|5.0|18|2.3|4.8|25|35|60|0.5|2.0|6|20|24|218|프놈펜:Phnom Penh;시엠레아프:Siem Reap;바탐방:Battambang
ZWE|짐바브웨|Zimbabwe|africa|-19.0|29.2|16|0.55|58.5|64.5|32|45|3000|44|8.5|10|3.2|3.9|32|55|30|10.5|5.0|8|10|25|357|하라레:Harare;불라와요:Bulawayo
RWA|르완다|Rwanda|africa|-2.0|29.9|14|0.40|65.5|69.5|26|35|3300|44|6.8|10|3.6|4.6|18|65|25|2.3|4.0|8|8|25|203|키갈리:Kigali;부타레:Butare
HTI|아이티|Haiti|americas|19.1|-72.3|12|0.25|62.5|66.8|40|55|3200|41|5.6|10|2.7|3.8|60|40|55|1.5|12|6|9|20|350|포르토프랭스:Port-au-Prince;카프아이시앵:Cap-Haïtien
BEL|벨기에|Belgium|europe|50.5|4.5|12|0.11|79.5|84.0|3.5|4|62000|29|13.0|68|1.5|6.9|98|1.0|10|0.1|1.0|11|17|4|5|브뤼셀:Brussels;안트베르펜:Antwerp;겐트:Ghent
BOL|볼리비아|Bolivia|americas|-16.7|-64.7|12|0.26|69.0|74.5|20|25|9500|41|8.9|45|2.4|5.4|70|30|25|0.3|6.0|7|10|20|161|라파스:La Paz;산타크루스:Santa Cruz;코차밤바:Cochabamba
TUN|튀니지|Tunisia|africa|34.1|9.6|12|0.16|75.5|80.5|12|15|14000|33|7.8|45|1.8|5.0|70|15|40|0.1|2.0|7|20|20|37|튀니스:Tunis;스팍스:Sfax
CUB|쿠바|Cuba|americas|21.9|-78.9|11|0.10|76.5|81.5|4.0|5|12000|38|11.5|45|1.4|5.4|77|17|0|0.4|0.8|11|22|12|40|아바나:Havana;산티아고데쿠바:Santiago de Cuba
SWE|스웨덴|Sweden|europe|60.1|15.6|11|0.10|81.3|84.7|2.4|3|62000|28|12.9|70|1.5|7.3|88|1.5|11|0.1|1.0|10|12|3|4|스톡홀름:Stockholm;예테보리:Gothenburg;말뫼:Malmö
CZE|체코|Czechia|europe|49.8|15.5|11|0.09|76.5|82.5|2.7|3|48000|26|12.8|65|1.4|6.7|74|3.0|12|0.1|0.7|10|20|7|3|프라하:Prague;브르노:Brno
GRC|그리스|Greece|europe|39.1|21.8|10|0.08|79.5|84.3|3.5|4|39000|33|12.5|75|1.3|6.0|80|10|20|0.1|0.8|6|28|7|5|아테네:Athens;테살로니키:Thessaloniki
PRT|포르투갈|Portugal|europe|39.4|-8.2|10|0.08|79.5|85.0|2.8|3|45000|33|12.3|65|1.4|6.4|68|5.0|15|0.4|0.7|9|18|5|4|리스본:Lisbon;포르투:Porto
PNG|파푸아뉴기니|Papua New Guinea|oceania|-6.3|143.9|10|0.25|63.0|67.0|38|50|4500|42|4.9|6|3.3|4.0|14|55|20|0.9|8.0|5|20|15|192|포트모르즈비:Port Moresby;라에:Lae
DOM|도미니카공화국|Dominican Rep.|americas|18.7|-70.2|11|0.18|71.5|77.5|21|26|22000|40|8.6|55|2.2|5.8|84|15|30|0.8|12|6|10|25|110|산토도밍고:Santo Domingo;산티아고:Santiago
CHE|스위스|Switzerland|europe|46.8|8.2|9|0.08|82.0|85.7|3.0|4|75000|33|13.4|65|1.5|7.1|74|3.0|15|0.2|0.6|10|20|3|4|취리히:Zurich;제네바:Geneva;베른:Bern
NZL|뉴질랜드|New Zealand|oceania|-41.3|174.8|5|0.06|80.0|83.5|4.0|5|48000|36|12.8|70|1.6|7.2|87|6.0|13|0.1|1.0|11|12|6|7|오클랜드:Auckland;웰링턴:Wellington;크라이스트처치:Christchurch
ROW|그 밖의 국가들|Rest of World|asia|10.0|20.0|525|11.4|68.0|72.5|35|48|6500|40|6.5|20|3.2|4.6|50|35|45|0.5|6.0|7|15|18|150|어느 작은 마을:A small town;국경의 도시:A border city
`;

function parseCountries(raw) {
  return raw.trim().split('\n').map((line) => {
    const p = line.split('|');
    const n = (i) => parseFloat(p[i]);
    const cities = p[27].split(';').map((s) => {
      const [ko, en] = s.split(':');
      return { ko, en };
    });
    return {
      code: p[0], ko: p[1], en: p[2], region: p[3],
      lat: n(4), lon: n(5),
      pop: n(6), births: n(7),
      lifeM: n(8), lifeF: n(9),
      imr: n(10), u5mr: n(11),
      gdp: n(12), gini: n(13),
      edu: n(14), tert: n(15), fert: n(16), happy: n(17),
      urb: n(18), agri: n(19), oop: n(20),
      hiv: n(21), hom: n(22), suic: n(23), smoke: n(24), road: n(25), mat: n(26),
      cities,
    };
  });
}

export const COUNTRIES = parseCountries(RAW);
export const BY_CODE = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));
export const TOTAL_BIRTHS = COUNTRIES.reduce((a, c) => a + c.births, 0);
export const TOTAL_POP = COUNTRIES.reduce((a, c) => a + c.pop, 0);

export function countryName(c, lang) { return lang === 'ko' ? c.ko : c.en; }
export function cityName(city, lang) { return lang === 'ko' ? city.ko : city.en; }

// ---------------------------------------------------------------------------
// Innate talents ("타고난 별" / innate star)
// ---------------------------------------------------------------------------
export const TALENTS = [
  { id: 'dawn',    ko: '새벽의 별',        en: 'Dawn Star',        dko: '배우는 속도가 남보다 반 박자 빠르다.',     den: 'Learns half a beat faster than others.',       mods: { know: 8, learning: 1.22 } },
  { id: 'iron',    ko: '강철 심장',        en: 'Iron Heart',       dko: '병을 이겨 내는 몸. 쉽게 무너지지 않는다.', den: 'A body that endures illness and rarely breaks.', mods: { health: 10, resilience: 0.8 } },
  { id: 'warm',    ko: '사람을 끄는 온기', en: 'Warm Gravity',     dko: '곁에 있으면 사람들이 마음을 연다.',         den: 'People open their hearts around you.',          mods: { rel: 10, friendship: 1.25 } },
  { id: 'luck',    ko: '행운의 궤도',      en: 'Lucky Orbit',      dko: '위기 앞에서 유난히 길이 열린다.',           den: 'Doors open for you in tight corners.',         mods: { luck: 1.0, hazard: 0.86 } },
  { id: 'ember',   ko: '불꽃의 의지',      en: 'Ember Will',       dko: '무너져도 다시 일어서는 마음.',              den: 'A will that rises again after every fall.',     mods: { resilience: 0.65, happy: 4 } },
  { id: 'empathy', ko: '공감의 눈',        en: 'Empathic Eye',     dko: '다른 사람의 마음을 잘 읽는다.',             den: 'Reads the hearts of others with ease.',         mods: { rel: 6, friendship: 1.4 } },
  { id: 'library', ko: '기억의 서재',      en: 'Library Memory',   dko: '읽고 들은 것을 오래 간직한다.',             den: 'Keeps what is read and heard for a long time.', mods: { know: 5, learning: 1.15 } },
  { id: 'calm',    ko: '고요한 바다',      en: 'Calm Sea',         dko: '큰 일에도 흔들리지 않는 평정.',             den: 'Unshaken poise even in storms.',                mods: { happy: 10, resilience: 0.85 } },
  { id: 'voice',   ko: '빛나는 목소리',    en: 'Radiant Voice',    dko: '말 한마디가 사람과 기회를 모은다.',         den: 'A voice that gathers people and chances.',      mods: { income: 1.18, rel: 4 } },
  { id: 'hands',   ko: '부드러운 손',      en: 'Gentle Hands',     dko: '만지는 것은 무엇이든 잘 다룬다.',           den: 'Shapes whatever it touches with skill.',        mods: { income: 1.12, know: 3 } },
  { id: 'storm',   ko: '폭풍을 타는 배',   en: 'Storm Rider',      dko: '낯선 곳에서도 길을 찾는다.',                den: 'Finds a way even in unfamiliar lands.',         mods: { hazard: 0.9, migrateBonus: 1.5, rel: 3 } },
  { id: 'late',    ko: '숨겨진 별',        en: 'Hidden Star',      dko: '늦게 피는 꽃. 나이 들어 빛난다.',           den: 'A late bloomer that shines in later years.',    mods: { late: 1.45 } },
  { id: 'wisdom',  ko: '지혜의 눈물',      en: 'Tears of Wisdom',  dko: '슬픔을 오래 견디는 힘.',                   den: 'Strength that turns sorrow into wisdom.',       mods: { resilience: 0.75, know: 4, happy: 3 } },
  { id: 'weaver',  ko: '별을 잇는 실',      en: 'Thread Weaver',    dko: '사람과 사람을 이어 주는 재주.',             den: 'A gift for weaving people together.',           mods: { rel: 8, income: 1.06, friendship: 1.2 } },
  { id: 'spark',   ko: '불씨의 상상',      en: 'Spark of Dream',   dko: '새로운 것을 그려 내는 머리.',               den: 'A mind that imagines what does not yet exist.', mods: { know: 6, income: 1.1 } },
  { id: 'still',   ko: '깊은 우물',        en: 'Deep Well',        dko: '안으로 머무는 힘. 외로움을 견딘다.',         den: 'Inner depth that endures solitude.',            mods: { happy: 5, resilience: 0.8, health: 4 } },
];

// ---------------------------------------------------------------------------
// Given-name pools (romanised, shared across languages)
// ---------------------------------------------------------------------------
export const NAME_POOLS = {
  asia_east: ['Haruto', 'Yuna', 'Minjun', 'Seoyeon', 'Wei', 'Mei', 'Xinyi', 'Jian', 'Haruka', 'Ren', 'Jiho', 'Sora'],
  asia_south: ['Arjun', 'Priya', 'Rahul', 'Ananya', 'Imran', 'Ayesha', 'Tariq', 'Sana', 'Ravi', 'Meera', 'Kabir', 'Nadia'],
  asia_se: ['Budi', 'Siti', 'Arif', 'Dewi', 'Miguel', 'Angela', 'Linh', 'Minh', 'Somchai', 'Mali', 'Rizal', 'Putri'],
  mideast: ['Omar', 'Layla', 'Yusuf', 'Maryam', 'Ali', 'Zahra', 'Hassan', 'Noor', 'Reza', 'Sara', 'Karim', 'Dina'],
  africa: ['Kwame', 'Amara', 'Chidi', 'Nia', 'Tunde', 'Zanele', 'Kofi', 'Aisha', 'Juma', 'Neema', 'Bongani', 'Fatou'],
  europe: ['Lukas', 'Sofia', 'Mateo', 'Elena', 'Henrik', 'Clara', 'Jonas', 'Maja', 'Pavel', 'Ines', 'Viktor', 'Anna'],
  latam: ['Mateo', 'Valentina', 'Diego', 'Camila', 'Luis', 'Sofía', 'Andrés', 'Lucía', 'Javier', 'Elena', 'Tomás', 'Isabel'],
  anglo: ['Ethan', 'Olivia', 'Noah', 'Emma', 'Liam', 'Ava', 'Mason', 'Sophia', 'Logan', 'Mia', 'Lucas', 'Zoe'],
  oceania: ['Liam', 'Tane', 'Manaia', 'Ruby', 'Jack', 'Aroha', 'Noah', 'Kiri', 'Ethan', 'Mia'],
};

export function poolFor(code) {
  if (['CHN', 'JPN', 'KOR', 'TWN', 'PRK'].includes(code)) return 'asia_east';
  if (['IND', 'PAK', 'BGD', 'NPL'].includes(code)) return 'asia_south';
  if (['IDN', 'PHL', 'VNM', 'THA', 'MMR', 'MYS', 'KHM'].includes(code)) return 'asia_se';
  if (['IRN', 'TUR', 'IRQ', 'SAU', 'YEM', 'SYR', 'UZB', 'KAZ', 'AFG'].includes(code)) return 'mideast';
  if (code === 'RUS') return 'europe';
  if (['USA', 'CAN', 'AUS', 'NZL'].includes(code)) return 'anglo';
  const c = BY_CODE[code];
  if (!c) return 'anglo';
  if (c.region === 'africa') return 'africa';
  if (c.region === 'europe') return 'europe';
  if (c.region === 'americas') return 'latam';
  if (c.region === 'oceania') return 'oceania';
  return 'asia_se';
}

// destination pools for migration (weighted index)
export const MIGRATION_DEST = ['USA', 'CAN', 'GBR', 'DEU', 'FRA', 'AUS', 'JPN', 'KOR', 'ESP', 'ITA', 'SAU', 'ARE', 'TUR', 'RUS', 'BRA', 'ARG', 'ZAF', 'IND', 'CHN', 'NLD', 'SWE', 'NZL', 'MEX', 'THA', 'MYS'];
export const MIGRATION_WEIGHT = [20, 8, 8, 7, 5, 7, 3, 4, 4, 3, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 4, 3, 2];

// ---------------------------------------------------------------------------
// World land dot-mask (96 x 44, equirectangular between lat 82°N and 58°S)
// derived from Natural Earth 1:110m public-domain data (tools/make_map.py)
// ---------------------------------------------------------------------------
export const MAP_COLS = 96, MAP_ROWS = 44, MAP_TOP = 82, MAP_BOT = -58;
export const WORLD_MASK = `......................##..###.##############.........##.....#...........##......................|................#........##..##############.........#......................#....................|...............##................#########....................#........######...................|......#.........####..#.#####.....#######.............##......#...#.######################......|#...######################.#.##...#####.............#######..###################################|....######################.####...###.....##.......######.#####################################.|....###################....##......##............####.####################################..##..|......#.....###########....####....................#...###############################....#.....|....#........#############.######..............#..#..###############################.....##.....|..............############.######............#.#.#####################################..........|...............################.##.............######################################...........|...............#################................###.####.####.#######################...........|...............##############.................###.##.##....##.#####################..#..........|...............#############.................###....##.######.#################..#...#..........|................############....................###.......######################..#.##..........|.................##########...................######.....#######################................|.................######......................####################################...............|...................###....#.................#############.###..#################................|....................##......................#############.######..#############.................|......#.............##..#..#................##############.####....####..###.#..................|.....................###....................##############.###......##...####...#...............|........................##..................###############.#.......#.....###...................|.........................#..##..............##################......#.......#...................|...........................#####.............################........#...........#..............|...........................#######................###########..............#..#.................|...........................########................#########..............#..####...............|..........................##########...............########................#.##.....#...........|..........................#############............#######...........................##.........|...........................############.............######....................####...#.#........|...........................###########..............#######........................#............|............................##########.............########......................###..#.....#...|.............................########..............#######..#....................######........#|.............................########...............#####...#..................#########........|.............................######.................#####...#.................###########.......|.............................######.................#####.....................###########.......|.............................#####...................###.......................##########.......|.............................#####...................#.........................#.....###........|............................#####....................................................###........|............................###.................................................................|.............................##..............................................................#..|............................##..................................................................|............................##..................................................................|.............................#..................................................................|................................................................................................`.split('|');

// ---------------------------------------------------------------------------
// Cause-of-death definitions
// ---------------------------------------------------------------------------
export const CAUSES = {
  neonatal:  { ko: '신생아 질환',       en: 'Newborn conditions' },
  infection: { ko: '감염병',            en: 'Infectious disease' },
  diarrhea:  { ko: '설사·영양실조',      en: 'Diarrhoea & malnutrition' },
  malnutri:  { ko: '영양실조',          en: 'Malnutrition' },
  malaria:   { ko: '말라리아',          en: 'Malaria' },
  tb:        { ko: '결핵',              en: 'Tuberculosis' },
  hiv:       { ko: 'HIV/AIDS',          en: 'HIV/AIDS' },
  cvd:       { ko: '심장·혈관 질환',     en: 'Heart & vascular disease' },
  stroke:    { ko: '뇌졸중',            en: 'Stroke' },
  cancer:    { ko: '암',                en: 'Cancer' },
  resp:      { ko: '호흡기 질환',        en: 'Respiratory disease' },
  liver:     { ko: '간 질환',           en: 'Liver disease' },
  diabetes:  { ko: '당뇨',              en: 'Diabetes' },
  dementia:  { ko: '치매',              en: 'Dementia' },
  accident:  { ko: '사고',              en: 'Accident' },
  road:      { ko: '교통사고',           en: 'Road accident' },
  drowning:  { ko: '익사',              en: 'Drowning' },
  violence:  { ko: '폭력',              en: 'Violence' },
  suicide:   { ko: '스스로 삶을 마침',    en: 'Took one\'s own life' },
  maternal:  { ko: '출산 중 합병증',      en: 'Childbirth complications' },
  war:       { ko: '전쟁·분쟁',          en: 'War & conflict' },
  disaster:  { ko: '재난',              en: 'Disaster' },
  other:     { ko: '노환',              en: 'Old age' },
};

// ---------------------------------------------------------------------------
// Sample lives for the "함께 나눈 삶" community strip
// ---------------------------------------------------------------------------
export const SAMPLE_LIVES = [
  { ko: '인도의 작은 마을에서 태어나 평생 강가를 지키며 살았다. 손자 넷에게 강 이름을 알려 주었다.', en: 'Born in a small Indian village, kept watch by the river all one\'s life, and taught four grandchildren the river\'s name.', age: 74, code: 'IND' },
  { ko: '라고스의 노점에서 시작해 작은 가게를 열었다. 비 오는 날에도 문을 닫지 않았다.', en: 'Started from a roadside stall in Lagos and opened a small shop. Never closed on rainy days.', age: 61, code: 'NGA' },
  { ko: '부에노스아이레스에서 교사로 살았다. 제자들이 보낸 편지를 상자 하나에 평생 모았다.', en: 'Lived as a teacher in Buenos Aires, keeping a whole box of letters from students.', age: 83, code: 'ARG' },
  { ko: '홋카이도의 눈을 좋아해 외딴 마을로 이사했다. 매년 첫눈의 시간을 적어 두었다.', en: 'Moved to a remote Hokkaido village for the snow, noting the time of the first snowfall every year.', age: 88, code: 'JPN' },
  { ko: '카이로의 좁은 골목에서 여섯 남매를 키웠다. 저녁마다 모두가 한 상에 모였다.', en: 'Raised six siblings in a narrow Cairo alley; every evening all sat at one table.', age: 79, code: 'EGY' },
  { ko: '스코틀랜드의 바람을 맞으며 배를 만들었다. 마지막 배는 손녀에게 선물했다.', en: 'Built boats against the Scottish wind; the last one was a gift to a granddaughter.', age: 77, code: 'GBR' },
];
