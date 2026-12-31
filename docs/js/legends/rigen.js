// 藩医の長澤理玄の 2 つの景（tobu.js「空を飛ぼうとした医者」・shuto.js「長澤理玄の種痘」）で使う、姿と道具（three.js）。
//
// もとにした記録は docs/research/yukari.md の 3 節: 総髪に鉢巻・羽織袴の像（『引痘弁疑』の口絵）、いつも差していた朱鞘の長刀、
// 雀の目方と羽の割合でこしらえた羽翼。形と寸法は見立て（竹の骨に、雀と同じ並びの羽を付けた、片方 2.3 m の翼）。
//
// 体の局所: 足もとが原点・前が +z・上が +y・左手が +x（右手が −x）。長さは m（身長の係数 1 の人）。
import * as THREE from 'three';

import { FigureMesh } from '../figure_mesh.js';
import { clamp, face, hash, lerp, sm } from '../legend_core.js';
import { openHand, rigFigure } from '../legend_rig.js';
import { HAIR, hairCap, wearOn } from './kinu.js';

const TAU = Math.PI * 2, sides = [-1, 1];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BAMBOO = 0xc2a564, CORD = 0x6a5234, WHITE = 0xe9e4d8, SHU = 0xb4331f, INK = 0x231d1a;

/** 頂点の色で塗る形を 1 つ作る。build(m) は FigureMesh に足す。 */
export function shape(build, { side = THREE.FrontSide, detail = true } = {}) {
  const m = new FigureMesh(detail);
  build(m);
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side }));
  mesh.castShadow = true;
  return mesh;
}
/** 着物（色・柄の段・帯）。people_roles.js の dressOf と同じ形。 */
export const dress = (cloth, fabric, obi = 0x26282c) => ({ key: `rigen${cloth}/${fabric}/${obi}`, cloth, fabric, tint: null, gain: 1, obi });
/** 四角い箱（x・y・z のまん中と、大きさ）。 */
export function box(m, color, x, y, z, w, h, d) {
  const [a, b, c] = [w / 2, h / 2, d / 2];
  const q = (p) => m.strip(color, [[p[0], p[1]], [p[3], p[2]]]);
  const at = (i, j, k) => [x + i * a, y + j * b, z + k * c];
  q([at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)]);
  q([at(1, -1, -1), at(-1, -1, -1), at(-1, 1, -1), at(1, 1, -1)]);
  q([at(1, -1, 1), at(1, -1, -1), at(1, 1, -1), at(1, 1, 1)]);
  q([at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1)]);
  q([at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1)]);
  q([at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1)]);
}

// ---------------------------------------------------------------- 芝居の部品（2 つの景で使う）
/** 立ち止まっている人の動きの値（legend_core.js の walker と同じ形）。 */
export const still = (x, y, yaw) => ({ x, y, yaw, travel: 0, stride: 0, v: 0, run: false, moving: false });
/** 人 s が、点 p を見る首の向き look（ラジアン。左が正）と、上げ下げ nod。eye = 目の高さ。 */
export function gaze(s, p, eye = 1.45, lim = 1.0) {
  const dx = p[0] - s.x, dy = p[1] - s.y, a = (((face(dx, dy) - s.yaw) % 360) + 540) % 360 - 180;
  return { look: clamp((-a * Math.PI) / 180, -lim, lim), nod: clamp(-Math.atan2((p[2] ?? 1) - eye, Math.hypot(dx, dy)) / 0.29, -1.7, 1.6) };
}
/** 体に当てる手（側・人の局所の点〔身長の係数 1〕・指の先の向き・手のひらの向き）。胸に付いて動く。 */
export const hand = (f, side, p, fingers, palm, w = 1) => openHand(side, p.map((q) => q * f.spec.h), fingers, palm, { w, chest: true });
/** 腹を抱える・口もとを覆う・指をさす・両手を上げる・要らないと手を振る。 */
export const belly = (f, w = 1) => ({ R: hand(f, -1, [-0.045, 0.99, 0.165], [1, -0.1, 0.1], [0, 0, -1], w), L: hand(f, 1, [0.05, 0.93, 0.168], [-1, 0.05, 0.1], [0, 0, -1], w) });
export const mouth = (f, w = 1) => ({ R: hand(f, -1, [-0.028, 1.395, 0.155], [0.55, 0.8, -0.1], [0, 0, -1], w) });
export const pointAt = (f, w = 1, up = 0) => ({ R: hand(f, -1, [-0.2, 1.17 + 0.25 * up, 0.49], [0.1, -0.12 + 0.6 * up, 1], [1, 0, 0], w) });
export const banzai = (f, w = 1) => ({ R: hand(f, -1, [-0.24, 1.5, 0.12], [0, 1, 0], [0, 0, 1], w), L: hand(f, 1, [0.24, 1.5, 0.12], [0, 1, 0], [0, 0, 1], w) });
export const refuse = (f, w = 1, c = 0) => ({ R: hand(f, -1, [-0.12 + 0.06 * c, 1.16, 0.42], [0.05, 1, 0.15], [0, 0, 1], w) });

