// 伝説の景: 獅子頭の渡御・外伴木（暴れる獅子）。
// 左甚五郎作と伝わり「人の血を吸わなければ鎮まらない」といわれた獰猛な外伴木の獅子頭。
// 東と北を土手、南を家中屋敷の塀に囲まれた外伴木の天王の境内を暴走し、
// 本殿・北の土手・東の土手・南の塀・鳥居の柱へと実物の面に頭から激突してはね返る。
// 土を掻く構え → 猛突進 → 激突（土ぼこり・衝撃・幕の折りたたみと後ろの人の玉突き）→ 目を回す、
// の間（ま）をだんだん激しく重ね、最後は力尽きて本殿の前でばったり伸びて鎮まるおかしみのある落ち。
import * as THREE from 'three';

import { shots } from '../legend_cam.js';
import {
  angDiff, clamp, clamp01, face, hash, hold, lerp, lerpAng, rise, sm, walker,
} from '../legend_core.js';
import { add, glowSprite, lam } from '../legend_kit.js';
import { act, openHand, place, rigFigure } from '../legend_rig.js';
import { buildShishiTroupe, SHISHI_CYCLE, syncedTravel } from './lion_dance.js';

const DUR = 38;
const COUNT = 8;
const ID0 = 211;
const REST_DIST = 1.04;

const info = {
  dur: DUR, season: 'natsu',
  stage: [1123, -275, 0],
  ref: { a: [1123, -275], yaw: 270 },
  reach: 2.8,
  clear: [[1123, -275, 36]],
  zones: [[1123, -275, 65]],
};

// ================================================================ 暴走の台本（全 5 回の実面激突 ＋ 最後のばったり落ち）
// すべて格子（out3d/v3/grid）で実測した実物の面:
//   1. 本殿西正面（lx = -2.6）→ 先頭停止 [-3.15, -0.1]（鼻先 +0.62 m が壁に触れる）
//   2. 北の土手斜面（裾 ly = +8.5 → 斜面駆け上がり [1.3, 9.3] でずり落ち反転）
//   3. 東の土手斜面（裾 lx = +24.8 → 斜面駆け上がり [26.0, -3.2] でずり落ち反転）
//   4. 南の家中屋敷の塀（ly = -31.0）→ 先頭停止 [-2.3, -30.25]（鼻先が塀の面に触れる）
//   5. 鳥居の南柱（[-13.5, -1.65]）→ 先頭停止 [-12.65, -2.40]（鼻先が柱の面スレスレに激突）
//   6. 本殿前へ最後のヨロヨロ突進 → [-6.3, -0.2] で力尽きてばったり伸びる！

const HITS = [
  { t: 4.60, kind: 'wall', at: [-2.6, -0.1], dir: [1, 0], power: 0.74 },
  { t: 10.30, kind: 'bank', at: [1.5, 9.6], dir: [0.35, 0.94], power: 0.85 },
  { t: 16.65, kind: 'bank', at: [26.4, -3.3], dir: [0.95, -0.31], power: 0.95 },
  { t: 23.60, kind: 'wall', at: [-2.5, -30.9], dir: [-0.45, -0.89], power: 1.0 },
  { t: 29.40, kind: 'pillar', at: [-13.4, -1.65], dir: [-0.42, 0.91], power: 0.92 },
];

