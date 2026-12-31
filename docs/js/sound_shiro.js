// 城内の音（演出。館林で録った音や、記録で確かめた音ではない）: 城の仕事（鉄炮・扶持米の枡と俵・堀ざらい・石臼・松と竹・鎌・瓦）、御殿と登城（時の太鼓・算盤・紙・茶・雑巾・きせる・草履・台所・錠・社の鈴と大幣・橋板）、場所の音（竹やぶ・松風・御厩・寺社・水門と舟着き）。
// 作り方は sound_buke.js と同じ（1 回分の音を、少しずつ違う何通りか作っておき、鳴らすたびに選ぶ）。鳴らす時刻は、人の動きの値（sound.js の SINCE と、sound_shiro_toki.js）から求める。
// 人の声（号令・掛け声・読み上げ・咳払い・笑い）は、作らない。高さや長さの目安は docs/sound.md の「目安の出どころ」。
import { add, dice, drift, echo, ends, even, filter, layers, line, pick, pickLog, punch, ring, seam, shape, shot, smooth, sway, sweep, tone, tones, wave, white } from './sound_kit.js';
import { bubble } from './sound_air.js';
import { choose, creak, grit, scuff, thud } from './sound_work.js';

const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const noise = (sec, sr, r) => white(new Float32Array(Math.max(8, Math.round(sec * sr))), r);
/** lo〜hi Hz の雑音。 */
const hiss = (sec, sr, r, lo, hi) => filter(filter(noise(sec, sr, r), sr, 'highpass', lo, 0.6), sr, 'lowpass', hi, 0.6);
/** 当たって、すぐ消える雑音（立ち上がり rise 秒・消える速さ fall 秒）を、at に足す。 */
const burst = (d, sr, r, at, gain, lo, hi, fall, rise = 0.0008, sec = fall * 7) => add(d, shape(hiss(sec, sr, r, lo, hi), sr, (t) => Math.min(1, t / rise) * Math.exp(-t / fall)), sr, at, gain);
/** 城の郭の照り返し（土居と塀。屋敷の庭より遠く、長い）。 */
const KURUWA = [[0.031, 0.16, 2400], [0.072, 0.11, 1700], [0.128, 0.08, 1200], [0.21, 0.05, 900]];
/** 座敷・役所の中の照り返し（襖と天井）。 */
const ZASHIKI = [[0.009, 0.2, 2200], [0.017, 0.14, 1700], [0.029, 0.08, 1200]];
/** 土間・台所の照り返し（土の床と、高い小屋組）。 */
const DOMA = [[0.014, 0.22, 2600], [0.033, 0.15, 1900], [0.061, 0.09, 1300], [0.098, 0.05, 900]];

// ================================================================ A. 城の仕事

/**
 * 火縄銃を放つ「ダン」。火皿の口薬が先に「ぷしゅ」と燃え、すぐに筒の中の玉薬がはじける。黒色火薬は、ゆっくり燃えるので、鋭い「パン」ではなく、低く太い音になる。
 * 玉は音より遅いので、裂ける音は付かない。あとに、土居と塀から返るこだまと、郭の中にこもる低い残りが、1 秒あまり続く。
 */
const teppo = many(4, (n) => wave(`teppo-${n}`, 2.6, 0.5, 1501 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1), at = 0.03 + 0.012 * r();
  burst(d, sr, r, 0.002, 0.16, 1800, 7000, 0.012, 0.003); // 口薬
  const b = noise(0.5, sr, r);
  sweep(b, sr, 'lowpass', (t) => 420 + 4200 * Math.exp(-t / 0.028), 0.7);
  shape(b, sr, (t) => Math.min(1, t / 0.0006) * (0.7 * Math.exp(-t / 0.03) + 0.3 * Math.exp(-t / 0.14)));
  add(d, b, sr, at, 4.2);
  ring(d, sr, at, [[58 * p, 1, 0.34], [91 * p, 0.95, 0.3], [137 * p, 0.8, 0.24], [204 * p, 0.6, 0.18], [298 * p, 0.4, 0.13], [455 * p, 0.22, 0.09]], 1.5, 0.0016); // 筒先から押し出される空気の、太い胴
  const dry = d.slice(), far = [[0.17, 0.3, 1500], [0.29, 0.25, 1100], [0.46, 0.21, 850], [0.68, 0.17, 680], [0.95, 0.12, 540], [1.3, 0.085, 440], [1.72, 0.05, 360]];
  for (const [late, k, cut] of far) add(d, filter(dry.slice(), sr, 'lowpass', cut * pick(r, 0.85, 1.15)), sr, late * pick(r, 0.86, 1.16), k * pick(r, 0.7, 1.15)); // 土居・塀・櫓から返る
  const tail = noise(2.2, sr, r);
  filter(filter(tail, sr, 'lowpass', 380, 0.6), sr, 'highpass', 55);
  shape(tail, sr, (t) => smooth(0, 0.12, t) * Math.exp(-t / 0.55));
  add(d, tail, sr, at + 0.05, 0.5); // 郭の中にこもる残り
  return punch(ends(d, sr, 0.0015, 0.3), sr, 0.27);
}));
/** 槊杖（かるか）で、筒の中の玉と玉薬を突き固める「カツ」。鉄の筒の中なので、こもって短い。 */
const karuka = many(4, (n) => wave(`karuka-${n}`, 0.3, 1, 1506 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.08);
  ring(d, sr, 0.001, [[1180 * p, 1, 0.03], [2350 * p, 0.65, 0.022], [3850 * p, 0.25, 0.011], [540 * p, 0.6, 0.04]], 1, 0.0004);
  thud(d, sr, 0.001, 0.35, 165 * p, 0.04, 0.003);
  burst(d, sr, r, 0.0005, 0.5, 900, 4200, 0.004);
  if (r() < 0.6) ring(d, sr, pick(r, 0.05, 0.08), [[1260 * p, 1, 0.02], [2500 * p, 0.5, 0.012]], 0.2, 0.0004); // 槊杖が、筒の口でもう 1 度触れる
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.12);
}));

