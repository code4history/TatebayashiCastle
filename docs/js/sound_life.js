// 鳥・虫・蛙の声（演出。館林で録った音や、記録で確かめた音ではない）。
// 1 羽・1 匹の、1 声（ひと鳴き）ずつを波形にしておき、間を置いて、場所を変えて鳴らす。大勢で鳴く物は、まとめた 1 つの音も持つ。
// 高さ・長さ・間の目安と、その出どころは docs/sound.md。
import { TAU, add, dice, drift, echo, ends, even, filter, line, peak, pick, pickLog, punch, ring, seam, series, shape, shot, sway, tone, tones, wave, white } from './sound_kit.js';

const choose = (list, seed) => list[Math.floor(dice(seed)() * list.length)];
/** 声の響き（ホルマント）。peaks = [[高さ Hz, 幅 Hz, 強さ], …]。倍音の強さを、この山の形で決める。count = 倍音の数。 */
function vowel(peaks, count, tilt = 0.5) {
  const fn = (k, f) => { let s = 0; for (const [F, B, a] of peaks) s += a / (1 + ((f - F) / B) ** 2); return s * k ** -tilt; };
  fn.count = count;
  return fn;
}
/** 声のざらつき。1 秒に rate 回の、不ぞろいな揺れを付ける。 */
const rough = (d, sr, r, rate, deep) => { const v = drift(r, rate); return sway(d, sr, (t) => 1 - deep + 2 * deep * v(t)); };
/** 林や屋敷林の、やわらかい照り返し。 */
const WOODS = [[0.041, 0.12, 4200], [0.093, 0.1, 3300], [0.171, 0.07, 2600], [0.283, 0.045, 2000]];

// ---------------------------------------------------------------- 鶯

// 「ほー」= 高さの変わらない長い笛・「ほけきょ」= 0.4 秒の間に 1.3〜4 kHz を 3〜4 つの節で激しく上下する（埼玉県嵐山町の雄の実測の平均に合わせる）
const HOO = [[0, 0.02], [0.12, 0.06], [0.45, 0.28], [0.8, 0.62], [0.93, 0.6], [0.965, 0]];
/** ほけきょの節: [始まり, 長さ, 高さの折れ線（節の中の 0〜1 と Hz）, 強さ]。 */
const HOKEKYO = [
  [[0, 0.075, [[0, 1500], [0.6, 2500], [1, 3000]], 0.72], [0.098, 0.1, [[0, 2700], [0.3, 4000], [1, 2850]], 1], [0.222, 0.178, [[0, 2050], [0.33, 3650], [0.72, 1750], [1, 1950]], 0.95]],
  [[0, 0.07, [[0, 1700], [1, 2650]], 0.7], [0.09, 0.115, [[0, 2300], [0.4, 3750], [0.75, 3100], [1, 3300]], 1], [0.232, 0.17, [[0, 3500], [0.25, 3900], [0.7, 1650], [1, 1500]], 0.95]],
];
function notes(d, sr, at, list, gain = 1) {
  for (const [t0, len, path, k] of list) {
    const f = line(path.map(([u, hz]) => [u * len, hz]), true);
    tone(d, sr, at + t0, len, f, (t) => gain * k * Math.min(1, t / 0.012) * Math.min(1, Math.max(0, len - t) / 0.022), [1, 0.05]);
  }
}
const uguisu = [
  ...[0, 1].map((n) => wave(`uguisu-h${n}`, 1.9, 0.5, 801 + n, (d, sr, r) => { // ほーほけきょ
    const f = [1730, 1590][n], wob = drift(r, 9);
    tone(d, sr, 0.01, 0.97, (t) => f * (1 - 0.05 * Math.exp(-t / 0.05) + 0.006 * (wob(t) - 0.5)), line(HOO), [1, 0.03, 0.012]);
    notes(d, sr, 1.005, HOKEKYO[n]);
    echo(d, sr, WOODS);
    return peak(ends(d, sr, 0.003, 0.1), 0.85);
  })),
  wave('uguisu-l', 1.9, 0.5, 803, (d, sr) => { // ほほほ、ほけきょ（低い方の歌）
    [0, 0.21, 0.41, 0.6, 0.78].forEach((t, i) => tone(d, sr, 0.01 + t, 0.15, () => 1290 + 12 * i, (u) => (0.16 + 0.1 * i) * Math.min(1, u / 0.02) * Math.min(1, (0.15 - u) / 0.03), [1, 0.03]));
    notes(d, sr, 0.985, [[0, 0.09, [[0, 1350], [0.7, 2800], [1, 2400]], 0.9], [0.112, 0.13, [[0, 2500], [0.3, 2850], [1, 1350]], 0.95]]);
    echo(d, sr, WOODS);
    return peak(ends(d, sr, 0.003, 0.1), 0.85);
  }),
];
/** 谷渡り: けきょけきょけきょ… と続け、だんだんゆっくり、低くなって止む。 */
const tani = wave('uguisu-tani', 5.4, 0.5, 805, (d, sr) => {
  let t = 0.02;
  for (let i = 0; i < 13; i++) {
    const p = 1.06 - 0.017 * i, k = i < 2 ? 0.5 + 0.25 * i : 1 - 0.035 * i;
    notes(d, sr, t, [[0, 0.075, [[0, 2500 * p], [0.4, 3900 * p], [1, 3000 * p]], k], [0.1, 0.13, [[0, 2300 * p], [0.35, 3300 * p], [1, 1700 * p]], k]]);
    t += 0.3 + 0.009 * i;
  }
  echo(d, sr, WOODS);
  return peak(ends(d, sr, 0.003, 0.15), 0.85);
});
/** 鶯のひと声。kind = song（ほーほけきょ。種で 3 通り）・tani（谷渡り）。 */
export function playUguisu(ctx, out, when, { gain = 1, seed = 1, kind = 'song' } = {}) {
  const r = dice(seed), w = kind === 'tani' ? tani : uguisu[r() < 0.42 ? 0 : r() < 0.7 ? 1 : 2];
  return shot(ctx, out, w, when, { gain: 0.5 * gain, rate: pick(r, 0.98, 1.03) });
}

