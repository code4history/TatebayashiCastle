// 3D の中身の持ち方: 全域の粗い版を 1 つ持ち、見ている点の近くのタイルを読み込む（遠くなったタイルは捨てる）。
// 全域の粗い版は、ノードが「タイルの名前/組」に分かれている。読み込んだタイルの分は、粗い版を描かない
// （materials.js のマスク: タイルの格子と同じ大きさの絵で、読み込んだタイルの升を 255 にする）。
// 地面の高さは、読み込んだ三角形から引く（タイルがあればタイルから、無ければ粗い版から）。
// 「いまの地面」の高さは、タイルごとの地面の表（ground/<名>.bin。manifest.json の ground）から引く（要るときだけ読む）。
import * as THREE from 'three';
import { HeightIndex } from './heightindex.js';
import { loadModel } from './model.js';
import { judge } from './swap.js';
import { loadPolicy, selectTiles, tilesToDrop } from './tileselect.js';

/** 上を歩ける組（地面・道の面・水面）。ほかに、種類が bridge で始まる物（橋）の上も歩ける。 */
const WALK_LAYERS = new Set(['terrain', 'roads', 'water']);
const MAX_PARALLEL = 3;

export class World {
  /**
   * @param {object} o
   * @param {object} o.manifest manifest.json
   * @param {Array} o.objects objects.json
   * @param {object} o.source データの取り出し口（source.js）
   * @param {import('./materials.js').Materials} o.materials
   * @param {import('./geo.js').Site} o.site
   * @param {number} o.maxTiles 同時に持つタイルの上限
   * @param {() => void} o.onChange 中身が変わったとき（描き直しと、数の表示の更新）
   */
  constructor(o) {
    Object.assign(this, o);
    this.group = new THREE.Group();
    this.group.name = 'world';
    this.overview = null;
    this.overviewHeights = null;
    this.tiles = new Map(); // 名前 → 読み込んだタイル
    this.loading = new Map(); // 名前 → 読み込み中の印
    this.failed = new Map(); // 名前 → 失敗した時刻
    this.wanted = [];
    this.version = 0; // 地面の三角形が入れ替わるたびに増える（歩く人の足もとの高さを取り直す合図）
    this.wantGround = false; // 地面の表（いまの地面の高さ）を読むか
    this.groundTables = new Map(); // タイルの名前 → {n, res, x0, y0, modern, restored, cls, oid}
    this._groundBusy = new Map(); // 読み込み中・失敗の印
    this.layerOff = new Set();
    this.watchTops = new Set(); // いちばん高い所の高さを知りたい物の番号（名札を屋根の上に立てる）
    this._tops = new Map(); // 物の番号 → 高さ（m）
    this.byN = new Map();
    this.walkOids = new Set();
    for (const row of o.objects) {
      this.byN.set(row.n, row);
      if (String(row.type).startsWith('bridge')) this.walkOids.add(row.n);
    }
    this.tileRows = new Map();
    let i0 = Infinity;
    let j0 = Infinity;
    let i1 = -Infinity;
    let j1 = -Infinity;
    for (const t of o.manifest.tiles) {
      this.tileRows.set(t.name, t);
      i0 = Math.min(i0, t.i);
      j0 = Math.min(j0, t.j);
      i1 = Math.max(i1, t.i);
      j1 = Math.max(j1, t.j);
    }
    if (!Number.isFinite(i0)) i0 = j0 = i1 = j1 = 0;
    this.grid = { i0, j0, ni: i1 - i0 + 1, nj: j1 - j0 + 1 };
    // マスク: タイルの格子と同じ大きさの絵。読み込んで出したタイルの升を 255 にする
    const g = this.grid;
    this.maskData = new Uint8Array(g.ni * g.nj);
    this.mask = new THREE.DataTexture(this.maskData, g.ni, g.nj, THREE.RedFormat);
    this.mask.magFilter = this.mask.minFilter = THREE.NearestFilter;
    this.mask.needsUpdate = true;
    const u = o.materials.uniforms;
    u.uTileMask.value = this.mask;
    this.uniforms = u;
  }

  /** 模型の一部を描かない箱（世界の座標 → 箱の中が −1〜1 になる行列）。null でやめる。伝説の景が、動く形に差し替えるときに使う。 */
  cut(box) {
    this.uniforms.uCut.value = !!box;
    if (box) this.uniforms.uCutBox.value.copy(box);
  }

  /** タイルの名前 → マスクの上の位置（[u, v]）。manifest.json に無いタイルは null（その分は、いつも粗い版で描く）。 */
  _tileUV(name) {
    const t = this.tileRows.get(name);
    if (!t) return null;
    const g = this.grid;
    return [(t.i - g.i0 + 0.5) / g.ni, (t.j - g.j0 + 0.5) / g.nj];
  }

