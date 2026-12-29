// 鐘・足音・馬・職人の道具の音（演出。館林で録った音や、記録で確かめた音ではない）。
// どれも 1 回分の音を、少しずつ違う何通りか作っておき、鳴らすたびに選ぶ。拍は、画面の人や馬の動きに合わせて sound_sync.js が決める。
// 高さや長さの目安と、その出どころは docs/sound.md。
import { add, clamp, db, dice, drift, echo, ends, even, filter, layers, line, peak, pick, pickLog, punch, ring, seam, series, shape, shot, smooth, sway, sweep, tones, wave, white } from './sound_kit.js';
import { bubble } from './sound_air.js';

/** 種から、何通りかのうち 1 つを選ぶ（同じ種なら同じ物）。 */
export const choose = (list, seed) => list[Math.floor(dice(seed)() * list.length)];

// ---------------------------------------------------------------- 短い音の素

/** 低く沈む当たり（足や蹄が地面に着く重み）。f = いちばん低い高さ・t60 = 響き・soft = 当たっている時間（秒。長いほど、こもる）。 */
export const thud = (d, sr, at, gain, f, t60, soft) => ring(d, sr, at, [[f, 1, t60], [f * 1.72, 0.55, t60 * 0.7], [f * 2.65, 0.3, t60 * 0.5]], gain, soft);
/** こすれる音。lo〜hi Hz の雑音に、細かいざらつきを付ける。 */
export function scuff(d, sr, r, at, len, gain, lo, hi, rough = 0.6) {
  const b = white(new Float32Array(Math.max(8, Math.round(len * sr))), r);
  filter(filter(b, sr, 'highpass', lo, 0.6), sr, 'lowpass', hi, 0.6);
  let g = 1;
  for (let i = 0; i < b.length; i++) {
    if (!(i % 90)) g = 1 - rough + rough * 2 * r();
    const t = i / b.length;
    b[i] *= g * Math.min(1, t * 9) * (1 - t) ** 1.6;
  }
  return add(d, b, sr, at, gain);
}
/** 粒の音（砂・小石・雪）。len 秒の間に count 個。 */
export function grit(d, sr, r, at, len, count, gain, lo, hi, t0, t1) {
  for (let i = 0; i < count; i++) ring(d, sr, at + len * r() ** 1.35, [[pickLog(r, lo, hi), 1, pickLog(r, t0, t1)]], gain * (0.12 + r() ** 2.4) * (r() < 0.5 ? -1 : 1));
  return d;
}
/** 家並みの照り返し（往還の両側の壁）。 */
export const STREET = [[0.019, 0.2, 3400], [0.037, 0.15, 2600], [0.062, 0.1, 1900], [0.098, 0.07, 1500], [0.151, 0.04, 1100]];

// ---------------------------------------------------------------- 時の鐘

// 館林城鐘（応声寺）は、口径 75 cm。この大きさの鐘の、いちばん低い音は 150〜200 Hz ほどなので、168 Hz に置く。
// 上の音の比・はじめの強さ・消える速さは、実測の表のある鐘（永観堂）の値を、この高さへ写す。
const KANE = 168;
// [比, 強さ dB, 消える速さ dB/秒, うなり Hz, うなりの深さ]
const KANE_PARTS = [
  [1, -13, 1.55, 1.05, 0.62], // 基音。2 つの近い音が、約 1 秒の周期で揺れる（オクリ）
  [2, -38, 2.1, 0, 0],
  [2.311, 0, 6.6, 1.35, 0.42], // いちばん強い音（オシ）
  [2.896, -20, 9, 0.8, 0.4],
  [3.407, -15.5, 8.7, 2.1, 0.35],
  [4.563, -16.5, 14.9, 1.6, 0.4],
  [4.896, -26, 8.4, 0, 0],
  [5.193, -19, 9.9, 2.6, 0.3],
  [6.63, -20.5, 12.2, 3.1, 0.35],
  // ここから上は、撞いた直後（アタリ）だけの金の音
  [7.9, -22, 17, 0, 0], [9.42, -23, 22, 0, 0], [11.1, -24, 28, 0, 0], [13.3, -26, 38, 0, 0], [15.7, -28, 50, 0, 0], [18.4, -31, 66, 0, 0],
];
const kane = wave('kane', 33, 0.5, 201, function* (d, sr, r) {
  for (const [ratio, level, fall, beat, deep] of KANE_PARTS) {
    ring(d, sr, 0.004, [[KANE * ratio, db(level), 60 / fall, beat, deep]], 1, 0.00018);
    yield;
  }
  // 撞木が当たる音: 太い木のこもった当たり
  ring(d, sr, 0, [[74, 0.5, 0.16], [131, 0.4, 0.12], [420, 0.16, 0.05], [760, 0.1, 0.035]], 1, 0.0016);
  const b = white(new Float32Array(Math.round(0.05 * sr)), r);
  filter(b, sr, 'bandpass', 950, 0.7);
  shape(b, sr, (t) => Math.min(1, t / 0.0008) * Math.exp(-t / 0.007));
  add(d, b, sr, 0, 0.16);
  yield;
  sway(d, sr, line([[0, 1], [27, 1], [33, 0]]));
  yield;
  return peak(ends(d, sr, 0.0008, 0.5), 0.92);
});
/** 鐘の一打。 */
export const playBell = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, kane, when, { gain: gain * pick(dice(seed), 0.92, 1) });

/**
 * 時の鐘の並び。n = 打つ数（明け六つ・暮れ六つなら 6。九つ〜四つ）。返り値は [{ at: 秒, gain }, …]。
 * まず注意を引く捨て鐘を 3 つ（1 つ打ち、間を置いて、続けて 2 つ）。また間を置いて、時の数を、だんだん間を詰めて打つ。
 * 書物に見える間は、捨て鐘の間が 1 分半・時の数の間が約 15 秒。町の中では長すぎるので、pace で縮める（1 = 書物のまま）。
 */
export function strokes(n, { pace = 0.6, wait = 14 } = {}) {
  const gap = 15 * pace, out = [{ at: 0, gain: 0.8 }, { at: wait, gain: 0.8 }, { at: wait + 0.5 * gap, gain: 0.74 }];
  let t = 2 * wait + 0.5 * gap;
  for (let i = 0; i < n; i++) {
    out.push({ at: t, gain: 1 });
    t += gap * (1 - (0.42 * i) / Math.max(1, n - 1));
  }
  return out;
}

// ---------------------------------------------------------------- 足音

/** 地面の種類: 土・砂利・板橋・板の間・雪・濡れた道。履物: 草履・草鞋・下駄。 */
export const GROUNDS = ['tsuchi', 'jari', 'hashi', 'ita', 'yuki', 'nure'];
export const SHOES = ['zori', 'waraji', 'geta'];
const KINDS = 5; // 同じ組の、少しずつ違う足音の数

