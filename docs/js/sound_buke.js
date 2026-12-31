// 武家の屋敷の中の音（演出。館林で録った音や、記録で確かめた音ではない）: 竹刀・木刀・素振り・弓の弦・矢が刺さる・薪割り・糸車・釣瓶・碁石・鍔鳴り・狂言の稽古（足拍子・扇）・字突き棒・洗い張りと菜摘み。
// 作り方は sound_work.js と同じ（1 回分の音を、少しずつ違う何通りか作っておき、鳴らすたびに選ぶ）。鳴らす時刻は sound_deeds.js が、人の動きから求める。琴と鍬は sound_tales.js の物を使う。
// 掛け声・気合・素読の声は、作らない。高さや長さの目安は docs/sound.md の「目安の出どころ」。
import { add, dice, drift, echo, ends, filter, pick, pickLog, punch, ring, shape, shot, smooth, sweep, wave, white } from './sound_kit.js';
import { bubble } from './sound_air.js';
import { choose, creak, scuff, thud } from './sound_work.js';

const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const noise = (sec, sr, r) => white(new Float32Array(Math.max(8, Math.round(sec * sr))), r);
/** 屋敷の内の照り返し（板塀と、家の壁。往還より近く、弱い）。 */
const YARD = [[0.024, 0.13, 2600], [0.055, 0.08, 1800], [0.093, 0.045, 1300]];

/**
 * 竹刀が、面や胴に当たる。4 枚の竹のへらが、わずかにずれて触れ合い、布と革の面が受ける。
 * 当たってから 4 ミリ秒ほどで山になり、はじめの 30 ミリ秒は高い成分、あとは低い成分だけが残る。いちばん強いのは 250 Hz のあたりで、3 kHz まで広がる（面を打つ音を測った 2 つの論文）。
 */
const shinai = many(5, (n) => wave(`shinai-${n}`, 0.42, 1, 1301 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.07);
  for (let i = 0, t = 0.001; i < 4; i++, t += pick(r, 0.0008, 0.0034)) // 4 枚のへら
    ring(d, sr, t, [[820 * p * pick(r, 0.95, 1.05), 0.8, 0.045], [1420 * p * pick(r, 0.95, 1.05), 0.7, 0.036], [2150 * p * pick(r, 0.94, 1.06), 0.8, 0.03], [2980 * p, 0.42, 0.02], [4300 * p, 0.2, 0.012]], 2.2 * pick(r, 0.45, 1) * (i ? 0.6 : 1), 0.00006);
  const slap = noise(0.12, sr, r);
  filter(filter(slap, sr, 'highpass', 420, 0.6), sr, 'lowpass', 3600, 0.6);
  shape(slap, sr, (t) => Math.min(1, t / 0.0035) * Math.exp(-t / 0.011));
  add(d, slap, sr, 0.0005, 3.4);
  ring(d, sr, 0.0015, [[248 * p, 1, 0.1], [415 * p, 0.5, 0.07], [152 * p, 0.5, 0.11]], 1.3, 0.0009); // 面の、布と中の詰め物
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.0004, 0.06), sr, 0.2);
}));

/** 樫の木刀どうしが当たる。詰まった堅い木の棒なので、高い所までまっすぐ鳴って、短く切れる。 */
const bokuto = many(4, (n) => wave(`bokuto-${n}`, 0.5, 1, 1311 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.06);
  for (const [q, at, k] of [[p, 0.001, 1], [p * pick(r, 1.05, 1.12), 0.0016, 0.75]]) // 2 本は、長さも太さも少し違う
    ring(d, sr, at, [[318 * q, 0.5, 0.07], [640 * q, 0.9, 0.085], [1070 * q, 1, 0.08], [1610 * q, 0.75, 0.062], [2260 * q, 0.55, 0.046], [3050 * q, 0.36, 0.032], [3980 * q, 0.2, 0.022], [5200 * q, 0.12, 0.015]], k, 0.00016);
  if (r() < 0.45) ring(d, sr, pick(r, 0.045, 0.075), [[660 * p, 0.8, 0.05], [1130 * p, 1, 0.04], [2300 * p, 0.5, 0.024]], 0.3, 0.0003); // はね返って、もう 1 度触れる
  thud(d, sr, 0.001, 0.4, 118, 0.05, 0.0024);
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.0003, 0.08), sr, 0.19);
}));

