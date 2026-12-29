// 祭の音（伝説の景の、天王祭と獅子頭の渡御）。締太鼓・鉦・大太鼓・篠笛・神輿・屋台・足音・獅子の歯と幕・塀や土手に当たる音。
// 館林の囃子の節と拍は、分からない。実在の曲をまねず、祭と分かる、ありふれた拍の組み合わせと、五音の並びで作った（docs/sound.md）。
// 人の声は、作らない（掛け声・歓声も）。どれも演出で、館林で録った音ではない。
import { TAU, add, dice, drift, echo, ends, even, filter, layers, lerp, line, pick, pickLog, punch, ring, samplesOf, seam, shape, shot, smooth, sway, sweep, tone, tones, wave, white } from './sound_kit.js';
import { STREET, WORK, choose, creak, grit, scuff, thud } from './sound_work.js';

/** 拍の速さ（1 秒の拍の数）。天王祭の太鼓（legends/tenno.js の beat）と、獅子の拍子踏み（legends/shishi.js）と同じ。 */
export const TEMPO = 2.2;
const BEAT = 1 / TEMPO, BAR = 4 * BEAT, TICK = BEAT / 4; // 1 拍・1 小節（4 拍）・いちばん細かい刻み（締太鼓の撥の 1 打ち）

// ---------------------------------------------------------------- 囃子（締太鼓と鉦）

/** 締太鼓の 1 打ち。張り切った皮を、細い撥がはじく。高く、短い。 */
function shime(d, sr, r, at, k) {
  const f = 352 * pick(r, 0.992, 1.008) * (1 + 0.012 * k), b = white(new Float32Array(Math.round(0.016 * sr)), r);
  ring(d, sr, at, [[f, 1, 0.16], [f * 1.593, 0.66, 0.115], [f * 2.136, 0.5, 0.088], [f * 2.653, 0.38, 0.066], [f * 3.16, 0.27, 0.05], [f * 4.06, 0.22, 0.036], [f * 5.13, 0.15, 0.025]], 0.8 * k ** 1.15, 0.00022);
  filter(b, sr, 'bandpass', 3300, 0.8);
  shape(b, sr, (t) => Math.min(1, t / 0.0004) * Math.exp(-t / 0.0027));
  add(d, b, sr, at, 0.75 * k ** 1.35);
}
/** 鉦（すり鉦）の 1 打ち。open = まん中を打って響かせる・そうでなければ、ふちをこすって、手で止める。 */
const SURI = 1175;
const suri = (d, sr, r, at, k, open) => ring(d, sr, at, [[1, 0.85, 0.5, 0.055], [1.515, 0.32, 0.3, 0.04], [2.305, 1, 0.42, 0.048], [3.07, 0.5, 0.3, 0.036], [4.21, 0.52, 0.22, 0.03], [5.68, 0.3, 0.14, 0.02], [7.12, 0.18, 0.09, 0.014]].map(([m, a, long, short]) => [SURI * m * pick(r, 0.998, 1.002), a, open ? long : short]), k, 0.00006);

/** 強さの字: . = 撥は動くが、かすかに触れるだけ・1〜4 = 弱い〜強い。 */
const FORCE = { '.': 0.07, 1: 0.28, 2: 0.48, 3: 0.72, 4: 1 };
// 1 小節（16 刻み）ずつの、締太鼓・鉦（O = 響かせる・c = 止める）・大太鼓の並び
const BARS = [
  ['4.224.224.224.3.', 'O.ccO.ccO.ccO.c.', '4.....2.3...2...'], ['4.224.2242233344', 'O.ccO.ccO.ccOcOc', '4.....2.3...3.3.'], ['4.4.22424.4.2242', 'O.O.cc.cO.O.cc.c', '4...3...4...3...'], ['3.222.223.222.22', 'O...c.c.O...c.c.', '4.......3.....2.'],
];
// ---------------------------------------------------------------- 大太鼓

