// 応声寺の鐘（『館林の話』101〜105 頁・館林城鐘）。寛文 13 年、城主の徳川綱吉が、城と城下に時を知らせるために鋳させた鐘。
// 1 日を、明け六つと暮れ六つの 2 つの鐘で見せる。
// 舞台は、応声寺の鐘楼。原点 = 鐘の真下、x = 撞木の側（東南東。山門は x 58）、y = 北寄り。本堂は x −28。
// 鐘と撞木は、町の模型では動かないので、c.cut でその所だけ描かず、同じ形の動く物を置く。
//
// 筋（秒）: 0〜8 夜明け前。鐘楼の上で、僧が手を合わせ、撞木の綱を握り、2 度揺らして拍子を取り、撞く ／ 7.2 明け六つの鐘。音の輪が広がり、鳥が飛び立つ ／ 8〜13 境内で、掃く手を止めて見上げる小僧・耳をふさぐ子・拝む爺 ／
//   13〜17.7 音の輪が、門の外の町の屋根を渡り、夜が明けきる ／ 17.7〜23 夕暮れ。爺と子が手をつないで帰る ／ 23.2 暮れ六つの鐘。2 人が足を止めて振り返り、手を合わせる。烏が帰る
import * as THREE from 'three';

import { clamp01, easeIn, hash, hold, lerp, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { add, glowSprite, lam } from '../legend_kit.js';
import { openHand, pray, rigFigure } from '../legend_rig.js';

const DUR = 34, HIT = [7.2, 23.2];
// 鐘楼の寸法（model3d/shapes/shrines.py の bell_tower・_castle_bell と同じ。地面からの m）
const FLOOR = 4.95, TOP = 6.79, MOUTH = TOP - 1.385, STRIKE = MOUTH + 0.26, BEAM = TOP + 0.13, LIP = 0.375;
const LOG = [LIP + 0.03, 1.3075]; // 撞木の、鐘の側の端と、後ろの端（x）
const ROPE = BEAM - STRIKE; // 撞木を吊る綱の長さ
const HOLD = 0.78; // 手の綱が付く所（x）
const RINGER = [1.12, 0.46]; // 撞く僧の立つ所（鐘を向く = 270 度）

/** 撞木の振れ（ラジアン。正で鐘から離れる）。s = 当たる時刻からの秒。 */
function swing(s) {
  if (s < -3.6 || s > 7) return 0;
  if (s < -1.75) { const k = (s + 3.6) / 1.85; return 0.055 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0) + 0.03 * Math.sin(2 * Math.PI * k) * Math.sin(Math.PI * k); }
  if (s < 0) return s < -0.42 ? 0.215 * sm((s + 1.75) / 1.1) : lerp(0.215, -0.024, easeIn((s + 0.42) / 0.42) * 0.55 + 0.45 * ((s + 0.42) / 0.42) ** 2);
  if (s < 1.12) return -0.024 * (1 - clamp01(s / 0.1)) + 0.085 * Math.sin((Math.PI * s) / 1.12);
  return 0.018 * Math.sin((s - 1.12) * 2.8) * Math.exp(-(s - 1.12) * 1.1);
}
const ROOFS = 5.4; // 音の帯の下の端（町の屋根の棟のあたり）
const near = (t) => (t < 17 ? t - HIT[0] : t - HIT[1]);

// ---- 境内の人。朝: 小僧（掃く）・爺と子（参る）／ 夕: 爺と子（帰る）
const EVE = 17.7; // 朝から夕へ、場面が変わる時刻
const jiiIn = walker({ at: [7.2, -9.6], t: 1.0 }, [{ go: [[1.0, -9.0]], speed: 0.95 }, { face: [0, 0] }]);
const koIn = walker({ at: [6.2, -8.7], t: 0.8 }, [{ go: [[3.4, -9.0], [0.0, -8.2]], speed: 1.25, r: 1 }, { face: [0, 0] }]);
const HOME = [[3.2, -6.8], [8.8, -7.0]];
const jiiHome = walker({ at: HOME[0], t: EVE - 0.6 }, [{ go: [HOME[1]], speed: 1.02 }, { until: HIT[1] + 0.35 }, { face: [0, 0] }]);
const at = (s, side) => { const r = (s.yaw * Math.PI) / 180; return [s.x + Math.cos(r) * side, s.y - Math.sin(r) * side]; }; // 右手の側へ side m
const koHome = walker({ at: [HOME[0][0], HOME[0][1] - 0.52], t: EVE - 0.6 }, [{ go: [[HOME[1][0], HOME[1][1] - 0.52]], speed: 1.02 }, { until: HIT[1] + 0.2 }, { face: [0, 0] }]);

