// 名札の整理（計算だけ。three.js に頼らない）。
// labels.json は、物の名前と、2 枚の絵図から読んだ字を、1 件ずつ並べたもの。そのまま出すと、同じ名が 2 つ 3 つ並び、
// 種類の名（家中屋敷・長屋）が画面を埋める。ここで、次のように整理する。
//   1. 近くにある同じ名を 1 つにまとめる。「丁」と「町」・「會」と「会」のような書き方の違いも、同じ名とみる。
//      まとめた字は捨てずに readings に全部残し、たたいたときの説明に並べる（史料の読みの違いを消さない）。
//   2. 名札ごとに、種類（KINDS）・大事さ（rank）・出しはじめる距離（far）を決める。遠くでは郭・門・町・寺社だけ、
//      近くへ寄ると蔵や番所、もっと寄ると家中屋敷・長屋が出る。
//   3. 絵図の字と、同じ名の物（門・寺の敷地など）を結ぶ。名札をたたくと、物の説明が出る。
// 画面に置く・重なりを避けるのは labels.js。
import { noteKey } from './describe.js';

/** 名札の切り替え（画面の「名札」の欄に出す順）。 */
export const LABEL_GROUPS = [
  { key: 'castle', name: '城（郭・門・櫓・御殿・蔵）' },
  { key: 'place', name: '町と通りの名' },
  { key: 'temple', name: '寺社' },
  { key: 'public', name: '役所・町の施設・主な家' },
  { key: 'house', name: '武家屋敷・長屋（近くに寄ると出る）' },
  { key: 'edo', name: '人の名・江戸期' },
  { key: 'meiji', name: '人の名・明治初め' },
  { key: 'dimension', name: '寸法の書き込み（堀幅・道幅など）' },
  { key: 'other', name: 'そのほかの字（畑・宗派など）' },
  { key: 'unread', name: '読めていない字' },
];
/** はじめは出さないもの。 */
export const GROUPS_OFF = ['dimension', 'edo', 'meiji', 'other', 'unread'];

/**
 * 種類ごとの、切り替えの組・大事さ・出しはじめる距離（カメラからの m）・見た目。
 * 距離は、画面の中で名札どうしが混み合わないように決めた（遠くの全景では郭・口・町・城沼だけ）。
 * これとは別に、近くを見ているときは、地平線のあたりの遠い名を出さない（labels.js の viewDist）。大事なもの（rank が MAJOR 以上。名札の major）は、少し遠くまで出す。
 */
const MAJOR = 82;
export const KINDS = {
  water: { group: 'castle', rank: 95, far: 9000, look: 'water', name: '堀・沼' },
  pond: { group: 'castle', rank: 52, far: 520, look: 'water', name: '池・流れ' },
  kuruwa: { group: 'castle', rank: 97, far: 6500, look: 'area', name: '郭（城の区画）' },
  mouth: { group: 'castle', rank: 90, far: 6500, look: 'poi', name: '城下町の口' },
  maingate: { group: 'castle', rank: 93, far: 6500, look: 'poi', name: '門' },
  goten: { group: 'castle', rank: 88, far: 1500, look: 'poi', name: '御殿' },
  turret: { group: 'castle', rank: 84, far: 1100, look: 'poi', name: '櫓' },
  gate: { group: 'castle', rank: 82, far: 800, look: 'poi', name: '門' },
  bridge: { group: 'castle', rank: 58, far: 420, look: 'poi', name: '橋' },
  castle: { group: 'castle', rank: 45, far: 360, look: 'small', name: '城の建物' },
  town: { group: 'place', rank: 91, far: 6500, look: 'town', name: '町の名' },
  street: { group: 'place', rank: 80, far: 1500, look: 'street', name: '通りの名' },
  temple: { group: 'temple', rank: 70, far: 900, look: 'poi', name: '寺社' },
  maintemple: { group: 'temple', rank: 87, far: 4500, look: 'poi', name: '寺社' },
  temple_part: { group: 'temple', rank: 56, far: 300, look: 'small', name: '寺の建物' },
  landmark: { group: 'public', rank: 86, far: 1100, look: 'poi', name: '町の施設・主な家' },
  public: { group: 'public', rank: 62, far: 700, look: 'poi', name: '役所・施設' },
  officer: { group: 'public', rank: 40, far: 320, look: 'small', name: '町役人の家' },
  minor: { group: 'public', rank: 26, far: 240, look: 'small', name: '小さな施設' },
  tiny: { group: 'public', rank: 18, far: 130, look: 'small', name: '小さな施設' },
  nagaya: { group: 'house', rank: 22, far: 230, look: 'small', name: '長屋' },
  samurai: { group: 'house', rank: 10, far: 150, look: 'small', name: '武家の屋敷' },
  machiya: { group: 'house', rank: 9, far: 150, look: 'small', name: '町家' },
  person: { group: 'meiji', rank: 30, far: 260, look: 'small', name: '人の名' }, // 組は、江戸期（edo）と明治初め（meiji）に分かれる（addPersons）
  dimension: { group: 'dimension', rank: 24, far: 420, look: 'dim', name: '寸法の書き込み' },
  other: { group: 'other', rank: 20, far: 420, look: 'small', name: '絵図の字' },
  unread: { group: 'unread', rank: 5, far: 300, look: 'small', name: '読めていない字' },
};

