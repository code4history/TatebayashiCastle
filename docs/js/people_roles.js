// 通行人（演出）の役柄ごとの姿。three.js に頼らない（試験から読める）。
// 役柄の鍵は rules/people.json の roles と同じ。色と持ち物は、見分けるための一般的な姿で、幕末の館林の風俗を資料で確かめたものではない。
export const SKIN = 0xd8b08c;
export const HAIR = 0x18130f;
export const STRAW = 0xc8b070;
export const WOOD = 0x8a6a44;

// ---- 人の姿は、体・役柄・着物・しぐさの 4 つを別々に持って、組み合わせる ----
// 体（BODIES）: 年ごろと男女。背丈・髪・帯の締め方。
// 役柄（ROLES）: 仕事着と持ち物。どの体で出られるかは as（設計図の側は rules/people.json の roles の bodies が人ごとに決める）。
// 着物（FABRICS）: 色（kimono）と柄（fabrics）を、人ごとに別々に選ぶ（dressOf）。
// しぐさ（ACTS）: 持ち物と手の位置、動き。どの体・どの役柄にも重ねられる。
// 役柄の rank は身分（2 = 士分）。町の人は、rank の高い人に早めに道をあける（people_motion.js の giveWay・collide）。
// 柄の名前は江戸期に広く見られる柄の呼び名を借りたもので、色も柄も、幕末の館林の資料で確かめたものではない。

// 着物の柄。band は布見本（figure_mesh.js の textile）の段。0 は無地。
// gain は、地の色をそのままにして柄の線を明るく出す柄（布見本の地が 1/gain の暗さ）。
// dyed は、地の色ごと染めてある柄（布見本が色を持つ。着物の色は選ばれた色ではなく、この色になる）。
export const FABRICS = {
  muji: { name: '無地', band: 0 },
  shima: { name: '縞', band: 1 },
  kasuri: { name: '絣', band: 2 },
  kobana: { name: '小花', band: 3 },
  koshi: { name: '格子', band: 4 },
  bojima: { name: '棒縞', band: 5 },
  ichimatsu: { name: '市松', band: 6 },
  benkei: { name: '弁慶格子', band: 7 },
  yagasuri: { name: '矢絣', band: 8 },
  komon: { name: '小紋', band: 9 },
  asanoha: { name: '麻の葉', band: 10, gain: 2.5 },
  kanoko: { name: '鹿の子', band: 11, gain: 2.5 },
  konkasuri: { name: '紺絣', band: 12, dyed: 0x1f2c4a },
  beniasanoha: { name: '紅の麻の葉', band: 13, dyed: 0xb23a30 },
};

const elder = {
  elderly: true,
  young: false,
  hair: 'bald',
  obi: 0x483932,
  obis: [0x463933, 0x393940, 0x565044],
  kimono: [0x645c53, 0x465060, 0x695442, 0x555954, 0x404750],
  fabrics: ['shima', 'muji', 'kasuri', 'koshi'],
};
export const BODIES = {
  rojin: { ...elder, name: '年寄りの男', h: 0.925, wideObi: false },
  roba: { ...elder, name: '年寄りの女', h: 0.875, wideObi: true },
  otoko: {
    name: '男',
    h: 1.0,
    hair: 'mage',
    wideObi: false,
    young: false,
    obi: 0x26282c,
    kimono: [0x39465c, 0x6b5a45, 0x70706a, 0x4a5a48, 0x5a4a3a, 0x5e6a72, 0x7a6a4f],
    fabrics: ['shima', 'shima', 'kasuri', 'koshi', 'bojima', 'komon', 'muji'],
  },
  onna: {
    name: '女',
    h: 0.94,
    hair: 'marumage',
    wideObi: true,
    young: false,
    obi: 0x3a2a3a,
    obis: [0x3a2a3a, 0x2f3a4a, 0x4a3a2a, 0x5a2f35],
    kimono: [0x5a5f70, 0x6d4d4d, 0x6b5b3f, 0x4d6059, 0x7a5a6a, 0x4f5f7a, 0x6a6a55],
    fabrics: ['kobana', 'kasuri', 'shima', 'koshi', 'komon', 'bojima', 'muji'],
  },
  musume: {
    name: '娘',
    h: 0.92,
    hair: 'shimada',
    wideObi: true,
    young: false,
    obi: 0xc23a2f,
    obis: [0xc23a2f, 0x8a3a5a, 0x3a4a7a, 0xb0803a],
    kimono: [0xb04a4a, 0x7fa05a, 0x5f9aa8, 0xc88aa0, 0xc9a84a, 0x8a78a8],
    fabrics: ['kobana', 'kobana', 'asanoha', 'yagasuri', 'kanoko', 'ichimatsu', 'koshi', 'beniasanoha'],
  },
  otokonoko: {
    name: '男の子',
    h: 0.66,
    hair: 'short',
    wideObi: false,
    young: true,
    obi: 0x7a2d2d,
    obis: [0x7a2d2d, 0x2a2f3a, 0x3a4a3a],
    kimono: [0xc46a3a, 0x4f8a9a, 0xa8a03a, 0xb0556a, 0x4a6a9a, 0x8a6a4a],
    fabrics: ['konkasuri', 'kasuri', 'bojima', 'koshi', 'benkei', 'asanoha', 'shima', 'ichimatsu'],
  },
  onnanoko: {
    name: '女の子',
    h: 0.63,
    hair: 'chigo',
    wideObi: true,
    young: true,
    obi: 0xc23a2f,
    obis: [0xc23a2f, 0xb0803a, 0x3a4a7a, 0x8a3a5a],
    kimono: [0xc8553f, 0xd08a9a, 0x5f9aa8, 0xc9a84a, 0x8a78a8, 0x7fa05a],
    fabrics: ['beniasanoha', 'asanoha', 'kanoko', 'kobana', 'koshi', 'ichimatsu', 'yagasuri', 'bojima'],
  },
};