function state(t) {
  const s = near(t), eve = t >= EVE, day = rise(t, 13, 17) * (1 - rise(t, EVE - 0.4, EVE));
  const h0 = t - HIT[0], h1 = t - HIT[1];
  return {
    fade: hold(t, 0, 1.0, DUR - 1.6, DUR),
    sky: eve ? { dusk: 0.95, night: 0.42 * rise(t, 25.5, 32.5) } : { night: 0.84 * (1 - rise(t, 5.5, 11.5)), dawn: hold(t, 3.5, 9, 13, 17.4) },
    day, eve,
    swing: swing(s), since: s,
    ringer: {
      pray: hold(t, -1, 0, 1.9, 2.7) + hold(t, HIT[1] + 3.6, HIT[1] + 4.6, 60, 61), bow: hold(t, 0.6, 1.3, 1.6, 2.4) + hold(t, HIT[1] + 4.8, HIT[1] + 5.6, HIT[1] + 6.4, HIT[1] + 7.4),
      grip: hold(t, 2.2, 3.0, HIT[0] + 3.4, HIT[0] + 4.4) + hold(t, EVE - 0.5, EVE, HIT[1] + 2.6, HIT[1] + 3.6),
      lean: s < 0 ? -0.2 * sm((s + 1.75) / 1.1) * (s < -0.42 ? 1 : 1 - sm((s + 0.42) / 0.3)) + 0.16 * sm((s + 0.3) / 0.3) : 0.16 * (1 - sm(s / 1.2)),
      step: hold(s, -1.9, -1.2, 0.6, 1.6),
    },
    kozo: { sweep: t < HIT[0] + 0.2 ? 1 : 0, look: rise(h0, 0.15, 0.7), t },
    jii: { s: eve ? jiiHome(t) : jiiIn(t), look: eve ? rise(h1, 1.0, 1.9) : rise(h0, 0.2, 0.9), pray: eve ? rise(h1, 1.6, 2.6) : hold(h0, 3.0, 4.0, 12, 13), bow: eve ? hold(h1, 3.0, 3.9, 5.2, 6.4) : hold(h0, 4.4, 5.2, 6.0, 7.0) },
    ko: {
      s: eve ? koHome(t) : koIn(t), ears: eve ? 0 : hold(h0, 0.05, 0.28, 3.9, 4.5), point: eve ? 0 : hold(h0, 4.9, 5.4, 6.8, 7.6), pray: eve ? rise(h1, 1.9, 2.7) : 0, bow: eve ? hold(h1, 3.2, 4.0, 5.1, 6.0) : 0,
      crouch: eve ? 0 : hold(h0, 0.05, 0.35, 3.4, 4.4), look: eve ? rise(h1, 0.6, 1.5) : rise(h0, 4.0, 4.8),
    },
    hands: eve ? hold(t, 0, 1, HIT[1] + 0.05, HIT[1] + 0.5) : 0,
    crows: (t - (HIT[1] + 0.5)) / 9.5,
  };
}

