// 場面: 人の芝居を、始まりから見せる項（一覧の「場面」。組「伝説」は spots.js）。three.js に頼らない。
//
// 人は、町の人と同じ仕組みで、いつも動いている（people_*.js）。ここは、どこから・いつから見るかだけを決める。選ぶと、その所へ飛び、季節と昼夜を合わせ、人の時計を場面の始まりに合わせる（main.js の openScene）。
//
// 項の書き方は spots.js と同じ（id・group・name・text・source・doc・find・view・walk）。加えて、
// - scene.kind   組の種類（people.json の game.kind）。その組のいる季節と昼夜は、人のデータから分かる（openScene が、いまの季節に組がいなければ、いる季節に替える）
// - scene.at     場面の始まりの、組の時計の秒（組の番号のずれを足した値。MOTO の組は、人の時計そのまま）。組の時計で始める種類では、31 秒より大きくする（ひと巡りの長さを足す。番号のずれを引いても、負にならないように）
// - scene.near   同じ種類の組が、町にいくつもあるとき、どれか（東・北 m）
// - scene.season・scene.light   季節か夜を、場面のために選ぶとき（'natsu'・'night'）
// - scene.when   一覧と説明に出す、見られる時（'yoru' 夜・'natsu' 夏・'harunatsu' 春と夏。いつでも見られるなら書かない）
// 説明の文は、見える芝居と、もとの記録。だれが・いつ・どんなしぐさで、は演出（docs/design-people.md の 7）。
import { KINDS as GOTEN } from './people_shiro_goten.js';
import { KINDS as YUKARI } from './people_yukari.js';
import { kumiAt } from './people_games.js';

const CITY6 = '『館林市史 特別編』「城下町と武家屋敷」';
const CITY2 = '『館林市史 特別編 第 2 巻 絵図と地図にみる館林』';
const JIKKI = '『館林実記』（弘化 4 年の写本）';
const OTOWA = '『山田音羽子とお国替絵巻』';
const OBIKI = '福田啓作『尾曳稲荷神社誌』';

/** 組の時計ではなく、人の時計そのままで動く種類（台本で動く組）。 */
const MOTO = new Set([...Object.keys(GOTEN), ...Object.keys(YUKARI)]);

