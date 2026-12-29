// 善導寺の竜の井（『館林の伝説』54〜55 頁）。落慶の七日の説経に、毎日通う気高い女がいた。満願の日、皆が帰っても、頭を垂れて座っている。
// 女は、城沼の竜神の妻と名乗って竜になるが、幡随意上人が数珠で額を撫でると女に戻り、本堂前の井戸に入って寺を守ることを許された。井戸は固く閉ざされ、竜の井と呼ばれた。
// 舞台は、本堂の前の参道の上。原点 = 本堂と山門を結ぶ線の上、x = 東、y = 北。本堂の壇は x −9.3 より西（高さ 0.65 m）、赤い山門は x 32〜38、井戸は (6.1, −8.0)（縁の高さ 0.7・軒 2.08）、献燈松は井戸の南東。
//
// 筋（秒）: 0〜8.4 夕暮れ。説経が終わり、人々が礼をして山門へ帰る。女が 1 人、頭を垂れて残る ／ 8.4〜12.6 女が顔を上げ、手をついて名乗る。風が立ち、灯が消え、鱗の光が体を上る ／
//   12.6〜18.6 女の姿がほどけ、竜が地の光から躍り出て、とぐろを巻き、上人を見下ろす ／ 18.6〜24.9 竜の顔が迫る。上人は動じず立ち、数珠の手で、垂れた竜の額を撫でる ／
//   24.9〜29.2 竜が光にほどけ、女に戻って、深く礼をする ／ 29.2〜37 井戸へ歩み寄り、振り返って一礼し、光になって井戸へ。水から、光の輪が寺をひと回り広がる ／ 37〜45 上人が、重い蓋を押す。光が細くなって消え、井戸は固く閉ざされる。手を合わせ、夜が明ける
import * as THREE from 'three';

import { clamp01, hash, hold, lerp, pulse, rise, sm, walker } from '../legend_core.js';
import { shots, spline } from '../legend_cam.js';
import { glowSprite, lam } from '../legend_kit.js';
import { act, hang, openHand, place, pray, rigFigure } from '../legend_rig.js';
import { makeTakahari } from '../legend_tools.js';
import { makeHime } from './hime.js';
import { P, makeDrops, makeEnv, makeFlight, makePool, makeRings, makeShaft } from './mizu.js';
import { makeRyu } from './ryu.js';

const DUR = 45, TAU = Math.PI * 2;
const PRIEST = [-0.6, 1.0], LADY = [2.6, 0.85], KNEEL = [0.56, 0.95], WELL = [6.1, -8.0], EDGE = [6.1, -6.62]; // 上人・女の座・竜から戻った女・井戸・井戸の北の縁
const NAME = 8.6, WIND = 10.0, OUT = 12.0, CHANGE = 12.6, FULL = 16.9, STAND = 19.3, TOUCH = 22.3, BACK = 24.9, THANK = 27.0, GO = 29.2;
const MELT = 35.2, LID = 39.05, SHUT = 41.2; // 光になる・蓋を押し始める・閉まる
const RAIBAN = 0.2; // 上人の座る、低い壇の高さ

/** 筵 [まん中の右, 前, 前後の幅, 左右の幅]（右・前）。最後の 1 枚は、上人の前。 */
const GOZA = [[2.7, 0.9, 1.35, 4.6], [4.15, 1.4, 1.25, 4.6], [5.6, 1.0, 1.25, 4.6], [0.55, 0.95, 1.2, 1.5]], GOZA_Z = 0.085;
/** 足もとの、地形からの高さ: 筵の上・参道の石の上（石は、地形より 5.5 cm 高い）。 */
function floorAt(x, y) {
  const s = THREE.MathUtils.smoothstep, stone = x > -9.6 && x < 30 ? 0.055 * s(1.365 - Math.abs(y - (1.615 - 0.07 * (x + 8.5))), -0.06, 0.08) * (1 - s(x, 12, 24)) : 0;
  return GOZA.reduce((h, [cx, cy, d, w]) => Math.max(h, GOZA_Z * s(Math.min(d / 2 - Math.abs(x - cx), w / 2 - Math.abs(y - cy)), -0.12, 0.04)), stone);
}

// ---------------------------------------------------------------- 人の動き
/** 説経を聞く人々 [右, 前]。後ろの列から、順に帰る。 */
const CROWD = [[2.7, -0.75], [2.75, 2.55], [4.1, 0.1], [4.15, 1.75], [4.2, 3.35], [5.6, -0.6], [5.55, 1.0], [5.65, 2.6]];
const leaving = CROWD.map(([x, y], i) => {
  const t0 = 2.7 + 0.34 * (7 - i) + 0.12 * (i % 3);
  return walker({ at: [x, y], yaw: 270 }, [{ until: t0 + 0.95 }, { face: 92 }, { go: [[x + 3.2, y * 0.8 + 0.2], [16, y * 0.5 - 0.1], [31, y * 0.3 - 1.4]], speed: 1.42 + 0.05 * (i % 4), r: 2 }]);
});
const toWell = walker({ at: KNEEL, yaw: 270, t: GO }, [{ go: [[1.7, -0.9], [4.6, -4.0], EDGE], speed: 2.45, r: 1.4 }, { mark: '着く' }, { face: [2.4, -2.6] }, { until: MELT - 0.35 }, { face: 180 }]);
const priestWalk = walker({ at: PRIEST, yaw: 90, t: GO }, [{ until: GO + 0.2 }, { go: [[0.6, -1.8], [1.9, -5.0], [2.7, -7.5]], speed: 1.85, r: 1.4 }, { face: EDGE }, { until: MELT + 0.4 }, { go: [[3.5, -9.4], [4.7, -9.9], [6.1, -9.74]], speed: 1.9, r: 0.9 }, { face: 0 }, { until: LID }, { go: [[6.1, -9.14]], speed: 0.36, r: 0 }]); // 井戸の西で見送り、南へ回って、蓋を押す

