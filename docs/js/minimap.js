// 全体の地図（画面の隅の小さな地図 #mini）。北が上。いま見ている所に赤い印を、向いている方へ扇を出す。
// 絵（data/minimap.png）と、絵が写している範囲（manifest.json の minimap）は、組み立てのときに設計図から描いたもの（model3d/minimap.py）。
// 前の版のデータには絵が無いので、そのときは出さない（main.js）。
// 計算の部分は、画面にも three.js にも頼らない（node の試験からそのまま読める）。
import { $ } from './dom.js';
import { compassDir, getLang, t } from './i18n.js';
import { norm360 } from './state.js';

const DEG = Math.PI / 180;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const f1 = (v) => v.toFixed(1);

/** 現地の点（東, 北, m）→ 絵の中の割合（左上が 0, 0・右下が 1, 1）。b は絵の範囲 [西, 南, 東, 北]。 */
export const project = (b, x, y) => ({ u: (x - b[0]) / (b[2] - b[0]), v: (b[3] - y) / (b[3] - b[1]) });
/** 絵の中の割合 → 現地の点。 */
export const unproject = (b, u, v) => ({ x: b[0] + u * (b[2] - b[0]), y: b[3] - v * (b[3] - b[1]) });
/** 向いている方（北から時計回りの度）。眺めるときは、カメラから、見ている所への向き。 */
export const facing = ({ mode, orbit, walk }) => norm360(mode === 'walk' ? walk.heading : orbit.az + 180);

/** 北（上）を向いた扇の形。左右に half 度・半径 r。 */
export function fan(half, r) {
  const x = r * Math.sin(half * DEG), y = -r * Math.cos(half * DEG);
  return `M0 0L${f1(-x)} ${f1(y)}A${r} ${r} 0 0 1 ${f1(x)} ${f1(y)}Z`;
}

/** 地図の上に置く名（全体の中の位置をつかむ手がかり）。場所は現地の座標（東, 北）。 */
const NAMES = [
  { look: 'water', at: [930, -640], ja: '城沼', en: 'Jonuma', zh: '城沼' },
  { look: 'place', at: [672, -505], ja: '本丸', en: 'Honmaru', zh: '本丸' },
  { look: 'place', at: [-70, 5], ja: '大手門', en: 'Ote-mon', zh: '大手门' },
];

export class MiniMap {
  /**
   * @param {object} o
   * @param {{bounds: number[], size: number[]}} o.map manifest.json の minimap
   * @param {ArrayBuffer} o.picture 絵（PNG）
   * @param {(x: number, y: number) => void} o.onGo 地図の上の点（現地の座標）が押された
   * @param {() => void} o.onFold たたんだ・開いた（場所を決め直してもらう）
   */
  constructor({ map, picture, onGo, onFold }) {
    this.bounds = map.bounds;
    this.box = $('mini');
    this.area = $('mini-map');
    this.svg = $('mini-marks');
    this.w = this.h = 0;
    this.seen = ''; // いま描いてある印（同じなら書き直さない）
    this.area.style.aspectRatio = `${map.size[0]} / ${map.size[1]}`;
    $('mini-pic').src = URL.createObjectURL(new Blob([picture], { type: 'image/png' }));
    this.area.addEventListener('click', (e) => {
      const r = this.area.getBoundingClientRect(), p = unproject(this.bounds, clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
      onGo(p.x, p.y);
    });
    $('mini-fold').addEventListener('click', () => {
      this.fold(!this.folded);
      try { localStorage.setItem('tb_mini', this.folded ? '0' : '1'); } catch { /* 覚えられなくても、動く */ }
      onFold();
    });
    this.fold((() => { try { return localStorage.getItem('tb_mini') === '0'; } catch { return false; } })());
    this.box.hidden = false;
  }

  get folded() {
    return this.box.classList.contains('folded');
  }

  fold(on) {
    this.box.classList.toggle('folded', on);
    this.words();
    this.w = 0; // 開いたときに、大きさを測り直す
  }

  /** 言葉（言語を替えた・たたんだとき）。 */
  words() {
    const b = $('mini-fold');
    b.setAttribute('aria-expanded', String(!this.folded));
    b.setAttribute('aria-label', t(this.folded ? 'miniOpen' : 'miniFold'));
    b.title = t(this.folded ? 'miniOpen' : 'miniFold');
    $('mini-word').textContent = t('miniWord');
    $('mini-n').textContent = compassDir(0);
    this.area.title = t('miniGo');
    this.seen = '';
    if (this.w) this._names();
  }

  /** 伝説のカメラワークのあいだは、出さない（名札と同じ）。 */
  mute(on) {
    this.box.classList.toggle('mute', on);
  }

  _names() {
    const make = (n) => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'text'), p = project(this.bounds, ...n.at);
      e.setAttribute('x', f1(p.u * this.w));
      e.setAttribute('y', f1(p.v * this.h));
      e.setAttribute('class', n.look);
      e.textContent = n[getLang()];
      return e;
    };
    $('mini-names').replaceChildren(...NAMES.filter((n) => { const p = project(this.bounds, ...n.at); return p.u > 0 && p.u < 1 && p.v > 0 && p.v < 1; }).map(make));
  }

  /** 画面の大きさが変わったら、測り直す（印の大きさは、地図の大きさによらず同じ px）。 */
  _measure() {
    const w = this.area.clientWidth, h = this.area.clientHeight;
    if (!w || (w === this.w && h === this.h)) return;
    this.w = w;
    this.h = h;
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.seen = '';
    this._names();
  }

  /**
   * 印を、いまの視点に合わせる（描くたびに呼ぶ）。
   * @param {{mode: string, orbit: object, walk: object}} view 視点（controls）
   * @param {number} fov 縦の画角（度）
   * @param {number} aspect 画面の横 ÷ 縦
   * @param {string} place いるあたりの名（読み上げ用。無ければ ''）
   */
  update(view, fov, aspect, place = '') {
    if (this.folded) return;
    if (!this.w) this._measure();
    if (!this.w) return;
    const at = view.mode === 'walk' ? view.walk : view.orbit, head = facing(view), p = project(this.bounds, at.x, at.y);
    // 地図の外にいるときは、縁に寄せる（どちらの方にいるかは分かる）
    const at0 = `translate(${f1(clamp(p.u, 0.02, 0.98) * this.w)} ${f1(clamp(p.v, 0.03, 0.97) * this.h)})`, turn = `${at0} rotate(${f1(head)})`;
    const key = `${turn}|${aspect.toFixed(2)}|${place}`;
    if (key === this.seen) return;
    this.seen = key;
    $('mini-me').setAttribute('transform', at0);
    $('mini-fan').setAttribute('transform', turn);
    $('mini-fan').setAttribute('d', fan(clamp(Math.atan(Math.tan((fov / 2) * DEG) * aspect) / DEG, 20, 40), this.w < 170 ? 22 : 32)); // 開きは、画面に写る広さ
    this.area.setAttribute('aria-label', t(place ? 'miniAt' : 'miniFacing', { place, dir: compassDir(head) }));
  }
}
