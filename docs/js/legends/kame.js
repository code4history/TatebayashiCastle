// 伝説の景: 法泉寺の金の亀（『館林の伝説』149〜150 頁「変身した黄金造りの亀」）。
// 法泉寺の寺宝の黄金の亀は、よい出来事の前触れを示した。
// 大水の夜、提灯と手桶を手に水防へ駆け出す人々の隙に、黄金の亀が目を覚まし、本堂から這い出して水へ入り、
// 水面下に金の光を曳いて泳ぎ去る。やがて時が移り（夜明けの霧の沼）、光る亀を見つけた漁師が縄で引き上げて
// 両手に抱えると、眩い黄金と甲羅のてかりがすっと消え、動かぬ石の亀へ変わる。人々は驚き、顔を見合わせて手を合わせる。
import * as THREE from 'three';

import { makeTurtle } from '../legend_beasts.js';
import { shots } from '../legend_cam.js';
import {
  clamp01, hash, hold, lerp, prog, pulse, rise, sm, walker,
} from '../legend_core.js';
import { add, glowSprite, glowTexture, lam } from '../legend_kit.js';
import { makeSplash } from '../legend_props.js';
import { act, hang, openHand, place, pray, rigFigure } from '../legend_rig.js';
import { makeChochin, makeTeoke, makeTsuna } from '../legend_tools.js';

const DUR = 40;

const info = {
  dur: DUR, season: 'natsu',
  stage: [-882.7, 441.0, 241],
  ref: { a: [-879, 443], yaw: 299 },
  ambient: true,
  reach: 2.2,
  clear: [[-883, 441, 24]],
};

// ================================================================ 人の動き（第 1 幕: 水防の 3 人 / 第 3・4 幕: 漁師と村人 2 人）
// 舞台局所: ly = -1.5 が観音堂の軒前、ly = +0.5 〜 +13 が広々とした境内、-x が北西の土手方向
const guard1 = walker({ at: [9.2, 3.6], yaw: 275, t: 0.2 }, [
  { go: [[1.2, 3.3], [-9.6, 5.2]], speed: 2.8, run: true },
]);
const guard2 = walker({ at: [10.4, 5.0], yaw: 275, t: 0.8 }, [
  { go: [[1.8, 4.7], [-10.2, 6.8]], speed: 2.6, run: true },
]);
const guard3 = walker({ at: [11.0, 2.3], yaw: 275, t: 1.8 }, [
  { go: [[2.2, 2.2], [-9.2, 3.8]], speed: 2.75, run: true },
]);

// 第 3・4 幕（23.2 秒〜）: 夜明けの沼の岸辺（ly = 2.0 付近）へ漁師と村人 2 人が駆け寄る
const fisherW = walker({ at: [-5.8, 1.4], yaw: 85, t: 23.0 }, [
  { go: [[-1.6, 1.7], [0.0, 2.05]], speed: 2.0 },
  { face: [0.0, 5.4] },
  { until: 32.8 },
  // 石の亀を岸辺の平石 [0.0, 2.72] へそっと置き、半歩下がって拝む
  { until: 34.0 },
  { go: [[0.0, 1.45]], speed: 0.9 },
  { face: [0.0, 2.72] },
]);
const vill1W = walker({ at: [-6.6, 2.8], yaw: 95, t: 23.4 }, [
  { go: [[-2.4, 2.5], [-1.35, 2.25]], speed: 1.85 },
  { face: [0.0, 3.6] },
  { until: 29.0 },
  { face: [0.0, 2.2] },
  { until: 33.8 },
  { face: [0.0, 2.72] },
]);
const vill2W = walker({ at: [6.4, 2.5], yaw: 265, t: 23.6 }, [
  { go: [[2.4, 2.3], [1.38, 2.20]], speed: 1.85 },
  { face: [0.0, 3.6] },
  { until: 29.0 },
  { face: [0.0, 2.2] },
  { until: 33.8 },
  { face: [0.0, 2.72] },
]);

