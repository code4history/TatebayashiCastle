// 物を押したときの札（card.js）と「名前で探す」（guide.js）の言葉の、英語と中国語。three.js に頼らない。
// 日本語の文は describe.js が作る。決まった形の文は、ここで訳す。作り手の覚え書き・出典の書誌・絵図の字・人の名は、日本語のまま出す（札に、その断りを書く）。
import { getLang, localizeHeadline } from './i18n.js';
import { normName } from './labelset.js';

const pair = (en, zh) => ({ en, zh });

/** 札の表の、左の見出し。 */
const FACT_LABELS = {
  平面の大きさ: pair('Footprint', '平面尺寸'), 通路の幅: pair('Passage width', '通道宽度'), 幅: pair('Width', '宽度'), 長さ: pair('Length', '长度'),
  石垣の台の高さ: pair('Height of stone base', '石垣台座高度'), 上の櫓の長さ: pair('Turret length', '上层橹楼长度'), 上の櫓の奥行: pair('Turret depth', '上层橹楼进深'),
  柱の高さ: pair('Post height', '柱高'), '横木（冠木）の高さ': pair('Crossbeam height', '横梁（冠木）高度'), 壁の高さ: pair('Wall height', '墙高'),
  '1 階の壁の高さ': pair('First-story wall height', '一层墙高'), '2 階の壁の高さ': pair('Second-story wall height', '二层墙高'), 塔の高さ: pair('Tower height', '塔身高度'),
  裾の幅: pair('Width at base', '底部宽度'), 高さ: pair('Height', '高度'), 厚さ: pair('Thickness', '厚度'), 頂の幅: pair('Width at top', '顶部宽度'), 正面の窓: pair('Front windows', '正面窗数'),
  屋根の形: pair('Roof shape', '屋顶形式'), 屋根の葺き方: pair('Roofing', '屋面材料'), 破風: pair('Gables', '破风'), 棟の鯱: pair('Shachi (ridge ornaments)', '屋脊鯱饰'),
  橋の反り: pair('Camber', '桥面起拱'), 深さ: pair('Depth', '深度'), 門の間口: pair('Gate width', '门宽'), 橋の幅: pair('Bridge width', '桥宽'), 鳥居の高さ: pair('Torii height', '鸟居高度'),
  水の深さ: pair('Water depth', '水深'), '通り・町': pair('Street / town', '街道、町'), 間口: pair('Frontage', '面宽'), 奥行: pair('Depth', '进深'), 敷地の広さ: pair('Lot area', '地块面积'),
  主屋の大きさ: pair('Main house', '主屋尺寸'), 主屋の屋根: pair('Main house roofing', '主屋屋面'), 建て方: pair('Stories', '层数'), 建物の広さ: pair('Floor area', '建筑面积'),
  軒の数: pair('Units', '户数'), 道の幅: pair('Road width', '路宽'),
  // 「くわしい記録」の行（中身は日本語のまま）
  絵図の絵: pair('Drawing on the map', '古地图上的画'), 絵図の字: pair('Inscription on the map', '古地图上的文字'), 種類の決め方: pair('How the type was decided', '类型的判定依据'),
  置き場所の決め方: pair('How the position was decided', '位置的判定依据'), 嘉永元年の普請願出図: pair('Building petition drawing of Kaei 1 (1848)', '嘉永元年（1848年）的营造申请图'), 覚え: pair('Notes', '备注'),
  この敷地の見分け方: pair('How this lot was identified', '此地块的判定依据'), 同じ敷地にあるほかの名: pair('Other names on this lot', '同一地块上的其他人名'), 江戸期の住人の出どころ: pair('Source for the Edo-period residents', '江户时期居住者的出处'), 屋根の葺き方の決め方: pair('How the roofing was decided', '屋面材料的判定依据'),
  読み取りの覚え: pair('Notes on the reading', '释读备注'),
};

/** 値に出る言葉。 */
const VALUE_WORDS = {
  あり: pair('Yes', '有'), 入母屋: pair('Hip-and-gable (irimoya)', '歇山顶'), 寄棟: pair('Hipped (yosemune)', '庑殿顶'), 切妻: pair('Gabled (kirizuma)', '悬山顶'), 宝形: pair('Pyramidal (hogyo)', '攒尖顶'), 茅葺の寄棟: pair('Thatched, hipped', '茅草庑殿顶'),
  瓦葺き: pair('Tile', '瓦顶'), 板葺き: pair('Board', '木板顶'), 茅葺き: pair('Thatch', '茅草顶'), こけら葺き: pair('Wood shingle (kokera)', '薄木片顶'), 桧皮葺き: pair('Cypress bark (hiwada)', '桧树皮顶'),
  千鳥破風: pair('Chidori gable', '千鸟破风'), 唐破風: pair('Karahafu (undulating gable)', '唐破风'), 切妻破風: pair('Plain gable', '悬山破风'),
  平屋: pair('One story', '平房'), '本陣（平屋）': pair('Honjin (one story)', '本阵（平房）'), '2 階建て（正田家の実測）': pair('Two stories (measured survey of the Shoda house)', '两层（正田家实测）'), '小さな家 8 軒': pair('Eight small houses', '8户小屋'), '低い 2 階のある平屋': pair('One story with a low upper floor', '带低矮阁楼的平房'), '2 階建て': pair('Two stories', '两层'),
};