/** 大太鼓の皮（口径 50 cm。景の形と同じ）の、いちばん低い音（Hz）。 */
const DON = 138;
/** 大太鼓の 1 打ち。強く打つほど、始めの高さが上がって、すぐ落ち着く。小さなスピーカーでも聞こえるよう、300 Hz あたりの皮と胴の鳴りも入れる。 */
function don(d, sr, r, at, k, long = 1) {
  const f = DON * pick(r, 0.985, 1.015), t60 = 0.62 * long, b = white(new Float32Array(Math.round(0.03 * sr)), r);
  tone(d, sr, at, 1.3 * t60, (t) => f * (1 + 0.1 * k * Math.exp(-t / 0.026)), (t) => k * Math.min(1, t / 0.0016) * Math.exp((-6.9 * t) / t60));
  ring(d, sr, at, [[f * 1.6, 0.8, 0.34 * long], [f * 2.14, 0.95, 0.3 * long], [f * 2.66, 0.9, 0.25 * long], [f * 3.16, 0.8, 0.2], [f * 3.65, 0.66, 0.16], [f * 4.9, 0.5, 0.11], [f * 6.6, 0.32, 0.07], [f * 9.1, 0.18, 0.04]], k, 0.0005);
  filter(filter(b, sr, 'bandpass', 1300, 0.6), sr, 'lowpass', 3600);
  shape(b, sr, (t) => Math.min(1, t / 0.0008) * Math.exp(-t / 0.0055));
  add(d, b, sr, at, 0.8 * k);
}
const taiko = [0, 1, 2, 3].map((n) => wave(`taiko-${n}`, 0.62, 0.5, 980 + n, (d, sr, r) => {
  don(d, sr, r, 0.001, 1);
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0006, 0.2), sr, 0.26);
}));
export const playTaiko = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(taiko, seed), when, { gain: 0.95 * gain * pick(dice(seed + 3), 0.9, 1.04), rate: pick(dice(seed + 5), 0.99, 1.01) });
/** 大太鼓の、だんだん詰めて強める打ち込み（どろどろ…）。終わりが、いちばん強い。 */
const DORO = 2.4;
const doro = [0, 1].map((n) => wave(`taiko-doro-${n}`, DORO + 0.5, 0.5, 986 + n, function* (d, sr, r) {
  for (let t = 0.02, i = 0; t < DORO; i++) {
    const u = t / DORO;
    don(d, sr, r, t, (0.12 + 0.75 * u ** 1.6) * (i % 2 ? 0.86 : 1), 0.5);
    t += lerp(0.15, 0.092, u) * pick(r, 0.96, 1.04);
    if (i % 3 === 2) yield;
  }
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.004, 0.1), sr, 0.22);
}));
/** 打ち込み。dur = 強まりきるまでの秒（when から）。長い打ち込みの、終わりのほうを使う。 */
export const playDoro = (ctx, out, when, { gain = 1, seed = 1, dur = 2 } = {}) => shot(ctx, out, choose(doro, seed), when, { gain: 0.85 * gain, from: Math.max(0, DORO - dur), head: 0.06 });
/** 獅子が駆けるときの、続けざまの太鼓（どこどこ）。半小節。 */
const doko = [0, 1].map((n) => wave(`taiko-doko-${n}`, BAR / 2 + 0.4, 0.5, 990 + n, function* (d, sr, r) {
  for (let i = 0; i < 8; i++) { don(d, sr, r, 0.001 + i * TICK, [1, 0.5, 0.66, 0.5, 0.88, 0.5, 0.7, 0.62][i] * pick(r, 0.93, 1.03), 0.55); if (i % 3 === 2) yield; }
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0006, 0.1), sr, 0.24);
}));
export const playDoko = (ctx, out, when, { gain = 1, seed = 1, dur = BAR / 2 } = {}) => shot(ctx, out, choose(doko, seed), when, { gain: 0.85 * gain, dur: dur + 0.18, tail: 0.16 });

/** 囃子の 1 小節。big = 後ろで打つ大太鼓を混ぜる（同じ所で鳴る組は、1 つの波形にして、節を減らす）。 */
const barOf = (n, big) => wave(`hayashi-${n}${big ? '-don' : ''}`, BAR + 0.17, 0.5, 970 + n + (big ? 5 : 0), function* (d, sr, r) {
  const [drum, bell, low] = BARS[n];
  for (let i = 0; i < 16; i++) {
    shime(d, sr, r, 0.002 + i * TICK, FORCE[drum[i]] * pick(r, 0.92, 1.04)); // 撥は、右と左が交互
    if (bell[i] !== '.') suri(d, sr, r, 0.003 + i * TICK, (bell[i] === 'O' ? 0.2 : 0.13) * pick(r, 0.85, 1.05), bell[i] === 'O');
    if (big && low[i] !== '.') don(d, sr, r, 0.002 + i * TICK, 1.15 * FORCE[low[i]] * pick(r, 0.94, 1.03), 0.85);
    if (i % 4 === 3) yield;
  }
  echo(d, sr, STREET.slice(0, 4));
  return punch(ends(d, sr, 0.0006, 0.08), sr, big ? 0.25 : 0.2);
});
const hayashi = [0, 1, 2, 3].map((n) => barOf(n, false)), hayashiDon = [0, 1, 2, 3].map((n) => barOf(n, true));
/** 囃子の 1 小節（締太鼓と鉦）。bar = 何小節めか（並びが替わる）。half = 0 なら前の半分・1 なら後ろの半分だけ（続けて鳴らすと、つながる）。kind = 'don' なら、大太鼓も入る。 */
export const playHayashi = (ctx, out, when, { gain = 1, bar = 0, half = null, kind = 'shime' } = {}) => shot(ctx, out, (kind === 'don' ? hayashiDon : hayashi)[[0, 1, 3, 2][((bar % 4) + 4) % 4]], when, { gain: 0.6 * gain, ...[{ dur: BAR / 2, tail: 0.003 }, { from: BAR / 2 }][half] });