const SEGMENTS = [
  // 0. 導入: 鳥居の内側 [-10.6, -0.2] で目覚めて唸る → 低く構えて土を掻く（2.0〜3.3 秒）
  { t0: 0.0, t1: 3.3, mode: 'paw', from: [-10.6, -0.2], to: [-10.6, -0.2], target: [-3.15, -0.1], intensity: 0.65 },
  // 1. 第 1 撃: 本殿の西正面へ突進（3.3〜4.6）→ 激突はね返り＆目回し（4.6〜6.4）
  { t0: 3.3, t1: 4.6, mode: 'charge', from: [-10.6, -0.2], to: [-3.15, -0.1], intensity: 0.74 },
  { t0: 4.6, t1: 5.3, mode: 'recoil', from: [-3.15, -0.1], to: [-5.6, 0.5], faceTo: [-2.6, -0.1], intensity: 0.74 },
  { t0: 5.3, t1: 6.4, mode: 'dizzy', from: [-5.6, 0.5], to: [-6.0, 1.4], faceTo: [1.3, 9.3], intensity: 0.74 },
  // 2. 第 2 撃: 北の土手を睨んで土を掻く（6.4〜7.5）→ 斜面駆け上がり（7.5〜10.3）→ ずり落ち反転（10.3〜11.9）
  { t0: 6.4, t1: 7.5, mode: 'paw', from: [-6.0, 1.4], to: [-6.0, 1.4], target: [1.3, 9.3], intensity: 0.80 },
  { t0: 7.5, t1: 10.3, mode: 'charge', from: [-6.0, 1.4], via: [-3.2, 5.2], to: [1.3, 9.3], intensity: 0.85 },
  { t0: 10.3, t1: 11.2, mode: 'slide', from: [1.3, 9.3], to: [0.4, 6.4], faceTo: [1.5, 9.8], intensity: 0.85 },
  { t0: 11.2, t1: 11.95, mode: 'dizzy', from: [0.4, 6.4], to: [1.2, 6.0], faceTo: [26.0, -3.2], intensity: 0.85 },
  // 3. 第 3 撃: 短く構えて東の土手へ猛ダッシュ（11.95〜12.65 構え、12.65〜16.65 突進: 27m を 4.0 秒 = 最大 8.2 m/s）→ ずり落ち（16.65〜18.1）
  { t0: 11.95, t1: 12.65, mode: 'paw', from: [1.2, 6.0], to: [1.2, 6.0], target: [26.0, -3.2], intensity: 0.92 },
  { t0: 12.65, t1: 16.65, mode: 'charge', from: [1.2, 6.0], via: [11.5, 3.2], to: [26.0, -3.2], intensity: 0.95 },
  { t0: 16.65, t1: 17.5, mode: 'slide', from: [26.0, -3.2], to: [22.6, -3.4], faceTo: [26.8, -3.3], intensity: 0.95 },
  { t0: 17.5, t1: 18.15, mode: 'dizzy', from: [22.6, -3.4], to: [21.6, -4.4], faceTo: [-2.3, -30.25], intensity: 0.95 },
  // 4. 第 4 撃: 間を詰めて南の家中屋敷の塀へ最速暴走！（18.15〜18.7 構え、18.7〜23.6 突進: 36m を 4.9 秒 = 最大 8.4 m/s）→ 大激突＆目回し（23.6〜25.2）
  { t0: 18.15, t1: 18.7, mode: 'paw', from: [21.6, -4.4], to: [21.6, -4.4], target: [-2.3, -30.25], intensity: 1.0 },
  { t0: 18.7, t1: 23.6, mode: 'charge', from: [21.6, -4.4], via: [10.5, -16.8], to: [-2.3, -30.25], intensity: 1.0 },
  { t0: 23.6, t1: 24.35, mode: 'recoil', from: [-2.3, -30.25], to: [-2.6, -27.2], faceTo: [-2.3, -31.0], intensity: 1.0 },
  { t0: 24.35, t1: 25.2, mode: 'dizzy', from: [-2.6, -27.2], to: [-3.4, -26.5], faceTo: [-12.65, -2.4], intensity: 1.0 },
  // 5. 第 5 撃: 鳥居の南柱へ猛突進（25.2〜29.4: 26m を 4.2 秒）→ ゴツンと激突してはね返る（29.4〜30.9）
  { t0: 25.2, t1: 29.4, mode: 'charge', from: [-3.4, -26.5], via: [-9.0, -14.2], to: [-12.65, -2.40], intensity: 0.94 },
  { t0: 29.4, t1: 30.15, mode: 'recoil', from: [-12.65, -2.40], to: [-11.0, -3.4], faceTo: [-13.5, -1.65], intensity: 0.94 },
  { t0: 30.15, t1: 30.95, mode: 'dizzy', from: [-11.0, -3.4], to: [-10.2, -2.2], faceTo: [-6.0, -0.2], intensity: 0.90 },
  // 6. 大オチ: 最後に本殿へ向かってヨロヨロ駆けるが（30.95〜32.9）、手前 [-6.3, -0.2] で力尽きてばったり伸びる！（32.9〜38.0）
  { t0: 30.95, t1: 32.9, mode: 'stumble', from: [-10.2, -2.2], to: [-6.3, -0.2], intensity: 0.45 },
  { t0: 32.9, t1: DUR + 1, mode: 'collapse', from: [-6.3, -0.2], to: [-6.3, -0.2], target: [-2.6, -0.1], intensity: 0 },
];

function curvePoint(seg, k) {
  const [x0, y0] = seg.from, [x2, y2] = seg.to;
  if (!seg.via) return { x: lerp(x0, x2, k), y: lerp(y0, y2, k), dx: x2 - x0, dy: y2 - y0 };
  const [x1, y1] = seg.via;
  const u = 1 - k;
  return {
    x: u * u * x0 + 2 * u * k * x1 + k * k * x2,
    y: u * u * y0 + 2 * u * k * y1 + k * k * y2,
    dx: 2 * u * (x1 - x0) + 2 * k * (x2 - x1),
    dy: 2 * u * (y1 - y0) + 2 * k * (y2 - y1),
  };
}

