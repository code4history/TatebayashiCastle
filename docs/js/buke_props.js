// 武家屋敷の小道具。長さは m、正面 +z。動くものだけ節を分ける。
import { Vector3 } from 'three';
import { Parts, node, wind } from './street_props.js';
import { men, kote } from './figure_buke.js';
const V = (...p) => new Vector3(...p),
  sides = [-1, 1],
  tau = 2 * Math.PI,
  { sin, cos } = Math;
const wood = 0x885332,
  pale = 0xc49560,
  straw = 0xc9a356,
  cord = 0x664129,
  ink = 0x242025,
  paper = 0xf1e4c7,
  red = 0x953329,
  blue = 0x344d68,
  gold = 0xb98743;
const clamp = (x) => Math.min(1, Math.max(0, x));
function kit({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  return {
    group,
    m,
    d: detail,
    finish(extra = {}) {
      if (m.indices.length) m.add(group);
      return { group, ...extra };
    },
  };
}
function held(z, left, y = 0) {
  return { tip: V(0, y, z), grips: { right: V(), ...(left == null ? {} : { left: V(0, 0, left) }) } };
}
function shaft(m, c, a, b, r, t = r, x = 0, y = 0) {
  m.rod(c, [x, y, a], [x, y, b], r, t, m.detail ? 10 : 4);
}
function blade(o, long) {
  const { m, d, finish } = kit(o),
    end = long ? 1.78 : 0.8,
    base = long ? 1.25 : 0.08,
    rise = long ? 0.098 : 0.028,
    n = d ? 10 : 4;
  const c = o.seed % 2 ? pale : 0x9e5134;
  shaft(m, c, long ? -0.32 : -0.22, base, 0.016, 0.017);
  // 峰から鎬を経て刃へ落とす六角断面。切先で幅を絞る。
  const section = [
    [0, 1],
    [0.73, 0.72],
    [0.62, -0.22],
    [0, -1],
    [-0.62, -0.22],
    [-0.73, 0.72],
    [0, 1],
  ];
  function pt(i, j) {
    const t = i / n,
      [x, y] = section[j],
      r = (long ? 0.024 + 0.01 * t : 0.018 - 0.004 * t) * (i === n ? 0.09 : 1);
    return [x * r * (long ? 0.6 : 1), rise * t * t + y * r, base + (end - base) * t];
  }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < n; i++) m.face(j === 1 || j === 4 ? c : pale, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1));
  if (d && long) for (let z of [1.18, 1.21, 1.24]) shaft(m, cord, z, z + 0.01, 0.019);
  return finish(held(end, long ? 0.69 : -0.165, rise));
}
export function makeBokuto(o = {}) {
  return blade(o, false);
}
export function makeNaginata(o = {}) {
  return blade(o, true);
}
export function makeShinai(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, paper, -0.22, 0.08, 0.017);
  shaft(m, cord, 0.07, 0.081, 0.043);
  if (d) {
    for (let i = 0; i < 4; i++)
      shaft(m, i % 2 ? straw : 0xd9b971, 0.08, 0.91, 0.011, 0.008, 0.008 * cos((i * tau) / 4), 0.008 * sin((i * tau) / 4));
    for (let z of [0.21, 0.44, 0.68]) shaft(m, pale, z, z + 0.006, 0.019);
    shaft(m, paper, 0.64, 0.66, 0.019);
    shaft(m, cord, 0.08, 0.94, 0.0017, 0.0017, 0, 0.022);
  } else shaft(m, straw, 0.08, 0.91, 0.019, 0.015);
  shaft(m, paper, 0.91, 0.96, 0.017, 0.014);
  return finish(held(0.96, -0.16));
}
export function makeKeikoYari(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, wood, -0.34, 2.19, 0.017, 0.013);
  shaft(m, cord, 2.13, 2.24, 0.019, 0.046);
  m.oval(paper, 0, 0, 2.276, 0.059, 0.059, d ? 0.0885 : 0.084, 10);
  if (d) for (let z of [2.14, 2.16, 2.18, 2.204, 2.226]) shaft(m, red, z, z + 0.009, 0.027 + (z - 2.14) * 0.37);
  return finish(held(2.36, 0.85));
}
export function makeYa(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, straw, 0, 0.87, 0.005);
  shaft(m, ink, 0.87, 0.9, 0.008, 0.0003);
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3,
      p = (z, r) => [cos(a) * r, sin(a) * r, z];
    const n = d ? 10 : 1;
    for (let i = 0; i < n; i++) {
      const z = 0.035 + (0.14 * i) / n,
        b = z + 0.14 / n;
      m.face(i % 3 === 1 ? cord : paper, p(z, 0), p(z, 0.024 - (0.012 * i) / n), p(b, 0.024 - (0.012 * (i + 1)) / n), p(b, 0));
    }
  }
  if (d) for (let z of [0.022, 0.174, 0.84]) shaft(m, red, z, z + 0.012, 0.006);
  return finish(held(0.9));
}
// 弓の上下を別々に曲げる。節ごとに元の頂点を保存し、弦と弭を同じ曲線で結ぶ。
export function makeYumi(o = {}) {
  const { m, d, group, finish } = kit(o),
    n = d ? 15 : 6;
  const segments = [];
  for (const h of [-2.21 / 3, (2.21 * 2) / 3]) {
    const a = m.positions.length / 3;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        b = (i + 1) / n;
      m.rod(i === n - 1 ? ink : i % 4 === 1 ? red : wood, [0, h * t, 0], [0, h * b, 0], 0.016 - 0.008 * t, 0.016 - 0.008 * b, d ? 4 : 3);
    }
    const end = m.positions.length / 3;
    m.rod(paper, [0, 0, 0], [0, h, 0], 0.002, 0.002, 3);
    segments.push({ a, end, last: m.positions.length / 3, h });
  }
  const mesh = m.add(group),
    pos = mesh.geometry.attributes.position,
    orig = pos.array.slice(),
    point = V();
  mesh.frustumCulled = false;
  const grip = new Parts(d, o.seed);
  grip.rod(ink, [0, -0.07, 0], [0, 0.07, 0], 0.018);
  grip.add(group);
  let draw = 0;
  function set({ draw: k = draw, buzz = 0 } = {}) {
    draw = clamp(k);
    point.set(0, 0, -0.15 - 0.75 * draw + 0.028 * sin(tau * 3 * buzz) * (1 - buzz));
    for (const { a, end, last, h } of segments) {
      const bend = 0.15 + draw * (h > 0 ? 0.57 : 0.47),
        short = 1 - draw * (h > 0 ? 0.16 : 0.34);
      for (let i = a; i < last; i++) {
        const t = clamp(orig[3 * i + 1] / h);
        pos.setXYZ(
          i,
          orig[3 * i],
          h * t * short,
          orig[3 * i + 2] + (i < end ? -0.15 * t * t + 0.055 * sin(t * tau) - (bend - 0.15) * t ** 1.65 : point.z * (1 - t) - bend * t),
        );
      }
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
  set();
  return { group, set, nock: () => point.clone(), grips: { left: V(), right: point } };
}
export function makeMakiwara(o = {}) {
  const { m, d, group, finish } = kit(o);
  for (let s of sides) {
    for (let t of sides) m.rod(wood, [s * 0.33, 0, t * 0.34], [s * 0.14, 1.27, t * 0.27], 0.038, 0.033, 4);
    m.box(wood, 0, 1.1, s * 0.27, 0.49, 0.065, 0.07);
    m.rod(cord, [0, 1.35, s * 0.25 - 0.022], [0, 1.35, s * 0.25 + 0.022], 0.23, 0.23, d ? 24 : 7);
  }
  m.rod(straw, [0, 1.35, -0.375], [0, 1.35, 0.375], 0.225, 0.225, d ? 24 : 7);
  if (d)
    for (let i = 0; i < 120; i++) {
      const a = i * 2.4,
        r = 0.21 * Math.sqrt(i / 120),
        x = r * cos(a),
        y = 1.35 + r * sin(a);
      m.face(i % 2 ? pale : paper, [x, y, -0.377], [x + 0.013, y - 0.004, -0.377], [x + 0.01, y + 0.012, -0.377]);
    }
  const arrows = Array.from({ length: 4 }, (_, i) => {
    const g = makeYa({ ...o, detail: false }).group;
    group.add(g);
    g.position.set(0.09 * cos(i * 2), 1.35 + 0.085 * sin(i * 2), -1.09);
    g.rotation.x = 0.048 * i;
    return g;
  });
  function set({ shafts = 0 } = {}) {
    arrows.forEach((g, i) => (g.visible = i < shafts));
  }
  set();
  return finish({ set, center: V(0, 1.35, -0.375) });
}
export function makeMato(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(wood, 0, 0.17, 0.028, 0.022, 0.34, 0.018);
  shaft(m, pale, -0.01, 0.02, 0.18, 0.18, 0, 0.35);
  for (let [i, r] of [0.18, 0.16, 0.134, 0.103, 0.076, 0.04].entries())
    m.rod(i % 2 ? ink : paper, [0, 0.35, -0.011 - i * 0.001], [0, 0.35, -0.012 - i * 0.001], r, r, d ? 28 : 10);
  return finish({ center: V(0, 0.35, -0.017) });
}
export function makeAzuchi(o = {}) {
  const { m, d, finish } = kit(o);
  for (let s of sides) m.box(wood, s * 1.77, 0.86, 0.21, 0.085, 1.72, 0.08);
  const n = d ? 22 : 3;
  for (let i = 0; i < n; i++) {
    const x = -1.88 + (3.76 * i) / n;
    for (let s of sides)
      m.face(i % 2 ? wood : 0x95603d, [x, 1.84, 0], [x + 3.76 / n, 1.84, 0], [x + 3.76 / n, 1.59, s * 0.76], [x, 1.59, s * 0.76]);
  }
  m.box(wood, 0, 1.72, 0, 3.75, 0.12, 0.11);
  for (let s of sides) m.box(wood, 0, 1.56, s * 0.74, 3.76, 0.07, 0.065);
  const p = (i, j) => [-1.8 + (3.6 * i) / n, j * 1.4, -0.6 + j * 0.84 + 0.04 * sin(i * 5) * j];
  for (let i = 0; i < n; i++) {
    m.face(0x876345, p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1));
    m.face(0x795237, p(i, 1), p(i + 1, 1), [p(i + 1, 1)[0], 0, 0.6], [p(i, 1)[0], 0, 0.6]);
  }
  for (let i of [0, n]) m.face(cord, p(i, 0), p(i, 1), [p(i, 0)[0], 0, 0.6]);
  return finish();
}
export function makeShogi(o = {}) {
  const { m, d, finish } = kit(o);
  for (let s of sides) {
    for (let t of sides) m.rod(wood, [s * 0.19 + t * 0.017, 0, t * 0.18], [s * 0.19 + t * 0.017, 0.4, -t * 0.15], 0.026, 0.022, 4);
    m.box(wood, 0, 0.394, s * 0.15, 0.47, 0.035, 0.035);
    if (d) m.rod(gold, [s * 0.15, 0.218, 0], [s * 0.23, 0.218, 0], 0.015);
  }
  m.box(blue, 0, 0.414, 0, 0.4, 0.012, 0.33);
  if (d) for (let s of sides) m.box(paper, s * 0.172, 0.421, 0, 0.012, 0.002, 0.33);
  return finish({ seat: V(0, 0.42, 0) });
}
export function makeBoguOki(o = {}) {
  const { m, d, finish, group } = kit(o);
  men(m);
  m.transform(0, (x, y, z) => [x, y - 1.282, -z]);
  for (let s of sides) kote(m, [s * 0.2, 0.072, 0.105], [s * 0.2, 0.07, -0.12]);
  const g = makeShinai(o).group;
  group.add(g);
  g.rotation.y = Math.PI / 2;
  g.position.set(-0.36, 0.044, -0.29);
  return finish();
}