const both = (t) => { const s = jiiHome(t); return [s.x, s.y - 0.26, 0.95]; }; // 手をつないだ 2 人
const cam = shots([
  { t: 0, at: [0.5, 0, 5.0], dist: 11, az: 150, el: -5, lens: 1.5 },
  { t: 3.2, at: [0.58, 0.1, 5.62], dist: 4.6, az: 171, el: 5.5, lens: 1.95 },
  { t: 6.4, at: [0.55, 0.1, 5.62], dist: 4.12, az: 173.5, el: 6.2, lens: 2.1 }, // 鐘・撞木・僧が、柱の間に並んで見える所から
  { t: 8.15, at: [0.52, 0.08, 5.6], dist: 4.0, az: 174, el: 6.4, lens: 2.1 },
  { t: 8.2, at: [0, -1.6, 4.5], dist: 15, az: 188, el: -4, lens: 1.35, cut: true },
  { t: 10.0, at: [-0.2, -2.6, 4.1], dist: 17, az: 194, el: -3, lens: 1.35 },
  { t: 10.05, at: [-0.6, -8.8, 0.9], dist: 5.0, az: 356, el: 6, lens: 1.75, cut: true }, // 見上げる人々
  { t: 13.15, at: [-0.7, -8.8, 1.0], dist: 5.0, az: 338, el: 7, lens: 1.65 },
  { t: 13.2, at: [14, -2, 5.2], dist: 32, az: 262, el: 12, lens: 1.25, cut: true }, // 手前に鐘楼、奥に町。昇りながら、音の輪が門の外の屋根を渡るのを見わたす
  { t: EVE - 0.05, at: [30, -1, 5.0], dist: 50, az: 258, el: 15, lens: 1.25 },
  { t: EVE, at: both, dist: 5.4, az: 72, el: 4, lens: 1.8, cut: true },
  { t: HIT[1] - 0.5, at: both, dist: 4.7, az: 88, el: 3, lens: 1.85 },
  { t: HIT[1] + 2.4, at: [4.3, -3.7, 2.6], dist: 11.5, az: 112, el: -5, lens: 1.4 }, // 引くと、鐘楼と、広がる音の輪
  { t: DUR, at: [3.4, -3.0, 3.5], dist: 17, az: 117, el: -4, lens: 1.4 },
]);
function hero(t) {
  if (t < 8.2) return { at: [0.62, 0.15, 5.5] };
  if (t < 10.05) return { at: [0, 0, 5.4] };
  if (t < 13) return { at: [-0.2, -8.6, 1.0] };
  if (t < EVE) return null;
  if (t < HIT[1] + 0.6) { const q = both(t); return { at: [q[0], q[1], 1.1] }; }
  const q = both(t);
  return { at: [q[0], q[1], 1.1], pin: [5.2, -4.2, 2.2], also: [0.5, 0, 5.0] }; // 拝む 2 人と、鐘楼
}

// ---------------------------------------------------------------- 形
/** 館林城鐘（model3d の _castle_bell と同じ断面。原点は、吊る所）。 */
function makeBell(material) {
  const inside = LIP - 0.27 * (10 / 33);
  const prof = [[0, 1.19], [0.15, 1.19], [0.26, 1.14], [0.304, 1.06], [0.318, 0.7], [0.335, 0.31], [0.35, 0.14], [LIP, 0.065], [LIP, 0], [inside, 0], [0.283, 0.14], [0.268, 0.35], [0.249, 1.02], [0.18, 1.1], [0, 1.1]];
  const g = new THREE.Group(), y0 = MOUTH - TOP;
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z + y0)).reverse(), 32), material));
  const band = (z, r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 6, 32).rotateX(Math.PI / 2), material); m.position.y = z + y0; g.add(m); };
  band(0.31, 0.336); band(0.38, 0.332); band(0.86, 0.313); // 袈裟襷の横の帯
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.012), material); m.position.set(Math.cos(a) * 0.326, 0.62 + y0, Math.sin(a) * 0.326); m.rotation.y = Math.PI / 2 - a; g.add(m); }
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16).rotateZ(Math.PI / 2), material); // 撞座
  boss.position.set(LIP - 0.03, 0.26 + y0, 0);
  g.add(boss);
  const post = new THREE.CylinderGeometry(0.0275, 0.0275, 0.17, 8);
  for (const x of [-0.09, 0.09]) { const m = new THREE.Mesh(post, material); m.position.set(x, -0.125, 0); g.add(m); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.055, 0.07), material); bar.position.y = -0.0275; g.add(bar);
  return g;
}
/** 竹ぼうき。柄の下の端が穂先。握る所は 2 つ。 */
function makeBroom() {
  const g = new THREE.Group(), bamboo = lam(0xb59a5a), twig = lam(0x6d5430);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.25, 7).translate(0, 0.78, 0), bamboo);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 9, 1, true).translate(0, 0.25, 0), twig);
  g.add(pole, head);
  const G = (name, y) => ({ name, p: new THREE.Vector3(0, y, 0), axis: new THREE.Vector3(0, 1, 0), hold: 'fist' });
  g.userData.grips = [G('right', 0.86), G('left', 1.22)];
  return g;
}
/** 鳥の群れ（羽ばたく 2 枚の翼）。set(i, 位置, 向き, 羽の角度, 大きさ)。 */
function makeBirds(n, color) {
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, s * 0.26, 0.02, 0.03, 0, 0, -0.1, s * 0.26, 0.02, 0.03, s * 0.5, 0, -0.09, 0, 0, -0.1], 3)); g.computeVertexNormals(); return g; };
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const [L, R] = [1, -1].map((s) => { const m = new THREE.InstancedMesh(wing(s), mat, n); m.frustumCulled = false; m.userData.ghost = true; return m; });
  const O = new THREE.Object3D(), W = new THREE.Object3D(); O.add(W);
  return {
    meshes: [L, R],
    set(i, x, y, z, yaw, flap, k = 1, pitch = 0) {
      O.position.set(x, y, z); O.rotation.set(-pitch, yaw, 0, 'YXZ'); O.scale.setScalar(Math.max(0.0001, k));
      for (const [m, s] of [[L, 1], [R, -1]]) { W.rotation.z = s * flap; O.updateMatrixWorld(true); m.setMatrixAt(i, W.matrixWorld); }
    },
    done() { L.instanceMatrix.needsUpdate = R.instanceMatrix.needsUpdate = true; },
  };
}