function rawHead(t) {
  const seg = SEGMENTS.find((s) => t < s.t1) || SEGMENTS[SEGMENTS.length - 1];
  const u = clamp01((t - seg.t0) / Math.max(1e-5, seg.t1 - seg.t0));
  if (seg.mode === 'paw' || seg.mode === 'collapse') {
    const [tx, ty] = seg.target;
    return { x: seg.from[0], y: seg.from[1], yaw: face(tx - seg.from[0], ty - seg.from[1]), mode: seg.mode, u, intensity: seg.intensity };
  }
  if (seg.mode === 'charge') {
    // なめらかに加速し、最高速が 8.6 m/s 以内に収まるカーブ（前半加速・後半フルスピードで激突）
    const k = lerp(u, u * u, 0.24);
    const p = curvePoint(seg, k);
    return { x: p.x, y: p.y, yaw: face(p.dx, p.dy), mode: 'charge', u, intensity: seg.intensity };
  }
  if (seg.mode === 'recoil' || seg.mode === 'slide') {
    const k = 1 - Math.pow(1 - u, 2.2);
    const p = curvePoint(seg, k);
    const yaw = face(seg.faceTo[0] - p.x, seg.faceTo[1] - p.y);
    return { x: p.x, y: p.y, yaw, mode: seg.mode, u, intensity: seg.intensity };
  }
  if (seg.mode === 'dizzy') {
    const k = sm(u);
    const p = curvePoint(seg, k);
    const yaw = face(seg.faceTo[0] - p.x, seg.faceTo[1] - p.y);
    return { x: p.x, y: p.y, yaw, mode: 'dizzy', u, intensity: seg.intensity };
  }
  const k = 1 - Math.pow(1 - u, 1.8);
  const p = curvePoint(seg, k);
  const wobble = Math.sin(u * Math.PI * 3.0) * 0.25 * (1 - u * 0.5);
  const d = Math.hypot(p.dx, p.dy) || 1;
  const nx = p.dy / d, ny = -p.dx / d;
  return { x: p.x + nx * wobble, y: p.y + ny * wobble, yaw: face(p.dx, p.dy), mode: 'stumble', u, intensity: seg.intensity };
}

function pushSafe(x, y) {
  let px = x, py = y;
  if (px > -4.0 && px < 1.8 && py > -3.1 && py < 3.1) {
    const dl = px - (-4.0), dr = 1.8 - px, db = py - (-3.1), dt = 3.1 - py;
    const m = Math.min(dl, dr, db, dt);
    if (m === dl) px = -4.0;
    else if (m === dr) px = 1.8;
    else if (m === db) py = -3.1;
    else py = 3.1;
  }
  for (const [cx, cy, r] of [[-13.65, 1.4, 0.9], [-13.65, -1.65, 0.9], [-23.5, -3.2, 1.4]]) {
    const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
    if (d < r && d > 1e-4) { px = cx + (dx / d) * r; py = cy + (dy / d) * r; }
  }
  const southWallY = -30.1 + clamp((px + 2) * 0.12, -3.0, 0.5);
  if (py < southWallY) py = southWallY;
  const northBankY = 9.4 - clamp((px + 2) * 0.14, -6.0, 4.5);
  if (py > northBankY) py = northBankY;
  const eastBankX = 25.5 - clamp((py + 4) * 0.25, -4.5, 4.5);
  if (px > eastBankX) px = eastBankX;
  return [px, py];
}

// ================================================================ 鎖（チェイン）物理の事前計算（60 Hz、決定論的・全ペア重なり防止）
const SIM_HZ = 60;
const SIM_N = Math.ceil(DUR * SIM_HZ) + 2;

