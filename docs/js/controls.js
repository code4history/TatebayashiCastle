// 動かし方 2 つ: 眺める（平行に動かす・回す・寄る）と、歩く（地面の上を、目の高さで）。
// 視点の数の決まりは、python -m model3d render の --bird・--walk と同じ（state.js の冒頭）。
//
// 眺める:
//   マウス   左ドラッグ = 平行に動かす／右ドラッグ（または Shift か Ctrl を押して左ドラッグ）= 回す・傾ける／ホイール = 寄る・離れる
//   指       1 本 = 平行に動かす／2 本 = つまんで寄る・ひねって回す／2 本そろえて上下 = 傾ける
//   キー     矢印 = 平行に動かす／Q・E = 回す／R・F = 傾ける／＋・− = 寄る・離れる
// 歩く:
//   マウス   ドラッグ = 見回す／ホイール = 前へ・後ろへ
//   指       画面の棒 = 前へ・後ろへ・向きを変える／棒の外のドラッグ = 見回す
//   キー     W・S・↑・↓ = 前へ・後ろへ／A・D = 横へ／←・→ = 向きを変える／Shift = 速く
import * as THREE from 'three';
import { norm360 } from './state.js';

const DEG = Math.PI / 180;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const EYE_HEIGHT = 1.5; // 歩く人の目の高さ（m）
export const FOV = 60; // 縦の画角（度）。確認用の描画（model3d/render.py）と同じ
export const SPEEDS = [
  { key: 'walk', name: '歩く', mps: 1.4 },
  { key: 'brisk', name: '早足', mps: 4 },
  { key: 'run', name: '駆ける', mps: 12 },
];

export class Controls {
  /**
   * @param {HTMLElement} dom 操作を受ける要素（canvas）
   * @param {THREE.PerspectiveCamera} camera
   * @param {object} o
   * @param {(x: number, y: number, maxZ?: number) => number|null} o.ground 地面の高さ（現地の z）
   * @param {() => number} [o.groundVersion] 地面の三角形が入れ替わるたびに変わる数（タイルを読んだ・捨てた）
   * @param {number[]} o.bounds 全域の範囲 [x0, y0, x1, y1]
   * @param {() => void} o.onChange 視点が変わった
   * @param {() => void} [o.onMove] 人がキーで動かし始めた
   * @param {(clientX: number, clientY: number, pointerType: string) => void} o.onTap たたいた（動かさずに離した）
   */
  constructor(dom, camera, o) {
    this.dom = dom;
    this.camera = camera;
    this.ground = o.ground;
    this.groundVersion = o.groundVersion || (() => 0);
    this._gv = -1;
    this.bounds = o.bounds;
    this.onChange = o.onChange;
    this.onMove = o.onMove || null;
    this.onTap = o.onTap;
    this.mode = 'orbit';
    this.orbit = { x: 0, y: 0, dist: 800, az: 180, el: 40 };
    this.walk = { x: 0, y: 0, heading: 0, pitch: 0 };
    this.speed = 1; // SPEEDS の番号
    this.stick = { x: 0, y: 0 }; // 画面の棒（−1〜1。y は前が正）
    this._targetZ = null; // 眺めるときの注視点の高さ（地面に、なめらかに追わせる）
    this._feetZ = null; // 歩くときの足もとの高さ
    this._keys = new Set();
    this._ptr = new Map();
    this._gesture = null;
    this._flight = null; // 視点を飛ばしている途中（flyTo）
    this.cine = null; // 台本で動く視点（伝説のカメラワーク）{x, y, z, dist, az, el}。z は見る点の高さ（標高）
    this.userSeq = 0; // 人が視点を動かすたびに増える数
    this.walkLens = 1; // 立って見るときの望遠（伝説の主役を目で追うあいだだけ、少し大きく写す）
    this._bind();
  }

  // ---- 外から視点を決める ----

  setOrbit(o) {
    this._flight = null;
    this.cine = null;
    this.mode = 'orbit';
    Object.assign(this.orbit, o);
    this._targetZ = null;
    this._limit();
    this.onChange();
  }

