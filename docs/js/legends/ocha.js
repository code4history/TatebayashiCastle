// お茶のおばあさん・咳の願掛け（『たてばやしの民俗』102 頁ほか）。大手門の外の堀端の、愛宕神の小さな祠。風邪（咳）の神様として慕われ、風邪をひいた人は茶を断って祈り、治ると茶碗を上げた。
// 祠の名のとおりの、お茶のおばあさんが、湯気の中から現れて、咳をする子をなでる。
// 舞台は、祠の前。原点 = 祠の前 1.3 m、x = 西（堀と柵の側）、y = 南（広場の側）。祠は y −1.3・石の台の上の面は 0.45 m・台の前の縁は y −0.8。
//
// 筋（秒。A = 祠に着く時刻・MORN = 朝）: 0〜A 風の強い夕暮れ。母に手を引かれ、咳をする子が、ゆっくり来る。途中で手を離して咳き込み、母が後ろから背をさする ／ A〜A+3 並んで座り、手を合わせる ／
//   A+2.5〜A+11 祠が温かく光り、湯気の中から、おばあさんが現れて、子の頭をなでる。子が見上げる。母は目を閉じて祈っていて、気づかない ／
//   MORN〜 よく晴れた朝。子が茶碗を両手で抱えて走って来て、供える ／ MORN+9〜 おばあさんが祠のわきで、うまそうに茶をすする。子が手を振る
// カメラは、夕は東から（夕空と堀を背に、3 人を横から）・朝は南から（堀の水を背に）。西は柵、東は石垣なので、その間に収める
import * as THREE from 'three';

