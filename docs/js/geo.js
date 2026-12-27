// 緯度経度（WGS84）⇔ 現地の直交座標（東 x・北 y, m）と、タイルの計算。
// model3d/geo.py と同じ式: 原点（rules/site.json の lat0・lon0）を中心にした横メルカトル図法（原点での縮尺 1・GRS80）。
// PROJ の書き方では +proj=tmerc +lat_0=<lat0> +lon_0=<lon0> +k=1 +x_0=0 +y_0=0 +ellps=GRS80（manifest.json の geo.proj4）。
// 計算は Krüger の級数（n の 4 次まで）。式を変えるときは、両方を合わせる。
// 同じ点で数が合うことは tests/viewer/test_geo_parity.py で確かめている。
// いまの地図（Web メルカトルのタイル）は、四隅の緯度経度をこの式に通して置く。Web メルカトルのメートルを、そのまま混ぜない。
// このファイルは three.js に頼らない（node でもそのまま読める）。

export const A = 6378137.0;
export const F = 1.0 / 298.257222101; // GRS80
export const D = Math.PI / 180.0;
const N = F / (2.0 - F);
const A1 = (A / (1.0 + N)) * (1.0 + N ** 2 / 4.0 + N ** 4 / 64.0);
// Krüger の級数の係数（n の 4 次まで。model3d/geo.py の _ALPHA・_BETA・_DELTA と同じ）
const ALPHA = [
  N / 2 - (2 * N ** 2) / 3 + (5 * N ** 3) / 16 + (41 * N ** 4) / 180,
  (13 * N ** 2) / 48 - (3 * N ** 3) / 5 + (557 * N ** 4) / 1440,
  (61 * N ** 3) / 240 - (103 * N ** 4) / 140,
  (49561 * N ** 4) / 161280,
];
const BETA = [
  N / 2 - (2 * N ** 2) / 3 + (37 * N ** 3) / 96 - N ** 4 / 360,
  N ** 2 / 48 + N ** 3 / 15 - (437 * N ** 4) / 1440,
  (17 * N ** 3) / 480 - (37 * N ** 4) / 840,
  (4397 * N ** 4) / 161280,
];
const DELTA = [
  2 * N - (2 * N ** 2) / 3 - 2 * N ** 3 + (116 * N ** 4) / 45,
  (7 * N ** 2) / 3 - (8 * N ** 3) / 5 - (227 * N ** 4) / 45,
  (56 * N ** 3) / 15 - (136 * N ** 4) / 35,
  (4279 * N ** 4) / 630,
];
const C = (2.0 * Math.sqrt(N)) / (1.0 + N);

/** 緯度と、中央の経線からの経度の差（度）→ 横メルカトルの [ξ', η']。 */
function xiEta(latDeg, dlonDeg) {
  const s = Math.sin(latDeg * D);
  const t = Math.sinh(Math.atanh(s) - C * Math.atanh(C * s));
  const dl = dlonDeg * D;
  return [Math.atan2(t, Math.cos(dl)), Math.atanh(Math.sin(dl) / Math.sqrt(1.0 + t * t))];
}

