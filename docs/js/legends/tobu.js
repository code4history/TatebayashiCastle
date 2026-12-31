// 空を飛ぼうとした医者（記録上の逸話。岡谷繁実『館林叢談』。遠山椿吉『長沢理玄』〔1918 年〕12 頁の引用による。docs/research/yukari.md 3 節）。
// 藩医の長澤理玄は、人が空を飛べないはずはないと、雀の目方と羽をはかり、その割合で翼をこしらえて、六尺ばかりの板塀の上から飛んだ。
// 地に落ちて怪我をし、皆は「あまり奇を好むからだ」と笑った。のちに飛行機が現れて、人ははじめて、その卓見に服した。
// 年と場所は書いていないので、舞台は、秋元図の理玄の屋敷（裏宿二番町）の、門の西の庭。西の板塀から、東へ飛ぶ。
//
// 原点 = 庭のまん中、y = 主屋のほう（北北東）・x = 東南東。西（x = −4.8）に板塀、北（y = 8.5）に縁、南（y = −6.2）に生垣と通り。
//
// 筋（秒。目安）:
//   一幕 はかる    0〜5 縁台で、薬の秤に雀をのせ、弟の弘が書き留める ／ 5〜9 雀が飛び立ち、理玄が立って、両腕を広げてまねる ／ 9〜11 これだ、と下絵を指す
//   二幕 こしらえる 11〜20 竹の骨に、羽が 1 枚ずつ付いていく（日が暮れ、夜なべの灯、夜が明ける）
//   三幕 登る      20〜24 近所の人が集まる。たたんだ翼を背に、梯子で板塀へ ／ 24〜29 塀の上で、翼を広げる
//   四幕 飛ぶ      29 飛び出す。ふわりと浮いて、空をかく ／ 31 落ちる。羽が舞う
//   五幕 笑い      32〜38 ひと呼吸おいて、皆が笑う。父の周玄が足を診て、妻のふさが顔をふく ／ 38〜42 理玄は空を仰ぎ、髪の羽を 1 枚、風に放す
//   後の世         42〜50 羽が空へ昇り、雀の群れの向こうを、飛行機が横切る
import * as THREE from 'three';

import { clamp, clamp01, face, hash, hold, lerp, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { glowTexture } from '../legend_kit.js';
import { place, rigFigure } from '../legend_rig.js';
import { makeFude, makeLadder } from '../legend_tools.js';
import { makeEndai } from '../street_props.js';
import { banzai, belly, dress, gaze, hand, makeHakari, makeHane, makeHaneKago, makeHikoki, makeKakitsuke, makeRigen, makeSuzume, makeTsubasa, makeUma, mouth, pointAt, still, wearTsubasa } from './rigen.js';

const TAU = Math.PI * 2;
// ---------------------------------------------------------------- 舞台の割り
const fenceX = (y) => -4.8 - 0.0473 * y; // 西の板塀（道の側から奥へ、少し西へ振れる）
const TOP = 1.74; // 板塀の上（m。六尺には少し足りない）
const FY = -0.4, FX = fenceX(FY); // 飛び出す所
const BENCH = [-0.95, 4.5], SEAT = [-1.5, 4.42], WROTE = [-0.2, 5.15]; // 縁台・理玄の座る所・弘の立つ所
const WING = [-3.35, 1.3], STAND = 0.62; // こしらえる翼の付け根と、台の高さ（先は東）
const LAD = 4.02; // 梯子の足（塀から 0.76 m）
const FALLX = -0.35, FALLY = -0.12; // 落ちる所
const EDGE = 8.72; // 縁に腰掛ける人の、腰の所

// ---------------------------------------------------------------- 時刻
const TAKE = 5.2, STAND_UP = 6.1, MIMIC = 7.0, POINT = 9.2;
const WORK = 11.2, DONE = 19.2;
const CUT = 20.0, CLIMB = 20.9, UP = 23.6, OPEN = 24.3, CROUCH = 27.3, J = 29.0, HIT = J + 2.02;
const LAUGH = HIT + 0.95, SIT = HIT + 1.9, SU_ARR = 35.6, SORA = 37.6, PLUCK = 38.8, LET = 40.6;
const LATER = 43.2, DUR = 50.5;

/** 飛んでいる理玄の所と傾き。u = 飛び出してからの秒。 */
function flight(u) {
  const x = FX + (FALLX - FX) * (1 - Math.exp(-u / 0.72)) / (1 - Math.exp(-2.02 / 0.72));
  const y = lerp(FY, FALLY, clamp01(u / 2.02));
  let z;
  if (u < 0.5) z = TOP + 0.56 * Math.sin((u / 0.5) * Math.PI * 0.5);
  else if (u < 1.32) z = TOP + 0.56 - 0.16 * sm((u - 0.5) / 0.82) + 0.055 * Math.sin((u - 0.5) * 15);
  else { const z0 = TOP + 0.4, q = u - 1.32; z = Math.max(0, z0 - 0.5 * 8.75 * q * q); }
  const pitch = 0.62 * rise(u, 0.05, 0.5) - 0.25 * rise(u, 0.6, 1.2) - 0.72 * rise(u, 1.3, 1.85) + 0.35 * rise(u, 1.9, 2.1);
  return { x, y, z, pitch };
}

/** 点の並びを、なめらかに通る道（Catmull-Rom）。k は 0〜1。 */
function along(pts, k) {
  const n = pts.length - 1, q = clamp01(k) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i;
  const P = (j) => pts[clamp(j, 0, n)];
  return pts[0].map((_, c) => {
    const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]];
    return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
  });
}
/** 雀 1 羽の飛び方: t0 に飛び立ち、t1 に着く（無ければ、飛び去る）。羽ばたいては、羽を閉じて滑る。 */
function birdFly(t, i, t0, t1, pts) {
  const k = (t - t0) / (t1 - t0), e = pts.length > 2 ? k * (0.6 + 0.4 * Math.min(1, k * 3)) : k;
  const p = along(pts, e), q = along(pts, Math.min(1, e + 0.02)), r = along(pts, Math.max(0, e - 0.02));
  const dx = q[0] - r[0], dy = q[1] - r[1], dz = q[2] - r[2];
  const beat = (t * 13 + i * 0.37) % 1, glide = Math.sin(t * 5.1 + i * 2.2) > 0.62 && k > 0.2;
  return { p, yaw: face(dx, dy), open: glide ? 0.25 : 1, flap: glide ? 0 : 0.95 * Math.cos(TAU * beat), pitch: clamp(Math.atan2(dz, Math.hypot(dx, dy)) * 0.6, -0.7, 0.8) + 0.25, peck: 0 };
}
/** 地面や塀の上の雀: ついばみ、ときどき跳ねる。 */
function birdSit(t, i, [x, y, z], yaw) {
  const q = t * 0.9 + i * 1.7, n = Math.floor(q), u = q - n, hop = u < 0.16 ? Math.sin((u / 0.16) * Math.PI) : 0;
  const off = (m) => [0.16 * (hash(m * 3 + i) - 0.5), 0.16 * (hash(m * 5 + i + 2) - 0.5)], a = off(n - 1), b = off(n), k = sm(u / 0.16);
  const ground = z < 0.1;
  return { p: [x + (ground ? lerp(a[0], b[0], k) * 2 : 0), y + (ground ? lerp(a[1], b[1], k) * 2 : 0), z + 0.06 * hop * (ground ? 1 : 0)], yaw: yaw + 70 * (lerp(hash(n - 1 + i * 9), hash(n + i * 9), k) - 0.5), open: 0, flap: 0, pitch: 0, peck: ground ? sm(pulse(u, 0.55, 0.12) + pulse(u, 0.78, 0.1)) : 0 };
}
const GROUND = [[-2.7, -2.4], [-1.6, -3.2], [-0.4, -2.2], [0.5, -3.6], [-3.4, -1.5]], RAIL = [1.5, 2.15, 3.1];
/** 雀 9 羽。0 = 秤の雀。 */
function birds(t) {
  const out = [];
  // 0: 皿の上 → 理玄の顔の前で羽ばたく → 塀の上 → 理玄と並んで飛び、空へ
  const perch = [fenceX(0.35), 0.35, TOP], pan = [SEAT[0] + 0.13, SEAT[1] - 0.5, 0.86];
  if (t < TAKE) out.push({ ...birdSit(t, 0, pan, 150), p: pan, inPan: true, peck: 0.5 * pulse(t, 2.2, 0.25) });
  else if (t < TAKE + 3.4) out.push(birdFly(t, 0, TAKE, TAKE + 3.4, [pan, [-1.5, 3.55, 1.55], [-1.15, 2.7, 1.9], [-1.9, 1.9, 2.2], [-3.4, 0.9, 2.35], perch]));
  else if (t < J + 0.12) out.push(birdSit(t, 0, perch, 100));
  else out.push(birdFly(t, 0, J + 0.12, J + 5.5, [perch, [-3.6, -1.0, 2.6], [-1.7, -1.1, 2.75], [0.4, 0.3, 3.1], [2.5, 4.5, 5.2], [-1.0, 12, 9.5], [-9, 26, 18]]));
  GROUND.forEach(([x, y], i) => {
    const n = i + 1, go = J - 0.12 + 0.13 * i;
    out.push(t < go ? birdSit(t, n, [x, y, 0], hash(n) * 360) : birdFly(t, n, go, go + 3.6 + 0.5 * hash(n), [[x, y, 0], [x + 1.2, y + 1.5, 1.6], [x + 2.6 + n * 0.4, y + 5, 4.2 + 0.4 * n], [x + 1, y + 15, 9 + n], [x - 6 + 2 * n, y + 34, 19 + n]]));
  });
  RAIL.forEach((y, i) => {
    const n = i + 6, go = J - 0.3 - 0.06 * i;
    out.push(t < go ? birdSit(t, n, [fenceX(y), y, TOP], 90 + 40 * i) : birdFly(t, n, go, go + 3.8, [[fenceX(y), y, TOP], [fenceX(y) - 0.6, y + 1.4, 2.9], [-7 - i, y + 7, 6], [-6, y + 20, 13 + i], [-12 + 3 * i, y + 40, 22]]));
  });
  // 羽が空へ昇るとき、群れがもう一度、屋根の上を回って、高く去る
  if (t > LET - 1.2) {
    for (let i = 0; i < out.length; i++) {
      const t0 = LET - 1.0 + 0.16 * i, r = 0.5 + hash(i + 3);
      const s = birdFly(t, i, t0, t0 + 8.6, [[-16 - 2 * i, 12 + 3 * r, 7 + r], [-7 - i, 17 + 2 * r, 9 + 1.5 * r], [1 + 0.6 * i, 20 + 3 * r, 12.5 + 1.6 * r], [7, 27 + 4 * r, 19 + 2 * r], [2, 44 + 4 * r, 31 + 3 * r], [-12, 80, 54 + 5 * r]]);
      out[i] = t < t0 ? { ...s, hide: true } : s;
    }
  }
  return out;
}