  /** 粗い版のメッシュの頂点が、いま描かれていないか（そのタイルの細かい版を読み込んである）。 */
  overviewHidden(mesh, vertex) {
    const own = mesh.geometry.getAttribute('tbOwn');
    if (!own) return false;
    const u = own.getX(vertex);
    if (u < 0) return false;
    const g = this.grid;
    const i = Math.min(g.ni - 1, Math.floor(u * g.ni));
    const j = Math.min(g.nj - 1, Math.floor(own.getY(vertex) * g.nj));
    return this.maskData[j * g.ni + i] > 0;
  }

  /**
   * 全域の粗い版を読む（1 つのファイルにまとめた版では、無いことがある）。
   * @param {(got: number, total: number) => void} [onProgress] 届いた量（バイト）
   */
  async loadOverview(onProgress) {
    const ov = this.manifest.overview;
    if (!ov || !ov.file) return;
    const buf = await this.source.buffer(ov.file, onProgress);
    const model = await loadModel(buf, { materials: this.materials, overview: true, tileUV: (name) => this._tileUV(name) });
    model.root.name = 'overview';
    this.overview = model;
    this.group.add(model.root);
    this._applyLayers(model);
    this._scanTops(model);
    const b = this.manifest.bounds;
    this.overviewHeights = this._heights(model, [b[0] - 1, -b[3] - 1, b[2] + 1, -b[1] + 1], 16);
    this.version++;
    this.onChange();
  }

  _heights(model, boundsXZ, cell) {
    const idx = new HeightIndex(boundsXZ, cell);
    for (const m of model.meshes) {
      const g = m.geometry;
      const all = WALK_LAYERS.has(m.userData.layer);
      const oid = g.getAttribute('tbOid');
      if (!all && (!oid || this.walkOids.size === 0)) continue;
      const keep = all ? null : (t, ia) => this.walkOids.has(Math.round(oid.getX(ia)));
      idx.add(g.attributes.position.array, g.index ? g.index.array : null, m.matrixWorld.elements, keep);
    }
    idx.build();
    return idx;
  }

  /** 名札を立てる物（watchTops）の、いちばん高い所の高さを控える。 */
  _scanTops(model) {
    if (!this.watchTops.size) return;
    for (const m of model.meshes) {
      if (m.userData.layer !== 'castle' && m.userData.layer !== 'town') continue;
      const oid = m.geometry.getAttribute('tbOid');
      if (!oid) continue;
      const pos = m.geometry.attributes.position.array;
      const e = m.matrixWorld.elements;
      for (let i = 0; i < oid.count; i++) {
        const n = Math.round(oid.getX(i));
        if (!this.watchTops.has(n)) continue;
        const h = e[5] * pos[i * 3 + 1] + e[13]; // 平行移動と拡大だけ
        const had = this._tops.get(n);
        if (had === undefined || h > had) this._tops.set(n, h);
      }
    }
  }

  /** 物のいちばん高い所の高さ（m）。分からなければ null。 */
  topOf(n) {
    return this._tops.get(n) ?? null;
  }

  /**
   * いちばん近い道の上の点（歩く人を立たせる所）。reach（m）の中に道が無ければ null。
   * @returns {{x: number, y: number, d: number}|null}
   */
  nearestRoad(x, y, reach = 120) {
    let best = null;
    const look = (model) => {
      for (const m of model.meshes) {
        if (m.userData.layer !== 'roads') continue;
        const pos = m.geometry.attributes.position.array;
        const idx = m.geometry.index ? m.geometry.index.array : null;
        const e = m.matrixWorld.elements;
        const n = idx ? idx.length : pos.length / 3;
        for (let t = 0; t + 2 < n; t += 3) {
          let cx = 0;
          let cz = 0;
          for (let k = 0; k < 3; k++) {
            const i = (idx ? idx[t + k] : t + k) * 3;
            cx += pos[i] / 3;
            cz += pos[i + 2] / 3;
          }
          const px = cx + e[12];
          const py = -(cz + e[14]);
          const d = Math.hypot(px - x, py - y);
          if (d <= reach && (!best || d < best.d)) best = { x: px, y: py, d };
        }
      }
    };
    for (const t of this.tiles.values()) look(t.model);
    if (this.overview) look(this.overview);
    return best;
  }

  _applyLayers(model) {
    for (const m of model.meshes) m.visible = !this.layerOff.has(m.userData.layer);
  }

  /** 組の入り切り。off は、切ってある組の名前の並び。 */
  setLayersOff(off) {
    this.layerOff = new Set(off);
    if (this.overview) this._applyLayers(this.overview);
    for (const t of this.tiles.values()) this._applyLayers(t.model);
    this.onChange();
  }