/** 米粒が、こすれ合い、当たり合う細かい音。len 秒の間に count 粒。 */
const kometsubu = (d, sr, r, at, len, count, gain, env = () => 1) => { for (let i = 0; i < count; i++) { const u = r(); ring(d, sr, at + len * u, [[pickLog(r, 2600, 8200), 1, pickLog(r, 0.0015, 0.004)]], gain * env(u) * (0.15 + r() ** 2) * (r() < 0.5 ? -1 : 1), 0.00003); } };
/** 一斗枡を、米の山へ差し込む「ザクッ」。木の箱が、粒を押し分けて沈む。 */
const masu = many(4, (n) => wave(`masu-${n}`, 0.5, 1, 1511 + n, (d, sr, r) => {
  const len = pick(r, 0.2, 0.26), b = noise(len, sr, r), jag = drift(r, 70);
  filter(sweep(b, sr, 'bandpass', (t) => 2300 + 2600 * smooth(0, len, t), 0.7), sr, 'highpass', 900, 0.6);
  shape(b, sr, (t) => smooth(0, 0.02, t) * (1 - smooth(0.55 * len, len, t)) * (0.45 + 1.1 * jag(t) ** 2));
  add(d, b, sr, 0.002, 1);
  kometsubu(d, sr, r, 0.004, len, 260, 0.5, (u) => 1 - 0.6 * u);
  thud(d, sr, 0.004, 0.5, pick(r, 150, 185), 0.05, 0.004); // 枡の胴
  kometsubu(d, sr, r, len, 0.18, 40, 0.2, (u) => 1 - u); // 山が崩れて、こぼれる
  return punch(ends(d, sr, 0.002, 0.06), sr, 0.15);
}));
/** 斗掻き（とかき）の丸棒で、枡の上を掻いて、盛りを落とす「シャッ」。 */
const tokaki = many(4, (n) => wave(`tokaki-${n}`, 0.75, 1, 1516 + n, (d, sr, r) => {
  const len = pick(r, 0.26, 0.32), b = noise(len, sr, r), jag = drift(r, 90);
  filter(sweep(b, sr, 'bandpass', (t) => 3300 + 2200 * Math.sin((Math.PI * t) / len), 0.8), sr, 'highpass', 1500, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.8 * (0.5 + jag(t)));
  add(d, b, sr, 0.002, 0.8);
  kometsubu(d, sr, r, 0.01, len, 180, 0.42);
  kometsubu(d, sr, r, 0.6 * len, 0.36, 110, 0.3, (u) => (1 - u) ** 1.5); // 掻き落とした米が、箱へ落ちる
  ring(d, sr, 0.004, [[610, 1, 0.03], [1040, 0.5, 0.02]], 0.12, 0.0008); // 棒が、枡の縁をすべる
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.12);
}));
/** 斗掻きを、箱の縁に当てて、付いた米を落とす「コツ」。 */
const masukotsu = many(3, (n) => wave(`masukotsu-${n}`, 0.4, 1, 1521 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.07);
  ring(d, sr, 0.001, [[890 * p, 1, 0.034], [1640 * p, 0.7, 0.024], [2880 * p, 0.35, 0.012], [432 * p, 0.55, 0.05]], 1, 0.0003);
  ring(d, sr, 0.0012, [[262 * p, 1, 0.07], [171 * p, 0.6, 0.08]], 0.5, 0.0012); // 米の入った箱が受ける
  kometsubu(d, sr, r, 0.02, 0.2, 36, 0.14, (u) => (1 - u) ** 2);
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.14);
}));
/** 枡の米を、袋へあける「サラサラ」。はじめは細く、枡を返しきると、どっと落ちて、終わる。 */
const komesara = many(3, (n) => wave(`komesara-${n}`, 2.0, 1, 1525 + n, (d, sr, r) => {
  const len = pick(r, 1.55, 1.75), b = noise(len, sr, r), jag = drift(r, 28), env = (u) => smooth(0, 0.18, u) * (0.45 + 0.55 * smooth(0.25, 0.6, u)) * (1 - smooth(0.78, 1, u));
  filter(filter(b, sr, 'highpass', 2100, 0.6), sr, 'lowpass', 9000, 0.6);
  shape(b, sr, (t) => env(t / len) * (0.6 + 0.8 * jag(t)));
  add(d, b, sr, 0.003, 0.32);
  kometsubu(d, sr, r, 0.003, len, 1500, 0.4, env);
  const bag = noise(len, sr, r); // 麻の袋が、米を受けてふくらむ
  filter(bag, sr, 'bandpass', 330, 0.8);
  shape(bag, sr, (t) => env(t / len) * (0.4 + jag(t * 0.5)));
  add(d, bag, sr, 0.003, 0.5);
  return punch(ends(d, sr, 0.02, 0.15), sr, 0.1);
}));
/** 四斗俵（約 60 kg）を、肩から、背負子の爪や地面へ下ろす「ドサッ」。藁の俵が、中の米ごと沈む。 */
const tawara = many(4, (n) => wave(`tawara-${n}`, 0.7, 0.5, 1531 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  thud(d, sr, 0.002, 1.6, 64 * p, 0.16, 0.005);
  ring(d, sr, 0.004, [[118 * p, 1, 0.1], [176 * p, 0.8, 0.08], [262 * p, 0.5, 0.05]], 1.2, 0.003);
  burst(d, sr, r, 0.001, 0.8, 200, 1700, 0.03, 0.004, 0.3); // 藁がつぶれる
  scuff(d, sr, r, 0.03, 0.2, 0.16, 400, 2600, 0.8);
  if (r() < 0.7) ring(d, sr, pick(r, 0.06, 0.11), [[430 * p, 1, 0.04], [760 * p, 0.6, 0.025]], 0.25, 0.0008); // 背負子の木が鳴る
  echo(d, sr, KURUWA.slice(0, 2));
  return punch(ends(d, sr, 0.0015, 0.1), sr, 0.24);
}));
/** 俵に掛けた縄を、引いて締める「ギュッ」。藁の縄が、藁の俵に食い込む。 */
const nawashime = many(3, (n) => wave(`nawashime-${n}`, 0.7, 1, 1536 + n, (d, sr, r) => {
  const len = pick(r, 0.42, 0.5), b = noise(len, sr, r), jag = drift(r, 48);
  filter(sweep(b, sr, 'bandpass', (t) => 700 + 1500 * smooth(0, len, t), 1.1), sr, 'lowpass', 3600, 0.6);
  shape(b, sr, (t) => smooth(0, 0.05, t) * (1 - smooth(0.7 * len, len, t)) * (0.25 + 1.2 * jag(t) ** 2));
  add(d, b, sr, 0.003, 0.9);
  creak(d, sr, r, 0.02, len - 0.04, (t) => 34 + 70 * (t / len) ** 1.5, [[470, 1, 0.016], [1020, 0.8, 0.011], [1900, 0.5, 0.007], [3100, 0.25, 0.005]], 0.34, 0.55);
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.11);
}));

/** 鋤簾（じょれん）の先が、堀の水に入る。長い柄の先の、竹の箕が、水面を割って沈む。 */
const jorenzabu = many(3, (n) => wave(`jorenzabu-${n}`, 1.3, 0.5, 1541 + n, (d, sr, r) => {
  burst(d, sr, r, 0.002, 1.2, 320, 3600, 0.04, 0.004, 0.3);
  thud(d, sr, 0.004, 0.5, pick(r, 105, 135), 0.07, 0.006);
  scuff(d, sr, r, 0.03, 0.4, 0.5, 500, 4200, 0.7);
  for (let i = 0; i < 52; i++) bubble(d, sr, 0.02 + 0.9 * r() ** 1.7, pickLog(r, 0.0022, 0.014), 0.8 * r() ** 1.4, 0.1);
  return punch(ends(d, sr, 0.003, 0.25), sr, 0.16);
}));
/** 掻き上げた泥を、舟や畚（もっこ）へあける「ボタッ」。水を含んだ泥が、まとまって落ちる。 */
const dorobota = many(4, (n) => wave(`dorobota-${n}`, 0.8, 0.5, 1545 + n, (d, sr, r) => {
  const p = pick(r, 0.88, 1.12);
  for (const [at, k] of [[0.002, 1], [pick(r, 0.07, 0.12), 0.55], [pick(r, 0.16, 0.24), 0.3]]) { // ひとかたまりと、あとから落ちる分
    thud(d, sr, at, 2.6 * k, 96 * p * pick(r, 0.9, 1.15), 0.085, 0.005);
    burst(d, sr, r, at, 0.9 * k, 160, 1100, 0.022, 0.004);
  }
  for (let i = 0; i < 10; i++) bubble(d, sr, 0.03 + 0.5 * r() ** 1.4, pickLog(r, 0.004, 0.013), 0.3 * r() ** 1.5, 0.08);
  ring(d, sr, 0.004, [[205 * p, 1, 0.07], [318 * p, 0.5, 0.05]], 0.6, 0.003); // 舟の板
  return punch(ends(d, sr, 0.002, 0.15), sr, 0.2);
}));

/**
 * 塩硝を搗く石臼「トン」。樫の杵の先が、粉の入った石臼の底に落ちる。粉が受けるので、餅つきより乾いて、低く短い。
 * 2 人が半拍ずれて交互に搗くので、高さの違う何通りかを作る。
 */