/** 足が 1 か所、地面に着く音。k = 強さ。 */
const TOUCH = {
  tsuchi(d, sr, r, at, k) {
    thud(d, sr, at, 0.95 * k, pick(r, 84, 112), 0.075, 0.006);
    scuff(d, sr, r, at + 0.004, 0.075, 0.26 * k, 420, 2200);
    grit(d, sr, r, at, 0.08, 24, 0.095 * k, 1200, 4200, 0.004, 0.01);
  },
  jari(d, sr, r, at, k) {
    thud(d, sr, at, 0.4 * k, pick(r, 90, 130), 0.05, 0.006);
    scuff(d, sr, r, at, 0.13, 0.4 * k, 350, 2400, 0.85);
    grit(d, sr, r, at, 0.15, 95, 0.36 * k, 1500, 8600, 0.005, 0.017);
  },
  hashi(d, sr, r, at, k) { // 板の下が空いているので、低く響く
    const f = pick(r, 0.93, 1.08);
    ring(d, sr, at, [[92 * f, 1, 0.34], [166 * f, 0.85, 0.26], [251 * f, 0.6, 0.2], [402 * f, 0.4, 0.14], [655 * f, 0.22, 0.09]], 1.15 * k, 0.0042);
    scuff(d, sr, r, at + 0.003, 0.05, 0.2 * k, 600, 3800);
  },
  ita(d, sr, r, at, k) {
    const f = pick(r, 0.92, 1.1);
    ring(d, sr, at, [[126 * f, 1, 0.13], [214 * f, 0.7, 0.1], [355 * f, 0.45, 0.075], [590 * f, 0.25, 0.05]], 1.05 * k, 0.004);
    scuff(d, sr, r, at + 0.003, 0.05, 0.16 * k, 700, 4200);
  },
  yuki(d, sr, r, at, k) { // 雪が押し固められて、ぎゅっと鳴る。粒どうしの滑りが、細かく引っかかる
    const len = pick(r, 0.15, 0.21), b = white(new Float32Array(Math.round((len + 0.03) * sr)), r), f0 = pick(r, 150, 210);
    sweep(b, sr, 'bandpass', (t) => 1050 + 900 * (t / len), 1.3);
    let ph = 0;
    shape(b, sr, (t) => { const u = Math.min(1, t / len); ph += (f0 * (1 - 0.35 * u)) / sr; const saw = 1 - (ph % 1); return (0.25 + 1.1 * saw ** 3) * Math.min(1, u * 7) * (1 - u) ** 0.8; });
    add(d, b, sr, at, 1.5 * k);
    thud(d, sr, at, 0.26 * k, pick(r, 95, 125), 0.05, 0.012);
    grit(d, sr, r, at, len, 60, 0.12 * k, 1800, 7000, 0.003, 0.008);
  },
  nure(d, sr, r, at, k) {
    thud(d, sr, at, 0.6 * k, pick(r, 88, 118), 0.06, 0.007);
    scuff(d, sr, r, at + 0.002, 0.06, 0.6 * k, 1100, 6500, 0.8);
    for (let i = 0; i < 7; i++) bubble(d, sr, at + 0.008 + 0.07 * r(), pickLog(r, 0.0009, 0.0034), 0.26 * k * r(), 0.1);
  },
};
/** 履物の音。hard = 地面の硬さ（下駄の歯が、どれだけ高く鳴るか）。 */
const SOLE = {
  zori(d, sr, r, heel, toe, off) { // 草履: 前が着くときと、かかとが離れて足の裏に当たるときに、軽くはたく
    scuff(d, sr, r, toe, 0.03, 0.26, 500, 2300, 0.3);
    scuff(d, sr, r, off + 0.05, 0.035, 0.24, 450, 1900, 0.3);
  },
  waraji(d, sr, r, heel, toe, off) { // 草鞋: 足に結んであるので、はたかない。藁がこすれる
    scuff(d, sr, r, heel, 0.12, 0.2, 1700, 6500, 0.8);
    scuff(d, sr, r, off, 0.07, 0.12, 1700, 6500, 0.8);
  },
  geta(d, sr, r, heel, toe, off, hard) { // 下駄: 後ろの歯・前の歯の順に当たる
    const f = pick(r, 0.93, 1.08), T = 0.0002 + 0.0017 * (1 - hard);
    const clack = (at, k, p) => ring(d, sr, at, [[700 * p, 0.55, 0.06], [1290 * p, 1, 0.055], [2140 * p, 0.55, 0.036], [3350 * p, 0.35, 0.022], [4900 * p, 0.2, 0.014]], k * (0.45 + 0.75 * hard), T);
    clack(heel, 1, f);
    clack(toe, 0.72, f * 0.87);
    if (r() < 0.6) clack(off, 0.16, f * 1.04);
  },
};
const HARD = { tsuchi: 0.35, jari: 0.6, hashi: 0.95, ita: 1, yuki: 0.02, nure: 0.45 };
/** 足音 1 歩: かかと → つま先 → 蹴り出し。 */
const stepOf = (ground, shoe) => Array.from({ length: KINDS }, (_, n) => wave(`ashi-${ground}-${shoe}-${n}`, 0.56, ground === 'jari' || ground === 'nure' ? 1 : 0.5, 300 + 40 * GROUNDS.indexOf(ground) + 10 * SHOES.indexOf(shoe) + n, (d, sr, r) => {
  // 平たい藁の底は、かかとからつま先まで、ほとんど続けて着く。下駄は、2 枚の歯が分かれて当たる
  const geta = shoe === 'geta', heel = 0.004, toe = heel + (geta ? pick(r, 0.07, 0.115) : pick(r, 0.045, 0.075)), off = toe + pick(r, 0.2, 0.27), hush = geta ? 0.55 : 1;
  TOUCH[ground](d, sr, r, heel, 1 * hush);
  TOUCH[ground](d, sr, r, toe, pick(r, 0.28, 0.45) * hush);
  if (ground === 'jari' || ground === 'yuki') TOUCH[ground](d, sr, r, off, pick(r, 0.14, 0.24));
  else scuff(d, sr, r, off, 0.07, 0.12, 600, 3600);
  SOLE[shoe](d, sr, r, heel, toe, off, HARD[ground]);
  return punch(ends(d, sr, 0.0006, 0.05), sr, 0.2);
}));
const STEPS = Object.fromEntries(GROUNDS.map((g) => [g, Object.fromEntries(SHOES.map((s) => [s, stepOf(g, s)]))]));
/** 組ごとの大きさ（同じ 1 m で聞いたときの、だいたいの差）。 */
const STEP_GAIN = {
  tsuchi: { zori: 0.5, waraji: 0.42, geta: 0.68 }, jari: { zori: 0.85, waraji: 0.8, geta: 0.95 }, hashi: { zori: 0.72, waraji: 0.62, geta: 1.05 },
  ita: { zori: 0.52, waraji: 0.42, geta: 0.95 }, yuki: { zori: 0.52, waraji: 0.52, geta: 0.52 }, nure: { zori: 0.6, waraji: 0.55, geta: 0.72 },
};
/** 足音 1 歩。side = 1 なら左足（下駄の「から・ころ」の低い方）・weight = 体の重さと速さ（1 = ふつうの大人）・dur = ここで切る秒（駆ける足は、次の 1 歩が早い）。 */
export function playStep(ctx, out, when, { ground = 'tsuchi', shoe = 'zori', gain = 1, seed = 1, side = 0, weight = 1, dur = null } = {}) {
  const r = dice(seed), list = STEPS[ground][shoe], w = list[Math.floor(r() * list.length)];
  const rate = pick(r, 0.94, 1.07) * (shoe === 'geta' && side ? 0.89 : 1) * weight ** -0.18;
  return shot(ctx, out, w, when, { gain: gain * STEP_GAIN[ground][shoe] * pick(r, 0.78, 1.08) * weight, rate, dur, tail: 0.05 });
}