// ---------------------------------------------------------------- 蜩

/** 蜩のひと鳴き。1 秒に 10 の「かな」が 4 秒ほど続き、しだいに低く、ゆっくり、消えていく。 */
const higurashi = Array.from({ length: 3 }, (_, n) => wave(`higurashi-${n}`, 5.2, 0.5, 811 + n, function* (d, sr, r) {
  const f0 = pick(r, 2080, 2150), long = pick(r, 3.8, 4.6); // 倍音は 2.1 kHz の倍数。いちばん強いのは、2 つめ（4.2 kHz）
  let t = 0.02, i = 0;
  while (t < long) {
    const u = t / long, gap = 0.098 + 0.03 * u ** 3, len = gap * 0.8, k = Math.min(1, 0.3 + 1.6 * u) * (1 - Math.max(0, (u - 0.62) / 0.4) ** 1.4 * 0.93);
    const f = f0 * (1.025 - 0.05 * u) * (1 + 0.004 * (r() - 0.5));
    // 1 つの「かな」: 鋭く立ち、わずかに下がりながら弱まる。腹の膜の細かい震え（約 130 Hz）が乗る
    tone(d, sr, t, len, (s) => f * (1.012 - 0.03 * (s / len)), (s) => k * Math.min(1, s / 0.009) * (1 - s / len) ** 0.9 * (0.72 + 0.28 * Math.sin(TAU * 131 * s)), [0.2, 1, 0.26, 0.1]);
    t += gap;
    if (++i % 6 === 0) yield;
  }
  echo(d, sr, [[0.05, 0.16, 5200], [0.12, 0.13, 4200], [0.21, 0.1, 3600], [0.34, 0.07, 3000], [0.52, 0.04, 2500]]); // 夕方の林の、深い響き
  return peak(ends(d, sr, 0.003, 0.2), 0.8);
}));
export const playHigurashi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(higurashi, seed), when, { gain: 0.42 * gain, rate: pick(dice(seed + 5), 0.97, 1.03) });

// ---------------------------------------------------------------- 蛙