function bakeChain() {
  const dt = 1 / SIM_HZ;
  const frames = new Array(SIM_N);
  const xs = new Float64Array(COUNT), ys = new Float64Array(COUNT);
  const vxs = new Float64Array(COUNT), vys = new Float64Array(COUNT);
  const yaws = new Float64Array(COUNT), travels = new Float64Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    xs[i] = -10.6 - i * REST_DIST;
    ys[i] = -0.2;
    yaws[i] = 90;
  }

  for (let f = 0; f < SIM_N; f++) {
    const t = f * dt;
    const h = rawHead(t);
    const hxPrev = xs[0], hyPrev = ys[0];
    // 先頭も上限 8.5 m/s で滑らかに制限（飛び防止）
    let nx0 = h.x, ny0 = h.y;
    const md0 = Math.hypot(nx0 - hxPrev, ny0 - hyPrev);
    if (md0 > 8.5 * dt) {
      nx0 = hxPrev + ((nx0 - hxPrev) / md0) * 8.5 * dt;
      ny0 = hyPrev + ((ny0 - hyPrev) / md0) * 8.5 * dt;
    }
    xs[0] = nx0; ys[0] = ny0;
    vxs[0] = (xs[0] - hxPrev) / dt;
    vys[0] = (ys[0] - hyPrev) / dt;
    const sp0 = Math.hypot(vxs[0], vys[0]);
    const wantYaw0 = h.mode === 'stumble' && sp0 > 0.4 ? face(vxs[0], vys[0]) : h.yaw;
    yaws[0] += clamp(angDiff(yaws[0], wantYaw0), -380 * dt, 380 * dt);
    travels[0] += sp0 * dt;

    const pileup = HITS.reduce((m, hit) => Math.max(m, hold(t, hit.t, hit.t + 0.14, hit.t + 0.42, hit.t + 0.95) * hit.power), 0);
    const targetDist = lerp(REST_DIST, 0.56, pileup);

    // 1. 慣性＋鎖拘束
    const prevX = Float64Array.from(xs), prevY = Float64Array.from(ys);
    for (let i = 1; i < COUNT; i++) {
      const damp = h.mode === 'collapse' ? 0.80 : (h.mode === 'charge' ? 0.935 : 0.86);
      vxs[i] *= damp; vys[i] *= damp;
      let nx = xs[i] + vxs[i] * dt, ny = ys[i] + vys[i] * dt;
      const dx = nx - xs[i - 1], dy = ny - ys[i - 1];
      const d = Math.hypot(dx, dy) || 1e-4;
      const ux = dx / d, uy = dy / d;
      const minD = Math.max(0.48, targetDist * 0.84);
      const maxD = targetDist * 1.08;
      if (d > maxD) {
        const pull = lerp(d, maxD, 0.74);
        nx = xs[i - 1] + ux * pull; ny = ys[i - 1] + uy * pull;
      } else if (d < minD) {
        const push = lerp(d, minD, 0.68);
        nx = xs[i - 1] + ux * push; ny = ys[i - 1] + uy * push;
      }
      if (pileup > 0.15) {
        const sideSign = i % 2 ? 1 : -1;
        nx += -uy * sideSign * pileup * 0.018;
        ny += ux * sideSign * pileup * 0.018;
      }
      [nx, ny] = pushSafe(nx, ny);
      xs[i] = nx; ys[i] = ny;
    }

    // 2. 全ペア反発（折り返し反転や玉突きでも、どの 2 人も 0.42 m より重ならない！）
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < COUNT; i++) {
        for (let j = i + 1; j < COUNT; j++) {
          const dx = xs[j] - xs[i], dy = ys[j] - ys[i];
          const d = Math.hypot(dx, dy);
          const minSep = j === i + 1 ? 0.46 : 0.48;
          if (d < minSep) {
            const ux = d > 1e-4 ? dx / d : (j % 2 ? 1 : -1);
            const uy = d > 1e-4 ? dy / d : 0;
            const push = (minSep - d);
            if (i === 0) {
              xs[j] += ux * push; ys[j] += uy * push;
            } else {
              xs[i] -= ux * push * 0.5; ys[i] -= uy * push * 0.5;
              xs[j] += ux * push * 0.5; ys[j] += uy * push * 0.5;
            }
          }
        }
      }
      for (let i = 1; i < COUNT; i++) [xs[i], ys[i]] = pushSafe(xs[i], ys[i]);
    }

    // 3. 速度キャップと向き更新
    const snap = new Array(COUNT);
    snap[0] = { x: xs[0], y: ys[0], yaw: yaws[0], travel: travels[0], sp: sp0, fling: 0, pileup, turning: Math.abs(angDiff(yaws[0], sp0 > 0.4 ? face(vxs[0], vys[0]) : yaws[0])) > 35 };
    for (let i = 1; i < COUNT; i++) {
      const mx = xs[i] - prevX[i], my = ys[i] - prevY[i];
      const stepD = Math.hypot(mx, my);
      if (stepD > 8.2 * dt) {
        xs[i] = prevX[i] + (mx / stepD) * 8.2 * dt;
        ys[i] = prevY[i] + (my / stepD) * 8.2 * dt;
      }
      vxs[i] = (xs[i] - prevX[i]) / dt;
      vys[i] = (ys[i] - prevY[i]) / dt;
      const sp = Math.hypot(vxs[i], vys[i]);
      travels[i] += sp * dt;
      const toPrev = face(xs[i - 1] - xs[i], ys[i - 1] - ys[i]);
      const moveYaw = sp > 0.4 ? face(vxs[i], vys[i]) : toPrev;
      const wantYaw = sp > 0.8 ? moveYaw : lerpAng(toPrev, moveYaw, clamp01(sp / 0.8));
      yaws[i] += clamp(angDiff(yaws[i], wantYaw), -420 * dt, 420 * dt);
      const slipDeg = sp > 0.45 ? Math.abs(angDiff(yaws[i], moveYaw)) : 0;
      const fling = clamp01((sp / 5.0) * (0.35 + 0.65 * (i / (COUNT - 1))) * (0.45 + 0.85 * (Math.abs(angDiff(toPrev, moveYaw)) / 90)));
      snap[i] = { x: xs[i], y: ys[i], yaw: yaws[i], travel: travels[i], sp, fling, pileup, turning: slipDeg > 36 };
    }
    frames[f] = { head: h, men: snap };
  }
  return frames;
}