// 馬場。桶は上面に縁と内底を残す。
function tub(m, x, y, z, r, h, c = pale) {
  const n = m.detail ? 16 : 6;
  for (let i = 0; i < n; i++) {
    const p = (j, k, w) => [x + r * w * cos((j * tau) / n), y + k * h, z + r * w * sin((j * tau) / n)];
    m.face(i % 2 ? c : wood, p(i, 0, 0.86), p(i + 1, 0, 0.86), p(i + 1, 1, 1), p(i, 1, 1));
    m.face(c, p(i, 1, 1), p(i + 1, 1, 1), p(i + 1, 1, 0.88), p(i, 1, 0.88));
    m.face(wood, p(i, 1, 0.88), p(i + 1, 1, 0.88), p(i + 1, 0.52, 0.8), p(i, 0.52, 0.8));
    m.face(c, p(i, 0.52, 0.8), p(i + 1, 0.52, 0.8), [x, y + h * 0.52, z]);
    if (m.detail)
      for (let t of [0.14, 0.79])
        m.face(
          cord,
          p(i, t, 0.87 + 0.14 * t),
          p(i + 1, t, 0.87 + 0.14 * t),
          p(i + 1, t + 0.065, 0.88 + 0.14 * t),
          p(i, t + 0.065, 0.88 + 0.14 * t),
        );
  }
}
export function makeMuchi(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, cord, -0.11, 0.11, 0.015);
  shaft(m, wood, 0.11, 0.79, 0.012, 0.004);
  if (d) for (let z of [-0.1, 0.08, 0.12, 0.67, 0.74]) shaft(m, z < 0.1 ? gold : ink, z, z + 0.012, z < 0.1 ? 0.016 : 0.012);
  return finish(held(0.79));
}
export function makeKaibaoke(o = {}) {
  const { m, d, finish } = kit(o);
  tub(m, 0, 0, 0, 0.235, 0.26);
  m.oval(straw, 0, 0.224, 0, 0.207, 0.086, 0.207, 12);
  if (d)
    for (let i = 0; i < 78; i++) {
      const r = 0.19 * Math.sqrt(m.rand()),
        x = r * cos(i),
        z = r * sin(i),
        y = 0.31 - 0.95 * r * r;
      m.face(i % 2 ? paper : pale, [x, y, z], [x + 0.036 * cos(i * 7), y + 0.028, z + 0.037 * sin(i * 7)], [x + 0.014, y, z - 0.009]);
    }
  return finish({ grips: { right: V(-0.23, 0.26, 0), left: V(0.23, 0.26, 0) } });
}
function bundle(m, x, y, z, l, r) {
  shaft(m, straw, z - l / 2, z + l / 2, r * 0.77, r, x, y);
  shaft(m, cord, z - l * 0.13, z - l * 0.045, r * 0.94, r * 0.94, x, y);
  if (m.detail)
    for (let i = 0; i < 15; i++) {
      const a = (i * tau) / 15,
        p = (t, w) => [x + r * cos(a) * w, y + r * sin(a) * w, z + l * t];
      m.face(i % 3 ? straw : pale, p(-0.49, 0.78), p(0.5 + m.rand() * 0.04, 1.09), p(0.48, 1.07));
      const u = 0.85 * Math.sqrt(m.rand()),
        b = p(0.501, u);
      m.face(i % 2 ? cord : paper, b, [b[0] + r * 0.13, b[1], b[2]], [b[0], b[1] + r * 0.11, b[2]]);
    }
}
export function makeUmahake(o = {}) {
  const { m, finish } = kit(o);
  bundle(m, 0, 0, 0.022, 0.26, 0.044);
  return finish(held(0.152));
}
export function makeWara(o = {}) {
  const { m, finish } = kit(o);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) bundle(m, (j - 1 + i / 2) * 0.29, 0.158 + i * 0.265, 0, 0.92, 0.155);
  return finish();
}

// 井桁と横木は町の模型にある。縄の上端を固定し、桶の吊り手までを伸縮する。
export function makeTsurube(o = {}) {
  const { group, m, d, finish } = kit(o),
    grips = { right: V(), left: V() };
  shaft(m, wood, -0.042, 0.042, 0.146, 0.146, 0, 1.86);
  shaft(m, iron, -0.081, 0.081, 0.028, 0.028, 0, 1.86);
  const buckets = sides.map((s) => {
    m.box(wood, 0, 1.963, s * 0.058, 0.056, 0.207, 0.026);
    const b = node(group, s * 0.14),
      p = new Parts(d, o.seed),
      rope = node(group, s * 0.14, 1.86),
      q = new Parts(d, o.seed);
    tub(p, 0, 0, 0, 0.13, 0.194);
    for (let t of sides) p.rod(cord, [0, 0.187, t * 0.123], [0, 0.328, 0], 0.009, 0.009, 4);
    p.add(b);
    q.rod(straw, [0, 0, 0], [0, -1, 0], 0.008, 0.008, d ? 6 : 3);
    q.add(rope);
    return { b, rope, s };
  });
  function set({ k = 0.5 } = {}) {
    for (let { b, rope, s } of buckets) {
      b.position.y = 0.27 + s * (0.5 - clamp(k)) * 2.34;
      rope.scale.y = 1.86 - 0.328 - b.position.y;
      grips[s < 0 ? 'right' : 'left'].set(b.position.x, b.position.y + 0.328, 0);
    }
  }
  set();
  return finish({ set, grips });
}
const iron = 0x494448,
  green = 0x586737,
  leaf = 0x819043;
