// 伝説の景: 青梅天神の梅投げ（『館林の伝説』137〜138 頁「青梅天神由来」）。
// 左遷で京を出る菅原道真が、庭に咲き誇る満開の梅を詠み、楊枝に刺した梅の実を四方へ投げた。
// 投げた手から東へ飛び出した実をカメラがぴったり追いかけて空を渡り、白い雲と春の光の中で京から館林へ場面が移る。
// やがて上野国館林の地に落ちた実から芽が出て、立派な梅の木に育ち、花が咲き、青い実がなり、青梅天神の社とともに佇む。
import * as THREE from 'three';

import { FigureMesh } from '../figure_mesh.js';
import { shots } from '../legend_cam.js';
import {
  clamp01, hash, hold, lerp, prog, pulse, rise, sm,
} from '../legend_core.js';
import { add, ball, glowSprite, glowTexture, lam, rod } from '../legend_kit.js';
import { makeUmeTree } from '../legend_props.js';
import { rigFigure } from '../legend_rig.js';
import { FABRICS } from '../people_roles.js';

const DUR = 36;

const info = {
  dur: DUR, season: 'haru',
  stage: [-582.4, -299.6, 52], // 参道の南の、梅の木立の先。終わりは、花の向こうに、赤い絵馬殿
  ref: { a: [-587.3, -283.1], yaw: 72.65 },
  reach: 2.2,
  clear: [[-582.4, -299.6, 17]],
};

// 京の庭の道真の位置（境内の東寄り、カメラを南東に置いて北西の満開の梅と空だけを背負う）
const KYOTO_POS = [-2.0, 2.2];
const LAUNCH_AT = [-1.42, 2.25, 1.56]; // 10.0 秒に道真の右手から梅の実が離れる点
const LAND_AT = [0.0, 0.0, 0.06];      // 18.4 秒に館林・青梅天神の境内のまん中へ着地する点

/** 10.0〜18.4 秒に空を渡る東の梅の実の軌道（最高高度 29 m の白い雲の中を抜けて館林へ降りる）。 */
function plumFlight(t) {
  const t0 = 10.0, t1 = 18.4;
  if (t <= t0) return { x: LAUNCH_AT[0], y: LAUNCH_AT[1], z: LAUNCH_AT[2], u: 0 };
  if (t >= t1) return { x: LAND_AT[0], y: LAND_AT[1], z: LAND_AT[2], u: 1 };
  const u = (t - t0) / (t1 - t0);
  // 離脱直後（10.0〜10.6 秒）は手から放たれる姿がはっきり見えるよう少しゆったり立ち上げ、空高く弧を描いて館林へ降りる
  const s = sm(u);
  const arcX = Math.sin(Math.PI * u) * 14.5;
  const arcY = Math.sin(Math.PI * u) * 2.4;
  const x = lerp(LAUNCH_AT[0], LAND_AT[0], s) + arcX;
  const y = lerp(LAUNCH_AT[1], LAND_AT[1], s) + arcY;
  // 高度は 1.56 m → 最高 29.0 m（u=0.5 で雲の中）→ 0.06 m。離脱直後は緩やかに上昇させ手離れを見せる
  const z = lerp(LAUNCH_AT[2], LAND_AT[2], u) + 27.8 * Math.pow(Math.sin(Math.PI * u), 1.55);
  return { x, y, z, u };
}

/** 烏帽子（立烏帽子。黒漆の揉み烏帽子形、頭頂の上に乗せる）。 */
function makeEboshi() {
  const m = new FigureMesh(true);
  m.loft(0x1b191d, [
    [0.00, 0.084, 0.102, 0, -0.006],
    [0.05, 0.084, 0.100, 0, -0.008],
    [0.12, 0.068, 0.086, 0, -0.014],
    [0.19, 0.044, 0.070, 0, -0.020],
    [0.25, 0.020, 0.048, 0, -0.024],
    [0.28, 0.006, 0.024, 0, -0.026],
  ], { count: 14 });
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshPhongMaterial({
    vertexColors: true, specular: 0x3b3842, shininess: 32,
  }));
  mesh.castShadow = true;
  return mesh;
}