/** 素振り: 木刀が風を切る「ひゅっ」。振り下ろすほど速く、止める手前がいちばん高い。 */
const suburi = many(4, (n) => wave(`suburi-${n}`, 0.34, 1, 1321 + n, (d, sr, r) => {
  const len = pick(r, 0.2, 0.26), p = pick(r, 0.92, 1.1), b = noise(len, sr, r), jag = drift(r, 45),
    v = (t) => smooth(0, 0.72 * len, t) * (1 - smooth(0.8 * len, len, t));
  filter(sweep(b, sr, 'bandpass', (t) => (260 + 720 * v(t)) * p, 1.7), sr, 'lowpass', 2400, 0.6);
  shape(b, sr, (t) => v(t) ** 2.2 * (0.8 + 0.4 * jag(t)));
  add(d, b, sr, 0.002, 1);
  return punch(ends(d, sr, 0.004, 0.05), sr, 0.09);
}));

/**
 * 弓の弦（弦音）。矢が離れて、弦が弓の姫反りを打って鳴る。はじめの 50 ミリ秒は 2 kHz のあたりに山があり、よい射では 1.5〜2 kHz の音が、澄んで長く続く（弦音を測った論文）。
 */
const tsuru = many(4, (n) => wave(`tsuru-${n}`, 0.75, 1, 1331 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.05);
  ring(d, sr, 0.001, [[1840 * p, 1, 0.42, 3, 0.25], [2010 * p, 0.55, 0.2], [2790 * p, 0.28, 0.12], [3690 * p, 0.22, 0.16], [5540 * p, 0.08, 0.07], [930 * p, 0.32, 0.16]], 1, 0.00008);
  ring(d, sr, 0.001, [[128 * p, 1, 0.12], [236 * p, 0.6, 0.08], [402 * p, 0.35, 0.05]], 0.85, 0.0014); // 竹の弓の胴が、元へ返る
  const b = noise(0.05, sr, r);
  filter(filter(b, sr, 'highpass', 700, 0.6), sr, 'lowpass', 5200, 0.6);
  shape(b, sr, (t) => Math.min(1, t / 0.0008) * Math.exp(-t / 0.007));
  add(d, b, sr, 0.0006, 0.55);
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.0004, 0.12), sr, 0.17);
}));

/** 矢が、巻藁や安土に刺さる。藁の束を貫く、こもった「とすっ」（200 Hz のあたりがいちばん強く、17 ミリ秒で 10 分の 1 になる。藁の的の録音）。 */
const ya = many(4, (n) => wave(`ya-${n}`, 0.4, 1, 1341 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.08);
  ring(d, sr, 0.001, [[202 * p, 1, 0.052], [232 * p, 0.6, 0.05], [288 * p, 0.45, 0.045], [118 * p, 0.45, 0.06]], 1.7, 0.0008);
  const b = noise(0.06, sr, r);
  filter(filter(b, sr, 'highpass', 520, 0.6), sr, 'lowpass', 3400, 0.6);
  shape(b, sr, (t) => Math.min(1, t / 0.001) * Math.exp(-t / 0.0085));
  add(d, b, sr, 0.0003, 3.6); // 藁がこすれる
  ring(d, sr, 0.002, [[1330 * p, 0.6, 0.05], [2650 * p, 0.3, 0.025]], 0.8, 0.0001); // 残った矢の柄が震える
  echo(d, sr, YARD.slice(0, 2));
  return punch(ends(d, sr, 0.0005, 0.05), sr, 0.17);
}));
/** 矢が、紙を張った的を射抜く「ぱんっ」。木の枠に張った紙が、太鼓のように鳴る。 */
const mato = many(3, (n) => wave(`mato-${n}`, 0.4, 1, 1346 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.07);
  ring(d, sr, 0.001, [[335 * p, 1, 0.06], [534 * p, 0.8, 0.05], [717 * p, 0.6, 0.042], [1010 * p, 0.45, 0.034], [1490 * p, 0.3, 0.026]], 1.3, 0.0003);
  const b = noise(0.05, sr, r);
  filter(b, sr, 'highpass', 900, 0.6);
  shape(b, sr, (t) => Math.min(1, t / 0.0004) * Math.exp(-t / 0.006));
  add(d, b, sr, 0.0002, 0.9); // 紙が裂ける
  thud(d, sr, 0.012, 0.5, 105, 0.05, 0.004); // すぐ後ろの、安土の砂に止まる
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.0003, 0.05), sr, 0.2);
}));

/**
 * 薪割り。斧の刃が入る詰まった音（350〜950 Hz が強く、11 ミリ秒で 10 分の 1 になる。丸太に斧を打つ録音）と、割れて開く「ぱかっ」、倒れた 2 つが土と台に当たる音。
 */
