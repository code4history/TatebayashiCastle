// 単位は m。進行方向 +z、左 +x。動く節ごとに頂点色を一枚にまとめる。
import * as T from 'three';
import { FigureMesh } from './figure_mesh.js';
const V = (...p) => new T.Vector3(...p),
  sides = [-1, 1],
  tau = 2 * Math.PI;
const wood = 0x845230,
  bamboo = 0xb59958,
  straw = 0xc4a363,
  cord = 0x69442c,
  iron = 0x302c2b,
  ink = 0x23272a,
  red = 0x973829,
  paper = 0xe9d6ae,
  blue = 0x394855;
function node(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
// top は mesh の親座標。風の回転を加える前の支点。
function wind(group, mesh) {
  (group.userData.wind ??= []).push({ mesh, top: mesh.position.clone() });
}
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
class Parts extends FigureMesh {
  constructor(detail, seed) {
    super(detail);
    this.rand = random(seed);
    this.fade = 0.86 + 0.24 * this.rand();
  }
  face(c, a, b, d, e, light = 1) {
    const k = this.vertex(a, c, light * 0.84);
    this.vertex(b, c, light * 0.93);
    this.vertex(d, c, light);
    this.indices.push(k, k + 1, k + 2);
    if (e) {
      this.vertex(e, c, light * 0.97);
      this.indices.push(k, k + 2, k + 3);
    }
  }
  box(c, x, y, z, w, h, l) {
    const p = (i, j, k) => [x + (i * w) / 2, y + (j * h) / 2, z + (k * l) / 2];
    for (const s of sides) {
      this.face(c, p(-s, -1, s), p(s, -1, s), p(s, 1, s), p(-s, 1, s));
      this.face(c, p(s, -1, s), p(s, -1, -s), p(s, 1, -s), p(s, 1, s));
      this.face(c, p(-1, s, s), p(1, s, s), p(1, s, -s), p(-1, s, -s));
    }
  }
  add(parent, options = {}) {
    const geo = this.geometry(),
      col = geo.attributes.color;
    for (let i = 0; i < col.array.length; i += 3) {
      let f = this.fade * (0.93 + 0.14 * this.rand());
      for (let j = i; j < i + 3; j++) col.array[j] *= f;
    }
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...options }));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
}
export function makeKago({ kind = 'yotsude', blinds = 'up', seed = 0, detail = true } = {}) {
  if (kind === 'norimono') return norimono(blinds, seed, detail);
  const group = node(),
    pivot = node(group, 0, 1.3),
    body = node(pivot, 0, -1.3),
    pole = node(group, 0, 1.3);
  const m = new Parts(detail, seed),
    p = new Parts(detail, seed),
    curtains = [];
  const cloth = [0x67745a, 0x657177, 0x82684c][seed % 3];
  const strap = 0xe1d6be,
    strapBand = 0xa99272;
  // 担ぎ棒: 四手駕籠の棒は高さ 1.30 m のまっすぐな 1 本（半径 0.036 m、下端 1.264 m）。
  p.rod(wood, [0, 0, -1.55], [0, 0, 1.55], 0.036, 0.036, detail ? 10 : 6);
  // 棒の中央前寄りに、力綱を括り付けた布の巻き帯
  p.rod(strap, [0, 0, 0.235], [0, 0, 0.285], 0.041, 0.041, detail ? 8 : 5);
  for (const s of sides) {
    if (detail)
      for (const z of [0.43, 0.48, 1.45, 1.51]) {
        p.rod(cord, [0, 0, z * s], [0, 0, (z + 0.022) * s], 0.04);
      }
    m.box(wood, 0, 0.2, s * 0.42, 0.76, 0.06, 0.052);
    m.box(wood, s * 0.346, 0.242, 0, 0.042, 0.046, 0.93);
    for (const t of sides) {
      const at = (y) => [t * (0.326 + 0.024 * y), y, s * (0.4 + 0.032 * y)];
      m.rod(bamboo, at(0.224), at(1.18), 0.024, 0.02, detail ? 7 : 4);
      if (detail)
        for (const y of [0.27, 0.31, 0.63, 0.92, 1.1, 1.14])
          m.rod(y < 0.4 || y > 1 ? cord : 0x907443, at(y), at(y + 0.019), 0.026);
      m.rod(cord, at(1.13), [0, 1.332, s * 0.43], 0.014, 0.014, 4);
    }
    // 前後の編み目。交差する斜めのひごが一段ずつ明暗を替える。
    const end = s < 0 ? 1.13 : 0.5;
    m.box(bamboo, 0, (end + 0.25) / 2, s * 0.412, 0.65, end - 0.25, 0.022);
    if (detail)
      for (let y = 0.26, j = 0; y < end - 0.025; y += 0.034, j++) {
        for (let i = 0; i < 12; i++) {
          const x = -0.324 + i * 0.054,
            z = s * 0.424;
          m.face(
            (i + j) % 2 ? straw : 0x96733f,
            [x, y, z],
            [x + 0.051, y, z],
            [x + 0.061, y + 0.031, z],
            [x + 0.01, y + 0.031, z],
            0.89 + m.rand() * 0.2,
          );
        }
      }
    m.box(wood, 0, end, s * 0.414, 0.69, 0.03, 0.038);
    const roll = node(body, s * 0.376, 1.112),
      r = new Parts(detail, seed);
    curtains.push(roll);
    r.rod(cloth, [0, 0, -0.421], [0, 0, 0.421], 0.04, 0.04, detail ? 8 : 5);
    for (const z of [-0.32, 0.32]) r.rod(cord, [0, 0, z], [0, 0, z + 0.025], 0.043, 0.043, 6);
    r.add(roll);
    const blind = node(body, s * 0.37, 1.112),
      b = new Parts(detail, seed);
    curtains.push(blind);
    wind(group, blind);
    const count = detail ? 24 : 7;
    for (let j = 0; j < count; j++) {
      const pt = (k, t) => [0.012 * Math.sin(k * 2), -0.835 * t, -0.42 + (0.84 * k) / count];
      b.face(cloth, pt(j, 0), pt(j + 1, 0), pt(j + 1, 1), pt(j, 1), 0.8 + 0.2 * b.rand());
    }
    b.box(blue, 0, -0.815, 0, 0.026, 0.045, 0.85);
    b.add(blind);
  }
  m.box(straw, 0, 0.244, 0, 0.65, 0.032, 0.8);
  if (detail) for (let i = -9; i <= 9; i++) m.box(bamboo, i * 0.033, 0.261, 0, 0.029, 0.004, 0.79);
  m.loft(
    blue,
    [
      [0.26, 0.286, 0.31],
      [0.286, 0.32, 0.35],
      [0.315, 0.29, 0.32],
    ],
    { count: 12 },
  );
  // 屋根はまっすぐな担ぎ棒（下端 1.264 m）のすぐ下（棟 1.263 m・軒 1.128 m）まで上げ、木口と裾を縁取る。
  const roof = (x) => 1.263 - 0.135 * (x / 0.436) ** 2;
  const n = detail ? 18 : 6;
  for (let i = 0; i < n; i++) {
    const x = -0.436 + (0.872 * i) / n,
      u = x + 0.872 / n;
    const a = (v, s) => [v, roof(v), s * 0.53];
    m.face(cloth, a(x, -1), a(x, 1), a(u, 1), a(u, -1), 0.95 + 0.09 * m.rand());
    for (const s of sides) {
      m.face(cloth, a(x, s), a(u, s), [u, 1.12, s * 0.53], [x, 1.12, s * 0.53]);
      if (detail) m.rod(wood, a(x, s), a(u, s), 0.009, 0.009, 3);
    }
  }
  for (const s of sides) m.box(cord, s * 0.434, 1.122, 0, 0.022, 0.025, 1.065);
  // 力綱（ちからづな）: 担ぎ棒の直下（棟の前寄り z=0.26）から客がつかまる布紐と手掛けの輪を下げる。
  m.rod(strap, [0, 1.26, 0.26], [0, 0.905, 0.26], 0.014, 0.012, detail ? 6 : 4);
  if (detail) {
    for (const y of [1.21, 1.07, 0.92]) m.rod(strapBand, [0, y, 0.26], [0, y + 0.02, 0.26], 0.016, 0.016, 6);
  }
  const loopPts = [];
  const ln = detail ? 8 : 5;
  for (let i = 0; i <= ln; i++) {
    const a = (tau * i) / ln;
    loopPts.push([0.04 * Math.sin(a), 0.855 + 0.052 * Math.cos(a), 0.26 + 0.007 * Math.sin(a * 2)]);
  }
  m.line(strap, loopPts, 0.011, detail ? 5 : 3);
  m.add(body);
  p.add(pole);
  function set({ sway = 0, pitch = 0, lift = 1, blinds: state = blinds } = {}) {
    pivot.rotation.set(pitch * lift, 0, sway * lift);
    pivot.position.y = pole.position.y = 1.3 - 0.17 * (1 - lift);
    curtains.forEach((g, i) => (g.visible = (i % 2 === 0) === (state === 'up')));
  }
  set();
  return { group, cage: body, set, pole, seat: V(0, 0.315, 0), carriers: [1.2, -1.2].map((z) => ({ x: -0.15, z })) };
}