// ---------------------------------------------------------------- 人
const rigen1 = walker({ at: SEAT, yaw: 180, t: 0 }, [{ until: STAND_UP + 0.7 }, { go: [[-1.55, 3.55]], speed: 0.7, r: 0.1 }, { until: POINT }, { face: [BENCH[0] + 0.25, BENCH[1]], dur: 0.5 }]);
// 二幕: 翼の北側（羽の側）を、先から付け根へ、羽を付けながら動く
const workX = (t) => lerp(WING[0] + 2.05, WING[0] + 0.35, rise(t, WORK + 0.6, DONE - 0.7));
const hiro1 = walker({ at: WROTE, yaw: 195, t: 0 }, [{ until: WORK - 1.0 }]);
const hiro3 = walker({ at: [-LAD - 0.14, FY + 0.3], yaw: 240, t: CUT }, [{ until: UP + 0.5 }, { go: [[-2.75, 0.75]], speed: 0.8, r: 0.1 }, { face: [FX, FY] }, { until: J + 0.7 }, { face: 100, dur: 0.6 }, { until: HIT + 0.25 }, { go: [[-1.35, 0.72]], speed: 1.8, r: 0.2 }, { face: [FALLX, FALLY] }]);
const fusa = walker({ at: [-1.15, EDGE - 0.36], yaw: 180, t: CUT }, [{ until: HIT + 0.5 }, { go: [[-0.5, 5.4], [0.42, 1.0]], speed: 1.75, r: 0.5 }, { face: [FALLX, FALLY] }]);
const shugen = walker({ at: [-2.45, EDGE - 0.36], yaw: 180, t: CUT }, [{ until: HIT + 0.7 }, { go: [[-1.4, 5.0], [1.7, 2.2], [1.5, 0.1], [0.96, -0.55]], speed: 2.85, r: 0.6 }, { face: [0.72, -0.05] }]);
/** 見物の人: 所・役柄・体・着物・笑い方（0 = 腹を抱える・1 = のけぞる・2 = 指をさす）・子は跳ねる。 */
const FOLK = [
  { at: [1.75, -1.75], role: 'kodomo', body: 'otokonoko', kid: true, way: 2 },
  { at: [2.5, -0.65], role: 'wakato', body: 'otokonoko', kid: true, way: 0 },
  { at: [2.55, -2.55], role: 'kodomo', body: 'onnanoko', kid: true, way: 1 },
  { at: [3.35, 1.55], role: 'aruji', body: 'rojin', way: 0 },
  { at: [3.95, 0.45], role: 'wakato', body: 'otoko', way: 1 },
  { at: [3.75, -1.35], role: 'gejo', body: 'onna', way: 0 },
  { at: [4.7, -0.55], role: 'chugen', body: 'otoko', way: 2 },
  { at: [2.95, 2.85], role: 'okusama', body: 'onna', way: 3 },
  { at: [4.4, 2.25], role: 'aruji', body: 'otoko', way: 2 },
  { at: [4.35, -4.1], role: 'chugen', body: 'otoko', way: 1 },
  { at: [4.75, 1.4], role: 'gejo', body: 'musume', way: 3 },
];

