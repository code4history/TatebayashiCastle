// 刀の打ち合い（片葉の葦）。構えの表と、2 人 1 組の打ち合いの拍（時刻から、間合い・構え・火花）を決める。three.js に頼らない。
//
// 構えは、体の局所の座標（前 +z・上 +y・右手 −x）で、鍔ぎわの位置 h・切っ先の向き b・峰の向き s。刃は、峰の反対。
// 打つ人の刀と、受ける人の刀が、2 人のまん中で交わるように、間合い（2 人の間の距離）と組にして決めてある。
import { clamp01, easeOut, hash, lerp, sm } from '../legend_core.js';

export const POSES = {
  seigan: { h: [0, 0.98, 0.34], b: [0, 0.35, 0.94], s: [0, 0.94, -0.35] }, // 中段
  jodan: { h: [0.02, 1.62, 0.12], b: [0.06, 0.6, -0.8], s: [0, -0.8, -0.6], stoop: -0.12 }, // 上段
  men: { h: [0, 1.2, 0.49], b: [0, 0.3, 0.95], s: [0, 0.95, -0.3], stoop: 0.2, drop: 0.07, lunge: 1 }, // 真っ向へ打ち込む
  kesa: { h: [0.05, 1.07, 0.47], b: [0.38, 0.12, 0.92], s: [-0.5, 0.8, 0], stoop: 0.18, drop: 0.08, lunge: 1 }, // 斜めに斬る
  uke: { h: [-0.1, 1.42, 0.33], b: [0.95, 0.12, 0.28], s: [0, 0.35, -0.94], stoop: -0.08, drop: 0.06 }, // 頭の上で受ける
  yoko: { h: [-0.17, 1.1, 0.37], b: [0.42, 0.88, 0.2], s: [0.3, 0, -0.95], stoop: -0.03, drop: 0.05 }, // 脇で受ける
  hasso: { h: [-0.24, 1.3, 0.18], b: [-0.1, 0.96, -0.25], s: [0, -0.25, -0.97] }, // 八相
  tsuba: { h: [0, 1.13, 0.4], b: [0.16, 0.95, 0.24], s: [0, 0.24, -0.97], stoop: 0.12, drop: 0.08, lunge: 0.8 }, // 鍔迫り合い
  tsuki: { h: [0, 1.14, 0.53], b: [0, 0.04, 1], s: [0, 1, -0.04], stoop: 0.24, drop: 0.09, lunge: 1.2 }, // 突き
  tate: { h: [0, 1.12, 0.29], b: [0, 1, 0.02], s: [0, 0.02, -1] }, // 顔の前に、まっすぐ立てる
  sage: { h: [-0.14, 0.86, 0.24], b: [-0.22, -0.5, 0.84], s: [0, 0.84, 0.5] }, // 下げる
};

/** 1 組の拍（6.6 秒で一回り）。[時刻, 打つ側 A の構え, 受ける側 D の構え, 間合い（m）, 回り（度）, つなぎ]。つなぎ: 's' なめらか・'c' 打ち込み（速く、終わりが最も速い）。 */
const BEATS = [
  [0.0, 'seigan', 'seigan', 2.1, 0, 's'],
  [0.62, 'jodan', 'seigan', 1.62, 4, 's'],
  [0.78, 'men', 'uke', 1.36, 5, 'c'], // 1 合め
  [1.1, 'jodan', 'uke', 1.55, 8, 's'],
  [1.45, 'seigan', 'hasso', 1.6, 12, 's'],
  [1.6, 'yoko', 'kesa', 1.34, 14, 'c'], // 2 合め
  [1.95, 'hasso', 'hasso', 1.5, 20, 's'],
  [2.12, 'tsuba', 'tsuba', 0.98, 24, 'c'], // 3 合め。鍔迫り合い
  [3.3, 'tsuba', 'tsuba', 0.94, 62, 's'],
  [3.55, 'seigan', 'seigan', 2.35, 66, 'j'], // 飛び離れる
  [4.35, 'seigan', 'seigan', 2.1, 96, 's'],
  [4.6, 'tsuki', 'yoko', 1.42, 98, 'c'], // 4 合め
  [5.0, 'seigan', 'jodan', 1.55, 102, 's'],
  [5.15, 'uke', 'men', 1.36, 104, 'c'], // 5 合め
  [5.6, 'seigan', 'seigan', 1.8, 110, 's'],
  [6.6, 'seigan', 'seigan', 2.1, 118, 's'],
];
export const CYCLE = BEATS[BEATS.length - 1][0];
const SPIN = BEATS[BEATS.length - 1][4];
/** 刀が当たる時刻（一回りの中）。 */
export const CLASHES = [0.78, 1.6, 2.12, 4.6, 5.15];