/** 詠歌の短冊（白和紙に金霞と淡い墨書）。 */
function makeTanzaku() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.32, 0.004), lam(0xf4ecda, { emissive: 0x262014, ei: 0.25 }));
  paper.position.y = 0.08;
  g.add(paper);
  // 金霞と墨の歌の筋
  const goldTop = new THREE.Mesh(new THREE.BoxGeometry(0.063, 0.055, 0.005), lam(0xd9b864));
  goldTop.position.set(0, 0.20, 0);
  g.add(goldTop);
  for (let i = 0; i < 2; i++) {
    const ink = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.16 - i * 0.03, 0.0055), lam(0x282420));
    ink.position.set(0.012 - i * 0.024, 0.07 - i * 0.01, 0);
    g.add(ink);
  }
  g.userData.grips = [{ name: 'left', p: new THREE.Vector3(0, -0.02, 0), axis: new THREE.Vector3(0, 1, 0), hold: 'pinch' }];
  g.userData.touch = true;
  return g;
}

/** 楊枝に刺した青い梅の実（手持ち・飛翔の両方で映える造形）。 */
function makePlumSkewer(scale = 1) {
  const g = new THREE.Group();
  const stick = rod(lam(0xd4b274), 0.007 * scale, 0.28 * scale, 0, 0.06 * scale, 0);
  const plumMat = new THREE.MeshPhongMaterial({
    color: 0x82b84a, specular: 0xdff6b2, shininess: 46, emissive: 0x2e4a14, emissiveIntensity: 0.35,
  });
  const plum = new THREE.Mesh(new THREE.SphereGeometry(0.052 * scale, 14, 12), plumMat);
  plum.scale.set(0.95, 1.08, 0.95);
  plum.position.set(0, 0.17 * scale, 0);
  const aura = glowSprite(0xe4ff9c, 0.42 * scale, 0.38);
  aura.position.set(0, 0.17 * scale, 0);
  aura.userData.ghost = true;
  g.add(stick, plum, aura);
  g.userData.grips = [{ name: 'right', p: new THREE.Vector3(0, -0.02 * scale, 0), axis: new THREE.Vector3(0, 1, 0), hold: 'pinch' }];
  g.userData.aura = aura;
  g.userData.touch = true;
  return g;
}

function state(t) {
  // 空の演出:
  // 京の場面（0〜14 秒）は淡い春の夕凪（dusk 0.25）→ 空の雲（13〜15.5 秒）を抜けて澄んだ館林の春の昼光へ
  const dusk = 0.24 * (1 - rise(t, 12.2, 15.2));
  const kyotoShow = t < 14.3; // 雲と光の中（14.3 秒）で京の道真・京の梅をスッと消して館林へ切り替える

  // 道真の所作（0〜10.5 秒）:
  // 0〜5.5 秒: 庭の満開の梅を見上げ、左手に短冊を掲げて歌を詠む
  // 5.5〜8.6 秒: 短冊を静かに胸へ下ろし、右手の楊枝に刺した青梅を目の前へ掲げて東の空を見つめる
  // 8.6〜10.0 秒: 大きく振りかぶって → 10.0 秒に東の空へ投げる！
  const recite = hold(t, 0.4, 1.2, 5.2, 6.2);
  const inspect = hold(t, 5.6, 6.6, 8.3, 8.9);
  const windup = hold(t, 8.6, 9.45, 9.75, 10.05);
  const followThrough = hold(t, 9.85, 10.15, 11.4, 12.5);
  const inHand = t < 10.0;

  // 飛ぶ梅の実（東へ飛ぶ主役の 1 粒 ＋ 北・南・西へ飛び去る 3 粒の光の粒）
  const flight = plumFlight(t);
  const flying = t >= 10.0 && t < 18.55;
  const others = [[-0.2, 1], [0.1, -1], [-1, 0.1]].map(([dx, dy], i) => {
    const u = clamp01((t - 10.0 - i * 0.08) / 3.4);
    const a = t >= 10.0 + i * 0.08 && u < 1 ? (1 - sm(prog(u, 0.45, 1))) : 0;
    return {
      x: LAUNCH_AT[0] + dx * 28 * u,
      y: LAUNCH_AT[1] + dy * 28 * u,
      z: LAUNCH_AT[2] + 15 * Math.sin(Math.PI * u) + 8 * u,
      a,
    };
  });

  // 空の上の白い雲と光（12.6〜16.2 秒、京 → 館林の場面転換）
  const cloudA = hold(t, 12.4, 13.6, 15.0, 16.4);
  const skyFlash = pulse(t, 14.3, 1.15);

  // 館林の地に落ちてからの成長（18.4〜36.0 秒）:
  // 18.4〜20.8: 着地の光の輪＋若芽が出る
  // 20.8〜26.0: 若木から立派な梅の木へ育つ
  // 24.8〜29.5: 満開の梅の花が咲き誇り、花びらが舞う
  // 28.4〜32.2: 花が落ち着き、枝いっぱいに青い梅の実がたわわに実る！
  const ringU = prog(t, 18.35, 20.6);
  const ringA = ringU > 0 && ringU < 1 ? Math.sin(Math.PI * ringU) * 0.85 : 0;
  const sprout = sm(prog(t, 18.8, 21.0));
  const grow = sm(prog(t, 20.8, 26.0));
  // 満開の花（24.4〜28.6 秒）→ 花吹雪とともにしっとりと散り、枝いっぱいに青い梅の実が鈴なりに現れる（28.0〜31.6 秒）
  const bloom = sm(prog(t, 24.4, 27.6)) * (1 - 0.86 * sm(prog(t, 28.4, 31.6)));
  const fruits = sm(prog(t, 28.0, 31.2));
  const petals = hold(t, 25.4, 27.0, 32.2, 34.4);
  const kyotoPetals = kyotoShow ? (1 - rise(t, 11.2, 13.5)) : 0;

  // 景の灯り（着地と芽吹き・満開の春光）
  const landGlow = pulse(t, 18.6, 1.6);
  const bloomGlow = hold(t, 25.4, 27.2, 31.0, 33.0) * 0.45;
  const lampPower = Math.max(landGlow * 28, bloomGlow * 20);

  return {
    sky: { dusk, night: 0, dawn: 0 },
    kyoto: {
      show: kyotoShow,
      recite,
      inspect,
      windup,
      followThrough,
      inHand,
      petals: kyotoPetals,
    },
    flight: {
      show: flying,
      ...flight,
      spin: (t - 10.0) * 7.5,
    },
    others,
    cloud: { a: cloudA, flash: skyFlash, at: [flight.x, flight.y, flight.z] },
    ring: { r: 0.2 + 2.2 * ringU, a: ringA },
    sprout,
    grow,
    bloom,
    fruits,
    petals,
    lamp: lampPower > 0.2 ? { x: 0, y: 0, z: lerp(0.5, 2.2, grow), power: lampPower, color: 0xfff0b8, reach: 14 } : null,
    fade: hold(t, 0, 1.0, DUR - 1.8, DUR),
  };
}