// ---------------------------------------------------------------- 篠笛

/** 五音（民謡の並び）の高さ。六本調子の笛に合わせて、半音上げる。 */
const HON = 2 ** (1 / 12), NOTE = { E5: 659.26, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760 };
/**
 * 篠笛のひと節。notes = '音名 拍,…'。頭の ' は、指で孔を打って音を割る印・音名のあとの ~ は、のばして揺らす印。
 * 基音がいちばん強く、2・3 倍音まで。広い息の音が乗る（楽器の測定の報告の、書いてある傾き）。
 */
function* fue(d, sr, r, notes) {
  const rows = [];
  let end = 0;
  for (const q of notes.split(',')) { const [, tap, name, long, n] = q.match(/^('?)([A-G][56])(~?) ([\d.]+)$/); rows.push({ at: end, len: n * BEAT, hz: NOTE[name] * HON, tap: !!tap, long: !!long }); end += n * BEAT; }
  const wob = drift(r, 3.1), shake = pick(r, 4.8, 5.6), find = (t) => { let i = rows.length - 1; while (i > 0 && t < rows[i].at) i--; return i; };
  const hz = (t) => {
    const i = find(t), q = rows[i], u = t - q.at;
    let f = i && u < 0.028 ? lerp(rows[i - 1].hz, q.hz, smooth(0, 0.028, u)) : q.hz * (i ? 1 : 1 - 0.07 * Math.exp(-u / 0.032)); // 始めの音は、下からしゃくる
    if (q.tap && u > 0.012 && u < 0.052) f *= 1.19;
    if (q.long) f *= 1 + 0.011 * smooth(0.14, 0.5, u) * Math.sin(TAU * shake * u);
    return f * (1 + 0.007 * (wob(t) - 0.5));
  };
  const amp = (t) => {
    const i = find(t), q = rows[i], u = t - q.at, start = i ? 0.62 + 0.38 * smooth(0, 0.035, u) : smooth(0, 0.045, u);
    return start * (1 - 0.22 * smooth(0.25, 0.9, u)) * (q.tap && u < 0.06 ? 0.8 : 1) * (q.long ? 1 + 0.1 * smooth(0.14, 0.5, u) * Math.sin(TAU * shake * u + 1) : 1) * (1 - smooth(end - 0.11, end, t));
  };
  yield* tones(d, sr, 0.004, end, hz, amp, [1, 0.44, 0.2, 0.06, 0.03]);
  const near = white(new Float32Array(d.length), r), wide = near.slice();
  sweep(near, sr, 'bandpass', (t) => hz(Math.min(t, end - 0.001)), 3);
  yield;
  filter(filter(wide, sr, 'highpass', 1700, 0.6), sr, 'lowpass', 7500, 0.6);
  for (const [b, k] of [[near, 0.5], [wide, 0.085]]) { shape(b, sr, (t) => (t < end ? amp(t) : 0)); add(d, b, sr, 0.004, k); yield; }
}
// どれも 8 拍（2 小節）。この仕事で組んだ並びで、決まった曲の節ではない
const PHRASES = [
  "E6~ 1.5,D6 0.5,C6 0.5,'D6~ 1.5,A5 0.5,C6 0.5,'D6 0.5,C6 0.5,A5~ 2",
  "A5 0.5,C6 0.5,'D6 1,E6 0.5,D6 0.5,'C6 1,D6 0.5,C6 0.5,A5 0.5,G5 0.5,A5~ 2",
  "G6~ 1,E6 0.5,D6 0.5,'E6~ 1.5,D6 0.5,C6 0.75,'D6 0.75,C6 0.5,A5~ 1.5,E5 0.5",
  "A5 0.25,C6 0.25,A5 0.5,'C6 0.5,D6 0.5,'E6 0.5,E6 0.5,D6 0.5,'E6 0.5,G6 0.75,'E6 0.75,D6 0.5,'E6~ 1.5,D6 0.5",
];
const shinobue = PHRASES.map((notes, n) => wave(`fue-${n}`, 2 * BAR + 0.2, 0.5, 994 + n, function* (d, sr, r) {
  yield* fue(d, sr, r, notes);
  echo(d, sr, [[0.031, 0.17, 3600], [0.067, 0.12, 2800], [0.118, 0.08, 2200], [0.19, 0.05, 1700]]);
  return even(ends(d, sr, 0.004, 0.06), 0.13);
}));
/** 篠笛のひと節（8 拍）。n = 何番めの節か。 */
export const playFue = (ctx, out, when, { gain = 1, n = 0 } = {}) => shot(ctx, out, shinobue[((n % 4) + 4) % 4], when, { gain: 0.42 * gain });
/** 目を回した獅子に付く笛。隣り合う 2 つの音を細かく行き来しながら、下がっていく（なめらかに滑らせると、笛に聞こえない）。 */
const yoro = wave('fue-yoro', 1.6, 0.5, 999, function* (d, sr, r) {
  yield* fue(d, sr, r, 'E6 0.25,D6 0.25,E6 0.25,D6 0.25,D6 0.25,C6 0.25,D6 0.25,C6 0.25,C6 0.25,A5 0.25,C6 0.25,A5 0.5');
  shape(d, sr, (t) => 1 - 0.5 * smooth(0.2, 1.4, t));
  echo(d, sr, STREET.slice(0, 4));
  return punch(ends(d, sr, 0.004, 0.06), sr, 0.17);
});
export const playYoro = (ctx, out, when, { gain = 1 } = {}) => shot(ctx, out, yoro, when, { gain: 0.45 * gain });

// ---------------------------------------------------------------- 神輿と屋台

/** 木と縄のきしみの響き。口の形（母音）に似ないよう、300〜800 Hz に山を 2 つ並べない。 */
export const KISHIMI = [[520, 1, 0.021], [1240, 0.85, 0.013], [2260, 0.6, 0.008], [3650, 0.3, 0.005]];
/** 小さな鈴と、下げた金具のかたまり。 */
function suzu(d, sr, r, at, k, many = 8, lo = 2900, hi = 6900) {
  for (let i = 0; i < many; i++) { const f = pickLog(r, lo, hi), t = pick(r, 0.12, 0.4); ring(d, sr, at + 0.055 * r() ** 1.8, [[f, 1, t], [f * 1.48, 0.4, t * 0.6]], (k * pick(r, 0.25, 1)) / Math.sqrt(many), 0.00004); }
}
/**
 * 神輿を 1 拍揉む音: 半拍ごとに、鈴と金具が鳴り、棒と縄がきしみ、担ぐ肩に、どっと乗る。
 * 後ろの 2 つの神輿の鈴も、景の揺れのずれ（番号 ÷ 2π 拍）だけ遅らせて、小さく入れておく（3 つを別々に鳴らすと、節が増えすぎる）。
 */
const momu = [0, 1, 2, 3, 4].map((n) => wave(`mikoshi-${n}`, BEAT + 0.36, 0.5, 1010 + n, (d, sr, r) => {
  for (const i of [1, 2]) for (const half of [0, 1]) suzu(d, sr, r, 0.012 + (half * BEAT) / 2 + (1 - i / TAU) * (BEAT / 2), 0.42 / i, 6);
  for (const [at, k] of [[0.003, 1], [BEAT / 2 + 0.003, 0.66]]) {
    suzu(d, sr, r, at + 0.012, 1.15 * k);
    thud(d, sr, at, 0.34 * k, pick(r, 92, 112), 0.09, 0.006);
    creak(d, sr, r, at + 0.02, pick(r, 0.09, 0.15), () => 90, KISHIMI, 0.4 * k, 0.5);
  }
  return punch(ends(d, sr, 0.001, 0.08), sr, 0.17);
}));
/** 神輿の 1 拍。 */
export const playMikoshi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(momu, seed), when, { gain: 0.5 * gain * pick(dice(seed + 3), 0.85, 1.05), rate: pick(dice(seed + 5), 0.97, 1.03) });
/** 神輿を差し上げる: 鈴が、いっせいに鳴る。 */
const sashiage = [0, 1].map((n) => wave(`mikoshi-age-${n}`, 0.8, 0.5, 1016 + n, (d, sr, r) => {
  for (let i = 0; i < 9; i++) suzu(d, sr, r, 0.004 + 0.048 * i * pick(r, 0.85, 1.15), 1.1 * Math.exp(-0.16 * i), 7, 2700, 6600);
  creak(d, sr, r, 0.01, 0.24, () => 80, KISHIMI, 0.5, 0.5);
  return punch(ends(d, sr, 0.001, 0.12), sr, 0.2);
}));
export const playSashiage = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(sashiage, seed), when, { gain: 0.62 * gain });
/** 神輿を地面に据える: 重い台が、どすんと着き、鈴が震えて止まる。 */
const sueru = wave('mikoshi-sueru', 1.5, 0.5, 1019, (d, sr, r) => {
  for (const [at, k] of [[0.002, 1], [0.052, 0.55]]) ring(d, sr, at, [[58, 1, 0.26], [101, 0.9, 0.2], [167, 0.7, 0.15], [268, 0.45, 0.1], [430, 0.26, 0.06]], k, 0.005);
  scuff(d, sr, r, 0.004, 0.16, 0.3, 300, 2200);
  grit(d, sr, r, 0, 0.2, 40, 0.12, 1200, 4200, 0.004, 0.01);
  for (let i = 0; i < 7; i++) suzu(d, sr, r, 0.012 + 0.07 * i, 0.75 * Math.exp(-0.42 * i), 6);
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0008, 0.15), sr, 0.25);
});
export const playSueru = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, sueru, when, { gain: 0.85 * gain, rate: pick(dice(seed), 0.94, 1.06) });

