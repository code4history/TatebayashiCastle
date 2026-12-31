// 物の中身を、使う人に読める日本語にする（種類の名前・根拠・寸法・覚え書き）。three.js に頼らない。
//
// 設計図（objects.json・details.json）の文は、作り手どうしの覚え書きなので、そのままでは読めない語（根拠の記号・決まりの鍵・
// 注記の番号・絵図の画素・作業の番号）が混じる。plain() が、読める語に置き換え、置き換えられない文は落とす。
// 画面に出す文は、必ず plain() を通す（tests/viewer が、実際のデータの全部の物で、内輪の語が残らないことを確かめる）。
import { getLang, EV_CLASS_I18N, EV_GROUP_I18N, localizeType, localizedBasisSentence } from './i18n.js';

export const LAYER_NAMES = {
  terrain: '地面', water: '水（堀・沼）', roads: '道', castle: '城の建物と塀', town: '町と武家屋敷', annot: '注記',
};

/** 種類（設計図の type）→ 名前。完全一致が無ければ、"." で後ろを削りながら探す（作り手の探し方と同じ）。 */
const TYPE_NAMES = {
  terrain: '地面', ground: '地面', 'ground.block': '街区の地面', 'ground.plaza': '広い空き地',
  'ground.hatake': '畑', 'ground.saien': '菜園', 'ground.niwa': '庭', 'ground.kusa': '草地', 'ground.keidai': '境内', 'ground.ta': '田', 'ground.naegi': '苗木畑', 'tree.take': '竹', 'tree.yabu': 'やぶ',
  water: '堀・沼', rampart: '土居（土塁）', rampart_gap: '土居の切れ目',
  wall: '塀・石垣', 'wall.dobei': '土塀', 'wall.ishigaki': '石垣', 'wall.saku': '柵', 'wall.planting': '土居の植え込み', 'wall.unknown': '塀（種類は未定）',
  bridge: '橋', 'bridge.wooden': '木の橋', 'bridge.earthen': '土橋', 'bridge.abutment': '橋台（橋を受ける石積み）', 'bridge.unknown': '橋（種類は未定）',
  road: '道', road_surface: '道',
  gate: '門', 'gate.yaguramon': '櫓門', 'gate.yakuimon': '薬医門', 'gate.kabukimon': '冠木門・柵門', 'gate.munemon': '棟門', 'gate.kido': '木戸',
  'gate.torii': '鳥居', 'gate.nagayamon': '長屋門', 'gate.heijumon': '塀重門', 'gate.suimon': '水門', 'gate.karamon': '唐門', 'gate.unknown': '門（形は未定）',
  turret: '櫓', 'turret.niju': '二重櫓', 'turret.taiko': '太鼓櫓', 'turret.monomi': '物見の櫓', 'turret.unknown': '櫓（種類は未定）',
  building: '建物', 'building.dozo': '土蔵', 'building.bansho': '番所', 'building.bansho_plan': '番所', 'building.yakusho': '役所', 'building.koshikake': '腰掛（待つ所）',
  'building.shrine': '社', 'building.hokora': '小さな祠', 'building.shaden': '社殿', 'building.goten_plan': '御殿・役所（間取図から）', 'building.nagaya': '長屋', 'building.samurai_house': '武家の家',
  'building.komewatashi': '米渡場', 'building.itegoya': '射小屋', 'building.ensho_koya': '塩硝の調合場', 'building.bannin': '番人小屋', 'building.umaya': '馬屋', 'building.oumaya': '御厩', 'building.norimonobeya': '乗物部屋', 'building.yumimi': '弓見所', 'building.nagaya_ninomaru': '長屋',
  'building.generic': '建物', 'building.hinomi': '火の見', 'building.kosatsu': '高札場', 'building.unknown': '建物（種類は未定）',
  temple: '寺の建物', 'temple.zendoji': '寺の建物', 'temple.edo': '寺社の建物', 'temple.sando': '参道', 'temple.sekizo': '石造物', 'grave.bochi': '墓地', 'grave.sakakibara': '墓所', grave: '墓所',
  lot: '敷地', 'lot.machiya': '町家', 'lot.samurai': '武家屋敷', 'lot.temple': '寺社の敷地', 'lot.facility': '役所・施設の敷地', 'lot.field': '畑・田', 'lot.unknown': '敷地（使い方は未定）',
  'prop.well': '井戸', 'prop.ishidan': '石段', 'prop.pine': '松', 'prop.sugi': '杉', 'prop.azuchi': '弓の的場', 'prop.teppo_azuchi': '鉄炮の的の土手', 'prop.funatsuki': '舟着き', prop: '小さな物', 'tree.kodachi': '木立', tree: '木', label: '名札',
};

export function typeName(type) {
  let t = String(type || '');
  let ja = '物';
  for (;;) {
    if (TYPE_NAMES[t]) { ja = TYPE_NAMES[t]; break; }
    if (!t.includes('.')) break;
    t = t.slice(0, t.lastIndexOf('.'));
  }
  return localizeType(type, ja, getLang());
}

// ---- 根拠 ----

/** 根拠の文字列の先頭の語 → 階級の番号（model3d/evidence.py の _PREFIX と同じ）。 */
const PREFIX = {
  map: 1, 'map-note': 2, mapnote: 2, survey: 3, diorama: 3, source: 4, human: 5,
  rule: 6, 'rule?': 7, placeholder: 7, procedural: 8, modern: 9,
};

export function evidenceCode(ev) {
  if (!ev) return 0;
  return PREFIX[String(ev).split(':', 1)[0]] ?? 0;
}

/**
 * 階級の番号 → 画面に出す名前と、まとめ（3 段＋いまの測量）。色は、凡例（manifest.json の evidence_legend）のものを使う。
 * まとめは evidence_legend の group と同じ分け方。
 */