/** 城下町の 5 つの口（嘉永図・秋元図の字）。 */
const MOUTHS = new Set(['江戸口', '佐野口', '太田口', '小泉口', '加法師口']);
/** 遠くからも出す、大事な門・寺・家。 */
const MAIN_GATES = /^(千貫門|大手門|追手門)/;
const MAIN_TEMPLES = new Set(['善導寺']);
/** 高札場・本陣など、町の目印になる所。 */
const LANDMARKS = new Set(['本陣', '高札場', '新御殿', '会所', '学問所', '牢屋敷']);

/** 書き方の違い（異体字・「丁」と「町」・片仮名）をそろえた、同じ名かどうかを比べるための形。画面には出さない。 */
export function normName(text) {
  const s = String(text || '').replace(/（[^）]*）/g, '').replace(/\s+/g, '');
  return modern(s).replace(/イン$/, '院').replace(/^アタゴ/, '愛宕').replace(/^イナリ/, '稲荷').replace(/^ヤクシ/, '薬師').replace(/^八マン/, '八幡')
    .replace(/(.)丁$/, '$1町');
}
const VARIANTS = { 會: '会', 臺: '台', 應: '応', 覺: '覚', 寶: '宝', 鋪: '敷', 廣: '広', 澤: '沢', 權: '権', 學: '学', 圓: '円', 眞: '真', 濱: '浜', 藏: '蔵', 將: '将', 聲: '声' };

/** 読めない字（□）を、どの字とも合うとみて比べる。読めた字が 1 つも合わないなら、違う名。 */
export function maybeSame(a, b) {
  const x = [...a];
  const y = [...b];
  if (x.length !== y.length) return false;
  let known = 0;
  for (let i = 0; i < x.length; i++) {
    if (x[i] === '□' || y[i] === '□') continue;
    if (x[i] !== y[i]) return false;
    known++;
  }
  return known > 0;
}

const squares = (s) => [...String(s)].filter((c) => c === '□').length;
/** 半分より多くが読めない字か、確からしさがごく低い字。名札としては役に立たないので、「読めていない字」に入れる。 */
export function unreadable(text, confidence) {
  const n = [...String(text)].length;
  return squares(text) * 2 > n || (squares(text) > 0 && typeof confidence === 'number' && confidence < 0.4);
}

/** 物（objects.json の行）の種類。名札に向かない物は null。 */
export function kindOfObject(o) {
  const t = String(o.type || '');
  const name = String(o.name || '');
  const key = normName(name);
  if (t.startsWith('wall') || t.startsWith('rampart')) return null; // 塀・柵・土居の名（岸の柵 など）は、たたいたときだけ
  if (MOUTHS.has(key)) return 'mouth';
  if (LANDMARKS.has(key)) return 'landmark';
  if (t === 'water') return /^\S+(寺|院)\s/.test(name) ? 'temple_part' : key === '城沼' ? 'water' : 'pond'; // 「善導寺 池」は、寺の中の物
  if (t.startsWith('gate')) {
    if (MAIN_GATES.test(name)) return 'maingate';
    return name === '大門' || t === 'gate.torii' ? 'minor' : 'gate';
  }
  if (t === 'turret.monomi') return 'castle';
  if (t.startsWith('turret')) return 'turret';
  if (t === 'bridge.abutment') return 'tiny';
  if (t.startsWith('bridge')) return 'bridge';
  if (t.startsWith('building.goten') || /御殿/.test(name)) return 'goten';
  if (t.startsWith('grave')) return 'landmark';
  if (/^\S+(寺|院)\s/.test(name) || t.startsWith('temple.')) return 'temple_part';
  if (t === 'lot.temple') return MAIN_TEMPLES.has(key) ? 'maintemple' : 'temple';
  if (t === 'lot.samurai' && /部屋$/.test(name)) return 'public'; // 人の名が並ぶ区画に、区画の名がある所（中間部屋）
  if (t === 'lot.samurai' || t === 'building.samurai_house') return 'samurai';
  if (/^(番所|木戸守)/.test(name)) return 'minor';
  if (t === 'building.nagaya') return 'nagaya';
  if (t === 'lot.machiya') {
    if (/(寺|院|庵)$/.test(key)) return 'temple'; // 嘉永図に名のある院（多門院）の敷地。寺の名札にして、絵図の字とまとめる
    if (/大店|正田/.test(name)) return 'landmark';
    return /の家$/.test(name) ? 'officer' : 'machiya';
  }
  if (t === 'building.shrine' || t === 'building.shaden' || t === 'building.hokora') return 'temple';
  if (t === 'building.koshikake') return 'tiny';
  if (t === 'building.hinomi' || t === 'building.kosatsu') return 'landmark';
  if (t.startsWith('lot.facility') || t.startsWith('road') || t.startsWith('ground')) return 'public';
  if (t.startsWith('lot')) return 'minor';
  if (t === 'building.yakusho' || /役所|学校|稽古所|書院/.test(name)) return 'public';
  if (t.startsWith('prop')) return 'tiny';
  return o.layer === 'castle' ? 'castle' : 'public';
}