// 車軸を中心に回す。車輪の木の輪は内外と木口を別の面にする。
function wheel(m, r) {
  const n = m.detail ? 32 : 14;
  const pt = (x, a, d) => [x, Math.cos(a) * d, Math.sin(a) * d];
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n,
      b = (tau * (j + 1)) / n;
    for (const s of sides) {
      const x = s * 0.034;
      m.face(j % 4 ? wood : 0x926039, pt(x, a, r), pt(x, b, r), pt(x, b, r - 0.061), pt(x, a, r - 0.061));
      const d = s > 0 ? r : r - 0.061;
      m.face(s > 0 ? 0x513928 : wood, pt(-0.034, a, d), pt(-0.034, b, d), pt(0.034, b, d), pt(0.034, a, d));
    }
  }
  const count = m.detail ? 16 : 10;
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    m.rod(wood, pt(0, a, 0.066), pt(0, a, r - 0.051), 0.029, 0.018, m.detail ? 5 : 3);
    if (m.detail) m.rod(cord, pt(0.033, a, r - 0.033), pt(0.038, a, r - 0.033), 0.009, 0.009, 4);
  }
  m.rod(wood, [-0.105, 0, 0], [0.105, 0, 0], 0.097, 0.097, m.detail ? 12 : 6);
  if (m.detail) for (const s of sides) m.rod(cord, [s * 0.08, 0, 0], [s * 0.099, 0, 0], 0.102);
}
function cargo(m, load) {
  const d = m.detail,
    shift = (m.rand() - 0.5) * 0.075,
    y = 0.795;
  let top = 0.0;
  if (load === 'tawara' || load === 'taru') {
    const rice = load === 'tawara';
    for (const z of rice ? [-0.44, 0, 0.44] : [-0.31, 0.31]) {
      const start = m.positions.length;
      const r = rice ? 0.202 : 0.266,
        h = rice ? 0.335 : 0.29;
      const rows = d
        ? [
            [-1, 0.8, 0.68],
            [-0.88, 0.95, 0.91],
            [-0.42, 1, 0.98],
            [0.42, 1, 1],
            [0.88, 0.95, 0.94],
            [1, 0.8, 0.8],
          ]
        : [
            [-1, 0.86],
            [0, 1],
            [1, 0.86],
          ];
      m.loft(
        rice ? straw : wood,
        rows.map(([k, w, l]) => [k * h, r * w, r * w, 0, 0, l]),
        { count: 14, pleats: rice ? 0.034 : 0.012 },
      );
      for (const k of d ? [-0.8, -0.53, 0, 0.53, 0.8] : [-0.74, 0.74]) {
        const radius = r * (Math.abs(k) > 0.7 ? 0.998 : 1.052);
        m.rod(rice ? cord : bamboo, [0, k * h - 0.012, 0], [0, k * h + 0.012, 0], radius, radius, d ? 14 : 6);
      }
      if (d)
        for (let i = 0; i < 14; i += 2) {
          const a = (i * tau) / 14,
            pt = (k, w) => [Math.cos(a) * r * w, k * h, Math.sin(a) * r * w];
          m.line(rice ? 0xd6b675 : cord, [pt(-0.91, 0.94), pt(-0.42, 1.01), pt(0.42, 1.01), pt(0.91, 0.94)], 0.004, 3);
        }
      m.transform(start, (x, v, u) => (rice ? [v, y + r + x, z + shift + u] : [x, y + h + v, z + shift + u]));
    }
    top = y + (rice ? 0.414 : 0.586);
  } else if (load === 'zaimoku') {
    for (let i = 0; i < 5; i++)
      m.rod(
        i % 2 ? wood : 0x93633e,
        [(i - 2) * 0.133, y + 0.066, -1.34 - m.rand() * 0.18],
        [(i - 2) * 0.133, y + 0.066, 0.94],
        0.071,
        0.06,
        d ? 9 : 5,
      );
    for (let i = 0; i < 3; i++)
      m.box(i % 2 ? bamboo : 0xb07b47, 0, y + 0.166 + i * 0.069, -0.19 + shift * i, 0.56, 0.066, 2.25);
    top = y + 0.34;
  } else if (load === 'nimotsu') {
    m.box(0x613d2c, 0, y + 0.163, shift - 0.24, 0.62, 0.326, 0.84);
    m.box(wood, 0, y + 0.337, shift - 0.24, 0.65, 0.055, 0.86);
    for (const z of [-0.57, 0.09]) m.box(iron, 0, y + 0.186, z + shift, 0.656, 0.373, 0.033);
    m.box(bamboo, 0, y + 0.18, 0.42 + shift, 0.58, 0.36, 0.45);
    if (d) for (let i = 1; i < 12; i++) m.box(i % 3 ? straw : cord, 0, y + i * 0.03, 0.42 + shift, 0.59, 0.012, 0.46);
    m.loft(
      0x99835a,
      [
        [y + 0.36, 0.25, 0.31, 0, -0.2],
        [y + 0.49, 0.31, 0.39, 0, -0.2],
        [y + 0.61, 0.24, 0.29, 0, -0.2],
      ],
      { count: 10, pleats: 0.06 },
    );
    top = y + 0.62;
  } else return;
  for (const s of sides) {
    const z = s * 0.36 + shift,
      h = load === 'nimotsu' && s > 0 ? y + 0.37 : top;
    m.line(
      cord,
      [
        [-0.35, 0.72, z],
        [-0.3, h - 0.052, z],
        [0, h, z],
        [0.3, h - 0.052, z],
        [0.35, 0.72, z],
      ],
      0.014,
      d ? 5 : 3,
    );
  }
}
export function makeDaihachi({ load = 'none', seed = 0, detail = true } = {}) {
  const group = node(),
    wheelRadius = 0.63,
    bed = node(group, 0, wheelRadius),
    wheels = [];
  const m = new Parts(detail, seed);
  for (const s of sides) {
    const g = node(group, s * 0.49, wheelRadius),
      w = new Parts(detail, seed);
    wheel(w, wheelRadius);
    w.add(g);
    wheels.push(g);
    m.box(wood, s * 0.322, 0.701, 0, 0.064, 0.104, 1.79);
    m.rod(wood, [s * 0.322, 0.7, 0.68], [s * 0.332, 0.975, 1.925], 0.042, 0.029, detail ? 7 : 4);
    // 後ろの押し棒を支える腕木: 2 人が並んで押せるよう左右へ開き、内のり 1.03 m（中心 ±0.545 m）を確保する。
    m.rod(wood, [s * 0.322, 0.72, -0.74], [s * 0.545, 1.026, -0.91], 0.03, 0.028, detail ? 6 : 4);
    m.rod(wood, [s * 0.322, 0.706, -0.885], [s * 0.455, 0.9, -0.84], 0.021, 0.019, detail ? 5 : 3);
    if (detail) {
      for (const z of [-0.77, 0, 0.77]) m.box(cord, s * 0.322, 0.715, z, 0.073, 0.114, 0.041);
      m.rod(cord, [s * 0.525, 1.026, -0.91], [s * 0.565, 1.026, -0.91], 0.035, 0.035, 5);
    }
  }
  m.rod(wood, [-0.63, 0.63, 0], [0.63, 0.63, 0], 0.049);
  m.rod(wood, [-0.407, 0.975, 1.925], [0.407, 0.975, 1.925], 0.03);
  m.rod(wood, [-0.6, 1.026, -0.91], [0.6, 1.026, -0.91], 0.03, 0.03, detail ? 6 : 4);
  const n = detail ? 15 : 8;
  for (let i = 0; i < n; i++) m.box(i % 3 ? wood : 0x97643b, 0, 0.771, (i / (n - 1) - 0.5) * 1.61, 0.737, 0.045, 1.34 / n);
  cargo(m, load);
  m.add(bed).position.y = -wheelRadius;
  const base = V(0.322, 0.755, 0.93),
    line = new Parts(detail, seed);
  line.rod(cord, [0, 0, 0], [0, 1, 0], 0.014, 0.014, 5);
  const link = line.add(bed),
    up = V(0, 1, 0),
    dir = V();
  link.position.copy(base);
  link.position.y -= wheelRadius;
  function setRope(to) {
    dir.subVectors(to, base);
    link.scale.y = dir.length();
    link.visible = link.scale.y > 0;
    if (link.visible) link.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  setRope(V(0.332, 0.975, 1.925));
  const restTilt = Math.atan2(0.345, 1.925) + Math.asin(0.6 / Math.hypot(0.345, 1.925));
  function set({ travel = 0, tilt = 0 } = {}) {
    for (const g of wheels) g.rotation.x = travel / wheelRadius;
    bed.rotation.x = tilt;
  }
  return {
    group,
    set,
    wheels,
    wheelRadius,
    restTilt,
    puller: { x: 0, z: 1.63 },
    grips: sides.map((s) => V(s * 0.21, 0.975, 1.925)),
    push: [{ x: 0, z: -1.41, hands: sides.map((s) => V(s * 0.21, 1.026, -0.91)) }],
    rope: { base, setRope },
    setRope,
  };
}

// 蛇腹の谷に陰を付け、点灯時は紙だけを発光させる。
export function makeChochin({ kind = 'bura', seed = 0, detail = true } = {}) {
  const group = node(),
    high = kind === 'takahari',
    bow = kind === 'yumihari',
    small = kind === 'odawara';
  const h = high ? 0.61 : small ? 0.236 : 0.36,
    r = high ? 0.22 : small ? 0.084 : 0.145;
  const y = high ? 3.25 : bow ? h * 0.5 + 0.09 : small ? 0 : 0.075,
    z = high ? 0.34 : bow ? 0.21 : small ? 0 : 0.59;
  const hanger = node(group, 0, y, z),
    body = node(hanger, 0, -0.09);
  const handle = new Parts(detail, seed),
    frame = new Parts(detail, seed),
    shade = new Parts(detail, seed);
  if (high || (!bow && !small)) {
    if (high) handle.rod(bamboo, [0, 0, 0], [0, 3.39, 0], 0.044, 0.022);
    handle.rod(wood, [0, high ? y : 0, high ? -0.09 : -0.14], [0, y, z + 0.04], 0.018, 0.012, 5);
    if (detail)
      for (let i = 0; i < 2; i++) {
        const a = high ? i * 2.89 + 0.32 : 0;
        if (high) handle.rod(cord, [0, a, 0], [0, a + 0.023, 0], 0.048 - i * 0.021, 0.048 - i * 0.021, 4);
        else handle.rod(cord, [0, 0.074, z + i * 0.022], [0, 0.074, z + i * 0.022 + 0.016], 0.016);
      }
    handle.add(group);
  }
  for (const s of sides) frame.rod(ink, [0, 0.09, 0], [s * r * 0.58, 0, 0], 0.005, 0.005, 3);
  if (bow)
    frame.line(
      bamboo,
      [
        [0, 0, 0],
        [0, -0.028, -z * 0.82],
        [0, -h * 0.5 + 0.048, -z],
        [0, -h * 0.5 - 0.048, -z],
        [0, -h + 0.028, -z * 0.82],
        [0, -h, 0],
      ],
      0.012,
      detail ? 5 : 3,
    );
  const rows = [],
    n = detail ? 12 : 5;
  for (let j = 0; j <= n; j++) {
    const u = j / n,
      w = r * (small ? 0.92 + 0.08 * Math.sin(Math.PI * u) : 0.62 + 0.38 * Math.sin(Math.PI * u) ** 0.62);
    rows.push([(u - 1) * h, w, w, 0, 0, (j % 2 ? 0.78 : 1) * (0.76 + 0.3 * Math.sin(Math.PI * u))]);
  }
  shade.loft(paper, rows, { count: 10 });
  for (const a of [-h, 0]) {
    frame.rod(
      ink,
      [0, a - 0.017, 0],
      [0, a + 0.017, 0],
      r * (small ? 0.99 : 0.72),
      r * (small ? 0.99 : 0.72),
      detail ? 9 : 6,
    );
  }
  if (detail)
    for (const u of [0.25, 0.75]) {
      const [a, w] = rows[n * u];
      frame.rod(seed % 2 ? ink : red, [0, a - 0.006, 0], [0, a + 0.006, 0], w * 1.034, w * 1.034, 10);
    }
  frame.add(body);
  wind(group, hanger);
  const lamp = shade.add(body);
  function set({ swing = [0, 0], glow = 0 } = {}) {
    hanger.rotation.set(swing[0], 0, swing[1]);
    lamp.material.emissive.setHex(0xff9c33).multiplyScalar(glow);
    lamp.material.color.setRGB(1, 1 - 0.41 * glow, 1 - 0.72 * glow);
  }
  return { group, set, grip: V(0, high ? 1 : 0, 0) };
}
export function makeHyoshigi({ detail = true, seed = 0 } = {}) {
  const [left, right] = sides.map((s) => {
    const g = node(),
      m = new Parts(detail, seed);
    m.box(wood, 0, 0.029, 0, 0.04, 0.255, 0.046);
    m.box(cord, 0, -0.077, 0, 0.043, 0.019, 0.049);
    m.line(
      blue,
      [
        [0, -0.078, 0],
        [0, -0.145, -0.045],
        [s * 0.12, 0.17, -0.23],
        [s * 0.16, 0.35, -0.34],
      ],
      0.004,
      detail ? 5 : 3,
    );
    m.add(g);
    return g;
  });
  return { left, right };
}
export function makeKanabo({ detail = true, seed = 0 } = {}) {
  const g = node(),
    m = new Parts(detail, seed);
  m.rod(iron, [0, -0.95, 0], [0, 0.55, 0], 0.014, 0.009, detail ? 7 : 4);
  for (const y of [-0.92, -0.81, 0.51]) m.rod(iron, [0, y, 0], [0, y + 0.023, 0], 0.027, 0.027, detail ? 6 : 4);
  for (const s of sides) {
    const pts = [],
      n = detail ? 10 : 5;
    for (let i = 0; i <= n; i++)
      pts.push([s * 0.046 + 0.043 * Math.cos((tau * i) / n), -0.866 + 0.043 * Math.sin((tau * i) / n), 0]);
    m.line(iron, pts, 0.006, 3);
  }
  m.add(g);
  return g;
}

// 水滴の扇を相似に広げ、中心を放物線で落とす。終点では全粒が地表に揃う。
export function makeUchimizu({ height = 0.7, seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < (detail ? 29 : 10); i++) {
    const x = (m.rand() - 0.5) * 1.65,
      z = 1.5 + m.rand() * (1 - 0.42 * Math.abs(x)),
      y = (m.rand() - 0.5) * 0.36;
    const r = 0.009 + m.rand() * 0.017;
    m.rod(i % 3 ? 0xb8dbe4 : 0xf5f6ef, [x, y, z], [x * 0.96, y + 0.043, z - 0.097], r, 0.002, 3);
  }
  for (let i = 0; i < (detail ? 9 : 4); i++) {
    const x = (m.rand() - 0.5) * 1.04,
      z = 1.65 + m.rand() * 0.42;
    const w = 0.012 + 0.023 * m.rand(),
      v = 0.31 + 0.24 * m.rand();
    const a = [x * 0.85 - w, 0.073, z - v * 0.47],
      b = [x * 0.85 + w, 0.09, z - v * 0.47];
    m.face(0x8fa8ad, [x - w * 0.3, 0.008, z], [x + w * 0.3, 0.012, z], b, a);
    m.face(0xb4c6c5, a, b, [x * 0.68, 0.095, z - v]);
  }
  m.add(group, { transparent: true, opacity: 0.66, depthWrite: false }).castShadow = false;
  function set(k) {
    group.children[0].position.y = 1.32 * k * (1 - k) - height * k;
    group.children[0].scale.set(k, 4 * k * (1 - k), k);
    group.visible = k > 0 && k < 1;
  }
  set(0);
  return { group, set };
}
const wetFieldCache = new Map(),
  wetTexCache = new Map();
function wetField(variant) {
  if (wetFieldCache.has(variant)) return wetFieldCache.get(variant);
  const N = 160,
    field = new Float32Array(N * N);
  const rand = random(9137 + variant * 131);
  // 土の吸い込みムラ用の 2 次元格子ノイズ
  const G = 24,
    grid = Float32Array.from({ length: G * G }, () => rand());
  const noise2 = (u, v) => {
    const fx = u * (G - 1),
      fy = v * (G - 1);
    const ix = Math.floor(fx),
      iy = Math.floor(fy),
      tx = fx - ix,
      ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx),
      sy = ty * ty * (3 - 2 * ty);
    const ix1 = Math.min(G - 1, ix + 1),
      iy1 = Math.min(G - 1, iy + 1);
    const a = grid[iy * G + ix] * (1 - sx) + grid[iy * G + ix1] * sx;
    const b = grid[iy1 * G + ix] * (1 - sx) + grid[iy1 * G + ix1] * sx;
    return a * (1 - sy) + b * sy;
  };
  // 打ち水を振った跡: 中心に 2〜3 の柔らかい濡れ塊を重ね、角度ゆらぎで自然な輪郭にする。
  const p1 = rand() * tau,
    p2 = rand() * tau,
    p3 = rand() * tau;
  const blobs = [
    [0, 0, 0.52, 0.43, 1.0],
    [-0.24 + (rand() - 0.5) * 0.12, -0.05 + (rand() - 0.5) * 0.14, 0.38, 0.31, 0.88],
    [0.25 + (rand() - 0.5) * 0.12, 0.04 + (rand() - 0.5) * 0.14, 0.37, 0.3, 0.85],
    [(rand() - 0.5) * 0.32, (rand() - 0.5) * 0.24, 0.28, 0.23, 0.72],
  ];
  for (let y = 0; y < N; y++) {
    const ny = (y + 0.5) / N * 2 - 1;
    for (let x = 0; x < N; x++) {
      const nx = (x + 0.5) / N * 2 - 1;
      const a = Math.atan2(ny, nx);
      const wobble = 1 + 0.11 * Math.sin(2 * a + p1) + 0.07 * Math.sin(3 * a + p2) + 0.045 * Math.cos(5 * a + p3);
      const n1 = noise2((x + 0.5) / N, (y + 0.5) / N);
      const n2 = noise2(((x * 2.3) % N) / N, ((y * 2.3) % N) / N);
      let w = 0;
      for (const [cx, cy, rx, ry, amp] of blobs) {
        const d = Math.hypot((nx - cx) / (rx * wobble), (ny - cy) / (ry * wobble));
        const t = Math.max(0, Math.min(1, (1.12 - d) / 0.85));
        w = Math.max(w, amp * t * t * (3 - 2 * t));
      }
      // 縁に近いほど土の吸い込みムラを強く出し、単調な輪郭を消す
      w = Math.max(0, w * (0.86 + 0.28 * n1) - (1 - w) * 0.12 * (1 - n2));
      field[y * N + x] = Math.min(1, w);
    }
  }
  // 縁と外周の細かい飛び沫の点々（内縁に中粒・外周に細かい飛沫を多数散らす）
  const splat = (cx, cy, r, stretch, ang, strength) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    const pad = Math.ceil((r * stretch + 0.015) * (N / 2));
    const gx = Math.floor(((cx + 1) * 0.5) * N),
      gy = Math.floor(((cy + 1) * 0.5) * N);
    const x0 = Math.max(1, gx - pad),
      x1 = Math.min(N - 2, gx + pad);
    const y0 = Math.max(1, gy - pad),
      y1 = Math.min(N - 2, gy + pad);
    for (let py = y0; py <= y1; py++) {
      const dy = ((py + 0.5) / N) * 2 - 1 - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = ((px + 0.5) / N) * 2 - 1 - cx;
        const rx = (dx * ca + dy * sa) / (r * stretch);
        const ry = (-dx * sa + dy * ca) / r;
        const d = Math.hypot(rx, ry);
        if (d >= 1) continue;
        const v = strength * (1 - d * d) ** 1.25;
        const idx = py * N + px;
        if (v > field[idx]) field[idx] = v;
      }
    }
  };
  for (let i = 0; i < 95; i++) {
    const a = rand() * tau,
      rad = 0.31 + 0.4 * Math.sqrt(rand());
    splat(Math.cos(a) * rad * 0.94, Math.sin(a) * rad * 0.86, 0.015 + 0.025 * rand(), 1.15 + 0.55 * rand(), a + (rand() - 0.5) * 0.45, 0.48 + 0.36 * rand());
  }
  for (let i = 0; i < 165; i++) {
    const a = rand() * tau,
      rad = 0.48 + 0.42 * rand();
    splat(Math.cos(a) * rad * 0.95, Math.sin(a) * rad * 0.9, 0.007 + 0.014 * rand(), 1.1 + 0.65 * rand(), a + (rand() - 0.5) * 0.35, 0.22 + 0.36 * rand());
  }
  // 板の外周 6% で確実に 0 へ落とし、四角い縁を一切出さない
  for (let y = 0; y < N; y++) {
    const ny = ((y + 0.5) / N) * 2 - 1;
    for (let x = 0; x < N; x++) {
      const nx = ((x + 0.5) / N) * 2 - 1;
      const edge = Math.max(Math.abs(nx), Math.abs(ny));
      if (edge > 0.88) {
        const fade = Math.max(0, (0.98 - edge) / 0.1);
        field[y * N + x] *= fade * fade;
      }
    }
  }
  const out = { N, field };
  wetFieldCache.set(variant, out);
  return out;
}
function wetTexture(variant, bucket) {
  const key = `${variant}:${bucket}`;
  if (wetTexCache.has(key)) return wetTexCache.get(key);
  const { N, field } = wetField(variant);
  const px = new Uint8Array(N * N * 4);
  const k = bucket / 10; // 0.1..1.0（1 が撒きたて、小さいほど乾いて縁から消える）
  const dry = (1 - k) * 0.74;
  const span = 0.24 + 0.34 * k;
  for (let i = 0; i < N * N; i++) {
    const w = field[i];
    const t = Math.max(0, Math.min(1, (w - dry) / span));
    const s = t * t * (3 - 2 * t);
    // まん中の濃い濡れ土は暗くしっとり、縁は土になじむ淡い湿り色
    const r = Math.round(92 - 42 * s);
    const g = Math.round(74 - 36 * s);
    const b = Math.round(54 - 28 * s);
    const a = Math.round(255 * s * (0.28 + 0.5 * k));
    const o = i * 4;
    px[o] = r;
    px[o + 1] = g;
    px[o + 2] = b;
    px[o + 3] = a;
  }
  const tex = new T.DataTexture(px, N, N);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  wetTexCache.set(key, tex);
  return tex;
}
export function makeWetGround({ size = 1.6, seed = 0, detail = true } = {}) {
  const variant = ((seed | 0) % 5 + 5) % 5;
  const nx = detail ? 4 : 1,
    nz = detail ? 4 : 1;
  const hw = size * 0.68,
    hd = size * 0.52;
  const pos = [],
    col = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= nz; j++) {
    const v = j / nz,
      z = (v * 2 - 1) * hd;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        x = (u * 2 - 1) * hw;
      pos.push(x, 0, z);
      col.push(1, 1, 1);
      uv.push(u, v);
      if (i > 0 && j > 0) {
        const a = (j - 1) * (nx + 1) + (i - 1),
          b = a + 1,
          d = j * (nx + 1) + i,
          e = d - 1;
        idx.push(a, e, d, a, d, b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    map: wetTexture(variant, 10),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.position.y = 0.005;
  let lastBucket = 10;
  function set(k) {
    const c = Math.max(0, Math.min(1, k));
    mesh.visible = c > 0;
    if (c <= 0) return;
    const bucket = Math.max(1, Math.min(10, Math.ceil(c * 10)));
    if (bucket !== lastBucket) {
      lastBucket = bucket;
      mat.map = wetTexture(variant, bucket);
      mat.needsUpdate = true;
    }
    const top = bucket / 10;
    mat.opacity = c < 0.1 ? c / 0.1 : 0.72 + 0.28 * (c / top);
  }
  set(1);
  return { mesh, set };
}
function vessel(m, r, h) {
  const n = m.detail ? 14 : 7;
  const pt = (i, y, w) => [Math.sin((i * tau) / n) * r * w, y, Math.cos((i * tau) / n) * r * w];
  for (let i = 0; i < n; i++) {
    m.face(i % 2 ? bamboo : straw, pt(i, 0, 0.89), pt(i + 1, 0, 0.89), pt(i + 1, h, 1), pt(i, h, 1));
    m.face(wood, pt(i, h, 1), pt(i + 1, h, 1), pt(i + 1, h, 0.91), pt(i, h, 0.91));
    m.face(bamboo, pt(i, h, 0.91), pt(i + 1, h, 0.91), pt(i + 1, 0.005, 0.8), pt(i, 0.005, 0.8));
    m.face(wood, [0, 0.005, 0], pt(i, 0.005, 0.81), pt(i + 1, 0.005, 0.81));
    if (m.detail)
      for (const f of [0.14, 0.82]) {
        const w = 0.9 + 0.11 * f;
        m.face(
          cord,
          pt(i, h * f, w),
          pt(i + 1, h * f, w),
          pt(i + 1, h * (f + 0.07), w + 0.008),
          pt(i, h * (f + 0.07), w + 0.008),
        );
      }
  }
}
export function makeHishaku({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  vessel(m, 0.061, 0.067);
  m.transform(0, (x, y, z) => [x, y - 0.036, z + 0.473]);
  m.rod(bamboo, [0, 0, -0.09], [0, 0, 0.427], 0.011, 0.009, detail ? 7 : 4);
  m.add(group);
  group.mouth = V(0, 0.031, 0.534);
  return group;
}
export function makeTeoke({ water = true, detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  vessel(m, 0.153, 0.229);
  for (const s of sides) m.box(bamboo, s * 0.144, 0.265, 0, 0.016, 0.193, 0.047);
  m.rod(wood, [-0.165, 0.33, 0], [0.165, 0.33, 0], 0.016, 0.016, detail ? 7 : 4);
  const n = detail ? 14 : 7;
  for (let i = 0; i < n; i++) {
    const p = (j) => [0.135 * Math.sin((j * tau) / n), 0.178, 0.135 * Math.cos((j * tau) / n)];
    if (water) m.face(0x607a7a, [0, 0.178, 0], p(i), p(i + 1), null, 0.78 + 0.4 * m.rand());
  }
  m.add(group);
  group.grip = V(0, 0.33, 0);
  return group;
}

// 武家の乗物。中央でせり上げた棒から箱を吊り、左右の戸を後ろへ引く。
function norimono(blinds, seed, detail) {
  const group = node(),
    pole = node(group, 0, 1.3),
    pivot = node(group, 0, 1.3),
    body = node(pivot, 0, -1.3);
  const p = new Parts(detail, seed),
    m = new Parts(detail, seed),
    doors = [],
    gold = 0xb79550,
    lacquer = 0x281e1d;
  p.rod(lacquer, [0, 0.176, -0.49], [0, 0.176, 0.49], 0.058);
  for (const s of sides) {
    p.rod(lacquer, [0, 0.176, s * 0.49], [0, 0, s * 1.09], 0.058, 0.038);
    p.rod(lacquer, [0, 0, s * 1.09], [0, 0, s * 2.27], 0.038, 0.038, detail ? 10 : 5);
    for (const z of detail ? [1.09, 2.13, 2.22] : [2.22]) p.rod(gold, [0, 0, z * s], [0, 0, (z + 0.05) * s], 0.043);
    m.box(lacquer, 0, 0.78, s * 0.595, 0.82, 1.04, 0.052);
    m.box(ink, s * 0.408, 0.77, -0.3, 0.042, 1.02, 0.6);
    m.box(lacquer, s * 0.413, 0.315, 0, 0.056, 0.16, 1.23);
    m.box(lacquer, s * 0.413, 1.211, 0, 0.056, 0.128, 1.23);
    m.box(gold, s * 0.444, 0.361, 0, 0.007, 0.012, 1.22);
    m.box(lacquer, 0, 0.207, s * 0.485, 0.82, 0.096, 0.083);
    m.box(lacquer, 0, 1.368, s * 0.419, 0.139, 0.169, 0.085);
    const door = node(body, s * 0.455, 0),
      d = new Parts(detail, seed);
    doors.push(door);
    d.box(ink, 0, 0.57, 0.284, 0.034, 0.401, 0.582);
    d.box(0x957141, 0, 0.946, 0.284, 0.024, 0.369, 0.56);
    for (const t of sides) {
      d.box(lacquer, 0, 0.77, 0.284 + t * 0.269, 0.05, 0.806, 0.054);
      m.box(lacquer, s * 0.423, 0.779, t * 0.583, 0.059, 1.058, 0.063);
      if (detail) {
        for (const y of [0.327, 1.224]) m.box(gold, s * 0.423, y, t * 0.583, 0.07, 0.087, 0.071);
        m.box(0x42322a, s * 0.437, 0.762, -0.31 + t * 0.22, 0.017, 0.76, 0.024);
      }
    }
    for (const y of [0.778, 1.127]) d.box(lacquer, 0, y, 0.284, 0.048, 0.042, 0.549);
    if (detail) {
      for (let i = 0; i < 16; i++) d.box(bamboo, 0, 0.805 + i * 0.019, 0.284, 0.032, 0.01, 0.49);
      for (const z of [0.127, 0.434]) d.box(cord, 0, 0.96, z, 0.038, 0.313, 0.016);
    }
    d.box(gold, 0, 0.694, 0.481, 0.059, 0.078, 0.026);
    d.add(door);
  }
  m.box(wood, 0, 0.254, 0, 0.87, 0.073, 1.248);
  m.loft(
    red,
    [
      [0.291, 0.34, 0.413],
      [0.34, 0.352, 0.447],
      [0.364, 0.319, 0.399],
    ],
    { count: 12 },
  );
  const n = detail ? 20 : 6;
  for (let i = 0; i < n; i++) {
    const pt = (j, s) => {
      const u = (j * 2) / n - 1;
      return [u * 0.492, 1.414 - 0.129 * u * u, s * (0.68 + 0.033 * u * u)];
    };
    m.face(lacquer, pt(i, -1), pt(i, 1), pt(i + 1, 1), pt(i + 1, -1));
    for (const s of sides) {
      const a = pt(i, s),
        b = pt(i + 1, s);
      m.face(ink, a, b, [b[0], 1.25, b[2]], [a[0], 1.25, a[2]]);
      if (detail) m.rod(gold, a, b, 0.008, 0.008, 3);
    }
  }
  for (const s of sides) m.box(lacquer, 0.49 * s, 1.27, 0, 0.027, 0.05, 1.427);
  m.add(body);
  p.add(pole);
  function set({ sway = 0, pitch = 0, lift = 1, blinds: state = blinds, open = state === 'up' ? 1 : 0 } = {}) {
    pivot.rotation.set(pitch * lift, 0, sway * lift);
    pivot.position.y = pole.position.y = 1.3 - 0.159 * (1 - lift);
    for (const door of doors) door.position.z = -0.585 * open;
  }
  set();
  return { group, cage: body, pole, set, seat: V(0, 0.364, 0), carriers: [1.27, 1.92, -1.27, -1.92].map((z) => ({ x: -0.15, z })) };
}

const takoTexCache = new Map();
function takoTexture(kind, variant) {
  const key = `${kind}:${variant}`;
  if (takoTexCache.has(key)) return takoTexCache.get(key);
  const W = 256,
    H = 256;
  const px = new Uint8Array(W * H * 4);
  const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  const C = {
    paper: rgb(0xf2e6cb),
    red: rgb(0xc43222),
    blue: rgb(0x1f3654),
    ink: rgb(0x1c1a19),
    gold: rgb(0xd9a22e),
    white: rgb(0xf8f3e6),
    skin: rgb(0xefd3b2),
    ochre: rgb(0xa86b2d),
  };
  const set = (x, y, col) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const o = (y * W + x) * 4;
    px[o] = col[0];
    px[o + 1] = col[1];
    px[o + 2] = col[2];
    px[o + 3] = 255;
  };
  const fill = (col) => {
    for (let i = 0; i < W * H; i++) {
      const o = i * 4;
      px[o] = col[0];
      px[o + 1] = col[1];
      px[o + 2] = col[2];
      px[o + 3] = 255;
    }
  };
  const rect = (x0, y0, x1, y1, col) => {
    const a = Math.max(0, Math.floor(Math.min(x0, x1))),
      b = Math.min(W - 1, Math.ceil(Math.max(x0, x1)));
    const c = Math.max(0, Math.floor(Math.min(y0, y1))),
      d = Math.min(H - 1, Math.ceil(Math.max(y0, y1)));
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) set(x, y, col);
  };
  const ellipse = (cx, cy, rx, ry, col) => {
    const a = Math.max(0, Math.floor(cx - rx - 1)),
      b = Math.min(W - 1, Math.ceil(cx + rx + 1));
    const c = Math.max(0, Math.floor(cy - ry - 1)),
      d = Math.min(H - 1, Math.ceil(cy + ry + 1));
    for (let y = c; y <= d; y++)
      for (let x = a; x <= b; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(x, y, col);
      }
  };
  const ring = (cx, cy, rx, ry, thick, col) => {
    const a = Math.max(0, Math.floor(cx - rx - thick - 1)),
      b = Math.min(W - 1, Math.ceil(cx + rx + thick + 1));
    const c = Math.max(0, Math.floor(cy - ry - thick - 1)),
      d = Math.min(H - 1, Math.ceil(cy + ry + thick + 1));
    for (let y = c; y <= d; y++)
      for (let x = a; x <= b; x++) {
        const outer = ((x - cx) / (rx + thick * 0.5)) ** 2 + ((y - cy) / (ry + thick * 0.5)) ** 2;
        const inner = ((x - cx) / Math.max(1, rx - thick * 0.5)) ** 2 + ((y - cy) / Math.max(1, ry - thick * 0.5)) ** 2;
        if (outer <= 1 && inner >= 1) set(x, y, col);
      }
  };
  const seg = (x0, y0, x1, y1, r, col) => {
    const dx = x1 - x0,
      dy = y1 - y0,
      l2 = dx * dx + dy * dy || 1;
    const a = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)),
      b = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + r + 1));
    const c = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)),
      d = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r + 1));
    for (let y = c; y <= d; y++)
      for (let x = a; x <= b; x++) {
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2));
        if (Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t)) <= r) set(x, y, col);
      }
  };

  // UV の v=0 が下端、v=1 が上端（DataTexture は y=0 が下端）
  if (kind === 'yakko') {
    const bodyCol = [C.red, C.blue, C.ochre][variant % 3];
    const subCol = variant % 3 === 0 ? C.blue : C.red;
    fill(bodyCol);
    // 両袖の先（白い手・袖口）と袖の太い縁取り
    rect(0, 108, 34, 194, C.paper);
    rect(222, 108, 255, 194, C.paper);
    rect(30, 108, 42, 194, C.ink);
    rect(214, 108, 226, 194, C.ink);
    // 袖の下縁と肩の太い墨線
    rect(0, 106, 255, 118, C.ink);
    rect(0, 184, 255, 196, C.ink);
    // 胴の角帯と裾の色分け
    rect(72, 0, 184, 58, subCol);
    rect(72, 54, 184, 86, C.gold);
    rect(72, 50, 184, 58, C.ink);
    rect(72, 82, 184, 90, C.ink);
    // 胸の襟合わせ（白い半襟＋太い墨襟）
    seg(94, 186, 128, 122, 11, C.paper);
    seg(162, 186, 128, 122, 11, C.paper);
    seg(88, 186, 128, 116, 5, C.ink);
    seg(168, 186, 128, 116, 5, C.ink);
    // 胸の白い丸（無地）
    ellipse(100, 152, 12, 12, C.white);
    ellipse(156, 152, 12, 12, C.white);
    // 奴の顔（上部の頭領域 y = 184..255）。四隅を和紙地にして髷の輪郭をくっきり浮かせる。
    rect(82, 184, 174, 255, C.paper);
    ellipse(128, 214, 34, 30, C.skin);
    ring(128, 214, 34, 30, 5, C.ink);
    // 奴の髷（頭頂の大きなちょんまげ＋左右の鬢）
    ellipse(128, 244, 16, 10, C.ink);
    rect(92, 214, 102, 238, C.ink);
    rect(154, 214, 164, 238, C.ink);
    rect(96, 232, 160, 244, C.ink);
    // 奴の太い眉・睨み目・頬の朱・大きな鼻・への字口
    ellipse(108, 206, 8, 5, C.red);
    ellipse(148, 206, 8, 5, C.red);
    seg(100, 224, 122, 228, 4.2, C.ink);
    seg(156, 224, 134, 228, 4.2, C.ink);
    ellipse(112, 216, 9, 5.5, C.white);
    ellipse(144, 216, 9, 5.5, C.white);
    ellipse(114, 216, 4.5, 4.5, C.ink);
    ellipse(142, 216, 4.5, 4.5, C.ink);
    seg(128, 219, 128, 204, 3.8, C.ink);
    seg(115, 195, 128, 200, 3.6, C.ink);
    seg(128, 200, 141, 195, 3.6, C.ink);
  } else {
    const mode = variant % 4;
    if (mode === 0) {
      // 1) 達磨: 朱赤の頭巾・白い顔に太眉とギョロ目・胸の金筋
      fill(C.paper);
      // 達磨の大きな赤い胴と頭巾
      ellipse(128, 124, 104, 114, C.red);
      ring(128, 124, 104, 114, 11, C.ink);
      // 胸の太い山吹色の衣の合わせ
      seg(64, 52, 128, 116, 12, C.gold);
      seg(192, 52, 128, 116, 12, C.gold);
      seg(64, 52, 128, 116, 4.5, C.ink);
      seg(192, 52, 128, 116, 4.5, C.ink);
      // 白い顔面
      ellipse(128, 152, 62, 52, C.skin);
      ring(128, 152, 62, 52, 8, C.ink);
      // 太い吊り眉・大きな白目と黒目・髭とへの字口
      seg(82, 174, 122, 166, 7, C.ink);
      seg(174, 174, 134, 166, 7, C.ink);
      ellipse(104, 152, 17, 15, C.white);
      ellipse(152, 152, 17, 15, C.white);
      ring(104, 152, 17, 15, 5, C.ink);
      ring(152, 152, 17, 15, 5, C.ink);
      ellipse(106, 152, 8, 8, C.ink);
      ellipse(150, 152, 8, 8, C.ink);
      seg(102, 124, 128, 132, 6, C.ink);
      seg(128, 132, 154, 124, 6, C.ink);
      seg(92, 112, 128, 106, 5.5, C.ink);
      seg(164, 112, 128, 106, 5.5, C.ink);
    } else if (mode === 1) {
      // 2) 武者の顔: 濃藍の地・山吹の兜前立・白面に極太の朱隈取りと睨み目
      fill(C.blue);
      // 肩の朱赤の鎧袖
      ellipse(46, 30, 56, 44, C.red);
      ellipse(210, 30, 56, 44, C.red);
      // 顔
      ellipse(128, 122, 82, 92, C.white);
      ring(128, 122, 82, 92, 9, C.ink);
      // 兜の鉢と山吹色の鍬形風飾り
      ellipse(128, 214, 96, 42, C.ink);
      seg(128, 198, 56, 246, 11, C.gold);
      seg(128, 198, 200, 246, 11, C.gold);
      ellipse(128, 206, 20, 16, C.gold);
      // 歌舞伎・武者絵の太い朱の隈取り
      seg(74, 146, 116, 162, 8, C.red);
      seg(182, 146, 140, 162, 8, C.red);
      seg(66, 112, 106, 124, 9, C.red);
      seg(190, 112, 150, 124, 9, C.red);
      seg(82, 74, 116, 98, 7, C.red);
      seg(174, 74, 140, 98, 7, C.red);
      // 太い墨の睨み目・吊り眉・鼻・力強い口
      seg(76, 162, 120, 148, 7, C.ink);
      seg(180, 162, 136, 148, 7, C.ink);
      ellipse(100, 136, 18, 11, C.white);
      ellipse(156, 136, 18, 11, C.white);
      ring(100, 136, 18, 11, 5, C.ink);
      ring(156, 136, 18, 11, 5, C.ink);
      ellipse(103, 136, 8, 8, C.ink);
      ellipse(153, 136, 8, 8, C.ink);
      seg(128, 140, 128, 108, 6, C.ink);
      seg(96, 84, 128, 92, 6.5, C.ink);
      seg(128, 92, 160, 84, 6.5, C.ink);
    } else if (mode === 2) {
      // 3) 太い縞: 濃藍・生成り・朱赤の豪快な斜め太縞＋中央の赤い大丸
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const band = Math.floor((x + y * 0.72) / 38) % 3;
          set(x, y, band === 0 ? C.blue : band === 1 ? C.paper : C.red);
        }
      }
      ellipse(128, 128, 72, 72, C.paper);
      ring(128, 128, 72, 72, 11, C.ink);
      ellipse(128, 128, 52, 52, C.red);
    } else {
      // 4) 波に日の出: 和紙の空に大きく昇る赤い丸と、下に大きくうねる濃藍と白の荒波（放射の光の筋は入れない）
      fill(C.paper);
      const sx = 128,
        sy = 164;
      ellipse(sx, sy, 64, 64, C.red);
      ring(sx, sy, 64, 64, 6, C.ink);
      // 下半分の大きな荒波（3 重の波と白い波頭）
      for (let y = 0; y < 142; y++) {
        for (let x = 0; x < W; x++) {
          const w1 = 104 + 26 * Math.sin((x / W) * tau * 1.4 - 0.5) + 12 * Math.cos((x / W) * tau * 2.8);
          const w2 = 66 + 20 * Math.sin((x / W) * tau * 1.6 + 1.1);
          const w3 = 32 + 14 * Math.sin((x / W) * tau * 2.0 + 2.4);
          if (y < w1) {
            let col = C.blue;
            if (y > w1 - 12 || (y < w2 && y > w2 - 10) || (y < w3 && y > w3 - 9)) col = C.white;
            if (Math.abs(y - w1) < 3.5 || Math.abs(y - w2) < 3 || Math.abs(y - w3) < 2.8) col = C.ink;
            set(x, y, col);
          }
        }
      }
    }
    // 角凧の太い墨の外枠（遠くの空でも輪郭が締まる）
    rect(0, 0, W - 1, 10, C.ink);
    rect(0, H - 11, W - 1, H - 1, C.ink);
    rect(0, 0, 10, H - 1, C.ink);
    rect(W - 11, 0, W - 1, H - 1, C.ink);
  }

  const tex = new T.DataTexture(px, W, H);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  takoTexCache.set(key, tex);
  return tex;
}