const usu = many(5, (n) => wave(`usu-${n}`, 0.45, 0.5, 1551 + n, (d, sr, r) => {
  const p = [0.94, 1.04, 0.98, 1.09, 0.9][n] * pick(r, 0.98, 1.02);
  thud(d, sr, 0.0015, 1.1, 108 * p, 0.1, 0.0038);
  ring(d, sr, 0.0015, [[318 * p, 1, 0.055], [565 * p, 0.7, 0.04], [930 * p, 0.4, 0.024], [1480 * p, 0.2, 0.013]], 1.4, 0.0007); // 杵の木
  ring(d, sr, 0.0015, [[742 * p, 0.5, 0.03], [1830 * p, 0.3, 0.014]], 0.3, 0.0004); // 石の臼
  burst(d, sr, r, 0.001, 0.8, 900, 4600, 0.012); // 粉がつぶれる
  echo(d, sr, DOMA.slice(0, 3));
  return punch(ends(d, sr, 0.0008, 0.08), sr, 0.2);
}));
/** ふるいを、ひと振り。細かい粉が、馬の毛の網を抜けて落ちる。 */
const furui = many(3, (n) => wave(`furui-${n}`, 0.42, 1, 1557 + n, (d, sr, r) => {
  const len = pick(r, 0.27, 0.32), b = noise(len, sr, r), jag = drift(r, 110);
  filter(filter(b, sr, 'highpass', 3200, 0.6), sr, 'lowpass', 9500, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 1.2 * (0.6 + 0.8 * jag(t)));
  add(d, b, sr, 0.002, 1);
  ring(d, sr, 0.004, [[pick(r, 640, 760), 1, 0.02], [pick(r, 1250, 1500), 0.5, 0.012]], 0.1, 0.0008); // 曲げ物の枠に、手が当たる
  return punch(ends(d, sr, 0.01, 0.06), sr, 0.08);
}));

/** 木鋏で、松の小枝を切る「チョキン」。刃がすり合って閉じ、枝が切れて、鉄の輪の柄が鳴る。 */
const hasami = many(4, (n) => wave(`hasami-${n}`, 0.4, 1, 1561 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.08);
  burst(d, sr, r, 0.001, 0.5, 3600, 9500, 0.014, 0.012, 0.05); // 刃がすり合う
  ring(d, sr, 0.03, [[pick(r, 950, 1300), 1, 0.012], [pick(r, 1900, 2500), 0.6, 0.008]], 0.9, 0.0002); // 枝が切れる
  ring(d, sr, 0.034, [[2680 * p, 1, 0.1], [4150 * p, 0.7, 0.07], [6300 * p, 0.35, 0.04], [1420 * p, 0.3, 0.05]], 0.75, 0.00005); // 刃と柄
  echo(d, sr, KURUWA.slice(0, 2));
  return punch(ends(d, sr, 0.001, 0.05), sr, 0.11);
}));
/** 切った松の枝が、地面に落ちる「バサッ」。葉の束が、先に触れて、枝が沈む。 */
const edaochi = many(3, (n) => wave(`edaochi-${n}`, 0.7, 1, 1566 + n, (d, sr, r) => {
  const len = pick(r, 0.3, 0.38), b = noise(len, sr, r), jag = drift(r, 60);
  filter(filter(b, sr, 'highpass', 1300, 0.6), sr, 'lowpass', 6800, 0.6);
  shape(b, sr, (t) => Math.min(1, t / 0.006) * Math.exp(-t / 0.085) * (0.4 + 1.2 * jag(t) ** 2));
  add(d, b, sr, 0.002, 1.2);
  thud(d, sr, 0.012, 0.5, pick(r, 120, 150), 0.06, 0.006);
  ring(d, sr, 0.014, [[pick(r, 520, 700), 1, 0.03], [pick(r, 1100, 1500), 0.5, 0.018]], 0.35, 0.0008);
  grit(d, sr, r, 0.05, 0.4, 40, 0.16, 1800, 6000, 0.002, 0.006); // 葉が落ち着く
  return punch(ends(d, sr, 0.001, 0.08), sr, 0.14);
}));
/** 竹を、鋸で挽く「ギコ」。引くときに、歯が 1 つずつ当たって、空の幹が鳴り、押すときは軽い。 */
const takebiki = many(4, (n) => wave(`takebiki-${n}`, 0.56, 1, 1571 + n, (d, sr, r) => {
  const p = pick(r, 0.92, 1.08), tube = [[392 * p, 1, 0.03], [845 * p, 0.8, 0.02], [1560 * p, 0.5, 0.012], [2700 * p, 0.3, 0.008]];
  creak(d, sr, r, 0.004, 0.24, () => 132, tube, 0.42, 0.25); // 引く
  add(d, shape(hiss(0.24, sr, r, 1500, 5200), sr, (t) => Math.sin((Math.PI * t) / 0.24) ** 0.7), sr, 0.004, 0.4);
  creak(d, sr, r, 0.3, 0.19, () => 150, tube, 0.16, 0.4); // 押して戻す
  add(d, shape(hiss(0.19, sr, r, 2600, 7000), sr, (t) => Math.sin((Math.PI * t) / 0.19)), sr, 0.3, 0.22);
  return punch(ends(d, sr, 0.004, 0.06), sr, 0.12);
}));
/** 竹が倒れ始めてから、地面に着くまでの秒（people_shiro_shigoto_soto.js の TAKE.fall と同じ。違えば、試験が知らせる）。 */
export const TAORE = 2.6;
/** 挽いた竹が、押されて倒れる「ミシッ … ザザッ」。繊維が裂け、葉が風を切って、だんだん速くなり、幹が地面を打って、葉が鳴る。 */
const taketaore = many(3, (n) => wave(`taketaore-${n}`, TAORE + 1.0, 1, 1576 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  for (let i = 0; i < 9; i++) ring(d, sr, 0.01 + 0.5 * r() ** 1.6, [[pickLog(r, 700, 2600), 1, 0.012], [pickLog(r, 2200, 5200), 0.5, 0.006]], 0.5 * r() ** 0.7, 0.0001); // 繊維が裂ける
  const b = noise(TAORE, sr, r), jag = drift(r, 34);
  filter(filter(b, sr, 'highpass', 1900, 0.6), sr, 'lowpass', 8200, 0.6);
  shape(b, sr, (t) => (t / TAORE) ** 2.2 * (0.5 + jag(t))); // 倒れる角は、時の 2 乗で進む
  add(d, b, sr, 0, 0.7);
  ring(d, sr, TAORE, [[176 * p, 1, 0.12], [388 * p, 0.9, 0.08], [742 * p, 0.6, 0.05], [1330 * p, 0.3, 0.03]], 1.3, 0.0012); // 空の幹が、地面を打つ
  thud(d, sr, TAORE, 0.7, 88 * p, 0.07, 0.006);
  if (r() < 0.8) ring(d, sr, TAORE + pick(r, 0.1, 0.16), [[196 * p, 1, 0.09], [420 * p, 0.7, 0.06]], 0.4, 0.0015); // はね返って、もう 1 度
  const leaf = noise(0.8, sr, r);
  filter(filter(leaf, sr, 'highpass', 1700, 0.6), sr, 'lowpass', 8500, 0.6);
  shape(leaf, sr, (t) => Math.min(1, t / 0.008) * Math.exp(-t / 0.2) * (0.4 + 1.2 * drift(r, 50)(t) ** 2));
  add(d, leaf, sr, TAORE - 0.03, 1.5);
  return punch(ends(d, sr, 0.01, 0.15), sr, 0.16);
}));
/** 鎌で、握った草を刈る「ザクッ」。茎が、まとめて切れる。 */
const kama = many(4, (n) => wave(`kama-${n}`, 0.4, 1, 1581 + n, (d, sr, r) => {
  const len = pick(r, 0.15, 0.2), b = noise(len, sr, r), jag = drift(r, 120);
  filter(sweep(b, sr, 'bandpass', (t) => 1700 + 2800 * smooth(0, len, t), 0.8), sr, 'highpass', 800, 0.6);
  shape(b, sr, (t) => smooth(0, 0.012, t) * (1 - smooth(0.5 * len, len, t)) * (0.3 + 1.3 * jag(t) ** 2));
  add(d, b, sr, 0.002, 1);
  for (let i = 0; i < 14; i++) ring(d, sr, 0.004 + len * 0.9 * r(), [[pickLog(r, 1400, 4200), 1, 0.005]], 0.5 * r(), 0.00006); // 茎が 1 本ずつ切れる
  ring(d, sr, 0.5 * len, [[pick(r, 3000, 3600), 1, 0.03]], 0.06, 0.00005); // 刃
  return punch(ends(d, sr, 0.002, 0.06), sr, 0.11);
}));
/** 塀の屋根に載せた瓦を、手のひらと槌の柄でたたいて、土になじませる「トン」。 */
const kawara = many(4, (n) => wave(`kawara-${n}`, 0.35, 1, 1586 + n, (d, sr, r) => {
  const p = pick(r, 0.92, 1.1);
  ring(d, sr, 0.001, [[1270 * p, 1, 0.045], [2140 * p, 0.6, 0.03], [3400 * p, 0.35, 0.018], [655 * p, 0.7, 0.05]], 1, 0.0006);
  thud(d, sr, 0.001, 0.5, 150 * p, 0.045, 0.004); // 下の葺き土
  burst(d, sr, r, 0.0005, 0.4, 700, 3600, 0.005);
  echo(d, sr, KURUWA.slice(0, 2));
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.15);
}));

