// 名札: 整理した名札（labelset.js の arrangeLabels）か、labels.json の行をそのまま、画面に置く。
// 名札は HTML の要素で、3D の点を画面に写した所に置く。重なるものは、大事なほう（rank の大きいほう。同じなら近いほう）を残す。
// 切り替えの組（group）ごとに、出す・出さないを切り替える。
//
// 使い方は 2 通り:
//   setItems(items)            整理した名札。名札ごとの距離（far・near）で、出す・出さないを決める（閲覧画面）
//   setData(rows, byN, notes)  labels.json の行を 1 件 1 枚で。見ている点からの距離（update の range）で決める（AR の画面）
import * as THREE from 'three';
import { noteKey } from './describe.js';

/** 同時に出す数の上限（既定）。 */
const MAX_SHOWN = 36;
/** 種類の名（家中屋敷・長屋・町家）は、見ている点までの距離がこれより近いときだけ出す（m）。遠くから見ると、手前の 1 軒だけに付いて見える。 */
const CLOSE_VIEW_M = 175;
/** 同じ名（長い通りの町など）を、画面の中でこれより近くに 2 つ出さない（px）。 */
const SAME_GAP_PX = 460;

/** labels.json の分類の名前（知らない分類は、そのまま出す）。 */
export const CATEGORY_NAMES = {
  name: '物の名前', enclosure: '郭・区画の名', facility: '施設の名', town_name: '町の名', road_name: '通りの名',
  temple_shrine: '寺社の名', person: '人の名', other: 'そのほかの字', dimension: '寸法の書き込み',
};
export const MAP_NAMES = { kaei: '嘉永図（嘉永元年館林城下地図）', akimoto: '秋元図（館林城絵図・秋元時代）' };

export function categoryName(c) {
  return CATEGORY_NAMES[c] || '絵図の字';
}

/** 見た目ごとの、文字の大きさ・太さ・字の間・左右の余白（style.css の .tb-label[data-look] と同じ）。幅を測るのに使う。 */
const LOOKS = {
  area: { px: 15, weight: 700, space: 3, pad: 2, h: 22, center: true },
  town: { px: 14, weight: 700, space: 1.5, pad: 2, h: 20, center: true },
  street: { px: 12, weight: 600, space: 1, pad: 2, h: 18, center: true },
  water: { px: 14, weight: 700, space: 3, pad: 2, h: 20, center: true },
  poi: { px: 12.5, weight: 600, space: 0, pad: 8, h: 23 },
  small: { px: 11, weight: 400, space: 0, pad: 6, h: 19 },
  dim: { px: 11, weight: 400, space: 0, pad: 6, h: 19 },
  plain: { px: 12, weight: 600, space: 0, pad: 8, h: 23 },
};

export class Labels {
  /**
   * @param {HTMLElement} layer 名札を置く要素
   * @param {THREE.Camera} camera
   */
  constructor(layer, camera) {
    this.layer = layer;
    this.camera = camera;
    this.items = [];
    this.off = new Set(['dimension', 'other']);
    this.layerOff = new Set();
    this.shown = []; // いま出している名札（たたいた所を調べるのに使う）
    this.maxShown = MAX_SHOWN; // 同時に出す数の上限（AR の画面は、少なくする）
    this.scale = 1; // 出しはじめる距離に掛ける倍率（歩くときは小さくする）
    this.mute = false; // 名札を、いっとき出さない（伝説のカメラワークのあいだ）
    this.reach = Infinity; // これより遠い物の名札を出さない（m。場面を見ているあいだ）
    this.viewDist = null; // 見ている点までの距離（m。歩くときは 0）。近くを見ているときに、地平線のあたりの遠い名を出さない
    this.topOf = null; // 物の番号 → 物のいちばん高い所の高さ（m）。あれば、屋根の上に名札を立てる
    this.formatText = null; // 名札の表示文字列を言語等に合わせて変換する関数（省略時は it.text）
    this.selected = null; // 選んでいる名札（いつも出す）
    this.subject = null; // 見どころの主役 { n, x, y, z0, z1（地面と屋根の高さ）, r（半分の幅）}。この前に、向こうの物の名札を重ねない
    this._was = new Set();
    this._pool = [];
    this._v = new THREE.Vector3();
    this._ctx = null;
  }