export const SCENES = [
  // ---- 城の中 ----
  {
    id: 'scene_tojo', group: '城の中', name: '登城',
    text: '朝、屋敷から二の丸の御殿へ上がる、侍と供の列です。家老には先払い・若党・草履取り・挟箱・槍が付き、平侍は供 1 人か、ひとりで来ます。玄関で草履を脱ぐと、草履取りが拾って砂をはたき、供は腰掛で下がりを待ちます。',
    source: `弘化 5 年（1848）の『武鑑』（家老・年寄・用人・番頭の顔ぶれ）・${CITY6}22〜23 頁（御殿の間取図の玄関と腰掛）`, doc: 'docs/research/shiro-umeru.md 4 章・docs/research/yukari.md 7 章',
    scene: { kind: 'gt_tojo', at: 512 },
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [347, -510], r: 14 },
    view: [-16.6, -1.65, 16, 266.4, 6], walk: [-32.57, -2.65, 86.4, -0.9],
  },
  {
    id: 'scene_senkan', group: '城の中', name: '千貫門の一礼',
    text: '登城の侍も供も、千貫門の下で足を止め、楼上へ頭を下げます。楼上には、東照宮と、秋元家三代 泰朝の甲冑がまつられていました。門の内は、女の人の出入りが、厳しく禁じられていたと伝わります。',
    source: `${OBIKI}13 頁`, doc: 'docs/research/obiki-shinjashi.md',
    scene: { kind: 'gt_tojo', at: 268 },
    find: { type: /^gate\.yaguramon/, name: /^千貫門/, near: [257, -363], r: 14 },
    view: [3.53, 5.5, 10, 125.2, 10], walk: [11.7, -0.26, 305.2, -3],
  },
  {
    id: 'scene_yuzuru', group: '城の中', name: '道をゆずる',
    text: '千貫門から二の丸へ向かう道です。格の違う組が行き会うと、下の組は道の左へ寄り、家老の一行が通り過ぎるまで、手を突いて控えます。',
    source: '弘化 5 年（1848）の『武鑑』（家老の顔ぶれ）', doc: 'docs/research/yukari.md 7 章・docs/design-people.md 7 章',
    scene: { kind: 'gt_tojo', at: 1136 },
    find: { type: /^turret\.monomi/, name: /^物見/, near: [214, -426], r: 14 },
    view: [25.11, 8.48, 15, 146.8, 7], walk: [33.32, -4.07, 326.8, -4.3],
  },
  {
    id: 'scene_tono', group: '城の中', name: '藩主の座敷',
    text: '二の丸の御殿の、上段之間と南の庭です。藩主が書見を終えて縁へ出ると、庭の者は手を突いて控えます。秋元家は毎年八月に江戸へ参府し、二月に帰ったので、藩主が館林にいるのは春と夏です。',
    source: `弘化 5 年（1848）の『武鑑』（参府と御暇の月）・${CITY2}34〜35 頁（嘉永元年の普請願の図の、二郭「居所」）`, doc: 'docs/research/shiro-umeru.md 1 章',
    scene: { kind: 'gt_tono', at: 84, when: 'harunatsu' },
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [347, -510], r: 14 },
    view: [7.57, -28.95, 9, 188.8, 11], walk: [6.19, -37.84, 8.8, 0.8],
  },
  {
    id: 'scene_shirasu', group: '城の中', name: '白洲の聞き取り',
    text: '御殿の玄関の脇の白洲です。堰の水をめぐる百姓の申し立てと、町人どうしの貸し借りを、役人が代わる代わる聞き、書役が書き取ります。間取図には「白洲」の字と、それに面した細長い「広間休憩所」があります。',
    source: `${CITY6}22〜23 頁（御殿の間取図）`, doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_shirasu', at: 2 },
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [347, -510], r: 14 },
    view: [-14.5, 4.82, 9, 257.1, 11], walk: [-23.27, 2.81, 77.1, -5.9],
  },
  {
    id: 'scene_kanjo', group: '城の中', name: '役所の算盤',
    text: '二の丸の御殿の、勘定奉行役所です。読み手が帳面の数を読み上げ、算盤方が玉をはじき、書役が書き取ります。部屋の名と並びは、間取図のとおりです。',
    source: `${CITY6}22〜23 頁（御殿の間取図）`, doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_kanjo', at: 0 },
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [347, -510], r: 14 },
    view: [8.67, 2.06, 5, 94.2, 20], walk: [13.66, 1.69, 274.2, -5],
  },
  {
    id: 'scene_daidoko', group: '城の中', name: '二の丸の台所',
    text: '納めに来た青物屋の大根と、川魚屋の鯉を、帳付けの侍があらためます。奥では、竈に火が入り、囲炉裏に鍋が掛かり、膳が運ばれて行きます。土間・板敷・囲炉裏は、間取図にあります。',
    source: `${CITY6}22〜23 頁（御殿の間取図）`, doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_daidoko', at: 0 },
    find: { type: /^building\.goten_plan/, name: /^二の丸の御殿/, near: [347, -510], r: 14 },
    view: [-6.15, 19.37, 7, 284.2, 14], walk: [-12.94, 21.09, 104.2, -7],
  },
  {
    id: 'scene_tomo', group: '城の中', name: '供待ちのうわさ話',
    text: '主人が御殿にいる間、供の者は腰掛で待ちます。うわさ話、きせるの回しのみ、居眠り。小使が走って来て「お下がり」と呼ぶと、いっせいに立って迎えに出ます。',
    source: `${CITY6}22〜23 頁（御殿の間取図の腰掛）`, doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_tojo', at: 806 },
    find: { type: /^building\.koshikake/, name: /^腰掛/, near: [312, -483], r: 14 },
    view: [-0.33, -1.78, 7, 92.3, 14], walk: [6.66, -2.06, 272.3, -5.3],
  },
  {
    id: 'scene_sanno', group: '城の中', name: '忘れっぽい客',
    text: '三の丸の屋敷の玄関です。書付を届けに来た客が、茶をよばれ、返書を懐に帰りかけますが、扇を置き忘れ、肝心の用も忘れています。嘉永元年の普請願の図は、三の丸を「侍屋敷」と書いています。',
    source: `${CITY2}34〜35 頁（嘉永元年の普請願の図）・${CITY6}22〜23 頁（間取図の御玄関と式台）`, doc: 'docs/research/shiro-umeru.md 1・4 章',
    scene: { kind: 'gt_sanno', at: 0 },
    find: { type: /^building\.goten_plan/, name: /^三の丸の御殿/, near: [203, -387], r: 14 },
    view: [7.06, 0.27, 7, 151.6, 14], walk: [10.39, -5.89, 331.6, -11.8],
  },
  {
    id: 'scene_ido', group: '城の中', name: '三の丸の井戸端',
    text: '水をくむ、大根を洗う、豆の莢をむく、庭を掃く。年寄りが口を出しては、言い返されています。千貫門の内なので、働くのは男の人だけです。',
    source: `${CITY6}22〜23 頁（間取図の井戸の印）・${OBIKI}13 頁`, doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_katte', at: 0 },
    find: { type: /^building\.goten_plan/, name: /^三の丸の御殿/, near: [203, -387], r: 14 },
    view: [17.47, 7.45, 8, 252, 12], walk: [9.86, 4.98, 72, -9],
  },
  {
    id: 'scene_uma', group: '城の中', name: '動かない馬',
    text: '二の丸の、馬場の跡の草地です。鞍を外した馬が立ち止まり、引いても動きません。口取りが懐の菜を食べさせると、また歩き出します。',
    source: `${JIKKI}（二の丸の馬場）・館林城絵図（秋元図）`, doc: 'docs/research/tatebayashi-jikki.md・docs/research/shiro-umeru.md 3 章',
    scene: { kind: 'gt_uma', at: 20 },
    find: { type: /^building\.nagaya_ninomaru/, name: /^二の丸の長屋/, near: [293, -543], r: 14 },
    view: [22.11, -27.83, 9, 65.1, 11], walk: [30.27, -24.04, 245.1, -5.7],
  },
  {
    id: 'scene_taiko', group: '城の中', name: '時の太鼓',
    text: '太鼓櫓の番が、線香で時を計り、捨て太鼓を三つ打ってから、時の数を打ちます。太鼓櫓は、秋元図に描いてあります。',
    source: '館林城絵図（秋元図）', doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'gt_taiko', at: 19 },
    find: { type: /^turret\.taiko/, near: [369, -275], r: 14 },
    view: [-31.68, 8.49, 39, 105, 7.2], walk: null,
  },
  {
    id: 'scene_monomi', group: '城の中', name: '物見の番',
    text: '三の丸の物見の上の階を、番の者が一巡りして、四方をながめます。元藩士の家の藤牧巳之七は、ここから本丸を望んだ絵を、のちに描き残しました。',
    source: `${CITY6}26 頁（藤牧巳之七の絵）`, doc: 'docs/research/shishi-no6-castle.md 3.2・7.4 節',
    scene: { kind: 'gt_monomi', at: 0 },
    find: { type: /^turret\.monomi/, name: /^物見/, near: [214, -426], r: 14 },
    view: [8.91, -15, 26.48, 325.5, 15.1], walk: null,
  },
  {
    id: 'scene_mimawari', group: '城の中', name: '夜の見廻り',
    text: '本丸を、組頭と足軽が、提灯を提げて廻ります。籾蔵の錠を引いて確かめ、井戸をのぞき、本城門の番人と会釈を交わします。本丸には、足軽番所がありました。',
    source: `${JIKKI}（足軽番所 九ヶ所）`, doc: 'docs/research/tatebayashi-jikki.md',
    scene: { kind: 'gt_mimawari', at: 18, light: 'night', when: 'yoru' },
    find: { type: /^building\.dozo/, name: /^籾蔵/, near: [582, -604], r: 14 },
    view: [-3.16, 0.59, 10, 246.8, 10], walk: [-12.35, -3.35, 66.8, -3.8],
  },
  {
    id: 'scene_hyakudo', group: '城の中', name: '八幡宮のお百度',
    text: '八幡郭の八幡宮です。侍が、鳥居と拝殿の間を行き来し、一度ごとに小石を置きます。代々の城主が敬い、経費は藩が出した社でした。',
    source: `${OBIKI}12〜13 頁`, doc: 'docs/research/obiki-shinjashi.md',
    scene: { kind: 'gt_hachiman', at: 29 },
    find: { type: /^temple\.edo/, name: /^八幡宮/, near: [630, -611], r: 14 },
    view: [1.88, -0.8, 8, 209, 12], walk: [-2, -7.8, 29, -4],
  },
  // ---- 城の仕事 ----
  {
    id: 'scene_fuchimai', group: '城の仕事', name: '扶持米の渡し',
    text: '米渡場です。札を出して順に呼ばれ、端数の米は枡で袋に受け、俵は背負子に負って帰ります。升取りが斗掻きで枡を掻き、数を呼ぶと、帳場の役人が書き付けます。米渡場は、2 間半に 4 間、折り廻しの庇のある建物でした。',
    source: `${JIKKI}`, doc: 'docs/research/tatebayashi-jikki.md',
    scene: { kind: 'fuchimai', at: 200 },
    find: { type: /^building\.komewatashi/, name: /^米渡場/, near: [375, -335], r: 14 },
    view: [0.67, 1.03, 11, 160.4, 9], walk: [4.36, -9.33, 340.4, -3],
  },
  {
    id: 'scene_hori', group: '城の仕事', name: '堀ざらい',
    text: '舟から鋤簾で底の泥をさらい、岸の舟から畚へ移し、2 人でかついで土手の上へあけます。嘉永元年 10 月、藩は、埋まってきた惣堀を浚いたいと、幕府に願い出ました。',
    source: `${CITY2}34〜35 頁（嘉永元年の普請願の図）`, doc: 'docs/research/shiro-umeru.md 1・4 章',
    scene: { kind: 'horizarai', at: 200 },
    find: { type: /^bridge\.wooden/, near: [270.4, -346], r: 14 },
    view: [33.91, -7.42, 12, 350.2, 8], walk: [31.87, 4.4, 170.2, -6],
  },
  {
    id: 'scene_yumi', group: '城の仕事', name: '足軽の弓の稽古',
    text: '射小屋の前で、3 人が順に 2 本ずつ射ます。射終わると、矢取りが手を上げて的へ出て、矢を抜いて戻ります。場所は、寺島家の図の、小屋と的の絵によります。',
    source: `${JIKKI}（足軽弓鉄炮稽古場）・${CITY2}28 頁（寺島家の図）`, doc: 'docs/research/shiro-umeru.md 3 章',
    scene: { kind: 'matoba', at: 155 },
    find: { type: /^building\.itegoya/, name: /^弓の射小屋/, near: [491, -363.5], r: 14 },
    view: [1.26, 2.28, 9, 166, 11], walk: [3.44, -6.45, 346, -3],
  },
  {
    id: 'scene_teppo', group: '城の仕事', name: '鉄炮の稽古',
    text: '玉薬を込め、槊杖で突き、火縄を吹いて、組頭の号令で 1 人ずつ放ちます。的の脇の人が、当たれば扇を高く回し、外れれば低く振ります。場所は、館林城屋敷割図の「鉄炮場」の字によります。',
    source: `${JIKKI}（足軽弓鉄炮稽古場）・${CITY2}30 頁（館林城屋敷割図）`, doc: 'docs/research/shiro-umeru.md 3 章',
    scene: { kind: 'teppo', at: 54 },
    find: { type: /^building\.itegoya/, name: /^鉄炮の射小屋/, near: [412.5, -394.5], r: 14 },
    view: [1.34, -0.31, 8, 60.9, 12], walk: [8.33, 3.58, 240.9, -3],
  },
  {
    id: 'scene_ensho', group: '城の仕事', name: '塩硝の調合',
    text: '鉄炮の火薬をこしらえる所です。石臼を 2 人で代わる代わる搗き、ふるいに掛けます。六尺棒の番人は、だれかが腰の煙管に手をやると、すかさず止めに来ます。',
    source: `${JIKKI}（塩硝調合所・塩硝蔵番人小屋）・${CITY2}28 頁（寺島家の図）`, doc: 'docs/research/shiro-umeru.md 3 章',
    scene: { kind: 'ensho', at: 84 },
    find: { type: /^building\.ensho_koya/, name: /^塩硝の調合場/, near: [561.4, -418], r: 14 },
    view: [-0.27, -0.34, 9, 218, 11], walk: [-5.81, -7.43, 38, -6],
  },
  {
    id: 'scene_mushiboshi', group: '城の仕事', name: '武具の虫干し',
    text: '夏の、武具蔵の前です。綱に旗と陣羽織を干し、具足の紐を直し、櫃の中身を帳面と引き合わせます。',
    source: '館林城絵図（秋元図）の武具蔵', doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'bugu', at: 79, season: 'natsu', when: 'natsu' },
    find: { type: /^building\.dozo/, name: /^武具蔵/, near: [207, -484], r: 14 },
    view: [4.26, 5.39, 10, 359.2, 10], walk: [4.12, 15.39, 179.2, -5],
  },
  {
    id: 'scene_momi', group: '城の仕事', name: '籾蔵の積みかえ',
    text: '備えの籾の俵を出して風を通し、また積み直します。刺しを入れて籾を抜き、手のひらに受けて確かめます。',
    source: '館林城絵図（秋元図）の籾蔵', doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'momi', at: 172 },
    find: { type: /^building\.dozo/, name: /^籾蔵/, near: [105.5, -399.2], r: 14 },
    view: [4.91, -1.41, 9, 177.76, 11], walk: [5.26, -10.41, 357.76, -5],
  },
  {
    id: 'scene_matsu', group: '城の仕事', name: '松の手入れ',
    text: '南郭の松です。梯子の上で枝を切り、下で受けて束ねます。城の中に松が多かったことは、明治 6 年の館林城絵馬から分かります。',
    source: `${CITY6}20〜21 頁（館林城絵馬）`, doc: 'docs/research/shiro-umeru.md 2 章',
    scene: { kind: 'matsu', at: 60 },
    find: { type: /^bridge\.wooden/, near: [549.4, -643.8], r: 14 },
    view: [-22.77, -29.8, 9, 356.7, 11], walk: [-23.29, -20.81, 176.7, 2],
  },
  {
    id: 'scene_kusa', group: '城の仕事', name: '土居の草刈り',
    text: '土居の法の草を、鎌で横に刈り進み、束ねて負って運びます。堀ざらいと土居の草刈りは、領内の村々に割り当てられた仕事でした。',
    source: '館林市「指定文化財一覧」（『封内経界図誌』の説明）', doc: 'docs/research/arch-params.md',
    scene: { kind: 'kusa', at: 60, near: [514, -594] },
    find: { type: /^gate\.kabukimon/, name: /^本城門/, near: [554.4, -631.7], r: 14 },
    view: [-40.62, 38.11, 10, 333.7, 10], walk: [-45.05, 47.07, 153.7, 2],
  },
  {
    id: 'scene_hei', group: '城の仕事', name: '塀の繕い',
    text: '本丸の東の塀です。舟で漆喰をこね、足場の上で鏝を使い、瓦をのせ直します。',
    source: '館林城絵図（秋元図）の塀', doc: 'docs/research/shiro-umeru.md 4 章',
    scene: { kind: 'hei', at: 72 },
    find: { type: /^building\.dozo/, name: /^籾蔵/, near: [582, -604], r: 14 },
    view: [6.19, -24.5, 12, 355.96, 14], walk: null,
  },
  {
    id: 'scene_fune', group: '城の仕事', name: '水門の舟',
    text: '見廻りの足軽が、水門から舟着きへ下り、船頭の棹で城沼へ出て行きます。『館林実記』に、「水門ニ仮柵門」とあります。',
    source: `${JIKKI}（水門）`, doc: 'docs/research/shiro-umeru.md 3 章',
    scene: { kind: 'fune', at: 302 },
    find: { type: /^gate\.suimon/, name: /^水門/, near: [685, -666], r: 14 },
    view: [8.43, -3.7, 15, 71.11, 8], walk: null,
  },
  // ---- 武家の家 ----
  {
    id: 'scene_kyogen', group: '武家の家', name: '狂言の稽古',
    text: '藩士 石川直幹の屋敷です。一同が礼をして、「佐渡狐」の判定の所と、「狐塚」のいぶす所だけを、さらいます。直幹は鷺流の狂言を修め、親族や友人に教えました。',
    source: `『館林人物誌』108 頁・${OTOWA}154〜155 頁`, doc: 'docs/research/yukari.md 5 節',
    scene: { kind: 'kyogen', at: 0 },
    find: { type: /^lot\.samurai/, near: [12.1, -258.9], r: 14 },
    view: [-0.63, 2.91, 4, 15.1, 25], walk: [0.41, 6.77, 195.1, -10],
  },
  {
    id: 'scene_tsurigitsune', group: '武家の家', name: '夜の「釣狐」',
    text: '行灯のともる座敷で、古狐が罠に掛かり、引き合って、振り払って逃げる所を稽古します。庭では、本物の狐が 1 匹、座って見ています。',
    source: `『館林人物誌』108 頁・${OTOWA}154〜155 頁`, doc: 'docs/research/yukari.md 5 節',
    scene: { kind: 'kyogen', at: 0, light: 'night', when: 'yoru' },
    find: { type: /^lot\.samurai/, near: [12.1, -258.9], r: 14 },
    view: [-0.63, 2.91, 4, 15.1, 25], walk: [0.41, 6.77, 195.1, -10],
  },
  {
    id: 'scene_rigen', group: '武家の家', name: '長澤理玄の診察',
    text: '藩医の長澤理玄が、母の膝の子の脈をみて、薬を量って包みます。それから庭へ下り、作りかけの翼を腕に付けて、打ってみます。理玄は、雀の体と羽の割合で翼をこしらえ、空を飛ぼうとしたと伝わります。',
    source: '遠山椿吉『長沢理玄』（1918 年）2〜3・12 頁', doc: 'docs/research/yukari.md 3 節',
    scene: { kind: 'rigen', at: 0 },
    find: { type: /^lot\.samurai/, near: [63.9, 0.6], r: 14 },
    view: [-8.31, -0.78, 10, 175.4, 10], walk: [-7.51, -10.75, 355.4, -6],
  },
  {
    id: 'scene_nigirimeshi', group: '武家の家', name: '岡谷瑳磨介の握り飯',
    text: '酒を断とうと、毎日夕方になると、母の白蓮院から握り飯を二つ三つもらって袂に入れ、子守をしながら、裏の竹やぶを歩きました。中老見習を命じられてからの話です。',
    source: `${OTOWA}158 頁`, doc: 'docs/research/yukari.md 4 節',
    scene: { kind: 'nigiri', at: 0 },
    find: { type: /^lot\.samurai/, near: [40.1, -160.6], r: 14 },
    view: [-11.57, 4.48, 7, 158.2, 14], walk: [-8.97, -2.02, 338.2, -9],
  },
  {
    id: 'scene_andon', group: '武家の家', name: '夫婦で一つの行灯',
    text: '妻が夜半まで行灯を使うと、瑳磨介は夜半に起き出して、その灯で勉強しました。針仕事を終えた妻が夫を起こし、行灯を机へ運びます。',
    source: `${OTOWA}158 頁`, doc: 'docs/research/yukari.md 4 節',
    scene: { kind: 'yonabe', at: 0, light: 'night', when: 'yoru' },
    find: { type: /^lot\.samurai/, near: [40.1, -160.6], r: 14 },
    view: [-8.9, 5.52, 5, 192.2, 20], walk: [-9.96, 0.63, 12.2, -10],
  },
  {
    id: 'scene_otowako', group: '武家の家', name: '山田音羽子の座敷',
    text: '国替えの道中を絵巻に残した山田音羽子が、座敷で筆を執っています。縁と庭では、子らが素読と木刀の素振りを、代わり合います。音羽子は、孫のために「文と武と二つの道を」と歌を詠みました。',
    source: `${OTOWA}136・193〜198 頁`, doc: 'docs/research/yukari.md・docs/research/buke-kurashi.md',
    scene: { kind: 'emaki', at: 44 },
    find: { type: /^lot\.samurai/, near: [149.9, -26.7], r: 14 },
    view: [-4.03, -1.52, 6, 219, 16], walk: [-7.81, -6.18, 39, -6],
  },
  {
    id: 'scene_baba', group: '武家の家', name: '馬場の騎馬',
    text: '裏宿の土手に沿った、東西に長い馬場です。家中の子弟が、師範の前で輪を回って稽古し、馬見所の前では、順番を待つ騎馬もいます。秋元図には「馬場 百二十間」とあります。',
    source: '『館林の話』57 頁・館林城絵図（秋元図）', doc: 'docs/research/tatebayashi-no-hanashi.md',
    scene: { kind: 'baba', at: 91.5 },
    find: { type: /^lot\.samurai/, near: [400.4, 16.1], r: 14 },
    view: [-53.68, 42.89, 10, 145, 10], walk: [-47.94, 34.7, 325, -2],
  },
  {
    id: 'scene_umaya', group: '武家の家', name: '裏宿の御厩',
    text: '26 頭分の厩です。馬飼いが、藁の山から草を束ねて、馬房を順に回ります。庭では、馬の体をこすり、洗い、飼葉を与えています。',
    source: `${JIKKI}（厩 弐十六疋立）・館林城絵図（秋元図）`, doc: 'docs/research/tatebayashi-jikki.md',
    scene: { kind: 'umaban', at: 60, near: [402, -73] },
    find: { type: /^building\.oumaya/, near: [402, -73], r: 14 },
    view: [-0.22, -0.34, 9, 125, 11], walk: [7.15, -5.5, 305, -2],
  },
  {
    id: 'scene_gakumonjo', group: '武家の家', name: '学問所の稽古',
    text: '造士書院の庭で、撃剣・弓・槍・居合の稽古をしています。間取図には、教場のまわりに、槍術・弓術・剣術などの部屋が並びます。',
    source: `${CITY6}24〜25 頁`, doc: 'docs/research/shishi-no6-castle.md 4 章',
    scene: { kind: 'gekiken', at: 100, near: [330, -197] },
    find: { type: /^building\.goten_plan/, name: /^学問所/, near: [332, -210], r: 14 },
    view: [-5.6, 12.39, 10, 140, 10], walk: [0.83, 4.73, 320, -4],
  },
  {
    id: 'scene_inugari', group: '武家の家', name: '犬狩の箱わな',
    text: '秋元家は、狐を守るために、家中で犬を飼うことを許しませんでした。年少の藩士は「犬狩」と称して、よそから来た野犬を、箱わなで捕りました。2 人で担いで来て、据えています。',
    source: '『尾曳之跡』23 頁', doc: 'docs/research/buke-kurashi.md',
    scene: { kind: 'wana', at: 73 },
    find: { type: /^lot\.samurai/, near: [149.9, -26.7], r: 14 },
    view: [14.67, 26.63, 9, 42, 11], walk: [20.69, 33.32, 222, -6],
  },
];

