// 風（演出）。three.js に頼らない（試験から読める）。
// 群馬の南東では、秋から冬に、赤城おろしの西風が強い。西から東へ吹かせ、春と夏は、そよぐくらいにする。
// 強さは、季節の強さ × 突風の波。突風は、西から東へ、町を渡って行く。シェーダー（木の葉・暖簾）も、同じ式を使う（WIND_GLSL）。
// 座標は現地（x が東・y が北。m）。t は秒。返す強さは 0（凪）〜1（冬の突風）。

/** 風の吹いて行く向き（東）。 */
export const WIND_TO = [1, 0];

/** 季節ごとの、ふだんの強さと、突風の強さ。 */
export const WIND = {
  haru: { base: 0.1, gust: 0.16 },
  natsu: { base: 0.07, gust: 0.12 },
  aki: { base: 0.22, gust: 0.42 },
  fuyu: { base: 0.34, gust: 0.66 },
  yuki: { base: 0.26, gust: 0.5 },
};

/** 突風の波（0〜1）。34 秒ほどの間を置いて強まり、同じ所では数秒つづく。東へ毎秒 9〜13 m で渡る。 */
export function gustAt(t, x, y) {
  const a = 0.5 + 0.5 * Math.sin((x - 11 * t) * 0.0168 + y * 0.004);
  const b = 0.5 + 0.5 * Math.sin((x - 13 * t) * 0.061 - y * 0.017 + 1.7);
  const c = 0.5 + 0.5 * Math.sin((x - 9 * t) * 0.149 + y * 0.05 + 0.6);
  const g = a * a * a * (0.62 + 0.38 * b) + 0.12 * b * c;
  return Math.min(1, g);
}

/** その所・その時の風の強さ（0〜1）。season は calendar.js の季節。 */
export function windAt(t, x, y, season = 'fuyu') {
  const w = WIND[season] || WIND.natsu;
  return Math.min(1, w.base + w.gust * gustAt(t, x, y));
}

/** シェーダーの側の、同じ式。uWind = [ふだんの強さ, 突風の強さ, 秒, 効かせるか（0 か 1）]。p は [東, 北]。 */
export const WIND_GLSL = /* glsl */ `
uniform vec4 uWind;
float tbWind(vec2 p) {
  float t = uWind.z;
  float a = .5 + .5 * sin((p.x - 11. * t) * .0168 + p.y * .004);
  float b = .5 + .5 * sin((p.x - 13. * t) * .061 - p.y * .017 + 1.7);
  float c = .5 + .5 * sin((p.x - 9. * t) * .149 + p.y * .05 + .6);
  return uWind.w * min(1., uWind.x + uWind.y * min(1., a * a * a * (.62 + .38 * b) + .12 * b * c));
}
`;