// ---------------------------------------------------------------- 馬

// 江戸の馬は蹄鉄を打たず、藁の沓か裸の蹄だった。だから、硬い「ぱかぱか」ではなく、土をたたく重い音にする。
const hoofOf = (ground) => Array.from({ length: KINDS }, (_, n) => wave(`hizume-${ground}-${n}`, 0.5, ground === 'jari' || ground === 'nure' ? 1 : 0.5, 600 + 10 * GROUNDS.indexOf(ground) + n, (d, sr, r) => {
  const f = pick(r, 0.92, 1.09);
  if (ground === 'hashi') {
    ring(d, sr, 0.003, [[66 * f, 1, 0.42], [118 * f, 0.95, 0.34], [187 * f, 0.7, 0.25], [296 * f, 0.5, 0.18], [470 * f, 0.32, 0.12], [760 * f, 0.16, 0.07]], 1.2, 0.0034);
    scuff(d, sr, r, 0.004, 0.05, 0.18, 500, 3000);
  } else {
    const soft = ground === 'yuki' ? 0.012 : 0.0045;
    ring(d, sr, 0.003, [[68 * f, 1, 0.13], [121 * f, 0.85, 0.11], [205 * f, 0.62, 0.085], [345 * f, 0.62, 0.06], [540 * f, 0.5, 0.045], [880 * f, 0.25, 0.03], [1420 * f, 0.08, 0.016]], ground === 'yuki' ? 0.5 : 1.15, soft); // 345 Hz から上が、小さなスピーカーでも聞こえる「ぽく」
    TOUCH[ground](d, sr, r, 0.005, ground === 'tsuchi' ? 0.33 : 0.6);
    if (ground !== 'yuki') grit(d, sr, r, 0.03, 0.12, 18, 0.09, 1200, 4600, 0.004, 0.01); // 蹴られた土の粒
  }
  return punch(ends(d, sr, 0.0006, 0.05), sr, 0.25);
}));
const HOOF = Object.fromEntries(['tsuchi', 'jari', 'hashi', 'yuki', 'nure'].map((g) => [g, hoofOf(g)]));
/** 蹄の 1 歩。hind = 後ろ脚（少し軽い）・push = 速さによる強さ（常歩 0.7・速歩 0.9・駈歩 1.15）。 */
export function playHoof(ctx, out, when, { ground = 'tsuchi', gain = 1, seed = 1, hind = false, push = 0.8 } = {}) {
  const r = dice(seed), list = HOOF[ground] || HOOF.tsuchi;
  return shot(ctx, out, list[Math.floor(r() * list.length)], when, { gain: gain * push * (hind ? 0.84 : 1) * pick(r, 0.85, 1.05), rate: pick(r, 0.95, 1.06) * (hind ? 1.05 : 1) });
}
/**
 * 歩き方ごとの、1 完歩（4 本の脚がひとまわり）の秒と、蹄の着く時（0〜1）。
 * 常歩 = 等しい間の 4 拍・速歩 = 斜めの 2 本がそろう 2 拍・駈歩 = 3 拍のあとに、浮く間。
 */
export const GAITS = {
  nami: { stride: 1.36, push: 0.7, beats: [[0, true], [0.25, false], [0.5, true], [0.75, false]] },
  haya: { stride: 0.82, push: 0.92, beats: [[0, true], [0.012, false], [0.5, true], [0.512, false]] },
  kake: { stride: 0.62, push: 1.12, beats: [[0, true], [0.25, false], [0.262, true], [0.5, false]] },
};
/** 馬具の鳴り（轡の環と、革のきしみ）。 */
const tack = Array.from({ length: 4 }, (_, n) => wave(`bagu-${n}`, 0.42, 1, 650 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.08);
  for (let i = 0, t = 0.002; i < 2 + Math.floor(3 * r()); i++, t += pick(r, 0.025, 0.085)) ring(d, sr, t, [[2960 * p, 1, 0.1], [4480 * p, 0.75, 0.08], [6350 * p, 0.5, 0.055], [8700 * p, 0.3, 0.035]], pick(r, 0.25, 1), 0.00006);
  scuff(d, sr, r, 0.02, 0.16, 0.14, 380, 1300, 0.9);
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.16);
}));
export const playTack = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(tack, seed), when, { gain: 0.3 * gain * pick(dice(seed + 7), 0.5, 1), rate: pick(dice(seed + 3), 0.94, 1.07) });

// ---------------------------------------------------------------- 鍛冶