const FRAMES = bakeChain();

function sampleFrame(t) {
  const x = clamp(t * SIM_HZ, 0, SIM_N - 1.001);
  const i = Math.floor(x), k = x - i;
  const a = FRAMES[i], b = FRAMES[i + 1];
  const men = a.men.map((p, idx) => {
    const q = b.men[idx];
    return {
      x: lerp(p.x, q.x, k),
      y: lerp(p.y, q.y, k),
      yaw: lerpAng(p.yaw, q.yaw, k),
      travel: lerp(p.travel, q.travel, k),
      sp: lerp(p.sp, q.sp, k),
      fling: lerp(p.fling, q.fling, k),
      pileup: lerp(p.pileup, q.pileup, k),
      turning: p.turning || q.turning,
    };
  });
  return { head: a.head, men };
}

// ================================================================ 見物人（導入で頭が切れない位置に全身で立ち、激突とともに鳥居の外や陰へ逃げ込む 4 人）
const folkWalkers = [
  // 本殿の南西手前（全身が画面の奥寄りに綺麗に収まる位置）→ 第 1 撃で西の鳥居の外へ逃げ込む
  walker({ at: [-4.6, -2.9], yaw: 310, t: 0 }, [
    { until: 4.1 },
    { go: [[-13.5, -6.2], [-20.8, -8.8]], speed: 3.2, run: true },
    { face: [-6.0, -3.0] },
  ]),
  // 本殿の北西脇（全身が画面右奥に収まる位置）→ 逃げてしゃがむ
  walker({ at: [-5.8, 3.6], yaw: 205, t: 0 }, [
    { until: 4.4 },
    { go: [[-15.5, 4.6], [-22.5, 2.2], [-25.6, -1.8]], speed: 2.9, run: true },
    { face: [-8.0, -2.0] },
  ]),
  // 境内の少し南西（0〜3 秒の枠外で待機し、第 1 撃の騒ぎで西へ逃げる）
  walker({ at: [-12.2, -9.2], yaw: 30, t: 0 }, [
    { until: 4.6 },
    { go: [[-17.2, -10.8], [-21.2, -12.5]], speed: 2.9, run: true },
    { face: [-6.0, -6.0] },
  ]),
  walker({ at: [-10.0, 6.2], yaw: 145, t: 0 }, [
    { until: 5.0 },
    { go: [[-16.5, 7.6], [-21.0, 9.2]], speed: 2.9, run: true },
    { face: [-4.0, 0.0] },
  ]),
];