/** 名札の種類（labelset.js の KINDS）。探した結果の右と、名札を押した札の 2 行めに出す。 */
const KIND_NAMES = {
  water: pair('Moat / marsh', '护城河、沼地'), pond: pair('Pond / stream', '池塘、水流'), kuruwa: pair('Bailey', '郭（城郭分区）'), mouth: pair('Town entrance', '城下町出入口'), maingate: pair('Gate', '门'), goten: pair('Palace', '御殿'),
  turret: pair('Turret', '橹楼'), gate: pair('Gate', '门'), bridge: pair('Bridge', '桥'), castle: pair('Castle building', '城内建筑'), town: pair('Town', '町名'), street: pair('Street', '道路名'), temple: pair('Temple / shrine', '寺社'),
  maintemple: pair('Temple / shrine', '寺社'), temple_part: pair('Temple building', '寺院建筑'), landmark: pair('Town facility / notable house', '町内设施、主要宅邸'), public: pair('Office / facility', '官署、设施'),
  officer: pair('Town official’s house', '町役人宅'), minor: pair('Small facility', '小型设施'), tiny: pair('Small facility', '小型设施'), nagaya: pair('Row house', '长屋'), samurai: pair('Samurai residence', '武家宅邸'), machiya: pair('Townhouse', '町家'),
  person: pair('Personal name', '人名'), dimension: pair('Dimension note', '尺寸注记'), other: pair('Inscription', '古地图文字'), unread: pair('Unread inscription', '未释读文字'),
};

/** 種類の名のうち、i18n.js の TYPE_I18N に無いもの（堀の水のありさま）と、2 行めに出る場所。 */
const SUB_WORDS = {
  '空堀（水の無い堀）': pair('Dry moat', '空壕（无水）'), 空堀: pair('Dry moat', '空壕'), 底に浅い水のある堀: pair('Moat with shallow water', '底部有浅水的壕沟'), 水堀: pair('Water moat', '水壕'), 細い流れ: pair('Narrow stream', '细流'),
  城: pair('Castle', '城内'), 外郭: pair('Outer Bailey', '外郭'), 惣郭: pair('Outer enclosure of the castle town', '城下町外围'), 城下町の口: pair('Town entrance', '城下町出入口'),
  本城門の内の蔀土居: pair('Screening rampart inside the Main Bailey Gate', '本城门内侧的遮挡土垒'),
};

/** 文の中での呼び名（describe.js の NOUNS）。 */
const NOUNS = {
  鳥居: pair('torii', '鸟居'), 門: pair('gate', '门'), 櫓: pair('turret', '橹楼'), 社: pair('shrine', '神社'), 火の見: pair('fire lookout', '火警瞭望台'), 橋台: pair('bridge abutment', '桥台'), 石垣: pair('stone wall', '石垣'),
  柵: pair('fence', '栅栏'), 植え込み: pair('hedge', '绿篱'), 塀: pair('wall', '围墙'), 墓所: pair('grave site', '墓所'), 参道: pair('approach', '参道'), 井戸: pair('well', '水井'), 松: pair('pine', '松树'), 杉: pair('cedar', '杉树'),
  土居: pair('earthen rampart', '土垒'), 建物: pair('building', '建筑'), 物: pair('feature', '对象'), 池: pair('pond', '池塘'), 水面: pair('body of water', '水面'), 堀か水路: pair('moat or channel', '护城河或水道'),
  町家の街区: pair('block of townhouses', '町家街区'), 寺社の土地: pair('temple and shrine land', '寺社用地'), '御用地（藩の土地）': pair('domain land', '藩用地'), 武家屋敷などの街区: pair('block of samurai residences and the like', '武家宅邸等街区'), 街区: pair('block', '街区'),
};
const MAPS = { 嘉永図: pair('the Kaei map', '嘉永图'), 秋元図: pair('the Akimoto map', '秋元图'), 絵図: pair('the historical map', '古地图'), 絵図の道の中心線: pair('the road lines of the historical map', '古地图的道路线'), 市教育委員会の復元図: pair('the reconstruction map of the city board of education', '市教育委员会的复原图') };
const word = (table, ja, lang) => table[ja]?.[lang] || ja;
const list = (ja, lang) => ja.split('・').join(lang === 'en' ? ', ' : '、');