// 凧の糸だけは両端を結ぶ放物線に沿って頂点を書き直す。
// size: 'oo' で大凧（奴凧 差し渡し 1.0 m・角凧 縦 1.3 m × 横 1.0 m、尾 2 本・長さ 3.5 m）。
export function makeTako({ kind = 'yakko', size = 'normal', seed = 0, detail = true } = {}) {
  const group = node(),
    yakko = kind === 'yakko',
    big = size === 'oo',
    variant = ((seed | 0) % 4 + 4) % 4;
  const hw = big ? 0.5 : yakko ? 0.34 : 0.25;
  const hh = big ? (yakko ? 0.46 : 0.65) : yakko ? 0.31 : 0.325;
  const bend = big ? 0.11 : 0.05;
  const pt = (x, y, z = 0) => [x, y, z - bend * (x / hw) ** 2];

  // UV 付き和紙本体メッシュ（頂点色は白で、256x256 の太線江戸絵テクスチャを貼る）
  const pos = [],
    col = [],
    uv = [],
    idx = [];
  const addQuad = (x0, y0, x1, y1) => {
    const base = pos.length / 3;
    const pts = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    for (const [x, y] of pts) {
      const p = pt(x, y, 0);
      pos.push(p[0], p[1], p[2]);
      col.push(1, 1, 1);
      uv.push((x + hw) / (2 * hw), (y + hh) / (2 * hh));
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  if (yakko) {
    // 奴凧の輪郭（頭・胴・大きく張った両袖）を曲面パネルで組む
    const bodyX = hw * 0.43,
      headX = hw * 0.33,
      sleeveBot = -hh * 0.14,
      sleeveTop = hh * 0.5;
    const nx = detail ? 3 : 1;
    // 胴（下端〜袖上端）
    for (let i = 0; i < nx * 2; i++) {
      const a = -bodyX + (2 * bodyX * i) / (nx * 2),
        b = -bodyX + (2 * bodyX * (i + 1)) / (nx * 2);
      addQuad(a, -hh, b, sleeveTop);
    }
    // 左右の袖
    for (const s of sides) {
      for (let i = 0; i < (detail ? 2 : 1); i++) {
        const t0 = i / (detail ? 2 : 1),
          t1 = (i + 1) / (detail ? 2 : 1);
        const x0 = s * (bodyX + (hw - bodyX) * t0),
          x1 = s * (bodyX + (hw - bodyX) * t1);
        addQuad(Math.min(x0, x1), sleeveBot, Math.max(x0, x1), sleeveTop);
      }
    }
    // 頭（髷まで）
    addQuad(-headX, sleeveTop, headX, hh);
  } else {
    // 角凧の曲面長方形
    const nx = detail ? 6 : 2,
      ny = detail ? 3 : 1;
    for (let j = 0; j < ny; j++) {
      const y0 = -hh + (2 * hh * j) / ny,
        y1 = -hh + (2 * hh * (j + 1)) / ny;
      for (let i = 0; i < nx; i++) {
        const x0 = -hw + (2 * hw * i) / nx,
          x1 = -hw + (2 * hw * (i + 1)) / nx;
        addQuad(x0, y0, x1, y1);
      }
    }
  }
  const sailGeo = new T.BufferGeometry();
  sailGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  sailGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  sailGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  sailGeo.setIndex(idx);
  sailGeo.computeVertexNormals();
  const sail = new T.Mesh(
    sailGeo,
    new T.MeshLambertMaterial({ map: takoTexture(kind, variant), vertexColors: true, side: T.DoubleSide }),
  );
  sail.castShadow = true;
  sail.receiveShadow = false;
  group.add(sail);

  // 裏面の竹骨と、2 本の長い尾（size: 'oo' は長さ 3.55 m、userData.wind に登録）
  const m = new Parts(detail, seed);
  const rBone = big ? 0.008 : 0.005;
  const boneZ = -(rBone + 0.005);
  const tailLen = big ? 3.55 : 1.35;
  const tailW = big ? 0.068 : 0.026;
  const tailX = yakko ? hw * 0.34 : hw * 0.68;
  for (const s of sides) {
    const streamer = node(group, s * tailX, -hh, pt(s * tailX, -hh, 0)[2]),
      strip = new Parts(detail, seed);
    const n = detail ? 14 : 5;
    const phase = s > 0 ? 0.65 : 0;
    const tail = (j, k) => {
      const u = j / n;
      return [
        (big ? 0.11 : 0.04) * Math.sin(u * 6.8 + phase) + tailW * (k - 0.5),
        -u * tailLen,
        (big ? 0.1 : 0.04) * Math.sin(u * 8.4 + phase) - 0.02 * u,
      ];
    };
    for (let j = 0; j < n; j++) {
      const colTail = j % 4 === 2 ? red : paper;
      strip.face(colTail, tail(j, 0), tail(j, 1), tail(j + 1, 1), tail(j + 1, 0));
    }
    strip.add(streamer);
    wind(group, streamer);
    // 横骨と斜め骨（表へ突き抜けないよう背面側へオフセット）
    const topY = yakko ? hh * 0.42 : hh * 0.82;
    m.rod(bamboo, pt(0, topY, boneZ), pt(s * hw, topY, boneZ), rBone, rBone * 0.85, 3);
    if (detail) {
      const botX = yakko ? hw * 0.41 : hw;
      m.rod(bamboo, pt(0, topY, boneZ - 0.003), pt(s * botX, -hh * 0.96, boneZ - 0.003), rBone * 0.75, rBone * 0.75, 3);
      if (!yakko) m.rod(bamboo, pt(0, -hh * 0.82, boneZ), pt(s * hw, -hh * 0.82, boneZ), rBone * 0.8, rBone * 0.8, 3);
    }
  }
  m.rod(bamboo, [0, -hh * 0.98, boneZ - 0.002], [0, hh * 0.98, boneZ - 0.002], rBone * 1.1, rBone, 4);
  m.add(group);

  const thread = new T.BufferGeometry(),
    n = detail ? 16 : 7;
  thread.setAttribute('position', new T.BufferAttribute(new Float32Array((n + 1) * 3), 3));
  const line = new T.Line(thread, new T.LineBasicMaterial({ color: cord }));
  line.frustumCulled = false;
  group.add(line);
  function setString(from) {
    const posAttr = line.geometry.attributes.position;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      posAttr.setXYZ(i, k * from.x, k * from.y - 0.29 * Math.hypot(from.x, from.z) * k * (1 - k), k * from.z);
    }
    posAttr.needsUpdate = true;
  }
  return { group, setString };
}
function tool(opt, draw) {
  const { detail = true, seed = 0 } = opt,
    g = node(),
    m = new Parts(detail, seed);
  draw(m, detail, seed);
  m.add(g);
  return g;
}
export function makeHagoita(opt = {}) {
  return tool(opt, (m, d, seed) => {
    m.box(wood, 0, 0, 0, 0.034, 0.168, 0.021);
    for (const s of sides) {
      m.face(bamboo, [-0.046, 0.07, s * 0.01], [0.046, 0.07, s * 0.01], [0.079, 0.386, s * 0.01], [-0.079, 0.386, s * 0.01]);
      m.face(wood, [s * 0.046, 0.07, -0.01], [s * 0.046, 0.07, 0.01], [s * 0.079, 0.386, 0.01], [s * 0.079, 0.386, -0.01]);
      m.face(
        seed % 2 ? red : blue,
        [s * 0.056, 0.168, 0.011],
        [0, 0.21, 0.011],
        [0, 0.235, 0.011],
        [s * 0.059, 0.193, 0.011],
      );
    }
    m.box(wood, 0, 0.383, 0, 0.157, 0.006, 0.022);
    if (d)
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        m.rod(
          red,
          [0.026 * Math.cos(a), 0.3 + 0.026 * Math.sin(a), 0.011],
          [0.026 * Math.cos(a), 0.3 + 0.026 * Math.sin(a), 0.012],
          0.018,
          0.019,
          7,
        );
      }
  });
}
export function makeHane(opt = {}) {
  return tool(opt, (m, d, seed) => {
    // むくろじの黒い玉（径 4.2 cm）と羽根を挿す赤い口金
    m.oval(0x1c1a19, 0, 0, 0, 0.021, 0.021, 0.021, d ? 8 : 5);
    m.rod(0xb53425, [0, 0.014, 0], [0, 0.028, 0], 0.011, 0.013, d ? 7 : 4);
    const n = d ? 5 : 4;
    const pal = seed % 2 ? [0xc83a2c, 0xf2ead6, 0xc83a2c, 0xf2ead6, 0xd8a632] : [0xc83a2c, 0xf2ead6, 0xd8a632, 0x468899, 0xd87886];
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + 0.15,
        c = pal[i % pal.length];
      // 羽根 1 枚の局所座標: 放射方向 r、高さ y、幅 t（少し外へ反り返る）
      const pt = (r, y, t) => [r * Math.cos(a) - t * Math.sin(a), y, r * Math.sin(a) + t * Math.cos(a)];
      if (d) {
        m.face(c, pt(0.004, 0.024, -0.004), pt(0.004, 0.024, 0.004), pt(0.036, 0.072, 0.018), pt(0.036, 0.072, -0.018), 0.92);
        m.face(c, pt(0.036, 0.072, -0.018), pt(0.036, 0.072, 0.018), pt(0.068, 0.114, 0.022), pt(0.068, 0.114, -0.022), 1.0);
        m.face(c, pt(0.068, 0.114, -0.022), pt(0.068, 0.114, 0.022), pt(0.082, 0.132, 0.009), pt(0.082, 0.132, -0.009), 1.04);
        m.rod(0xf0e7d2, pt(0.003, 0.02, 0), pt(0.074, 0.122, 0), 0.0022, 0.0012, 3);
      } else {
        m.face(c, pt(0.004, 0.022, 0), pt(0.048, 0.088, 0.022), pt(0.08, 0.132, 0), pt(0.048, 0.088, -0.022), 1.0);
      }
    }
  });
}
export function makeToyMatoi(opt = {}) {
  return tool(opt, (m, d, seed) => {
    m.rod(bamboo, [0, -0.34, 0], [0, 0.79, 0], 0.014, 0.011, d ? 6 : 4);
    m.rod(ink, [0, 0.596, 0], [0, 0.65, 0], 0.123, 0.123, d ? 10 : 5);
    m.box(paper, 0, 0.732, 0, 0.137, 0.151, 0.117);
    m.box(seed % 2 ? blue : red, 0, 0.73, 0, 0.141, 0.047, 0.121);
    const n = d ? 19 : 9;
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        pt = (w, y, t) => [w * Math.cos(a) - t * Math.sin(a), y, w * Math.sin(a) + t * Math.cos(a)];
      const y = 0.288 + m.rand() * 0.058;
      m.face(
        i % 5 ? paper : red,
        pt(0.11, 0.61, -0.016),
        pt(0.11, 0.61, 0.016),
        pt(0.145, 0.48, 0.034),
        pt(0.145, 0.48, 0.002),
      );
      m.face(paper, pt(0.145, 0.48, 0.002), pt(0.145, 0.48, 0.034), pt(0.137, y, 0.015), pt(0.137, y, -0.017));
    }
  });
}
export function makeToyLadder(opt = {}) {
  return tool(opt, (m, d) => {
    for (const s of sides) m.rod(bamboo, [s * 0.126, 0, 0], [s * 0.107, 1.25, 0], 0.018, 0.013, d ? 6 : 4);
    for (let i = 0; i < 7; i++) {
      const y = 0.139 + i * 0.159;
      m.rod(wood, [-0.147, y, 0], [0.147, y, 0], 0.011, 0.011, d ? 5 : 3);
      if (d)
        for (const s of sides)
          m.rod(cord, [s * (0.126 - 0.015 * y), y - 0.014, 0], [s * (0.126 - 0.015 * y), y + 0.014, 0], 0.02, 0.02, 3);
    }
  });
}
export function makeToyTobi(opt = {}) {
  return tool(opt, (m, d) => {
    m.rod(bamboo, [0, -0.39, 0], [0, 0.676, 0], 0.014, 0.011, d ? 7 : 4);
    m.line(
      wood,
      [
        [0, 0.615, 0],
        [0, 0.686, 0],
        [0, 0.647, 0.111],
        [0, 0.608, 0.125],
      ],
      0.013,
      d ? 5 : 3,
    );
    if (d) m.rod(cord, [0, 0.573, 0], [0, 0.636, 0], 0.016);
  });
}