const maki = many(4, (n) => wave(`maki-${n}`, 0.85, 1, 1351 + n, (d, sr, r) => {
  const p = pick(r, 0.92, 1.08);
  ring(d, sr, 0.001, [[362 * p, 0.9, 0.042], [545 * p, 0.8, 0.036], [782 * p, 1, 0.034], [954 * p, 0.8, 0.03], [1360 * p, 0.4, 0.024], [2100 * p, 0.18, 0.014]], 1.2, 0.0004);
  thud(d, sr, 0.001, 0.9, 74, 0.06, 0.003); // 台の丸太と、地面
  for (let i = 0; i < 9; i++) ring(d, sr, 0.004 + 0.03 * r() ** 1.5, [[pickLog(r, 900, 3600), 1, 0.007]], 0.5 * r(), 0.00008); // 木の目が裂ける
  ring(d, sr, 0.022, [[610 * p, 1, 0.06], [1010 * p, 0.7, 0.04], [1590 * p, 0.35, 0.028]], 0.75, 0.0005); // 割れた面が離れて鳴る
  for (const [at, k] of [[pick(r, 0.2, 0.27), 0.5], [pick(r, 0.27, 0.36), 0.38], [pick(r, 0.37, 0.48), 0.18]]) { // 倒れて、転がる
    const q = p * pick(r, 0.85, 1.25);
    ring(d, sr, at, [[520 * q, 1, 0.05], [905 * q, 0.7, 0.035], [1480 * q, 0.35, 0.022]], k, 0.0007);
    thud(d, sr, at, 0.55 * k, 105, 0.045, 0.004);
  }
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.0004, 0.08), sr, 0.22);
}));

/** 糸車のひと回り。木の軸のきしみと、つむの細かいうなり。輪の竹が、支えに触れて、ことことと鳴る。 */
const ito = many(3, (n) => wave(`ito-${n}`, 1.3, 1, 1361 + n, (d, sr, r) => {
  const len = 1.2, hum = noise(len, sr, r), slow = drift(r, 7), f = pick(r, 232, 262);
  sweep(hum, sr, 'bandpass', (t) => f * (1 + 0.12 * Math.sin((Math.PI * t) / len)), 9);
  shape(hum, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.6 * (0.6 + 0.6 * slow(t)));
  add(d, hum, sr, 0.002, 1.6);
  const air = noise(len, sr, r);
  filter(filter(air, sr, 'bandpass', 900, 0.8), sr, 'lowpass', 2300, 0.6);
  shape(air, sr, (t) => Math.sin((Math.PI * t) / len) * (0.4 + 0.8 * slow(t)));
  add(d, air, sr, 0.002, 0.05);
  for (let i = 0; i < 6; i++) ring(d, sr, 0.05 + (len / 6.2) * i + 0.012 * r(), [[pick(r, 480, 560), 1, 0.022], [pick(r, 1180, 1420), 0.5, 0.012]], pick(r, 0.2, 0.42), 0.0005); // 竹の骨
  creak(d, sr, r, pick(r, 0.25, 0.5), 0.28, () => 26, [[640, 1, 0.02], [1180, 0.8, 0.014], [2100, 0.4, 0.008]], 0.2, 0.5);
  return punch(ends(d, sr, 0.03, 0.12), sr, 0.07);
}));

/** 釣瓶が、井戸の底の水に落ちて沈む。石の筒の中なので、こもって長く響く。 */
const tsurube = many(3, (n) => wave(`tsurube-${n}`, 1.6, 1, 1371 + n, (d, sr, r) => {
  scuff(d, sr, r, 0.002, 0.09, 0.8, 260, 1700, 0.4);
  thud(d, sr, 0.004, 0.7, 128, 0.09, 0.004);
  ring(d, sr, 0.003, [[430, 1, 0.06], [760, 0.6, 0.04]], 0.4, 0.0009); // 桶の胴
  for (let i = 0; i < 46; i++) bubble(d, sr, 0.03 + 0.85 * r() ** 1.6, pickLog(r, 0.0026, 0.013), 0.85 * r() ** 1.3, 0.1);
  echo(d, sr, [[0.031, 0.42, 1500], [0.064, 0.34, 1200], [0.104, 0.26, 950], [0.161, 0.2, 760], [0.238, 0.14, 620], [0.33, 0.09, 500]]); // 井戸の筒の照り返し
  return punch(ends(d, sr, 0.002, 0.3), sr, 0.16);
}));
/** 釣瓶の縄をたぐる 1 手。縄と竹がこすれ、桶からこぼれた水が、底で鳴る。 */
const taguru = many(4, (n) => wave(`taguru-${n}`, 0.7, 1, 1376 + n, (d, sr, r) => {
  const b = noise(0.3, sr, r), jag = drift(r, 36);
  filter(sweep(b, sr, 'bandpass', (t) => 520 + 760 * Math.sin((Math.PI * t) / 0.3), 0.9), sr, 'lowpass', 3000, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / 0.3) ** 1.3 * (0.3 + 1.1 * jag(t) ** 2));
  add(d, b, sr, 0.003, 0.7);
  creak(d, sr, r, 0.03, 0.2, () => 34, [[380, 1, 0.024], [820, 0.7, 0.016], [1450, 0.4, 0.01]], 0.4, 0.4);
  for (let i = 0; i < 9; i++) bubble(d, sr, 0.18 + 0.42 * r(), pickLog(r, 0.0014, 0.005), 0.5 * r() ** 1.5, 0.12); // こぼれる水
  return punch(ends(d, sr, 0.004, 0.1), sr, 0.09);
}));