function deform(mesh) {
  const a = mesh.geometry.attributes.position,
    base = a.array.slice();
  return (fn) => {
    for (let i = 0; i < a.count; i++) a.setY(i, base[i * 3 + 1] + fn(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]));
    a.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  };
}
export function makeShinshibari({ length = 5, ...o } = {}) {
  const { group, m, d, finish } = kit(o),
    p = new Parts(d, o.seed),
    n = Math.max(1, Math.round(length / 0.12)),
    l = length / 2;
  for (let s of sides) {
    m.rod(wood, [s * l, 0, 0], [s * l, 1.18, 0], 0.034, 0.027, d ? 7 : 4);
    m.box(wood, s * l, 0.955, 0, 0.034, 0.036, 0.43);
    if (d) shaft(m, cord, -0.043, 0.043, 0.041, 0.041, s * l, 0.96);
  }
  const tone = Math.abs(o.seed ?? 0) % 5,
    fabric = [0x243e62, 0x304b72, 0x89563c, 0x747577, paper][tone];
  const pt = (i, z) => [-l + (length * i) / n, 0.95 + z * 0.16, z];
  for (let i = 0; i < n; i++) {
    p.face(fabric, pt(i, -0.18), pt(i + 1, -0.18), pt(i + 1, 0.18), pt(i, 0.18));
    if (d && tone === 1)
      for (let z of [-0.157, 0.15]) {
        const stripe = (k, v) => {
          const a = pt(k, v);
          a[1] += 0.001;
          return a;
        };
        p.face(paper, stripe(i, z), stripe(i + 1, z), stripe(i + 1, z + 0.007), stripe(i, z + 0.007));
      }
    if (d || i % 4 === 0) {
      const x = -l + ((i + 0.5) * length) / n,
        steps = d ? 4 : 3;
      // 竹の端が耳に掛かり、木口と下の弧がどちらからも見える。
      const at = (j, u, h) => {
        const t = j / steps,
          z = 0.387 * t - 0.1935;
        return [x + u, 0.954 + z * 0.16 - 0.105 * Math.sin(Math.PI * t) + h, z];
      };
      for (let j = 0; j < steps; j++) {
        p.face(straw, at(j, -0.005, 0), at(j, 0.005, 0), at(j + 1, 0.005, 0), at(j + 1, -0.005, 0));
        if (d) p.face(pale, at(j, 0, -0.005), at(j, 0, 0.005), at(j + 1, 0, 0.005), at(j + 1, 0, -0.005));
      }
    }
  }
  const mesh = p.add(group),
    wave = deform(mesh);
  wind(group, mesh);
  function set({ wind: w = 0 } = {}) {
    wave((x) => cos((Math.PI * x) / length) * (-0.108 + 0.036 * w * sin(x * 3.6 + w * 2)));
  }
  set();
  return finish({ set, grips: { right: V(-l, 0.95, -0.18), left: V(l, 0.95, -0.18) } });
}
export function makeHariita(o = {}) {
  const { group, m, d, finish } = kit(o),
    frame = node(group, 0, 0, -0.17),
    p = new Parts(d, o.seed),
    cloth = node(frame, 0, 2.08, -0.018),
    q = new Parts(d, o.seed);
  frame.rotation.x = 0.17;
  p.box(pale, 0, 1.05, 0, 0.42, 2.1, 0.03);
  if (d) for (let i = -4; i <= 4; i++) p.box(wood, i * 0.045, 1.05, 0.015, 0.002, 2.09, 0.002);
  p.add(frame);
  q.box(paper, 0, -1.02, 0, 0.36, 2.04, 0.004);
  if (d) for (let s of sides) q.box(blue, 0.165 * s, -1.02, -0.003, 0.006, 2.04, 0.002);
  q.add(cloth);
  for (let s of sides) m.rod(wood, [s * 0.16, 0, 0.38], [s * 0.16, 1.36, 0.076], 0.018, 0.018, 4);
  const grips = { right: V(), left: V() };
  function set({ k = 1 } = {}) {
    cloth.visible = k > 0;
    cloth.scale.y = clamp(k);
    cloth.updateMatrix();
    for (let s of sides)
      grips[s < 0 ? 'right' : 'left']
        .set(s * 0.17, -2.04, 0)
        .applyMatrix4(cloth.matrix)
        .applyEuler(frame.rotation)
        .add(frame.position);
  }
  set();
  return finish({ set, grips });
}
export function makeHake(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(pale, 0, 0, 0.016, 0.031, 0.018, 0.17);
  m.box(wood, 0, 0, 0.094, 0.144, 0.024, 0.047);
  m.box(paper, 0, 0, 0.137, 0.14, 0.016, 0.054);
  if (d) for (let i = -6; i <= 6; i++) m.box(straw, i * 0.01, 0.008, 0.138, 0.003, 0.002, 0.05);
  return finish(held(0.164));
}
export function makeNoribon(o = {}) {
  const { m, d, finish } = kit(o);
  tub(m, 0, 0, 0, 0.138, 0.109);
  m.rod(0xe1c89b, [0, 0.055, 0], [0, 0.084, 0], 0.115, 0.118, d ? 18 : 6);
  return finish({ grips: { right: V(-0.13, 0.11, 0), left: V(0.13, 0.11, 0) } });
}
function rack(m, l, h) {
  for (let s of sides) {
    const x = s * (l / 2 - 0.12);
    m.rod(wood, [x, 0, 0], [x, h - 0.088, 0], 0.04, 0.025, m.detail ? 8 : 4);
    for (let t of sides) m.rod(wood, [x, h - 0.1, 0], [x, h + 0.052, t * 0.067], 0.024, 0.014, 4);
  }
  m.rod(straw, [-l / 2, h, 0], [l / 2, h, 0], 0.025, 0.024, m.detail ? 10 : 4);
  if (m.detail) for (let x = -l / 2 + 0.17; x < l / 2; x += 0.38) m.rod(wood, [x, h, 0], [x + 0.014, h, 0], 0.028);
}
export function makeMonohoshi(o = {}) {
  const { group, m, d, finish } = kit(o);
  rack(m, 3.6, 1.64);
  const garments = [
    [-1.005, 1.23, 1.39, blue],
    [0.122, 0.97, 1.21, paper],
    [0.797, 0.31, 0.79, 0xc09c83],
    [1.357, 0.74, 0.83, red],
  ].map(([x, w, h, c], i) => {
    const g = node(group, x, 1.64),
      p = new Parts(d, o.seed),
      r = w / 2,
      b = i === 2 ? r : r * 0.47;
    for (let s of sides) {
      const z = s * 0.034;
      if (d || s > 0) p.box(c, 0, -h / 2, z, 2 * b, h, 0.009);
      if (i !== 2) {
        p.box(c, (s * (r + b)) / 2, -h * 0.156, 0, r - b, 0.312 * h, 0.076);
        if (d) {
          p.box(i ? blue : paper, s * (b + 0.027), -0.155 * h, 0, 0.016, 0.308 * h, 0.08);
          p.box(i ? red : paper, s * 0.008, -h / 2, z + s * 0.006, 0.013, h, 0.005);
        }
      }
      if (d) for (let j of [0, 1]) p.box(i % 2 ? blue : paper, 0, -h + 0.036 + 0.024 * j, z + s * 0.006, b * 2, 0.011, 0.004);
    }
    p.box(c, 0, 0.013, 0, w, 0.033, 0.074);
    p.add(g);
    wind(group, g);
    return g;
  });
  function set({ n = 4, wind: w = 0 } = {}) {
    garments.forEach((g, i) => {
      g.visible = i < n;
      g.rotation.x = w * (0.13 + 0.044 * sin(i * 3 + w));
    });
  }
  set();
  return finish({ set, grips: garments.map((g) => g.position.clone()) });
}
export function makeHaribako(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(wood, 0, 0.097, 0, 0.26, 0.194, 0.18);
  for (let i = 0; i < 3; i++) {
    m.box(pale, 0, 0.036 + i * 0.06, -0.094, 0.24, 0.051, 0.013);
    shaft(m, ink, -0.115, -0.096, 0.009, 0.01, 0, 0.036 + i * 0.06);
  }
  m.oval(red, 0.052, 0.215, 0, 0.055, 0.034, 0.05);
  m.box(straw, -0.058, 0.203, 0, 0.026, 0.01, 0.29);
  if (d)
    for (let i = 0; i < 21; i++) {
      m.box(ink, -0.066, 0.209, i * 0.012 - 0.122, i % 5 ? 0.007 : 0.017, 0.002, 0.002);
      if (i < 6) m.rod(iron, [0.052, 0.23, 0], [0.05 + 0.03 * cos(i), 0.297, 0.04 * sin(i)], 0.001, 0.001, 3);
    }
  return finish();
}
export function makeNuimono(o = {}) {
  const { m, d, group, finish } = kit(o),
    n = d ? 19 : 5;
  const pt = (i, j) => [(i / n) * 0.5 - 0.25, 0.011 * cos(i * 0.94) + 0.013 * j - 0.018 * j * j, j * 0.16];
  for (let i = 0; i < n; i++)
    for (let j of [-1, 0]) m.face(i % 5 ? blue : 0x506880, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1));
  const a = V(...pt(Math.ceil(n * 0.57), 0)),
    b = V(),
    g = node(group, ...a),
    p = new Parts(d, o.seed);
  p.rod(paper, [0, 0, 0], [0, 1, 0], 0.0015, 0.0015, 3);
  p.add(g);
  const needle = node(group),
    q = new Parts(d, o.seed);
  q.rod(iron, [-0.02, -0.01, 0], [0.016, 0.012, 0], 0.0015);
  q.add(needle);
  function set({ pull = 0 } = {}) {
    const t = clamp(pull);
    b.set(-0.025 - 0.15 * t, 0.018 + 0.26 * t, 0.025 * t);
    g.scale.y = b.length();
    g.quaternion.setFromUnitVectors(up, b.normalize());
    needle.position.set(-0.025 - 0.15 * t, 0.018 + 0.26 * t, 0.025 * t).add(a);
  }
  set();
  return finish({ set, grips: { right: needle.position, left: a } });
}
const up = V(0, 1, 0);
export function makeItoguruma(o = {}) {
  const { m, d, group, finish } = kit(o),
    wheel = node(group, -0.165, 0.33),
    p = new Parts(d, o.seed),
    n = d ? 24 : 8;
  m.box(wood, 0, 0.029, 0, 1.01, 0.058, 0.135);
  for (let x of [-0.165, 0.38]) {
    m.box(wood, x, 0.033, 0, 0.085, 0.066, 0.38);
    m.box(pale, x, 0.19, 0.079, 0.049, 0.32, 0.048);
    shaft(m, wood, -0.085, 0.12, 0.027, 0.027, x, 0.33);
  }
  shaft(m, iron, -0.208, 0, 0.003, 0.008, 0.38, 0.33);
  for (let i = 0; i < n; i++) {
    const pt = (j) => [0.266 * cos((tau * j) / n), 0.266 * sin((tau * j) / n), 0];
    p.rod(pale, pt(i), pt(i + 1), 0.01, 0.01, d ? 4 : 3);
    if (i % 2 === 0) p.rod(wood, [0, 0, 0], pt(i), 0.009, 0.007, 3);
  }
  for (let s of sides) m.rod(paper, [-0.045, 0.33 + s * 0.24, 0], [0.381, 0.33 + s * 0.03, 0], 0.003, 0.003, 3);
  p.rod(wood, [0, 0, -0.083], [0.159, 0, -0.083], 0.013, 0.011, 4);
  shaft(p, wood, -0.187, 0, 0.015, 0.013, 0.159, 0);
  p.add(wheel);
  const hand = V(),
    tip = V(0.38, 0.33, -0.208);
  function set({ turn = 0 } = {}) {
    wheel.rotation.z = turn;
    hand.set(-0.165 + 0.159 * cos(turn), 0.33 + 0.159 * sin(turn), -0.16);
  }
  set();
  return finish({ set, handle: () => hand.clone(), spindle: () => tip.clone(), grips: { right: hand, left: tip } });
}

