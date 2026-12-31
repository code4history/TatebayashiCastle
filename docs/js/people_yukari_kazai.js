// 長澤理玄の家と岡谷瑳磨介の家の、家財と仕事の道具の形（three.js）: 薬研・百味箪笥と引き出し・薬の卓・匙・薬包み・朱鞘の長刀・薬草の筵・腰掛け・作りかけの翼と羽・草履・握り飯と飯櫃・子を背負う紐・枕屏風・布団と箱枕。
//
// 置き方は people_yukari_props.js。床に置く物は、原点が床のまん中・+z が前。手に持つ物は、原点が持つ所。長さは m。
// 翼と羽と籠は、伝説の景（legends/rigen.js）と同じ形を使う。
import * as THREE from 'three';
import { Parts, node } from './street_props.js';
import { makeHane, makeHaneKago, makeTsubasa, makeUma } from './legends/rigen.js';
import { hakimono } from './people_yukari_yakusha.js';
import { ANKLE } from './people_yukari_hone.js';
import { makeHirakibon } from './people_yukari_dogu.js';
import { SOKO } from './people_yukari_kata.js';

const IRON = 0x3f3e42,
  WOOD = 0x8a6238,
  DARK = 0x4a3222,
  KIRI = 0xa87c4c,
  PAPER = 0xefe7d2,
  STRAW = 0xc3a866,
  HERB = 0x6f7a45,
  SHU = 0xb4331f,
  INK = 0x231d1a,
  GOLD = 0xc9a24a,
  WHITE = 0xe9e4d8;
const kit = ({ detail = true, seed = 0 } = {}) => ({ group: node(), m: new Parts(detail, seed), d: detail });
const done = ({ group, m }, more = {}, opt = {}) => {
  m.add(group, opt);
  return { group, ...more };
};

/** 薬研: 舟形の鉄の溝と、軸のついた円い車。舟の長い向きが z。set({ z 車の位置（m） })。車は、溝の底の丸みにそって転がる。 */
export function makeYagen(o) {
  const k = kit(o),
    { group, m, d } = k,
    R = 0.088, // 車の半径
    n = d ? 14 : 7,
    L = 0.23, // 舟の半分の長さ
    lift = (z) => 0.95 * z * z,
    row = (z) => {
      const w = Math.sqrt(Math.max(0, 1 - (z / (L * 1.02)) ** 2)) * 0.75 + 0.25, y = lift(z);
      return [[-0.022 * w, 0.03 + 0.8 * y], [-0.062 * w, 0.115 + y], [-0.047 * w, 0.119 + y], [-0.006, 0.052 + y], [0.006, 0.052 + y], [0.047 * w, 0.119 + y], [0.062 * w, 0.115 + y], [0.022 * w, 0.03 + 0.8 * y]].map(([x, h]) => [x, h, z]);
    };
  for (let i = 0; i < n; i++) {
    const a = row(-L + (2 * L * i) / n), b = row(-L + (2 * L * (i + 1)) / n);
    for (let j = 0; j < 8; j++) m.face(IRON, a[j], b[j], b[(j + 1) % 8], a[(j + 1) % 8], j === 3 || j === 2 || j === 4 ? 0.8 : 1.1);
  }
  for (const z of [-L, L]) m.face(IRON, ...[0, 1, 6, 7].map((j) => row(z)[j]));
  for (const z of [-0.12, 0.12]) m.box(DARK, 0, 0.022, z, 0.17, 0.044, 0.05);
  // 溝の中の薬草
  for (let i = 0; i < (d ? 14 : 4); i++) m.oval(i % 3 ? HERB : 0x8a7f4e, 0.012 * Math.sin(i * 2.3), 0.058 + lift(-0.13 + i * 0.02), -0.13 + i * 0.02, 0.011, 0.006, 0.013, 5);
  m.add(group);
  const wheel = node(group),
    w = new Parts(d, 1),
    N = d ? 22 : 10;
  for (let i = 0; i < N; i++) {
    const p = (r, a, x) => [x, r * Math.cos(a), r * Math.sin(a)], a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2;
    for (const s of [-1, 1]) {
      w.face(IRON, p(0.02, a, 0.016 * s), p(0.02, b, 0.016 * s), p(R, b, 0.003 * s), p(R, a, 0.003 * s), i % 2 ? 1.25 : 1.05);
    }
    w.face(0x6a686c, p(R, a, -0.003), p(R, b, -0.003), p(R, b, 0.003), p(R, a, 0.003));
  }
  w.rod(WOOD, [-0.15, 0, 0], [0.15, 0, 0], 0.0135, 0.0135, d ? 9 : 5);
  for (const s of [-1, 1]) w.rod(DARK, [0.146 * s, 0, 0], [0.155 * s, 0, 0], 0.0155, 0.0155, d ? 9 : 5);
  w.add(wheel);
  return {
    group,
    set({ z = 0 } = {}) {
      wheel.position.set(0, YAGEN.y(z), z);
      wheel.rotation.x = z / R;
    },
  };
}
/** 薬研の車の軸の高さ（舟の中の位置 z から）。 */
export const YAGEN = { y: (z) => 0.052 + 0.95 * z * z + 0.088, grip: 0.115 };