export function makeMamagoto(opt = {}) {
  return tool(opt, (m, d) => {
    const n = d ? 17 : 5;
    for (let i = 0; i < n; i++) {
      const x = (i * 0.91) / n - 0.455;
      m.face(
        i % 2 ? straw : bamboo,
        [x, 0.005, -0.32],
        [x, 0.005, 0.32],
        [x + 0.91 / n, 0.005, 0.32],
        [x + 0.91 / n, 0.005, -0.32],
      );
    }
    for (const s of sides) {
      m.box(cord, s * 0.443, 0.008, 0, 0.024, 0.007, 0.645);
      m.box(wood, s * 0.152, 0.047, 0, 0.024, 0.08, 0.245);
    }
    m.box(wood, 0, 0.093, 0, 0.393, 0.026, 0.273);
    const count = d ? 8 : 5;
    for (const s of sides) {
      const r = s < 0 ? 0.067 : 0.085,
        h = s < 0 ? 0.068 : 0.024;
      const p = (i, w, y) => [
        s * 0.094 + r * w * Math.sin((i * tau) / count),
        0.107 + y,
        r * w * Math.cos((i * tau) / count),
      ];
      for (let j = 0; j < count; j++) {
        m.face(s < 0 ? ink : paper, p(j, 0.45, 0), p(j + 1, 0.45, 0), p(j + 1, 1, h), p(j, 1, h));
        m.face(s < 0 ? red : paper, p(j, 1, h), p(j + 1, 1, h), p(0, 0, 0.005));
      }
    }
    m.face(0x69743a, [-0.15, 0.011, 0.221], [0, 0.015, 0.163], [0.14, 0.01, 0.215], [0, 0.015, 0.28]);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.063;
      if (d)
        m.loft(
          0x755338,
          [
            [0.015, 0.022, 0.022, x, 0.215],
            [0.042, 0.032, 0.032, x, 0.215],
            [0.067, 0.016, 0.016, x, 0.215],
          ],
          { count: 5 },
        );
      else m.face(wood, [x - 0.032, 0.014, 0.2], [x + 0.032, 0.014, 0.2], [x, 0.06, 0.23]);
    }
    for (let i = 0; i < (d ? 3 : 1); i++) {
      const x = 0.26 + 0.051 * i;
      m.rod(0x65753c, [0.24, 0.015, -0.12], [x, 0.032, 0.1], 0.004, 0.003, 3);
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        m.face(
          i === 1 ? paper : 0xd5a236,
          [x, 0.032, 0.1],
          [x + 0.033 * Math.sin(a), 0.036, 0.1 + 0.033 * Math.cos(a)],
          [x + 0.032 * Math.sin(a + 0.91), 0.043, 0.1 + 0.032 * Math.cos(a + 0.91)],
        );
      }
    }
  });
}
export function makeKisago(opt = {}) {
  return tool(opt, (m, d) => {
    for (let i = 0; i < (d ? 11 : 6); i++) {
      const x = (m.rand() - 0.5) * 0.53,
        z = (m.rand() - 0.5) * 0.39,
        r = 0.011 + m.rand() * 0.009;
      const n = d ? 8 : 5;
      const point = (j, w, h) => [x + r * w * Math.sin((j * tau) / n), h * r, z + r * w * Math.cos((j * tau) / n)];
      for (let j = 0; j < n; j++) {
        m.face(
          (j + i) % 3 ? 0xbd9b78 : 0x7c5845,
          point(j, 0.84, 0),
          point(j + 1, 0.84, 0),
          point(j + 1, 1, 0.44),
          point(j, 1, 0.44),
        );
        m.face(j % 2 ? paper : straw, point(j, 1, 0.44), point(j + 1, 1, 0.44), point(0, 0.19, 0.89));
      }
    }
  });
}
export function makeMizudeppo({ detail = true, seed = 0 } = {}) {
  const group = node(),
    plunger = node(group),
    m = new Parts(detail, seed),
    p = new Parts(detail, seed);
  const greenBamboo = seed % 2 ? 0x7c974c : 0x95a255,
    nodeCol = 0x5c7236,
    cloth = 0xeae2cc;
  // 竹の筒: 長さ 35 cm（z = -0.14 .. +0.21）、太さ 4 cm（半径 0.020 m）。3 つの節と前後の口。
  const bRows = detail
    ? [
        [-0.14, 0.02, 0.02, 0, 0, 0.92],
        [-0.118, 0.0228, 0.0228, 0, 0, 0.72],
        [-0.106, 0.02, 0.02, 0, 0, 0.98],
        [0.028, 0.02, 0.02, 0, 0, 1.0],
        [0.039, 0.023, 0.023, 0, 0, 0.72],
        [0.05, 0.02, 0.02, 0, 0, 1.0],
        [0.184, 0.0196, 0.0196, 0, 0, 0.98],
        [0.195, 0.0224, 0.0224, 0, 0, 0.72],
        [0.21, 0.0185, 0.0185, 0, 0, 0.88],
      ]
    : [
        [-0.14, 0.02, 0.02, 0, 0, 0.9],
        [0.039, 0.0225, 0.0225, 0, 0, 0.76],
        [0.21, 0.019, 0.019, 0, 0, 0.92],
      ];
  m.loft(greenBamboo, bRows, { count: detail ? 8 : 5 });
  m.transform(0, (x, y, z) => [x, z, y]);
  // 先端の小さな水穴と後端の内孔
  m.rod(ink, [0, 0, 0.209], [0, 0, 0.212], 0.0035, 0.0035, 4);
  m.rod(0x3a3220, [0, 0, -0.141], [0, 0, -0.137], 0.0165, 0.0165, detail ? 6 : 4);
  m.add(group);

  // 突き棒: 後ろから押す細い竹と、先端にさらし布をぐるぐる巻いて糸で縛った玉。
  const pRows = detail
    ? [
        [-0.016, 0.015, 0.015, 0, 0, 0.94],
        [0.014, 0.014, 0.014, 0, 0, 0.9],
        [0.022, 0.0076, 0.0076, 0, 0, 0.96],
        [0.114, 0.0094, 0.0094, 0, 0, 0.72],
        [0.196, 0.0076, 0.0076, 0, 0, 0.96],
      ]
    : [
        [-0.014, 0.014, 0.014, 0, 0, 0.9],
        [0.016, 0.0076, 0.0076, 0, 0, 0.96],
        [0.196, 0.0076, 0.0076, 0, 0, 0.96],
      ];
  p.loft(bamboo, pRows, { count: detail ? 6 : 4 });
  // 先端の布巻きピストン玉（筒の内径 0.018 に収まる太さ 0.017）
  p.loft(
    cloth,
    detail
      ? [
          [0.194, 0.011, 0.011, 0, 0, 0.85],
          [0.21, 0.0172, 0.0172, 0, 0, 1.0],
          [0.242, 0.017, 0.017, 0, 0, 0.96],
          [0.258, 0.011, 0.011, 0, 0, 0.82],
        ]
      : [
          [0.195, 0.011, 0.011, 0, 0, 0.88],
          [0.226, 0.017, 0.017, 0, 0, 1.0],
          [0.258, 0.011, 0.011, 0, 0, 0.85],
        ],
    { count: detail ? 6 : 4 },
  );
  p.transform(0, (x, y, z) => [x, z, y]);
  if (detail) {
    // 布巻きを留める縛り糸
    for (const z of [0.205, 0.244]) p.rod(cord, [0, 0, z], [0, 0, z + 0.006], 0.0175, 0.0175, 5);
  }
  p.add(plunger);

  const grips = { barrel: V(0, 0, 0), plunger: V(0, 0, -0.355) };
  function set(arg = {}) {
    const push = Math.max(0, Math.min(1, typeof arg === 'number' ? arg : (arg.push ?? 0)));
    const z = -0.355 + 0.195 * push;
    plunger.position.z = z;
    grips.plunger.set(0, 0, z);
  }
  set({ push: 0.25 });
  return { group, set, grips, mouth: V(0, 0, 0.21) };
}
export function makeDohyo({ radius = 1.4, ...opt } = {}) {
  return tool(opt, (m, d) => {
    const n = d ? 72 : 24;
    const path = Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n,
        r = radius + (m.rand() - 0.5) * 0.038;
      return (w) => [(r + w) * Math.sin(a), 0.005, (r + w) * Math.cos(a)];
    });
    for (let j = 0; j < n; j++) {
      const a = path[j],
        b = path[(j + 1) % n];
      m.face(0x775338, a(-0.019), b(-0.019), b(0.018), a(0.018));
      m.face(0xc8a171, a(0.018), b(0.018), b(0.032), a(0.032));
    }
  });
}