  /** labels.json の行を、1 件 1 枚の名札にする（整理しない）。 */
  setData(rows, byN, notes) {
    const noteAt = new Map();
    for (const n of notes || []) noteAt.set(noteKey(n.text, n.x, n.y), n);
    this.items = [];
    for (const r of rows || []) {
      if (!r || !r.text || !Array.isArray(r.xyz)) continue;
      const it = {
        text: String(r.text), x: r.xyz[0], y: r.xyz[1], z: r.xyz[2] ?? 0, category: r.category || 'other',
        confidence: r.confidence, evidence: r.evidence, n: r.n || 0,
        alt: r.alt || [], source: r.source || null, tile: r.tile || null,
        object: r.n ? byN.get(r.n) || null : null,
        note: r.n ? null : noteAt.get(noteKey(r.text, r.xyz[0], r.xyz[1])) || null,
        look: 'plain', rank: r.category === 'name' ? 3 : r.category === 'dimension' ? 1 : 2,
      };
      if (typeof it.confidence === 'number' && it.confidence < 0.6) {
        it.unsure = true;
        it.text = `${it.text}（？）`;
      }
      // 位置合わせの範囲（GCP の凸包）の外で読んだ文字は、場所が当てにならないので出さない
      const hull = it.source && it.source.in_gcp_hull !== undefined && it.source.in_gcp_hull !== null
        ? it.source.in_gcp_hull : it.note ? it.note.in_gcp_hull : undefined;
      if (hull === false) continue;
      this.items.push(it);
    }
  }

  /** 整理した名札（labelset.js の arrangeLabels の返り値）を渡す。 */
  setItems(items) {
    this.items = items;
    this._was.clear();
    this.selected = null;
  }

  /** 出さない組（整理していないときは、分類）。'*' が入っていれば、全部出さない。 */
  setOff(off) {
    this.off = new Set(off);
  }

  setLayersOff(off) {
    this.layerOff = new Set(off);
  }

  /** 表示用の名札文字列。 */
  _labelText(it) {
    return this.formatText ? this.formatText(it) : it.text;
  }

  /** 名札の文字の幅（px）。 */
  _width(it) {
    const text = this._labelText(it);
    if (it._w && it._wText === text) return it._w;
    const s = LOOKS[it.look] || LOOKS.plain;
    if (!this._ctx) {
      this._ctx = document.createElement('canvas').getContext('2d');
      this._family = getComputedStyle(this.layer).fontFamily || 'sans-serif';
    }
    this._ctx.font = `${s.weight} ${s.px}px ${this._family}`;
    it._w = Math.ceil(this._ctx.measureText(text).width + [...text].length * s.space + s.pad * 2 + 2);
    it._wText = text;
    return it._w;
  }

  /** 見ている点までの距離から決める、名札を出す距離の上限（m）。 */
  _horizon(it) {
    if (this.viewDist === null) return Infinity;
    // 歩いているときの町・通り・郭の名は、いまいる辺りの分だけ（遠くの町の名が、塀や家の壁に重なって出る）
    if (this.viewDist === 0 && (LOOKS[it.look] || {}).center) return 135;
    if (this.viewDist === 0) return it.major ? 230 : 180;
    return it.major ? this.viewDist * 3 + 300 : this.viewDist * 2.4 + 200;
  }

