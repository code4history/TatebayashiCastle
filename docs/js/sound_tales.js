// 伝説の景の音の部品（祭のほか）: 火・水・地鳴り・刀・葦・舟・琴・竜・木魚・筆・紙・甕・石・湯・光の響き。
// 人の声は、作らない（念仏・驚く声も）。咳は、素材を sound_koe.js が鳴らす。どれも演出で、館林で録った音ではない。高さや長さの目安は docs/sound.md。
import { TAU, add, dice, drift, echo, ends, even, filter, layers, lerp, line, pick, pickLog, punch, ring, seam, shape, shot, smooth, sway, sweep, tone, tones, wave, white } from './sound_kit.js';
import { bubble } from './sound_air.js';
import { STREET, choose, creak, grit, scuff, thud } from './sound_work.js';
import { KISHIMI } from './sound_matsuri.js';

const noise = (sec, sr, r) => white(new Float32Array(Math.max(8, Math.round(sec * sr))), r);
/** 何通りか作っておいて、種で選んで鳴らす、1 度の音。gain = 大きさ・slack = 高さのむら。 */
const once = (list, gain, slack = 0.04) => (ctx, out, when, { gain: k = 1, seed = 1, dur = null } = {}) => shot(ctx, out, choose(list, seed), when, { gain: gain * k * pick(dice(seed + 3), 0.86, 1.05), rate: pick(dice(seed + 5), 1 - slack, 1 + slack), dur, tail: 0.08 });
const some = (n, key, sec, fine, seed, draw) => Array.from({ length: n }, (_, i) => wave(`${key}-${i}`, sec, fine, seed + i, draw));
/** 途切れずに続く音 1 つ。set({ level, pace }): 大きさと、速さ（1 = ふつう）。 */
const steady = (w, gain = 1, { soft = 0.2, open = 0.5, bend = 0.25 } = {}) => (ctx, { seed = 1, level = 0.5, pace = 1, at = null } = {}) => layers(ctx, [{ w, gain: (p) => gain * p.level, rate: (p) => 1 + bend * (p.pace - 1) }], { level, pace }, { seed, soft, open, at });

// ---------------------------------------------------------------- 火

/** 木がはぜる音 1 つ。 */
function haze(d, sr, r, at, k) {
  const f = pickLog(r, 900, 5200), s = r() < 0.5 ? -1 : 1;
  ring(d, sr, at, [[f, 1, pick(r, 0.004, 0.014)], [f * 1.7, 0.6, 0.005], [f * 0.42, 0.6, 0.012]], s * k, 0.00004);
  if (k > 0.3) for (let i = 0; i < 4; i++) ring(d, sr, at + 0.003 + 0.022 * r(), [[pickLog(r, 1200, 4600), 1, 0.005]], 0.5 * k * r(), 0.00004);
}
/** 燃える火: 低い「ごう」と、炎のゆらぎ、ぱちぱちとはぜる音。 */
const honoWave = wave('hono', 8 + 0.8, 0.5, 1101, function* (d, sr, r) {
  white(d, r);
  const lick = d.slice(), puff = drift(r, 5.5), slow = drift(r, 1.1), flick = drift(r, 12);
  filter(filter(d, sr, 'lowpass', 260, 0.6), sr, 'highpass', 45);
  sway(d, sr, (t) => 0.4 + 0.95 * puff(t) ** 1.4 * (0.5 + slow(t)));
  yield;
  filter(filter(lick, sr, 'bandpass', 850, 0.4), sr, 'lowpass', 4200);
  sway(lick, sr, (t) => 0.05 + 0.3 * flick(t) ** 2 * (0.5 + slow(t)));
  add(d, lick, sr);
  yield;
  for (let t = 0.02; t < 8.7; t += -Math.log(1 - r()) / 12) haze(d, sr, r, t, 1.5 * r() ** 3);
  return even(seam(d, sr, 0.8), 0.15);
});
/** 火。set({ level }): 火の勢い（0〜1）。小さい火は高く軽く、大きい火は低くうなる。 */
export const makeHono = (ctx, { seed = 1, level = 0.5, at = null } = {}) => layers(ctx, [{ w: honoWave, gain: (p) => p.level, rate: (p) => 1.12 - 0.22 * p.level }], { level }, { seed, soft: 0.3, open: 0.7, at });
/** 火を吐く: ごおっと、ふくらんで、消える。 */
const fukihi = some(2, 'fukihi', 2, 0.5, 1103, (d, sr, r) => {
  const flap = drift(r, 13), env = line([[0, 0], [0.42, 0.85], [0.6, 1], [1.1, 0.55], [2, 0]], true), low = noise(2, sr, r);
  white(d, r);
  sweep(d, sr, 'lowpass', (t) => 260 + 1500 * smooth(0, 0.5, t) * (1 - 0.7 * smooth(0.7, 1.8, t)), 0.7);
  filter(filter(low, sr, 'lowpass', 170, 0.7), sr, 'highpass', 40);
  add(d, low, sr, 0, 1.6);
  shape(d, sr, (t) => env(t) * (0.45 + 0.9 * flap(t)));
  for (let t = 0.3; t < 1.7; t += -Math.log(1 - r()) / 16) haze(d, sr, r, t, 0.9 * r() ** 2.4);
  return punch(ends(d, sr, 0.02, 0.2), sr, 0.2);
});
export const playFukihi = once(fukihi, 0.9);
/** 家が焼け落ちる: めきめきと折れて、材が続けて落ちる。 */
const kuzure = some(1, 'kuzure', 3.4, 0.5, 1106, function* (d, sr, r) {
  for (let i = 0; i < 5; i++) creak(d, sr, r, 0.02 + 0.13 * i, pick(r, 0.08, 0.2), line([[0, 50], [0.1, 110]]), KISHIMI.map(([f, ...m]) => [f * pick(r, 0.8, 1.1), ...m]), 0.55, 0.6);
  yield;
  for (let i = 0; i < 26; i++) {
    const at = 0.62 + 1.9 * r() ** 1.9, k = pick(r, 0.35, 1) * Math.exp(-0.9 * (at - 0.62)), f = pickLog(r, 150, 420);
    thud(d, sr, at, 0.8 * k, pick(r, 54, 88), 0.16, 0.005);
    ring(d, sr, at, [[f, 1, 0.09], [f * 1.7, 0.8, 0.07], [f * 2.9, 0.5, 0.045], [f * 4.7, 0.3, 0.025]], 0.8 * k, 0.0006);
    scuff(d, sr, r, at, 0.12, 0.5 * k, 300, 2600, 0.7);
    if (i % 6 === 5) yield;
  }
  const dust = noise(2.6, sr, r), lump = drift(r, 14);
  filter(filter(dust, sr, 'bandpass', 700, 0.4), sr, 'lowpass', 2600);
  shape(dust, sr, (t) => smooth(0, 0.3, t) * Math.exp(-1.5 * t) * (0.3 + 1.1 * lump(t)));
  add(d, dust, sr, 0.66, 1);
  for (let t = 0.7; t < 3; t += -Math.log(1 - r()) / 14) haze(d, sr, r, t, 0.8 * r() ** 2);
  return punch(ends(d, sr, 0.003, 0.3), sr, 0.26);
});
export const playKuzure = once(kuzure, 1);
/** 水が火に掛かって、じゅうっと蒸発する。 */
const jyuu = some(2, 'jyuu', 2.4, 0.5, 1108, (d, sr, r) => {
  const spit = drift(r, 26);
  white(d, r);
  sweep(d, sr, 'bandpass', (t) => 4600 - 1500 * Math.min(1, t / 1.6), 0.55);
  shape(d, sr, (t) => smooth(0, 0.05, t) * Math.exp(-1.7 * t) * (0.45 + 0.9 * spit(t)));
  for (let i = 0; i < 60; i++) ring(d, sr, 1.6 * r() ** 1.6, [[pickLog(r, 1800, 6000), 1, 0.006]], 0.35 * r() ** 2, 0.0001);
  return punch(ends(d, sr, 0.004, 0.4), sr, 0.15);
});
export const playJyuu = once(jyuu, 0.7);
/** 手桶の水を、ばしゃっと掛ける。 */
const kakeru = some(2, 'oke-kakeru', 1.4, 0.5, 1110, (d, sr, r) => {
  const b = noise(0.7, sr, r);
  sweep(b, sr, 'bandpass', (t) => 1100 + 2600 * Math.exp(-t * 6), 0.5);
  shape(b, sr, (t) => Math.min(1, t / 0.03) * Math.exp(-t * 7));
  add(d, b, sr, 0.004, 1);
  thud(d, sr, 0.01, 0.3, 120, 0.06, 0.006);
  for (let i = 0; i < 90; i++) { const t = 0.05 + 1.1 * r() ** 1.7; ring(d, sr, t, [[pickLog(r, 900, 4600), 1, 0.006]], 0.3 * r() ** 2, 0.0002); if (r() < 0.4) bubble(d, sr, t, pickLog(r, 0.001, 0.004), 0.2 * r(), 0.1); }
  return punch(ends(d, sr, 0.004, 0.2), sr, 0.2);
});
export const playKakeru = once(kakeru, 0.75);
/** 空の桶が落ちて、転がる。 */
const okeochi = some(2, 'oke-ochiru', 1, 0.5, 1112, (d, sr, r) => {
  for (let i = 0, t = 0.002, k = 1; i < 6; i++, t += pick(r, 0.1, 0.17) * 0.86 ** i, k *= 0.6) { const p = pick(r, 0.9, 1.12); ring(d, sr, t, [[286 * p, 1, 0.09], [512 * p, 0.9, 0.075], [833 * p, 0.7, 0.05], [1390 * p, 0.45, 0.03], [2300 * p, 0.22, 0.016]], k, 0.0005); }
  thud(d, sr, 0.002, 0.4, 96, 0.07, 0.006);
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0006, 0.1), sr, 0.2);
});
export const playOkeochi = once(okeochi, 0.6);
/** 長い梯子や棒を、地面に据える・木にもたせる。 */
const kigoto = some(3, 'ki-goto', 0.7, 0.5, 1114, (d, sr, r) => {
  const p = pick(r, 0.92, 1.1);
  for (const [at, k] of [[0.002, 1], [pick(r, 0.07, 0.13), 0.4], [pick(r, 0.2, 0.27), 0.2]]) ring(d, sr, at, [[132 * p, 1, 0.12], [237 * p, 0.9, 0.1], [398 * p, 0.7, 0.075], [690 * p, 0.45, 0.05], [1240 * p, 0.25, 0.026]], k, 0.0012);
  scuff(d, sr, r, 0.004, 0.08, 0.25, 350, 2300);
  return punch(ends(d, sr, 0.0008, 0.08), sr, 0.21);
});
export const playKigoto = once(kigoto, 0.7, 0.07);