import { clamp01, hash, hold, lerp, rise, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { glowSprite, glowTexture } from '../legend_kit.js';
import { cup } from '../legend_props.js';
import { openHand, pray, rigFigure } from '../legend_rig.js';

const SHRINE = [0, -1.3], SHELF = 0.45;
const KO = [-0.05, 0.42], HAHA = [0.76, 0.84]; // 座る所
const OFFER = [-0.14, -0.83]; // 茶碗を供える所（石の台の縁）
const BABA = [0.03, -0.02], BABA2 = [0.98, -0.5]; // おばあさんの立つ所（夕）・座る所（朝）

// ---- 夕暮れ: 風邪の子に合わせて、ゆっくり歩く
// 手をつないで来て、子は手を離して 2 歩先で咳き込む。母は、その後ろへ回って背をさする
const koIn = walker({ at: [6.3, 2.92], t: 0.1 }, [{ go: [[4.05, 2.42]], speed: 0.86 }, { mark: '咳' }, { wait: 2.5 }, { mark: '歩く' }, { go: [[2.2, 1.75], [0.5, 1.25], KO], speed: 0.95, r: 0.7 }, { face: 180 }, { mark: '着く' }]);
const hahaIn = walker({ at: [6.32, 2.44], t: 0.1 }, [{ go: [[5.2, 2.18]], speed: 0.86 }, { go: [[4.5, 2.43]], speed: 0.9 }, { face: [4.05, 2.42] }, { until: koIn.marks['歩く'] + 0.1 }, { go: [[2.8, 1.92], [1.25, 1.5], HAHA], speed: 0.86, r: 0.6 }, { face: 180 }]);
const COUGH = koIn.marks['咳'], A = koIn.marks['着く'], LETGO = COUGH - 1.45;
const MORN = Math.round((A + 12) * 10) / 10, DUR = MORN + 19.5;
// ---- 朝: 子は走って来る
const koRun = walker({ at: [7.4, 3.1], t: MORN - 0.4 }, [{ go: [[2.6, 1.9], [0.5, 0.95], [-0.14, -0.43]], speed: 2.8, run: true, r: 0.9 }, { face: 180 }, { mark: '着く' }, { until: MORN + 9.6 }, { face: 128 }]);
const hahaRun = walker({ at: [8.6, 4.4], t: MORN + 0.2 }, [{ go: [[4.4, 3.1], [2.4, 1.5], [1.5, 0.5]], speed: 1.5, r: 1.0 }, { face: [0, -1.3] }, { mark: '着く' }]);
const PUT = koRun.marks['着く'];

/** 咳: 時刻 t0 から、続けて n 回。体が前へ折れる量。 */
const cough = (t, t0, n = 3) => { let s = 0; for (let i = 0; i < n; i++) { const u = (t - t0 - i * 0.48) / 0.42; if (u > 0 && u < 1) s = Math.max(s, Math.sin(Math.PI * u) ** 0.7 * (1 - u * 0.4)); } return s; };

function state(t) {
  const eve = t < MORN, m = t - MORN, a = t - A, c = eve ? cough(t, COUGH + 0.15, 4) + cough(t, 1.0, 2) * 0.7 + cough(t, COUGH + 4.6, 2) * 0.8 + cough(a, 2.7, 3) : 0;
  const held = hold(t, -1, 0, LETGO, LETGO + 0.35);
  return {
    fade: hold(t, 0, 1.0, DUR - 1.6, DUR),
    sky: eve ? { dusk: 0.88, night: 0.5 * hold(a, -2, 3, 30, 31) } : { dawn: 0.32 * (1 - rise(m, 1.5, 11.5)) },
    eve, wind: eve ? 1 : 0.25,
    ko: eve ? {
      s: koIn(t), sit: rise(a, 0, 1.0), cough: c, hunch: hold(t, COUGH - 0.1, COUGH + 0.25, COUGH + 2.0, COUGH + 2.6), // 体を折って咳き込む
      mouth: clamp01(hold(t, 0.8, 1.05, 1.9, 2.3) + hold(t, COUGH, COUGH + 0.3, COUGH + 2.0, COUGH + 2.4) + hold(t, COUGH + 4.4, COUGH + 4.7, COUGH + 5.5, COUGH + 5.9) + hold(a, 2.45, 2.7, 4.1, 4.5)),
      pray: hold(a, 0.9, 1.5, 2.2, 2.5), up: hold(a, 4.6, 5.5, 9.2, 10.0), hand: held, chest: hold(a, 9.0, 9.7, 11.2, 12), turn: hold(a, 9.9, 10.6, 30, 31),
    } : {
      s: koRun(t), sit: 0, crouch: hold(t, PUT, PUT + 0.6, MORN + 8.7, MORN + 9.5), bowl: 1 - rise(t, PUT + 1.25, PUT + 1.5), reach: hold(t, PUT + 0.35, PUT + 1.15, PUT + 1.45, PUT + 2.0),
      pray: hold(t, PUT + 2.0, PUT + 2.6, MORN + 8.1, MORN + 8.7), bow: hold(t, PUT + 2.9, PUT + 3.6, PUT + 4.4, PUT + 5.2), wave: hold(m, 11.7, 12.2, 16.1, 16.7), look: rise(m, 9.5, 10.3),
    },
    haha: eve ? {
      s: hahaIn(t), sit: rise(a, 0.2, 1.3), rub: hold(t, COUGH + 0.3, COUGH + 0.8, COUGH + 2.1, COUGH + 2.5), pray: rise(a, 1.3, 2.0) * (1 - rise(a, 10.2, 10.8)), bow: hold(a, 2.0, 3.0, 9.2, 10.2), hand: held, turn: hold(a, 10.3, 11.0, 30, 31),
    } : { s: hahaRun(t), sit: 0, pray: hold(m, 7.4, 8.2, 15.4, 16.2), bow: hold(m, 8.4, 9.3, 10.4, 11.4), look: hold(m, 12.2, 12.9, 60, 61) },
    // おばあさん
    baba: eve
      ? { a: hold(a, 3.1, 5.0, 9.3, 11.0), stroke: hold(a, 4.8, 5.6, 8.3, 9.0), lean: hold(a, 4.4, 5.4, 9.0, 10.0), nod: 0.35 + 0.2 * Math.sin(t * 1.9) }
      : { a: hold(m, 8.6, 10.2, 60, 61), sip: hold(m, 11.1, 12.0, 13.2, 14.0), nod: hold(m, 14.3, 14.8, 15.0, 15.5) + hold(m, 15.5, 15.9, 16.1, 16.6) },
    glow: eve ? hold(a, 1.6, 4.2, 9.6, 11.6) : 0.35 * hold(m, 8, 10, 60, 61),
    steam: eve ? hold(a, 2.5, 3.9, 10.2, 11.8) : hold(t, PUT + 1.6, PUT + 2.6, 60, 61),
    offered: !eve && t > PUT + 1.45,
  };
}

const cam = shots([
  { t: 0, at: [4.8, 2.2, 0.9], dist: 8.0, az: 334, el: 7, lens: 1.65 },
  { t: COUGH - 0.2, at: [4.24, 2.38, 0.68], dist: 5.2, az: 326, el: 6, lens: 2.6 },
  { t: COUGH + 2.4, at: [4.2, 2.36, 0.66], dist: 5.0, az: 323, el: 6, lens: 2.75 }, // 咳き込む子と、背をさする母
  { t: A - 2.2, at: [1.4, 1.3, 0.7], dist: 5.6, az: 312, el: 8, lens: 1.9 },
  { t: A + 1.2, at: [0.25, 0.1, 0.62], dist: 4.6, az: 298, el: 9, lens: 1.95 },
  { t: A + 4.2, at: [0.14, 0.0, 0.72], dist: 4.2, az: 290, el: 8, lens: 2.05 }, // 夕空と堀を背に、3 人を横から
  { t: A + 7.4, at: [0.1, 0.06, 0.74], dist: 3.8, az: 286, el: 7, lens: 2.35 },
  { t: A + 10.2, at: [0.2, 0.22, 0.62], dist: 4.2, az: 289, el: 8, lens: 2.1 },
  { t: MORN, at: [3.2, 1.8, 0.8], dist: 7.4, az: 344, el: 7, lens: 1.6, cut: true },
  { t: MORN + 2.6, at: [1.0, 0.5, 0.66], dist: 5.6, az: 336, el: 9, lens: 1.7 },
  { t: MORN + 4.9, at: [-0.05, -0.5, 0.55], dist: 3.7, az: 321, el: 14, lens: 1.95 }, // 供える手もと
  { t: MORN + 8.0, at: [0.15, -0.35, 0.62], dist: 4.1, az: 326, el: 10, lens: 1.8 },
  { t: MORN + 11.5, at: [0.46, -0.35, 0.64], dist: 4.0, az: 331, el: 7, lens: 1.95 }, // 堀の水を背に、茶をすするおばあさん
  { t: MORN + 15.3, at: [0.46, -0.3, 0.7], dist: 4.3, az: 334, el: 7, lens: 1.85 },
  { t: DUR, at: [0.9, -0.4, 1.5], dist: 10, az: 340, el: 9, lens: 1.35 },
]);
function hero(t) {
  if (t < A - 1.5) { const s = koIn(t); return { at: [s.x, s.y, 0.8] }; }
  if (t < MORN - 0.6) return { at: [KO[0] + 0.05, 0.2, 0.75] };
  if (t < MORN + 0.2) return null;
  if (t < MORN + 3.4) { const s = koRun(t); return { at: [s.x, s.y, 0.7] }; }
  return { at: [t < MORN + 9 ? 0 : 0.45, -0.4, 0.65] };
}

// ---------------------------------------------------------------- 形
/** 頭の、黒い髪を白髪にする。 */
function silver(f) {
  const parts = f.mesh.geometry.userData.parts, i = parts.findIndex((p) => p.name === 'head'), a = parts[i].start / 3, b = (parts[i + 1]?.start ?? f.base.attributes.position.count * 3) / 3;
  for (const geo of [f.base, f.mesh.geometry]) {
    const c = geo.attributes.color;
    for (let k = a; k < b; k++) if (c.getX(k) + c.getY(k) + c.getZ(k) < 0.22) c.setXYZ(k, 0.62, 0.6, 0.57);
    c.needsUpdate = true;
  }
}
/** 頭のてっぺん（体の局所）。 */
function crown(f) {
  const parts = f.mesh.geometry.userData.parts, i = parts.findIndex((p) => p.name === 'head'), p = f.mesh.geometry.attributes.position;
  let y = -9, x = 0, z = 0;
  for (let k = parts[i].start / 3, e = (parts[i + 1]?.start ?? p.count * 3) / 3; k < e; k += 2) if (p.getY(k) > y) { y = p.getY(k); x = p.getX(k); z = p.getZ(k); }
  return new THREE.Vector3(x, y, z);
}
/** 落ち葉（風に流れる。時刻だけで決まる）。 */
function makeLeaves(n) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.05); s.quadraticCurveTo(0.04, 0, 0, 0.06); s.quadraticCurveTo(-0.04, 0, 0, -0.05);
  const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(s, 3), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), O = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, col.setHex([0x9a6a2a, 0x8a4a22, 0xa98432, 0x6f5a2a][i % 4]));
  m.frustumCulled = false; m.userData.ghost = true;
  return { mesh: m, set(t, k, c) {
    for (let i = 0; i < n; i++) {
      const T = 5 + 3 * hash(i), u = (t / T + hash(i * 3)) % 1, x = 8 - 13 * u, y = -0.2 + 6 * hash(i * 7) + 0.7 * Math.sin(u * 9 + i), hop = Math.abs(Math.sin(u * (9 + 6 * hash(i * 5)) + i)) * (0.15 + 0.7 * hash(i * 9));
      const [wx, wy] = c.at(x, y);
      O.position.set(wx, c.groundAt(wx, wy) + 0.03 + hop * k, -wy); O.rotation.set(u * 31 + i, u * 17, i); O.scale.setScalar(k * Math.min(1, 8 * u, 8 * (1 - u)) + 0.001); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  } };
}