/** 碁石を、盤に打つ「ぱちっ」。石の堅い音のあとに、榧の盤が、短くうなる。 */
const go = many(4, (n) => wave(`go-${n}`, 0.3, 1, 1391 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.07);
  ring(d, sr, 0.0008, [[2380 * p, 1, 0.014], [3720 * p, 0.8, 0.01], [5600 * p, 0.45, 0.007], [1510 * p, 0.6, 0.018]], 1, 0.00007);
  ring(d, sr, 0.001, [[412 * p, 1, 0.055], [688 * p, 0.6, 0.04], [236 * p, 0.45, 0.06]], 0.55, 0.0006);
  return punch(ends(d, sr, 0.0003, 0.04), sr, 0.13);
}));

/** 刀を納めきって、鍔が鯉口に当たる「ちん」。小さく澄んだ鉄の音と、鞘の口の木の受け。 */
const tsuba = many(3, (n) => wave(`tsuba-${n}`, 0.3, 1, 1401 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.06);
  ring(d, sr, 0.0008, [[2950 * p, 1, 0.11], [4680 * p, 0.7, 0.075], [7350 * p, 0.35, 0.04]], 1, 0.00004);
  ring(d, sr, 0.001, [[585 * p, 1, 0.032], [1010 * p, 0.6, 0.022]], 0.75, 0.0005);
  return punch(ends(d, sr, 0.0003, 0.05), sr, 0.1);
}));

/** 座敷の中の照り返し（襖と天井。庭より近い）。 */
const ROOM = [[0.009, 0.2, 2200], [0.017, 0.14, 1700], [0.029, 0.08, 1200]];
/** 狂言の足拍子「トン」。足袋の足が、畳の床を踏み鳴らす。根太に渡した床板が、低く太く鳴って、すぐ止まる。 */
const hyoshi = many(4, (n) => wave(`hyoshi-${n}`, 0.5, 1, 1411 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.06);
  thud(d, sr, 0.001, 1, 84 * p, 0.075, 0.0035);
  ring(d, sr, 0.001, [[128 * p, 1, 0.13], [193 * p, 0.7, 0.1], [287 * p, 0.42, 0.07], [446 * p, 0.2, 0.045], [690 * p, 0.09, 0.028]], 1.5, 0.0026);
  const b = noise(0.05, sr, r); // 足袋の底と、畳の目
  filter(filter(b, sr, 'highpass', 300, 0.6), sr, 'lowpass', 1500, 0.6);
  shape(b, sr, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.009));
  add(d, b, sr, 0, 0.9);
  echo(d, sr, ROOM);
  return punch(ends(d, sr, 0.0008, 0.08), sr, 0.19);
}));
/** 扇を閉じる「ぱちん」。竹の骨が、要のほうから、つぎつぎに重なって止まる。 */
const ogi = many(3, (n) => wave(`ogi-${n}`, 0.3, 1, 1415 + n, (d, sr, r) => {
  const p = pick(r, 0.95, 1.06), b = noise(0.1, sr, r);
  filter(filter(b, sr, 'highpass', 1500, 0.6), sr, 'lowpass', 6200, 0.6);
  shape(b, sr, (t) => smooth(0, 0.07, t) * (1 - smooth(0.085, 0.1, t)) * 0.7);
  add(d, b, sr, 0.001, 0.32); // 紙がたたまれる
  for (let i = 0; i < 9; i++) ring(d, sr, 0.022 + 0.066 * (i / 9) ** 0.7, [[pickLog(r, 2100, 4300), 1, 0.006]], 0.12 + 0.05 * i, 0.00006); // 骨が重なる
  ring(d, sr, 0.09, [[1180 * p, 1, 0.026], [1920 * p, 0.8, 0.018], [3150 * p, 0.55, 0.011]], 1.25, 0.00014);
  echo(d, sr, ROOM);
  return punch(ends(d, sr, 0.002, 0.05), sr, 0.12);
}));
/** 竹の棒（字突き棒）で、台を突く。中が空いた竹の短い響きを、やわらげる。 */
const tsue = many(4, (n) => wave(`tsue-${n}`, 0.3, 1, 1423 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.07);
  ring(d, sr, 0.001, [[402 * p, 1, 0.045], [655 * p, 0.6, 0.032], [1240 * p, 0.25, 0.018]], 1, 0.0013);
  thud(d, sr, 0.001, 0.16, 122 * p, 0.045, 0.0035);
  echo(d, sr, ROOM);
  return punch(ends(d, sr, 0.0008, 0.05), sr, 0.09);
}));