// 書見と手習い
export function makeFuzukue(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(pale, 0, 0.257, 0, 0.9, 0.046, 0.36);
  for (let s of sides) {
    m.box(wood, s * 0.34, 0.124, 0, 0.043, 0.218, 0.268);
    m.box(pale, s * 0.34, 0.018, 0, 0.072, 0.036, 0.32);
    if (d) {
      m.box(wood, 0, 0.22, s * 0.138, 0.757, 0.043, 0.025);
      m.box(cord, 0, 0.249, s * 0.18, 0.89, 0.005, 0.002);
      for (let i = 0; i < 6; i++) m.box(0xb48650, 0.04 * sin(i), 0.2805, s * (0.02 + i * 0.026), 0.75 + 0.07 * cos(i), 0.001, 0.002);
    }
  }
  return finish({ top: V(0, 0.28, 0) });
}
export function makeKendai(o = {}) {
  const { m, d, finish } = kit(o);
  for (let s of sides) {
    if (d) m.box(wood, s * 0.153, 0.015, 0, 0.043, 0.03, 0.29);
    m.rod(cord, [s * 0.153, 0, 0.044], [s * 0.153, 0.31, 0.034], 0.019, 0.019, 4);
  }
  const start = m.positions.length;
  m.box(wood, 0, 0, 0, 0.416, 0.022, 0.29);
  m.box(cord, 0, 0.024, -0.134, 0.43, 0.052, 0.022);
  for (let s of sides) {
    if (d) m.box(blue, s * 0.092, 0.016, 0, 0.182, 0.008, 0.24);
    m.box(paper, s * 0.091, 0.03, 0, 0.177, 0.022, 0.234);
    if (d)
      for (let i = 0; i < 12; i++) {
        const pt = (j, t) => [s * (0.003 + 0.0148 * j), 0.042 + 0.009 * sin((j * Math.PI) / 12), t * 0.113];
        m.face(i % 2 ? paper : 0xefdfbd, pt(i, -1), pt(i, 1), pt(i + 1, 1), pt(i + 1, -1));
      }
  }
  m.transform(start, (x, y, z) => [x, 0.31 + y * 0.8 + z * 0.6, z * 0.8 - y * 0.6]);
  return finish({ top: V(0, 0.35, 0) });
}
export function makeSuzuri(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(cord, 0, 0.014, 0, 0.157, 0.028, 0.238);
  m.box(iron, 0.019, 0.033, 0, 0.092, 0.02, 0.17);
  if (d) m.oval(ink, 0.018, 0.045, 0.044, 0.04, 0.004, 0.031);
  if (d)
    for (let s of sides) {
      m.box(wood, s * 0.075, 0.032, 0, 0.009, 0.028, 0.238);
      m.box(wood, 0, 0.032, s * 0.114, 0.147, 0.028, 0.01);
    }
  shaft(m, straw, -0.111, 0.046, 0.006, 0.006, -0.049, 0.035);
  shaft(m, ink, 0.046, 0.092, 0.009, 0.001, -0.049, 0.035);
  return finish({ grips: { right: V(-0.049, 0.035, 0) } });
}
export function makeEmaki(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(paper, 0, 0.007, 0, 0.62, 0.008, 0.236);
  for (let s of sides) {
    shaft(m, wood, -0.145, 0.145, 0.012, 0.012, s * 0.31, 0.031);
    shaft(m, s < 0 ? blue : paper, -0.119, 0.119, 0.03, 0.03, s * 0.31, 0.031);
  }
  const n = d ? 34 : 9;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const p = (k, w) => [
        0.57 * (k / n - 0.5),
        0.012 + j * 0.0003,
        0.045 * j - 0.049 + 0.022 * sin((k * 13) / n + j) + 0.009 * cos((k * 36) / n) + w,
      ];
      m.face(0x96897b, p(i, 0), p(i, 0.003), p(i + 1, 0.002), p(i + 1, 0));
    }
  return finish();
}
export function makeKoto(o = {}) {
  const { m, d, finish } = kit(o);
  m.loft(
    wood,
    [
      [0.052, 0.9, 0.12],
      [0.11, 0.91, 0.125],
      [0.14, 0.91, 0.117],
    ],
    { count: 24 },
  );
  // 胴の両端は角を残し、甲の幅方向をわずかに丸める。
  m.box(wood, 0, 0.093, 0, 1.82, 0.082, 0.25);
  for (let s of sides) {
    m.box(ink, s * 0.787, 0.027, 0, 0.046, 0.054, 0.218);
    m.box(cord, s * 0.854, 0.143, 0, 0.037, 0.023, 0.244);
  }
  const height = 0.195;
  for (let i = 0; i < 13; i++) {
    const z = 0.0165 * (i - 6),
      x = -0.57 + i * 0.081;
    for (let s of sides) {
      const a = [x, height, z],
        b = [s * 0.854, 0.156, z];
      if (d) m.rod(paper, a, b, 0.0016, 0.0016, 3);
      else m.face(paper, a, b, [b[0], b[1], z + 0.003], [x, height, z + 0.003]);
      m.face(paper, [x - 0.009, 0.14, z + s * 0.017], [x + 0.009, 0.14, z + s * 0.017], [x + 0.006, 0.194, z], [x - 0.006, 0.194, z]);
      if (d) m.box(paper, x, 0.144, z + s * 0.015, 0.019, 0.009, 0.009);
    }
  }
  const stringHeight = (x, i = 6) => {
    const pivot = -0.57 + i * 0.081;
    return height - 0.039 * clamp(Math.abs(x - pivot) / (0.854 - (x < pivot ? -pivot : pivot)));
  };
  return finish({ height, stringHeight, grips: { right: V(-0.68, stringHeight(-0.68), 0), left: V(0.56, stringHeight(0.56), 0) } });
}
export function makeHina(o = {}) {
  const { m, d, finish } = kit(o);
  for (let s of sides) {
    const x = s * 0.075,
      c = s < 0 ? blue : red;
    m.loft(
      c,
      [
        [0, 0.06, 0.026, x],
        [0.085, 0.036, 0.019, x],
        [0.127, 0.047, 0.022, x],
      ],
      { count: 8 },
    );
    if (d) m.oval(paper, x, 0.145, 0, 0.021, 0.024, 0.019, 6);
    else m.rod(paper, [x, 0.125, 0], [x, 0.166, 0], 0.021, 0.019, 4);
    m.loft(
      ink,
      [
        [0.15, 0.023, 0.021, x, 0.003],
        [0.166, 0.019, 0.019, x],
        [0.18, 0.009, 0.009, x],
      ],
      { count: 7 },
    );
    m.box(gold, x, 0.078, 0, 0.082, 0.014, 0.044);
    for (let t of sides) {
      if (d) m.box(c, x + t * 0.045, 0.099, 0, 0.041, 0.051, 0.038);
      if (d) {
        m.rod(paper, [x + t * 0.022, 0.126, -0.02], [x - t * 0.011, 0.086, -0.023], 0.005, 0.004, 3);
        m.box(ink, x + t * 0.008, 0.145, -0.018, 0.005, 0.002, 0.002);
      }
    }
  }
  for (let i = 0; i < (d ? 9 : 3); i++)
    m.box([blue, red, gold][i % 3], 0.055 * cos(i), 0.002 + i * 0.003, -0.091 + 0.018 * sin(i), 0.083, 0.004, 0.035);
  return finish();
}
// 菜園。葉の中央に稜をつけて葉先を垂らす。
function leaves(m, x, y, z, h, n) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = h * (0.32 + 0.12 * (i % 4)),
      w = 0.14 * h;
    const p = (u, v, t) => [x + r * u * cos(a) + v * w * sin(a), y + t * h, z + r * u * sin(a) - v * w * cos(a)];
    for (let s of sides) m.face(i % 2 ? green : leaf, p(0, 0, 0), p(0.66, s, 0.58), p(1, 0, 0.56 + 0.3 * cos(i)), p(0.57, 0, 0.68));
  }
}
function root(m, x, y, z, l, r) {
  shaft(m, 0xf1e6c8, z, z + l * 0.77, r, r * 0.66, x, y);
  shaft(m, paper, z + l * 0.77, z + l, r * 0.66, 0.003, x, y);
  for (let s of sides) m.face(green, [x, y, z], [x + 0.022 * s, y + 0.043, z - 0.107], [x + 0.035 * s, y + 0.008, z - 0.064]);
}
export function makeDaikon(o = {}) {
  const { m, d, finish } = kit(o);
  root(m, 0, 0, -0.06, 0.37, 0.038);
  if (d) leaves(m, 0, 0.018, -0.059, 0.115, 9);
  return finish(held(0.31));
}
export function makeZaru({ goods = 'na', ...o } = {}) {
  const { m, d, finish } = kit(o),
    n = d ? 32 : 9;
  m.loft(
    straw,
    [
      [0, 0.16, 0.16],
      [0.018, 0.184, 0.184],
      [0.079, 0.226, 0.226],
    ],
    { count: n },
  );
  for (let i = 0; i < n; i++) {
    const p = (j, y, r) => [r * cos((j * tau) / n), y, r * sin((j * tau) / n)];
    m.face(i % 2 ? wood : pale, p(i, 0.081, 0.224), p(i + 1, 0.081, 0.224), p(i + 1, 0.086, 0.205), p(i, 0.086, 0.205));
    if (d)
      for (let j = 0; j < 4; j++)
        m.face(
          (i + j) % 2 ? pale : straw,
          p(i, 0.016 * j + 0.019, 0.187 + 0.011 * j),
          p(i + 1, 0.016 * j + 0.019, 0.187 + 0.011 * j),
          p(i + 1, 0.016 * j + 0.034, 0.198 + 0.011 * j),
          p(i, 0.016 * j + 0.034, 0.198 + 0.011 * j),
        );
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.059,
      y = 0.112 + 0.016 * cos(i * 3);
    if (goods === 'daikon') root(m, x, y, -0.115, 0.287, 0.032);
    else if (goods === 'nasu') {
      if (i % 2) shaft(m, green, -0.164, 0.146, 0.024, 0.019, x, y);
      else {
        m.oval(0x412748, x, y, 0, 0.039, 0.042, 0.089, 7);
        shaft(m, green, -0.123, -0.056, 0.01, 0.026, x, y);
      }
    } else if (goods === 'negi') {
      shaft(m, paper, -0.205, 0.029, 0.015, 0.019, x, y);
      for (let s of sides) m.rod(green, [x, y, 0.02], [x + 0.017 * s, y + 0.035, 0.246], 0.014, 0.006, d ? 5 : 3);
    } else leaves(m, x, 0.077, 0.05 * sin(i * 7), 0.178, d ? 10 : 4);
  }
  return finish({ grips: { right: V(-0.22, 0.08, 0), left: V(0.22, 0.08, 0) } });
}
export function makeHoshiDaikon(o = {}) {
  const { m, d, finish } = kit(o);
  rack(m, 3, 1.46);
  for (let i = 0; i < 18; i += d ? 1 : 2) {
    const x = (i - 8.5) * 0.145 + 0.02 * sin(i * 4),
      z = i % 2 ? 0.05 : -0.05,
      y = 0.923 + m.rand() * 0.177;
    m.rod(paper, [x + 0.05 * sin(i * 2), y, z], [x, 1.356, z], 0.008, 0.042, d ? 7 : 3);
    m.rod(green, [x, 1.35, z], [x + 0.022, 1.495, 0], 0.025, 0.012, 4);
    if (d) m.rod(straw, [x, 1.399, z], [x + 0.02, 1.415, z], 0.028, 0.027, 4);
  }
  return finish();
}
export function makeOno(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, wood, -0.135, 0.61, 0.021, 0.017);
  m.loft(
    iron,
    [
      [-0.142, 0.009, 0.099, 0, 0.558],
      [-0.085, 0.025, 0.074, 0, 0.558],
      [0.045, 0.033, 0.048, 0, 0.558],
    ],
    { count: 10 },
  );
  if (d) m.box(0x99948e, 0, -0.141, 0.558, 0.009, 0.007, 0.184);
  return finish(held(0.657, 0.33));
}
export function makeMakiwari(o = {}) {
  const { group, m, d, finish } = kit(o);
  m.rod(wood, [0, 0, 0], [0, 0.3, 0], 0.194, 0.171, d ? 18 : 7);
  m.rod(pale, [0, 0.293, 0], [0, 0.308, 0], 0.17, 0.168, d ? 18 : 7);
  const halves = sides.map((s) => {
    const g = node(group, s * 0.078, 0.308),
      p = new Parts(d, o.seed),
      n = d ? 12 : 4;
    for (let i = 0; i < n; i++) {
      const a = (j, y) => [s * 0.078 * (sin((Math.PI * j) / n) - 1), y, 0.078 * cos((Math.PI * j) / n)];
      p.face(i % 2 ? cord : wood, a(i, 0), a(i + 1, 0), a(i + 1, 0.348), a(i, 0.348));
      for (let y of [0, 0.348]) p.face(pale, a(i, y), a(i + 1, y), [-s * 0.078, y, 0]);
    }
    p.face(pale, [-s * 0.078, 0, -0.078], [-s * 0.078, 0, 0.078], [-s * 0.078, 0.348, 0.078], [-s * 0.078, 0.348, -0.078]);
    p.add(g);
    return g;
  });
  function set({ split = 0 } = {}) {
    halves.forEach((g, i) => {
      const t = clamp(split);
      g.rotation.z = -sides[i] * t * 1.55;
      g.position.y = 0.308 * (1 - clamp((t - 0.65) / 0.35) ** 2);
      g.position.x = sides[i] * (0.078 + 0.21 * t ** 3);
    });
  }
  set();
  return finish({ target: V(0, 0.656, 0), set });
}
export function makeMakiyama(o = {}) {
  const { m, d, finish } = kit(o);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 7 - i; j++) {
      const x = (j - 3 + i * 0.5) * 0.129,
        y = 0.063 + i * 0.111,
        z = m.rand() * 0.044;
      m.rod(j % 2 ? wood : cord, [x, y, z - 0.207], [x, y, z + 0.19], 0.064, 0.066, d ? 7 : 3);
      if (d) m.rod(pale, [x, y, z - 0.211], [x, y, z - 0.205], 0.056, 0.056, 6);
    }
  return finish();
}

