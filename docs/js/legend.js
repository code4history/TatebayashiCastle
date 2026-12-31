// 見どころ「伝説」の演出を動かす側（three.js）。景そのものは legends/<名前>.js（作り方は docs/legend-scenes.md）。
// 3D のデータ・設計図・物の番号・当たり判定には手を加えない。資料を調べる表示（根拠の色分け・いまの地図）と「演出なし」の光では出さない。
import * as THREE from 'three';

import { SCENES } from './legends/index.js';
import { fade, makeCtx } from './legend_kit.js';
import { warm } from './legend_warm.js';
import { ACTS, LEAD_SECONDS, actState } from './legend_step.js';

/** 演出の名 → 形を作る関数（点検の道具も使う）。 */
export const BUILDERS = Object.fromEntries(Object.entries(SCENES).map(([act, sc]) => [act, sc.build]));

/** 景の用意に、1 こまで使ってよい時間（ms）と、用意ができるまで始まりを待つ長さ（ms）の上限。 */
const SLICE = 8, PATIENCE = 6000;

/**
 * 伝説の演出をまとめる。選んだ景を 1 つだけ動かす。見どころを選んでいないときは、何も出さない。
 */
export class Legends {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    // 景の灯り。いつも場面に置いておき、ふだんは強さ 0（灯りの数が変わると、全部の材料の作り直しで、画面が止まるため）
    this.lamp = new THREE.PointLight(0xffa04a, 0, 14, 1.5);
    scene.add(this.lamp);
    // 暗転の幕（画面いっぱいの黒い板）。景の state が veil（0〜1）を返すと、その濃さで画面を覆う
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(.012, .010, .014, k); }',
    }));
    Object.assign(this.veil, { frustumCulled: false, renderOrder: 9000, visible: false });
    scene.add(this.veil);
    this.acts = new Map();
    this.cur = null; // {act, startMs, asked（選んだ時刻）}
    this.gl = null; // { renderer, camera, scene }。渡してあれば、景の形と絵を、始まる前に描く側へ送っておく（legend_warm.js）
    this.prep = null; // 用意の途中の景 { act, gen }
    this.stages = new Map(); // 演出の名 → 舞台 [東, 北, 向き]（見どころが結ぶ物から決めたもの。無ければ ACTS の控え）
  }

  /** 舞台を、物から決め直す（物が見つかった・物の向きが分かった）。 */
  setStage(act, stage) {
    this.stages.set(act, stage);
  }

  stageOf(act) {
    return this.stages.get(act) || ACTS[act].stage;
  }

  /** 見どころを選んだ（または、もう一度見る）。視点が飛ぶ間を待ってから始める。 */
  play(act, ms) {
    if (!ACTS[act]) return;
    this.cur = { act, startMs: ms + LEAD_SECONDS * 1000, asked: ms };
  }

  /** 景の用意: 組み立て（区切れる景は、区切りながら）→ 描く側へ送る。区切りごとに、送る重さ（1 で、1 こまぶん）を yield する。 */
  *prepare(act, world, baseZ) {
    const make = BUILDERS[act], a = make.slowly ? yield* make.slowly() : make();
    a.group.visible = false;
    this.acts.set(act, a);
    this.group.add(a.group);
    yield 0;
    if (!this.gl) return;
    // 場面ごとに 1 度ずつ姿を取らせて、そのとき初めて作られる形（握り方で差し替える手など）も拾う
    const geos = new Set();
    for (const t of [0, ...(SCENES[act].cam?.cuts ?? [])]) {
      a.update(actState(act, t + 0.05), makeCtx(this.stageOf(act), world, baseZ, (t + 0.05) * 1000, t + 0.05, ACTS[act].reach));
      a.group.traverse((o) => o.geometry && geos.add(o.geometry));
      yield 0.3;
    }
    yield* warm(a.group, this.gl, geos);
  }

  /**
   * 用意を進める。live なら 1 こまに SLICE ms だけ。撮影・試験（時刻を止めて 1 こまずつ描くとき）は、組み立てが済むまで一度に。
   * 返り値: 景を出してよいか。
   */
  ready(act, live, world, baseZ) {
    if (this.prep && this.prep.act !== act) this.prep = null; // ほかの景へ移った（送り残しは、描くときに送られる）
    if (!this.prep && !this.acts.has(act)) this.prep = { act, gen: this.prepare(act, world, baseZ) };
    if (!this.prep) return true;
    if (!live) {
      while (!this.acts.has(act)) this.prep.gen.next();
      return true;
    }
    const t0 = performance.now();
    for (let load = 0; load < 1 && performance.now() - t0 < SLICE;) {
      const q = this.prep.gen.next();
      if (q.done) {
        this.prep = null;
        return true;
      }
      load += q.value ?? 0;
    }
    return false;
  }

  /** 見どころを閉じた・ほかへ移った。 */
  stop() {
    this.cur = null;
  }

  /** いま出ている演出の三角形の数（見えている形だけ。人・竜などを含む。点・光の板は数えない）。 */
  triangles() {
    let n = 0;
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.geometry) {
        const g = o.geometry;
        const tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
        n += tri * (o.isInstancedMesh ? o.count : 1);
      }
      o.children.forEach(walk);
    };
    walk(this.group);
    return Math.round(n);
  }

  /** 点検用: 演出の形の根。 */
  actGroup(act) {
    return this.acts.get(act)?.group || null;
  }

  /** 撮影・試験用: 演出の中の、名前の付いた点（世界の座標）。景の build が look(名前) を持っていれば返す。 */
  lookAt(act, name) {
    return this.acts.get(act)?.look?.(name) || null;
  }

  get current() {
    return this.cur ? this.cur.act : null;
  }

  /** 経過（秒）。始まる前は負。 */
  elapsed(ms) {
    return this.cur ? (ms - this.cur.startMs) / 1000 : 0;
  }

  /** 選んだ演出の長さ（秒）。 */
  get duration() {
    return this.cur ? ACTS[this.cur.act].dur : 0;
  }

  /**
   * 毎フレーム呼ぶ。動いているものがあれば真を返す（描き続けてもらうため）。
   * @param {object} world 町の模型（world.js）
   * @param {boolean} enabled 演出を出してよいか（ふつうの色・「演出なし」でない・遠すぎない視点）
   * @param {number} ms いまの時刻（ミリ秒）
   * @param {boolean} live 流しているところか（撮影・試験で時刻を止めているときは偽）
   */
  update(world, enabled, ms, live = false) {
    const on = !world.layerOff.has('town');
    const cur = this.cur;
    this.lamp.intensity = 0;
    this.mood = null; // 景の空（夕暮れ・夜・夜明け）。main.js が sky.mood に渡す
    this.veil.visible = false;
    world.cut?.(null);
    let alive = false;
    for (const a of this.acts.values()) a.group.visible = false;
    let any = false;
    if (cur && enabled && on) {
      const ac = ACTS[cur.act], stage = this.stageOf(cur.act), baseZ = world.groundZ(stage[0], stage[1]);
      const late = ms - cur.asked > PATIENCE, ready = baseZ != null && (this.ready(cur.act, live, world, baseZ) || (late && this.acts.has(cur.act)));
      if (live && !ready && !late) cur.startMs = Math.max(cur.startMs, ms + 120); // 地面が届いて、用意ができるまで、始まりを待つ
      const past = (ms - cur.startMs) / 1000;
      // 終わったら、終わりの姿で止める（長さを過ぎても時計だけが進むと、列や幕が歩き続ける）
      const t = Math.min(past, ac.dur), now = Math.min(ms, cur.startMs + ac.dur * 1000);
      if (!ready) alive = live && baseZ != null;
      else {
        const a = this.acts.get(cur.act);
        const st = actState(cur.act, t);
        a.group.visible = true;
        this.mood = st.sky ? (st.fade === undefined ? st.sky : { night: (st.sky.night || 0) * st.fade, dusk: (st.sky.dusk || 0) * st.fade, dawn: (st.sky.dawn || 0) * st.fade }) : null;
        a.update(st, makeCtx(stage, world, baseZ, now, t, ac.reach, this.lamp));
        this.veil.visible = st.veil > 0.003;
        this.veil.material.uniforms.k.value = Math.min(1, st.veil || 0);
        if (st.fade !== undefined) this.lamp.intensity *= st.fade;
        if (st.fade !== undefined && st.fade <= 0.01) world.cut?.(null); // 景が見えない間は、町の模型のとおりに描く
        if (st.fade !== undefined) { // 景の全部を、いっしょに薄くする（始まりと終わり）
          a.group.visible = st.fade > 0.01;
          fade(a.group, st.fade);
        }
        any = true;
        // 終わったあとも、残る形がある間は見せる（描き続けるのは終わるまで）
        alive = past < ac.dur + 0.3;
      }
    }
    this.group.visible = any;
    return alive;
  }
}