export const EV_CLASS = {
  0: { name: '根拠の記録なし', group: 'provisional' },
  1: { name: '絵図に描いてある', group: 'map' },
  2: { name: '絵図の書き込み', group: 'map' },
  3: { name: 'ジオラマ制作のときの調査図', group: 'sourced' },
  4: { name: '館林の文献・資料', group: 'sourced' },
  5: { name: 'この復元での判断', group: 'sourced' },
  6: { name: 'ほかの資料からの推定', group: 'sourced' },
  7: { name: '仮の値（資料なし）', group: 'provisional' },
  8: { name: '自動で作った形（資料なし）', group: 'provisional' },
  9: { name: 'いまの測量', group: 'modern' },
};
export const EV_GROUP = {
  map: { name: '絵図', long: '絵図から' },
  sourced: { name: '資料・推定', long: '文献などの資料と、そこからの推定' },
  provisional: { name: '仮', long: '資料が無く、仮に作ったもの' },
  modern: { name: 'いまの測量', long: 'いまの測量（標高など）' },
};

const MAPS = {
  kaei: '嘉永図（嘉永元年館林城下地図）', akimoto: '秋元図（館林城絵図・秋元時代）', centerline: '絵図の道の中心線',
  shishi_fig12: '市教育委員会の復元図（『館林市史 特別編 第 2 巻』図 1-2）', zendoji_garan: '昭和 31 年の測図（善導寺の伽藍）',
};
/** 根拠の鍵（source:<鍵>:p<頁>:<図>）→ 本の名前。 */
const BOOKS = {
  shishi_tokubetsu2: '『館林市史 特別編 第 2 巻 絵図と地図にみる館林』',
  shishi_no6: '『館林市史 特別編』「城下町と武家屋敷」',
  shishi_no4: '『館林市史 特別編』「館林城の沿革・遺構」',
  tatebayashi_jikki: '『館林実記』（弘化 4 年の写本）',
  shishi_jisha: '『館林市史 別巻 館林の寺社建築』',
  tatebayashi_chimei_sanpo: '川島維知『館林地名散歩』',
  tatebayashi_no_hanashi: '福田啓作『館林の話』',
  obiki_no_ato: '高橋坤二『尾曳之跡』',
  obiki_shinjashi: '福田啓作『尾曳稲荷神社誌』',
  okunigae_emaki: '佃与次郎『山田音羽子とお国替絵巻』',
  nagasawa_rigen: '遠山椿吉『長沢理玄』',
  tenno_and_aoume: '館林の三天王・青梅天満宮の整理ノート',
  obiki_inari: '尾曳稲荷の写真・銘・記録の整理ノート',
  jiin_meisaicho: '『上野国寺院明細帳』7（群馬県文化事業振興会、1997 年）',
  ishibotoke_book: '『館林・郷谷の石仏』（館林市教育委員会、1979 年）',
  sakichi: '石造物の公開データ Sakichi',
  meiseki_zushi: '『上野名蹟図誌』（銅版画。明治 34 年）',
};
const SOURCES = {
  'commons:zendoji_hondo_1923': '善導寺の本堂の写真（大正 12 年・1923）',
  'tatebayashi_kaiko:p108': '川島維知『館林懐古』108 頁・『館林市誌 歴史編』836 頁（孫引き）',
  'kadokawa_chimei:p265': '『角川日本地名大辞典 群馬県』265 頁（孫引き）',
  'tatebayashi.senganmon.area_m2': '明治 7 年の火事の報告（千貫渡櫓門 25 坪）',
  mitori_ezu: '『館林道見取絵図』（寛政のころの絵図）',
  shitei_bunkazai: '館林市「指定文化財一覧」',
};

/** 図の番号: photo1-28 → 写真 1-28・fig1-3-1 → 図 1-3-1・図1-2-16 → 図 1-2-16。藩士住宅図面の番号（4-13）は、図面の番号として書く。 */
function figName(s) {
  const t = String(s).replace(/^photo/, '写真 ').replace(/^fig/, '図 ').replace(/^(図|写真)(?=\d)/, '$1 ');
  return /^\d+-\d+[a-z]?$/.test(t) ? `藩士住宅図面 ${t}` : t;
}

/** "shishi_no6:p52:図1-2-16" → "『…』52 頁・図 1-2-16"。知らない本なら null。 */
function bookPage(rest) {
  const [book, page, ...fig] = rest.split(':');
  if (!BOOKS[book]) return null;
  const p = /^p[\d〜・\-–]+$/.test(page || '') ? `${page.slice(1).replace(/[-–]/g, '〜')} 頁` : page ? figName(page) : '';
  return [BOOKS[book] + p, ...fig.map(figName)].filter(Boolean).join('・');
}

/** 根拠の文字列 → 「何から決めたか」の短い文（かっこの中に、本の名前や図の名前）。 */
export function evidenceText(ev, rules) {
  const raw = String(ev || '');
  const code = evidenceCode(raw);
  const rest = raw.includes(':') ? raw.slice(raw.indexOf(':') + 1) : '';
  const rule = rules && rules[rest];
  if (code === 1) return MAPS[rest] || '絵図';
  if (code === 2) return `${(MAPS[rest] || '絵図').replace(/（.*$/, '')}の書き込み`;
  if (code === 3) return 'ジオラマ制作のときの調査図';
  if (code === 4) return bookPage(rest) || SOURCES[rest] || (rule && plain(rule.source)) || '館林の文献・資料';
  if (code === 5) return 'この復元で決めたこと';
  if (code === 6) return (rule && plain(rule.source)) || 'ほかの資料からの推定';
  if (code === 7) return '資料が無いので、仮の値';
  if (code === 8) return '資料が無いので、自動で作った形';
  if (code === 9) return rest === 'gsi_dem' ? '国土地理院の標高データ' : 'いまの測量・地図';
  return '根拠の記録なし';
}