/** 雨蛙の 1 声。のどの震え（1 秒に 90 回ほど）が、2 つの高さで響く。 */
function gero(d, sr, r, at, len, p, k) {
  for (let t = 0, n = Math.floor(len * 92); t < n; t++) {
    const u = t / n, a = k * Math.min(1, u * 5) * (1 - u) ** 0.35 * pick(r, 0.8, 1.1);
    ring(d, sr, at + t / (92 * (0.96 + 0.1 * u)), [[1180 * p, 0.5, 0.02], [2330 * p * (1 + 0.05 * u), 1, 0.016], [3520 * p, 0.3, 0.01]], a, 0);
  }
}
/** 雨蛙が 1 匹で続けて鳴く: げっ・げっ・げっ（1 秒に 3〜4 つ）。 */
const amagaeru = Array.from({ length: 3 }, (_, n) => wave(`amagaeru-${n}`, 3.8, 0.5, 821 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1), gap = pick(r, 0.265, 0.3);
  for (let i = 0, t = 0.01; t < 3.5; i++, t += gap * pick(r, 0.97, 1.03)) gero(d, sr, r, t, pick(r, 0.13, 0.155), p, Math.min(1, 0.45 + 0.14 * i));
  return punch(ends(d, sr, 0.002, 0.1), sr, 0.2);
}));
/** 田の雨蛙の合唱。近い 5 匹と、遠い大勢。 */
const kaeruGassho = wave('kaeru-gassho', 13 + 0.8, 0.5, 825, function* (d, sr, r) {
  for (let q = 0; q < 16; q++) {
    const p = pick(r, 0.86, 1.13), gap = pick(r, 0.262, 0.31), near = q < 5, one = new Float32Array(Math.round(0.2 * sr));
    gero(one, sr, r, 0.002, pick(r, 0.12, 0.155), p, 1);
    filter(one, sr, 'lowpass', near ? 6500 : 3300);
    const loud = near ? pick(r, 0.35, 1) : pick(r, 0.12, 0.3);
    for (let t = -r() * 4; t < 13.8;) { // しばらく続けて鳴き、少し休む
      const n = 8 + Math.floor(26 * r());
      for (let i = 0; i < n; i++, t += gap * pick(r, 0.97, 1.03)) add(d, one, sr, t, loud * Math.min(1, 0.4 + 0.12 * i) * pick(r, 0.88, 1.05));
      t += pick(r, 0.8, 3.4);
    }
    yield;
  }
  return even(seam(d, sr, 0.8), 0.13);
});
/** 田の畔の青蛙（しゅれーげるあおがえる）: ころろろ。1 声に 5〜7 つの粒が、1 秒に 14 ほどの速さで続く。 */
const aogaeru = Array.from({ length: 3 }, (_, n) => wave(`aogaeru-${n}`, 0.8, 0.5, 827 + n, (d, sr, r) => {
  const f = pick(r, 1930, 2080), count = 5 + Math.floor(3 * r()), gap = pick(r, 0.066, 0.076);
  for (let i = 0; i < count; i++) {
    const p = f * (0.965 + 0.05 * Math.min(1, i / 2)), k = Math.min(1, 0.5 + 0.2 * i);
    tone(d, sr, 0.004 + i * gap, 0.052, (t) => p * (1 + 0.035 * Math.exp(-t / 0.006)), (t) => k * Math.min(1, t / 0.0025) * Math.exp(-t / 0.0125), [1, 0.17, 0.07]);
  }
  echo(d, sr, [[0.03, 0.08, 2600], [0.075, 0.05, 2200]]);
  return punch(ends(d, sr, 0.001, 0.05), sr, 0.2);
}));
export const playFrog = (ctx, out, when, { gain = 1, seed = 1, kind = 'ama' } = {}) => (kind === 'ao'
  ? shot(ctx, out, choose(aogaeru, seed), when, { gain: 0.5 * gain, rate: pick(dice(seed + 9), 0.96, 1.05) })
  : shot(ctx, out, choose(amagaeru, seed), when, { gain: 0.42 * gain, rate: pick(dice(seed + 9), 0.95, 1.06) }));

// ---------------------------------------------------------------- 鈴虫

/**
 * 鈴虫のひと鳴き（りーん、りーん…）。1 つの「りーん」は約 0.7 秒、間は約 0.4 秒で、6 つほど続く。
 * 高さは 4.3 kHz のあたり（強い所で、わずかに高い）。羽を閉じるたびに 1 粒ずつ鳴るので、1 秒に 26 ほどの速さで震える。
 */
const suzumushi = Array.from({ length: 3 }, (_, n) => wave(`suzumushi-${n}`, 7.4, 0.5, 831 + n, function* (d, sr, r) {
  const f0 = pick(r, 4180, 4420), rate = pick(r, 25, 27.5), many = 6;
  let t0 = 0.01;
  for (let i = 0; i < many; i++) {
    const len = pick(r, 0.66, 0.74) * (i ? 1 : 1.25), k = Math.min(1, 0.55 + 0.2 * i);
    const swell = line([[0, 0], [0.12 * len, 0.35], [0.45 * len, 1], [0.7 * len, 0.72], [len, 0]], true);
    tone(d, sr, t0, len, (t) => f0 * (0.985 + 0.018 * swell(t)), (t) => {
      const u = (t * rate) % 1; // 1 粒: 鋭く立って、次の粒までに 3 割ほどへ落ちる
      return k * swell(t) * (0.22 + 0.78 * Math.min(1, u / 0.12) * (1 - u) ** 1.1);
    }, [1, 0.045]);
    t0 += len + pick(r, 0.36, 0.42);
    yield;
  }
  return peak(ends(d, sr, 0.003, 0.05), 0.8);
}));
export const playSuzumushi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(suzumushi, seed), when, { gain: 0.3 * gain, rate: pick(dice(seed + 11), 0.975, 1.03) });

// ---------------------------------------------------------------- 鶏

