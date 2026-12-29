// 町の人のしぐさの音（演出。館林で録った音や、記録で確かめた音ではない）: 竹ぼうき・煤竹・雪かき・雪玉・ネツキの棒・タケナンゴの竹べら・手鞠・水鉄砲・洗い物・研ぎ・やすり・小刀・藍がめ・錫杖。
// 作り方は sound_work.js と同じ（1 回分の音を、少しずつ違う何通りか作っておき、鳴らすたびに選ぶ）。鳴らす時刻は sound_deeds.js が、人の動きから求める。
import { add, dice, drift, echo, ends, filter, pick, pickLog, punch, ring, shape, shot, sweep, wave, white } from './sound_kit.js';
import { bubble } from './sound_air.js';
import { STREET, choose, grit, scuff, thud } from './sound_work.js';

const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
/** こする音の素: 手の速さ（始めと終わりが 0、まん中が 1）に合わせて、高さと大きさの動く雑音。lo〜hi = 遅いときと速いときの、まん中の高さ Hz・rough = 1 秒のむらの数・deep = むらの深さ・early = 山の早さ（1 = まん中。小さいほど、始めが強い）。 */
function rub(d, sr, r, at, len, gain, lo, hi, { q = 0.7, rough = 30, deep = 0.65, pow = 1.4, early = 1 } = {}) {
  const b = white(new Float32Array(Math.round(len * sr)), r), v = (t) => Math.sin(Math.PI * Math.min(1, t / len) ** early) ** 0.8, jag = drift(r, rough);
  sweep(b, sr, 'bandpass', (t) => lo + (hi - lo) * v(t), q);
  shape(b, sr, (t) => v(t) ** pow * (1 - deep + 2 * deep * jag(t) ** 2));
  return add(d, b, sr, at, gain);
}

/**
 * こすれる物の鳴りの帯が、こする所の移るのにつれて動く音（刃と砥石・やすり）。bands = [[始めの高さ Hz, 終わりの高さ, 強さ, 鋭さ], …]・env(u) は大きさ（u = 0〜1）。
 * 頭には、当たる音が付く。帯が動かないと、ただの「しゃー」という雑音に聞こえる（本物の研ぎの録音と比べた。docs/sound.md）。
 */
function glide(d, sr, r, at, len, bands, env, grain = 40) {
  const jag = drift(r, grain), all = new Float32Array(Math.round(len * sr));
  for (const [f0, f1, k, q] of bands) add(all, sweep(white(new Float32Array(all.length), r), sr, 'bandpass', (t) => f0 * (f1 / f0) ** (t / len), q), sr, 0, k);
  shape(all, sr, (t) => env(t / len) * (0.55 + 0.9 * jag(t) ** 2));
  return add(d, all, sr, at);
}
/** 物そのものの鳴り: こする音 d を、いくつかの高さで響かせて足す。modes = [[高さ Hz, 強さ, 鋭さ], …]。 */
function body(d, sr, modes, gain = 1) {
  const dry = d.slice();
  for (const [f, k, q] of modes) add(d, filter(dry.slice(), sr, 'bandpass', f, q), sr, 0, gain * k);
  return d;
}
/** 水のしぶき。at から len 秒の間に count 粒（高く短い粒と、泡）。 */
function spray(d, sr, r, at, len, count, gain, lo = 1400, hi = 9000) {
  for (let i = 0; i < count; i++) {
    const t = at + len * r() ** 1.4;
    ring(d, sr, t, [[pickLog(r, lo, hi), 1, pickLog(r, 0.002, 0.007)]], gain * r() ** 2.6, 0.00004);
    if (r() < 0.4) bubble(d, sr, t, pickLog(r, 0.0008, 0.0034), 0.6 * gain * r() ** 2, 0.1);
  }
  return d;
}

