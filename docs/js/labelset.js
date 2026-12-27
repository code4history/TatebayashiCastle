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
  { key: 'person', name: '人の名（絵図の字）' },
  { key: 'dimension', name: '寸法の書き込み（堀幅・道幅など）' },
  { key: 'other', name: 'そのほかの字（畑・宗派など）' },
  { key: 'unread', name: '読めていない字' },
];
/** はじめは出さないもの。 */
export const GROUPS_OFF = ['dimension', 'other', 'person', 'unread'];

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
  person: { group: 'person', rank: 30, far: 260, look: 'small', name: '人の名' },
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
  if (t === 'lot.samurai' || t === 'building.samurai_house') return 'samurai';
  if (/^(番所|木戸守)/.test(name)) return 'minor';
  if (t === 'building.nagaya') return 'nagaya';
  if (t === 'lot.machiya') {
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
/** 絵図の字と物を結ぶ距離（m）。寺の字は、広い境内の中のどこかに書いてある。 */
const LINK_M = { temple: 130, maintemple: 220, gate: 60, mouth: 90, maingate: 60, turret: 45 };

/**
 * 名札を整理する。
 * @param {Array} rows labels.json
 * @param {Array} objects objects.json
 * @param {Array|null} notes label_notes.json（絵図の字の、別の読み・覚え・画素）
 * @returns {Array} 名札の並び。1 件は
 *   {text 出す字, full 正式な名, x, y, z, kind, group, rank, major 大事な名か, far, near, look, key 同じ名の印, n, object, readings[], person?}
 *   readings は、まとめた字の全部: {text, map, confidence, alt, px, note, category, x, y, n}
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
      text: String(r.text), key: normName(r.text), altKeys: alt.map(normName), x, y, z, kind, object,
      reading: object ? null : {
        text: String(r.text), map: src.map || (note && note.map) || null, confidence: r.confidence ?? null,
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
  if (a.object && b.object) return a.key === b.key && family && d <= Math.min(reach, 60); // 物どうしは、同じ名の敷地が分かれているときだけ
  if (a.key === b.key) return family && d <= reach;
  // 読めない字（□）の混じる読みは、すぐそばの、読めた字と合う名に寄せる
  if (squares(a.key) || squares(b.key)) {
    const [bad, good] = squares(a.key) ? [a, b] : [b, a];
    if (squares(good.key) || d > 45 || good.kind === 'person' || good.kind === 'other') return false;
    return maybeSame(bad.key, good.key) || (!!bad.reading && bad.altKeys.includes(good.key));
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
    if (!o.name || !Array.isArray(o.anchor) || /^(lot\.(samurai|machiya)|building\.(nagaya|samurai_house))$/.test(o.type)) continue;
    const kind = kindOfObject(o);
    if (!kind) continue;
    // かっこの中も、名の 1 つ（「内下馬門（不明門）」「学問所（造士書院。武術学校稽古所）」）
    const more = [...String(o.name).matchAll(/（([^）]*)）/g)].flatMap((m) => m[1].split(/[。・、]/)).map(normName).filter((k) => k.length >= 2);
    named.push({ o, kind, key: normName(o.name), more, family: FAMILY[kind] || kind });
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
      const same = t.key === e.key || e.altKeys.includes(t.key) || t.more.includes(e.key)
        || (e.kind === 'public' && d <= 45 && t.more.some((k) => partOf(e.key, k))) // 「武術学校稽古所」の字は、絵図では離れて書いてある
        || (e.kind === 'mouth' && t.kind === 'gate' && d <= 45 && t.key === e.key.replace(/口$/, '門')); // 秋元図の「加法師口」は、加法師門の所
      if (same) best = { d, o: t.o };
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
  const object = withObject.length ? withObject[0].object : (list.find((e) => e.linked) || {}).linked || null;
  // 城の中の字は秋元図、町の字は嘉永図を先に見る（城下町は嘉永図・城内は秋元図から、という決めと同じ）
  const inTown = ['town', 'temple', 'maintemple', 'minor', 'landmark', 'officer', 'mouth'].includes(list[0].kind);
  const score = (e) => (e.reading ? (squares(e.key) ? 0 : 2) + (e.reading.confidence ?? 0.5) + ((e.reading.map === 'kaei') === inTown && (e.reading.confidence ?? 1) >= 0.6 ? 1 : 0) : 5);
  const main = [...list].sort((a, b) => score(b) - score(a) || a.x - b.x || a.y - b.y)[0];
  let kind = main.kind;
  for (const e of list) if (KINDS[e.kind].rank > KINDS[kind].rank && e.kind !== 'unread' && !squares(e.key)) kind = e.kind;
  if (object) kind = kindOfObject(object) || kind; // 物に結べたら、物の種類（秋元図の「加法師口」の字は、加法師門の名札になる）
  const spec = KINDS[kind];
  // 形のある物（門・櫓・建物・敷地の主屋）があれば、その場所に立てる。無ければ、字の書いてある所
  const solid = object && !/^(road|ground|water|rampart)/.test(object.type);
  const text = object && object.name && !(main.key.length > normName(object.name).length && main.key.endsWith(normName(object.name))) ? object.name : main.text;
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

/** 屋敷・家の主の名（物の覚えに、人名:「…」か、役・「…」の形で入っている）。 */
export function residentOf(object) {
  const note = String((object && object.note) || '');
  const m = note.match(/書いてある人名:「([^」]+)」/) || note.match(/^[^。「]{1,24}・「([^」]+)」/);
  return m ? m[1].replace(/（.*$/, '') : null;
}

/**
 * 人の名の名札（はじめは出さない）。屋敷に結べた名は、屋敷の名札として 1 つにし、絵図の字のほうは、その屋敷にまとめる。
 * 「人の名」を入れると、家中屋敷の代わりに、主の名が出る。
 */
function addPersons(items) {
  const persons = new Map(); // 同じ名の形 → 絵図の字の名札
  for (const it of items) {
    if (it.kind !== 'person') continue;
    if (!persons.has(it.key)) persons.set(it.key, []);
    persons.get(it.key).push(it);
  }
  const used = new Set();
  const add = [];
  for (const it of items) {
    if (!it.object || !/^lot\.(samurai|machiya)$/.test(it.object.type)) continue;
    const name = residentOf(it.object);
    if (!name) continue;
    const key = `person|${normName(name)}`;
    const far = (p) => Math.hypot(p.x - it.x, p.y - it.y);
    const same = (persons.get(key) || []).filter((p) => !used.has(p) && far(p) < 90).sort((a, b) => far(a) - far(b))[0];
    if (same) used.add(same);
    it.person = name;
    const spec = KINDS.person;
    add.push({
      ...it, text: name, full: name, kind: 'person', group: 'person', rank: spec.rank + (it.kind === 'officer' ? 12 : 0), far: Math.max(spec.far, it.far),
      look: 'small', key, readings: same ? [...same.readings] : [], category: 'person', unsure: false,
    });
  }
  const rest = items.filter((it) => !used.has(it));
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
    }
    whole.near = 170;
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

/** 切り替えの組ごとの件数。 */
export function countGroups(items) {
  const m = new Map(LABEL_GROUPS.map((g) => [g.key, 0]));
  for (const it of items) m.set(it.group, (m.get(it.group) || 0) + 1);
  return m;
}

/** 前の版の URL の、名札の分類（labels.json の category）→ いまの切り替えの組。 */
const OLD_KEYS = {
  enclosure: ['castle'], facility: ['castle', 'public'], town_name: ['place'], road_name: ['place'], temple_shrine: ['temple'],
  name: ['house'], person: ['person'], dimension: ['dimension'], other: ['other', 'unread'],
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
  if (!old && out.has('other') && !list.includes('unread') && list.length === 3 && ['dimension', 'other', 'person'].every((k) => list.includes(k))) out.add('unread');
  return [...out].sort();
}