/** 長い出典を、板の 1 行に入る長さにする（はじめの 1 文。長ければ、かっこ書きを外す）。全文は「くわしい記録」に出す。 */
export function shortText(text, max = 46) {
  let s = (sentences(String(text || ''))[0] || '').replace(/。$/, ''); // かっこの中の「。」では切らない
  if ([...s].length > max) s = s.replace(/（[^（）]*）/g, '');
  return [...s].length > max ? `${[...s].slice(0, max - 1).join('')}…` : s;
}

/** 1 つの根拠を、色・まとめ・言葉にする。color は [r, g, b]。 */
export function basisOf(ev, legend, rules) {
  const code = evidenceCode(ev);
  const cls = EV_CLASS[code];
  const lang = getLang();
  const groups = evidenceGroups(legend);
  const g = groups.find((x) => x.key === cls.group);
  const row = (legend || []).find((r) => r.code === code);
  const groupName = lang === 'ja' ? EV_GROUP[cls.group].name : (EV_GROUP_I18N[cls.group]?.[lang] || EV_GROUP[cls.group].name);
  const name = lang === 'ja' ? cls.name : (EV_CLASS_I18N[code]?.[lang] || cls.name);
  return { code, group: cls.group, groupName, name, text: evidenceText(ev, rules), color: (g || row || { color: [128, 128, 128] }).color };
}

/** 種類ごとの、「形・高さ」の言い方（木や橋に「屋根の形」と言わない）。 */
const WHAT = [
  [/^ground\.(hatake|ta|naegi)/, '区切り・畝・株の形は'], [/^road/, '道の幅は'], [/^water/, '水面の高さと深さは'], [/^(rampart|wall)/, '高さは'], [/^bridge/, '橋の高さと形は'], [/^(prop|tree|gate\.torii)/, '大きさと形は'],
  [/^(grave|temple\.sando)/, '高さと形は'], [/^/, '高さや屋根の形は'],
];

/** 「どこまでが資料か」を 1 文で言う（場所と、形・高さ）。 */
export function basisSentence(planEv, formEv, type = '') {
  const pc = evidenceCode(planEv);
  const p = EV_CLASS[pc].group;
  const fc = evidenceCode(formEv);
  const f = EV_CLASS[fc].group;
  const lang = getLang();
  if (lang !== 'ja') {
    const tr = localizedBasisSentence(p, formEv ? f : '', type, lang);
    if (tr) return tr;
  }
  const t = String(type);
  if (t === 'lot.field' || t === 'lot.unknown' || (t.startsWith('lot') && !formEv)) return p === 'map' ? '場所と形は、絵図から写しました。建物は置いていません。' : '建物は置いていません。';
  if (t === 'terrain') return '地面の高さは、いまの標高がもとです。堀と土居は、絵図から加えました。';
  if (p === 'map' && f === 'map' && !/zendoji_garan|shishi_fig12/.test(planEv)) return '場所も形も、絵図から写しました。';
  const map = String(planEv || '').split(':')[1];
  const place = pc === 5 ? '場所は、この復元で決めました' : map === 'zendoji_garan' ? '場所は昭和 31 年の測図から' : map === 'shishi_fig12' ? '場所は市教育委員会の復元図から'
    : { map: '場所は絵図から', sourced: '場所は資料から', provisional: '場所は推定です', modern: '場所はいまの測量から' }[p];
  const what = WHAT.find(([re]) => re.test(t))[1];
  const shape = f === 'provisional' ? `${what}、資料が無いので仮のものです`
    : fc === 6 ? `${what}、ほかの資料から推しはかりました`
      : fc === 5 ? `${what}、この復元で決めた値です`
        : f === 'modern' ? `${what}、いまの測量から` : `${what}、館林の資料から起こしました`;
  return `${place}。${shape}。`;
}

/** 前からの形（9 階級の名前と、くわしい行）。凡例の名前をそのまま返す。 */
export function describeEvidence(ev, legend, rules) {
  const code = evidenceCode(ev);
  const row = (legend || []).find((r) => r.code === code) || { name: '不明', color: [128, 128, 128] };
  return { code, className: row.name, color: row.color, raw: ev || '', detail: ev ? [evidenceText(ev, rules)] : [] };
}

/** まとめの色を借りる階級（そのまとめの中で、いちばん数の多そうな階級の色）。 */
const GROUP_COLOR_FROM = { map: 1, sourced: 6, provisional: 7, modern: 9 };

/**
 * 凡例（manifest.json の evidence_legend。各行に group・group_name）から、まとめの一覧を作る。
 * group の欄が無い版では、空の並びを返す（まとめの切り替えを出さない）。
 */
export function evidenceGroups(legend) {
  const out = [];
  for (const row of legend || []) {
    if (!row.group) continue;
    let g = out.find((x) => x.key === row.group);
    if (!g) {
      g = { key: row.group, name: row.group_name || row.group, color: row.color, codes: [] };
      out.push(g);
    }
    g.codes.push(row.code);
    if (GROUP_COLOR_FROM[row.group] === row.code) g.color = row.color;
  }
  // 凡例に出す順: 根拠の強い順（絵図 → 資料・決まり → 仮の値・手続き → いまの測量）
  const order = ['map', 'sourced', 'provisional', 'modern'];
  const rank = (k) => (order.indexOf(k) < 0 ? order.length : order.indexOf(k));
  out.sort((a, b) => rank(a.key) - rank(b.key));
  return out;
}

// ---- 覚え書きの文を、読める文にする ----

const FORMS = { yakuimon: '薬医門', sakumon: '柵門・冠木門', kabukimon: '冠木門', munemon: '棟門', yaguramon: '櫓門', unknown: '控えめな形' };