/** 竹ぼうきのひと掃き。竹の枝先の束が土をかき、砂と小石が転がる。 */
const houki = many(4, (n) => wave(`houki-${n}`, 0.8, 1, 900 + n, (d, sr, r) => {
  const len = pick(r, 0.4, 0.5), hit = (u) => Math.min(1, u * 22) * (0.5 + 0.9 * u) * Math.min(1, (1 - u) * 7); // 土に当たってすぐ鳴り、振り抜く手前がいちばん強い
  glide(d, sr, r, 0.003, len, [[2100, 3300, 1, 0.55], [4300, 6200, 1, 0.6], [900, 1300, 0.45, 0.7]], hit, 34);
  filter(d, sr, 'lowpass', 9500, 0.6);
  grit(d, sr, r, 0.06, 0.62, 90, 0.4, 1500, 9000, 0.002, 0.007); // 転がる砂と小石
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.001, 0.1), sr, 0.12);
}));
/** 煤竹のひと振り。笹の葉が、軒の板をなでる。 */
const sasa = many(3, (n) => wave(`sasa-${n}`, 1.3, 1, 904 + n, (d, sr, r) => {
  rub(d, sr, r, 0.004, 1.15, 1, 3400, 7200, { q: 0.55, rough: 30, deep: 0.5 });
  grit(d, sr, r, 0.05, 1.05, 160, 0.2, 2600, 11000, 0.001, 0.003);
  return punch(ends(d, sr, 0.004, 0.12), sr, 0.07);
}));

/** 木の鋤で、雪を押して集める 3 秒。へらの下で、雪の粒が砕けて滑る。 */
const yukikaki = many(3, (n) => wave(`yukikaki-${n}`, 3.05, 1, 908 + n, (d, sr, r) => {
  rub(d, sr, r, 0.004, 2.95, 1, 1500, 3600, { q: 0.55, rough: 22, deep: 0.4, pow: 1 });
  rub(d, sr, r, 0.004, 2.95, 0.4, 260, 620, { q: 0.7, rough: 9, deep: 0.5, pow: 1 });
  grit(d, sr, r, 0.05, 2.85, 900, 0.3, 1800, 9000, 0.0015, 0.005); // 雪の粒が砕ける
  return punch(ends(d, sr, 0.01, 0.1), sr, 0.12);
}));
/** 放った雪のかたまりが、脇の雪の山に落ちる。 */
const yukidosa = many(3, (n) => wave(`yukidosa-${n}`, 0.62, 0.5, 912 + n, (d, sr, r) => {
  thud(d, sr, 0.002, 1.5, pick(r, 74, 90), 0.09, 0.0075);
  scuff(d, sr, r, 0.003, 0.2, 0.33, 150, 700, 0.7);
  grit(d, sr, r, 0.03, 0.34, 50, 0.055, 1300, 5000, 0.003, 0.008);
  echo(d, sr, STREET.slice(0, 2));
  return punch(ends(d, sr, 0.0008, 0.08), sr, 0.16);
}));
/** 雪玉が当たって、砕ける。 */
const yukidama = many(4, (n) => wave(`yukidama-${n}`, 0.36, 1, 916 + n, (d, sr, r) => {
  thud(d, sr, 0.002, 0.75, pick(r, 135, 170), 0.04, 0.006);
  scuff(d, sr, r, 0.002, 0.07, 0.85, 480, 3200, 0.6);
  grit(d, sr, r, 0.02, 0.24, 30, 0.16, 1800, 7000, 0.002, 0.006);
  return punch(ends(d, sr, 0.0006, 0.06), sr, 0.15);
}));