const mix = (a, b, k) => ['h', 'b', 's'].reduce((o, c) => { o[c] = a[c].map((v, i) => lerp(v, b[c][i], k)); return o; }, {
  stoop: lerp(a.stoop || 0, b.stoop || 0, k), drop: lerp(a.drop || 0.02, b.drop || 0.02, k), lunge: lerp(a.lunge || 0.45, b.lunge || 0.45, k),
});
/** 名前の付いた 2 つの構えの間。 */
export const between = (a, b, k) => mix(POSES[a], POSES[b], k);

/**
 * 1 組の、時刻 u（組ごとの時計。秒）の姿。
 * 返り値: { A, D: 構え, gap: 間合い, turn: 回り（度。回るほど増える）, hop: 飛び離れる高さ, clash: 直前に当たってからの秒, hit: 何合めか（通し番号） }
 */
export function duel(u) {
  const n = Math.floor(u / CYCLE), t = u - n * CYCLE;
  let i = 0;
  while (i < BEATS.length - 2 && t >= BEATS[i + 1][0]) i++;
  const a = BEATS[i], b = BEATS[i + 1], x = (t - a[0]) / (b[0] - a[0]);
  const k = b[5] === 'c' ? x * x * (1.6 - 0.6 * x) : b[5] === 'j' ? easeOut(x) : sm(x);
  let last = -1;
  for (let c = 0; c < CLASHES.length; c++) if (t >= CLASHES[c]) last = c;
  const since = last >= 0 ? t - CLASHES[last] : n > 0 ? t + CYCLE - CLASHES[CLASHES.length - 1] : 99;
  // 当たった反動: 刀がはじかれて震える
  const jar = since < 0.3 ? Math.exp(-since * 14) * Math.sin(since * 70) : 0;
  const out = {
    A: mix(POSES[a[1]], POSES[b[1]], k), D: mix(POSES[a[2]], POSES[b[2]], k), gap: lerp(a[3], b[3], k), turn: n * SPIN + lerp(a[4], b[4], sm(x)),
    hop: b[5] === 'j' ? 0.22 * Math.sin(Math.PI * clamp01(x)) : 0, clash: since, hit: n * CLASHES.length + last,
    grind: t > 2.12 && t < 3.3 ? sm((t - 2.12) / 0.15) * (1 - sm((t - 3.15) / 0.15)) : 0,
  };
  // 鍔迫り合いの、押し引き
  out.push = 0.07 * out.grind * Math.sin((t - 2.12) * 7.5);
  for (const p of [out.A, out.D]) { p.h = [p.h[0], p.h[1] + 0.035 * jar, p.h[2] - 0.03 * Math.abs(jar)]; p.b = [p.b[0] + 0.1 * jar, p.b[1], p.b[2]]; }
  return out;
}

/** 火花 1 粒の、当たってから s 秒の位置（当たった所からの m）と明るさ。i は粒の番号・hit は何合めか。 */
export function ember(i, hit, s) {
  const r = (q) => hash(i * 5.7 + hit * 11.3 + q);
  const a = r(1) * Math.PI * 2, v = 1.2 + 2.6 * r(2);
  return { x: Math.cos(a) * v * s, y: Math.sin(a) * v * s, z: (0.6 + 2.2 * r(3)) * s - 4.9 * s * s, a: Math.max(0, 1 - s / (0.22 + 0.3 * r(4))) };
}