// 縁台（年寄りや町の人が腰掛ける、杉板のすのこ台）。原点: 地面中央、座面高さ 0.42 m・幅 1.72 m・奥行 0.44 m。
export function makeEndai({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  const boardA = [0x926d46, 0x8a653f, 0x99744d][seed % 3],
    boardB = [0x825d39, 0x7c5835, 0x88643e][seed % 3],
    frame = 0x6b4a2e,
    legCol = 0x5c3e26;
  const n = detail ? 5 : 2,
    w = 0.44 / n;
  // 座面のすのこ板（上面 y = 0.418、厚さ 2.8 cm）
  for (let i = 0; i < n; i++) {
    const z = -0.22 + w * (i + 0.5),
      bw = w - (detail ? 0.008 : 0.012);
    m.box(i % 2 ? boardA : boardB, 0, 0.404, z, 1.72, 0.028, bw);
    if (detail) {
      // 横桟の位置に木釘の頭を打つ
      for (const x of [-0.69, 0, 0.69]) m.box(0x47311f, x, 0.419, z, 0.01, 0.003, 0.01);
    }
  }
  // 3 本の横桟（座面受け）と左右の踏ん張った脚・貫・肘木
  for (const x of [-0.69, 0, 0.69]) m.box(frame, x, 0.365, 0, 0.056, 0.05, 0.424);
  for (const x of [-0.69, 0.69]) {
    for (const s of sides) {
      // わずかに外へ踏ん張った 4 本脚（底面は box で y = 0 にぴったり接地）
      const zTop = s * 0.165,
        zBot = s * 0.188;
      m.rod(legCol, [x, 0.015, zBot], [x, 0.365, zTop], 0.027, 0.026, 4);
      m.box(legCol, x, 0.02, zBot, 0.052, 0.04, 0.052);
    }
    // 脚を繋ぐ横貫（ほぞの突き出し付き）
    m.box(frame, x, 0.135, 0, 0.032, 0.042, 0.395);
    if (detail) {
      // 天板裏から脚へ斜めに支える肘木（筋交い）
      const dir = x < 0 ? 1 : -1;
      m.rod(frame, [x, 0.155, 0], [x + dir * 0.22, 0.365, 0], 0.018, 0.018, 4);
    }
  }
  // 長辺を貫く通し貫と天板裏の縦桁
  m.box(frame, 0, 0.135, 0, 1.46, 0.038, 0.03);
  if (detail) {
    for (const s of sides) m.box(frame, 0, 0.365, s * 0.145, 1.38, 0.038, 0.026);
  }
  m.add(group);
  return { group };
}

const mushiroTexCache = new Map();
function mushiroTexture(variant) {
  if (mushiroTexCache.has(variant)) return mushiroTexCache.get(variant);
  const W = 256,
    H = 256,
    px = new Uint8Array(W * H * 4);
  const rand = random(4409 + variant * 73);
  const baseHex = [0xc4a460, 0xb89754, 0xc9ab68][variant % 3];
  const br = (baseHex >> 16) & 255,
    bg = (baseHex >> 8) & 255,
    bb = baseHex & 255;
  const rowShift = Array.from({ length: H }, () => (rand() - 0.5) * 18);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const rib = 0.91 + 0.14 * Math.sin((y / H) * tau * 54);
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      // 7 本の縦の綴じ麻縄と、左右の濃い編み止め耳縁
      const cordPhase = Math.abs(((u * 6 + 0.5) % 1) - 0.5) * 2;
      const isCord = cordPhase > 0.92;
      const isHem = u < 0.042 || u > 0.958 || v < 0.032 || v > 0.968;
      let f = rib * (0.95 + 0.08 * Math.sin(u * tau * 9 + v * 7));
      let r = br * f + rowShift[y],
        g = bg * f + rowShift[y] * 0.85,
        b = bb * f + rowShift[y] * 0.6;
      if (isCord) {
        r *= 0.68;
        g *= 0.66;
        b *= 0.62;
      } else if (isHem) {
        r *= 0.62;
        g *= 0.58;
        b *= 0.52;
      }
      const o = (y * W + x) * 4;
      px[o] = Math.max(0, Math.min(255, Math.round(r)));
      px[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
      px[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
      px[o + 3] = 255;
    }
  }
  const tex = new T.DataTexture(px, W, H);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  mushiroTexCache.set(variant, tex);
  return tex;
}

// 莚（ままごとの子が座る、藁の敷物）。原点: 地面中央、1.95 × 1.65 m、地面から約 1.2 cm。
export function makeMushiro({ seed = 0, detail = true } = {}) {
  const group = node(),
    variant = ((seed | 0) % 3 + 3) % 3;
  const nx = detail ? 8 : 2,
    nz = detail ? 6 : 2;
  const hw = 0.975,
    hd = 0.825;
  const pos = [],
    col = [],
    uv = [],
    idx = [];
  const rand = random(3101 + seed * 37);
  for (let j = 0; j <= nz; j++) {
    const v = j / nz,
      z = (v * 2 - 1) * hd;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        x = (u * 2 - 1) * hw;
      const curl = detail && (i === 0 || i === nx || j === 0 || j === nz) ? 0.004 * (0.5 + rand()) : 0;
      const wave = detail ? 0.0025 * Math.sin(u * tau * 2 + v * 4) : 0;
      pos.push(x, 0.012 + wave + curl, z);
      col.push(1, 1, 1);
      uv.push(u, v);
      if (i > 0 && j > 0) {
        const a = (j - 1) * (nx + 1) + (i - 1),
          b = a + 1,
          d = j * (nx + 1) + i,
          e = d - 1;
        idx.push(a, e, d, a, d, b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ map: mushiroTexture(variant), vertexColors: true, side: T.DoubleSide });
  const sheet = new T.Mesh(geo, mat);
  sheet.castShadow = false;
  sheet.receiveShadow = true;
  group.add(sheet);
  // 左右の立体的な編み止め耳縁と四隅の結び房
  if (detail) {
    const trim = new Parts(detail, seed);
    for (const s of sides) {
      trim.rod(0x8c6d3c, [s * (hw - 0.015), 0.013, -hd], [s * (hw - 0.015), 0.013, hd], 0.009, 0.009, 5);
      for (const t of sides) {
        trim.rod(0x7c5f32, [s * (hw - 0.012), 0.013, t * (hd - 0.01)], [s * (hw + 0.032), 0.01, t * (hd + 0.02)], 0.007, 0.003, 4);
      }
    }
    trim.add(group).castShadow = false;
  }
  return { group };
}

// 凧の糸巻き（左手に持つ、木枠の糸巻き）。原点: 握り中心、幅約 0.14 m。
export function makeItomaki({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  // 中央の持ち手兼巻き芯棒（左右に握り端を出す）
  m.rod(wood, [-0.074, 0, 0], [0.074, 0, 0], 0.0085, 0.0085, detail ? 6 : 4);
  // 左右の糸止め木枠（H 型の手枠板＋抜け止め木栓）
  for (const s of sides) {
    m.box(0x765132, s * 0.044, 0, 0, 0.011, 0.016, 0.072);
    if (detail) m.rod(cord, [s * 0.053, 0, 0], [s * 0.059, 0, 0], 0.011, 0.011, 5);
  }
  // 中央にふっくら何重にも巻かれた生成りの麻凧糸（loft で巻き段の陰影を出す）
  const start = m.positions.length;
  const rows = detail
    ? [
        [-0.038, 0.013, 0.013, 0, 0, 0.85],
        [-0.032, 0.023, 0.023, 0, 0, 0.96],
        [0, 0.026, 0.026, 0, 0, 1.02],
        [0.032, 0.023, 0.023, 0, 0, 0.96],
        [0.038, 0.013, 0.013, 0, 0, 0.85],
      ]
    : [
        [-0.037, 0.015, 0.015, 0, 0, 0.88],
        [0, 0.025, 0.025, 0, 0, 1.0],
        [0.037, 0.015, 0.015, 0, 0, 0.88],
      ];
  m.loft(0xe8dec2, rows, { count: detail ? 8 : 5, pleats: detail ? 0.045 : 0 });
  m.transform(start, (x, y, z) => [y, x, z]);
  if (detail) {
    for (const x of [-0.018, 0.018]) m.rod(0xd2c39e, [x, 0, 0], [x + 0.002, 0, 0], 0.0256, 0.0256, 6);
  }
  m.add(group);
  return { group };
}

const itoTexCache = new Map();
function itoTexture(variant) {
  if (itoTexCache.has(variant)) return itoTexCache.get(variant);
  const N = 64,
    px = new Uint8Array(N * N * 4);
  const pal = [
    [
      [208, 62, 46],
      [148, 34, 24],
      [234, 118, 98],
    ],
    [
      [212, 68, 52],
      [242, 232, 212],
      [168, 40, 30],
    ],
  ][variant % 2];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      // 斜めの縒り紐模様
      const phase = ((x / N) * 2 + (y / N) * 8) % 1;
      const c = phase < 0.45 ? pal[0] : phase < 0.72 ? pal[1] : pal[2];
      const shade = 0.88 + 0.22 * Math.sin(phase * tau);
      const o = (y * N + x) * 4;
      px[o] = Math.min(255, Math.round(c[0] * shade));
      px[o + 1] = Math.min(255, Math.round(c[1] * shade));
      px[o + 2] = Math.min(255, Math.round(c[2] * shade));
      px[o + 3] = 255;
    }
  }
  const tex = new T.DataTexture(px, N, N);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.needsUpdate = true;
  itoTexCache.set(variant, tex);
  return tex;
}

// あやとりの糸（紅または紅白の縒り紐）。set(pairs) で [始点, 終点]（世界座標）の間に張り直す。
export function makeIto({ seed = 0, detail = true } = {}) {
  const LINES = 10;
  const group = node(),
    geo = new T.CylinderGeometry(0.0048, 0.0048, 1, detail ? 6 : 4);
  const count = geo.attributes.position.count;
  geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  const mat = new T.MeshLambertMaterial({
    map: itoTexture(((seed | 0) % 2 + 2) % 2),
    vertexColors: true,
    emissive: new T.Color(0x3e0e09),
  });
  const rods = Array.from({ length: LINES }, () => {
    const r = new T.Mesh(geo, mat);
    r.visible = false;
    group.add(r);
    return r;
  });
  const up = V(0, 1, 0),
    dir = V();
  function set(pairs = []) {
    rods.forEach((r, i) => {
      const q = pairs[i];
      r.visible = !!q;
      if (!q) return;
      dir.subVectors(q[1], q[0]);
      const far = dir.length() || 1e-6;
      r.position.addVectors(q[0], q[1]).multiplyScalar(0.5);
      r.quaternion.setFromUnitVectors(up, dir.divideScalar(far));
      r.scale.set(1, far, 1);
    });
  }
  return { group, set };
}

// はじく貝（きさご 1 粒）。原点: 底面中央、径約 3.4 cm・高さ約 2.0 cm。螺層とキサゴ特有の放射斑を付ける。
export function makeTama({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  const stripes = [
    [0xcaa884, 0x7c4f3d, 0xeadac0],
    [0xbfa39b, 0x6b4652, 0xe8dfd0],
    [0xcfb688, 0x8a643b, 0xf0e4c8],
  ][((seed | 0) % 3 + 3) % 3];
  const n = detail ? 12 : 6;
  const rings = detail
    ? [
        [0.0, 0.011, 0.01, 0.85],
        [0.004, 0.0168, 0.0152, 0.94],
        [0.011, 0.0162, 0.0148, 1.0],
        [0.017, 0.0105, 0.0096, 1.02],
        [0.0205, 0.0038, 0.0035, 1.05],
      ]
    : [
        [0.0, 0.012, 0.011, 0.88],
        [0.009, 0.0168, 0.0152, 1.0],
        [0.02, 0.004, 0.0038, 1.04],
      ];
  const pt = (r, j) => {
    const a = (tau * j) / n;
    return [r[1] * Math.cos(a), r[0], r[2] * Math.sin(a)];
  };
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k],
      b = rings[k + 1];
    for (let j = 0; j < n; j++) {
      const col = k === 0 ? 0xe9dfcc : stripes[(j + k) % 3];
      m.face(col, pt(a, j), pt(a, j + 1), pt(b, j + 1), pt(b, j), b[3]);
    }
  }
  // 殻頂の小さな渦巻き突起と白い底面
  const top = [0.001, 0.0218, 0.0005],
    bot = [0, 0, 0];
  for (let j = 0; j < n; j++) {
    m.face(stripes[1], pt(rings[rings.length - 1], j), pt(rings[rings.length - 1], j + 1), top, null, 1.04);
    m.face(0xeee5d4, bot, pt(rings[0], j + 1), pt(rings[0], j), null, 0.85);
  }
  m.add(group);
  return { group };
}
export { Parts, node, wind };
