// 視点の計算（three.js に頼らない）: 点の集まりが、画面の決めた範囲にちょうど入る「眺める」視点を求める。
// 開いた直後に、城と町の全体を、画面の部品に隠れない所へ大きく見せるのに使う。
const DEG = Math.PI / 180;

/**
 * 点の全部が入る、いちばん近い視点。
 * @param {Array<[number, number]>} points 現地の点（東, 北）
 * @param {{az: number, el: number, fov: number, aspect: number, pad?: {top: number, right: number, bottom: number, left: number}}} o
 *   az・el は方位と仰角（度）、fov は縦の画角（度）、pad は画面の端から空ける割合（0〜1）
 * @returns {{x: number, y: number, dist: number, az: number, el: number}}
 */
export function fitOrbit(points, o) {
  const pad = { top: 0, right: 0, bottom: 0, left: 0, ...o.pad };
  const L = -1 + 2 * pad.left;
  const R = 1 - 2 * pad.right;
  const B = -1 + 2 * pad.bottom;
  const T = 1 - 2 * pad.top;
  const a = o.az * DEG;
  const e = o.el * DEG;
  const tv = Math.tan((o.fov * DEG) / 2);
  const th = tv * o.aspect;
  // 見る向き f・画面の右 r・画面の上 u
  const f = [-Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), -Math.sin(e)];
  const g = [-Math.sin(a), -Math.cos(a)]; // 地面の上の、奥の向き
  const r = [g[1], -g[0], 0];
  const u = [Math.sin(e) * g[0], Math.sin(e) * g[1], Math.cos(e)];
  let x = points.reduce((s, p) => s + p[0], 0) / points.length;
  let y = points.reduce((s, p) => s + p[1], 0) / points.length;
  let dist = 1500;
  for (let k = 0; k < 60; k++) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of points) {
      const dx = p[0] - x;
      const dy = p[1] - y;
      const depth = Math.max(1, dist + dx * f[0] + dy * f[1]);
      const X = (dx * r[0] + dy * r[1]) / (depth * th);
      const Y = (dx * u[0] + dy * u[1]) / (depth * tv);
      if (X < x0) x0 = X;
      if (X > x1) x1 = X;
      if (Y < y0) y0 = Y;
      if (Y > y1) y1 = Y;
    }
    const s = Math.max((x1 - x0) / (R - L), (y1 - y0) / (T - B));
    const cx = (x0 + x1) / 2 - (L + R) / 2;
    const cy = (y0 + y1) / 2 - (B + T) / 2;
    x += r[0] * cx * dist * th * 0.8 + g[0] * ((cy * dist * tv) / Math.sin(e)) * 0.8;
    y += r[1] * cx * dist * th * 0.8 + g[1] * ((cy * dist * tv) / Math.sin(e)) * 0.8;
    dist = Math.min(9000, Math.max(20, dist * s ** 0.85));
    if (Math.abs(s - 1) < 0.002 && Math.abs(cx) < 0.002 && Math.abs(cy) < 0.002) break;
  }
  return { x: Math.round(x), y: Math.round(y), dist: Math.round(dist), az: o.az, el: o.el };
}

/**
 * 点のうち、画面の部品の下に入るものの割合（0〜1）。
 * @param {Array<[number, number]>} points 現地の点（東, 北）
 * @param {{x: number, y: number, dist: number, az: number, el: number}} view 視点
 * @param {{w: number, h: number, fov: number, rects: Array<{x0: number, y0: number, x1: number, y1: number}>}} o 画面の大きさ（px）・画角・部品の箱（px）
 */
export function hiddenShare(points, view, { w, h, fov, rects }) {
  const a = view.az * DEG;
  const e = view.el * DEG;
  const tv = Math.tan((fov * DEG) / 2);
  const th = (tv * w) / h;
  const g = [-Math.sin(a), -Math.cos(a)];
  let n = 0;
  for (const p of points) {
    const dx = p[0] - view.x;
    const dy = p[1] - view.y;
    const away = dx * g[0] + dy * g[1];
    const depth = Math.max(1, view.dist + away * Math.cos(e));
    const X = ((dx * g[1] - dy * g[0]) / (depth * th) / 2 + 0.5) * w;
    const Y = (0.5 - (away * Math.sin(e)) / (depth * tv) / 2) * h;
    if (rects.some((r) => X > r.x0 && X < r.x1 && Y > r.y0 && Y < r.y1)) n++;
  }
  return points.length ? n / points.length : 0;
}

/** 城と町の物の場所（全体の眺めに入れる点）。 */
export const homePoints = (objects) => objects.filter((o) => (o.layer === 'castle' || o.layer === 'town') && Array.isArray(o.anchor)).map((o) => o.anchor);

/**
 * 開いた直後の視点: 城と町の全体。横長の画面は北を上に。縦長の画面は、東西に長い町が小さくならないように、
 * 北西の町の側から、南東の城を見る（この向きがいちばん大きく入り、本丸が画面の上のまん中に来る）。
 * 説明の板などの下に、城と町が隠れるときは、隠れなくなるまで、下を空けていく（窓の大きさや字の大きさで、板の高さが変わるため）。
 * @param {Array<{layer: string, anchor: number[]}>} objects objects.json（城と町の物の場所を使う）
 * @param {{w: number, h: number, fov: number, pad: object, rects?: Array}} o 画面の大きさ・画角・はじめに空けておく割合・部品の箱
 */
export function homeView(objects, { w, h, fov, pad, rects = [] }) {
  const pts = homePoints(objects);
  if (pts.length < 3) return null;
  const aspect = w / Math.max(1, h);
  const dir = aspect >= 0.95 ? { az: 180, el: 40 } : { az: 296, el: 50 };
  let view = null;
  for (let bottom = pad.bottom || 0; bottom <= 0.6; bottom += 0.03) {
    view = fitOrbit(pts, { ...dir, fov, aspect, pad: { ...pad, bottom } });
    if (hiddenShare(pts, view, { w, h, fov, rects }) <= 0.006) break;
  }
  return view;
}