const { otoko, onna, musume, otokonoko } = BODIES;
// 仕事着の色と柄。職人・商人・売り手にも、色と柄の組を人ごとに変える。
const plain = ['muji'],
  work = ['muji', 'shima', 'konkasuri', 'kasuri', 'koshi', 'bojima', 'muji'],
  shop = ['shima', 'shima', 'koshi', 'komon', 'kasuri', 'bojima', 'benkei', 'muji'],
  indigo = [0x1f2f4a, 0x27384f, 0x2a3a3a, 0x34443a, 0x4a4436, 0x3d4b52, 0x55503f],
  trade = [0x4a4f5a, 0x5f5140, 0x3d4b52, 0x5a4a3a, 0x4a5a48, 0x39465c, 0x6b5a45];
const jacket = { ...otoko, kimono: indigo, fabrics: work, legs: 0x252d3b, hachimaki: true, hanten: true };
const apronWork = { tasuki: true, apron: 0x2b3549, kimono: trade, fabrics: shop };
const sprinkle = grasp(
  [[-0.34, 1.034, 0.216], [-0.26, 0.956, 0.028], 'swing'],
  [
    [0.32, 0.743, 0.105],
    [0.263, 0.979, 0.027],
  ],
);
const lantern = [
  [-0.298, 0.878, 0.283],
  [-0.237, 0.975, 0.046],
];
const nightHands = grasp(
  lantern,
  [
    [0.295, 0.995, 0.243],
    [0.238, 0.96, 0.03],
  ],
  {
    pole: false,
    toolbox: false,
    staff: false,
    cane: false,
  },
);
export const ROLES = {
  yomawari: { ...jacket, ...nightHands, name: '夜回り', hair: 'bald', hachimaki: false, towel: true, cheeks: true },
  mizumaki: {
    ...otokonoko,
    ...apronWork,
    ...sprinkle,
    name: '水まき',
    h: 0.79,
    legs: 0x283043,
    as: { otokonoko: { ...apronWork, h: 0.79 }, onna: { ...apronWork, hair: 'bald', towel: true, legs: null } },
  },
  hanten: { ...jacket, name: '半纏の職人' },
  kagokaki: { ...jacket, name: '駕籠かき', pad: true },
  kurumahiki: { ...jacket, name: '車引き', guards: true },
  komori: {
    ...musume,
    name: '子守',
    h: 0.85,
    hair: 'chigo',
    baby: true,
    as: { musume: { h: 0.85, hair: 'chigo' }, onna: {} },
    hands: {
      [-1]: { hand: [-0.08, 0.91, -0.238], elbow: [-0.24, 0.974, -0.13] },
      1: { hand: [0.08, 0.91, -0.238], elbow: [0.24, 0.974, -0.13] },
    },
  },
  inkyo: { ...BODIES.rojin, name: '隠居', cane: true, as: { rojin: {}, roba: {} } },
  chonin: { ...otoko, as: { rojin: {} } },
  shonin: {
    ...otoko,
    kimono: trade,
    fabrics: shop,
    apron: 0x24344d,
    pack: 0x55683f,
    as: { onna: { fabrics: ['shima', 'kasuri', 'koshi', 'komon', 'kobana', 'bojima', 'muji'] } }, // 女の商人。前掛けと背の荷は同じ
  },
  shokunin: { ...otoko, kimono: indigo, fabrics: work, obi: undefined, legs: 0x232a38, toolbox: true },
  onna: { ...onna, as: { roba: {} } },
  musume: { ...musume },
  kodomo: { ...otokonoko, as: { onnanoko: {} } },
  bushi: {
    ...otoko,
    kimono: [0x2c2f38, 0x3a3530, 0x27323a, 0x3a3f4a, 0x4a4436],
    fabrics: ['muji', 'muji', 'komon', 'shima'],
    obi: undefined,
    hakama: [0x4a4f5c, 0x55503f, 0x3d4648],
    swords: true,
    rank: 2,
  },
  kiba: {
    ...otoko,
    kimono: [0x2c2f38, 0x3a3530],
    fabrics: ['muji', 'muji', 'komon'],
    obi: undefined,
    hakama: [0x4a4f5c, 0x55503f],
    swords: true,
    horse: 'ride',
    rank: 2,
  },
  chugen: { ...otoko, kimono: [0x1d2b45], fabrics: plain, obi: undefined, legs: 0x232a38, band: 0xd8d4c8 },
  tabibito: {
    ...otoko,
    hair: undefined,
    kimono: [0x4a5568, 0x5c5340, 0x46534a, 0x5a4a3a, 0x3d4b52, 0x6b5a45],
    fabrics: ['shima', 'kasuri', 'koshi', 'bojima', 'konkasuri', 'muji'],
    obi: undefined,
    legs: 0x2a2f38,
    kasa: true,
    pack2: 0x3a4a3a,
    staff: true,
    // 女の旅人。着物は長いまま、笠と杖、荷は背の風呂敷包み
    as: { onna: { legs: null, pack2: 0, pack: 0x4a4f6a, fabrics: ['shima', 'kasuri', 'koshi', 'muji'] } },
  },
  mago: {
    ...otoko,
    hair: undefined,
    kimono: [0x3d4a3d, 0x4a4436, 0x2a3a55, 0x5a4a3a],
    fabrics: work,
    obi: undefined,
    legs: 0x2a2f38,
    kasa: true,
    horse: 'lead',
  },
  // 僧。衣の色（墨・鼠・茶・藍鼠）と袈裟の色（kesas）を、人ごとに変える。宗派や位を表すものではない
  bozu: {
    ...otoko,
    kimono: [0x1c1c1e, 0x26242a, 0x3a3a3c, 0x3a3028, 0x2a3038],
    fabrics: plain,
    obi: undefined,
    hair: 'bald',
    kesa: 0xb08a2a,
    kesas: [0xb08a2a, 0x7a5a3a, 0x8a7a5a, 0x5a5f4a, 0x6a4a5a, 0x9a6a2a],
  },
  yamabushi: {
    ...otoko,
    kimono: [0xd9d2bd, 0xcfc4a4],
    fabrics: plain,
    obi: undefined,
    legs: 0xcfc4a4,
    hair: 'long',
    tokin: true,
    pom: 0xd0661e,
    staff: true,
  },
  hyakusho: {
    ...otoko,
    hair: undefined,
    kimono: [0x2a3a55, 0x3a4636, 0x4a4436, 0x34443a, 0x55503f],
    fabrics: ['muji', 'shima', 'kasuri', 'konkasuri', 'koshi'],
    obi: undefined,
    legs: 0x2a2f38,
    kasa: true,
    pole: true,
    as: {
      rojin: { pole: false },
      roba: { pole: false },
      onna: { ...apronWork, kasa: false, pole: false, hair: 'bald', towel: true, guards: true, basket: true },
    },
  },
  bannin: { ...otoko, kimono: [0x1d2b45], fabrics: plain, obi: undefined, legs: 0x232a38, band: 0xd8d4c8, staff: true },
  tedai: { ...otoko, kimono: trade, fabrics: shop, apron: 0x24344d, as: { onna: apronWork } },
  uoya: {
    ...otoko,
    kimono: indigo,
    fabrics: ['muji', 'shima', 'bojima', 'konkasuri', 'koshi'],
    apron: 0x24344d,
    hachimaki: true,
  },
  hayauma: {
    ...otoko,
    kimono: [0x2c2f38, 0x27323a],
    fabrics: plain,
    obi: undefined,
    hakama: [0x4a4f5c, 0x3d4648],
    swords: true,
    horse: 'ride',
    hachimaki: true,
    rank: 2,
  },
  // ---- 武家の屋敷の中の人（置き場所は people_buke.py）。着物の色は、町の人より沈めた地味な色（見立て）----
  // 武家の女（奥方・娘・老女）。小紋・無地・縞の、鼠や藍鼠の着物
  okusama: {
    ...onna,
    kimono: [0x5d6272, 0x4c5560, 0x6a5f63, 0x55595a, 0x6b6470, 0x4f5f63],
    fabrics: ['komon', 'komon', 'muji', 'shima', 'kasuri', 'kobana'],
    obis: [0x2c2f3a, 0x3a2a3a, 0x4a3a2a, 0x2f3a44],
    as: {
      musume: { kimono: [0x9a5560, 0x6f8a9c, 0x8a78a8, 0x7f8f5f, 0xa87a86], fabrics: ['komon', 'yagasuri', 'yagasuri', 'kobana', 'asanoha', 'kanoko'], obis: [0x7a2d36, 0x3a4a7a, 0x6a4a2a] },
      roba: { kimono: [0x4a4a50, 0x514a46, 0x44505a], fabrics: ['muji', 'komon', 'shima'] },
    },
  },
  // 下女。前掛けと襷
  gejo: { ...onna, ...apronWork, kimono: [0x4d5a70, 0x5f5140, 0x4a5a58, 0x5a4a5a, 0x3f4f68], fabrics: ['shima', 'kasuri', 'konkasuri', 'koshi'], as: { musume: { ...apronWork, kimono: [0x7a5a62, 0x55708a, 0x6f7a55] } } },
  // 下男（中間の、家の内の働き。紺の短い着物と股引）
  genan: { ...otoko, kimono: [0x26344c, 0x2f3d4a, 0x3a3f44], fabrics: ['muji', 'shima', 'konkasuri'], obi: undefined, legs: 0x232a38, as: { rojin: {} } },
  // 日傭取（屋敷の菜園を耕す、近くの村の人）。野良着と股引。頭は手拭い
  hiyotori: { ...otoko, hair: 'bald', towel: true, kimono: [0x2a3a55, 0x3a4636, 0x4a4436, 0x34443a, 0x55503f], fabrics: ['konkasuri', 'shima', 'kasuri', 'koshi', 'muji'], obi: undefined, legs: 0x2a2f38, as: { rojin: {} } },
  // 武家の男の、家の内の姿（着流し。刀は差さない）
  aruji: { ...otoko, kimono: [0x3a3f4a, 0x4a4436, 0x39465c, 0x55524a, 0x2f3f3a], fabrics: ['muji', 'komon', 'shima', 'shima'], obi: 0x24262b, rank: 2, as: { rojin: {} } },
  // 武家の子弟（袴の少年・若者）
  wakato: { ...otoko, kimono: [0x39465c, 0x4a5a6a, 0x5a5046, 0x3f5248, 0x46424e], fabrics: ['kasuri', 'shima', 'muji', 'konkasuri'], obi: undefined, hakama: [0x4a4f5c, 0x55503f, 0x3d4648, 0x5a5660], rank: 1, as: { otokonoko: { h: 0.72, hair: 'wakashu', kimono: [0x4a6a8a, 0x5a5046, 0x3f5a50, 0x6a5a4a], fabrics: ['kasuri', 'konkasuri', 'shima'] } } },
  // 馬場の乗り手（武家の子弟と若侍。馬は、人の形と一緒に描く）
  kijo: { ...otoko, kimono: [0x39465c, 0x4a5a6a, 0x5a5046, 0x3f5248, 0x46424e], fabrics: ['muji', 'shima', 'kasuri', 'muji'], obi: undefined, hakama: [0x4a4f5c, 0x55503f, 0x3d4648, 0x5a5660], swords: true, horse: 'ride', rank: 2, as: { otokonoko: { h: 0.82, hair: 'wakashu', kimono: [0x4a6a8a, 0x5a5046, 0x3f5a50, 0x6a5a4a], fabrics: ['kasuri', 'konkasuri', 'shima'] } } },
  // ---- 城の仕事の人（置き場所は people_shiro_shigoto.py）。幕末の館林の装いの資料は無いので、一般の姿 ----
  // 足軽（半纏に股引）・升取り（紺の短い着物に前掛け・鉢巻）・俵かつぎ（肩当て）・普請の人足（野良着に手拭い）・船頭（笠）
  ashigaru: { ...otoko, kimono: [0x27324a, 0x2f3a44, 0x343c4c, 0x2a3a3a], fabrics: plain, obi: undefined, legs: 0x232a38, hanten: true },
  masutori: { ...otoko, kimono: indigo, fabrics: work, obi: undefined, legs: 0x232a38, hachimaki: true, apron: 0x24344d },
  koage: { ...jacket, pad: true },
  ninsoku: { ...otoko, hair: 'bald', towel: true, kimono: [0x2a3a55, 0x3a4636, 0x4a4436, 0x34443a, 0x55503f, 0x5a4a3a], fabrics: ['konkasuri', 'shima', 'kasuri', 'koshi', 'muji'], obi: undefined, legs: 0x2a2f38, as: { rojin: {} } },
  sendo: { ...otoko, hair: undefined, kasa: true, kimono: indigo, fabrics: work, obi: undefined, legs: 0x252d3b },
  // 狐（夜の屋敷と土居。形は道具の側が描く。人の形は描かない）
  kitsune: { ...otoko, fabrics: undefined },
  botefuri: {
    ...otoko,
    kimono: indigo,
    fabrics: work,
    obi: undefined,
    legs: 0x232a38,
    hachimaki: true,
    pole: 'tubs',
  },
};