/** 百味箪笥。幅 0.96・高さ 1.08・奥行 0.4。原点は床のまん中・+z が前。引き出し 8 列 8 段。1 か所（HYAKUMI.slot）は、引き出しを別に置くので、穴にしてある。 */
export const HYAKUMI = { w: 0.96, h: 1.08, d: 0.4, cols: 8, rows: 8, cell: [0.11, 0.115], slot: [4, 5], at: (c, r) => [-0.44 + 0.11 * (c + 0.5), 0.1 + 0.115 * (r + 0.5)] };
export function makeHyakumi(o) {
  const k = kit(o),
    { m, d } = k,
    { w, h, d: deep, cols, rows, slot } = HYAKUMI,
    f = deep / 2;
  m.box(DARK, 0, 0.045, 0, w, 0.09, deep);
  m.box(KIRI, 0, h - 0.02, 0, w + 0.03, 0.04, deep + 0.03);
  for (const s of [-1, 1]) m.box(KIRI, s * (w / 2 - 0.018), h / 2, 0, 0.036, h - 0.06, deep);
  m.box(DARK, 0, h / 2, -0.03, w - 0.06, h - 0.1, deep - 0.08); // 奥の暗がり
  for (let c = 0; c <= cols; c++) m.box(KIRI, -0.44 + 0.11 * c, 0.56, f - 0.012, 0.011, 0.93, 0.024);
  for (let r = 0; r <= rows; r++) m.box(KIRI, 0, 0.1 + 0.115 * r, f - 0.012, 0.89, 0.011, 0.024);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (c === slot[0] && r === slot[1]) continue;
      const [x, y] = HYAKUMI.at(c, r);
      front(m, d, x, y, f, c + r * cols);
    }
  return done(k);
}
/** 引き出しの前板: 小さな環の引き手と、薬の名の紙。 */
function front(m, d, x, y, z, i) {
  m.box([0xb58a58, 0xad8250, 0xbb9160][(i * 7) % 3], x, y, z - 0.006, 0.097, 0.102, 0.012);
  if (d) {
    m.box(PAPER, x, y + 0.02, z + 0.0008, 0.02, 0.044, 0.0016);
    for (let j = 0; j < 3; j++) m.box(INK, x + 0.0012 * Math.sin(i * 5 + j * 2), y + 0.033 - 0.0125 * j, z + 0.0018, 0.0085 - 0.002 * ((i + j) % 2), 0.0088, 0.0008); // 縦に書いた薬の名
  }
  m.rod(IRON, [x, y - 0.012, z], [x, y - 0.012, z + 0.008], 0.007, 0.006, 6);
  if (d) m.line(IRON, [[x - 0.012, y - 0.014, z + 0.007], [x - 0.012, y - 0.03, z + 0.008], [x + 0.012, y - 0.03, z + 0.008], [x + 0.012, y - 0.014, z + 0.007]], 0.0022, 4);
}
/** 引き出し 1 つ。原点は前板のまん中・+z が前・+y が上。中に、刻んだ薬草。 */
export function makeHikidashi(o) {
  const k = kit(o),
    { m, d } = k;
  front(m, d, 0, 0, 0.006, 3);
  m.box(KIRI, 0, -0.044, -0.13, 0.09, 0.008, 0.25);
  for (const s of [-1, 1]) m.box(KIRI, s * 0.042, -0.004, -0.13, 0.007, 0.074, 0.25);
  m.box(KIRI, 0, -0.004, -0.252, 0.09, 0.074, 0.007);
  m.box(0x8b7a48, 0, -0.022, -0.128, 0.077, 0.036, 0.24);
  if (d) for (let i = 0; i < 26; i++) m.oval([HERB, 0x9a8a55, 0x7a6a3c][i % 3], 0.03 * Math.sin(i * 2.7), -0.002, -0.02 - ((i * 37) % 22) * 0.01, 0.009, 0.004, 0.012, 5);
  return done(k);
}