// ---------------------------------------------------------------- 理玄
/** 総髪: 月代を剃らず、後ろで束ねて、背へ垂らす。 */
export const sohatsu = (f) => hairCap(f, new THREE.MeshLambertMaterial({ vertexColors: true }), (m) => {
  m.oval(HAIR, 0, 1.575, 0.03, 0.082, 0.047, 0.078, 12);
  m.rod(HAIR, [0, 1.575, -0.098], [0, 1.622, -0.122], 0.03, 0.022, 7);
  m.rod(0xd9d2c0, [0, 1.606, -0.113], [0, 1.618, -0.12], 0.026, 0.025, 7);
  m.line(HAIR, [[0, 1.622, -0.122], [0, 1.622, -0.17], [0.006, 1.566, -0.204], [0.01, 1.47, -0.206], [0.006, 1.39, -0.19]], 0.021, 6);
  m.rod(HAIR, [0.006, 1.39, -0.19], [0.002, 1.32, -0.178], 0.018, 0.005, 6);
});
/** 腰の朱鞘の長刀（三尺ほど）。左の腰に、柄を前へ。 */
function nagagatana() {
  return shape((m) => {
    const a = [0.155, 0.965, 0.1], b = [0.262, 0.83, -0.86];
    m.rod(SHU, a, [0.205, 0.905, -0.38], 0.0185, 0.018, 8);
    m.rod(SHU, [0.205, 0.905, -0.38], b, 0.018, 0.0145, 8);
    m.rod(0xc9a24a, [0.259, 0.834, -0.83], [0.264, 0.828, -0.875], 0.0165, 0.013, 8); // 鐺の金具
    m.rod(INK, [0.169, 0.95, 0.0], [0.173, 0.945, -0.035], 0.023, 0.023, 8); // 栗形
    m.line(INK, [[0.18, 0.945, -0.03], [0.205, 0.87, -0.06], [0.2, 0.86, -0.16], [0.214, 0.885, -0.2]], 0.006, 5); // 下緒
    m.rod(0x35302b, [0.1555, 0.964, 0.105], [0.1535, 0.966, 0.121], 0.041, 0.041, 12); // 鍔
    m.rod(0x2b2a2e, [0.153, 0.967, 0.124], [0.123, 1.0, 0.39], 0.0165, 0.0155, 7);
    for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.145; m.rod(0xb9aa86, [lerp(0.153, 0.123, t), lerp(0.967, 1.0, t), lerp(0.124, 0.39, t)], [lerp(0.153, 0.123, t + 0.03), lerp(0.967, 1.0, t + 0.03), lerp(0.124, 0.39, t + 0.03)], 0.0172, 0.0172, 7); }
    m.rod(0xc9a24a, [0.123, 1.0, 0.388], [0.121, 1.002, 0.402], 0.0175, 0.016, 7);
  });
}
/** 長澤理玄。総髪・鉢巻・袴・朱鞘の長刀。返り値は rigFigure に follow（set のあとに呼ばなくてよい。set に組み込んである）。 */
export function makeRigen({ id = 215, seed = 2, detail = true } = {}) {
  const f = rigFigure({ role: 'wakato', id, seed, detail, dress: dress(0x34425a, 1, 0x1b1c20), look: { hair: 'bald', hakama: [0x4d443a], tasuki: true, h: 1.02 } });
  const worn = [wearOn(f, 'head', sohatsu(f)), wearOn(f, 'head', hachimaki(f)), wearOn(f, 'body', nagagatana())];
  const set = f.set;
  f.set = (motion) => { set(motion); for (const w of worn) w.follow?.(); };
  f.sword = worn[2].mount;
  f.group.userData.label = '長澤理玄';
  f.set({});
  return f;
}
/** 白い鉢巻（後ろで結んで、端を垂らす）。 */
export function hachimaki(f, color = WHITE) {
  const rest = f.mesh.geometry.userData.parts.find((q) => q.name === 'head').rest, c = Math.cos(rest), s = Math.sin(rest);
  return shape((m) => {
    m.loft(color, [[1.515, 0.0905, 0.107, 0, -0.002], [1.546, 0.0865, 0.1035, 0, -0.002]], { count: 18 });
    m.oval(color, 0, 1.53, -0.115, 0.022, 0.018, 0.014, 7);
    for (const q of sides) m.line(color, [[0, 1.53, -0.118], [0.03 * q, 1.49, -0.142], [0.045 * q, 1.41, -0.15]], 0.011, 4);
    m.transform(0, (x, y, z) => [x * c + z * s, y, z * c - x * s]);
  });
}