  /** 主役の写る所（画面の箱）と、そこまでの距離。見えていなければ null。 */
  _heroBox(width, height) {
    const q = this.subject, v = this._v, eye = this.camera.position;
    if (!q) return null;
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, n: q.n, dist: Math.hypot(q.x - eye.x, q.y + eye.z) + q.r };
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const z of [q.z0, q.z1]) {
      v.set(q.x + i * q.r, z, -(q.y + j * q.r)).project(this.camera);
      if (v.z > 1) return null; // カメラの後ろ
      const x = (v.x * 0.5 + 0.5) * width, y = (-v.y * 0.5 + 0.5) * height;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    }
    return b;
  }

  /** 名札を立てる高さ（m）。形のある物は、屋根の少し上。 */
  _height(it) {
    if (it.n && this.topOf) {
      const top = this.topOf(it.n);
      if (top !== null && top !== undefined) return Math.max(top + 1, it.z);
    }
    return it.z;
  }

  /**
   * 名札を置き直す。
   * @param {{x: number, y: number}} focus 見ている点
   * @param {number} range 名札を出す距離（m。見ている点から。整理していない名札だけに使う）
   * @param {number} width 画面の幅（px）
   * @param {number} height 画面の高さ（px）
   * @param {Array<{x0: number, y0: number, x1: number, y1: number}>} avoid 名札を置かない所（画面の部品の下）
   */
  update(focus, range, width, height, avoid = []) {
    if (this.mute || (this.off.has('*') && !this.selected)) return this._render([]);
    const cam = this.camera;
    const eye = cam.position;
    const v = this._v;
    const cand = [];
    for (const it of this.items) {
      const picked = it === this.selected;
      if (!picked) {
        if (this.off.has('*') || this.off.has(it.group || it.category)) continue;
        if (it.object && this.layerOff.has(it.object.layer)) continue;
      }
      let dist = 0;
      if (it.far !== undefined) {
        // カメラからの距離で決める。出ている名札は、少し離れても消さない（境目で、出たり消えたりしない）
        dist = Math.hypot(it.x - eye.x, it.y + eye.z, it.z - eye.y);
        const slack = this._was.has(it) ? 1.12 : 1;
        if (!picked && it.group === 'house' && this.viewDist !== null && this.viewDist > CLOSE_VIEW_M) continue;
        const far = Math.min(it.far * this.scale, this._horizon(it)) * slack;
        if (!picked && (dist > Math.min(far, this.reach) || dist * slack < (it.near || 0) * this.scale)) continue;
      } else if (Math.hypot(it.x - focus.x, it.y - focus.y) > range) continue;
      v.set(it.x, this._height(it), -it.y).project(cam);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
      cand.push({ it, sx: (v.x * 0.5 + 0.5) * width, sy: (-v.y * 0.5 + 0.5) * height, depth: v.z, dist,
        // 歩いているときは、目の前の物の名を先にする（本陣の前に立っているのに、家の向こうの大手門の名が出ないように）
        rank: (picked ? 1000 : it.rank) + (this._was.has(it) ? 1.5 : 0) - (this.viewDist === 0 ? dist * 0.15 : 0) });
    }
    cand.sort((a, b) => b.rank - a.rank || a.depth - b.depth);
    const hero = this._heroBox(width, height);
    const placed = [];
    const places = new Map(); // 同じ名の印 → 置いた所
    const here = new Set(cand.map((c) => c.it));
    for (const c of cand) {
      if (placed.length >= this.maxShown) break;
      const look = LOOKS[c.it.look] || LOOKS.plain;
      c.stacked = !!c.it.pair && here.has(c.it.pair); // 江戸期の名は、同じ屋敷の明治初めの名（か、施設の名）が出ているとき、その 1 段上に積む
      if (c.stacked) c.sy -= (LOOKS[c.it.pair.look] || LOOKS.plain).h + 2;
      const w = this._width(c.it);
      const box = look.center
        ? { x0: c.sx - w / 2, x1: c.sx + w / 2, y0: c.sy - look.h / 2, y1: c.sy + look.h / 2 }
        : { x0: c.sx - w / 2, x1: c.sx + w / 2, y0: c.sy - look.h - 6, y1: c.sy - 6 };
      if (c.it.far !== undefined && (box.x0 < 2 || box.x1 > width - 2 || box.y0 < 2 || box.y1 > height - 2)) continue; // 端で切れるものは出さない
      const hits = (b, g) => b.x0 - g < box.x1 && b.x1 + g > box.x0 && b.y0 - 2 < box.y1 && b.y1 + 2 > box.y0;
      if (avoid.some((b) => hits(b, 0))) continue;
      if (hero && c.it !== this.selected && c.it.n !== hero.n && c.dist > hero.dist + 2 && hits(hero, 0)) continue; // 主役の向こうの物
      if (placed.some((p) => hits(p.box, 4))) continue;
      const same = c.it.key && places.get(c.it.key);
      if (same && same.some((p) => Math.hypot(p.sx - c.sx, p.sy - c.sy) < SAME_GAP_PX)) continue;
      const p = { ...c, box };
      placed.push(p);
      if (c.it.key) places.set(c.it.key, [...(same || []), p]);
    }
    this._was = new Set(placed.map((p) => p.it));
    return this._render(placed);
  }

  _render(placed) {
    while (this._pool.length < placed.length) {
      const el = document.createElement('div');
      el.className = 'tb-label';
      this.layer.appendChild(el);
      this._pool.push(el);
    }
    for (let i = 0; i < this._pool.length; i++) {
      const el = this._pool[i];
      const p = placed[i];
      if (!p) {
        el.hidden = true;
        continue;
      }
      const text = this._labelText(p.it);
      if (el.textContent !== text) el.textContent = text;
      const look = p.it.look || 'plain';
      if (el.dataset.look !== look) el.dataset.look = look;
      el.dataset.group = p.it.group || p.it.category || '';
      el.dataset.unsure = p.it.unsure ? '1' : '0';
      el.dataset.picked = p.it === this.selected ? '1' : '0';
      el.dataset.stacked = p.stacked ? '1' : '0';
      el.hidden = false;
      const center = (LOOKS[look] || LOOKS.plain).center;
      el.style.transform = `translate(${Math.round(p.sx)}px, ${Math.round(p.sy)}px) translate(-50%, ${center ? '-50%' : 'calc(-100% - 6px)'})`;
    }
    this.shown = placed;
  }

  hideAll() {
    this._render([]);
  }

  /** 画面の点 (px, py) にある名札（無ければ null）。slop は、まわりの余裕（px。指でたたくときに広げる）。 */
  hit(px, py, slop = 0) {
    let best = null;
    for (const p of this.shown) {
      const dx = Math.max(p.box.x0 - px, 0, px - p.box.x1);
      const dy = Math.max(p.box.y0 - py, 0, py - p.box.y1);
      const d = Math.hypot(dx, dy);
      if (d <= slop && (!best || d < best.d)) best = { d, it: p.it };
    }
    return best ? best.it : null;
  }
}
