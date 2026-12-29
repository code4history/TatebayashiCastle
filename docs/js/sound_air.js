// 風・雨・雷・水の音（演出。館林で録った音や、記録で確かめた音ではない）。
// 強さは、空模様の部品と同じ値で動かす: 風 = wind.js の windAt（0〜1）・雨 = storm.js の stormAt の rain と wet・雷 = 稲妻の遠さ。
// 高さや間の目安と、その出どころは docs/sound.md。
import { TAU, add, clamp, dice, drift, echo, ends, even, filter, late, layers, lerp, line, peak, pick, pickLog, press, ring, seam, shape, shot, smooth, sway, sweep, wave, white } from './sound_kit.js';

// ---------------------------------------------------------------- 風

const LOOP = 1.2; // 継ぎ目を重ねる秒
/** 低いうなり。木立や屋根を越える風の、いちばん低い所（40〜450 Hz）。 */
const kazeUnari = wave('kaze-unari', 11 + LOOP, 0.25, 101, function* (d, sr, r) {
  white(d, r);
  const mid = d.slice();
  filter(filter(d, sr, 'lowpass', 150), sr, 'highpass', 38);
  yield;
  filter(mid, sr, 'bandpass', 340, 0.75); // 小さなスピーカーでも聞こえる所
  add(d, mid, sr, 0, 0.42);
  yield;
  filter(d, sr, 'lowpass', 430, 0.6);
  const slow = drift(r, 0.8), fast = drift(r, 2.7);
  sway(d, sr, (t) => 0.45 + 0.75 * slow(t) + 0.45 * (fast(t) - 0.5));
  return even(seam(d, sr, LOOP), 0.2);
});
/** 枯れ枝を渡る音。細い枝ごとの鳴り（風の速さ 8 m/s で、太さ 1〜6 mm の枝が 270〜1600 Hz）を、別々に強めたり弱めたりして重ねる。 */
const kazeEda = wave('kaze-eda', 13 + LOOP, 0.5, 103, function* (d, sr, r) {
  const n = d.length, base = white(new Float32Array(n), r);
  for (let i = 0; i < 10; i++) {
    const f = 270 * (1600 / 270) ** ((i + 0.7 * r()) / 9.7), swell = drift(r, 0.35 + 0.5 * r()), move = drift(r, 0.5);
    const b = sweep(base.slice(), sr, 'bandpass', (t) => f * (0.9 + 0.2 * move(t)), 13);
    sway(b, sr, (t) => (0.06 + 1.2 * smooth(0.3, 1, swell(t))) * (430 / f) ** 0.3);
    add(d, b, sr);
    yield;
  }
  add(d, filter(filter(base, sr, 'bandpass', 800, 0.6), sr, 'lowpass', 2600), sr, 0, 0.13);
  return even(seam(d, sr, LOOP), 0.16);
});
/** 葉のそよぎ。100〜4000 Hz が平らで、その上は、ゆっくり弱まる。葉どうしの細かい当たりを足す。 */
const kazeHa = wave('kaze-ha', 9 + LOOP, 0.5, 107, function* (d, sr, r) {
  white(d, r, 0.6);
  for (let i = 0, n = Math.round((d.length / sr) * 900); i < n; i++) d[Math.floor(r() * d.length)] += (r() * 2 - 1) * 7 * r() ** 3;
  yield;
  filter(d, sr, 'highpass', 320, 0.6);
  yield;
  filter(d, sr, 'lowpass', 5200, 0.6);
  yield;
  filter(d, sr, 'peaking', 3000, 0.7, 4);
  const slow = drift(r, 0.55), flap = drift(r, 6.5);
  sway(d, sr, (t) => (0.35 + 0.9 * slow(t)) * (0.7 + 0.6 * flap(t)));
  return even(seam(d, sr, LOOP), 0.14);
});
/** 戸や板塀のすき間の、細い鳴り。高さが、風のむらにつれて上がり下がりする。 */
const kazeSukima = wave('kaze-sukima', 12 + LOOP, 0.5, 109, function* (d, sr, r) {
  const n = d.length, base = white(new Float32Array(n), r);
  for (const [lo, hi, q, k, speed] of [[430, 760, 34, 1, 0.42], [660, 1180, 42, 0.5, 0.31]]) {
    const go = drift(r, speed), trem = drift(r, 3.4), swell = drift(r, 0.36);
    const b = sweep(base.slice(), sr, 'bandpass', (t) => lo + (hi - lo) * (0.8 * go(t) + 0.2 * trem(t)), q);
    sway(b, sr, (t) => k * (0.08 + smooth(0.25, 0.85, swell(t))) * (0.75 + 0.5 * trem(t)));
    add(d, b, sr);
    yield;
  }
  return even(seam(d, sr, LOOP), 0.12);
});
/** 耳元の風切り。歩く人の耳のふちで、風が巻く「ぼぼぼ」。 */
const kazeMimi = wave('kaze-mimi', 10 + LOOP, 0.25, 113, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'lowpass', 260), sr, 'highpass', 45);
  yield;
  const a = drift(r, 6.2), b = drift(r, 1.4);
  sway(d, sr, (t) => 0.12 + 1.9 * a(t) ** 2.4 * (0.4 + b(t)));
  return even(seam(d, sr, LOOP), 0.18);
});