/** 残っていたら、その文を落とす語（内輪の記号・番号・作業の話）。 */
export const INSIDE = /[a-z]+[_.?][a-z]|[a-z]+_?[a-z]*:[a-z\d]|\b(?:map|source|rule|survey|modern|procedural|annot|params|evidence|true|false|null)\b|\b[a-z]{2,}-[a-z\d]|K-\d|ベクタ|担当|画素|注記|属性|設計図|手続き|人間の|GCP|TIN|[（(〔]?\bx \d|\d{3,}\s*[,，]\s*\d{3,}|\d{4}〜\d{4}/;

const RULES_OF_WORDS = [
  [/（受け取ったファイル名 ?shishi_no\d）/g, ''],
  [/『館林市史 特別編』(?:第一章「城下町と武家屋敷」)?（shishi_no6）/g, '『館林市史 特別編』「城下町と武家屋敷」'],
  [/『館林市史 特別編』〔shishi_no6〕/g, '『館林市史 特別編』「城下町と武家屋敷」'],
  [/『館林市史 特別編』〔shishi_no4〕/g, '『館林市史 特別編』「館林城の沿革・遺構」'],
  // 前に『館林市史 特別編』と書いてあれば「同」、無ければ本の名前から書く
  [/〔shishi_no6〕/g, (m, at, all) => `${all.slice(0, at).includes('『館林市史 特別編』') ? '同' : '『館林市史 特別編』'}「城下町と武家屋敷」`],
  [/〔shishi_no4〕/g, (m, at, all) => `${all.slice(0, at).includes('『館林市史 特別編』') ? '同' : '『館林市史 特別編』'}「館林城の沿革・遺構」`],
  [/（同 (?=\d+ 頁)/g, '（『館林市史 特別編』「館林城の沿革・遺構」'],
  [/(市史の)?加筆(図)?/g, '市史の加筆'],
  [/（K-\d+）/g, ''],
  [/（出どころ (?:source|map|map-note)[^（）]*?・確からしさ ([\d.]+)）/g, (m, c) => `（字の読みの確からしさ ${Math.round(c * 100)}%）`],
  [/。出どころ source:[^（）。]*/g, ''],
  [/（source:[^（）]*?(?:・確からしさ [\d.]+)?）/g, ''],
  [/（注記 [a-z][^（）]*?）/g, ''], [/注記 (?:ak|ka|fac)-[\w-]+(?: のうち)?[、。]?/g, ''],
  [/（屋敷割の属性 town_row）/g, ''],
  [/決まり [\w.?]+（(\w+)）の形にした/g, (m, k) => `仮に${FORMS[k] || '控えめな形'}の形にした`],
  [/大きさは決まりの値の控えめな形にした/g, '大きさは仮のもの'],
  [/（どちらの家かは手続きで選んだ）/g, '（どの家がどちらかは、仮に選んだ）'],
  [/（3D の側の決め）/g, '（この復元での決め）'], [/は 3D の側の決め/g, 'はこの復元での決め'],
  [/によれば、の形/g, 'の形'], [/で、別の案が 0 つある/g, ''], [/、別の案が (\d) つある/g, '、ほかの案が $1 つある'],
  [/によれば、/g, 'によれば'],
  [/注記の種類は/g, '絵の読み取りでは'], [/注記の種類が/g, '絵の読み取りでは'], [/注記の種類の確からしさ/g, '絵の読み取りの確からしさ'],
  // 絵図の画素の位置（「（2750〜2840,1445〜1470）」「（画素 x 1245〜1312・y 1492〜1548）」）
  [/[（(](?:原図の)?(?:画素)?[^（）()]{0,6}\d{3,}〜?\d*\s*[,，、・][^（）()頁]{0,8}\d{3,}[^（）()頁]*[）)]/g, ''],
  [/（[xy] \d{3,}[^（）]*?）/g, ''], [/ ?[(（]\d{3,4},\s?\d{3,4}[)）]/g, ''],
  [/（地理院|地理院地図（淡色・ズーム 17）/g, (m) => (m.startsWith('（') ? m : '地理院地図')],
  [/（[a-z_]+）/g, ''], // 残った記号だけのかっこ
  [/（moat\.scenario = [A-Z]）/g, ''],
  [/確からしさ (0\.\d+|1\.0|1)(?!\d)/g, (m, c) => `確からしさ ${Math.round(Number(c) * 100)}%`],
];

/**
 * 覚え書きの文から、内輪の語を外す。置き換えて読める語にし、それでも内輪の語が残る文（「。」で区切った 1 つ）は落とす。
 * @returns {string} 読める文（無ければ空文字）
 */
export function plain(text) {
  let s = String(text ?? '').trim();
  if (!s) return '';
  for (const [re, to] of RULES_OF_WORDS) s = s.replace(re, to);
  s = s.replace(/ {2,}/g, '');
  return sentences(s).filter((x) => !INSIDE.test(x) && !/^[\s、・。）]*$/.test(x) && !/^同上[。）]*$/.test(x) && balanced(x)).map((x) => x.replace(/^[、・\s]+/, '').replace(/（\s*[、・。]?\s*）/g, '').trim())
    .map((x) => (/[。」）]$/.test(x) ? x : `${x}。`)).join('');
}

/** 「。」で文に分ける（かっこの中の「。」では分けない）。 */
function sentences(s) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if ('（(「『〔'.includes(c)) depth++;
    else if ('）)」』〕'.includes(c)) depth = Math.max(0, depth - 1);
    cur += c;
    if (c === '。' && depth === 0) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/** かっこが閉じているか（途中で切れた文を出さない）。 */
function balanced(s) {
  const n = (re) => (s.match(re) || []).length;
  return n(/（/g) === n(/）/g) && n(/「/g) === n(/」/g) && n(/『/g) === n(/』/g);
}

// ---- 寸法と中身 ----

const KEN = 1.818;
const r1 = (v) => Math.round(v * 10) / 10;
const m1 = (v) => `${r1(v)} m`;
/** 間を添える（半間まで。1 間より短い・合いが悪いときは添えない）。 */
function withKen(v) {
  const k = Math.round((v / KEN) * 2) / 2;
  return k >= 1.5 && Math.abs(k * KEN - v) < 0.12 * KEN ? `${m1(v)}（${Math.floor(k)} 間${k % 1 ? '半' : ''}）` : m1(v);
}
const ROOFS = { irimoya: '入母屋', yosemune: '寄棟', kirizuma: '切妻', hogyo: '宝形', yosemune_kaya: '茅葺の寄棟' };
const ROOF_MATERIALS = {
  roof_tile: '瓦葺き', roof_board: '板葺き', roof_thatch: '茅葺き', roof_shingle: 'こけら葺き', roof_hiwada: '桧皮葺き',
};
const HAFU = { chidori: '千鳥破風', kara: '唐破風', kirizuma: '切妻破風' };
const hafuText = (v) => {
  const list = typeof v === 'string' ? [v] : [...new Set(Object.values(v || {}))];
  return list.map((k) => HAFU[k]).filter(Boolean).join('・') || null;
};
const tsubo = (m2) => `${Math.round(m2).toLocaleString('ja-JP')} m²（約 ${Math.round(m2 / 3.306).toLocaleString('ja-JP')} 坪）`;

/** 値の名前と書き方。種類（type の頭）ごとの並びは FACTS。 */
const VALUES = {
  plan_m: ['平面の大きさ', (v) => (Array.isArray(v) ? `${withKen(v[0])} × ${withKen(v[1])}` : null)],
  passage_m: ['通路の幅', withKen], width_m: ['幅', withKen], length_m: ['長さ', withKen],
  base_height_m: ['石垣の台の高さ', (v) => (v > 0.3 ? m1(v) : null)],
  yagura_len_m: ['上の櫓の長さ', withKen], yagura_depth_m: ['上の櫓の奥行', withKen],
  post_height_m: ['柱の高さ', m1], kabuki_height_m: ['横木（冠木）の高さ', m1],
  wall_height_m: ['壁の高さ', m1], wall_height_1_m: ['1 階の壁の高さ', m1], wall_height_2_m: ['2 階の壁の高さ', m1],
  body_height_m: ['塔の高さ', m1], base_w_m: ['裾の幅', withKen], height_m: ['高さ', m1], thick_m: ['厚さ', m1], top_width_m: ['頂の幅', m1],
  windows_front: ['正面の窓', (v) => (v ? `${v} つ` : null)],
  roof: ['屋根の形', (v) => ROOFS[v] || null], roof_material: ['屋根の葺き方', (v) => ROOF_MATERIALS[v] || null],
  hafu: ['破風', hafuText], shachi: ['棟の鯱', (v) => (v ? 'あり' : null)], camber_m: ['橋の反り', m1], depth_m: ['深さ', m1],
};
const FACTS = {
  'gate.yaguramon': ['passage_m', 'base_height_m', 'yagura_len_m', 'yagura_depth_m', 'wall_height_m', 'windows_front', 'roof', 'shachi'],
  gate: ['width_m', 'post_height_m', 'kabuki_height_m', 'height_m'],
  'turret.taiko': ['base_w_m', 'body_height_m', 'roof'],
  turret: ['plan_m', 'wall_height_1_m', 'wall_height_2_m', 'body_height_m', 'roof', 'hafu', 'shachi'],
  building: ['plan_m', 'wall_height_m', 'roof', 'roof_material'],
  temple: ['plan_m', 'roof_material'],
  bridge: ['length_m', 'width_m', 'camber_m'],
  wall: ['height_m', 'thick_m'],
};
/** 種類で呼び名を変える値。 */
const LABEL_OF = { 'gate|width_m': '門の間口', 'bridge|width_m': '橋の幅', 'gate.torii|height_m': '鳥居の高さ' };

function factsOf(type) {
  let t = type;
  for (;;) {
    if (FACTS[t]) return [t, FACTS[t]];
    if (!t.includes('.')) return [t, []];
    t = t.slice(0, t.lastIndexOf('.'));
  }
}

/** 敷地の主な建物（設計図の items から）。 */
function mainBuilding(items) {
  return (items || []).find((i) => ['plan_house', 'shop', 'shoda', 'machiya'].includes(i.part)) || (items || []).find((i) => i.part === 'catalog' && /^building/.test(i.type || '')) || null;
}

/** 種類 → 文の中での呼び名（絵図で分かるのは「建物」「門」までで、蔵か番所かは、ほかの資料による）。 */
const NOUNS = [
  [/^gate\.torii/, '鳥居'], [/^gate/, '門'], [/^turret/, '櫓'], [/^building\.(shrine|shaden)/, '社'], [/^building\.hinomi/, '火の見'], [/^bridge\.abutment/, '橋台'],
  [/^wall\.ishigaki/, '石垣'], [/^wall\.saku/, '柵'], [/^wall\.planting/, '植え込み'], [/^wall/, '塀'], [/^grave/, '墓所'], [/^temple\.sando/, '参道'],
  [/^prop\.well/, '井戸'], [/^prop\.pine/, '松'], [/^prop\.sugi/, '杉'], [/^rampart/, '土居'], [/^(building|temple)/, '建物'], [/^/, '物'],
];
/** 善導寺の伽藍（絵図ではなく、昭和 31 年の測図から置いた物）の説明。 */
const GARAN = (noun) => `昭和 31 年の測図の位置と大きさで置いた${noun}です。幕末も同じ姿だったかは分かりません。`;
/** 堀の水の状態（params.moat.state。区間ごとに、市史の見立てなどから決めたもの）→ 言葉。 */
const SEEN = '『館林市史 特別編』の著者の見立てによります。';
const WET = '場所は絵図から。水があったかどうかは、市史の見立てによる推定です。';
const MOATS = {
  dry: { kind: '空堀（水の無い堀）', dry: true, lead: `絵図は水色に塗っていますが、水の無い堀とみて作りました。${SEEN}`, sentence: WET },
  damp: { kind: '底に浅い水のある堀', lead: `絵図は水色に塗っていますが、底に浅い水がたまるだけの堀とみて作りました。${SEEN}`, sentence: WET },
  held: { kind: '水堀', lead: '絵図に描いてある堀です。' },
  stream: { kind: '細い流れ', lead: '絵図に描いてある細い流れです。' },
};

/** 街区の地面の色分け（嘉永図・秋元図の塗り）→ 言葉。 */
const BLOCKS = { block_town: '町家の街区', block_jisha: '寺社の土地', block_goyochi: '御用地（藩の土地）', block_plain: '武家屋敷などの街区' };
const FORM_TEXT = { '平屋': '平屋', '平屋（低い 2 階）': '低い 2 階のある平屋', '2 階建て': '2 階建て' };

/**
 * 物の説明を作る（画面の「選んだ物」の板に出す中身）。
 * @param {object} o objects.json の行
 * @param {object|null} detail details.json の、その物の行（まだ読んでいなければ null）
 * @param {{legend: Array, rules: object|null}} env
 * @returns {{title: string, sub: string, sentence: string, basis: Array, lead: string[], facts: Array, record: Array<[string, string]>}}
 */
export function explain(o, detail, env) {
  const p = (detail && detail.params) || {};
  const v = p.values || {};
  const evv = p.ev_values || {};
  const ev = o.ev || {};
  const B = (e) => basisOf(e, env.legend, env.rules);
  const type = String(o.type || '');
  const moat = type === 'water' && p.moat && !(o.name && p.moat.state === 'stream') ? MOATS[p.moat.state] || null : null; // 「清水」のような名のある池は、流れと呼ばない
  const kind = moat ? moat.kind : typeName(type);
  const facts = [];
  const lead = [];
  const record = [];
  const fact = (label, value, e) => {
    if (value === null || value === undefined || value === '') return;
    facts.push({ label, value: String(value), basis: e ? B(e) : null });
  };
  const say = (text) => {
    const t = plain(text);
    if (t && !lead.some((x) => x.includes(t))) lead.push(t);
  };
  const [head, keys] = factsOf(type);
  for (const k of keys) {
    const raw = v[k] ?? p[k];
    if (raw === null || raw === undefined || (k === 'plan_m' && p.house_plan) || (k === 'plan_m' && type === 'building.goten_plan')) continue;
    const [label, show] = VALUES[k];
    const name = LABEL_OF[`${type}|${k}`] || LABEL_OF[`${head}|${k}`] || label;
    fact(name, show(raw), evv[k] || ev[k] || (k.endsWith('_1_m') || k.endsWith('_2_m') ? ev[k] : null) || o.ev_form);
  }

  const fac = p.facility || null;
  // はじめの説明は、どの物でも、ふつうの文で。作り手の覚え書き（断片の文）は「くわしい記録」に入れる
  if (type.startsWith('lot')) lot();
  else if (type === 'building.goten_plan') goten();
  else if (/^building\.(nagaya|samurai_house|bansho_plan)$/.test(type)) house();
  else if (type === 'road') road();
  else if (type === 'rampart') {
    fact('高さ', m1(p.height_m), ev.height_m || o.ev_form);
    fact('頂の幅', p.top_width_m ? m1(p.top_width_m) : null, o.ev_form);
    lead.push(p.class === 'inner' ? '城内の土居です。' : '城下町を囲む総構え・外郭の土居です。');
  } else if (type === 'water') {
    const from = /shishi_fig12/.test(o.ev_plan) ? '市教育委員会の復元図にある' : '絵図に描いてある';
    lead.push(/zendoji_garan/.test(o.ev_plan) ? GARAN('池') : moat ? moat.lead : `${from}${o.name ? '水面' : '堀か水路'}です。`);
    fact('水の深さ', p.depth_m && !(moat && moat.dry) ? m1(p.depth_m) : null, ev.depth_m || o.ev_form);
  } else if (type === 'ground.block') lead.push(/^ground-block:shiro-/.test(o.id) ? '城の中の地面です。' : `絵図の${BLOCKS[p.class] || '街区'}です。`);
  else if (/^(ground\.(hatake|ta|naegi)|tree\.(take|yabu))$/.test(type)) lead.push(o.name ? `絵図に「${o.name}」と書いてある所です。${/^ground/.test(type) ? '何が植えてあったかは、書いてありません。' : ''}` : '絵図に、あぜで区切った田の絵がある所です。');
  else if (type === 'ground.plaza') { if (!/c-shiro-/.test(o.id)) lead.push('絵図の、道より広い空き地です。'); }
  else if (type === 'ground.niwa') { if (!/:shiro-/.test(o.id)) lead.push('家のまわりの、掃いて土の出ている庭です。'); }
  else if (type === 'ground.keidai') lead.push(`${p.of}の境内の地面です。`);
  else if (type === 'ground.saien') lead.push('屋敷の菜園です。館林の藩士は、どの家も屋敷の内に菜園を持ち、雇いの「日傭取」に野菜を作らせていたと、藩士の回想にあります。');
  else if (type === 'terrain') lead.push('いまの標高をもとに、堀と土居を加えて作った地面です。');
  else if (type === 'bridge.abutment' && !o.name) lead.push('橋の端を受ける石積みです。形は、橋・門・岸の位置から作りました。');
  else if (type === 'building.hokora') lead.push('言い伝えの場所に置いた、小さな祠です。絵図には描いてありません。');
  else if (type === 'building.kosatsu') lead.push('絵図の、枠を脚で立てた形の印を、高札場とみました。');
  else if (type.startsWith('bridge') && type !== 'bridge.abutment') lead.push('絵図に描いてある橋です。');
  else placed();

  // くわしい記録（閉じておく）
  const add = (label, text) => {
    const t = plain(text);
    if (t && !lead.some((x) => x.includes(t)) && !record.some((r) => r[1] === t)) record.push([label, t]);
  };
  if (p.drawn_as) add('絵図の絵', p.drawn_as);
  if (p.label_read) record.push(['絵図の字', `「${p.label_read}」${typeof p.label_confidence === 'number' ? `（読みの確からしさ ${Math.round(p.label_confidence * 100)}%）` : ''}`]);
  add('種類の決め方', strip(p.type_reason) || (fac && fac.note));
  if (p.place_reason) add('置き場所の決め方', p.place_reason);
  if (p.k1848 && p.k1848.note) add('嘉永元年の普請願出図', p.k1848.note);
  if (o.note) add('覚え', o.note);

  const title = o.name || kind;
  const where = (fac && fac.kuruwa) || p.facility_name || (p.town && p.town.text) || p.street_style || (/^..?口$|^加法師口$/.test(o.name || '') ? '城下町の口' : o.layer === 'castle' ? '城' : null);
  return {
    title, sub: [title === kind ? null : kind, where].filter(Boolean).join('・'),
    sentence: moat && moat.sentence ? moat.sentence : basisSentence(o.ev_plan, o.ev_form, type),
    basis: [{ label: '場所', ...B(o.ev_plan) }, ...(o.ev_form ? [{ label: '形・高さ', ...B(o.ev_form) }] : [])],
    lead, facts, record,
  };

  // （ここから下は、種類ごとの書き方）
  /** 種類の決め方の文の、「字の読み…に合う」のような、決まりきった頭を外す。 */
  function strip(text) {
    return String(text || '').replace(/^(?:字の読み|施設の名前)「[^」]*」(?:（[^（）]*）)?(?:が「[^」]*」に合う)?。?/, '');
  }

  function lot() {
    if (p.edo) { // 江戸期の住人（rules/edo_residents.json。古い順）
      const [first, ...later] = p.edo.names;
      lead.push(`江戸期には、${first}${later.length ? `、のちに${later.join('・')}` : ''}が住んでいました。`);
      record.push(['江戸期の住人の出どころ', evidenceText(p.edo.ev, env.rules)]);
    }
    if (type === 'lot.samurai') samurai();
    else if (type === 'lot.machiya') machiya();
    else if (type === 'lot.temple') {
      lead.push(p.drawn && p.drawn.length ? '絵図に、社や門の絵があります。' : '絵図にあるのは、寺社の名と敷地だけです。本堂や門の姿は、仮に置いたものです。');
    } else if (type === 'lot.facility') {
      if (p.who) say(p.who); // もとは名の知られた人の家（洋学所）
      if (p.empty_reason) lead.push('絵図に名があります。建物の形の手がかりが無いので、建物は置いていません。');
    } else if (type === 'lot.field') lead.push('絵図に、畑か田と書いてある所です。');
    else if (type === 'lot.unknown') lead.push('絵図の字が読めないなどで、使い方を決められない敷地です。');
    if (p.town && p.town.text && type !== 'lot.temple') fact('通り・町', p.town.text, null);
    fact('間口', p.frontage_m ? withKen(p.frontage_m) : null, o.ev_plan);
    fact('奥行', p.depth_m ? withKen(p.depth_m) : null, o.ev_plan);
    fact('敷地の広さ', p.area_m2 ? tsubo(p.area_m2) : null, o.ev_plan);
    const b = mainBuilding(p.items);
    if (b && b.values && type !== 'lot.temple') {
      const w = b.values;
      if (w.width_m && w.depth_m) fact('主屋の大きさ', `${withKen(w.width_m)} × ${withKen(w.depth_m)}`, ev.plan_shape || ev.depth_m || o.ev_form);
      fact('主屋の屋根', ROOF_MATERIALS[w.roof_material] || null, ev.roof || o.ev_form);
    }
    if (p.kind_reason) {
      const t = plain(p.kind_reason);
      if (t && !/^(中の字|人名)/.test(t)) record.push(['この敷地の見分け方', t]);
    }
  }

  function samurai() {
    const people = (p.resident && p.resident.people) || [];
    const names = (...roles) => people.filter((x) => roles.includes(x.role)).map((x) => x.name);
    const own = names('head', 'shared');
    const row = names('row');
    const guests = names('lodger');
    const others = names('other');
    const hp = p.house_plan || {};
    const said = (list) => list.map((x) => `「${x}」`).join('');
    if (row.length) lead.push(`秋元図に、${row.length} 人の名が並べて書いてある区画です。西から、${row.join('・')}。`);
    else if (own.length > 1) lead.push(`秋元図に、${said(own)}と、${own.length} 人の名が並べて書いてある屋敷です。`);
    else if (own.length) lead.push(`秋元図に${said(own)}と書いてある屋敷です。`);
    else lead.push('秋元図の家中屋敷（藩士の屋敷）です。主の名は、読めていないか、まだ結べていません。');
    if (p.who) say(p.who); // 名の知られた人の家（model3d/planners/yukari.py）
    if (guests.length) lead.push(`「同居」と書き添えて、${said(guests)}の名もあります。`);
    if (hp.matched) lead.push(`建物は、${hp.plan_title || '藩士住宅図面'}の間取です。`);
    else if (hp.plan) lead.push('この家の間取図は残っていないので、屋敷の広さが近い家の間取を当てています。');
    else if (p.empty_reason) lead.push('敷地が狭いなどで、建物を置いていません。');
    if (others.length) record.push(['同じ敷地にあるほかの名', others.join('・')]);
  }

  function machiya() {
    const h = p.house || null;
    if (h) {
      lead.push(h.role ? `${h.role}の家です。${h.resident ? `嘉永図に「${h.read_on_map || h.resident}」の名があります。` : ''}` : '嘉永図に名のある町家です。');
      if (h.note) say(h.note);
    } else if (p.storefront?.scope !== 'vicinity') lead.push('嘉永図に、名と間口が書いてある町家です。');
    if (p.house_plan && p.house_plan.plan_title) say(`建物は、${p.house_plan.plan_title}の間取です`);
    if (p.empty_reason) lead.push('敷地が狭いなどで、建物を置いていません。');
    else if (p.form) fact('建て方', FORM_TEXT[p.form] || plain(p.form).replace(/。$/, ''), ev.stories || o.ev_form);
    if (p.why_roof && plain(p.why_roof)) record.push(['屋根の葺き方の決め方', plain(p.why_roof)]);
  }

  function goten() {
    fact('建物の広さ', p.area_tsubo ? `約 ${Math.round(p.area_tsubo)} 坪` : null, ev.plan_shape || o.ev_form);
    const sure = typeof p.place_confidence === 'number' ? `（確からしさ ${Math.round(p.place_confidence * 100)}%）` : '';
    lead.push(`残っている間取図の形で建てました。${evidenceCode(o.ev_plan) === 5 ? '置き場所は、この復元で決めました。' : `置き場所と向きは推定です${sure}。`}`);
  }

  /** 間取図のある家・長屋・番所と、間取図の無い長屋。 */
  function house() {
    const hp = p.house_plan || {};
    const names = (p.residents || []).map((n) => String(n).replace(/（.*$/, ''));
    const lived = names.filter((n) => !/^明キ/.test(n));
    fact('建物の広さ', p.area_tsubo ? `約 ${Math.round(p.area_tsubo)} 坪` : null, ev.plan_shape || o.ev_form);
    fact('軒の数', type === 'building.nagaya' ? `${p.units || names.length || ''}` || null : null, ev.plan_shape || o.ev_form);
    if (hp.matched) lead.push(`建物は、${hp.plan_title || '藩士住宅図面'}の間取です。${type === 'building.nagaya' ? '敷地の中の位置' : '置き場所'}は推定です。`);
    else lead.push(`間取図は残っていません。秋元図にある名の数${p.units ? `（${p.units} 人）` : ''}を軒の数にした、型の長屋です。敷地の中の位置は推定です。`);
    const dwell = (p.people || []).map((x) => x.name);
    if (dwell.length) lead.push(`秋元図では、西から、${dwell.join('・')}の名が並びます。`);
    if (lived.length) lead.push(`図面に、${lived.join('・')}の名があります。${names.length > lived.length ? `${names.length - lived.length} 軒は「明キ」（空き）です。` : ''}`);
  }

  /** 城の建物・門・塀・寺・井戸・木: 何をもとに置いたか。施設の名が絵図の字でなければ、名の出どころも。 */
  function placed() {
    const code = evidenceCode(o.ev_plan);
    const rest = String(o.ev_plan || '').split(':')[1] || '';
    const noun = NOUNS.find(([re]) => re.test(type))[1];
    if (rest === 'zendoji_garan') lead.push(GARAN(noun));
    else if (fac && /:fig1-2-[12]$/.test(fac.evidence || '')) lead.push(`残っている間取図に描いてある${noun}です。`);
    else if (code === 1 || code === 2) lead.push(`${(MAPS[rest] || '絵図').replace(/（.*$/, '')}${p.drawn_as ? 'に描いてある' : 'をもとに置いた'}${noun}です。`);
    else if (code === 3 || code === 4) lead.push(`館林の資料をもとに置いた${noun}です。`);
    else if (code === 5) lead.push(`置き場所を、この復元で決めた${noun}です。`);
    else lead.push(`場所を推しはかって置いた${noun}です。`);
    // 城の施設の名は、秋元図に字の無いものが多い。市史の本文と、市史が図に書き足した字から取った
    const named = fac && o.name && !p.label_read && (type.startsWith('gate.y') || (/^(building|turret)/.test(type) && !/p21/.test(fac.evidence))) && /^source:shishi_no6/.test(fac.evidence || '');
    // 名の出どころが市史と別のもの（いまの呼び名など）は、施設の注記の name_from に、続きの文を書いてある
    if (fac && fac.name_from && o.name) lead.push(`「${o.name.replace(/（.*$/, '')}」の名は、${fac.name_from}`);
    else if (named) lead.push(`「${o.name.replace(/（.*$/, '')}」の名は、『館林市史 特別編』によります。`);
  }

  function road() {
    lead.push(p.width_note ? `絵図の道です。「${p.width_note}」と書いてあります。` : '絵図から写した道です。');
    fact('道の幅', p.width_m ? withKen(p.width_m) : null, ev.width_m || o.ev_form);
  }
}

export function formatValue(v) {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** 文字と場所（0.5 m の升）から作る鍵。絵図の字（labels.json）と、その覚え書き（label_notes.json）を結ぶ。 */
export function noteKey(text, x, y) {
  return `${text}|${Math.round(x * 2)}|${Math.round(y * 2)}`;
}

/** 三角形の数を、短く書く（1.2 万・345）。 */
export function formatCount(n) {
  if (n >= 10000) return `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)} 万`;
  return String(Math.round(n));
}