/** 屋台の車輪: 大きな板の輪が転がり、2 階建ての木組みが、きしむ。 */
const yataiWa = wave('yatai-wa', 9 + 0.7, 0.5, 1022, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'lowpass', 260, 0.6), sr, 'highpass', 38);
  yield;
  const bump = drift(r, 6), slow = drift(r, 0.9);
  sway(d, sr, (t) => 0.3 + 0.8 * bump(t) ** 2 + 0.35 * slow(t));
  for (let t = 0.2; t < 9.3; t += pick(r, 0.34, 0.95)) ring(d, sr, t, [[82, 1, 0.12], [143, 0.8, 0.1], [236, 0.65, 0.075], [404, 0.45, 0.05], [690, 0.25, 0.03]], 0.9 * pick(r, 0.25, 1), 0.0022); // ごとん
  yield;
  for (let t = 0.5; t < 9; t += pick(r, 0.7, 1.7)) { const p = pick(r, 0.8, 1.25); creak(d, sr, r, t, pick(r, 0.25, 0.6), line([[0, 40 * p], [0.25, 74 * p], [0.6, 48 * p]]), KISHIMI.map(([f, ...m]) => [f * p, ...m]), 0.55 * pick(r, 0.4, 1), 0.5); }
  yield;
  for (let t = 0.3; t < 9.3; t += pick(r, 0.25, 0.8)) suzu(d, sr, r, t, 0.12, 4);
  return even(seam(d, sr, 0.7), 0.13);
});
/** 屋台。set({ speed }): 引く速さ（m/s）。 */
export const makeYatai = (ctx, { seed = 1, speed = 1.3, at = null } = {}) => layers(ctx, [{ w: yataiWa, gain: (p) => 0.95 * Math.min(1.2, p.speed / 1.3) ** 0.8, rate: (p) => Math.min(1.25, Math.max(0.5, 0.55 + 0.35 * p.speed)) }], { speed }, { seed, soft: 0.2, open: 0.5, at });