/** 絵図から読んだ字の種類（labels.json の category と字から）。 */
export function kindOfText(row) {
  const text = String(row.text);
  const key = normName(text);
  if (row.category === 'dimension') return 'dimension';
  if (unreadable(text, row.confidence)) return 'unread';
  if (row.category === 'person') return 'person';
  if (row.category === 'other') return 'other';
  if (row.category === 'enclosure') return 'kuruwa';
  if (row.category === 'town_name') return /迠|迄|給田地/.test(text) ? 'minor' : 'town';
  if (row.category === 'road_name') return /大門$/.test(text) ? 'minor' : 'street';
  if (row.category === 'temple_shrine') return MAIN_TEMPLES.has(key) ? 'maintemple' : 'temple';
  if (row.category === 'facility') {
    if (MOUTHS.has(key)) return 'mouth';
    if (LANDMARKS.has(key)) return 'landmark';
    if (/門$/.test(key)) return MAIN_GATES.test(text) ? 'maingate' : 'gate';
    if (/櫓$/.test(key)) return 'turret';
    if (/橋$/.test(key)) return 'bridge';
    if (/^(井|橋台)$/.test(key)) return 'tiny';
    if (/^(番所|水門)$/.test(key) || /木戸守/.test(key)) return 'minor';
    return 'public';
  }
  return 'other';
}

/** 同じ名を 1 つにまとめる距離（m）。通りに沿って長い町は、離れた所にもう 1 度出てよいので、短めにする。 */
const MERGE_M = {
  water: 900, pond: 60, kuruwa: 160, mouth: 90, maingate: 90, goten: 90, turret: 45, gate: 70, bridge: 50, castle: 25, town: 90, street: 70,
  temple: 110, maintemple: 200, temple_part: 40, landmark: 90, public: 60, officer: 20, minor: 30, tiny: 30, nagaya: 0, samurai: 0, machiya: 0,
  person: 0, dimension: 0, other: 0, unread: 0,
};
/** 種類が違っても、同じ所の同じ名とみてよい組（例: 絵図の字「馬場」と、物の「馬場」）。 */
const FAMILY = {
  mouth: 'gate', maingate: 'gate', gate: 'gate', temple: 'temple', maintemple: 'temple', landmark: 'public', public: 'public', minor: 'public', tiny: 'public',
  officer: 'public', castle: 'public', goten: 'public', turret: 'turret', bridge: 'bridge', town: 'town', street: 'street', kuruwa: 'kuruwa', water: 'water',
};
/** 寺社の名札になる種類（敷地・社殿）。 */
const SHRINES = new Set(['temple', 'maintemple', 'temple_part']);
/** 社の名の、終わりの「社」「神社」「宮」などを外した形（「金毘羅」と「金毘羅社」・「愛宕社」と「愛宕神社」を、同じ社とみる）。 */
const shrineStem = (key) => String(key).replace(/(神社|両社|権現|社|宮)$/, '');
/** 寺の名（寺・院・庵・坊で終わる）。絵図の短い字（天王・八幡・愛宕）とは違い、同じ名の物にだけ結ぶ。 */
const templeName = (key) => /(寺|院|庵|坊)$/.test(key);
/**
 * 名のはじめの語（「長良神社 本殿（代官町）」の「長良神社」）の、社の名としての形の候補。寺の名なら空（寺と、その本堂・山門は、joinParts が扱う）。
 * 「山神社」は「山神＋社」とも「山＋神社」とも切れるので、終わりの外し方を全部試した形を並べる（「山神」と「山神社」・「長良社」と「長良神社」が合う）。
 */
const shrineHeads = (text) => {
  const head = normName(String(text).replace(/（[^）]*）/g, '').trim().split(/\s+/)[0] || '');
  if (!head || templeName(head)) return [];
  const out = new Set([head]);
  for (const tail of ['神社', '両社', '権現', '社', '宮']) if (head.endsWith(tail)) out.add(head.slice(0, -tail.length));
  return [...out].filter((s) => s.length >= 2);
};
/** 絵図の字と物を結ぶ距離（m）。寺の字は、広い境内の中のどこかに書いてある。 */
const LINK_M = { temple: 130, maintemple: 220, gate: 60, mouth: 90, maingate: 60, turret: 45 };

/**
 * 名札を整理する。
 * @param {Array} rows labels.json
 * @param {Array} objects objects.json
 * @param {Array|null} notes label_notes.json（絵図の字の、別の読み・覚え・画素）
 * @returns {Array} 名札の並び。1 件は
 *   {text 出す字, full 正式な名, x, y, z, kind, group, rank, major 大事な名か, far, near, look, key 同じ名の印, n, object, readings[], names? 人の名の全部}
 *   readings は、まとめた字の全部: {id, text, map, confidence, alt, px, note, category, x, y, n}
 */