/** 役柄・体・しぐさを重ねた姿。体が役柄のもとの体と違うときは、役柄の as にある体だけを受ける。 */
export function lookOf(role, body, act) {
  const base = ROLES[role];
  if (!base) return null;
  const alt = body && base.as?.[body];
  return { ...base, ...(alt ? { ...BODIES[body], ...alt } : null), ...ACTS[act]?.spec };
}

const mix = (i) => {
  let n = (i + 1) * 2654435761;
  n = (n ^ (n >>> 15)) * 2246822519;
  n = (n ^ (n >>> 13)) * 3266489917;
  return (n ^ (n >>> 16)) >>> 0;
};

/**
 * その人の着物。色・柄・帯を、人の番号から別々に選ぶ（同じ役柄でも、色と柄の組が人ごとに変わる）。
 * 返すのは { key, cloth（着物の地の色）, fabric（布見本の段）, tint（柄を貼る面の頂点の色）, gain, obi, kesa（僧の袈裟の色） }。
 */
export function dressOf(spec, i) {
  if (!spec?.fabrics) return null;
  const n = mix(i),
    ci = n % spec.kimono.length,
    name = spec.fabrics[(n >>> 8) % spec.fabrics.length],
    f = FABRICS[name],
    oi = spec.obis ? (n >>> 16) % spec.obis.length : -1,
    ki = spec.kesas ? (n >>> 20) % spec.kesas.length : -1;
  return {
    key: (f.dyed ? '' : ci) + name + (oi < 0 ? '' : oi) + (ki < 0 ? '' : 'k' + ki),
    kesa: ki < 0 ? spec.kesa : spec.kesas[ki],
    cloth: f.dyed ?? spec.kimono[ci],
    fabric: f.band,
    tint: f.dyed ? 0xffffff : null,
    gain: f.gain ?? 1,
    obi: oi < 0 ? spec.obi : spec.obis[oi],
  };
}