/**
 * 風。set({ level, leaf, ear }): level = windAt の強さ（0〜1）・leaf = 葉の量（夏 1〜冬 0）・ear = 耳元の風切り（0〜1。歩く速さと風から）。
 */
export function makeWind(ctx, { seed = 1, level = 0.3, leaf = 0, ear = 0, at = null } = {}) {
  return layers(ctx, [
    { w: kazeUnari, gain: (p) => 1.05 * p.level ** 1.7, rate: (p) => 0.85 + 0.35 * p.level },
    { w: kazeEda, gain: (p) => (1 - 0.75 * p.leaf) * 1.15 * Math.max(0, p.level - 0.06) ** 1.8, rate: (p) => 0.74 + 0.5 * p.level },
    { w: kazeHa, gain: (p) => (0.06 + 0.94 * p.leaf) * 1.5 * p.level ** 1.35, cut: { type: 'lowpass', f: (p) => 1500 + 11000 * p.level, q: 0.5 } },
    { w: kazeSukima, gain: (p) => 0.75 * smooth(0.52, 0.98, p.level) ** 1.3, rate: (p) => 0.78 + 0.42 * p.level },
    { w: kazeMimi, gain: (p) => 0.85 * p.ear },
  ], { level, leaf, ear }, { seed, soft: 0.2, at });
}
/** 季節ごとの、葉の量。 */
export const LEAF = { haru: 0.6, natsu: 1, aki: 0.45, fuyu: 0.05, yuki: 0 };
/** 耳元の風切りの強さ。speed = 歩く速さ（m/s）・level = 風の強さ。 */
export const earWind = (speed, level) => clamp((speed / 9) ** 1.4 + 0.55 * Math.max(0, level - 0.3) ** 1.5);

// ---------------------------------------------------------------- 雨