function state(t) {
  const fr = sampleFrame(t);
  const h = fr.head;

  const activeHits = HITS.map((hit, idx) => {
    const u = (t - hit.t) / 1.45;
    return u >= 0 && u < 1 ? { id: idx, ...hit, u } : null;
  }).filter(Boolean);
  const shock = activeHits.reduce((m, e) => Math.max(m, (1 - e.u) * e.power), 0);

  const pawPhase = h.mode === 'paw' ? clamp01((h.u - 0.18) / 0.78) : 0;
  const pawCycle = h.mode === 'paw' ? Math.sin(pawPhase * Math.PI * 4) : 0;
  const pawDust = h.mode === 'paw' && pawPhase > 0.05 && pawPhase < 0.95 ? Math.max(0, -pawCycle) : 0;

  // 最後の「ばったり伸びる」（32.9 秒から先頭→尾へドミノ倒しのようにしゃがみ込んで伸びる！）
  const poses = fr.men.map((m, i) => {
    const collapse = rise(t, 32.9 + i * 0.12, 33.8 + i * 0.12);
    const pant = collapse > 0.5 ? Math.sin(t * 5.2 + i * 0.4) * 0.05 : 0;
    const isMoving = m.sp > 0.25 && collapse < 0.5;
    const airHop = i >= 2 && m.fling > 0.36 && collapse < 0.1
      ? (m.fling - 0.34) * 0.48 * Math.abs(Math.sin(t * 11 + i * 1.3))
      : 0;
    const isPaw = h.mode === 'paw' && i === 0;
    const pawFeet = isPaw ? [[-0.22 + 0.24 * pawCycle, Math.max(0, pawCycle) * 0.14], [0.22, 0]] : undefined;
    const crouchDepth = collapse * 0.88 + (h.mode === 'paw' ? 0.35 * (i === 0 ? 1 : 0.65) : 0) + m.pileup * (i > 0 ? 0.32 : 0.18);
    const stoop = (i === 0 ? 0.18 : 0.28) + (h.mode === 'charge' ? 0.22 : 0) + m.pileup * 0.26 + collapse * 0.35 + pant;

    return {
      x: m.x,
      y: m.y,
      z: airHop,
      yaw: m.yaw,
      travel: syncedTravel(m.travel, ID0 + i, i, 0.14, SHISHI_CYCLE),
      stride: isMoving ? clamp01(m.sp / 2.2) : 0,
      run: m.sp > 2.4 && collapse < 0.3,
      stoop,
      drop: isPaw ? 0.14 : m.pileup * 0.08,
      stance: crouchDepth > 0.04 && !isMoving ? 'crouch' : undefined,
      depth: clamp01(crouchDepth),
      feet: pawFeet,
      roll: i >= 1 ? m.fling * 0.22 * Math.sin(t * 9 + i) : (h.mode === 'dizzy' ? 0.16 * Math.sin(t * 9) : 0),
      clothDrop: m.pileup * 0.18 + collapse * 0.16,
      air: airHop > 0.04 || h.mode === 'slide',
      sidestep: h.mode === 'recoil' || h.mode === 'slide' || h.mode === 'dizzy' || h.mode === 'stumble' || m.pileup > 0.08 || m.fling > 0.25 || m.turning,
      close: m.pileup > 0.12,
    };
  });

  const col0 = rise(t, 32.9, 33.9);
  let jaw = 0.25, turn = 0, nod = 0, roll = 0;
  if (col0 > 0.01) {
    jaw = lerp(0.5, 0.34 + 0.08 * Math.sin(t * 3.8), col0);
    nod = lerp(0.1, 0.42 + 0.04 * Math.sin(t * 3.8), col0);
    roll = lerp(0.1, 0.22, col0);
    turn = 0.05 * Math.sin(t * 1.9);
  } else if (h.mode === 'paw') {
    jaw = 0.25 + 0.65 * Math.pow(Math.abs(Math.sin(t * 8.5)), 1.5);
    nod = 0.32;
    turn = 0.22 * Math.sin(t * 4.2) * (1 - pawPhase * 0.7);
    roll = 0.12 * Math.sin(t * 5.0);
  } else if (h.mode === 'charge') {
    jaw = 0.65 + 0.35 * Math.sin(t * 13);
    nod = 0.24 - 0.12 * Math.sin(t * 9);
    turn = 0.18 * Math.sin(t * 11);
    roll = 0.16 * Math.sin(t * 9);
  } else if (h.mode === 'recoil' || h.mode === 'slide') {
    jaw = 0.95 * (1 - h.u * 0.4);
    nod = -0.45 * (1 - h.u * 0.6);
    turn = 0.35 * Math.sin(t * 18);
    roll = 0.34 * Math.cos(t * 16);
  } else if (h.mode === 'dizzy') {
    jaw = 0.45 + 0.3 * Math.sin(t * 7);
    turn = 0.52 * Math.sin(t * 9.5);
    roll = 0.38 * Math.cos(t * 9.5);
    nod = 0.15 * Math.sin(t * 9.5 + 1.0);
  } else {
    jaw = 0.4 + 0.25 * Math.sin(t * 6);
    turn = 0.32 * Math.sin(t * 5.5);
    roll = 0.28 * Math.cos(t * 5.5);
    nod = 0.18;
  }

  const folk = folkWalkers.map((w) => {
    const s = w(t);
    const hiding = !s.moving && t > 8.5 && t < 33.8 ? hold(t, 8.5, 9.2, 33.3, 34.1) : 0;
    const peekRelief = rise(t, 34.1, 34.9);
    return { s, hiding, peekRelief, panic: s.moving ? 1 : 0 };
  });

  return {
    poses,
    lion: { jaw: clamp01(jaw), turn, nod, roll },
    hits: activeHits,
    shock,
    pawDust: { a: pawDust, x: fr.men[0].x, y: fr.men[0].y },
    folk,
    fade: hold(t, 0, 1.0, DUR - 2.2, DUR),
  };
}

function midAim(t) {
  const fr = sampleFrame(t).men;
  return [lerp(fr[0].x, fr[3].x, 0.35), lerp(fr[0].y, fr[3].y, 0.35), 1.05];
}

function headAim(t) {
  const fr = sampleFrame(t).men;
  return [lerp(fr[0].x, fr[1].x, 0.25), lerp(fr[0].y, fr[1].y, 0.25), 1.15];
}