/** 横座の小槌（高く、短い）と、向鎚の大槌（低く、重い）。赤めた鉄を打つので、金床の鳴りは、早く消える。 */
const kozuchi = Array.from({ length: 4 }, (_, n) => wave(`kozuchi-${n}`, 0.9, 1, 700 + n, (d, sr, r) => {
  const p = pick(r, 0.97, 1.03), bare = n === 3 ? 2.1 : 1; // 4 つめは、鉄を外れて金床をじかに打った音（ちん、と長い）
  ring(d, sr, 0.001, [[1880 * p, 0.35, 0.13 * bare], [2740 * p, 1, 0.2 * bare], [4130 * p, 0.72, 0.16 * bare], [5610 * p, 0.5, 0.11 * bare], [7480 * p, 0.32, 0.075 * bare], [9900 * p, 0.18, 0.04]], 1, 0.00009);
  thud(d, sr, 0.001, 0.62, pick(r, 176, 205), 0.06, 0.0016);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0003, 0.1), sr, 0.24);
}));
const mukozuchi = Array.from({ length: 4 }, (_, n) => wave(`mukozuchi-${n}`, 1, 1, 710 + n, (d, sr, r) => {
  const p = pick(r, 0.97, 1.03);
  ring(d, sr, 0.001, [[840 * p, 0.4, 0.12], [1390 * p, 0.85, 0.19], [2060 * p, 1, 0.22], [3180 * p, 0.6, 0.16], [4520 * p, 0.36, 0.1], [6700 * p, 0.18, 0.055]], 0.9, 0.00017);
  thud(d, sr, 0.001, 1.35, pick(r, 86, 101), 0.11, 0.0026);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0003, 0.1), sr, 0.27);
}));
/** 槌の 1 打ち。kind = kozuchi（小槌）・mukozuchi（大槌）。 */
export function playForge(ctx, out, when, { kind = 'kozuchi', gain = 1, seed = 1 } = {}) {
  const r = dice(seed), small = kind === 'kozuchi', list = small ? kozuchi : mukozuchi;
  const n = small ? (r() < 0.12 ? 3 : Math.floor(r() * 3)) : Math.floor(r() * 4);
  return shot(ctx, out, list[n], when, { gain: gain * (small ? 0.72 : 1) * pick(r, 0.86, 1.04), rate: pick(r, 0.985, 1.015) });
}

// ---------------------------------------------------------------- 鉋

const HIKI = 0.95; // 作っておく 1 引きの長さ（秒）
/** 鉋の 1 引き。刃がかかり、薄い屑が続いて出て、材の端で抜ける。 */
const kanna = Array.from({ length: 4 }, (_, n) => wave(`kanna-${n}`, HIKI + 0.12, 1, 730 + n, (d, sr, r) => {
  const hiss = white(new Float32Array(d.length), r), body = white(new Float32Array(d.length), r);
  const top = pick(r, 3500, 4200);
  sweep(hiss, sr, 'bandpass', line([[0, 1900], [0.12, 2900], [0.55, top], [0.95, top * 0.9]]), 0.85);
  filter(filter(hiss, sr, 'highpass', 900), sr, 'lowpass', 8200, 0.6);
  let g = 1; // 木目の、細かい引っかかり
  for (let i = 0; i < hiss.length; i++) { if (!(i % 260)) g = 0.7 + 0.6 * r(); hiss[i] *= g; }
  sweep(body, sr, 'bandpass', line([[0, 380], [0.95, 520]]), 1.6);
  const env = line([[0, 0], [0.018, 0.75], [0.07, 0.55], [0.3, 0.8], [0.75, 1], [HIKI - 0.05, 0.85], [HIKI, 0.04], [HIKI + 0.12, 0]]);
  shape(hiss, sr, env);
  shape(body, sr, env);
  add(add(d, hiss, sr, 0, 1), body, sr, 0, 0.3);
  thud(d, sr, 0.002, 0.1, 240, 0.05, 0.002); // 刃がかかる所
  scuff(d, sr, r, HIKI - 0.03, 0.07, 0.2, 1500, 6500, 0.4); // 屑が抜ける所
  return punch(ends(d, sr, 0.004, 0.03), sr, 0.17);
}));
/** 鉋を 1 度引く。dur = 引いている秒。 */
export function playKanna(ctx, out, when, { gain = 1, seed = 1, dur = 0.95 } = {}) {
  const r = dice(seed);
  return shot(ctx, out, choose(kanna, seed), when, { gain: 0.8 * gain * pick(r, 0.8, 1.02), rate: HIKI / Math.min(1.3, Math.max(0.7, dur)) });
}


// ---------------------------------------------------------------- 馬の声

/** 鼻息: 息を強く吹き、唇がぶるると震える。 */
const hanaiki = Array.from({ length: 2 }, (_, n) => wave(`hanaiki-${n}`, 1.15, 0.5, 670 + n, (d, sr, r) => {
  white(d, r);
  filter(filter(d, sr, 'lowpass', 1900, 0.6), sr, 'highpass', 130);
  filter(d, sr, 'peaking', 480, 0.9, 7);
  let ph = 0;
  const fast = pick(r, 25, 29), env = line([[0, 0], [0.05, 0.75], [0.22, 0.5], [0.34, 1], [0.6, 0.7], [1.0, 0.08], [1.15, 0]]);
  shape(d, sr, (t) => { ph += (fast - 9 * t) / sr; const flap = t < 0.24 ? 0.85 : 0.12 + 0.88 * Math.max(0, Math.cos(2 * Math.PI * ph)) ** 2; return env(t) * flap; });
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.2);
}));
export const playSnort = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(hanaiki, seed), when, { gain: 0.42 * gain, rate: pick(dice(seed + 3), 0.92, 1.06) });
/** いななき: 笛のような高い声（1.5 kHz のあたり）に、途中から低い声（400 Hz のあたり）が重なり、細かく震えながら下がって、鼻息で終わる。 */
const inanaki = Array.from({ length: 2 }, (_, n) => wave(`inanaki-${n}`, 2.5, 0.5, 675 + n, function* (d, sr, r) {
  const p = pick(r, 0.93, 1.05), wob = drift(r, 13), shake = (t) => Math.sin(2 * Math.PI * (11.5 * t - 0.9 * t * t));
  const high = line([[0, 880], [0.16, 1480], [0.45, 1640], [0.9, 1540], [1.5, 1210], [1.9, 980]], true), low = line([[0.2, 330], [0.4, 455], [0.9, 430], [1.5, 330], [2.05, 235]], true);
  const shiver = (t) => smooth(0.3, 0.55, t);
  yield* tones(d, sr, 0.01, 1.9, (t) => p * high(t) * (1 + 0.045 * shiver(t) * shake(t) + 0.02 * (wob(t) - 0.5)), (t) => line([[0, 0], [0.08, 0.7], [0.5, 1], [1.1, 0.6], [1.9, 0]])(t) * (1 - 0.35 * shiver(t) * (0.5 + 0.5 * shake(t))), [1, 0.16, 0.05]);
  yield* tones(d, sr, 0.22, 1.85, (t) => p * low(t + 0.2) * (1 + 0.06 * shake(t + 0.2)), (t) => line([[0, 0], [0.15, 0.6], [0.7, 0.85], [1.3, 0.6], [1.85, 0]])(t) * (0.45 + 0.55 * (0.5 + 0.5 * shake(t + 0.2))), [0.5, 0.9, 1, 0.8, 0.5, 0.35, 0.22, 0.14, 0.08]);
  const air = filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 1500, 0.5), sr, 'highpass', 400);
  shape(air, sr, (t) => line([[0, 0], [0.3, 0.1], [1.3, 0.12], [2.0, 0.22], [2.4, 0]])(t) * (0.4 + 0.6 * (0.5 + 0.5 * shake(t))));
  add(d, air, sr);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.006, 0.1), sr, 0.22);
}));
export const playNeigh = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(inanaki, seed), when, { gain: 0.5 * gain, rate: pick(dice(seed + 3), 0.95, 1.05) });