/** 雄鶏のひと声: こけこっこー。基音は 400〜650 Hz で、0.8 kHz と 2 kHz のあたりの倍音が強い。 */
const niwatori = Array.from({ length: 2 }, (_, n) => wave(`niwatori-${n}`, 2.6, 0.5, 841 + n, function* (d, sr, r) {
  const p = [1, 0.93][n], v = vowel([[830, 260, 1], [2020, 420, 0.8], [3150, 600, 0.36], [450, 200, 0.3]], 14, 0.25), wob = drift(r, 7);
  const cry = function* (at, len, path, k, open = 0.018, close = 0.03) {
    const f = line(path.map(([u, hz]) => [u * len, hz * p]), true);
    yield* tones(d, sr, at, len, (t) => f(t) * (1 + 0.012 * (wob(at + t) - 0.5)), (t) => k * Math.min(1, t / open) * Math.min(1, Math.max(0, len - t) / close), v);
  };
  yield* cry(0.01, 0.16, [[0, 400], [0.4, 520], [1, 470]], 0.55);
  yield* cry(0.24, 0.17, [[0, 520], [0.45, 655], [1, 600]], 0.8);
  yield* cry(0.47, 0.2, [[0, 540], [0.5, 640], [1, 560]], 0.75, 0.015, 0.02);
  yield* cry(0.73, 1.22, [[0, 520], [0.12, 625], [0.55, 640], [0.8, 560], [1, 395]], 1, 0.03, 0.22);
  rough(d, sr, r, 85, 0.14);
  const air = filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 2300, 0.7), sr, 'highpass', 900); // のどを抜ける息
  shape(air, sr, line([[0.73, 0], [0.9, 0.05], [1.6, 0.04], [1.95, 0]]));
  add(d, air, sr);
  echo(d, sr, [[0.034, 0.16, 3600], [0.081, 0.1, 2800], [0.155, 0.06, 2200], [0.26, 0.035, 1700]]);
  return punch(ends(d, sr, 0.004, 0.15), sr, 0.24);
}));
export const playNiwatori = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(niwatori, seed), when, { gain: 0.62 * gain, rate: pick(dice(seed + 13), 0.97, 1.03) });

// ---------------------------------------------------------------- 鴉

/** 嘴太鴉: かあ。澄んだ声。基音は 400〜430 Hz、いちばん強い所は 1.3〜1.4 kHz。嘴細鴉: があ。濁った声。 */
const karasu = [
  ...Array.from({ length: 3 }, (_, n) => wave(`karasu-futo-${n}`, 0.95, 0.5, 851 + n, (d, sr, r) => {
    const len = pick(r, 0.4, 0.52), f = line([[0, 365], [0.05, 425], [0.45 * len, 432], [len, 345]], true), p = pick(r, 0.97, 1.03);
    tone(d, sr, 0.004, len, (t) => f(t) * p, line([[0, 0], [0.025, 0.75], [0.12, 1], [0.6 * len, 0.85], [len, 0]], true), vowel([[1390, 330, 1], [3300, 520, 0.3], [4880, 700, 0.12], [700, 300, 0.26]], 15, 0.15));
    rough(d, sr, r, 120, 0.12);
    echo(d, sr, [[0.044, 0.13, 3000], [0.102, 0.09, 2400], [0.19, 0.05, 1900]]);
    return punch(ends(d, sr, 0.003, 0.1), sr, 0.24);
  })),
  ...Array.from({ length: 3 }, (_, n) => wave(`karasu-hoso-${n}`, 0.85, 0.5, 861 + n, (d, sr, r) => {
    const len = pick(r, 0.34, 0.44), f = line([[0, 330], [0.06, 372], [len, 300]], true), pulse = pick(r, 72, 86);
    tone(d, sr, 0.004, len, f, (t) => line([[0, 0], [0.03, 0.9], [0.5 * len, 1], [len, 0]])(t) * (0.45 + 0.55 * Math.max(0, Math.cos(TAU * pulse * t)) ** 1.5), vowel([[1700, 480, 1], [3500, 900, 0.5], [6200, 1500, 0.2], [800, 350, 0.3]], 26, 0.1));
    const rasp = filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 2400, 0.6), sr, 'highpass', 900);
    shape(rasp, sr, line([[0, 0], [0.03, 0.2], [0.6 * len, 0.18], [len, 0]]));
    add(d, rasp, sr);
    rough(d, sr, r, 150, 0.3);
    echo(d, sr, [[0.044, 0.13, 3000], [0.102, 0.09, 2400], [0.19, 0.05, 1900]]);
    return punch(ends(d, sr, 0.003, 0.1), sr, 0.24);
  })),
];
/** 鴉のひと声ぶん（2〜4 度、続けて鳴く）。kind = futo（かあ）・hoso（があ）。 */
export function playKarasu(ctx, out, when, { gain = 1, seed = 1, kind = 'futo', times = 0, later = null } = {}) {
  const r = dice(seed), n = times || 2 + Math.floor(3 * r()), base = kind === 'hoso' ? 3 : 0, gap = pick(r, 0.72, 0.95), p = pick(r, 0.95, 1.05);
  return series(Array.from({ length: n }, (_, i) => { const w = karasu[base + Math.floor(r() * 3)], k = 0.6 * gain * pick(r, 0.85, 1), t = when + i * gap; return [t, () => shot(ctx, out, w, t, { gain: k, rate: p })]; }), later);
}

// ---------------------------------------------------------------- 雲雀・燕・時鳥