// ---------------------------------------------------------------- 大勢の足

/** 大勢の足音をまとめた 1 つの音。steps = 足音の種類の並び（WORK.steps の中の物）・many = 1 秒の歩数・heavy = 重い足（低いほうへ寄せる割合）。 */
const feetOf = (key, seed, steps, many, heavy, cut) => wave(key, 7 + 0.7, 0.5, seed, function* (d, sr, r) {
  const ready = steps.map((w) => samplesOf(w, sr * heavy)); // 作る速さをずらして、低く重くする
  yield;
  for (let i = 0, n = Math.round(7.7 * many); i < n; i++) add(d, ready[Math.floor(r() * ready.length)], sr, (7.6 * (i + r())) / n, 0.3 + 0.7 * r() ** 1.6);
  filter(d, sr, 'lowpass', cut, 0.6);
  yield;
  return even(seam(d, sr, 0.7), 0.1);
});
const ashi = { oku: feetOf('ashi-gyoretsu', 1036, [...WORK.steps.tsuchi.waraji, ...WORK.steps.tsuchi.zori], 15, 1.05, 3600), kakeru: feetOf('ashi-kakeru', 1037, WORK.steps.tsuchi.waraji, 21, 1.22, 3800), hashi: feetOf('ashi-hashi', 1038, WORK.steps.hashi.waraji, 13, 1.12, 3400) };
/** 行列や駆ける人たちの足音。kind = oku（土の道の行列）・kakeru（駆ける）・hashi（板橋を渡る）。set({ level, pace }): pace = 足の速さ（1 = ふつう）。 */
export const makeAshi = (ctx, { kind = 'oku', seed = 1, level = 0.5, pace = 1, at = null } = {}) => layers(ctx, [{ w: ashi[kind], gain: (p) => p.level, rate: (p) => 0.8 + 0.2 * p.pace }], { level, pace }, { seed, soft: 0.12, open: 0.3, at });
/** 8 人が、いっせいに踏む（拍子踏み）。 */
const fumu = [0, 1, 2].map((n) => wave(`fumu-${n}`, 0.7, 0.5, 1044 + 0.1 * (n + 1), (d, sr, r) => {
  for (let i = 0; i < 8; i++) { const at = 0.002 + (i ? 0.036 * r() : 0); thud(d, sr, at, pick(r, 0.55, 1), pick(r, 74, 98), 0.1, 0.0055); scuff(d, sr, r, at, 0.09, 0.3, 350, 2200); }
  grit(d, sr, r, 0.004, 0.16, 60, 0.12, 1100, 4200, 0.004, 0.01);
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0008, 0.1), sr, 0.23);
}));
export const playFumu = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(fumu, seed), when, { gain: 0.75 * gain * pick(dice(seed + 3), 0.9, 1.04), rate: pick(dice(seed + 5), 0.97, 1.03) });

