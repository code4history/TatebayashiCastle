// 畝の上面が原点。株の配置、豆の支柱、両面の頂点色材は町の側で用意する。
import { BufferGeometry, Float32BufferAttribute, Color } from 'three';
export const SAIEN_KINDS = ['na', 'daikon', 'negi', 'mame'];
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const leaf = 0x547a38,
  stem = 0xabc371,
  snow = 0xe2e8e5;
// 放射方向の距離、横幅、地上高を株の座標へ移す。
function offset([x, y, z], a, r, w, h) {
  return [x + r * cos(a) - w * sin(a), y + h, z + r * sin(a) + w * cos(a)];
}
class Plant {
  constructor(seed) {
    this.points = [];
    this.colors = [];
    this.indices = [];
    let state = Math.imul(seed + 13, 2654435761);
    this.rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    this.phase = this.rand() * tau;
    this.gain = 0.88 + 0.22 * this.rand();
  }
  vertex(p, c, gain = 1) {
    const color = new Color(c).multiplyScalar(gain * this.gain);
    this.points.push(...p);
    this.colors.push(color.r, color.g, color.b);
    return this.points.length / 3 - 1;
  }
  face(a, b, c, d) {
    this.indices.push(a, b, c);
    if (d !== undefined) this.indices.push(a, c, d);
  }
  // 軸と蔓。節の両端を共有し、節ごとの蓋を作らない。
  ribbon(path, a, width, c) {
    let last;
    for (const p of path) {
      const row = [-1, 1].map((s) => this.vertex(offset(p, a, 0, s * width, 0), c));
      if (last) this.face(last[0], last[1], row[1], row[0]);
      last = row;
    }
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    // 元の面の表裏を保ち、立った葉にも空の光を回す。
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i),
        z = n.getZ(i),
        y = n.getY(i),
        v = y + (y < 0 ? -0.43 : 0.43),
        l = Math.hypot(x, v, z);
      n.setXYZ(i, x / l, v / l, z / l);
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
// 小花や葱坊主の房。外周の明暗に差をつける。
function bloom(m, p, r, c, n) {
  const a = m.vertex(offset(p, 0, 0, 0, r * 0.96), c, 1.3),
    b = m.vertex(offset(p, 0, 0, 0, -r * 0.73), c, 0.86);
  const ring = Array.from({ length: n }, (_, i) =>
    m.vertex(offset(p, (tau * i) / n, r, 0, 0.23 * r * sin(i * 3)), c, 0.78 + 0.48 * m.rand()),
  );
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.face(a, ring[j], ring[i]);
    m.face(b, ring[i], ring[j]);
  }
}
function flowerStalk(m, root, radish, near) {
  const c = radish ? 0xe5d9ec : 0xf2cd38,
    h = (radish ? 0.643 : 0.551) + 0.039 * m.rand(),
    a = m.phase;
  const tip = offset(root, a, 0.045, 0, h - root[1]);
  m.ribbon([root, tip], a, 0.005, stem);
  if (!near) {
    m.face(m.vertex(offset(tip, a, 0, -0.058, 0), c), m.vertex(offset(tip, a, 0, 0.058, 0), c), m.vertex(offset(tip, a, 0, 0, 0.061), c));
    return;
  }
  for (let i = 0; i < 3; i++) {
    const end = offset(tip, a + 2.4 * i, i ? 0.073 : 0, 0, -i * 0.042);
    if (i) m.ribbon([offset(tip, a, -0.017, 0, -0.184), end], a + i, 0.0035, stem);
    // 十字に開く花を小さな房にまとめる。
    const center = m.vertex(end, c, 1.4);
    for (let j = 0; j < 6; j++) {
      const u = (j * tau) / 6 + i;
      const v = (b, h) => m.vertex(offset(end, u, 0.031, b, h), c, 0.87 + 0.36 * m.rand());
      m.face(center, v(-0.014, 0.016 + 0.012 * cos(u)), v(0.014, 0.022 + 0.014 * sin(u)));
    }
  }
}
function greens(m, radish, season, near, seed) {
  const young = radish && season === 'natsu',
    spring = season === 'haru',
    icy = season === 'yuki',
    cold = icy || season === 'fuyu';
  const root = [0, radish && !young ? 0.052 : 0, 0];
  if (root[1]) {
    const n = near ? 6 : 3;
    const ring = (y, r, c) => Array.from({ length: n }, (_, i) => m.vertex(offset([0, y, 0], (tau * i) / n, r, 0, 0), c));
    const base = ring(-0.008, 0.044, 0xf7ecd3),
      top = ring(0.052, 0.029, 0xb9cd83);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.face(base[i], top[i], top[j], base[j]);
      if (i > 1) m.face(top[0], top[i], top[i - 1]);
    }
  }
  const count = near
    ? young
      ? 4
      : radish
        ? spring
          ? 6
          : 6 + (seed % 3)
        : spring
          ? 7
          : 7 + (seed % 3)
    : radish && !young
      ? spring
        ? 3
        : 4
      : 5;
  const height = young ? 0.119 : radish ? (icy ? 0.152 : 0.339) : cold ? 0.121 : 0.257;
  for (let i = 0; i < count; i++) {
    const a = m.phase + i * 2.4 + 0.24 * m.rand(),
      inner = i / (count - 1),
      cot = young && i < 2;
    const h = height * (0.56 + 0.42 * inner + 0.057 * m.rand()),
      r = (young ? 0.079 : radish ? 0.234 : 0.168) * (1 - 0.6 * inner) * (0.95 + 0.12 * m.rand());
    const w = (young ? 0.029 : radish ? 0.055 : 0.059) * (0.86 + 0.19 * m.rand());
    const c = cold && !radish && i < count * 0.6 ? 0x6c5351 : radish ? 0x62853b : leaf,
      gain = 0.8 + 0.42 * m.rand();
    const point = (t, side, lift = 0) =>
      offset(root, a, r * t ** 1.65, w * side, h * (1 - (1 - t) ** 2.4) - t ** 5 * (1 - inner) * h * 0.27 + lift);
    if (!near) {
      const start = m.vertex(root, stem),
        l = m.vertex(point(0.56, -1), c),
        b = m.vertex(point(0.59, 1), c),
        tip = m.vertex(point(1, 0), icy ? snow : c);
      if (!radish && i < (spring ? 1 : 4)) {
        const edge = m.vertex(point(0.94, 0.53), icy ? snow : c);
        m.face(start, b, edge, l);
        m.face(l, edge, tip);
      } else m.face(start, b, tip, l);
      continue;
    }
    // 葉柄から葉先へ。中心を低く折り、左右の縁を交互にうねらせる。
    const cut = radish && !cot;
    const widths = cut
      ? count === 8
        ? [0.092, 0.56, 0.19, 0.86, 0.32, 1]
        : [0.092, 0.56, 0.19, 0.85, 0.32, 1, 0.72]
      : [0.082, 0.21, 0.77, 1, 0.82, 0.46];
    const rows = widths.map((width, j) => {
      const t = cut ? j / widths.length : [0, 0.31, 0.56, 0.73, 0.88, 0.964][j];
      return [-1, 1].map((s) => {
        const color = j < 2 ? stem : icy && j >= 3 && j < widths.length - 1 ? snow : c;
        return m.vertex(point(t, s * width, w * width * (0.15 + 0.15 * sin(j * 3 + s + i))), color, gain * (s > 0 ? 1.13 : 0.89));
      });
    });
    for (let j = 1; j < rows.length; j++) {
      const [l, b] = rows[j - 1],
        [u, v] = rows[j];
      if (j === rows.length - 2) {
        const mid = m.vertex(point(cut ? (j - 0.5) / rows.length : 0.801, 0, -0.17 * w), icy ? snow : stem, gain);
        m.face(l, b, mid);
        m.face(b, v, mid);
        m.face(v, u, mid);
        m.face(u, l, mid);
      } else m.face(l, b, v, u);
    }
    m.face(...rows.at(-1), m.vertex(point(1, 0), c, gain));
  }
  if (spring) flowerStalk(m, root, radish, near);
}
function onions(m, season, near, seed) {
  const spring = season === 'haru',
    icy = season === 'yuki',
    n = near ? 3 + (seed % 3) : 4;
  for (let i = 0; i < n; i++) {
    const a = m.phase + (i * tau) / n + 0.27 * m.rand(),
      bent = icy || i === 1 || (i === 3 && seed % 2),
      h = i ? 0.451 + 0.116 * m.rand() : 0.524 + 0.057 * m.rand();
    const root = offset([0, 0, 0], a, 0.015, 0, 0),
      p = offset(root, a, 0.012, 0, 0.118);
    const knee = offset(root, a, 0.049, 0, bent ? 0.34 : h * 0.72),
      tip = offset(root, a, bent ? 0.154 : 0.082, 0, bent ? (icy ? 0.185 : 0.263) : h);
    const c = 0x517f71;
    if (!near) {
      const left = m.vertex(offset(root, a, 0, -0.021, 0), 0xe4e3bf),
        right = m.vertex(offset(root, a, 0, 0.021, 0), 0xe4e3bf);
      const peak = m.vertex(bent ? knee : tip, c);
      m.face(left, right, peak);
      if (bent) m.face(peak, m.vertex(offset(knee, a, 0, 0.026, -0.031), c), m.vertex(tip, c));
      continue;
    }
    const ring = (pos, r, color) => [0, 1, 2].map((j) => m.vertex(offset(pos, a + (j * tau) / 3, r, 0, 0), color, [1.28, 0.87, 1][j]));
    const rows = [ring(root, 0.017, 0xe9e4c7), ring(p, 0.014, 0x8faf82), ring(knee, 0.011, icy ? snow : c)];
    const end = m.vertex(tip, icy ? 0x92a69a : c);
    for (let j = 0; j < 3; j++) {
      const k = (j + 1) % 3;
      for (let t = 0; t < 2; t++) m.face(rows[t][j], rows[t + 1][j], rows[t + 1][k], rows[t][k]);
      m.face(rows[2][j], end, rows[2][k]);
    }
  }
  if (spring) {
    const p = [0, 0.566 + 0.024 * m.rand(), 0];
    m.ribbon([[0, 0, 0], p], m.phase, 0.007, 0x81a35c);
    if (near) bloom(m, p, 0.042, 0xe0ddae, 6);
    else
      for (const u of [0, PI / 2]) {
        const v = (r, h) => m.vertex(offset(p, u, r, 0, h), 0xe0ddae);
        m.face(v(-0.052, 0), v(0, 0.045), v(0.052, 0), v(0, -0.04));
      }
  }
}
function beans(m, season, near) {
  const dry = season === 'fuyu' || season === 'yuki',
    early = season === 'haru',
    late = season === 'aki';
  const h = dry ? 0.68 : early ? 0.462 : 1.59,
    n = near ? (dry || early ? 10 : 18) : dry || early ? 6 : 12;
  const at = (t) => {
    const a = m.phase + tau * 2.15 * h * t;
    return [0.026 * cos(a), h * t, h * t * 0.125 + 0.026 * sin(a)];
  };
  const vine = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const c = dry ? 0x897044 : late ? 0x93803b : 0x728838;
  m.ribbon(vine, 0.67, 0.005, c);
  if (near || dry) m.ribbon(vine, 2.24, 0.005, c);
  if (dry) return;
  const clusters = early ? 3 : late ? 4 : near ? 9 : 5;
  for (let j = 0; j < clusters; j++) {
    const a = m.phase + j * 2.4 + 0.42 * m.rand(),
      p = at(Math.round((n * (j + 0.35 + 0.57 * m.rand())) / clusters) / n),
      q = offset(p, a, 0.096, 0, 0.048);
    const tint = late ? 0x968333 : leaf;
    if (near) m.ribbon([p, q], a, 0.004, c);
    for (let i = -1; i <= 1; i++) {
      const u = a + i * 1.26,
        root = near ? q : p,
        r = (i ? 0.142 : 0.158) * (0.92 + 0.18 * m.rand()),
        w = 0.065,
        g = 0.82 + 0.45 * m.rand();
      const v = (t, s, y) => m.vertex(offset(root, u, r * t, w * s, y), tint, g * (1 + 0.16 * s));
      if (!near) {
        m.face(v(0, -0.84, 0), v(0, 0.84, 0.027), v(1.44, 0, -0.067));
        continue;
      }
      const base = v(0, 0, 0),
        l = v(0.32, -1, 0.019),
        b = v(0.32, 1, 0.028),
        mid = v(0.47, 0, 0.035),
        tip = v(1, 0, -0.048);
      m.face(base, b, mid);
      m.face(base, mid, l);
      m.face(l, mid, tip);
      m.face(mid, b, tip);
    }
    if (near && !early && j % 2 === 1) {
      const pod = late ? 0xb28847 : 0x92a841;
      for (let s of [-1, 1])
        m.ribbon([q, offset(q, a, 0.023, s * 0.025, -0.079), offset(q, a, -0.013, s * 0.038, -0.163)], a + s * 0.59, 0.011, pod);
      if (!late) bloom(m, offset(q, a, 0, 0, 0.017), 0.021, 0xe7d5e6, 3);
    }
  }
}
/** 畝の土から上へ伸びる一株。位置・法線・頂点色と面の番号だけを返す。 */
export function saienPlant(kind, { season = 'natsu', detail = 1, seed = 0 } = {}) {
  const m = new Plant(seed),
    near = detail === 2;
  if (kind === 'mame') beans(m, season, near);
  else if (kind === 'negi') onions(m, season, near, seed);
  else greens(m, kind === 'daikon', season, near, seed);
  return m.geometry();
}
