// ムジナの書いた名号（『館林の伝説』38〜39 頁）。応声寺の覚阿上人の十日念仏に、毎夜、異様な僧が来て、本尊に涙を流して祈った。茂林寺の守鶴と名乗る。
// 翌年 2 月 26 日の朝、上人の前に現れ、自分は数千年を経たムジナだと明かし、本尊のお告げのとおりに、六字名号「南無阿弥陀仏」を書いた。
// 舞台は、応声寺の本堂の前。原点 = 本堂の扉のまん中から 5 m 前、y = 本堂の側（壁が y 5・軒の先が y 3・石の壇の高さ 0.65 m）、x = 北寄り。山門は y −82。
//
// 筋（秒）: 0〜3 夜の念仏。開いた扉の奥の本尊が光り、人々が拝む ／ 3〜8 提灯を提げた僧が、闇の中を来る ／ 8〜15.5 列の後ろに座り、涙を流して祈る。うしろへ伸びた影に、耳と尾 ／
//   15.5〜20 空を見上げるうちに、夜が明ける ／ 20〜26 朝、上人の前で深く礼をし、木の葉が舞って、ムジナの姿になる ／ 26〜35 筆で 1 字ずつ書く ／
//   35〜45 上人が紙を取り上げ、立ち上がって掲げる。字が金色に光り、ムジナは光の粒になって消える
import * as THREE from 'three';

