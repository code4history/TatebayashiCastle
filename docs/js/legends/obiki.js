// 伝説の景: 狐の尾曳き・夜明稲荷（飛び込んで消える白狐）。
// 夜が白むころ、北の木橋を渡って光る白い尾を曳いて駆け込んでくる老いた白狐。
// 堤の道を駆け抜け、鳥居をくぐって夜明稲荷の社前で止まると、こちらを振り返って座り、
// 深く頭を下げて一礼し、夜明けの光とともに無数の光の粒となって社へ吸い込まれて消える。
import { shots } from '../legend_cam.js';
import {
  clamp01, hold, lerp, prog, pulse, rise, sm, track,
} from '../legend_core.js';
import { buildKitsune, foxSample } from './kitsune.js';

const DUR = 30;

const info = {
  dur: DUR, season: 'fuyu',
  stage: [86, 69, 0],
  ref: { a: [86.1, 68.8], yaw: 90 },
  reach: 2.0,
  clear: [[86, 69, 16], [96, 86, 16], [97, 102, 12]],
  zones: [[96, 92, 65]],
};

// 格子（out3d/v3/grid）で確かめた道筋 [lx, ly, dz（舞台の地面からの標高差）]:
// 北の道 → 木橋（アーチ状の盛り上がり）→ 堤の道 → 右カーブ → 鳥居（lx=+5.6, ly=-0.35）→ 社前（lx=+4.25, ly=-0.35）
const OBIKI_POINTS = [
  [10.2, 41.0, -0.22],
  [11.5, 37.0, -0.22],
  [11.5, 34.0, 0.24],
  [11.2, 31.5, 0.28],
  [10.6, 29.0, -0.23],
  [9.6, 25.0, -0.22],
  [8.8, 19.0, -0.22],
  [8.0, 12.5, -0.20],
  [7.8, 6.5, -0.18],
  [8.6, 2.2, -0.15],
  [8.2, -0.35, -0.12],
  [5.6, -0.35, -0.08],
  [4.25, -0.35, -0.04],
];
const TR = track(OBIKI_POINTS, { r: 1.5, look: 0.55 });

/** 0.0 秒から駆け込み、14.6 秒で社前（TR.len）に滑らかに減速して止まる距離 s と速さ v。 */
function runProfile(t) {
  const T = 14.6;
  const decel = 1.85;
  const vCruise = TR.len / (T - decel * 0.5);
  if (t <= 0) return { s: 0, v: vCruise };
  if (t >= T) return { s: TR.len, v: 0 };
  const f = (x) => x * x * x - 0.5 * x * x * x * x;
  if (t <= T - decel) return { s: vCruise * t, v: vCruise };
  const rem = T - t;
  const s = TR.len - vCruise * decel * f(rem / decel);
  const v = vCruise * sm(rem / decel);
  return { s, v };
}