// ---------------------------------------------------------------- 竜
/** 頭の付け根の [右, 前, 高さ, うつむき（度）, 口 0〜1, まぶた 0〜1]。 */
const HEAD_KEYS = [
  [CHANGE, 2.3, 1.0, 4.9, 24, 0.1, 0], [16.9, 2.1, 1.0, 5.0, 30, 0.25, 0], [17.9, 1.95, 1.0, 4.85, 38, 0.95, 0], [18.7, 1.9, 1.0, 4.7, 36, 0.35, 0],
  [20.2, 1.05, 0.98, 2.9, 32, 0.22, 0.1], [21.0, 1.0, 0.97, 2.78, 36, 0.05, 0.25], [TOUCH, 0.36, 0.93, 1.75, 74, 0, 0.62], [23.4, 0.35, 0.93, 1.74, 75, 0, 1], [BACK + 1, 0.35, 0.93, 1.74, 75, 0, 1],
];
const headF = [1, 2, 3, 4, 5, 6].map((c) => spline(HEAD_KEYS.map((k) => k[0]), HEAD_KEYS.map((k) => k[c])));
const COIL = [3.45, 0.95], BODY = 23.5;
/** 時刻 t の、体の線（地の中 → 光の中から外へ → とぐろ → 首 → 頭）。返り値 { curve（root の局所）, dir 顔の向き, len }。 */
function spineAt(t) {
  const [hx, hy, hz, pitch] = headF.map((f) => f(t)), a = (pitch * Math.PI) / 180, D = P(-Math.cos(a), 0, -Math.sin(a)), pts = [P(LADY[0], LADY[1], -7), P(LADY[0], LADY[1], -3.6), P(LADY[0] + 0.05, LADY[1], -1.1)];
  const N = 19, turns = 1.42, end = 0.5 + 0.1 * Math.sin(t * 0.6);
  for (let i = 0; i <= N; i++) {
    const u = i / N, th = end - (1 - u) * turns * TAU, r = i === 0 ? 1.0 : i === 1 ? 1.85 : lerp(2.4, 0.95, u ** 2.1), up = THREE.MathUtils.smoothstep(u, 0.6, 1);
    const z = (i === 0 ? 0.12 : 0.37) + 1.75 * up ** 1.4 + 0.05 * Math.sin(th * 2 - t * 1.6) * (i > 1 ? 1 : 0);
    pts.push(P(COIL[0] + r * Math.cos(th), COIL[1] + r * Math.sin(th), z));
  }
  const E0 = pts[pts.length - 1], H = P(hx + 0.06 * Math.sin(t * 0.9), hy + 0.12 * Math.sin(t * 0.7) * (t < 20 ? 1 : 0.1), hz + 0.07 * Math.sin(t * 1.3) * (t < 21 ? 1 : 0.12));
  const back = H.clone().addScaledVector(D, -1.5);
  pts.push(E0.clone().lerp(back, 0.5).add(P(0.55, 0.12 * Math.sin(t * 1.1), 0.42 + 0.1 * (5 - hz))), back.add(P(0.1, 0, 0.24)), H.clone().addScaledVector(D, -0.5), H);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return { curve, dir: D, head: H, len: curve.getLength() };
}