/** 大粒の雨が 1 つ、地面や屋根に当たる音。 */
function drop(d, sr, r, at, size, hard) {
  const n = Math.round(sr * 0.03), b = white(new Float32Array(n), r), f = pickLog(r, 1100, 3600) * (0.75 + 0.6 * hard);
  filter(b, sr, 'bandpass', f, 1.1);
  shape(b, sr, (t) => Math.min(1, t / 0.0006) * Math.exp(-t / (0.0022 + 0.0035 * size)));
  add(d, b, sr, at, size * 1.3);
  ring(d, sr, at, [[pickLog(r, 240, 620) / (0.7 + 0.6 * size), 0.5, 0.035], [f * 0.6, 0.22 * hard, 0.02]], size, 0.0009);
}
/** 降り始めの、まばらな大粒。 */
const ameMabara = wave('ame-mabara', 10 + 0.4, 1, 121, function* (d, sr, r) {
  for (let t = 0, i = 0; t < 10.3; i++) {
    t += -Math.log(1 - r()) / 11;
    drop(d, sr, r, t, 0.16 + 0.84 * r() ** 2.6, r());
    if (i % 25 === 24) yield;
  }
  return peak(seam(d, sr, 0.4), 0.8);
});
/** 本降りが、地面をたたく音。無数の粒を重ねる。1〜5 kHz がいちばん強く、上下へなだらかに弱まる。 */
const ameTsuchi = wave('ame-tsuchi', 9 + LOOP, 1, 127, function* (d, sr, r) {
  white(d, r, 0.1);
  for (let i = 0, n = Math.round((d.length / sr) * 5200); i < n; i++) d[Math.floor(r() * d.length)] += (r() < 0.5 ? -1 : 1) * r() ** 4 * 4;
  yield;
  filter(filter(d, sr, 'highpass', 650, 0.5), sr, 'lowpass', 5200, 0.5);
  yield;
  filter(d, sr, 'peaking', 2300, 0.5, 3);
  const swell = drift(r, 0.9);
  sway(d, sr, (t) => 0.82 + 0.36 * swell(t));
  return even(seam(d, sr, LOOP), 0.15);
});
/** 屋根をたたく音。瓦や板に当たった粒が、短く鳴る。 */
const ameYane = wave('ame-yane', 8 + 0.5, 1, 131, function* (d, sr, r) {
  const n = Math.round(8.5 * 210);
  for (let i = 0; i < n; i++) {
    const k = 0.1 + 0.9 * r() ** 3.2, f = pickLog(r, 850, 2900);
    ring(d, sr, r() * 8.45, [[f, 1, pick(r, 0.012, 0.03)], [f * pick(r, 1.6, 2.4), 0.45, 0.012], [f * 0.42, 0.35, 0.03]], k, 0.00025);
    if (i % 200 === 199) yield;
  }
  const bed = filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 1700, 0.6), sr, 'highpass', 500);
  add(d, bed, sr, 0, 0.1);
  return even(seam(d, sr, 0.5), 0.13);
});

/**
 * 水の泡 1 つ。半径 radius（m）で高さが決まる（3 ÷ 半径 Hz。2〜7 mm が「しずく」に聞こえる）。rise = 鳴る間に高さが上がる割合。
 */
export function bubble(d, sr, at, radius, gain, rise = 0) {
  const f = 3 / radius, fall = 0.13 / radius + 0.0072 * radius ** -1.5, n0 = Math.round(at * sr);
  const n = Math.min(d.length - n0, Math.ceil((Math.log(gain / 0.003) / fall) * sr)); // 0.003 より小さくなったら、終わり
  if (f > sr * 0.45 || !(n > 0)) return;
  if (rise) {
    const up = rise * fall;
    for (let i = 0; i < n; i++) { const t = i / sr; d[n0 + i] += gain * Math.sin(TAU * f * (t + 0.5 * up * t * t)) * Math.exp(-fall * t); }
    return;
  }
  const k = Math.exp(-fall / sr), c = Math.cos((TAU * f) / sr) * k, s = Math.sin((TAU * f) / sr) * k;
  for (let i = 0, x = 0, y = gain; i < n; i++) { d[n0 + i] += x; const nx = c * x + s * y; y = c * y - s * x; x = nx; }
}
/** 軒のしずくが 1 つ、水たまりか、濡れた石に落ちる音。 */
export function drip(d, sr, r, at, size, pool = 0.7) {
  const b = white(new Float32Array(Math.round(sr * 0.012)), r);
  filter(b, sr, 'bandpass', pickLog(r, 1800, 4200), 0.9);
  shape(b, sr, (t) => Math.min(1, t / 0.0004) * Math.exp(-t / 0.0018));
  add(d, b, sr, at, 0.5 * size);
  if (r() < pool) bubble(d, sr, at + pick(r, 0.004, 0.022), pickLog(r, 0.0013, 0.0038), 0.8 * size, 0.1);
  if (r() < 0.35) bubble(d, sr, at + pick(r, 0.03, 0.07), pickLog(r, 0.0008, 0.002), 0.3 * size, 0.1);
}
/** 軒の雨だれ。落ちる所ごとに、ほぼ同じ間で落ち続ける。 */
const ameNoki = wave('ame-noki', 12 + 0.3, 0.5, 137, (d, sr, r) => {
  for (let q = 0; q < 9; q++) {
    const gap = pick(r, 0.42, 1.5), size = 0.25 + 0.75 * r() ** 1.5, pool = r();
    for (let t = r() * gap; t < 12.2; t += gap * pick(r, 0.9, 1.1)) drip(d, sr, r, t, size * pick(r, 0.8, 1.1), pool);
  }
  return peak(seam(d, sr, 0.3), 0.7);
});