/** 時刻 t の状態（three.js 非依存）。 */
function state(t) {
  // 空: 0〜21 秒は雨の深い夜 → 21〜25 秒で時が移り、夜明けの朝霧へ → 終盤は静かな朝の光
  const night = lerp(0.84, 0.88, rise(t, 0, 2.0)) * (1 - rise(t, 20.8, 24.4));
  const dawn = hold(t, 21.0, 24.8, 36.5, 40.0) * 0.88;

  // 雨と水たまり〜沼
  const rain = hold(t, 0.0, 0.6, 20.0, 22.0);
  const floodGrow = rise(t, 0.4, 14.0);
  const pondShift = rise(t, 21.0, 24.2);
  const waterR = lerp(lerp(1.9, 5.2, floodGrow), 5.6, pondShift);
  const waterY = lerp(6.6, 8.2, pondShift); // 岸辺が手前 ly ≈ 2.6（第 3 幕の漁師は ly=2.05 の陸地に立つ）
  const waterA = hold(t, 0.2, 1.5, 38.2, 40.0) * lerp(0.68, 0.78, pondShift);
  const mistA = hold(t, 21.2, 23.2, 28.0, 32.0);

  // 第 1 幕の水防の人々（0〜10.5 秒）
  const g1 = guard1(t), g2 = guard2(t), g3 = guard3(t);
  const guards = [
    { s: g1, show: t < 10.2 && g1.x > -9.5, lantern: true, bucket: false },
    { s: g2, show: t > 0.6 && t < 10.6 && g2.x > -10.1, lantern: false, bucket: true },
    { s: g3, show: t > 1.6 && t < 10.8 && g3.x > -9.1, lantern: true, bucket: false },
  ];

  // 7.0〜10.8 秒: 人が走り去った静かな闇の中、観音堂の扉のすき間と軒下から金の光がじんわり漏れ始める
  const doorGlow = hold(t, 6.8, 8.9, 10.1, 11.4);

  // 金の亀 → 水中へ → 沼で引き上げ → 手の中で石の亀へ！
  // 第 2 幕: 9.2〜21.6 秒（軒下の石段前 [0, -1.15] → 本堂前 [0, 0.35] → 水際 [0, 3.4] → 水中 [0, 7.6]）
  const emergeK = sm(prog(t, 9.2, 11.8));
  const wake = rise(t, 9.4, 11.2);
  const crawlK = sm(prog(t, 11.8, 17.4));
  const swimK = sm(prog(t, 17.2, 21.4));
  const submerge = rise(t, 16.8, 19.2) * (1 - rise(t, 21.2, 22.0));

  // 第 3・4 幕: 23.6〜40.0 秒（沼 [0, 5.5] → 縄で引き上げ [0, 2.95] → 両手で掲げる → 平石 [0, 2.72] に安置）
  const act2 = t >= 22.8;
  const pullK = sm(prog(t, 25.8, 28.0));
  const liftK = rise(t, 28.0, 29.1) * (1 - rise(t, 32.8, 33.9));
  const setDownK = rise(t, 32.8, 33.9);
  const stone = sm(prog(t, 29.4, 32.3)); // 手の中で黄金→石へ変わる！

  let kx = 0, ky = -1.15, kz = 0.01, kyaw = 0, kShow = false, kWalk = false, kShine = 0, kInHand = false, kWaterGlow = 0;
  if (!act2) {
    kShow = t >= 9.2 && t < 21.8;
    ky = lerp(-1.15, 0.35, emergeK) + lerp(0, 3.05, crawlK) + lerp(0, 4.4, swimK);
    kz = lerp(0.01, -0.22, submerge);
    kyaw = 0; // 舞台向き（南西、水の方へ）
    kWalk = (t > 9.3 && t < 21.2);
    kShine = (0.72 + 0.28 * wake) * (1 - rise(t, 20.5, 21.8));
    kWaterGlow = hold(t, 16.6, 18.0, 20.8, 21.8);
  } else {
    kShow = t >= 23.4;
    if (liftK > 0.001) {
      // 漁師 [0, 2.05] の両手の高さへ滑らかに持ち上げる
      ky = lerp(lerp(2.95, 2.72, setDownK), 2.46, liftK);
      kz = lerp(0.04, 1.04, liftK);
      kyaw = lerp(180, 22, liftK); // カメラ（境内南西側 az ≈ 35°）へ甲羅がよく見える角度へ向ける
      kInHand = liftK > 0.2;
    } else if (setDownK > 0.5) {
      ky = 2.72;
      kz = 0.08; // 岸辺の平石（高さ 8 cm）の上
      kyaw = 25;
    } else {
      ky = lerp(5.45, 2.95, pullK);
      kz = lerp(-0.14, 0.03, rise(t, 26.2, 27.6));
      kyaw = 180;
    }
    // 引き上げ〜手の中の前半はもぞもぞ動くが、石に変わるにつれてピタリと止まる
    kWalk = (t > 25.8 && t < 31.4) && stone < 0.85;
    kShine = (1 - stone) * hold(t, 23.6, 24.8, 32.0, 32.5);
    kWaterGlow = hold(t, 23.5, 24.6, 26.8, 27.8);
  }

  // 漁師と村人 2 人のしぐさ
  const fS = fisherW(t), v1S = vill1W(t), v2S = vill2W(t);
  const folkShow = t >= 23.0;
  const pullAct = hold(t, 25.5, 26.0, 27.8, 28.2);
  const stoopPick = pulse(t, 28.15, 0.45) + pulse(t, 33.4, 0.48);
  const holdTurtle = hold(t, 28.3, 29.0, 32.7, 33.3);
  const shock = hold(t, 32.4, 33.0, 34.4, 35.1);
  const lookEach = hold(t, 34.6, 35.2, 36.1, 36.6);
  const prayW = rise(t, 36.1, 37.0);

  // 縄（25.5〜28.2 秒に漁師の両手から亀へ張る）
  const ropeA = hold(t, 25.4, 25.8, 27.9, 28.3);

  // 景の灯り（第 1 幕: 走る提灯 / 7〜10 秒: 観音堂の扉・軒下の漏れ光 / 第 2・3 幕: 地面や人を黄色く飛ばさない控えめな黄金光）
  let lamp = null;
  if (!act2 && t < 6.9) {
    const src = guards[0].show ? g1 : (guards[2].show ? g3 : null);
    const dim = 1 - rise(t, 5.8, 6.9);
    if (src && dim > 0.02) lamp = { x: src.x, y: src.y, z: 1.35, power: 22 * dim, color: 0xffa44a, reach: 12 };
  } else if (!act2 && doorGlow > 0.02 && (!kShow || t < 10.3)) {
    // 扉のすき間から軒下へ漏れ出す控えめな金の気配（漆喰壁を飛ばさない）
    lamp = { x: 0, y: -1.45, z: 0.90, power: 4.5 * doorGlow, color: 0xffc44a, reach: 6.0 };
  } else if (!act2 && kShow) {
    // 暗い雨夜の中で地面や水面を飛ばさず、亀の甲羅のしっとりした金のてかりだけを引き立てる
    lamp = { x: kx + 0.35, y: ky + 0.55, z: Math.max(0.90, kz + 0.95), power: 5.2 * kShine, color: 0xffc248, reach: 5.4 };
  } else if (act2 && kShine > 0.02) {
    const handLamp = kInHand ? 1 : 0;
    lamp = {
      x: kx + 0.55 * handLamp,
      y: ky + 0.85 * handLamp,
      z: Math.max(0.85, kz + 0.50),
      power: lerp(5.4, 4.6, handLamp) * kShine,
      color: 0xffc652,
      reach: 5.5,
    };
  }

  return {
    sky: { dusk: 0, night, dawn },
    rain,
    doorGlow,
    water: { x: 0, y: waterY, r: waterR, a: waterA },
    mistA,
    guards,
    turtle: {
      show: kShow, x: kx, y: ky, z: kz, yaw: kyaw,
      walking: kWalk, shine: kShine, stone, inHand: kInHand, waterGlow: kWaterGlow,
      tilt: liftK * 0.28, // 手の中でカメラへ甲羅がよく見えるよう少し傾ける
      sparkle: pulse(t, 30.8, 1.4), // 石化のときに抜けていく金の光の粒
    },
    rope: { a: ropeA, pull: pullK },
    splash: [
      { t0: 16.5, x: 0, y: 3.3, size: 0.7 },
      { t0: 26.6, x: 0, y: 4.1, size: 0.95 },
    ],
    pedestalA: rise(t, 22.8, 23.6),
    folk: {
      show: folkShow,
      fisher: { s: fS, pull: pullAct, pick: stoopPick, hold: holdTurtle, shock, look: lookEach, pray: prayW, sidestep: t > 33.8 && t < 35.2 },
      vill1: { s: v1S, awe: hold(t, 26.8, 27.6, 31.8, 32.6), shock, look: lookEach, pray: rise(t, 36.3, 37.2) },
      vill2: { s: v2S, awe: hold(t, 26.8, 27.6, 31.8, 32.6), shock, look: -lookEach, pray: rise(t, 36.4, 37.3) },
    },
    lamp,
    fade: hold(t, 0, 1.0, DUR - 2.0, DUR),
  };
}