export function arrangeLabels(rows, objects, notes = null) {
  const byN = new Map((objects || []).map((o) => [o.n, o]));
  const noteAt = new Map();
  for (const n of notes || []) noteAt.set(noteKey(n.text, n.x, n.y), n);
  const entries = [];
  for (const r of rows || []) {
    if (!r || !r.text || !Array.isArray(r.xyz)) continue;
    const [x, y, z = 0] = r.xyz;
    const object = r.n ? byN.get(r.n) || null : null;
    const src = r.source || {};
    const note = object ? null : noteAt.get(noteKey(r.text, x, y)) || null;
    // 位置合わせの範囲（GCP の凸包）の外で読んだ字は、場所が当てにならないので出さない
    const hull = src.in_gcp_hull ?? (note ? note.in_gcp_hull : undefined);
    if (hull === false) continue;
    const kind = object ? kindOfObject({ ...object, name: r.text }) : kindOfText(r);
    if (!kind) continue;
    const alt = r.alt && r.alt.length ? r.alt : (note && note.alt) || [];
    entries.push({
      text: String(r.text), key: normName(r.text), heads: shrineHeads(r.text), altKeys: alt.map(normName), x, y, z, kind, object,
      reading: object ? null : {
        id: r.id || null, text: String(r.text), map: src.map || (note && note.map) || null, confidence: r.confidence ?? null,
        alt, px: src.px || (note && note.px) || null,
        note: (note && note.note) || null, category: r.category, x, y,
      },
    });
  }
  linkObjects(entries, objects || []);

  // 同じ名をまとめる（union-find）
  const parent = entries.map((_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const able = entries.map((e, i) => i).filter((i) => MERGE_M[entries[i].kind] || entries[i].kind === 'unread');
  for (let p = 0; p < able.length; p++) {
    const a = entries[able[p]];
    for (let q = p + 1; q < able.length; q++) {
      const b = entries[able[q]];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d <= 240 && sameName(a, b, d)) parent[find(able[q])] = find(able[p]);
    }
  }
  const groups = new Map();
  entries.forEach((e, i) => {
    const g = find(i);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(e);
  });
  const items = [];
  for (const list of groups.values()) items.push(makeItem(list));
  uniteTowns(items);
  addPersons(items);
  dropCombined(items);
  attachSects(items);
  joinParts(items);
  for (const it of items) it.major = it.rank >= MAJOR;
  return items;
}

/** 2 つの字が、同じ所の同じ名か。d は、2 つの間の距離（m）。 */
function sameName(a, b, d) {
  const own = (e) => e.object || e.linked;
  if (own(a) && own(a) === own(b)) return true; // 同じ物に結べた字どうし・物の名札と、その物に結べた字
  const fa = FAMILY[a.kind];
  const reach = Math.max(MERGE_M[a.kind] || 0, MERGE_M[b.kind] || 0);
  const family = !!fa && fa === FAMILY[b.kind];
  // 物どうしは、同じ名の敷地が分かれているときだけ。社の敷地と、その中の同じ名の社殿（外加法師の天王）も、1 つにする
  const shrines = SHRINES.has(a.kind) && SHRINES.has(b.kind);
  // 敷地「金毘羅」と、その中の社殿「金毘羅社」・敷地「長良社」と「長良神社 本殿」（はじめの語が、終わりの「社」「神社」「宮」だけ違う名）
  if (shrines && a.key !== b.key && d <= 60 && a.heads.some((h) => b.heads.includes(h))) return true;
  if (a.object && b.object) {
    if (a.object.main_of === b.object.id || b.object.main_of === a.object.id) return true; // 敷地と、その主の建物（牢屋敷と牢屋・木戸守長屋の敷地と棟）
    return a.key === b.key && (family || shrines) && d <= Math.min(reach, 60);
  }
  if (a.key === b.key) return family && d <= reach;
  // 読めない字（□）の混じる読みは、すぐそばの、読めた字と合う名に寄せる
  if (squares(a.key) || squares(b.key)) {
    const [bad, good] = squares(a.key) ? [a, b] : [b, a];
    if (squares(good.key) || d > 45 || good.kind === 'person' || good.kind === 'other') return false;
    return maybeSame(bad.key, good.key) || (!!bad.reading && bad.altKeys.includes(good.key));
  }
  // 絵図の短い字と長い字が、別々の物に結べたとき（字「イナリ」は敷地・字「夜明稲荷」は社殿）も、同じ社
  if (shrines && own(a) && own(b) && d <= 40) {
    const [s, l] = a.key.length < b.key.length ? [a.key, b.key] : [b.key, a.key];
    if (s.length >= 2 && l.length > s.length && l.endsWith(s) && !templeName(s)) return true;
  }
  if (!family || own(a) && own(b)) return false;
  // 片方の「別の読み」が、もう片方の読みと同じ（自福院 ⇔ 地福院）
  if (d <= 45 && (a.altKeys.includes(b.key) || b.altKeys.includes(a.key))) return true;
  const [s, l] = a.key.length < b.key.length ? [a.key, b.key] : [b.key, a.key];
  // 「紺屋丁」と「本紺屋町」・「イナリ」と「夜明稲荷」のように、片方がもう片方の後ろ
  if (fa === 'town' && s.length >= 3 && l.endsWith(s) && d <= 70) return true;
  if (fa === 'temple' && s.length >= 2 && l.length > s.length && l.endsWith(s) && d <= 40) return true;
  if (d > 40) return false;
  // 「木戸守」と「木戸守屋敷」のように、片方がもう片方の頭（3 字以上）
  if (s.length >= 3 && l.length > s.length && l.startsWith(s)) return true;
  // 1 字だけ違う読み（大導寺 ⇔ 大道寺）。寺社と町だけ
  return (fa === 'town' || fa === 'temple') && s.length >= 3 && s.length === l.length && [...s].filter((c, i) => c !== [...l][i]).length === 1;
}

/** 絵図の字を、そばにある同じ名の物に結ぶ（名札の無い物も相手にする。s5 は、近くに同じ字があると物の名札を出さない）。 */
function linkObjects(entries, objects) {
  const named = [];
  for (const o of objects) {
    if (!o.name || !Array.isArray(o.anchor)) continue;
    const kind = kindOfObject(o);
    // 家中屋敷・町家・長屋は相手にしない（町家の扱いでも、寺の名の敷地は相手にする）
    if (!kind || (/^(lot\.(samurai|machiya)|building\.(nagaya|samurai_house))$/.test(o.type) && kind !== 'temple')) continue;
    // かっこの中も、名の 1 つ（「内下馬門（不明門）」「学問所（造士書院。武術学校稽古所）」）
    const more = [...String(o.name).matchAll(/（([^）]*)）/g)].flatMap((m) => m[1].split(/[。・、]/)).map(normName).filter((k) => k.length >= 2);
    // 名を空白で分けた語（「愛宕神社 本殿」の「愛宕神社」・「自性院 薬師堂」の「薬師堂」）。絵図の短い字は、どの語とも比べる
    const words = String(o.name).replace(/（[^）]*）/g, '').trim().split(/\s+/).map(normName).filter(Boolean);
    named.push({ o, kind, key: normName(o.name), more, words, family: FAMILY[kind] || kind });
  }
  const bridges = objects.filter((o) => /^bridge\.(wooden|earthen)/.test(o.type) && Array.isArray(o.anchor));
  for (const e of entries) {
    const fam = FAMILY[e.kind];
    if (e.object || !fam) continue;
    const reach = LINK_M[e.kind] || 60;
    let best = null;
    for (const t of named) {
      const d = Math.hypot(t.o.anchor[0] - e.x, t.o.anchor[1] - e.y);
      if (d > reach || (best && d >= best.d)) continue;
      if (t.family !== fam && t.family !== 'public' && fam !== 'public') continue;
      // 寺社の字は、かっこの中の名には結ばない（「谷越町の天王（円蔵院）」のかっこは別名ではなく、在る場所。字「円蔵院」は寺の敷地に結ぶ）
      const same = t.key === e.key || e.altKeys.includes(t.key) || (fam !== 'temple' && t.more.includes(e.key))
        || (e.kind === 'public' && d <= 45 && t.more.some((k) => partOf(e.key, k))) // 「武術学校稽古所」の字は、絵図では離れて書いてある
        || (e.kind === 'mouth' && t.kind === 'gate' && d <= 45 && t.key === e.key.replace(/口$/, '門')); // 秋元図の「加法師口」は、加法師門の所
      if (same) best = { d, o: t.o };
    }
    if (!best && fam === 'temple' && e.key.length >= 2 && !templeName(e.key)) {
      // 絵図は社や堂の名を短く書く（字は「天王」「八マン」「アタゴ」「ヤクシ」・物は「外伴木の天王」「稲荷・八幡両社」「愛宕神社 本殿」「自性院 薬師堂」）。
      // 同じ名の物が無いときだけ、その字を含む名の社・堂に結ぶ
      for (const t of named) {
        const d = Math.hypot(t.o.anchor[0] - e.x, t.o.anchor[1] - e.y);
        if (d > 60 || (best && d >= best.d) || !SHRINES.has(t.kind) || !t.words.some((w) => w.includes(e.key))) continue;
        best = { d, o: t.o };
      }
    }
    if (!best && e.kind === 'bridge') {
      // 橋の字は、橋から離れた所に書いてある。いちばん近い橋に寄せる
      for (const o of bridges) {
        const d = Math.hypot(o.anchor[0] - e.x, o.anchor[1] - e.y);
        if (d <= 100 && (!best || d < best.d)) best = { d, o };
      }
    }
    if (best) e.linked = best.o;
  }
}

/** s の字が、この順で全部 whole の中にあるか（2 字以上）。 */
function partOf(s, whole) {
  if (s.length < 2) return false;
  let i = 0;
  for (const c of whole) if (c === s[i]) i++;
  return i === s.length;
}

/** まとめた字の中から、出す字と場所を選ぶ。 */
function makeItem(list) {
  const withObject = list.filter((e) => e.object);
  // 敷地と、その中の社殿をまとめたとき（金毘羅と金毘羅社）は、社殿の名と場所で出す
  const solidFirst = (objs) => objs.find((o) => !/^lot\./.test(o.type)) || objs[0] || null;
  const object = solidFirst(withObject.map((e) => e.object)) || solidFirst(list.filter((e) => e.linked).map((e) => e.linked));
  const lot = object && object.main_of ? list.find((e) => e.object && e.object.id === object.main_of) : null; // 主の建物に立てる名札は、敷地の名で出す
  // 城の中の字は秋元図、町の字は嘉永図を先に見る（城下町は嘉永図・城内は秋元図から、という決めと同じ）
  const inTown = ['town', 'temple', 'maintemple', 'minor', 'landmark', 'officer', 'mouth'].includes(list[0].kind);
  const score = (e) => (e.reading ? (squares(e.key) ? 0 : 2) + (e.reading.confidence ?? 0.5) + ((e.reading.map === 'kaei') === inTown && (e.reading.confidence ?? 1) >= 0.6 ? 1 : 0) : 5);
  const main = [...list].sort((a, b) => score(b) - score(a) || a.x - b.x || a.y - b.y)[0];
  let kind = main.kind;
  for (const e of list) if (KINDS[e.kind].rank > KINDS[kind].rank && e.kind !== 'unread' && !squares(e.key)) kind = e.kind;
  if (object) kind = kindOfObject(lot ? lot.object : object) || kind; // 物に結べたら、物の種類（秋元図の「加法師口」の字は、加法師門の名札になる）
  // 絵図に字のある社・敷地のある社は、社殿に名札を立てても、寺社の名として遠くから出す（寺の中の建物の扱いにしない）
  if (kind === 'temple_part' && list.some((e) => e.kind === 'temple' || e.kind === 'maintemple')) kind = 'temple';
  const spec = KINDS[kind];
  // 形のある物（門・櫓・建物・敷地の主屋）があれば、その場所に立てる。無ければ、字の書いてある所
  const solid = object && !/^(road|ground|water|rampart)/.test(object.type);
  const text = lot ? lot.object.name : object && object.name && !(main.key.length > normName(object.name).length && main.key.endsWith(normName(object.name))) ? object.name : main.text;
  const readings = sortReadings(list.filter((e) => e.reading).map((e) => e.reading));
  const conf = main.reading ? main.reading.confidence : null;
  return {
    text: `${shortName(text)}${typeof conf === 'number' && conf < 0.6 && !withObject.length ? '（？）' : ''}`,
    full: text,
    x: solid ? object.anchor[0] : main.x, y: solid ? object.anchor[1] : main.y, z: Math.max(...list.map((e) => e.z)),
    kind, group: spec.group, rank: spec.rank + (text === '本城' ? 2 : 0), far: spec.far, near: 0, look: spec.look,
    key: `${FAMILY[kind] || kind}|${main.key}`, unsure: typeof conf === 'number' && conf < 0.6,
    n: object ? object.n : 0, object, readings, category: main.reading ? main.reading.category : 'name',
  };
}

/**
 * 名札に出す名: 旧字は、いまの字にする（臺宿町 → 台宿町）。長いものは、かっこ書きを外す（たたいたときに出す）。
 * 「本城」には、いまの呼び名を添える。もとの字は readings に残り、説明に出る。
 */
function shortName(text) {
  if (text === '本城') return '本城（本丸）';
  const s = modern(text);
  return [...s].length > 6 ? s.replace(/（[^）]*）/g, '') : s;
}

/** 旧字・異体字を、いまの字にする。 */
export const modern = (text) => String(text).replace(/[會臺應覺寶鋪廣澤權學圓眞濱藏將聲]/g, (c) => VARIANTS[c]);

/**
 * 長い通りの町は、同じ町の字が離れて 2 つ 3 つある（木挽町と木挽丁、塚場町 2 つと塚場丁 1 つ）。場所はそのまま残し、
 * 出す字を 1 つにそろえ（嘉永図の字を先に）、どれをたたいても、その町の字の全部が説明に出るようにする。画面に並んで出すかは labels.js が決める。
 */
function uniteTowns(items) {
  const byKey = new Map();
  for (const it of items) {
    if (it.kind !== 'town' && it.kind !== 'street') continue;
    if (!byKey.has(it.key)) byKey.set(it.key, []);
    byKey.get(it.key).push(it);
  }
  for (const list of byKey.values()) {
    if (list.length < 2) continue;
    const near = (a) => list.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 420);
    const next = list.map((a) => {
      const all = near(a).flatMap((b) => b.readings);
      const best = [...all].sort((p, q) => (q.map === 'kaei') - (p.map === 'kaei') || (q.confidence ?? 0) - (p.confidence ?? 0))[0];
      return { text: best ? best.text : a.text, readings: sortReadings([...new Set(all)]) };
    });
    list.forEach((a, i) => {
      a.text = shortName(next[i].text);
      a.full = next[i].text;
      a.readings = next[i].readings;
    });
  }
}