// ---------------------------------------------------------------- 地鳴りと、噴き上がる水

/** 地鳴り。低いうなりが、ふぞろいに震える。小さなスピーカーでも聞こえるよう、100〜230 Hz の震えも入れる。 */
const jinariWave = wave('jinari', 7 + 0.8, 0.25, 1121, function* (d, sr, r) {
  white(d, r);
  const mid = d.slice(), shake = drift(r, 9), slow = drift(r, 0.8);
  filter(filter(d, sr, 'lowpass', 78, 0.7), sr, 'highpass', 26);
  yield;
  filter(filter(mid, sr, 'bandpass', 150, 0.9), sr, 'lowpass', 230, 0.8);
  sway(mid, sr, (t) => 0.15 + 1.5 * shake(t) ** 2);
  add(d, mid, sr, 0, 1);
  sway(d, sr, (t) => 0.6 + 0.7 * slow(t));
  return even(seam(d, sr, 0.8), 0.17);
});
export const makeJinari = steady(jinariWave, 1, { soft: 0.4, open: 0.8 });
/** 桶や滑車が、がたがたと震える。 */
const gataWave = wave('gatagata', 3 + 0.3, 0.5, 1123, (d, sr, r) => {
  for (let t = 0.01; t < 3.25; t += pick(r, 0.04, 0.1)) { const f = pickLog(r, 330, 760); ring(d, sr, t, [[f, 1, 0.045], [f * 1.8, 0.7, 0.03], [f * 3.2, 0.4, 0.016]], pick(r, 0.25, 1), 0.0005); }
  return even(seam(d, sr, 0.3), 0.1);
});
export const makeGata = steady(gataWave, 1, { soft: 0.12, open: 0.3 });
/** 滑車: 縄を引くたびに、木の軸が、ぎぎっとこすれて、ことりと当たる。 */
const kassha = some(2, 'kassha', 0.62, 0.5, 1125, (d, sr, r) => {
  const p = pick(r, 0.92, 1.1);
  creak(d, sr, r, 0.01, 0.34, line([[0, 58], [0.12, 96], [0.34, 70]]), [[1180 * p, 1, 0.012], [2140 * p, 0.8, 0.008], [3580 * p, 0.45, 0.005], [640 * p, 0.35, 0.014]], 0.55, 0.45);
  scuff(d, sr, r, 0.02, 0.42, 0.35, 900, 3600, 0.8);
  ring(d, sr, pick(r, 0.36, 0.4), [[430 * p, 1, 0.045], [980 * p, 0.7, 0.028], [1890 * p, 0.4, 0.015]], 0.75, 0.0005);
  return punch(ends(d, sr, 0.004, 0.06), sr, 0.12);
});
export const playKassha = once(kassha, 0.4, 0.06);
/** 噴き上がる水: 太い水の柱と、落ちてくる水。 */
const fusuiWave = wave('fusui', 7 + 0.8, 0.5, 1127, function* (d, sr, r) {
  white(d, r);
  const low = d.slice(), beat = drift(r, 7), slow = drift(r, 1.2);
  filter(filter(d, sr, 'highpass', 380, 0.5), sr, 'lowpass', 5200, 0.5);
  sway(d, sr, (t) => 0.7 + 0.5 * beat(t));
  yield;
  filter(filter(low, sr, 'lowpass', 330, 0.6), sr, 'highpass', 60);
  sway(low, sr, (t) => 0.4 + 1.2 * slow(t));
  add(d, low, sr, 0, 1.5);
  yield;
  for (let i = 0; i < 700; i++) { const t = 7.7 * r(); if (r() < 0.6) bubble(d, sr, t, pickLog(r, 0.0012, 0.009), 0.9 * r() ** 2, 0.1); else ring(d, sr, t, [[pickLog(r, 700, 3600), 1, 0.007]], 1.2 * r() ** 2, 0.0002); if (i % 200 === 199) yield; } // 地面をたたく、大粒
  return even(seam(d, sr, 0.8), 0.15);
});
export const makeFusui = (ctx, { seed = 1, level = 0.5, at = null } = {}) => layers(ctx, [{ w: fusuiWave, gain: (p) => p.level, rate: (p) => 0.82 + 0.25 * p.level }], { level }, { seed, soft: 0.35, open: 0.9, at });
/** 鍬を打つ。kind = kawaki（乾いた土）・nure（水を含んだ土）。 */
const kuwa = {
  kawaki: some(4, 'kuwa-kawaki', 0.6, 0.5, 1131, (d, sr, r) => {
    thud(d, sr, 0.002, 1, pick(r, 92, 122), 0.09, 0.0045);
    ring(d, sr, 0.002, [[pick(r, 1500, 1900), 0.16, 0.05], [pick(r, 2700, 3300), 0.1, 0.03]], 1, 0.0002); // 刃の鉄
    scuff(d, sr, r, 0.003, 0.08, 0.7, 350, 2600);
    scuff(d, sr, r, pick(r, 0.2, 0.26), 0.18, 0.35, 400, 2400, 0.9); // 土を引く
    grit(d, sr, r, 0.05, 0.45, 60, 0.22, 900, 4200, 0.004, 0.012);
    return punch(ends(d, sr, 0.0008, 0.08), sr, 0.22);
  }),
  nure: some(4, 'kuwa-nure', 0.7, 0.5, 1136, (d, sr, r) => {
    thud(d, sr, 0.002, 1, pick(r, 82, 108), 0.09, 0.006);
    scuff(d, sr, r, 0.003, 0.1, 0.9, 500, 3400, 0.5);
    for (let i = 0; i < 16; i++) bubble(d, sr, 0.02 + 0.4 * r() ** 1.5, pickLog(r, 0.002, 0.009), 0.5 * r(), 0.1);
    scuff(d, sr, r, pick(r, 0.2, 0.26), 0.2, 0.45, 400, 2000, 0.9);
    return punch(ends(d, sr, 0.0008, 0.08), sr, 0.22);
  }),
};
export const playKuwa = (ctx, out, when, { gain = 1, seed = 1, kind = 'kawaki' } = {}) => shot(ctx, out, choose(kuwa[kind], seed), when, { gain: 0.75 * gain * pick(dice(seed + 3), 0.85, 1.05), rate: pick(dice(seed + 5), 0.95, 1.06) });