// ---------------------------------------------------------------- きしみ

/**
 * 木や縄のきしみ。引っかかっては滑る細かい当たり（1 秒に rate(t) 回）が、木の響き modes を鳴らす。
 * rough = 当たりの間の、ふぞろいさ（0〜1）。間がそろい、響きが口の形に似ると、人の唸りに聞こえる。人のそばのきしみは 0.4 より上げる。
 */
export function creak(d, sr, r, at, len, rate, modes, gain, rough = 0) {
  let ph = 0, need = 1;
  for (let i = 0, n = Math.round(len * sr); i < n; i++) {
    const t = i / sr;
    ph += (rate(t) * (0.94 + 0.12 * r())) / sr;
    if (ph < need) continue;
    ph -= need;
    if (rough) need = 1 + rough * (2 * r() - 1);
    const u = t / len;
    ring(d, sr, at + t, modes, gain * Math.min(1, u * 6) * (1 - u) ** 0.6 * pick(r, 0.55, 1), 0.00012);
  }
}

// ---------------------------------------------------------------- 町の道具

/** 箱ふいごの息。押しても引いても風が出る。弁の板が、向きの変わる所で、ことりと鳴る。火も、息のたびに起きる。 */
const fuigo = Array.from({ length: 4 }, (_, n) => wave(`fuigo-${n}`, 1.6, 0.5, 740 + n, (d, sr, r) => {
  const back = n % 2, air = white(new Float32Array(d.length), r), fire = white(new Float32Array(d.length), r);
  sweep(air, sr, 'bandpass', line([[0, 420], [0.5, back ? 700 : 840], [1.25, 500]]), 0.75);
  filter(air, sr, 'lowpass', 2100, 0.6);
  shape(air, sr, line([[0, 0], [0.09, 0.25], [0.45, 1], [0.95, 0.8], [1.22, 0.1], [1.5, 0]]));
  const lick = drift(r, 17);
  filter(filter(fire, sr, 'lowpass', 330, 0.7), sr, 'highpass', 60);
  shape(fire, sr, (t) => line([[0, 0.15], [0.35, 0.5], [0.9, 1], [1.3, 0.5], [1.6, 0.1]])(t) * (0.4 + 1.2 * lick(t)));
  add(add(d, air, sr, 0, 1), fire, sr, 0, 0.9);
  ring(d, sr, 0.006, [[390, 1, 0.05], [710, 0.7, 0.04], [1240, 0.5, 0.028], [2100, 0.3, 0.016]], back ? 0.32 : 0.42, 0.0005);
  scuff(d, sr, r, 0.05, 1.05, 0.07, 500, 2600, 0.9);
  for (let i = 0; i < 5; i++) ring(d, sr, pick(r, 0.3, 1.4), [[pickLog(r, 1800, 4800), 1, 0.006]], 0.3 * r(), 0); // 炭のはぜ
  return punch(ends(d, sr, 0.003, 0.15), sr, 0.17);
}));
/** ふいごの 1 押し（back = true なら引き）。dur = 秒。 */
export function playFuigo(ctx, out, when, { gain = 1, seed = 1, back = false, dur = 1.25 } = {}) {
  const r = dice(seed);
  return shot(ctx, out, fuigo[(r() < 0.5 ? 0 : 2) + (back ? 1 : 0)], when, { gain: 0.6 * gain * pick(r, 0.85, 1.05), rate: 1.25 / Math.min(1.7, Math.max(0.9, dur)) });
}

/** 大鋸の 1 挽き。引くとき（切る）は、歯が木をかいて太く鳴り、戻すときは、軽くこする。 */
const oga = [0, 1, 2, 3].map((n) => wave(`oga-${n}`, 0.92, 1, 750 + n, (d, sr, r) => {
  const cut = n < 2, len = cut ? 0.78 : 0.68, b = white(new Float32Array(d.length), r), speed = (t) => Math.sin(Math.PI * Math.min(1, t / len)) ** 0.7;
  sweep(b, sr, 'bandpass', (t) => (cut ? 520 + 980 * speed(t) : 2300 + 1700 * speed(t)), cut ? 0.8 : 0.8);
  if (cut) filter(b, sr, 'lowpass', 3000, 0.6);
  let ph = 0;
  shape(b, sr, (t) => { // 歯が 1 つずつ木に当たる（1 秒に 40〜110）
    ph += (30 + 78 * speed(t)) / sr;
    const tooth = 1 - (ph % 1);
    return t < len ? speed(t) * (cut ? 0.25 + 1.2 * tooth ** 2.2 : 0.6 + 0.4 * tooth) : 0;
  });
  add(d, b, sr, 0, cut ? 1 : 0.5);
  if (cut) { // 材そのものの響き
    const body = b.slice();
    filter(body, sr, 'lowpass', 700);
    for (const [f, k] of [[185, 1], [318, 0.8], [540, 0.6]]) add(d, filter(body.slice(), sr, 'bandpass', f, 6), sr, 0, 1.6 * k);
  }
  return punch(ends(d, sr, 0.006, 0.05), sr, cut ? 0.2 : 0.1);
}));
export const playOga = (ctx, out, when, { gain = 1, seed = 1, cut = true, dur = 0.75 } = {}) => {
  const r = dice(seed);
  return shot(ctx, out, oga[(cut ? 0 : 2) + Math.floor(r() * 2)], when, { gain: 0.78 * gain * pick(r, 0.85, 1.05), rate: 0.75 / Math.min(1.1, Math.max(0.55, dur)) });
};

/** 金槌で釘を打つ。deep = 釘の入り具合（0〜1。入るほど、音が高く詰まる）。 */
const kanazuchi = Array.from({ length: 4 }, (_, n) => wave(`kanazuchi-${n}`, 0.5, 1, 760 + n, (d, sr, r) => {
  const p = pick(r, 0.97, 1.04);
  ring(d, sr, 0.001, [[2050 * p, 1, 0.06], [3270 * p, 0.7, 0.045], [5150 * p, 0.45, 0.028], [7600 * p, 0.22, 0.016]], 0.62, 0.0001);
  ring(d, sr, 0.001, [[215 * p, 1, 0.06], [390 * p, 0.75, 0.05], [640 * p, 0.5, 0.036], [1050 * p, 0.3, 0.024]], 0.95, 0.0008);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0003, 0.06), sr, 0.22);
}));
export const playKanazuchi = (ctx, out, when, { gain = 1, seed = 1, deep = 0 } = {}) => shot(ctx, out, choose(kanazuchi, seed), when, { gain: 0.6 * gain * pick(dice(seed + 3), 0.82, 1.04), rate: 1 + 0.22 * deep });
/** 鑿。玄能で柄の頭をたたき、木が欠ける。 */
const nomi = Array.from({ length: 4 }, (_, n) => wave(`nomi-${n}`, 0.45, 1, 770 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.06);
  ring(d, sr, 0.001, [[1240 * p, 0.8, 0.045], [1910 * p, 1, 0.042], [3080 * p, 0.6, 0.03], [4700 * p, 0.32, 0.018]], 0.8, 0.00022);
  ring(d, sr, 0.001, [[240 * p, 1, 0.055], [430 * p, 0.6, 0.04]], 0.75, 0.0011);
  grit(d, sr, r, 0.008, 0.035, 9, 0.3, 1600, 5200, 0.003, 0.008); // 木の欠ける音
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0003, 0.06), sr, 0.2);
}));
export const playNomi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(nomi, seed), when, { gain: 0.52 * gain * pick(dice(seed + 3), 0.8, 1.04), rate: pick(dice(seed + 5), 0.95, 1.06) });