// ---------------------------------------------------------------- 雀の羽をまねた翼
const INNER = 1.02, OUTER = 1.3; // 肩から手首・手首から先（m）
export const WING = { inner: INNER, outer: OUTER, grip: 0.47, root: [0.15, 1.235, -0.075] };
const DARK = 0x4a3220, BROWN = 0x8d6237, RED = 0x7a4426, BUFF = 0xd9bd8e, PALE = 0xece0c6;

/**
 * 羽 1 枚。根もと p・向き a（度。0 = 後ろ、90 = 外）・長さ l・幅 w・高さ y。縁の淡い色の羽の上に、軸のまわりの濃い色を重ねる。
 * 翼の座標: +x が外（翼の先）・+z が前（前縁）・+y が上。
 */
function feather(m, p, a, l, w, y, edge, core, droop = 0.05) {
  const r = (a * Math.PI) / 180, d = [Math.sin(r), -Math.cos(r)], n = [Math.cos(r), Math.sin(r)]; // 羽の向き・幅の向き（x, z）
  const row = (t, h, lift) => {
    const cx = p[0] + d[0] * l * t, cz = p[1] + d[1] * l * t, yy = y + lift - droop * t * t;
    return [[cx - n[0] * h, yy - 0.004, cz - n[1] * h], [cx + n[0] * h, yy - 0.004, cz + n[1] * h]];
  };
  const W = [0.22, 0.44, 0.5, 0.46, 0.26, 0.05], T = [0, 0.18, 0.5, 0.78, 0.94, 1];
  m.strip(edge, T.map((t, i) => row(t, W[i] * w, 0)));
  m.strip(core, T.slice(0, 5).map((t, i) => row(t * 0.95, W[i] * w * 0.62, 0.004)));
  m.strip(0x2a1c12, [0, 0.45, 0.93].map((t) => row(t, 0.006, 0.007)));
}
/** 翼の片方の、骨（bones）と羽（feathers）の並び。seg = 'inner'・'outer'。羽は、付けていく順。 */
function wingPart(seg) {
  const L = seg === 'inner' ? INNER : OUTER;
  const bones = shape((m) => {
    // 前縁の竹（2 本を束ねる）と、羽を受ける細い骨
    m.rod(BAMBOO, [0, 0, 0.012], [L, 0.004, 0.012], 0.0155, seg === 'inner' ? 0.0145 : 0.009, 7);
    m.rod(BAMBOO, [0, -0.02, -0.012], [L * 0.94, -0.012, -0.004], 0.011, 0.008, 6);
    for (let i = 0; i <= Math.round(L / 0.24); i++) { const x = Math.min(L - 0.03, i * 0.24 + 0.02); m.rod(CORD, [x, -0.005, 0.002], [x + 0.022, -0.004, 0.002], 0.024, 0.024, 7); }
    if (seg === 'inner') {
      for (let i = 0; i < 5; i++) { const x = 0.08 + i * 0.22; m.rod(BAMBOO, [x, -0.012, 0], [x + 0.02, -0.03, -0.5], 0.0075, 0.004, 5); }
      m.rod(BAMBOO, [0.06, -0.026, -0.3], [L - 0.02, -0.022, -0.32], 0.006, 0.006, 5);
      m.rod(0x7b6a4c, [WING.grip, -0.045, 0.085], [WING.grip, -0.045, -0.085], 0.0135, 0.0135, 7); // 手で握る横木
      for (const z of [0.06, -0.06]) m.rod(CORD, [WING.grip, -0.045, z], [WING.grip, -0.004, z * 0.5], 0.008, 0.008, 5);
    } else for (let i = 0; i < 5; i++) { const x = 0.06 + i * 0.22, a = (8 + 15 * i) * (Math.PI / 180); m.rod(BAMBOO, [x, -0.012, 0], [x + 0.46 * Math.sin(a), -0.026, -0.46 * Math.cos(a)], 0.0065, 0.0035, 5); }
  });
  const list = [];
  if (seg === 'inner') {
    for (let i = 0; i < 9; i++) list.push((m) => feather(m, [0.03 + i * 0.118, -0.03], 3 + i * 0.9, 0.66 + 0.02 * Math.sin(i), 0.158, 0.004, BUFF, i % 2 ? DARK : 0x553a25)); // 次列風切
    for (let i = 0; i < 8; i++) list.push((m) => feather(m, [0.05 + i * 0.128, -0.02], 4, 0.4, 0.155, 0.018, BUFF, RED)); // 大雨覆
    for (let i = 0; i < 8; i++) list.push((m) => feather(m, [0.04 + i * 0.13, 0.0], 5, 0.225, 0.155, 0.03, PALE, DARK)); // 中雨覆（白い帯）
    for (let i = 0; i < 9; i++) list.push((m) => feather(m, [0.03 + i * 0.118, 0.018], 6, 0.13, 0.14, 0.041, BROWN, RED));
  } else {
    for (let i = 0; i < 10; i++) list.push((m) => feather(m, [0.02 + i * 0.104, -0.012 + 0.0025 * i], 9 + i * 7.4, 0.69 + 0.27 * Math.sin((i / 9) * Math.PI * 0.62) - (i > 7 ? 0.09 * (i - 7) : 0), 0.142 - 0.004 * i, 0.004 + 0.001 * i, BUFF, i % 2 ? DARK : 0x553a25, 0.07)); // 初列風切
    for (let i = 0; i < 8; i++) list.push((m) => feather(m, [0.03 + i * 0.118, 0], 10 + i * 6.5, 0.36, 0.14, 0.02, BUFF, RED));
    for (let i = 0; i < 8; i++) list.push((m) => feather(m, [0.02 + i * 0.125, 0.012], 12 + i * 5.5, 0.19, 0.13, 0.032, PALE, BROWN));
  }
  const ends = [];
  const feathers = shape((m) => { for (const f of list) { f(m); ends.push(m.indices.length); } }, { side: THREE.DoubleSide });
  return { bones, feathers, ends, n: list.length };
}
let PARTS = null;
/**
 * 翼の片方（side = 1 左・−1 右）。原点は肩の付け根。inner の先に outer が付く。
 * set({ d 骨の向き（単位ベクトル）, tw 前縁の上げ下げ（ラジアン）, fold たたみ（0〜1）, droop 先の垂れ（ラジアン）, grow 羽の付いた割合（0〜1）, bend 先の折れ（0〜1。落ちて折れた骨） })
 */