// ---------------------------------------------------------------- 光と、神仏の現れ

/** 光の響き: 小さな澄んだ鈴が、ぽつぽつと、まばらに鳴り重なる。下に、うすい高い音を敷く（敷く音だけを長く鳴らすと、機械の音に聞こえる）。 */
const HIKARI = [[880, 0.8], [1318.5, 1], [1760, 0.62], [2637, 0.34]], TSUBU = [1318.5, 1480, 1760, 1975.5, 2637, 2960, 3520];
const hikariWave = wave('hikari', 11 + 1, 0.5, 1141, function* (d, sr, r) {
  for (const [f, k] of HIKARI) {
    const swell = drift(r, 0.32), off = pick(r, 0.35, 0.8);
    for (const s of [-0.5, 0.5]) { yield* tones(d, sr, 0, 12, () => f + s * off, (t) => 0.02 * k * (0.12 + swell(t) ** 1.6), [1]); yield; }
  }
  for (let t = 0.05, n = 0; t < 11.6; t += pick(r, 0.2, 0.75), n++) {
    const f = TSUBU[Math.floor(TSUBU.length * r())] * pick(r, 0.998, 1.002), k = pick(r, 0.3, 1) * (1318 / f) ** 0.35;
    ring(d, sr, t, [[f, 1, 1.5 * (1760 / f) ** 0.3], [f * 2.71, 0.22, 0.6], [f * 4.98, 0.05, 0.25]], k, 0.0003);
    if (n % 4 === 3) yield;
  }
  return even(seam(d, sr, 1), 0.12);
});
/** 光。set({ level, pace }): pace を上げると、少し高くなる。 */
export const makeHikari = steady(hikariWave, 1, { soft: 0.5, open: 1.2, bend: 1 });
/** 澄んだ鈴（りん）を、そっと 1 つ。長く残る。 */
const rin = some(2, 'rin', 6, 0.5, 1143, (d, sr, r) => {
  const f = 1046.5 * pick(r, 0.998, 1.002);
  ring(d, sr, 0.004, [[f, 1, 6.4, 1.1, 0.5], [f * 2.71, 0.4, 3, 1.7, 0.4], [f * 4.98, 0.16, 1.3, 0, 0]], 1, 0.00022);
  shape(d, sr, (t) => smooth(0, 0.012, t));
  return punch(ends(d, sr, 0.004, 0.8), sr, 0.16);
});
/** step = 高さを上げる半音の数（いくつか続けて鳴らすとき）。 */
export const playRin = (ctx, out, when, { gain = 1, seed = 1, step = 0 } = {}) => shot(ctx, out, choose(rin, seed), when, { gain: 0.6 * gain * pick(dice(seed + 3), 0.9, 1.03), rate: 2 ** (step / 12) });
/** 重い絹の衣ずれ。 */
const kinu = some(3, 'kinu', 1.1, 0.5, 1146, (d, sr, r) => {
  const fold = drift(r, 17);
  white(d, r);
  filter(filter(d, sr, 'highpass', 1500, 0.6), sr, 'lowpass', 6200, 0.6);
  shape(d, sr, (t) => Math.sin(Math.PI * Math.min(1, t / 1)) ** 1.3 * (0.15 + 1.3 * fold(t) ** 2));
  return punch(ends(d, sr, 0.02, 0.15), sr, 0.09);
});
export const playKinu = once(kinu, 0.4, 0.08);

// ---------------------------------------------------------------- 水に入る・刀・葦