/** 間取図の題（「長田七郎平（藩士住宅図面 4-13）」「外伴木の長屋（と棟・8 軒）（藩士住宅図面 4-3）」）。人の名は、日本語のまま。 */
const PLAN_WORDS = [
  [/（藩士住宅図面 ([\d-]+)）/, ', "Retainers’ Housing Drawings" $1', '，《藩士住宅图面》$1'], [/（(.)棟・(\d+) 軒）/, ', block $1, $2 units', '，$1栋，$2户'], [/（(\d+) 軒）/, ', $1 units', '，$1户'],
  [/（秋元図では(.+?)の屋敷）/, ', the residence of $1 on the Akimoto map', '，秋元图上为$1的宅邸'],
  ['外伴木の長屋', 'row house in Soto-bangi', '外伴木的长屋'], ['内加法師の長屋', 'row house in Uchi-kaboshi', '内加法师的长屋'], ['広済寺の長屋', 'row house of Kosai-ji', '广济寺的长屋'], ['長屋の型', 'standard row house', '标准式样的长屋'],
  ['田山花袋旧居', 'former home of Tayama Katai', '田山花袋旧居'], ['旧館林藩士住宅', 'former Tatebayashi retainer’s house', '旧馆林藩士住宅'], ['佐ノ口の外張番所', 'outer guardhouse of Sano-guchi', '佐野口外侧岗亭'],
];
const planTitle = (ja, lang) => PLAN_WORDS.reduce((s, [re, en, zh]) => s.replace(re, lang === 'en' ? en : zh), ja);