/**
 * 雨。set({ rain, roof, drip }): rain = stormAt の rain（0〜1。まばらな大粒 → 本降り → 上がり際）・roof = 屋根の近さ（0〜1）・
 * drip = 軒のしずく（0〜1。上がったあとも、stormAt の wet で続ける）・level = 全体の大きさ（強さの感じは変えずに、小さくするとき）。
 */
export function makeRain(ctx, { seed = 1, rain = 0, roof = 0.6, drip: eaves = 0, level = 1, at = null } = {}) {
  return layers(ctx, [
    { w: ameMabara, gain: (p) => p.level * 0.95 * smooth(0, 0.1, p.rain) * (1 - 0.8 * smooth(0.3, 0.75, p.rain)) },
    { w: ameTsuchi, gain: (p) => p.level * 1.15 * p.rain ** 1.6, cut: { type: 'lowpass', f: (p) => 2600 + 9500 * p.rain, q: 0.5 } },
    { w: ameYane, gain: (p) => p.level * 0.9 * p.roof * p.rain ** 1.25 },
    { w: ameNoki, gain: (p) => p.level * 0.75 * p.roof * Math.max(p.drip, 0.8 * smooth(0.15, 0.6, p.rain)) },
  ], { rain, roof, drip: eaves, level }, { seed, soft: 0.35, at });
}

/** 傘に当たる雨。張った油紙が、粒ごとに、ぽつ、ぱらと鳴る。 */
const ameKasa = wave('ame-kasa', 9 + 0.5, 0.5, 141, function* (d, sr, r) {
  const n = Math.round(9.5 * 95);
  for (let i = 0; i < n; i++) {
    const k = 0.08 + 0.92 * r() ** 3.4, f = pickLog(r, 270, 520) * (1.15 - 0.3 * k);
    ring(d, sr, r() * 9.45, [[f, 1, 0.034], [f * 2.3, 0.7, 0.02], [f * 4.1, 0.5, 0.011], [f * 7.7, 0.26, 0.006]], k, 0.0004);
    if (i % 150 === 149) yield;
  }
  add(d, filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 1500, 0.5), sr, 'lowpass', 3600), sr, 0, 0.045);
  return even(seam(d, sr, 0.5), 0.12);
});
/** 傘の内で聞く雨。set({ rain }): 雨の強さ。まわりの雨は、傘にさえぎられて、こもる。 */
export const makeUmbrella = (ctx, { seed = 1, rain = 0.7 } = {}) => layers(ctx, [
  { w: ameKasa, gain: (p) => 1.05 * p.rain ** 0.8 },
  { w: ameTsuchi, gain: (p) => 0.55 * p.rain ** 1.6, cut: { type: 'lowpass', f: () => 1900, q: 0.5 } },
], { rain }, { seed, soft: 0.35 });

// ---------------------------------------------------------------- 雷

/**
 * 雷鳴を、稲妻の形から作る。曲がりくねった道の、どの節も同時に鳴り、近い節の音から順に届く。だから、始めに裂け、長く転がる。
 * 節の音は、1 つの衝撃（はじめに押して、終わりに引く波。長さ T）。遠くから来た音ほど、高い音が消えている。
 * D = 稲妻の根もとまでの距離（m）・step = 節の長さ（m）。
 */