export function makeTsubasa(side = 1) {
  PARTS ||= { inner: wingPart('inner'), outer: wingPart('outer') };
  const group = new THREE.Group(), tip = new THREE.Group(), flat = new THREE.Group(), all = [];
  for (const [seg, parent] of [['inner', flat], ['outer', tip]]) {
    const P = PARTS[seg], bones = new THREE.Mesh(P.bones.geometry, P.bones.material), geo = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(P.feathers.geometry.attributes)) geo.setAttribute(name, a);
    geo.setIndex(P.feathers.geometry.index);
    geo.boundingSphere = new THREE.Sphere(V(0.5, 0, -0.3), 1.6);
    const feathers = new THREE.Mesh(geo, P.feathers.material);
    bones.castShadow = feathers.castShadow = true;
    parent.add(bones, feathers);
    all.push({ P, feathers });
  }
  tip.position.set(INNER, 0, 0);
  flat.add(tip);
  flat.scale.x = side;
  group.add(flat);
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new THREE.Matrix4();
  return {
    group,
    /** 肩から s m の所の、翼の座標 → group の親の座標。手の行き先に使う。 */
    point: (x, y = 0, z = 0) => V(side * x, y, z).applyMatrix4(group.matrix),
    set({ d, tw = 0, fold = 0, droop = 0, grow = 1, bend = 0 }) {
      if (d) {
        const dir = V(...d).normalize();
        Z.set(0, Math.sin(tw), Math.cos(tw));
        Z.addScaledVector(dir, -Z.dot(dir)).normalize();
        X.copy(dir).multiplyScalar(side);
        Y.crossVectors(Z, X);
        group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      }
      tip.rotation.set(0, 2.62 * fold, droop - 1.25 * bend, 'YXZ');
      const total = all[0].P.n + all[1].P.n, done = grow * total;
      // 付ける順: 翼の先の風切 → 内の風切 → 覆いの羽
      let k = Math.min(all[1].P.n, Math.round(done));
      all[1].feathers.geometry.setDrawRange(0, k ? all[1].P.ends[k - 1] : 0);
      k = Math.max(0, Math.round(done) - all[1].P.n);
      all[0].feathers.geometry.setDrawRange(0, k ? all[0].P.ends[Math.min(k, all[0].P.n) - 1] : 0);
      group.updateMatrix();
    },
  };
}
/** 腰に付ける尾羽（7 枚の扇）。原点は腰の後ろ。 */
export function makeO() {
  return shape((m) => {
    for (let i = -3; i <= 3; i++) feather(m, [0.018 * i, 0], i * 8, 0.56 - 0.015 * Math.abs(i), 0.125, 0.004 * (3 - Math.abs(i)), BUFF, i % 2 ? DARK : 0x553a25, 0.04);
    for (let i = -2; i <= 2; i++) feather(m, [0.02 * i, 0.03], i * 7, 0.24, 0.12, 0.025, BROWN, RED, 0.02);
    m.rod(CORD, [-0.075, 0.012, 0.012], [0.075, 0.012, 0.012], 0.016, 0.016, 6);
  }, { side: THREE.DoubleSide });
}
/** 落ちて散った羽 1 枚（長さ 0.24 m ほど）。 */
export const makeHane = (i = 0) => shape((m) => feather(m, [0, 0.12], 0, 0.24, 0.075, 0, BUFF, [DARK, RED, 0x553a25][i % 3], 0.03), { side: THREE.DoubleSide });

