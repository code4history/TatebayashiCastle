// 伝説の演出の、置き場所と時間の割り振り（three.js に頼らない。試験から読める）。

/**
 * 法泉寺の金の亀（『館林双書 第16巻 館林の伝説』149〜150 頁「変身した黄金造りの亀」）。
 * 寺宝の黄金の亀は吉事の前触れを示し、山号「瑞亀山」の由来になった。大水の年、人々が水防に出ている隙に寺を抜け出したと伝わる。
 * 亀がいなくなった年は書かれていない（嘉永元年よりずっと前）。ここでは、観音堂の前から這い出す姿を、くり返して見せる。
 * x・y は現地の座標（東・北, m）。heading は進む向き（北から時計回りの度）。
 */
export const LORE = [
  { id: 'hosenji_kame', kind: 'kame', x: -882.7, y: 441.0, heading: 241, run: 7.0 },
];

const CYCLE = 26; // 1 巡の秒数: 光る → 這う → 立ち止まって光る → 消える

/** 1 巡の中の時刻（秒）から、進んだ割合（0〜1）・大きさ・光の強さを返す。 */
export function kameStep(t) {
  const u = ((t % CYCLE) + CYCLE) % CYCLE;
  if (u < 3) return { along: 0, scale: Math.min(1, u / 1.2), shine: 0.5 + 0.5 * Math.sin(u * 3.2), walking: false };
  if (u < 17) return { along: (u - 3) / 14, scale: 1, shine: 0.25, walking: true };
  if (u < 22) return { along: 1, scale: 1, shine: 0.6 + 0.4 * Math.sin((u - 17) * 4.0), walking: false };
  return { along: 1, scale: Math.max(0, 1 - (u - 22) / 3), shine: 0.3, walking: false };
}