/** 雲雀のさえずり。2〜6 kHz を忙しく上下する短い節（1 秒に 10 ほど）を、同じ節を何度かずつくり返しながら、途切れずに続ける。 */
const hibari = Array.from({ length: 2 }, (_, n) => wave(`hibari-${n}`, 9.5, 0.5, 871 + n, function* (d, sr, r) {
  let t = 0.02;
  while (t < 9.1) {
    const kind = r(), len = kind < 0.25 ? pick(r, 0.09, 0.15) : pick(r, 0.04, 0.085), f0 = pickLog(r, 2450, 4900), f1 = Math.min(5600, Math.max(2300, f0 * pickLog(r, 0.6, 1.65))), bend = pick(r, 0.86, 1.2);
    const path = line([[0, f0], [len * pick(r, 0.3, 0.7), Math.min(5800, Math.max(2250, Math.sqrt(f0 * f1) * bend))], [len, f1]], true), k = pick(r, 0.4, 1), buzz = kind > 0.82 ? pick(r, 38, 60) : 0;
    for (let i = 0, many = 1 + Math.floor(5 * r() ** 1.2); i < many && t < 9.1; i++) {
      tone(d, sr, t, len, (u) => path(u) * (buzz ? 1 + 0.06 * Math.sin(TAU * buzz * u) : 1), (u) => k * Math.min(1, u / 0.007) * Math.min(1, Math.max(0, len - u) / 0.014), [1, 0.04]);
      t += len + pick(r, 0.022, 0.045);
    }
    yield;
  }
  filter(d, sr, 'lowpass', 7500);
  return peak(ends(d, sr, 0.003, 0.1), 0.7);
}));
export const playHibari = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(hibari, seed), when, { gain: 0.34 * gain, rate: pick(dice(seed + 5), 0.97, 1.03) });

/** 燕のおしゃべり。2〜5 kHz の早口のあとに、「じーっ」と、1 秒に 29 の粒で締める。 */
const tsubame = Array.from({ length: 2 }, (_, n) => wave(`tsubame-${n}`, 4.3, 1, 875 + n, (d, sr, r) => {
  let t = 0.02;
  for (let i = 0; i < 20; i++) {
    const len = pick(r, 0.05, 0.13), f0 = pickLog(r, 2300, 4600), up = r() < 0.45, k = pick(r, 0.5, 1);
    const path = line([[0, f0], [len * 0.45, f0 * pick(r, 1.1, 1.3)], [len, f0 * (up ? pick(r, 1.05, 1.25) : pick(r, 0.62, 0.8))]], true), trem = r() < 0.35 ? pick(r, 45, 80) : 0;
    tone(d, sr, t, len, (u) => path(u) * (trem ? 1 + 0.05 * Math.sin(TAU * trem * u) : 1), (u) => k * Math.min(1, u / 0.006) * Math.min(1, Math.max(0, len - u) / 0.012), [1, 0.14, 0.05]);
    t += len + pick(r, 0.03, 0.09);
  }
  const at = t + 0.02;
  for (let i = 0; i < 14; i++) { // 締めの「じーっ」
    const b = white(new Float32Array(Math.round(0.022 * sr)), r);
    filter(b, sr, 'bandpass', 6100 - 60 * i, 3.2);
    shape(b, sr, (u) => Math.min(1, u / 0.002) * Math.exp(-u / 0.007));
    add(d, b, sr, at + i * 0.0345, 5.5 * Math.min(1, 0.4 + 0.12 * i));
  }
  return punch(ends(d, sr, 0.003, 0.1), sr, 0.2);
}));
export const playTsubame = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(tsubame, seed), when, { gain: 0.38 * gain, rate: pick(dice(seed + 5), 0.97, 1.04) });

/** 時鳥: きょっ、きょっ、きょきょきょきょ。初めの 2 つは切れ、あとは早く、しだいに低く。 */
const hototogisu = Array.from({ length: 2 }, (_, n) => wave(`hototogisu-${n}`, 2.1, 0.5, 879 + n, (d, sr, r) => {
  const p = pick(r, 0.97, 1.04), rows = [[0, 0.085, 1720, 0.7], [0.27, 0.17, 2380, 1], [0.6, 0.105, 2250, 0.95], [0.775, 0.105, 2320, 1], [0.955, 0.13, 2060, 0.95], [1.16, 0.17, 1790, 0.85]];
  for (const [t0, len, f, k] of rows) {
    tone(d, sr, 0.01 + t0, len, line([[0, f * 0.78 * p], [len * 0.35, f * 1.05 * p], [len, f * 0.74 * p]], true), (u) => k * Math.min(1, u / 0.01) * Math.min(1, Math.max(0, len - u) / 0.03), [1, 0.3, 0.1, 0.04]);
  }
  rough(d, sr, r, 90, 0.12);
  echo(d, sr, WOODS);
  return punch(ends(d, sr, 0.003, 0.12), sr, 0.22);
}));
/** 時鳥。続けて 3 度ほど鳴く。 */
export function playHototogisu(ctx, out, when, { gain = 1, seed = 1, times = 3, later = null } = {}) {
  const r = dice(seed), w = choose(hototogisu, seed);
  return series(Array.from({ length: times }, (_, i) => { const rate = pick(r, 0.985, 1.015), t = when + i * 2.05; return [t, () => shot(ctx, out, w, t, { gain: 0.42 * gain * (1 - 0.08 * i), rate })]; }), later);
}

// ---------------------------------------------------------------- 油蝉・蟋蟀・松虫