/**
 * 翼を着る。返り値 { L, R, o, wear(m) }。wear は f.set の代わりに呼ぶ: m は f.set の値に、
 *   wings: { flap 上げ下げ（ラジアン。0 = 水平）, sweep 後ろへ引く（ラジアン）, tw, fold, droop, bend, tilt 左右の傾き }・hold 握る割合（0〜1）を足した物。
 */
export function wearTsubasa(f) {
  const k = f.spec.h, L = makeTsubasa(1), R = makeTsubasa(-1), o = makeO(), mount = new THREE.Group();
  const belt = shape((m) => { // 胸の前で十字に締める縄と、背の板
    for (const s of sides) m.line(CORD, [[0.15 * s, 1.27, -0.09], [0.135 * s, 1.31, 0.03], [0, 1.12, 0.135], [-0.13 * s, 0.99, 0.09], [-0.12 * s, 1.0, -0.09]], 0.0095, 5);
    box(m, 0x9a7a48, 0, 1.2, -0.112, 0.33, 0.16, 0.022);
  });
  o.position.set(0, 1.0, -0.13);
  mount.add(L.group, R.group, o, belt);
  const w = wearOn(f, 'body', mount);
  const set = f.set;
  for (const [W, s] of [[L, 1], [R, -1]]) W.group.position.set(s * WING.root[0], WING.root[1], WING.root[2]);
  const inv = new THREE.Matrix4(), p = V(0, 0, 0);
  return {
    L, R, o, mount: w.mount,
    wear(m) {
      const q = m.wings || {}, { flap = 0, sweep = 0.12, tw = 0.05, fold = 0, droop = 0, bend = 0, tilt = 0 } = q;
      for (const [W, s] of [[L, 1], [R, -1]]) {
        const e = flap + s * tilt, sw = lerp(sweep, 1.35, sm(fold)); // たたむと、骨が背のほうへ寄る
        W.set({ d: [s * Math.cos(e) * Math.cos(sw), Math.sin(e) - 0.42 * fold, -Math.cos(e) * Math.sin(sw)], tw: tw + 0.35 * fold, fold, droop: droop * (1 - fold), bend: s > 0 ? bend : 0.35 * bend });
      }
      o.rotation.set(-0.5 + 0.35 * fold - 0.5 * flap * (1 - fold), 0, 0);
      // 手: 翼の横木を握る。体の動き（かがむ・反る）は、いちど姿勢を付けてから、背に付いた翼の所を読む
      const hold = m.hold ?? 1;
      if (hold > 0.01) {
        set({ ...m, hands: m.hands });
        w.follow?.();
        inv.copy(w.mount.matrix); // 背に付けた物の、いまの置き方（armorMount が、体の動きに合わせて書く）
        const hands = { ...(m.hands || {}) };
        for (const [W, key] of [[L, 'L'], [R, 'R']]) {
          p.copy(W.point(WING.grip, -0.045, 0)).multiplyScalar(k).applyMatrix4(inv);
          const ax = V(0, 0, 1).applyQuaternion(W.group.quaternion).transformDirection(inv);
          hands[key] = { p: p.clone(), axis: ax, hold: 'fist', w: hold };
        }
        f.set({ ...m, hands });
      } else f.set(m);
      w.follow?.();
    },
  };
}