  /**
   * 見ている点に合わせて、タイルを読み込み、遠いタイルを捨てる。
   * @param {{x: number, y: number}} focus 見ている点（現地の座標）
   * @param {'orbit'|'walk'} mode
   * @param {number} dist 眺めるときの、カメラから注視点までの距離
   * @param {{x: number, y: number}|null} ahead 次に見る、離れた所（伝説の、次の場面）。先に、まわりの数枚を読んでおく
   */
  update(focus, mode, dist, ahead = null) {
    const T = this.site.tileSizeM;
    const rows = this.manifest.tiles;
    // 粗い版が無いとき（1 つのファイルにまとめた版）は、入っているタイルを全部読む
    const pol = this.overview || this.manifest.overview
      ? loadPolicy(mode, dist, { tileSize: T, maxTiles: this.maxTiles })
      : { radius: Infinity, max: rows.length };
    this.wanted = pol.radius === Infinity ? rows.map((t) => t.name) : selectTiles(focus, pol.radius, rows, pol.max);
    if (ahead && pol.radius > 0 && pol.radius !== Infinity) {
      for (const name of selectTiles(ahead, 90, rows, 8)) if (!this.wanted.includes(name)) this.wanted.push(name);
    }
    const loadedRows = [...this.tiles.keys()].map((n) => this.tileRows.get(n));
    for (const name of tilesToDrop(focus, pol.radius, loadedRows, this.wanted, T, Math.max(pol.max, this.maxTiles))) {
      this._drop(name);
    }
    if (this.wantGround && this.manifest.ground) {
      for (const name of this.wanted) {
        if (!this.groundTables.has(name) && !this._groundBusy.has(name)) this._loadGround(name);
      }
    }
    const now = Date.now();
    for (const name of this.wanted) {
      if (this.loading.size >= MAX_PARALLEL) break;
      if (this.tiles.has(name) || this.loading.has(name)) continue;
      if (this.failed.has(name) && now - this.failed.get(name) < 15000) continue;
      this._load(name);
    }
  }

  async _load(name) {
    const row = this.tileRows.get(name);
    const mark = {};
    this.loading.set(name, mark);
    try {
      const buf = await this.source.buffer(row.file);
      const model = await loadModel(buf, { materials: this.materials, overview: false });
      if (this.loading.get(name) !== mark || !this.wanted.includes(name)) {
        model.dispose(); // 読んでいる間に、要らなくなった
        return;
      }
      model.root.name = `tile ${name}`;
      this._applyLayers(model);
      this._scanTops(model);
      const b = row.bounds;
      const heights = this._heights(model, [b[0] - 0.5, -b[3] - 0.5, b[2] + 0.5, -b[1] + 0.5], 4);
      const t = { name, row, model, heights, fine: new Uint8Array(model.spots.length).fill(2) }; // 2 は、まだ決めていない
      this.tiles.set(name, t);
      this._swap(t);
      this.group.add(model.root);
      this._setMask(row, 255);
      this.version++;
      this.failed.delete(name);
    } catch (e) {
      console.warn(`タイル ${name} を読めない`, e);
      this.failed.set(name, Date.now());
    } finally {
      if (this.loading.get(name) === mark) this.loading.delete(name);
      this.onChange();
    }
  }

  /**
   * 目の所を伝える（毎こま呼んでよい）。木と石は、近くだけ細かい形で描く。
   * @param {number[]} eye 目 [東, 北, 上]
   * @param {number} k 替える距離の倍率
   */
  look(eye, k) {
    const e = this._eye;
    if (e && e.k === k && Math.hypot(e.at[0] - eye[0], e.at[1] - eye[1], e.at[2] - eye[2]) < 1.5) return;
    this._eye = { at: [...eye], k };
    for (const t of this.tiles.values()) this._swap(t);
  }

  /** 近さの変わった木と石のある束だけ、描く番号の並びを組み直す。 */
  _swap(t) {
    if (!t.fine.length) return;
    const { at = [0, 0, 0], k = Infinity } = this._eye || {}; // 目の所が分からないうちは、全部を細かく
    const changed = judge(t.model.spots, t.fine, at, t.row.content_bounds ? t.row.content_bounds[2] : at[2], k);
    if (!changed) return;
    for (const m of t.model.meshes) {
      const s = m.userData.swap;
      if (!s || !s.rows.some((r) => changed[r.spot])) continue;
      const { index } = m.geometry;
      m.geometry.setDrawRange(0, s.write(t.fine, index.array));
      index.needsUpdate = true;
    }
  }

