// 熊野神社の甕（『館林の伝説』58〜59 頁「夢知らせで発掘したカメ」）。
// 延命院の住僧が、境内の辰巳（南東）の方に、ありがたい物が埋まっている夢を見る。翌朝、世話人たちと掘ると、口の大きな素焼きの甕が 3 つ出た。
// 舞台は、延命院の境内の、熊野神社の南西の空き地。原点 = 掘る所、x = 東、y = 北。
// まわり: 社殿（覆屋。3.6 m 四方・西北西を向く）は (8.6, 3.4)、参道の石畳は、鳥居 (−12.4, 8.7) から社の正面へ（原点の北 5.7 m を、東南東へ）。
//   庫裏は北（南の軒が y 9.3）、立ち木は南西 (−4.3, −3.8) と南東 (5.5, −5.5)。南は観音院の竹やぶと墓地。
//
// 筋（秒）: 0〜6 夜。夢の光の中に甕が浮かび、住僧が、庫裏のほうから導かれて来る ／ 5〜9 夜が明け、住僧が足もとを指し、鍬を担いだ 3 人が、鳥居のほうから来る ／ 9〜19 両手の鍬を、拍子を合わせて打ち下ろす ／
//   19 鍬の先が鳴って、皆が止まり、のぞき込む ／ 21〜29 1 つずつ抱え上げ、社の正面の側（穴の北西）へ運んで並べる ／ 29〜37 甕の両わきに分かれて、手を合わせる。並んだ甕の向こうで、社の中が、ほのかに光る
// カメラ: 掘り上げるまでは、南から（背は、鳥居と庫裏）。のぞき込む所から、穴の上を回り込んで、西へ下り、甕の列ごしに社の正面を見る。
import * as THREE from 'three';

