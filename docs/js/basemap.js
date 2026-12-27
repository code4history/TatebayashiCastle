// いまの地図との見比べ: 地理院タイル（淡色地図・写真）を、地面に重ねる。
// - 外部（国土地理院のサーバー）に取りに行くのは、この切り替えを入れたときだけ。
// - 見ている点のまわりのタイルを 1 枚の絵（canvas）に並べ、現地の座標で地面に貼る（materials.js の uBase）。
//   タイルは Web メルカトルなので、1 枚ずつ、角の緯度経度を現地の座標（geo.js の横メルカトルの式）に直し、
//   その 3 点に合わせて、ずらし・伸ばし・傾けて置く（Web メルカトルのメートルを、そのまま混ぜない）。
// - 出典「国土地理院」を、画面に出す（ui.js）。
import * as THREE from 'three';
import { lonLatToTileXY, tileXYToLonLat } from './geo.js';

export const BASEMAP_SOURCES = {
  pale: { name: '淡色地図', url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', maxZoom: 18 },
  photo: { name: '写真', url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg', maxZoom: 18 },
};
export const BASEMAP_CREDIT = { text: '国土地理院（地理院タイル）', href: 'https://maps.gsi.go.jp/development/ichiran.html' };

const TILE_PX = 256;

export class Basemap {
  /**
   * @param {import('./geo.js').Site} site
   * @param {object} uniforms Materials.uniforms
   * @param {() => void} onChange 絵が変わった（描き直す）
   * @param {number} n 1 辺に並べるタイルの数（絵の大きさは 256·n 画素）
   */
  constructor(site, uniforms, onChange, n = 6) {
    this.site = site;
    this.uniforms = uniforms;
    this.onChange = onChange;
    this.n = n;
    this.kind = 'none';
    this.opacity = 0.6;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = TILE_PX * n;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.anisotropy = 4;
    this.window = null; // いま並べている範囲 {z, tx0, ty0}
    this.pending = 0;
    this._gen = 0;
    this._dirtyTimer = null;
  }

  /** 切り替え。kind は 'none'・'pale'・'photo'。 */
  set(kind, opacity) {
    const changed = kind !== this.kind;
    this.kind = kind in BASEMAP_SOURCES ? kind : 'none';
    this.opacity = opacity;
    this.uniforms.uBaseOpacity.value = this.kind === 'none' ? 0 : opacity;
    if (changed) {
      this.window = null;
      this._gen++;
      this.pending = 0;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.texture.needsUpdate = true;
    }
    if (this.kind !== 'none') this.uniforms.uBase.value = this.texture;
    this.onChange();
  }

  /**
   * 見ている点に合わせて、並べる範囲を決め直す。
   * @param {{x: number, y: number}} focus 見ている点（現地の座標）
   * @param {number} viewDist カメラからの距離（m）。近いほど細かいズームを使う
   */
  update(focus, viewDist) {
    if (this.kind === 'none') return;
    const src = BASEMAP_SOURCES[this.kind];
    const z = Math.min(src.maxZoom, viewDist < 350 ? 18 : viewDist < 900 ? 17 : viewDist < 2200 ? 16 : 15);
    const [lon, lat] = this.site.toWgs(focus.x, focus.y);
    const [fx, fy] = lonLatToTileXY(lon, lat, z);
    const w = this.window;
    const n = this.n;
    // 見ている点が、並べた範囲の端から 1 枚より内側にある間は、そのまま使う
    if (w && w.z === z && fx > w.tx0 + 1 && fx < w.tx0 + n - 1 && fy > w.ty0 + 1 && fy < w.ty0 + n - 1) return;
    this._load(z, Math.round(fx - n / 2), Math.round(fy - n / 2));
  }

  _load(z, tx0, ty0) {
    const { site, n, ctx } = this;
    const gen = ++this._gen;
    const src = BASEMAP_SOURCES[this.kind];
    this.window = { z, tx0, ty0 };
    const nw = site.toLocal(...tileXYToLonLat(tx0, ty0, z));
    const se = site.toLocal(...tileXYToLonLat(tx0 + n, ty0 + n, z));
    const rect = { x0: nw[0], y1: nw[1], x1: se[0], y0: se[1] };
    const W = this.canvas.width;
    const sx = W / (rect.x1 - rect.x0);
    const sy = W / (rect.y1 - rect.y0);
    ctx.clearRect(0, 0, W, W);
    this.texture.needsUpdate = true;
    this.uniforms.uBaseRect.value.set(rect.x0, rect.y0, 1 / (rect.x1 - rect.x0), 1 / (rect.y1 - rect.y0));
    this.pending = n * n;
    for (let dy = 0; dy < n; dy++) {
      for (let dx = 0; dx < n; dx++) {
        const tx = tx0 + dx;
        const ty = ty0 + dy;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const done = (ok) => {
          if (gen !== this._gen) return;
          this.pending--;
          if (ok) {
            // このタイルの北西・北東・南西の角を現地の座標に直し、絵の上の位置にする
            const P = (lonlat) => {
              const q = site.toLocal(lonlat[0], lonlat[1]);
              return [(q[0] - rect.x0) * sx, (rect.y1 - q[1]) * sy];
            };
            const a = P(tileXYToLonLat(tx, ty, z));
            const b = P(tileXYToLonLat(tx + 1, ty, z));
            const c = P(tileXYToLonLat(tx, ty + 1, z));
            const w = img.naturalWidth || TILE_PX;
            const h = img.naturalHeight || TILE_PX;
            ctx.setTransform((b[0] - a[0]) / w, (b[1] - a[1]) / w, (c[0] - a[0]) / h, (c[1] - a[1]) / h, a[0], a[1]);
            ctx.drawImage(img, 0, 0, w + 0.6, h + 0.6); // となりとのすき間が出ないように、わずかに大きく
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }
          this._touch();
        };
        img.onload = () => done(true);
        img.onerror = () => done(false);
        img.src = src.url.replace('{z}', z).replace('{x}', tx).replace('{y}', ty);
      }
    }
  }

  /** 絵を GPU に送り直す（タイルが 1 枚届くたびに送ると重いので、少しまとめる）。 */
  _touch() {
    if (this.pending === 0) {
      clearTimeout(this._dirtyTimer);
      this._dirtyTimer = null;
      this.texture.needsUpdate = true;
      this.onChange();
    } else if (!this._dirtyTimer) {
      this._dirtyTimer = setTimeout(() => {
        this._dirtyTimer = null;
        this.texture.needsUpdate = true;
        this.onChange();
      }, 250);
    }
  }

  get settled() {
    return this.kind === 'none' || this.pending === 0;
  }
}