const sortReadings = (list) => list.sort((a, b) => (a.map === b.map ? 0 : a.map === 'kaei' ? -1 : 1) || (b.confidence ?? 0) - (a.confidence ?? 0));

/**
 * 人の名の名札（はじめは出さない）。だれをどの物の札に出すかは、objects.json の people で決まっている（model3d/residents.py）。
 * - 敷地: 主の名を、その屋敷の名札として 1 つ出す。1 つの枠に 2 人の名が並んでいれば、2 人の名を「・」でつないで出す。「同居」の人は、札の中と、名前で探すときだけ
 * - 長屋: 軒の上に、住む人の名を 1 人ずつ出す
 * 絵図の字の名札は、people の label（字の id）で結んで、その物の名札にまとめる。町家の主は id が無いので、同じ名の、いちばん近い字をまとめる。
 *
 * 切り替えの組は 2 つ:
 * - edo（江戸期）: 武家の屋敷は、記録に残る江戸期の住人（role が edo。古い順なので、名札には、嘉永元年にいちばん近い、はじめの人を出す）。町家は、嘉永図の字
 * - meiji（明治初め）: 秋元図の字（武家の屋敷・長屋）
 * 両方を出しているとき、同じ屋敷の 2 つの名は、江戸期を上にして 2 段に積む（pair。置き方は labels.js）。
 */