function plumAim(t) {
  const f = plumFlight(t);
  return [f.x, f.y, f.z];
}

// カメラ（1 本の途切れない流れ）:
// 0〜5.5 秒: 京の庭。短冊を詠む道真の顔と短冊へぐっと寄り（上半身が枠いっぱい）、舞い散る花びらとともに詠歌を捉える
// 5.5〜9.8 秒: 青梅を掲げる所作から投げる構えへかけてスッと引き、手から実が離れる瞬間を枝被りなくくっきり見せる
// 10.0〜18.4 秒: 投げた手から飛び出した青い梅の実を、カメラがすぐ脇でぴったり追いかけて空高く昇り（白い雲と光で京→館林へ転換）、
//               館林・青梅天神の境内中央へ舞い降りて着地するまで一息に追う！
// 18.4〜26.0 秒: 着地した若芽へ低く寄り（dist 3.6, lens 2.05）、若木→立派な梅の木へ伸びるのに合わせて見上げながら少し引く
// 26.0〜31.5 秒: 細かい花でうずまる満開の梅と花びら、そして枝にばらけて実る青い梅の実を望遠でじっくり見せる
// 31.5〜36.0 秒: 東やや南へゆっくり引き、青い実のなる梅の木と奥に佇む青梅天満宮の社殿・鳥居を 1 枚に収めて終える
const cam = shots([
  { t: 0, at: [-1.92, 2.22, 1.44], dist: 2.75, az: 118, el: 1.5, lens: 2.15 },
  { t: 3.6, at: [-1.88, 2.24, 1.46], dist: 2.38, az: 108, el: 0.5, lens: 2.28 },
  { t: 6.4, at: [-1.82, 2.24, 1.44], dist: 3.25, az: 124, el: 1.0, lens: 2.00 },
  { t: 8.8, at: [-1.58, 2.25, 1.48], dist: 4.55, az: 150, el: 1.5, lens: 1.82 },
  { t: 10.15, at: [-1.10, 2.28, 1.65], dist: 4.85, az: 166, el: 0.5, lens: 1.75 },
  { t: 11.4, at: plumAim, dist: 3.9, az: 174, el: -4.5, lens: 1.80 },
  { t: 14.2, at: plumAim, dist: 4.2, az: 184, el: 6.0, lens: 1.75 },
  { t: 17.6, at: plumAim, dist: 4.6, az: 202, el: 18.0, lens: 1.85 },
  { t: 19.6, at: [0.0, 0.0, 0.35], dist: 3.6, az: 206, el: 10.0, lens: 2.05 },
  { t: 24.5, at: [0.0, 0.0, 1.85], dist: 6.8, az: 204, el: 8.0, lens: 1.82 },
  { t: 28.4, at: [0.0, 0.0, 2.75], dist: 6.4, az: 202, el: 5.5, lens: 1.92 },
  { t: 31.2, at: [0.0, 0.0, 2.75], dist: 5.8, az: 200, el: 5.5, lens: 2.02 },
  { t: 33.8, at: [-3.4, -0.5, 2.25], dist: 12.2, az: 190, el: 9.5, lens: 1.48 },
  { t: 36.0, at: [-4.5, -0.7, 2.20], dist: 14.8, az: 186, el: 11.5, lens: 1.35 },
], { sigma: 0.42, follow: 0.42 });