function state(t) {
  const two = t >= WORK - 0.2 && t < CUT, three = t >= CUT;
  // ---- 理玄
  const R = { mode: 'bench', z: 0, pitch: 0, wings: null };
  if (t < WORK - 0.2) {
    const up = rise(t, STAND_UP, STAND_UP + 0.75);
    Object.assign(R, { s: rigen1(t), sit: 1 - up, hakari: 1 - rise(t, TAKE + 0.35, TAKE + 0.8), weigh: hold(t, 0.4, 1.4, 3.4, 4.2),
      spread: hold(t, MIMIC, MIMIC + 0.7, POINT - 0.5, POINT + 0.2), beat: Math.sin(TAU * 0.95 * (t - MIMIC)) * hold(t, MIMIC + 0.6, MIMIC + 1.0, POINT - 0.8, POINT - 0.3), point: hold(t, POINT + 0.3, POINT + 0.8, WORK - 0.6, WORK - 0.2) });
  } else if (two) {
    const x = workX(t), q = t * 1.15, n = Math.floor(q), u = q - n;
    Object.assign(R, { mode: 'work', s: { ...still(x, WING[1] + 0.98, 180), travel: (WING[0] + 2.05 - x) * 1.6, stride: 0.35 * (t > WORK + 0.6 && t < DONE - 0.7 ? 1 : 0) }, reach: 0.5 - 0.5 * Math.cos(TAU * u), n, done: rise(t, DONE - 0.5, DONE + 0.1) });
  } else if (t < UP) {
    const h = clamp((t - CLIMB) * 0.72, 0, 1.36);
    Object.assign(R, { mode: 'climb', h, moving: t > CLIMB && h < 1.35, wings: { fold: 1, flap: -0.1, tw: 0.1 } });
  } else if (t < J) {
    // 塀の上。揺れる足もとで、翼を広げ、三度はばたいて、膝をためる
    const open = rise(t, OPEN, OPEN + 1.25), w = (1 - 0.7 * rise(t, CROUCH, CROUCH + 0.5)), fl = clamp01((t - CROUCH) / 0.4), ph = (t - CROUCH) * 1.75;
    const deep = Math.max(0.75 * hold(t, CROUCH, CROUCH + 0.4, J - 0.12, J + 0.1), 0);
    Object.assign(R, { mode: 'top', s: still(FX, FY, lerp(270, 90, rise(t, UP, UP + 0.75))), z: TOP, sway: 0.075 * w * Math.sin(t * 2.7) + 0.05 * w * Math.sin(t * 4.3 + 1), deep: deep * (0.55 + 0.45 * Math.cos(TAU * ph)) + 0.55 * rise(t, J - 0.42, J - 0.14) * (1 - rise(t, J - 0.1, J)),
      wings: { fold: 1 - open, flap: 0.12 + 0.16 * w * Math.sin(t * 2.1) * open + fl * 0.62 * Math.sin(TAU * ph + 1.2), droop: -0.2 * fl * Math.cos(TAU * ph + 1.2) + 0.08, tilt: 0.12 * w * Math.sin(t * 2.7 + 0.6), sweep: 0.12,
        tw: 0.05 + (0.5 - 0.22 * fl) * open * (1 - rise(t, J - 0.4, J)) } }); // 前縁を起こして、羽の並びを下の人に見せる
  } else if (t < HIT) {
    const u = t - J, q = flight(u), pan = rise(u, 0.5, 0.75), ph = 2.3 * u + 2.4 * Math.max(0, u - 0.6);
    Object.assign(R, { mode: 'air', s: { ...still(q.x, q.y, 90), travel: 3.6 * Math.max(0, u - 0.45), stride: pan, run: true }, z: q.z, pitch: q.pitch, legs: rise(u, 1.35, 1.8), panic: pan,
      wings: { fold: 0, flap: 0.1 + lerp(0.55, 0.95, pan) * Math.sin(TAU * ph - 0.4) + 0.55 * rise(u, 1.3, 1.7), droop: -0.28 * Math.cos(TAU * ph - 0.4), sweep: 0.1 + 0.15 * pan, tilt: 0.16 * pan * Math.sin(u * 9), bend: 0 } });
  } else {
    // 尻もち。目を回し、起き上がろうとして、足をおさえる → 空を仰ぐ → 髪の羽を、風に放す
    const v = t - HIT, slide = 0.45 * (1 - Math.exp(-v / 0.18)), sky = rise(t, SORA, SORA + 0.8);
    Object.assign(R, { mode: 'down', s: still(FALLX + slide, FALLY, 90 + 14 * rise(t, SIT, SIT + 1)), dizzy: hold(v, 0.2, 0.5, 1.6, 2.4), bounce: 0.1 * Math.exp(-v * 5) * Math.abs(Math.sin(v * 11)), ankle: hold(t, SIT, SIT + 0.6, SORA - 0.5, SORA), sky, laugh: hold(t, SORA + 0.3, SORA + 0.7, PLUCK - 0.2, PLUCK + 0.3),
      pluck: hold(t, PLUCK, PLUCK + 0.55, LET + 0.7, LET + 1.5), show: rise(t, PLUCK + 0.75, PLUCK + 1.5), let: rise(t, LET, LET + 0.3),
      wings: { fold: 0, flap: -0.2 + 0.5 * Math.exp(-v * 4) * Math.cos(v * 13), sweep: 0.3, droop: -0.06, bend: Math.min(1, v * 6) * (0.85 + 0.15 * Math.cos(v * 9) * Math.exp(-v * 2)), tilt: -0.06 }, hold: 1 - rise(v, 0.5, 1.1) });
  }
  const at = R.s ? [R.s.x, R.s.y, R.z] : [-LAD, FY, 0];
  // ---- 弘
  const H = two
    ? { mode: 'work', s: { ...still(lerp(WING[0] + 0.5, WING[0] + 1.75, rise(t, WORK + 1.5, DONE - 1.2)), WING[1] + 1.0, 180), travel: 1.6 * rise(t, WORK + 1.5, DONE - 1.2), stride: 0.3 }, reach: 0.5 - 0.5 * Math.cos(TAU * (t * 1.05 + 0.4)), done: rise(t, DONE - 0.3, DONE + 0.3) }
    : three ? { mode: t < UP + 0.5 ? 'ladder' : 'watch', s: hiro3(t), hold: 1 - rise(t, UP + 0.1, UP + 0.5), help: hold(t, SIT, SIT + 0.8, SORA, SORA + 0.8) }
      : { mode: 'write', s: hiro1(t), write: hold(t, 1.0, 1.5, 4.4, 5.0), gape: hold(t, MIMIC + 0.3, MIMIC + 0.8, POINT, POINT + 0.5) };
  // ---- 見物・家の人
  const head = [at[0], at[1], at[2] + 1.35];
  const see = t < HIT ? head : [at[0], at[1], 0.75];
  const sky = rise(t, SORA + 0.9, SORA + 1.7), SKYPT = [2, 26, 15];
  const seeing = (s, eye) => { const a = gaze(s, see, eye), b = gaze(s, SKYPT, eye); return { look: lerp(a.look, b.look, sky), nod: lerp(a.nod, b.nod, sky) }; };
  const folk = FOLK.map((m, i) => {
    const s = still(m.at[0], m.at[1], face(FX + 1.6 - m.at[0], FY - m.at[1]));
    const d = 0.35 * hash(i + 5), back = hold(t, HIT - 0.25 + 0.4 * d, HIT + 0.05 + 0.4 * d, HIT + 0.5 + d, HIT + 1.0 + d);
    return { s, ...seeing(s, m.kid ? 1.0 : 1.45), hop: m.kid ? Math.abs(Math.sin((t + d * 3) * 5.2)) * hold(t, CUT + 0.3 + d, CUT + 0.8 + d, CROUCH, CROUCH + 0.4) : 0,
      talk: hold(t, CUT + 0.4, CUT + 0.9, OPEN + 0.2, OPEN + 0.8) * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1)), awe: hold(t, OPEN + 0.4 + d, OPEN + 1.0 + d, HIT + 0.2, HIT + 0.8), back,
      laugh: hold(t, LAUGH + 0.9 * d, LAUGH + 0.5 + 0.9 * d, SORA + 0.4 + d, SORA + 1.5 + d), shake: Math.sin(TAU * 2.7 * t + i * 1.9) };
  });
  const F = { s: fusa(t), sit: 1 - rise(t, HIT + 0.05, HIT + 0.5), hide: hold(t, CROUCH, CROUCH + 0.5, HIT + 0.1, HIT + 0.4), kneel: rise(t, 35.2, 36.0), wipe: hold(t, 36.0, 36.5, SORA + 0.2, SORA + 0.7) };
  const S = { s: shugen(t), sit: 1 - rise(t, HIT + 0.4, HIT + 0.95), shake: hold(t, OPEN + 0.6, OPEN + 1.0, CROUCH, CROUCH + 0.4) * Math.sin(t * 5.2), kneel: rise(t, SU_ARR - 0.3, SU_ARR + 0.5), feel: hold(t, SU_ARR + 0.4, SU_ARR + 1.0, SORA + 0.4, SORA + 1.0) };
  for (const m of [F, S]) Object.assign(m, seeing(m.s, 1.35 - 0.5 * m.kneel));
  Object.assign(H, three ? seeing(H.s, 1.45) : {});

  // ---- 空: 夜なべのあいだに日が暮れて明け、終わりは、後の世の夕空
  const night = hold(t, 13.0, 14.6, 16.6, 18.4), late = rise(t, LATER - 1.6, LATER + 1.6);
  return {
    t, fade: hold(t, 0, 1.0, DUR - 1.3, DUR), veil: Math.max(hold(t, CUT - 0.45, CUT - 0.05, CUT + 0.05, CUT + 0.55), hold(t, WORK - 0.6, WORK - 0.22, WORK - 0.18, WORK + 0.3)),
    sky: { night: 0.68 * night, dusk: 0.8 * hold(t, 12.4, 13.6, 13.9, 15.0) + 0.78 * late, dawn: 0.75 * hold(t, 16.6, 17.8, 18.0, 19.6) },
    R, H, F, S, folk, at, birds: birds(t), two, three, lampOn: night,
    grow: t < WORK ? 0 : clamp01((t - WORK - 0.5) / (DONE - WORK - 1.1)), second: rise(t, 14.0, 17.5),
    hane: t < LET ? null : t - LET, later: t - LATER, plane: t > LATER ? PLANE(t - LATER) : null,
  };
}