// その場にいる人のしぐさ（演出。rules/people.json の places と model3d/people_scenes.py が置く）。
// stance は腰から下の形（gait.js）、spec は持ち物と手の位置の差し替え（figure.js。長さは身長 1 の人の m・左手が +x）。
const lap = (s) => ({ hand: [s * 0.105, 0.955, 0.255], elbow: [s * 0.225, 1.0, 0.07] });
const reach = (s) => ({ part: 'scrub', hand: [s * 0.1, 1.1, 0.5], elbow: [s * 0.21, 1.04, 0.27] });
const spread = (s) => ({ hand: [s * 0.5, 1.16, 0.1], elbow: [s * 0.33, 1.2, 0.03] });
const hold = (s) => ({ hand: [s * 0.15, 1.03, 0.3], elbow: [s * 0.235, 0.99, 0.1] });
// 握りの中心は体格の横幅によらず一定。座る・歩く前の足元が原点で、各軸に h を掛ける。
function grasp(right, left, extra = {}) {
  const hands = {},
    grips = {};
  for (const [side, point] of [
    [-1, right],
    [1, left],
  ]) {
    if (!point) continue;
    const [hand, elbow, part = 'body', shape = 'fist'] = point;
    hands[side] = { hand, elbow, part, shape };
    grips[side] = hand;
  }
  return { ...extra, hands, grips };
}