/** ネツキ: 先のとがった棒が、土に刺さる。 */
const kui = many(4, (n) => wave(`kui-${n}`, 0.45, 0.5, 921 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.08);
  thud(d, sr, 0.002, 1, 98 * p, 0.05, 0.005);
  ring(d, sr, 0.002, [[318 * p, 1, 0.05], [640 * p, 0.6, 0.034], [1130 * p, 0.35, 0.02]], 0.62, 0.0011);
  scuff(d, sr, r, 0.003, 0.06, 0.32, 380, 2000, 0.5);
  echo(d, sr, STREET.slice(0, 2));
  return punch(ends(d, sr, 0.0006, 0.06), sr, 0.17);
}));
/** 棒が棒に当たって、倒す。 */
const kachi = many(3, (n) => wave(`kachi-${n}`, 0.4, 1, 926 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.08);
  for (const [at, k] of [[0.001, 1], [pick(r, 0.05, 0.08), 0.35]]) ring(d, sr, at, [[1040 * p, 1, 0.045], [1870 * p, 0.7, 0.032], [3120 * p, 0.42, 0.02], [4900 * p, 0.2, 0.012]], k, 0.00018);
  echo(d, sr, STREET.slice(0, 3));
  return punch(ends(d, sr, 0.0003, 0.05), sr, 0.18);
}));
/** タケナンゴ: 4 本の竹べらが、手の甲や莚の上で触れ合う。 */
const take = many(4, (n) => wave(`take-${n}`, 0.36, 1, 930 + n, (d, sr, r) => {
  for (let i = 0, t = 0.002; i < 7; i++, t += pick(r, 0.007, 0.034)) {
    const f = pickLog(r, 1650, 2700);
    ring(d, sr, t, [[f, 1, 0.024], [f * 2.71, 0.5, 0.014], [f * 5.1, 0.2, 0.008]], pick(r, 0.4, 1) * 0.82 ** i, 0.00012);
  }
  return punch(ends(d, sr, 0.0004, 0.04), sr, 0.13);
}));
/** 手鞠が、土の上で弾む。糸を巻いた芯の、軽くこもった音。 */
const temari = many(4, (n) => wave(`temari-${n}`, 0.34, 0.5, 935 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.07);
  ring(d, sr, 0.002, [[168 * p, 1, 0.06], [282 * p, 0.55, 0.045], [430 * p, 0.32, 0.03], [760 * p, 0.14, 0.018]], 1, 0.0028);
  scuff(d, sr, r, 0.002, 0.024, 0.22, 420, 2100, 0.4);
  return punch(ends(d, sr, 0.0006, 0.05), sr, 0.16);
}));
/** 水鉄砲。竹の筒の口から水が飛び出し、土に散る。 */
const mizudeppo = many(3, (n) => wave(`mizudeppo-${n}`, 0.95, 1, 940 + n, (d, sr, r) => {
  rub(d, sr, r, 0.002, 0.42, 0.55, 3800, 7600, { q: 0.5, rough: 50, deep: 0.35, pow: 0.7 });
  spray(d, sr, r, 0.05, 0.4, 130, 0.55, 2200, 11000);
  spray(d, sr, r, 0.2, 0.68, 110, 0.75);
  return punch(ends(d, sr, 0.003, 0.1), sr, 0.1);
}));