function build() {
  const g = new THREE.Group();
  const mk = (o, label) => { const f = rigFigure(o); f.group.userData.label = label; g.add(f.group); return f; };
  const ko = mk({ role: 'kodomo', id: 7, seed: 4 }, '子'), haha = mk({ role: 'onna', id: 64, seed: 1 }, '母');
  const baba = mk({ role: 'onna', id: 69, seed: 3 }, 'おばあさん');
  silver(baba);
  baba.group.scale.setScalar(0.94);
  Object.assign(baba.group.userData, { ghost: true, indoor: true, air: true, close: true });
  const spirit = new THREE.MeshLambertMaterial({ vertexColors: true, map: baba.mesh.material.map, transparent: true, opacity: 0, color: 0xfff0d8, emissive: 0xffb060, emissiveIntensity: 0.3 });
  baba.group.traverse((o) => { if (o.isMesh) { o.material = spirit; o.castShadow = false; o.renderOrder = 2; } });
  const bowl = cup(), offered = cup(), tea = cup();
  for (const b of [bowl, offered, tea]) { b.scale.setScalar(1.3); b.userData.touch = true; }
  ko.group.add(bowl); g.add(offered); baba.group.add(tea);
  tea.material = tea.material.clone(); Object.assign(tea.material, { transparent: true, emissive: new THREE.Color(0xffc070), emissiveIntensity: 0.35 });
  const halo = glowSprite(0xffc070, 2.4, 0), inner = glowSprite(0xffd89a, 0.8, 0);
  g.add(halo, inner);
  const puffs = Array.from({ length: 16 }, () => { const s = glowSprite(0xfff4e4, 0.6, 0); s.material.blending = THREE.NormalBlending; g.add(s); return s; });
  const leaves = makeLeaves(26);
  g.add(leaves.mesh);
  // なでた手から、子に降る光の粒
  const N = 26, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.05, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; dust.userData.ghost = true;
  g.add(dust);

  const v = new THREE.Vector3();
  const lap = (h, s) => openHand(s, [s * 0.1 * h, 0.29 * h, 0.28 * h], [-s * 0.35, -0.15, 1], [0, -1, 0]);
  /** 2 人の間の点（世界）を、それぞれの体の局所に直して、手を出す。 */
  const local = (f, p) => { f.group.updateMatrixWorld(true); return f.group.worldToLocal(p.clone()); };
  return {
    group: g,
    look: (name) => (name === 'hand' ? offered.getWorldPosition(new THREE.Vector3()) : null),
    update(st, c) {
      const t = c.t, k = st.ko, m = st.haha, h = ko.spec.h;
      leaves.set(t, st.wind, c);
      c.put(ko.group, k.s.x, k.s.y, 0, k.s.yaw, true);
      c.put(haha.group, m.s.x, m.s.y, 0, m.s.yaw, true);
      // つないだ手
      let koL = null, hahaR = null;
      if (k.hand > 0.01) {
        const [wx, wy] = c.at((k.s.x + m.s.x) / 2, (k.s.y + m.s.y) / 2);
        v.set(wx, c.groundAt(wx, wy) + 1.03 * h, -wy);
        koL = { p: local(ko, v), axis: [0, 0.6, 1], w: clamp01(k.hand) }; hahaR = { p: local(haha, v), axis: [0, 0.4, 1], w: clamp01(m.hand) };
      }
      // 子
      if (st.eve) {
        const R = k.mouth > 0.01 ? { p: [-0.02, 1.36 * h, 0.13 * h], axis: [0.9, 0.5, 0.2], hold: 'fist', w: k.mouth, chest: true } : k.chest > 0.01 ? openHand(-1, [0.02, 1.15 * h, 0.16 * h], [1, 0.25, 0], [0, 0, -1], { w: k.chest, chest: true }) : undefined;
        const p = clamp01(k.pray), hands = p > 0.01 ? pray(p, 1.13 * h, 0.25 * h) : { R: R || (k.sit > 0.9 ? { ...lap(h, -1), w: 1 } : undefined), L: koL || (k.sit > 0.9 ? { ...lap(h, 1), w: 1 } : undefined) };
        ko.set({
          travel: k.s.travel, stride: k.s.stride * 0.85, stance: k.sit > 0.01 ? 'seiza' : undefined, depth: k.sit, stoop: 0.12 * (1 - k.sit) + 0.34 * k.hunch + 0.3 * k.cough, nod: 0.5 * k.cough + 0.25 * p * (1 - k.up) - 1.0 * k.up, bow: 0.5 * p * (1 - k.up),
          look: 0.75 * k.turn, hands: hands.R || hands.L ? Object.fromEntries(Object.entries(hands).filter(([, q]) => q)) : undefined,
        });
        bowl.visible = false;
      } else {
        ko.group.userData.touch = t > PUT - 0.3; // 祠の台のすぐ前に立つ（点検の升は 25 cm なので、触れて見える）
        const carry = 1 - k.reach;
        const [ox, oy] = c.at(...OFFER);
        v.set(ox, c.baseZ + SHELF + 0.06, -oy);
        const to = local(ko, v), y0 = 0.98 * h, z0 = 0.27 * h;
        bowl.visible = !st.offered;
        bowl.position.set(lerp(to.x, 0, carry), lerp(to.y - 0.055, y0 - 0.045, carry), lerp(to.z, z0, carry));
        const side = (s) => openHand(s, [bowl.position.x + s * 0.06, bowl.position.y + 0.045, bowl.position.z - 0.005], [-s * 0.25, 0.15, 1], [-s, 0, 0], { w: st.offered ? 1 - rise(t, PUT + 1.5, PUT + 2.0) : 1 });
        const p = clamp01(k.pray), wave = k.wave * 0.32 * Math.sin(t * 9);
        ko.set({
          travel: k.s.travel, stride: k.s.stride, run: k.s.run && k.s.v > 0.4, stance: k.crouch > 0.01 ? 'crouch' : undefined, depth: 0.6 * k.crouch, stoop: 0.8 * k.reach, nod: 0.1 * k.reach + 0.2 * p - 0.15 * k.look, bow: k.bow, look: 0.55 * k.look,
          hands: p > 0.01 ? pray(p, 1.13 * h, 0.25 * h) : k.wave > 0.01 ? { R: openHand(-1, [-0.27 * h + wave * 0.35, 1.55 * h, 0.2 * h], [wave, 1, 0], [0, 0, 1], { w: k.wave }) } : t < PUT + 2.0 ? { R: side(-1), L: side(1) } : undefined,
        });
      }
      offered.visible = st.offered;
      c.put(offered, OFFER[0], OFFER[1], SHELF, 20);
      // 母: 手を引く・背をさする・拝む
      let mh = hahaR ? { R: hahaR } : undefined;
      if (m.rub > 0.01) {
        ko.group.updateMatrixWorld(true);
        v.set(0.02, (1.1 + 0.1 * Math.sin(t * 6)) * h, -0.14 * h).applyMatrix4(ko.group.matrixWorld);
        const b = local(haha, v);
        mh = { R: openHand(-1, b, [0.35, 1, 0.1], [0.3, 0, 1], { w: m.rub }) };
      }
      haha.set({ travel: m.s.travel, stride: m.s.stride, stance: m.sit > 0.01 ? 'seiza' : undefined, depth: m.sit, stoop: 0.58 * (m.rub || 0), bow: m.bow, nod: 0.5 * (m.rub || 0) + 0.3 * m.pray, look: -0.8 * (m.turn || 0) + 0.3 * (m.look || 0), hands: m.pray > 0.01 ? pray(m.pray) : mh || (m.sit > 0.9 ? { R: { ...lap(1, -1) }, L: { ...lap(1, 1) } } : undefined) });
      // おばあさん
      const b = st.baba, a = b.a;
      baba.group.visible = a > 0.01;
      spirit.opacity = (st.eve ? 0.84 : 0.9) * a;
      spirit.emissiveIntensity = st.eve ? 0.2 : 0.12;
      if (a > 0.01) {
        if (st.eve) {
          c.put(baba.group, BABA[0], BABA[1], 0.02 + 0.03 * Math.sin(t * 1.3), Math.atan2(KO[0] - BABA[0], KO[1] - BABA[1]) * 57.3, true);
          ko.group.updateMatrixWorld(true);
          const top = crown(ko).applyMatrix4(ko.group.matrixWorld), sw = Math.sin(t * 2.6);
          const q = local(baba, top.clone().add(v.set(0, 0.03, 0))); q.z += 0.05 * sw; q.x += 0.02 * sw;
          baba.set({ stoop: 0.2 + 0.3 * b.lean, nod: b.nod, hands: { L: openHand(1, q, [-0.25, 0.05, 1], [0, -1, 0.1], { w: b.stroke }), R: { p: [-0.12, 1.02, 0.24], axis: [0.2, 1, 0], hold: 'fist', w: 1 } } });
          tea.position.set(-0.12, 0.98, 0.27); tea.rotation.set(0, 0, 0);
        } else {
          c.put(baba.group, BABA2[0], BABA2[1], 0.03, 298, true); // 子のほうへ
          const y = lerp(0.58, 0.95, b.sip), z = lerp(0.3, 0.19, b.sip);
          tea.position.set(0, y - 0.045, z); tea.rotation.set(-0.75 * b.sip, 0, 0);
          const s1 = (s) => openHand(s, [s * 0.055, y, z - 0.005], [-s * 0.3, 0.3, 1], [-s, 0, 0]);
          baba.set({ stance: 'seiza', depth: 1, stoop: 0.14 - 0.12 * b.sip, nod: 0.2 - 0.6 * b.sip + 0.9 * b.nod, hands: { R: s1(-1), L: s1(1) } });
        }
        tea.material.opacity = a;
      }
      // 祠の明かりと湯気
      c.put(inner, SHRINE[0], SHRINE[1] + 0.28, 0.85); inner.material.opacity = 0.85 * st.glow; inner.scale.setScalar(0.8 + 0.06 * Math.sin(t * 3));
      const src = st.eve ? BABA : BABA2;
      c.put(halo, src[0], src[1] - 0.1, st.eve ? 0.95 : 0.65); halo.material.opacity = 0.42 * st.glow * (0.4 + 0.6 * a);
      if (st.eve && st.glow > 0.02) c.lamp(-0.55, -0.62, 0.8, 3.0 * st.glow * (0.95 + 0.05 * Math.sin(t * 5)), { color: 0xffc078, reach: 7 });
      puffs.forEach((s, i) => {
        const T = 2.6 + 1.4 * hash(i), u = (t / T + hash(i * 3)) % 1, from = st.eve ? (i % 2 ? [SHRINE[0], SHRINE[1] + 0.4, 0.7] : [src[0], src[1], 0.3]) : i % 2 ? [OFFER[0], OFFER[1], SHELF + 0.08] : [src[0] - 0.22, src[1] + 0.12, 0.62];
        const wide = st.eve ? 0.36 : 0.09, big = st.eve ? 0.85 : 0.3;
        c.put(s, from[0] + wide * Math.sin(i * 2.1 + u * 3), from[1] + wide * Math.cos(i * 1.7 + u * 2), from[2] + (st.eve ? 1.3 : 0.6) * u);
        s.scale.setScalar(big * (0.4 + 0.9 * u));
        s.material.opacity = st.steam * (st.eve ? 0.2 : 0.3) * Math.sin(Math.PI * u) * (i % 2 || a > 0.02 ? 1 : 0.4);
      });
      // 光の粒
      const on = st.eve && b.stroke > 0.02, pp = geo.attributes.position, pc = geo.attributes.color;
      dust.visible = on;
      if (on) {
        const top = crown(ko).applyMatrix4(ko.group.matrixWorld);
        for (let i = 0; i < N; i++) {
          const u = (t / (1.5 + hash(i)) + hash(i * 5)) % 1, r = 0.08 + 0.2 * hash(i * 7), an = hash(i * 11) * 6.283 + u * 2;
          pp.setXYZ(i, top.x + Math.cos(an) * r, top.y + 0.1 - 0.6 * u, top.z + Math.sin(an) * r);
          const w = b.stroke * Math.sin(Math.PI * u); pc.setXYZ(i, w, 0.82 * w, 0.5 * w);
        }
        pp.needsUpdate = pc.needsUpdate = true;
      }
    },
  };
}

export default {
  act: 'ocha',
  info: { dur: DUR, season: 'fuyu', stage: [-215.6, -76, 180], ref: { a: [-215.6, -74.7], yaw: -8.8 }, reach: 0.9, clear: [[-215.6, -80, 14]] },
  state, cam, hero, build,
};