// ---------------------------------------------------------------- 羽 1 枚が、風に昇る
const haneAt = (u) => {
  const k = 1 - Math.exp(-u / 1.4);
  return [FALLX + 0.62 + 0.75 * Math.sin(u * 1.25) * Math.min(1, u * 0.7) + 0.5 * u, FALLY + 0.35 + 0.35 * u + 0.4 * Math.sin(u * 0.9 + 1), 1.3 + 1.05 * u + 0.35 * u * u * k];
};

// ---------------------------------------------------------------- カメラ
const airAt = (t) => { const q = flight(clamp(t - J, 0, 2.02)); return [lerp(q.x, -1.6, 0.35), -0.2, Math.max(0.95, q.z * 0.6 + 0.75)]; };
const haneCam = (t) => { const p = haneAt(clamp(t - LET, 0, 6)); return [p[0], p[1] + 0.4, p[2]]; };
const cam = shots([
  // 一幕: 生垣ごしに、庭と縁台。秤の雀へ寄る
  { t: 0, at: [-0.6, 3.9, 1.0], dist: 9.6, az: 168, el: 13, lens: 1.05 },
  { t: 2.6, at: [-1.05, 4.2, 0.98], dist: 4.6, az: 172, el: 9, lens: 1.55 },
  { t: TAKE - 0.4, at: [-1.12, 4.1, 0.98], dist: 4.2, az: 174, el: 8, lens: 1.75 },
  { t: MIMIC + 0.9, at: [-1.2, 3.7, 1.25], dist: 5.4, az: 170, el: 4, lens: 1.25 }, // 立って、両腕を広げる
  { t: POINT + 0.6, at: [-1.1, 3.8, 1.15], dist: 5.0, az: 164, el: 7, lens: 1.35 },
  // 二幕: 竹の骨に、羽が付いていく。日が暮れて、灯がともり、夜が明ける
  { t: WORK - 0.2, at: [-2.0, 1.75, 0.98], dist: 6.6, az: 154, el: 15, lens: 1.25, cut: true },
  { t: WORK + 0.9, at: [-2.0, 1.75, 0.98], dist: 6.2, az: 158, el: 17, lens: 1.3 },
  { t: 15.4, at: [-2.1, 1.7, 0.95], dist: 5.0, az: 176, el: 19, lens: 1.35 },
  { t: DONE, at: [-2.15, 1.7, 0.95], dist: 5.6, az: 194, el: 17, lens: 1.25 },
  // 三幕: 集まった人ごしに、梯子を登る理玄
  { t: CUT, at: [-2.6, -0.2, 1.35], dist: 6.2, az: 124, el: 8, lens: 1.0, cut: true },
  { t: UP - 0.4, at: [-3.9, -0.3, 1.9], dist: 7.0, az: 120, el: 3, lens: 1.25 },
  { t: OPEN + 1.3, at: [-4.3, -0.3, 2.45], dist: 5.6, az: 110, el: -9, lens: 0.9 }, // 塀の上で、翼を広げる（見上げる）
  { t: CROUCH + 0.2, at: [-4.2, -0.3, 2.35], dist: 5.4, az: 116, el: -9, lens: 0.95 },
  // 四幕: 横から。塀から庭へ、いっぱいに（生垣が y = −6.2 にあるので、その内側から、広く写す）
  { t: J - 0.5, at: [-3.2, -0.25, 1.95], dist: 5.4, az: 160, el: 1, lens: 0.84 },
  { t: J + 0.6, at: airAt, dist: 5.3, az: 170, el: 1, lens: 0.82, follow: 0.35 },
  { t: HIT + 0.1, at: airAt, dist: 5.2, az: 176, el: 6, lens: 0.88, follow: 0.35 },
  // 五幕: 落ちた理玄と、笑う人
  { t: HIT + 1.3, at: [0.4, 0, 0.85], dist: 5.3, az: 184, el: 9, lens: 0.88 },
  { t: LAUGH + 2.2, at: [1.45, 0.1, 0.98], dist: 5.6, az: 194, el: 12, lens: 0.84 },
  { t: 36.4, at: [0.15, 0.1, 0.72], dist: 5.6, az: 172, el: 9, lens: 1.35 },
  { t: PLUCK + 0.9, at: [0.2, 0.05, 1.0], dist: 4.8, az: 158, el: 3, lens: 1.45 },
  { t: LET + 0.9, at: haneCam, dist: 5.4, az: 168, el: -8, lens: 1.2, follow: 0.6 },
  { t: LET + 2.6, at: haneCam, dist: 9.5, az: 176, el: -24, lens: 1.1, follow: 0.6 },
  // 後の世: 屋根の上の空を、飛行機が横切る
  { t: LATER + 2.4, at: [0.5, 21, 16.4], dist: 29, az: 180, el: -28, lens: 1.35 },
  { t: DUR, at: [2.5, 21, 17.2], dist: 29, az: 180, el: -30, lens: 1.5 },
]);