/** 機織りの 1 越し（とん、とん、からり）: 筬を 2 度打ち、足を踏み替えて、杼を通す。約 1.9 秒。 */
const hata = Array.from({ length: 3 }, (_, n) => wave(`hata-${n}`, 1.9, 0.5, 780 + n, (d, sr, r) => {
  const p = pick(r, 0.96, 1.04), beat = (at, k) => {
    ring(d, sr, at, [[142 * p, 1, 0.1], [262 * p, 0.8, 0.08], [476 * p, 0.6, 0.06], [905 * p, 0.42, 0.04], [1660 * p, 0.25, 0.024]], k, 0.0011);
    scuff(d, sr, r, at, 0.05, 0.13 * k, 2200, 6500, 0.3); // 糸のすれ
  };
  beat(0.004, 1);
  beat(pick(r, 0.26, 0.3), 0.82);
  creak(d, sr, r, 0.62, 0.16, () => 95, [[520, 1, 0.02], [1180, 0.6, 0.012]], 0.12); // 踏み木
  ring(d, sr, 0.79, [[330 * p, 1, 0.05], [690 * p, 0.6, 0.035], [1400 * p, 0.35, 0.02]], 0.42, 0.0009);
  scuff(d, sr, r, 1.06, 0.2, 0.26, 1400, 5200, 0.5); // 杼が糸の間を走る
  for (let i = 0; i < 3; i++) ring(d, sr, 1.25 + i * 0.045 + 0.01 * r(), [[880 * p * (1 - 0.06 * i), 1, 0.03], [1730 * p, 0.6, 0.02], [2900 * p, 0.3, 0.012]], 0.4 * 0.72 ** i, 0.0004); // からり
  return punch(ends(d, sr, 0.0006, 0.1), sr, 0.2);
}));
export const playHata = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(hata, seed), when, { gain: 0.55 * gain * pick(dice(seed + 3), 0.88, 1.03), rate: pick(dice(seed + 5), 0.98, 1.03) });

/**
 * 拍子木の、いちばん低い鳴り（Hz）。町に置いた形（street_props.js の makeHyoshigi）は、長さ 25.5 cm・厚さ 4 cm の棒。
 * 樫（音の伝わる速さ 約 3900 m/s）の両端の自由な棒なら 1.028 × 厚さ ÷ 長さ² × 速さ ≒ 2470 Hz、太く短い分を引いて 2280 Hz。
 */
const HYOSHIGI = 2280;
/** 夜回りの拍子木を 1 打ち。両端の自由な棒の鳴り（1 : 2.76 : 5.40）。静かな町の、壁の照り返しが付く。 */
const hyoshigi = Array.from({ length: 3 }, (_, n) => wave(`hyoshigi-${n}`, 1.3, 1, 790 + n, (d, sr, r) => {
  const f = HYOSHIGI * pick(r, 0.985, 1.015);
  ring(d, sr, 0.001, [[f, 1, 0.105], [f * 1.035, 0.7, 0.09], [f * 2.757, 0.5, 0.045], [f * 2.83, 0.3, 0.04], [f * 5.404, 0.16, 0.018]], 1, 0.00008);
  ring(d, sr, 0.001, [[410, 0.2, 0.03]], 1, 0.0004);
  echo(d, sr, [[0.031, 0.26, 4600], [0.058, 0.2, 3800], [0.097, 0.16, 3200], [0.149, 0.12, 2800], [0.226, 0.085, 2400], [0.33, 0.055, 2100], [0.47, 0.034, 1900]]);
  return punch(ends(d, sr, 0.0002, 0.2), sr, 0.2);
}));
/** 拍子木。続けて 2 つ打つ（ちょん、ちょん）。times = 打つ数。 */
export function playHyoshigi(ctx, out, when, { gain = 1, seed = 1, times = 2, gap = 0.52, later = null } = {}) {
  const r = dice(seed);
  return series(Array.from({ length: times }, (_, i) => { const w = hyoshigi[Math.floor(r() * 3)], rate = pick(r, 0.99, 1.01), t = when + i * gap; return [t, () => shot(ctx, out, w, t, { gain: 0.72 * gain * (i ? 0.9 : 1), rate })]; }), later);
}

/** 夜回りの金棒を突く。鉄の環が触れ合って、しゃりんと鳴る。 */
const kanabo = Array.from({ length: 3 }, (_, n) => wave(`kanabo-${n}`, 0.85, 1, 794 + n, (d, sr, r) => {
  thud(d, sr, 0.002, 0.2, 120, 0.05, 0.004);
  for (let i = 0, t = 0.003; i < 6; i++, t += pick(r, 0.016, 0.06)) {
    const p = pick(r, 0.93, 1.09);
    ring(d, sr, t, [[1740 * p, 0.6, 0.34], [2690 * p, 1, 0.3], [4020 * p, 0.7, 0.22], [5870 * p, 0.45, 0.14], [8100 * p, 0.22, 0.08]], (i ? 0.72 : 1) * pick(r, 0.3, 1) * 0.8 ** i, 0.00007);
  }
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0004, 0.12), sr, 0.16);
}));
export const playKanabo = (ctx, out, when, { gain = 1, seed = 1, dur = null } = {}) => shot(ctx, out, choose(kanabo, seed), when, { gain: 0.34 * gain * pick(dice(seed + 3), 0.8, 1.05), rate: pick(dice(seed + 5), 0.97, 1.04), dur, tail: 0.15 });