/** 羽ばたき: 鐘に驚いた鳩が、いっせいに飛び立って、遠ざかる。 */
const habataki = wave('habataki', 3.4, 0.5, 1040, function* (d, sr, r) {
  for (let q = 0; q < 20; q++) {
    const born = 0.02 + 0.5 * r() ** 1.3, rate = pick(r, 8, 11), loud = pick(r, 0.35, 1);
    for (let t = born, i = 0; t < 3.2; t += pick(r, 0.93, 1.07) / rate, i++) { const u = t - born, k = loud * Math.exp(-1.25 * u) * smooth(0, 0.12, u + 0.05); if (k < 0.02) break; scuff(d, sr, r, t, 0.05, 0.5 * k, 420, 3000 - 500 * u, 0.4); if (i < 5 && r() < 0.5) ring(d, sr, t, [[pickLog(r, 500, 900), 1, 0.012]], 0.3 * k, 0.0003); }
    yield;
  }
  return punch(ends(d, sr, 0.004, 0.2), sr, 0.17);
});
export const playHabataki = (ctx, out, when, { gain = 1 } = {}) => shot(ctx, out, habataki, when, { gain: 0.55 * gain });
/** 竹ぼうきで掃く、ひと掃き。 */
const hoki = [0, 1, 2].map((n) => wave(`hoki-${n}`, 0.75, 0.5, 1042 + n, (d, sr, r) => {
  white(d, r);
  filter(filter(d, sr, 'highpass', 1300, 0.6), sr, 'lowpass', 6500, 0.6);
  let g = 1;
  for (let i = 0; i < d.length; i++) { if (!(i % 60)) g = 0.35 + 1.3 * r(); d[i] *= g; }
  shape(d, sr, (t) => Math.sin(Math.PI * Math.min(1, t / 0.62)) ** 1.6);
  grit(d, sr, r, 0.1, 0.45, 40, 0.2, 1500, 5200, 0.004, 0.01);
  return punch(ends(d, sr, 0.01, 0.08), sr, 0.12);
}));
/** ひと掃き。when = いちばん速く動く時刻。 */
export const playHoki = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(hoki, seed), when - 0.3, { gain: 0.4 * gain * pick(dice(seed + 3), 0.8, 1.05), rate: pick(dice(seed + 5), 0.95, 1.06) });
/** 太い綱と梁のきしみ（撞木を引く・縄で引く）。 */
const nawa = [0, 1, 2].map((n) => wave(`nawa-${n}`, 1.15, 0.5, 1046 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  creak(d, sr, r, 0.02, pick(r, 0.75, 1), line([[0, 22], [0.35, 46], [0.95, 26]]), KISHIMI.map(([f, ...m]) => [f * p, ...m]), 0.6, 0.55);
  scuff(d, sr, r, 0.05, 0.8, 0.06, 500, 2400, 0.9);
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.13);
}));
export const playNawa = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(nawa, seed), when, { gain: 0.42 * gain * pick(dice(seed + 3), 0.85, 1.05), rate: pick(dice(seed + 5), 0.94, 1.08) });