function turtleAim(t) {
  const tr = state(t).turtle;
  return [tr.x, tr.y, Math.max(0.22, tr.z + 0.22)];
}

// カメラ（舞台の +y が境内側、-y が観音堂。az = -35°〜+55° が観音堂を背負って境内から見る正面側）:
// 0〜6.5 秒: 雨夜の法泉寺観音堂を背負い、提灯・手桶で水防へ駆け抜ける人々
// 6.8〜9.6 秒: 静まり返った観音堂へ寄り、扉のすき間と軒下から金の光がじんわり漏れ始める予感を捉える
// 9.8〜16.5 秒: 観音堂の軒下から這い出す黄金の亀へ低く望遠クローズアップ（dist 3.4, lens 2.25）で甲羅のしっとりしたてかりと首・手足を見せる
// 16.5〜21.8 秒: 大水へ入って水面下に金の光を曳いて泳ぎ去る亀を追う
// 22.5〜28.2 秒: 朝霧と夜明けの沼。岸辺で漁師が縄をたぐり、光る亀を引き上げるのを横斜めから捉える
// 29.0〜32.6 秒: 漁師の両手の中の亀へドアップ望遠（dist 2.6, lens 2.42）！金から石へ変わる瞬間を画面いっぱいに見せる！
// 33.5〜40.0 秒: 手前の平石の石の亀と、驚き・顔を見合わせ・手を合わせる 3 人と法泉寺を収めて終わる
const cam = shots([
  { t: 0, at: [0.0, 2.2, 1.1], dist: 8.8, az: 26, el: 11, lens: 1.65 },
  { t: 5.0, at: [0.0, 2.1, 1.1], dist: 8.0, az: 18, el: 10, lens: 1.72 },
  { t: 7.8, at: [0.0, -1.6, 1.15], dist: 6.4, az: 16, el: 7.5, lens: 1.88 },
  { t: 9.8, at: [0.0, -0.8, 0.55], dist: 4.5, az: 28, el: 9.5, lens: 2.02 },
  { t: 12.2, at: turtleAim, dist: 3.4, az: 44, el: 11, lens: 2.22 },
  { t: 16.2, at: turtleAim, dist: 4.5, az: 56, el: 14, lens: 2.02 },
  { t: 20.6, at: [0.0, 6.4, 0.3], dist: 7.6, az: 38, el: 18, lens: 1.68 },
  { t: 23.6, at: [0.0, 4.2, 0.8], dist: 8.6, az: 34, el: 13, lens: 1.65 },
  { t: 26.8, at: [0.0, 3.2, 0.85], dist: 6.2, az: 50, el: 10.5, lens: 1.92 },
  { t: 29.6, at: [0.0, 2.48, 1.08], dist: 2.6, az: 34, el: 6.0, lens: 2.42 },
  { t: 32.4, at: [0.0, 2.48, 1.08], dist: 2.7, az: 28, el: 6.0, lens: 2.38 },
  { t: 35.2, at: [0.0, 2.35, 0.92], dist: 5.0, az: 38, el: 8.5, lens: 1.90 },
  { t: 40.0, at: [0.0, 2.30, 0.95], dist: 6.8, az: 34, el: 10.5, lens: 1.70 },
], { sigma: 0.42, follow: 0.65 });