function addPersons(items) {
  const letters = items.filter((it) => it.kind === 'person');
  const byId = new Map(letters.filter((it) => it.readings[0] && it.readings[0].id).map((it) => [it.readings[0].id, it]));
  const used = new Set();
  const letterOf = (who, at) => {
    const far = (p) => Math.hypot(p.x - at.x, p.y - at.y);
    const key = `person|${normName(who.name)}`;
    const hit = who.label ? byId.get(who.label) : letters.filter((p) => !used.has(p) && p.key === key && far(p) < 90).sort((a, b) => far(a) - far(b))[0];
    if (!hit) return [];
    used.add(hit);
    return hit.readings;
  };
  const spec = KINDS.person;
  const add = [];
  for (const it of items) {
    const people = (it.object && it.object.people) || [];
    if (!people.length || it.kind === 'person') continue;
    const group = it.object.type === 'lot.machiya' ? 'edo' : 'meiji';
    const label = (text, names, more) => {
      const made = {
        ...it, text, full: text, kind: 'person', group, rank: spec.rank + (it.kind === 'officer' ? 12 : 0), far: Math.max(spec.far, it.far),
        look: 'small', key: `person|${normName(text)}`, readings: [], category: 'person', unsure: false, names, ...more,
      };
      add.push(made);
      return made;
    };
    const past = people.filter((x) => x.role === 'edo').map((x) => x.name);
    const before = past.length ? label(past[0], past, { group: 'edo' }) : null;
    for (const w of people.filter((x) => x.role === 'unit')) label(w.name, [w.name], { x: w.xy[0], y: w.xy[1], readings: [...letterOf(w, it)] });
    const own = people.filter((x) => x.role === 'head' || x.role === 'shared');
    const guests = people.filter((x) => x.role === 'lodger');
    if (!own.length) {
      if (before && it.kind !== 'samurai') before.pair = it; // 洋学所・新御殿のように、施設の名札のある所は、その上に積む
      continue;
    }
    const now = label(own.map((w) => w.name).join('・'), [...own, ...guests].map((w) => w.name), { readings: [...own, ...guests].flatMap((w) => letterOf(w, it)) });
    if (before && before.key !== now.key) before.pair = now; // 同じ名なら、1 つだけ出る（labels.js が、同じ名を近くに 2 つ出さない）
  }
  const rest = items.filter((it) => !used.has(it));
  for (const it of rest) if (it.kind === 'person') it.group = it.readings[0]?.map === 'kaei' ? 'edo' : 'meiji'; // どの物にも結べていない字
  items.length = 0;
  items.push(...rest, ...add);
}