// ---------------------------------------------------------------- 獅子

/** 獅子頭の歯を打つ音。漆を塗った厚い木の口が、からりと閉じる。 */
const ha = [0, 1, 2, 3].map((n) => wave(`shishi-ha-${n}`, 0.42, 1, 1050 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.05), clap = (at, k) => ring(d, sr, at, [[262 * p, 0.55, 0.06], [575 * p, 0.9, 0.058], [1110 * p, 1, 0.048], [1790 * p, 0.7, 0.034], [2720 * p, 0.45, 0.022], [4150 * p, 0.24, 0.012]], k, 0.00024);
  clap(0.001, 1);
  clap(pick(r, 0.021, 0.034), 0.24); // 跳ね返り
  echo(d, sr, STREET.slice(0, 4));
  return punch(ends(d, sr, 0.0003, 0.06), sr, 0.22);
}));
export const playHa = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(ha, seed), when, { gain: 0.78 * gain * pick(dice(seed + 3), 0.85, 1.05), rate: pick(dice(seed + 5), 0.95, 1.06) });
/** 獅子の幕（長い布）が、はためく。 */
const maku = wave('shishi-maku', 7 + 0.6, 0.5, 1056, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'bandpass', 520, 0.45), sr, 'lowpass', 2300, 0.6);
  yield;
  const flap = drift(r, 7.5), slow = drift(r, 1.3);
  sway(d, sr, (t) => 0.1 + 2 * smooth(0.45, 1, flap(t)) ** 1.5 * (0.4 + slow(t)));
  for (let t = 0.1; t < 7.4; t += pick(r, 0.2, 0.6)) scuff(d, sr, r, t, pick(r, 0.05, 0.11), 1.6 * r() ** 1.5, 240, 1700, 0.3); // ばさっ
  return even(seam(d, sr, 0.6), 0.11);
});
/** 幕。set({ level })。 */
export const makeMaku = (ctx, { seed = 1, level = 0.5, at = null } = {}) => layers(ctx, [{ w: maku, gain: (p) => 0.8 * p.level, rate: (p) => 0.85 + 0.35 * p.level }], { level }, { seed, soft: 0.12, open: 0.4, at });
/** 土を掻く足。 */
const kaku = [0, 1, 2].map((n) => wave(`shishi-kaku-${n}`, 0.6, 0.5, 1058 + n, (d, sr, r) => {
  scuff(d, sr, r, 0.002, pick(r, 0.26, 0.34), 1, 260, 2500, 0.85);
  thud(d, sr, 0.002, 0.3, 92, 0.07, 0.007);
  grit(d, sr, r, 0.03, 0.4, 90, 0.26, 1000, 4600, 0.004, 0.011);
  return punch(ends(d, sr, 0.002, 0.08), sr, 0.19);
}));
export const playKaku = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(kaku, seed), when, { gain: 0.6 * gain * pick(dice(seed + 3), 0.88, 1.05), rate: pick(dice(seed + 5), 0.94, 1.06) });