function hero(t) {
  if (t < 9.5) return null;
  if (t < 21.4) return { at: turtleAim(t), facing: null };
  if (t < 23.6) return null;
  if (t < 33.4) return { at: turtleAim(t), facing: null };
  return { at: [0.0, 2.35, 0.95], facing: null };
}

function build() {
  const group = new THREE.Group();

  // ---- 黄金の亀 → 石の亀（makeTurtle の頂点カラー・鏡面てかり・発光を金↔石で滑らかに変身させる）
  const turtleRig = makeTurtle();
  const turtleG = turtleRig.group;
  turtleG.scale.setScalar(0.95);
  const turtleWrap = new THREE.Group();
  turtleWrap.userData.label = '金の亀';
  turtleWrap.userData.touch = true; // 手の中・石の上で触れるため接触誤検出を防ぐ
  turtleWrap.add(turtleG);
  group.add(turtleWrap);

  // 亀のすべてのメッシュの元の黄金頂点カラーと内蔵発光スプライトを控えておく
  const turtleMeshes = [];
  const turtleSprites = [];
  const goldEmissive = new THREE.Color(0x6b4808);
  const goldSpec = new THREE.Color(0xfff0aa);
  const stoneSpec = new THREE.Color(0x1e1e1e);
  const blackCol = new THREE.Color(0x000000);
  turtleG.traverse((o) => {
    if (o.isSprite) {
      o.userData.ghost = true;
      o.userData.baseScale = o.scale.x || 1;
      turtleSprites.push(o);
      return;
    }
    if (!o.isMesh || !o.geometry?.attributes?.color) return;
    const col = o.geometry.attributes.color;
    const goldArr = Float32Array.from(col.array);
    const stoneArr = new Float32Array(goldArr.length);
    for (let i = 0; i < goldArr.length; i += 3) {
      // 輝度を保ちつつ冷たい灰石色（濡れた安山岩風）へ変換
      const lum = goldArr[i] * 0.34 + goldArr[i + 1] * 0.48 + goldArr[i + 2] * 0.18;
      const v = clamp01(0.18 + lum * 0.56);
      stoneArr[i] = v * 0.96;
      stoneArr[i + 1] = v * 0.98;
      stoneArr[i + 2] = v * 1.02;
    }
    turtleMeshes.push({ mesh: o, col, goldArr, stoneArr, mat: o.material });
  });
  let lastStone = -1;

  // ---- 7〜10 秒の予感: 観音堂の扉の合わせ目・下のすき間・軒下から漏れ出す金の光
  const doorFx = new THREE.Group();
  doorFx.userData.ghost = true;
  // 扉の合わせ目の細い光の筋（両端がやわらかく溶け、定規のような硬い棒に見えない）
  function makeSoftSlit(w, h, colorHex) {
    const g = new THREE.PlaneGeometry(w, h, 4, 4);
    const p = g.attributes.position;
    const cArr = new Float32Array(p.count * 3);
    const base = new THREE.Color(colorHex);
    for (let i = 0; i < p.count; i++) {
      const kx = Math.max(0, 1 - Math.abs(p.getX(i)) / (w * 0.5));
      const ky = Math.max(0, 1 - Math.abs(p.getY(i)) / (h * 0.5));
      const br = Math.pow(kx, 1.3) * Math.pow(ky, 0.7);
      cArr[i * 3] = base.r * br;
      cArr[i * 3 + 1] = base.g * br;
      cArr[i * 3 + 2] = base.b * br;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
  }
  const doorCrackV = makeSoftSlit(0.085, 1.50, 0xffe288);
  const doorCrackH = makeSoftSlit(1.26, 0.085, 0xffd262);
  // 扉のすき間から縁側・軒先の地面へ差し込む淡い扇状の金の光（頂点カラーで先ほど 0 へ溶かす）
  const spillGeo = new THREE.PlaneGeometry(1.75, 2.35, 4, 4).rotateX(-Math.PI / 2);
  const spPos = spillGeo.attributes.position;
  const spCol = new Float32Array(spPos.count * 3);
  for (let i = 0; i < spPos.count; i++) {
    const x = spPos.getX(i), z = spPos.getZ(i);
    // yaw=0 の c.put は rotation.y=π なので、z = -1.175 が観音堂の扉側（-ly）、z = +1.175 が境内手前（+ly）
    const kLen = clamp01((1.175 - z) / 2.35);
    const kSide = Math.max(0, 1 - Math.abs(x) / 0.875);
    const br = Math.pow(kLen, 1.45) * Math.pow(kSide, 1.35);
    spCol[i * 3] = 1.0 * br;
    spCol[i * 3 + 1] = 0.78 * br;
    spCol[i * 3 + 2] = 0.28 * br;
  }
  spillGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const doorSpill = new THREE.Mesh(spillGeo, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const doorHalo = glowSprite(0xffd264, 1.85, 0);
  const eaveHalo = glowSprite(0xffc64e, 2.2, 0);
  doorFx.add(doorCrackV, doorCrackH, doorSpill, doorHalo, eaveHalo);
  group.add(doorFx);

  // 岸辺の平石（石になった亀をそっと安置する台石）
  const pedMat = lam(0x70726c);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.50, 0.14, 9), pedMat);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  pedestal.userData.touch = true;
  group.add(pedestal);

  // ---- 水面（大水の水たまり → 朝霧の沼）と波紋・水面下の金の光
  const fx = new THREE.Group();
  fx.userData.ghost = true;
  const waterMat = new THREE.MeshPhongMaterial({
    color: 0x1e3545, specular: 0x455a68, shininess: 22, transparent: true, opacity: 0.72, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2), waterMat);
  fx.add(waterDisc);
  const waterGlow = glowSprite(0xffc844, 1.6, 0);
  fx.add(waterGlow);

  // 波紋リング（雨粒＋亀の泳ぎ）
  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 28).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(ringGeo, add(0xc8e4f4, 0.45));
    fx.add(m);
    return m;
  });

  // 大水の雨線（160 本の斜めに降る雨筋）
  const RAIN_N = 160;
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xb8d4e8, transparent: true, opacity: 0.42, depthWrite: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  fx.add(rainLines);

  // 朝霧のスプライト（時の移ろい・200 年後の沼）
  const mists = Array.from({ length: 6 }, () => {
    const sp = glowSprite(0xe8eff5, 7.5, 0);
    sp.material.blending = THREE.NormalBlending;
    fx.add(sp);
    return sp;
  });

  // 石化するときに亀から抜けて昇る金の光の粒
  const MOTES = 48;
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe48c, size: 0.16, map: glowTexture(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  fx.add(motes);

  // 水しぶき（入水と引き上げ）
  const splashes = [makeSplash({ size: 0.8, seed: 3 }), makeSplash({ size: 1.0, seed: 7 })];
  for (const sp of splashes) { sp.group.userData.ghost = true; fx.add(sp.group); }
  group.add(fx);

  // ---- 第 1 幕の水防の人々（提灯・手桶を持つ 3 人）
  const guards = [
    rigFigure({ role: 'chugen', id: 301, seed: 1, detail: false }),
    rigFigure({ role: 'chonin', id: 302, seed: 2, detail: false }),
    rigFigure({ role: 'chonin', id: 303, seed: 4, detail: false }),
  ];
  const gProps = [makeChochin({ text: '水' }), makeTeoke(), makeChochin({ text: '法' })];
  guards.forEach((f, i) => {
    f.group.userData.label = `水防の人${i + 1}`;
    gProps[i].userData.touch = true;
    f.group.add(gProps[i]);
    group.add(f.group);
  });

  // ---- 第 3・4 幕の漁師と村人 2 人＋縄
  const fisher = rigFigure({ role: 'chonin', id: 311, seed: 0, detail: true });
  const vill1 = rigFigure({ role: 'chonin', id: 312, seed: 3, detail: true });
  const vill2 = rigFigure({ role: 'onna', id: 313, seed: 2, detail: false });
  fisher.group.userData.label = '漁師';
  vill1.group.userData.label = '村人1';
  vill2.group.userData.label = '村人2';
  const rope = makeTsuna({ n: 24 });
  rope.mesh.userData.touch = true;
  group.add(fisher.group, vill1.group, vill2.group, rope.mesh);

  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vM = new THREE.Vector3();

  return {
    group,
    look(name) {
      group.updateMatrixWorld(true);
      if (name === 'turtle' || name === 'main') return turtleWrap.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.18, 0));
      if (name === 'hand') return fisher.R.getWorldPosition(new THREE.Vector3());
      return turtleWrap.getWorldPosition(new THREE.Vector3());
    },
    update(st, c) {
      const t = c.t;
      const ms0 = c.ms - t * 1000;

      // 1. 景の灯り
      if (c.lamp && st.lamp && st.lamp.power > 0.05) {
        c.lamp(st.lamp.x, st.lamp.y, st.lamp.z, st.lamp.power, { color: st.lamp.color, reach: st.lamp.reach, follow: true });
      }

      // 1.5. 観音堂の扉のすき間・軒下から漏れ出す金の光（7〜11 秒、亀が現れる予感）
      const dg = st.doorGlow;
      doorFx.visible = dg > 0.01;
      if (doorFx.visible) {
        const pulseD = 0.86 + 0.14 * Math.sin(t * 4.4);
        // 観音堂正面壁は ly = -2.71、扉は z = 0.61〜2.16（幅 1.32 m）。わずかに手前 ly = -2.62 へ置く
        c.put(doorCrackV, 0.0, -2.61, 1.38, 0, true);
        doorCrackV.material.opacity = 0.85 * dg * pulseD;
        c.put(doorCrackH, 0.0, -2.60, 0.62, 0, true);
        doorCrackH.material.opacity = 0.72 * dg * pulseD;
        c.put(doorSpill, 0.0, -1.25, 0.05, 0, true);
        doorSpill.material.opacity = 0.28 * dg * pulseD;
        c.put(doorHalo, 0.0, -2.42, 1.25, 0, true);
        doorHalo.material.opacity = 0.22 * dg * pulseD;
        doorHalo.scale.setScalar(1.20 + 0.45 * dg);
        c.put(eaveHalo, 0.0, -2.05, 2.25, 0, true);
        eaveHalo.material.opacity = 0.16 * dg * pulseD;
        eaveHalo.scale.set(2.2, 0.85, 1);
      }

      // 2. 水面・波紋・雨・朝霧
      waterDisc.visible = st.water.a > 0.01;
      if (waterDisc.visible) {
        c.put(waterDisc, st.water.x, st.water.y, 0.04, 0, false);
        waterDisc.scale.setScalar(st.water.r);
        waterMat.opacity = st.water.a;
        const nightW = st.sky.night;
        waterMat.color.setRGB(lerp(0.18, 0.08, nightW), lerp(0.32, 0.14, nightW), lerp(0.36, 0.21, nightW));
      }
      waterGlow.visible = st.turtle.waterGlow > 0.02;
      if (waterGlow.visible) {
        c.put(waterGlow, st.turtle.x, st.turtle.y, 0.14, 0, false);
        waterGlow.material.opacity = 0.28 * st.turtle.waterGlow;
        waterGlow.scale.setScalar(1.45 + 0.25 * Math.sin(t * 4.5));
      }

      // 波紋
      rings.forEach((m, i) => {
        if (i < 4) {
          // 亀のまわりの波紋
          const active = (t > 15.8 && t < 21.8) || (t > 23.6 && t < 28.4);
          m.visible = active;
          if (!active) return;
          const ph = ((t * 0.65 + i * 0.25) % 1 + 1) % 1;
          c.put(m, st.turtle.x, st.turtle.y, 0.055, 0, false);
          m.scale.setScalar(0.35 + 1.8 * ph);
          m.material.opacity = 0.45 * (1 - ph) * (1 - ph);
        } else {
          // 雨の波紋
          m.visible = st.rain > 0.05;
          if (!m.visible) return;
          const ph = ((t * 1.1 + hash(i * 19)) % 1 + 1) % 1;
          const ang = hash(i * 31) * Math.PI * 2;
          const rad = (0.2 + 0.72 * hash(i * 47)) * st.water.r;
          c.put(m, st.water.x + Math.cos(ang) * rad, st.water.y + Math.sin(ang) * rad, 0.052, 0, false);
          m.scale.setScalar(0.12 + 0.55 * ph);
          m.material.opacity = 0.35 * st.rain * (1 - ph);
        }
      });

      // 雨線
      rainLines.visible = st.rain > 0.02;
      if (rainLines.visible) {
        const rp = rainGeo.attributes.position.array;
        const [cx, cy] = c.at(0, 3.5);
        for (let i = 0; i < RAIN_N; i++) {
          const ph = ((t * 2.2 + hash(i * 13)) % 1 + 1) % 1;
          const rx = cx + (hash(i * 23) - 0.5) * 18;
          const ry = cy + (hash(i * 37) - 0.5) * 18;
          const rz = c.baseZ + lerp(9.5, 0.0, ph);
          const o = i * 6;
          rp[o] = rx; rp[o + 1] = rz; rp[o + 2] = -ry;
          rp[o + 3] = rx - 0.14; rp[o + 4] = rz - 0.68; rp[o + 5] = -(ry - 0.08);
        }
        rainGeo.attributes.position.needsUpdate = true;
        rainMat.opacity = 0.42 * st.rain;
      }

      // 朝霧
      mists.forEach((sp, i) => {
        sp.visible = st.mistA > 0.02;
        if (!sp.visible) return;
        const drift = Math.sin(t * 0.45 + i * 1.7) * 1.2;
        c.put(sp, (i - 2.5) * 2.4 + drift, 5.2 + (i % 2) * 2.2, 1.0 + (i % 3) * 0.45, 0, false);
        sp.material.opacity = 0.24 * st.mistA;
        sp.scale.setScalar(6.5 + (i % 3) * 1.6);
      });

      // 水しぶき
      st.splash.forEach((ev, i) => {
        const sp = splashes[i];
        const show = t >= ev.t0 && t < ev.t0 + 1.4;
        sp.group.visible = show;
        if (!show) return;
        c.put(sp.group, ev.x, ev.y, 0.05, 0, false);
        sp.group.scale.setScalar(ev.size);
        sp.burst(ms0 + ev.t0 * 1000);
        sp.set(c.ms);
      });

      // 3. 第 1 幕の水防の人々
      st.guards.forEach((gSt, i) => {
        const f = guards[i];
        f.group.visible = gSt.show;
        if (!gSt.show) return;
        const k = f.spec.h;
        place(f, gSt.s, c);
        if (gSt.lantern) {
          const swing = 0.05 * Math.sin(t * 7.5 + i);
          act(f, gSt.s, {
            stoop: 0.14,
            hands: { R: { p: [-0.24 * k, (1.18 + swing) * k, 0.36 * k], axis: [0, 0.05, 1], hold: 'fist' } },
          });
          f.carry(gProps[i], 'R');
          if (gProps[i].userData.swing) hang(gProps[i].userData.swing, -0.14 * Math.sin(t * 7.5 + i), 0.06 * Math.cos(t * 7.5 + i));
        } else {
          act(f, gSt.s, {
            stoop: 0.12,
            hands: { R: { p: [-0.25 * k, 0.72 * k, 0.18 * k], axis: [0, 0, 1], hold: 'fist' } },
          });
          f.carry(gProps[i], 'R');
        }
      });

      // 4. 岸辺の平石と金の亀（金→石の変身）
      pedestal.visible = st.pedestalA > 0.02;
      if (pedestal.visible) {
        c.put(pedestal, 0.0, 2.72, 0.05, 18, true);
      }

      const tr = st.turtle;
      turtleWrap.visible = tr.show;
      if (tr.show) {
        c.put(turtleWrap, tr.x, tr.y, tr.z, tr.yaw, true);
        turtleG.rotation.x = -tr.tilt;
        // 石化の進行に合わせて動きを止め、頂点カラー・鏡面てかり・発光・内蔵スプライトをすべて金→石へ移す
        const animMs = tr.stone > 0.05 ? lerp(c.ms, Math.floor(c.ms / 1000) * 1000, tr.stone) : c.ms;
        turtleRig.update({ walking: tr.walking, shine: tr.shine }, animMs);
        // 内蔵発光スプライトは控えめに抑え、周囲の地面や人を飛ばさずに甲羅の縁だけほんのり輝かせる
        for (const sp of turtleSprites) {
          sp.visible = tr.stone < 0.96 && tr.shine > 0.02;
          sp.material.opacity *= 0.22 * Math.max(0, 1 - tr.stone);
          sp.scale.setScalar(sp.scale.x * 0.55);
        }
        const stoneChanged = Math.abs(tr.stone - lastStone) > 0.002;
        if (stoneChanged) lastStone = tr.stone;
        const emInt = lerp(0.32 + 0.62 * tr.shine, 0.0, tr.stone);
        for (const tm of turtleMeshes) {
          if (stoneChanged) {
            const dst = tm.col.array;
            for (let q = 0; q < dst.length; q++) dst[q] = lerp(tm.goldArr[q], tm.stoneArr[q], tr.stone);
            tm.col.needsUpdate = true;
          }
          if (tm.mat.shininess !== undefined) {
            tm.mat.shininess = lerp(88, 4, tr.stone);
            tm.mat.specular.copy(goldSpec).lerp(stoneSpec, tr.stone);
          }
          tm.mat.emissive.copy(goldEmissive).lerp(blackCol, tr.stone);
          tm.mat.emissiveIntensity = emInt;
        }
      }

      // 石化のときに抜け落ちる金の光の粒
      motes.visible = tr.sparkle > 0.02;
      if (motes.visible) {
        const mp = moteGeo.attributes.position.array;
        const [wx, wy] = c.at(tr.x, tr.y);
        const wz = c.groundAt(wx, wy) + tr.z + 0.15;
        for (let i = 0; i < MOTES; i++) {
          const ph = clamp01((t - 29.4 - hash(i * 17) * 1.4) / 2.2);
          const a = hash(i * 29) * Math.PI * 2 + t * 1.6;
          const r = 0.14 + 0.65 * ph;
          mp[i * 3] = wx + Math.cos(a) * r;
          mp[i * 3 + 1] = wz + 1.4 * ph + 0.18 * Math.sin(t * 3 + i);
          mp[i * 3 + 2] = -(wy + Math.sin(a) * r);
        }
        moteGeo.attributes.position.needsUpdate = true;
        moteMat.opacity = 0.92 * tr.sparkle;
      }

      // 5. 第 3・4 幕の漁師と村人 2 人・引き上げの縄
      const fk = st.folk;
      fisher.group.visible = vill1.group.visible = vill2.group.visible = fk.show;
      if (fk.show) {
        const ff = fk.fisher, kf = fisher.spec.h;
        fisher.group.userData.sidestep = !!ff.sidestep;
        place(fisher, ff.s, c);
        let fHands;
        if (ff.pray > 0.02) {
          fHands = pray(ff.pray, 1.12 * kf, 0.25 * kf);
        } else if (ff.hold > 0.02) {
          // 両手で亀の甲羅の左右をしっかり抱えて掲げる（亀の局所幅 ~0.44 m）
          const hy = lerp(0.92, 1.06, ff.hold) * kf;
          fHands = {
            R: openHand(-1, [-0.21 * kf, hy, 0.38 * kf], [0, 0.1, 1], [1, 0, 0], { w: ff.hold }),
            L: openHand(1, [0.21 * kf, hy, 0.38 * kf], [0, 0.1, 1], [-1, 0, 0], { w: ff.hold }),
          };
        } else if (ff.pull > 0.02) {
          // 縄を両手で交互にぐいぐい手繰り寄せる
          const tug = Math.sin(t * 7.2);
          fHands = {
            R: { p: [-0.07 * kf, (0.98 + 0.05 * tug) * kf, (0.34 + 0.14 * tug) * kf], axis: [0, 0.3, 1], hold: 'fist', w: ff.pull },
            L: { p: [0.07 * kf, (0.98 - 0.05 * tug) * kf, (0.34 - 0.14 * tug) * kf], axis: [0, 0.3, 1], hold: 'fist', w: ff.pull },
          };
        }
        const fDepth = ff.pick * 0.65;
        act(fisher, ff.s, {
          stoop: ff.pull * 0.22 + ff.pick * 0.32 + ff.hold * 0.08,
          stance: fDepth > 0.04 ? 'crouch' : undefined,
          depth: fDepth,
          bow: -ff.shock * 0.38 + ff.pray * 0.45,
          look: ff.look * 0.55 * Math.sin(t * 4.2),
          nod: ff.hold * 0.15 + ff.pray * 0.25,
          hands: fHands,
        });

        for (const [fig, vst, side] of [[vill1, fk.vill1, 1], [vill2, fk.vill2, -1]]) {
          const kv = fig.spec.h;
          place(fig, vst.s, c);
          let vh;
          if (vst.pray > 0.02) {
            vh = pray(vst.pray, 1.12 * kv, 0.24 * kv);
          } else if (vst.shock > 0.02) {
            vh = {
              R: openHand(-1, [-0.17 * kv, 1.22 * kv, 0.25 * kv], [0, 1, 0], [0, 0, 1], { w: vst.shock }),
              L: openHand(1, [0.17 * kv, 1.22 * kv, 0.25 * kv], [0, 1, 0], [0, 0, 1], { w: vst.shock }),
            };
          } else if (vst.awe > 0.02) {
            vh = { R: { p: [-0.14 * kv, 1.06 * kv, 0.30 * kv], axis: [0, 1, 0], hold: 'flat', n: [0, 0, 1], w: vst.awe } };
          }
          act(fig, vst.s, {
            stoop: vst.awe * 0.14,
            bow: -vst.shock * 0.35 + vst.pray * 0.42,
            look: vst.look * 0.75 * side,
            nod: vst.pray * 0.25,
            hands: vh,
          });
        }
      }

      // 6. 引き上げの縄（漁師の手 ↔ 亀）
      if (st.rope.a > 0.02 && fk.show && tr.show) {
        group.updateMatrixWorld(true);
        fisher.R.getWorldPosition(vA);
        turtleWrap.getWorldPosition(vB);
        vB.y += 0.14;
        vM.copy(vA).lerp(vB, 0.5);
        vM.y -= 0.16 * (1 - st.rope.pull * 0.6);
        rope.set([vA.clone(), vM.clone(), vB.clone()]);
      } else {
        rope.set([]);
      }
    },
  };
}

export default { act: 'kame', info, state, cam, hero, build };
