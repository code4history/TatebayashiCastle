// 見どころ（場所と視点と 1〜2 行の説明）と、町・郭の名札をたたいたときに添える数。three.js に頼らない。
//
// 決まり:
// - 説明は、リポジトリの文書に出典つきで書いてあることだけを書く（右の doc に、もとの文書と章を控える）。史実を足さない。
//   資料に無くて仮に作ったものは、仮だと書く。
// - 場所は、座標ではなく物で結ぶ（find）。ベクタや位置の合わせが変わって物が動いても、視点が付いていく。
//   物が無い版では、その見どころを出さない。
// - view = 上から見る視点: [東へ, 北へ, 距離, 方位（カメラのいる側。北から時計回り）, 仰角]。はじめの 2 つは、物からのずれ（m）。
// - walk = 立って見る視点: [東へ, 北へ, 向き（北から時計回り）, 見上げる角]。

const CITY6 = '『館林市史 特別編』「城下町と武家屋敷」';
const CITY4 = '『館林市史 特別編』「館林城の沿革・遺構」';
const CITY2 = '『館林市史 特別編 第 2 巻 絵図と地図にみる館林』';

export const SPOT_GROUPS = ['城', '武家の町', '城下町', '寺'];

export const SPOTS = [
  {
    id: 'castle', group: '城', name: '城の全体と城沼',
    text: '館林城は、沼に張り出した半島のような台地に築かれました。手前の広い水面が城沼で、本丸・南郭・八幡郭を、沼と堀が囲みます。',
    source: `${CITY6}4〜9 頁`, doc: 'docs/research/shishi-no6-castle.md 0 章（4〜5 頁）・5.1 節',
    find: { type: /^gate/, name: /^本城門/, near: [557, -619] },
    view: [-105, 60, 620, 158, 30], walk: null,
  },
  {
    id: 'ote', group: '城', name: '大手門',
    text: '外の棟門から入ると、塀に囲まれた四角い枡形。その先に、石垣の台に載る櫓門がありました。櫓門（大手渡門）は、寛政 11 年（1799）にできています。',
    source: `${CITY6}27 頁・${CITY4}38〜41 頁`, doc: 'docs/research/shishi-no6-castle.md 3.3 節・7.4 節',
    find: { type: /^gate\.yaguramon/, near: [-161, -81] },
    view: [-18, -4, 92, 222, 27], walk: [-46.5, -15.5, 50, 4],
  },
  {
    id: 'sengan', group: '城', name: '千貫門',
    text: '三の丸の正門。石垣の台に櫓を載せた門で、明和 7 年（1770）にできました。手前の堀に架かるのが千貫橋です。櫓の広さは、明治 7 年の火事の届けの「25 坪」によります。',
    source: `${CITY4}38〜40・54 頁・${CITY6}26 頁`, doc: 'docs/research/shishi-no6-castle.md 2.2・3.2・7.4 節、sources-tatebayashi.md 2 章（正門）',
    find: { type: /^gate\.yaguramon/, name: /^千貫門/, near: [250, -367] },
    view: [6, 10, 78, 34, 19], walk: [33.5, 36.5, 222, 4],
  },
  {
    id: 'sannomaru', group: '城', name: '三の丸の御殿',
    text: '幕末の藩主の住まい（三の丸御住居）。残っている間取図の形で建てました。屋根の形は、明治 6 年の絵馬と市史の見立てにより、軒の高さは仮のものです。',
    source: `${CITY6}22〜23 頁・${CITY2}65 頁`, doc: 'docs/research/shishi-no6-castle.md 2 章',
    find: { type: /^building\.goten_plan/, name: /^三の丸の御殿/, near: [211, -388] },
    view: [0, -4, 118, 60, 36], walk: [41.7, -3.5, 252, 3],
  },
  {
    id: 'ninomaru', group: '城', name: '二の丸の御殿',
    text: '藩の役所（藩庁）として使われた御殿。間取図には、西向きの玄関から、広間・上段之間・家老部屋などが続きます。置いた場所は、図の土蔵を絵図の「金蔵」に重ねた推定です。',
    source: `${CITY6}22〜23 頁`, doc: 'docs/research/shishi-no6-castle.md 2.1・2.2 節',
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [349, -510] },
    view: [0, 0, 128, 244, 36], walk: [-40, -19, 78, 3],
  },
  {
    id: 'yagura', group: '城', name: '本丸の二重櫓',
    text: '本丸の北東の隅に立つ、瓦葺きの二重の櫓。寛政 11 年（1799）にできました。平面は五間 × 六間。北の面の唐破風は、明治 6 年の絵馬と、元藩士の家の人が描いた絵によります。',
    source: `${CITY6}20・26 頁・${CITY4}38〜40・48 頁`, doc: 'docs/research/shishi-no6-castle.md 1.2・3.2・7.1・7.4 節',
    find: { type: /^turret\.niju/, near: [600, -558] },
    view: [0, 0, 62, 20, 15], walk: [41, 100, 202, 2],
  },
  {
    id: 'daimyo', group: '武家の町', name: '大名小路',
    text: '大手門から東へ続く、武家屋敷の通り。弘化 3 年（1846）ごろの『お国替絵巻』は、両側に塀が続き、屋敷ごとに門がある姿を描きます。間取図の残る家は、その間取で建てました。',
    source: `${CITY6}28〜40 頁`, doc: 'docs/research/shishi-no6-samurai.md 2.1・4・8 章',
    find: { label: '大名小路', near: [-40, -108] },
    view: [34, 6, 128, 262, 24], walk: [-28, 11, 104, 2],
  },
  {
    id: 'gakumonjo', group: '武家の町', name: '学問所（造士書院）',
    text: '安政 4 年（1857）に開いた藩の学校。間取図には、教場のまわりに、槍術・弓術・剣術などの稽古場が並びます。図の奥の建物は、となりの屋敷に掛かるので、置いていません。',
    source: `${CITY6}24〜25 頁`, doc: 'docs/research/shishi-no6-castle.md 4 章',
    find: { type: /^building\.goten_plan/, name: /^学問所/, near: [332, -210] },
    view: [0, 0, 122, 300, 36], walk: [-42, 6, 98, 2],
  },
  {
    id: 'takajo', group: '武家の町', name: '鷹匠町',
    text: '大名小路の南の、藩士の屋敷が並ぶ通り。下が黒い板・上が白い壁の屋敷塀は、昭和 30〜40 年ごろまで残っていた、旧鷹匠町の塀の写真によります。',
    source: `${CITY6}44〜45・67 頁`, doc: 'docs/research/shishi-no6-samurai.md 8 章',
    find: { label: '鷹匠町', near: [-91, -242] },
    view: [6, 0, 104, 262, 26], walk: [-42, 5, 97, 2],
  },
  {
    id: 'nagaya', group: '武家の町', name: '外伴木の長屋',
    text: '藩士の長屋。1 軒は、間口 2 間・奥行 3 間の 1 部屋に、縁と入口の土間が付きます。8 軒続きのこの棟は、「藩士住宅図面」の間取のとおりです。',
    source: `${CITY6}50〜51・56 頁`, doc: 'docs/research/shishi-no6-samurai.md 5 章',
    find: { type: /^building\.nagaya/, near: [1110, -308], r: 30 },
    view: [0, 0, 50, 22, 27], walk: [-20, 17, 130, 3],
  },
  {
    id: 'tenno', group: '武家の町', name: '加法師の天王',
    text: '弘化3年の入城時に、山形城内の鍄口（かすがいぐち）から、外伴木の天王と対で遷座した家中の鎮守（明治43年合祀）。秋元図の鳥居と祠の位置に仮の社殿を置いています。',
    source: '秋元図・『尾曳之跡』35〜36 頁', doc: 'docs/research/obiki-no-ato.md',
    find: { type: /^temple\.edo/, name: /^加法師の天王/, near: [589, -96], r: 40 },
    view: [-6, 1, 44, 292, 24], walk: [-20, 6, 107, 1],
  },
  {
    id: 'bangi_tenno', group: '武家の町', name: '外伴木の天王',
    text: '弘化3年に山形城内十日町口から加法師の天王と対で遷座した家中の鎮守（合殿に顕照稲荷、明治43年合祀）。秋元図の位置へ仮社殿を補いました。',
    source: '秋元図・『尾曳之跡』35〜36 頁', doc: 'docs/research/obiki-no-ato.md',
    find: { type: /^temple\.edo/, name: /^外伴木の天王/, near: [1123, -275], r: 20 },
    view: [-10, 0, 26, 270, 22], walk: [-18, 0, 90, 4],
  },
  {
    id: 'otsuji', group: '城下町', name: '大辻（六斎市）',
    text: '谷越・足利・竪・連雀の四通りが出会う札の辻。高札場と箱火の見（仮）があり、連雀町発祥の六斎市はのち三町で交互開催され、周辺に青物・そうめん・古着・笠の売り場（見本）が立ちました。',
    source: `${CITY2}51 頁・${CITY6}16〜17 頁・『館林地名散歩』66〜67 頁`, doc: 'docs/research/shishi-tokubetsu2.md A 章（51 頁）、shishi-no6-machiya.md 1.1 節',
    find: { type: /^building\.kosatsu/, near: [-460, -106] },
    view: [-8, -2, 118, 158, 28], walk: [-13, -52, 8, 4],
  },
  {
    id: 'honjin', group: '城下町', name: '本陣',
    text: '足利町の東側で、大島家が務めた本陣。間取図に「総建坪 78 坪 7 合 5 勺・102 畳半」とあり、その間取で建てました。屋根の板葺きは、明治 32 年の契約書によります。',
    source: `${CITY6}70〜71 頁`, doc: 'docs/research/shishi-no6-machiya.md 1.6 節',
    find: { type: /^lot\.machiya/, name: /^本陣/, near: [-419, -53] },
    view: [2, 2, 82, 262, 34], walk: [-28, 0, 84, 3],
  },
  {
    id: 'sakana', group: '城下町', name: '肴町の魚屋（町から推定）',
    text: '魚商が住んだ町。天保7年（1836）の引継書に、湊屋吉蔵が魚を納めた記録があります。魚屋の位置や軒数は推定です。魚種や売り方は分からず、京都の挿絵や近隣の忍城下の記録を参考に店先を描きました。',
    source: `${CITY6}68頁、『日本歴史地名大系』肴町`, doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-429.74, -301.05], r: 3 },
    view: [4, 0, 29, 115, 20], walk: [3, -10, 352, 1],
  },
  {
    id: 'marukiya', group: '城下町', name: '丸木屋（分福酒造・位置はおおよそ）',
    text: '本紺屋町の南側にあった造り酒屋。間口は約9.1 mです。今の毛塚記念館の位置と移築の記録から場所を推定しました。通り沿いの紺屋は町名と弘化3年の城下全体9人の記録をもとにした推定です。',
    source: `${CITY6}80〜84頁、館林市「歴史の小径」`, doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, name: /^丸木屋/, near: [-761, -166], r: 15 },
    view: [0, 0, 30, 28, 22], walk: [-10, 7, 116, 5],
  },
  {
    id: 'konya', group: '城下町', name: '本紺屋町・新紺屋町（町から推定）',
    text: '染物職人が住んだ本紺屋町と、西へ延びた新紺屋町。弘化3年の城下全体の紺屋9人に合わせて軒数を絞り、軒先の干し布・藍場・綛糸・高干し櫓を江戸期の図像と日下田邸を参考に表しました。位置や陳列は推定です。',
    source: '館林市「町名由来」、『角川日本地名大辞典』、弘化3年「町方引渡帳」（関戸・木部1998）', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-821.9, -137.1], r: 6 },
    view: [12, -8, 42, 340, 22], walk: [4, -10, 340, 4],
  },
  {
    id: 'namikimachi_kashi', group: '城下町', name: '並木町の菓子屋（町から推定）',
    text: '大手門へ続く並木町で営業した三桝屋の伝えによる見本。文政初年に麦落雁を工夫したと記されます。嘉永元年の屋敷位置は不明で、現在の三桝屋付近を参考に置きました。店先は想像です。',
    source: '『群馬県邑楽郡誌』（1917）600〜601頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-294.0, -39.8], r: 10 },
    view: [6, 8, 30, 35, 22], walk: [7, 9, 215, 3],
  },
  {
    id: 'izumiya', group: '城下町', name: '和泉屋（鍛冶町・位置はおおよそ）',
    text: '江戸中期に近江から移り造り酒屋を営んだ和泉屋（外池商店の前身と推定）。天保7年の記録にも鍛冶町の和泉屋九兵衛（醤油）があります。嘉永図上の家は未特定で、現在地付近からの推定です。',
    source: '館林市『歴史の小径』、市史68頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, name: /^和泉屋/, near: [-424, -233], r: 15 },
    view: [-4, -8, 30, 195, 22], walk: [-4, -10, 22, 3],
  },
  {
    id: 'daikumachi', group: '城下町', name: '大工町の仕事場（町から推定）',
    text: '大工職が住んだ町（18戸中17戸が大工、弘化3年の城下全体16人）。建物は町の型のまま、軒先の削り台・鉋・白木の鉋屑・組子格子戸・脇の組立て場を江戸期の職人尽絵から推定しました。',
    source: '『館林地名散歩』76〜77頁、弘化3年「町方引渡帳」（市史68頁）', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-361.4, -216.7], r: 6 },
    view: [3, 2, 28, 108, 22], walk: [4.3, 0.3, 266, 2],
  },
  {
    id: 'kobikicho', group: '城下町', name: '木挽町の作業場（町から推定）',
    text: '丸太を板や角材に挽く木挽職の町。弘化3年の城下全体で木挽2人の記録に合わせ、2軒へ斜め角材の製材架台・前挽大鋸・淡茶色の鋸屑・丸太・簡素な作業小屋（仮定）を北斎『遠江山中』などから推定配置しました。',
    source: '弘化3年「町方引渡帳」（市史68頁）、『館林地名散歩』90〜92頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-942.4, 155.2], r: 6 },
    view: [-2, 0, 32, 118, 26], walk: [5.5, -0.8, 278, 2],
  },
  {
    id: 'zaimokucho', group: '城下町', name: '材木町の材木屋（町から推定）',
    text: '材木問屋や材木商が住んだと伝わる町。大工や木挽と区別し、店先に板材を段階状に立て掛け、主屋脇や裏庭に桟木積みの材木置場と長尺材を広重『宝船桂帆柱』や国輝の錦絵を参考に推定配置しました。',
    source: '『館林地名散歩』82〜84頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-857.9, -19.2], r: 6 },
    view: [2, 2, 32, 22, 24], walk: [0.5, 6.8, 184, 2],
  },
  {
    id: 'kajicho', group: '城下町', name: '鍛冶町の鍛冶屋（町から推定）',
    text: '『先規之次第覚書』に29軒中鍛冶職11人とある町。町の屋根を保ち煙突は設けず、薄暗い土間の奥に火床・箱鞴・金床・水槽・農具棚を房総のむら「夷隅屋」や『職人尽屏風』を参考に推定配置しました。',
    source: '『館林地名散歩』77〜78頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-401.0, -251.3], r: 6 },
    view: [0, 3, 28, 12, 20], walk: [-1.2, 5.8, 168, 2],
  },
  {
    id: 'sayacho', group: '城下町', name: '鞘町の刀装具職（町から推定）',
    text: '鞘師・研屋・金具屋・柄巻屋が住んだ町（延宝9年ごろ研屋4・鞘師3・金具屋3・柄巻屋1）。歴博『職人風俗絵巻』などを参考に、白鞘・漆鞘の棚と細工台、研ぎ桶、組紐、鐔の店先を推定配置しました。',
    source: '『館林地名散歩』88〜89頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, near: [-715.2, 22.6], r: 6 },
    view: [-2, 1, 28, 290, 22], walk: [-5.5, 0.3, 93, 2],
  },
  {
    id: 'katamachi_tonya', group: '城下町', name: '片町の問屋（太郎次）',
    text: '大手門外の堀端に沿う片町の中ほどにあった無役屋敷の問屋（太郎次・給金5両・給畑4反歩）。すぐ南に片町・大工町名主の臼井伊左衛門家が並びます。軒先の荷駄と馬繋ぎ杭は想像です。',
    source: '嘉永元年図・『館林地名散歩』67頁', doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, name: /^問屋の家/, near: [-270, -196], r: 12 },
    view: [4, -1, 30, 102, 22], walk: [7.3, -1.6, 282, 2],
  },
  {
    id: 'miyasugi', group: '城下町', name: '宮杉家（並木町・町年寄）',
    text: '近江から移った桶屋八兵衛を祖とし、維新まで町年寄を務めた並木町の草分け。正保元年からの質屋で藩の公金を扱う掛屋でもありました。藍暖簾は控えめな想像です。',
    source: `${CITY6}69頁表1-3-1・『館林地名散歩』69頁`, doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, name: /^町年寄の家/, near: [-372, 39], r: 12 },
    view: [-2, -3, 34, 216, 24], walk: [-4.4, -6.1, 36, 2],
  },
  {
    id: 'arai_tatemachi', group: '城下町', name: '荒井家（竪町・町年寄）',
    text: '木綿問屋と酒造業を営み、南年寄を務めた荒井静右衛門家。検断役待遇・帯刀を許され、本居大平・平田篤胤の門人でもありました。杉玉・酒樽と木綿反物包は想像です。',
    source: `${CITY6}69頁表1-3-1・『館林地名散歩』67〜68頁`, doc: 'docs/research/storefronts.md',
    find: { type: /^lot\.machiya/, name: /^町年寄の家/, near: [-511, -76], r: 12 },
    view: [0, -3, 30, 190, 22], walk: [-1.3, -7.4, 10, 2],
  },
  {
    id: 'koyanagi_chaya', group: '城下町', name: '小柳の清水の料理茶屋（推定）',
    text: '台宿町南端・小柳の清水のほとりで幕末に繁昌した料理茶屋。文久2年（1862）に藩士へ酒肴を出して争いとなり立ち退かされました。池の南岸に板葺き茶屋と床几を推定配置しています。',
    source: '『館林地名散歩』70〜71頁', doc: 'docs/research/tatebayashi-chimei-sanpo.md',
    find: { type: /^temple\.edo/, name: /^小柳の清水の料理茶屋/, near: [-462, 189], r: 15 },
    view: [4, -4, 34, 130, 24], walk: [10.0, -7.0, 305, 3],
  },
  {
    id: 'yagoe_umayose', group: '城下町', name: '谷越町の馬寄場（推定）',
    text: '谷越町南端・外堀の内側（護念寺の東・宝幢寺の南）にあった馬寄場。畑3畝を弥右衛門に貸し、馬の売買1疋につき32文の運上を納めました。木柵・馬繋ぎ・掛け小屋は仮の形です。',
    source: '市教委『《歴史の小径》を歩く』古地図・『館林地名散歩』72〜73頁', doc: 'docs/research/tatebayashi-chimei-sanpo.md',
    find: { type: /^temple\.edo/, name: /^谷越町の馬寄場/, near: [-600, -370], r: 20 },
    view: [8, 2, 40, 82, 26], walk: [16.0, 3.5, 258, 3],
  },
  {
    id: 'shoda', group: '城下町', name: '正田家（目車町）',
    text: '米穀商・質屋。嘉永 6 年（1853）の棟札がある居宅は、正田記念館として、いまも残ります。奥の蔵と庭の並びは、建てる前の年の家相図によります。',
    source: `${CITY6}71〜79 頁`, doc: 'docs/research/shishi-no6-machiya.md 1.7 節',
    find: { type: /^lot\.machiya/, name: /大店|正田/, near: [-1089, -126] },
    view: [-6, 0, 90, 122, 30], walk: [-5.5, -30, 12, 4],
  },
  {
    id: 'edoguchi', group: '城下町', name: '江戸口',
    text: '城下五門の一つ（谷越町南端）。延宝の櫓門・石塁から嘉永には屋根門と木柵になり、東に番所と木戸守5人の長屋が置かれました。道は鍵の手に折れます。',
    source: `${CITY6}16 頁・『館林の話』64〜65・70〜76 頁`, doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { name: /^江戸口/, near: [-523, -405] },
    view: [6, 0, 96, 205, 28], walk: [-30, -6, 82, 2],
  },
  {
    id: 'sanoguchi', group: '城下町', name: '佐野口',
    text: '城下五門の一つ（台宿町北端）。延宝の石塁・大門から嘉永には木柵と瓦葺き屋根門になり、東に番所と木戸守5人の長屋がありました。道は門で折れます。',
    source: '嘉永図・『館林の話』65〜66・70〜76 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { name: /^佐野口/, near: [-306, 703] },
    view: [0, -10, 82, 160, 26], walk: [-14, -22, 32, 3],
  },
  {
    id: 'otaguchi', group: '城下町', name: '太田口',
    text: '城下五門の一つ（塚場町西端）。嘉永期は二枚扉の冠木門で、南に北面の番所、近くに木戸守5人の長屋がありました。出て左へ折れると太田方面の街道です。',
    source: '嘉永図・『館林の話』66〜67・70〜76 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { name: /^太田口/, near: [-937, 454] },
    view: [8, -8, 72, 130, 26], walk: [16, -12, 305, 3],
  },
  {
    id: 'koizumiguchi', group: '城下町', name: '小泉口',
    text: '城下五門の一つ（目車町南端）。嘉永期は木柵を袖にした冠木門で、南に詰所と木戸守5人の長屋があり、門を出るとすぐ南へ下る坂でした。',
    source: '嘉永図・『館林の話』67・70〜76 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { name: /^小泉口/, near: [-1174, -248] },
    view: [12, 6, 72, 65, 26], walk: [18, 12, 236, 3],
  },
  {
    id: 'kaboshiguchi', group: '城下町', name: '加法師口（藤岡口）',
    text: '城下五門の一つ（加法師東端）。嘉永期は冠木門で両袖のわずかな木柵のほかは竹矢来。五門のうち門前の広場が無く道にじかに建ったと記されます。',
    source: '嘉永図・『館林の話』67〜68・70〜76 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { name: /^加法師口/, near: [234, 173] },
    view: [-12, -6, 72, 250, 26], walk: [-20, -5, 76, 3],
  },
  {
    id: 'kyudenchi', group: '城下町', name: '給田地（下町）',
    text: '江戸口門の外、日光脇往還沿いの下町。町検断の青山・小寺両家の給田地で、嘉永元年図では39軒、弘化3年引渡帳では43軒と記されます。',
    source: '嘉永図・『館林地名散歩』・『館林の話』46〜47 頁', doc: 'docs/research/tenno-and-aoume.md',
    find: { label: '給田地', near: [-547, -449] },
    view: [-8, -60, 150, 35, 30], walk: [-1, 0, 187, 2],
  },
  {
    id: 'zendoji', group: '寺', name: '善導寺',
    text: '館林駅の東口の前にあった浄土宗の檀林寺。山門は文政9年再建の丹塗り楼門、不動堂・弁天堂・薬師堂は文化〜文政期の記録と明治28年の境内図から補いました。',
    source: `${CITY4}190 頁、『館林の寺社建築』40〜45 頁`, doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.zendoji/, name: /本堂/, near: [-904, -284] },
    view: [16, 0, 92, 118, 24], walk: [44, -10, 285, 5],
  },
  {
    id: 'horinji', group: '寺', name: '法輪寺 本堂',
    text: '寛政5年（1793）の棟札が残る曹洞宗の本堂。8間半四方（約15.5 m）の入母屋造で、広縁と一間向拝・棟高約12 m を実測図から起こしました。',
    source: '『館林の寺社建築』32〜35 頁', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.edo/, name: /^法輪寺 本堂/, near: [-194, 250], r: 30 },
    view: [0, -8, 42, 180, 22], walk: [0, -22, 0, 8],
  },
  {
    id: 'obiki', group: '寺', name: '尾曳稲荷社',
    text: '稲荷郭の鎮守。奥の本殿は18世紀後期の三間社流造（千鳥破風・軒唐破風・一間向拝）を実測仕様で起こし、手前の拝殿は秋元図と絵馬から仮に置いています。',
    source: '『館林の寺社建築』96〜97 頁・秋元図', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^building\.shaden/, name: /^稲荷社/, near: [729, -460], r: 20 },
    view: [-10, 0, 28, 270, 22], walk: [-14, -1, 86, 4],
  },
  {
    id: 'nagara', group: '寺', name: '長良神社（代官町）',
    text: '元禄9年（1696）の一間社流造本殿。身舎約1.2×1.1 m、二重切石基壇と玉垣、千鳥破風・軒唐破風を備え、東向きに立ちます。',
    source: '『館林の寺社建築』104〜105 頁', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.edo/, name: /^長良神社/, near: [-652, 590], r: 20 },
    view: [8, -2, 22, 108, 22], walk: [10, -3, 286, 3],
  },
  {
    id: 'atago', group: '寺', name: '愛宕神社',
    text: '木挽町西端の円墳の上に立つ18世紀中期の一間社入母屋本殿（正面1.05 m）。中腹の摂社小祠と周囲の老杉は現況・地名誌からの推定です。',
    source: '『館林の寺社建築』91〜92 頁、『上毛古墳綜覧』', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.edo/, name: /^愛宕神社/, near: [-951, 299], r: 20 },
    view: [8, -2, 24, 105, 22], walk: [13.8, -3.7, 285, 8],
  },
  {
    id: 'inari_hachiman', group: '寺', name: '稲荷・八幡両社（惣徳院）',
    text: '嘉永図・秋元図に描かれた惣徳院東隣の社（明治41年に愛宕神社へ合祀・現存せず）。城内の両社の分霊を勧請したと伝わります。形・寸法は仮です。',
    source: '嘉永図・秋元図・『館林の社寺』', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.edo/, name: /^稲荷・八幡両社/, near: [-727, 443], r: 20 },
    view: [0, -6, 28, 180, 22], walk: [0, -16.5, 0, 5],
  },
  {
    id: 'daimyo_inari', group: '寺', name: '壽稲荷（大名小路）',
    text: '弘化3年に秋元志朝が山形から勧請した三社合殿（東から八幡・壽稲荷・秋葉・現存せず）。拝殿と三面回廊、古杉・桜を『尾曳之跡』の図から起こしました。',
    source: '秋元図・『尾曳之跡』27〜32 頁', doc: 'docs/research/obiki-no-ato.md',
    find: { type: /^temple\.edo/, name: /^壽稲荷/, near: [139, -128], r: 20 },
    view: [-5, -10, 34, 196, 24], walk: [-6.0, -23.5, 16, 4],
  },
  {
    id: 'oshoji_bell', group: '寺', name: '応声寺 鐘楼（館林城鐘）',
    text: '寛文13年に徳川綱吉が鋳造させた館林城鐘（口径75 cm・重さ540 kg）を吊るす二層吹き抜け鐘楼。嘉永元年の火災後、藩費で再建された現存の姿です。',
    source: '『館林の話』101〜105 頁・県指定文化財説明板', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { type: /^temple\.edo/, name: /^応声寺 鐘楼/, near: [-1013, 42], r: 20 },
    view: [10, -4, 22, 115, 22], walk: [10.5, -5.8, 298, 12],
  },
  {
    id: 'taianji', group: '寺', name: '泰安寺（鷹匠町）',
    text: '秋元家歴代の位牌所（天台宗・寺禄100石・廃藩後に廃寺）。秋元図は十字形の輪郭を描きます。腕の比を絵図から取り、向きをまわりの屋敷に合わせて置きました。位置と堂の形は推定です。',
    source: '秋元図・『尾曳之跡』40〜42 頁', doc: 'docs/research/obiki-no-ato.md',
    find: { type: /^temple\.edo/, name: /^泰安寺 本堂/, near: [-6, -388], r: 25 },
    view: [0, 0, 105, 15, 36], walk: [9.6, 35.7, 195, 4],
  },
  {
    id: 'renjaku_kannon', group: '寺', name: '連雀子育て観音（元・市神跡）',
    text: '天正年間に六斎市の市神（牛頭天王）が祀られた境内跡と伝わる観音堂。市神が三町へ分かれた後も残り、弘化年間の引継書にも見えます。形は推定です。',
    source: '現地由緒板（川島維知記）・『館林地名散歩』66〜67 頁', doc: 'docs/research/tenno-and-aoume.md',
    find: { type: /^temple\.edo/, name: /^連雀子育て観音/, near: [-280, -112], r: 10 },
    view: [0, -1, 18, 210, 44], walk: [-3.2, -1.0, 72, 3],
  },
  {
    id: 'tenno_yagoe', group: '寺', name: '谷越町の天王（円蔵院）',
    text: '連雀町の市神から分かれた町の三天王の一つ。別当の円蔵院境内に鎮座し、旧暦6月7日の天王祭に神輿が出ました。位置は秋元図、社殿の形は仮です。',
    source: '秋元図・『館林市誌 歴史編』（館林の牛頭天王信仰）', doc: 'docs/research/tenno-and-aoume.md',
    find: { type: /^temple\.edo/, name: /^谷越町の天王/, near: [-563, -257], r: 15 },
    view: [0, -4, 28, 180, 26], walk: [0, -13.5, 0, 4],
  },
  {
    id: 'tenno_ashikaga', group: '寺', name: '足利町の天王（密蔵院）',
    text: '連雀町の市神から分かれた町の三天王の一つ。別当の密蔵院境内に鎮座し、末社の琴平は今も旧地に残ります。位置は秋元図、社殿の形は仮です。',
    source: '秋元図・『館林市誌 歴史編』（館林の牛頭天王信仰）', doc: 'docs/research/tenno-and-aoume.md',
    find: { type: /^temple\.edo/, name: /^足利町の天王/, near: [-337, 171], r: 15 },
    view: [-4, 0, 28, 258, 26], walk: [-12.5, 0, 82, 4],
  },
  {
    id: 'tenno_tate', group: '寺', name: '竪町の天王（材木町・法性院）',
    text: '連雀町の市神から分かれた町の三天王の一つ。竪町の天王ですが別当の材木町・法性院境内にありました。位置と社殿の形は推定です。',
    source: '秋元図・『館林市誌 歴史編』（館林の牛頭天王信仰）', doc: 'docs/research/tenno-and-aoume.md',
    find: { type: /^temple\.edo/, name: /^竪町の天王/, near: [-890, -68], r: 15 },
    view: [0, 3, 28, 350, 28], walk: [0, 10.5, 180, 4],
  },
  {
    id: 'aoume', group: '寺', name: '青梅天満宮（宝幢寺）',
    text: '日本四社の一つと称した天神。別当は宝幢寺で、寛永18年に社地を広げて谷越町へ大門を開きました。拝殿・幣殿・本殿と寛政6年標柱を組んでいます。',
    source: '嘉永図・秋元図・青梅神社由緒', doc: 'docs/research/tenno-and-aoume.md',
    find: { type: /^temple\.edo/, name: /^青梅天満宮/, near: [-591, -281], r: 15 },
    view: [8, -2, 42, 108, 26], walk: [21.0, -6.5, 287, 5],
  },
  {
    id: 'kanayama', group: '寺', name: '金山神社（鍛冶町南裏）',
    text: '嘉永図・秋元図に鍛冶町南裏の東から入り込む袋状の区画と社・鳥居が描かれ、市史図では金山権現。鍛冶職の鎮守で明治43年に長良神社へ合祀されました。',
    source: '嘉永図・秋元図・『館林の話』48 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { type: /^temple\.edo/, name: /^金山神社/, near: [-341, -288], r: 15 },
    view: [12, -3, 28, 102, 24], walk: [23.0, -5.2, 283, 6],
  },
  {
    id: 'royashiki', group: '城下町', name: '牢屋敷（鞘町）',
    text: '鞘町の西裏にあった4,128坪の牢屋敷。嘉永図の3仕切り1棟の牢（東牢・西牢・揚屋）を竹矢来で囲い、門外左右に牢守の建物を配しました。形は仮です。',
    source: '嘉永図・『館林の話』90〜96 頁', doc: 'docs/research/tatebayashi-no-hanashi.md',
    find: { type: /^temple\.edo/, name: /^牢屋（東牢/, near: [-791, 92], r: 20 },
    view: [10, -10, 36, 135, 24], walk: [12, -13, 315, 4],
  },
  {
    id: 'daijingu', group: '寺', name: '太神宮（新紺屋町）',
    text: '新紺屋町の鎮守・神明宮。文政11年（1828）再建で茅葺きの本殿・拝殿と瓦葺きの幣殿が別棟で並んだ記録に合わせ、三棟構成と鳥居を推定配置しました。',
    source: '『館林双書第15巻 館林の社寺』22〜23頁・『館林地名散歩』79頁', doc: 'docs/research/sosho15-shaji.md',
    find: { type: /^temple\.edo/, name: /^太神宮/, near: [-907, -70], r: 15 },
    view: [0, -6, 22, 180, 22], walk: [0, -10.5, 0, 4],
  },
  {
    id: 'jishoin_yakushi', group: '寺', name: '自性院 薬師堂と仁王門（鞘町）',
    text: 'のちに観性寺へ移った薬師堂と仁王門の、嘉永元年の所在。門は観性寺に残る姿（朱塗りの門の両脇に仁王の間）、絵馬は「め」の字と目の絵。配置と細部は推定です。',
    source: '『館林双書第15巻 館林の社寺』56〜57頁', doc: 'docs/research/sosho15-shaji.md',
    find: { type: /^temple\.edo/, name: /^自性院 薬師堂/, near: [-775, 170], r: 15 },
    view: [12, -3, 36, 102, 22], walk: [15.5, -3.5, 283, 4],
  },
  {
    id: 'akimoto_shusse', group: '城', name: '秋元社（出世稲荷・三の丸土塁上）',
    text: '三の丸西端の土塁上にあった秋元社（出世稲荷）。明治4年以降に鷹匠町の泰安寺跡へ移され瓜内稲荷となったため、嘉永元年は土塁上へ推定配置しています。',
    source: '『館林双書第15巻 館林の社寺』', doc: 'docs/research/sosho15-shaji.md',
    find: { type: /^temple\.edo/, name: /^秋元社/, near: [72, -388], r: 15 },
    view: [14, 0, 28, 95, 22], walk: [16.5, -2.0, 277, 10],
  },
  {
    id: 'seiryu', group: '寺', name: '清龍神社と青龍の井戸（肴町）',
    text: '肴町の福寿院境内に東向きで鎮座した清龍権現。一間社流造本殿と覆屋・鳥居、城沼に通じ水が噴き上がったと伝わる青龍の井戸を推定配置しました。',
    source: '『館林の寺社建築』101頁・『館林地名散歩』75頁', doc: 'docs/research/shishi-jisha.md',
    find: { type: /^temple\.edo/, name: /^清龍神社/, near: [-470, -394], r: 15 },
    view: [10, 0, 26, 90, 22], walk: [18.5, 1.0, 267, 4],
  },
  {
    id: 'kumano', group: '寺', name: '熊野神社（延命院・台宿町）',
    text: '法輪寺墓地の西隣・延命院境内に西向きで鎮座した熊野神社。元禄8年に境内南東から素焼きの甕3つが出土した由緒があります。覆屋と本殿の形は仮です。',
    source: '『館林の寺社建築』98頁・『館林の伝説』58〜59頁', doc: 'docs/research/sosho15-shaji.md',
    find: { type: /^temple\.edo/, name: /^熊野神社/, near: [-268, 322], r: 15 },
    view: [-8, 0, 24, 270, 22], walk: [-12.0, 0.0, 90, 4],
  },
  {
    id: 'hosenji_kannon', group: '寺', name: '法泉寺 観音堂（塚場町）',
    text: '文化8年の火災で観音堂だけが残り、嘉永期は無住でした（現在は有住）。寺宝の金の亀が大水の年に寺を抜け出したという伝説を、堂の前を這う亀で表しています。',
    source: '『館林双書第15巻 館林の社寺』・『館林双書第16巻 館林の伝説』149〜150頁・『館林地名散歩』90頁', doc: 'docs/research/sosho15-shaji.md',
    find: { type: /^temple\.edo/, name: /^法泉寺 観音堂/, near: [-879, 443], r: 15 },
    view: [-10, -4, 26, 245, 22], walk: [-12.0, -6.5, 62, 4],
  },
  {
    id: 'yoake_inari', group: '武家の町', name: '夜明稲荷（加法師）',
    text: '狐が尾を曳いて城の縄張りを教え、夜が明けて尾が消えた所にまつったと伝わる稲荷。秋元図が「イナリ」と書く区画にあります。いまの社と同じ東向きに置き、形と鳥居は仮のものです。',
    source: '秋元図・嘉永元年の館林城下地図・『館林双書第15巻 館林の社寺』38〜39頁・『館林の伝説』145〜146頁', doc: 'docs/research/jisha-1848.md',
    find: { type: /^temple\.edo/, name: /^夜明稲荷/, near: [86, 69], r: 15 },
    view: [0, 0, 26, 60, 22], walk: [3.8, 10.3, 200, 4],
  },
  {
    id: 'meguruma_inari', group: '寺', name: '稲荷社（目車町）',
    text: '目車町の稲荷社。嘉永図は、小泉口の木戸守の区画の北の小路に、小さな社の絵を描きます。明治43年に長良神社へ合祀されました。祠の形と向きは仮のものです。',
    source: '嘉永元年の館林城下地図・『館林双書第15巻 館林の社寺』33頁・『館林地名散歩』94頁', doc: 'docs/research/jisha-1848.md',
    find: { type: /^temple\.edo/, name: /^稲荷社（目車町/, near: [-1145, -208], r: 15 },
    view: [0, 0, 20, 112, 22], walk: [5.6, -2.3, 292, 4],
  },
  {
    id: 'sanjin', group: '寺', name: '山神社（木挽町）',
    text: '嘉永図が、木挽町の東裏の細長い区画に「山神」と書く社。『館林の社寺』は山神社（さんじん）とします。社殿と鳥居の位置・形は仮のものです。',
    source: '嘉永元年の館林城下地図・『館林双書第15巻 館林の社寺』77頁', doc: 'docs/research/jisha-1848.md',
    find: { type: /^temple\.edo/, name: /^山神社/, near: [-855, 156], r: 15 },
    view: [0, 0, 30, 303, 22], walk: [-7.6, 4.9, 123, 4],
  },
  {
    id: 'yokomachi_inari', group: '寺', name: '横町の稲荷社（一行院）',
    text: '嘉永図が、一行院の区画の東の縁に社の絵を描く稲荷社。いまも同じ所に残ります（いまは本町）。18世紀末〜19世紀初めの一間社流造で、覆屋が付き、西を向きます。寸法は推定です。',
    source: '嘉永元年の館林城下地図・『館林の寺社建築』95頁・『館林双書第15巻 館林の社寺』33頁', doc: 'docs/research/jisha-1848.md',
    find: { type: /^temple\.edo/, name: /^横町の稲荷社/, near: [-487, 9], r: 15 },
    view: [0, 0, 24, 263, 20], walk: [-9.5, 1.2, 83, 4],
  },
  {
    id: 'nagara_daishuku', group: '寺', name: '長良神社（台宿町・不動院）',
    text: '台宿町の鎮守。元禄元年に、代官町の長良神社の古い社殿を譲り受けて、不動院の境内に建てたと伝わります（南向き）。位置と形は推定です。',
    source: '『館林地名散歩』83頁・『館林双書第15巻 館林の社寺』', doc: 'docs/research/jisha-1848.md',
    find: { type: /^temple\.edo/, name: /^長良神社（台宿町/, near: [-224, 606], r: 15 },
    view: [0, -4, 30, 180, 22], walk: [0, -13, 0, 4],
  },
  {
    id: 'nogi', group: '寺', name: '野木神社（本紺屋町）',
    text: '本紺屋町の鎮守。嘉永図には小さく未記載ですが、明治43年の合祀後に旧地（仲町5-46、嘉永図では町内持の区画）へ再祀されました。形は推定です。',
    source: '『館林地名散歩』79 頁', doc: 'docs/research/tatebayashi-chimei-sanpo.md',
    find: { type: /^temple\.edo/, name: /^野木神社/, near: [-789, -93], r: 15 },
    view: [4, 0, 16, 90, 22], walk: [6.8, 0, 270, 4],
  },
  {
    id: 'sakakibara', group: '寺', name: '榊原康政の墓と善導寺墓地',
    text: '善導寺本堂裏の墓所。石柵内の榊原康政・大須賀忠政・榊原康勝ら5基は市史実測図から起こし、周囲の墓石群・無縫塔列は図3-2の墓域に基づき推定配置しました。',
    source: `${CITY4}190〜214 頁`, doc: 'docs/research/shishi-no4.md 5 章',
    find: { type: /^grave/, near: [-940, -290] },
    view: [0, 0, 28, 112, 24], walk: [11.9, -5.3, 294, 3],
  },
  {
    id: 'namiki_inari', group: '寺', name: '並木稲荷社（達磨稲荷）',
    text: '並木町東南端・風呂小路（達磨横町）東側にあった稲荷社（明治43年合祀）。屋根の上に達磨を揚げていたことから達磨稲荷と呼ばれ、猿田彦社・日の出稲荷の末社がありました。形は仮です。',
    source: '市教委『《歴史の小径》を歩く』古地図・『館林地名散歩』69頁・『館林町誌稿』53頁', doc: 'docs/research/tatebayashi-chimei-sanpo.md',
    find: { type: /^temple\.edo/, name: /^並木稲荷社/, near: [-290.5, -83.5], r: 15 },
    view: [-6, 2, 24, 286, 24], walk: [-11.5, 3.3, 106, 5],
  },
  {
    id: 'ocha', group: '寺', name: 'お茶のおばあさん',
    text: '風邪平癒に茶を断ち茶碗を供えた小祠。大手門外の堀端にあったと伝わり、明治に片町通り西側へ移り、2026年に市立第二資料館へ移築されました。位置は推定です。',
    source: '『館林懐古』108 頁・『館林市誌 歴史編』836 頁（2026 年移築情報を含む）', doc: 'docs/research/ocha-no-obasan.md',
    find: { type: /^building\.hokora/, near: [-216, -75] },
    view: [0, 4, 24, 8, 18], walk: [-0.6, -4.2, 9, -8],
  },
  {
    id: 'yoi', group: '寺', name: '宵稲荷',
    text: '狐が、尾を曳いて館林城の縄張りを始めた所と伝わる稲荷。嘉永元年の図は、江戸口の東の土居の上に、小さな社の絵を描いています。いまの社と同じ東向きに置き、形・石段・鳥居は仮のものです。',
    source: '嘉永元年の館林城下地図・『館林市誌 歴史編』861 頁（ウィキペディアの「宵稲荷神社」から）', doc: 'docs/research/yoi-inari.md',
    find: { type: /^building\.shrine/, name: /^宵稲荷$/, near: [-482, -432] },
    view: [3, 0, 30, 70, 20], walk: [6.4, 7.9, 219, 10],
  },
];