  setWalk(w) {
    this._flight = null;
    this.cine = null;
    this.mode = 'walk';
    this.walkLens = 1;
    Object.assign(this.walk, w);
    this._feetZ = null;
    this._limit();
    this.onChange();
  }

  /**
   * 「眺める」の視点まで、なめらかに動かす。途中で触る・キーを押すと、そこで止まる。
   * ms が 0（動きを減らす設定の端末など）なら、すぐに移る。歩いているときは、頭の上へ上がってから向かう。
   */
  flyTo(to, ms = 1400) {
    this.leaveCine();
    const target = { ...this.orbit, ...to };
    if (this.mode === 'walk') {
      const w = this.walk;
      this.setOrbit({ x: w.x, y: w.y, dist: 25, az: norm360(w.heading + 180), el: 25 });
    }
    if (!(ms > 0)) return this.setOrbit(target);
    const from = { ...this.orbit };
    const move = Math.hypot(target.x - from.x, target.y - from.y);
    // 遠くへ行くときは、途中で少し引いて、どこからどこへ動いたかが分かるようにする
    const peak = Math.max(0, Math.min(2200, move * 0.9) - Math.max(from.dist, target.dist));
    this._flight = { from, target, peak, t: 0, ms: ms * Math.min(1.5, 0.75 + move / 1500), at: performance.now() };
    this._targetZ = null;
    this.onChange();
    return undefined;
  }

  /** 飛んでいる途中か。 */
  get flying() {
    return this._flight !== null;
  }

  /** 着くまでの時間（ms）。飛んでいなければ 0。 */
  get flightMs() {
    const f = this._flight;
    return f ? Math.max(0, f.at + f.ms - performance.now()) : 0;
  }

  /**
   * 台本で決めた視点を置く（伝説のカメラワーク。毎こま呼ぶ）。見る点の高さ z まで台本が決めるので、足もとの地面の高低では揺れない。
   * 俯角は負（見上げる）でもよい。人が動かすと leaveCine で、ふつうの視点に戻る。
   */
  setCine(p) {
    this._flight = null;
    this.mode = 'orbit';
    this.cine = p;
    Object.assign(this.orbit, { x: p.x, y: p.y, dist: p.dist, az: norm360(p.az), el: clamp(p.el, 3, 89.5) });
    this._targetZ = p.z;
  }

  /** 台本の視点をやめて、いま見えている絵のまま、ふつうの視点（地面の点のまわりを回る）に戻す。 */
  leaveCine() {
    const c = this.cine;
    if (!c) return;
    this.cine = null;
    const o = this.orbit, a = c.az * DEG, e = c.el * DEG;
    const eyeZ = c.z + c.dist * Math.sin(e);
    const g = this.ground(c.x, c.y) ?? c.z;
    let d = c.dist;
    if (c.lens > 1.02) { // 望遠をやめる分だけ、近づいて、見ている物の大きさを保つ
      const near = c.dist / c.lens;
      return this._land({ ...c, dist: near, lens: 1 });
    }
    if (Math.sin(e) > 0.06 && eyeZ > g + 0.5) d = Math.min((eyeZ - g) / Math.sin(e), Math.max(400, c.dist)); // 見ている線の先の、地面の点を、注視点にする
    const k = (c.dist - d) * Math.cos(e);
    o.x = c.x + k * Math.sin(a);
    o.y = c.y + k * Math.cos(a);
    o.dist = d;
    this._targetZ = eyeZ - d * Math.sin(e);
    this._limit();
  }

  /** 台本の視点 c（望遠なし）を、ふつうの視点に直す。 */
  _land(c) {
    this.cine = c;
    this.leaveCine();
  }

  /** 人が視点を動かした。 */
  _touch() {
    this.leaveCine();
    this.userSeq++;
  }