/** 体が水に飛び込む。どっと割れ、泡がぼこりと閉じ、しぶきが降る。 */
const zabun = some(3, 'zabun', 2.4, 0.5, 1151, (d, sr, r) => {
  const b = noise(1.1, sr, r), low = noise(0.5, sr, r);
  thud(d, sr, 0.003, 0.9, pick(r, 82, 104), 0.1, 0.005);
  sweep(b, sr, 'bandpass', (t) => 800 + 2700 * Math.exp(-t * 4.5), 0.5);
  shape(b, sr, (t) => Math.min(1, t / 0.014) * (0.25 + 0.75 * Math.exp(-t * 9)) * Math.exp(-t * 2.6));
  add(d, b, sr, 0.003, 1);
  filter(low, sr, 'bandpass', 300, 0.6);
  shape(low, sr, (t) => Math.min(1, t / 0.02) * Math.exp(-t * 11));
  add(d, low, sr, 0.004, 1.2);
  for (let i = 0; i < 9; i++) bubble(d, sr, pick(r, 0.1, 0.5), pickLog(r, 0.009, 0.026), pick(r, 0.3, 0.9), 0.1); // ぼこっ
  for (let i = 0; i < 170; i++) { const t = 0.18 + 1.8 * r() ** 1.5; if (r() < 0.6) bubble(d, sr, t, pickLog(r, 0.0012, 0.0055), 0.36 * r() ** 1.5, 0.1); else ring(d, sr, t, [[pickLog(r, 900, 4200), 1, 0.006]], 0.3 * r() ** 2, 0.0002); }
  return punch(ends(d, sr, 0.002, 0.4), sr, 0.24);
});
export const playZabun = once(zabun, 0.95, 0.07);
/** 水の中を、1 歩進む。 */
const mizuashi = some(4, 'mizu-ashi', 0.85, 0.5, 1156, (d, sr, r) => {
  const b = noise(0.6, sr, r), wash = drift(r, 13);
  sweep(b, sr, 'bandpass', (t) => 420 + 900 * Math.sin(Math.PI * Math.min(1, t / 0.5)), 0.6);
  shape(b, sr, (t) => smooth(0, 0.05, t) * (1 - smooth(0.2, 0.58, t)) * (0.4 + 0.9 * wash(t)));
  add(d, b, sr, 0.002, 1);
  for (let i = 0; i < 22; i++) bubble(d, sr, 0.02 + 0.65 * r() ** 1.3, pickLog(r, 0.0015, 0.008), 0.55 * r() ** 1.4, 0.1);
  return punch(ends(d, sr, 0.004, 0.1), sr, 0.17);
});
export const playMizuashi = once(mizuashi, 0.6, 0.08);
/** 刀の胴と刃の鳴り: [高さ Hz, 強さ, t60 秒]。細い鋼の棒なので、高さは倍音にそろわず、低い所から高い所まで、ぎっしり並ぶ（本物の打ち合いの録音と同じ並び方）。 */
const HAGANE = [[318, 1, 0.34], [505, 1.1, 0.42], [742, 1, 0.5], [1065, 0.9, 0.55], [1430, 0.75, 0.55], [1810, 0.62, 0.6], [2290, 0.6, 0.66], [2760, 0.62, 0.7], [3240, 0.46, 0.6], [3870, 0.42, 0.52], [4610, 0.34, 0.44], [5470, 0.26, 0.36], [6480, 0.2, 0.28], [7900, 0.13, 0.2]];
/**
 * 剣戟: 刀と刀が、体ごとぶつかる。本物の刀の当たりは、力の 8 割が 2.5 kHz より上で、そのままでは軽い。時代劇の「撃」の重さは、4 つを重ねて出す:
 * 体の重みの低い衝撃・鋼がめり込む「ガッ」・2 本の刀の鳴り（わずかにずれて、うなる）・噛み合った刃が擦れる「ギリッ」。
 */