/**
 * 見どころを、いまの版の物に結ぶ。結べない見どころは出さない。
 * @param {Array} objects objects.json
 * @param {Array} labels 整理した名札（labelset.js。通りの名で結ぶ見どころに使う）
 * @returns {Array} {…見どころ, object, n, x, y}
 */
export function resolveSpots(objects, labels) {
  const out = [];
  for (const s of SPOTS) {
    const f = s.find;
    let best = null;
    const near = (x, y, row) => {
      const d = Math.hypot(x - f.near[0], y - f.near[1]);
      if (d <= (f.r || 70) && (!best || d < best.d)) best = { d, x, y, row };
    };
    if (f.label) for (const l of labels || []) {
      if (l.full === f.label || l.text === f.label) near(l.x, l.y, null);
    }
    else for (const o of objects || []) {
      if (!Array.isArray(o.anchor) || (f.type && !f.type.test(o.type)) || (f.name && !f.name.test(o.name || ''))) continue;
      near(o.anchor[0], o.anchor[1], o);
    }
    if (best) out.push({ ...s, object: best.row, n: best.row ? best.row.n : 0, x: best.x, y: best.y });
  }
  return out;
}

/** 縦長の画面では、横に入る幅が狭いので、少し離れて見る。 */
export function spotOrbit(s, aspect = 1.6) {
  const [dx, dy, dist, az, el] = s.view;
  const k = aspect >= 1.2 ? 1 : Math.min(1.75, 1 + (1.2 - aspect) * 0.95);
  return { x: s.x + dx, y: s.y + dy, dist: Math.round(dist * k), az, el };
}