  /** タイルの地面の表を読む。並びは manifest.json の ground（欄ごとに、南から北へ・西から東へ。小さい端が先）。 */
  async _loadGround(name) {
    const row = this.tileRows.get(name);
    if (!row || !row.ground) return;
    this._groundBusy.set(name, 'loading');
    try {
      const buf = await this.source.buffer(row.ground);
      const n = this.manifest.ground.points;
      const k = n * n;
      if (buf.byteLength !== k * 9) throw new Error(`地面の表の大きさが合わない（${buf.byteLength} バイト）`);
      this.groundTables.set(name, {
        n, res: this.manifest.ground.res_m, x0: row.bounds[0], y0: row.bounds[1],
        modern: new Int16Array(buf.slice(0, 2 * k)), restored: new Int16Array(buf.slice(2 * k, 4 * k)),
        cls: new Uint8Array(buf.slice(4 * k, 5 * k)), oid: new Uint32Array(buf.slice(5 * k, 9 * k)),
      });
      this._groundBusy.delete(name);
      this.version++;
    } catch (e) {
      console.warn(`地面の表 ${name} を読めない`, e);
      this._groundBusy.set(name, 'failed');
    }
    this.onChange();
  }

  /**
   * 地面の表から、高さ（m）を引く（升目の中は、まわり 4 点からならす）。表を読んでいなければ null。
   * @param {'modern'|'restored'} field いまの地面か、幕末の地面か
   */
  tableZ(x, y, field = 'modern') {
    const [i, j] = this.site.tileOf(x, y);
    const t = this.groundTables.get(this.site.tileName(i, j));
    if (!t) return null;
    const a = t[field];
    const fx = Math.min(t.n - 1.000001, Math.max(0, (x - t.x0) / t.res));
    const fy = Math.min(t.n - 1.000001, Math.max(0, (y - t.y0) / t.res));
    const c = Math.floor(fx);
    const r = Math.floor(fy);
    const u = fx - c;
    const v = fy - r;
    const p = r * t.n + c;
    return ((1 - u) * (1 - v) * a[p] + u * (1 - v) * a[p + 1] + (1 - u) * v * a[p + t.n] + u * v * a[p + t.n + 1]) / 100;
  }

  _drop(name) {
    this.groundTables.delete(name);
    this._groundBusy.delete(name);
    const t = this.tiles.get(name);
    if (!t) return;
    this.group.remove(t.model.root);
    t.model.dispose();
    this.tiles.delete(name);
    this._setMask(t.row, 0);
    this.version++;
    this.onChange();
  }

  _setMask(row, v) {
    const g = this.grid;
    this.maskData[(row.j - g.j0) * g.ni + (row.i - g.i0)] = v;
    this.mask.needsUpdate = true;
  }

  /** 読みたいタイルが全部そろっているか（画面写真・試験が待つのに使う）。 */
  get settled() {
    if (this.wantGround && this.manifest.ground && !this.wanted.every((n) => this.groundTables.has(n) || this._groundBusy.get(n) === 'failed')) return false;
    return this.loading.size === 0 && this.wanted.every((n) => this.tiles.has(n) || this.failed.has(n));
  }

  /** その所の、細かいタイルが読めているか（遠くは、粗い全体の形で描いている）。 */
  loaded(x, y) {
    return this.tiles.has(this.site.tileName(...this.site.tileOf(x, y)));
  }

  /**
   * 地面の高さ（現地の座標の z）。maxZ より高い面は見ない。読み込んだ三角形に面が無ければ null。
   * @param {number} x 東
   * @param {number} y 北
   */
  groundZ(x, y, maxZ = Infinity) {
    const [i, j] = this.site.tileOf(x, y);
    const t = this.tiles.get(this.site.tileName(i, j));
    if (t) {
      const h = t.heights.sample(x, -y, maxZ);
      if (h !== null) return h;
    }
    return this.overviewHeights ? this.overviewHeights.sample(x, -y, maxZ) : null;
  }

  /** 画面に出す数。 */
  stats() {
    let tris = 0,
      drawn = 0;
    for (const t of this.tiles.values()) {
      tris += t.model.triangles;
      for (const { geometry: g } of t.model.meshes) drawn += Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    return {
      tiles: this.tiles.size,
      tilesTotal: this.manifest.tiles.length,
      loading: this.loading.size,
      tileTriangles: tris, // 全部を近くで見るときの数
      drawnTriangles: drawn, // いま描いている数（離れた木と石は、粗い形）
      overviewTriangles: this.overview ? this.overview.triangles : 0,
      tileNames: [...this.tiles.keys()].sort(),
    };
  }

  /** たたいた所の物を探すときの、相手のメッシュ（見えているもの）。 */
  pickTargets() {
    const out = [];
    const push = (model) => {
      for (const m of model.meshes) if (m.visible) out.push(m);
    };
    for (const t of this.tiles.values()) push(t.model);
    if (this.overview) push(this.overview);
    return out;
  }
}