const katana = some(5, 'katana', 1.1, 1, 1161, (d, sr, r, n) => {
  const p = pick(r, 0.92, 1.05), lock = r() < 0.6;
  // 体の重み: 低く落ちる衝撃と、その上の、小さなスピーカーでも聞こえる「どっ」
  for (const [base, fall, tau, long, k] of [[58, 165, 0.032, 0.1, 0.85], [138, 330, 0.02, 0.06, 0.8]]) {
    let ph = 0;
    for (let i = 0, m = Math.min(d.length, Math.round(0.6 * sr)); i < m; i++) { const t = i / sr; ph += ((base + fall * Math.exp(-t / tau)) * p) / sr; d[i] += k * Math.sin(TAU * ph) * Math.min(1, t / 0.0012) * Math.exp(-t / long); }
  }
  const body = noise(0.4, sr, r);
  filter(filter(body, sr, 'lowpass', 420, 0.8), sr, 'highpass', 60);
  shape(body, sr, (t) => Math.min(1, t / 0.0015) * Math.exp(-t / 0.055));
  add(d, body, sr, 0, 1.9);
  // 鋼がめり込む「ガッ」
  const bite = noise(0.2, sr, r);
  filter(filter(bite, sr, 'bandpass', 1250 * p, 0.45), sr, 'lowpass', 6500);
  shape(bite, sr, (t) => Math.min(1, t / 0.0006) * (Math.exp(-t / 0.011) + 0.22 * Math.exp(-t / 0.05)));
  add(d, bite, sr, 0.0005, 2.4);
  // 2 本の刀の鳴り
  for (const [q, at, k] of [[p, 0.0008, 0.48], [p * pick(r, 1.012, 1.03), 0.0022, 0.4]]) ring(d, sr, at, HAGANE.map(([f, a, t60]) => [f * q * pick(r, 0.985, 1.015), a * pick(r, 0.7, 1.25), t60 * (lock ? 0.85 : 1.25) * pick(r, 0.85, 1.15)]), k, 0.00006);
  // 噛み合った刃が、止まっては滑る
  if (lock) {
    const saw = new Float32Array(Math.round(0.42 * sr)), hiss = noise(0.42, sr, r);
    for (let t = 0.035; t < 0.34; t += pick(r, 0.8, 1.2) / lerp(165, 72, t / 0.34)) ring(saw, sr, t, [[1480 * p, 0.8, 0.018], [2650 * p, 1, 0.02], [4200 * p, 0.7, 0.012], [6100 * p, 0.35, 0.008]], pick(r, 0.4, 1) * smooth(0.02, 0.08, t) * (1 - smooth(0.2, 0.34, t)), 0.00005);
    filter(hiss, sr, 'bandpass', 3600, 0.7);
    shape(hiss, sr, (t) => smooth(0.02, 0.09, t) * (1 - smooth(0.16, 0.38, t)));
    add(saw, hiss, sr, 0, 0.16);
    add(d, saw, sr, 0.01, 0.42);
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(1.25 * d[i]); // 強く詰まった、太い音に
  echo(d, sr, [[0.052, 0.15, 1900], [0.118, 0.1, 1400], [0.21, 0.06, 1000]]);
  return punch(ends(d, sr, 0.0003, 0.12), sr, 0.24);
});
export const playKatana = once(katana, 0.62, 0.05);
/** 具足の、小札と金具がこすれる音。 */
const gusoku = some(3, 'gusoku', 0.4, 0.5, 1166, (d, sr, r) => {
  for (let i = 0; i < 11; i++) { const f = pickLog(r, 900, 3400); ring(d, sr, 0.004 + 0.24 * r(), [[f, 1, 0.02], [f * 1.9, 0.5, 0.011]], pick(r, 0.15, 0.8), 0.0002); }
  scuff(d, sr, r, 0.004, 0.26, 0.3, 700, 3200, 0.9);
  return punch(ends(d, sr, 0.002, 0.05), sr, 0.13);
});
export const playGusoku = once(gusoku, 0.35, 0.07);
/** 沈んだあとの、水の中からの泡。 */
const awaWave = wave('awa', 6 + 0.5, 0.5, 1169, (d, sr, r) => {
  for (let t = 0.1; t < 6.3; t += pick(r, 0.22, 0.95)) for (let i = 0, n = 1 + Math.floor(4 * r()), at = t; i < n; i++, at += pick(r, 0.04, 0.11)) bubble(d, sr, at, pickLog(r, 0.0045, 0.015), pick(r, 0.3, 1), 0.1);
  const hush = filter(filter(noise(6.5, sr, r), sr, 'bandpass', 420, 0.6), sr, 'lowpass', 1400), slow = drift(r, 0.9);
  sway(hush, sr, (t) => 0.02 + 0.08 * slow(t));
  add(d, hush, sr);
  return even(seam(d, sr, 0.5), 0.08);
});
export const makeAwa = steady(awaWave);
/** 葦の、さらさら。細い葉どうしが触れ、茎が鳴る。 */
const saraWave = wave('sarasara', 9 + 0.9, 0.5, 1171, function* (d, sr, r) {
  white(d, r, 0.5);
  for (let i = 0, n = Math.round(9.9 * 420); i < n; i++) d[Math.floor(r() * d.length)] += (r() * 2 - 1) * 9 * r() ** 3;
  yield;
  filter(filter(d, sr, 'highpass', 1500, 0.6), sr, 'lowpass', 6800, 0.6);
  const slow = drift(r, 0.7), flap = drift(r, 5);
  sway(d, sr, (t) => (0.2 + 1.1 * slow(t) ** 1.3) * (0.5 + 0.9 * flap(t)));
  yield;
  for (let i = 0; i < 40; i++) ring(d, sr, 9.8 * r(), [[pickLog(r, 700, 1800), 1, 0.014]], 0.5 * r() ** 2, 0.0004);
  return even(seam(d, sr, 0.9), 0.11);
});
export const makeSara = steady(saraWave, 1, { soft: 0.4, open: 1 });

// ---------------------------------------------------------------- 舟遊び

/** 琴の弦の高さ（平調子の並び。Hz）。 */
export const KOTO = [293.66, 392, 440, 466.16, 587.33, 622.25, 783.99, 880, 932.33];
/** 琴を 1 つはじく: 立ち上がりが鋭く、約 1.8 秒で消える。3 倍音が強い。 */
const koto = KOTO.map((f, n) => wave(`koto-${n}`, 2.2, 0.5, 1181 + n, (d, sr, r) => {
  const at = 0.003, parts = [0.8, 0.74, 1, 0.55, 0.42, 0.3, 0.26, 0.18, 0.14, 0.1, 0.07, 0.05];
  ring(d, sr, at, parts.map((a, i) => [f * (i + 1) * (1 + 0.00012 * (i + 1) ** 2), a, 1.9 / (1 + 0.24 * i) * (440 / f) ** 0.25, 0, 0]), 0.6, 0.00008);
  ring(d, sr, at, [[182, 0.3, 0.06], [361, 0.2, 0.04]], 0.6, 0.0006); // 胴
  scuff(d, sr, r, 0, 0.012, 0.4, 1800, 6500, 0.2); // 爪
  return punch(ends(d, sr, 0.0006, 0.3), sr, 0.15);
}));
/** 琴。n = 弦の番号（0〜8）。slide = 弾いてから、弦を押して上げる（後押し）。 */
export const playKoto = (ctx, out, when, { gain = 1, seed = 1, n = 0 } = {}) => shot(ctx, out, koto[n], when, { gain: 0.55 * gain * pick(dice(seed + 3), 0.85, 1.05) });
/** 小さな太鼓を、そっと打つ。 */
const kodaiko = some(2, 'kodaiko', 0.6, 0.5, 1191, (d, sr, r) => {
  const f = 226 * pick(r, 0.985, 1.015);
  ring(d, sr, 0.002, [[f, 1, 0.26], [f * 1.59, 0.6, 0.18], [f * 2.14, 0.4, 0.13], [f * 2.9, 0.24, 0.08]], 1, 0.0011);
  echo(d, sr, STREET.slice(0, 2));
  return punch(ends(d, sr, 0.0008, 0.08), sr, 0.16);
});
export const playKodaiko = once(kodaiko, 0.45, 0.01);
/** 小さな品が、水に落ちる: ぽちゃん。 */
const pochan = some(4, 'pochan', 0.7, 0.5, 1194, (d, sr, r) => {
  scuff(d, sr, r, 0.002, 0.03, 0.5, 900, 4200, 0.3);
  const at = pick(r, 0.024, 0.05), size = pickLog(r, 0.0042, 0.0072);
  bubble(d, sr, at, size, 1, 0.1);
  bubble(d, sr, at + pick(r, 0.05, 0.1), size * 0.62, 0.42, 0.1);
  for (let i = 0; i < 12; i++) bubble(d, sr, 0.05 + 0.4 * r() ** 1.5, pickLog(r, 0.001, 0.003), 0.2 * r(), 0.1);
  return punch(ends(d, sr, 0.002, 0.1), sr, 0.15);
});
export const playPochan = once(pochan, 0.6, 0.09);
/** 舟: 底に当たって、がくりと止まる・木組みのきしみ。 */
const funazoko = some(1, 'fune-tomaru', 1.6, 0.5, 1198, (d, sr, r) => {
  ring(d, sr, 0.002, [[69, 1, 0.3], [113, 0.95, 0.26], [184, 0.8, 0.19], [301, 0.55, 0.13], [520, 0.3, 0.07]], 1.1, 0.0036);
  creak(d, sr, r, 0.05, 0.5, line([[0, 80], [0.2, 48], [0.5, 26]]), KISHIMI, 0.6, 0.55);
  for (let i = 0; i < 9; i++) ring(d, sr, 0.08 + 0.4 * r(), [[pickLog(r, 500, 1700), 1, 0.03]], 0.3 * r(), 0.0004); // 舟の上の物が鳴る
  for (let i = 0; i < 14; i++) bubble(d, sr, 0.05 + r() ** 1.3, pickLog(r, 0.003, 0.011), 0.4 * r(), 0.1);
  return punch(ends(d, sr, 0.001, 0.2), sr, 0.23);
});
export const playFunazoko = once(funazoko, 0.85);
const funegishi = some(3, 'fune-kishimu', 0.9, 0.5, 1200, (d, sr, r) => {
  const p = pick(r, 0.85, 1.15);
  creak(d, sr, r, 0.01, pick(r, 0.45, 0.75), line([[0, 22], [0.3, 44], [0.75, 26]]), KISHIMI.map(([f, ...m]) => [0.86 * f * p, ...m]), 0.6, 0.55);
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.12);
});
export const playFunegishi = once(funegishi, 0.35, 0.08);
/** 棹を差す・抜く。 */
const sao = some(3, 'sao', 0.9, 0.5, 1204, (d, sr, r) => {
  const b = noise(0.5, sr, r);
  sweep(b, sr, 'bandpass', (t) => 600 + 700 * Math.exp(-t * 7), 0.7);
  shape(b, sr, (t) => smooth(0, 0.04, t) * Math.exp(-t * 8));
  add(d, b, sr, 0.002, 0.8);
  for (let i = 0; i < 18; i++) bubble(d, sr, 0.03 + 0.7 * r() ** 1.4, pickLog(r, 0.0016, 0.0065), 0.5 * r(), 0.1);
  return punch(ends(d, sr, 0.003, 0.1), sr, 0.13);
});
export const playSao = once(sao, 0.45, 0.08);
/** 渦: 低く回る水に、泡が巻き込まれる。 */
const uzuWave = wave('uzu', 7 + 0.7, 0.5, 1208, function* (d, sr, r) {
  white(d, r);
  const wob = drift(r, 1.3);
  sweep(d, sr, 'bandpass', (t) => 430 + 190 * Math.sin(TAU * 0.86 * t) + 160 * wob(t), 0.7);
  sway(d, sr, (t) => 0.55 + 0.42 * Math.sin(TAU * 0.86 * t + 0.7));
  yield;
  for (let i = 0; i < 240; i++) { const t = 7.6 * r(); bubble(d, sr, t, pickLog(r, 0.003, 0.017), 0.9 * r() ** 1.6 * (0.6 + 0.4 * Math.sin(TAU * 0.86 * t + 0.7)), 0.1); }
  return even(seam(d, sr, 0.7), 0.13);
});
export const makeUzu = steady(uzuWave, 1, { soft: 0.3, open: 0.6 });
/** 水の底へ、ごぼっと引き込まれる。 */
const gobo = some(2, 'gobo', 1.3, 0.5, 1210, (d, sr, r) => {
  for (let i = 0, t = 0.01; i < 11; i++, t += pick(r, 0.045, 0.1)) bubble(d, sr, t, lerp(0.007, 0.024, i / 10) * pick(r, 0.85, 1.15), 1 - 0.05 * i, 0.1);
  for (let i = 0; i < 26; i++) bubble(d, sr, 0.1 + 0.9 * r(), pickLog(r, 0.002, 0.007), 0.3 * r(), 0.1);
  return punch(ends(d, sr, 0.003, 0.2), sr, 0.19);
});
export const playGobo = once(gobo, 0.75, 0.05);

