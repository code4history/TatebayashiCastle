// 御殿の道具の形（three.js）: 書見台・脇息・褥・天目茶碗と台・手に持つ大刀・三脚の梯子・雑巾・草履など。
//
// 床に置く物は、原点が床のまん中・+z が前（使う人の側から見て向こう）。手に持つ物は、原点が持つ所。長さは m。
// 江戸後期の、ふつうの武家の道具の姿で、館林の御殿の道具を書いた資料は見つかっていない。
import { KYATATSU_DAN, KYATATSU_NOBI } from './people_shiro_goten_sunpo.js';
import { Parts, node } from './street_props.js';

const URUSHI = 0x1d1614,
  SHU = 0x7e2318,
  KIN = 0xc49a4c,
  KAMI = 0xefe7d2,
  SUMI = 0x2a2422,
  KI = 0xa9835a,
  TAKE = 0xb59f5e;
const kit = ({ detail = true, seed = 0 } = {}) => ({ group: node(), m: new Parts(detail, seed), d: detail });
const done = ({ group, m }, more = {}, opt = {}) => {
  if (m.indices.length) m.add(group, opt);
  return { group, ...more };
};
/** 角を落とした平たい箱（座る物・台）。 */
const slab = (m, c, x, y, z, w, h, l, r = 0.02) => {
  const ring = (k, v) => [[-w / 2 + k, v, -l / 2 + k], [w / 2 - k, v, -l / 2 + k], [w / 2 - k, v, l / 2 - k], [-w / 2 + k, v, l / 2 - k]].map(([a, b, e]) => [x + a, y + b, z + e]),
    a = ring(r * 0.5, 0), b = ring(0, h * 0.5), e = ring(r, h);
  for (const [p, q] of [[a, b], [b, e]]) for (let i = 0; i < 4; i++) m.face(c, p[i], q[i], q[(i + 1) % 4], p[(i + 1) % 4]);
  m.face(c, e[0], e[3], e[2], e[1]);
};

