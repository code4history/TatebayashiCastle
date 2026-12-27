// 地面の高さを引くための索引。読み込んだ三角形を、水平の升目に振り分けておき、
// 点 (X, Z) の真上・真下にある三角形の高さを、すばやく返す。
// 歩くときの足もとの高さ・名札の高さ・眺めるときの注視点の高さに使う。
// 座標は three.js の座標（X 東・Y 上・Z −北）。このファイルは three.js に頼らない。

export class HeightIndex {
  /**
   * @param {number[]} bounds [minX, minZ, maxX, maxZ]
   * @param {number} cell 升目の 1 辺（m）
   */
  constructor(bounds, cell) {
    this.minX = bounds[0];
    this.minZ = bounds[1];
    this.cell = cell;
    this.nx = Math.max(1, Math.ceil((bounds[2] - bounds[0]) / cell));
    this.nz = Math.max(1, Math.ceil((bounds[3] - bounds[1]) / cell));
    this._chunks = []; // 足された三角形（Float32Array。1 枚につき 9 個の数）
    this._count = 0;
    this.tri = null; // まとめた三角形
    this.start = null; // 升目ごとの始まり（CSR）
    this.items = null; // 升目ごとの三角形の番号
  }

  /**
   * 三角形を足す。positions は頂点の並び（3 個ずつ）、index は三角形の頂点の番号（無ければ順番どおり）。
   * matrix は 4×4 の行列の 16 個の数（列優先。three.js の Matrix4.elements）。平行移動と拡大だけを見る。
   * keep(三角形の番号, 1 つめの頂点の番号) が偽を返した三角形は入れない。
   */
  add(positions, index, matrix, keep = null) {
    const e = matrix || IDENTITY;
    const n = index ? index.length / 3 : positions.length / 9;
    const out = new Float32Array(n * 9);
    let m = 0;
    for (let t = 0; t < n; t++) {
      const ia = index ? index[t * 3] : t * 3;
      if (keep && !keep(t, ia)) continue;
      for (let k = 0; k < 3; k++) {
        const i = (index ? index[t * 3 + k] : t * 3 + k) * 3;
        const x = positions[i];
        const y = positions[i + 1];
        const z = positions[i + 2];
        out[m++] = e[0] * x + e[4] * y + e[8] * z + e[12];
        out[m++] = e[1] * x + e[5] * y + e[9] * z + e[13];
        out[m++] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
    }
    if (m > 0) {
      this._chunks.push(out.subarray(0, m));
      this._count += m / 9;
      this.tri = null;
    }
    return m / 9;
  }

  get triangles() {
    return this._count;
  }

  /** 足した三角形を升目に振り分ける（add のあと、sample の前に 1 回。忘れても sample が呼ぶ）。 */
  build() {
    const tri = new Float32Array(this._count * 9);
    let o = 0;
    for (const c of this._chunks) {
      tri.set(c, o);
      o += c.length;
    }
    this._chunks = [tri];
    const { nx, nz, cell, minX, minZ } = this;
    const counts = new Uint32Array(nx * nz + 1);
    const span = new Int32Array(this._count * 4);
    for (let t = 0; t < this._count; t++) {
      const p = t * 9;
      const x0 = Math.min(tri[p], tri[p + 3], tri[p + 6]);
      const x1 = Math.max(tri[p], tri[p + 3], tri[p + 6]);
      const z0 = Math.min(tri[p + 2], tri[p + 5], tri[p + 8]);
      const z1 = Math.max(tri[p + 2], tri[p + 5], tri[p + 8]);
      const c0 = clampi(Math.floor((x0 - minX) / cell), 0, nx - 1);
      const c1 = clampi(Math.floor((x1 - minX) / cell), 0, nx - 1);
      const r0 = clampi(Math.floor((z0 - minZ) / cell), 0, nz - 1);
      const r1 = clampi(Math.floor((z1 - minZ) / cell), 0, nz - 1);
      span[t * 4] = c0;
      span[t * 4 + 1] = c1;
      span[t * 4 + 2] = r0;
      span[t * 4 + 3] = r1;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) counts[r * nx + c + 1]++;
    }
    for (let i = 0; i < nx * nz; i++) counts[i + 1] += counts[i];
    const items = new Uint32Array(counts[nx * nz]);
    const fill = counts.slice(0, nx * nz);
    for (let t = 0; t < this._count; t++) {
      for (let r = span[t * 4 + 2]; r <= span[t * 4 + 3]; r++) {
        for (let c = span[t * 4]; c <= span[t * 4 + 1]; c++) items[fill[r * nx + c]++] = t;
      }
    }
    this.tri = tri;
    this.start = counts;
    this.items = items;
  }

  /**
   * 点 (X, Z) の上下にある面の高さ（Y）。maxY より高い面は見ない（頭の上の橋や屋根を拾わないため）。
   * 面が無ければ null。いくつもあれば、いちばん高いもの。
   */
  sample(X, Z, maxY = Infinity) {
    if (!this.tri) this.build();
    const c = Math.floor((X - this.minX) / this.cell);
    const r = Math.floor((Z - this.minZ) / this.cell);
    if (c < 0 || r < 0 || c >= this.nx || r >= this.nz) return null;
    const { tri, start, items } = this;
    let best = null;
    for (let k = start[r * this.nx + c]; k < start[r * this.nx + c + 1]; k++) {
      const p = items[k] * 9;
      const ax = tri[p];
      const az = tri[p + 2];
      const bx = tri[p + 3];
      const bz = tri[p + 5];
      const cx = tri[p + 6];
      const cz = tri[p + 8];
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-12) continue; // 真横から見ると線になる面（垂直の壁）
      const u = ((bz - cz) * (X - cx) + (cx - bx) * (Z - cz)) / den;
      const v = ((cz - az) * (X - cx) + (ax - cx) * (Z - cz)) / den;
      const w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const y = u * tri[p + 1] + v * tri[p + 4] + w * tri[p + 7];
      if (y <= maxY && (best === null || y > best)) best = y;
    }
    return best;
  }
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function clampi(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