/** 薬の卓: 低い箱の机。薬壺 2 つ・紙の束・小さな竿秤の箱。幅 0.54（x）・奥行 0.3・高さ 0.2。原点は床のまん中。 */
export const TAKU = { w: 0.54, d: 0.3, h: 0.2 };
export function makeTaku(o) {
  const k = kit(o),
    { m, d } = k,
    { w, d: deep, h } = TAKU;
  m.box(WOOD, 0, h - 0.0125, 0, w, 0.025, deep);
  for (const s of [-1, 1]) m.box(DARK, s * (w / 2 - 0.03), (h - 0.025) / 2, 0, 0.022, h - 0.025, deep - 0.04);
  m.box(DARK, 0, 0.13, -deep / 2 + 0.03, w - 0.08, 0.06, 0.014);
  // 前のへりに薬壺（白い磁器に、藍の帯）と、紙の束
  for (const [x, r, t] of [[-0.2, 0.034, 0.075], [-0.125, 0.027, 0.06]]) {
    m.loft(WHITE, [[h, r * 0.72, r * 0.72, x, 0.1], [h + t * 0.45, r, r, x, 0.1], [h + t * 0.86, r * 0.92, r * 0.92, x, 0.1], [h + t, r * 0.66, r * 0.66, x, 0.1]], { count: d ? 14 : 7 });
    m.loft(0x35506e, [[h + t * 0.4, r * 1.012, r * 1.012, x, 0.1], [h + t * 0.56, r * 1.02, r * 1.02, x, 0.1]], { count: d ? 14 : 7 });
    m.loft(DARK, [[h + t, r * 0.74, r * 0.74, x, 0.1], [h + t + 0.012, r * 0.7, r * 0.7, x, 0.1], [h + t + 0.016, 0.004, 0.004, x, 0.1]], { count: d ? 12 : 7 });
  }
  for (let i = 0; i < 4; i++) m.box(i % 2 ? PAPER : 0xe2d8bd, 0.2 + 0.003 * Math.sin(i * 3), h + 0.003 + 0.005 * i, 0.09, 0.1, 0.005, 0.1);
  return done(k);
}
/** 薬の匙。原点はつまむ所・+z が匙の先。kona = 粉がのっているか。 */
export function makeSaji(o) {
  const k = kit(o),
    { group, m, d } = k;
  m.rod(0x9a7440, [0, 0, -0.085], [0, 0, 0.05], 0.0032, 0.0038, d ? 7 : 4);
  m.oval(0x9a7440, 0, -0.001, 0.066, 0.0125, 0.0045, 0.02, d ? 10 : 6);
  m.add(group);
  const top = node(group),
    p = new Parts(d, 2);
  p.oval(0x8d7c4a, 0, 0.005, 0.066, 0.0105, 0.006, 0.016, d ? 9 : 5);
  p.add(top);
  return { group, set: ({ kona = 0 } = {}) => void (top.visible = kona > 0.5) };
}
/** 薬包み。原点は紙のまん中（置いた面）・+y が上。set({ fold 0 = 広げた紙〜1 = 折った包み, kona 粉の山（0〜1） })。 */
export function makeYakuho({ detail = true } = {}) {
  const group = node(),
    geo = new THREE.BufferGeometry(),
    pos = new THREE.BufferAttribute(new Float32Array(10 * 3), 3),
    // 広げた正方形の 4 隅と、折ったあとの五角形の点
    open = [[-0.075, 0.0012, -0.075], [0.075, 0.0012, -0.075], [0.075, 0.0012, 0.075], [-0.075, 0.0012, 0.075], [0, 0.0012, 0.075]],
    shut = [[-0.036, 0.011, -0.02], [0.036, 0.011, -0.02], [0.036, 0.011, 0.012], [-0.036, 0.011, 0.012], [0, 0.011, 0.034]],
    C = new THREE.Color();
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 10 }, (_, i) => C.setHex(i % 2 ? PAPER : 0xdfd5ba).toArray()).flat(), 3));
  geo.setIndex([0, 3, 4, 0, 4, 1, 1, 4, 2, 5, 9, 8, 5, 6, 9, 6, 7, 9, 0, 1, 6, 0, 6, 5, 1, 2, 7, 1, 7, 6, 2, 4, 9, 2, 9, 7, 4, 3, 8, 4, 8, 9, 3, 0, 5, 3, 5, 8]);
  const sheet = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    heap = node(group),
    p = new Parts(detail, 3);
  sheet.castShadow = sheet.receiveShadow = true;
  sheet.frustumCulled = false;
  group.add(sheet);
  p.oval(0x8d7c4a, 0, 0, 0, 0.026, 0.013, 0.022, detail ? 10 : 6);
  p.add(heap);
  return {
    group,
    set({ fold = 0, kona = 0 } = {}) {
      for (let i = 0; i < 5; i++) {
        const q = open[i].map((v, n) => v + (shut[i][n] - v) * fold);
        pos.setXYZ(i, ...q);
        pos.setXYZ(i + 5, q[0], 0, q[2]);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      heap.visible = kona > 0.02 && fold < 0.5;
      heap.scale.setScalar(Math.max(0.01, 0.45 + 0.55 * kona));
    },
  };
}
/** 朱鞘の長刀と、刀掛け。原点は床のまん中・刀の長い向きが x（柄は −x の側）・刃は上。 */
export function makeAkasaya(o) {
  const k = kit(o),
    { m, d } = k,
    at = (t) => [-0.24 + 0.98 * t, 0.36 + 0.05 * (t - 0.42) ** 2 * 4 * 0.42, 0],
    n = d ? 12 : 5;
  m.box(INK, 0, 0.02, 0, 0.62, 0.04, 0.2);
  for (const s of [-1, 1]) {
    m.box(INK, s * 0.22, 0.18, -0.02, 0.03, 0.32, 0.05);
    m.box(INK, s * 0.22, 0.335, 0.012, 0.03, 0.022, 0.1);
    m.box(INK, s * 0.22, 0.352, 0.058, 0.03, 0.05, 0.016);
  }
  for (let i = 0; i < n; i++) m.rod(SHU, at(i / n), at((i + 1) / n), 0.0195 - (0.004 * i) / n, 0.0195 - (0.004 * (i + 1)) / n, d ? 9 : 5);
  m.rod(GOLD, at(0.97), at(1.005), 0.017, 0.0135, d ? 9 : 5);
  m.rod(INK, [-0.115, 0.366, 0.012], [-0.085, 0.364, 0.012], 0.0235, 0.0235, d ? 8 : 5); // 栗形
  if (d) m.line(INK, [[-0.1, 0.362, 0.03], [-0.03, 0.3, 0.05], [0.04, 0.345, 0.045], [0.1, 0.31, 0.05]], 0.006, 5); // 下緒
  m.rod(0x35302b, [-0.243, 0.383, 0], [-0.257, 0.384, 0], 0.042, 0.042, d ? 14 : 7); // 鍔
  m.rod(0x2b2a2e, [-0.257, 0.384, 0], [-0.545, 0.412, 0], 0.0168, 0.0158, d ? 8 : 5);
  if (d) for (let i = 0; i < 9; i++) { const t = 0.05 + i * 0.105; m.rod(0xb9aa86, [-0.257 - 0.288 * t, 0.384 + 0.028 * t, 0], [-0.257 - 0.288 * (t + 0.03), 0.384 + 0.028 * (t + 0.03), 0], 0.0176, 0.0176, 7); }
  m.rod(GOLD, [-0.543, 0.412, 0], [-0.558, 0.413, 0], 0.0178, 0.0165, d ? 8 : 5);
  return done(k);
}
/** 薬草を干した筵。幅 0.86（x）・奥行 0.58。 */
export function makeMushiro(o) {
  const k = kit(o),
    { m, d } = k;
  m.box(STRAW, 0, 0.004, 0, 0.86, 0.008, 0.58);
  if (d) for (let i = 0; i < 21; i++) m.box(i % 2 ? 0xb59a58 : 0xd0b679, -0.42 + 0.042 * i, 0.0088, 0, 0.012, 0.0014, 0.575);
  const tone = [0x6f7a45, 0x8a8a50, 0x5d6b3a, 0x94804a, 0x7a5a3a];
  for (let i = 0; i < (d ? 7 : 4); i++) {
    // 根もとを束ねた薬草を、並べて干す
    const x = -0.35 + i * (d ? 0.115 : 0.23), z = 0.03 * Math.sin(i * 2.4), c = tone[i % 5];
    m.rod(0xc9b27a, [x, 0.022, z - 0.17], [x + 0.004, 0.022, z - 0.155], 0.014, 0.014, 6);
    for (let j = 0; j < (d ? 7 : 3); j++) {
      const a = (j - 3) * 0.085, e = 0.26 + 0.07 * Math.sin(i * 3 + j * 2);
      m.rod(c, [x, 0.02, z - 0.17], [x + e * Math.sin(a) * 0.75, 0.014 + 0.012 * (j % 3), z - 0.17 + e], 0.004, 0.0015, 4);
      if (d) for (const u of [0.45, 0.65, 0.85]) m.oval(tone[(i + j) % 5], x + e * u * Math.sin(a) * 0.75 + 0.008 * Math.sin(j * 5 + u * 9), 0.018 + 0.012 * (j % 3), z - 0.17 + e * u, 0.012, 0.003, 0.018, 5);
    }
  }
  return done(k);
}
/** 小さな腰掛け（木の台）。高さ 0.26 m。 */
export const DAI = 0.26;
export function makeDai(o) {
  const k = kit(o),
    { m } = k;
  m.box(WOOD, 0, DAI - 0.016, 0, 0.36, 0.032, 0.25);
  for (const s of [-1, 1]) m.box(DARK, s * 0.14, (DAI - 0.032) / 2, 0, 0.024, DAI - 0.032, 0.21);
  m.box(DARK, 0, 0.09, 0, 0.27, 0.03, 0.022);
  return done(k);
}
/** 翼の骨にする竹と、束ねる縄。 */
export function makeTake(o) {
  const k = kit(o),
    { m, d } = k;
  for (let i = 0; i < 5; i++) {
    const x = -0.12 + 0.06 * i + 0.012 * Math.sin(i * 5), y = 0.02 + (i % 2 ? 0.03 : 0), L = 1.05 + 0.12 * Math.sin(i * 3);
    m.rod(i % 2 ? 0xb9a45c : 0x9fa05a, [x, y, -L], [x + 0.03 * Math.sin(i), y, L], 0.017, 0.012, d ? 7 : 4);
    if (d) for (let j = -3; j <= 3; j++) m.rod(0x8f8448, [x, y, j * 0.29], [x, y, j * 0.29 + 0.008], 0.0185, 0.0185, 7);
  }
  return done(k);
}

