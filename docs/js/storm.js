// 夏の夕立と雷（演出）。three.js に頼らない（試験から読める）。
// 館林のあたりは、夏に雷が多い。夏を選んでいる間、ときどき、入道雲が崩れて暗くなり、稲光と大粒の雨が来て、上がる。
// 時刻（秒。夏を選んでからの時間）だけで決まる。間と長さは、見て分かる長さに縮めた見立て。

/** 1 巡りの長さと、始まりからの秒: 雲が湧く（quick は、三把イネの回）・雨・上がる・路面が乾ききる。 */
export const STORM = { cycle: 240, gather: [24, 52], quick: [37, 51], rain: [48, 58, 108, 120], clear: [112, 140], dry: 200, bolts: 11, thunder: [40, 116] };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0〜1 の決まった乱数。 */
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * 夕立の来る方角（度。北から時計回り）。北西（山のほう）と南西（富士山のほう）から、かわるがわる来る。
 * 館林では、南西の方角から来る雷を「三把イネ」と呼んだ。あっという間にやって来るから（『たてばやしの民俗』84 頁）。その回は、前触れを短くする。
 */
export const FROM = [292, 225];
export const fromOf = (round) => FROM[((round % 2) + 2) % 2];

/** 風花（かざはな）: 冬の晴れた日に、山のほうから風に乗って来る、まばらな雪。冬を選んでからの秒 → 0〜1。3 分に 1 度、40 秒ほど。 */
export function kazahanaAt(t) {
  const s = Math.max(0, t) % 180;
  return smooth(34, 46, s) * (1 - smooth(70, 84, s));
}

/** 稲光 1 つの、光り方（始まりからの秒 u → 0〜1）。続けて 2〜3 度またたき、尾を引いて消える。 */
export function flicker(u) {
  if (u < 0 || u > 0.62) return 0;
  const pulse = (at, w, k) => k * Math.max(0, 1 - Math.abs(u - at) / w);
  return Math.min(1, pulse(0.03, 0.045, 1) + pulse(0.15, 0.05, 0.55) + (u > 0.22 ? 0.9 * Math.exp(-(u - 0.22) * 9) * (u < 0.245 ? (u - 0.22) / 0.025 : 1) : 0));
}

/** その時刻の、稲光の並び（1 巡りの中の、始まりの秒・方位〔度。北から時計回り。夕立の来るほうの空〕・遠さ・種）。 */
export function boltsOf(round) {
  const [a, b] = STORM.thunder, n = STORM.bolts, out = [];
  for (let i = 0; i < n; i++) {
    const h = hash(round * 57 + i), far = hash(round * 91 + i * 3.7);
    out.push({ at: a + ((i + 0.15 + 0.7 * h) / n) * (b - a), az: (fromOf(round) + 104 * (hash(round * 13 + i * 7.1) - 0.5) + 360) % 360, far: far < 0.36, seed: 1 + 97 * hash(round * 31 + i * 1.9) });
  }
  return out;
}

/**
 * その時刻の空模様。t は、夏を選んでからの秒。
 * cloud: 雲の広がり（0〜1）・rain: 雨の強さ・wet: 路面の濡れ・flash: 空の明るみ・bolt: 見えている稲妻 { az, seed, k } か null・
 * from: 来る方角（度）・heap: 入道雲の高さの倍率 [北西, 南西]（来るほうの雲が、先に伸びる）。
 */
export function stormAt(t) {
  const round = Math.floor(Math.max(0, t) / STORM.cycle), s = Math.max(0, t) - round * STORM.cycle;
  const from = fromOf(round), quick = from === FROM[1], [g0, g1] = quick ? STORM.quick : STORM.gather, [r0, r1, r2, r3] = STORM.rain, [c0, c1] = STORM.clear;
  const cloud = smooth(g0, g1, s) * (1 - smooth(c0, c1, s));
  const rain = smooth(r0, r1, s) * (1 - smooth(r2, r3, s));
  const wet = smooth(r0 + 2, r1 + 4, s) * (1 - smooth(r3, STORM.dry, s));
  let flash = 0, bolt = null;
  for (const b of boltsOf(round)) {
    const k = flicker(s - b.at);
    if (!k) continue;
    flash = Math.max(flash, k * (b.far ? 0.42 : 1));
    if (!b.far) bolt = { az: b.az, seed: b.seed, k };
  }
  const grow = smooth(4, 40, s) * (1 - smooth(150, 215, s));
  return { cloud, rain, wet, flash, bolt, from, heap: quick ? [1 - 0.25 * grow, 1 + 1.25 * grow] : [1 + 0.22 * grow, 1] };
}
