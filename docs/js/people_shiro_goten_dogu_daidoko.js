// 台所と勝手・長屋の道具の形（three.js）: かまど・囲炉裏と自在鉤・火吹竹・膳・水甕・盤台と魚・釣瓶・薪など。
//
// 原点は、置く物は底のまん中・+z が使う人の向こう、手に持つ物は持つ所。長さは m。江戸後期の、ふつうの台所の道具の姿で、館林の御殿の台所を書いた資料は、間取図の「土間」と囲炉裏の印のほかに見つかっていない。
import * as THREE from 'three';
import { Parts, node } from './street_props.js';

const KI = 0x9a7146,
  FURUKI = 0x5a4230,
  TSUCHI = 0x9b8363,
  SUSU = 0x2a2624,
  TETSU = 0x3a3836,
  TAKE = 0xb59f5e,
  kit = ({ detail = true, seed = 0 } = {}) => ({ group: node(), m: new Parts(detail, seed), d: detail }),
  done = ({ group, m }, more = {}) => (m.add(group), { group, ...more });
const mori = (m, c, x, y, z, w, h, l, r = 0.03) => {
  const p = (k, v) => [[-w / 2 + k, v, -l / 2 + k], [w / 2 - k, v, -l / 2 + k], [w / 2 - k, v, l / 2 - k], [-w / 2 + k, v, l / 2 - k]].map(([a, b, e]) => [x + a, y + b, z + e]), a = p(0, 0), b = p(r * 0.4, h * 0.75), e = p(r, h);
  for (const [q, s] of [[a, b], [b, e]]) for (let i = 0; i < 4; i++) m.face(c, q[i], s[i], s[(i + 1) % 4], q[(i + 1) % 4]);
  m.face(c, e[0], e[3], e[2], e[1]);
};
/** 火の色の面（自分で光る）。 */
const hi = (group, pts) => {
  const g = new THREE.BufferGeometry(), P = pts.flat(2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff8a3a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  group.add(m);
  return m;
};
/** 三つ口のかまど（へっつい）と、釜 2 つ・鍋 1 つ。長い向きが x・焚き口は −z。set({ hi: 火の強さ 0〜1, futa: まん中の釜の蓋を取っているか })。 */
export function makeKamado(o) {
  const { group, m, d } = kit(o), n = d ? 18 : 9, X = [-0.68, 0, 0.68];
  mori(m, TSUCHI, 0, 0, 0, 2.2, 0.58, 0.82, 0.07);
  for (const x of X) {
    m.face(SUSU, [x - 0.15, 0.02, -0.408], [x + 0.15, 0.02, -0.408], [x + 0.14, 0.27, -0.402], [x - 0.14, 0.27, -0.402]);
    m.rod(0x857057, [x, 0.575, 0], [x, 0.592, 0], 0.235, 0.225, n);
  }
  const kama = (x, r, h) => m.loft(TETSU, [[0.5, r * 0.9, r * 0.9, x], [0.585, r * 1.02, r * 1.02, x], [0.592, r * 1.28, r * 1.28, x], [0.604, r * 1.28, r * 1.28, x], [0.608, r, r, x], [0.6 + h, r * 0.92, r * 0.92, x], [0.6 + h + 0.012, r * 0.97, r * 0.97, x]], { count: n });
  kama(-0.68, 0.2, 0.16);
  kama(0, 0.22, 0.19);
  m.loft(TETSU, [[0.53, 0.15, 0.15, 0.68], [0.59, 0.2, 0.2, 0.68], [0.68, 0.215, 0.215, 0.68], [0.685, 0.2, 0.2, 0.68], [0.64, 0.18, 0.18, 0.68]], { count: n });
  m.rod(0x8a8f6a, [0.68, 0.648, 0], [0.68, 0.652, 0], 0.185, 0.185, n);
  m.rod(0xf0ebdd, [0, 0.752, 0], [0, 0.758, 0], 0.19, 0.19, n);
  const futa = (x, y, r, p = m) => { p.rod(KI, [x, y, 0], [x, y + 0.024, 0], r, r, n); for (const z of [-0.09, 0.09]) p.box(FURUKI, x, y + 0.04, z, r * 1.75, 0.034, 0.03); };
  futa(-0.68, 0.772, 0.2);
  const f = node(group), q = new Parts(d, 1);
  futa(0, 0.803, 0.222, q);
  q.add(f);
  const fire = X.slice(0, 2).map((x) => hi(group, [-0.09, 0, 0.09].flatMap((a) => [[[x + a - 0.045, 0.03, -0.36], [x + a + 0.045, 0.03, -0.36], [x + a * 0.6, 0.2, -0.33]]])));
  m.add(group);
  return { group, set: ({ hi: k = 0.6, futa: on = true } = {}) => { f.visible = on; fire.forEach((g, i) => { g.scale.y = 0.55 + 0.75 * k * (0.85 + 0.15 * Math.sin(k * 37 + i * 2)); g.material.opacity = 0.55 + 0.4 * k; }); } };
}
/** 釜の蓋（手に持つ）。原点は、蓋のまん中の下。 */
export function makeFuta(o) {
  const k = kit(o), { m, d } = k;
  m.rod(KI, [0, 0, 0], [0, 0.024, 0], 0.222, 0.222, d ? 18 : 9);
  for (const z of [-0.09, 0.09]) m.box(FURUKI, 0, 0.04, z, 0.39, 0.034, 0.03);
  return done(k);
}
/** 火吹竹。原点は握る所・+z が先。 */
export function makeHifukidake(o) {
  const k = kit(o), { m, d } = k;
  m.rod(TAKE, [0, 0, -0.3], [0, 0, 0.32], 0.015, 0.013, d ? 8 : 5);
  if (d) for (const z of [-0.18, 0.02, 0.2]) m.rod(0x9d8848, [0, 0, z], [0, 0, z + 0.012], 0.0165, 0.0165, 8);
  return done(k);
}
/** 囲炉裏（板敷に切った炉）と、自在鉤に掛けた鍋。原点は炉のまん中の床。set({ hi, yure }) は火の強さと鍋の揺れ。 */
export function makeIrori({ takasa = 2.4, ...o } = {}) {
  const { group, m, d } = kit(o), n = d ? 18 : 9, W = 0.92;
  for (const s of [-1, 1]) (m.box(FURUKI, (s * W) / 2, 0.012, 0, 0.11, 0.05, W + 0.11), m.box(FURUKI, 0, 0.012, (s * W) / 2, W, 0.05, 0.11));
  m.box(0xb9b2a4, 0, 0.008, 0, W - 0.1, 0.01, W - 0.1);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; m.rod(SUSU, [0.06 * Math.cos(a), 0.05, 0.06 * Math.sin(a)], [0.3 * Math.cos(a), 0.028, 0.3 * Math.sin(a)], 0.026, 0.03, d ? 7 : 4); }
  const fire = hi(group, [0, 1, 2, 3].map((i) => { const a = i * 1.57, c = Math.cos(a), s = Math.sin(a); return [[0.1 * c - 0.05 * s, 0.03, 0.1 * s + 0.05 * c], [0.1 * c + 0.05 * s, 0.03, 0.1 * s - 0.05 * c], [0.02 * c, 0.26, 0.02 * s]]; }));
  m.add(group);
  const g = node(group, 0, takasa), q = new Parts(d, 1), y = 0.38 - takasa;
  q.rod(TAKE, [0, 0, 0], [0, y + 0.72, 0], 0.026, 0.024, d ? 8 : 5);
  q.rod(TETSU, [0, y + 0.72, 0], [0, y + 0.36, 0], 0.008, 0.008, 5);
  q.box(FURUKI, 0.05, y + 0.78, 0, 0.26, 0.05, 0.03);
  q.line(TETSU, [[-0.21, y + 0.14, 0], [-0.17, y + 0.3, 0], [0, y + 0.37, 0], [0.17, y + 0.3, 0], [0.21, y + 0.14, 0]], 0.0065, 5);
  q.loft(TETSU, [[y - 0.06, 0.12, 0.12], [y - 0.02, 0.19, 0.19], [y + 0.1, 0.215, 0.215], [y + 0.145, 0.205, 0.205], [y + 0.14, 0.19, 0.19], [y + 0.09, 0.19, 0.19]], { count: n });
  q.rod(0x9a7a4a, [0, y + 0.1, 0], [0, y + 0.104, 0], 0.19, 0.19, n);
  if (d) for (let i = 0; i < 9; i++) q.oval([0x8fa05a, 0xd8d2bc, 0xc98a4a][i % 3], 0.13 * Math.cos(i * 2.4) * Math.sqrt(i / 9), y + 0.108, 0.13 * Math.sin(i * 2.4) * Math.sqrt(i / 9), 0.022, 0.008, 0.018);
  q.add(g);
  return { group, set: ({ hi: k = 0.6, yure = 0 } = {}) => { fire.scale.set(1, 0.6 + 0.7 * k, 1); fire.material.opacity = 0.5 + 0.4 * k; g.rotation.z = yure; } };
}
/** 杓子。原点は握る所・+z が先（汁をすくう椀は下向きに付く）。 */
export function makeShakushi(o) {
  const k = kit(o), { m, d } = k, n = d ? 12 : 6;
  m.rod(KI, [0, 0, -0.1], [0, -0.02, 0.27], 0.0095, 0.009, d ? 7 : 4);
  m.loft(KI, [[-0.06, 0.02, 0.02, 0, 0.31], [-0.045, 0.042, 0.042, 0, 0.31], [-0.015, 0.05, 0.05, 0, 0.31], [-0.017, 0.044, 0.044, 0, 0.31], [-0.042, 0.034, 0.034, 0, 0.31]], { count: n });
  return done(k);
}
/** 足付きの膳（黒い縁の朱の面）に、椀と皿。原点は面の下のまん中・高さ 0.13 の足が下に出る。 */
export function makeZen({ kara = false, ...o } = {}) {
  const k = kit(o), { m, d } = k, n = d ? 14 : 7;
  m.box(0x1d1614, 0, 0.012, 0, 0.36, 0.022, 0.36);
  m.box(0x7e2318, 0, 0.0245, 0, 0.33, 0.003, 0.33);
  for (const s of [-1, 1]) (m.box(0x1d1614, s * 0.178, 0.028, 0, 0.012, 0.032, 0.36), m.box(0x1d1614, 0, 0.028, s * 0.178, 0.36, 0.032, 0.012), m.box(0x1d1614, s * 0.14, -0.065, 0, 0.018, 0.13, 0.26));
  if (!kara) {
    const wan = (x, z, r, c, f) => (m.loft(c, [[0.026, r * 0.5, r * 0.5, x, z], [0.034, r * 0.55, r * 0.55, x, z], [0.066, r, r, x, z], [0.072, r * 1.02, r * 1.02, x, z], [0.066, r * 0.9, r * 0.9, x, z]], { count: n }), m.rod(f, [x, 0.062, z], [x, 0.065, z], r * 0.88, r * 0.88, n));
    wan(0.085, -0.085, 0.058, 0x1d1614, 0xf0ebdd);
    wan(-0.085, -0.085, 0.056, 0x7e2318, 0x8a6a3a);
    m.loft(0xcfd3cc, [[0.026, 0.03, 0.03, 0, 0.09], [0.034, 0.075, 0.055, 0, 0.09], [0.036, 0.07, 0.05, 0, 0.09]], { count: n });
    m.oval(0x9a6a3a, 0, 0.044, 0.09, 0.055, 0.012, 0.022);
  }
  return done(k);
}
/** 水甕。set(k) は水の深さ（0〜1）。 */
export function makeMizugame({ detail = true, seed = 0 } = {}) {
  const { group, m, d } = kit({ detail, seed }), n = d ? 22 : 10;
  m.loft(0x6b4a34, [[0, 0.2, 0.2], [0.2, 0.33, 0.33], [0.5, 0.39, 0.39], [0.74, 0.35, 0.35], [0.78, 0.37, 0.37], [0.8, 0.36, 0.36], [0.78, 0.32, 0.32], [0.5, 0.34, 0.34]], { count: n });
  m.add(group);
  const w = node(group), q = new Parts(d, 1);
  q.rod(0x5d7a80, [0, -0.002, 0], [0, 0, 0], 0.335, 0.335, n);
  q.add(w);
  return { group, set: (k = 0.7) => (w.position.y = 0.42 + 0.3 * k) };
}
/** 盤台（浅い桶）に、鯉と鮒。sakana は魚の数。 */
export function makeBandai({ sakana = 4, ...o } = {}) {
  const k = kit(o), { m, d } = k, n = d ? 22 : 10;
  m.loft(KI, [[0, 0.3, 0.22], [0.15, 0.325, 0.245], [0.15, 0.3, 0.22], [0.05, 0.29, 0.21]], { count: n });
  for (const y of [0.03, 0.11]) m.loft(0x6e5334, [[y, 0.309 + 0.12 * y, 0.229 + 0.12 * y], [y + 0.014, 0.311 + 0.12 * y, 0.231 + 0.12 * y]], { count: n });
  m.rod(0x64808a, [0, 0.075, 0], [0, 0.077, 0], 0.25, 0.22, n);
  for (let i = 0; i < sakana; i++) {
    const a = 0.5 * Math.sin(i * 2.2), z = -0.11 + (0.22 * (i + 0.5)) / sakana, from = m.positions.length;
    uo(m, i % 2 ? 0x59604a : 0x4a4436, i % 2 ? 0.75 : 1);
    m.transform(from, (x, y, w) => [x * Math.cos(a) + w * Math.sin(a) + 0.03 * Math.cos(i * 3), y + 0.1, w * Math.cos(a) - x * Math.sin(a) + z]);
  }
  return done(k);
}
/** 魚 1 尾（頭が +x）。 */
const uo = (m, c, s) => {
  const n = m.detail ? 9 : 5;
  const R = [[-0.13, 0.012], [-0.08, 0.026], [0, 0.043], [0.08, 0.037], [0.13, 0.017], [0.145, 0.004]];
  for (let i = 1; i < R.length; i++) {
    const [x0, r0] = R[i - 1], [x1, r1] = R[i];
    for (let j = 0; j < n; j++) {
      const p = (x, r, a) => [x * s, Math.sin((a / n) * 6.2832) * r * s, Math.cos((a / n) * 6.2832) * r * 0.55 * s];
      m.face(j / n > 0.5 ? 0xc9b98a : c, p(x0, r0, j), p(x1, r1, j), p(x1, r1, j + 1), p(x0, r0, j + 1));
    }
  }
  m.face(c, [-0.12 * s, 0, 0], [-0.2 * s, 0.045 * s, 0], [-0.18 * s, 0, 0], [-0.2 * s, -0.045 * s, 0]);
  m.face(c, [0.03 * s, 0.038 * s, 0], [-0.02 * s, 0.07 * s, 0], [-0.07 * s, 0.03 * s, 0]);
};
export function makeUo({ s = 1, iro = 0x4a4436, ...o } = {}) {
  const k = kit(o);
  uo(k.m, iro, s);
  return done(k);
}
/** 荷かご 1 つ（青物）。goods: 'na' 菜・'imo' 芋・null 空。縄の手が付く。 */
export function makeNikago({ goods = 'na', ...o } = {}) {
  const k = kit(o), { m, d } = k, n = d ? 18 : 9;
  m.loft(TAKE, [[0, 0.17, 0.17], [0.06, 0.21, 0.21], [0.24, 0.24, 0.24], [0.24, 0.225, 0.225], [0.12, 0.2, 0.2]], { count: n });
  if (d) for (const y of [0.05, 0.11, 0.17]) m.loft(0x8f7a44, [[y, 0.206 + 0.15 * y, 0.206 + 0.15 * y], [y + 0.012, 0.208 + 0.15 * y, 0.208 + 0.15 * y]], { count: n });
  for (let i = 0; goods && i < (d ? 16 : 6); i++) {
    const a = i * 2.4, r = 0.17 * Math.sqrt((i + 0.5) / 16), x = r * Math.cos(a), z = r * Math.sin(a);
    if (goods === 'na') (m.rod(0xe8e6d4, [x, 0.16, z], [x * 1.1, 0.24, z * 1.1], 0.02, 0.016, 5), m.oval(i % 3 ? 0x4f7a34 : 0x6a8f42, x * 1.25, 0.29, z * 1.25, 0.055, 0.045, 0.055));
    else m.oval(0x7a5a3c, x, 0.2 + 0.02 * (i % 2), z, 0.036, 0.028, 0.031);
  }
  for (const s of [-1, 1]) m.line(0xa98f55, [[s * 0.235, 0.22, 0], [s * 0.16, 0.42, 0], [0, 0.56, 0]], 0.008, 4);
  return done(k);
}
/** 薪 1 本（割る前の丸太）。原点は下の切り口のまん中・+y が上。waru は割った片方。 */
export function makeMaruta({ waru = false, ...o } = {}) {
  const k = kit(o), { m, d } = k, n = d ? 12 : 6;
  if (!waru) (m.rod(0x6b4c34, [0, 0, 0], [0, 0.348, 0], 0.078, 0.078, n), m.rod(0xc9a06a, [0, 0.347, 0], [0, 0.35, 0], 0.07, 0.07, n));
  else {
    const p = (i, y) => [0.078 * Math.sin((Math.PI * i) / n), y, 0.078 * Math.cos((Math.PI * i) / n)];
    for (let i = 0; i < n; i++) (m.face(0x6b4c34, p(i, 0), p(i + 1, 0), p(i + 1, 0.348), p(i, 0.348)), m.face(0xc9a06a, p(i, 0.348), p(i + 1, 0.348), [0, 0.348, 0]), m.face(0xc9a06a, p(i, 0), p(i + 1, 0), [0, 0, 0]));
    m.face(0xd2ab74, [0, 0, -0.078], [0, 0, 0.078], [0, 0.348, 0.078], [0, 0.348, -0.078]);
  }
  return done(k);
}
/** 釣瓶の桶と、上へ延びる縄。原点は桶の底・縄の長さは set({ nawa })。 */
export function makeTsurubeoke({ detail = true, seed = 0 } = {}) {
  const { group, m, d } = kit({ detail, seed }), n = d ? 14 : 7;
  m.loft(KI, [[0, 0.1, 0.1], [0.2, 0.125, 0.125], [0.2, 0.112, 0.112], [0.1, 0.1, 0.1]], { count: n });
  for (const y of [0.04, 0.15]) m.loft(0x6e5334, [[y, 0.106 + 0.12 * y, 0.106 + 0.12 * y], [y + 0.012, 0.107 + 0.12 * y, 0.107 + 0.12 * y]], { count: n });
  m.line(0x8a7448, [[-0.12, 0.19, 0], [-0.07, 0.3, 0], [0, 0.33, 0], [0.07, 0.3, 0], [0.12, 0.19, 0]], 0.007, 4);
  m.rod(0x668a91, [0, 0.15, 0], [0, 0.152, 0], 0.11, 0.11, n);
  m.add(group);
  const r = node(group, 0, 0.33), q = new Parts(d, 1);
  q.rod(0xb59a5c, [0, 0, 0], [0, 1, 0], 0.0085, 0.0085, d ? 6 : 4);
  q.add(r);
  return { group, set: ({ nawa = 0.5 } = {}) => (r.scale.y = Math.max(0.01, nawa)) };
}
/** 天秤棒（地面に寝かせて置く）。 */
export function makeTenbin(o) {
  const k = kit(o), { m, d } = k;
  m.rod(0xa77842, [0, 0, -0.82], [0, 0.012, 0.82], 0.019, 0.019, d ? 7 : 4);
  for (const z of [-0.76, 0.76]) m.rod(FURUKI, [0, 0.0, z], [0, 0.035, z], 0.007, 0.007, 4);
  return done(k);
}
/** 割った薪の束（横に寝かせて積む）。長い向きが z。 */
export function makeMakitaba({ n = 5, ...o } = {}) {
  const k = kit(o), { m } = k;
  for (let i = 0; i < n * 2; i++) {
    const row = Math.floor(i / n), x = ((i % n) - (n - 1) / 2) * 0.075 + 0.02 * row, y = 0.035 + row * 0.066;
    m.box(i % 3 ? 0xc49a64 : 0x7a583c, x, y, 0.01 * Math.sin(i * 5), 0.058, 0.056, 0.36);
  }
  return done(k);
}
/** 割った薪 1 本。原点は握る端・+y が長い向き。 */
export function makeMakiwari1(o) {
  const k = kit(o), { m } = k;
  m.box(0xc49a64, 0, 0.13, 0, 0.05, 0.36, 0.045);
  m.box(0x6b4c34, 0.027, 0.13, 0, 0.006, 0.36, 0.047);
  return done(k);
}