// ---------------------------------------------------------------- 時刻 → 姿
function state(t) {
  const night = rise(t, 9.4, 13.0), dawn = rise(t, 38.6, 44);
  return {
    fade: hold(t, 0, 1.0, DUR - 1.4, DUR),
    sky: { dusk: 0.95 * (1 - rise(t, 9.6, 13.2)), night: 0.9 * night * (1 - rise(t, 37.6, 42.5)), dawn: 0.95 * dawn },
    lamp: (1 - rise(t, OUT, OUT + 0.25)) * (1 - 0.35 * hold(t, WIND, WIND + 0.5, 99, 100) * (0.5 + 0.5 * Math.sin(t * 23))), lamp2: 1 - rise(t, OUT + 0.3, OUT + 0.5),
    wind: hold(t, WIND, WIND + 1.4, 17.5, 21),
    bowAll: hold(t, 0.9, 1.7, 2.3, 2.9),
    crowd: CROWD.map((_, i) => ({ s: leaving[i](t), up: rise(t, 2.7 + 0.34 * (7 - i) + 0.12 * (i % 3), 3.6 + 0.34 * (7 - i) + 0.12 * (i % 3)) })),
    lady: t < CHANGE + 1.2 ? {
      at: 0, s: { x: LADY[0], y: LADY[1], yaw: 270, travel: 0, stride: 0 }, sit: 1, down: 0.62 * (1 - hold(t, 7.6, 8.6, NAME + 0.6, NAME + 1.4)) * (1 - rise(t, 11.0, 11.8)), bow: hold(t, NAME + 0.7, NAME + 1.6, 10.7, 11.5),
      eyes: rise(t, 11.2, 11.9), sweep: t > 10.9 ? lerp(-0.4, 1.9, rise(t, 10.9, 12.7)) : -99, show: 1 - rise(t, CHANGE - 0.05, CHANGE + 0.75), shine: 0.55 * rise(t, 11.4, 12.6),
    } : {
      at: 1, s: toWell(t), sit: 1 - rise(t, GO - 1.0, GO - 0.1), down: 0.35 * (1 - rise(t, 26.2, 27)), bow: hold(t, THANK, THANK + 0.8, 28.1, 28.7) + 0.55 * hold(t, toWell.marks['着く'] + 0.65, toWell.marks['着く'] + 1.15, MELT - 0.8, MELT - 0.4),
      eyes: 0, sweep: -99, show: rise(t, BACK + 0.6, BACK + 2.0) * (1 - rise(t, MELT, MELT + 1.1)), shine: lerp(0.5, 0.16, rise(t, 26.4, 28)) + 0.6 * rise(t, MELT - 0.6, MELT + 0.4),
    },
    dragon: { out: rise(t, CHANGE + 0.1, FULL) ** 0.9, show: t < CHANGE ? 0 : 1 - rise(t, BACK, BACK + 1.5), aim: rise(t, 15.4, FULL), ring: t > TOUCH ? lerp(1.05, -0.15, clamp01((t - TOUCH) / 1.7)) : -1, ringK: hold(t, TOUCH, TOUCH + 0.1, TOUCH + 1.5, TOUCH + 1.8), calm: rise(t, 20.4, TOUCH) },
    burst: pulse(t, CHANGE + 0.25, 0.75), ground: hold(t, CHANGE - 1.2, CHANGE + 0.2, 17.4, 20.5) + 0.5 * hold(t, BACK, BACK + 0.8, 26.2, 27.6),
    priest: {
      s: priestWalk(t), stand: rise(t, STAND, STAND + 1.2), lean: hold(t, NAME - 0.6, NAME + 0.3, 10.6, 11.6), gaze: rise(t, 13.0, 15.6) * (1 - rise(t, 20.4, TOUCH)),
      reach: rise(t, 20.9, TOUCH - 0.05) * (1 - rise(t, BACK + 0.8, 26.6)), stroke: t > TOUCH && t < BACK + 0.4 ? Math.sin((t - TOUCH) * 2.5) : 0, bless: hold(t, BACK + 0.8, 26.4, 28.4, 29.4),
      see: rise(t, GO, GO + 1) * (1 - rise(t, MELT + 1.5, MELT + 2)), pull: hold(t, LID - 0.1, LID + 0.25, SHUT + 0.1, SHUT + 0.6), pray: hold(t, SHUT + 0.6, SHUT + 1.3, 99, 100), bow: hold(t, 42.5, 43.3, 99, 100),
    },
    well: { glow: hold(t, MELT + 0.2, MELT + 1.3, SHUT - 0.5, SHUT + 0.05), leak: hold(t, SHUT - 0.3, SHUT, SHUT + 0.5, SHUT + 1.9) },
    lid: clamp01((priestWalk(t).y + 9.74) / 0.6), // 押す人の足取りのとおりに動く
  };
}