// ---------------------------------------------------------------- 雀
export { makeSuzume } from './suzume.js';

// ---------------------------------------------------------------- はかり・筆記・道具
/** 薬の小さな竿秤。皿に雀をのせる。group の原点は、下げ緒（指でつまむ所）。tilt = 竿の傾き。 */
export function makeHakari() {
  const group = new THREE.Group(), beam = new THREE.Group();
  beam.add(shape((m) => {
    m.rod(0xd8c79a, [-0.075, 0, 0], [0.24, 0, 0], 0.0042, 0.003, 6);
    m.rod(0xc9a24a, [-0.078, 0, 0], [-0.07, 0, 0], 0.0062, 0.0062, 6);
    m.line(CORD, [[0.15, 0, 0], [0.15, -0.055, 0]], 0.0018, 4);
    m.oval(0xc9a24a, 0.15, -0.072, 0, 0.012, 0.018, 0.012, 8); // おもり
  }));
  const pan = new THREE.Group();
  pan.add(shape((m) => {
    m.loft(0xc9a24a, [[-0.165, 0.02, 0.02], [-0.16, 0.045, 0.045], [-0.149, 0.056, 0.056]], { count: 14 });
    m.loft(0xe0bd66, [[-0.151, 0.052, 0.052], [-0.158, 0.02, 0.02]], { count: 14 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.rod(CORD, [0.052 * Math.cos(a), -0.149, 0.052 * Math.sin(a)], [0, 0, 0], 0.0014, 0.0014, 4); }
  }, { side: THREE.DoubleSide }));
  pan.position.set(-0.072, 0, 0);
  beam.add(pan);
  beam.position.y = -0.06;
  group.add(beam, shape((m) => m.line(CORD, [[0, 0, 0], [0, -0.06, 0]], 0.002, 4)));
  return { group, pan, set(tilt = 0) { beam.rotation.z = tilt; pan.rotation.z = -tilt; } };
}
/** 物差し（1 尺 2 寸）。原点はまん中・+y が長さ。 */
export const makeMonosashi = () => shape((m) => {
  box(m, 0xcfb274, 0, 0, 0, 0.022, 0.36, 0.004);
  for (let i = -5; i <= 5; i++) box(m, INK, 0.004, i * 0.03, 0.0026, i % 5 ? 0.008 : 0.014, 0.0018, 0.0008);
});
/** 書き付け（半紙の束）と、翼の下絵。原点は紙のまん中・+y が上（面は +y）。 */
export const makeKakitsuke = () => shape((m) => {
  box(m, 0xf0ead9, 0, 0.004, 0, 0.27, 0.008, 0.36);
  const ink = (pts, r = 0.0014) => m.line(INK, pts.map(([x, z]) => [x, 0.0092, z]), r, 4);
  ink([[-0.1, 0.05], [-0.05, 0.085], [0.02, 0.09], [0.09, 0.05]]); // 翼の前縁
  for (let i = 0; i < 8; i++) { const x = -0.09 + i * 0.024; ink([[x, 0.052 + 0.03 * Math.sin((i / 7) * Math.PI)], [x + 0.012 * (i - 2), -0.03 - 0.03 * Math.sin((i / 7) * Math.PI)]]); }
  for (let i = 0; i < 5; i++) ink([[0.105 - i * 0.022, -0.075], [0.105 - i * 0.022, -0.15 + 0.012 * (i % 3)]], 0.0022);
});
/** 羽の入った籠。 */
export const makeHaneKago = () => shape((m) => {
  m.loft(0xb08a4a, [[0, 0.13, 0.13], [0.09, 0.17, 0.17], [0.2, 0.19, 0.19]], { count: 14 });
  m.loft(0x8a6a38, [[0.195, 0.198, 0.198], [0.215, 0.198, 0.198]], { count: 14 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.03 + 0.12 * hash(i); feather(m, [r * Math.cos(a), r * Math.sin(a)], (a * 180) / Math.PI, 0.2, 0.06, 0.2 + 0.045 * hash(i + 9), BUFF, [DARK, RED, BROWN][i % 3], -0.06); }
}, { side: THREE.DoubleSide });
/** 木びき台（低い馬）。翼をのせる。高さ h・幅 0.5 m（x）。 */
export const makeUma = (h = 0.62) => shape((m) => {
  m.rod(0x9a7a4a, [-0.27, h, 0], [0.27, h, 0], 0.034, 0.034, 7);
  for (const s of sides) for (const q of sides) m.rod(0x8a6a40, [0.2 * s, h - 0.02, 0], [0.24 * s, 0, 0.2 * q], 0.021, 0.021, 6);
});
/** 風車（かざぐるま）。持つ所が原点・+y が先。wheel を回す。 */
export function makeKazaguruma(c1 = 0xc23a2f, c2 = 0xe9e4d8) {
  const group = new THREE.Group();
  group.add(shape((m) => m.rod(BAMBOO, [0, -0.09, 0], [0, 0.3, 0], 0.005, 0.004, 6)));
  const wheel = shape((m) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, b = a + 0.62, p = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z];
      m.strip(i % 2 ? c1 : c2, [[p(0.012, a, 0), p(0.012, a + 1, 0)], [p(0.075, a, 0.004), p(0.05, b, 0.022)], [p(0.1, a + 0.16, 0.012), p(0.082, b, 0.03)]]);
    }
    m.oval(0xc9a24a, 0, 0, 0.006, 0.01, 0.01, 0.01, 7);
  }, { side: THREE.DoubleSide });
  wheel.position.set(0, 0.3, 0.02);
  group.add(wheel);
  return { group, wheel };
}