/** 「善導寺 本堂」のように、別の名札の一部の建物は、近くで「本堂」とだけ出す。そのあいだ、もとの名は引っ込める。 */
function joinParts(items) {
  const parts = items.filter((it) => it.kind === 'temple_part' && /\s/.test(it.full));
  for (const p of parts) {
    const [head, ...rest] = p.full.split(/\s+/);
    const whole = items.find((it) => it !== p && normName(it.full) === normName(head) && Math.hypot(it.x - p.x, it.y - p.y) < 260);
    if (!whole) continue;
    p.text = rest.join(' ');
    p.whole = whole.full;
    if (/本堂/.test(p.text)) {
      whole.x = p.x;
      whole.y = p.y;
      whole.mainPart = p.n;
      p.rank = whole.rank; // 本堂は、その寺の名の代わり
      whole.near = 170; // 近くでは、寺の名の代わりに「本堂」を出す。本堂の名札の無い寺（鐘楼だけの応声寺）は、近くでも寺の名を出す
    }
  }
  // 大手門（追手）は、外の門と内の門の 2 つでできている。遠くでは 1 つの名、近くでは 2 つの門の名を出す
  const ote = items.filter((it) => it.object && /^追手の(内|外)の門/.test(it.full));
  if (ote.length === 2) {
    const [inner, outer] = /内/.test(ote[0].full) ? ote : [ote[1], ote[0]];
    const spec = KINDS.maingate;
    for (const it of ote) {
      it.text = it === inner ? '内の門' : '外の門';
      it.whole = '大手門';
      it.far = 260;
    }
    items.push({
      ...inner, text: '大手門', full: '大手門（追手）', x: (inner.x + outer.x) / 2, y: (inner.y + outer.y) / 2, kind: 'maingate',
      rank: spec.rank, far: spec.far, near: 170, look: spec.look, key: 'gate|大手門', whole: undefined, readings: [],
    });
  }
}

/**
 * 2 つの名を「・」で並べた寺社の敷地（興蔵寺・愛宕社）は、それぞれの名札（興蔵寺・愛宕神社 本殿）がそばにあれば、敷地の名札を出さない。
 * 敷地そのものは、地面をたたくと出る。
 */