const CITY = pair('the "Tatebayashi City History, Special Volume"', '《馆林市史 特别编》');
/** 決まった形の文: [形, 英語, 中国語]。かっこで取った語は、m[1]… で受ける。 */
const SENTENCES = [
  [/^昭和 31 年の測図の位置と大きさで置いた(.+?)です。幕末も同じ姿だったかは分かりません。$/, (m, n) => `The ${n(m[1])} is placed at the position and size shown on a survey map of Showa 31 (1956). Whether it looked the same at the end of the Edo period is unknown.`, (m, n) => `${n(m[1])}按昭和31年（1956年）测绘图的位置和大小布置。幕末时是否为同样的样貌，不得而知。`],
  [/^絵図は水色に塗っていますが、水の無い堀とみて作りました。/, () => `The historical map paints it blue, but it is modeled as a moat without water, following the view of the author of ${CITY.en}.`, () => `古地图将其涂成蓝色，但模型依据${CITY.zh}作者的看法，按无水的壕沟制作。`],
  [/^絵図は水色に塗っていますが、底に浅い水がたまるだけの堀とみて作りました。/, () => `The historical map paints it blue, but it is modeled as a moat with only shallow water at the bottom, following the view of the author of ${CITY.en}.`, () => `古地图将其涂成蓝色，但模型依据${CITY.zh}作者的看法，按底部只有浅水的壕沟制作。`],
  [/^絵図に描いてある堀です。$/, () => 'A moat drawn on the historical map.', () => '古地图上所绘的护城河。'],
  [/^絵図に描いてある細い流れです。$/, () => 'A narrow stream drawn on the historical map.', () => '古地图上所绘的细流。'],
  [/^城内の土居です。$/, () => 'An earthen rampart inside the castle.', () => '城内的土垒。'],
  [/^城下町を囲む総構え・外郭の土居です。$/, () => 'An earthen rampart of the outer defenses that enclose the castle town.', () => '环绕城下町的外围防御土垒。'],
  [/^(市教育委員会の復元図|絵図)に(?:ある|描いてある)(水面|堀か水路)です。$/, (m, n) => `A ${n(m[2])} drawn on ${MAPS[m[1]].en}.`, (m, n) => `${MAPS[m[1]].zh}上所绘的${n(m[2])}。`],
  [/^絵図の(町家の街区|寺社の土地|御用地（藩の土地）|武家屋敷などの街区|街区)です。$/, (m, n) => `Shown on the historical map as ${/land$/.test(n(m[1])) ? '' : 'a '}${n(m[1])}.`, (m, n) => `古地图上的${n(m[1])}。`],
  [/^絵図に「(.+?)」と書いてある所です。(何が植えてあったかは、書いてありません。)?$/, (m, n, name) => `The historical map marks this place “${m[1]}” (${name(m[1])}).${m[2] ? ' It does not say what was grown here.' : ''}`, (m, n, name) => `古地图在此处写有“${m[1]}”（${name(m[1])}）。${m[2] ? '图上没有写明种的是什么。' : ''}`],
  [/^絵図に、あぜで区切った田の絵がある所です。$/, () => 'The historical map draws rice paddies divided by ridges here.', () => '古地图在此处画有以田埂分隔的水田。'],
  [/^絵図の、道より広い空き地です。$/, () => 'An open space on the historical map, wider than a road.', () => '古地图上比道路更宽的空地。'],
  [/^屋敷の菜園です。館林の藩士は、どの家も屋敷の内に菜園を持ち、雇いの「日傭取」に野菜を作らせていたと、藩士の回想にあります。$/, () => 'The kitchen garden of a samurai residence. A former retainer of Tatebayashi recalled that every household kept a vegetable plot inside its grounds and hired day laborers (hiyotori) to tend it.', () => '武家宅邸内的菜园。据馆林藩士的回忆，每户都在宅地内种有菜地，并雇短工（日佣取）耕种。'],
  [/^城の中の地面です。$/, () => 'The ground inside the castle.', () => '城内的地面。'],
  [/^家のまわりの、掃いて土の出ている庭です。$/, () => 'The yard around the house, swept down to bare earth.', () => '房屋周围清扫得露出泥土的院子。'],
  [/^(.+)の境内の地面です。$/, (m, n, name) => `The grounds of ${name(m[1])}.`, (m, n, name) => `${name(m[1])}境内的地面。`],
  [/^いまの標高をもとに、堀と土居を加えて作った地面です。$/, () => 'The ground is made from present-day elevations, with the moats and earthen ramparts added.', () => '地面以现今的高程为基础，加上护城河和土垒制作而成。'],
  [/^橋の端を受ける石積みです。形は、橋・門・岸の位置から作りました。$/, () => 'Stonework that supports the end of the bridge. Its form is derived from the positions of the bridge, gate and bank.', () => '承托桥端的石砌结构。形状根据桥、门和岸的位置制作。'],
  [/^言い伝えの場所に置いた、小さな祠です。絵図には描いてありません。$/, () => 'A small shrine placed where tradition says it stood. It is not drawn on the historical maps.', () => '按传说中的地点布置的小祠。古地图上没有画出。'],
  [/^絵図の、枠を脚で立てた形の印を、高札場とみました。$/, () => 'A sign on the historical map, shaped like a frame on legs, is taken to be the official noticeboard.', () => '古地图上有一个带支脚的框形标记，据此视为高札场。'],
  [/^絵図に描いてある橋です。$/, () => 'A bridge drawn on the historical map.', () => '古地图上所绘的桥。'],
  [/^絵図に、社や門の絵があります。$/, () => 'The historical map draws a shrine building or gate here.', () => '古地图在此处画有神社或门。'],
  [/^絵図にあるのは、寺社の名と敷地だけです。本堂や門の姿は、仮に置いたものです。$/, () => 'The historical map gives only the name and the lot. The main hall and gate are provisional.', () => '古地图上只有寺社的名称和地块。本堂和门的样貌为暂定。'],
  [/^絵図に名があります。建物の形の手がかりが無いので、建物は置いていません。$/, () => 'Named on the historical map. No building is placed, as there is no clue to its form.', () => '古地图上有名称。由于没有建筑形制的线索，未布置建筑。'],
  [/^絵図に、畑か田と書いてある所です。$/, () => 'The historical map marks this place as a field or paddy.', () => '古地图在此处标为旱田或水田。'],
  [/^絵図の字が読めないなどで、使い方を決められない敷地です。$/, () => 'A lot whose use cannot be determined, for example because the inscription is illegible.', () => '因古地图上的文字无法辨读等原因，用途未能确定的地块。'],
  [/^江戸期には、(.+?)(?:、のちに(.+?))?が住んでいました。$/, (m) => `In the Edo period this was the home of ${m[1]}${m[2] ? `, and later of ${list(m[2], 'en')}` : ''}.`, (m) => `江户时期，${m[1]}曾居于此${m[2] ? `，后为${list(m[2], 'zh')}` : ''}。`],
  [/^秋元図に、(\d+) 人の名が並べて書いてある区画です。西から、(.+?)。$/, (m) => `The Akimoto map writes ${m[1]} names side by side in this lot. From the west: ${list(m[2], 'en')}.`, (m) => `秋元图在此地块并排写有${m[1]}个人名。自西起为：${list(m[2], 'zh')}。`],
  [/^秋元図に、(「.+」)と、(\d+) 人の名が並べて書いてある屋敷です。$/, (m) => `A residence for which the Akimoto map writes ${m[2]} names side by side: ${m[1].slice(1, -1).split('」「').join(', ')}.`, (m) => `秋元图在这座宅邸并排写有${m[2]}个人名：${m[1].slice(1, -1).split('」「').join('、')}。`],
  [/^秋元図に「(.+?)」と書いてある屋敷です。$/, (m) => `A residence marked ${m[1]} on the Akimoto map.`, (m) => `秋元图上写有“${m[1]}”的宅邸。`],
  [/^秋元図の家中屋敷（藩士の屋敷）です。主の名は、読めていないか、まだ結べていません。$/, () => 'A domain retainer’s residence on the Akimoto map. The name of the householder has not been read or matched yet.', () => '秋元图上的藩士宅邸。户主的姓名尚未释读或尚未对应。'],
  [/^「同居」と書き添えて、(「.+」)の名もあります。$/, (m) => `The map also names ${m[1].slice(1, -1).split('」「').join(', ')} as living in the same house.`, (m) => `图上还注有同住者${m[1].slice(1, -1).split('」「').join('、')}的名字。`],
  [/^建物は、(.+?)の間取です。$/, (m) => `The building follows a surviving floor plan (${planTitle(m[1], 'en')}).`, (m) => `建筑依据现存平面图（${planTitle(m[1], 'zh')}）。`],
  [/^この家の間取図は残っていないので、屋敷の広さが近い家の間取を当てています。$/, () => 'No floor plan of this house survives, so the plan of a house on a lot of similar size is used.', () => '这户没有平面图留存，因此采用地块大小相近的宅邸的平面。'],
  [/^敷地が狭いなどで、建物を置いていません。$/, () => 'No building is placed, for example because the lot is too narrow.', () => '因地块狭窄等原因，未布置建筑。'],
  [/^(.+?)の家です。(?:嘉永図に「(.+?)」の名があります。)?$/, (m) => `The house of the ${ROLES[m[1]]?.en || m[1]}.${m[2] ? ` The Kaei map gives the name ${m[2]}.` : ''}`, (m) => `${ROLES[m[1]]?.zh || m[1]}的家。${m[2] ? `嘉永图上写有“${m[2]}”的名字。` : ''}`],
  [/^嘉永図に名のある町家です。$/, () => 'A townhouse named on the Kaei map.', () => '嘉永图上写有名字的町家。'],
  [/^嘉永図に、名と間口が書いてある町家です。$/, () => 'A townhouse for which the Kaei map gives the name and frontage.', () => '嘉永图上写有名字和面宽的町家。'],
  [/^残っている間取図の形で建てました。置き場所は、この復元で決めました。$/, () => 'Built to the surviving floor plan. Its position was decided in this reconstruction.', () => '按现存平面图建造。位置由本复原判断。'],
  [/^残っている間取図の形で建てました。置き場所と向きは推定です(?:（確からしさ (\d+)%）)?。$/, (m) => `Built to the surviving floor plan. Its position and orientation are estimates${m[1] ? ` (confidence ${m[1]}%)` : ''}.`, (m) => `按现存平面图建造。位置和朝向为推定${m[1] ? `（可信度${m[1]}%）` : ''}。`],
  [/^建物は、(.+?)の間取です。(敷地の中の位置|置き場所)は推定です。$/, (m) => `The building follows a surviving floor plan (${planTitle(m[1], 'en')}). Its position${m[2] === '置き場所' ? '' : ' within the lot'} is an estimate.`, (m) => `建筑依据现存平面图（${planTitle(m[1], 'zh')}）。${m[2] === '置き場所' ? '位置' : '在地块内的位置'}为推定。`],
  [/^間取図は残っていません。秋元図にある名の数(?:（(\d+) 人）)?を軒の数にした、型の長屋です。敷地の中の位置は推定です。$/, (m) => `No floor plan survives. This is a standard row house with one unit for each name on the Akimoto map${m[1] ? ` (${m[1]})` : ''}. Its position within the lot is an estimate.`, (m) => `没有平面图留存。这是标准式样的长屋，户数与秋元图上的人名数${m[1] ? `（${m[1]}人）` : ''}一致。在地块内的位置为推定。`],
  [/^秋元図では、西から、(.+?)の名が並びます。$/, (m) => `On the Akimoto map the names run, from the west: ${list(m[1], 'en')}.`, (m) => `秋元图上自西起依次写有：${list(m[1], 'zh')}。`],
  [/^図面に、(.+?)の名があります。(?:(\d+) 軒は「明キ」（空き）です。)?$/, (m) => `The floor plan names ${list(m[1], 'en')}.${m[2] ? ` ${m[2]} ${m[2] === '1' ? 'unit is' : 'units are'} marked vacant.` : ''}`, (m) => `平面图上写有${list(m[1], 'zh')}的名字。${m[2] ? `有${m[2]}户标为空房。` : ''}`],
  [/^残っている間取図に描いてある(.+?)です。$/, (m, n) => `The ${n(m[1])} is drawn on a surviving floor plan.`, (m, n) => `现存平面图上所绘的${n(m[1])}。`],
  [/^(嘉永図|秋元図|絵図|絵図の道の中心線|市教育委員会の復元図)に描いてある(.+?)です。$/, (m, n) => `The ${n(m[2])} is drawn on ${MAPS[m[1]].en}.`, (m, n) => `${MAPS[m[1]].zh}上所绘的${n(m[2])}。`],
  [/^(嘉永図|秋元図|絵図|絵図の道の中心線|市教育委員会の復元図)をもとに置いた(.+?)です。$/, (m, n) => `The ${n(m[2])} is placed on the basis of ${MAPS[m[1]].en}.`, (m, n) => `依据${MAPS[m[1]].zh}布置的${n(m[2])}。`],
  [/^館林の資料をもとに置いた(.+?)です。$/, (m, n) => `The ${n(m[1])} is placed on the basis of Tatebayashi historical sources.`, (m, n) => `依据馆林的资料布置的${n(m[1])}。`],
  [/^置き場所を、この復元で決めた(.+?)です。$/, (m, n) => `The position of the ${n(m[1])} was decided in this reconstruction.`, (m, n) => `位置由本复原判断的${n(m[1])}。`],
  [/^場所を推しはかって置いた(.+?)です。$/, (m, n) => `The ${n(m[1])} is placed by estimation.`, (m, n) => `按推定位置布置的${n(m[1])}。`],
  [/^「(.+?)」の名は、『館林市史 特別編』によります。$/, (m, n, name, lang) => `The name "${name(m[1])}" follows ${CITY.en}.`, (m, n, name) => `“${name(m[1])}”之名依据${CITY.zh}。`],
  [/^絵図の道です。「(.+?)」と書いてあります。$/, (m) => `A road on the historical map, which notes "${m[1]}."`, (m) => `古地图上的道路，写有“${m[1]}”。`],
  [/^絵図から写した道です。$/, () => 'A road traced from the historical map.', () => '依据古地图描绘的道路。'],
  [/^場所は絵図から。水があったかどうかは、市史の見立てによる推定です。$/, () => 'The position is from the historical map. Whether it held water is an estimate based on the view in the city history.', () => '位置依据古地图。是否有水，是根据市史的看法推定的。'],
  [/^店先の色、暖簾や灯りは想像で補っています。この家の商売を示すものではありません。$/, () => 'The colors of the shopfront, the shop curtain and the lights are imagined. They do not indicate the trade of this house.', () => '店面的颜色、门帘和灯光为想象补绘，并不表示这家的营生。'],
  [/^正田家は米穀商・質屋でした（(.+?)）。俵の数や置き方、暖簾や灯りは想像で補っています。$/, (m) => `The Shoda family were rice merchants and pawnbrokers (${m[1]}). The number and arrangement of the rice bales, the shop curtain and the lights are imagined.`, (m) => `正田家经营粮食买卖，也开当铺（${m[1]}）。米袋的数量和摆放、门帘及灯光为想象补绘。`],
];
/** 町役人などの役（町家の札。設計図の house.role）。 */
/** 名の知られた人の屋敷の説明（model3d/planners/yukari.py の WHO）。日本語の文が、そのまま鍵。 */
const WHO_TEXT = {
  "『お国替絵巻』を描いた山田音羽子の家です。嘉永元年は、夫の喜太夫と音羽子（ともに 54 歳）、息子の権之進ときんの夫婦、その子どもたちと、音羽子の末の息子の十一郎が暮らしていました。「發」は、権之進ののちの名です。": pair("The house of Yamada Otowako, who painted the \"Okunigae Emaki\" (Picture Scroll of the Domain Transfer). In Kaei 1 (1848) her husband Kidayu and Otowako herself (both 54) lived here with their son Gonnoshin, his wife Kin and their children, and with Otowako’s youngest son Juichiro. \"Hatsu\" is the name Gonnoshin took later.", "绘制《御国替绘卷》的山田音羽子的家。嘉永元年（1848年），丈夫喜太夫和音羽子（均为54岁）与儿子权之进、儿媳金及其子女，以及音羽子的小儿子十一郎住在这里。“發”是权之进后来的名字。"),
  "藩医の長澤理玄（34 歳）の家です。のちに館林と山形で種痘を広めました。武芸と剣を好み、医者なのに、いつも朱鞘の長刀を差していたといいます。父の周玄も外科の医者で、妻のふさは琴と裁縫を教え、山田音羽子の琴の弟子でもありました。": pair("The house of the domain physician Nagasawa Rigen (34), who later spread vaccination in Tatebayashi and Yamagata. He loved martial arts and swords, and although a physician he always wore a long sword in a vermilion scabbard. His father Shugen was also a surgeon. His wife Fusa taught the koto and sewing, and was herself a koto pupil of Yamada Otowako.", "藩医长泽理玄（34岁）的家。他后来在馆林和山形推广种痘。据说他喜好武艺和刀剑，虽是医生，却总佩着朱鞘长刀。父亲周玄也是外科医生。妻子房教授筝和裁缝，也是山田音羽子的筝弟子。"),
  "山田音羽子の弟、岡谷瑳磨介（42 歳）の家です。嘉永元年 4 月に中老になり、のちに家老として藩の立て直しに当たりました。酒を断つために、毎日夕方になると、母にもらった握り飯を袂に入れ、子守をしながら裏の竹やぶを歩いたといいます。": pair("The house of Yamada Otowako’s younger brother, Okanoya Samanosuke (42). He became a senior official in the fourth month of Kaei 1 and later, as chief retainer, set about rebuilding the domain. To give up sake, it is said, every evening he put rice balls from his mother in his sleeve and walked the bamboo grove behind the house minding the children.", "山田音羽子的弟弟冈谷瑳磨介（42岁）的家。他于嘉永元年四月任中老，后来以家老身份主持藩政重振。据说他为了戒酒，每天傍晚把母亲给的饭团揣进袖中，一边照看孩子，一边在屋后的竹林里散步。"),
  "『名将言行録』を著した岡谷繁実の家です。はじめの名は鈕吾で、嘉永元年は 14 歳、前の年に家を継いだばかりでした。": pair("The house of Okanoya Shigezane, author of \"Meisho Genkoroku\" (Words and Deeds of Great Commanders). He was first called Chugo; in Kaei 1 he was 14 and had become head of the family only the year before.", "《名将言行录》作者冈谷繁实的家。他初名钮吾，嘉永元年时14岁，前一年刚继承家业。"),
  "国元の家老を務めた太陽寺典膳の家です。同じ家老の高山文左衛門とは、となりどうしでした。跡を継いだ内蔵介は、戊辰の年に藩の総隊長を務め、明治に秋田文雄と名を改めました。": pair("The house of Taiyoji Tenzen, a chief retainer in the home domain. His fellow chief retainer Takayama Bunzaemon lived next door. His successor Kuranosuke commanded the domain’s troops in the Boshin War and took the name Akita Fumio in the Meiji era.", "领国家老太阳寺典膳的家。同为家老的高山文左卫门就住在隔壁。继承家业的内藏介在戊辰年担任藩军总队长，明治时改名秋田文雄。"),
  "国元の家老を務めた高山文左衛門の家です。同じ家老の太陽寺典膳とは、となりどうしでした。のちに藩の洋学所になりました。": pair("The house of Takayama Bunzaemon, a chief retainer in the home domain. His fellow chief retainer Taiyoji Tenzen lived next door. It later became the domain’s school of Western studies.", "领国家老高山文左卫门的家。同为家老的太阳寺典膳就住在隔壁。此处后来成为藩的洋学所。"),
  "藩医の杉本随玄の家です。のちに、長澤理玄の始めた種痘に、強く反対した 1 人でした。": pair("The house of the domain physician Sugimoto Zuigen. He was later one of those who strongly opposed the smallpox vaccinations begun by Nagasawa Rigen.", "藩医杉本随玄的家。后来他是强烈反对长泽理玄推行种痘的人之一。"),
  "明治の初めに、岡谷瑳磨介の子の代が住んだ屋敷です。「兵八郎」は、瑳磨介の父と長男の名です。江戸期の岡谷家は、大名小路にありました。": pair("In the early Meiji years the next generation of Okanoya Samanosuke’s family lived here. \"Hyohachiro\" was the name of Samanosuke’s father and of his eldest son. In the Edo period the family’s house stood on Daimyo-koji.", "明治初年，冈谷瑳磨介的下一代曾居于此。“兵八郎”是瑳磨介的父亲和长子的名字。江户时期，冈谷家位于大名小路。"),
  "山田音羽子の弟、石川直幹（45 歳）の家です。和歌と和文の師で、鷺流の狂言は「玄人の技能に達し」、親族や友人に教えたといいます。「清」は、直幹の養子の名です。": pair("The house of Yamada Otowako’s younger brother, Ishikawa Naomoto (45). He taught waka poetry and classical prose, and in Sagi-school kyogen he was said to have \"attained the skill of a professional,\" teaching relatives and friends. \"Kiyoshi\" is the name of his adopted son.", "山田音羽子的弟弟石川直干（45岁）的家。他是和歌与和文的老师，鹭流狂言据说“达到了专业演员的水准”，并教授亲族和友人。“清”是直干养子的名字。"),
  "山田音羽子の妹、ゆうの嫁ぎ先です。「健太郎」は、ゆうの子の、はじめの名です。": pair("The family into which Yamada Otowako’s younger sister Yu married. \"Kentaro\" was the first name of Yu’s son.", "山田音羽子的妹妹优的婆家。“健太郎”是优的儿子最初的名字。"),
  "山田音羽子の息子（はじめの名は権平）が、養子に入った家です。": pair("The house into which a son of Yamada Otowako (first named Gonpei) was adopted.", "山田音羽子的儿子（最初名为权平）过继为养子的人家。"),
  "山田音羽子の息子の八郎左衛門が、養子に入った佃家です。": pair("The Tsukuda house, into which Yamada Otowako’s son Hachirozaemon was adopted.", "山田音羽子的儿子八郎左卫门过继为养子的佃家。"),
  "山田音羽子の息子、権之進の妻きんの実家です。": pair("The family home of Kin, the wife of Yamada Otowako’s son Gonnoshin.", "山田音羽子之子权之进的妻子金的娘家。"),
  "山田音羽子の夫、喜太夫の弟が継いだ家です。": pair("The house inherited by the younger brother of Kidayu, Yamada Otowako’s husband.", "由山田音羽子的丈夫喜太夫的弟弟继承的人家。"),
  "山田音羽子の琴の弟子、持田かねの家とみられます。": pair("Thought to be the home of Mochida Kane, a koto pupil of Yamada Otowako.", "据认为是山田音羽子的筝弟子持田兼的家。"),
  "明治 13 年に、群馬県の有志 8,980 人の総代の 1 人として国会の開設を願い出た、木呂子退蔵（嘉永元年は 22 歳）の一族の家とみられます。": pair("Thought to be the family of Kiroko Taizo (22 in Kaei 1), who in Meiji 13 (1880) petitioned for the opening of a national assembly as one of the representatives of 8,980 citizens of Gunma Prefecture.", "据认为是木吕子退藏（嘉永元年22岁）一族的家。他于明治13年（1880年）作为群马县8,980名有志之士的代表之一，请愿开设国会。"),
  "馬術にすぐれ、のちに藩校の馬術師範役になった根岸鉄次郎（嘉永元年は 21 歳）の家です。明治には、館林に第四十国立銀行を創りました。": pair("The house of Negishi Tetsujiro (21 in Kaei 1), an excellent horseman who later became the riding instructor of the domain school. In the Meiji era he founded the Fortieth National Bank in Tatebayashi.", "根岸铁次郎（嘉永元年21岁）的家。他擅长马术，后来成为藩校的马术教师。明治时期在馆林创办了第四十国立银行。"),
};