/** 油蝉。じりじりと途切れない。6.5 kHz のあたりを中心に、細かい震えと、1 秒に 14 ほどの「じりじり」が重なる。 */
const aburazemi = wave('aburazemi', 9 + 0.6, 1, 883, function* (d, sr, r) {
  const n = d.length, w1 = 233, w2 = 14.2, wob = drift(r, 1.2);
  for (let i = 0, t = 0; t < 9.58; i++) { // 腹の膜が 1 度へこむたびに、短く鳴る
    const a = 0.45 + 0.55 * Math.max(0, Math.sin(TAU * w2 * t)) ** 0.8;
    ring(d, sr, t, [[4750 * pick(r, 0.98, 1.02), 0.6, 0.0042], [6550 * pick(r, 0.98, 1.02), 1, 0.0045], [8300, 0.3, 0.003], [13000, 0.12, 0.002]], a * pick(r, 0.7, 1.1), 0);
    t += (1 / w1) * (0.96 + 0.08 * wob(t)) * pick(r, 0.95, 1.05);
    if (i % 400 === 399) yield;
  }
  filter(filter(d, sr, 'highpass', 3600), sr, 'highpass', 3000); // 低い所には、音が無い
  yield;
  add(d, filter(white(new Float32Array(n), r), sr, 'bandpass', 6400, 1.4), sr, 0, 0.06);
  return even(seam(d, sr, 0.6), 0.12);
});
export { aburazemi };

/** 閻魔蟋蟀: ころころころりー（約 1 秒）。3.35 kHz。間を 2.5 秒ほど置いて、くり返す。 */
const koorogi = Array.from({ length: 3 }, (_, n) => wave(`koorogi-${n}`, 1.25, 0.5, 885 + n, (d, sr, r) => {
  const f = pick(r, 3290, 3420), long = pick(r, 0.98, 1.08);
  for (let t = 0.004, i = 0; t < long; i++) {
    const u = t / long, gap = u < 0.42 ? 0.068 : 0.044, len = gap * 0.72, k = (u < 0.42 ? 0.75 + 0.35 * u : 1) * (1 - Math.max(0, (u - 0.55) / 0.5) ** 1.3 * 0.85);
    tone(d, sr, t, len, (s) => f * (1.012 - 0.035 * u - 0.02 * (s / len)), (s) => k * Math.sin(Math.PI * Math.min(1, s / len)) ** 0.7, [1, 0.12, 0.045]);
    t += gap;
  }
  return peak(ends(d, sr, 0.002, 0.03), 0.75);
}));
export const playKoorogi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(koorogi, seed), when, { gain: 0.3 * gain, rate: pick(dice(seed + 5), 0.97, 1.04) });
/** 綴刺蟋蟀: りりりり、と短い音を、休まずに続ける。4.25 kHz。草むらの地の音。 */
const tsuzure = wave('tsuzure', 9.6, 0.5, 889, function* (d, sr, r) {
  for (let q = 0; q < 5; q++) {
    const f = pick(r, 4080, 4400), gap = pick(r, 0.228, 0.252), loud = [1, 0.5, 0.34, 0.24, 0.16][q];
    for (let t = r() * gap; t < 9.6 - 0.12; t += gap * pick(r, 0.985, 1.015)) {
      for (let i = 0; i < 3; i++) tone(d, sr, t + i * 0.036, 0.029, () => f, (s) => loud * (0.7 + 0.15 * i) * Math.sin(Math.PI * Math.min(1, s / 0.029)), [1, 0.05]);
    }
    yield;
  }
  return even(ends(d, sr, 0.01, 0.01), 0.1);
});
export { tsuzure };
/** 松虫: ちっ、ちろりっ（0.33 秒）。5.4 kHz の澄んだ粒。 */
const matsumushi = Array.from({ length: 2 }, (_, n) => wave(`matsumushi-${n}`, 0.5, 0.5, 890 + n, (d, sr, r) => {
  const f = pick(r, 5250, 5500);
  for (const [t0, len, p, k] of [[0.004, 0.05, 0.985, 0.6], [0.12, 0.05, 1, 0.85], [0.192, 0.052, 1.012, 1], [0.268, 0.066, 1.004, 0.9]]) {
    tone(d, sr, t0, len, (t) => f * p * (1 - 0.008 * (t / len)), (t) => k * Math.min(1, t / 0.004) * (1 - t / len) ** 0.55, [1, 0.05]);
  }
  return peak(ends(d, sr, 0.001, 0.02), 0.7);
}));
export const playMatsumushi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(matsumushi, seed), when, { gain: 0.28 * gain, rate: pick(dice(seed + 5), 0.98, 1.02) });

// ---------------------------------------------------------------- 百舌・雁・雀・鳶・鴨・犬