// ================================================================ B. 御殿と登城

/**
 * 太鼓櫓の、時の太鼓。面の差し渡しが 2 尺ほどの長胴太鼓を、太いばちで打つ。祭の太鼓より低く、胴の中に長く響く。
 * 小さなスピーカーでは、いちばん低い音（90 Hz のあたり）は出ないので、その上の、皮の鳴り（200〜500 Hz）にも力を置く。
 */
const ODAIKO = 92;
const odaiko = many(4, (n) => wave(`odaiko-${n}`, 2.3, 0.5, 1601 + n, (d, sr, r) => {
  const f = ODAIKO * pick(r, 0.985, 1.015), t60 = 1.5;
  tone(d, sr, 0.001, 1.4 * t60, (t) => f * (1 + 0.09 * Math.exp(-t / 0.03)), (t) => 0.6 * Math.min(1, t / 0.002) * Math.exp((-6.9 * t) / t60));
  ring(d, sr, 0.001, [[f * 1.59, 0.85, 0.85], [f * 2.14, 1, 0.7], [f * 2.3, 0.7, 0.62], [f * 2.65, 0.85, 0.52], [f * 2.92, 0.6, 0.44], [f * 3.16, 0.8, 0.4], [f * 3.6, 0.9, 0.36], [f * 4.06, 0.8, 0.3], [f * 4.9, 0.7, 0.24], [f * 6.5, 0.5, 0.15], [f * 9, 0.3, 0.08]], 1.5, 0.0004);
  burst(d, sr, r, 0.0005, 0.9, 500, 3200, 0.007); // ばちが、皮に当たる
  ring(d, sr, 0.002, [[pick(r, 520, 600), 1, 0.05], [pick(r, 980, 1150), 0.5, 0.03]], 0.2, 0.0006); // 欅の胴
  echo(d, sr, [[0.012, 0.3, 1500], [0.027, 0.2, 1100], [0.11, 0.1, 800], [0.26, 0.07, 600], [0.47, 0.05, 480]]); // 櫓の部屋と、外の土居
  return punch(ends(d, sr, 0.0008, 0.5), sr, 0.27);
}));

/** 算盤の珠 1 つが、はじかれて、梁か、となりの珠に当たる。木の小さな珠の、乾いた高い音と、枠の響き。 */
function tamaOne(d, sr, r, at, k) {
  const f = pick(r, 2750, 3500);
  ring(d, sr, at, [[f, 1, 0.016], [f * 1.58, 0.6, 0.009], [f * 0.62, 0.3, 0.01], [f * 2.4, 0.22, 0.005]], k, 0.00007);
  ring(d, sr, at, [[pick(r, 540, 660), 1, 0.03], [pick(r, 980, 1180), 0.5, 0.02]], 0.1 * k, 0.0004); // 枠と、下の机
}
/** 算盤をはじく「パチ」。読み上げ 1 口ぶん（1〜3 珠が、続けて動く）。 */
const tama = many(6, (n) => wave(`tama-${n}`, 0.22, 1, 1611 + n, (d, sr, r) => {
  const beads = [1, 2, 2, 3, 2, 1][n];
  for (let i = 0, t = 0.001; i < beads; i++, t += pick(r, 0.022, 0.05)) tamaOne(d, sr, r, t, i ? pick(r, 0.5, 0.9) : 1);
  echo(d, sr, ZASHIKI);
  return punch(ends(d, sr, 0.0003, 0.04), sr, 0.11);
}));
/** ご破算。指を、珠の列の上へ走らせて、みな払う「ジャッ」。端から端まで、27 桁ぶんが続けて鳴る。 */
const gohasan = many(3, (n) => wave(`gohasan-${n}`, 0.62, 1, 1618 + n, (d, sr, r) => {
  const len = pick(r, 0.26, 0.32);
  for (let i = 0; i < 27; i++) tamaOne(d, sr, r, 0.002 + len * (i / 27) ** 0.85 + 0.004 * r(), pick(r, 0.4, 0.9));
  for (let i = 0; i < 5; i++) tamaOne(d, sr, r, 0.002 + len + 0.03 + 0.12 * r(), pick(r, 0.2, 0.45)); // 戻って、落ち着く珠
  ring(d, sr, 0.002 + len, [[430, 1, 0.05], [760, 0.5, 0.03]], 0.25, 0.0008); // 手が、枠の端に当たる
  echo(d, sr, ZASHIKI);
  return punch(ends(d, sr, 0.0004, 0.06), sr, 0.12);
}));