// 座敷。碁石は着手順に面の範囲だけを変える。
export function makeGoban(o = {}) {
  const { m, d, group, finish } = kit(o);
  m.box(pale, 0, 0.169, 0, 0.424, 0.151, 0.456);
  for (let s of sides) {
    for (let t of sides) m.rod(wood, [s * 0.154, 0, t * 0.17], [s * 0.154, 0.101, t * 0.17], 0.024, 0.043, d ? 8 : 4);
    m.loft(
      cord,
      [
        [0, 0.044, 0.044, s * 0.318],
        [0.039, 0.072, 0.072, s * 0.318],
        [0.099, 0.063, 0.063, s * 0.318],
      ],
      { count: d ? 12 : 6 },
    );
    m.rod(s < 0 ? ink : paper, [s * 0.318, 0.099, 0], [s * 0.318, 0.102, 0], 0.055, 0.055, d ? 12 : 4);
  }
  for (let i = -9; i <= 9; i++) {
    const x = 0.0215 * i,
      z = 0.023 * i;
    m.face(ink, [x, 0.245, -0.207], [x + 0.001, 0.245, -0.207], [x + 0.001, 0.245, 0.207], [x, 0.245, 0.207]);
    m.face(ink, [-0.1935, 0.245, z], [0.1935, 0.245, z], [0.1935, 0.245, z + 0.001], [-0.1935, 0.245, z + 0.001]);
  }
  const p = new Parts(d, o.seed),
    moves = [
      [6, 6],
      [-6, -6],
      [6, -6],
      [-6, 6],
      [-4, 6],
      [-5, 4],
      [-3, 4],
      [-7, 4],
      [3, 6],
      [4, -6],
      [6, -3],
      [4, -3],
      [4, 4],
      [6, 3],
      [7, 4],
      [5, 4],
      [5, 5],
      [4, 3],
      [-2, -5],
      [-3, -6],
      [1, -6],
      [1, -4],
      [-4, 0],
      [-5, 1],
      [-3, 1],
      [-4, 2],
      [-1, 0],
      [0, 0],
    ];
  for (let [i, [a, b]] of moves.entries()) {
    const x = a * 0.0215,
      z = b * 0.023;
    if (d) p.rod(i % 2 ? paper : ink, [x, 0.246, z], [x, 0.253, z], 0.0103, 0.008, 6);
    else p.face(i % 2 ? paper : ink, [x - 0.011, 0.248, z], [x, 0.248, z - 0.011], [x + 0.011, 0.248, z], [x, 0.248, z + 0.011]);
  }
  const geo = p.add(group).geometry;
  function set({ n = moves.length } = {}) {
    geo.setDrawRange(0, (Math.min(moves.length, Math.max(0, Math.floor(n))) * geo.index.count) / moves.length);
  }
  set();
  return finish({ set, moves: moves.map(([a, b]) => V(a * 0.0215, 0.25, b * 0.023)) });
}
export function makeTabakobon(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(wood, 0, 0.026, 0, 0.26, 0.052, 0.17);
  for (let s of sides) {
    m.box(cord, s * 0.123, 0.071, 0, 0.014, 0.068, 0.17);
    m.box(cord, 0, 0.071, s * 0.078, 0.24, 0.068, 0.014);
  }
  tub(m, 0.054, 0.052, 0, 0.054, 0.084, iron);
  m.rod(straw, [-0.057, 0.048, 0], [-0.057, 0.184, 0], 0.03, 0.03, d ? 11 : 4);
  m.rod(ink, [-0.057, 0.183, 0], [-0.057, 0.185, 0], 0.023, 0.023, d ? 10 : 4);
  if (d) for (let i = -1; i <= 1; i++) m.rod(i ? ink : red, [0.039 + i * 0.016, 0.11, 0], [0.052 + i * 0.016, 0.139, 0], 0.011, 0.008, 5);
  return finish();
}
export function makeKiseru(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, wood, -0.083, 0.117, 0.005);
  shaft(m, gold, -0.127, -0.081, 0.003, 0.007);
  shaft(m, gold, 0.115, 0.146, 0.007, 0.006);
  m.rod(gold, [0, 0, 0.142], [0, 0.024, 0.15], 0.005, 0.012, d ? 10 : 4);
  if (d) m.rod(ink, [0, 0.024, 0.15], [0, 0.025, 0.15], 0.008);
  return finish(held(0.15, null, 0.024));
}
export function makeHibachi(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(wood, 0, 0.141, 0, 0.599, 0.282, 0.416);
  m.box(0x958678, 0, 0.284, 0, 0.55, 0.006, 0.38);
  for (let s of sides) {
    m.box(cord, s * 0.286, 0.301, 0, 0.038, 0.038, 0.43);
    m.box(cord, 0, 0.301, s * 0.196, 0.54, 0.038, 0.038);
    if (d) m.box(pale, s * 0.145, 0.078, -0.211, 0.274, 0.108, 0.013);
    if (d) shaft(m, iron, -0.235, -0.215, 0.018, 0.01, s * 0.145, 0.079);
    m.rod(ink, [s * 0.013, 0.282, 0], [s * 0.13, 0.35, 0.057], 0.031, 0.023, d ? 8 : 4);
    if (d) {
      m.rod(red, [s * 0.017, 0.312, 0], [s * 0.073, 0.332, 0.027], 0.012, 0.006);
      m.rod(iron, [s * 0.012, 0.284, -0.05], [s * 0.028, 0.53, -0.084], 0.004, 0.004, 4);
    }
  }
  return finish();
}
export function makeAndon(o = {}) {
  const { group, m, d, finish } = kit(o),
    p = new Parts(d, o.seed);
  m.box(wood, 0, 0.054, 0, 0.31, 0.108, 0.31);
  p.box(paper, 0, 0.362, 0, 0.259, 0.51, 0.259);
  for (let s of sides) {
    if (d) for (let t of sides) m.box(cord, s * 0.133, 0.371, t * 0.133, 0.017, 0.551, 0.017);
    for (let y of d ? [0.108, 0.243, 0.451, 0.615] : [0.108, 0.615]) {
      m.box(wood, 0, y, s * 0.133, 0.27, 0.012, 0.012);
      m.box(wood, s * 0.133, y, 0, 0.012, 0.012, 0.27);
    }
  }
  if (d)
    m.line(
      wood,
      [
        [-0.134, 0.62, 0],
        [-0.134, 0.692, 0],
        [0.134, 0.692, 0],
        [0.134, 0.62, 0],
      ],
      0.01,
      4,
    );
  const mesh = p.add(group, { emissive: 0xff9938 });
  function set({ glow = 0 } = {}) {
    mesh.material.emissiveIntensity = clamp(glow) * 1.3;
  }
  set();
  return finish({ set, grips: { right: V(0, 0.692, 0) } });
}
// 鉢の草木
function flower(m, x, y, z, r, c) {
  const n = m.detail ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const pt = (j, w) => [x + r * cos((j * tau) / n) * w, y + r * sin((j * tau) / n) * w, z - 0.015 * w];
    m.face(i % 2 ? c : 0xf1b743, pt(i, 0), pt(i, 0.62), pt(i + 0.5, 1), pt(i + 1, 0.62));
  }
}
function plant(m, kind, x, y, z) {
  const d = m.detail;
  m.loft(
    0x905039,
    [
      [y, 0.089, 0.089, x, z],
      [y + 0.123, 0.135, 0.135, x, z],
      [y + 0.147, 0.14, 0.14, x, z],
    ],
    { count: 10 },
  );
  m.rod(cord, [x, y + 0.147, z], [x, y + 0.15, z], 0.124, 0.124, d ? 10 : 5);
  y += 0.15;
  if (kind === 'matsu') {
    const path = [
      [x, y, z],
      [x - 0.044, y + 0.093, z],
      [x + 0.04, y + 0.149, z],
      [x - 0.007, y + 0.246, z],
      [x + 0.029, y + 0.31, z],
    ];
    m.line(cord, path, 0.022, d ? 6 : 3);
    for (let i = 0; i < 4; i++) {
      const a = path[i + 1],
        b = [x + [-0.157, 0.139, -0.106, 0.028][i], a[1] + 0.057, z + 0.041 * cos(i * 4)];
      m.rod(wood, a, b, 0.013, 0.007, 4);
      m.oval(i % 2 ? 0x345337 : 0x4a663b, ...b, 0.099, 0.048, 0.079, 7);
      if (d)
        for (let j = 0; j < 12; j++) {
          const p = (a, r, h) => [b[0] + r * cos(a), b[1] + h, b[2] + r * sin(a)];
          m.face(green, p(j, 0.056, 0), p(j, 0.104, 0.052), p(j + 0.48, 0.087, 0));
        }
    }
  } else if (kind === 'asagao') {
    for (let i = 0; i < 3; i++)
      m.rod(
        straw,
        [x + 0.085 * cos((i * tau) / 3), y, z + 0.085 * sin((i * tau) / 3)],
        [x + 0.146 * cos((i * tau) / 3), y + 0.61, z + 0.146 * sin((i * tau) / 3)],
        0.006,
        0.005,
        3,
      );
    const n = d ? 15 : 4;
    for (let j = 1; j <= 3; j++)
      for (let i = 0; i < n; i++) {
        const p = (k) => [x + (0.084 + 0.02 * j) * cos((k * tau) / n), y + 0.184 * j, z + (0.084 + 0.02 * j) * sin((k * tau) / n)];
        m.rod(straw, p(i), p(i + 1), 0.004, 0.004, 3);
      }
    const pt = (i) => [x + (0.089 + 0.003 * i) * cos(i * 0.79), y + 0.029 * i, z + (0.089 + 0.003 * i) * sin(i * 0.79)];
    for (let i = 0; i < 20; i += d ? 1 : 2) {
      const a = pt(i);
      m.rod(green, a, pt(i + (d ? 1 : 2)), 0.006, 0.005, 3);
      leaves(m, ...a, 0.077, d ? 4 : 2);
      if (i % (d ? 4 : 8) === 2) {
        const [u, v, w] = a;
        m.rod(i % 3 ? 0x6062ad : 0xb35a8d, a, [u, v + 0.023, w - 0.067], 0.008, 0.052, d ? 9 : 4);
        m.rod(paper, [u, v + 0.023, w - 0.067], [u, v + 0.023, w - 0.068], 0.015, 0.015, 4);
      }
    }
  } else
    for (let i = 0; i < 6; i++) {
      const u = x + 0.079 * cos(i * 2.4),
        v = y + 0.079 + 0.027 * cos(i),
        w = z + 0.078 * sin(i * 2.4);
      leaves(m, u, y, w, 0.083, d ? 6 : 2);
      m.rod(leaf, [u, y, w], [u, v, w], 0.005, 0.004, 3);
      flower(m, u, v, w, 0.033, 0xffd22c);
    }
}
export function makeHachi({ kind = 'matsu', ...o } = {}) {
  const { m, finish } = kit(o);
  plant(m, kind, 0, 0, 0);
  return finish({ grips: { right: V(-0.13, 0.14, 0), left: V(0.13, 0.14, 0) } });
}
export function makeHachidana(o = {}) {
  const { m, d, finish } = kit(o);
  for (let s of sides) for (let t of sides) m.box(wood, s * 0.615, 0.255, t * 0.15, 0.048, 0.51, 0.048);
  for (let i = -1; i <= 1; i++) m.box(pale, 0, 0.52, i * 0.131, 1.47, 0.035, 0.126);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.46;
    m.loft(
      0x874834,
      [
        [0.537, 0.083, 0.083, x],
        [0.68, 0.142, 0.142, x],
      ],
      { count: 8 },
    );
    leaves(m, x, 0.68, 0, 0.211, d ? 18 : 6);
    if (d) for (let j = 0; j < 3; j++) flower(m, x + 0.07 * cos(j * 2), 0.824, 0.061 * sin(j * 2), 0.028, 0xd98160);
  }
  return finish();
}
export function makeHasami(o = {}) {
  const { m, d, finish } = kit(o),
    n = d ? 11 : 4;
  for (let s of sides) {
    const pt = (i) => [s * (0.022 + 0.018 * cos((tau * i) / n)), s * 0.003, 0.044 * sin((tau * i) / n)];
    for (let i = 0; i < n; i++) m.rod(ink, pt(i), pt(i + 1), 0.004, 0.004, 3);
    m.rod(iron, [s * 0.022, s * 0.003, 0.04], [-s * 0.015, s * 0.003, 0.139], 0.009, 0.001, 4);
  }
  m.rod(gold, [0, -0.009, 0.092], [0, 0.009, 0.092], 0.005);
  return finish(held(0.139));
}
export function makeNeko({ pose = 'suwaru', ...o } = {}) {
  const { group, m, d, finish } = kit(o),
    sleep = pose === 'neru',
    coat = Math.abs(o.seed || 0) % 3,
    fur = [paper, 0xc7813e, 0x241f20][coat],
    body = node(group),
    p = new Parts(d, o.seed),
    tail = node(group, sleep ? -0.096 : -0.052, 0.062, -0.06),
    q = new Parts(d, o.seed);
  const x = sleep ? 0.082 : 0,
    y = sleep ? 0.119 : 0.312,
    z = sleep ? 0.086 : 0.063;
  p.oval(fur, 0, sleep ? 0.086 : 0.142, -0.028, sleep ? 0.185 : 0.101, sleep ? 0.086 : 0.152, 0.127, 10);
  p.oval(fur, x, y, z, 0.079, 0.073, 0.074, 9);
  for (let s of sides) {
    const u = x + s * 0.048;
    p.rod(fur, [u, y + 0.039, z], [x + s * 0.061, y + 0.109, z - 0.016], 0.034, 0.002, 4);
    if (d) {
      p.face(0xc48578, [u - 0.02, y + 0.05, z + 0.022], [u + 0.02, y + 0.05, z + 0.022], [x + s * 0.061, y + 0.094, z]);
      p.rod(
        sleep ? ink : 0x9f9c58,
        [x + s * 0.022, y + 0.008, z + 0.069],
        [x + s * 0.039, y + 0.012, z + 0.061],
        sleep ? 0.002 : 0.008,
        0.004,
        4,
      );
      if (!sleep) p.rod(ink, [x + s * 0.029, y + 0.003, z + 0.068], [x + s * 0.029, y + 0.016, z + 0.068], 0.003, 0.002, 4);
      for (let i = -1; i <= 1; i++)
        p.rod(paper, [x + s * 0.012, y - 0.016, z + 0.072], [x + s * 0.099, y - 0.019 + i * 0.012, z + 0.082], 0.001, 0.0005, 3);
    }
    if (!sleep) {
      m.rod(fur, [s * 0.041, 0.026, 0.088], [s * 0.053, 0.236, 0.045], 0.022, 0.038, d ? 7 : 4);
      m.oval(fur, s * 0.041, 0.024, 0.106, 0.027, 0.021, 0.047, 6);
    }
  }
  p.rod(0x975349, [x, y - 0.009, z + 0.068], [x, y - 0.014, z + 0.081], 0.012, 0.006, 4);
  if (coat === 0) {
    p.oval(ink, x - 0.032, y + 0.039, z + 0.029, 0.042, 0.038, 0.046, 6);
    p.oval(0xb15b21, sleep ? -0.086 : 0.046, sleep ? 0.125 : 0.19, -0.048, sleep ? 0.097 : 0.06, 0.068, 0.09, 7);
  }
  if (coat === 1)
    for (let j = -2; j <= 2; j++) p.rod(cord, [x + 0.012 * j, y + 0.071, z], [x + 0.011 * j, y + 0.031, z + 0.066], 0.006, 0.002, 4);
  const curve = [
    [0, 0, 0],
    [-0.069, -0.022, 0.004],
    [-0.104, -0.035, 0.046],
    [-0.11, -0.036, 0.101],
    [-0.092, -0.036, 0.162],
    [-0.057, -0.035, 0.196],
    [0, -0.035, 0.213],
    [0.076, -0.03, 0.216],
  ];
  for (let i = 1; i < curve.length; i++)
    q.rod(coat === 1 && i % 2 ? cord : coat ? fur : ink, curve[i - 1], curve[i], 0.026 - i * 0.001, 0.026 - i * 0.0015, d ? 6 : 3);
  q.add(tail);
  p.add(body);
  function set({ breathe = 0, tail: t = 0 } = {}) {
    body.scale.y = 1 + 0.026 * breathe;
    tail.rotation.y = 0.39 * t;
  }
  set();
  return finish({ set });
}
export function makeOchiba(o = {}) {
  const { m, d, finish } = kit(o);
  m.loft(
    0x905127,
    [
      [0.002, 0.426, 0.313],
      [0.077, 0.362, 0.276],
      [0.134, 0.197, 0.157],
      [0.15, 0.076, 0.056],
    ],
    { count: 14 },
  );
  for (let i = 0; i < (d ? 271 : 60); i++) {
    const a = m.rand() * tau,
      r = Math.sqrt(m.rand()),
      x = 0.51 * r * cos(a),
      z = 0.375 * r * sin(a),
      y = 0.009 + 0.153 * Math.sqrt(Math.max(0, 1 - 1.37 * r * r));
    const p = (u, v) => [x + u * cos(i) - v * sin(i), y + 0.37 * Math.abs(v), z + u * sin(i) + v * cos(i)];
    m.face([red, straw, wood, 0xc06724][i % 4], p(-0.047, 0), p(0, -0.024), p(0.05, 0), p(0.006, 0.023));
  }
  return finish();
}
export function makeKumade(o = {}) {
  const { m, d, finish } = kit(o),
    n = d ? 16 : 7;
  shaft(m, straw, -0.27, 1.038, 0.015, 0.014);
  for (let i = 0; i < n; i++) {
    const x = 0.49 * (i / (n - 1) - 0.5);
    m.line(
      pale,
      [
        [0, 0, 0.835],
        [x, 0, 1.299],
        [x, -0.075, 1.34],
      ],
      0.006,
      d ? 4 : 3,
    );
  }
  m.rod(wood, [-0.157, 0, 1.097], [0.157, 0, 1.097], 0.009);
  return finish(held(1.34, 0.46, -0.075));
}