/** 大八車が転がる音（土の道）と、荷のがたつき。 */
const kuruma = wave('kuruma', 9 + 0.6, 0.5, 800, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'lowpass', 420, 0.6), sr, 'highpass', 55);
  yield;
  const bump = drift(r, 9), slow = drift(r, 1.1);
  sway(d, sr, (t) => 0.2 + 0.7 * bump(t) ** 2 + 0.35 * slow(t));
  for (let i = 0; i < 46; i++) { // 荷と輪のがたつき
    const f = pickLog(r, 210, 620);
    ring(d, sr, r() * 9.4, [[f, 1, 0.05], [f * 1.9, 0.6, 0.035], [f * 3.3, 0.35, 0.02]], 0.75 * r() ** 2, 0.0009);
  }
  grit(d, sr, r, 0, 9.5, 420, 0.16, 900, 4200, 0.004, 0.012);
  return even(seam(d, sr, 0.6), 0.14);
});
/** 車軸のきしみ。車輪がひとまわりする間（毎秒 0.9 m で 4.4 秒）に、高いのと低いのが 1 度ずつ。 */
const jiku = wave('jiku', 8.8, 0.5, 802, (d, sr, r) => {
  const modes = [[455, 1, 0.03], [930, 0.8, 0.024], [1720, 0.5, 0.015], [2900, 0.28, 0.009]];
  for (const lap of [0, 4.4]) {
    creak(d, sr, r, lap + 0.5, pick(r, 0.75, 0.95), line([[0, 95], [0.4, 178], [0.9, 120]]), modes, 0.5);
    creak(d, sr, r, lap + 2.5, pick(r, 0.55, 0.7), line([[0, 150], [0.3, 205], [0.7, 165]]), modes.map(([f, ...m]) => [f * 1.24, ...m]), 0.4);
  }
  return punch(d, sr, 0.16);
});
/** 大八車。set({ speed, load }): speed = 速さ（m/s）・load = 荷の重さ（0〜1。重いほど、きしむ）。 */
export const makeCart = (ctx, { seed = 1, speed = 0.9, load = 0.8 } = {}) => layers(ctx, [
  { w: kuruma, gain: (p) => 0.85 * clamp(p.speed / 0.9, 0, 1.4) ** 0.8, rate: (p) => clamp(0.55 + 0.5 * p.speed, 0.5, 1.4) },
  { w: jiku, gain: (p) => (p.speed > 0.05 ? 0.25 + 0.5 * p.load : 0), rate: (p) => clamp(p.speed / 0.9, 0.3, 1.5) },
], { speed, load }, { seed, soft: 0.2, open: 0.4 });

/** 駕籠のきしみ。担ぐ棒と吊り竹が、一足ごとに鳴る。side = 0 か 1 で、高さが替わる。 */
const kagoGishi = Array.from({ length: 4 }, (_, n) => wave(`kago-${n}`, 0.32, 0.5, 806 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.05);
  creak(d, sr, r, 0.004, pick(r, 0.13, 0.17), line([[0, 170], [0.08, 285], [0.17, 230]]), [[640 * p, 1, 0.02], [1310 * p, 0.8, 0.016], [2380 * p, 0.45, 0.01]], 0.5);
  ring(d, sr, 0.003, [[118, 1, 0.07], [233, 0.6, 0.05]], 0.22, 0.004);
  return punch(ends(d, sr, 0.002, 0.04), sr, 0.16);
}));
export const playKago = (ctx, out, when, { gain = 1, seed = 1, side = 0 } = {}) => shot(ctx, out, choose(kagoGishi, seed), when, { gain: 0.36 * gain * pick(dice(seed + 3), 0.75, 1.05), rate: (side ? 0.86 : 1) * pick(dice(seed + 5), 0.97, 1.04) });

/** 引き戸の開け閉て。溝をこすってがたつき、柱に当たって止まる。 */
const to = [0, 1, 2, 3].map((n) => wave(`to-${n}`, 1.25, 0.5, 812 + n, (d, sr, r) => {
  const shut = n > 1, len = shut ? 0.62 : 0.74, p = pick(r, 0.95, 1.06), b = white(new Float32Array(Math.round(len * sr)), r);
  filter(filter(b, sr, 'bandpass', 620, 0.6), sr, 'lowpass', 2600);
  const jolt = drift(r, 26);
  shape(b, sr, (t) => Math.sin(Math.PI * Math.min(1, t / len)) ** 0.6 * (0.25 + 1.1 * jolt(t) ** 2));
  add(d, b, sr, 0.01, 0.85);
  for (let t = 0.03; t < len; t += pick(r, 0.028, 0.06)) ring(d, sr, t, [[325 * p, 1, 0.03], [640 * p, 0.75, 0.024], [1180 * p, 0.55, 0.016], [2050 * p, 0.3, 0.01]], 0.34 * pick(r, 0.3, 1) * Math.sin((Math.PI * t) / len), 0.0007);
  const hit = shut ? 1 : 0.5;
  ring(d, sr, len + 0.012, [[156 * p, 1, 0.09], [287 * p, 0.85, 0.075], [510 * p, 0.65, 0.055], [960 * p, 0.5, 0.036], [1850 * p, shut ? 0.4 : 0.15, 0.02]], 1.05 * hit, shut ? 0.0006 : 0.0014);
  if (shut) ring(d, sr, len + 0.075, [[290 * p, 1, 0.05], [980 * p, 0.5, 0.03]], 0.26, 0.0009); // 跳ね返り
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.004, 0.1), sr, 0.2);
}));
export const playTo = (ctx, out, when, { gain = 1, seed = 1, shut = false } = {}) => shot(ctx, out, to[(shut ? 2 : 0) + Math.floor(dice(seed)() * 2)], when, { gain: 0.6 * gain, rate: pick(dice(seed + 3), 0.94, 1.06) });

/** 柄杓の水。手桶からすくい、通りへまく。 */
const hishaku = Array.from({ length: 3 }, (_, n) => wave(`hishaku-${n}`, 1.9, 1, 822 + n, (d, sr, r) => {
  for (let i = 0; i < 10; i++) bubble(d, sr, 0.02 + 0.3 * r() ** 1.4, pickLog(r, 0.0018, 0.0062), 0.5 * r(), 0.1); // すくう
  scuff(d, sr, r, 0.02, 0.2, 0.16, 500, 2600, 0.6);
  ring(d, sr, 0.36, [[520, 1, 0.03], [1130, 0.6, 0.02]], 0.13, 0.0006); // 桶のふち
  const at = pick(r, 0.78, 0.84), splash = white(new Float32Array(Math.round(0.55 * sr)), r);
  sweep(splash, sr, 'bandpass', (t) => 1500 + 2600 * Math.exp(-t * 7), 0.6);
  shape(splash, sr, (t) => Math.min(1, t / 0.022) * Math.exp(-t * 8.5));
  add(d, splash, sr, at, 1);
  thud(d, sr, at + 0.01, 0.28, 105, 0.05, 0.008);
  for (let i = 0; i < 70; i++) { // 散った粒
    const t = at + 0.05 + 0.6 * r() ** 1.5;
    ring(d, sr, t, [[pickLog(r, 1100, 5200), 1, 0.006]], 0.24 * r() ** 2, 0.0002);
    if (r() < 0.3) bubble(d, sr, t, pickLog(r, 0.0009, 0.003), 0.16 * r(), 0.1);
  }
  return punch(ends(d, sr, 0.003, 0.15), sr, 0.2);
}));
/** 柄杓の水。from = 途中から鳴らす秒（水が地面に落ちるのは 0.8 秒のところ）。 */
export const playHishaku = (ctx, out, when, { gain = 1, seed = 1, from = 0 } = {}) => shot(ctx, out, choose(hishaku, seed), when, { gain: 0.55 * gain, rate: from ? 1 : pick(dice(seed + 3), 0.95, 1.05), from });