export function spotWalk(s) {
  if (!s.walk) return null;
  const [dx, dy, heading, pitch] = s.walk;
  return { x: s.x + dx, y: s.y + dy, heading, pitch };
}

/** 嘉永元年（1848）の町ごとの家数。嘉永図の余白の表で、市史の表とも 20 町の全部が一致する（docs/research/shishi-tokubetsu2.md）。 */
const HOUSES = {
  谷越町: 60, 足利町: 73, 台宿町: 90, 連雀町: 45, 竪町: 54, 材木町: 49, 鍛冶町: 28, 本紺屋町: 55, 新紺屋町: 50, 片町: 21, 並木町: 30,
  塚場町: 109, 大工町: 18, 肴町: 24, 横町: 24, 鞘町: 34, 木挽町: 22, 目車町: 58, 加法師: 40, 給田地: 39,
};
const TOWN_TRAITS = {
  谷越町: '江戸口門の北の商人町で六斎市会場の一つ。南端の外堀内側に馬寄場がありました。',
  足利町: '大辻北の日光脇往還沿い。本陣と六斎市会場の一つがありました。',
  台宿町: '北端に佐野口門、南端の小柳の清水ほとりに幕末の料理茶屋がありました。',
  連雀町: '天正13年の六斎市復興の発祥地。連尺で品を背負い路傍に店を出し、市神（現・連雀子育て観音）を祀りました。',
  竪町: '大辻の西の幹線で六斎市会場の一つ。木綿問屋・酒造の町年寄荒井家が住みました。',
  材木町: '材木問屋や材木商が住んだと伝わる町。延宝9年ごろ木挽職4人の記録があります。',
  鍛冶町: '『先規之次第覚書』に29軒中鍛冶職11人。南裏に金山神社、中ほどに和泉屋がありました。',
  本紺屋町: '染物職人が住んだ町。南側に造り酒屋の丸木屋、鎮守の野木神社がありました。',
  新紺屋町: '本紺屋町から西へ延びた染物の町。鎮守の神明宮（現・太神宮）がありました。',
  片町: '大手門外の堀端に沿う片側町。中ほどに無役屋敷の問屋（太郎次）と名主・臼井家がありました。',
  並木町: '大手門へ続く通り。町年寄・宮杉家、菓子舗・三桝屋の伝え、東南端に並木稲荷（達磨稲荷）がありました。',
  塚場町: '太田口門へ続く城下最大の町（109軒）。惣徳院・法泉寺・常光寺・自性院が並びました。',
  大工町: '『先規之次第覚書』で18戸中17戸が大工職。弘化3年の城下全体で大工16人でした。',
  肴町: '谷越町の裏通りで魚商の居住地。天保7年に湊屋吉蔵が魚を納めた記録があります。',
  横町: '本町通り西の裏通り（塚場横町・新横町）。明治7年に石町へ改称（江戸期の米屋は未確認）。',
  鞘町: '鞘師・研屋・金具屋・柄巻屋など刀装具職の居住地。西裏に牢屋敷がありました。',
  木挽町: '丸太を板や角材に挽く木挽職の町。弘化3年の城下全体の木挽は2人、西端に愛宕神社があります。',
  目車町: '南端に小泉口門、通りに米穀・質屋の正田家、北東端に覚応寺がありました。',
  加法師: '東端に加法師口門、家中の鎮守・加法師の天王がありました。',
  給田地: '江戸口門外の日光脇往還沿い（下町）。町検断の青山・小寺両家の給田地でした。',
};
/** 郭にあったもの（docs/research/shishi-no6-castle.md 1.1 節。18 頁）と、書いてある広さ（同 1.4 節。48〜49 頁）。 */
const KURUWA = {
  本城: ['本丸のことです。南に本城門、北東の隅に二重櫓、中に籾蔵がありました。', '約 2,000 坪'],
  南郭: ['南西の隅に二重櫓、西に南郭門と足軽番所がありました。', '2,515 坪'],
  八幡郭: ['八幡宮と井戸がありました。', '1,738 坪'],
  稲荷郭: ['稲荷社と井戸がありました。北と西に門があります。', '五千余坪'],
};

/** 名札の名（key は normName を通した形）に添える、短い説明と数。無ければ null。 */
export function placeNote(kind, name) {
  if (kind === 'town' && HOUSES[name]) {
    const trait = TOWN_TRAITS[name] ? ` ${TOWN_TRAITS[name]}` : '';
    return { text: `嘉永元年（1848）の家数は ${HOUSES[name]} 軒です。${trait}`, source: `嘉永図の余白の表・${CITY2}51 頁・『館林地名散歩』` };
  }
  if (kind === 'kuruwa' && KURUWA[name]) return { text: `${KURUWA[name][0]}広さは、書いてある数字で${KURUWA[name][1]}です。`, source: `${CITY6}18 頁・${CITY4}48〜49 頁` };
  return null;
}