/** 作りかけの翼の片方。原点は付け根・+x が先・+z が前縁・+y が上。set({ grow 羽の付いた割合, droop 先の垂れ, fold })。 */
export function makeYokuin({ side = 1 } = {}) {
  // 翼の set は、自分の向きを書き換えるので、置き方を付ける外側の節で包む
  const w = makeTsubasa(side), group = node();
  group.add(w.group);
  return { group, set: (v = {}) => w.set({ d: [side, 0, 0], tw: 0, ...v }) };
}
/** 羽 1 枚（長さ 0.4 m。翼の雨覆いの羽と同じ大きさ）。原点は軸の根もと・+z が羽の先・+y が表。 */
export function makeUmo({ seed = 0 } = {}) {
  const group = node(),
    q = makeHane(1);
  void seed;
  q.scale.setScalar(1.66);
  q.rotation.y = Math.PI;
  q.position.z = 0.2;
  q.receiveShadow = true;
  group.add(q);
  return { group };
}
export const makeKagohane = () => {
  const group = node(),
    q = makeHaneKago();
  q.receiveShadow = true;
  group.add(q);
  return { group };
};
export const makeUmadai = () => {
  const group = node(),
    q = makeUma(0.62);
  q.receiveShadow = true;
  group.add(q);
  return { group };
};
/** 糸巻。原点は握る所。 */
export function makeItomaki(o) {
  const k = kit(o),
    { m, d } = k;
  m.rod(WOOD, [0, -0.04, 0], [0, 0.04, 0], 0.006, 0.006, d ? 7 : 4);
  m.rod(WHITE, [0, -0.02, 0], [0, 0.022, 0], 0.0145, 0.0145, d ? 10 : 6);
  return done(k);
}
/** 脱いだ履物の片方。原点は、足の裏の当たる所（床の上）。 */
export function makeNugi({ detail = true, side = 1, sole = 'zori' } = {}) {
  const k = kit({ detail });
  hakimono(k.m, side, sole);
  k.m.transform(0, (x, y, z) => [x, y + ANKLE + SOKO, z]);
  return done(k);
}
/** 伏せた樽と、木の箱（塀の向こうの踏み台）。tall は高さ。 */
export function makeTaru({ tall = 0.74, ...o } = {}) {
  const k = kit(o),
    { m, d } = k;
  m.loft(WOOD, [[0, 0.3, 0.3], [tall * 0.5, 0.285, 0.285], [tall, 0.255, 0.255]], { count: d ? 18 : 9 });
  m.loft(DARK, [[tall - 0.004, 0.25, 0.25], [tall, 0.25, 0.25], [tall + 0.001, 0.004, 0.004]], { count: d ? 18 : 9 });
  for (const y of [0.1, 0.62, 0.86]) m.loft(0xa98f55, [[tall * y, 0.303 - 0.045 * y, 0.303 - 0.045 * y], [tall * y + 0.028, 0.302 - 0.045 * y, 0.302 - 0.045 * y]], { count: d ? 18 : 9 });
  return done(k);
}
export function makeHako({ tall = 0.93, ...o } = {}) {
  const k = kit(o),
    { m } = k;
  m.box(WOOD, 0, tall / 2, 0, 0.5, tall, 0.46);
  for (const y of [0.04, 0.5, 0.96]) m.box(DARK, 0, tall * y, 0, 0.515, 0.05, 0.475);
  return done(k);
}
/** 握り飯。原点はまん中。set({ kui 食べた割合 })。 */
export function makeNigiri(o) {
  const k = kit(o),
    { group, m, d } = k,
    n = d ? 12 : 7;
  // 丸みのある三角。厚み 0.05
  const rim = (y, r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = r * (1 + 0.13 * Math.cos(3 * a)); return [q * Math.sin(a), y, q * Math.cos(a)]; });
  const rows = [[-0.024, 0.026], [-0.016, 0.037], [0.004, 0.0405], [0.018, 0.036], [0.026, 0.024]].map(([y, r]) => rim(y, r));
  rows.forEach((row, j) => { if (j) row.forEach((p, i) => m.face(0xf3efe4, rows[j - 1][i], rows[j - 1][(i + 1) % n], row[(i + 1) % n], p, 0.96 + 0.08 * ((i + j) % 2))); });
  for (const [j, s] of [[0, -1], [4, 1]]) for (let i = 0; i < n; i++) m.face(0xf6f2e8, [0, rows[j][0][1] + 0.002 * s, 0], rows[j][i], rows[j][(i + 1) % n]);
  if (d) for (let i = 0; i < 9; i++) m.oval(0x4a3b2c, 0.024 * Math.sin(i * 2.3), 0.0265, 0.024 * Math.cos(i * 3.1), 0.0022, 0.0012, 0.0032, 4); // 胡麻
  m.add(group);
  return { group, set: ({ kui = 0 } = {}) => group.children[0].scale.set(1 - 0.35 * kui, 1 - 0.3 * kui, Math.max(0.05, 1 - 0.8 * kui)) };
}
/** 飯櫃（ふたを取って、飯が見える）。直径 0.3・高さ 0.19。ふたは、わきに立て掛ける。 */
export function makeOhitsu(o) {
  const k = kit(o),
    { m, d } = k,
    c = d ? 20 : 10;
  m.loft(0xc9a26a, [[0, 0.135, 0.135], [0.19, 0.15, 0.15], [0.19, 0.136, 0.136], [0.1, 0.13, 0.13]], { count: c });
  for (const y of [0.035, 0.14]) m.loft(0xa98f55, [[y, 0.141 + 0.075 * y, 0.141 + 0.075 * y], [y + 0.018, 0.143 + 0.075 * y, 0.143 + 0.075 * y]], { count: c });
  m.loft(0xf3efe4, [[0.12, 0.131, 0.131], [0.152, 0.1, 0.1], [0.165, 0.045, 0.045], [0.167, 0.003, 0.003]], { count: c });
  return done(k);
}
/** 平たい盆（径 0.34）に、竹の皮を敷いた物。 */
export function makeObon(o) {
  const k = kit(o),
    { m, d } = k,
    c = d ? 26 : 12;
  m.loft(0x5a2a22, [[0, 0.15, 0.15], [0.008, 0.165, 0.165], [0.026, 0.172, 0.172], [0.026, 0.166, 0.166], [0.011, 0.158, 0.158], [0.011, 0.004, 0.004]], { count: c });
  m.box(0xc9b27a, 0.01, 0.0145, 0, 0.21, 0.004, 0.13);
  if (d) for (let i = -2; i <= 2; i++) m.box(0xa98f55, 0.01, 0.0172, i * 0.024, 0.21, 0.001, 0.004);
  return done(k);
}
/** 子を背負う紐: 背の子の尻から、背負う人の胸へ回す。原点は、胸の高さ（y = 1.06）の、体のまん中・+z が前。 */
export function makeObuhimo(o) {
  const k = kit(o),
    { m, d } = k,
    c = d ? 26 : 12;
  m.loft(0x7b4a34, [[-0.1, 0.17, 0.212, 0, -0.084], [-0.085, 0.18, 0.222, 0, -0.084], [-0.012, 0.182, 0.225, 0, -0.086], [0.005, 0.173, 0.215, 0, -0.086]], { count: c });
  for (const s of [-1, 1]) m.line(0x7b4a34, [[0.11 * s, 0.24, -0.07], [0.125 * s, 0.215, 0.05], [0.07 * s, 0.1, 0.135], [0.0, -0.02, 0.166]], 0.0135, 5);
  m.rod(0x7b4a34, [-0.03, -0.045, 0.166], [0.03, -0.045, 0.166], 0.02, 0.02, 7);
  return done(k);
}