/** たらいの洗い物を、押して引く（ひと往復 0.62 秒）。水が寄せ、布がこすれる。 */
const arai = many(5, (n) => wave(`arai-${n}`, 0.74, 1, 944 + n, (d, sr, r) => {
  for (const [at, k] of [[0.004, 1], [0.31 * pick(r, 0.95, 1.06), 0.7]]) {
    rub(d, sr, r, at, 0.3, 0.42 * k, 260, 620, { rough: 14, deep: 0.45, pow: 1.2, early: 0.7 }); // 寄せる水
    rub(d, sr, r, at + 0.01, 0.24, 0.32 * k, 1300, 3000, { q: 0.5, rough: 20, deep: 0.5, early: 0.7 }); // 布と、水の面
    for (let i = 0; i < 26; i++) bubble(d, sr, at + 0.02 + 0.28 * r(), pickLog(r, 0.0011, 0.0062), 0.6 * k * r() ** 2, 0.1);
    spray(d, sr, r, at + 0.03, 0.27, 90, 0.8 * k, 900, 7000);
  }
  return punch(ends(d, sr, 0.006, 0.08), sr, 0.13);
}));
/** 刀を研ぐ 1 送り。濡れた砥石の上を、刃が滑る。 */
const togi = many(4, (n) => wave(`togi-${n}`, 0.55, 1, 950 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.06);
  glide(d, sr, r, 0.003, pick(r, 0.36, 0.42), [[3000 * p, 5400 * p, 1.5, 6], [5300 * p, 8700 * p, 1.7, 7], [7600 * p, 10800 * p, 0.9, 7], [4200, 7000, 0.5, 0.7], [1500, 2100, 0.35, 2]], (u) => Math.min(1, u * 30) * (0.75 + 0.5 * u) * Math.min(1, (1 - u) * 6));
  ring(d, sr, 0.002, [[2600 * p, 1, 0.01], [5100 * p, 0.8, 0.007]], 0.5, 0.00006); // 刃が石に着く
  return punch(ends(d, sr, 0.0005, 0.05), sr, 0.09);
}));
/** やすりの 1 こすり。目が 1 つずつ当たって、細かく鳴る。 */
const yasuri = many(4, (n) => wave(`yasuri-${n}`, 0.42, 1, 955 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.06), len = pick(r, 0.26, 0.32), env = (u) => Math.min(1, u * 25) * (1 - 0.35 * u) * Math.min(1, (1 - u) * 6);
  glide(d, sr, r, 0.003, len, [[1500 * p, 2150 * p, 1.4, 6], [2900 * p, 4100 * p, 1.6, 7], [4700 * p, 6500 * p, 1, 6], [2600, 3800, 0.4, 0.7]], env, 30);
  for (let t = 0.004; t < len; t += pick(r, 0.002, 0.006)) ring(d, sr, t, [[pickLog(r, 1700, 9000), 1, 0.003]], 0.3 * env(t / len) * r() ** 2, 0.00005); // 目が 1 つずつ当たる
  return punch(ends(d, sr, 0.0008, 0.05), sr, 0.11);
}));
/** 小刀で木を削る。薄い屑が、裂けて離れる。 */
const kogatana = many(4, (n) => wave(`kogatana-${n}`, 0.42, 1, 960 + n, (d, sr, r) => {
  const len = pick(r, 0.22, 0.29);
  for (let t = 0.003; t < len; t += pick(r, 0.0015, 0.007)) ring(d, sr, t, [[pickLog(r, 1300, 6500), 1, 0.003]], pick(r, 0.1, 1) * Math.sin((Math.PI * t) / len), 0.0001); // 繊維が、続けて裂ける
  rub(d, sr, r, 0.003, len, 0.3, 2600, 5400, { q: 0.8, rough: 24, deep: 0.4 });
  body(d, sr, [[620, 0.7, 6], [1340, 0.9, 8], [2500, 0.7, 9]], 1.2);
  return punch(ends(d, sr, 0.003, 0.05), sr, 0.08);
}));
/** 藍がめから布を引き上げる。水がなだれ、しずくが続く。 */
const ai = many(3, (n) => wave(`ai-${n}`, 1.75, 1, 965 + n, (d, sr, r) => {
  rub(d, sr, r, 0.004, 0.62, 0.7, 280, 760, { rough: 16, deep: 0.45, pow: 1 });
  spray(d, sr, r, 0.1, 0.9, 90, 0.5);
  for (let i = 0; i < 60; i++) { const t = 0.08 + 1.5 * r() ** 1.7; bubble(d, sr, t, pickLog(r, 0.0013, 0.0062), 0.7 * (1 - t / 1.75) * r() ** 1.4, 0.1); }
  return punch(ends(d, sr, 0.006, 0.15), sr, 0.13);
}));

/** 錫杖を突く。頭の 6 つの環が触れ合って、しゃらんと鳴る。 */
const shakujo = many(4, (n) => wave(`shakujo-${n}`, 1.35, 1, 970 + n, (d, sr, r) => {
  thud(d, sr, 0.002, 0.16, 135, 0.05, 0.004);
  for (let i = 0, t = 0.003; i < 11; i++, t += pick(r, 0.009, 0.055)) {
    const p = pick(r, 0.92, 1.1);
    ring(d, sr, t, [[2380 * p, 0.45, 0.55], [3520 * p, 1, 0.48], [5260 * p, 0.75, 0.33], [7700 * p, 0.42, 0.2], [10300 * p, 0.2, 0.11]], (i ? 0.75 : 1) * pick(r, 0.25, 1) * 0.86 ** i, 0.00005);
  }
  echo(d, sr, STREET);
  return punch(ends(d, sr, 0.0004, 0.2), sr, 0.12);
}));

/** 前もって作っておく波形。 */
export const SHIGUSA = { houki, sasa, yukikaki, yukidosa, yukidama, kui, kachi, take, temari, mizudeppo, arai, togi, yasuri, kogatana, ai, shakujo };
/** しぐさの音を 1 度鳴らす。name = 上の表の名・gain = 大きさ・dur = ここで切る秒。 */
export const playShigusa = (name) => (ctx, out, when, { gain = 1, seed = 1, dur = null } = {}) =>
  shot(ctx, out, choose(SHIGUSA[name], seed), when, { gain: gain * pick(dice(seed + 3), 0.82, 1.05), rate: pick(dice(seed + 5), 0.95, 1.05), dur, tail: 0.05 });