/** 百舌の高鳴き: きぃー、きぃー、きちきちきちきち。 */
const mozu = Array.from({ length: 2 }, (_, n) => wave(`mozu-${n}`, 2.9, 1, 893 + n, (d, sr, r) => {
  let t = 0.01;
  for (let i = 0; i < 3; i++) {
    const len = pick(r, 0.24, 0.32), f = pick(r, 2050, 2300), buzz = pick(r, 105, 135);
    tone(d, sr, t, len, line([[0, f * 0.9], [len * 0.3, f * 1.12], [len, f * 0.95]], true), (u) => Math.min(1, u / 0.012) * Math.min(1, Math.max(0, len - u) / 0.04) * (0.5 + 0.5 * Math.cos(TAU * buzz * u)), [0.8, 1, 0.42, 0.15]);
    t += len + pick(r, 0.1, 0.17);
  }
  t += 0.05;
  for (let i = 0, many = 9 + Math.floor(4 * r()); i < many; i++, t += pick(r, 0.074, 0.088)) {
    const f = pick(r, 3300, 3700);
    tone(d, sr, t, 0.042, line([[0, f * 1.35], [0.02, f], [0.042, f * 0.8]]), (u) => 0.85 * Math.min(1, u / 0.003) * Math.max(0, 1 - u / 0.042), [1, 0.5, 0.2]);
    const b = white(new Float32Array(Math.round(0.02 * sr)), r);
    filter(b, sr, 'bandpass', 4300, 1.4);
    shape(b, sr, (u) => Math.exp(-u / 0.006));
    add(d, b, sr, t, 0.5);
  }
  echo(d, sr, WOODS.slice(0, 2));
  return punch(ends(d, sr, 0.003, 0.1), sr, 0.22);
}));
export const playMozu = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(mozu, seed), when, { gain: 0.48 * gain, rate: pick(dice(seed + 5), 0.97, 1.04) });

/** 雁の 1 声: かはん（2 つか 3 つの節）。鼻にかかった、裏返る声。 */
const kari = Array.from({ length: 5 }, (_, n) => wave(`kari-${n}`, 0.75, 0.5, 897 + n, (d, sr, r) => {
  const p = pick(r, 0.88, 1.16), v = vowel([[1150, 330, 1], [2350, 480, 0.7], [3500, 700, 0.3], [600, 220, 0.35]], 11, 0.1), many = n % 2 ? 3 : 2;
  for (let i = 0, t = 0.006; i < many; i++) {
    const len = pick(r, 0.11, 0.15) * (i === many - 1 ? 1.25 : 1), top = (i ? 690 : 560) * p;
    tone(d, sr, t, len, line([[0, top * 0.72], [len * 0.4, top * 1.06], [len, top * 0.76]], true), (u) => (i ? 1 : 0.7) * Math.min(1, u / 0.012) * Math.min(1, Math.max(0, len - u) / 0.035), v);
    t += len + 0.028;
  }
  rough(d, sr, r, 110, 0.22);
  echo(d, sr, [[0.061, 0.07, 2600], [0.13, 0.04, 2000]]);
  return punch(ends(d, sr, 0.003, 0.08), sr, 0.22);
}));
/** 雁の列が、鳴き交わしながら渡る。sec = 続く秒。 */
export function playKari(ctx, out, when, { gain = 1, seed = 1, sec = 6, later = null } = {}) {
  const r = dice(seed), all = [];
  for (let t = 0.05; t < sec; t += pick(r, 0.22, 0.62)) {
    const at = when + t, w = kari[Math.floor(r() * 5)], k = 0.42 * gain * pick(r, 0.4, 1) * Math.sin(Math.PI * Math.min(1, (t + 0.6) / (sec + 1.2))), rate = pick(r, 0.94, 1.07);
    all.push([at, () => shot(ctx, out, w, at, { gain: k, rate })]);
  }
  return series(all, later);
}

/** 雀: ちゅん。0.12 秒ほどの、上がって下がる声。 */
const suzume = Array.from({ length: 6 }, (_, n) => wave(`suzume-${n}`, 0.2, 0.5, 903 + n, (d, sr, r) => {
  const len = pick(r, 0.095, 0.135), f = pick(r, 3000, 3700), top = pick(r, 1.35, 1.6), split = n % 3 === 2;
  tone(d, sr, 0.003, len, line([[0, f], [len * 0.3, f * top], [len * 0.65, f * 1.12], [len, f * 0.86]], true), (u) => Math.min(1, u / 0.006) * Math.max(0, 1 - u / len) ** 0.7 * (split ? 0.55 + 0.45 * Math.cos(TAU * 95 * u) : 1), [1, 0.2, 0.06]);
  return peak(ends(d, sr, 0.001, 0.02), 0.7);
}));
/** 雀のおしゃべり。times = ちゅんの数。 */
export function playSuzume(ctx, out, when, { gain = 1, seed = 1, times = 0, later = null } = {}) {
  const r = dice(seed), n = times || 2 + Math.floor(5 * r()), all = [];
  for (let i = 0, t = 0; i < n; i++, t += r() < 0.35 ? pick(r, 0.13, 0.19) : pick(r, 0.28, 0.6)) {
    const at = when + t, w = suzume[Math.floor(r() * 6)], k = 0.3 * gain * pick(r, 0.5, 1), rate = pick(r, 0.93, 1.08);
    all.push([at, () => shot(ctx, out, w, at, { gain: k, rate })]);
  }
  return series(all, later);
}