// ---------------------------------------------------------------- 竜と、井戸の蓋

/** 竜の低い唸り。のどや口の形の響きは使わず、低い地響きを、ふぞろいに震わせる（人の声に聞こえないように）。 */
const ryuWave = wave('ryu', 8 + 0.9, 0.25, 1221, function* (d, sr, r) {
  white(d, r);
  const mid = d.slice(), slow = drift(r, 0.55), roll = drift(r, 19), lump = drift(r, 6.5);
  filter(filter(d, sr, 'lowpass', 92, 0.7), sr, 'highpass', 30);
  yield;
  filter(filter(mid, sr, 'bandpass', 170, 0.8), sr, 'lowpass', 240, 0.8);
  sway(mid, sr, (t) => 0.1 + 1.3 * roll(t) ** 2 * (0.35 + 1.1 * lump(t))); // ごろごろ。脈は、ふぞろい
  add(d, mid, sr, 0, 0.9);
  sway(d, sr, (t) => 0.25 + 1.15 * slow(t) ** 1.2);
  return even(seam(d, sr, 0.9), 0.17);
});
export const makeRyu = steady(ryuWave, 1, { soft: 0.5, open: 1.2 });
/** 竜の息: 大きな風が、ごうっと吹きつける。 */
const ibuki = some(1, 'ryu-ibuki', 3, 0.5, 1223, (d, sr, r) => {
  const env = line([[0, 0], [0.9, 0.9], [1.3, 1], [3, 0]], true), flap = drift(r, 8), low = noise(3, sr, r);
  white(d, r);
  sweep(d, sr, 'bandpass', (t) => 260 + 620 * Math.sin(Math.PI * Math.min(1, t / 2.6)), 0.7);
  filter(filter(low, sr, 'lowpass', 120, 0.7), sr, 'highpass', 32);
  add(d, low, sr, 0, 1.8);
  shape(d, sr, (t) => env(t) * (0.6 + 0.6 * flap(t)));
  return punch(ends(d, sr, 0.03, 0.3), sr, 0.2);
});
export const playIbuki = once(ibuki, 0.85);
/** 数珠が、じゃらりと鳴る。 */
const juzu = some(4, 'juzu', 0.55, 0.5, 1225, (d, sr, r) => {
  for (let i = 0, t = 0.003; i < 15 && t < 0.42; i++, t += pick(r, 0.008, 0.04)) { const f = pickLog(r, 1700, 3700); ring(d, sr, t, [[f, 1, 0.012], [f * 2.3, 0.4, 0.006]], pick(r, 0.25, 1) * Math.exp(-3 * t), 0.00012); }
  return punch(ends(d, sr, 0.001, 0.06), sr, 0.13);
});
export const playJuzu = once(juzu, 0.4, 0.07);
/** 重い木の蓋を、石の縁の上で押す。 */
const futaWave = wave('futa-osu', 4 + 0.4, 0.5, 1229, (d, sr, r) => {
  white(d, r);
  filter(filter(d, sr, 'bandpass', 430, 0.5), sr, 'lowpass', 1900);
  const jolt = drift(r, 21), slow = drift(r, 2);
  let ph = 0;
  shape(d, sr, (t) => { ph += (20 + 12 * slow(t)) / sr; return (0.2 + 1.1 * (1 - (ph % 1)) ** 2) * (0.4 + 0.9 * jolt(t)); });
  for (let t = 0.05; t < 4.3; t += pick(r, 0.09, 0.3)) ring(d, sr, t, [[pick(r, 150, 210), 1, 0.05], [pick(r, 330, 470), 0.7, 0.035]], 0.6 * r(), 0.001);
  return even(seam(d, sr, 0.4), 0.13);
});
export const makeFuta = steady(futaWave, 1, { soft: 0.08, open: 0.12 });
const futa = some(1, 'futa-shimaru', 1.2, 0.5, 1231, (d, sr, r) => {
  ring(d, sr, 0.002, [[71, 1, 0.26], [118, 1, 0.22], [196, 0.85, 0.17], [322, 0.6, 0.11], [560, 0.35, 0.06], [980, 0.16, 0.03]], 1.1, 0.0024);
  scuff(d, sr, r, 0.002, 0.07, 0.4, 300, 2200);
  echo(d, sr, [[0.021, 0.3, 900], [0.044, 0.24, 700], [0.079, 0.17, 560], [0.13, 0.11, 460]]); // 井戸の中へこもる
  return punch(ends(d, sr, 0.0008, 0.15), sr, 0.24);
});
export const playFuta = once(futa, 0.85);

// ---------------------------------------------------------------- 獣の足

/** 亀が這う: 爪が石と土をかき、腹がすれる。 */
const kame = some(4, 'kame-ashi', 0.42, 0.5, 1241, (d, sr, r) => {
  for (let i = 0; i < 4; i++) ring(d, sr, 0.004 + 0.018 * i * pick(r, 0.8, 1.2), [[pickLog(r, 1300, 2700), 1, 0.01], [pickLog(r, 2900, 4800), 0.5, 0.006]], pick(r, 0.3, 0.8), 0.00012);
  thud(d, sr, 0.002, 0.45, pick(r, 150, 190), 0.045, 0.004);
  scuff(d, sr, r, 0.06, 0.24, 0.34, 500, 2600, 0.9);
  return punch(ends(d, sr, 0.0008, 0.05), sr, 0.14);
});
export const playKame = once(kame, 0.5, 0.07);
/** 狐の足: 軽く、柔らかく着く。 */
const kitsune = some(4, 'kitsune-ashi', 0.26, 0.5, 1246, (d, sr, r) => {
  thud(d, sr, 0.002, 0.8, pick(r, 138, 176), 0.04, 0.005);
  scuff(d, sr, r, 0.003, 0.05, 0.34, 500, 2700, 0.5);
  grit(d, sr, r, 0.004, 0.08, 9, 0.12, 1300, 4200, 0.003, 0.008);
  return punch(ends(d, sr, 0.001, 0.04), sr, 0.15);
});
export const playKitsune = once(kitsune, 0.45, 0.08);

// ---------------------------------------------------------------- 寺と、書き物