function series(xi, eta, coef, sign) {
  let x = xi;
  let y = eta;
  for (let j = 1; j <= coef.length; j++) {
    const c = coef[j - 1];
    x += sign * c * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    y += sign * c * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  return [x, y];
}

export class Site {
  constructor(lat0, lon0, tileSizeM = 128.0) {
    this.lat0 = lat0;
    this.lon0 = lon0;
    this.tileSizeM = tileSizeM;
    // 原点の緯度までの、子午線の弧の長さ
    this.north0 = A1 * series(xiEta(lat0, 0.0)[0], 0.0, ALPHA, +1)[0];
  }

  /** manifest.json の site から作る。 */
  static fromManifest(site) {
    return new Site(site.lat0, site.lon0, site.tile_size_m ?? 128.0);
  }

  /** PROJ の書き方（manifest.json の geo.proj4 と同じになる）。 */
  get proj4() {
    return `+proj=tmerc +lat_0=${this.lat0} +lon_0=${this.lon0} +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs`;
  }

  /** 緯度経度（度）→ [x 東, y 北]（m）。 */
  toLocal(lon, lat) {
    const [xi, eta] = xiEta(lat, lon - this.lon0);
    const [x, y] = series(xi, eta, ALPHA, +1);
    return [A1 * y, A1 * x - this.north0];
  }

  /** [x 東, y 北]（m）→ [経度, 緯度]（度）。 */
  toWgs(x, y) {
    const [xi1, eta1] = series((y + this.north0) / A1, x / A1, BETA, -1);
    const chi = Math.asin(Math.sin(xi1) / Math.cosh(eta1));
    let lat = chi;
    for (let j = 1; j <= DELTA.length; j++) lat += DELTA[j - 1] * Math.sin(2 * j * chi);
    return [this.lon0 + Math.atan2(Math.sinh(eta1), Math.cos(xi1)) / D, lat / D];
  }

  /** 点が入るタイルの番号 [i, j]。タイル (i, j) は x が [i·T, (i+1)·T)、y が [j·T, (j+1)·T)。 */
  tileOf(x, y) {
    const t = this.tileSizeM;
    return [Math.floor(x / t), Math.floor(y / t)];
  }

  tileBounds(i, j) {
    const t = this.tileSizeM;
    return [i * t, j * t, (i + 1) * t, (j + 1) * t];
  }

  /** タイルの名前（"+003_-002" の形）。 */
  tileName(i, j) {
    const f = (v) => (v < 0 ? '-' : '+') + String(Math.abs(v)).padStart(3, '0');
    return `${f(i)}_${f(j)}`;
  }
}

/**
 * 座標の式の確かめ: manifest.json の geo.test_vectors（Python の式から出した見本の値）と、この式が合うか。
 * 式の写し間違いに、端末の上で気づくためのもの。
 * @param {Site} site
 * @param {Array<{x: number, y: number, lon: number, lat: number}>} vectors
 * @returns {{count: number, maxLocalM: number, maxDeg: number, ok: boolean}} 見本が無ければ count 0 で ok
 */
export function checkTestVectors(site, vectors, tolM = 0.001) {
  let maxLocalM = 0;
  let maxDeg = 0;
  for (const v of vectors || []) {
    const [x, y] = site.toLocal(v.lon, v.lat);
    const [lon, lat] = site.toWgs(v.x, v.y);
    maxLocalM = Math.max(maxLocalM, Math.hypot(x - v.x, y - v.y));
    maxDeg = Math.max(maxDeg, Math.abs(lon - v.lon), Math.abs(lat - v.lat));
  }
  // 緯度経度は 10 桁に丸めてあるので、その分（約 0.01 mm）は合わなくてよい
  const ok = !(maxLocalM > tolM) && !(maxDeg > tolM / 100000);
  return { count: (vectors || []).length, maxLocalM, maxDeg, ok };
}

/** 現地の座標（東・北・上）→ three.js / glTF の座標（X 東・Y 上・Z −北）。 */
export function toScene(x, y, z) {
  return [x, z, -y];
}

/** three.js / glTF の座標 → 現地の座標（東・北・上）。 */
export function fromScene(X, Y, Z) {
  return [X, -Z, Y];
}

// ---- いまの地図（Web メルカトルのタイル）----

/** 経度・緯度 → ズーム z のタイルの座標（小数つき。x は東へ、y は南へ増える）。 */
export function lonLatToTileXY(lon, lat, z) {
  const n = 2 ** z;
  const s = Math.sin(lat * D);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}

/** ズーム z のタイルの座標（北西の角）→ [経度, 緯度]。 */
export function tileXYToLonLat(x, y, z) {
  const n = 2 ** z;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) / D;
  return [(x / n) * 360 - 180, lat];
}

/** 度の 10 進 → 「36.24900°N 139.53900°E」の形。 */
export function formatLonLat(lon, lat, digits = 5) {
  return `北緯 ${lat.toFixed(digits)}°・東経 ${lon.toFixed(digits)}°`;
}

/** 現在の座標とカメラ距離（または歩行モード）に対応する Google Maps / OpenStreetMap の URL を返す。 */
export function externalMapUrls(lon, lat, distM = 60, isWalk = false) {
  const z = isWalk ? 19 : Math.round(Math.max(14, Math.min(19, 24.5 - Math.log2(Math.max(20, distM || 60)))));
  const la = lat.toFixed(6);
  const lo = lon.toFixed(6);
  return {
    zoom: z,
    google: `https://www.google.com/maps?q=${la},${lo}&ll=${la},${lo}&z=${z}`,
    osm: `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=${z}/${la}/${lo}`,
  };
}