// ---------------------------------------------------------------- カメラ
const beside = (t) => { const q = toWell(t); return [q.x, q.y, 1.08]; };
const cam = shots([
  { t: 0, at: [2.6, 0.7, 1.1], dist: 10.2, az: 262, el: 9, lens: 1.45 },
  { t: 4.2, at: [2.7, 0.75, 1.0], dist: 8.6, az: 256, el: 6, lens: 1.55 },
  { t: 8.0, at: [2.6, 0.85, 0.72], dist: 5.0, az: 240, el: 4, lens: 1.8 },
  { t: 11.2, at: [2.6, 0.85, 0.72], dist: 4.3, az: 236, el: 3, lens: 1.9 },
  { t: 12.7, at: [2.6, 0.9, 0.95], dist: 5.4, az: 246, el: 1, lens: 1.6 },
  { t: 15.4, at: [2.4, 0.95, 2.6], dist: 10.0, az: 268, el: -8, lens: 1.25 },
  { t: 17.6, at: [2.1, 0.95, 2.9], dist: 9.4, az: 282, el: -9, lens: 1.3 },
  { t: 20.2, at: [0.7, 0.95, 1.95], dist: 7.0, az: 316, el: -2, lens: 1.45 },
  { t: TOUCH, at: [0.05, 0.95, 1.4], dist: 5.0, az: 338, el: 2, lens: 1.75 },
  { t: 24.6, at: [0.05, 0.95, 1.38], dist: 4.4, az: 346, el: 2, lens: 1.95 },
  { t: 27.4, at: [0.05, 0.95, 0.95], dist: 5.0, az: 338, el: 5, lens: 1.8 },
  { t: 29.3, at: [0.75, 0.25, 1.0], dist: 5.4, az: 356, el: 4, lens: 1.7 },
  { t: 31.2, at: beside, follow: 0.4, dist: 5.0, az: 58, el: 3, lens: 1.75 }, // 歩く女の、左の斜め前へ回り込む
  { t: 32.8, at: beside, follow: 0.4, dist: 5.0, az: 66, el: 3, lens: 1.75 },
  { t: 34.6, at: [5.9, -6.95, 1.1], dist: 5.8, az: 8, el: 5, lens: 1.7 }, // 振り返った顔の、斜め前
  { t: 36.8, at: [6.0, -7.7, 0.8], dist: 6.2, az: 344, el: 24, lens: 1.6 },
  { t: 39.0, at: [6.1, -8.35, 0.95], dist: 5.4, az: 303, el: 17, lens: 1.75 }, // 蓋を押す手と、細くなる光を、横から
  { t: 41.4, at: [6.1, -8.4, 0.98], dist: 5.0, az: 300, el: 16, lens: 1.85 },
  { t: 45, at: [5.3, -7.8, 1.8], dist: 11.5, az: 322, el: 6, lens: 1.5 },
]);
function hero(t) {
  if (t < CHANGE) return { at: [LADY[0], LADY[1], 0.8] };
  if (t < 15) return null;
  if (t < 21) return { at: [headF[0](t), headF[1](t), headF[2](t) - 0.2] };
  if (t < 28.6) return { at: [0.1, 0.95, 1.2] };
  if (t < MELT) { const s = toWell(t); return { at: [s.x, s.y, 1.2] }; }
  if (t < 38.6) return { at: [WELL[0], WELL[1] - 0.2, 0.9] };
  if (t < 42) return { at: [WELL[0], priestWalk(t).y + 0.55, 0.95] }; // 蓋を押す手
  return null;
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 数珠: 手から垂れる輪と、房。 */
function makeJuzu() {
  const g = new THREE.Group(), n = 30, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0125, 7, 5), lam(0x5a2f1c), n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, y = -0.15 + 0.15 * Math.cos(a), x = 0.06 * Math.sin(a) * (1.1 - 0.3 * Math.cos(a)); beads.setMatrixAt(i, m.makeTranslation(x, y, 0)); }
  const big = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), lam(0xd9b56a)), tassel = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.11, 7), lam(0xb8432e));
  big.position.y = -0.31; tassel.position.y = -0.38;
  beads.castShadow = true;
  g.add(beads, big, tassel);
  g.traverse((o) => { o.userData.touch = true; });
  return g;
}

