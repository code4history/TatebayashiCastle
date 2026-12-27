// どのタイルを読むかを決める（計算だけ。three.js に頼らない）。
// 見ている点（眺めるときは注視点、歩くときは立っている点）に近い順に、決めた枚数まで選ぶ。

/**
 * 視点から、タイルを読む半径（m）と枚数の上限を決める。
 * - 歩く: まわり約 5×5 枚。
 * - 眺める: カメラが遠いほど広く読むが、遠すぎるとき（全域を眺めるとき）は読まない（粗い版だけで足りる）。
 * @returns {{radius: number, max: number}}
 */
export function loadPolicy(mode, dist, opts = {}) {
  const tile = opts.tileSize ?? 128;
  const maxTiles = opts.maxTiles ?? 25;
  const far = opts.farDist ?? 900; // これより遠くから眺めるときは、タイルを読まない（10 m の建物が 8 画素ほどで、粗い版で足りる。開いた直後の全体の眺めを軽くする）
  if (mode === 'walk') return { radius: tile * 2.2, max: maxTiles };
  if (dist > far) return { radius: 0, max: 0 };
  const radius = Math.min(tile * 4, Math.max(tile * 1.2, dist * 0.9));
  return { radius, max: maxTiles };
}

/**
 * 読みたいタイルの名前を、近い順に返す。
 * @param {{x: number, y: number}} focus 見ている点（現地の座標）
 * @param {number} radius 読む半径（m）。0 なら、何も読まない
 * @param {Array<{name: string, bounds: number[]}>} tiles manifest.json の tiles
 * @param {number} max 枚数の上限
 */
export function selectTiles(focus, radius, tiles, max) {
  if (!(radius > 0) || max <= 0) return [];
  const out = [];
  for (const t of tiles) {
    const d = distToBox(focus.x, focus.y, t.bounds);
    if (d <= radius) out.push([d, centerDist(focus.x, focus.y, t.bounds), t.name]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1));
  return out.slice(0, max).map((r) => r[2]);
}

/**
 * いま持っているタイルのうち、捨ててよいもの。読む半径より keepExtra（m）以上遠いものと、上限を超えたぶん。
 * 読む半径のすぐ外で、読んだり捨てたりを繰り返さないための余裕。
 */
export function tilesToDrop(focus, radius, loaded, wanted, keepExtra, maxKeep) {
  const want = new Set(wanted);
  const rest = [];
  const drop = [];
  for (const t of loaded) {
    if (want.has(t.name)) continue;
    const d = distToBox(focus.x, focus.y, t.bounds);
    if (!(radius > 0) || d > radius + keepExtra) drop.push(t.name);
    else rest.push([d, t.name]);
  }
  rest.sort((a, b) => b[0] - a[0]);
  let over = want.size + rest.length - maxKeep;
  for (const [, name] of rest) {
    if (over <= 0) break;
    drop.push(name);
    over--;
  }
  return drop;
}

/** 点から箱（[x0, y0, x1, y1]）までの距離（中なら 0）。 */
export function distToBox(x, y, b) {
  const dx = Math.max(b[0] - x, 0, x - b[2]);
  const dy = Math.max(b[1] - y, 0, y - b[3]);
  return Math.hypot(dx, dy);
}

function centerDist(x, y, b) {
  return Math.hypot((b[0] + b[2]) / 2 - x, (b[1] + b[3]) / 2 - y);
}