/**
 * 場面の組を、人のデータから選ぶ。
 * @param {object} scene 項の scene
 * @param {Map<number, object>} paths 人の番号 → 道筋（people.js）
 * @param {Array} people 人（[東, 北, 向き, 役柄, 昼夜（0 昼だけ・1 どちらも・2 夜だけ）, 体]）
 * @returns {{ at: number, seasons: string[] | null, night: boolean | null } | null} 人の時計の始まり（秒）・組のいる季節（null は、いつでも）・昼夜（null は、どちらでも）
 */
export function sceneTeam(scene, paths, people) {
  let best = null;
  for (const [i, p] of paths) {
    const g = p.game;
    if (g?.kind !== scene.kind || (scene.season && p.season && !p.season.includes(scene.season))) continue;
    const d = scene.near && g.c ? Math.hypot(g.c[0] - scene.near[0], g.c[1] - scene.near[1]) : 0;
    if (!best || d < best.d - 1e-6) best = { d, g, season: p.season || null, codes: new Set() };
    if (g.id === best.g.id) best.codes.add(people[i][4]);
  }
  if (!best) return null;
  const only = best.codes.size === 1 ? [...best.codes][0] : 1;
  return { at: MOTO.has(scene.kind) ? scene.at : scene.at - kumiAt(best.g, 0), seasons: best.season, night: scene.light === 'night' ? true : only === 2 ? true : only === 0 ? false : null };
}