function build() {
  const g = new THREE.Group(), root = new THREE.Group(), env = makeEnv();
  g.add(root);
  // ---- 説経の場
  const mats = GOZA.map(([x, y, d, w]) => { const q = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(d, GOZA_Z, w), lam(0xa89a66)); a.receiveShadow = true; q.add(a); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(d + 0.004, GOZA_Z + 0.004, 0.05), lam(0x2c3328)); e.position.z = s * (w / 2 - 0.025); q.add(e); } q.position.copy(P(x, y, GOZA_Z / 2)); q.userData.touch = true; root.add(q); return q; });
  const raiban = new THREE.Group();
  { const a = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.1), lam(0x4a2c1c)), b = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.86), lam(0x7a3b52)); a.position.y = 0.05; b.position.y = 0.12; a.castShadow = b.receiveShadow = true; raiban.add(a, b); raiban.position.copy(P(PRIEST[0], PRIEST[1], 0.055)); raiban.userData.touch = true; root.add(raiban); }
  const lamps = [-1, 1].map((s) => { const h = makeTakahari({ text: '善導寺' }); h.userData.touch = true; g.add(h); const paper = []; h.traverse((q) => { if (q.material?.emissive?.getHex() === 0x9e4716) { q.material.emissive.setHex(0xd9823a); paper.push(q.material); } }); const glow = glowSprite(0xffb050, 1.5, 0.5); h.userData.swing.add(glow); glow.position.y = -0.29; return { h, s, paper, glow }; });
  const roles = ['onna', 'chonin', 'shonin', 'hyakusho', 'musume', 'chonin', 'onna', 'shokunin'];
  const crowd = CROWD.map((_, i) => { const f = rigFigure({ role: roles[i], id: 81 + i * 5, seed: i % 6, detail: i < 2, look: roles[i] === 'hyakusho' ? { kasa: false, hair: 'mage' } : null }); f.group.userData.label = `聴聞の人${i + 1}`; g.add(f.group); return f; });
  // ---- 上人・女・竜
  const priest = rigFigure({ role: 'bozu', id: 32, seed: 1 });
  priest.group.userData.label = '上人';
  Object.assign(priest.group.userData, { air: '低い壇の上に座り、立つ', indoor: '井戸の軒の下で、蓋を押す' });
  const juzu = makeJuzu();
  priest.R.add(juzu);
  const lady = makeHime({ yosooi: 'ryujin' });
  Object.assign(lady.group.userData, { label: '女', indoor: '井戸の軒の下から、井戸に入る' });
  lady.uchikake.userData.touch = true;
  lady.shine.edge.value.set(0.18, 0.62, 0.52);
  const ryu = makeRyu({ size: 1.25 });
  ryu.group.userData.touch = true;
  g.add(priest.group, lady.group);
  root.add(ryu.group);
  // ---- 井戸の蓋
  const lid = new THREE.Group(), board = lam(0x8a6a45), batten = lam(0x5b432b);
  for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 1.34), board); b.position.x = i * 0.186; b.castShadow = true; lid.add(b); }
  for (const z of [-0.42, 0.42]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.045, 0.09), batten); b.position.set(0, 0.045, z); lid.add(b); }
  lid.userData.touch = lid.userData.stay = true;
{ const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.86, 8).rotateZ(Math.PI / 2), batten); bar.position.set(0, 0.035, -0.77); bar.castShadow = true; lid.add(bar); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.14), batten); m.position.set(s * 0.36, 0.03, -0.71); lid.add(m); } } // 押すための、横木の取っ手
  lid.userData.grips = [-1, 1].map((s) => ({ name: s < 0 ? 'right' : 'left', p: V(-s * 0.24, 0.035, -0.77), axis: V(s, 0, 0), hold: 'fist' }));
  root.add(lid);

  // ---- 光
  const flash = glowSprite(0x9ff5e2, 5, 0), core = glowSprite(0xffffff, 1.6, 0), pool = makePool(0x66e0cc, 11), warm = glowSprite(0xffd98a, 1.5, 0), wellPool = makePool(0x9af0dc, 6), wellGlow = glowSprite(0xbdfcec, 2.4, 0), shaft = makeShaft(env, { r0: 0.42, r1: 0.95, color: 0x9ff2df });
  for (const o of [flash, core]) o.material.depthTest = false;
  const leak = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.02, 1.42), new THREE.MeshBasicMaterial({ color: 0xc8fff0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  leak.userData.ghost = true;
  leak.position.copy(P(WELL[0], WELL[1], 0.735));
  const around = (i, c, z0 = 0.1, h = 1.3, r = 0.42) => { const a = hash(i * 1.7) * TAU, q = hash(i * 2.9); return P(c[0] + Math.cos(a) * r * (1 - 0.5 * q), c[1] + Math.sin(a) * r * (1 - 0.5 * q), z0 + h * q); };
  const S = spineAt(BACK + 0.4), melt = (i) => S.curve.getPointAt(lerp(1 - BODY / S.len, 1, hash(i * 3.31))).add(V(0.7 * (hash(i * 5.1) - 0.5), 0.6 * (hash(i * 7.3) - 0.5), 0.7 * (hash(i * 9.7) - 0.5)));
  const flight = makeFlight(env, [
    ...Array.from({ length: 260 }, (_, i) => { const a = hash(i * 2.3) * TAU, r = 0.9 + 1.9 * hash(i * 4.7); return { t: CHANGE - 0.4 + 1.5 * hash(i * 5.1), life: 1.1 + 1.0 * hash(i * 7.7), a: around(i, LADY), b: P(LADY[0] + 0.6 + Math.cos(a) * r, LADY[1] + Math.sin(a) * r, 0.6 + 4.6 * hash(i * 6.1)), bow: V(1.4 * Math.sin(a), 0.7, 1.4 * Math.cos(a)), s: 0.05 + 0.08 * hash(i * 8), k: 0.95, c: 0.75 * hash(i * 9) }; }),
    ...Array.from({ length: 520 }, (_, i) => ({ t: BACK + 0.05 + 1.25 * hash(i * 5.7), life: 1.1 + 0.9 * hash(i * 7.1), a: melt(i), b: around(i + 700, KNEEL, 0.08, 0.95, 0.4), bow: V(0.9 * (hash(i * 3) - 0.5), 0.9 * hash(i * 4), 0.9 * (hash(i * 6) - 0.5)), s: 0.05 + 0.08 * hash(i * 8), k: 0.95, c: hash(i * 9) })),
    ...Array.from({ length: 330 }, (_, i) => ({ t: MELT + 1.05 * hash(i * 5.3), life: 0.95 + 0.6 * hash(i * 7.9), a: around(i + 1500, EDGE, 0.1, 1.4, 0.36), b: P(WELL[0] + 0.6 * (hash(i * 3) - 0.5), WELL[1] + 0.25 + 0.5 * (hash(i * 4) - 0.5), 0.42), bow: V(0.3 * (hash(i * 3.7) - 0.5), 0.45 + 0.3 * hash(i * 4.3), 0.25 * (hash(i * 6) - 0.5)), s: 0.05 + 0.07 * hash(i * 8), k: 1, c: 0.4 * hash(i * 9) })),
    ...Array.from({ length: 70 }, (_, i) => { const a = hash(i * 1.9) * TAU, r = 0.6 * hash(i * 2.3); const p = P(WELL[0] + Math.cos(a) * r, WELL[1] + Math.sin(a) * r, 0.6); return { t: MELT + 1.5 + 2.2 * hash(i * 3.1), life: 1.6 + hash(i * 4.4), a: p, b: p.clone().add(V(0.5 * (hash(i * 5) - 0.5), 1.0 + 0.7 * hash(i * 6), 0.5 * (hash(i * 7) - 0.5))), s: 0.04 + 0.05 * hash(i * 8), k: 0.8, c: 0.3 }; }),
  ], { colors: [0x7af0d6, 0xffe6a0] });
  // 風: 砂ぼこりと木の葉が、女のまわりを回って舞う
  const gust = makeDrops(env, Array.from({ length: 300 }, (_, i) => { const a = hash(i * 2.1) * TAU, r = 0.8 + 3.8 * hash(i * 3.3), v = 2.2 + 2.6 * hash(i * 4.1); return { t: WIND + 6.4 * hash(i * 5.7), life: 0.9 + 0.7 * hash(i * 6.3), p: P(LADY[0] + Math.cos(a) * r, LADY[1] + Math.sin(a) * r, 0.05 + 1.1 * hash(i * 7.1) ** 2), v: P(-Math.sin(a) * v, Math.cos(a) * v, 0.5 + 0.9 * hash(i * 8.3)), s: 0.035 + 0.05 * hash(i * 9.1), a: 0.75 }; }), { color: 0xb59a6c, g: -0.5, drag: 0.8 });
  // 光の輪: 額に触れた所・井戸の水面・寺の庭へ
  const ripples = makeRings(env, [
    { t: CHANGE + 0.1, p: P(LADY[0], LADY[1], 0.06), r: 7, life: 1.6, a: 0.9, n: 2 },
    ...[0, 0.55, 1.1, 1.7].map((d) => ({ t: MELT + 1.15 + d, p: P(WELL[0], WELL[1], 0.36), r: 0.62, life: 1.5, a: 1, n: 3 })),
    ...[0.2, 0.9].map((d) => ({ t: MELT + 1.2 + d, p: P(WELL[0], WELL[1], 0.07), r: 17, life: 3.4, a: 0.9, n: 2 })),
  ], { color: 0xaaf6e4, additive: true, lit: false });
  root.add(flash, core, pool, warm, wellPool, wellGlow, shaft.mesh, leak, flight, gust, ripples);
  const tears = [0, 1, 2].map(() => { const q = glowSprite(0xe8fffa, 0.13, 0); root.add(q); return q; });

  const both = (fn) => ({ R: fn(-1), L: fn(1) }), DOWN = [0, -1, 0], TO_SELF = [0, 0, -1];
  const kneesOf = (sit, k = 1) => both((s) => openHand(s, [s * 0.11 * k, 0.3 * k, 0.3 * k], [-s * 0.35, -0.1, 1], DOWN, { w: sm((sit - 0.45) / 0.55) }));
  const floorOf = (w, k = 1) => both((s) => openHand(s, [s * 0.13 * k, 0.03, 0.25 * k], [-s * 0.45, 0, 1], DOWN, { w }));
  const mix = (a, b, k) => { const o = {}; for (const c of ['R', 'L']) o[c] = { ...b[c], p: a[c].p.map((v, i) => lerp(v, b[c].p[i], k)), w: lerp(a[c].w ?? 1, b[c].w ?? 1, k) }; return o; };
  const local = (f, p) => { root.updateWorldMatrix(true, false); f.group.updateMatrixWorld(true); return f.group.worldToLocal(root.localToWorld(p.clone())); };
  const B = V(0, 0, 0), T1 = V(0, 0, 0), T2 = V(0, 0, 0);

  return {
    group: g,
    look: (name) => (name === 'hand' ? priest.R.getWorldPosition(V(0, 0, 0)) : name === 'lady' ? lady.figure.mesh.localToWorld(V(0, 1.4, 0)) : name === 'ryu' ? ryu.head.getWorldPosition(V(0, 0, 0)) : null),
    update(st, c) {
      const t = c.t;
      c.put(root, 0, 0, 0, 0);
      env.set(st, c);
      const early = t < CHANGE + 0.5;
      for (const m of mats) m.visible = m === mats[3] || t < CHANGE + 0.7;
      // 高張提灯: 風にあおられ、順に消える
      lamps.forEach(({ h, s, paper, glow }) => {
        c.put(h, 11.2, 0.9 + s * 4.3, 0, 270, true); // 参道の奥の両わき（山門への画の額縁。女が井戸へ歩く画を、柄で切らない）
        const k = s < 0 ? st.lamp : st.lamp2, w = st.wind;
        hang(h.userData.swing, 0.05 * Math.sin(t * 1.5 + s) + 0.42 * w * (0.7 + 0.3 * Math.sin(t * 5.1 + s)), 0.05 * Math.cos(t * 1.2) + 0.2 * w * Math.sin(t * 4.3 + s));
        for (const m of paper) m.emissiveIntensity = Math.max(0.02, k);
        glow.material.opacity = 0.5 * k;
      });
      // 聴聞の人々
      crowd.forEach((f, i) => {
        const q = st.crowd[i];
        f.group.visible = t < CHANGE + 0.25;
        if (!f.group.visible) return;
        place(f, q.s, c, floorAt(q.s.x, q.s.y));
        const k = f.spec.h, sit = 1 - q.up;
        act(f, q.s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, bow: 1.6 * st.bowAll * sit, nod: 0.5 * st.bowAll, look: q.s.moving ? 0.35 * Math.sin(t * 0.9 + i * 2) : 0.12 * Math.sin(t + i), hands: sit > 0.02 ? (sit > 0.98 ? pray(1, 1.13 * k, 0.25 * k) : kneesOf(sit, k)) : undefined });
      });
      // 女
      const L = st.lady, ls = L.s;
      lady.group.visible = L.show > 0.005;
      if (lady.group.visible) {
        place(lady.figure, ls, c, floorAt(ls.x, ls.y));
        const k = lady.figure.spec.h, down = clamp01(L.bow);
        const hands = L.sit > 0.5 ? mix(kneesOf(L.sit, k), floorOf(1, k), down) : L.bow > 0.02 ? undefined : both((s) => openHand(s, [s * 0.05, (0.97 - 0.02 * s) * k, 0.23], [-s * 0.95, -0.2, 0], TO_SELF, { chest: true, w: 1 - L.sit * 2 })); // 前で重ねる
        lady.shine.glow.value = 0.12 + L.shine;
        lady.shine.show.value = L.show;
        lady.shine.sweep.value = L.sweep > -90 ? lady.group.position.y + L.sweep : -99;
        const h = (ls.yaw * Math.PI) / 180, train = Math.max(...[0, 0.5, 0.95, 1.35].map((q) => floorAt(ls.x - Math.sin(h) * q, ls.y - Math.cos(h) * q))) - floorAt(ls.x, ls.y); // 引く裾が、まだ筵の上にあるあいだは、筵の高さに
        lady.set({ t, floor: 0.012 + train * (1 - L.sit), wind: 0.5 + 2.2 * st.wind, travel: ls.travel, stride: ls.stride, stance: L.sit > 0.01 ? 'seiza' : undefined, depth: L.sit, bow: (L.sit > 0.5 ? 2.9 : 1.7) * L.bow, nod: 1.1 * L.down + 0.2 * L.bow - 0.25 * L.eyes, hands });
        lady.eyes(L.eyes * L.show);
      }
      // 竜
      const D = st.dragon;
      ryu.group.visible = D.show > 0.004;
      let H = null;
      if (ryu.group.visible) {
        const s = spineAt(t), tip = lerp(5.2, s.len, D.out) / s.len, len = BODY / s.len, spine = (u) => s.curve.getPointAt(clamp01(tip - (1 - u) * len));
        T1.copy(spine(1)); T2.copy(spine(0.985)); T1.sub(T2).normalize();
        const dir = T1.lerp(s.dir, D.aim).normalize();
        H = s.head;
        ryu.set({ t, spine, dir: dir.clone(), jaw: lerp(0.5 * (1 - D.aim), headF[4](t), D.aim), lid: headF[5](t), gaze: 1 - 0.6 * D.calm, glow: 0.10, show: D.show, rim: lerp(0.62, 0.42, D.calm), ring: D.ring, ringK: 0.55 * D.ringK, wind: 1.2 - 0.6 * D.calm, droop: lerp(0.12, 0.62, D.calm) });
      }
      // 閉じた目から、光る涙が落ちる
      tears.forEach((q, i) => {
        const u = (t - 23.5 - 0.42 * i) / 0.75;
        q.visible = u > 0 && u < 1 && ryu.group.visible;
        if (!q.visible) return;
        root.worldToLocal(ryu.eyeAt(1, q.position));
        q.position.y -= 0.12 + 1.25 * u * u; q.position.x += 0.02 * i;
        q.material.opacity = 0.95 * Math.sin(Math.PI * u) ** 0.5;
      });
      // 上人
      const p = st.priest, onRaiban = clamp01(1 - Math.hypot(p.s.x - PRIEST[0], p.s.y - PRIEST[1]) / 0.75);
      place(priest, p.s, c, Math.max(RAIBAN * onRaiban, floorAt(p.s.x, p.s.y)));
      const sit = 1 - p.stand;
      let hands = sit > 0.02 ? (t < 3.2 ? pray(1) : kneesOf(sit)) : { L: openHand(1, [0.02, 1.13, 0.25], [0, 1, 0.12], [-1, 0, 0], { chest: true, w: p.stand }) }; // 片手で拝む
      if (p.lean > 0.01) hands = { ...hands, R: openHand(-1, [-0.16, lerp(0.3, 0.62, p.lean), lerp(0.3, 0.46, p.lean)], [0.1, 0.15 * p.lean, 1], [0, 2 * p.lean - 1, 0.25]) }; // 手を差し出して、うながす
      if (p.reach > 0.01 && H) { // 数珠の手で、額を撫でる
        const s = spineAt(t);
        ryu.browAt(s.head, s.dir, B);
        const q = local(priest, B);
        hands.R = openHand(-1, V(lerp(-0.14, q.x, 0.4), q.y + 0.09 * p.stroke, q.z - 0.03), [0.15, 1, 0.2], [0, -0.2, 1], { w: p.reach });
      } else if (p.bless > 0.01) hands.R = openHand(-1, [-0.05, lerp(1.35, 1.12, rise(t, BACK + 0.8, 27)), 0.44], [0.1, 0.35, 1], [0, -1, 0.35], { w: p.bless });
      if (p.pull > 0.01) hands = null;
      const sx = lid.position;
      sx.copy(P(WELL[0], WELL[1] - 0.6 * (1 - st.lid), 0.765 - 0.012 * (1 - st.lid)));
      lid.rotation.set(0.0, 0, 0);
      if (!hands) { root.updateMatrixWorld(true); hands = priest.grab(lid, { R: 'right', L: 'left' }, p.pull); }
      if (p.pray > 0.01) hands = pray(p.pray);
      act(priest, p.s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, bow: 1.5 * st.bowAll * sit + 1.5 * p.bow, stoop: 0.12 * p.lean + 0.07 * p.reach + lerp(0.56, 0.52, st.lid) * p.pull, nod: 0.35 * (t < 8 ? 1 : 1 - p.gaze) * (1 - p.reach) - 0.95 * p.gaze + 0.25 * p.reach + 0.7 * p.bless + 0.35 * p.pray, look: 0, hands });
      hang(juzu, 0.12 * Math.sin(t * 2.1) + 0.15 * Math.abs(p.stroke), 0.1 * Math.sin(t * 1.7));

      // ---- 光
      const fl = 0.96 + 0.04 * Math.sin(t * 7.3), b = st.burst;
      const src = t < 20 ? LADY : KNEEL;
      flash.visible = core.visible = b > 0.01;
      flash.position.copy(P(LADY[0], LADY[1], 0.9 + 1.2 * rise(t, CHANGE, CHANGE + 1))); core.position.copy(flash.position);
      flash.scale.setScalar(2.2 + 4.2 * b); flash.material.opacity = 0.8 * b;
      core.scale.setScalar(0.6 + 1.7 * b); core.material.opacity = b;
      pool.visible = st.ground > 0.01;
      pool.position.copy(P(lerp(src[0], COIL[0] - 0.4, t < 20 ? rise(t, 13, 16) : 0), src[1], 0.07));
      pool.material.opacity = 0.55 * Math.min(1, st.ground) * fl;
      const touch = hold(t, TOUCH - 0.15, TOUCH + 0.25, BACK + 0.6, BACK + 1.6);
      warm.visible = touch > 0.01;
      if (warm.visible) { ryu.browAt(spineAt(t).head, spineAt(t).dir, B); warm.position.copy(B); warm.material.opacity = 0.75 * touch * (0.85 + 0.15 * Math.sin(t * 5)); warm.scale.setScalar(0.7 + 0.9 * touch); }
      const w = st.well;
      wellGlow.position.copy(P(WELL[0], WELL[1] + 0.2, 0.8)); wellPool.position.copy(P(WELL[0], WELL[1], 0.08));
      wellGlow.material.opacity = 0.75 * w.glow * (1 - 0.7 * st.lid) * (1 - 0.35 * rise(t, 37.6, LID)) * fl; wellPool.material.opacity = 0.5 * Math.max(w.glow, 0.5 * w.leak) * fl;
      const gap = 0.24 * (1 - st.lid); // 蓋に覆われていない口の、半分の幅
      shaft.mesh.position.copy(P(WELL[0], WELL[1] + 0.55 - gap, 0.62)); shaft.mesh.scale.set(1, 1, Math.max(0.04, gap / 0.42)); shaft.set(0.62 * w.glow * fl, 1.5);
      leak.material.opacity = 0.7 * w.leak * fl; leak.visible = leak.material.opacity > 0.01;
      // 灯り
      if (early && st.lamp + st.lamp2 > 0.1 && b < 0.05) c.lamp(3.6, -1.9, 2.3, 24 * Math.max(st.lamp, 0.7 * st.lamp2) * fl, { color: 0xffac5c, reach: 13 });
      else if (t < 20.9 || (t < BACK && touch < 0.05)) { const k = Math.max(b, 0.72 * hold(t, CHANGE, CHANGE + 1, 30, 31)); c.lamp(lerp(LADY[0], 0.7, rise(t, 13.4, 16)), lerp(LADY[1], -1.5, rise(t, 13.4, 16)), lerp(1.0, 1.5, rise(t, 13.4, 16)), (18 + 62 * b + 34 * k) * fl, { color: 0x9ff2e0, reach: 18 }); env.lamp(root.localToWorld(P(LADY[0], LADY[1], 1)), 0x9ff2e0, k); }
      else if (t < 29) c.lamp(0.35, -0.9, 1.75, lerp(22, 15, rise(t, BACK, 28)) * fl, { color: 0xffd79a, reach: 13 });
      else if (t < MELT) c.lamp(ls.x + lerp(-0.45, 1.5, hold(t, 29.6, 31, 33.4, 34.6)), ls.y + 1.0, 1.6, 12 * fl, { color: 0xcdf3e6, reach: 10 });
      else if (w.glow + w.leak > 0.02 || L.show > 0.05) c.lamp(lerp(EDGE[0], WELL[0], w.glow), lerp(EDGE[1] + 0.5, WELL[1] + 0.35, w.glow), lerp(1.05, 0.95, rise(t, 37.6, LID)), (11 + 17 * Math.max(w.glow, 0.35 * w.leak)) * (1 - 0.5 * rise(t, 37.6, LID)) * (1 - 0.45 * st.lid) * fl, { color: 0xaef6e4, reach: 13 });
      else c.lamp(4.4, -5.4, 2.0, 9 * (1 - rise(t, 42, 44)), { color: 0xffd9b0, reach: 11 });
    },
  };
}

export default {
  act: 'ryunoi',
  info: { dur: DUR, stage: [-882, -290.5, 0], ref: { a: [-875.9, -298.5], yaw: 85.992 }, reach: 0.9, clear: [[-880, -292, 26], [-856, -291.5, 16]], through: ['zendoji:meiryusui'] },
  state, cam, hero, build,
};