const ROLES = {
  町年寄: pair('town elder', '町年寄（街区管理职）'), 検断: pair('town inspector (kendan)', '町检断（管理街区政务与治安的官员）'), '検断格・町年寄': pair('town elder with the standing of a town inspector', '享检断待遇的町年寄'),
  '町年寄席・塚場町名主': pair('headman of Tsukaba-cho, ranked as a town elder', '塚场町名主（位列町年寄）'), '本陣・町年寄見習': pair('keeper of the honjin (official lodging inn) and apprentice town elder', '本阵（公用驿宿）主人兼见习町年寄'),
  台宿町と加法師の名主: pair('headman of Daishuku-cho and Kaboshi', '台宿町和加法师的名主'), '竪町・横町・連雀町の名主': pair('headman of Tatsu-machi, Yoko-machi and Renjaku-cho', '竖町、横町和连雀町的名主'),
  材木町と木挽町の名主: pair('headman of Zaimoku-cho and Kobiki-cho', '材木町和木挽町的名主'), '問屋・御用地名主': pair('post-station agent (toiya) and headman of the domain land', '批发商兼藩用地名主'),
  谷越町と鍛冶町の名主: pair('headman of Yagoe-cho and Kaji-cho', '谷越町和锻冶町的名主'), 片町と大工町の名主: pair('headman of Kata-machi and Daiku-cho', '片町和大工町的名主'),
};