function carry(z) {
  return {
    exact: true,
    spec: grasp(
      [
        [-0.29, 1.01, 0.22],
        [-0.25, 0.98, 0.015],
      ],
      [
        [0.15, 1.3, z],
        [0.27, 1.07, 0.18],
      ],
      { fork: true, shoulder: [0.15, 1.3, 0] },
    ),
  };
}
export const ACTS = {
  sumo: {
    spec: grasp(
      [
        [-0.153, 1.16, 0.441],
        [-0.248, 1.041, 0.235],
      ],
      [
        [0.139, 0.98, 0.406],
        [0.228, 0.949, 0.208],
      ],
      { tilt: 0.24, sink: 0.057 },
    ),
  },
  imomushi: {
    stance: 'crouch',
    spec: grasp(
      [
        [-0.116, 1.051, 0.453],
        [-0.222, 1.002, 0.223],
      ],
      [
        [0.116, 1.051, 0.453],
        [0.222, 1.002, 0.223],
      ],
    ),
  },
  ayatori: {
    spec: grasp(
      [[-0.174, 1.151, 0.349], [-0.227, 0.971, 0.113], 'body', 'string'],
      [[0.174, 1.151, 0.349], [0.227, 0.971, 0.113], 'body', 'string'],
    ),
  },
  matoi: {
    spec: grasp(
      [
        [0.013, 1.31, 0.319],
        [-0.188, 1.092, 0.157],
      ],
      [
        [0.013, 0.957, 0.319],
        [0.214, 0.952, 0.106],
      ],
      { hachimaki: true },
    ),
  },
  hashigo: {
    spec: grasp(
      [
        [-0.166, 1.33, 0.205],
        [-0.261, 1.063, 0.118],
      ],
      [
        [0.19, 1.322, 0.239],
        [0.274, 1.095, 0.14],
      ],
      { hachimaki: true },
    ),
  },
  mamagoto: {
    stance: 'seiza',
    spec: grasp([[-0.09, 0.857, 0.371], [-0.219, 0.979, 0.146], 'work'], [[0.129, 0.897, 0.255], [0.225, 0.968, 0.087], 'body', 'palm']),
  },
  kisago: {
    stance: 'crouch',
    spec: grasp(
      [[-0.133, 0.799, 0.562], [-0.215, 0.983, 0.317], 'work', 'flick'],
      [
        [0.155, 0.96, 0.291],
        [0.241, 0.951, 0.121],
      ],
    ),
  },
  mizudeppo: {
    spec: grasp(
      [
        [-0.14, 1.17, 0.219],
        [-0.294, 1.027, 0.041],
      ],
      [
        [0.06, 1.196, 0.472],
        [0.218, 1.032, 0.26],
      ],
    ),
  },
  tako: {
    spec: grasp(
      [
        [-0.199, 1.437, 0.342],
        [-0.273, 1.179, 0.222],
      ],
      [
        [0.112, 1.067, 0.241],
        [0.238, 0.966, 0.056],
      ],
      { sky: true },
    ),
  },
  hanetsuki: {
    spec: grasp([[-0.306, 1.229, 0.304], [-0.264, 0.999, 0.11], 'swing'], [[0.127, 1.117, 0.372], [0.228, 0.979, 0.15], 'body', 'palm']),
  },
  chochin: { spec: nightHands },
  hyoshigi: { spec: grasp(lantern, [[0.152, 1.069, 0.292], [0.236, 0.98, 0.093], 'swing']) },
  mizumaki: { spec: sprinkle },
  kago: carry(0.26),
  kago2: carry(0.17),
  hiku: {
    exact: true,
    spec: grasp(
      [
        [-0.225, 0.97, 0.32],
        [-0.235, 0.91, 0.075],
      ],
      [
        [0.225, 0.97, 0.32],
        [0.235, 0.91, 0.075],
      ],
      { tilt: 0.36, sink: 0.075 },
    ),
  },
  osu: {
    exact: true,
    spec: grasp([[-0.18, 1.05, 0.55], [-0.239, 1.034, 0.31], 'body', 'palm'], [[0.18, 1.05, 0.55], [0.239, 1.034, 0.31], 'body', 'palm'], {
      tilt: 0.43,
    }),
  },
  guard: {}, // 城の門の番人。棒を突いて立つ
  sit: { stance: 'sit', spec: { staff: false, hands: { [-1]: lap(-1), 1: lap(1) } } }, // 番所の縁に腰を掛ける
  tea: {
    stance: 'sit', // 茶屋の床几で湯呑みを持つ
    spec: {
      staff: false,
      pack: 0,
      pack2: 0,
      cup: true,
      hands: { [-1]: lap(-1), 1: { part: 'sip', hand: [0.13, 1.07, 0.27], elbow: [0.225, 1.0, 0.08] } },
    },
  },
  serve: { spec: { tray: true, hands: { [-1]: hold(-1), 1: hold(1) } } }, // 茶屋の給仕。盆を持つ
  browse: {}, // 店先で品を見る客
  clerk: {}, // 店の者
  wash: { stance: 'crouch', spec: { tub: true, hands: { [-1]: reach(-1), 1: reach(1) } } }, // 井戸端でたらいに向かう
  bucket: { spec: { bucket: true, hands: { [-1]: { hand: [-0.245, 0.74, 0.1] } } } }, // 手桶を提げて話す
  gossip: {}, // 井戸端の話し相手

  // ---- 仕事場の職人と、売り場の売り手（演出）。立つ所は model3d/people_scenes.py の workplaces が、店先の道具と品から取る ----
  // reach は、道具を持つ手（部位 work）が 1 往復で動く向きと幅。exact は、道具や台に体を合わせる人（背丈をばらつかせない）。
  // lean は、仕事の間の前かがみ（bow の大きさ）。hold は、置いてある同じ道具を閲覧画面が描かないしぐさ（street.js）。
  plane: {
    // 大工。削り台の端に立ち、材に沿って鉋を引く
    exact: true,
    hold: true,
    lean: 1.2,
    reach: [0, 0, 0.17],
    spec: {
      toolbox: false,
      hachimaki: true,
      plane: 1.2,
      hands: {
        [-1]: { part: 'work', hand: [-0.05, 0.945, 0.56], elbow: [-0.215, 1.03, 0.26] },
        1: { part: 'work', hand: [0.05, 0.925, 0.44], elbow: [0.215, 1.03, 0.2] },
      },
    },
  },
  tap: {
    // 大工。立て掛けた建具に小槌を当てる
    exact: true,
    spec: {
      toolbox: false,
      hachimaki: true,
      hammer: [-0.1, 1.2, 0.36],
      hands: {
        [-1]: { part: 'swing', hand: [-0.1, 1.2, 0.36], elbow: [-0.235, 1.02, 0.12] },
        1: { hand: [0.15, 1.16, 0.5], elbow: [0.225, 1.03, 0.22] },
      },
    },
  },
  saw: {
    // 木挽。斜めに据えた材の上に乗り、高い側を向いて足を前後に開き、前かがみになって大鋸を上下に挽く（立て返し。
    // 北斎『冨嶽三十六景 遠江山中』の材の上の人を参考にした推定）。
    // stoop は上体の前かがみ（ラジアン）、drop は膝を曲げて腰を落とす高さ、slope は足もとの傾き（材の傾きの正接）、
    // feet は右足・左足の [前後, 上下]（左足を高い側へ出す）。reach は、前かがみの体から見て真上の向き。
    exact: true,
    hold: true,
    stoop: 0.75,
    drop: 0.1,
    slope: 0.627,
    feet: [
      [-0.22, -0.138],
      [0.24, 0.151],
    ],
    reach: [0, 0.11, -0.102],
    spec: {
      toolbox: false,
      hachimaki: true,
      saw: 0.75,
      hands: {
        [-1]: { part: 'work', hand: [-0.03, 1.256, 0.432], elbow: [-0.245, 1.05, 0.2] },
        1: { part: 'work', hand: [0.03, 1.24, 0.283], elbow: [0.25, 1.03, 0.1] },
      },
    },
  },
  forge: {
    // 鍛冶の横座。金床の脇に腰を掛け、左の火箸で鉄を押さえて、右の小槌で打つ
    stance: 'sit',
    seat: 0.3,
    exact: true,
    hold: true,
    spec: {
      toolbox: false,
      hachimaki: true,
      stool: 0.3,
      hammer: [-0.06, 1.115, 0.42],
      tongs: true,
      hands: {
        [-1]: { part: 'swing', hand: [-0.06, 1.115, 0.42], elbow: [-0.235, 1.01, 0.15] },
        1: { hand: [0.12, 1.085, 0.37], elbow: [0.235, 1.0, 0.12] },
      },
    },
  },
  sledge: {
    // 鍛冶の向鎚。金床の前に立ち、両手の大槌を振り下ろす
    exact: true,
    spec: {
      toolbox: false,
      hachimaki: true,
      sledge: true,
      hands: {
        [-1]: { part: 'swing', hand: [-0.02, 0.986, 0.471], elbow: [-0.235, 1.0, 0.21] },
        1: { part: 'swing', hand: [0.02, 1.106, 0.2], elbow: [0.24, 1.0, 0.04] },
      },
    },
  },
  polish: {
    // 研屋。研ぎ桶の砥石に向かってしゃがみ、刀身を前後に送る
    stance: 'crouch',
    exact: true,
    reach: [0, 0.02, 0.1],
    spec: {
      blade: true,
      hands: {
        [-1]: { part: 'work', hand: [-0.2, 1.1, 0.5], elbow: [-0.26, 1.04, 0.24] },
        1: { part: 'work', hand: [0.1, 1.1, 0.52], elbow: [0.22, 1.04, 0.26] },
      },
    },
  },
  // 鞘師・柄巻屋・金具屋。細工台の脇の腰掛けで、膝の上の品に手を入れる
  carve: { stance: 'sit', seat: 0.27, reach: [-0.03, 0, 0.085], spec: craft('saya') },
  wrap: { stance: 'sit', seat: 0.27, reach: [-0.02, 0.012, 0.05], spec: craft('tsuka') },
  file: { stance: 'sit', seat: 0.27, reach: [-0.02, 0, 0.045], spec: craft('tsuba') },
  dye: {
    // 紺屋。藍甕や水桶の前にしゃがみ、布を浸しては引き上げる
    stance: 'crouch',
    reach: [0, 0.165, -0.113],
    spec: {
      toolbox: false,
      cloth: true,
      hands: {
        [-1]: { part: 'work', hand: [-0.12, 1.08, 0.52], elbow: [-0.22, 1.04, 0.27] },
        1: { part: 'work', hand: [0.12, 1.08, 0.52], elbow: [0.22, 1.04, 0.27] },
      },
    },
  },
  hang: {
    // 紺屋。軒先の竿に掛けた反物に両手を伸ばして、しわを伸ばす
    reach: [0, 0.07, 0],
    spec: {
      toolbox: false,
      hands: {
        [-1]: { part: 'work', hand: [-0.14, 1.47, 0.38], elbow: [-0.245, 1.19, 0.2] },
        1: { part: 'work', hand: [0.14, 1.52, 0.38], elbow: [0.245, 1.21, 0.2] },
      },
    },
  },
  vend: {
    // 市の売り手。莚の脇の低い箱に腰を掛け、客に声を掛ける
    stance: 'sit',
    seat: 0.24,
    spec: {
      staff: false,
      pole: false,
      pack: 0,
      pack2: 0,
      toolbox: false,
      stool: 0.24,
      hands: { [-1]: lap(-1), 1: { part: 'arm', ...lap(1) } },
    },
  },
  call: { spec: { pack: 0, pack2: 0 } }, // 魚屋と市の売り手。立って呼び込む
  // 道ばたにしゃがんで、地面で遊ぶ子
  draw: {
    stance: 'crouch',
    spec: {
      hands: {
        [-1]: { part: 'scrub', hand: [-0.08, 1.1, 0.46], elbow: [-0.2, 1.04, 0.25] },
        1: { hand: [0.1, 1.02, 0.3], elbow: [0.21, 1.0, 0.12] },
      },
    },
  },
  // ---- 子どもの遊び（演出）。遊びの種類と姿は、広重『風流をさなあそび』『風流おさなあそび』（天保初期）、
  // 芳虎『稚遊四季之内 夏』（竹馬と赤貝馬）、豊雅『風流十二月 四月』（子をとろ子とろ）、『子供遊勇当独楽』を見て決めた。
  // 置く場所・人数・細かい体の動きは演出。lift は、足もとを地面から上げる高さ（m）。
  // 竹馬: 2 本の竹の足掛けに乗り、竹を胸の前で握って歩く。竹の下の端は、同じ側の足と一緒に動く（部位 stilt）
  takeuma: {
    exact: true,
    lift: 0.3,
    spec: {
      stilts: 0.3,
      hands: {
        [-1]: { hand: [-0.13, 1.1, 0.2], elbow: [-0.24, 0.98, 0.06] },
        1: { hand: [0.13, 1.1, 0.2], elbow: [0.24, 0.98, 0.06] },
      },
    },
  },
  // 赤貝馬: 貝殻に通したひもを両手で引き上げながら、貝殻に乗って歩く
  kaiuma: {
    exact: true,
    lift: 0.045,
    spec: {
      shells: 0.045,
      hands: {
        [-1]: { hand: [-0.15, 0.86, 0.17], elbow: [-0.235, 0.98, 0.05] },
        1: { hand: [0.15, 0.86, 0.17], elbow: [0.235, 0.98, 0.05] },
      },
    },
  },
  // 手鞠: 前かがみになって、右の手で鞠をつく
  temari: {
    reach: [0, 0.2, 0],
    spec: {
      ball: 0.47,
      hands: { [-1]: { part: 'work', hand: [-0.13, 0.93, 0.36], elbow: [-0.225, 1.0, 0.12] } },
    },
  },
  // 独楽回し: ひもを引いて独楽を投げる子と、しゃがんで見る子
  koma: {
    spec: {
      top: 1.05,
      hands: { [-1]: { part: 'swing', hand: [-0.16, 1.02, 0.34], elbow: [-0.235, 1.0, 0.1] } },
    },
  },
  komami: { stance: 'crouch', spec: { hands: { [-1]: lap(-1), 1: lap(1) } } },
  // 子をとろ子とろ: 鬼と親は両手を広げ、子は前の子の腰（帯）につかまる
  kotoro_oya: { spec: { hands: { [-1]: spread(-1), 1: spread(1) } } },
  kotoro_ko: {
    spec: {
      hands: {
        [-1]: { hand: [-0.1, 0.95, 0.34], elbow: [-0.215, 1.0, 0.12] },
        1: { hand: [0.1, 0.95, 0.34], elbow: [0.215, 1.0, 0.12] },
      },
    },
  },
  // 雨の日・雪の日のしぐさ: 傘を差す（片手は柄を胸の前・肩の高さで握り、もう片手は裾をつまむか荷を持つ）、相合傘（右手を少し外へ）
  kasasu: {
    spec: grasp(
      [
        [-0.14, 1.22, 0.27],
        [-0.25, 0.99, 0.14],
      ],
      [
        [0.16, 0.78, 0.18],
        [0.24, 0.98, 0.05],
      ],
      { pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
  kasasu2: {
    spec: grasp(
      [
        [-0.26, 1.21, 0.26],
        [-0.3, 0.98, 0.1],
      ],
      [
        [0.16, 0.78, 0.18],
        [0.24, 0.98, 0.05],
      ],
      { pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
  // 雨具なしで背をかがめて小走り（片手で頭の手拭い・額をかざし、もう片手は走る腕振り）
  nureru: {
    spec: grasp(
      [[-0.075, 1.535, 0.245], [-0.255, 1.265, 0.23], 'body', 'palm'],
      [
        [0.225, 0.885, 0.245],
        [0.255, 0.995, 0.085],
        'arm',
      ],
      { tilt: 0.24, sink: 0.045, nureru: true, pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
  // 年始の供のしぐさ: 挟箱を肩に担ぐ・年玉の盆を両手で持つ・長柄の槍を立てて持つ
  hasamibako: {
    spec: grasp(
      [
        [-0.17, 1.29, 0.26],
        [-0.28, 1.06, 0.16],
      ],
      null,
      { pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
  toshidama: {
    spec: grasp(
      [[-0.155, 1.03, 0.31], [-0.235, 0.99, 0.11], 'body', 'palm'],
      [[0.155, 1.03, 0.31], [0.235, 0.99, 0.11], 'body', 'palm'],
      { pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
  yari: {
    spec: grasp(
      [
        [-0.25, 1.18, 0.22],
        [-0.28, 0.98, 0.09],
      ],
      null,
      { pole: false, toolbox: false, staff: false, cane: false },
    ),
  },
};

function craft(piece) {
  return {
    stool: 0.27,
    piece,
    hands: {
      [-1]: { part: 'work', hand: [-0.03, 0.992, 0.36], elbow: [-0.225, 1.0, 0.1] },
      1: { hand: [0.13, 0.975, 0.3], elbow: [0.23, 1.0, 0.08] },
    },
  };
}

/** 視点の近くの人を、近い順に上限まで選ぶ。夜は、夜も出る人だけ。people は [x, y, 向き, 役柄の番号, 夜も出るか] の並び。 */
export function pickNear(people, focus, radius, max, night) {
  const out = [];
  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    if (night && !p[4]) continue;
    const d = Math.hypot(p[0] - focus.x, p[1] - focus.y);
    if (d <= radius) out.push({ i, d });
  }
  out.sort((a, b) => a.d - b.d || a.i - b.i);
  return out.slice(0, max).map((o) => o.i);
}