/** 後ろの人たちが、玉突きになって、どどどっと詰まる。 */
const jumble = (d, sr, r, at, k) => { for (let i = 0, t = at; i < 6; i++, t += pick(r, 0.045, 0.11)) { thud(d, sr, t, k * 0.8 * 0.84 ** i, pick(r, 78, 104), 0.08, 0.007); scuff(d, sr, r, t, 0.09, k * 0.22 * 0.86 ** i, 300, 1700, 0.5); } };
/** 当たる音。kabe = 板壁・塀（板ががたつく）／ dote = 土手（こもって、土がざあっと落ちる）／ hashira = 鳥居の柱（太い木が、ごうんと鳴る）。 */
const ATARU = {
  kabe(d, sr, r) {
    ring(d, sr, 0.002, [[61, 0.8, 0.34], [97, 0.85, 0.3], [150, 0.9, 0.27], [241, 0.9, 0.22], [392, 0.85, 0.16], [655, 0.65, 0.11], [1120, 0.4, 0.07], [1950, 0.2, 0.035]], 1.05, 0.0014);
    scuff(d, sr, r, 0.002, 0.13, 1.5, 260, 3000, 0.4); // 板をたたく、ばんという音
    for (let i = 0; i < 52; i++) { const t = 0.025 + 0.95 * r() ** 1.5, f = pickLog(r, 240, 1300); ring(d, sr, t, [[f, 1, 0.06], [f * 2.3, 0.6, 0.032]], 1.25 * Math.exp(-2.9 * t) * pick(r, 0.3, 1), 0.0003); } // 板のがたつき
    jumble(d, sr, r, 0.09, 0.9);
    grit(d, sr, r, 0.1, 1, 110, 0.2, 900, 4200, 0.004, 0.012);
  },
  dote(d, sr, r) {
    ring(d, sr, 0.002, [[52, 0.9, 0.28], [86, 1, 0.25], [139, 0.9, 0.2], [226, 0.65, 0.14], [370, 0.4, 0.09], [610, 0.2, 0.05]], 1.2, 0.0042);
    scuff(d, sr, r, 0.004, 0.24, 1.2, 220, 1700, 0.5);
    jumble(d, sr, r, 0.1, 0.9);
    const b = white(new Float32Array(Math.round(1.35 * sr)), r), lump = drift(r, 21); // ずざざ、と土が落ちる
    sweep(b, sr, 'bandpass', (t) => 950 - 330 * t, 0.6);
    shape(b, sr, (t) => smooth(0.05, 0.24, t) * Math.exp(-2.3 * t) * (0.3 + 1.2 * lump(t)));
    add(d, b, sr, 0.03, 1.6);
    grit(d, sr, r, 0.12, 1.25, 230, 0.34, 700, 3600, 0.004, 0.013);
  },
  hashira(d, sr, r) {
    ring(d, sr, 0.002, [[112, 0.45, 0.5], [196, 1.1, 0.6], [318, 1, 0.48], [533, 0.8, 0.32], [872, 0.58, 0.2], [1430, 0.36, 0.11], [2300, 0.18, 0.06]], 1.05, 0.0008);
    thud(d, sr, 0.002, 0.6, 64, 0.2, 0.005);
    scuff(d, sr, r, 0.002, 0.05, 0.8, 500, 3200, 0.3);
    for (let i = 0; i < 11; i++) ring(d, sr, 0.09 + 0.075 * i * pick(r, 0.9, 1.1), [[pick(r, 330, 470), 1, 0.06], [pick(r, 700, 980), 0.6, 0.035]], 0.6 * Math.exp(-0.26 * i), 0.0005); // 上の貫が、かたかたと揺れる
    jumble(d, sr, r, 0.1, 0.8);
    grit(d, sr, r, 0.12, 0.9, 60, 0.16, 900, 4200, 0.004, 0.012);
  },
};
const ataru = Object.fromEntries(Object.entries(ATARU).map(([kind, make], n) => [kind, [0, 1].map((i) => wave(`ataru-${kind}-${i}`, 1.7, 0.5, 1064 + 2 * n + i, (d, sr, r) => { make(d, sr, r); echo(d, sr, STREET); return punch(ends(d, sr, 0.0008, 0.2), sr, 0.3); }))]));
/** 激突。kind = kabe・dote・hashira。power = 強さ（0〜1）。 */
export const playAtaru = (ctx, out, when, { gain = 1, seed = 1, kind = 'kabe', power = 1 } = {}) => shot(ctx, out, choose(ataru[kind], seed), when, { gain: 1.05 * gain * (0.55 + 0.45 * power), rate: 1.08 - 0.1 * power });
/** 1 人が、へたりこむ。 */
const taoru = [0, 1, 2].map((n) => wave(`taoru-${n}`, 0.6, 0.5, 1072 + n, (d, sr, r) => {
  thud(d, sr, 0.002, 1, pick(r, 70, 88), 0.11, 0.009);
  scuff(d, sr, r, 0.004, 0.24, 0.5, 200, 1300, 0.4);
  thud(d, sr, pick(r, 0.1, 0.16), 0.35, 96, 0.07, 0.008);
  grit(d, sr, r, 0.02, 0.2, 24, 0.09, 1000, 3800, 0.004, 0.01);
  return punch(ends(d, sr, 0.001, 0.08), sr, 0.2);
}));
export const playTaoru = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(taoru, seed), when, { gain: 0.6 * gain * pick(dice(seed + 3), 0.85, 1.05), rate: pick(dice(seed + 5), 0.92, 1.08) });

/** 前もって作っておく波形。 */
export const MATSURI = {
  hayashi: { shime: hayashi, don: hayashiDon }, taiko, doro, doko, fue: shinobue, yoro, momu, sashiage, sueru, yatai: [yataiWa], ashi, fumu, habataki, hoki, nawa, ha, maku: [maku], kaku, ataru, taoru,
};