// 座敷の調度。引き出しの表と屏風の絵を −z に向ける。
export function makeTansu(o = {}) {
  const { m, d, finish } = kit(o),
    c = o.seed % 2 ? 0xb67c4a : 0xc8a777;
  m.box(wood, 0, 0.475, 0.017, 0.9, 0.95, 0.386);
  const grips = [];
  for (let i = 0; i < 5; i++) {
    const y = 0.118 + 0.178 * i;
    m.box(c, 0, y, -0.184, 0.844, 0.164, 0.025);
    m.box(ink, 0, y + 0.023, -0.198, 0.068, 0.082, 0.005);
    if (d) {
      shaft(m, gold, -0.205, -0.199, 0.009, 0.009, 0, y + 0.03);
      for (let j = 0; j < 3; j++) m.box(pale, 0.042 * sin(i + j), y - 0.067 + 0.037 * j, -0.197, 0.66 + 0.071 * cos(j), 0.002, 0.001);
    }
    for (let s of sides) {
      const x = s * 0.25;
      if (d) for (let t of sides) m.rod(iron, [x + t * 0.068, y + 0.017, -0.195], [x + t * 0.068, y + 0.017, -0.207], 0.016, 0.012, 4);
      m.line(
        ink,
        [
          [x - 0.068, y + 0.017, -0.2],
          [x - 0.05, y - 0.023, -0.205],
          [x + 0.05, y - 0.023, -0.205],
          [x + 0.068, y + 0.017, -0.2],
        ],
        0.006,
        3,
      );
      grips.push(V(x, y - 0.023, -0.205));
    }
  }
  for (let s of sides)
    for (let t of sides) {
      m.box(ink, s * 0.407, 0.475 + t * 0.455, -0.179, 0.086, 0.038, 0.041);
      if (d) m.box(ink, s * 0.436, 0.475 + t * 0.427, -0.178, 0.028, 0.089, 0.04);
    }
  return finish({ grips });
}
export function makeTsuitate(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(paper, 0, 0.677, 0, 1.06, 0.84, 0.032);
  for (let s of sides) {
    m.box(wood, s * 0.548, 0.572, 0, 0.049, 1.114, 0.061);
    m.box(cord, s * 0.548, 0.032, 0, 0.085, 0.064, 0.423);
    m.box(wood, 0, 0.668 + s * 0.44, 0, 1.185, 0.047, 0.061);
    if (d) for (let t of sides) m.rod(wood, [s * 0.548, 0.05, t * 0.165], [s * 0.548, 0.236, 0], 0.026, 0.024, 4);
  }
  if (d) for (let i = -8; i <= 8; i++) m.box(pale, i * 0.059, 0.672, -0.018, 0.009, 0.831, 0.009);
  m.box(cord, 0, 0.171, 0, 1.054, 0.106, 0.035);
  return finish();
}
// 遠山から手前の岸へ。山の裾を紙の色へぼかし、折り目の両側で高さを揃える。
export function makeByobu({ panels = 4, ...o } = {}) {
  const { m, d, finish } = kit(o),
    n = panels === 2 ? 2 : 4,
    w = 0.478,
    depth = 0.128,
    N = d ? 18 : 5;
  for (let i = 0; i < n; i++) {
    const a = m.positions.length,
      dir = i % 2 ? 1 : -1;
    m.box(0xdec79b, 0, 0.607, 0, 0.535, 1.214, 0.022);
    for (let s of sides) {
      m.box(ink, s * 0.263, 0.607, 0, 0.013, 1.214, 0.031);
      m.box(ink, 0, 0.012 + (s + 1) * 0.595, 0, 0.53, 0.024, 0.031);
    }
    for (let j = 0; j < (d ? 3 : 1); j++) {
      const point = (u, k) => {
        const t = i + u / N,
          h = 0.285 + 0.089 * j + 0.061 * cos(4 * t + j) + 0.12 * Math.max(0, cos(6 * t - j)) ** 2 + 0.018 * sin(t * 43 + j);
        return [(u / N - 0.5) * 0.515, 0.15 + j * 0.027 + k * h, -0.0125 - (2 - j) * 0.001];
      };
      for (let b = 0; b < N; b++) {
        const base = m.vertex(point(b, 0), 0xd6c39c),
          c = [0x545753, 0x8f8e7e, 0xb0a68b][j];
        m.vertex(point(b + 1, 0), 0xd6c39c);
        m.vertex(point(b + 1, 1), c);
        m.vertex(point(b, 1), c);
        m.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    if (d)
      for (let k = 0; k < 6; k++) {
        const x = m.rand() * 0.383 - 0.192,
          y = 0.193 + m.rand() * 0.145,
          h = 0.064 + 0.136 * m.rand();
        m.face(ink, [x - 0.004, y, -0.016], [x + 0.003, y, -0.016], [x + 0.012, y + h, -0.016]);
        for (let j = 0; j < 3; j++) {
          const b = y + h * (0.41 + 0.185 * j),
            r = h * (0.28 - 0.051 * j);
          m.face(0x3f4942, [x - r, b, -0.017], [x + r, b + 0.005, -0.017], [x + 0.011, b + h * 0.24, -0.017]);
        }
      }
    const l = Math.hypot(w, depth * 2);
    m.transform(a, (x, y, z) => [(i + 0.5 - n / 2) * w + (x * w - z * dir * depth * 2) / l, y, (dir * x * depth * 2 + z * w) / l]);
  }
  return finish();
}
export function makeKatanakake(o = {}) {
  const { m, d, finish } = kit(o);
  m.box(ink, 0, 0.027, 0, 0.62, 0.054, 0.226);
  m.box(wood, 0, 0.104, 0, 0.455, 0.096, 0.026);
  for (let s of sides) {
    m.box(ink, s * 0.225, 0.203, 0, 0.036, 0.366, 0.056);
    for (let y of [0.189, 0.333]) {
      m.box(ink, s * 0.225, y, -0.051, 0.038, 0.026, 0.129);
      m.box(ink, s * 0.225, y + 0.023, -0.102, 0.038, 0.061, 0.026);
      if (d) m.box(gold, s * 0.225, y + 0.044, -0.116, 0.029, 0.008, 0.003);
    }
  }
  const grips = [];
  for (let j = 0; j < 2; j++) {
    const y = 0.223 + 0.144 * j,
      x = j ? -0.296 : -0.27,
      l = j ? 0.825 : 0.557;
    const pt = (t) => [x + l * t, y + 0.038 * (t - 0.39) ** 2, -0.067];
    const n = d ? 9 : 4;
    for (let i = 0; i < n; i++) m.rod(j ? ink : 0x502722, pt(i / n), pt((i + 1) / n), 0.019, 0.018, d ? 7 : 3);
    const h = j ? 0.242 : 0.177;
    m.rod(blue, [x - h, y + 0.006, -0.067], pt(0), 0.017, 0.016, d ? 8 : 4);
    m.rod(gold, [x - 0.006, y + 0.006, -0.067], pt(0), 0.041, 0.041, d ? 10 : 4);
    if (d)
      for (let i = 1; i < 8; i++)
        m.rod(0x968465, [x - (h * i) / 8, y + 0.006, -0.067], [x - (h * i) / 8 + 0.007, y + 0.006, -0.067], 0.0175, 0.0175, 5);
    grips.push(V(-x + h / 2, y + 0.006, -0.067));
  }
  m.transform(0, (x, y, z) => [-x, y, z]);
  return finish({ grips });
}
// 花の向きは床の間の外側に振る。季節に応じて木の枝と草の茎を作り分ける。
export function makeHanaire({ season = 'spring', ...o } = {}) {
  const { m, d, finish } = kit(o);
  const index = [
      ['spring', 'ume', '梅'],
      ['summer', 'shobu', '菖蒲'],
      ['autumn', 'fall', 'kiku', '菊'],
      ['winter', 'suisen', '水仙'],
    ].findIndex((q) => q.includes(season)),
    k = Math.max(0, index);
  m.loft(
    0x485556,
    [
      [0, 0.052, 0.052],
      [0.034, 0.083, 0.083],
      [0.13, 0.092, 0.092],
      [0.195, 0.034, 0.034],
      [0.252, 0.027, 0.027],
      [0.26, 0.039, 0.039],
    ],
    { count: 12 },
  );
  m.rod(ink, [0, 0.26, 0], [0, 0.262, 0], 0.031, 0.031, d ? 12 : 5);
  const c = [0xbf4950, 0x5b499b, 0xf5b935, paper][k];
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.133 + 0.041,
      y = 0.571 - 0.127 * Math.abs(j) + 0.029 * j,
      z = j * 0.066;
    const e = [x, y, z],
      mid = [x * 0.43, 0.352, z * 0.66];
    m.line(k ? green : cord, [[0, 0.254, 0], mid, e], k ? 0.004 : 0.008, d ? 5 : 3);
    if (k)
      for (let s of sides) {
        const r = k === 1 ? 0.31 : k === 3 ? 0.2 : 0.126;
        m.face(
          leaf,
          [0, 0.251, 0],
          [x * 0.54 + s * 0.041, 0.256 + r * 0.65, z - 0.034],
          [x * 0.61 + s * 0.075, 0.26 + r, z],
          [x * 0.5 + s * 0.016, 0.257 + r * 0.54, z - 0.021],
        );
      }
    const count = k === 0 && d ? 4 : 1;
    for (let b = 0; b < count; b++) {
      const a = b * 0.194,
        u = x * (1 - a) + mid[0] * a + (k ? 0 : 0.037 * sin(b * 4 + j)),
        v = y * (1 - a) + mid[1] * a + (k ? 0 : 0.018 * cos(j + b)),
        w = z * (1 - a) + mid[2] * a;
      if (!k) m.rod(cord, [x * (1 - a) + mid[0] * a, y * (1 - a) + mid[1] * a, w], [u, v, w], 0.004, 0.002, 3);
      const petals = [5, 6, d ? 18 : 9, 6][k],
        r = [0.026, 0.061, 0.049, 0.037][k];
      for (let i = 0; i < petals; i++) {
        const t = (i * tau) / petals,
          pt = (l, h) => [u + r * (l * cos(t) - h * sin(t)), v + r * (l * sin(t) + h * cos(t)), w - r * (0.25 * l + 0.22 * sin(i * 4))];
        m.face(c, [u, v, w], pt(0.57, 1.84 / petals), pt(1, 0), pt(0.61, -1.84 / petals));
      }
      if (d) m.rod(k === 3 ? 0xe99619 : gold, [u, v, w], [u, v, w - 0.012], 0.008, 0.011, 5);
    }
  }
  return finish();
}

// 麻の蚊帳。四隅の吊り点は止め、裾に近いほど風を受ける。
export function makeKaya(o = {}) {
  const { group, m, d } = kit(o),
    p = new Parts(d, o.seed),
    n = d ? 16 : 7,
    rows = d ? 5 : 2;
  const ties = [];
  for (let s of sides) {
    for (let t of sides) {
      const x = 1.3 * s,
        z = 1.1 * t;
      ties.push(V(x, 1.7, z));
      m.rod(red, [x, 0, z], [x, 1.7, z], 0.012, 0.012, 4);
      if (d) m.rod(cord, [x, 1.7, z], [x + s * 0.19, 1.919, z + t * 0.14], 0.005, 0.005, 3);
    }
    for (let side of [true, false]) {
      const point = (i, k) => {
        const u = i / n,
          v = k / rows,
          fold = sin(u * Math.PI) * (0.022 * cos(8 * Math.PI * u) - 0.021) * (1 - v);
        const y = 1.7 * v - 0.053 * sin(u * Math.PI) * v;
        return side ? [(u - 0.5) * 2.6, y, s * (1.1 + fold)] : [s * (1.3 + fold), y, (u - 0.5) * 2.2];
      };
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < rows; k++)
          p.face(i % 2 ? 0x92b455 : 0x85a751, point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1));
        for (let edge of [0, rows]) {
          const a = point(i, edge),
            b = point(i + 1, edge),
            hem = (q) => [q[0], q[1] + (edge ? -0.022 : 0.033), q[2]];
          m.face(red, a, b, hem(b), hem(a));
        }
        const a = point(i, rows),
          b = point(i + 1, rows);
        p.face(green, a, b, [0, 1.582, 0]);
      }
    }
  }
  const mesh = p.add(group, { transparent: true, opacity: 0.325, depthWrite: false });
  mesh.castShadow = false;
  const edge = m.add(group),
    parts = [mesh, edge].map((g) => {
      const a = g.geometry.attributes.position;
      return { a, base: a.array.slice() };
    });
  const top = node(group, 0, 1.7);
  top.add(mesh, edge);
  mesh.position.y = edge.position.y = -1.7;
  wind(group, top);
  function set({ wind: w = 0 } = {}) {
    for (const { a, base } of parts) {
      for (let i = 0; i < a.count; i++) {
        const x = base[i * 3],
          y = base[i * 3 + 1],
          z = base[i * 3 + 2],
          k = w * clamp(1 - y / 1.58);
        a.setXYZ(i, x + 0.072 * k, y + 0.035 * Math.abs(k) * (1 + sin(3 * x + z)), z + 0.124 * k * (0.78 + 0.22 * cos(x * 5 + z * 2 + w)));
      }
      a.needsUpdate = true;
    }
  }
  return { group, ties, set };
}
// 香炉と素焼きの蚊遣り鉢。煙の立ち始めだけを返す。
function censer(o, summer) {
  const { m, d, finish } = kit(o),
    r = summer ? 0.145 : 0.081,
    h = summer ? 0.126 : 0.103,
    c = summer ? 0x9e5034 : 0x465550;
  m.loft(
    c,
    [
      [0.021, r * 0.64, r * 0.64],
      [h * 0.49, r, r],
      [h * 0.86, r * 0.88, r * 0.88],
      [h, r * 0.94, r * 0.94],
    ],
    { count: 16 },
  );
  for (let i = 0; i < 3; i++) {
    const x = r * 0.54 * sin((i * tau) / 3),
      z = r * 0.54 * cos((i * tau) / 3);
    m.rod(c, [x, 0, z], [x, 0.037, z], 0.012, 0.018, d ? 6 : 3);
  }
  m.rod(0x93887b, [0, h, 0], [0, h + 0.002, 0], r * 0.819, r * 0.819, d ? 16 : 6);
  if (summer) {
    for (let i = 0; i < (d ? 17 : 5); i++) {
      const a = i * 2.4,
        x = 0.083 * cos(a),
        z = 0.083 * sin(a);
      m.rod(i % 3 ? cord : ink, [x, h + 0.004, z], [-x * 0.7, h + 0.024, -z * 0.4], 0.007, 0.004, 3);
    }
    if (d) for (let i = -1; i <= 1; i++) m.rod(red, [0.019 * i, h + 0.014, 0.023], [0.013 * i, h + 0.029, 0], 0.008, 0.003, 4);
  } else {
    m.rod(green, [0, h, 0], [0.009, 0.325, 0], 0.0026, 0.0026, d ? 6 : 3);
    m.rod(red, [0.009, 0.325, 0], [0.009, 0.329, 0], 0.003);
    if (d)
      for (let s of sides)
        m.line(
          gold,
          [
            [s * 0.066, 0.055, 0],
            [s * 0.106, 0.066, 0],
            [s * 0.1, 0.11, 0],
            [s * 0.066, 0.092, 0],
          ],
          0.006,
          4,
        );
  }
  const smoke = summer ? V(0, h + 0.031, 0) : V(0.009, 0.329, 0);
  return finish({ smoke, tip: smoke });
}
export function makeSenko(o = {}) {
  return censer(o, false);
}
export function makeKayari(o = {}) {
  return censer(o, true);
}
export function makeHiyoke(o = {}) {
  const { m, d, finish } = kit(o),
    n = d ? 112 : 28;
  for (let i = 0; i < n; i++) {
    const x = -1.2 + (2.4 * i) / n,
      z = m.rand() * 0.01,
      w = 2.4 / n;
    const pt = (u, k, v) => [x + u * w, 2.25 * k, 0.74 * (k - 0.5) + z + v];
    const c = [straw, 0xb99960, 0xc4ab70, pale][i % 4];
    m.face(c, pt(0, 0, 0), pt(0.45, 0, -0.007), pt(0.45, 1, -0.007), pt(0, 1, 0));
    m.face(c, pt(0.45, 0, -0.007), pt(0.98, 0, 0), pt(0.98, 1, 0), pt(0.45, 1, -0.007));
  }
  for (let j = 0; j < 7; j++) {
    const t = 0.025 + 0.158 * j;
    for (let s of sides)
      m.rod(
        j === 0 || j === 6 ? wood : cord,
        [-1.2, 2.25 * t, 0.74 * (t - 0.5) + s * 0.012],
        [1.2, 2.25 * t, 0.74 * (t - 0.5) + s * 0.012],
        j === 0 || j === 6 ? 0.014 : 0.005,
        j === 0 || j === 6 ? 0.014 : 0.005,
        d ? 5 : 3,
      );
  }
  return finish();
}