/** 餅つき。杵が、臼の中の餅に沈む音と、手で返す音。 */
const kine = Array.from({ length: 4 }, (_, n) => wave(`kine-${n}`, 0.62, 0.5, 832 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.05);
  ring(d, sr, 0.002, [[74 * p, 1, 0.13], [128 * p, 0.85, 0.1], [226 * p, 0.55, 0.07], [405 * p, 0.32, 0.05]], 1.35, 0.0062);
  scuff(d, sr, r, 0.002, 0.045, 0.5, 420, 2400, 0.35); // 餅をたたく、湿った音
  scuff(d, sr, r, pick(r, 0.3, 0.36), 0.07, 0.13, 700, 2600, 0.9); // 杵が離れる
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0008, 0.06), sr, 0.24);
}));
const kaeshi = Array.from({ length: 3 }, (_, n) => wave(`kaeshi-${n}`, 0.3, 0.5, 838 + n, (d, sr, r) => {
  scuff(d, sr, r, 0.002, 0.035, 0.7, 480, 2300, 0.3);
  scuff(d, sr, r, 0.07, 0.05, 0.3, 700, 2800, 0.8);
  thud(d, sr, 0.002, 0.35, 150, 0.04, 0.005);
  return punch(ends(d, sr, 0.0008, 0.04), sr, 0.16);
}));
export const playMochi = (ctx, out, when, { gain = 1, seed = 1, hand = false } = {}) => shot(ctx, out, choose(hand ? kaeshi : kine, seed), when, { gain: (hand ? 0.42 : 0.85) * gain * pick(dice(seed + 3), 0.86, 1.04), rate: pick(dice(seed + 5), 0.96, 1.05) });

// ---------------------------------------------------------------- 年の暮れと正月

/** 手拍子 1 つ。手のひらのくぼみの低い山（1 kHz より下）と、指の側の山（1.3〜2 kHz）。 */
const teuchi = Array.from({ length: 5 }, (_, n) => wave(`teuchi-${n}`, 0.3, 1, 842 + n, (d, sr, r) => {
  const b = white(new Float32Array(Math.round(0.05 * sr)), r), low = b.slice();
  filter(b, sr, 'bandpass', pick(r, 1350, 2050), 1.5);
  filter(low, sr, 'bandpass', pick(r, 620, 900), 2);
  add(b, low, sr, 0, pick(r, 0.7, 1.3));
  shape(b, sr, (t) => Math.min(1, t / 0.0007) * Math.exp(-t / 0.0052));
  add(d, b, sr, 0.001);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.18);
}));
/** 手拍子。people = そろって打つ人の数。 */
export function playClap(ctx, out, when, { gain = 1, seed = 1, people = 1, dur = null } = {}) {
  const r = dice(seed);
  return Array.from({ length: Math.min(4, people) }, () => shot(ctx, out, teuchi[Math.floor(r() * 5)], when + 0.022 * r(), { gain: (0.5 * gain * pick(r, 0.6, 1)) / Math.sqrt(people), rate: pick(r, 0.92, 1.1), dur, tail: 0.04 }));
}
/** 羽根つき。むくろじの実が、桐の薄い板に当たる。 */
const hane = Array.from({ length: 4 }, (_, n) => wave(`hane-${n}`, 0.4, 1, 848 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.07);
  ring(d, sr, 0.001, [[705 * p, 1, 0.062], [1330 * p, 0.8, 0.045], [2180 * p, 0.62, 0.032], [3600 * p, 0.36, 0.02], [5600 * p, 0.18, 0.012]], 1, 0.00016);
  echo(d, sr, STREET.slice(0, 4));
  return punch(ends(d, sr, 0.0003, 0.05), sr, 0.2);
}));
export const playHane = (ctx, out, when, { gain = 1, seed = 1, side = 0 } = {}) => shot(ctx, out, choose(hane, seed), when, { gain: 0.5 * gain * pick(dice(seed + 3), 0.8, 1.05), rate: (side ? 0.93 : 1) * pick(dice(seed + 5), 0.97, 1.04) });
/** 凧のうなり。弓に張った薄いひもが、風でぶーんと震える。高さと大きさが、風につれて上下する。 */
const unari = wave('tako-unari', 10 + 0.8, 0.25, 853, function* (d, sr, r) {
  const move = drift(r, 0.8), flap = drift(r, 4.2), swell = drift(r, 0.45);
  yield* tones(d, sr, 0, 10.8, (t) => 118 * (0.93 + 0.13 * move(t) + 0.02 * flap(t)), (t) => (0.35 + 0.75 * swell(t)) * (0.72 + 0.5 * flap(t)), [0.45, 0.75, 1, 0.92, 0.8, 0.62, 0.5, 0.42, 0.35, 0.3, 0.26, 0.22, 0.19, 0.165, 0.14, 0.12, 0.1, 0.088, 0.075, 0.064, 0.055, 0.046, 0.038, 0.03]);
  const air = filter(white(new Float32Array(d.length), r), sr, 'bandpass', 900, 0.5);
  sway(air, sr, (t) => 0.05 + 0.1 * swell(t));
  add(d, air, sr, 0, 1);
  return even(seam(d, sr, 0.8), 0.12);
});
/** 凧。set({ level }): 風の強さ（0〜1）。弱いと鳴らない。 */
export const makeKite = (ctx, { seed = 1, level = 0.6 } = {}) => layers(ctx, [{ w: unari, gain: (p) => 0.6 * smooth(0.28, 0.75, p.level), rate: (p) => 0.8 + 0.42 * p.level }], { level }, { seed, soft: 0.3 });

/** 前もって作っておく波形。 */
export const WORK = {
  bell: [kane], steps: STEPS, hoof: HOOF, tack, forge: [...kozuchi, ...mukozuchi], kanna, hanaiki, inanaki, fuigo, oga, kanazuchi, nomi, hata, hyoshigi, kanabo, kuruma: [kuruma, jiku], kago: kagoGishi, to, hishaku, mochi: [...kine, ...kaeshi], teuchi, hane, kite: [unari],
};