import { clamp01, easeIn, easeOut, hash, hold, lerp, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { add, glowSprite, jarMesh, lam } from '../legend_kit.js';
import { makeDigSite, makeHoe } from '../legend_props.js';
import { act, place, pray, rigFigure } from '../legend_rig.js';

const DUR = 37;
const DIG0 = 10.4, CLINK = 19.6; // 掘り始め・鍬の先が甕に当たる
const BEAT = 1.62; // 1 人が 1 回打つ間（秒）
// 掘る 3 人の立つ所（西・北・東。南東のカメラの側を空ける）と、甕を並べて拝む所
const SPOT = [[-1.32, -0.06], [0.1, 1.33], [1.33, 0.12]];
const REACH = [[-1.06, -0.04], [0.08, 1.07], [1.07, 0.1]]; // しゃがんで、穴に手を入れる所
// 甕を並べる所（南北の列。西のカメラから見て、列のまん中の向こうに、社の正面）と、置くときに立つ所・向き。西の人 = まん中（少し奥）・北の人 = 北・東の人 = 南
const JAR = [[-1.42, 3.4], [-1.6, 4.35], [-1.6, 2.45]];
const SET = 0.48; // 置くとき、甕は、人の前 0.48 m
const HEAD = [322, 180, 0]; // 置くときの人の向き（まん中の人は、南東から。置いたら、わきへ下がる）
const STAND = JAR.map(([x, y], i) => [x - SET * Math.sin((HEAD[i] * Math.PI) / 180), y - SET * Math.cos((HEAD[i] * Math.PI) / 180)]);
const SHRINE = [8.6, 3.4]; // 社殿（覆屋）のまん中
const LIFT = [21.4, 22.7, 22.1]; // 甕を抱え上げ始める時刻（西・北・東の人）
const COME = -1.2; // 世話人が歩き出す（鳥居の外の道から。道の塀の陰を来て、夜が白むころに、鳥居をくぐる）
const TORII = [-12.4, 8.85];

// 世話人 3 人: 鳥居をくぐって、参道を 1 列で来て、斜めに空き地へ入る（先頭が、いちばん遠い東へ回る）。掘り当てたら、甕を抱えて、穴の北西へ運ぶ
const dig = (i, via, carry) => [{ go: [...via, SPOT[i]], speed: 1.72 }, { face: [0, 0] }, { until: LIFT[i] - 0.9 }, { go: [REACH[i]], speed: 0.8, r: 0.1 }, { face: [0, 0] }, { until: LIFT[i] + 1.6 },
  { go: [...carry, STAND[i]], speed: 1.45, r: 0.4 }, { face: HEAD[i] }, { mark: '置く' }];
const people = [
  walker({ at: [-17.0, 10.2], t: COME }, [...dig(0, [TORII, [-6.4, 5.3]], [[-1.2, 1.5]]), { wait: 1.85 }, { go: [[-0.55, 1.9], [-0.75, 1.05]], speed: 1.0, r: 0.25 }, { face: JAR[0] }]), // 置いたら、南の列の後ろへ下がる（社の正面を、ふさがない）
  walker({ at: [-15.4, 9.75], t: COME }, dig(1, [TORII, [-4.6, 4.6], [-1.6, 2.7]], [[-0.45, 3.1], [-1.0, 4.6]])),
  walker({ at: [-13.8, 9.35], t: COME }, dig(2, [TORII, [-3.4, 4.4], [0.9, 2.75], [1.75, 1.5]], [[1.15, 1.45], [0.1, 2.05], [-0.9, 1.9]])),
];
const PUT = people.map((p) => p.marks['置く']); // 着いて、置き始める時刻
const monk = walker({ at: [-2.6, 6.5], t: 0.3 }, [{ go: [[-2.35, 3.5], [-1.75, 1.75]], speed: 0.98 }, { face: [0, 0] }, { until: 22 },
  { go: [[-0.75, 2.5], [-0.3, 3.8], [-0.4, 5.55]], speed: 1.0 }, { face: JAR[0] }]);

/** 鍬 1 打ち: u（0〜1）から、柄の向き th（ラジアン。正で先が下）と、振り上げの高さ up（0〜1）。 */
function stroke(u) {
  const up = u < 0.5 ? sm(u / 0.5) : u < 0.58 ? 1 : 1 - easeIn((u - 0.58) / 0.13); // ゆっくり上げ、一瞬ためて、落とす
  const drag = u > 0.71 ? sm((u - 0.71) / 0.2) * (1 - sm((u - 0.9) / 0.1)) : 0; // 打ったあと、土を手前へ引く
  return { up: clamp01(up), drag };
}
const phase = (t, i) => (t - DIG0) / BEAT + 1 - i * 0.333;

function digger(t, i) {
  const s = people[i](t);
  const p = phase(t, i), n = Math.floor(p), u = p - n;
  const ready = rise(t, DIG0 - 1.1, DIG0 - 0.1); // 肩の鍬を、両手に構える
  const stop = t > CLINK ? rise(t, CLINK, CLINK + 0.35) : 0;
  const { up, drag } = n >= 1 && t < CLINK + 0.4 ? stroke(u) : { up: 0, drag: 0 };
  const aside = rise(t, CLINK + 0.5, CLINK + 1.5); // 鍬を脇に置く
  const l0 = LIFT[i];
  const down = hold(t, l0 - 0.35, l0 + 0.25, l0 + 0.8, l0 + 1.5); // しゃがんで抱える
  const arrive = PUT[i];
  const put = hold(t, arrive + 0.05, arrive + 0.75, arrive + 1.05, arrive + 1.75); // しゃがんで置く
  return {
    s, up: up * (1 - stop), drag: drag * (1 - stop), hit: n >= 1 && t < CLINK + 0.2 ? pulse(u, 0.72, 0.09) : 0,
    ready, aside, peer: hold(t, CLINK + 0.3, CLINK + 1.0, l0 - 0.6, l0 - 0.2), down, put,
    have: t >= l0 && t < arrive + 0.9 ? 1 : 0,
    grab: hold(t, l0 - 0.35, l0 + 0.05, arrive + 0.8, arrive + 1.15),
    pray: rise(t, 30.2, 31.2), bow: hold(t, 31.4, 32.4, 33.6, 34.6),
  };
}

/** 甕 i: 穴の中 → 抱えて運ぶ（人の局所の座標）→ 並べて置く。 */
function jar(t, i) {
  const l0 = LIFT[i], arrive = PUT[i];
  return {
    seen: rise(t, CLINK - 0.6, CLINK + 1.6), // 土から顔を出す
    up: easeOut((t - l0) / 1.5), carried: t >= l0 && t < arrive + 0.9, lower: sm((t - arrive - 0.1) / 0.75), done: t >= arrive + 0.9,
    glow: rise(t, 29 + 0.35 * i, 31 + 0.35 * i),
  };
}

function state(t) {
  const m = monk(t);
  return {
    fade: hold(t, 0, 1.2, DUR - 1.4, DUR),
    dream: hold(t, 0.1, 1.6, 6.2, 8.6),
    sky: { night: 0.86 * (1 - rise(t, 4.6, 8.2)), dawn: hold(t, 4.4, 6.8, 9.5, 15) },
    monk: { s: m, point: hold(t, 6.6, 7.3, 9.2, 10.0), awe: hold(t, 1.5, 2.5, 5.2, 6.2), peer: hold(t, CLINK + 0.4, CLINK + 1.2, 21.0, 21.6), pray: rise(t, 28.6, 29.8), bow: hold(t, 31.2, 32.2, 33.8, 34.8) },
    dig: people.map((_, i) => digger(t, i)),
    hole: rise(t, DIG0 + BEAT * 0.7, CLINK),
    clink: pulse(t, CLINK + 0.06, 0.55),
    jars: people.map((_, i) => jar(t, i)),
    bless: rise(t, 30.5, 33),
  };
}

const cam = shots([
  { t: 0, at: [-0.6, 0.8, 1.6], dist: 10.4, az: 185, el: 6, lens: 1.6 }, // 南から。夢の光の向こうに、住僧と、庫裏（鳥居は枠の左の外。世話人は、夜が白むころに、枠へ入ってくる）
  { t: 3.2, at: [-0.6, 0.8, 1.4], dist: 9.4, az: 187, el: 6, lens: 1.7 },
  { t: 5.6, at: [-0.7, 0.9, 1.25], dist: 9, az: 185, el: 6, lens: 1.6 },
  { t: 9.6, at: [-0.1, 0.4, 1.05], dist: 8.6, az: 179, el: 8, lens: 1.4 },
  { t: 14, at: [0, 0.3, 1.0], dist: 7.4, az: 176, el: 9, lens: 1.5 },
  { t: 18.4, at: [0, 0.2, 0.85], dist: 6.4, az: 186, el: 14, lens: 1.5 },
  { t: 21.2, at: [0, 0.05, 0.3], dist: 5.4, az: 193, el: 34, lens: 1.6 }, // 穴をのぞき込む
  { t: 22.7, at: [-0.4, 0.9, 0.35], dist: 4.3, az: 216, el: 45, lens: 1.1 }, // 穴の上を回り込む（南西の立ち木の、枝の下を通る。葉は 4 m から上）
  { t: 24.2, at: [-1.0, 2.4, 0.45], dist: 5.2, az: 240, el: 38, lens: 1.25 },
  { t: 26.6, at: [-1.2, 3.0, 0.55], dist: 6.6, az: 258, el: 19, lens: 1.4 }, // 運ぶ人を追って、西へ下りる
  { t: 29.6, at: [-1.0, 3.4, 0.8], dist: 7.4, az: 267, el: 6, lens: 1.6 }, // 並んだ甕の向こうに、社の正面
  { t: 33.2, at: [-0.2, 3.4, 1.0], dist: 8.2, az: 268, el: 5, lens: 1.65 },
  { t: 37, at: [1.4, 3.4, 1.35], dist: 9.6, az: 268, el: 4, lens: 1.85 }, // 甕から、光る社へ
]);

function hero(t) {
  if (t < 7) return { at: [0, 0, 1.3] };
  if (t < CLINK) return { at: [0, 0.2, 0.9] };
  if (t < 24.5) return { at: [0, 0, 0.35] };
  if (t < 26.5) return { at: [JAR[0][0], JAR[0][1], 0.35] };
  return { at: [JAR[0][0], JAR[0][1], 0.35], also: [SHRINE[0] - 1.9, SHRINE[1] + 0.5, 1.4] }; // 並べた甕と、その向こうの社の正面
}

// ---------------------------------------------------------------- 形
/** 夢の光: 地面から立ちのぼる、縁のやわらかい光（いつもカメラを向く板）。 */
function dreamLight() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 256;
  const x = cv.getContext('2d');
  for (let i = 0; i < 128; i++) {
    const d = (i - 63.5) / 63.5, a = Math.exp(-((d / 0.42) ** 2)) * (0.86 + 0.14 * Math.sin(i * 0.9) * Math.sin(i * 0.37)), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(190,206,255,0)'); g.addColorStop(0.4, `rgba(196,210,255,${0.3 * a})`); g.addColorStop(0.72, `rgba(222,230,255,${0.74 * a})`); g.addColorStop(0.84, `rgba(242,240,240,${0.55 * a})`); g.addColorStop(0.92, `rgba(255,248,230,${0.16 * a})`); g.addColorStop(0.955, 'rgba(255,248,230,0)');
    x.fillStyle = g; x.fillRect(i, 0, 1, 256);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.center.set(0.5, 0.05);
  s.scale.set(3.4, 6.4, 1);
  return s;
}

/** 掘った土くれ。打つたびに、穴から飛んで落ちる（時刻だけで決まる）。 */
function clods(n = 42) {
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.045, 0), lam(0x6b5236), n);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.touch = true;
  const D = new THREE.Object3D(), per = n / 3;
  return {
    mesh,
    set(t) {
      for (let k = 0; k < n; k++) {
        const i = Math.floor(k / per), p = phase(Math.min(t, CLINK + 0.4), i), hitN = Math.floor(p + 0.28); // u = 0.72 で当たる
        const since = (t - (DIG0 + (hitN - 1 + i * 0.333 + 0.72 - 1) * BEAT)) ; // 当たってからの秒
        const r = (q) => hash(k * 7.3 + hitN * 3.1 + q);
        const on = hitN >= 1 && since >= 0 && since < 0.8 && t < CLINK + 0.9;
        const a = Math.atan2(-SPOT[i][1], -SPOT[i][0]) + Math.PI + (r(1) - 0.5) * 1.9; // 打った人の手前・脇へ
        const v = 0.7 + 0.9 * r(2), z = 0.05 + (1.7 + 1.1 * r(3)) * since - 4.9 * since * since;
        D.position.set(Math.cos(a) * (0.35 + v * since), Math.max(0.02, z), -Math.sin(a) * (0.35 + v * since));
        D.rotation.set(since * 9 * r(4), since * 7, k);
        D.scale.setScalar(on ? 0.5 + r(5) : 0.0001);
        D.updateMatrix();
        mesh.setMatrixAt(k, D.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler();
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3();

function build() {
  const g = new THREE.Group();
  const dreamG = new THREE.Group();
  dreamG.userData.ghost = true;
  const beam = dreamLight();
  const halo = glowSprite(0xe6eeff, 4.2, 0.5);
  halo.position.y = 1.2;
  const ghosts = [0, 1, 2].map(() => {
    const j = jarMesh();
    j.material = j.material.clone();
    Object.assign(j.material, { transparent: true, opacity: 0, emissive: new THREE.Color(0xb98a48), emissiveIntensity: 0.55 });
    j.scale.setScalar(1.25);
    j.castShadow = false;
    dreamG.add(j);
    return j;
  });
  dreamG.add(beam, halo);
  const pit = makeDigSite({ radius: 0.9, seed: 7 });
  pit.group.userData.touch = true;
  const soil = clods();
  const spark = glowSprite(0xfff1c4, 1.6, 0);
  const priest = rigFigure({ role: 'bozu', id: 2, seed: 2 });
  priest.group.userData.label = '住僧';
  const men = [rigFigure({ role: 'chonin', id: 6, seed: 0 }), rigFigure({ role: 'shokunin', id: 9, seed: 4 }), rigFigure({ role: 'chugen', id: 14, seed: 1 })];
  men.forEach((f, i) => { f.group.userData.label = `世話人${i + 1}`; });
  const hoes = men.map((f) => { const h = makeHoe(); h.userData.touch = true; f.group.add(h); return h; });
  const jars = men.map((_, i) => { const j = jarMesh(); j.userData.label = `甕${i + 1}`; j.userData.stay = true; g.add(j); return j; });
  const glows = jars.map(() => { const s = glowSprite(0xffe2a0, 0.95, 0); g.add(s); return s; });
  const blessing = glowSprite(0xffe9b8, 4.6, 0), door = glowSprite(0xfff0cf, 2.0, 0); // 社の中の光と、正面の口の光
  g.add(dreamG, pit.group, soil.mesh, spark, blessing, door, priest.group, ...men.map((f) => f.group));

  /** 鍬の置き方: 肩に担ぐ → 両手で振る → 脇へ寝かせる（人の局所の座標）。 */
  function poseHoe(h, d) {
    // 担ぐ: 柄の手もとを胸の前に、柄は右の肩を越えて後ろへ
    v0.set(-0.15, 1.05, 0.27);
    q0.setFromEuler(e0.set(-2.42, 0.0, 0.0));
    // 振る: up = 1 で頭の後ろまで。打ったあと、手前へ引く
    const th = lerp(0.5, -2.35, d.up) + 0.1 * d.drag;
    v1.set(-0.02, lerp(0.78, 1.36, d.up) + 0.05 * d.drag, lerp(0.3, 0.14, d.up) - 0.16 * d.drag);
    q1.setFromEuler(e0.set(th, 0, 0));
    v0.lerp(v1, d.ready); q0.slerp(q1, d.ready);
    // 脇に寝かせる
    if (d.aside > 0) {
      v1.set(-0.62, 0.06, -0.5);
      q1.setFromEuler(e0.set(0.06, 0.12, 0.9));
      v0.lerp(v1, d.aside); q0.slerp(q1, d.aside);
    }
    h.position.copy(v0); h.quaternion.copy(q0);
  }
  const GR = (h) => ({ R: { ...h.userData.grips[0], slide: [-0.1, 0.3] }, L: { ...h.userData.grips[1], slide: [-0.45, 0.4] } });
  const laid = men.map(() => null); // 脇に置いた鍬の、世界の置き場（人が動いても、その場に残す）

  return {
    group: g,
    look: (name) => (name === 'hand' ? men[0].R.getWorldPosition(new THREE.Vector3()) : null),
    update(st, c) {
      c.put(dreamG, 0, 0, 0, 0, true);
      dreamG.visible = st.dream > 0.01;
      beam.material.opacity = 0.62 * st.dream * (0.88 + 0.12 * Math.sin(c.t * 2.1));
      halo.material.opacity = 0.14 * st.dream;
      if (st.dream > 0.01) c.lamp(0, -0.5, 1.5, 13 * st.dream, { color: 0xd6dcff, reach: 11 });
      else if (st.bless > 0.01) c.lamp(SHRINE[0] - 1.45, SHRINE[1] + 0.4, 1.35, 13 * st.bless * (0.92 + 0.08 * Math.sin(c.t * 2.2)), { color: 0xffd08a, reach: 7.5 }); // 覆屋の中の社を、内から照らす
      ghosts.forEach((j, i) => {
        const a = c.t * 0.5 + (i * 2 * Math.PI) / 3;
        j.position.set(Math.cos(a) * 0.52, 0.55 + 0.56 * i + 0.08 * Math.sin(c.t * 1.3 + i), Math.sin(a) * 0.52);
        j.rotation.y = -a;
        j.material.opacity = 0.96 * st.dream;
      });
      c.put(pit.group, 0, 0, 0, 200, true);
      pit.group.visible = st.hole > 0.01;
      pit.set(st.hole);
      c.put(soil.mesh, 0, 0, 0, 180, true);
      soil.mesh.rotation.y = 0;
      soil.set(c.t);
      c.put(spark, -0.2, -0.1, 0.12, 0, true);
      spark.material.opacity = st.clink;
      spark.scale.setScalar(0.5 + 1.8 * st.clink);

      const m = st.monk;
      place(priest, m.s, c);
      const pw = pray(m.pray);
      if (m.point > 0.01) pw.R = { p: [-0.12, 0.98, 0.5], axis: [0.2, 0.8, 0.5], hold: 'flat', n: [-1, 0.2, 0], w: m.point };
      if (m.awe > 0.01) { pw.R = { p: [-0.13, 1.2, 0.33], axis: [0.3, 0.6, -0.6], hold: 'flat', n: [0, 0.1, -1], w: m.awe }; pw.L = { p: [0.13, 1.2, 0.33], axis: [-0.3, 0.6, -0.6], hold: 'flat', n: [0, 0.1, -1], w: m.awe }; }
      act(priest, m.s, { hands: pw, bow: 1.3 * m.bow + 0.4 * m.peer, nod: 0.9 * m.peer + 0.5 * m.point + 0.5 * m.pray, stoop: 0.12 * m.peer });

      men.forEach((f, i) => {
        const d = st.dig[i], h = hoes[i], j = st.jars[i];
        place(f, d.s, c);
        // 鍬: 置いたら、その場に残す
        if (d.aside < 0.999) {
          if (h.parent !== f.group) f.group.add(h);
          poseHoe(h, d);
          laid[i] = null;
        } else {
          if (!laid[i]) { // 置いた所（最後に立っていた所の脇）
            const s = people[i](CLINK + 1.5), keep = f.group.position.clone(), ry = f.group.rotation.y;
            c.put(f.group, s.x, s.y, 0, s.yaw, true);
            f.group.add(h);
            poseHoe(h, { ...d, aside: 1 });
            f.group.updateMatrixWorld(true);
            laid[i] = h.matrixWorld.clone();
            f.group.position.copy(keep); f.group.rotation.y = ry;
          }
          if (h.parent !== g) g.add(h);
          laid[i].decompose(h.position, h.quaternion, h.scale);
        }
        // 甕
        const pot = jars[i], glow = glows[i];
        const a = Math.atan2(REACH[i][1], REACH[i][0]);
        pot.visible = j.seen > 0.01;
        if (j.carried) {
          // 穴の底から、胸の前へ。運んで、しゃがんで置く（人の局所の座標）
          if (pot.parent !== f.group) f.group.add(pot);
          const inPit = Math.hypot(REACH[i][0], REACH[i][1]) - 0.42;
          v0.set(0, -0.2, inPit); v1.set(0, 0.74, 0.33);
          pot.position.lerpVectors(v0, v1, j.up);
          pot.position.z += 0.05 * Math.sin(Math.PI * j.up);
          if (j.lower > 0) pot.position.lerp(v0.set(0, 0.0, SET), j.lower);
          pot.rotation.set(0, 0, 0); // 手で抱える所が、体の左右に来る向き
        } else {
          if (pot.parent !== g) g.add(pot);
          if (j.done) c.put(pot, JAR[i][0], JAR[i][1], 0, HEAD[i], true);
          else c.put(pot, Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.2 - 0.24 * (1 - j.seen), i * 57, true);
        }
        glow.visible = j.glow > 0.01;
        c.put(glow, JAR[i][0] + 0.12, JAR[i][1], 0.52, 0, true); // 甕の口の奥（社の側）から立つ光（甕の前をふさがない）
        glow.material.opacity = 0.5 * j.glow * (0.85 + 0.15 * Math.sin(c.t * 2.4 + i));
        // 姿勢
        const working = d.ready * (1 - d.aside);
        let hands = d.aside < 0.6 ? f.grab(h, GR(h), 1 - sm(d.aside / 0.6)) : pray(d.pray);
        if (d.grab > 0.01) hands = f.grab(pot, undefined, d.grab);
        const crouch = Math.max(d.down, d.put);
        act(f, d.s, {
          hands,
          stoop: working * lerp(0.52, -0.1, d.up) + 0.3 * d.peer + 0.28 * crouch,
          nod: working * lerp(0.35, -0.25, d.up) + 0.8 * d.peer + 0.5 * d.pray + 0.4 * crouch,
          feet: working > 0.02 && !d.s.moving ? [[-0.2 * working, 0], [0.24 * working, 0]] : undefined,
          drop: working > 0.02 ? working * (0.05 + 0.07 * (1 - d.up)) : 0,
          bow: 1.2 * d.bow,
          stance: crouch > 0.01 ? 'crouch' : undefined, depth: crouch,
        });
      });
      blessing.visible = door.visible = st.bless > 0.01;
      c.put(blessing, SHRINE[0] - 0.5, SHRINE[1] + 0.13, 1.7, 0, true); // 熊野神社の、覆屋の中
      c.put(door, SHRINE[0] - 1.95, SHRINE[1] + 0.52, 1.25, 0, true); // 正面の口
      blessing.material.opacity = 0.6 * st.bless;
      door.material.opacity = 0.5 * st.bless * (0.9 + 0.1 * Math.sin(c.t * 2.2));
    },
  };
}

export default {
  act: 'kumano',
  info: { dur: DUR, season: 'haru', stage: [-281.5, 327, 0], ref: { a: [-272.9, 330.4], yaw: 256.8 }, reach: 1.0, clear: [[-281.5, 327, 13]] },
  state, cam, hero, build,
};