/** 紙の束を立てて、机の上で「トン」とそろえる。 */
const kamisoroe = many(3, (n) => wave(`kamisoroe-${n}`, 0.32, 1, 1622 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  thud(d, sr, 0.001, 0.8, 172 * p, 0.05, 0.003);
  ring(d, sr, 0.001, [[380 * p, 1, 0.04], [640 * p, 0.5, 0.025]], 0.5, 0.0012); // 文机の板
  burst(d, sr, r, 0.0005, 0.3, 1500, 6500, 0.007);
  add(d, shape(hiss(0.1, sr, r, 2200, 7000), sr, (t) => smooth(0, 0.03, t) * (1 - smooth(0.04, 0.1, t)) * (0.3 + drift(r, 80)(t))), sr, 0.02, 0.05); // 紙の端が、ずれて落ち着く
  echo(d, sr, ZASHIKI);
  return punch(ends(d, sr, 0.0005, 0.05), sr, 0.1);
}));
/** こよりを、穴に通して引く「しゅっ」。 */
const kamitoji = many(3, (n) => wave(`kamitoji-${n}`, 0.5, 1, 1626 + n, (d, sr, r) => {
  const len = pick(r, 0.3, 0.38), b = noise(len, sr, r), jag = drift(r, 70);
  filter(sweep(b, sr, 'bandpass', (t) => 3000 + 2400 * smooth(0, len, t), 1.2), sr, 'highpass', 1800, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.9 * (0.5 + jag(t)));
  add(d, b, sr, 0.002, 1);
  return punch(ends(d, sr, 0.01, 0.06), sr, 0.06);
}));
/** 茶をすする。唇のすき間から、息といっしょに吸い込む、細かくふるえる音。声は入らない。 */
const susuru = many(3, (n) => wave(`susuru-${n}`, 0.75, 1, 1631 + n, (d, sr, r) => {
  const len = pick(r, 0.42, 0.55), b = noise(len, sr, r), rate = pick(r, 34, 46), jag = drift(r, 40);
  filter(sweep(b, sr, 'bandpass', (t) => 1500 + 1900 * smooth(0, len, t), 1.6), sr, 'highpass', 700, 0.6);
  shape(b, sr, (t) => smooth(0, 0.07, t) * (1 - smooth(0.8 * len, len, t)) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(2 * Math.PI * rate * t * (1 + 0.2 * jag(t)))) ** 2));
  add(d, b, sr, 0.003, 1);
  for (let i = 0; i < 12; i++) bubble(d, sr, 0.04 + (len - 0.1) * r(), pickLog(r, 0.0012, 0.0026), 0.16 * r(), 0.12); // 湯が、唇でふるえる
  ring(d, sr, len + pick(r, 0.08, 0.14), [[pick(r, 1900, 2400), 1, 0.02], [pick(r, 3600, 4300), 0.5, 0.012]], 0.08, 0.0003); // 茶碗を、台に戻しかける
  return punch(ends(d, sr, 0.01, 0.08), sr, 0.07);
}));
/** 雑巾を、手桶の水ですすいで、しぼる。 */
const zokinsusugi = many(3, (n) => wave(`zokinsusugi-${n}`, 1.7, 0.5, 1635 + n, (d, sr, r) => {
  for (const at of [0.01, pick(r, 0.3, 0.38)]) { // 2 度、水の中でもむ
    scuff(d, sr, r, at, 0.22, 0.6, 320, 2600, 0.5);
    for (let i = 0; i < 16; i++) bubble(d, sr, at + 0.24 * r(), pickLog(r, 0.002, 0.009), 0.6 * r() ** 1.3, 0.1);
  }
  ring(d, sr, 0.02, [[236, 1, 0.07], [408, 0.5, 0.05]], 0.14, 0.002); // 桶の胴
  const t0 = pick(r, 0.8, 0.9);
  for (let i = 0; i < 34; i++) bubble(d, sr, t0 + 0.65 * r() ** 0.8, pickLog(r, 0.0014, 0.005), 0.5 * r() ** 1.2 * (1 - 0.5 * (i / 34)), 0.12); // しぼった水が、桶へ落ちる
  echo(d, sr, ZASHIKI.slice(0, 2));
  return punch(ends(d, sr, 0.003, 0.2), sr, 0.13);
}));
/** 固くしぼった雑巾で、縁の板を、ひと拭き。 */
const zokinfuki = many(4, (n) => wave(`zokinfuki-${n}`, 0.7, 1, 1639 + n, (d, sr, r) => {
  const len = pick(r, 0.42, 0.52), b = noise(len, sr, r), jag = drift(r, 30);
  filter(sweep(b, sr, 'bandpass', (t) => 900 + 700 * Math.sin((Math.PI * t) / len), 0.9), sr, 'lowpass', 2800, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.8 * (0.6 + 0.6 * jag(t)));
  add(d, b, sr, 0.003, 1);
  ring(d, sr, 0.004, [[142, 1, 0.06], [231, 0.6, 0.05]], 0.1, 0.004); // 手を突いた板
  return punch(ends(d, sr, 0.02, 0.08), sr, 0.06);
}));
/** きせるの雁首を、竹の灰吹の縁に打って、灰を落とす「コン」。 */
const kiseru = many(3, (n) => wave(`kiseru-${n}`, 0.3, 1, 1644 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.08);
  ring(d, sr, 0.001, [[835 * p, 1, 0.05], [1490 * p, 0.6, 0.03], [2620 * p, 0.3, 0.016]], 1, 0.0005); // 竹の筒
  ring(d, sr, 0.001, [[4750 * p, 1, 0.022], [7100 * p, 0.5, 0.012]], 0.22, 0.00005); // 真鍮の雁首
  return punch(ends(d, sr, 0.0004, 0.05), sr, 0.11);
}));
/** 草履を 2 枚、裏どうしで打ち合わせて、砂を払う「ぱん」。 */
const zorihataki = many(3, (n) => wave(`zorihataki-${n}`, 0.32, 1, 1648 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  burst(d, sr, r, 0.001, 1.6, 480, 4200, 0.012, 0.0012);
  ring(d, sr, 0.001, [[236 * p, 1, 0.045], [395 * p, 0.6, 0.03]], 0.7, 0.0012);
  grit(d, sr, r, 0.01, 0.16, 26, 0.12, 2200, 7000, 0.002, 0.005); // 砂が落ちる
  echo(d, sr, KURUWA.slice(0, 2));
  return punch(ends(d, sr, 0.0005, 0.05), sr, 0.13);
}));
/** 盤台の水の中で、鯉が跳ねる。尾が水を打ち、桶の板が鳴る。 */
const koi = many(3, (n) => wave(`koi-${n}`, 1.3, 0.5, 1652 + n, (d, sr, r) => {
  for (const [at, k] of [[0.003, 1], [pick(r, 0.16, 0.24), 0.75], [pick(r, 0.36, 0.5), 0.45]]) { // 2〜3 度、尾を打つ
    burst(d, sr, r, at, 1.3 * k, 420, 4600, 0.03, 0.002, 0.25);
    thud(d, sr, at, 0.5 * k, pick(r, 150, 190), 0.07, 0.004);
    for (let i = 0; i < 14; i++) bubble(d, sr, at + 0.02 + 0.3 * r() ** 1.5, pickLog(r, 0.002, 0.011), 0.7 * k * r() ** 1.3, 0.1);
  }
  ring(d, sr, 0.004, [[214, 1, 0.09], [366, 0.6, 0.06], [590, 0.3, 0.04]], 0.3, 0.002); // 盤台の板
  for (let i = 0; i < 10; i++) bubble(d, sr, 0.5 + 0.6 * r(), pickLog(r, 0.0014, 0.004), 0.3 * r(), 0.12); // 飛んだしずく
  echo(d, sr, DOMA.slice(0, 3));
  return punch(ends(d, sr, 0.002, 0.2), sr, 0.17);
}));
/** 火吹き竹で、竈の火を吹く。竹の筒を抜ける息と、あおられて立つ炎。あとに、薪がはぜる。 */
const hifuki = many(3, (n) => wave(`hifuki-${n}`, 2.3, 0.5, 1656 + n, (d, sr, r) => {
  const len = pick(r, 1.1, 1.35), b = noise(len, sr, r), p = pick(r, 0.92, 1.08), jag = drift(r, 16);
  filter(b, sr, 'peaking', 640 * p, 2.2, 10); // 筒の鳴り
  filter(filter(b, sr, 'highpass', 300, 0.6), sr, 'lowpass', 3600, 0.6);
  shape(b, sr, (t) => smooth(0, 0.12, t) * (1 - smooth(0.82 * len, len, t)) * (0.7 + 0.4 * jag(t)));
  add(d, b, sr, 0.003, 0.7);
  const roar = noise(len + 0.8, sr, r); // 炎が、ごうと立つ
  filter(roar, sr, 'lowpass', 260, 0.7);
  shape(roar, sr, (t) => smooth(0.1, 0.6 * len, t) * (1 - smooth(len, len + 0.8, t)) * (0.5 + drift(r, 9)(t)));
  add(d, roar, sr, 0.003, 1.5);
  for (let i = 0; i < 9; i++) { const at = 0.3 * len + (len + 0.5) * r(), f = pickLog(r, 1100, 5000); ring(d, sr, at, [[f, 1, pick(r, 0.004, 0.012)], [f * 0.45, 0.6, 0.01]], 0.5 * r() ** 0.6 * (r() < 0.5 ? -1 : 1), 0.00004); } // はぜる
  return punch(ends(d, sr, 0.02, 0.25), sr, 0.11);
}));
/** 手のひらで、自分の額を打つ「ぺち」。 */
const hitai = many(3, (n) => wave(`hitai-${n}`, 0.26, 1, 1660 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  burst(d, sr, r, 0.001, 1.2, 700, 3400, 0.007, 0.0009);
  ring(d, sr, 0.001, [[310 * p, 1, 0.03], [540 * p, 0.5, 0.02]], 0.6, 0.0016);
  return punch(ends(d, sr, 0.0005, 0.05), sr, 0.1);
}));
/** 藁を、木の槌で打って、やわらげる「とん」。 */
const warauchi = many(4, (n) => wave(`warauchi-${n}`, 0.4, 0.5, 1664 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.1);
  thud(d, sr, 0.0015, 1.4, 96 * p, 0.08, 0.004);
  ring(d, sr, 0.0015, [[285 * p, 1, 0.045], [520 * p, 0.6, 0.03], [880 * p, 0.3, 0.018]], 0.9, 0.001); // 槌と、下の石
  burst(d, sr, r, 0.001, 0.4, 300, 2200, 0.02, 0.002); // 藁の束がつぶれる
  return punch(ends(d, sr, 0.001, 0.06), sr, 0.17);
}));
/** 藁を、手のひらでこすり合わせて、縄や草鞋にない込む「しゅっ」。馬の体を、藁の束でこする音にも使う。 */
const warasuri = many(4, (n) => wave(`warasuri-${n}`, 0.6, 1, 1668 + n, (d, sr, r) => {
  const len = pick(r, 0.34, 0.44), b = noise(len, sr, r), jag = drift(r, 85);
  filter(sweep(b, sr, 'bandpass', (t) => 2200 + 1800 * Math.sin((Math.PI * t) / len), 0.8), sr, 'highpass', 1100, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.8 * (0.3 + 1.2 * jag(t) ** 2));
  add(d, b, sr, 0.003, 1);
  for (let i = 0; i < 10; i++) ring(d, sr, 0.01 + (len - 0.03) * r(), [[pickLog(r, 1600, 4800), 1, 0.004]], 0.25 * r(), 0.00006); // 茎が折れる
  return punch(ends(d, sr, 0.01, 0.06), sr, 0.08);
}));
/** 蔵の戸の錠を、引いて確かめる「ガチャ」。鉄の錠が、鎹（かすがい）の中で 2〜3 度当たり、厚い戸の板が受ける。 */
const jomae = many(3, (n) => wave(`jomae-${n}`, 0.7, 1, 1672 + n, (d, sr, r) => {
  const p = pick(r, 0.92, 1.08), hits = [[0.002, 1], [pick(r, 0.09, 0.13), 0.8], [pick(r, 0.2, 0.27), 0.5]];
  for (const [at, k] of hits) {
    ring(d, sr, at, [[1310 * p * pick(r, 0.96, 1.04), 1, 0.07], [2240 * p, 0.8, 0.055], [3460 * p, 0.6, 0.04], [5150 * p, 0.35, 0.025], [760 * p, 0.5, 0.05]], k, 0.00012);
    ring(d, sr, at, [[182, 1, 0.08], [305, 0.6, 0.06]], 0.4 * k, 0.002); // 戸の板
    burst(d, sr, r, at, 0.35 * k, 1500, 6500, 0.004);
  }
  echo(d, sr, KURUWA.slice(0, 3));
  return punch(ends(d, sr, 0.0004, 0.08), sr, 0.14);
}));
/** 社の拝殿の鈴を、綱で振る「がらん、がらん」。真鍮の鈴の中の玉が、内側を転がって当たる。 */
const yashirosuzu = many(3, (n) => wave(`yashirosuzu-${n}`, 2.2, 1, 1676 + n, (d, sr, r) => {
  const p = pick(r, 0.94, 1.06), body = [[1130 * p, 1, 0.34, 6, 0.4], [1870 * p, 0.8, 0.26], [2960 * p, 0.7, 0.2, 9, 0.4], [4320 * p, 0.5, 0.14], [6100 * p, 0.3, 0.09], [640 * p, 0.45, 0.2]];
  for (let s = 0; s < 3; s++) { // 3 度振る。1 度に、玉が 2〜3 度当たる
    const t0 = 0.003 + s * pick(r, 0.42, 0.5);
    for (let i = 0, t = t0; i < 2 + (r() < 0.6 ? 1 : 0); i++, t += pick(r, 0.07, 0.13)) ring(d, sr, t, body, (i ? 0.6 : 1) * pick(r, 0.6, 1) * (1 - 0.15 * s), 0.00009);
  }
  echo(d, sr, KURUWA.slice(0, 3));
  return punch(ends(d, sr, 0.0005, 0.3), sr, 0.13);
}));
/** 大幣（おおぬさ）を、左・右・左と振る。束ねた紙垂（しで）が、風を切って、触れ合う。 */
const onusa = many(3, (n) => wave(`onusa-${n}`, 0.75, 1, 1680 + n, (d, sr, r) => {
  const len = pick(r, 0.46, 0.56), b = noise(len, sr, r), flap = pick(r, 22, 30), jag = drift(r, 60);
  filter(filter(b, sr, 'highpass', 1500, 0.6), sr, 'lowpass', 7200, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 1.3 * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(2 * Math.PI * flap * t)) ** 2) * (0.5 + jag(t)));
  add(d, b, sr, 0.003, 1);
  for (let i = 0; i < 16; i++) ring(d, sr, 0.03 + (len - 0.06) * r(), [[pickLog(r, 1800, 5200), 1, 0.004]], 0.2 * r(), 0.00005); // 紙どうしが当たる
  return punch(ends(d, sr, 0.02, 0.08), sr, 0.08);
}));
/** 橋の板が、踏まれてきしむ。釘と桁の上で、板が、わずかに動く。 */
const hashikishimi = many(4, (n) => wave(`hashikishimi-${n}`, 0.5, 1, 1684 + n, (d, sr, r) => {
  const p = pick(r, 0.85, 1.2), len = pick(r, 0.2, 0.32);
  creak(d, sr, r, 0.004, len, (t) => 52 - 60 * t, [[315 * p, 1, 0.028], [655 * p, 0.8, 0.02], [1180 * p, 0.5, 0.012], [2050 * p, 0.25, 0.007]], 0.5, 0.6);
  thud(d, sr, 0.004, 0.2, 82 * p, 0.07, 0.006);
  return punch(ends(d, sr, 0.004, 0.08), sr, 0.09);
}));