function hero(t) {
  if (t < 9.9) return { at: [-1.9, 2.2, 1.35], facing: 88 };
  if (t < 18.6) return { at: plumAim(t), facing: null };
  if (t < 21.5) return { at: [0, 0, 0.3], facing: null };
  return { at: [0, 0, 1.8], facing: null };
}

function build() {
  const group = new THREE.Group();

  // ---- 京の場面: 菅原道真（立烏帽子＋白浅葱の狩衣風装束＋短冊＋楊枝の青梅）＋満開の梅の庭木 2 本
  const kyotoGroup = new THREE.Group();
  const michizane = rigFigure({
    role: 'chonin',
    id: 351,
    seed: 0,
    detail: true,
    dress: { key: 'michizane_kariginu', cloth: 0xe4e2d8, fabric: FABRICS.muji.band, tint: null, gain: 1, obi: 0x3b3556 },
  });
  michizane.group.userData.label = '菅原道真';
  // 頭頂の頂点番号を控え、立烏帽子を頭頂にピタッと乗せる
  const mPos = michizane.base.attributes.position;
  let mTopIdx = 0, mTopY = -Infinity;
  for (let i = 0; i < mPos.count; i++) {
    const y = mPos.getY(i);
    if (y > mTopY) { mTopY = y; mTopIdx = i; }
  }
  const eboshi = makeEboshi();
  eboshi.userData.touch = true;
  michizane.group.add(eboshi);

  const tanzaku = makeTanzaku();
  const handPlum = makePlumSkewer(1.25);
  michizane.group.add(tanzaku, handPlum);
  kyotoGroup.add(michizane.group);

  /**
   * 遠目にも枝が細かい梅花でうずまって見える軽量 5 弁花ジオメトリ（1 輪 10 三角形・頂点カラー付き）。
   * makeUmeTree の blossom と同じ白・薄紅・紅の 3 色に黄色の花芯を添える。
   */
  function makeLightBlossomGeo(petalHex) {
    const pos = [], col = [];
    const pc = new THREE.Color(petalHex);
    const cc = new THREE.Color(0xefbb59);
    const pushTri = (a, b, c, color, br = 1) => {
      pos.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) col.push(color.r * br, color.g * br, color.b * br);
    };
    const ctr = [0, 0.08, 0];
    for (let i = 0; i < 5; i++) {
      const a0 = (i * Math.PI * 2) / 5;
      const a1 = a0 - 0.56, a2 = a0 + 0.56;
      const l = [0.85 * Math.sin(a1), 0.16, 0.85 * Math.cos(a1)];
      const r = [0.85 * Math.sin(a2), 0.16, 0.85 * Math.cos(a2)];
      const tip = [1.05 * Math.sin(a0), 0.24, 1.05 * Math.cos(a0)];
      pushTri(ctr, l, tip, pc, 0.96);
      pushTri(ctr, tip, r, pc, 1.04);
    }
    // 中央の黄色の花芯（2 三角形）
    pushTri([-0.24, 0.22, -0.14], [0.24, 0.22, -0.14], [0, 0.26, 0.26], cc, 1.0);
    pushTri([0.24, 0.22, 0.14], [-0.24, 0.22, 0.14], [0, 0.26, -0.26], cc, 0.95);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  const lightBlossomGeos = [0xfff4ec, 0xec8da1, 0xffd4d8].map(makeLightBlossomGeo);
  const lightBlossomMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  /**
   * 梅の木の小枝に、いまの 40% ほどの小さな花を遠目に枝が花でうずまる密度（計 455 輪）でびっしり咲かせる仕掛け。
   * 既存の 70 輪は 40% スケールにし、小枝の根元〜先端まわりに軽量 5 弁花 385 輪を 3 色 InstancedMesh で足す。
   */
  function enrichUmeCrown(ume, seedBase = 1) {
    const { crown, flowers } = ume;
    const buckets = [[], [], []];
    const nTwigs = Math.floor(flowers.length / 2);
    const extraU = [-0.34, -0.16, 0.0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.84, 0.98, 1.10];
    for (let k = 0; k < nTwigs; k++) {
      const a = flowers[k * 2];
      const b = flowers[k * 2 + 1];
      for (let e = 0; e < extraU.length; e++) {
        const idx = k * extraU.length + e;
        const h1 = hash(seedBase * 131 + idx * 17);
        const h2 = hash(seedBase * 197 + idx * 29);
        const h3 = hash(seedBase * 251 + idx * 43);
        const h4 = hash(seedBase * 307 + idx * 53);
        const u = extraU[e] + (h1 - 0.5) * 0.12;
        const spread = e >= 8 ? 0.16 : 0.21;
        const px = lerp(a.x, b.x, u) + (h2 - 0.5) * spread;
        const py = lerp(a.y, b.y, u) + (h3 - 0.45) * spread;
        const pz = lerp(a.z, b.z, u) + (h4 - 0.5) * spread;
        const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(
          h1 * Math.PI * 2, h2 * Math.PI * 2, h3 * Math.PI * 2,
        ));
        const sc = 0.062 + 0.022 * h2; // 元の 0.18 の約 38〜45%
        const lag = ((idx * 0.173 + h1 * 0.25) % 1) * 0.62;
        buckets[idx % 3].push({ pos: new THREE.Vector3(px, py, pz), quat, sc, lag });
      }
    }
    const insts = buckets.map((list, bi) => {
      const im = new THREE.InstancedMesh(lightBlossomGeos[bi], lightBlossomMat, list.length);
      im.castShadow = false;
      im.userData.touch = true;
      crown.add(im);
      return { im, list };
    });
    const m4 = new THREE.Matrix4();
    const sv = new THREE.Vector3();
    let lastBloom = -1;
    function setBloom(bloomK) {
      if (Math.abs(bloomK - lastBloom) < 0.002) return;
      lastBloom = bloomK;
      flowers.forEach((flw, i) => {
        const k = clamp01((bloomK - flw.lag * 0.65) / 0.35);
        flw.f.visible = k > 0.01;
        flw.f.position.set(flw.x, flw.y, flw.z);
        // 元の 0.18 の 40%（満開時 0.066〜0.080）
        const target = 0.066 + 0.014 * hash(seedBase * 73 + i * 19);
        flw.f.scale.setScalar(0.014 + (target - 0.014) * k);
      });
      for (const { im, list } of insts) {
        im.visible = bloomK > 0.01;
        if (!im.visible) continue;
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          const k = clamp01((bloomK - it.lag * 0.65) / 0.35);
          const s = k > 0.01 ? (0.012 + (it.sc - 0.012) * k) : 0;
          sv.set(s, s, s);
          m4.compose(it.pos, it.quat, sv);
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      }
    }
    return { setBloom };
  }

  // 京の庭の満開の梅の 2 本（道真の西〜北西の奥に置き、0〜6 秒の寄りでは背景を細かい梅花で埋め、9〜10.5 秒の投擲ではカメラ前を横切らない）
  const kyotoTrees = [
    { pos: [-5.1, 2.8], yaw: 145, sc: 1.24 },
    { pos: [-4.4, 5.2], yaw: 38, sc: 1.18 },
  ].map((cfg, idx) => {
    const u = makeUmeTree();
    u.sproutG.visible = false;
    u.trunk.scale.set(1.25, 1.75, 1.25);
    u.crown.position.y = 1.08;
    u.crown.scale.setScalar(1.45 * cfg.sc);
    const enriched = enrichUmeCrown(u, 11 + idx * 7);
    enriched.setBloom(1.0);
    u.tree.userData.touch = true;
    kyotoGroup.add(u.tree);
    return { ...cfg, tree: u.tree };
  });
  group.add(kyotoGroup);

  // ---- 空を飛ぶ青い梅の実（主役 1 粒＋光の尾＋残り 3 方向への光の梅）
  const flyPlum = makePlumSkewer(1.0); // 飛翔中に手持ちサイズ（1.25）→ 空の中継サイズ（2.35）へ滑らかに移行
  flyPlum.userData.ghost = true;
  const flyTrail = Array.from({ length: 12 }, () => {
    const sp = glowSprite(0xefffac, 0.9, 0);
    sp.userData.ghost = true;
    group.add(sp);
    return sp;
  });
  const otherOrbs = [0, 1, 2].map(() => {
    const o = new THREE.Group();
    o.userData.ghost = true;
    o.add(ball(lam(0xdaf08c, { emissive: 0x9ec042, ei: 1 }), 0.22, 0.22, 0.22));
    o.add(glowSprite(0xf2ffb8, 1.5, 0.85));
    group.add(o);
    return o;
  });
  group.add(flyPlum);

  // ---- 空の白い雲と転換の光（京 → 館林）
  const cloudGroup = new THREE.Group();
  cloudGroup.userData.ghost = true;
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const sp = glowSprite(i % 3 === 0 ? 0xfff8e8 : 0xffffff, 7.5 + (i % 4) * 2.5, 0);
    sp.material.blending = THREE.NormalBlending;
    cloudGroup.add(sp);
    return sp;
  });
  const skyLight = glowSprite(0xfff6d4, 18.0, 0);
  cloudGroup.add(skyLight);
  group.add(cloudGroup);

  // ---- 館林の地に育つ青梅の御神木（芽 → 木 → 細かい花が枝をうずめる満開の梅 → 60% サイズの青い梅の実が枝にばらけて実る）
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32).rotateX(-Math.PI / 2), add(0xe8ffaa, 0.85));
  ring.userData.ghost = true;
  const ume = makeUmeTree();
  const { sproutG, tree, trunk, crown, branches, flowers } = ume;
  const tatebayashiBloom = enrichUmeCrown(ume, 53);
  sproutG.userData.touch = true;
  tree.userData.touch = true;

  // 青い梅の実（元の 60% ＝半径 0.043 m。同じ高さに輪にならず、全 35 小枝の根元〜先・上下へ立体的に 56 個ばらけて実る）
  const fruitMat = new THREE.MeshPhongMaterial({
    color: 0x6ab838, specular: 0xe6fcb8, shininess: 54, emissive: 0x1a360a, emissiveIntensity: 0.25,
  });
  const fruitGeo = new THREE.SphereGeometry(0.043, 10, 8);
  const fruitMeshes = [];
  const nTwigsT = Math.floor(flowers.length / 2);
  for (let k = 0; k < nTwigsT; k++) {
    const a = flowers[k * 2];
    const b = flowers[k * 2 + 1];
    // 枝ごとに 1〜2 個、枝の途中のばらけた位置と高さにぶら下げる
    const count = (k % 5 === 0) ? 1 : 2;
    for (let j = 0; j < count; j++) {
      const id = k * 2 + j;
      const h1 = hash(401 + id * 19);
      const h2 = hash(509 + id * 31);
      const h3 = hash(613 + id * 47);
      const u = j === 0 ? lerp(-0.18, 0.45, h1) : lerp(0.48, 1.05, h1);
      const m = new THREE.Mesh(fruitGeo, fruitMat);
      m.position.set(
        lerp(a.x, b.x, u) + (h2 - 0.5) * 0.14,
        lerp(a.y, b.y, u) - 0.04 + (h3 - 0.45) * 0.16,
        lerp(a.z, b.z, u) + (hash(719 + id * 59) - 0.5) * 0.14,
      );
      m.visible = false;
      crown.add(m);
      fruitMeshes.push({ m, lag: h2 * 0.45, sc: 0.85 + 0.30 * h3 });
    }
  }

  // 舞い散る梅の花びら（道真が詠む間も顔と短冊の手前・まわりに華やかに散りかかるよう 110 枚に増量）
  const NP = 110;
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const petalMat = new THREE.PointsMaterial({
    color: 0xffa6be, size: 0.19, map: glowTexture(), transparent: true, opacity: 0.94, depthWrite: false,
  });
  const petals = new THREE.Points(petalGeo, petalMat);
  petals.frustumCulled = false;
  petals.userData.ghost = true;

  group.add(ring, sproutG, tree, petals);

  return {
    group,
    look(name) {
      group.updateMatrixWorld(true);
      if (name === 'hand') return michizane.R.getWorldPosition(new THREE.Vector3());
      if (name === 'plum') return flyPlum.getWorldPosition(new THREE.Vector3());
      if (name === 'tree' || name === 'main') return tree.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.8, 0));
      return michizane.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.35, 0));
    },
    update(st, c) {
      const t = c.t;

      // 1. 景の灯り
      if (c.lamp && st.lamp && st.lamp.power > 0.1) {
        c.lamp(st.lamp.x, st.lamp.y, st.lamp.z, st.lamp.power, { color: st.lamp.color, reach: st.lamp.reach, follow: true });
      }

      // 2. 京の場面（道真と満開の梅の庭）
      const ky = st.kyoto;
      kyotoGroup.visible = ky.show;
      if (ky.show) {
        c.put(michizane.group, KYOTO_POS[0], KYOTO_POS[1], 0, 88, true);
        const k = michizane.spec.h;
        // 左手: 詠歌中は短冊を斜め前へ優雅に掲げ、投げる段では胸の前へ静かに添える
        const lp = [
          lerp(0.18, 0.27, ky.recite) * k,
          lerp(1.02, 1.26, ky.recite) * k,
          lerp(0.24, 0.34, ky.recite) * k,
        ];
        // 右手: 詠歌中は腰脇に控えて顔を隠さず → 青梅を顔の右横前へ掲げる → 後ろ上へ大きく振りかぶり → 東の空へ投げ放つ！
        let rx = -0.26, ry = 0.94, rz = 0.20, rAxis = [0, 1, 0];
        if (ky.inspect > 0.01) {
          rx = lerp(rx, -0.30, ky.inspect);
          ry = lerp(ry, 1.32, ky.inspect);
          rz = lerp(rz, 0.35, ky.inspect);
        }
        if (ky.windup > 0.01) {
          rx = lerp(rx, -0.28, ky.windup);
          ry = lerp(ry, 1.56, ky.windup);
          rz = lerp(rz, -0.14, ky.windup);
          rAxis = [0, 0.5, -0.85];
        }
        if (ky.followThrough > 0.01) {
          rx = lerp(rx, -0.12, ky.followThrough);
          ry = lerp(ry, 1.58, ky.followThrough);
          rz = lerp(rz, 0.44, ky.followThrough);
          rAxis = [0, 0.75, 0.65];
        }
        michizane.set({
          stoop: ky.followThrough * 0.14 - ky.windup * 0.12,
          nod: -ky.recite * 0.22 - ky.inspect * 0.12 - ky.followThrough * 0.30,
          look: -ky.recite * 0.22,
          hands: {
            L: { p: lp, axis: [0, 1, 0.15], hold: 'pinch' },
            R: { p: [rx * k, ry * k, rz * k], axis: rAxis, hold: 'pinch' },
          },
        });
        // 立烏帽子を頭頂（髷ごとすっぽり覆う深さ）にピタッと合わせる
        const headY = michizane.mesh.geometry.attributes.position.getY(mTopIdx);
        const headZ = michizane.mesh.geometry.attributes.position.getZ(mTopIdx);
        eboshi.position.set(0, headY - 0.115, headZ + 0.014);
        eboshi.rotation.x = (-ky.recite * 0.18 - ky.followThrough * 0.22);

        michizane.carry(tanzaku, 'L', 'left');
        handPlum.visible = ky.inHand;
        if (handPlum.visible) michizane.carry(handPlum, 'R', 'right');

        kyotoTrees.forEach((kt) => {
          c.put(kt.tree, kt.pos[0], kt.pos[1], 0, kt.yaw, true);
        });
      }

      // 3. 飛ぶ梅の実（楊枝つきの青梅＋光の尾＋残り 3 方向の実）
      const fl = st.flight;
      flyPlum.visible = fl.show;
      if (fl.show) {
        c.put(flyPlum, fl.x, fl.y, fl.z, 0, false);
        // 手から離れた瞬間（10.0 秒）は手持ちと同じ大きさ（1.25）で自然に離れ、空へ昇るにつれて 2.35 倍へ
        const flySc = lerp(1.25, 2.35, sm(prog(fl.u, 0.0, 0.22)));
        flyPlum.scale.setScalar(flySc);
        flyPlum.rotation.set(fl.spin * 0.7, fl.spin * 0.4, fl.spin);
        // 後ろへたなびく光の尾（時刻を少し遡って過去軌道に並べる）
        flyTrail.forEach((sp, i) => {
          const tp = t - (i + 1) * 0.055;
          sp.visible = tp >= 10.0;
          if (!sp.visible) return;
          const prev = plumFlight(tp);
          c.put(sp, prev.x, prev.y, prev.z, 0, false);
          const f = 1 - i / flyTrail.length;
          sp.scale.setScalar(0.85 * f + 0.15);
          sp.material.opacity = 0.55 * f * f;
        });
      } else {
        for (const sp of flyTrail) sp.visible = false;
      }

      st.others.forEach((o, i) => {
        const m = otherOrbs[i];
        m.visible = o.a > 0.02;
        if (!m.visible) return;
        c.put(m, o.x, o.y, o.z, 0, false);
        m.scale.setScalar(0.5 + 0.5 * o.a);
      });

      // 4. 空の上の白い雲と春の光（京 → 館林の場面転換）
      cloudGroup.visible = st.cloud.a > 0.01 || st.cloud.flash > 0.01;
      if (cloudGroup.visible) {
        const apex = plumFlight(14.3);
        clouds.forEach((sp, i) => {
          const ang = hash(i * 19) * Math.PI * 2;
          const rad = 1.5 + hash(i * 31) * 9.5;
          const ox = Math.cos(ang) * rad + Math.sin(t * 0.5 + i) * 0.8;
          const oy = Math.sin(ang) * rad;
          const oz = (hash(i * 47) - 0.5) * 6.5;
          c.put(sp, apex.x + ox, apex.y + oy, apex.z + oz, 0, false);
          sp.material.opacity = 0.48 * st.cloud.a;
        });
        c.put(skyLight, st.cloud.at[0], st.cloud.at[1], st.cloud.at[2], 0, false);
        skyLight.material.opacity = 0.42 * st.cloud.flash;
        skyLight.scale.setScalar(8 + 14 * st.cloud.flash);
      }

      // 5. 館林の地に落ちた後の芽吹き → 木の成長 → 満開の梅花 → たわわな青い梅の実
      ring.visible = st.ring.a > 0.02;
      if (ring.visible) {
        c.put(ring, 0, 0, 0.07, 0, true);
        ring.scale.setScalar(st.ring.r);
        ring.material.opacity = st.ring.a;
      }

      sproutG.visible = st.sprout > 0.02 && st.grow < 0.16;
      if (sproutG.visible) {
        c.put(sproutG, 0, 0, 0, 0, true);
        sproutG.scale.setScalar(Math.max(0.05, st.sprout * 1.4) * (1 - st.grow * 5.2));
      }

      tree.visible = st.grow > 0.02;
      if (tree.visible) {
        c.put(tree, 0, 0, 0, 12, true);
        const hgt = 0.35 + 2.65 * st.grow;
        trunk.scale.set(0.55 + 1.15 * st.grow, hgt, 0.55 + 1.15 * st.grow);
        crown.position.y = hgt * 0.62;
        crown.scale.setScalar(Math.max(0.05, st.grow) * 1.75);
        branches.forEach((br) => { br.b.visible = st.grow > 0.22; });
        tatebayashiBloom.setBloom(st.bloom);
        fruitMeshes.forEach((fr) => {
          const k = clamp01((st.fruits - fr.lag) / 0.45);
          fr.m.visible = k > 0.02;
          fr.m.scale.set(0.95 * fr.sc * k, 1.08 * fr.sc * k, 0.95 * fr.sc * k);
        });
      }

      // 花びら（京の庭で詠む間は道真の顔と短冊の手前・まわりへ斜めに散りかかり、館林では満開の梅から舞う）
      const pA = Math.max(st.petals, ky.petals * 0.96);
      petals.visible = pA > 0.02;
      if (petals.visible) {
        const pp = petalGeo.attributes.position.array;
        const cx = ky.show ? KYOTO_POS[0] + 0.35 : 0;
        const cy = ky.show ? KYOTO_POS[1] - 0.35 : 0;
        const rMax = ky.show ? 1.55 : 2.6;
        const hTop = ky.show ? 2.45 : 3.5;
        for (let i = 0; i < NP; i++) {
          const ph = ((t * 0.28 + hash(i * 19)) % 1 + 1) % 1;
          const a = i * 2.3 + t * 0.72;
          const rad = 0.18 + rMax * hash(i * 31) + ph * 0.55;
          const driftX = ky.show ? ph * 1.15 : 0;
          const [wx, wy] = c.at(cx + Math.cos(a) * rad + driftX, cy + Math.sin(a) * rad);
          pp[i * 3] = wx;
          pp[i * 3 + 1] = c.groundAt(wx, wy) + 0.45 + hTop * (1 - ph);
          pp[i * 3 + 2] = -wy;
        }
        petalGeo.attributes.position.needsUpdate = true;
        petalMat.opacity = 0.94 * pA;
      }
    },
  };
}

export default { act: 'aoume', info, state, cam, hero, build };