// ---------------------------------------------------------------- 後の世の飛行機（明治の終わりごろの、複葉の型の影絵）
/** 翼の幅 10.5 m の複葉機。前が +z。羽布は生成り、骨組みは細い線。 */
export function makeHikoki() {
  const group = new THREE.Group(), cloth = 0xcfc3a4, wood = 0x4c3c2a;
  const body = shape((m) => {
    for (const y of [0, 1.55]) m.strip(cloth, [-5.25, -2.6, 0, 2.6, 5.25].map((x) => [[x, y + 0.05 * Math.cos(x / 3.4), 0.95], [x, y - 0.05, -0.95]]));
    for (const x of [-4.7, -3.1, -1.5, 1.5, 3.1, 4.7]) for (const z of [0.85, -0.75]) m.rod(wood, [x, 0, z], [x, 1.58, z], 0.028, 0.028, 5);
    for (const s of sides) { // 前の昇降舵と、尾翼を支える骨
      m.rod(wood, [0.75 * s, 0, 0.9], [0.45 * s, 0.75, 3.6], 0.03, 0.025, 5);
      m.rod(wood, [0.75 * s, 1.5, 0.9], [0.45 * s, 0.78, 3.6], 0.025, 0.025, 5);
      for (const y of [0.05, 1.5]) m.rod(wood, [0.95 * s, y, -0.9], [0.8 * s, lerp(0.45, 1.25, y > 1 ? 1 : 0), -5.6], 0.028, 0.022, 5);
      m.rod(0x2c2622, [0.85 * s, -0.75, 0.9], [0.85 * s, -0.75, -0.9], 0.03, 0.03, 5); // そり
      for (const z of [0.6, -0.6]) m.rod(wood, [0.85 * s, 0, z], [0.85 * s, -0.75, z], 0.026, 0.026, 5);
      for (const q of [-0.25, 0.25]) m.loft(0x2c2622, [[-0.98, 0.02, 0.02], [-0.96, 0.02, 0.2, 0.85 * s + q, 0], [-0.75, 0.02, 0.27, 0.85 * s + q, 0], [-0.54, 0.02, 0.2, 0.85 * s + q, 0], [-0.52, 0.02, 0.02, 0.85 * s + q, 0]], { count: 10 });
    }
    m.strip(cloth, [-1.5, 0, 1.5].map((x) => [[x, 0.78, 3.95], [x, 0.76, 3.25]]));
    for (const y of [0.45, 1.25]) m.strip(cloth, [-1.25, 0, 1.25].map((x) => [[x, y, -5.0], [x, y - 0.03, -6.0]]));
    for (const s of sides) m.strip(cloth, [[[0.85 * s, 0.45, -5.2], [0.85 * s, 0.45, -6.1]], [[0.85 * s, 1.25, -5.2], [0.85 * s, 1.25, -6.1]]]);
    m.oval(0x2b2a2c, 0, 0.35, -0.75, 0.3, 0.3, 0.22, 9); // 発動機
    m.oval(0x37404c, 0, 0.42, 0.62, 0.2, 0.32, 0.18, 9); // 乗る人
    m.oval(0xb48a66, 0, 0.86, 0.64, 0.105, 0.125, 0.115, 8);
    m.oval(0x3a2f26, 0, 0.92, 0.62, 0.112, 0.085, 0.12, 8);
    m.rod(0x37404c, [0, 0.3, 0.7], [0, 0.05, 1.35], 0.1, 0.07, 6);
  }, { side: THREE.DoubleSide });
  const prop = shape((m) => { for (const s of sides) m.strip(0x6a4a2a, [[[0, 0.05, 0], [0, -0.05, 0]], [[0.7 * s, 0.1, 0.03], [0.7 * s, -0.08, -0.03]], [[1.25 * s, 0.05, 0.02], [1.25 * s, -0.04, -0.02]]]); }, { side: THREE.DoubleSide });
  prop.position.set(0, 0.35, -1.05);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 24), new THREE.MeshBasicMaterial({ color: 0x6d6250, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  disc.position.copy(prop.position);
  group.add(body, prop, disc);
  group.userData.ghost = true;
  return { group, prop };
}