/** 札の文を、いまの言語にする。決まった形でない文（作り手の覚え書き）は、日本語のまま返す。 */
export function localizeSentence(ja, lang = getLang()) {
  if (lang === 'ja' || !ja) return ja;
  if (WHO_TEXT[ja]) return WHO_TEXT[ja][lang];
  for (const [re, en, zh] of SENTENCES) {
    const m = String(ja).match(re);
    if (m) return (lang === 'en' ? en : zh)(m, (w) => word(NOUNS, w, lang), (w) => localizeHeadline(w, lang).title);
  }
  return ja;
}

export const localizeFactLabel = (ja, lang = getLang()) => (lang === 'ja' ? ja : word(FACT_LABELS, ja, lang));

/** 表の値（「3.6 m（2 間） × 3.6 m（2 間）」「瓦葺き」「1,240 m²（約 375 坪）」）。 */
export function localizeFactValue(ja, lang = getLang()) {
  if (lang === 'ja') return ja;
  const s = String(ja);
  if (VALUE_WORDS[s]) return VALUE_WORDS[s][lang];
  if (/^(千鳥破風|唐破風|切妻破風)(・|$)/.test(s)) return s.split('・').map((w) => word(VALUE_WORDS, w, lang)).join(lang === 'en' ? ', ' : '、');
  const en = lang === 'en';
  return s.replace(/（(\d+) 間(半)?）/g, (_, k, half) => (en ? ` (${k}${half ? '.5' : ''} ken)` : `（${k}间${half ? '半' : ''}）`))
    .replace(/（約 ([\d,]+) 坪）/g, (_, k) => (en ? ` (about ${k} tsubo)` : `（约${k}坪）`)).replace(/^約 (\d+) 坪$/, (_, k) => (en ? `About ${k} tsubo` : `约${k}坪`)).replace(/^(\d+) つ$/, '$1');
}