// ---- 岡谷家の夜 ----
/** 枕屏風: 枕もとに立てる、背の低い 2 枚折り。長い向きが z・折り目が原点。 */
export function makeMakurabyobu(o) {
  const k = kit(o),
    { m, d } = k,
    H = 0.52,
    W = 0.5,
    a = 0.3; // 折れの角（片側）
  for (const s of [-1, 1]) {
    const at = (u, y, t = 0) => [Math.sin(a) * u + s * Math.cos(a) * t, y, s * Math.cos(a) * u - Math.sin(a) * t],
      board = (c, u0, u1, y0, y1, t) => {
        const p = [at(u0, y0, t), at(u1, y0, t), at(u1, y1, t), at(u0, y1, t)], q = [at(u0, y0, -t), at(u1, y0, -t), at(u1, y1, -t), at(u0, y1, -t)];
        m.face(c, ...p), m.face(c, ...p.slice().reverse()), m.face(c, ...q), m.face(c, ...q.slice().reverse());
      };
    board(0xcfc09a, 0.02, W - 0.02, 0.05, H - 0.02, 0.006);
    for (const [u0, u1, y0, y1] of [[0, W, 0, 0.022], [0, W, H - 0.022, H], [0, 0.02, 0, H], [W - 0.02, W, 0, H]]) board(DARK, u0, u1, y0, y1, 0.011);
    if (d) for (let i = 0; i < 9; i++) board(i % 3 ? 0xa39a72 : 0x8f8a66, 0.05 + 0.047 * i, 0.062 + 0.047 * i, 0.06, 0.12 + 0.05 * ((i * 5) % 4) + 0.03 * (s > 0 ? 1 : 0), 0.0068); // 下絵の、あしの葉
  }
  return done(k);
}
/** 敷き布団と箱枕。頭の側が -z・足の側が +z。原点は、布団のまん中の床。 */
export const FUTON = { w: 0.92, l: 1.82, h: 0.085, makura: -0.56 };
export function makeShikibuton(o) {
  const k = kit(o),
    { m, d } = k,
    { w, l, h, makura } = FUTON,
    n = d ? 13 : 5;
  for (let i = 0; i < n; i++) {
    const x = (u) => (u / n - 0.5) * w, y = (u) => h * (0.72 + 0.28 * Math.sqrt(Math.max(0, Math.sin((Math.PI * u) / n)))), c = i % 3 === 1 ? 0x8f8a7c : 0x5d6472; // 縞
    const p = (u, z, v) => [x(u), v, z];
    m.face(c, p(i, l / 2, y(i)), p(i + 1, l / 2, y(i + 1)), p(i + 1, -l / 2, y(i + 1)), p(i, -l / 2, y(i)));
    for (const s of [-1, 1]) {
      const q = [p(i, (s * l) / 2, 0), p(i + 1, (s * l) / 2, 0), p(i + 1, (s * l) / 2, y(i + 1)), p(i, (s * l) / 2, y(i))];
      m.face(c, ...(s > 0 ? q : q.reverse()), 0.8);
    }
  }
  for (const s of [-1, 1]) {
    const y = h * 0.72, q = [[(s * w) / 2, 0, l / 2], [(s * w) / 2, 0, -l / 2], [(s * w) / 2, y, -l / 2], [(s * w) / 2, y, l / 2]];
    m.face(0x5d6472, ...(s > 0 ? q : q.reverse()), 0.8);
  }
  // 箱枕: 木の台に、くくり枕を載せる
  m.box(DARK, 0, h + 0.02, makura, 0.23, 0.05, 0.105);
  m.rod(0x7a4a4a, [-0.105, h + 0.064, makura], [0.105, h + 0.064, makura], 0.03, 0.03, d ? 10 : 6);
  for (const s of [-1, 1]) m.rod(WHITE, [s * 0.1055, h + 0.064, makura], [s * 0.108, h + 0.064, makura], 0.023, 0.012, d ? 10 : 6);
  return done(k);
}
/**
 * 夜着（袖の付いた、綿入れの掛け具）。敷き布団と同じ原点・向き。
 * set({ mi: 中に寝ている人のふくらみ 0〜1・ashi: 足の側だけのふくらみ 0〜1・mekuri: 襟もとから足のほうへ、めくり返した割合 0〜1・iki: 息の上下（m） })
 */