/** 鳶: ぴー、ひょろろろ。2.5 kHz から 3.5 kHz へ鋭く上がって伸ばし、3 kHz のあたりで細かく震えながら下がる。 */
const tobi = Array.from({ length: 2 }, (_, n) => wave(`tobi-${n}`, 2.9, 0.5, 911 + n, (d, sr, r) => {
  const p = pick(r, 0.97, 1.03), hold = pick(r, 0.72, 0.9), rate = pick(r, 10.5, 12);
  const f = (t) => (t < hold ? line([[0, 2450], [0.11, 3420], [0.2, 3520], [hold, 3380]], true)(t) : line([[hold, 3150], [hold + 0.6, 2950], [hold + 1.35, 2480]])(t) + 330 * Math.sin(TAU * rate * (t - hold)) * (1 - 0.35 * (t - hold)));
  const long = hold + 1.35;
  tone(d, sr, 0.008, long, (t) => p * f(t), (t) => Math.min(1, t / 0.03) * (t < hold ? 0.9 : (0.62 + 0.38 * Math.sin(TAU * rate * (t - hold) + 0.8)) * Math.max(0, 1 - (t - hold) / 1.35) ** 0.55), [1, 0.09, 0.03]);
  echo(d, sr, [[0.09, 0.07, 3000], [0.21, 0.045, 2400]]);
  return peak(ends(d, sr, 0.004, 0.15), 0.75);
}));
export const playTobi = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(tobi, seed), when, { gain: 0.32 * gain, rate: pick(dice(seed + 5), 0.97, 1.03) });

/** 鴨: ぐわっ、ぐわっ、ぐわっ… しだいに小さく。 */
const kamo = Array.from({ length: 3 }, (_, n) => wave(`kamo-${n}`, 0.35, 0.5, 915 + n, (d, sr, r) => {
  const len = pick(r, 0.15, 0.2), f = pick(r, 255, 300), v = vowel([[1080, 300, 1], [2250, 420, 0.75], [3300, 650, 0.3]], 18, 0.05);
  tone(d, sr, 0.003, len, line([[0, f * 0.86], [len * 0.35, f * 1.08], [len, f * 0.85]], true), (u) => Math.min(1, u / 0.012) * Math.max(0, 1 - (u / len) ** 2.2) * (0.72 + 0.28 * Math.cos(Math.PI * f * u)), v); // 1 つおきに強い震えが、濁りになる
  rough(d, sr, r, 140, 0.25);
  return punch(ends(d, sr, 0.003, 0.05), sr, 0.22);
}));
export function playKamo(ctx, out, when, { gain = 1, seed = 1, later = null } = {}) {
  const r = dice(seed), n = 4 + Math.floor(4 * r()), p = pick(r, 0.92, 1.08);
  return series(Array.from({ length: n }, (_, i) => { const w = kamo[Math.floor(r() * 3)], t = when + i * 0.27; return [t, () => shot(ctx, out, w, t, { gain: 0.4 * gain * (i ? 1 - (0.75 * i) / n : 0.8), rate: p * (1 - 0.012 * i) })]; }), later);
}

/** 犬の遠吠え: うおーーん。300 Hz から 560 Hz へ上がり、揺れながら伸ばして、下がる。 */
const inu = Array.from({ length: 2 }, (_, n) => wave(`inu-${n}`, 4.6, 0.25, 921 + n, function* (d, sr, r) {
  const p = [1, 0.84][n], long = [3.2, 2.7][n], wob = drift(r, 2.6);
  const f = line([[0, 300], [0.42, 535], [1.0, 560], [long * 0.72, 540], [long, 365]], true);
  yield* tones(d, sr, 0.01, long, (t) => p * f(t) * (0.985 + 0.03 * wob(t)), line([[0, 0], [0.18, 0.5], [0.6, 1], [long * 0.7, 0.8], [long, 0]], true), vowel([[620, 230, 1], [1150, 260, 0.34], [2300, 500, 0.08]], 8, 0.55));
  echo(d, sr, [[0.11, 0.2, 1900], [0.24, 0.16, 1500], [0.41, 0.12, 1200], [0.66, 0.08, 1000], [0.98, 0.05, 800]]); // 夜の町と田の、遠い響き
  return punch(ends(d, sr, 0.01, 0.3), sr, 0.22);
}));
export const playInu = (ctx, out, when, { gain = 1, seed = 1 } = {}) => shot(ctx, out, choose(inu, seed), when, { gain: 0.5 * gain, rate: pick(dice(seed + 5), 0.95, 1.06) });

/** 前もって作っておく波形。 */
export const LIFE = {
  uguisu: [...uguisu, tani], higurashi, amagaeru, aogaeru, kaeruGassho: [kaeruGassho], suzumushi, niwatori, karasu,
  hibari, tsubame, hototogisu, aburazemi: [aburazemi], koorogi, tsuzure: [tsuzure], matsumushi, mozu, kari, suzume, tobi, kamo, inu,
};
export { kaeruGassho };