/** 町・通りの名（絵図の字のまま持っているので、「臺宿丁」のような書き方もある）。 */
export const localizePlace = (ja, lang = getLang()) => {
  if (lang === 'ja' || !ja) return ja;
  const h = localizeHeadline(ja, lang);
  return h.translated ? h.title : localizeHeadline(normName(ja), lang).title;
};

/** 札の 2 行め（「二重櫓・南郭」の形）。 */
export function localizeSub(ja, lang = getLang()) {
  if (lang === 'ja' || !ja) return ja;
  return String(ja).split('・').map((w) => SUB_WORDS[w]?.[lang] || localizePlace(w, lang)).join(' · ');
}

/** 札の題（種類の名しか無い物の、堀の水のありさま）。 */
export const localizeKindTitle = (ja, lang = getLang()) => (lang === 'ja' ? ja : SUB_WORDS[ja]?.[lang] || ja);

/** 名札の種類の名。 */
export const localizeKind = (kind, ja, lang = getLang()) => (lang === 'ja' ? ja : KIND_NAMES[kind]?.[lang] || ja);
/** 絵図の名（「絵図の字」の表の左）。 */
export const localizeMap = (ja, lang = getLang()) => (lang === 'ja' ? ja : { 嘉永図: pair('Kaei map', '嘉永图'), 秋元図: pair('Akimoto map', '秋元图'), 絵図: pair('Historical map', '古地图') }[ja]?.[lang] || ja);
/** 絵図の字の、読みの覚え（「読みの確からしさ 85%」「2 か所」「別の読み: …」）。 */
export function localizeReading(ja, lang = getLang()) {
  if (lang === 'ja') return ja;
  const en = lang === 'en';
  return ja.replace(/読みの確からしさ (\d+%)/, en ? 'confidence of reading $1' : '释读可信度$1').replace(/(\d+) か所/, en ? '$1 places' : '共$1处').replace(/別の読み: /, en ? 'other readings: ' : '其他释读：').replace(/。/g, en ? '; ' : '；');
}