// カメラ:
// 0〜4.7 秒: 左に土を掻く獅子・右に標的の本殿と全身の見物人を収め、第 1 撃の激突へ寄る
// 7.4〜14.2 秒: 鳥居の内側（dist 8.4）から北西（az 292°→312°）へ抜け、鳥居にも本殿の屋根にも一切遮られず北の土手斜面と獅子を並べて見せる
// 16.6 秒: 境内の真ん中（az 262°、本殿よりずっと東の空き地）から東の土手斜面への突進・ずり落ちを大きく捉える
// 19.6〜22.0 秒: 南の塀へ向かう長い猛突進を、正面やや西の低い目線（el 5.5°・望遠 lens 2.15）で待ち受けて大迫力に！
// 23.6 秒: 南の板塀の内側（az 276°）へ振り抜け、鼻先が板塀へ激突して玉突きになる瞬間を横斜めから捉える
// 29.4 秒: 鳥居の南柱へ激突 → 33.8〜38.0 秒: 本殿前でばったり伸びるオチを望遠で大きく捉える
const baseCam = shots([
  { t: 0, at: [-7.8, -0.2, 0.95], dist: 11.4, az: 204, el: 9, lens: 1.76 },
  { t: 3.0, at: [-7.2, -0.2, 0.95], dist: 10.6, az: 205, el: 9, lens: 1.82 },
  { t: 4.7, at: [-4.4, -0.1, 1.05], dist: 9.4, az: 208, el: 10, lens: 1.88 },
  { t: 7.4, at: midAim, dist: 8.6, az: 222, el: 10, lens: 1.72 },
  { t: 10.3, at: midAim, dist: 10.4, az: 288, el: 11, lens: 1.80 },
  { t: 13.8, at: midAim, dist: 10.8, az: 308, el: 13, lens: 1.78 },
  { t: 16.6, at: midAim, dist: 11.6, az: 256, el: 13, lens: 1.80 },
  { t: 19.4, at: headAim, dist: 8.8, az: 230, el: 6.0, lens: 2.08 },
  { t: 21.8, at: headAim, dist: 8.2, az: 242, el: 5.5, lens: 2.15 },
  { t: 23.6, at: midAim, dist: 9.8, az: 276, el: 9.5, lens: 1.92 },
  { t: 26.8, at: headAim, dist: 10.6, az: 224, el: 10.0, lens: 1.82 },
  { t: 29.4, at: midAim, dist: 11.4, az: 178, el: 11.0, lens: 1.78 },
  { t: 33.8, at: [-7.2, -0.2, 0.72], dist: 9.4, az: 202, el: 9.5, lens: 1.92 },
  { t: 38.0, at: [-7.0, -0.2, 0.75], dist: 11.0, az: 206, el: 11.5, lens: 1.72 },
], { sigma: 0.42, follow: 0.72 });

/** 激突の瞬間だけ 0.32 秒で収まる小さなカメラ衝撃（微細な縦沈み＋一瞬の望遠パンチ。酔わない・滑らかさ基準内）。 */
function cam(t) {
  const c = baseCam(t).slice();
  for (const hit of HITS) {
    const u = t - hit.t;
    if (u > 0 && u < 0.34) {
      const p = u / 0.34;
      const env = 16 * p * p * (1 - p) * (1 - p) * hit.power;
      c[2] -= env * 0.026;
      c[6] *= 1 + env * 0.055;
    }
  }
  return c;
}
cam.cuts = baseCam.cuts;

function hero(t) {
  const m = sampleFrame(t).men[0];
  return { at: [m.x, m.y, 1.05], facing: m.yaw };
}