function* roll(d, sr, r, D, near) {
  const hits = [], c = 340, step = near ? 7 : 12;
  const walk = (from, dir, long, bend, k, pull) => {
    let p = from, v = dir;
    const weak = pull[2] ? 0 : 1; // 雲の中の道は、先へ行くほど弱い
    for (let went = 0; went < long; went += step) {
      v = v.map((q, i) => q + bend * (r() + r() + r() - 1.5) + pull[i]);
      const m = Math.hypot(...v);
      v = v.map((q) => q / m);
      p = p.map((q, i) => (i === 2 ? Math.max(0, q + v[i] * step) : q + v[i] * step));
      hits.push([p, k * (1 - weak * (went / long) ** 1.5)]);
    }
    return p;
  };
  const head = walk([D, 0, 0], [0, 0.1, 1], pick(r, 2400, 3400), 0.4, 1, [0, 0, 0.07]);
  for (let i = 0, n = near ? 6 : 4; i < n; i++) walk(hits[Math.floor(hits.length * pick(r, 0.1, 0.8))][0], [r() - 0.5, r() - 0.5, -0.4], pick(r, 300, 1000), 0.4, 0.45, [0, 0, -0.04]); // 枝分かれ
  for (let i = 0; i < 3; i++) walk(head, [[-1, 1, 0.2][i], pick(r, -1, 1), 0.05], pick(r, 2600, near ? 4600 : 5600), 0.25, 0.8, [0, 0, 0]); // 雲の中を横へ
  yield;
  const far = hits.map(([p]) => Math.hypot(...p)), start = Math.min(...far) / c - 0.03;
  hits.forEach(([, k], i) => {
    const n = Math.round((far[i] / c - start + 0.004 * r()) * sr);
    if (n < d.length) d[n] += k * (D / far[i]) ** 0.8 * r() ** 2 * 2.4 * (near && far[i] < D + 160 ? 1 : r() < 0.5 ? 1 : -1);
  });
  yield;
  // 衝撃の形（長さ T の、押して引く波）を掛け合わせる。足し込みだけで済ませる
  const T = Math.round((near ? 0.008 : 0.014) * sr), out = new Float64Array(d.length);
  let s0 = 0, s1 = 0;
  for (let i = 0; i < d.length; i++) {
    s1 += s0;
    s0 += d[i];
    if (i >= T) { s0 -= d[i - T]; s1 -= T * d[i - T]; }
    out[i] = s0 - (2 * s1) / T;
  }
  // 雲と地面で散らばった音: 届いた強さを追いかけて、ゆっくり消える低い雑音
  const bed = white(new Float32Array(d.length), r), hold = Math.exp(-1 / (0.55 * sr));
  filter(filter(bed, sr, 'lowpass', near ? 210 : 130, 0.6), sr, 'lowpass', near ? 420 : 240, 0.6);
  let e = 0;
  for (let i = 0; i < d.length; i++) {
    e = Math.max(Math.abs(out[i]), e * hold);
    d[i] = out[i] + bed[i] * e * 1.5;
  }
  yield;
  sweep(d, sr, 'lowpass', (t) => clamp(1700 / ((D + c * t) / 1000) ** 1.1, 150, near ? 7000 : 620), 0.6);
  yield;
  filter(d, sr, 'highpass', 26);
}
/** 近い雷 1 つ: 裂ける音 → 低く長い轟き。 */
const kaminariNear = [1, 2, 3].map((n) => wave(`kaminari-near-${n}`, 15, 0.5, 150 + n, function* (d, sr, r) {
  yield* roll(d, sr, r, [380, 520, 300][n - 1], true);
  press(d, sr, 0.42, 0.5);
  yield;
  const rumble = drift(r, 6.5), swell = drift(r, 0.55);
  sway(d, sr, (t) => (t < 0.4 ? 1 : 0.35 + 0.9 * rumble(t)) * lerp(1, 0.35 + 1.1 * swell(t), smooth(0.3, 1.4, t)) * line([[0, 1], [6, 0.85], [15, 0]])(t));
  filter(d, sr, 'peaking', 230, 0.7, 4); // 小さなスピーカーでも、轟きが聞こえる所
  peak(d, 1);
  yield;
  // 裂ける音: 本鳴りの少し前から、細かい割れが詰まっていく
  const crack = new Float32Array(Math.round(1.6 * sr));
  for (let i = 0; i < 300; i++) {
    const t = 0.02 + 1.1 * r() ** 1.7, k = r() ** 2 * Math.exp(-Math.max(0, t - 0.12) * 3.4);
    ring(crack, sr, t, [[pickLog(r, 700, 4200), 1, pick(r, 0.004, 0.016)]], k * (r() < 0.5 ? -1 : 1));
  }
  const tear = white(new Float32Array(crack.length), r), gust = drift(r, 38);
  filter(filter(tear, sr, 'highpass', 800), sr, 'lowpass', 5200);
  shape(tear, sr, (t) => (t < 0.03 ? t / 0.03 : Math.exp(-(t - 0.03) * 4.2)) * (0.15 + 1.5 * gust(t) ** 3));
  add(crack, tear, sr, 0, 0.6);
  add(d, ends(crack, sr, 0.004, 0.3), sr, 0, 0.66);
  yield;
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(1.6 * d[i]); // 大きな所をつぶす
  return peak(ends(d, sr, 0.004, 0.8), 0.95);
}));
/** 遠い雷 1 つ: こもった低い唸りだけ。 */
const kaminariFar = [1, 2, 3].map((n) => wave(`kaminari-far-${n}`, 16, 0.25, 160 + n, function* (d, sr, r) {
  yield* roll(d, sr, r, [3200, 4300, 2600][n - 1], false);
  press(d, sr, 0.55, 0.6);
  filter(d, sr, 'lowpass', 300, 0.6);
  filter(d, sr, 'peaking', 150, 0.7, 5);
  yield;
  const swell = drift(r, 0.5), rumble = drift(r, 4.6);
  sway(d, sr, (t) => smooth(0, 0.7, t) * (1 - smooth(8, 16, t)) * (0.2 + 1.1 * swell(t)) * (0.45 + 0.8 * rumble(t)));
  peak(d, 1);
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(1.8 * d[i]);
  return peak(ends(d, sr, 0.05, 0.8), 0.9);
}));