  _fly() {
    const fl = this._flight;
    // 経った時間で進める（描くのが遅い端末でも、決めた時間で着く）。はじめの 1 こまは、少しだけ進める
    fl.t = Math.min(1, Math.max(fl.t + 0.01, (performance.now() - fl.at) / fl.ms));
    const k = fl.t < 0.5 ? 4 * fl.t ** 3 : 1 - (-2 * fl.t + 2) ** 3 / 2; // はじめと終わりをゆっくり
    const { from: a, target: b } = fl;
    const o = this.orbit;
    o.x = a.x + (b.x - a.x) * k;
    o.y = a.y + (b.y - a.y) * k;
    o.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * k) + fl.peak * Math.sin(Math.PI * k);
    o.az = norm360(a.az + (((b.az - a.az + 540) % 360) - 180) * k);
    o.el = a.el + (b.el - a.el) * k;
    if (fl.t >= 1) {
      Object.assign(o, b);
      this._flight = null;
    }
    this._limit();
  }

  /** 眺める ⇔ 歩く。いま見ている所を引き継ぐ。stand を渡すと、歩くときはそこ（{x, y, heading}）に立つ。 */
  setMode(mode, stand = null) {
    if (mode === this.mode) return;
    if (mode === 'walk') {
      // 注視点に立ち、カメラが向いていた向き（カメラのいる側の反対）を見る
      this.setWalk({ x: this.orbit.x, y: this.orbit.y, heading: norm360(this.orbit.az + 180), pitch: 0, ...stand });
    } else {
      this.setOrbit({
        x: this.walk.x, y: this.walk.y, az: norm360(this.walk.heading + 180),
        dist: clamp(this.orbit.dist, 60, 400), el: clamp(this.orbit.el, 20, 60),
      });
    }
  }

  /** 見ている点（タイルを読む中心）。 */
  focus() {
    return this.mode === 'walk' ? { x: this.walk.x, y: this.walk.y } : { x: this.orbit.x, y: this.orbit.y };
  }

  _limit() {
    const [x0, y0, x1, y1] = this.bounds;
    const m = 400;
    const o = this.orbit;
    o.x = clamp(o.x, x0 - m, x1 + m);
    o.y = clamp(o.y, y0 - m, y1 + m);
    o.dist = clamp(o.dist, 4, 12000);
    o.el = clamp(o.el, 3, 89.5);
    o.az = norm360(o.az);
    const w = this.walk;
    w.x = clamp(w.x, x0 - m, x1 + m);
    w.y = clamp(w.y, y0 - m, y1 + m);
    w.heading = norm360(w.heading);
    w.pitch = clamp(w.pitch, -85, 85);
  }

  // ---- 毎フレーム ----

  /**
   * キーと棒の動きを進め、カメラを置く。
   * @param {number} dt 前のフレームからの秒
   * @returns {boolean} 動き続けているか（次のフレームも描く必要があるか）
   */
  update(dt) {
    let moving = false;
    const k = this._keys;
    const gv = this.groundVersion();
    if (gv !== this._gv) {
      // 地面の三角形が入れ替わった（粗い版 → 細かいタイル）。足もとの高さを、段差の上限なしで取り直す
      this._gv = gv;
      this._feetZ = null;
    }
    if (this.mode === 'walk') {
      const w = this.walk;
      let fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      let side = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
      let turn = (k.has('ArrowRight') || k.has('KeyE') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyQ') ? 1 : 0);
      fwd += this.stick.y;
      turn += this.stick.x;
      if (fwd || side || turn) {
        const v = SPEEDS[this.speed].mps * (k.has('ShiftLeft') || k.has('ShiftRight') ? 3 : 1) * dt;
        const h = w.heading * DEG;
        w.x += (Math.sin(h) * fwd + Math.cos(h) * side) * v;
        w.y += (Math.cos(h) * fwd - Math.sin(h) * side) * v;
        w.heading = norm360(w.heading + turn * 70 * dt);
        moving = true;
        this._limit();
      }
      // 足もとの高さ。いまの足もとより 1.2 m を超えて高い面（頭の上の橋など）は拾わない
      const g = this.ground(w.x, w.y, this._feetZ === null ? Infinity : this._feetZ + 1.2);
      if (g !== null) {
        if (this._feetZ === null) this._feetZ = g;
        else if (Math.abs(g - this._feetZ) > 1e-3) {
          this._feetZ += (g - this._feetZ) * Math.min(1, dt * 10);
          moving = true;
        }
      }
    } else if (!this.cine) {
      const o = this.orbit;
      if (this._flight) {
        this._fly();
        moving = true;
      }
      const px = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
      const py = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
      const rot = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
      const tilt = (k.has('KeyR') ? 1 : 0) - (k.has('KeyF') ? 1 : 0);
      const zoom = (k.has('Equal') || k.has('NumpadAdd') ? 1 : 0) - (k.has('Minus') || k.has('NumpadSubtract') ? 1 : 0);
      if (px || py || rot || tilt || zoom) {
        this._pan(px * o.dist * 0.8 * dt, py * o.dist * 0.8 * dt);
        o.az += rot * 60 * dt;
        o.el += tilt * 40 * dt;
        o.dist *= Math.exp(-zoom * 1.2 * dt);
        moving = true;
        this._limit();
      }
      const g = this.ground(o.x, o.y);
      if (g !== null) {
        if (this._targetZ === null) this._targetZ = g;
        else if (Math.abs(g - this._targetZ) > 1e-3) {
          this._targetZ += (g - this._targetZ) * Math.min(1, dt * 8);
          moving = true;
        }
      }
    }
    this.place();
    if (moving) this.onChange();
    return moving;
  }

  /** 状態から、カメラの位置と向きを決める。 */
  place() {
    const cam = this.camera;
    if (this.mode === 'walk') {
      const w = this.walk;
      const z = (this._feetZ ?? this._fallbackZ()) + EYE_HEIGHT;
      const h = w.heading * DEG;
      const p = w.pitch * DEG;
      cam.position.set(w.x, z, -w.y);
      cam.up.set(0, 1, 0);
      cam.lookAt(w.x + Math.sin(h) * Math.cos(p), z + Math.sin(p), -(w.y + Math.cos(h) * Math.cos(p)));
      cam.near = 0.5;
      cam.far = 6000;
    } else {
      const o = this.cine || this.orbit;
      const z = this.cine ? o.z : this._targetZ ?? this._fallbackZ();
      const a = o.az * DEG;
      const e = o.el * DEG;
      cam.position.set(
        o.x + o.dist * Math.cos(e) * Math.sin(a),
        z + o.dist * Math.sin(e),
        -(o.y + o.dist * Math.cos(e) * Math.cos(a)),
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(o.x, z, -o.y);
      cam.near = Math.max(this.cine ? 0.2 : 0.5, o.dist * 0.02);
      cam.far = o.dist * 3 + 8000;
    }
    const lens = this.mode === 'walk' ? this.walkLens : this.cine?.lens; // 台本の望遠
    cam.fov = lens && lens !== 1 ? (2 * Math.atan(Math.tan((FOV / 2) * DEG) / lens)) / DEG : FOV;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  _fallbackZ() {
    return this._lastZ ?? 20;
  }

  /** 地面の高さが分からない間に使う、仮の高さ（全域の地面の高さの目安）。 */
  setFallbackZ(z) {
    this._lastZ = z;
  }

  /** いまの視点の地面の高さが、決まっているか。 */
  get grounded() {
    return this.mode === 'walk' ? this._feetZ !== null : this._targetZ !== null;
  }

  /** 立つ所だけを、すぐに移す（伝説の場面が切り替わるとき。向きは呼ぶ側が決める）。 */
  standOn(x, y) {
    Object.assign(this.walk, { x, y });
    this._feetZ = this.ground(x, y);
  }

  /** 立っている人の目の高さ（標高）。眺めているとき・足もとの高さが決まるまでは null。 */
  get eyeZ() {
    return this.mode === 'walk' && this._feetZ !== null ? this._feetZ + EYE_HEIGHT : null;
  }

  // ---- 眺めるときの動き ----

  /** 画面の右へ right（m）、画面の奥へ fwd（m）だけ、注視点を動かす。 */
  _pan(right, fwd) {
    const o = this.orbit;
    const a = o.az * DEG;
    // カメラは注視点から方位 a の側にいる。見ている向き（奥）は、その反対
    const fx = -Math.sin(a);
    const fy = -Math.cos(a);
    // 画面の右は、奥の向きを時計回りに 90 度回した向き（fy, −fx）
    o.x += fy * right + fx * fwd;
    o.y += -fx * right + fy * fwd;
  }

  /** 画面の画素を、注視点の地面での長さ（m）にする係数。 */
  _mPerPx() {
    return (2 * this.orbit.dist * Math.tan((FOV / 2) * DEG)) / Math.max(1, this.dom.clientHeight);
  }

  _dragPan(dx, dy) {
    const s = this._mPerPx();
    // 斜めに見ているぶん、奥行きの向きは地面の上で長くなる
    const k = 1 / Math.max(0.25, Math.sin(this.orbit.el * DEG));
    this._pan(-dx * s, dy * s * k);
  }

  _dragRotate(dx, dy) {
    this.orbit.az += dx * 0.3;
    this.orbit.el += dy * 0.25;
  }

  /** 寄る（factor < 1）・離れる。画面の点 (cx, cy) の地面を、なるべく動かさない。 */
  zoomBy(factor, cx = null, cy = null) {
    this._touch();
    const o = this.orbit;
    this._flight = null;
    const before = o.dist;
    o.dist = clamp(o.dist * factor, 4, 12000);
    const f = o.dist / before;
    if (cx !== null) {
      const p = this._groundPoint(cx, cy);
      if (p) {
        o.x = p.x + (o.x - p.x) * f;
        o.y = p.y + (o.y - p.y) * f;
      }
    }
    this._limit();
    this.onChange();
  }

  /** 画面の点の先にある、注視点の高さの水平面の上の点（現地の座標）。空を指していれば null。 */
  _groundPoint(clientX, clientY) {
    const r = this.dom.getBoundingClientRect();
    const v = new THREE.Vector3(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1, 0.5);
    v.unproject(this.camera);
    const eye = this.camera.position;
    const dir = v.sub(eye).normalize();
    const z = this._targetZ ?? this._fallbackZ();
    if (dir.y > -0.02) return null;
    const t = (z - eye.y) / dir.y;
    if (t <= 0 || t > this.orbit.dist * 6) return null;
    return { x: eye.x + dir.x * t, y: -(eye.z + dir.z * t) };
  }

  /** ボタン用: 回す（度）・傾ける（度）。 */
  rotateBy(daz, del = 0) {
    this._touch();
    this._flight = null;
    if (this.mode === 'walk') {
      this.walk.heading += daz;
      this.walk.pitch += del;
    } else {
      this.orbit.az += daz;
      this.orbit.el += del;
    }
    this._limit();
    this.onChange();
  }

  /** ボタン用: 北を上にする（眺める）・北を向く（歩く）。 */
  faceNorth() {
    this._touch();
    this._flight = null;
    if (this.mode === 'walk') this.walk.heading = 0;
    else this.orbit.az = 180;
    this.onChange();
  }

  // ---- 入力 ----

  _bind() {
    const el = this.dom;
    el.addEventListener('pointerdown', (e) => this._down(e));
    el.addEventListener('pointermove', (e) => this._move(e));
    el.addEventListener('pointerup', (e) => this._up(e));
    el.addEventListener('pointercancel', (e) => this._up(e, true));
    // 指で絵を押すと、ブラウザは、離したあとに同じ所へ「押した」の知らせ（click）も送る。その時には、押して出た説明の札が
    // 指の下に来ていて、札のボタン（情報提供など）まで続けて押されてしまう。絵の上では、その知らせを止める。
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => this._wheel(e), { passive: false });
    window.addEventListener('keydown', (e) => this._key(e, true));
    window.addEventListener('keyup', (e) => this._key(e, false));
    window.addEventListener('blur', () => this._keys.clear());
  }

  _key(e, down) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const used = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'ShiftLeft', 'ShiftRight'];
    if (!used.includes(e.code)) return;
    if (down) {
      if (!e.code.startsWith('Shift')) this._touch();
      this._keys.add(e.code);
      this._flight = null;
      if (!e.code.startsWith('Shift')) this.onMove?.();
    } else this._keys.delete(e.code);
    if (e.code.startsWith('Arrow')) e.preventDefault();
    this.onChange();
  }

  _down(e) {
    this._flight = null;
    this.dom.setPointerCapture?.(e.pointerId);
    this._ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), type: e.pointerType });
    if (this._ptr.size === 1) {
      const rotate = e.pointerType === 'mouse' && (e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey);
      this._gesture = { kind: rotate ? 'rotate' : 'drag', moved: false };
    } else if (this._ptr.size === 2) {
      this._gesture = { kind: 'two', moved: true, sub: null, ...this._twoState() };
    }
    e.preventDefault();
  }

  _twoState() {
    const [a, b] = [...this._ptr.values()];
    return {
      d: Math.hypot(b.x - a.x, b.y - a.y),
      ang: Math.atan2(b.y - a.y, b.x - a.x),
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      d0: Math.hypot(b.x - a.x, b.y - a.y),
      ang0: Math.atan2(b.y - a.y, b.x - a.x),
      cy0: (a.y + b.y) / 2,
    };
  }

  _move(e) {
    const p = this._ptr.get(e.pointerId);
    if (!p || !this._gesture) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const g = this._gesture;
    if (this._ptr.size === 1) {
      if (!g.moved && Math.hypot(p.x - p.x0, p.y - p.y0) < 6) return;
      g.moved = true;
      this._touch();
      if (g.kind === 'two') return; // 2 本のうち 1 本を離したあと
      if (this.mode === 'walk') {
        // 見回す: 画面をつかんで引く向きに、景色が付いてくる
        this.walk.heading -= dx * 0.18;
        this.walk.pitch += dy * 0.18;
      } else if (g.kind === 'rotate') this._dragRotate(dx, dy);
      else this._dragPan(dx, dy);
    } else if (this._ptr.size === 2 && g.kind === 'two') {
      this._touch();
      const s = this._twoState();
      if (this.mode === 'walk') {
        this.walk.heading -= (s.cx - g.cx) * 0.18;
        this.walk.pitch += (s.cy - g.cy) * 0.18;
      } else {
        if (!g.sub) {
          // はじめの動きで、傾ける（2 本そろえて上下）か、つまむ・ひねるかを決める
          const dd = Math.abs(s.d - g.d0);
          const da = Math.abs(angDiff(s.ang, g.ang0)) * s.d;
          const dc = Math.abs(s.cy - g.cy0);
          if (Math.max(dd, da, dc) > 10) g.sub = dc > dd * 1.5 && dc > da * 1.5 ? 'tilt' : 'pinch';
        }
        if (g.sub === 'tilt') {
          this.orbit.el += (s.cy - g.cy) * 0.25;
        } else if (g.sub === 'pinch') {
          this._dragPan(s.cx - g.cx, s.cy - g.cy);
          this.orbit.az -= angDiff(s.ang, g.ang) / DEG; // 指を時計回りにひねると、地面も時計回りに回る
          if (s.d > 1 && g.d > 1) this.zoomBy(g.d / s.d, s.cx, s.cy);
        }
      }
      g.d = s.d;
      g.ang = s.ang;
      g.cx = s.cx;
      g.cy = s.cy;
    }
    this._limit();
    this.onChange();
    e.preventDefault();
  }

  _up(e, cancelled = false) {
    const p = this._ptr.get(e.pointerId);
    this._ptr.delete(e.pointerId);
    const g = this._gesture;
    if (this._ptr.size === 0) this._gesture = null;
    if (!p || !g || cancelled) return;
    if (!g.moved && g.kind !== 'two' && performance.now() - p.t0 < 600 && (e.pointerType !== 'mouse' || e.button === 0)) {
      this.onTap(e.clientX, e.clientY, e.pointerType);
    }
  }

  _wheel(e) {
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    if (this.mode === 'walk') {
      const h = this.walk.heading * DEG;
      const step = clamp(-d / 100, -3, 3) * 2;
      this.walk.x += Math.sin(h) * step;
      this.walk.y += Math.cos(h) * step;
      this._limit();
      this.onChange();
    } else {
      this.zoomBy(Math.exp(clamp(d, -400, 400) * 0.0016), e.clientX, e.clientY);
    }
  }
}

/** 角度の差（−π〜π）。 */
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