function build() {
  const group = new THREE.Group();
  const troupe = buildShishiTroupe({ variant: 1, count: COUNT, id0: ID0, seed: 5 });
  group.add(troupe.group);

  const folk = [
    rigFigure({ role: 'chonin', id: 241, seed: 0, detail: true }),
    rigFigure({ role: 'onna', id: 242, seed: 2, detail: true }),
    rigFigure({ role: 'kodomo', id: 243, seed: 3, detail: false }),
    rigFigure({ role: 'chonin', id: 244, seed: 4, detail: false }),
  ];
  folk.forEach((f, i) => { f.group.userData.label = `見物人${i + 1}`; });
  group.add(...folk.map((f) => f.group));

  const fxGroup = new THREE.Group();
  fxGroup.userData.ghost = true;
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const sp = glowSprite(i % 2 ? 0xe8dcc2 : 0xc4aa82, 3.6, 0);
    sp.material.blending = THREE.NormalBlending;
    fxGroup.add(sp);
    return sp;
  });
  const rings = Array.from({ length: 2 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32).rotateX(-Math.PI / 2), add(0xfff0c6, 0.75));
    fxGroup.add(m);
    return m;
  });
  const CLODS = 44;
  const clodMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.09, 0), lam(0x6d563c), CLODS);
  clodMesh.frustumCulled = false;
  fxGroup.add(clodMesh);
  const pawCloud = glowSprite(0xe0d1b0, 1.8, 0);
  pawCloud.material.blending = THREE.NormalBlending;
  fxGroup.add(pawCloud);
  group.add(fxGroup);

  const D = new THREE.Object3D();

  return {
    group,
    look: (name) => troupe.look(name),
    update(st, c) {
      troupe.update(st.poses, st.lion, c, {
        tailLen: lerp(0.85, 0.55, st.shock),
        tailSway: st.poses[COUNT - 1].roll * 1.4,
      });

      st.folk.forEach((p, i) => {
        const f = folk[i];
        const k = f.spec.h;
        place(f, p.s, c);
        const hands = {};
        if (p.panic > 0.2) {
          hands.R = openHand(-1, [-0.22 * k, 1.32 * k, 0.18 * k], [0, 1, 0], [0, 0, 1], { w: p.panic });
          hands.L = openHand(1, [0.22 * k, 1.32 * k, 0.18 * k], [0, 1, 0], [0, 0, 1], { w: p.panic });
        } else if (p.hiding > 0.2) {
          // しゃがんだ体勢（depth 0.85）の頭のすぐ前で両手を構えて隠れる（手が確実に届く高さ）
          const hy = lerp(1.24, 0.90, p.hiding) * k;
          const hz = lerp(0.16, 0.34, p.hiding) * k;
          hands.R = openHand(-1, [-0.14 * k, hy, hz], [0.2, 1, 0], [0, 0, -1], { w: p.hiding });
          hands.L = openHand(1, [0.14 * k, hy, hz], [-0.2, 1, 0], [0, 0, -1], { w: p.hiding });
        } else if (p.peekRelief > 0.2 && i % 2 === 0) {
          const cl = 0.04 + 0.07 * Math.abs(Math.sin(c.t * 8.0 + i));
          hands.R = openHand(-1, [-cl * k, 1.04 * k, 0.28 * k], [0, 0.6, 1], [1, 0, 0], { w: p.peekRelief });
          hands.L = openHand(1, [cl * k, 1.04 * k, 0.28 * k], [0, 0.6, 1], [-1, 0, 0], { w: p.peekRelief });
        }
        act(f, p.s, {
          hands: Object.keys(hands).length ? hands : undefined,
          stance: p.hiding > 0.05 ? 'crouch' : undefined,
          depth: p.hiding * 0.85,
          stoop: p.hiding * 0.22,
          nod: p.hiding * 0.4,
        });
      });

      pawCloud.visible = st.pawDust.a > 0.05;
      if (pawCloud.visible) {
        c.put(pawCloud, st.pawDust.x, st.pawDust.y, 0.35 + 0.35 * st.pawDust.a, 0, true);
        pawCloud.scale.setScalar(0.9 + 1.1 * st.pawDust.a);
        pawCloud.material.opacity = 0.55 * st.pawDust.a;
      }

      const active = st.hits[0] || null;
      for (const sp of clouds) sp.visible = !!active;
      for (const rg of rings) rg.visible = !!active;
      clodMesh.visible = !!active;
      if (active) {
        const u = active.u;
        const [hx, hy] = active.at;
        const [dx, dy] = active.dir;
        clouds.forEach((sp, k) => {
          const a = k * 0.92 + active.id * 1.1;
          const r = 0.35 + (1.4 + 0.32 * k) * u * active.power;
          c.put(sp, hx - dx * 0.35 + Math.cos(a) * r, hy - dy * 0.35 + Math.sin(a) * r, 0.65 + (1.7 + 0.45 * k) * u, 0, true);
          sp.scale.setScalar((2.0 + 4.4 * u) * active.power);
          sp.material.opacity = 0.80 * (1 - u) * Math.min(1, u * 10);
        });
        rings.forEach((rg, k) => {
          const ru = clamp01((u - k * 0.08) / 0.85);
          const jitter = 0.08 * Math.sin(c.t * 48) * (1 - ru);
          c.put(rg, hx + jitter, hy + jitter, 0.35 + k * 0.45, 0, true);
          rg.scale.setScalar((0.5 + 6.5 * ru) * active.power);
          rg.material.opacity = 0.72 * (1 - ru);
        });
        const [wx0, wy0] = c.at(hx, hy);
        const gz0 = c.groundAt(wx0, wy0);
        for (let k = 0; k < CLODS; k++) {
          const h1 = hash(k * 5.1 + active.id * 17);
          const h2 = hash(k * 9.7 + active.id * 23);
          const h3 = hash(k * 3.3 + active.id * 31);
          const spread = (h1 - 0.5) * 2.2;
          const vx = (-dx * (1.2 + 2.8 * h2) - dy * spread * 1.8) * active.power;
          const vy = (-dy * (1.2 + 2.8 * h2) + dx * spread * 1.8) * active.power;
          const vz = (2.6 + 3.0 * h3) * active.power;
          const ts = u * 1.1;
          const z = 0.45 + vz * ts - 4.9 * ts * ts;
          D.position.set(wx0 + vx * ts, Math.max(gz0 + 0.04, gz0 + z), -(wy0 + vy * ts));
          D.rotation.set(ts * 10 * h1, ts * 8 * h2, k);
          D.scale.setScalar(z > -0.1 ? (0.55 + 0.85 * h3) * (1 - u * 0.5) : 0.0001);
          D.updateMatrix();
          clodMesh.setMatrixAt(k, D.matrix);
        }
        clodMesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export default { act: 'shishi2', info, state, cam, hero, build };