/**
 * 雷鳴。when は、光った時刻。遠さ dist（m）の分だけ遅れて鳴る（1 km で約 3 秒）。1.6 km より遠ければ、こもった唸りだけ。
 */
export function playThunder(ctx, out, when, { dist = 700, seed = 1, gain = 1 } = {}) {
  const near = dist < 1600, list = near ? kaminariNear : kaminariFar, r = dice(seed), w = list[Math.floor(r() * list.length)];
  const k = near ? clamp(620 / dist, 0.42, 1) : clamp(1900 / dist, 0.25, 0.75);
  return shot(ctx, out, w, when + late(dist), { gain: gain * k, rate: pick(r, 0.93, 1.05) });
}
/** 夕立の稲妻（storm.js の boltsOf の 1 つ）の、遠さ（m）。空が光るだけの遠い物は 2.4〜5 km、稲妻の見える物は 0.45〜1.4 km。 */
export function boltDistance(b) {
  const r = dice(Math.round(b.seed * 1000));
  return b.far ? pickLog(r, 2400, 5000) : pickLog(r, 450, 1400);
}

// ---------------------------------------------------------------- 水

/** 泡の群れ。1 秒に rate 個、半径 a〜b（m）を、小さい物ほど多く（1/半径^slope）。強さは、まれに強い（power が大きいほど、まれ）。big = 大きい泡ほど強くなる割合。 */
function* brook(d, sr, r, { sec, rate, a, b, slope, power, big = 1.15, rise = 0 }) {
  const n = Math.round(sec * rate), e = 1 - slope;
  for (let i = 0; i < n; i++) {
    const u = r(), radius = Math.abs(e) < 1e-6 ? a * (b / a) ** u : (a ** e + u * (b ** e - a ** e)) ** (1 / e);
    const deep = r() ** power;
    bubble(d, sr, r() * sec, radius, deep * (radius / 0.003) ** big, rise && deep > 0.75 ? rise : 0);
    if (i % 700 === 699) yield;
  }
}
/** 堀や用水の、ゆるい流れ。 */
const mizuNagare = wave('mizu-nagare', 11 + 0.5, 0.5, 171, function* (d, sr, r) {
  yield* brook(d, sr, r, { sec: 11.4, rate: 1500, a: 0.0005, b: 0.0046, slope: 1.9, power: 5, big: 0.55, rise: 0.1 });
  const hush = filter(filter(white(new Float32Array(d.length), r), sr, 'bandpass', 1500, 0.5), sr, 'lowpass', 3200), swell = drift(r, 0.7);
  sway(hush, sr, (t) => 0.1 + 0.16 * swell(t));
  add(d, hush, sr);
  return even(seam(d, sr, 0.5), 0.11);
});
/** 堰の落ち口。 */
const mizuSeki = wave('mizu-seki', 8 + 0.6, 0.5, 173, function* (d, sr, r) {
  yield* brook(d, sr, r, { sec: 8.5, rate: 3000, a: 0.0005, b: 0.0095, slope: 1.5, power: 5, big: 0.45, rise: 0.1 });
  const fall = white(new Float32Array(d.length), r), swell = drift(r, 1.3);
  filter(filter(fall, sr, 'lowpass', 3400, 0.5), sr, 'highpass', 240, 0.5);
  yield;
  sway(fall, sr, (t) => 0.5 + 0.28 * swell(t));
  add(d, fall, sr);
  return even(seam(d, sr, 0.6), 0.15);
});
/** 橋の下。流れの音が、橋板と石垣の間で響く。 */
const mizuHashi = wave('mizu-hashi', 9 + 0.5, 0.5, 179, function* (d, sr, r) {
  yield* brook(d, sr, r, { sec: 9.4, rate: 420, a: 0.0009, b: 0.0085, slope: 1.3, power: 6, rise: 0.1 });
  const list = [];
  for (let t = 0.007, k = 0.62; k > 0.05; t += pick(r, 0.007, 0.017), k *= 0.83) list.push([t, k * (r() < 0.5 ? -1 : 1), 2400]);
  echo(d, sr, list.slice(0, 13));
  yield;
  filter(d, sr, 'peaking', 260, 1.4, 7);
  filter(d, sr, 'lowpass', 4200, 0.6);
  return even(seam(d, sr, 0.5), 0.11);
});
/** 沼のさざ波。岸の杭や舟に、水が寄せては返る。 */
const mizuNuma = wave('mizu-numa', 14 + 0.5, 0.5, 181, function* (d, sr, r) {
  for (let q = 0; q < 5; q++) {
    const gap = pick(r, 1.5, 2.6), loud = pick(r, 0.35, 1);
    for (let t = r() * gap; t < 14; t += gap * pick(r, 0.8, 1.25)) {
      const k = loud * pick(r, 0.45, 1), wash = white(new Float32Array(Math.round(0.5 * sr)), r), long = pick(r, 0.1, 0.2);
      sweep(wash, sr, 'bandpass', (u) => 520 + 900 * Math.exp(-u * 9), 0.8);
      filter(wash, sr, 'lowpass', 2300, 0.6);
      shape(wash, sr, (u) => smooth(0, long, u) * Math.exp(-Math.max(0, u - long) * 13));
      add(d, wash, sr, t, 0.24 * k);
      for (let i = 0, n = 2 + Math.floor(4 * r()); i < n; i++) bubble(d, sr, t + long * pick(r, 0.6, 2.2), pickLog(r, 0.0022, 0.0062), 0.34 * k * r(), r() < 0.5 ? 0.1 : 0);
    }
    yield;
  }
  return even(seam(d, sr, 0.5), 0.07);
});
export const WATER = { nagare: mizuNagare, seki: mizuSeki, hashi: mizuHashi, numa: mizuNuma };

/** 水。kind = nagare（ゆるい流れ）・seki（堰の落ち口）・hashi（橋の下）・numa（沼のさざ波）。set({ level, wind }): 沼は、風で強まる。 */
export function makeWater(ctx, { kind = 'nagare', seed = 1, level = 1, wind = 0.2, at = null } = {}) {
  const numa = kind === 'numa';
  return layers(ctx, [{
    w: WATER[kind],
    gain: (p) => p.level * (numa ? 0.55 + 1.7 * p.wind : 1),
    ...(numa ? { rate: (p) => 0.9 + 0.35 * p.wind } : null),
  }], { level, wind }, { seed, soft: 0.4, at });
}

/** 前もって作っておく波形（季節と所に合わせて、sound.js が選ぶ）。 */
export const AIR = {
  wind: [kazeUnari, kazeEda, kazeHa, kazeSukima, kazeMimi],
  rain: [ameMabara, ameTsuchi, ameYane, ameNoki],
  kasa: [ameKasa],
  thunder: [...kaminariNear, ...kaminariFar],
  water: Object.values(WATER),
};