/** 書見台: 黒漆の台に 1 本の柱、斜めの板に、開いた本。set({ page: 0〜1 })。原点は台のまん中の床・+z が向こう（読む人は -z の側）。 */
export function makeShokendai(o) {
  const k = kit(o), { group, m, d } = k;
  slab(m, URUSHI, 0, 0, 0.02, 0.3, 0.05, 0.24, 0.012);
  m.rod(URUSHI, [0, 0.04, 0.03], [0, 0.4, 0.03], 0.017, 0.013, d ? 8 : 5);
  if (d) for (const y of [0.09, 0.36]) m.rod(KIN, [0, y, 0.03], [0, y + 0.012, 0.03], 0.02, 0.02, 8);
  const at = m.positions.length, S = 0.5, c = Math.cos(S), s = Math.sin(S), lay = (x, y, z) => [x, 0.415 + y * c + z * s, 0.03 + z * c - y * s];
  m.box(URUSHI, 0, 0, 0, 0.4, 0.014, 0.28);
  m.box(URUSHI, 0, 0.016, -0.135, 0.4, 0.024, 0.014);
  if (d) for (const x of [-0.196, 0.196]) m.box(KIN, x, 0.001, 0.0, 0.006, 0.016, 0.03);
  const leaves = (q, sgn, bend) => {
    const n = d ? 6 : 3, p = (u, z) => [sgn * (0.004 + 0.13 * u), 0.014 + 0.016 * Math.sin(Math.PI * u) * bend, z];
    for (let i = 0; i < n; i++) {
      const a = p(i / n, -0.108), b = p((i + 1) / n, -0.108), e = p((i + 1) / n, 0.108), f = p(i / n, 0.108);
      if (sgn > 0) q.face(KAMI, f, e, b, a);
      else q.face(KAMI, a, b, e, f);
      if (d && i) for (let j = 0; j < 5; j++) if ((i * 3 + j) % 7) q.box(SUMI, p((i - 0.1) / n, 0)[0], p(i / n, 0)[1] + 0.0016, 0.088 - j * 0.04 - 0.006 * ((i + j) % 2), 0.006, 0.0006, 0.026);
    }
  };
  for (const g of [-1, 1]) {
    m.box(0x33455f, g * 0.07, 0.009, 0, 0.138, 0.004, 0.224);
    leaves(m, g, 1);
  }
  m.transform(at, lay);
  m.add(group);
  // めくる丁: 読む人から見て左（+x）の丁を、右（-x）へ
  const turn = node(group, 0, 0.415 + 0.014 * c, 0.03 - 0.014 * s), leaf = node(turn), q = new Parts(d, 0), n = d ? 6 : 3;
  turn.rotation.x = -S;
  for (let i = 0; i < n; i++) {
    const p = (u, z) => [0.004 + 0.126 * u, 0.012 * Math.sin(Math.PI * u), z], a = p(i / n, -0.106), b = p((i + 1) / n, -0.106), e = p((i + 1) / n, 0.106), f = p(i / n, 0.106);
    q.face(KAMI, f, e, b, a);
    q.face(KAMI, a, b, e, f);
  }
  q.add(leaf);
  leaf.visible = false;
  return { group, set: ({ page = 0 } = {}) => ((leaf.rotation.z = Math.PI * page), (leaf.visible = page > 0.004 && page < 0.996)) };
}
/** 書見台の、本の面の点（台の座標）: u は左右（読む人の左 = +x が正。m）・v は板にそった上下（m。上が正）。 */
export const HONMEN = (u, v, up = 0.03) => {
  const c = Math.cos(0.5), s = Math.sin(0.5);
  return [u, 0.415 + up * c + v * s, 0.03 + v * c - up * s];
};
/** 脇息: 肘を置く。長い向きが z。 */
export function makeKyosoku(o) {
  const k = kit(o), { m, d } = k;
  for (const z of [-0.17, 0.17]) {
    m.box(URUSHI, 0, 0.012, z, 0.17, 0.024, 0.05);
    m.box(URUSHI, 0, 0.12, z, 0.035, 0.2, 0.03);
  }
  slab(m, URUSHI, 0, 0.215, 0, 0.15, 0.03, 0.46, 0.01);
  slab(m, 0x6b2f3c, 0, 0.24, 0, 0.135, 0.045, 0.42, 0.03);
  if (d) for (const z of [-0.2, 0.2]) m.box(KIN, 0, 0.228, z * 1.12, 0.152, 0.014, 0.012);
  return done(k);
}
/** 褥（座る敷物）。 */
export function makeShitone({ iro = 0x5c6f86, heri = 0x2c3444, w = 0.92, l = 1.0, ...o } = {}) {
  const k = kit(o), { m } = k;
  slab(m, heri, 0, 0, 0, w, 0.03, l, 0.02);
  slab(m, iro, 0, 0.004, 0, w - 0.12, 0.031, l - 0.12, 0.02);
  return done(k);
}
export const SHITONE = 0.033; // 褥の厚み
/** 天目台に載せた茶碗。原点は台のまん中の下。set({ wan: 茶碗が台の上にあるか, cha: 茶の量 0〜1 })。 */
export function makeTenmoku({ detail = true, dai = true, ...o } = {}) {
  const group = node(), d = detail, base = node(group), bowl = node(group), m = new Parts(d, 0), b = new Parts(d, 1), n = d ? 18 : 9;
  if (dai) {
    m.loft(SHU, [[0, 0.036, 0.036], [0.03, 0.03, 0.03], [0.036, 0.074, 0.074], [0.042, 0.078, 0.078], [0.045, 0.05, 0.05]], { count: n });
    m.loft(SHU, [[0.044, 0.03, 0.03], [0.062, 0.036, 0.036], [0.064, 0.031, 0.031]], { count: n });
    m.add(base);
  }
  const y = dai ? 0.05 : 0;
  b.loft(0x3a2a22, [[y, 0.021, 0.021], [y + 0.01, 0.022, 0.022], [y + 0.03, 0.045, 0.045], [y + 0.062, 0.061, 0.061], [y + 0.07, 0.0625, 0.0625]], { count: n });
  b.loft(0x6a4a34, [[y + 0.066, 0.0625, 0.0625], [y + 0.071, 0.0615, 0.0615], [y + 0.066, 0.058, 0.058]], { count: n });
  b.add(bowl);
  const tea = node(bowl, 0, y, 0), q = new Parts(d, 2), c = q.vertex([0, 0, 0], 0x6f7f3a);
  for (let i = 0; i < n; i++) q.vertex([Math.cos((i / n) * 6.2832), 0, Math.sin((i / n) * 6.2832)], 0x6f7f3a);
  for (let i = 0; i < n; i++) q.indices.push(c, c + 1 + ((i + 1) % n), c + 1 + i);
  q.add(tea);
  return {
    group,
    set: ({ wan = true, cha = 1 } = {}) => {
      bowl.visible = wan;
      tea.visible = cha > 0.03;
      tea.position.y = y + 0.022 + 0.034 * cha;
      const r = 0.036 + 0.02 * cha;
      tea.scale.set(r, 1, r);
    },
  };
}
/** 大刀（鞘に納めた姿）。原点は鯉口のすぐ上（鍔）・+y が鞘の先・+z が刃の側。長さ 0.98 m。 */
export function makeDaito({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed }), { m, d } = k, n = d ? 9 : 5, sori = (t) => -0.032 * t * t;
  const N = d ? 7 : 3, P = Array.from({ length: N + 1 }, (_, i) => [0, (0.7 * i) / N, sori(i / N)]);
  for (let i = 1; i < P.length; i++) m.rod(seed % 2 ? 0x2b1a16 : URUSHI, P[i - 1], P[i], 0.0185, 0.018, n);
  m.rod(KIN, P.at(-1), [0, 0.718, sori(1.02)], 0.0175, 0.013, n);
  m.rod(0x37302c, [0, -0.006, 0], [0, 0.002, 0], 0.04, 0.04, d ? 14 : 7);
  m.rod(0xe6e0d0, [0, -0.006, 0], [0, -0.262, 0.004], 0.0155, 0.0145, n);
  if (d) for (let i = 0; i < 10; i++) m.rod(0x23262e, [0, -0.016 - 0.025 * i, 0], [0, -0.031 - 0.025 * i, 0.0005], 0.0165, 0.0165, 8);
  m.rod(KIN, [0, -0.258, 0.004], [0, -0.272, 0.004], 0.0165, 0.014, n);
  m.line(0x5a3f6a, [[0.018, 0.075, 0], [0.034, 0.12, 0.012], [0.03, 0.22, 0.014], [0.018, 0.27, 0]], 0.005, 4);
  return done(k);
}
/** 袱紗（刀持ちが、鞘を包んで持つ紫の布）。原点は、握る所・+y が鞘の先。 */
export function makeFukusa({ iro = 0x5b3a6e, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  m.loft(iro, [[-0.075, 0.034, 0.03], [-0.02, 0.029, 0.027], [0.05, 0.031, 0.028], [0.085, 0.04, 0.034]], { count: d ? 12 : 6, pleats: 0.12 });
  for (const [x, z] of [[0.03, 0.02], [-0.026, 0.024]]) m.face(iro, [x * 0.5, 0.06, z], [x, 0.17, z * 1.9], [x * 1.9, 0.05, z * 1.2]);
  return done(k);
}
/** 三本脚の梯子（庭の松の手入れ）。+z の側から昇る。原点は、1 本脚と 2 本脚の間の床。 */
export function makeKyatatsu(o) {
  const k = kit(o), { m, d } = k, H = 1.86, z = (y) => 0.62 - KYATATSU_NOBI * y;
  for (const s of [-1, 1]) m.rod(TAKE, [s * (0.33 - 0.05), 0, z(0)], [s * 0.15, H, z(H)], 0.024, 0.021, d ? 8 : 5);
  m.rod(TAKE, [0, 0, -0.95], [0, H + 0.02, z(H)], 0.023, 0.021, d ? 8 : 5);
  for (let i = 1; i <= 5; i++) {
    const y = KYATATSU_DAN * i, w = 0.28 - (0.13 * y) / H;
    m.rod(0x9d8848, [-w - 0.03, y - 0.02, z(y)], [w + 0.03, y - 0.02, z(y)], 0.018, 0.018, d ? 7 : 4);
    if (d) for (const s of [-1, 1]) m.rod(0x4a3a2a, [s * w, y - 0.05, z(y)], [s * w, y + 0.012, z(y)], 0.029, 0.029, 6);
  }
  if (d) m.rod(0x4a3a2a, [0, H - 0.05, z(H) - 0.01], [0, H + 0.02, z(H) - 0.01], 0.05, 0.05, 7);
  return done(k);
}
/** 植木の鋏（両手で使う刈込鋏）。原点は、かなめ・+y が刃の先。set({ hiraki: 0〜1 })。柄の先は、握る所 KARIKOMI。 */
export const KARIKOMI = { e: 0.34 };
export function makeKarikomi(o) {
  const { group, d } = kit(o), arms = [-1, 1].map((s) => {
    const g = node(group), m = new Parts(d, 1);
    m.rod(0x8d9298, [0, -0.02, s * 0.003], [s * 0.012, 0.2, s * 0.003], 0.011, 0.002, 4);
    m.rod(0x54483c, [0, 0.0, s * 0.003], [s * -0.02, -0.09, 0], 0.007, 0.008, 5);
    m.rod(KI, [s * -0.02, -0.08, 0], [s * -0.045, -0.4, 0], 0.012, 0.0135, d ? 7 : 4);
    m.add(g);
    return g;
  });
  return { group, set: ({ hiraki = 0 } = {}) => arms.forEach((g, i) => (g.rotation.z = (i ? -1 : 1) * 0.26 * hiraki)) };
}
/** 切った松葉の入った笊・足もとの松葉。 */
export function makeMatsuba({ detail = true, seed = 0, n = 26, r = 0.55 } = {}) {
  const k = kit({ detail, seed }), { m } = k;
  for (let i = 0; i < (detail ? n : n / 3); i++) {
    const a = i * 2.4 + seed, q = r * Math.sqrt((i + 0.5) / n), x = q * Math.cos(a), z = q * Math.sin(a), t = i * 1.7;
    for (const w of [-0.18, 0.18]) m.rod(i % 3 ? 0x3f5a2c : 0x55693a, [x, 0.008, z], [x + 0.09 * Math.cos(t + w), 0.012, z + 0.09 * Math.sin(t + w)], 0.0028, 0.0012, 3);
  }
  return done(k);
}
/** 絞った雑巾。両手で押さえる。 */
export function makeZokin(o) {
  const k = kit(o), { m, d } = k;
  slab(m, 0xcfcabd, 0, 0, 0, 0.26, 0.022, 0.17, 0.02);
  if (d) for (let i = -2; i <= 2; i++) m.box(0x8d97a0, i * 0.045, 0.0225, 0, 0.004, 0.0012, 0.13);
  return done(k);
}
/** 雑巾をすすぐ桶（浅い手桶。水が入っている）。 */
export function makeOke(o) {
  const k = kit(o), { m, d } = k, n = d ? 18 : 9;
  m.loft(KI, [[0, 0.15, 0.15], [0.21, 0.172, 0.172]], { count: n });
  m.loft(0x8f6f4c, [[0.206, 0.172, 0.172], [0.212, 0.158, 0.158], [0.12, 0.15, 0.15]], { count: n });
  for (const y of [0.045, 0.155]) m.loft(0x6e5334, [[y, 0.156 + 0.1 * y, 0.156 + 0.1 * y], [y + 0.014, 0.157 + 0.1 * y, 0.157 + 0.1 * y]], { count: n });
  const c = m.vertex([0, 0.15, 0], 0x5b7076), a = Array.from({ length: n }, (_, i) => m.vertex([0.158 * Math.cos((i / n) * 6.2832), 0.15, 0.158 * Math.sin((i / n) * 6.2832)], 0x6b8086));
  for (let i = 0; i < n; i++) m.indices.push(c, a[(i + 1) % n], a[i]);
  return done(k);
}
/** 脱いだ草履・白緒の雪駄 1 足。原点は、かかとの側のまん中・+z がつま先。 */
export function makeZori({ iro = 0xb79a5e, hanao = 0x6a2f2a, ...o } = {}) {
  const k = kit(o), { m, d } = k, n = d ? 14 : 8;
  for (const s of [-1, 1]) {
    const x = s * 0.062, base = m.positions.length / 3;
    for (const [j, y] of [0.001, 0.02].entries()) for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, w = 0.047 - 0.006 * Math.cos(a);
      m.vertex([x + Math.sin(a) * w, y, 0.128 - Math.cos(a) * 0.128], iro, j ? 1 : 0.7);
    }
    for (let i = 0; i < n; i++) {
      const p = base + i, q = base + ((i + 1) % n);
      m.indices.push(p, p + n, q + n, p, q + n, q);
      if (i > 1) m.indices.push(base + n, base + n + i, base + n + i - 1);
    }
    for (const e of [-1, 1]) m.line(hanao, [[x - s * 0.006, 0.03, 0.198], [x + e * 0.03, 0.05, 0.15], [x + e * 0.04, 0.02, 0.095]], 0.0055, 4);
  }
  return done(k);
}
/** 綴じた帳面。横に長い（横帳）。原点はまん中・+y が表紙の上・+z が、持つ人から見て向こう。aki は開いているか。 */
export function makeCho({ aki = false, tate = false, iro = 0xb9a878, ...o } = {}) {
  const k = kit(o), { m, d } = k, [w, l] = tate ? [0.16, 0.235] : [0.235, 0.085];
  if (aki) {
    for (const s of [-1, 1]) {
      const [cx, cz] = tate ? [s * w * 0.5, 0] : [0, s * l * 0.5];
      m.box(iro, cx, -0.004, cz, w + 0.004, 0.004, l + 0.004);
      m.box(KAMI, cx, 0.002, cz, w, 0.009, l);
      if (d) for (let i = 0; i < 7; i++) m.box(SUMI, cx + (i - 3) * w * 0.13, 0.0072, cz + (i % 3) * 0.003, 0.0055, 0.0006, l * (0.5 + 0.09 * ((i * 5) % 4)));
    }
  } else {
    m.box(KAMI, 0, 0, 0, w - 0.004, 0.018, l - 0.004);
    for (const y of [-0.0095, 0.0095]) m.box(iro, 0, y, 0, w, 0.0016, l);
    if (d) m.box(SUMI, 0, 0.0107, 0, tate ? 0.028 : w * 0.5, 0.0005, tate ? l * 0.55 : 0.02);
  }
  if (d) for (let i = -1; i <= 1; i++) m.box(0xe9e2d0, tate && !aki ? -w * 0.46 : i * w * 0.3, 0.004, tate && !aki ? i * l * 0.33 : 0, 0.01, 0.024, 0.004);
  return done(k);
}
/** 六尺棒。原点は下の端・+y が上。 */
export function makeBo(o) {
  const k = kit(o), { m, d } = k;
  m.rod(0x8a6a44, [0, 0, 0], [0, 1.82, 0], 0.0165, 0.0155, d ? 8 : 5);
  if (d) for (const y of [0.004, 1.79]) m.rod(0x3a3836, [0, y, 0], [0, y + 0.028, 0], 0.0178, 0.0178, 8);
  return done(k);
}
/** 番所の道具掛け: 立てて並べた槍 2 筋・突棒・刺股・袖搦。原点は、台のまん中の地面・+x に並ぶ・+z が正面。 */
export function makeDogutate(o) {
  const k = kit(o), { m, d } = k, n = d ? 7 : 4, X = [-0.72, -0.36, 0, 0.36, 0.72], TETSU = 0x4a4a4c, E = 0x6b4a30;
  for (const s of [-1, 1]) {
    m.box(0x4a3626, s * 0.98, 0.62, 0, 0.07, 1.24, 0.07);
    m.box(0x4a3626, s * 0.98, 0.035, 0, 0.09, 0.07, 0.5);
  }
  for (const y of [0.24, 1.14]) m.box(0x4a3626, 0, y, 0, 2.0, 0.055, 0.05);
  X.forEach((x, i) => {
    const top = [2.42, 2.05, 2.05, 2.05, 2.42][i], z = 0.045;
    m.rod(i % 4 ? E : 0x241c1a, [x, 0.02, z], [x, top, z], 0.0165, 0.0155, n);
    if (d) m.rod(0xcfc8b4, [x, 1.1, z], [x, 1.18, z], 0.024, 0.024, 6);
    if (i % 4 === 0) {
      // 槍（鞘を掛けた穂）
      m.loft(0x2a1c1a, [[top, 0.018, 0.018], [top + 0.06, 0.03, 0.022], [top + 0.3, 0.021, 0.016], [top + 0.34, 0.004, 0.004]], { count: n });
      return;
    }
    m.rod(TETSU, [x, top - 0.36, z], [x, top + 0.06, z], 0.019, 0.017, n);
    if (i === 1) {
      // 突棒: 横に渡した、とげの付いた頭
      m.box(TETSU, x, top + 0.08, z, 0.27, 0.05, 0.035);
      if (d) for (let j = -4; j <= 4; j++) for (const s of [-1, 1]) m.rod(TETSU, [x + j * 0.03, top + 0.09, z + s * 0.015], [x + j * 0.03, top + 0.13, z + s * 0.03], 0.005, 0.001, 3);
    } else if (i === 2) {
      // 刺股: U の形の頭
      m.line(TETSU, [[x - 0.13, top + 0.31, z], [x - 0.12, top + 0.16, z], [x - 0.06, top + 0.08, z], [x, top + 0.06, z], [x + 0.06, top + 0.08, z], [x + 0.12, top + 0.16, z], [x + 0.13, top + 0.31, z]], 0.0125, d ? 6 : 4);
    } else {
      // 袖搦: 前後へ曲がる鉤
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2 + 0.4, c = Math.cos(a), s = Math.sin(a), y = top + 0.04 + 0.05 * (j % 2);
        m.line(TETSU, [[x, y, z], [x + 0.06 * c, y + 0.06, z + 0.06 * s], [x + 0.09 * c, y + 0.0, z + 0.09 * s], [x + 0.08 * c, y - 0.06, z + 0.08 * s]], 0.0085, 4);
      }
    }
    if (d) for (let j = 0; j < 7; j++) { const a = j * 2.4; m.rod(TETSU, [x, top - 0.32 + j * 0.045, z], [x + 0.034 * Math.cos(a), top - 0.31 + j * 0.045, z + 0.034 * Math.sin(a)], 0.004, 0.001, 3); }
  });
  return done(k);
}
/** 紙 1 枚と、書いた字の筋。set(k) は、書き進んだ割合（0〜1）。原点は紙のまん中・+z が、書く人から見て向こう・右（−x）の行から書く。 */
export function makeKami({ w = 0.4, l = 0.28, gyo = 9, iro = KAMI, detail = true, seed = 0 } = {}) {
  const group = node(), m = new Parts(detail, seed), t = new Parts(detail, seed + 1), hash = (n) => ((Math.sin(n * 12.9898 + seed * 7.1) * 43758.5453) % 1 + 1) % 1, at = [];
  m.box(iro, 0, 0.0015, 0, w, 0.003, l);
  m.add(group);
  for (let i = 0; i < gyo; i++) {
    const x = -w / 2 + ((i + 0.6) * w) / (gyo + 0.2), long = l * (0.62 + 0.24 * hash(i)), n = detail ? 9 : 3;
    for (let j = 0; j < n; j++) {
      const z = l * 0.42 - (long * (j + 0.5)) / n;
      t.box(SUMI, x + 0.004 * (hash(i * 9 + j) - 0.5), 0.0034, z, 0.009 + 0.005 * hash(i + j * 3), 0.0006, (long / n) * (0.55 + 0.3 * hash(i * 5 + j)));
      at.push(t.indices.length);
    }
  }
  const mesh = t.add(group);
  mesh.castShadow = false;
  return { group, set: (k = 1) => mesh.geometry.setDrawRange(0, k <= 0 ? 0 : at[Math.min(at.length - 1, Math.floor(k * at.length))]) };
}
/** 通り札（木の札に、焼き印と墨の字）。原点はまん中・+y が上・+z が表。 */
export function makeFuda(o) {
  const k = kit(o), { m, d } = k;
  m.box(0xc7a571, 0, 0, 0, 0.034, 0.088, 0.007);
  if (d) {
    m.box(SUMI, 0, -0.008, 0.0038, 0.007, 0.05, 0.0006);
    m.rod(0x7a3a24, [0, 0.03, 0.0036], [0, 0.03, 0.0042], 0.008, 0.008, 10);
    m.line(0x5a4a3a, [[0, 0.04, 0], [0.008, 0.062, 0.004], [-0.004, 0.075, -0.004], [0, 0.04, 0]], 0.0014, 3);
  }
  return done(k);
}
/** 筵（わらの敷物）。原点はまん中・幅 w（x）・奥行 l（z）。 */
export function makeMushiro({ w = 1.6, l = 0.95, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  m.box(0xbda56a, 0, 0.006, 0, w, 0.012, l);
  if (d) {
    for (let i = 0; i < 26; i++) m.box(i % 3 ? 0xa98f55 : 0xcdb67c, 0, 0.0125, -l / 2 + ((i + 0.5) * l) / 26, w - 0.01, 0.0012, (l / 26) * 0.55);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) m.box(0x8c7443, x * w, 0.0135, 0, 0.012, 0.0012, l);
  }
  return done(k);
}
/** 書付: たたんだ姿と、開いた紙。set(k) は開いた割合（0 = たたんで上包みの中）。原点はまん中・+y が表・+z が、持つ人から見て向こう（字の頭）。 */
export function makeTegami({ gyo = 11, ...o } = {}) {
  const { group, d } = kit(o), tatami = node(group), hiraki = node(group), a = new Parts(d, 0), b = new Parts(d, 1);
  a.box(KAMI, 0, 0, 0, 0.062, 0.008, 0.21);
  if (d) (a.box(SUMI, 0, 0.0044, 0.02, 0.014, 0.0006, 0.09), a.box(0xd9cfb6, 0.028, 0.001, 0, 0.004, 0.009, 0.208));
  a.add(tatami);
  const W = 0.44, L = 0.17, n = d ? 10 : 4, at = (i) => [-W / 2 + (W * i) / n, 0.004 * Math.cos(i * Math.PI)];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = at(i), [x1, y1] = at(i + 1);
    b.face(KAMI, [x0, y0, L / 2], [x1, y1, L / 2], [x1, y1, -L / 2], [x0, y0, -L / 2]);
  }
  for (let i = 0; i < gyo; i++) if (d || i % 2) b.box(SUMI, -W * 0.44 + (W * 0.88 * i) / (gyo - 1), 0.0058, L * 0.03 * ((i * 7) % 4), 0.0075, 0.0006, L * (0.55 + 0.08 * ((i * 3) % 4)));
  b.add(hiraki);
  return {
    group,
    set: (k = 0) => {
      tatami.visible = k < 0.04;
      hiraki.visible = k >= 0.04;
      hiraki.scale.set(0.16 + 0.84 * k, 1, 1);
    },
  };
}
/** 文箱（黒漆に、紐）。原点は底のまん中・長い向きが z。 */
export function makeFubako(o) {
  const k = kit(o), { m, d } = k;
  slab(m, URUSHI, 0, 0, 0, 0.1, 0.045, 0.28, 0.006);
  slab(m, 0x241a17, 0, 0.045, 0, 0.104, 0.026, 0.284, 0.012);
  if (d) {
    for (const z of [-0.06, 0.06]) m.box(0xa03a2c, 0, 0.036, z, 0.108, 0.076, 0.006);
    m.line(0xa03a2c, [[0, 0.074, -0.06], [0.018, 0.08, -0.02], [-0.014, 0.079, 0.02], [0, 0.074, 0.06]], 0.0042, 5);
    m.box(KIN, 0, 0.0715, 0.1, 0.03, 0.001, 0.03);
  }
  return done(k);
}
/** 算盤（上に 2 顆・下に 5 顆の珠）。原点は底のまん中・+x が、使う人の左・+z が向こう。set(n) で、珠の並びが変わる（はじいた回数）。 */
export function makeSoroban({ detail = true, seed = 0 } = {}) {
  const { group, m, d } = kit({ detail, seed }), W = 0.34, L = 0.115, N = d ? 13 : 7, hash = (n) => ((Math.sin(n * 78.233 + seed * 3.7) * 43758.5453) % 1 + 1) % 1;
  for (const s of [-1, 1]) {
    m.box(0x3a2a22, 0, 0.012, (s * L) / 2, W, 0.024, 0.01);
    m.box(0x3a2a22, (s * W) / 2, 0.012, 0, 0.01, 0.024, L);
  }
  m.box(0x3a2a22, 0, 0.014, 0.018, W, 0.012, 0.006);
  const X = (i) => -W / 2 + ((i + 0.5) * W) / N;
  if (d) for (let i = 0; i < N; i++) m.rod(0xb9a878, [X(i), 0.013, -L / 2], [X(i), 0.013, L / 2], 0.0016, 0.0016, 3);
  m.add(group);
  // 珠: 1 つの形を、桁と数だけ並べ、set のたびに前後の所だけ動かす
  const b = new Parts(d, 1), per = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 7; j++) {
      const from = b.positions.length;
      b.loft(0x8a5a34, [[-0.0042, 0.0035, 0.0035], [0, 0.0098, 0.0098], [0.0042, 0.0035, 0.0035]], { count: d ? 7 : 4 });
      b.transform(from, (x, y, z) => [X(i) + x, 0.013 + z, y]);
      per.push([i, j, from, b.positions.length]);
    }
  const mesh = b.add(group), pos = mesh.geometry.attributes.position, z0 = Float32Array.from(pos.array);
  let was = -1;
  return {
    group,
    set: (n = 0) => {
      const k = Math.floor(n);
      if (k === was) return;
      was = k;
      for (const [i, j, a, e] of per) {
        // はじくのは、右（−x）の桁から。桁ごとに、下の珠 v つ・上の珠 u つを梁へ寄せる
        const v = Math.floor(6 * hash(i * 13 + Math.floor((k + i) / (1 + (i % 4))) * 5)), u = hash(i * 7 + k) > 0.5 ? 1 : 0,
          z = j < 2 ? 0.0495 - j * 0.0098 - (j === 1 && u ? 0.0105 : 0) : j - 2 < v ? 0.0095 - (j - 2) * 0.0092 : -0.0515 + (6 - j) * 0.0092;
        for (let q = a; q < e; q += 3) pos.array[q + 2] = z0[q + 2] + z;
      }
      pos.needsUpdate = true;
    },
  };
}
/** 紙の束（綴じる前・綴じた後）。原点は底のまん中・+z が頭。h は厚み、toji は綴じてあるか。 */
export function makeTaba({ h = 0.018, w = 0.17, l = 0.245, toji = false, n = 1, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  for (let i = 0; i < n; i++) {
    const y = i * (h + 0.001), a = n > 1 ? 0.09 * Math.sin(i * 2.7) : 0, from = m.positions.length;
    m.box(i % 3 === 2 ? 0xd9cba4 : KAMI, 0, y + h / 2, 0, w, h, l);
    if (toji || n > 1) {
      for (const z of [-0.06, 0.06]) m.box(0xf6f1e2, -w / 2 + 0.014, y + h / 2, z, 0.018, h + 0.004, 0.005);
      if (d) m.box(SUMI, 0.03, y + h + 0.0006, 0.02, 0.02, 0.0008, 0.12);
    }
    m.transform(from, (x, u, z) => [x * Math.cos(a) + z * Math.sin(a), u, z * Math.cos(a) - x * Math.sin(a)]);
  }
  return done(k);
}
/** 炭取り（かごに切り炭）と、火箸。原点は底のまん中。hibashi だけのときは、原点が握る所・+y が先。 */
export function makeSumitori(o) {
  const k = kit(o), { m, d } = k, n = d ? 14 : 8;
  m.loft(0x9a7f4a, [[0, 0.1, 0.1], [0.06, 0.13, 0.13], [0.13, 0.145, 0.145], [0.13, 0.13, 0.13], [0.07, 0.11, 0.11]], { count: n });
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.03 + 0.05 * ((i * 3) % 2); m.rod(0x25211f, [r * Math.cos(a) - 0.04, 0.09 + 0.012 * (i % 3), r * Math.sin(a)], [r * Math.cos(a) + 0.05, 0.12, r * Math.sin(a) + 0.02], 0.017, 0.016, d ? 7 : 4); }
  if (d) m.line(0x7a6238, [[-0.14, 0.12, 0], [-0.1, 0.24, 0], [0, 0.29, 0], [0.1, 0.24, 0], [0.14, 0.12, 0]], 0.007, 5);
  return done(k);
}
export function makeHibashi(o) {
  const k = kit(o), { m, d } = k;
  for (const s of [-1, 1]) m.rod(0x6b6a68, [s * 0.007, -0.07, 0], [s * 0.004, 0.2, 0], 0.0032, 0.0022, d ? 5 : 3);
  return done(k);
}
/** 切り炭 1 つ。 */
export function makeSumi(o) {
  const k = kit(o), { m, d } = k;
  m.rod(0x25211f, [-0.032, 0, 0], [0.032, 0, 0], 0.017, 0.0165, d ? 8 : 5);
  return done(k);
}
/** 白木の盆（足の無い、浅い物）。 */
export function makeShirabon({ w = 0.3, l = 0.24, ...o } = {}) {
  const k = kit(o), { m } = k;
  m.box(0xcdb088, 0, 0.006, 0, w, 0.012, l);
  for (const s of [-1, 1]) (m.box(0xbd9e74, (s * w) / 2, 0.016, 0, 0.01, 0.03, l), m.box(0xbd9e74, 0, 0.016, (s * l) / 2, w, 0.03, 0.01));
  return done(k);
}
/** こより。原点はまん中・+z が長い向き。 */
export function makeKoyori(o) {
  const k = kit(o), { m, d } = k;
  m.line(0xf6f1e2, [[0, 0, -0.075], [0.002, 0.002, -0.02], [-0.002, 0.001, 0.03], [0, 0, 0.075]], 0.0022, d ? 5 : 3);
  return done(k);
}
/** 小石（お百度の数取り）。n 個。 */
export function makeKoishi({ n = 1, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = n > 1 ? 0.05 * Math.sqrt(i + 0.5) : 0; m.oval([0x9a958a, 0x7f7c74, 0xb4ad9e][i % 3], r * Math.cos(a), 0.012, r * Math.sin(a), 0.02 + 0.004 * (i % 3), 0.013, 0.016, d ? 8 : 5); }
  return done(k);
}
/** 大幣（木の柄に、白い紙垂の房）。原点は握る所・+y が先。set({ yure }) で、房がなびく。 */
export function makeOnusa(o) {
  const { group, m, d } = kit(o), fusa = node(group, 0, 0.46), q = new Parts(d, 1), n = d ? 16 : 7;
  m.rod(KI, [0, -0.16, 0], [0, 0.5, 0], 0.0105, 0.0095, d ? 7 : 4);
  m.add(group);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a), at = (r, y) => [r * c, y, r * s], w = 0.017, side = (p, e) => [p[0] - s * e, p[1], p[2] + c * e];
    const P = [at(0.012, 0.035), at(0.075, 0.03 + 0.012 * (i % 3)), at(0.115, -0.13), at(0.12 + 0.02 * (i % 2), -0.34 - 0.03 * (i % 3))];
    for (let j = 1; j < P.length; j++) q.face(i % 4 ? 0xf4f1e8 : 0xe6e1d2, side(P[j - 1], -w), side(P[j - 1], w), side(P[j], w), side(P[j], -w));
  }
  q.add(fusa);
  return { group, set: ({ yure = 0 } = {}) => { fusa.rotation.z = 0.5 * yure; fusa.scale.set(1 + 0.25 * Math.abs(yure), 1 - 0.12 * Math.abs(yure), 1); } };
}
/** 大太鼓と、低い台。原点は台のまん中の床・打つ面は −z（打つ人の側）と +z。set({ hibiki }) で、面が震える。 */
export function makeOdaiko(o) {
  const { group, m, d } = kit(o), n = d ? 26 : 12, Y = 0.62, R = 0.3, MEN = 0.318 /* 面の所。胴の口（0.31）より、震える幅（6 mm）だけ外 */, men = [];
  for (const s of [-1, 1]) {
    m.rod(0x4a3626, [s * 0.2, 0, -0.26], [-s * 0.12, 0.5, -0.2], 0.026, 0.024, d ? 7 : 4);
    m.rod(0x4a3626, [s * 0.2, 0, 0.26], [-s * 0.12, 0.5, 0.2], 0.026, 0.024, d ? 7 : 4);
    m.rod(0x4a3626, [s * 0.17, 0.09, -0.28], [s * 0.17, 0.09, 0.28], 0.02, 0.02, 5);
  }
  const at = m.positions.length;
  m.loft(0x7e3a22, [[-0.31, R * 0.97, R * 0.97], [-0.2, R * 1.12, R * 1.12], [0, R * 1.2, R * 1.2], [0.2, R * 1.12, R * 1.12], [0.31, R * 0.97, R * 0.97]], { count: n });
  m.transform(at, (x, y, z) => [x, Y + z, y]);
  if (d) for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; m.oval(0x2b2624, Math.cos(a) * R * 1.03, Y + Math.sin(a) * R * 1.03, s * 0.275, 0.0105, 0.0105, 0.0105, 5); }
  m.add(group);
  for (const s of [-1, 1]) {
    const g = node(group, 0, Y, s * MEN), q = new Parts(d, 2), c = q.vertex([0, 0, 0], 0xd9c9a4);
    for (let i = 0; i < n; i++) q.vertex([Math.cos((i / n) * 6.2832) * R * 0.98, Math.sin((i / n) * 6.2832) * R * 0.98, 0], 0xc4b189);
    for (let i = 0; i < n; i++) q.indices.push(c, c + 1 + i, c + 1 + ((i + 1) % n));
    q.add(g);
    men.push(g);
  }
  return { group, set: ({ hibiki = 0 } = {}) => men.forEach((g, i) => (g.position.z = (i ? 1 : -1) * MEN + 0.006 * hibiki)) };
}
/** 太鼓のばち。原点は握る所・+z が先。 */
export function makeBachi(o) {
  const k = kit(o), { m, d } = k;
  m.rod(0xc7a571, [0, 0, -0.09], [0, 0, 0.27], 0.0125, 0.0155, d ? 8 : 5);
  m.oval(0xc7a571, 0, 0, 0.27, 0.0155, 0.0155, 0.012, d ? 8 : 5);
  return done(k);
}
/** 香盤（時を計る線香を立てる箱）。原点は底のまん中。 */
export function makeKoban(o) {
  const k = kit(o), { m, d } = k;
  m.box(0x5a4230, 0, 0.09, 0, 0.26, 0.18, 0.26);
  m.box(0x3a2a20, 0, 0.184, 0, 0.28, 0.012, 0.28);
  m.box(0xb9b2a4, 0, 0.192, 0, 0.2, 0.006, 0.2);
  if (d) {
    for (let i = 0; i < 5; i++) m.box(0x8a6a4a, -0.07 + 0.035 * i, 0.196, 0, 0.004, 0.003, 0.18);
    for (const s of [-1, 1]) m.box(KIN, s * 0.128, 0.1, 0.05, 0.004, 0.03, 0.06);
  }
  m.rod(0x6a7a48, [0, 0.19, 0], [0, 0.29, 0], 0.0022, 0.0022, 4);
  m.oval(0xe06a3a, 0, 0.291, 0, 0.0034, 0.0034, 0.0034, 5);
  return done(k);
}
/** 線香 1 本。 */
export function makeSenko(o) {
  const k = kit(o), { m } = k;
  m.rod(0x6a7a48, [0, -0.02, 0], [0, 0.13, 0], 0.0022, 0.0022, 4);
  return done(k);
}
/** 作りかけの草鞋（足の指に掛けた 2 本の縄に、藁を編み進める）。原点はかかとの端・+z がつま先のほう。set(k) は編み進み（0〜1）。 */
export function makeWarajiAmi({ detail = true, seed = 0 } = {}) {
  const { group, m, d } = kit({ detail, seed }), N = 14, q = new Parts(d, 1), ends = [];
  for (const s of [-1, 1]) m.rod(0xcdb67c, [s * 0.022, 0, 0], [s * 0.05, 0.02, 0.62], 0.0045, 0.0045, d ? 5 : 3);
  m.add(group);
  for (let i = 0; i < N; i++) {
    const z = 0.255 - i * 0.0185, w = 0.043 + 0.008 * Math.sin((i / N) * 3.1);
    q.rod(i % 2 ? 0xbda56a : 0xcdb67c, [-w, 0.004 * (i % 2), z], [w, -0.004 * (i % 2), z], 0.0095, 0.0095, d ? 6 : 4);
    ends.push(q.indices.length);
  }
  const mesh = q.add(group);
  return { group, set: (k = 1) => mesh.geometry.setDrawRange(0, k <= 0 ? 0 : ends[Math.min(N - 1, Math.floor(k * N))]) };
}
/** 藁の束。長い向きが x。 */
export function makeWaraTaba({ n = 1, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  for (let i = 0; i < n; i++) {
    const y = 0.05 + 0.075 * Math.floor(i / 2), z = (i % 2) * 0.12;
    m.rod(0xcdb67c, [-0.36, y, z], [0.36, y, z], 0.055, 0.045, d ? 9 : 5);
    if (d) for (let j = 0; j < 9; j++) m.rod(0xd9c48c, [0.3, y, z], [0.46, y + 0.04 * Math.cos(j * 0.7), z + 0.04 * Math.sin(j * 0.7)], 0.006, 0.002, 3);
    for (const x of [-0.18, 0.16]) m.rod(0xa98f55, [x, y, z], [x + 0.02, y, z], 0.056, 0.056, d ? 9 : 5);
  }
  return done(k);
}
/** できた草鞋の束（つり下げるか、重ねて置く）。 */
export function makeWarajiTaba({ n = 4, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  for (let i = 0; i < n; i++) {
    const from = m.positions.length, a = 0.12 * Math.sin(i * 2.3);
    m.loft(0xbda56a, [[0.012 * i, 0.035, 0.11], [0.012 * i + 0.011, 0.046, 0.128]], { count: d ? 14 : 7 });
    m.transform(from, (x, y, z) => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]);
  }
  return done(k);
}
/** 洗濯のたらい。原点は底のまん中。set({ nami }) で水が揺れる。 */
export function makeTarai({ detail = true, seed = 0 } = {}) {
  const { group, m, d } = kit({ detail, seed }), n = d ? 24 : 11;
  m.loft(KI, [[0, 0.35, 0.35], [0.24, 0.39, 0.39], [0.24, 0.37, 0.37], [0.1, 0.35, 0.35]], { count: n });
  for (const y of [0.05, 0.17]) m.loft(0x6e5334, [[y, 0.357 + 0.13 * y, 0.357 + 0.13 * y], [y + 0.016, 0.359 + 0.13 * y, 0.359 + 0.13 * y]], { count: n });
  m.add(group);
  const w = node(group, 0, 0.15), q = new Parts(d, 1);
  q.rod(0x7f98a0, [0, -0.002, 0], [0, 0, 0], 0.355, 0.355, n);
  q.add(w);
  return { group, set: ({ nami = 0 } = {}) => ((w.rotation.x = 0.03 * nami), (w.rotation.z = 0.02 * nami)) };
}
/** 洗い物の布。set({ hiro }) は広げ具合（0 = 丸めた・1 = 広げた）。原点は上の縁のまん中・−y へ垂れる。 */
export function makeNunoAra({ iro = 0x9fb0b8, ...o } = {}) {
  const { group, d } = kit(o), maru = node(group), hiro = node(group), a = new Parts(d, 0), b = new Parts(d, 1), n = d ? 8 : 4;
  for (let i = 0; i < 5; i++) a.oval(iro, 0.045 * Math.cos(i * 1.3), -0.03 + 0.02 * Math.sin(i * 2.1), 0.035 * Math.sin(i * 1.3), 0.06, 0.035, 0.05, d ? 9 : 5);
  a.add(maru);
  for (let i = 0; i < n; i++) { const x = (j) => -0.42 + (0.84 * j) / n, z = (j) => 0.018 * Math.sin(j * 2.4); b.face(i % 2 ? iro : (iro & 0xfefefe) - 0x080808, [x(i), 0, z(i)], [x(i + 1), 0, z(i + 1)], [x(i + 1), -0.62, z(i + 1) * 1.6], [x(i), -0.62, z(i) * 1.6]); }
  b.add(hiro);
  return { group, set: ({ hiro: k = 0 } = {}) => { maru.visible = k < 0.12; hiro.visible = k >= 0.12; hiro.scale.set(0.35 + 0.65 * k, 0.5 + 0.5 * k, 1); } };
}
/** 物干しの竿と、股の木 2 本。原点は地面・竿は x の向き・高さ 1.62。 */
export function makeHoshizao(o) {
  const k = kit(o), { m, d } = k;
  for (const s of [-1, 1]) { m.rod(0x6b4c34, [s * 1.25, 0, 0], [s * 1.25, 1.56, 0], 0.027, 0.022, d ? 7 : 4); for (const e of [-1, 1]) m.rod(0x6b4c34, [s * 1.25, 1.54, 0], [s * 1.25, 1.7, e * 0.07], 0.014, 0.011, 5); }
  m.rod(0xb59f5e, [-1.55, 1.62, 0], [1.55, 1.62, 0], 0.019, 0.017, d ? 8 : 5);
  return done(k);
}
/** 風呂敷包み。原点は底のまん中。 */
export function makeFuroshiki({ iro = 0x5b4a6a, ...o } = {}) {
  const k = kit(o), { m, d } = k;
  slab(m, iro, 0, 0, 0, 0.27, 0.12, 0.2, 0.03);
  if (d) for (const [x, z, a] of [[0.05, 0.02, 0.5], [-0.05, -0.02, 3.6], [0.02, -0.05, 5.2]]) m.line(iro, [[0, 0.115, 0], [x * 0.7, 0.155, z * 0.7], [x * 1.7, 0.135, z * 1.7 + 0.01 * a]], 0.014, 5);
  return done(k);
}