/** 飛行機の所（局所の [右, 前, 高さ]）。u = LATER からの秒。 */
const PLANE = (u) => [-44 + 12.2 * u, 46 - 1.4 * u, 27.5 + 0.9 * u + 0.4 * Math.sin(u * 1.1)];
function hero(t) {
  if (t < WORK) { const s = rigen1(t); return { at: [s.x + 0.2, s.y - 0.1, t < STAND_UP ? 0.95 : 1.25] }; }
  if (t < CUT) return { at: [workX(t), WING[1] + 0.55, 0.9] };
  if (t < CUT + 0.6) return null;
  if (t < UP) return { at: [-LAD - 0.1, FY, 1.2 + clamp((t - CLIMB) * 0.72, 0, 1.36)] };
  if (t < J) return { at: [FX + 0.1, FY, TOP + 0.95] };
  if (t < HIT) { const q = flight(t - J); return { at: [q.x, q.y, q.z + 0.85] }; }
  if (t < LET + 0.5) return { at: [FALLX + 0.4, FALLY, 0.75], pin: t > LAUGH && t < 35 ? [2.4, -0.2, 1.1] : undefined };
  if (t < LATER) return { at: haneAt(t - LET) };
  if (t > LATER + 1.8) return { at: PLANE(t - LATER) };
  return null;
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const v0 = V(0, 0, 0), v1 = V(0, 0, 0);

function build() {
  const g = new THREE.Group();
  const rigen = makeRigen({ id: 215 }), W = wearTsubasa(rigen);
  rigen.group.rotation.order = 'YXZ';
  Object.assign(rigen.group.userData, { air: true, touch: true, sidestep: true });
  const fig = (o, label, more = {}) => { const f = rigFigure(o); Object.assign(f.group.userData, { label, ...more }); g.add(f.group); return f; };
  const hiro = fig({ role: 'wakato', id: 224, seed: 3, dress: dress(0x59694f, 2), look: { h: 0.95, hakama: [0x4a4f5c] } }, '弟の弘', { close: true });
  const fusaF = fig({ role: 'okusama', id: 231, seed: 5, dress: dress(0x6d5a72, 9, 0x8f3f3a) }, '妻のふさ', { indoor: true, close: true, touch: true }); // 縁に腰掛ける
  const shuF = fig({ role: 'aruji', body: 'rojin', id: 236, seed: 1, dress: dress(0x55524a, 0) }, '父の周玄', { indoor: true, close: true });
  const folk = FOLK.map((m, i) => fig({ role: m.role, body: m.body, id: 240 + i * 7, seed: (i * 2 + 1) % 6, detail: true }, `見物${i + 1}`, { close: true, air: !!m.kid, indoor: true })); // 軒の下に立つ人もいる
  g.add(rigen.group);

  // 道具
  const endai = makeEndai({ seed: 3 }).group;
  const hakari = makeHakari(), kaki = makeKakitsuke(), fude = makeFude(), kago = makeHaneKago(), umas = [makeUma(STAND), makeUma(STAND)];
  const wing = makeTsubasa(1), wing2 = makeTsubasa(-1), ladder = makeLadder({ length: 2.35 });
  kaki.userData.label = '下絵'; endai.userData.label = '縁台'; kago.userData.label = '羽の籠'; ladder.userData.label = '梯子';
  for (const o of [ladder, endai, wing.group, wing2.group, kago, ...umas]) o.userData.touch = true;
  wing.group.userData.label = 'こしらえている翼';
  wing2.group.userData.label = 'もう片方の翼';
  // 夜なべの灯（縁台の行灯の代わりの、手燭）
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 14), new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.95 }));
  lamp.userData.ghost = true;
  const flock = Array.from({ length: 9 }, () => makeSuzume());
  flock.forEach((b, i) => { b.group.userData.label = `雀${i + 1}`; b.group.userData.ghost = true; });
  // 舞う羽（36 枚）・土けむり
  const hane = Array.from({ length: 36 }, (_, i) => makeHane(i)), one = makeHane(1);
  hane.forEach((o) => { o.userData.ghost = true; });
  one.userData.ghost = true;
  const dust = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xb7a27e, transparent: true, depthWrite: false, opacity: 0 })); s.userData.ghost = true; return s; });
  const plane = makeHikoki();
  g.add(endai, hakari.group, kaki, fude, kago, ...umas, wing.group, wing2.group, ladder, lamp, one, plane.group, ...flock.map((b) => b.group), ...hane, ...dust);

  const world = (c, [x, y, z], v) => { const [wx, wy] = c.at(x, y); return v.set(wx, c.baseZ + z, -wy); };
  /** 梯子の桁の握り: side = 1 は、登る人の右（北の桁）・−1 は左（南の桁）。物の前を向いて、右は局所の −x。 */
  const RAIL = (side, along) => ({ p: V(-0.24 * side, along, 0), axis: V(0, 1, 0), slide: [-0.3, 0.3] });

  return {
    group: g,
    look: (name) => (name === 'hiro' ? hiro.R : name === 'fusa' ? fusaF.group : name === 'folk' ? folk[1].group : name === 'wing' ? wing.group : rigen.R).getWorldPosition(new THREE.Vector3()),
    update(st, c) {
      const { t, R, H, F, S } = st;
      // ---- 据えてある物
      c.put(endai, BENCH[0], BENCH[1], 0, 180, true);
      c.put(kaki, BENCH[0] + 0.55, BENCH[1] - 0.05, 0.415, 180, true);
      kaki.scale.setScalar(1.15);
      c.put(kago, two(t) ? WING[0] + 2.75 : BENCH[0] + 1.35, two(t) ? WING[1] + 0.9 : BENCH[1] - 0.3, 0, 30, true);
      const before = t < CUT;
      umas.forEach((u, i) => { u.visible = before; c.put(u, WING[0] + 0.45 + 1.3 * i, WING[1] + 0.02, 0, 90, true); });
      wing.group.visible = before;
      c.put(wing.group, WING[0], WING[1], STAND + 0.06, 180, true);
      wing.group.quaternion.setFromAxisAngle(v0.set(0, 1, 0), wing.group.rotation.y);
      const qy = wing.group.quaternion.clone();
      wing.set({ d: [1, 0.012, 0], tw: 0, grow: st.grow, droop: -0.02 });
      wing.group.quaternion.premultiply(qy);
      // 右の翼は、できあがると、縁に立てかけてある
      wing2.group.visible = before && st.second > 0.001;
      c.put(wing2.group, 2.05, 7.35, 0.08, 180, true);
      const q2 = wing2.group.quaternion.setFromAxisAngle(v0.set(0, 1, 0), wing2.group.rotation.y).clone();
      wing2.set({ d: [-0.18, 0.9, -0.36], tw: -0.35, grow: st.second, fold: 0.86 });
      wing2.group.quaternion.premultiply(q2);
      lamp.visible = st.lampOn > 0.02;
      c.put(lamp, WING[0] + 2.35, WING[1] - 0.1, STAND + 0.16, 0, true);
      lamp.material.opacity = 0.95 * st.lampOn;
      if (st.lampOn > 0.02) c.lamp(WING[0] + 2.2, WING[1] + 0.35, 1.25, 11 * st.lampOn * (0.93 + 0.07 * Math.sin(t * 7)), { color: 0xffb25a, reach: 8, follow: true });

      // ---- 理玄
      W.mount.visible = !!R.wings;
      const inPan = st.birds[0].inPan;
      hakari.group.visible = R.mode === 'bench' && R.hakari > 0.02;
      if (R.mode === 'bench') {
        place(rigen, R.s, c);
        const k = rigen.spec.h, hold1 = R.hakari;
        // 秤: 左の手で下げ緒をつまみ、右の手を竿の先のおもりへ
        const cord = [0.02, 1.02 + 0.02 * Math.sin(t * 1.3), 0.44];
        const sp = R.spread, el = 0.32 + 0.5 * R.beat;
        const wingArm = (s) => ({ p: [s * (0.185 + 0.5 * Math.cos(el)) * k, (1.19 + 0.5 * Math.sin(el)) * k, 0.05], axis: [0, 0, 1], hold: 'flat', n: [0, 1, 0], w: 1 });
        const mixH = (a, b, w) => (w > 0.5 ? { ...b, w: (w - 0.5) * 2 } : { ...a, w: (a.w ?? 1) * (1 - 2 * w) });
        const low = { L: { p: cord, axis: [0, 1, 0], hold: 'pinch', w: hold1 }, R: { p: [cord[0] - 0.17, cord[1] - 0.045, cord[2] + 0.01], axis: [0, 1, 0], hold: 'pinch', w: hold1 * (0.4 + 0.6 * R.weigh) } };
        const hands = { L: mixH(low.L, wingArm(1), sp), R: mixH(low.R, wingArm(-1), sp) };
        if (R.point > 0.01) hands.R = { p: [-0.12, 0.98, 0.5], axis: [0.2, 1, 0.2], hold: 'flat', n: [1, 0, 0], w: R.point };
        const b0 = st.birds[0].p, gz = gaze(R.s, b0, 1.5 - 0.42 * R.sit);
        rigen.set({ travel: R.s.travel, stride: R.s.stride, stance: R.sit > 0.01 ? 'sit' : undefined, seat: 0.42, depth: R.sit, stoop: 0.12 * R.sit * hold1 + 0.16 * R.point - 0.05 * sp, nod: R.point > 0.4 ? 0.6 : gz.nod * 0.9, look: R.point > 0.4 ? -0.2 : gz.look, hands });
        if (hakari.group.visible) {
          rigen.group.updateWorldMatrix(true, true);
          rigen.L.getWorldPosition(v0);
          hakari.group.position.copy(v0);
          hakari.group.rotation.y = rigen.group.rotation.y + Math.PI;
          hakari.set(0.16 * Math.exp(-t * 0.7) * Math.cos(t * 5) + (inPan ? 0 : -0.35) + 0.02 * Math.sin(t * 3.1));
        }
      } else if (R.mode === 'work') {
        place(rigen, R.s, c);
        const q = R.reach, k = 1 - R.done; // 籠の羽を取っては、骨に結ぶ
        rigen.set({ travel: R.s.travel, stride: R.s.stride, stoop: 0.42 * k, nod: 0.75 * k - 0.1 * R.done, look: 0.25 * k * Math.sin(t * 0.9),
          hands: { R: { p: [-0.13 - 0.05 * q, 0.79 + 0.12 * q, 0.42 - 0.08 * q], axis: [0.2, 0.3, 1], hold: 'pinch', w: k }, L: { p: [0.1, 0.77 + 0.03 * Math.sin(t * 6), 0.43], axis: [-0.3, 0.2, 1], hold: 'pinch', w: k } } });
      } else if (R.mode === 'climb') {
        // 梯子は、塀に立てかけてある。体は西を向き、右手（北の桁）・左手（南の桁）
        const lean = Math.atan2(-FX - LAD, TOP), x = -LAD - R.h * Math.sin(lean) + 0.02, z = R.h * Math.cos(lean);
        c.put(rigen.group, x, FY, z, 270, true);
        const cyc = (R.h / 0.36) % 1, up = R.moving ? 1.0 + 0.3 * (cyc < 0.5 ? cyc * 2 : 1) : 1.20;
        ladder.updateWorldMatrix(true, false);
        W.wear({ travel: R.h * 1.7, stride: R.moving ? 0.7 : 0, stoop: 0.12, nod: -0.35, hold: 0, wings: R.wings, hands: rigen.grab(ladder, { R: RAIL(1, R.h + up), L: RAIL(-1, R.h + up + (cyc > 0.5 ? 0.18 : 0)) }, 1) });
      } else if (R.mode === 'top') {
        c.put(rigen.group, R.s.x, R.s.y, R.z, R.s.yaw, false);
        rigen.group.rotation.x = 0.05 + R.sway;
        rigen.group.rotation.z = 0.5 * R.sway;
        W.wear({ travel: 0, stride: 0, feet: [[-0.1, 0], [0.1, 0]], drop: 0.3 * R.deep, stoop: 0.12 + 0.35 * R.deep, nod: -0.25 + 0.2 * R.deep, look: 0.3 * Math.sin(t * 0.9) * (1 - R.deep), wings: R.wings });
      } else if (R.mode === 'air') {
        c.put(rigen.group, R.s.x, R.s.y, R.z, R.s.yaw, false);
        rigen.group.rotation.z = 0.1 * R.panic * Math.sin(t * 8);
        spin(rigen.group, R.pitch, 0.95);
        const kick = R.panic * (1 - R.legs);
        W.wear({ travel: R.s.travel, stride: kick, run: kick > 0.05, stance: R.legs > 0.01 ? 'sit' : undefined, seat: 0.12, depth: R.legs, nod: -0.7 + 0.9 * R.legs, stoop: 0.1 * (1 - R.legs), wings: R.wings });
      } else {
        c.put(rigen.group, R.s.x, R.s.y, R.bounce, R.s.yaw, true);
        rigen.group.rotation.x = -0.1 * Math.exp(-(t - HIT) * 3);
        rigen.group.rotation.z = 0.05 * R.dizzy * Math.sin(t * 5.2);
        const k = rigen.spec.h, hands = {};
        if (R.ankle > 0.01) { hands.R = { p: [-0.12 * k, 0.24, 0.42 * k], axis: [0.5, 0.2, 0.6], w: R.ankle }; hands.L = { p: [0.27, 0.17, -0.12], hold: 'flat', n: [0, 1, 0], axis: [0, 0, -1], w: 0.95 * R.ankle }; }
        const spt = [-0.2, 0.98 + 0.14 * R.show, 0.18 + 0.12 * R.show], hair = [-0.06, 0.985, 0.07];
        if (R.sky > 0.01 && R.pluck < 0.02) hands.L = { p: [0.27, 0.17, -0.12], hold: 'flat', n: [0, 1, 0], axis: [0, 0, -1], w: R.sky };
        if (R.pluck > 0.01) { hands.R = { p: hair.map((q, i) => lerp(q, spt[i], R.show)), axis: [0.1, 1, 0.25], hold: R.let > 0.5 ? 'flat' : 'pinch', n: [-1, 0, 0.2], w: R.pluck }; hands.L = { p: [0.27, 0.17, -0.12], hold: 'flat', n: [0, 1, 0], axis: [0, 0, -1], w: 0.95 }; }
        W.wear({ travel: 0, stride: 0, stance: 'sit', seat: 0.11, depth: 1, stoop: -0.24 + 0.4 * R.ankle * (1 - R.sky) + 0.1 * R.show, nod: 0.45 * R.ankle * (1 - R.sky) - 0.95 * R.sky + 0.2 * R.dizzy * Math.sin(t * 5.2) + 0.12 * R.laugh * Math.sin(t * 16), look: 0.7 * R.dizzy * Math.cos(t * 5.2) - 0.35 * R.sky, hold: R.hold, wings: R.wings, hands });
      }
      if (R.mode !== 'climb' && R.mode !== 'top' && R.mode !== 'air' && R.mode !== 'down') { rigen.group.rotation.x = 0; rigen.group.rotation.z = 0; }
      if (R.mode === 'climb') { rigen.group.rotation.x = 0.06; rigen.group.rotation.z = 0; }

      // ---- 梯子
      ladder.visible = st.three;
      c.put(ladder, -LAD, FY, 0, 270, true);
      ladder.rotation.order = 'YXZ';
      ladder.rotation.x = Math.atan2(-FX - LAD, TOP);

      // ---- 弘
      place(hiro, H.s, c);
      if (H.mode === 'write') {
        const w = H.write, a = t * 7;
        hiro.set({ travel: 0, stride: 0, stoop: 0.42 * w - 0.12 * H.gape, nod: 0.8 * w - 0.2 * H.gape, look: lerp(0.1, 0.5, H.gape),
          hands: { R: { p: [lerp(-0.12, -0.2, 1 - w) + 0.012 * Math.sin(a), lerp(1.0, 0.72, w) + 0.006 * Math.cos(a * 1.7), lerp(0.3, 0.46, w)], axis: [0.15, 1, -0.25], hold: 'pinch', w: 1 }, L: H.gape > 0.02 ? { ...hand(hiro, 1, [0.03, 1.39, 0.16], [-0.5, 0.8, 0], [0, 0, -1], H.gape) } : { p: [0.14, 0.62, 0.44], hold: 'flat', n: [0, 1, 0], axis: [-1, 0, 0.2], w } } });
        hiro.carry(fude, 'R', fude.userData.grips?.[0]?.name || 'right');
        fude.visible = true;
      } else {
        fude.visible = false;
        if (H.mode === 'work') {
          const q = H.reach, k = 1 - H.done;
          hiro.set({ travel: H.s.travel, stride: H.s.stride, stoop: 0.4 * k, nod: 0.7 * k, look: -0.3 * k,
            hands: { R: { p: [-0.12, 0.76 + 0.02 * Math.sin(t * 7), 0.42], axis: [0.2, 0.3, 1], hold: 'pinch', w: k }, L: { p: [0.12 + 0.08 * q, 0.77 + 0.14 * q, 0.42 - 0.1 * q], axis: [-0.3, 0.2, 1], hold: 'pinch', w: k } } });
        } else {
          ladder.updateWorldMatrix(true, false);
          const hands = H.hold > 0.01 ? hiro.grab(ladder, { R: RAIL(1, 1.1), L: RAIL(1, 0.85) }, H.hold) : H.help > 0.01 ? { R: { p: [-0.12, 0.72, 0.42], hold: 'flat', n: [0, 0, -1], axis: [0, 1, 0], w: H.help }, L: { p: [0.14, 0.7, 0.42], hold: 'flat', n: [0, 0, -1], axis: [0, 1, 0], w: H.help } } : undefined;
          hiro.set({ travel: H.s.travel, stride: H.s.stride, run: H.s.v > 1.5, look: H.look, nod: H.nod, stoop: 0.12 * H.hold + 0.3 * H.help, hands });
        }
      }

      // ---- ふさ・周玄（縁に腰掛けて見ている → 駆け寄る）
      {
        const s = st.three ? F.s : { ...still(-1.15, EDGE, 180) };
        const sit = st.three ? F.sit : 1;
        place(fusaF, sit > 0.02 ? { ...s, y: lerp(s.y, EDGE, sit) } : s, c);
        const cover = Math.max(F.hide, 0);
        const wipeP = [0.0 - 0.03 * Math.sin(t * 6), 0.86, 0.42];
        const hands = F.wipe > 0.01 ? { R: { p: wipeP, hold: 'flat', axis: [0.2, 1, 0], n: [0, 0, -1], w: F.wipe }, L: { p: [0.17, 0.62, 0.34], hold: 'flat', axis: [0, 0.3, 1], n: [-1, 0, 0], w: F.wipe } }
          : cover > 0.01 ? { R: hand(fusaF, -1, [-0.05, 1.43, 0.17], [0.4, 0.85, 0], [0, 0, -1], cover), L: hand(fusaF, 1, [0.055, 1.42, 0.17], [-0.4, 0.85, 0], [0, 0, -1], cover) } : undefined;
        fusaF.set({ travel: s.travel, stride: s.stride, run: false, look: F.look, nod: F.nod, stance: sit > 0.02 ? 'sit' : F.kneel > 0.02 ? 'seiza' : undefined, seat: 0.36, depth: sit > 0.02 ? sit : F.kneel, stoop: 0.2 * F.wipe + 0.1 * cover, hands });
      }
      {
        const s = st.three ? S.s : { ...still(-2.45, EDGE, 180) };
        const sit = st.three ? S.sit : 1;
        place(shuF, sit > 0.02 ? { ...s, y: lerp(s.y, EDGE, sit) } : s, c);
        // 足を診る: 両手で、足首を包む
        let hands;
        if (S.feel > 0.01) {
          rigen.group.updateWorldMatrix(true, false);
          v1.set(-0.1, 0.12, 0.55).applyMatrix4(rigen.group.matrixWorld);
          shuF.group.updateWorldMatrix(true, false);
          shuF.group.worldToLocal(v1);
          hands = { R: { p: v1.clone().add(v0.set(-0.05, 0.05 + 0.01 * Math.sin(t * 3), -0.02)), hold: 'flat', axis: [0.3, 0.2, 1], n: [0.8, 0.5, 0], w: S.feel }, L: { p: v1.clone().add(v0.set(0.06, 0.03, -0.01)), hold: 'flat', axis: [-0.3, 0.2, 1], n: [-0.8, 0.5, 0], w: S.feel } };
        }
        shuF.set({ travel: s.travel, stride: s.stride, look: S.look + 0.35 * S.shake, nod: S.kneel > 0.5 ? lerp(S.nod, 0.7, S.feel) : S.nod, stance: sit > 0.02 ? 'sit' : S.kneel > 0.02 ? 'seiza' : undefined, seat: 0.36, depth: sit > 0.02 ? sit : S.kneel, stoop: 0.62 * S.feel, hands });
      }

      // ---- 見物の人
      folk.forEach((f, i) => {
        f.group.visible = st.three;
        if (!st.three) return;
        const m = st.folk[i], way = FOLK[i].way, L = m.laugh, sh = m.shake;
        place(f, m.s, c, 0.17 * m.hop * f.spec.h);
        let hands, stoop = 0.05 * m.talk - 0.06 * m.awe - 0.16 * m.back, nod = m.nod, look = m.look;
        if (L > 0.02) {
          if (way === 0) { hands = belly(f, L); stoop += L * (0.42 + 0.05 * sh); nod = lerp(nod, 0.3 + 0.1 * sh, L); }
          else if (way === 1) { hands = belly(f, L); stoop += L * (-0.2 + 0.045 * sh); nod = lerp(nod, -0.75 + 0.1 * sh, L); }
          else if (way === 2) { hands = { ...pointAt(f, L), L: belly(f, L).L }; stoop += L * (0.16 + 0.05 * sh); nod = lerp(nod, 0.1 * sh, 0.6 * L); }
          else { hands = mouth(f, L); stoop += L * (0.14 + 0.035 * sh); nod = lerp(nod, 0.35 + 0.08 * sh, L); }
        } else if (m.back > 0.02) hands = { R: hand(f, -1, [-0.2, 1.2, 0.3], [0, 1, 0.2], [0, 0, 1], m.back), L: hand(f, 1, [0.2, 1.2, 0.3], [0, 1, 0.2], [0, 0, 1], m.back) };
        else if (m.awe > 0.3 && way === 3) hands = mouth(f, m.awe);
        else if (m.hop > 0.02) hands = banzai(f);
        else if (m.talk > 0.5 && i % 2) hands = pointAt(f, (m.talk - 0.5) * 2, 0.6);
        f.set({ travel: 0, stride: 0, look, nod, stoop, hands });
      });

      // ---- 雀
      flock.forEach((b, i) => {
        const s = st.birds[i];
        b.group.visible = !s.hide;
        c.put(b.group, s.p[0], s.p[1], s.p[2], s.yaw, s.p[2] < 0.1);
        if (s.inPan && hakari.group.visible) { hakari.pan.updateWorldMatrix(true, false); b.group.position.copy(v0.set(0, -0.155, 0).applyMatrix4(hakari.pan.matrixWorld)); }
        b.set(s);
      });

      // ---- 舞う羽: 落ちた所から弾けて、ひらひら落ち、地面に残る
      const u0 = t - HIT + 0.05;
      hane.forEach((o, i) => {
        const h = (q) => hash(i * 7.7 + q), early = i < 5, u = early ? t - J - 0.55 - 0.16 * i : u0 - 0.05 * h(9);
        o.visible = u > 0;
        if (u <= 0) return;
        const from = early ? flight(clamp(0.55 + 0.16 * i, 0, 2)) : { x: FALLX + 0.2 + 1.8 * (h(1) - 0.5), y: FALLY + 2.6 * (h(2) - 0.5), z: 0.5 * h(3) };
        const a = TAU * h(4), out = (early ? 0.2 : 0.5 + 1.0 * h(5)) * (1 - Math.exp(-u / 0.55)), peak = early ? from.z + 0.9 : 0.8 + 1.5 * h(6);
        const rise1 = peak * (1 - Math.exp(-u / 0.28)), z = Math.max(0.015 + 0.01 * h(7), (early ? from.z * 0.9 + 0.3 : from.z + rise1) - 0.42 * Math.max(0, u - 0.25) * (1 + 0.3 * h(8))), air = z > 0.04 ? 1 : 0;
        c.put(o, from.x + out * Math.cos(a) + 0.22 * air * Math.sin(u * 2.2 + i), from.y + out * Math.sin(a) + 0.14 * air * Math.cos(u * 1.9 + i), z, 360 * h(10) + 60 * air * Math.sin(u * 2 + i), true);
        o.rotation.x = air * 0.7 * Math.sin(u * 3.1 + i);
        o.rotation.z = air * 0.8 * Math.cos(u * 2.6 + i * 2);
      });
      // 髪の羽 → 手の中 → 風に昇る
      one.visible = t > HIT + 0.7;
      if (one.visible) {
        if (st.hane === null) {
          rigen.group.updateWorldMatrix(true, true);
          const k = R.pluck > 0.6 ? 1 : 0;
          if (k) { rigen.R.getWorldPosition(one.position); one.rotation.set(0.9, rigen.group.rotation.y, 0.2); one.position.y += 0.07; } else { rigen.group.localToWorld(one.position.set(-0.055, 0.985, 0.045)); one.rotation.set(-0.7, rigen.group.rotation.y + 0.6, 0.5); }
        } else {
          const p = haneAt(st.hane);
          world(c, p, one.position);
          one.rotation.set(0.9 + 0.9 * Math.sin(t * 1.9), t * 0.9, 0.8 * Math.sin(t * 1.4 + 1));
        }
        one.scale.setScalar(1.15);
      }
      // 土けむり
      dust.forEach((o, i) => {
        const u = (t - HIT + 0.02) / (1.1 + 0.5 * hash(i)), a = (i / dust.length) * TAU;
        o.visible = u > 0 && u < 1;
        if (!o.visible) return;
        world(c, [FALLX + (0.35 + 1.1 * Math.sqrt(u)) * Math.cos(a), FALLY + (0.35 + 1.1 * Math.sqrt(u)) * Math.sin(a), 0.16 + 0.4 * u], o.position);
        o.scale.setScalar(0.55 + 1.35 * u);
        o.material.opacity = 0.42 * (1 - u) ** 1.5;
      });
      // ---- 後の世の飛行機
      const u = st.later;
      plane.group.visible = u > 0;
      if (u > 0) {
        const p = PLANE(u);
        c.put(plane.group, p[0], p[1], p[2], 97, false);
        plane.group.rotation.order = 'YXZ';
        plane.group.rotation.z = 0.05 * Math.sin(u * 0.9);
        plane.group.rotation.x = -0.05;
        plane.prop.rotation.z = u * 40;
      }
    },
  };
}
const two = (t) => t >= WORK - 0.2 && t < CUT;
/** 腰（高さ h）を軸に、体を前へ倒す。向き（rotation.y）は、そのまま。 */
function spin(group, a, h) {
  group.rotation.x = a;
  v0.set(0, h, 0).applyEuler(group.rotation);
  group.position.x -= v0.x;
  group.position.y += h - v0.y;
  group.position.z -= v0.z;
}

export default {
  act: 'tobu',
  info: { dur: DUR, stage: [55.5, -7.5, 13.8], ref: { a: [63.89, 0.62], yaw: null }, reach: 1.0, clear: [[56, -6.5, 13.5]] },
  state, cam, hero, build,
  times: { TAKE, STAND_UP, MIMIC, POINT, WORK, DONE, CUT, CLIMB, UP, OPEN, CROUCH, J, HIT, LAUGH, SIT, SORA, PLUCK, LET, LATER, DUR },
};