// ================================================================ C. 場所の音

/**
 * 竹やぶの葉。細く堅い葉が、数えきれないほど触れ合う「さらさら」。木の葉より高く乾いていて、風の強弱で、波のように寄せる。
 * 2 つの層: yowai = そよ風の、細かい触れ合い・tsuyoi = 風が渡るときの、やぶ全体のざわめき。
 */
const takeha = [['yowai', 1701, 2600, 9500, 0.55, 3.2], ['tsuyoi', 1702, 1500, 8000, 0.8, 1.6]].map(([name, seed, lo, hi, deep, rate]) => wave(`takeha-${name}`, 13 + 1, 1, seed, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'highpass', lo, 0.6), sr, 'lowpass', hi, 0.6);
  yield;
  const gust = drift(r, 1 / rate), fine = drift(r, 13), grain = drift(r, 170);
  sway(d, sr, (t) => (1 - deep + deep * gust(t) ** 1.6) * (0.6 + 0.6 * fine(t)));
  shape(d, sr, (t) => 0.55 + 0.9 * grain(t) ** 2); // 葉の 1 枚ずつの、粒
  yield;
  return even(seam(d, sr, 1), 0.13);
}));
/** 竹の幹どうしが、風で当たる「コン」。太い、空の筒なので、低く、よく通る。 */
const takekon = many(5, (n) => wave(`takekon-${n}`, 0.5, 0.5, 1705 + n, (d, sr, r) => {
  const f = [236, 284, 318, 262, 352][n] * pick(r, 0.97, 1.03);
  ring(d, sr, 0.001, [[f, 1, 0.13], [f * 2.71, 0.85, 0.06], [f * 4.6, 0.5, 0.035], [f * 6.9, 0.22, 0.02]], 1, 0.0005);
  ring(d, sr, 0.0014, [[f * 1.08, 1, 0.1], [f * 2.9, 0.4, 0.05]], 0.5, 0.0009); // 相手の幹
  if (r() < 0.5) ring(d, sr, pick(r, 0.09, 0.15), [[f * 1.02, 1, 0.09], [f * 2.75, 0.4, 0.04]], 0.32, 0.001); // 揺り返して、もう 1 度
  echo(d, sr, [[0.022, 0.2, 2200], [0.047, 0.13, 1600], [0.081, 0.08, 1100]]); // やぶの中
  return punch(ends(d, sr, 0.0006, 0.08), sr, 0.16);
}));
/** 竹の幹どうしが、こすれる「キイ」。節の所が、引っかかっては滑る。間はふぞろいで、人の声の高さの並びにはならない。 */
const takekii = many(3, (n) => wave(`takekii-${n}`, 0.8, 1, 1711 + n, (d, sr, r) => {
  const len = pick(r, 0.42, 0.6), f = pick(r, 1250, 1750), bend = pick(r, -0.12, 0.16);
  creak(d, sr, r, 0.004, len, (t) => 150 + 90 * Math.sin((Math.PI * t) / len), [[f, 1, 0.012], [f * 1.63, 0.7, 0.008], [f * 2.48, 0.45, 0.006], [f * 0.52, 0.35, 0.014]].map(([q, a, t60]) => [q * (1 + bend * r()), a, t60]), 0.3, 0.7);
  add(d, shape(hiss(len, sr, r, 1800, 6000), sr, (t) => Math.sin((Math.PI * t) / len) * (0.3 + drift(r, 40)(t))), sr, 0.004, 0.06);
  return punch(ends(d, sr, 0.006, 0.08), sr, 0.07);
}));
/**
 * 松風。細い針の葉の 1 本ずつが、風を切って鳴る。広い葉のこすれる音が無いので、高く細く、遠い潮のように寄せては引く。
 */