// 縁側と庭。沓脱石の上に、爪先を庭へ向けて履物をそろえる。
const stone = 0x78746c;
export function makeKutsunugi({ pairs = 2, ...o } = {}) {
  const { m, d, finish } = kit(o);
  pairs = Math.min(3, Math.max(0, Math.floor(pairs)));
  m.loft(
    stone,
    [
      [0, 0.598, 0.297],
      [0.134, 0.605, 0.305],
      [0.198, 0.569, 0.266],
      [0.217, 0.478, 0.237],
    ],
    { count: 16 },
  );
  const feet = [];
  for (let i = 0; i < pairs; i++)
    for (let s of sides) {
      const x = (i - (pairs - 1) / 2) * 0.29 + s * 0.059,
        z = 0.018 * sin(i * 2 + s),
        geta = i === 1,
        y = geta ? 0.279 : 0.236;
      if (!d) m.box(geta ? pale : straw, x, (y + 0.217) / 2, z, 0.091, y - 0.217, 0.226);
      else if (geta) {
        for (let t of sides) m.box(wood, x, 0.243, z + t * 0.065, 0.088, 0.052, 0.021);
        m.box(pale, x, 0.277, z, 0.096, 0.022, 0.235);
      } else {
        m.loft(
          straw,
          [
            [0.216, 0.045, 0.11, x, z],
            [0.23, 0.051, 0.116, x, z],
            [0.237, 0.046, 0.109, x, z],
          ],
          { count: d ? 10 : 6 },
        );
        if (d)
          for (let j = -4; j <= 4; j++) {
            const w = 0.044 - 0.0008 * j * j,
              v = z + 0.02 * j;
            m.face(pale, [x - w, 0.238, v], [x + w, 0.238, v], [x + w, 0.238, v + 0.003], [x - w, 0.238, v + 0.003]);
          }
      }
      if (!d) m.face(ink, [x - 0.043, y + 0.004, z + 0.027], [x + 0.043, y + 0.004, z + 0.027], [x, y + 0.039, z - 0.066]);
      else
        for (let t of sides)
          m.line(
            i === 2 ? red : ink,
            [
              [x + t * 0.043, y, z + 0.027],
              [x + t * 0.028, y + 0.039, z - 0.009],
              [x, y + 0.024, z - 0.066],
              [x, y, z - 0.071],
            ],
            0.006,
            d ? 4 : 3,
          );
      feet.push(V(x, y, z));
    }
  return finish({ feet, top: V(0, 0.217, 0) });
}
export function makeChozubachi(o = {}) {
  const { m, d, finish } = kit(o),
    n = d ? 18 : 8;
  // 鉢の内壁は水面へ絞り込む。石の外周だけを不規則にする。
  const rim = (i, r, y, jag = 0) => {
    const a = (i * tau) / n,
      k = r + jag * cos(5 * a);
    return [cos(a) * k, y, sin(a) * k];
  };
  for (let i = 0; i < n; i++) {
    const profile = [
      [0.239, 0, 0.015],
      [0.305, 0.112, 0.028],
      [0.287, 0.331, 0.021],
      [0.261, 0.368, 0.015],
      [0.196, 0.358, 0],
      [0.171, 0.235, 0],
    ];
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1],
        b = profile[j];
      m.face(j === 4 ? 0x928d83 : stone, rim(i, ...a), rim(i + 1, ...a), rim(i + 1, ...b), rim(i, ...b));
    }
    m.face(0x597676, [0, 0.32, 0], rim(i, 0.192, 0.32), rim(i + 1, 0.192, 0.32));
  }
  for (let i = 0; i < (d ? 9 : 4); i++) {
    const a = i * 2.4,
      r = 0.32 + 0.024 * m.rand(),
      x = r * cos(a),
      z = r * sin(a);
    m.loft(
      i % 2 ? 0x636260 : stone,
      [
        [0, 0.087, 0.068, x, z],
        [0.054, 0.09, 0.072, x, z],
        [0.084 + 0.071 * m.rand(), 0.05, 0.035, x, z],
      ],
      { count: 6 },
    );
  }
  m.rod(straw, [0.115, 0, 0.374], [0.115, 0.788, 0.374], 0.045, 0.04, d ? 9 : 4);
  m.rod(0xa39a4f, [0.115, 0.703, 0.506], [0.115, 0.642, 0.047], 0.034, 0.032, d ? 9 : 4);
  m.rod(ink, [0.115, 0.641, 0.041], [0.115, 0.642, 0.048], 0.023, 0.023, d ? 8 : 4);
  if (d) for (let y of [0.658, 0.68, 0.703]) m.rod(cord, [0.115, y, 0.374], [0.115, y + 0.012, 0.374], 0.049, 0.049, 9);
  for (let t of sides) m.rod(straw, [t * 0.096, 0.381, -0.298], [t * 0.096, 0.381, 0.298], 0.012, 0.012, d ? 6 : 3);
  m.rod(pale, [-0.385, 0.397, -0.174], [0.144, 0.397, 0.016], 0.011, 0.008, d ? 7 : 3);
  tub(m, 0.158, 0.395, 0.019, 0.071, 0.072);
  return finish({ grips: { right: V(-0.268, 0.397, -0.132) }, water: V(0, 0.32, 0), spout: V(0.115, 0.642, 0.04) });
}
export function makeHakowana(o = {}) {
  const { group, m, d, finish } = kit(o),
    gate = node(group, 0, 0, 0),
    p = new Parts(d, o.seed);
  m.box(wood, 0, 0.033, 0, 1.05, 0.066, 1.7);
  for (let s of sides) {
    const x = s * 0.49;
    for (let t of sides) m.box(wood, x, 0.55, t * 0.807, 0.07, 1, 0.086);
    m.box(wood, x, 0.987, 0, 0.069, 0.074, 1.66);
    const n = d ? 12 : 6;
    for (let j = 1; j < n; j++) {
      const z = (j / n - 0.5) * 1.57;
      if (d) m.box(pale, x, 0.506, z, 0.041, 0.911, 0.046);
      else m.face(pale, [x, 0.05, z - 0.032], [x, 0.05, z + 0.032], [x, 0.96, z + 0.032], [x, 0.96, z - 0.032]);
    }
    if (d) m.box(cord, x, 0.463, 0, 0.061, 0.042, 1.54);
    for (let z of [-0.72, 0.728]) {
      m.box(wood, 0, 1.011, z, 0.951, 0.078, 0.053);
      if (d) m.rod(cord, [x - 0.032, 0.999, z], [x + 0.032, 0.999, z], 0.051, 0.051, 4);
    }
    // 前戸の溝。
    m.box(cord, s * 0.448, 0.538, -0.757, 0.041, 0.94, 0.043);
    if (d) m.box(pale, s * 0.446, 0.538, -0.832, 0.032, 0.94, 0.029);
  }
  if (!d) p.box(wood, 0, 0.507, -0.795, 0.88, 0.897, 0.038);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.098;
    if (d) {
      m.box(pale, x, 0.504, 0.81, 0.047, 0.914, 0.051);
      m.box(pale, x, 0.962, 0, 0.048, 0.029, 1.391);
    }
    if (d) p.box(wood, x, 0.507, -0.795, 0.097, 0.897, 0.038);
    else if (i % 2 === 0) {
      m.face(pale, [x - 0.025, 0.046, 0.81], [x + 0.025, 0.046, 0.81], [x + 0.025, 0.96, 0.81], [x - 0.025, 0.96, 0.81]);
      m.face(pale, [x - 0.025, 0.96, -0.69], [x + 0.025, 0.96, -0.69], [x + 0.025, 0.96, 0.69], [x - 0.025, 0.96, 0.69]);
    }
  }
  for (let y of [0.134, 0.868]) p.box(cord, 0, y, -0.828, 0.89, 0.064, 0.043);
  if (d)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.099;
      m.face(pale, [x - 0.047, 0.069, -0.739], [x + 0.047, 0.069, -0.739], [x + 0.047, 0.069, 0.739], [x - 0.047, 0.069, 0.739]);
    }
  p.add(gate);
  const pole = node(group, 0, 1.106, 0),
    q = new Parts(d, o.seed);
  shaft(q, wood, -1.61, 1.61, 0.031);
  for (let s of sides) {
    if (d) q.rod(wood, [-0.121, -0.047, s * 0.728], [0.121, -0.047, s * 0.728], 0.031, 0.031, 4);
    if (d) for (let t of sides) q.rod(cord, [t * 0.049, -0.079, s * 0.728], [t * 0.018, 0.035, s * 0.728], 0.009, 0.009, 4);
    if (d) q.rod(cord, [-0.025, 0.035, s * 0.728], [0.025, 0.035, s * 0.728], 0.009, 0.009, 4);
  }
  q.add(pole);
  const grip = V(),
    carriers = sides.map((s) => V(0, 1.106, s * 1.373));
  function set({ open = 0, carry = false } = {}) {
    gate.position.y = clamp(open) * 0.878;
    pole.visible = carry;
    grip.set(0, 0.87 + gate.position.y, -0.827);
  }
  set();
  return finish({ gate, pole, carriers, grips: { gate: grip, front: carriers[1], rear: carriers[0] }, set });
}
// 天秤棒は右手が原点。肩は少し後ろ、前後の桶は吊り元で振る。
export function makeNinaioke({ kind = 'water', ...o } = {}) {
  const { m, d, group, finish } = kit(o),
    shoulder = V(0, 0, -0.327),
    buckets = [],
    levels = [],
    hooks = [];
  shaft(m, 0xa77842, -1.207, 0.553, 0.024, 0.022);
  for (let s of sides) {
    const z = shoulder.z + s * 0.775,
      g = node(group, 0, 0, z),
      p = new Parts(d, o.seed),
      level = node(g, 0, -0.764, 0),
      q = new Parts(d, o.seed);
    hooks.push(g.position.clone());
    for (let t of sides) {
      shaft(m, cord, z + 0.033 * t - 0.012, z + 0.033 * t + 0.012, 0.03);
      p.rod(straw, [0, 0, 0], [t * 0.18, -0.569, 0], 0.009, 0.009, d ? 5 : 3);
      p.box(wood, t * 0.176, -0.611, 0, 0.02, 0.136, 0.042);
    }
    tub(p, 0, -0.94, 0, 0.184, 0.326);
    q.rod(kind === 'koe' ? 0x645231 : 0x668a91, [0, -0.003, 0], [0, 0, 0], 0.155, 0.155, d ? 16 : 6);
    p.add(g);
    q.add(level);
    levels.push(level);
    buckets.push(g);
  }
  function set({ swing = 0, water = 1 } = {}) {
    buckets.forEach((g, i) => {
      g.rotation.x = swing * (i ? 0.27 : 0.24);
      const a = levels[i];
      a.visible = water > 0;
      a.position.y = -0.766 + 0.119 * clamp(water);
      a.rotation.x = -g.rotation.x * 0.75;
      a.scale.x = a.scale.z = 0.95 + 0.072 * clamp(water);
    });
  }
  set();
  return finish({ set, buckets, hooks, shoulder, ...held(0.553) });
}
export function makeKuwa(o = {}) {
  const { m, d, finish } = kit(o);
  shaft(m, wood, -0.165, 1.085, 0.018, 0.021);
  m.rod(cord, [0, 0.037, 1.024], [0, -0.052, 1.04], 0.032, 0.035, d ? 8 : 4);
  m.loft(
    wood,
    [
      [-0.211, 0.094, 0.021, 0, 1.097],
      [-0.072, 0.086, 0.026, 0, 1.043],
      [0.022, 0.058, 0.024, 0, 1.015],
    ],
    { count: 8 },
  );
  m.loft(
    iron,
    [
      [-0.285, 0.101, 0.004, 0, 1.129],
      [-0.25, 0.102, 0.014, 0, 1.116],
      [-0.187, 0.097, 0.024, 0, 1.089],
    ],
    { count: 8 },
  );
  if (d) {
    m.box(0xa8a19a, 0, -0.285, 1.129, 0.195, 0.006, 0.007);
    for (let z of [0.907, 0.924, 0.941]) shaft(m, cord, z, z + 0.012, 0.022);
  }
  return finish(held(1.129, 0.467, -0.285));
}
