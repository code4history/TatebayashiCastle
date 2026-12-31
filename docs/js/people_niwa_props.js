// 庭・玄関・長屋・夜の狐の道具を、画面に出す（three.js）。形は buke_props.js・legend_beasts.js、動きは people_niwa*.js が決め、ここは置くだけ。
//
// 登録は people_props.js（MAKE・DRAW・AWAY）。書き方は people_bugei_props.js と同じ。
import * as Finish from './shiage_props.js';
import * as THREE from 'three';
import * as BUKE from './buke_props.js';
import { makeFox } from './legend_beasts.js';
import { hold, palm, tools } from './people_bugei_props.js';
import { out } from './people_koyomi.js';
import { LEAVES, PILE, leafAt } from './people_niwa_haki.js';
import { STANCE, SWING } from './people_niwa_kitsune.js';
import { MAKI, SLOTS } from './people_niwa_maki.js';
import { Parts, node } from './street_props.js';

const V = () => new THREE.Vector3();
const X = V(),
  Y = V(),
  Z = V(),
  M = new THREE.Matrix4(),
  bark = [0x6a4a30, 0x5c4028, 0x735338],
  pale = 0xc9a06a;

// ---- 形 ----
/** 縦に 2 つに割った薪の片方。木目が y、丸いほうが +x、割れた面が x = 0。原点は、割れた面のまん中。 */
function half(m, { p = [0, 0, 0], axis = [0, 1, 0], out: o = [1, 0, 0], tall = MAKI.half, r = MAKI.r, seed = 0, detail = true }) {
  const y = V().set(...axis).normalize(),
    x = V().set(...o).addScaledVector(y, -V().set(...o).dot(y)).normalize(),
    z = V().crossVectors(x, y),
    at = (i, j, k) => [0, 1, 2].map((n) => p[n] + x.getComponent(n) * i + y.getComponent(n) * j + z.getComponent(n) * k);
  Finish.timber(m, at, r, tall, seed, true);
}
function makeHanmaki({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  half(m, { detail, seed });
  m.add(group);
  return { group };
}
/** 台だけ（造形の makeMakiwari から、載っている薪を除く）。 */
function makeDai(o) {
  const group = node(), m = new Parts(o?.detail ?? true, o?.seed ?? 0);
  const h = MAKI.top/2;
  Finish.timber(m, (x,y,z) => [x,y+h,z], 0.194, h, o?.seed ?? 0, false, true);
  if (m.detail) for (const s of [-1,1])
    m.face(0x62422b,[s*0.12,MAKI.top+0.0004,0.07],[s*0.115,MAKI.top+0.0004,0.079],[s*0.03,MAKI.top+0.0004,-0.04]);
  m.add(group);
  // 割れる薪は別の節で動く。台だけのときも元の呼び出し口を保つ。
  return { group, target: V().set(0, MAKI.top + 2*MAKI.half, 0), set() {} };
}
/** 割った薪を放り集めた山。いちばん上の 4 つ（SLOTS）は入れない。 */
function makeWarimaki({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < 15; i++) {
    const low = i < 10,
      a = i * 2.4 + seed,
      r = low ? 0.12 + 0.036 * i : 0.05 + 0.05 * (i - 10),
      t = i * 1.7 + 0.6 * seed;
    half(m, { detail, seed: i, p: [r * Math.cos(a) * 1.05, low ? 0.055 + 0.02 * (i % 3) : 0.14, r * Math.sin(a) * 0.95], axis: [Math.sin(t), low ? 0.05 * ((i % 3) - 1) : 0.12, Math.cos(t)], out: [0.3 * ((i % 3) - 1), i % 2 ? 1 : -1, 0.2] });
  }
  m.add(group);
  return { group };
}
/** これから割る丸太の山（短く切りそろえた物）。 */
function makeMaruta({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    put = (x, y, z, turn) => {
      const s = Math.sin(turn),
        c = Math.cos(turn);
      const at = (u,v,w) => [x+u*c+v*s,y+w,z-u*s+v*c];
      Finish.timber(m, at, MAKI.r, MAKI.half, seed + Math.abs(Math.round(20*(x+y))));
    };
  for (let i = 0; i < 4; i++) put(-0.3 + 0.162 * i, 0.078, 0.02 * (i % 2), 0.05 * (i - 1));
  for (let i = 0; i < 3; i++) put(-0.21 + 0.16 * i, 0.212, 0.015 * ((i + 1) % 2), 0.04 * (1 - i));
  put(-0.38, 0.078, 0.42, 1.35);
  put(-0.1, 0.078, 0.47, 1.75);
  m.add(group);
  return { group };
}
/** たたんだ雑巾。 */
function makeZokin({ detail = true } = {}) {
  const group = node(), m = new Parts(detail, 3);
  Finish.rag(m);
  m.add(group);
  return { group };
}
/** 庭に散った落ち葉。1 枚ずつ動かす（1 回で描く）。 */
function makeKonoha({ detail = true, seed = 0 } = {}) {
  const group = node(),
    geo = new THREE.BufferGeometry(),
    l = 0.045,
    w = 0.026;
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-l, 0, 0, 0, 0.006, -w, l, 0.004, 0, 0, 0.006, w, 0, 0, 0], 3));
  geo.setIndex(detail ? [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0] : [0, 3, 1, 1, 3, 2]);
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), LEAVES),
    tint = new THREE.Color(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  for (let i = 0; i < LEAVES; i++) mesh.setColorAt(i, tint.setHex([0x9c4a22, 0xb7792c, 0x7f4a26, 0xc08a3a, 0x8f3a24, 0x6d4a2c][(i * 5 + seed) % 6]));
  mesh.frustumCulled = false;
  group.add(mesh);
  return {
    group,
    set({ u }) {
      let n = 0;
      for (let i = 0; i < LEAVES; i++) {
        const f = leafAt(i, u, seed);
        if (!f) mesh.setMatrixAt(i, M.makeScale(0, 0, 0));
        else {
          mesh.setMatrixAt(i, M.compose(X.set(...f.p), q.setFromEuler(e.set(f.tilt, f.turn, 0.4 * f.tilt)), Y.setScalar(0.8 + 0.5 * ((i * 0.37) % 1))));
          n++;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      return n;
    },
  };
}
/** 白狐の毛を、野の狐の毛並みに塗り直す: 背と脇は狐色、腹・胸・頬・尾の先は白っぽく、足先と耳の先は黒っぽい。 */
const FUR = { back: [0.365, 0.146, 0.043], pale: [0.74, 0.64, 0.48], dark: [0.022, 0.015, 0.012] };
function brown(mesh, tone) {
  const { color, position: p, normal } = mesh.geometry.attributes,
    c = new Float32Array(color.count * 3);
  for (let i = 0; i < color.count; i++) {
    const v = [color.getX(i), color.getY(i), color.getZ(i)];
    if (v[0] > 0.35 && v[1] / v[0] > 0.9) {
      const shade = Math.min(1.15, v[0] / 0.81),
        q = tone(p.getX(i), p.getY(i), p.getZ(i), normal.getY(i));
      for (let n = 0; n < 3; n++) v[n] = q[n] * shade;
    }
    c.set(v, 3 * i);
  }
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  mesh.material.emissive.setHex(0x3a2412);
  mesh.material.emissiveIntensity = 0.3;
}
const melt = (a, b, k) => a.map((v, n) => v + (b[n] - v) * Math.min(1, Math.max(0, k)));
/**
 * 庭を歩く狐。形は伝説の景の makeFox（legend_beasts.js）で、脚の運びと、首から先を下げる・回す変形を、ここで足す。
 * set({ beat: 脚の巡り, trot, go: 歩いている割合, down: 頭を下げる割合（1 で鼻が地面）, turn: 頭の向き（左が正）, ears: 耳を立てる, sit, tilt: 首をかしげる（左へ倒すのが正）, maki: 座って、尾を体に巻く })
 */
/** 座った狐の、尾を左の脇から前足の前まで巻いた形。尾の座標の点 → 巻いたときの点（尾の座標）。 */
const WRAPPED = (() => {
  // 狐の座標での、尾のまん中の線
  const line = [[0, 0.15, -0.33], [0.05, 0.085, -0.4], [0.15, 0.062, -0.37], [0.225, 0.056, -0.23], [0.245, 0.052, -0.06], [0.2, 0.046, 0.09], [0.115, 0.04, 0.165]],
    rise = [[0, 0], [0.159, -0.011], [0.254, 0.009], [0.342, 0.055], [0.419, 0.121], [0.465, 0.21], [0.509, 0.276], [0.591, 0.319]], // もとの尾の、まん中の高さ
    pick = (l, u) => {
      const k = Math.min(l.length - 1.0001, Math.max(0, u) * (l.length - 1)), i = Math.floor(k);
      return l[i].map((v, n) => v + (l[i + 1][n] - v) * (k - i));
    },
    a = -0.68, c = Math.cos(a), d = Math.sin(a); // 座ったときの、尾の付け根の回し（set の tail.rotation.x）
  return ([x, y, z]) => {
    const s = Math.min(1, Math.max(0, -z / 0.591)), i = Math.max(0, rise.findIndex(([w]) => w >= -z) - 1), [z0, y0] = rise[i], [z1, y1] = rise[i + 1], mid = -z >= 0.591 ? 0.319 : y0 + ((y1 - y0) * (-z - z0)) / (z1 - z0),
      p = pick(line, s), q = pick(line, Math.min(1, s + 0.04)), o = pick(line, Math.max(0, s - 0.04)), t = [q[0] - o[0], q[2] - o[2]], l = Math.hypot(...t) || 1, n = [t[1] / l, -t[0] / l],
      thin = 0.62 * (0.35 + 0.65 * Math.min(1, s * 3)), e = [p[0] + n[0] * x * thin, Math.max(0.012, p[1] + (y - mid) * thin * 0.7), p[2] + n[1] * x * thin],
      v = [e[0], e[1] - 0.154, e[2] + 0.337];
    // 狐の座標 → 座ったときの尾の座標
    return [v[0] / 0.74, (v[1] * c + v[2] * d) / 0.74, (v[2] * c - v[1] * d) / 1.02];
  };
})();
function makeKitsune() {
  const { group } = makeFox(),
    [body, ...rest] = group.children,
    legs = rest.slice(0, 4), // 左前・右前・左後ろ・右後ろ
    tail = rest[4],
    { ears, jaw } = group.userData,
    mesh = body.geometry ? body : body.children[0],
    NECK = [0, 0.335, 0.19],
    DOWN = 1.12,
    TURN = 0.85,
    spin = ([x, y, z], a, b) => {
      // 首の付け根のまわりに、うつむく（a）・横を向く（b）
      const Y0 = y - NECK[1],
        Z0 = z - NECK[2],
        y1 = Y0 * Math.cos(a) - Z0 * Math.sin(a),
        z1 = Y0 * Math.sin(a) + Z0 * Math.cos(a);
      return [x * Math.cos(b) + z1 * Math.sin(b), NECK[1] + y1, NECK[2] + z1 * Math.cos(b) - x * Math.sin(b)];
    },
    rest0 = mesh.geometry.attributes.position,
    soft = (z) => {
      const k = Math.min(1, Math.max(0, (z - 0.17) / 0.13));
      return k * k * (3 - 2 * k);
    },
    TILT = 0.42,
    /** 首をかしげる: 頭のまん中を通る、前後の軸のまわり。 */
    lean = ([x, y, z], a) => [x * Math.cos(a) - (y - 0.43) * Math.sin(a), 0.43 + x * Math.sin(a) + (y - 0.43) * Math.cos(a), z],
    morph = (a, b, c = 0) => {
      const v = new Float32Array(rest0.array.length);
      for (let i = 0; i < rest0.count; i++) {
        const p = [rest0.getX(i), rest0.getY(i), rest0.getZ(i)],
          k = p[1] < 0.2 ? 0 : soft(p[2]),
          q = c ? lean(p, c * k) : spin(p, a * k, b * k);
        for (let n = 0; n < 3; n++) v[3 * i + n] = q[n];
      }
      return new THREE.Float32BufferAttribute(v, 3);
    };
  brown(mesh, (x, y, z, ny) => melt(FUR.back, FUR.pale, Math.max((-0.15 - ny) / 0.45, z > 0.3 ? (0.452 - y) / 0.03 : z > 0.16 ? (0.31 - y) / 0.05 : 0)));
  for (const L of legs) L.traverse((o) => o.isMesh && brown(o, (x, y) => melt(FUR.back, FUR.dark, (-0.07 - y) / 0.06)));
  tail.traverse((o) => o.isMesh && brown(o, (x, y, z) => melt(FUR.back, FUR.pale, o.parent === tail ? (-0.4 - z) / 0.07 : 1)));
  for (const e of ears) e.traverse((o) => o.isMesh && brown(o, (x, y) => melt(FUR.back, FUR.dark, (y - 0.55) / 0.04)));
  jaw.traverse((o) => o.isMesh && brown(o, () => FUR.pale));
  tail.scale.set(0.74, 0.74, 1.02);
  mesh.geometry.morphAttributes.position = [morph(DOWN, 0), morph(0, TURN), morph(0, -TURN), morph(0, 0, TILT), morph(0, 0, -TILT)];
  mesh.updateMorphTargets();
  const tails = [];
  tail.updateMatrixWorld(true);
  tail.traverse((o) => {
    if (!o.isMesh) return;
    const to = new THREE.Matrix4().copy(tail.matrixWorld).invert().multiply(o.matrixWorld), back = to.clone().invert(), p = o.geometry.attributes.position, v = new Float32Array(p.array.length);
    for (let i = 0; i < p.count; i++) X.fromBufferAttribute(p, i).applyMatrix4(to), X.fromArray(WRAPPED(X.toArray())).applyMatrix4(back).toArray(v, 3 * i);
    o.geometry = o.geometry.clone();
    const bent = new THREE.BufferGeometry();
    bent.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    bent.setIndex(o.geometry.index);
    bent.computeVertexNormals();
    o.geometry.morphAttributes = { position: [bent.attributes.position], normal: [bent.attributes.normal] };
    o.updateMorphTargets();
    tails.push(o);
  });
  const parts = [...ears.map((o) => ({ o, ear: 1 })), { o: jaw.parent ?? jaw, ear: 0 }].map((q) => ({ ...q, p: q.o.position.toArray(), y: q.o.rotation.y }));
  return {
    group,
    set({ beat, trot, go, down, turn, ears: up, sit, v = 0, tilt = 0, maki = 0 }) {
      const swing = SWING[trot] * go,
        // 歩きは 4 拍（左後ろ → 左前 → 右後ろ → 右前）、小走りは斜めの 2 本ずつ
        phase = trot ? [0, 0.5, 0.5, 0] : [0.25, 0.75, 0, 0.5];
      legs.forEach((L, i) => {
        const f = (((beat + phase[i]) % 1) + 1) % 1,
          front = i < 2,
          stance = STANCE[trot],
          on = f < stance,
          k = on ? f / stance : (f - stance) / (1 - stance),
          a = on ? -1 + 2 * k : 1 - 2 * (k * k * (3 - 2 * k)), // 着いている間は、同じ速さで後ろへ
          lift = on ? 0 : Math.sin(Math.PI * k);
        L.rotation.x = a * swing + sit * (front ? 0 : -0.9) - 0.25 * lift * go;
        L.position.y = 0.27 + (front ? 0 : -0.086 * sit) + 0.016 * lift * go;
        L.position.z = (front ? 0.17 : -0.17) - sit * (front ? 0.105 : 0.053);
        L.children[1].rotation.x = (front ? 0 : 0.9 * sit) + 0.9 * lift * go;
      });
      const bob = 0.008 * go * Math.sin(4 * Math.PI * beat);
      mesh.morphTargetInfluences[0] = down;
      mesh.morphTargetInfluences[1] = Math.max(0, turn / TURN);
      mesh.morphTargetInfluences[2] = Math.max(0, -turn / TURN);
      mesh.morphTargetInfluences[3] = Math.max(0, tilt / TILT);
      mesh.morphTargetInfluences[4] = Math.max(0, -tilt / TILT);
      for (const o of tails) o.morphTargetInfluences[0] = maki;
      body.rotation.x = 0.07 * Math.max(0, down - 0.4) - 0.35 * sit + 0.012 * go * Math.sin(4 * Math.PI * beat + 1);
      body.position.y = bob - 0.08 * sit;
      // 耳とあごは、首から先と一緒に動かす（形の変え方と同じ、まっすぐな混ぜ方）
      for (const { o, ear, p, y } of parts) {
        const a = spin(p, DOWN, 0),
          b = spin(p, 0, turn < 0 ? -TURN : TURN),
          w = Math.abs(turn) / TURN;
        const e = lean(p, tilt);
        o.position.set(...p.map((c, n) => c + (a[n] - c) * down + (b[n] - c) * w + (e[n] - c)));
        o.rotation.set(DOWN * down + (ear ? -0.16 * up + 0.1 * (1 - up) : 0), y + turn, tilt);
      }
      tail.position.set(0, 0.33 - 0.176 * sit + bob, -0.245 - 0.092 * sit);
      tail.rotation.x = -0.66 + 0.16 * trot * go + 0.12 * up * (1 - sit) - 0.02 * sit; // 低く垂らし、小走りでは後ろへ流す
      tail.rotation.y = (0.16 * go * Math.sin(2 * Math.PI * beat) + 0.1 * (1 - go) * Math.sin(beat * 3 + v)) * (1 - maki);
    },
  };
}
export const MAKE = {
  kitsune: makeKitsune,
  konoha: makeKonoha,
  zokin: makeZokin,
  ochiba: BUKE.makeOchiba,
  ono: BUKE.makeOno,
  makidai: makeDai,
  hanmaki: makeHanmaki,
  warimaki: makeWarimaki,
  maruta: makeMaruta,
};

// ---- 置き方 ----
/** 組の局所の置き方 { p, axis, out } → 世界。 */
function lay(v, g, base, q) {
  const a = (g.turn * Math.PI) / 180,
    dir = (o, [x, y, z]) => o.set(-Math.cos(a) * x + Math.sin(a) * z, y, -(Math.sin(a) * x + Math.cos(a) * z)),
    [e, n] = out(g, q.p[0], q.p[2]);
  v.group.position.set(e, base + q.p[1], -n);
  dir(Y, q.axis).normalize();
  dir(X, q.out).addScaledVector(Y, -X.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return v;
}
/** 薪割りの、置いたままの物: 台・割った薪の山・丸太の山。 */
function dai(props, c) {
  const g = c.path.game,
    id = 'g' + g.id,
    turn = (g.turn * Math.PI) / 180,
    set = (kind, [x, z], a = 0) => {
      const [e, n] = out(g, x, z);
      return props.put(props.use(kind, id, c.near, { seed: g.id % 3 }), e, n, c.ground(e, n) ?? c.z, turn + a);
    };
  set('makidai', MAKI.block, 0.7 * (g.id % 5));
  set('warimaki', MAKI.heap);
  set('maruta', MAKI.raw);
}
function maki(props, c) {
  const { takigi: w } = c.motion,
    g = c.path.game,
    base = c.ground(...out(g, ...MAKI.block)) ?? c.z;
  dai(props, c);
  tools(props, c);
  w.pieces.forEach((q, i) => {
    if (q) lay(props.use('hanmaki', `${g.id}/${i}`, c.near, { seed: g.id % 3 }), g, base, q);
  });
  // 山のいちばん上の 4 つ
  SLOTS.forEach(([x, y, z, a], i) => {
    if (w.bare.includes(i)) return;
    lay(props.use('hanmaki', `${g.id}/s${i}`, c.near, { seed: (g.id + i) % 3 }), g, base, { p: [MAKI.heap[0] + x, y, MAKI.heap[1] + z], axis: [Math.sin(a), 0.08, Math.cos(a)], out: [0, -1, 0] });
  });
}
/** 竹ぼうき（motion.broom = { p, d }。軸 d は穂先から柄の上へ）。平たい穂の面を、払う向き（左右）へ向ける。 */
export function houki(props, c, id) {
  const { broom: q, arms } = c.motion;
  if (!q) return;
  const d = [1 - q.d[0] * q.d[0], -q.d[0] * q.d[1], -q.d[0] * q.d[2]];
  hold(props, c, props.use('houki', id, c.near, { seed: c.i % 3 }), { p: q.p, d, y: q.d });
  if (!props.audit) return;
  for (const s of [-1, 1]) {
    if ((arms?.[s]?.k ?? 1) < 0.98) continue;
    const h = palm(props, c, s);
    if (!h) continue;
    const v = h.map((x, n) => x - q.p[n]),
      along = v.reduce((a, x, n) => a + x * q.d[n], 0);
    props.audit.push([`竹ぼうきと${s < 0 ? '右' : '左'}手`, Math.hypot(...v.map((x, n) => x - along * q.d[n]))]);
  }
}
/** 竹ぼうきと、秋・冬の落ち葉の山・散った葉。 */
function haki(props, c) {
  const g = c.path.game,
    id = 'g' + g.id,
    season = props.env?.season;
  houki(props, c, id);
  if (season !== 'aki' && season !== 'fuyu') return;
  const turn = (g.turn * Math.PI) / 180,
    base = c.ground(...g.c) ?? c.z,
    [e, n] = out(g, ...PILE);
  const v = props.put(props.use('ochiba', id, c.near, { seed: g.id % 3 }), e, n, c.ground(e, n) ?? base, turn + 0.4 * (g.id % 4));
  v.group.scale.setScalar(0.84);
  props.put(props.use('konoha', id, c.near, { seed: g.id % 5 }), ...g.c, base + 0.004, turn).set({ u: c.motion.haki.u });
}
/** 狐。 */
function kitsune(props, c) {
  const { kitsune: k } = c.motion;
  if (k) props.put(props.use('kitsune', 'g' + c.path.game.id, c.near), c.x, c.y, c.ground(c.x, c.y) ?? c.z, c.yaw).set(k);
}
/** 玄関の供の挟箱（棒の、肩に当たる所が原点）と、下女の雑巾。 */
function genkan(props, c) {
  const { hasamibako: h, arms, fuku } = c.motion;
  if (h) {
    const d = [0, Math.sin(h.tilt), Math.cos(h.tilt)];
    hold(props, c, props.use('hasamibako', c.i, c.near, { seed: c.i % 3 }), { p: h.p, d });
    if (props.audit && arms[-1].k > 0.98 && !c.motion.stance) {
      const v = palm(props, c, -1).map((x, n) => x - h.p[n]),
        along = v.reduce((a, x, n) => a + x * d[n], 0);
      props.audit.push(['挟箱の棒と右手', Math.hypot(...v.map((x, n) => x - along * d[n]))]);
    }
  }
  if (fuku != null) hold(props, c, props.use('zokin', c.i, c.near), { p: [arms[-1].to[0], 0.012, arms[-1].to[2] + 0.02], d: [0, 0, 1] });
}
export const DRAW = { maki, haki, kitsune, genkan };
/** 人が場を離れている間（夕立・夜）も、その場に残る物。 */
export const AWAY = { maki: dai };