/** 木魚。中のうつろな木の、ぽく。 */
const mokugyo = some(3, 'mokugyo', 0.45, 0.5, 1251, (d, sr, r) => {
  const f = 392 * pick(r, 0.99, 1.01);
  ring(d, sr, 0.002, [[f, 1, 0.13], [f * 1.06, 0.62, 0.11], [f * 2.45, 0.16, 0.04], [f * 0.5, 0.2, 0.05]], 1, 0.0012);
  echo(d, sr, [[0.024, 0.2, 2200], [0.051, 0.15, 1700], [0.09, 0.1, 1300]]); // 堂の中
  return punch(ends(d, sr, 0.001, 0.08), sr, 0.17);
});
export const playMokugyo = once(mokugyo, 0.6, 0.008);
/** 伏せ鉦。 */
const fusegane = some(1, 'fusegane', 2.6, 0.5, 1255, (d, sr) => {
  ring(d, sr, 0.002, [[835, 1, 2, 2.1, 0.4], [1712, 0.6, 1.3, 3.2, 0.3], [2740, 0.5, 0.8, 0, 0], [4130, 0.26, 0.42, 0, 0]], 1, 0.0002);
  return punch(ends(d, sr, 0.001, 0.4), sr, 0.16);
});
export const playFusegane = once(fusegane, 0.42, 0.002);
/** 木の葉が、つむじ風で舞う。 */
const konoha = some(2, 'konoha', 3, 0.5, 1257, (d, sr, r) => {
  white(d, r, 0.25);
  for (let i = 0; i < 1500; i++) d[Math.floor(r() * d.length)] += (r() * 2 - 1) * 6 * r() ** 2.4;
  filter(filter(d, sr, 'highpass', 900, 0.6), sr, 'lowpass', 5600, 0.6);
  shape(d, sr, (t) => Math.sin(Math.PI * Math.min(1, t / 2.9)) ** 1.2 * (0.55 + 0.45 * Math.sin(TAU * (2.2 * t + 0.4 * t * t))));
  return punch(ends(d, sr, 0.02, 0.2), sr, 0.13);
});
export const playKonoha = once(konoha, 0.55);
/** ぽん、と姿が変わる。小さく、柔らかい。 */
const pon = some(1, 'pon', 0.7, 0.5, 1260, (d, sr, r) => {
  tone(d, sr, 0.002, 0.3, (t) => 248 * (1 + 0.42 * Math.exp(-t / 0.03)), (t) => Math.min(1, t / 0.002) * Math.exp(-t * 17), [1, 0.4, 0.14]);
  const puff = noise(0.5, sr, r);
  filter(puff, sr, 'bandpass', 900, 0.5);
  shape(puff, sr, (t) => smooth(0, 0.03, t) * Math.exp(-t * 9));
  add(d, puff, sr, 0.004, 0.5);
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.001, 0.12), sr, 0.16);
});
export const playPon = once(pon, 0.55);
/** 筆が紙の上を走る（1 字ぶん）。 */
const fude = some(3, 'fude', 1.12, 0.5, 1262, (d, sr, r) => {
  const n = 3 + Math.floor(2 * r());
  white(d, r);
  filter(filter(d, sr, 'highpass', 1600, 0.6), sr, 'lowpass', 5200, 0.6);
  let g = 1;
  for (let i = 0; i < d.length; i++) { if (!(i % 48)) g = 0.4 + 1.2 * r(); d[i] *= g; }
  shape(d, sr, (t) => { const u = (t / 1.06) * n, k = u - Math.floor(u); return u < n ? Math.sin(Math.PI * Math.min(1, k / 0.8)) ** 1.2 * (1 - 0.3 * (Math.floor(u) % 2)) : 0; });
  for (let i = 0; i < n; i++) ring(d, sr, (i * 1.06) / n + 0.01, [[210, 1, 0.03]], 0.12, 0.004); // 筆を置く
  return punch(ends(d, sr, 0.01, 0.06), sr, 0.1);
});
export const playFude = once(fude, 0.34, 0.06);
/** 墨をする。 */
const sumi = some(2, 'sumi', 0.6, 0.5, 1266, (d, sr, r) => {
  scuff(d, sr, r, 0.004, 0.24, 1, 700, 3000, 0.4);
  scuff(d, sr, r, 0.3, 0.24, 0.8, 600, 2600, 0.4);
  return punch(ends(d, sr, 0.004, 0.05), sr, 0.1);
});
export const playSumi = once(sumi, 0.32, 0.07);
/** 紙: kami = 広げる・持ち上げる／ yaburu = 裂く。 */
const kami = {
  sawaru: some(3, 'kami-sawaru', 0.8, 0.5, 1268, (d, sr, r) => {
    for (let i = 0; i < 60; i++) ring(d, sr, 0.01 + 0.62 * r(), [[pickLog(r, 1100, 4600), 1, pick(r, 0.004, 0.012)]], r() ** 2, 0.00012);
    scuff(d, sr, r, 0.01, 0.6, 0.35, 1200, 5200, 0.9);
    return punch(ends(d, sr, 0.004, 0.08), sr, 0.12);
  }),
  yaburu: some(3, 'kami-yaburu', 0.75, 0.5, 1272, (d, sr, r) => {
    const len = 0.6;
    white(d, r);
    filter(filter(d, sr, 'highpass', 900, 0.6), sr, 'lowpass', 8000, 0.6);
    let ph = 0;
    shape(d, sr, (t) => { const u = Math.min(1, t / len); ph += (90 + 170 * u) / sr; return t < len ? (0.25 + 1.3 * (1 - (ph % 1)) ** 3) * smooth(0, 0.02, t) * (0.6 + 0.4 * u) * (1 - smooth(0.92, 1, u)) : 0; }); // 繊維が、順に切れていく
    return punch(ends(d, sr, 0.003, 0.06), sr, 0.17);
  }),
};
export const playKami = (ctx, out, when, { gain = 1, seed = 1, kind = 'sawaru' } = {}) => shot(ctx, out, choose(kami[kind], seed), when, { gain: (kind === 'yaburu' ? 0.55 : 0.4) * gain * pick(dice(seed + 3), 0.86, 1.05), rate: pick(dice(seed + 5), 0.93, 1.08) });

// ---------------------------------------------------------------- 甕・石・梅の実・茶