function state(t) {
  const { s, v } = runProfile(t);
  const sample = foxSample(TR, s, v);

  // 14.6 秒で社前着 → 14.7〜16.25 秒で南側（カメラの手前側）を回ってこちら（東 yaw=+90°）へ優雅に振り返る
  const turnK = rise(t, 14.7, 16.25);
  const endYaw = TR.at(TR.len).yaw; // 西向き（-90°）
  const yaw = turnK > 0 ? endYaw - 180 * turnK : sample.yaw;
  const turnStep = turnK > 0 && turnK < 1 ? 0.35 * Math.sin(Math.PI * turnK) : 0;

  const sit = rise(t, 15.6, 16.9);
  const earAlert = hold(t, 16.5, 17.2, 18.4, 19.0);
  const jaw = pulse(t, 17.6, 0.38);
  const bow = hold(t, 18.6, 19.8, 21.3, 22.4);

  // 橋のたもと（上り口 s≈5.6・降り口 s≈11.6）の段差で軽やかに跳ねる
  const hopUp = 0.24 * pulse(s, 5.6, 1.35);
  const hopDown = 0.26 * pulse(s, 11.6, 1.45);
  const hop = Math.max(hopUp, hopDown);
  const pitchUp = -0.15 * Math.sin(Math.PI * 2 * prog(s, 4.3, 6.9)) * (s > 4.3 && s < 6.9 ? 1 : 0);
  const pitchDown = -0.16 * Math.sin(Math.PI * 2 * prog(s, 10.2, 13.0)) * (s > 10.2 && s < 13.0 ? 1 : 0);

  const running = v > 0.18;
  const trailPose = lerp(1.0, 0.42, sit);

  // 空: 0 秒から深い夜（0.76→0.80）で始まり、社前で振り返り礼をするころに東の空が茜〜白む夜明けへ
  const night = lerp(0.72, 0.80, rise(t, 0.0, 1.2)) * (1 - rise(t, 14.2, 22.5));
  const dawn = hold(t, 13.5, 19.2, 24.5, 29.0) * 0.94;

  // 21.8〜25.2 秒: 白狐が光の粒にほどけて消え、粒が社殿の奥 [1.1, -0.35, 1.35] へ吸い込まれる
  const dissolve = rise(t, 21.8, 25.0);
  const foxAlpha = 1 - dissolve;
  const fade = hold(t, 0, 1.0, DUR - 2.2, DUR);

  // 松明の火: 走るときは狐の少し前（わずかに左へ逃がして顔に被らせない）、振り返り始め（14.2 秒）から脇 [4.85, -1.05] へ回り込んで白狐の顔を常に前から照らす
  const torchOn = 1 - rise(t, 19.5, 21.5);
  const torchMove = rise(t, 14.1, 15.7);
  const ahead = TR.at(Math.min(TR.len, s + 1.4));
  const sideX = ahead.x + ahead.nx * (-0.25);
  const sideY = ahead.y + ahead.ny * (-0.25);
  const torchX = lerp(sideX, 4.85, torchMove);
  const torchY = lerp(sideY, -1.05, torchMove);

  // 尾の跡（縄張りの線）: 橋のほうから社前まで繊細な金白の帯で光り、社前で座る間は控えめに抑えて狐を主役にする
  const trailTo = s;
  const trailFrom = TR.len * rise(t, 20.5, 26.2);
  const trailA = lerp(0.86, 0.48, rise(t, 13.0, 15.8)) * (1 - rise(t, 25.4, 27.0));

  // 社へ吸い込まれる光の粒と、社殿の霊光
  const moteA = hold(t, 21.2, 22.5, 26.0, 27.6);
  const motePull = rise(t, 22.0, 26.8);
  const shrineGlow = pulse(t, 25.2, 2.5);

  // 灯り: 走るとき・座るときは松明の温かい光で白狐の正面を明るく照らし、消えるときは社殿の金白の霊光へ移る
  let lamp = null;
  if (shrineGlow > 0.08) {
    lamp = { x: 2.6, y: -0.35, z: 1.25, power: 40 * shrineGlow, color: 0xffe4a8, reach: 16, follow: true };
  } else if (torchOn > 0.01) {
    lamp = { x: lerp(torchX, 5.15, torchMove), y: lerp(torchY, -0.75, torchMove), z: 1.2, power: 42 * torchOn, color: 0xffac52, reach: 17, follow: true };
  }

  return {
    sky: { dusk: 0, night, dawn },
    fox: {
      x: sample.x,
      y: sample.y,
      yaw,
      bank: sample.bank,
      hop,
      pitch: pitchUp + pitchDown,
      travel: s + turnStep,
      v,
      running,
      sit,
      bow,
      trail: trailPose,
      earAlert,
      jaw,
      tailSwing: sit * (0.48 + 0.10 * Math.sin(t * 1.8)),
      a: foxAlpha,
    },
    torch: {
      x: torchX,
      y: torchY,
      z: lerp(0.95, 1.05, sit),
      a: torchOn,
    },
    lamp,
    trail: { from: trailFrom, to: trailTo, a: trailA },
    tailGlow: (0.20 + 0.28 * clamp01(1 - dissolve * 0.5)) * (1 - dissolve),
    motes: { x: sample.x, y: sample.y, to: [1.1, -0.35, 1.35], a: moteA, pull: motePull },
    fade,
  };
}

function foxAim(t) {
  const { s } = runProfile(t);
  const p = TR.at(s);
  return [p.x, p.y, p.z + 0.52];
}

// カメラ（望遠 lens: 1.55〜2.25。木橋〜道は躍動感ある中近景、社前では鳥居を額縁に白狐へグッと寄る）:
// 0〜5.5 秒: 木橋を跳ね渡る白狐を南東（az=146°, el=15°）から大きく捉える
// 5.5〜11.5 秒: 堤の道を駆けて右カーブへ入る白狐を低い目線で追う
// 11.5〜22.0 秒: 鳥居の正面開口（az=95°）から望遠 lens 2.25 でグッと寄り、振り返り・座り・一礼の白狐を大きく映す
// 22.0〜30.0 秒: 光の粒になって社へ吸い込まれるのを、鳥居越しから夜明けの光の中へゆっくり引きながら見守る
const cam = shots([
  { t: 0, at: foxAim, dist: 11.4, az: 146, el: 15, lens: 1.75 },
  { t: 5.5, at: foxAim, dist: 9.8, az: 136, el: 10, lens: 1.80 },
  { t: 10.5, at: foxAim, dist: 9.0, az: 103, el: 7, lens: 1.85 },
  { t: 14.4, at: [4.25, -0.35, 0.52], dist: 7.4, az: 94, el: 5.5, lens: 2.15 },
  { t: 19.5, at: [4.15, -0.35, 0.52], dist: 7.0, az: 95, el: 5.5, lens: 2.25 },
  { t: 24.0, at: [2.7, -0.35, 0.85], dist: 8.6, az: 96, el: 7, lens: 1.80 },
  { t: 30.0, at: [2.4, -0.35, 1.05], dist: 11.8, az: 100, el: 10, lens: 1.50 },
], { sigma: 0.45, follow: 0.75 });

function hero(t) {
  const st = state(t);
  const p = foxAim(t);
  const k = rise(t, 22.0, 26.0);
  return {
    at: [lerp(p[0], 1.8, k), lerp(p[1], -0.35, k), lerp(p[2] + 0.08, 1.1, k)],
    facing: st.fox.yaw,
  };
}

function build() {
  return buildKitsune({ track: TR });
}

export default { act: 'obiki', info, state, cam, hero, build };