/** 音の帯（半径 1・高さ 1 の輪。下が明るく、上へ消える）。 */
let bandGeo = null;
function bandGeometry() {
  if (bandGeo) return bandGeo;
  const n = 160, pos = [], col = [], idx = [], rows = [[0, 0], [0.07, 1], [0.24, 0.3], [1, 0]]; // [高さ, 明るさ]
  for (const [y, a] of rows) for (let i = 0; i <= n; i++) { const th = (i / n) * Math.PI * 2; pos.push(Math.cos(th), y, Math.sin(th)); col.push(a, a, a); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  bandGeo = new THREE.BufferGeometry();
  bandGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bandGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bandGeo.setIndex(idx);
  return bandGeo;
}

function build() {
  const g = new THREE.Group();
  // 鐘と撞木（模型の代わり）
  const bronze = lam(0x525141); bronze.emissive = new THREE.Color(0xffa040); bronze.emissiveIntensity = 0;
  const bell = makeBell(bronze), log = new THREE.Group(), wood = lam(0x705c46), rope = lam(0x8a7650);
  const len = LOG[1] - LOG[0], beam = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, len, 12).rotateZ(Math.PI / 2), wood);
  const iron = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12).rotateZ(Math.PI / 2), lam(0x443f38)); iron.position.x = -len / 2 + 0.05;
  log.add(beam, iron);
  const cords = [0.18, 0.82].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6).translate(0, 0.5, 0), rope));
  const hand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), rope); // 手で握る綱
  const tower = new THREE.Group();
  tower.add(bell, log, ...cords, hand);
  tower.traverse((o) => { o.userData.keep = true; o.userData.touch = true; o.castShadow = !!o.isMesh; });
  g.add(tower);
  const flash = glowSprite(0xffd58a, 1.2, 0);
  g.add(flash);
  // 人
  const mk = (o, label, k = 1) => { const f = rigFigure(o); f.group.userData.label = label; f.group.scale.setScalar(k); g.add(f.group); return f; };
  const ringer = mk({ role: 'bozu', id: 73, seed: 2 }, '撞く僧');
  Object.assign(ringer.group.userData, { air: true, indoor: true });
  ringer.group.traverse((o) => { if (o.isMesh) o.userData.touch = true; });
  const kozo = mk({ role: 'bozu', id: 31, seed: 1 }, '小僧', 0.8);
  const jii = mk({ role: 'chonin', id: 12, seed: 0 }, '爺'), ko = mk({ role: 'kodomo', id: 7, seed: 4 }, '子');
  const broom = makeBroom(); kozo.group.add(broom);
  // 音の輪（鐘の高さに広がる）
  const ringGeo = new THREE.RingGeometry(0.975, 1, 96).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(ringGeo, add(0xfff0cc, 0.5)); m.userData.ghost = true; g.add(m); return m; });
  const flock = makeBirds(34, 0x2a2622), crows = makeBirds(11, 0x15120f);
  g.add(...flock.meshes, ...crows.meshes);
  // 町へ渡る音: 遠くの輪は、平らな板だと線にもならないので、屋根の上を渡る低い光の帯にする
  const bands = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(bandGeometry(), add(0xffe9b8, 0)); m.material.vertexColors = true; m.material.side = THREE.DoubleSide; m.userData.ghost = true; m.frustumCulled = false;
    m.onBeforeRender = (r, s, cam) => { m.material.opacity = m.userData.glow * lerp(0.13, 0.52, sm((cam.position.y - m.position.y - 1) / 5)); }; // 低い所からは、地平に重なって見えるので薄く
    g.add(m); return m;
  });
  const lampGlow = glowSprite(0xffb050, 0.9, 0);
  g.add(lampGlow);

  const v = new THREE.Vector3(), w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const span = (m, a, b) => { m.position.copy(a); w.copy(b).sub(a); m.scale.set(1, w.length(), 1); m.quaternion.setFromUnitVectors(UP, w.normalize()); };
  /** 鐘楼の座標（右 x・前 y・高さ z）を、tower の子の座標に。tower は、+x を舞台の右へ向けて置く。 */
  const P = (x, y, z) => new THREE.Vector3(x, z, -y);
  return {
    group: g,
    look: (name) => (name === 'hand' ? ringer.R.getWorldPosition(new THREE.Vector3()) : null),
    update(st, c) {
      const t = c.t;
      c.cut(0.47, 0, (MOUTH + TOP) / 2 + 0.02, [0.9, 0.4, 0.73]);
      c.put(tower, 0, 0, 0, 180); // 向き 180 = 物の +x が、舞台の右
      const th = st.swing, dx = ROPE * Math.sin(th), dz = ROPE * (1 - Math.cos(th)), s = st.since;
      const hum = s > 0 ? Math.exp(-s * 0.55) : 0;
      bell.position.copy(P(0, 0, TOP));
      bell.rotation.set(0.004 * hum * Math.sin(s * 46), 0, 0.016 * Math.sin(s * 2.7) * hum + 0.003 * hum * Math.sin(s * 61));
      bronze.emissiveIntensity = 0.13 * (s > 0 ? Math.exp(-s * 1.5) : 0);
      log.position.copy(P((LOG[0] + LOG[1]) / 2 + dx, 0, STRIKE + dz));
      cords.forEach((m, i) => { const x = LOG[0] + (i ? 0.82 : 0.18) * len; span(m, P(x + dx, 0, STRIKE + dz), P(x, 0, BEAM)); });
      const at0 = P(HOLD + dx, 0.05, STRIKE + 0.05 + dz), hx = lerp(HOLD, RINGER[0] - 0.36, 0.35) + dx * 0.92;
      // 撞く僧
      const r = st.ringer;
      c.put(ringer.group, RINGER[0], RINGER[1], FLOOR, 270);
      const hold1 = (dzh, dy) => { const [x, y, z] = [hx, 0.2 + dy, FLOOR + 1.0 + dzh]; return [RINGER[1] - y, z - FLOOR, RINGER[0] - x]; }; // 舞台 → 体の局所（鐘を向くので、前 = −x・左手 = −y）
      const hl = hold1(0.05, -0.02), hr = hold1(-0.07, 0.03), axis = [0.25, 1, 0.1];
      const wg = clamp01(r.grip);
      const hands = r.pray > 0.01 && wg < 0.02 ? pray(clamp01(r.pray)) : { L: { p: hl, axis, hold: 'fist', w: wg }, R: { p: hr, axis, hold: 'fist', w: wg } };
      ringer.set({ stoop: r.lean, bow: r.bow, nod: 0.12, feet: [[0.02 + 0.16 * r.step, 0], [-0.02 - 0.16 * r.step, 0]], drop: 0.03 * r.step, look: 0.12 * wg, hands });
      // 手の綱: 撞木から手もとへ、手から下へ少し垂れる
      const hw = P(hx, 0.2, FLOOR + 1.06), slack = P(HOLD + 0.1 + dx, 0.12, STRIKE + 0.42 + dz);
      span(hand, at0, wg > 0.3 ? slack.lerp(hw, sm((wg - 0.3) / 0.7)) : slack);
      flash.visible = s > 0 && s < 0.6;
      c.put(flash, LIP, 0, STRIKE);
      flash.material.opacity = s > 0 ? 0.9 * Math.exp(-s * 9) : 0;
      flash.scale.setScalar(0.5 + 1.8 * clamp01(s * 3));
      const dark = Math.max(st.sky.night || 0, 0);
      c.put(lampGlow, -1.05, -0.75, FLOOR + 1.6);
      lampGlow.material.opacity = 0.75 * dark;
      if (dark > 0.05) c.lamp(-0.7, -0.8, FLOOR + 1.6, 10 * dark * (0.94 + 0.06 * Math.sin(t * 9)), { color: 0xffb060, reach: 9 });
      // 小僧: 竹ぼうきで掃く。鐘が鳴ると、手を止めて見上げる
      const z = st.kozo;
      kozo.group.visible = !st.eve;
      if (!st.eve) {
        const a = t * 2.5, sw = z.sweep * Math.sin(a), stepx = 0.35 * Math.sin(t * 0.55) * 1;
        c.put(kozo.group, -2.5 + stepx * 0.4, -9.5, 0, lerp(80, 16, z.look), true);
        kozo.group.userData.sidestep = true;
        const rest = z.look;
        broom.position.set(lerp(0.34 * sw, -0.24, rest), 0.02 + 0.03 * z.sweep * Math.max(0, Math.cos(a)), lerp(0.6 + 0.05 * Math.cos(a), 0.3, rest));
        broom.rotation.set(lerp(-0.34, -0.06, rest), 0, lerp(0.32 * sw, 0, rest)); // 手もとを軸に、穂先が左右へ
        kozo.set({ travel: t * 0.12, stride: 0.15 * z.sweep, stoop: lerp(0.2, -0.05, rest), nod: lerp(0.6, -0.9, rest), hands: kozo.grab(broom) });
      }
      // 爺と子
      const j = st.jii, k = st.ko;
      const place = (f, m) => c.put(f.group, m.s.x, m.s.y, 0, m.s.yaw, true);
      place(jii, j); place(ko, k);
      let jh, kh;
      if (st.hands > 0.01) { // 手をつなぐ
        const [ax, ay] = at(j.s, 0.26), [wx, wy] = c.at(ax, ay), h = v.set(wx, c.groundAt(wx, wy) + 0.66, -wy);
        jii.group.updateMatrixWorld(true); ko.group.updateMatrixWorld(true);
        const a = jii.group.worldToLocal(h.clone()), b = ko.group.worldToLocal(h.clone());
        jh = { R: { p: a, axis: [0, 0.4, 1], w: st.hands } }; kh = { L: { p: b, axis: [0, 0.6, 1], w: st.hands } };
      }
      jii.set({ travel: j.s.travel, stride: j.s.stride, stoop: 0.12, nod: -0.7 * j.look * (1 - j.pray) + 0.2 * j.pray, bow: j.bow, hands: j.pray > 0.01 ? pray(j.pray) : jh });
      const h1 = ko.spec.h, ear = (s1) => openHand(s1, [s1 * 0.125 * h1, 1.47 * h1, 0.02], [0, 0.6, -1], [-s1, 0, 0], { w: k.ears, chest: true }); // 子は背が低いので、身長の分だけ縮める
      ko.set({
        travel: k.s.travel, stride: k.s.stride, stance: k.crouch > 0.01 ? 'crouch' : undefined, depth: 0.55 * k.crouch, nod: 0.5 * k.ears - 0.8 * k.look * (1 - k.pray), bow: k.bow,
        hands: k.pray > 0.01 ? pray(k.pray, 1.13 * h1, 0.25 * h1) : k.ears > 0.01 ? { R: ear(-1), L: ear(1) } : k.point > 0.01 ? { R: { p: [-0.18 * h1, 1.6 * h1, 0.34 * h1], axis: [0, 0.4, 1], w: k.point } } : kh,
      });
      // 音の輪
      rings.forEach((m, i) => {
        const h = i < 8 ? HIT[0] : HIT[1], b = i % 8, T = 10.5, u = (t - h - (i < 8 ? 0.95 : 0.55) * b) / T, on = u > 0 && u < 1 && (i < 8) === !st.eve;
        m.visible = on;
        if (i < 8) bands[i].visible = false;
        if (!on) return;
        const r = 0.6 + 16 * T * u; // 秒速 16 m ほどで、町の屋根の上まで広がる
        const far = sm((r - 12) / 26); // 朝は、門の外の町の屋根を渡る。夕は、空へ広がる
        c.put(m, 0, 0, i < 8 ? STRIKE : STRIKE + 4.6 * clamp01(r / 55), 0);
        m.scale.setScalar(r);
        m.material.opacity = (0.42 - 0.03 * b) * (1 - u) ** 1.25 * clamp01(u * 26) * (i < 8 ? 1 - far : 1);
        if (i < 8 && far > 0.02 && r < 140) { // 遠くへ行くほど薄れる（地平で重なって、白い帯にならないように）
          const q = bands[i];
          q.visible = true;
          c.put(q, 0, 0, lerp(STRIKE - 0.4, ROOFS, far), 0);
          q.scale.set(r, 1.9, r);
          q.userData.glow = (1 - 0.05 * b) * far * (1 - sm((r - 78) / 60));
        }
      });
      // 鳥: 鐘に驚いて、鐘楼と本堂の屋根から飛び立つ
      const f0 = t - HIT[0] - 0.12;
      const show = f0 > -0.5 && f0 < 9 && !st.eve;
      for (const m of flock.meshes) m.visible = show;
      if (show) {
        for (let i = 0; i < 34; i++) {
          const roof = i < 14, born = 0.55 * hash(i * 3), u = Math.max(0, f0 - born), a0 = hash(i * 7) * 6.283;
          const x0 = roof ? lerp(-2, 2, hash(i)) : lerp(-30, -24, hash(i)), y0 = roof ? lerp(-0.4, 0.4, hash(i * 5)) : lerp(-16, 2, hash(i * 5)), z0 = roof ? 8.3 : 8.2;
          const sp = 6.5 + 2.5 * hash(i * 11), dir = (i % 3 ? -1.2 : 1.1) + 0.9 * (hash(i * 13) - 0.5) + 0.1 * u, run = sp * Math.max(0, u - 0.15);
          const x = x0 + Math.sin(dir) * run + 1.4 * Math.sin(a0 + u * 1.7), y = y0 - Math.cos(dir) * run * 0.45 + 1.2 * Math.cos(a0 + u * 1.4), z1 = z0 + 1.9 * Math.sqrt(u) + 0.55 * u;
          const [wx, wy] = c.at(x, y), [vx, vy] = c.at(x + Math.sin(dir), y - 0.45 * Math.cos(dir));
          flock.set(i, wx, c.baseZ + z1, -wy, Math.atan2(vx - wx, -(vy - wy)), 0.75 * Math.sin((t + hash(i)) * (17 + 5 * hash(i * 17))), u > 0 ? 1.35 * (1 - rise(f0, 7.5, 9)) : 0, 0.5 * Math.exp(-u));
        }
        flock.done();
      }
      // 烏: 夕空を、ねぐらへ
      const cu = st.crows, cs = cu > 0 && cu < 1.02;
      for (const m of crows.meshes) m.visible = cs;
      if (cs) {
        for (let i = 0; i < 11; i++) {
          const lag = 3.2 * hash(i * 3) + 1.1 * i, x = -16 - 5 * hash(i * 5) - 0.6 * i, y = -34 + 78 * cu - lag, zz = 13 + 3.5 * hash(i * 7) + 0.7 * Math.sin(t * 0.9 + i);
          const [wx, wy] = c.at(x, y), [vx, vy] = c.at(x, y + 1);
          crows.set(i, wx, c.baseZ + zz, -wy, Math.atan2(vx - wx, -(vy - wy)), 0.5 * Math.sin(t * (6.2 + hash(i)) + i * 2), 1.5);
        }
        crows.done();
      }
    },
  };
}

export default {
  act: 'kane',
  info: { dur: DUR, stage: [-1015.8, 135.1, 19.2], ref: { a: [-1015.8, 135.1], yaw: 340.8 }, reach: 0.6, zones: [[-957, 116, 60]], through: ['temple:oshoji-bell'], clear: [[-1015.8, 135.1, 26]] },
  state, cam, hero, build,
};