export function makeYogi({ detail = true, seed = 0, tall = 1 } = {}) {
  const group = node(),
    NU = detail ? 26 : 12,
    NV = detail ? 18 : 8,
    TOP = -0.545, // 襟の所（首もと）
    END = 0.98,
    LONG = END - TOP,
    SODE = 0.44, // 袖の丈の分
    pos = new Float32Array((NU + 1) * (NV + 1) * 3),
    col = new Float32Array(pos.length),
    idx = [],
    geo = new THREE.BufferGeometry(),
    c = new THREE.Color();
  const wide = (s) => (s < SODE ? 0.76 : 0.76 - 0.18 * Math.min(1, (s - SODE) / 0.07));
  for (let i = 0; i <= NU; i++)
    for (let j = 0; j <= NV; j++) {
      const s = (i / NU) * LONG, v = (j / NV) * 2 - 1, x = v * wide(s);
      c.set(s < 0.1 && Math.abs(x) < 0.3 ? 0x1d1b20 : Math.abs(x) > 0.55 && s < SODE ? 0x3c4a68 : (j + (seed % 3)) % 3 === 0 ? 0x6f7f9c : 0x46567a).convertSRGBToLinear(); // 黒い襟・袖・縞
      col.set([c.r, c.g, c.b], (i * (NV + 1) + j) * 3);
      if (i < NU && j < NV) {
        const a = i * (NV + 1) + j, b = a + NV + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  group.add(mesh);
  // 寝ている体の高さ（足の付け根が z = 0.03 のあたり）
  const karada = (z) => {
      const q = z / tall;
      return 0.3 * Math.exp(-((q / 0.66) ** 8)) + 0.2 * Math.exp(-(((q - 0.74) / 0.12) ** 2)); // 着物の裾の山まで隠れる高さ
    },
    haba = (z) => (z < 0.05 ? 0.33 : 0.33 - 0.1 * Math.min(1, (z - 0.05) / 0.5));
  let was = '';
  function set({ mi = 0, ashi = mi, mekuri = 0, iki = 0 } = {}) {
    const key = `${mi.toFixed(3)}/${ashi.toFixed(3)}/${mekuri.toFixed(3)}/${iki.toFixed(4)}`;
    if (key === was) return;
    was = key;
    const fold = 0.86 * mekuri, // めくった長さ（襟から）
      R = 0.035,
      bed = (x) => { const a = Math.abs(x); return a < FUTON.w / 2 ? FUTON.h * (0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - (a / (FUTON.w / 2)) ** 2))) : FUTON.h * 0.72 * Math.max(0, 1 - (a - FUTON.w / 2) / 0.05); },
      top = (x, z) => {
        const k = z < 0.02 ? mi : z > 0.12 ? ashi : mi + ((ashi - mi) * (z - 0.02)) / 0.1, w = haba(z), b = Math.max(0, 1 - (Math.abs(x) / (w + 0.12)) ** 2.4);
        return bed(x) + 0.032 + k * (karada(z) + iki * Math.exp(-(((z + 0.25) / 0.22) ** 2))) * b + 0.006 * Math.sin(z * 17 + x * 9);
      };
    for (let i = 0; i <= NU; i++)
      for (let j = 0; j <= NV; j++) {
        const s = (i / NU) * LONG, v = (j / NV) * 2 - 1, x = v * wide(s), line = TOP + fold; // 折り目の所
        let z = TOP + s, y;
        if (z >= line) y = top(x, z);
        else {
          const back = line - z, turn = Math.min(1, back / (Math.PI * R)); // 折り目の丸み
          z = back < Math.PI * R ? line - R * Math.sin(Math.PI * turn) : line + (back - Math.PI * R);
          y = top(x, Math.max(z, line)) + R * (1 - Math.cos(Math.PI * turn)) + (back > Math.PI * R ? 0.012 * Math.sin(x * 11 + z * 6) : 0);
        }
        pos.set([x, y, z], (i * (NV + 1) + j) * 3);
      }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
  set();
  return { group, set };
}
/** 筆。持つ所が原点・+y が軸の上。 */
export function makeFude(o) {
  const k = kit(o),
    { m, d } = k;
  m.rod(0xb79a5e, [0, -0.062, 0], [0, 0.135, 0], 0.0048, 0.0044, d ? 8 : 5);
  m.rod(0xe6dfcc, [0, -0.062, 0], [0, -0.078, 0], 0.0046, 0.0052, d ? 8 : 5);
  m.rod(INK, [0, -0.078, 0], [0, -0.1, 0], 0.0052, 0.0008, d ? 8 : 5);
  return done(k);
}
/** 机の上に開いた本。読む人から見て、左の丁（+x）を右（-x）へめくる。set({ page: 0〜1 })。原点は、背のまん中の下・+z が向こう。 */
export function makeHon(o) {
  const v = makeHirakibon(o),
    leaf = node(v.group, 0, 0.012, 0),
    m = new Parts(o?.detail ?? true, 0),
    n = 5;
  for (let i = 0; i < n; i++) {
    const p = (u, z) => [0.004 + 0.12 * u, 0.013 * Math.sin(Math.PI * u), z], a = p(i / n, -0.089), b = p((i + 1) / n, -0.089), c = p((i + 1) / n, 0.089), d = p(i / n, 0.089);
    m.face(PAPER, d, c, b, a);
    m.face(PAPER, a, b, c, d);
    if (i) for (const s of [1, -1]) m.box(0x4a443c, p(i / n, 0)[0], p(i / n, 0)[1] + 0.0014 * s, 0.004 * (i % 3), 0.0042, 0.0008, 0.13);
  }
  m.add(leaf);
  return { group: v.group, set: ({ page = 0 } = {}) => ((leaf.rotation.z = Math.PI * page), (leaf.visible = page > 0.002 && page < 0.998)) };
}
/** 書いている紙（半紙）と文鎮。右の行から、上から下へ字が増える。set({ n: 0〜1 })。+z が向こう（紙の上）。 */
export function makeKakimono(o) {
  const k = kit(o),
    { group, m, d } = k,
    LINES = 5;
  m.box(PAPER, 0, 0.002, 0, 0.24, 0.003, 0.32);
  m.box(IRON, 0, 0.012, 0.142, 0.2, 0.018, 0.018);
  m.add(group);
  const lines = Array.from({ length: LINES }, (_, i) => {
    const g = node(group, -0.088 + 0.044 * i, 0.0042, 0.118), q = new Parts(d, i), n = d ? 9 : 4;
    for (let j = 0; j < n; j++) {
      const z = (-(j + 0.5) / n) * 0.225;
      q.box(INK, 0.003 * Math.sin(j * 2.3 + i), 0, z, 0.011 + 0.004 * ((j * 3 + i) % 3), 0.0008, 0.0035);
      q.box(INK, 0.003 * Math.sin(j * 1.7 + i), 0, z - 0.006, 0.0035, 0.0008, 0.014);
    }
    q.add(g);
    return g;
  });
  return { group, set: ({ n = 0 } = {}) => lines.forEach((g, i) => { const v = Math.min(1, Math.max(0, n * LINES - i)); g.visible = v > 0.01; g.scale.z = Math.max(0.01, v); }) };
}
/** 縫いかけの布と、糸の付いた針。布の長い向きが x・縫い目が z = 0。set({ hari: 針の所（布の座標）か null, ito: 糸があるか, tatami: 二つ折り 0〜1 })。糸は、縫い目の NUIME から出る。 */
export const NUIME = [0.03, 0.004, 0];
export function makeNuno(o) {
  const k = kit(o),
    { group, d } = k,
    n = d ? 16 : 6;
  const half = (sx) => {
    const g = node(group), q = new Parts(d, 1), pt = (i, z) => [sx * (i / n) * 0.25, 0.007 * Math.cos(i * 0.9) - 0.007 - (0.09 * (i / n)) ** 2 - 1.4 * z * z, z];
    for (let i = 0; i < n; i++) for (let j = -2; j < 2; j++) { const a = pt(i, j * 0.085), b = pt(i + 1, j * 0.085), c = pt(i + 1, (j + 1) * 0.085), e = pt(i, (j + 1) * 0.085); for (const v of [[a, b, c, e], [e, c, b, a]]) q.face(j === 0 || j === -1 ? 0x7a4a58 : 0x8a5a66, ...v, i % 4 ? 1 : 0.86); }
    q.box(WHITE, sx * 0.125, 0.002, 0, 0.25, 0.0012, 0.003);
    q.add(g);
    return g;
  };
  const [migi, hidari] = [half(-1), half(1)], needle = node(group), q = new Parts(d, 2), ito = node(group, ...NUIME), p = new Parts(d, 3);
  q.rod(0xb9bcc4, [-0.018, 0, 0], [0.018, 0, 0], 0.0011, 0.0008, 4);
  q.add(needle);
  p.rod(WHITE, [0, 0, 0], [0, 1, 0], 0.0011, 0.0011, 3);
  p.add(ito);
  const saki = ito.clone(), b = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), haru = (o, from, to) => { o.position.copy(from); c.copy(to).sub(from); o.scale.y = Math.max(0.004, c.length()); if (c.lengthSq() > 1e-7) o.quaternion.setFromUnitVectors(up, c.normalize()); };
  group.add(saki);
  return {
    group,
    set: ({ hari = null, ito: has = true, tatami = 0 } = {}) => {
      hidari.rotation.z = -Math.PI * 0.97 * tatami; // 縫う人から遠い側（-y）へ折る
      hidari.position.y = -0.012 * tatami;
      needle.visible = !!hari;
      ito.visible = saki.visible = !!hari && has;
      if (!hari) return;
      needle.position.set(...hari);
      // 糸は、遠くへ引いたときは、体の前（+z）へたわませる
      const from = new THREE.Vector3(...NUIME), far = b.set(...hari).distanceTo(from), mid = from.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0, 0.75 * Math.max(0, far - 0.33)));
      haru(ito, from, mid);
      haru(saki, mid, b);
      needle.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), c);
      void migi;
    },
  };
}