import { clamp01, easeOut, hash, hold, lerp, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { fade, glowSprite, glowTexture, lam } from '../legend_kit.js';
import { hang, openHand, pray, rigFigure } from '../legend_rig.js';
import { MUJINA_SKIN, makeChochin, makeFude, makeFudeDai, makeTakahari, wearMujina } from '../legend_tools.js';
import { DESK, SHEET, charAt, edgeAt, makeMyogo, tipIn } from './myogo.js';

const DUR = 45;
const SEAT = [2.3, -2.6], DOOR = [0, 4.9]; // 僧が座る所（列の後ろの隅）・扉
const FORK = [0.95, -4.35, 0.93], POLE = -36; // 提灯の柄を預ける、又木の上と、柄の向き（影に重ならない側）
const DAWN = 17.5; // 夜から朝へ移る時刻（カメラが空を見ている間）
const WRITER = [0, 0.62], ABBOT = [0, 2.3], ABBOT_NIGHT = [-2.1, 2.3];
const CHANGE = 23.3; // 僧からムジナへ
const PEN0 = 26.9, PEN = 1.4, STROKE = 1.08; // 書き始め・1 字の間・そのうち筆が紙の上にある時間
const PEN1 = PEN0 + PEN * 6; // 書き終わり（35.3）
const TAKE = 36.3, HELD = 38.7; // 上人が紙の端を取る・掲げ終わる
const GONE = 39.3; // ムジナが光になり始める
/** 念仏の人々 [右, 前, 振り返る向き（ラジアン。右が負）] */
const CROWD = [[-2.7, -0.3, -0.9], [-1.25, -0.75, 0], [0.35, -0.35, -1.15], [-2.0, -2.0, 0], [-0.35, -2.2, -1.25]];

const come = walker({ at: [1.2, -12], t: 0.2 }, [{ go: [[1.6, -8.6], [1.3, -4.8]], speed: 1.36, r: 1.2 }, { face: FORK }, { mark: '又木' }, { wait: 0.75 }, { mark: '預けた' }, { go: [SEAT], speed: 1.1, r: 0.3 }, { face: DOOR }, { mark: '座る' }]);
const HANG = come.marks['又木'], LEFT = come.marks['預けた'], SIT = come.marks['座る'];

/** 筆の先 [横, 紙の上の端からの長さ] と、紙から浮く高さ。 */
function brush(t) {
  const x = (t - PEN0) / PEN, i = Math.max(0, Math.min(5, Math.floor(x))), u = (x - i) * PEN;
  if (x < 0) return { i: 0, k: 0, sw: charAt(0), tip: tipIn(0), up: 0.1 + 0.12 * (1 - rise(t, PEN0 - 0.7, PEN0 - 0.05)), at: 1 - rise(t, PEN0 - 0.9, PEN0 - 0.15) };
  const k = clamp01(u / STROKE), move = i < 5 ? rise(u, STROKE + 0.02, PEN) : 0;
  const a = tipIn(k), b = tipIn(0);
  return { i, k, sw: lerp(charAt(i), charAt(Math.min(5, i + 1)), move), tip: move > 0 ? [lerp(a[0], b[0], move), lerp(a[1], b[1], move)] : a, up: 0.05 * Math.sin(Math.PI * move) + (i === 5 ? 0.1 * rise(u, STROKE, STROKE + 0.3) : 0), at: 0 };
}

function state(t) {
  const night = t < DAWN, b = brush(t);
  const lifting = t >= TAKE, k = sm((t - TAKE - 0.25) / (HELD - TAKE - 0.25));
  const [ey, ez] = edgeAt(charAt(5));
  return {
    fade: hold(t, 0, 1.0, DUR - 1.5, DUR),
    sky: { night: 0.92 * hold(t, -1, 0, 16.2, 19.4), dawn: hold(t, 16.4, 19.0, 24, 40) },
    night,
    door: hold(t, 0.1, 1.2, 15.8, DAWN),
    come: { s: come(t), rest: rise(t, HANG - 0.05, HANG + 0.65), leave: rise(t, LEFT - 0.15, LEFT + 0.3), sit: rise(t, SIT, SIT + 1.1), pray: rise(t, SIT + 1.0, SIT + 1.7), bow: hold(t, 11.2, 12.1, 13.0, 14.2), sob: hold(t, 11.6, 12.4, 15, 16) },
    shadow: hold(t, SIT + 0.3, SIT + 1.8, 15.6, 17),
    hall: rise(t, LEFT + 0.6, SIT + 0.6), hung: rise(t, HANG + 0.4, LEFT + 0.6), // 照らす物が、手の提灯から、扉の明かりへ移る
    crowd: CROWD.map((c, i) => ({ look: c[2] * hold(t, 5.6 + 0.35 * i, 6.5 + 0.35 * i, 9.6, 10.6), nod: 0.45 + 0.3 * Math.sin(t * 2.1 + i * 0.7) })),
    // 朝: 礼 → 変わる → 書く → 拝む → 光になる
    guest: { mujina: t >= CHANGE, bow: hold(t, 20.4, 21.3, 21.7, 22.5), ink: hold(t, 25.2, 25.9, PEN0 - 0.6, PEN0), write: hold(t, 25.0, 25.7, PEN1 + 0.1, PEN1 + 0.7), pray: rise(t, PEN1 + 0.4, PEN1 + 1.2), thank: hold(t, 37.0, 37.8, 38.6, 39.4), a: 1 - rise(t, GONE, GONE + 1.8), tail: Math.sin(t * 1.9) },
    leaves: (t - CHANGE + 1.1) / 2.8, puff: pulse(t, CHANGE, 0.75),
    pen: b, ink: [0, 1, 2, 3, 4, 5].map((i) => (t < PEN0 ? 0 : i < b.i ? 1 : i === b.i ? b.k : 0)),
    abbot: {
      bow: hold(t, 20.9, 21.6, 22.0, 22.7), fright: hold(t, CHANGE + 0.1, CHANGE + 0.35, CHANGE + 1.0, CHANGE + 1.9), peer: hold(t, 27.5, 28.5, 35.4, 35.9),
      reach: hold(t, TAKE - 0.75, TAKE, TAKE + 0.35, TAKE + 1.1), stand: rise(t, TAKE + 0.6, HELD - 0.2), hold: rise(t, TAKE - 0.6, TAKE),
      look: hold(t, 11.4, 12.4, 15.5, 16.5),
    },
    lift: lifting ? { y: lerp(ey, 1.98, k), z: lerp(ez, 1.27, k) } : null,
    shine: rise(t, 38.8, 40.2) * (0.8 + 0.12 * Math.sin(t * 2.4)),
    sway: 0.02 * Math.sin((t - HELD) * 2.1) * Math.exp(-Math.max(0, t - HELD) * 0.25) * rise(t, HELD - 0.8, HELD),
    motes: (t - GONE) / 4.2,
  };
}

const walkAt = (t) => { const s = come(t); return [s.x + 0.1, s.y, 1.05]; };
const cam = shots([
  { t: 0, at: [0.1, 1.9, 1.35], dist: 12.5, az: 200, el: 8, lens: 1.5 },
  { t: 3.0, at: [0.1, 2.1, 1.35], dist: 10.5, az: 194, el: 7, lens: 1.6 },
  { t: 3.05, at: walkAt, dist: 8.2, az: 14, el: 4, lens: 1.95, cut: true },
  { t: 7.6, at: walkAt, dist: 6.4, az: 38, el: 6, lens: 1.8 },
  { t: 10.2, at: [2.4, -3.1, 0.6], dist: 6.4, az: 50, el: 17, lens: 1.75 },
  { t: 12.4, at: [2.6, -3.6, 0.35], dist: 6.2, az: 54, el: 25, lens: 1.75 },
  { t: 15.2, at: [2.4, -3.2, 0.5], dist: 5.3, az: 66, el: 16, lens: 1.8 },
  { t: 17.44, at: [0.4, -8.5, 7.5], dist: 9, az: 58, el: -30, lens: 1.4 },
  { t: 17.5, at: [1, 7, 9.0], dist: 11, az: 232, el: -30, lens: 1.4, cut: true },
  { t: 20.4, at: [0, 1.45, 0.66], dist: 6.6, az: 244, el: 9, lens: 1.75 },
  { t: 24.4, at: [0, 1.3, 0.66], dist: 5.4, az: 256, el: 9, lens: 1.85 },
  { t: 26.9, at: [0, 0.92, 0.6], dist: 3.7, az: 292, el: 13, lens: 2.2 },
  { t: 29.2, at: [0, 1.0, 0.45], dist: 3.5, az: 262, el: 26, lens: 2.2 },
  { t: 31.4, at: [-0.03, 1.2, 0.3], dist: 3.6, az: 230, el: 59, lens: 2.2 }, // 頭ごしに、筆の先と、書けた字が見える高さから
  { t: 34.9, at: [-0.02, 1.36, 0.28], dist: 3.7, az: 222, el: 62, lens: 2.1 },
  { t: 37.6, at: [0, 1.5, 0.72], dist: 5.8, az: 226, el: 11, lens: 1.75 },
  { t: 39.8, at: [0, 1.6, 0.8], dist: 5.2, az: 220, el: 7, lens: 2.05 },
  { t: 42.4, at: [0, 1.95, 0.84], dist: 4.7, az: 197, el: 4, lens: 2.4 },
  { t: 45, at: [0, 2.1, 1.2], dist: 8.5, az: 189, el: 5, lens: 1.7 },
]);
function hero(t) {
  if (t < 3.05) return { at: [0, 3.6, 1.6] };
  if (t < 8.4) return { at: walkAt(t) };
  if (t < 15.4) return { at: [SEAT[0], SEAT[1], 0.75], pin: t > 10.8 ? [2.85, -4.3, 0.3] : undefined }; // 狭い画面では、影も枠に入れる
  if (t < 20.4) return null;
  if (t < 26) return { at: [0, 1.0, 0.7] };
  if (t < 35.4) return { at: [0, DESK.write, 0.32] };
  return { at: [0, 1.98, 0.8] };
}

// ---------------------------------------------------------------- 形
/** 開いた扉の奥: 金色の須弥壇・立ち姿の本尊と光背・灯明。扉の前に立てる 1 枚の絵。 */
function altarTexture() {
  const cv = document.createElement('canvas');
  cv.width = 720; cv.height = 460;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 460);
  g.addColorStop(0, '#3a1c08'); g.addColorStop(0.55, '#8a4c14'); g.addColorStop(1, '#4a260c');
  x.fillStyle = g; x.fillRect(0, 0, 720, 460);
  const glow = (cx, cy, r, c0, c1) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, c0); q.addColorStop(1, c1); x.fillStyle = q; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
  glow(360, 200, 260, 'rgba(255,214,120,.95)', 'rgba(255,170,60,0)');
  x.fillStyle = '#5a2f0e'; for (const px of [96, 190, 506, 600]) x.fillRect(px, 0, 24, 460); // 柱
  x.fillStyle = '#c8872c'; x.fillRect(214, 330, 292, 18); x.fillRect(236, 348, 248, 14); x.fillStyle = '#7c4a16'; x.fillRect(224, 362, 272, 98); // 壇
  x.strokeStyle = '#ffe7a6'; x.lineWidth = 7; x.beginPath(); x.ellipse(360, 128, 46, 50, 0, 0, 7); x.stroke(); // 頭光
  x.lineWidth = 2.5; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; x.beginPath(); x.moveTo(360 + 54 * Math.cos(a), 128 + 58 * Math.sin(a)); x.lineTo(360 + 92 * Math.cos(a), 128 + 98 * Math.sin(a)); x.stroke(); }
  x.fillStyle = '#ffdf8e'; // 本尊（来迎の立ち姿）
  x.beginPath(); x.ellipse(360, 128, 20, 24, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(360, 104, 9, 8, 0, 0, 7); x.fill();
  x.beginPath(); x.moveTo(338, 152); x.quadraticCurveTo(318, 210, 326, 300); x.lineTo(394, 300); x.quadraticCurveTo(402, 210, 382, 152); x.closePath(); x.fill();
  x.strokeStyle = '#c98e34'; x.lineWidth = 3; for (const d of [-14, -4, 7]) { x.beginPath(); x.moveTo(350 + d, 160); x.quadraticCurveTo(338 + d, 230, 352 + d, 296); x.stroke(); }
  x.fillStyle = '#ffcf6a'; x.beginPath(); x.ellipse(360, 312, 58, 14, 0, 0, 7); x.fill(); // 蓮台
  for (const [cx, cy] of [[250, 316], [286, 322], [434, 322], [470, 316], [150, 250], [570, 250]]) { glow(cx, cy, 34, 'rgba(255,240,190,1)', 'rgba(255,190,80,0)'); x.fillStyle = '#fffbe6'; x.beginPath(); x.ellipse(cx, cy, 3.4, 8, 0, 0, 7); x.fill(); }
  x.fillStyle = '#1d0f07'; x.fillRect(0, 0, 58, 460); x.fillRect(662, 0, 58, 460); x.fillRect(0, 0, 720, 16); // 左右へ引いた扉と、かもい
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** 地面にこぼれる扉の明かり（手前が扉。向こうへ広がって消える）。 */
function spillTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  for (let i = 0; i < 40; i++) { // 絵の下の端が扉の側
    const y = 249.6 - i * 6.4, k = 1 - i / 40, w = 50 + 76 * (i / 40), g = x.createLinearGradient(128 - w, 0, 128 + w, 0), a = 0.95 * k * k;
    g.addColorStop(0, 'rgba(255,140,50,0)'); g.addColorStop(0.32, `rgba(255,150,62,${a})`); g.addColorStop(0.68, `rgba(255,150,62,${a})`); g.addColorStop(1, 'rgba(255,140,50,0)');
    x.fillStyle = g; x.fillRect(0, y, 256, 7);
  }
  return new THREE.CanvasTexture(cv);
}
/** 影: 座った僧の後ろに伸びる、耳のある影と、尾の影（別の板で、ゆっくり振れる）。 */
function shadowTextures() {
  const draw = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.shadowColor = '#000'; x.shadowBlur = 9; f(x); return new THREE.CanvasTexture(cv); };
  const body = draw(256, 384, (x) => {
    x.beginPath(); x.moveTo(66, 384); x.quadraticCurveTo(52, 250, 96, 196); x.lineTo(160, 196); x.quadraticCurveTo(204, 250, 190, 384); x.closePath(); x.fill();
    x.beginPath(); x.ellipse(128, 146, 62, 56, 0, 0, 7); x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 42, 84, 17, 34, s * 0.3, 0, 7); x.fill(); x.beginPath(); x.moveTo(128 + s * 52, 128); x.lineTo(128 + s * 86, 158); x.lineTo(128 + s * 48, 176); x.closePath(); x.fill(); }
  });
  const tail = draw(256, 256, (x) => { x.beginPath(); x.moveTo(110, 256); x.bezierCurveTo(60, 190, 40, 90, 110, 24); x.bezierCurveTo(150, -6, 196, 30, 200, 90); x.bezierCurveTo(204, 160, 170, 210, 146, 256); x.closePath(); x.fill(); });
  return { body, tail };
}
/** 舞う木の葉（時刻の割合 u 0〜1 だけで決まる）。 */
function makeLeaves(n = 54) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.07); shape.quadraticCurveTo(0.055, -0.01, 0, 0.085); shape.quadraticCurveTo(-0.055, -0.01, 0, -0.07);
  const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 3), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n);
  const O = new THREE.Object3D(), color = new THREE.Color(), hues = [0x6d7a34, 0x9a7a2e, 0xa8622a, 0x83913f, 0xb98a3a];
  for (let i = 0; i < n; i++) mesh.setColorAt(i, color.setHex(hues[i % 5]));
  mesh.frustumCulled = false; mesh.userData.ghost = true;
  return {
    mesh,
    set(u) {
      mesh.visible = u > 0 && u < 1;
      if (!mesh.visible) return;
      for (let i = 0; i < n; i++) {
        const v = clamp01(u * 1.35 - 0.35 * hash(i)), a = hash(i * 3) * 6.283 + 9.5 * easeOut(v) * (0.8 + 0.4 * hash(i * 5)), out = v < 0.5 ? 0.42 + 0.25 * hash(i * 7) : 0.42 + 0.25 * hash(i * 7) + 2.4 * (v - 0.5) ** 1.4 * (0.5 + hash(i * 11));
        const z = v < 0.55 ? lerp(0.05, 1.5, hash(i * 13)) * sm(v / 0.4) : lerp(0.05, 1.5, hash(i * 13)) * (1 - 0.8 * sm((v - 0.55) / 0.45));
        O.position.set(Math.cos(a) * out, 0.05 + z, Math.sin(a) * out);
        O.rotation.set(a * 1.7 + i, a * 0.9, i + 6 * v);
        O.scale.setScalar(1.25 * Math.sin(Math.PI * clamp01(v)) ** 0.5 + 0.001);
        O.updateMatrix();
        mesh.setMatrixAt(i, O.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function build() {
  const g = new THREE.Group(), nightSet = new THREE.Group(), daySet = new THREE.Group();
  g.add(nightSet, daySet);
  const flat = (map, w, h, opacity, blending = THREE.NormalBlending) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, blending, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.userData.ghost = true;
    return m;
  };
  // 夜の本堂
  const altar = new THREE.Mesh(new THREE.PlaneGeometry(3.66, 2.36), new THREE.MeshBasicMaterial({ map: altarTexture(), transparent: true }));
  altar.userData.ghost = true;
  const halo = glowSprite(0xffb45a, 7, 0);
  const spill = flat(spillTexture(), 9, 9.5, 0, THREE.AdditiveBlending);
  const pool = flat(glowTexture(), 4.6, 4.6, 0, THREE.AdditiveBlending); // 又木に掛けた提灯の下の、地面の明かり
  pool.geometry.translate(0, 0, 2.3);
  pool.material.color.setHex(0xff9a42);
  nightSet.add(pool);
  g.add(altar, halo, spill);
  const taka = [-1, 1].map(() => { const h = makeTakahari({ text: '念佛' }); nightSet.add(h); return h; });
  const goza = (w, d) => { const q = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), lam(0xa89a66)); a.receiveShadow = true; q.add(a); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, d), lam(0x2c3328)); e.position.x = s * (w / 2 - 0.03); q.add(e); } q.userData.touch = true; return q; };
  const matN = goza(4.6, 3.2), matD = goza(1.7, 3.0);
  nightSet.add(matN); daySet.add(matD);
  const crowd = CROWD.map((_, i) => { const f = rigFigure({ role: ['onna', 'chonin', 'hyakusho', 'shonin', 'onna'][i], id: 61 + i * 3, seed: [4, 0, 2, 5, 1][i], detail: i === 4 }); f.group.userData.label = `念仏の人${i + 1}`; nightSet.add(f.group); return f; });
  // 僧（守鶴）と提灯
  const monk = rigFigure({ role: 'bozu', id: 31, seed: 3 });
  monk.group.userData.label = '守鶴';
  g.add(monk.group);
  const lamp = makeChochin({ text: '' }), pose0 = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, rest = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  lamp.userData.touch = true;
  const lampGlow = glowSprite(0xffb050, 1.3, 0.55);
  lamp.userData.swing.add(lampGlow);
  lampGlow.position.y = -0.29;
  for (const o of [lamp, ...taka]) o.traverse((q) => { if (q.material?.emissive?.getHex() === 0x9e4716) q.material.emissive.setHex(0xd9823a); }); // 灯をともした紙
  const fork = new THREE.Group();
  const wood = lam(0x5b4027);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.9, 7).translate(0, 0.45, 0), wood);
  fork.add(post, ...[-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.15, 6).translate(0, 0.07, 0), wood); m.position.y = 0.88; m.rotation.z = s * 0.5; return m; }));
  fork.userData.touch = true;
  nightSet.add(fork);
  const tears = [0, 1, 2, 3].map(() => { const s = glowSprite(0xd8ecff, 0.075, 0); nightSet.add(s); return s; });
  const sh = shadowTextures(), shBody = flat(sh.body, 1.75, 3.0, 0), shTail = flat(sh.tail, 1.25, 1.5, 0);
  nightSet.add(shBody, shTail);
  // 朝の支度と、ムジナ・上人
  const mujina = rigFigure({ role: 'bozu', id: 31, seed: 3, skin: MUJINA_SKIN }), fur = wearMujina(mujina);
  mujina.group.userData.label = 'ムジナ';
  daySet.add(mujina.group);
  const abbot = rigFigure({ role: 'bozu', id: 32, seed: 1 });
  Object.assign(abbot.group.userData, { label: '上人', indoor: '本堂の向拝の下に座る' });
  g.add(abbot.group);
  const desk = makeFudeDai();
  desk.userData.touch = true;
  daySet.add(desk);
  const pen = makeFude();
  mujina.group.add(pen);
  const myogo = makeMyogo();
  myogo.group.userData.touch = true;
  daySet.add(myogo.group);
  const leaves = makeLeaves();
  daySet.add(leaves.mesh);
  const puffs = Array.from({ length: 7 }, () => { const s = glowSprite(0xe9e3d4, 1.4, 0); s.material.blending = THREE.NormalBlending; daySet.add(s); return s; });
  const M = 90, moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3).setUsage(THREE.DynamicDrawUsage));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(M * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ size: 0.1, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false; motes.userData.ghost = true;
  const aura = glowSprite(0xffd890, 2.6, 0);
  daySet.add(motes, aura);

  const lap = (s) => openHand(s, [s * 0.11, 0.3, 0.3], [-s * 0.35, -0.15, 1], [0, -1, 0]), knees = { R: lap(-1), L: lap(1) };
  const floor = (w) => ({ R: openHand(-1, [-0.11, 0.04, 0.46], [0.35, 0, 1], [0, -1, 0], { w }), L: openHand(1, [0.11, 0.04, 0.46], [-0.35, 0, 1], [0, -1, 0], { w }) });
  const mix = (a, b, k) => (k <= 0.001 ? a : k >= 0.999 ? b : { R: { ...b.R, p: b.R.p.map((v, i) => lerp(a.R.p[i], v, k)) }, L: { ...b.L, p: b.L.p.map((v, i) => lerp(a.L.p[i], v, k)) } });
  const E = new THREE.Euler(), v = new THREE.Vector3();
  return {
    group: g,
    look: (name) => (name === 'hand' ? pen.getWorldPosition(new THREE.Vector3()) : name === 'lamp' ? lamp.getWorldPosition(new THREE.Vector3()) : null),
    update(st, c) {
      const t = c.t, d = st.door, flick = 0.94 + 0.04 * Math.sin(t * 9) + 0.02 * Math.sin(t * 23);
      nightSet.visible = st.night;
      daySet.visible = !st.night;
      // 扉の奥と、こぼれる明かり
      c.put(altar, 0, 4.88, 1.84, 180);
      altar.visible = halo.visible = spill.visible = d > 0.01;
      altar.material.opacity = d;
      altar.material.color.setScalar(flick);
      c.put(halo, 0, 4.6, 1.9);
      halo.material.opacity = 0.34 * d * flick;
      c.put(spill, 0, 4.5, 0.03, 0);
      spill.material.opacity = 0.62 * d * flick;
      if (st.night) {
        taka.forEach((h, i) => c.put(h, i ? 3.1 : -3.1, 3.7, 0, 180, true));
        c.put(matN, -1.05, -1.2, 0.012, 0, true);
        crowd.forEach((f, i) => {
          const q = st.crowd[i];
          c.put(f.group, CROWD[i][0], CROWD[i][1], 0.02, 4 - 2 * i, true);
          f.set({ stance: 'seiza', depth: 1, look: q.look, nod: q.nod * (1 - Math.abs(q.look) * 0.6), bow: 0.35, hands: pray(1) });
        });
      }
      // 僧: 提灯を提げて歩き、又木に預けて、座って祈る（夜）／ 上人の前に座る（朝）
      const m = st.come;
      monk.group.visible = st.night || !st.guest.mujina;
      lamp.visible = st.night;
      if (st.night) {
        c.put(monk.group, m.s.x, m.s.y, 0, m.s.yaw, true);
        const walkHand = { p: [-0.25, 0.98, 0.34], axis: [0, 0.22, 1] };
        const motion = { travel: m.s.travel, stride: m.s.stride, stance: m.sit > 0 ? 'seiza' : undefined, depth: m.sit, nod: 0.15 + 0.6 * m.bow + 0.12 * m.sob * Math.sin(t * 7), bow: 1.5 * m.bow + 0.16 * m.sob * Math.sin(t * 7) };
        monk.set({ ...motion, hands: { R: walkHand } });
        monk.carry(lamp, 'R');
        monk.group.updateMatrixWorld(true);
        if (m.rest > 0) { // 手の提灯を、又木の上へ
          lamp.updateWorldMatrix(true, false);
          lamp.matrixWorld.decompose(pose0.p, pose0.q, v);
          const [fx, fy] = c.at(FORK[0], FORK[1]);
          rest.p.set(fx, c.groundAt(fx, fy) + FORK[2], -fy);
          rest.q.setFromEuler(E.set(-0.1, Math.PI - ((c.stage[2] + POLE) * Math.PI) / 180, 0, 'YXZ'));
          rest.p.addScaledVector(v.set(0, 0, 1).applyQuaternion(rest.q), -0.12);
          pose0.p.lerp(rest.p, m.rest); pose0.q.slerp(rest.q, m.rest);
          g.add(lamp);
          lamp.position.copy(pose0.p); lamp.quaternion.copy(pose0.q);
          const reach = 1 - m.leave;
          const hands = m.pray > 0.01 ? pray(m.pray) : reach > 0.01 ? { R: monk.grab(lamp, { R: 'right' }, reach).R } : undefined;
          monk.set({ ...motion, hands });
        }
        hang(lamp.userData.swing, 0.09 * m.s.stride * Math.sin(m.s.travel * 4.6), 0.05 * m.s.stride * Math.sin(m.s.travel * 2.3 + 1));
        lampGlow.material.opacity = 0.5 * flick;
        lamp.userData.lamp.getWorldPosition(v);
        const dx = v.x - c.stage[0], dn = -v.z - c.stage[1], a = (c.stage[2] * Math.PI) / 180;
        if (st.hall < 0.01) c.lamp(dx * Math.cos(a) - dn * Math.sin(a), dx * Math.sin(a) + dn * Math.cos(a), v.y - c.baseZ, 11 * (1 - st.hung) * flick, { color: 0xffa550, reach: 11 });
        else c.lamp(0.9, 1.9, 1.9, 30 * st.hall * flick, { color: 0xffb468, reach: 13 });
        c.put(pool, FORK[0] - 0.33, FORK[1] + 0.3, 0.03, 0, true);
        pool.material.opacity = 0.75 * st.hung * flick;
        c.put(fork, FORK[0], FORK[1], 0, POLE, true);
        // 涙
        tears.forEach((s, i) => {
          const u = ((t - 11.9) / 1.5 + i * 0.27) % 1, side = i % 2 ? 0.045 : -0.045;
          monk.group.localToWorld(v.set(side, 0.78 - 0.55 * u * u, 0.24 + 0.03 * u));
          s.position.copy(v);
          s.material.opacity = m.sob * (u < 0.85 ? 0.9 : 0);
        });
        // 影は、扉の明かりの反対の側へ伸びる
        const back = -17; // 絵の板は、置いた向きの後ろへ伸びる
        c.put(shBody, SEAT[0], SEAT[1] + 0.05, 0.035, back, true);
        c.put(shTail, SEAT[0] + 0.45, SEAT[1] - 0.35, 0.035, back - 42 + 9 * Math.sin(t * 1.6), true);
        shBody.material.opacity = 0.62 * st.shadow * flick;
        shTail.material.opacity = 0.62 * st.shadow * flick;
      }
      // 上人
      const ab = st.abbot;
      if (st.night) {
        c.put(abbot.group, ABBOT_NIGHT[0], ABBOT_NIGHT[1], 0.0, 118, true);
        abbot.set({ stance: 'seiza', depth: 1, look: -0.55 * ab.look, nod: 0.25 * (1 - ab.look), hands: pray(1) });
        return;
      }
      c.put(abbot.group, ABBOT[0], ABBOT[1], 0.02 * (1 - ab.stand), 180, true);
      const L = st.lift, [ey, ez] = L ? [L.y, L.z] : edgeAt(st.pen.sw), local = (side) => ({ p: [side * 0.13, ez + 0.0 - 0.02 * (1 - ab.stand), ABBOT[1] - ey], axis: [side * 0.3, 1, 0.2], hold: 'pinch', w: ab.hold });
      const hands = ab.hold > 0.01 ? { R: local(-1), L: local(1) } : ab.fright > 0.01
        ? { R: openHand(-1, [-0.27, 1.32, 0.34], [0, 1, 0.1], [0, 0, 1], { w: ab.fright, chest: true }), L: openHand(1, [0.27, 1.26, 0.33], [0, 1, 0.1], [0, 0, 1], { w: ab.fright, chest: true }) } : knees;
      abbot.set({ stance: ab.stand < 1 ? 'seiza' : undefined, depth: 1 - ab.stand, bow: 1.7 * ab.bow, stoop: 0.72 * ab.reach + 0.16 * ab.peer - 0.22 * ab.fright, nod: 0.55 * ab.peer + 0.25 * ab.stand - 0.2 * ab.fright, hands });
      // 朝の、客の側
      c.put(matD, 0, 1.45, 0.012, 0, true);
      c.put(desk, 0, 1.13, 0.02, 180, false);
      const q = st.guest;
      if (!q.mujina) {
        c.put(monk.group, WRITER[0], WRITER[1], 0.02, 0, true);
        monk.set({ stance: 'seiza', depth: 1, bow: 2.2 * q.bow, nod: 0.3 * q.bow, hands: knees });
      }
      const f = mujina;
      f.group.visible = q.mujina && q.a > 0.01;
      const P = st.pen, tx = P.tip[0] * SHEET.size, ty = DESK.write - (P.tip[1] - 0.5) * SHEET.size; // 筆の先（舞台の右・前）
      if (f.group.visible) {
        c.put(f.group, WRITER[0], WRITER[1], 0.02, 0, true);
        const dip = P.at; // 硯の上 → 紙の上
        const sx = lerp(tx, 0.247, dip), sy = lerp(ty, 1.13, dip), sz = lerp(DESK.h + P.up, 0.33 + 0.02 * Math.sin(t * 9), dip) + 0.1 * Math.sin(Math.PI * dip);
        pen.visible = q.write > 0.02;
        pen.position.set(-sx, sz + 0.131 - 0.02, sy - WRITER[1]);
        pen.rotation.set(-0.16, 0, 0.1);
        const w = q.write, bow = 2.0 * q.thank;
        const hold2 = { ...f.grab(pen, { R: 'right' }, w), L: openHand(1, [0.14, DESK.h, 0.34], [-0.7, 0, 1], [0, -1, 0], { w }) };
        const rot = 0.32 * w;
        f.set({ stance: 'seiza', depth: 1, stoop: rot, nod: 0.75 * w + 0.12 * w * Math.sin(t * 5.2), bow: bow + 0.2 * q.pray, look: 0.1 * w * Math.sin(t * 2.6), hands: q.pray > 0.01 ? pray(q.pray) : w > 0.01 ? hold2 : knees });
        fur.tail.rotation.set(-0.1 + 0.06 * Math.sin(t * 2.7), 0.3 * q.tail, 0.12 * q.tail);
        fade(f.group, q.a);
      }
      desk.userData.brush.visible = !pen.visible || !q.mujina;
      c.put(myogo.group, 0, 0, 0, 0);
      myogo.set({ sw: P.sw, ink: st.ink, lift: st.lift, shine: st.shine, sway: st.sway });
      // 変わる瞬間
      c.put(leaves.mesh, WRITER[0], WRITER[1], 0, 0);
      leaves.set(st.leaves);
      puffs.forEach((s, i) => {
        s.visible = st.puff > 0.01;
        if (!s.visible) return;
        const a = i * 0.9, r = 0.15 + 0.5 * (1 - st.puff) * (0.6 + 0.4 * hash(i));
        c.put(s, WRITER[0] + r * Math.cos(a), WRITER[1] + r * Math.sin(a), 0.3 + 0.15 * i + 0.25 * (1 - st.puff));
        s.material.opacity = 0.6 * st.puff;
        s.scale.setScalar(1.0 + 0.9 * (1 - st.puff));
      });
      // 光の粒になって、のぼる
      const on = st.motes > 0 && st.motes < 1.15;
      motes.visible = aura.visible = on;
      if (on) {
        const pp = moteGeo.attributes.position, pc = moteGeo.attributes.color, [wx, wy] = c.at(...WRITER);
        for (let i = 0; i < M; i++) {
          const u = clamp01(st.motes * 1.5 - 0.5 * hash(i)), a = hash(i * 3) * 6.283 + 2.2 * u, r = (0.08 + 0.26 * hash(i * 5)) * (1 + 1.2 * u);
          pp.setXYZ(i, wx + Math.cos(a) * r, c.baseZ + lerp(0.1, 1.05, hash(i * 7)) + 2.6 * u * u * (0.5 + hash(i * 11)), -wy + Math.sin(a) * r);
          const k = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.8 * (0.7 + 0.3 * Math.sin(t * 6 + i)) : 0;
          pc.setXYZ(i, k, 0.82 * k, 0.45 * k);
        }
        pp.needsUpdate = pc.needsUpdate = true;
        c.put(aura, WRITER[0], WRITER[1], 0.65 + 0.8 * clamp01(st.motes));
        aura.material.opacity = 0.75 * Math.sin(Math.PI * clamp01(st.motes * 1.1));
      }
    },
  };
}

export default {
  act: 'mujina',
  info: { dur: DUR, season: 'haru', stage: [-1040.7, 134.76, 288.9], ref: { a: [-1049.3, 137.7], yaw: 71.1 }, reach: 1.2, clear: [[-1040.7, 134.76, 26]] },
  state, cam, hero, build,
};