const matsukaze = wave('matsukaze', 15 + 1.2, 1, 1721, function* (d, sr, r) {
  white(d, r);
  filter(filter(d, sr, 'highpass', 2200, 0.7), sr, 'lowpass', 7800, 0.6);
  filter(d, sr, 'peaking', 4300, 1.1, 7);
  yield;
  const swell = drift(r, 0.3), fine = drift(r, 2.3), thin = white(new Float32Array(d.length), r), slide = drift(r, 0.22);
  sweep(thin, sr, 'bandpass', (t) => 3300 + 1700 * slide(t), 7); // 風の速さで上下する、細い鳴り
  yield;
  for (let i = 0; i < d.length; i++) d[i] = 0.75 * d[i] + 0.8 * thin[i];
  sway(d, sr, (t) => (0.25 + 0.75 * swell(t) ** 1.5) * (0.75 + 0.35 * fine(t)));
  yield;
  return even(seam(d, sr, 1.2), 0.12);
});

/** 馬房の馬が、床の板を踏み替える。厚い板と、その下のすき間が、低く鳴る。 */
const yukaita = many(4, (n) => wave(`yukaita-${n}`, 0.5, 0.5, 1731 + n, (d, sr, r) => {
  const p = pick(r, 0.9, 1.12);
  thud(d, sr, 0.0015, 0.6, 84 * p, 0.12, 0.004);
  ring(d, sr, 0.0015, [[168 * p, 1, 0.12], [287 * p, 0.9, 0.09], [455 * p, 0.7, 0.06], [820 * p, 0.45, 0.03]], 1.2, 0.0009);
  ring(d, sr, 0.001, [[pick(r, 900, 1300), 1, 0.012]], 0.4, 0.0003); // 蹄の縁
  if (r() < 0.5) scuff(d, sr, r, pick(r, 0.07, 0.12), 0.14, 0.25, 300, 2200, 0.7); // 敷き藁を引く
  echo(d, sr, DOMA.slice(0, 3));
  return punch(ends(d, sr, 0.001, 0.1), sr, 0.2);
}));
/** 馬が、切り藁や干し草を食む。臼の歯で、ゆっくりすりつぶす「もぐ、もぐ」。 */
const warahami = many(4, (n) => wave(`warahami-${n}`, 0.5, 1, 1736 + n, (d, sr, r) => {
  const len = pick(r, 0.24, 0.3), b = noise(len, sr, r), jag = drift(r, 75);
  filter(sweep(b, sr, 'bandpass', (t) => 1500 - 500 * (t / len), 0.9), sr, 'lowpass', 4200, 0.6);
  shape(b, sr, (t) => Math.sin((Math.PI * t) / len) ** 0.6 * (0.2 + 1.3 * jag(t) ** 2));
  add(d, b, sr, 0.003, 1);
  for (let i = 0; i < 12; i++) ring(d, sr, 0.01 + (len - 0.03) * r(), [[pickLog(r, 900, 3600), 1, 0.005]], 0.45 * r(), 0.00008); // 茎がつぶれる
  thud(d, sr, 0.005, 0.25, pick(r, 170, 210), 0.05, 0.006); // あごの骨
  return punch(ends(d, sr, 0.008, 0.06), sr, 0.09);
}));
/**
 * 馬の、低いいななき（鼻を鳴らすように、短く）。人が近づいたとき、飼葉を待つときの「ぶふふふ」。高い笛の声は入らない。
 * のどの声をそのまま鳴らすと、人のうなり声に聞こえるので、息のふるえ（1 秒に 13〜16）を主にして、のどの低い震えは、その下に薄く敷く。
 */
const ibae = many(3, (n) => wave(`ibae-${n}`, 1.3, 0.5, 1741 + n, function* (d, sr, r) {
  const len = pick(r, 0.75, 1.0), p = pick(r, 0.9, 1.1), rate = pick(r, 13, 16), env = line([[0, 0], [0.07, 0.8], [0.28, 1], [0.7 * len, 0.6], [len, 0]]);
  const flutter = (t) => Math.max(0, Math.cos(2 * Math.PI * rate * t * (1 - 0.18 * t))) ** 1.4;
  const low = (k, f) => Math.exp(-(((f - 260) / 170) ** 2)) + 0.12 / k; // 胸と長い鼻の、低い響きだけ
  low.count = 10;
  yield* tones(d, sr, 0.01, len, (t) => p * (104 - 26 * (t / len)) * (1 + 0.05 * Math.sin(2 * Math.PI * rate * t)), (t) => 0.4 * env(t) * flutter(t), low);
  const air = noise(len, sr, r);
  filter(filter(air, sr, 'lowpass', 1700, 0.6), sr, 'highpass', 140);
  filter(air, sr, 'peaking', 430, 0.9, 6);
  shape(air, sr, (t) => env(t) * (0.1 + 0.9 * flutter(t)));
  add(d, air, sr, 0.01, 1.3);
  echo(d, sr, DOMA.slice(0, 3));
  return punch(ends(d, sr, 0.006, 0.12), sr, 0.2);
}));