/** 濡れた布を振りさばく「ぱんっ」。布の端が返る所で、空気を打つ。 */
const pata = many(4, (n) => wave(`pata-${n}`, 0.5, 1, 1431 + n, (d, sr, r) => {
  const p = pick(r, 0.92, 1.08), at = 0.13, swish = noise(0.16, sr, r), snap = noise(0.07, sr, r);
  filter(sweep(swish, sr, 'bandpass', (t) => (320 + 900 * smooth(0, 0.14, t)) * p, 1.1), sr, 'lowpass', 2200, 0.6);
  shape(swish, sr, (t) => smooth(0, 0.13, t) * (1 - smooth(0.135, 0.16, t)));
  add(d, swish, sr, 0.001, 0.7);
  filter(filter(snap, sr, 'highpass', 380, 0.6), sr, 'lowpass', 3900, 0.6);
  shape(snap, sr, (t) => Math.min(1, t / 0.0012) * Math.exp(-t / 0.0095));
  add(d, snap, sr, at, 2.6);
  ring(d, sr, at, [[205 * p, 1, 0.05], [338 * p, 0.5, 0.035]], 0.7, 0.001);
  for (let i = 0; i < 5; i++) bubble(d, sr, at + 0.02 + 0.22 * r(), pickLog(r, 0.0012, 0.003), 0.18 * r(), 0.1); // 飛んだしずく
  echo(d, sr, YARD);
  return punch(ends(d, sr, 0.002, 0.08), sr, 0.17);
}));
/** 糊を含ませた刷毛を、張った布の上でひと筋引く。毛先が、布の目をなでる。 */
const hake = many(4, (n) => wave(`hake-${n}`, 0.75, 1, 1435 + n, (d, sr, r) => {
  const len = pick(r, 0.55, 0.65), b = noise(len, sr, r), jag = drift(r, 60);
  filter(filter(sweep(b, sr, 'bandpass', (t) => 1300 + 600 * Math.sin((Math.PI * t) / len), 1), sr, 'highpass', 450, 0.6), sr, 'lowpass', 2900, 0.7);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.7 * (0.55 + 0.7 * jag(t)));
  add(d, b, sr, 0.002, 1);
  return punch(ends(d, sr, 0.02, 0.06), sr, 0.07);
}));
/** 菜の茎を、指で折り取る「ぷちっ」。葉が触れ合う。 */
const tsumi = many(4, (n) => wave(`tsumi-${n}`, 0.26, 1, 1439 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.12);
  ring(d, sr, 0.001, [[1480 * p, 1, 0.012], [2520 * p, 0.7, 0.008], [640 * p, 0.6, 0.016]], 1, 0.0002);
  const b = noise(0.16, sr, r), jag = drift(r, 55);
  filter(filter(b, sr, 'highpass', 1300, 0.6), sr, 'lowpass', 4200, 0.7);
  shape(b, sr, (t) => smooth(0, 0.03, t) * (1 - smooth(0.06, 0.15, t)) * jag(t) ** 2);
  add(d, b, sr, 0.012, 0.4);
  return punch(ends(d, sr, 0.0006, 0.04), sr, 0.08);
}));

/** 前もって作っておく波形。 */
export const BUKE = { shinai, bokuto, suburi, tsuru, ya, mato, maki, ito, tsurube, taguru, go, tsuba, hyoshi, ogi, tsue, pata, hake, tsumi };
/** 武家の屋敷の音を 1 度鳴らす。name = 上の表の名・gain = 大きさ・dur = ここで切る秒。 */
export const playBuke = (name) => (ctx, out, when, { gain = 1, seed = 1, dur = null } = {}) =>
  shot(ctx, out, choose(BUKE[name], seed), when, { gain: gain * pick(dice(seed + 3), 0.84, 1.05), rate: pick(dice(seed + 5), 0.96, 1.04), dur, tail: 0.05 });