function dropCombined(items) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (!it.object || it.object.type !== 'lot.temple' || !/・/.test(it.full) || it.readings.length) continue;
    const parts = String(it.full).replace(/（[^）]*）/g, '').split('・').map((s) => shrineStem(normName(s))).filter((s) => s.length >= 2);
    const has = (stem) => items.some((o) => o !== it && SHRINES.has(o.kind) && Math.hypot(o.x - it.x, o.y - it.y) <= 150 && normName(String(o.full).split(/\s+/)[0]).includes(stem));
    if (parts.length >= 2 && parts.every(has)) items.splice(i, 1);
  }
}

/**
 * 宗派の字（嘉永図が寺の名の右肩に小さく書く「禅宗」「真言宗」など）は、名札にしないで、その寺の名札に収める（sects）。
 * どの寺の字かは、注記の覚え書き（「法泉寺の右肩の小書き」）の名で決める。覚え書きに名が無いときだけ、いちばん近い寺（80 m まで）。
 * 名のある寺の名札が見つからない字は、そのまま残す（別の寺に付けない）。
 */
function attachSects(items) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.kind !== 'other' || it.object || it.readings.length !== 1 || !/^.{1,4}宗$/.test(it.full)) continue;
    const r = it.readings[0];
    const m = /^(.+?)の(?:右肩|左肩|前|脇|横)の小書き/.exec(r.note || '');
    const want = m ? normName(m[1]) : null;
    let best = null;
    for (const o of items) {
      if (o === it) continue;
      const d = Math.hypot(o.x - it.x, o.y - it.y);
      // 覚え書きに名があれば、その名の名札だけ（跡地の名札でもよい。別の寺には付けない）。名が無ければ、いちばん近い寺
      const ok = want
        ? d <= 200 && (o.key.endsWith(`|${want}`) || o.readings.some((q) => normName(q.text) === want))
        : d <= 80 && (o.kind === 'temple' || o.kind === 'maintemple');
      if (ok && (!best || d < best.d)) best = { o, d };
    }
    if (!best) continue;
    (best.o.sects ||= []).push({ text: it.full, map: r.map, note: r.note, confidence: r.confidence, x: r.x, y: r.y });
    items.splice(i, 1);
  }
}

/**
 * 名札の出ない見どころに、名札を立てる。物に名が無い見どころ（町から推定して置いた店の見本。町家の敷地）は、物の名札が無いので、
 * 見どころの側に書いた字（tag。無ければ、見どころの名のかっこを外したもの）で立てる。たたくと、その物と見どころの説明が出る。
 * @param {Array} spots resolveSpots の結果
 * @param {Array} items arrangeLabels の結果
 * @returns {Array} 足す名札
 */
export function spotLabels(spots, items) {
  const have = new Set();
  for (const it of items) {
    if (it.n) have.add(it.n);
    if (it.mainPart) have.add(it.mainPart);
  }
  const spec = KINDS.officer;
  const out = [];
  // 高さは、いちばん近い名札に合わせる（名札の z は、その場所の標高つきの高さ。0 のままだと、標高 20 m ほどの町では地面の下になり、
  // 見る向きによって、名札が建物から離れて流れて見える）
  const heightAt = (x, y) => {
    let best = null;
    for (const it of items) {
      if (!Number.isFinite(it.z) || !Number.isFinite(it.x) || !Number.isFinite(it.y)) continue;
      const d = Math.hypot(it.x - x, it.y - y);
      if (!best || d < best.d) best = { d, z: it.z };
    }
    return best ? best.z : 0;
  };
  for (const s of spots || []) {
    if (!s.n || !s.object || s.id === 'castle' || s.legend || have.has(s.n)) continue;
    const text = s.tag || String(s.name).replace(/（[^）]*）/g, '');
    out.push({
      text, full: s.name, x: s.x, y: s.y, z: heightAt(s.x, s.y), kind: 'officer', group: spec.group, rank: spec.rank, far: spec.far, near: 0, look: spec.look,
      key: `spot|${s.id}`, unsure: false, major: false, n: s.n, object: s.object, readings: [], category: 'name', spot: s.id,
    });
  }
  return out;
}

/** 切り替えの組ごとの件数。 */
export function countGroups(items) {
  const m = new Map(LABEL_GROUPS.map((g) => [g.key, 0]));
  for (const it of items) m.set(it.group, (m.get(it.group) || 0) + 1);
  return m;
}

/** 前の版の URL の、名札の分類（labels.json の category）→ いまの切り替えの組。 */
const OLD_KEYS = {
  enclosure: ['castle'], facility: ['castle', 'public'], town_name: ['place'], road_name: ['place'], temple_shrine: ['temple'],
  name: ['house'], person: ['edo', 'meiji'], dimension: ['dimension'], other: ['other', 'unread'],
};
/** URL の lx= の値を、いまの切り替えの組の名前にそろえる（前の版の名前も読む）。 */
export function readGroupKeys(list) {
  const known = new Set(LABEL_GROUPS.map((g) => g.key));
  const old = list.some((k) => OLD_KEYS[k] && !known.has(k)); // 前の版の名前が混じっていれば、全部を前の版の意味で読む
  const out = new Set();
  for (const k of list) {
    if (k === '*') return ['*'];
    if (old && OLD_KEYS[k]) OLD_KEYS[k].forEach((v) => out.add(v));
    else if (known.has(k)) out.add(k);
  }
  return [...out].sort();
}