/** 鰐口（わにぐち）。堂の軒に吊った、平たい銅のうつろな鈴を、太い綱の結び目で打つ「がん」。澄まずに、にごって短い。 */
const waniguchi = many(3, (n) => wave(`waniguchi-${n}`, 1.6, 0.5, 1751 + n, (d, sr, r) => {
  const p = pick(r, 0.93, 1.07);
  for (const [at, k] of [[0.002, 1], [pick(r, 0.05, 0.08), 0.35]]) // 綱の結び目が、はねて、もう 1 度触れる
    ring(d, sr, at, [[392 * p, 1, 0.75, 5, 0.5], [612 * p, 0.9, 0.55, 7, 0.5], [884 * p, 0.8, 0.42], [1270 * p, 0.7, 0.3, 11, 0.4], [1760 * p, 0.5, 0.2], [2480 * p, 0.35, 0.13], [3550 * p, 0.2, 0.08]], k, 0.0005);
  burst(d, sr, r, 0.001, 0.5, 600, 3200, 0.008);
  echo(d, sr, KURUWA.slice(0, 3));
  return punch(ends(d, sr, 0.0006, 0.3), sr, 0.2);
}));
/** 賽銭。銭が 2〜3 枚、賽銭箱の桟に当たって、中へ落ちる。 */
const saisen = many(3, (n) => wave(`saisen-${n}`, 0.8, 1, 1755 + n, (d, sr, r) => {
  let t = 0.002;
  for (let i = 0, coins = 2 + (r() < 0.5 ? 1 : 0); i < coins; i++, t += pick(r, 0.03, 0.09)) {
    const f = pick(r, 3900, 4800);
    ring(d, sr, t, [[f, 1, 0.06], [f * 1.62, 0.6, 0.04], [f * 2.3, 0.3, 0.02]], pick(r, 0.5, 1), 0.00005); // 銭
    ring(d, sr, t, [[pick(r, 330, 460), 1, 0.05], [pick(r, 700, 900), 0.5, 0.03]], 0.6, 0.0006); // 箱の桟
    ring(d, sr, t + pick(r, 0.12, 0.2), [[f * 0.98, 1, 0.03], [pick(r, 250, 340), 0.9, 0.06]], 0.35, 0.0002); // 底に落ちる
  }
  echo(d, sr, KURUWA.slice(0, 2));
  return punch(ends(d, sr, 0.0004, 0.1), sr, 0.11);
}));

/** 舟着きの杭や、岸の石に当たる、小さな波「ちゃぷ」。 */
const kishinami = many(4, (n) => wave(`kishinami-${n}`, 0.9, 0.5, 1761 + n, (d, sr, r) => {
  add(d, shape(hiss(0.3, sr, r, 380, 2600), sr, (t) => smooth(0, 0.05, t) * Math.exp(-t / 0.09) * (0.5 + drift(r, 30)(t))), sr, 0.003, 0.5);
  for (let i = 0; i < 16; i++) bubble(d, sr, 0.02 + 0.55 * r() ** 1.4, pickLog(r, 0.003, 0.013), 0.8 * r() ** 1.3, 0.08);
  return punch(ends(d, sr, 0.004, 0.2), sr, 0.11);
}));
/** 舟をつないだ舫い縄が、杭に巻いた所で、きしむ。舟が波で引かれるたびに、麻の縄が締まる。 */
const moyai = many(3, (n) => wave(`moyai-${n}`, 0.9, 1, 1766 + n, (d, sr, r) => {
  const len = pick(r, 0.5, 0.7), p = pick(r, 0.88, 1.15);
  creak(d, sr, r, 0.004, len, (t) => 26 + 30 * Math.sin((Math.PI * t) / len), [[360 * p, 1, 0.022], [790 * p, 0.8, 0.015], [1450 * p, 0.5, 0.01], [2500 * p, 0.25, 0.006]], 0.45, 0.65);
  add(d, shape(hiss(len, sr, r, 500, 2600), sr, (t) => Math.sin((Math.PI * t) / len) * (0.3 + drift(r, 30)(t))), sr, 0.004, 0.08);
  return punch(ends(d, sr, 0.006, 0.1), sr, 0.08);
}));
/** つないだ舟どうし、舟と杭が、波で軽く当たる「ごとん」。うつろな舟の胴が、低く鳴る。 */
const funeatari = many(3, (n) => wave(`funeatari-${n}`, 0.9, 0.5, 1771 + n, (d, sr, r) => {
  const p = pick(r, 0.88, 1.12);
  thud(d, sr, 0.002, 2.4, 92 * p, 0.14, 0.004);
  ring(d, sr, 0.002, [[226 * p, 1, 0.11], [398 * p, 0.6, 0.08], [705 * p, 0.3, 0.045]], 1.2, 0.002);
  if (r() < 0.6) { const at = pick(r, 0.12, 0.2); thud(d, sr, at, 0.4, 98 * p, 0.1, 0.007); ring(d, sr, at, [[240 * p, 1, 0.08]], 0.3, 0.002); }
  for (let i = 0; i < 8; i++) bubble(d, sr, 0.05 + 0.5 * r(), pickLog(r, 0.003, 0.01), 0.14 * r(), 0.08); // 舟のわきの水
  return punch(ends(d, sr, 0.002, 0.2), sr, 0.17);
}));

/** 前もって作っておく波形。 */
export const SHIRO = {
  teppo, karuka, masu, tokaki, masukotsu, komesara, tawara, nawashime, jorenzabu, dorobota, usu, furui, hasami, edaochi, takebiki, taketaore, kama, kawara,
  odaiko, tama, gohasan, kamisoroe, kamitoji, susuru, zokinsusugi, zokinfuki, kiseru, zorihataki, koi, hifuki, hitai, warauchi, warasuri, jomae, yashirosuzu, onusa, hashikishimi,
  takeha, takekon, takekii, matsukaze: [matsukaze], yukaita, warahami, ibae, waniguchi, saisen, kishinami, moyai, funeatari,
};
/** 高さを、鳴らすたびに変える幅（割合）。太鼓と鈴は、同じ物なので、ほとんど変えない。 */
const SLACK = { odaiko: 0.006, yashirosuzu: 0.01, waniguchi: 0.01, teppo: 0.05, taketaore: 0, komesara: 0.02 };
/** 城内の音を 1 度鳴らす。name = 上の表の名・gain = 大きさ・dur = ここで切る秒。 */
export const playShiro = (name) => (ctx, out, when, { gain = 1, seed = 1, dur = null } = {}) => {
  const slack = SLACK[name] ?? 0.04;
  return shot(ctx, out, choose(SHIRO[name], seed), when, { gain: gain * pick(dice(seed + 3), 0.84, 1.05), rate: pick(dice(seed + 5), 1 - slack, 1 + slack), dur, tail: 0.05 });
};
/**
 * 竹やぶの葉。set({ level }): 風の強さ（0〜1）。弱い風では細かい触れ合いだけ、強い風で、やぶ全体がざわめく。
 * 置き場所（遠さと左右）は、つなぐ側が付ける。
 */
export const makeTakeyabu = (ctx, { seed = 1, level = 0.3, at = null } = {}) => layers(ctx, [
  { w: takeha[0], gain: (p) => 0.75 * smooth(0.03, 0.4, p.level) * (1 - 0.45 * smooth(0.5, 0.95, p.level)) },
  { w: takeha[1], gain: (p) => 1.1 * smooth(0.28, 0.95, p.level), rate: (p) => 0.9 + 0.2 * p.level },
], { level }, { seed, soft: 0.7, open: 1.2, at });
/** 松風。set({ level }): 風の強さ（0〜1）。強いほど、大きく、少し高く鳴る。 */
export const makeMatsukaze = (ctx, { seed = 1, level = 0.3, at = null } = {}) => layers(ctx, [{ w: matsukaze, gain: (p) => 0.9 * smooth(0.06, 0.85, p.level), rate: (p) => 0.88 + 0.26 * p.level }], { level }, { seed, soft: 0.8, open: 1.5, at });