/** 鍬の先が、土の中の甕に当たる: かちん。 */
const kachin = some(1, 'kachin', 0.9, 1, 1281, (d, sr, r) => {
  ring(d, sr, 0.001, [[2260, 1, 0.22], [3480, 0.8, 0.16], [5240, 0.5, 0.1], [7600, 0.24, 0.05]], 0.9, 0.00005);
  ring(d, sr, 0.001, [[486, 0.6, 0.12], [910, 0.5, 0.09]], 1, 0.0006);
  scuff(d, sr, r, 0.004, 0.07, 0.3, 500, 2600);
  return punch(ends(d, sr, 0.0003, 0.12), sr, 0.2);
});
export const playKachin = once(kachin, 0.7, 0.01);
/** 甕を、地面に置く。中の空いた焼き物が、ごとりと鳴る。 */
const kameoku = some(3, 'kame-oku', 0.8, 0.5, 1283, (d, sr, r) => {
  const p = pick(r, 0.93, 1.08);
  for (const [at, k] of [[0.002, 1], [pick(r, 0.08, 0.12), 0.36]]) ring(d, sr, at, [[203 * p, 1, 0.2], [388 * p, 0.6, 0.12], [905 * p, 0.42, 0.08], [1660 * p, 0.3, 0.05], [2900 * p, 0.16, 0.03]], k, 0.0007);
  scuff(d, sr, r, 0.003, 0.09, 0.35, 350, 2400);
  return punch(ends(d, sr, 0.0008, 0.1), sr, 0.19);
});
export const playKameoku = once(kameoku, 0.6);
/** 小判が、三方の上で触れ合う: ちゃりん。 */
const koban = some(2, 'koban', 0.6, 1, 1285, (d, sr, r) => {
  for (let i = 0, t = 0.002; i < 5; i++, t += pick(r, 0.03, 0.09)) { const p = pick(r, 0.94, 1.08); ring(d, sr, t, [[3150 * p, 1, 0.16], [4870 * p, 0.7, 0.12], [7300 * p, 0.4, 0.07], [10400 * p, 0.2, 0.04]], pick(r, 0.3, 1) * 0.86 ** i, 0.00005); }
  return punch(ends(d, sr, 0.0004, 0.08), sr, 0.12);
});
export const playKoban = once(koban, 0.35, 0.04);
/** 石を据える: 重い石が、台石に当たって落ち着く。 */
const ishi = some(2, 'ishi-oku', 1, 0.5, 1287, (d, sr, r) => {
  for (const [at, k] of [[0.002, 1], [0.09, 0.42], [0.17, 0.2]]) { ring(d, sr, at, [[94, 0.7, 0.12], [610, 0.8, 0.05], [1240, 0.9, 0.04], [2130, 0.6, 0.026], [3500, 0.3, 0.015]], k, 0.00035); thud(d, sr, at, 0.8 * k, 66, 0.13, 0.004); }
  for (let i = 0; i < 40; i++) ring(d, sr, 0.03 + 0.4 * r() ** 1.5, [[pickLog(r, 900, 3400), 1, 0.008]], 0.24 * r() ** 2, 0.0002); // ごりっ
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0006, 0.12), sr, 0.23);
});
export const playIshi = once(ishi, 0.8);
/** 投げる手の、風を切る音。 */
const hyu = some(2, 'hyu', 0.8, 0.5, 1290, (d, sr, r) => {
  white(d, r);
  sweep(d, sr, 'bandpass', line([[0, 500], [0.2, 2300], [0.8, 800]], true), 1.6);
  shape(d, sr, line([[0, 0], [0.16, 1], [0.3, 0.6], [0.78, 0], [0.8, 0]], true));
  return punch(ends(d, sr, 0.01, 0.05), sr, 0.13);
});
export const playHyu = once(hyu, 0.55, 0.06);
/** 小さな実が、土に落ちる: ぽとり。 */
const potori = some(2, 'potori', 0.4, 0.5, 1293, (d, sr, r) => {
  thud(d, sr, 0.002, 1, 172, 0.05, 0.0035);
  scuff(d, sr, r, 0.003, 0.05, 0.3, 500, 2600);
  thud(d, sr, 0.13, 0.3, 196, 0.035, 0.003);
  return punch(ends(d, sr, 0.0008, 0.05), sr, 0.17);
});
export const playPotori = once(potori, 0.6);
/** 釜の湯が沸く: 低い泡と、湯気のしゅうっという音。蓋が、かたかた鳴る。 */
const yuWave = wave('yu', 7 + 0.7, 0.5, 1301, function* (d, sr, r) {
  for (let i = 0; i < 620; i++) { bubble(d, sr, 7.6 * r(), pickLog(r, 0.004, 0.015), 0.6 * r() ** 1.7, 0.1); if (i % 200 === 199) yield; }
  const steam = noise(7.7, sr, r), slow = drift(r, 1.7);
  filter(filter(steam, sr, 'bandpass', 4200, 0.6), sr, 'lowpass', 7000);
  sway(steam, sr, (t) => 0.08 + 0.34 * slow(t));
  add(d, steam, sr);
  yield;
  for (let t = 0.6; t < 7.3; t += pick(r, 0.9, 2.1)) for (let i = 0; i < 5; i++) ring(d, sr, t + 0.052 * i, [[1720, 1, 0.03], [2890, 0.6, 0.02]], 0.34 * pick(r, 0.3, 1), 0.0002);
  return even(seam(d, sr, 0.7), 0.1);
});
export const makeYu = steady(yuWave, 1, { soft: 0.5, open: 1 });
/** 茶碗を置く・当たる。 */
const chawan = some(3, 'chawan', 0.45, 1, 1303, (d, sr, r) => {
  const p = pick(r, 0.92, 1.1);
  ring(d, sr, 0.001, [[1390 * p, 0.8, 0.1], [2870 * p, 1, 0.08], [4620 * p, 0.6, 0.05], [7100 * p, 0.3, 0.025]], 0.8, 0.0001);
  ring(d, sr, 0.001, [[310, 0.8, 0.05], [520, 0.5, 0.035]], 1, 0.0008); // 盆の板
  return punch(ends(d, sr, 0.0004, 0.06), sr, 0.13);
});
export const playChawan = once(chawan, 0.42, 0.05);
/** 茶を注ぐ: 満ちるにつれて、高くなる。 */
const sosogu = some(2, 'sosogu', 2.2, 0.5, 1307, (d, sr, r) => {
  for (let i = 0; i < 420; i++) { const t = 0.05 + 1.85 * r(), u = t / 1.9; bubble(d, sr, t, pickLog(r, 0.0012, 0.0062) * lerp(1.25, 0.7, u), 0.6 * r() ** 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.4, 0.1); }
  const b = noise(2, sr, r);
  sweep(b, sr, 'bandpass', (t) => 900 + 700 * t, 1.4);
  shape(b, sr, (t) => 0.16 * Math.sin(Math.PI * Math.min(1, t / 2)) ** 0.5);
  add(d, b, sr, 0.03);
  return punch(ends(d, sr, 0.01, 0.15), sr, 0.12);
});
export const playSosogu = once(sosogu, 0.45, 0.05);

/** 後の世の飛行機: 遠くを飛ぶ、昔の発動機の、ぽろぽろという唸り。1 秒に 58 回ほどの爆発が、気筒ごとに少しずつ強さを変え、回りも少しゆれる。 */
const hikokiWave = wave('hikoki', 5 + 0.6, 0.5, 1201, function* (d, sr, r) {
  const slow = drift(r, 0.7), K = [1, 0.7, 0.9, 0.78, 0.96, 0.68, 0.86];
  for (let i = 0, t = 0.005; t < d.length / sr - 0.04; i++) {
    ring(d, sr, t, [[104, 1, 0.013], [208, 0.75, 0.01], [430, 0.4, 0.005], [880, 0.14, 0.003]], K[i % 7], 0.0008);
    t += (1 / 58) * (1 + 0.07 * (slow(t) - 0.5));
    if (i % 40 === 39) yield;
  }
  filter(d, sr, 'highpass', 60, 0.7); // 1 発ずつの音の、上への片寄りを取る
  const b = noise(d.length / sr, sr, r), puff = drift(r, 12);
  filter(b, sr, 'bandpass', 520, 0.5);
  sway(b, sr, (t) => 0.2 + 0.5 * puff(t));
  add(d, b, sr, 0, 0.12);
  return even(seam(d, sr, 0.6), 0.16);
});
export const makeHikokiOto = steady(hikokiWave, 1, { soft: 0.9, open: 1.4 });

/** 前もって作っておく波形。 */
export const TALE = {
  hono: [honoWave], fukihi, kuzure, jyuu, kakeru, okeochi, kigoto, jinari: [jinariWave], gata: [gataWave], kassha, fusui: [fusuiWave], kuwa, hikari: [hikariWave], rin, kinu,
  zabun, mizuashi, katana, gusoku, awa: [awaWave], sara: [saraWave], koto, kodaiko, pochan, funazoko, funegishi, sao, uzu: [uzuWave], gobo, ryu: [ryuWave], ibuki, juzu, futaosu: [futaWave], futa, kame, kitsune,
  hikoki: [hikokiWave], mokugyo, fusegane, konoha, pon, fude, sumi, kami, kachin, kameoku, koban, ishi, hyu, potori, yu: [yuWave], chawan, sosogu,
};
