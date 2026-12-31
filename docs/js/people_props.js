// 町の人の持ち物と乗り物を、画面に出す（three.js）。形は street_props.js、動きは people_rigs.js・people_motion.js が決め、ここは置くだけ。
// 近い物だけを作り、作った物は使い回す。毎こま形を作り直さない（糸・綱だけは点を動かす）。
import * as Finish from './shiage_props.js';
import * as THREE from 'three';
import { BUILDS } from './figure.js';
import { posed } from './gait.js';
import { KAGO, gripCart } from './people_rigs.js';
import { FLY, wetSpots } from './people_town.js';
import { lampOf } from './people_acts.js';
import { flicking, hane, nearHit, passing, FLICK } from './people_games.js';
import {
  makeChochin, makeDaihachi, makeDohyo, makeEndai, makeHagoita, makeHane, makeHishaku, makeHyoshigi, makeIto, makeItomaki, makeKago, makeKanabo, makeKisago,
  Parts, makeMamagoto, makeMizudeppo, makeMushiro, makeTako, makeTama, makeTeoke, makeToyLadder, makeToyMatoi, makeToyTobi, makeUchimizu, makeWetGround, node,
} from './street_props.js';
import { makeKagoAmaoi, makeKasa, makeMiseAmaoi, makeNiAmaoi } from './street_props_rain.js';
import { makeKureichi, makeMochitsuki, makeShime, makeSusudake } from './street_props_season.js';
import {
  makeHasamibako, makeNetsuki, makeTakeboki, makeTakenango, makeToshidama, makeYari, makeYukidama, makeYukidaruma, makeYukikaki, makeYukiyama,
} from './street_props_winter.js';
import { HEAP } from './people_snow.js';
import { doughAt, out } from './people_koyomi.js';
import * as KURASHI from './people_kurashi_props.js';
import * as BUGEI from './people_bugei_props.js';
import * as NIWA from './people_niwa_props.js';
import * as YUKARI from './people_yukari_props.js';
import * as SHIGOTO from './people_shiro_shigoto_props.js';
import * as SHIRO_GOTEN from './people_shiro_goten_props.js';
import { rainLift } from './figure_rain.js';
import { matome } from './matome.js';
import { windAt } from './wind.js';
import { saddleUp } from './people_uma.js';

const UP = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  E = new THREE.Euler();

/** 現地の [東, 北] と高さ → three の座標。 */
const world = (v, x, y, z) => v.set(x, z, -y);
/** 向き yaw（北から時計回り）の物の回し方。局所の前 +z が、その向きになる。 */
const facing = (q, yaw) => q.setFromAxisAngle(UP, Math.PI - yaw);

// 担ぎ手の肩（棒の載る所）。形の座標で、体のまん中から左へ 0.15 m・高さ 1.30 m。
const SHOULDER = [{ part: 'body', side: 0, at: [KAGO.shoulder, KAGO.height, 0] }];

// 握りの点（形の座標。m）。同じ姿では、同じ配列を返す。
const gripsOf = new WeakMap();
export function grips(spec) {
  let g = gripsOf.get(spec);
  if (!g) {
    g = [-1, 1]
      .filter((side) => spec.hands?.[side])
      .map((side) => ({ part: spec.hands[side].part || 'body', side, at: (spec.grips?.[side] || spec.hands[side].hand).map((v, n) => (v + (n === 1 && spec.rain ? rainLift(spec) : 0)) * spec.h + (n === 1 && spec.horse === 'ride' ? saddleUp(spec.h) : 0)) }));
    gripsOf.set(spec, g);
  }
  return g;
}
/** 人の局所の点（posed の返り値の k 番め）→ three の世界の座標。at は { x, y, z（足もとの高さ）, yaw, scale }。 */
export function toWorld(v, p, k, at) {
  const c = Math.cos(at.yaw),
    s = Math.sin(at.yaw),
    f = at.scale ?? 1;
  const lx = p[3 * k] * f,
    ly = p[3 * k + 1] * f,
    lz = p[3 * k + 2] * f;
  return v.set(at.x - c * lx + s * lz, at.z + ly, -(at.y + s * lx + c * lz));
}

/** 駕籠の客の右の手が、力綱の輪を握る所（客の局所。座って前かがみになったあとの座標）。 */
export const RING = [-KAGO.sit[0], KAGO.rope[0] - KAGO.seat + KAGO.sink, KAGO.rope[1] - KAGO.sit[1]];

export class Rigs {
  constructor(group) {
    this.audit = null; // 点検（tools/people_check.mjs --hands）のとき、手と道具のすき間 [名前, m] をためる配列
    this.group = new THREE.Group();
    group.add(this.group);
    this.made = new Map(); // 組の番号・荷・遠近 → 作った物
    this.loads = new Map(); // 組の番号 → いま見えている荷（見えていない間にだけ、替える）
    this.wraps = new Map(); // 組の番号 → 雨覆いを掛けているか（同じく、見えていない間にだけ替える）
    this.rain = false; // 雨覆いを掛けておく間か（people_rain.js の covered）
    this.free = false; // 時刻が飛んだこま: 見えていても替えてよい
  }

  /** 雨覆い。駕籠の籠（揺れる組）か、大八車の荷台に重ねる。 */
  wrap(n, v, rig, near, load, seen) {
    if (this.wraps.get(n) !== this.rain && (this.free || !seen || !this.wraps.has(n))) this.wraps.set(n, this.rain);
    const on = this.wraps.get(n) ?? false;
    if (on && !v.wrap) {
      const opt = { seed: rig.seed, detail: near },
        kago = rig.kind === 'kago';
      v.wrap = kago ? makeKagoAmaoi(opt) : makeNiAmaoi({ ...opt, load });
      if (!kago) v.wrap.group.position.y = v.wrap.bedOffsetY;
      (kago ? v.cage : v.group.children[0]).add(v.wrap.group);
    }
    if (v.wrap) v.wrap.group.visible = on;
  }

  /** その組の乗り物の形。遠くでは、粗い形。 */
  body(n, rig, near, load) {
    const key = [n, near, load].join('/');
    let v = this.made.get(key);
    if (!v) {
      const opt = { seed: rig.seed, detail: near };
      v = rig.kind === 'kago' ? makeKago(opt) : makeDaihachi({ ...opt, load });
      this.group.add(v.group);
      this.made.set(key, v);
    }
    return v;
  }

  /** このこまに出す組だけを残す。shown は、組の番号の Set。 */
  begin(shown) {
    for (const v of this.made.values()) v.group.visible = false;
    this.shown = shown;
  }

  /** 大八車: 人の姿勢を決める前に、地面に合わせて置き、手の行き先を決める。ground(x, y) は地面の高さ。 */
  placeCart(n, rig, state, near, ground, seen) {
    const { x, y, yaw } = state;
    const z = ground(x, y);
    if (z == null) return false;
    // 左右の車輪の下の高さで、車体を傾ける
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const zl = ground(x - 0.49 * c, y + 0.49 * s) ?? z,
      zr = ground(x + 0.49 * c, y - 0.49 * s) ?? z;
    const mid = (zl + zr) / 2;
    const feet = state.crew.map((m) => ground(m.x, m.y) ?? mid);
    const tilt = gripCart(state, mid, feet);
    // 荷の積み下ろしは、見えていない間に替わる（目の前で荷が消えない）
    const have = this.loads.get(n);
    if (have === undefined || !seen) this.loads.set(n, state.load);
    const v = this.body(n, rig, near, this.loads.get(n));
    v.group.visible = true;
    v.group.position.set(x, mid, -y);
    facing(Q, yaw);
    v.group.quaternion.copy(Q).multiply(Q2.setFromAxisAngle(A.set(0, 0, 1), Math.atan2(zl - zr, 0.98)));
    v.set({ travel: state.roll, tilt });
    this.wrap(n, v, rig, near, this.loads.get(n), seen);
    state.at = { z: mid, tilt, feet };
    return true;
  }

  /** 駕籠: 担ぎ手の姿勢が決まったあとに、前後の肩に棒を載せて置く。crew は [{ spec, motion, id, build, z }]（前・後ろ）。 */
  placeKago(n, rig, state, near, crew, ground) {
    const v = this.body(n, rig, near, 'none');
    const low = KAGO.drop * (1 - state.lift);
    const ends = crew.map((c, k) => {
      const m = state.crew[k],
        p = k ? B : A;
      const z = c.z;
      if (state.out > 0) {
        // 下ろして、棒の下から出ている間。棒は、下ろした所に残る
        const s = k ? -KAGO.reach : KAGO.reach;
        const x = state.x + Math.sin(state.yaw) * s,
          y = state.y + Math.cos(state.yaw) * s;
        return world(p, x, y, (ground(x, y) ?? z) + KAGO.height - low);
      }
      const at = posed(SHOULDER, c.spec, c.build, m, c.id, 1);
      const cs = Math.cos(m.yaw),
        sn = Math.sin(m.yaw);
      return world(p, m.x - cs * at[0] + sn * at[2], m.y + sn * at[0] + cs * at[2], z + at[1]);
    });
    Z.subVectors(ends[0], ends[1]).normalize();
    X.crossVectors(UP, Z).normalize();
    Y.crossVectors(Z, X);
    const g = v.group;
    g.visible = true;
    g.position.addVectors(ends[0], ends[1]).multiplyScalar(0.5).addScaledVector(Y, low - KAGO.height);
    g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    v.set({ sway: state.sway, pitch: state.pitch, lift: state.lift });
    this.wrap(n, v, rig, near, 'none', state.seen);
    state.body = { group: g, cage: v.cage, low, sway: state.sway * state.lift, pitch: state.pitch * state.lift };
    if (this.audit && state.out === 0)
      crew.forEach((c, k) => {
        // 左の手から、棒の軸まで
        const m = state.crew[k],
          left = grips(c.spec).findIndex((q) => q.side === 1);
        toWorld(A, posed(grips(c.spec), c.spec, c.build, m, c.id, 1), left, { x: m.x, y: m.y, z: c.z, yaw: m.yaw });
        g.updateMatrixWorld();
        g.worldToLocal(A);
        this.audit.push(['駕籠の棒と左手', Math.hypot(A.x, A.y - (KAGO.height - low))]);
      });
  }

  /** 点検用: 大八車の横木・押し棒と、手のすき間。人の姿勢が決まったあとに呼ぶ。 */
  gapsCart(n, rig, state, crew) {
    const v = this.body(n, rig, state.fine, this.loads.get(n));
    v.group.updateMatrixWorld(true);
    const bed = v.group.children[0];
    crew.forEach((c, k) => {
      const m = state.crew[k];
      if (!(m.hold > 0.999)) return;
      const g = grips(c.spec),
        p = posed(g, c.spec, c.build, m, c.id, 1);
      g.forEach((q, j) => {
        toWorld(A, p, j, { x: m.x, y: m.y, z: c.z, yaw: m.yaw });
        bed.worldToLocal(A);
        const [h, z] = k ? [1.026, -0.91] : [0.975, 1.925];
        this.audit.push([k ? '押し棒と手' : '梶棒と手', Math.hypot(Math.max(0, Math.abs(A.x) - (k ? 0.6 : 0.407)), A.y - (h - 0.63), A.z - z)]);
      });
    });
  }

  /** 駕籠の客。乗っている間は、揺れる籠の座面に付いて動く。降りる途中は、地面へ下りる。 */
  placeRider(state, m, mesh, z, c) {
    const { group, cage, low, sway, pitch } = state.body;
    // 籠は、棒の高さを軸に揺れる
    Q2.setFromEuler(E.set(pitch, 0, sway));
    A.set((m.exit?.[0] ?? 0) + KAGO.sit[0] * m.aboard, KAGO.seat - KAGO.sink - KAGO.height, (m.exit?.[1] ?? 0) + KAGO.sit[1] * m.aboard);
    A.applyQuaternion(Q2);
    A.y += KAGO.height - low;
    A.applyQuaternion(group.quaternion).add(group.position);
    world(B, m.x, m.y, z);
    mesh.position.lerpVectors(B, A, smooth(m.aboard));
    // 向き: 籠の傾き × 客の向き
    facing(Q, state.yaw).invert();
    Q2.premultiply(group.quaternion).multiply(Q);
    Q.identity().slerp(Q2, m.aboard);
    mesh.quaternion.copy(Q).multiply(facing(Q2, m.yaw));
    if (this.audit && m.rope === 1) {
      // 右の手から、力綱の輪のまん中まで
      const g = grips(c.spec),
        p = posed(g, c.spec, c.build, m, c.id, 1),
        k = 3 * g.findIndex((q) => q.side === -1);
      group.updateMatrixWorld(true);
      mesh.updateMatrixWorld();
      cage.worldToLocal(mesh.localToWorld(A.set(p[k], p[k + 1], p[k + 2])));
      this.audit.push(['力綱と客の右手', A.distanceTo(B.set(0, ...KAGO.rope))]);
    }
  }
}
const smooth = (x) => x * x * (3 - 2 * x);

/** 人の番号から、体の横幅の比（figure.js の形と同じ）。 */
export const buildOf = (i) => BUILDS[i % 6];

// ---- 手に持つ物・置いてある物 ----
// 水たまりのしぶき: 足もとから外へ、しずくの粒が輪になって上がって落ちる。set(k, w) は、上がり始めてからの割合と、濃さ
function makeShibuki({ detail = true, white = false } = {}) {
  const group = node(),
    n = detail ? 16 : 8,
    mat = new THREE.MeshBasicMaterial({ color: white ? 0xfafcff : 0xd6e2ea, transparent: true, opacity: 0.6, depthWrite: false }), // white は、砕けた雪
    mesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(white ? 0.03 : 0.02), mat, n);
  mesh.frustumCulled = false;
  group.add(mesh);
  const set = (k, w = 1) => {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * (i + 0.37 * (i % 3))) / n,
        far = (0.12 + (0.3 + 0.16 * ((i * 7) % 5) * 0.25) * k) * 1.1,
        up = (0.24 + 0.05 * ((i * 3) % 4)) * 4 * k * (1 - k);
      M.makeScale(1, 1.6, 1).setPosition(Math.cos(a) * far, up + 0.01, Math.sin(a) * far);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mat.opacity = 0.65 * w * (1 - k * k);
  };
  return { group, set };
}
// 湯気: 白いにじみが、立ちのぼりながら広がって消える。set(t, k, 東への流れ)
let puff = null;
function makeYuge({ count = 7 } = {}) {
  const group = node();
  puff ||= glowTexture([255, 255, 255], [255, 255, 255]);
  const list = Array.from({ length: count }, () => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xf2f3f4, transparent: true, depthWrite: false, opacity: 0 }));
    group.add(m);
    return m;
  });
  const set = (t, k, drift = 0.2) => {
    list.forEach((m, i) => {
      const u = (((t / 2.7 + i / count) % 1) + 1) % 1;
      m.position.set(drift * u * u * 1.5 + 0.07 * Math.sin(5 * i + t), 0.08 + 0.95 * u, 0.09 * Math.sin(3 * i + 0.7 * t));
      m.scale.setScalar(0.2 + 0.62 * u);
      m.material.opacity = 0.42 * k * Math.min(1, u / 0.12) * (1 - u) ** 1.4;
      m.visible = m.material.opacity > 0.01;
    });
  };
  return { group, set };
}
// 餅のかたまり（手で運ぶ分）
function makeKatamari({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 1);
  m.oval(0xf2ecdc, 0, 0, 0, 0.125, 0.07, 0.11, detail ? 10 : 6);
  m.add(group);
  return { group };
}
// 餅を並べた盆。原点は盆の底のまん中
function makeBon({ detail = true, full = true } = {}) {
  const group = node(),
    m = new Parts(detail, 2);
  m.box(0x8d5a35, 0, 0.012, 0, 0.4, 0.022, 0.27);
  for (const s of [-1, 1]) {
    m.box(0x7a4a2a, s * 0.193, 0.03, 0, 0.014, 0.03, 0.27);
    m.box(0x7a4a2a, 0, 0.03, s * 0.128, 0.4, 0.03, 0.014);
  }
  if (full) for (let i = 0; i < 6; i++) m.oval(0xf2ecdc, 0.115 * ((i % 3) - 1), 0.045, i < 3 ? -0.055 : 0.055, 0.047, 0.025, 0.045, detail ? 7 : 5);
  m.add(group);
  return { group };
}
// 買物の包み（右の手に提げる。原点は結び目）
function makeTsutsumi({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    color = [0x4b5a78, 0x6a4a5a, 0x4f6048][seed % 3];
  m.oval(color, 0, -0.155, 0, 0.125, 0.1, 0.105, detail ? 9 : 6);
  for (const s of [-1, 1]) m.rod(color, [0, 0, 0], [s * 0.05, -0.085, 0], 0.012, 0.03, 5);
  m.add(group);
  return { group };
}
// ---- 立ち止まっている人の持ち物（動きは people_still.js）。どれも、形の係の物が無いので、ここで小さく作った仮の形 ----
// 木戸守の六尺棒。原点は地面に着く端
function makeBo({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 3);
  if (detail) Finish.staff(m);
  else {
    m.rod(0x7a5a3a, [0, 0, 0], [0, 1.78, 0], 0.016, 0.014, 4);
    for (const y of [0, 1.73]) m.rod(0x3a3a3c, [0, y, 0], [0, y + 0.05, 0], 0.0185, 0.0175, 4);
  }
  m.add(group);
  return { group };
}
// 錫杖。原点は石突き。頭の輪に、鐶が 6 つ下がる
function makeShakujo({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 4),
    metal = 0x9a8a5a,
    r = new Parts(detail, 5);
  m.rod(0x5a4030, [0, 0.05, 0], [0, 1.5, 0], 0.0135, 0.0125, detail ? 7 : 4);
  m.rod(metal, [0, 0, 0], [0, 0.06, 0], 0.009, 0.015, 6);
  m.rod(metal, [0, 1.48, 0], [0, 1.56, 0], 0.017, 0.012, 6);
  if (detail) Finish.finial(m, r, metal);
  else {
    const n = 6;
    const loop = Array.from({ length: n + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / n;
      return [0.062 * Math.sin(a), 1.635 - 0.078 * Math.cos(a), 0];
    });
    for (let i = 0; i < n; i++) m.rod(metal, loop[i], loop[i + 1], 0.0065, 0.0065, 4);
  }
  m.rod(metal, [0, 1.71, 0], [0, 1.755, 0], 0.008, 0.002, 5);
  m.add(group);
  // 鐶は、突くたびに揺れる
  const rings = node(group, 0, 1.6);
  if (detail) r.add(rings);
  return { group, set: (k) => (rings.rotation.x = 0.5 * k) };
}
// 数珠。原点は両手のまん中（輪は、手から下へ垂れる）
function makeJuzu({ detail = true } = {}) {
  const group = node(), m = new Parts(detail, 6);
  Finish.beads(m);
  m.add(group);
  return { group };
}
// 笈（山伏の背負う箱）。原点は底のまん中、扉が +z
function makeOi({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    wood = [0x5a3a26, 0x6a4a30, 0x4a3022][seed % 3],
    cord = 0xb5532a;
  for (const x of [-0.19, 0.19]) for (const z of [-0.12, 0.12]) m.box(wood, x, 0.04, z, 0.035, 0.08, 0.035);
  m.box(wood, 0, 0.34, 0, 0.42, 0.52, 0.28);
  m.box(0x3a261a, 0, 0.615, 0, 0.46, 0.035, 0.32);
  for (const x of [-0.1, 0.1]) m.box(0x7a5638, x, 0.33, 0.142, 0.17, 0.42, 0.008);
  m.box(0x9a8a5a, 0, 0.34, 0.15, 0.03, 0.06, 0.01);
  m.rod(0xcfc4a4, [-0.2, 0.67, 0], [0.2, 0.67, 0], 0.048, 0.048, detail ? 9 : 5); // 巻いた敷物
  if (detail) Finish.pack(m, wood, cord);
  else {
    for (const x of [-0.13, 0.13]) {
      m.box(cord, x, 0.36, 0.154, 0.018, 0.56, 0.008);
      m.box(cord, x, 0.67, 0, 0.02, 0.104, 0.104);
    }
    m.box(cord, 0, 0.5, 0.158, 0.4, 0.018, 0.008);
  }
  m.add(group);
  return { group };
}
// 職人の道具箱（地面に置く。腰を掛けられる高さ）。原点は底のまん中、長いほうが x
function makeDogubako({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    wood = [0xa07a4c, 0x8c6a42, 0xb08a58][seed % 3];
  m.box(wood, 0, 0.16, 0, 0.56, 0.3, 0.27);
  m.box(0x7a5a38, 0, 0.32, 0, 0.6, 0.026, 0.3);
  for (const s of [-1, 1]) m.box(0x6a4c30, s * 0.284, 0.19, 0, 0.018, 0.04, 0.12);
  if (detail) Finish.tools(m, wood);
  m.add(group);
  return { group };
}
// 手拭い（手に持って垂らす）。原点は握った所
function makeTenugui({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    color = [0xe8e6dc, 0xd9dde4, 0xe6dccb][seed % 3];
  Finish.towel(m, color);
  m.add(group);
  // k = あおぐ振れ・out = 胸や首に沿うとき、垂れた端を前へ逃がす割合
  return { group, set: (k, out = 0) => group.children[0].rotation.set(-0.55 * out, 0, 0.5 * k) };
}
// 経の本（折本を開いた形）。原点は、両手のまん中。読む人の側が -z、紙の面が上
function makeKyohon({ detail = true, seed = 0 } = {}) {
  const group = node(),
    cover = [0x2a3a55, 0x5a2f35, 0x3a4636][seed % 3],
    paper = 0xefe6cf,
    side = (s) => {
      const half = node(group),
        m = new Parts(detail, seed + s);
      m.box(cover, s * 0.052, -0.007, 0, 0.1, 0.006, 0.255);
      if (detail) Finish.folds(m, s, cover, paper);
      else m.box(paper, s * 0.05, 0.002, 0, 0.092, 0.012, 0.24);
      m.add(half);
      return half;
    },
    l = side(1),
    r = side(-1),
    leaf = node(group),
    m = new Parts(detail, seed);
  m.box(paper, -0.047, 0.01, 0, 0.09, 0.0025, 0.236);
  m.add(leaf);
  return {
    group,
    /** open は開きぐあい（0 = 閉じる）、page は繰っている 1 折り（0〜1。右から左へ）。 */
    set(open, page) {
      l.rotation.z = 0.24 + 1.3 * (1 - open);
      r.rotation.z = -0.24 - 1.3 * (1 - open);
      leaf.visible = page > 0.01 && page < 0.99;
      leaf.rotation.z = -0.24 - (Math.PI - 0.48) * page;
    },
  };
}
// 縄（点と点の間に張る。あやとりの糸と同じ作りで、太い藁の色）
const straw = new THREE.MeshLambertMaterial({ color: 0xb79a5c });
function makeNawa(opt) {
  const v = makeIto(opt);
  v.group.traverse((o) => {
    if (o.isMesh) o.material = straw;
  });
  return {
    group: v.group,
    set(pairs, wide = 2.4) {
      v.set(pairs);
      v.group.traverse((o) => {
        if (o.isMesh) o.scale.x = o.scale.z = wide;
      });
    },
  };
}

const BUNYA = [KURASHI, BUGEI, NIWA, YUKARI, SHIGOTO, SHIRO_GOTEN]; // 分野ごとのファイル（people_extra.js）
const DRAW = matome('組の種類', ...BUNYA.map((b) => b.DRAW)); // 組の道具
const AWAY = matome('組の種類', ...BUNYA.map((b) => b.AWAY)); // 持ち主が場を離れている間も残る据え物（Props.left）
const MAKE = matome('道具', ...BUNYA.map((b) => b.MAKE), {
  usu(opt) {
    const v = makeMochitsuki(opt);
    v.group.remove(v.kine); // 杵は、つき手ごとに持つ
    return v;
  },
  kine(opt) {
    const { kine } = makeMochitsuki(opt),
      group = node();
    kine.position.set(0, 0, 0);
    group.add(kine);
    return { group };
  },
  yuge: makeYuge,
  katamari: makeKatamari,
  bon: makeBon,
  tsutsumi: makeTsutsumi,
  nawa: makeNawa,
  bo: makeBo,
  shakujo: makeShakujo,
  juzu: makeJuzu,
  oi: makeOi,
  dogubako: makeDogubako,
  tenugui: makeTenugui,
  kyohon: makeKyohon,
  kure: makeKureichi,
  shime: makeShime,
  susudake: makeSusudake,
  houki: makeTakeboki,
  hasamibako: makeHasamibako,
  toshidama: makeToshidama,
  yari: makeYari,
  hagoita: makeHagoita,
  hane: makeHane,
  tako: makeTako,
  itomaki: makeItomaki,
  dohyo: makeDohyo,
  matoi: makeToyMatoi,
  hashigo: makeToyLadder,
  tobi: makeToyTobi,
  mamagoto: makeMamagoto,
  mushiro: makeMushiro,
  kisago: makeKisago,
  tama: makeTama,
  mizudeppo: makeMizudeppo,
  ito: makeIto,
  endai: makeEndai,
  teoke: makeTeoke,
  hishaku: makeHishaku,
  uchimizu: makeUchimizu,
  wet: makeWetGround,
  chochin: makeChochin,
  kasa: makeKasa,
  amaoi: makeMiseAmaoi,
  shibuki: makeShibuki,
  yukikaki: makeYukikaki,
  yukidama: makeYukidama,
  yukiyama: makeYukiyama,
  yukidaruma: makeYukidaruma,
  netsuki: makeNetsuki,
  takenango: makeTakenango,
  kanabo: makeKanabo,
  hyoshigi(opt) {
    const { left, right } = makeHyoshigi(opt),
      group = node();
    group.add(left, right);
    return { group, left, right };
  },
});

// 灯りのまわりのにじみ（紙の光・足もとの明るみ）。まん中ほど明るい円の絵を、光を足す描き方で重ねる。
function glowTexture([r0, g0, b0] = [255, 176, 84], [r1, g1, b1] = [255, 196, 124]) {
  const n = 64,
    px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r = Math.min(1, Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2)),
        k = (1 - r) ** 2 * (1 + r);
      px.set([r0 + (r1 - r0) * k, g0 + (g1 - g0) * k, b0 + (b1 - b0) * k, 255 * k].map(Math.round), (j * n + i) * 4);
    }
  const t = new THREE.DataTexture(px, n, n);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** 提灯の灯り: 近い 3 つだけ点光源。ほかは、足もとの明るみと、紙のまわりのにじみだけ。 */
class Lamps {
  constructor(group) {
    this.lights = Array.from({ length: 3 }, () => new THREE.PointLight(0xffa24e, 0, 6.2, 1.6));
    for (const l of this.lights) l.visible = false;
    group.add(...this.lights);
    const map = glowTexture(),
      soft = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.halo = new THREE.SpriteMaterial({ ...soft, opacity: 0.55, fog: false });
    this.pool = new THREE.MeshBasicMaterial({ ...soft, opacity: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.group = group;
    this.marks = [];
    this.list = [];
  }
  begin() {
    this.list.length = 0;
  }
  /** 灯り 1 つ。at は紙のまん中（世界）、floor は足もとの高さ、d は視点からの距離、size は紙の大きさ。 */
  add(at, floor, d, size = 1) {
    this.list.push({ at: at.clone(), floor, d, size });
  }
  end(night) {
    this.list.sort((a, b) => a.d - b.d);
    this.lights.forEach((l, i) => {
      const q = this.list[i];
      l.visible = !!night; // 数が変わると、全部の材料を作り直すことになるので、夜の間は 3 つとも置いておく
      l.intensity = q && q.d < 60 ? 6.5 * q.size : 0;
      if (q) l.position.copy(q.at);
    });
    const far = this.list.filter((q) => q.d < 80);
    while (this.marks.length < far.length) {
      const halo = new THREE.Sprite(this.halo),
        pool = new THREE.Mesh(this.disc, this.pool);
      this.group.add(halo, pool);
      this.marks.push({ halo, pool });
    }
    this.marks.forEach(({ halo, pool }, i) => {
      const q = far[i];
      halo.visible = pool.visible = !!q;
      if (!q) return;
      halo.position.copy(q.at);
      halo.scale.setScalar(1.15 * q.size);
      const h = Math.max(0.3, q.at.y - q.floor);
      pool.position.set(q.at.x, q.floor + 0.03, q.at.z);
      pool.scale.setScalar(2.6 + 1.1 * h);
    });
  }
}
const D = new THREE.Vector3(),
  L = new THREE.Vector3(),
  R = new THREE.Vector3(),
  AHEAD = new THREE.Vector3(0, 0, 1);

/** 人の局所の向き [左, 上, 前] → three の世界の向き。 */
const heading = (v, [x, y, z], yaw) => {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return v.set(-c * x + s * z, y, -(s * x + c * z)).normalize();
};

/**
 * 物を貸し出す棚。use(種類, 持ち主, 遠近…) は、持ち主が前のこまと同じなら同じ物を返す。使われなくなった物は、隠して次の人に回す。
 */
export class Props {
  constructor(group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.free = new Map(); // 種類 → 空いている物
    this.lent = new Map(); // 種類:持ち主 → 貸している物
    this.audit = null; // 点検のとき、手と道具のすき間 [名前, m] をためる配列
    this.lamps = new Lamps(group);
    this.beds = new Map(); // 敷く物の所 → 地面の高さと傾き
    this.floors = new Map(); // 凧の組 → 揚げた所の地面の高さ
    this.fingers = new Map(); // あやとりの組 → 2 人の指の先
    this.played = new Set(); // このこまに、0 番の人が道具を出した組
    this.busy = new Set(); // このこまに、道具を出した人
    this.env = { seconds: 0, night: false, season: 'natsu', focus: { x: 0, y: 0 } };
  }

  begin() {
    this.played.clear();
    this.busy.clear();
    for (const v of this.lent.values()) v.live = false;
    this.lamps.begin();
    this.fingers.clear();
    this.jimaku = null; // いま芝居をしている舞台（狂言の稽古。people_yukari_props.js が書く）
  }

  /** その人が、道具か、置いてある物を持つか。 */
  wanted(act, path, motion) {
    return !!(path?.bench || path?.maki || path?.game || act === 'chochin' || act === 'hyoshigi2' || act === 'kasa' || TOTE.has(act) || motion?.splash);
  }

  /** kind は MAKE の名前。who は持ち主（人の番号など）、opt は形の引数（near は遠近。変われば別の形）。 */
  use(kind, who, near = true, opt = {}) {
    const shape = kind + '/' + near + '/' + Object.values(opt).join('/'),
      key = kind + ':' + who;
    let v = this.lent.get(key);
    if (v && v.shape !== shape) {
      this.giveBack(key, v);
      v = null;
    }
    if (!v) {
      const shelf = this.free.get(shape);
      v = shelf?.pop() || { shape, ...unify(MAKE[kind]({ ...opt, detail: near })) };
      if (LAID[kind]) layFlat(v.group, LAID[kind]);
      if (!v.group.parent) this.group.add(v.group);
      this.lent.set(key, v);
    }
    v.live = true;
    v.group.visible = true;
    return v;
  }

  giveBack(key, v) {
    v.group.visible = false;
    this.lent.delete(key);
    (this.free.get(v.shape) || this.free.set(v.shape, []).get(v.shape)).push(v);
  }

  end() {
    for (const [key, v] of this.lent) if (!v.live) this.giveBack(key, v);
    this.lamps.end(this.env.night);
  }

  /**
   * 持ち主が場を離れている間（夜・季節の外・夕立で軒へ走った間）も、庭に残る据え物（井戸の釣瓶と水甕・物干しの柱と竿など）を置く。
   * 分野ごとのファイルの AWAY = { 種類: (props, c, id) => 置く }。組に 1 度、0 番の人の分として呼ぶ（関数に each があれば、離れている人ごとに呼ぶ）。paths は人の番号 → path、away(i, path) は、その人が、いま場を離れているか
   * （夕立で離れているときは、そのときの姿を返す。c.motion に入る。夜と季節の外は true で、c.motion は null）。
   * 人が遠くて出ていないだけ（近くの人の数の上限を含む）のときは、置かない。
   */
  left(paths, ground, away) {
    if (this.fixturesOf !== paths) {
      this.fixturesOf = paths;
      this.fixtures = [...paths].filter(([, p]) => AWAY[p.game?.kind] && (p.game.order === 0 || AWAY[p.game.kind].each));
    }
    const { focus } = this.env;
    for (const [i, path] of this.fixtures) {
      const g = path.game,
        d = Math.hypot(g.c[0] - focus.x, g.c[1] - focus.y);
      if (d > 60 || (AWAY[g.kind].each ? this.busy.has(i) : this.played.has(g.id))) continue;
      const why = away(i, path),
        z = why && ground(g.c[0], g.c[1]);
      if (!why || z == null) continue;
      const close = this.env.close?.(d, g.c[0], g.c[1], z + 1) ?? d;
      AWAY[g.kind](this, { i, path, motion: why === true ? null : why, x: g.c[0], y: g.c[1], z, up: 0, yaw: 0, near: close < 27, d: close, ground }, 'g' + g.id);
    }
  }

  /** 風の強さ（0〜1）と、向き yaw の物の局所で見た、風の押す向き [前, 左]（風は東へ吹く）。 */
  breeze(x, y, yaw) {
    const w = windAt(this.env.wind, x, y, this.env.season);
    return { w, push: [w * Math.sin(yaw), -w * Math.cos(yaw)] };
  }

  /** 提灯。右の手に提げる。胴は下へ垂れたまま、歩みと風で揺れる。 */
  lantern(c, kind) {
    this.hand(R, c, -1);
    const m = c.motion,
      v = this.use('chochin', c.i, c.near, { kind, seed: c.i % 4 });
    this.aim(v, R, heading(D, kind === 'bura' ? [0.05, 0.1, 1] : [0, 0, 1], c.yaw));
    const step = (m.travel ?? 0) * 5.15,
      go = m.stride ?? 0;
    const { push } = this.breeze(c.x, c.y, c.yaw);
    v.set({ glow: 1, swing: [0.1 * go * Math.sin(step) - 0.45 * push[0], 0.07 * go * Math.sin(step / 2 + 0.7) + 0.45 * push[1]] });
    // 紙のまん中（形の作りから: ぶら提灯は棒の先・弓張は手の前・小田原は手の下）
    const [y, z] = kind === 'bura' ? [-0.2, 0.62] : kind === 'yumihari' ? [0, 0.21] : [-0.21, 0];
    v.group.localToWorld(A.set(0, y, z));
    this.lamps.add(A, c.z, c.d);
  }

  /** 立ててある高張提灯（夜だけ）。 */
  standing(lamps, ground) {
    const { night, focus } = this.env;
    if (!night) return;
    lamps.forEach(([x, y, yaw], n) => {
      const d = Math.hypot(x - focus.x, y - focus.y);
      if (d > 95) return;
      const z = ground(x, y);
      if (z == null) return;
      const v = this.use('chochin', 'lamp' + n, d < 30, { kind: 'takahari', seed: n % 4 }),
        face = (yaw * Math.PI) / 180;
      this.put(v, x, y, z, face);
      const { push } = this.breeze(x, y, face);
      v.set({ glow: 1, swing: [-0.3 * push[0], 0.3 * push[1]] });
      this.lamps.add(A.set(x + 0.34 * Math.sin(face), z + 2.85, -(y + 0.34 * Math.cos(face))), z, d, 1.35);
    });
  }

  /** 夜回り: 拍子木を打つ人と、提灯と金棒の人。 */
  watch(c) {
    if (c.act === 'hyoshigi2') {
      const v = this.use('hyoshigi', c.i, c.near);
      v.group.position.set(0, 0, 0);
      v.group.quaternion.identity();
      for (const [side, o] of [[-1, v.right], [1, v.left]]) {
        this.hand(R, c, side);
        o.position.copy(R);
        // 上の端を寄せて、斜めに持つ
        facing(o.quaternion, c.yaw).multiply(Q2.setFromAxisAngle(AHEAD, side * 0.16));
      }
      if (this.audit && c.motion.clap < 0.006) this.audit.push(['打った拍子木の間', Math.max(0, v.left.position.distanceTo(v.right.position) - 0.1)]);
      return;
    }
    this.lantern(c, 'bura');
    this.hand(L, c, 1);
    const v = this.use('kanabo', c.i, c.near);
    v.group.position.copy(L);
    facing(v.group.quaternion, c.yaw);
  }

  /** 現地の (x, y)・高さ z に、向き yaw で置く。 */
  put(v, x, y, z, yaw) {
    world(v.group.position, x, y, z);
    facing(v.group.quaternion, yaw);
    return v;
  }

  /** 持つ所が原点の道具を、手の点に置き、局所の +z を世界の向き dir に向ける。roll は、その向きを軸にした回し。 */
  aim(v, at, dir, roll = 0) {
    v.group.position.copy(at);
    v.group.quaternion.setFromUnitVectors(AHEAD, dir);
    // 上の面を、なるべく上に向ける
    X.crossVectors(UP, dir);
    if (X.lengthSq() > 1e-4) {
      X.normalize();
      Y.crossVectors(dir, X);
      v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, dir));
    }
    if (roll) v.group.quaternion.multiply(Q2.setFromAxisAngle(AHEAD, roll));
    return v;
  }

  /** 手のまん中の点（世界）。side は右 -1・左 1。姿勢の計算と同じ式を通すので、手から離れない。 */
  hand(out, c, side) {
    const g = grips(c.spec);
    if (c.handsOf !== c.motion) {
      c.handsAt = Float32Array.from(posed(g, c.spec, c.build, c.motion, c.id, c.scale));
      c.handsOf = c.motion;
    }
    return toWorld(out, c.handsAt, g.findIndex((q) => q.side === side), c);
  }

  /** 水まき: 左手の手桶・右手の柄杓・飛ぶ水・濡れた地面。 */
  sprinkle(c) {
    const { motion: m, path, near } = c;
    this.hand(L, c, 1);
    this.hand(R, c, -1);
    const pail = this.put(this.use('teoke', c.i, near, { seed: c.i % 3 }), 0, 0, 0, c.yaw + Math.PI / 2); // 持ち手の横木は、歩く向き
    pail.group.position.copy(L).y -= 0.33;
    // 汲む間は、柄杓の先を手桶の水へ向ける。ほかの間は、決めた向き
    heading(D, m.ladle, c.yaw);
    if (m.scoop > 0) D.lerp(A.copy(L).setY(L.y - 0.15).sub(R).normalize(), m.scoop).normalize();
    this.aim(this.use('hishaku', c.i, near), R, D);
    if (this.audit && m.scoop > 0.98) this.audit.push(['汲む柄杓の先と手桶の水', Math.abs(A.copy(L).setY(L.y - 0.15).distanceTo(R) - 0.473)]);
    if (c.d > 45) return;
    const k = path.k;
    if (m.pour > 0 && m.pour < FLY) {
      const ahead = 0.43 * k + 0.534,
        side = 0.2 * k;
      const v = this.use('uchimizu', c.i, near, { height: Math.round((k + 0.02) * 20) / 20, seed: Math.floor(m.clockAt) % 4 });
      const cs = Math.cos(path.face),
        sn = Math.sin(path.face);
      this.put(v, m.x + sn * ahead + cs * side, m.y + cs * ahead - sn * side, c.z + k + 0.02, path.face);
      v.set(m.pour / FLY);
    }
    wetSpots(path, m.clockAt).forEach(([x, y, w], n) => {
      if (w < 0.02) return;
      const v = this.use('wet', c.i + ':' + n, near, { seed: (c.i + n) % 5 });
      this.spread(v, x, y, path.face + n * 0.7, 0.8, 0.012, c.ground, c.z);
      v.set(w);
    });
  }

  /** 遊びの道具。組の道具（土俵・莚・貝）は、0 番の子が持ち主になる。 */
  play(c) {
    const { path, motion: m, near } = c,
      g = path.game,
      id = 'g' + g.id,
      lead = g.order === 0;
    if (lead) this.played.add(g.id);
    this.busy.add(c.i);
    const floor = (x, y) => c.ground(x, y) ?? c.z;
    const lay = (kind, opt, r, up = 0.004) => this.spread(this.use(kind, id, near, opt), g.c[0], g.c[1], (g.turn * Math.PI) / 180, r, up, c.ground, c.z);
    if (g.kind === 'sumo' && lead) lay('dohyo', { radius: 1.4 }, 1.3, 0.014);
    else if (g.kind === 'hikeshi') this.brigade(c, id + ':' + g.order);
    else if (g.kind === 'ayatori') this.string(c, id);
    else if (g.kind === 'mamagoto' && lead) {
      lay('mushiro', { seed: g.id % 3 }, 0.8, 0.006);
      lay('mamagoto', { seed: g.id % 3 }, 0.8, 0.02);
    } else if (g.kind === 'kisago' && lead) {
      lay('kisago', { seed: g.id % 4 }, 0.3);
      // はじいた貝が、手もとから向こうへ、すべって止まる
      const f = flicking(m.t, g.count ?? 2),
        go = Math.min(1, Math.max(0, f.since / 0.5)),
        from = ((g.turn + 180 + [0, 120, -118][f.who]) * Math.PI) / 180,
        r = 0.15 - 0.3 * (1 - (1 - go) ** 2);
      if (f.since > -1.2 && f.since < FLICK - 2.2) {
        const x = g.c[0] + Math.sin(from + 0.12) * r,
          y = g.c[1] + Math.cos(from + 0.12) * r;
        this.put(this.use('tama', id, near), x, y, floor(x, y), from);
      }
    } else if (g.kind === 'mizudeppo') this.squirt(c, id + ':' + g.order);
    else if (g.kind === 'tako') this.kite(c, id);
    else if (g.kind === 'hanetsuki') this.volley(c, id);
    else if (g.kind === 'mochitsuki') this.mochi(c, id);
    else if (g.kind === 'kureichi' && lead) this.stall(c, id);
    else if (g.kind === 'susuharai') this.brush(c, id + ':' + g.order);
    else if (g.kind === 'tatematsu') this.rope(c, id + ':' + g.order);
    else if (g.kind === 'wakamizu' && lead) this.draw(c, id);
    else if (g.kind === 'yukikaki') this.shovel(c, id);
    else if (g.kind === 'yukigassen') this.snowball(c, id);
    else if (g.kind === 'yukidaruma' && lead) this.snowman(c, id);
    else if (g.kind === 'netsuki') this.stakes(c, id);
    else if (g.kind === 'takenango') this.slats(c, id);
    else if (g.kind === 'tomari') this.linger(c, id + ':' + g.order);
    else if (DRAW[g.kind]) DRAW[g.kind](this, c, id);
    else if (c.act === 'toshidama') this.tote(c);
  }

  // ---- 立ち止まっている人の持ち物（動きは people_still.js）----
  linger(c, who) {
    const { motion: m, near } = c,
      g = c.path.game,
      base = c.ground(...g.c) ?? c.z;
    if (m.broom) this.brush(c, who);
    if (this.audit)
      for (const side of [-1, 1]) {
        // 決めた所（馬の首や轡・つないだ手・支える腕）へ、手が届いているか
        const q = m.arms?.[side];
        if (!q?.to || (q.k ?? 1) < 0.98 || !c.spec.hands?.[side]) continue;
        const [x, y, z] = q.to,
          { x: mx = 0, z: mz = 0, a = 0 } = m.man ?? {};
        toWorld(A, [mx + x * Math.cos(a) + z * Math.sin(a), y, mz + z * Math.cos(a) - x * Math.sin(a)], 0, c);
        this.audit.push([`${g.scene} の${side < 0 ? '右' : '左'}手と、行き先`, this.hand(B, c, side).distanceTo(A)]);
      }
    if (m.bo || m.shaku) {
      // 突いた棒は、手の高さによらず、まっすぐ立てる。両手の行き先も、この棒の上にある
      const q = m.bo || m.shaku,
        v = this.use(m.bo ? 'bo' : 'shakujo', c.i, near);
      toWorld(A, [q.x, q.lift, q.z], 0, c);
      this.stand(v, A, heading(D, [0, 1, 0], c.yaw), c.yaw);
      v.set?.(q.ring ?? 0);
      if (this.audit)
        for (const side of m.shaku ? [-1] : [-1, 1]) {
          if (!((m.arms[side].k ?? 0) > 0.98)) continue;
          this.hand(B, c, side);
          this.audit.push([(m.bo ? '木戸守の棒' : '錫杖') + (side < 0 ? 'と右手' : 'と左手'), Math.hypot(B.x - A.x, B.z - A.z)]);
        }
    }
    if (m.juzu || m.kyo) {
      this.hand(R, c, -1);
      this.hand(L, c, 1);
      const both = A.addVectors(L, R).multiplyScalar(0.5);
      if (m.juzu) {
        const v = this.use('juzu', c.i, near);
        this.put(v, 0, 0, 0, c.yaw).group.position.copy(both);
        v.group.quaternion.multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), -0.12 + 0.14 * m.juzu.swing));
      } else {
        // 本は、両手の間に、読む人へ傾けて持つ
        toWorld(B, [0, m.kyo.y * c.spec.h, (m.kyo.z + 0.035) * c.spec.h], 0, c);
        const v = this.use('kyohon', c.i, near, { seed: c.i % 3 });
        this.put(v, 0, 0, 0, c.yaw).group.position.copy(both).lerp(B, Math.min(1, 8 * m.kyo.over));
        v.group.quaternion.multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), 0.62));
        v.set(m.kyo.open, m.kyo.page);
        if (this.audit && m.kyo.over < 0.01) this.audit.push(['経の本と両手', Math.abs(L.distanceTo(R) / 2 - 0.125 * c.spec.h)]);
      }
    }
    if (m.oi) {
      const [x, y] = out(g, 0, 0.56);
      this.put(this.use('oi', c.i, near, { seed: c.i % 3 }), x, y, c.ground(x, y) ?? base, (g.turn * Math.PI) / 180 + Math.PI);
    }
    if (m.dogu) {
      const [x, y] = out(g, ...m.dogu);
      this.put(this.use('dogubako', c.i, near, { seed: c.i % 3 }), x, y, c.ground(x, y) ?? base, (g.turn * Math.PI) / 180);
    }
    if (m.cloth) {
      this.hand(R, c, -1);
      const v = this.use('tenugui', c.i, near, { seed: c.i % 3 });
      this.put(v, 0, 0, 0, c.yaw).group.position.copy(R);
      v.set(m.cloth.flap, m.cloth.out);
    }
    if (m.hako) {
      // 挟箱: 棒の、肩に当たる所を p に置く
      const v = this.use('hasamibako', c.i, near, { seed: c.i % 3 }),
        turn = (g.turn * Math.PI) / 180;
      this.spot(A, g, m.hako.p, base);
      this.aim(v, A, heading(D, [0, Math.sin(m.hako.tilt), Math.cos(m.hako.tilt)], turn));
      if (this.audit && m.arms[-1].k > 0.98) {
        this.hand(B, c, -1);
        this.audit.push(['挟箱の棒と右手', B.sub(A).cross(D).length()]);
      }
    }
  }

  // ---- 雪の日と、館林の子の遊び（動きは people_snow.js）----
  /** 雪かき: 鋤と、投げた雪と、脇の雪の山。 */
  shovel(c, id) {
    const { motion: m, near } = c,
      g = c.path.game,
      base = c.ground(...g.c) ?? c.z,
      v = this.use('yukikaki', c.i, near, { seed: c.i % 3 });
    toWorld(R, m.shovel.p, 0, c);
    heading(D, m.shovel.d, c.yaw);
    this.stand(v, R, D, c.yaw - m.shovel.turn); // へらの幅は、鋤の向きに直角で、地面に平ら
    v.set({ load: m.shovel.load });
    if (this.audit) {
      this.hand(A, c, 1);
      this.audit.push(['雪かきの鋤と左手', A.distanceTo(R)]);
      this.hand(A, c, -1);
      this.audit.push(['雪かきの鋤と右手', A.sub(R).cross(D).length()]);
    }
    const [x, y] = out(g, ...HEAP);
    this.put(this.use('yukiyama', id, near, { size: 1.05, seed: g.id % 4 }), x, y, (c.ground(x, y) ?? base) - 0.02, (g.turn * Math.PI) / 180 + 0.4);
    if (m.clod == null || c.d > 45) return;
    // へらを離れた雪が、弧を描いて山へ落ちる
    const f = Math.min(1, m.clod);
    B.copy(R).addScaledVector(D, -0.7);
    for (let n = 0; n < 3; n++) {
      const q = this.use('yukidama', c.i + '/' + n, near, { seed: n }),
        to = this.spot(new THREE.Vector3(), g, [HEAP[0] + 0.16 * (n - 1), 0.42, HEAP[1] + 0.12 * (n % 2)], base);
      q.group.position.lerpVectors(B, to, f).y += 1.1 * f * (1 - f) + 0.05 * n * (1 - f);
      q.group.scale.setScalar(1.9 - 0.4 * n);
    }
  }

  /** 雪玉: 握っている玉・飛ぶ玉・砕けた雪。玉よけの雪の山が 2 つ。 */
  snowball(c, id) {
    const { motion: m, near } = c,
      g = c.path.game,
      base = c.ground(...g.c) ?? c.z;
    if (g.order % 2 === 0) {
      const [x, y] = out(g, 0, g.order ? 1.75 : -1.75);
      this.put(this.use('yukiyama', id + g.order, near, { size: 0.8, seed: g.order }), x, y, (c.ground(x, y) ?? base) - 0.02, (g.turn * Math.PI) / 180);
    }
    if (m.ball) {
      this.hand(R, c, -1);
      const v = this.use('yukidama', c.i, near, { seed: c.i % 3 });
      v.group.position.copy(R).y += 0.03;
      v.group.scale.setScalar(m.ball.r);
    }
    const q = m.flying;
    if (!q || c.d > 60) return;
    this.spot(A, g, q.from, base);
    this.spot(B, g, q.to, base);
    if (q.f < 1) {
      const v = this.use('yukidama', c.i + 'f', true, { seed: c.i % 3 });
      v.group.position.lerpVectors(A, B, q.f).y += 4 * q.rise * q.f * (1 - q.f);
      v.group.scale.setScalar(1);
    } else if (q.burst < 1) {
      const v = this.use('shibuki', c.i, near, { white: true });
      v.group.position.copy(B).y -= 0.05;
      v.set(q.burst, 1);
    }
  }

  /** 雪だるま: 転がす玉・持ち上げる玉・積んだ形から達磨へ。 */
  snowman(c, id) {
    const { motion: m, near } = c,
      g = c.path.game,
      q = m.snowman,
      base = c.ground(...g.c) ?? c.z;
    if (q.stage != null) {
      const v = this.put(this.use('yukidaruma', id, near, { seed: g.id % 4 }), ...g.c, base - 0.01, (g.turn * Math.PI) / 180);
      v.set({ stage: q.stage });
      return;
    }
    q.ball.forEach((b, n) => {
      if (!b.on) return;
      const up = n ? q.lift : 0,
        x = b.p[0] * (1 - up),
        z = b.p[1] * (1 - up),
        [e, y] = out(g, x, z),
        ground = c.ground(e, y) ?? base,
        v = this.use('yukidama', id + 'b' + n, near, { seed: n });
      world(v.group.position, e, y, ground + b.r + up * (2 * q.ball[0].r - 0.08));
      v.group.scale.setScalar(b.r / 0.045);
      // 進む向きへ転がす
      heading(X, [Math.cos(b.d), 0, -Math.sin(b.d)], (g.turn * Math.PI) / 180);
      v.group.quaternion.setFromAxisAngle(X, b.roll * (1 - 0));
    });
  }

  /** ネツキの棒: 手の中の棒と、地面に刺さった（倒れた）棒。 */
  stakes(c, id) {
    const { motion: m, near } = c,
      g = c.path.game,
      base = c.ground(...g.c) ?? c.z;
    if (m.stick) {
      this.hand(R, c, -1);
      heading(D, [0, 1, -0.25 * m.stick.up + 0.12 * m.stick.strike], c.yaw);
      this.stand(this.use('netsuki', id + ':' + g.order, near, { seed: g.order }), R, D, c.yaw);
    }
    for (const q of m.ground?.sticks || []) {
      const v = this.use('netsuki', id + ':' + q.who, near, { seed: q.who }),
        lay = Math.min(1, Math.abs(q.a) / 1.4);
      heading(D, [Math.sin(q.a) * Math.sin(q.dir), Math.cos(q.a), Math.sin(q.a) * Math.cos(q.dir)], (g.turn * Math.PI) / 180);
      this.spot(A, g, [q.p[0], 0, q.p[1]], base);
      this.stand(v, A.addScaledVector(D, 0.22 + 0.08 * lay).add(B.set(0, 0.02 * lay, 0)), D, 0);
    }
  }

  /** タケナンゴ: 莚と、4 本の竹べら。 */
  slats(c, id) {
    const { path, motion: m, near } = c,
      g = path.game;
    if (g.order === 0) this.spread(this.use('mushiro', id, near, { seed: g.id % 3 }), ...g.c, (g.turn * Math.PI) / 180, 0.8, 0.006, c.ground, c.z);
    const q = m.take;
    if (!q) return;
    const base = c.ground(...g.c) ?? c.z,
      v = this.use('takenango', id, near, { spread: 1, seed: g.id % 2 });
    if (q.held) {
      this.hand(R, c, -1);
      v.group.position.copy(R).y += 0.035 + q.rise;
      v.group.quaternion.copy(facing(Q, c.yaw)).multiply(Q2.setFromAxisAngle(X.set(1, 0, 0), q.spin));
      v.group.scale.setScalar(0.72);
    } else {
      world(v.group.position, ...g.c, base + 0.035);
      facing(v.group.quaternion, (g.turn * Math.PI) / 180 + 0.4);
      v.group.scale.setScalar(1);
    }
  }

  // ---- 暦の行事（動きは people_koyomi.js）----
  /** 組の局所の点 [左, 上, 前] → 世界。z は組のまん中の地面の高さ。 */
  spot(v, g, [x, y, z], ground) {
    const [e, n] = out(g, x, z);
    return world(v, e, n, ground + y);
  }

  /** 餅つき: 臼・釜・のし板（0 番の人が持ち主）と、つき手ごとの杵、運ぶ餅、湯気。 */
  mochi(c, id) {
    const { path, motion: m, near } = c,
      g = path.game,
      base = c.ground(...g.c) ?? c.z;
    if (g.order === 0) {
      const v = this.put(this.use('usu', id, near, { seed: g.id % 4 }), ...g.c, base, (g.turn * Math.PI) / 180),
        q = doughAt(m.t);
      v.mochi.mesh.visible = q.shown;
      v.mochi.set(q.k);
      if (c.d < 60) {
        const blow = 0.1 + 0.9 * windAt(this.env.wind, ...g.c, this.env.season);
        const y = this.use('yuge', id);
        this.spot(y.group.position, g, [-0.87, 0.6, 0.17], base);
        y.set(this.env.seconds, 0.95, blow);
        if (q.steam > 0.02) {
          const u = this.use('yuge', id + 'u');
          this.spot(u.group.position, g, [0, 0.5, 0], base);
          u.set(this.env.seconds + 1.1, q.steam, blow);
        }
      }
    }
    if (m.kine) {
      const v = this.use('kine', c.i, near, { seed: g.id % 4 });
      toWorld(v.group.position, m.kine.p, 0, c);
      heading(Z, m.kine.d, c.yaw);
      heading(Y, m.kine.y, c.yaw);
      X.crossVectors(Y, Z);
      v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      if (this.audit) {
        this.hand(R, c, -1);
        this.hand(L, c, 1);
        this.audit.push(['杵の柄と左手', L.distanceTo(v.group.position)], ['杵の柄と右手', A.subVectors(R, v.group.position).cross(Z).length()]);
      }
    }
    if (m.lump) {
      const v = this.use('katamari', c.i, near);
      this.hand(R, c, -1);
      this.hand(L, c, 1);
      v.group.position.addVectors(L, R).multiplyScalar(0.5);
      facing(v.group.quaternion, c.yaw);
    }
    if (g.order === 3) this.tray(c, 'bon', { full: !!m.tray });
  }

  /** 両手のひらに載せて持つ盆。 */
  tray(c, kind, opt) {
    this.hand(R, c, -1);
    this.hand(L, c, 1);
    const v = this.use(kind, c.i, c.near, opt);
    v.group.position.addVectors(L, R).multiplyScalar(0.5).y -= 0.016;
    facing(v.group.quaternion, c.yaw);
    if (this.audit) this.audit.push(['盆と両手', Math.abs(L.distanceTo(R) - (kind === 'bon' ? 0.31 : 0.31 * c.spec.h))]);
  }

  /** 暮市の店。 */
  stall(c, id) {
    const g = c.path.game,
      v = this.put(this.use('kure', id, c.near, { goods: g.goods, seed: g.id % 5 }), ...g.c, c.ground(...g.c) ?? c.z, (g.turn * Math.PI) / 180);
    const blow = windAt(this.env.wind, ...g.c, this.env.season);
    (v.group.userData.wind || []).forEach(({ mesh }, n) => (mesh.rotation.z = (0.03 + 0.12 * blow) * Math.sin(this.env.wind * 2.7 + n * 1.3)));
  }

  /** 煤竹と、竹ぼうき。 */
  brush(c, who) {
    const { motion: m, near } = c,
      q = m.pole || m.broom;
    if (!q) return;
    toWorld(R, q.p, 0, c);
    heading(D, q.d, c.yaw);
    this.stand(this.use(m.pole ? 'susudake' : 'houki', who, near, { seed: c.i % 3 }), R, D, c.yaw);
    if (this.audit) {
      const name = m.pole ? '煤竹' : '竹ぼうき';
      this.hand(A, c, -1);
      this.audit.push([name + 'と右手', A.sub(R).cross(D).length()]);
      this.hand(A, c, 1);
      this.audit.push([name + 'と左手', A.sub(R).cross(D).length()]);
    }
  }

  /** 門松の縄: 柱に巻いた分と、掛ける人の両手・引く人の手へ張った分。 */
  rope(c, who) {
    const g = c.path.game,
      base = c.ground(...g.c) ?? c.z;
    if (c.d > 60) return;
    this.hand(R, c, -1);
    this.hand(L, c, 1);
    const v = this.use('nawa', who, true),
      ring = (n, y, r = 0.17) => this.spot(new THREE.Vector3(), g, [r * Math.sin((n * Math.PI) / 3), y + 0.015 * n, r * Math.cos((n * Math.PI) / 3)], base);
    if (c.motion.rope) {
      // 引く人の縄: 木から手までたるみ、手の先はまっすぐ垂れて、地面で輪になって余る
      const sn = Math.sin(c.yaw),
        cs = Math.cos(c.yaw),
        // 右の手の真下を始まりに、右前の地面へ、らせんを描いて落ち着く。k は 0（手）〜1（端）
        drop = R.y - c.z - 0.02,
        tail = Array.from({ length: 11 }, (_, n) => {
          const k = n / 10,
            fall = Math.min(1, k / 0.42), // 0.42 までで地面に着く
            on = Math.max(0, (k - 0.3) / 0.7),
            a = 5.2 * on,
            r = 0.16 * on * (1.25 - 0.45 * on),
            f = 0.05 * fall + r * Math.sin(a) + 0.1 * on, // 前へ
            s = 0.04 * fall * fall + r * (1 - Math.cos(a)) + 0.04 * on; // 右へ
          return new THREE.Vector3(R.x + sn * f + cs * s, R.y - drop * (fall < 1 ? fall * (1.08 - 0.08 * fall) : 1), R.z - (cs * f - sn * s));
        });
      // 縄 1 本の棚は、10 切れまで。垂れた端は、別の 1 本にする
      v.set([...slack(ring(0, g.height + 0.3, 0.05), L, 9, c.motion.slack), [L.clone(), R.clone()]]);
      this.use('nawa', who + 't', true).set(tail.slice(1).map((p, n) => [tail[n], p]));
    } else v.set([...Array.from({ length: 6 }, (_, n) => [ring(n, g.height - 0.05), ring(n + 1, g.height - 0.05)]), ...slack(ring(1, g.height), L, 2, 0.05), ...slack(ring(5, g.height), R, 2, 0.05)]);
  }

  /** 若水: 井戸の中へ下ろした縄と、足もとの手桶。 */
  draw(c, id) {
    const g = c.path.game,
      base = c.ground(...g.c) ?? c.z;
    this.hand(R, c, -1);
    this.hand(L, c, 1);
    const top = (R.y > L.y ? R : L).clone(),
      low = (R.y > L.y ? L : R).clone();
    if (c.d < 60) this.use('nawa', id, true).set([[top, low], [low, this.spot(new THREE.Vector3(), g, [0, 0.95, 0.95], base)], [this.spot(new THREE.Vector3(), g, [0, 0.95, 0.95], base), this.spot(new THREE.Vector3(), g, [0, 0.3, 1.1], base)]], 1.8);
    const [x, y] = out(g, 0.52, 0.3);
    this.put(this.use('teoke', id, c.near, { seed: 1, water: !!c.motion.water }), x, y, c.ground(x, y) ?? base, c.yaw);
  }

  /** 歩きながら持つ物: 挟箱・槍・年玉の盆・暮市で買った品。 */
  tote(c) {
    const { near, path } = c;
    if (c.act === 'toshidama') return this.tray(c, 'toshidama', { count: 3, seed: c.i % 3 });
    this.hand(R, c, -1);
    if (c.act === 'hasamibako') {
      const v = this.use('hasamibako', c.i, near, { seed: c.i % 3 });
      heading(D, [0, 0.02, 1], c.yaw);
      this.aim(v, A.copy(R).addScaledVector(D, -0.26), D);
      return;
    }
    if (c.act === 'yari') return void this.stand(this.use('yari', c.i, near, { seed: c.i % 2 }), R, heading(D, [0, 1, -0.06], c.yaw), c.yaw);
    if (path?.goods === 'hagoita') return void this.stand(this.use('hagoita', 'k' + c.i, near, { seed: c.i % 4 }), R, heading(D, [0.05, -0.93, 0.36], c.yaw), c.yaw);
    const v = path?.goods === 'shime' ? this.use('shime', 'k' + c.i, near, { kind: 'wa', width: 0.3, seed: c.i % 3 }) : this.use('tsutsumi', c.i, near, { seed: c.i % 3 });
    this.put(v, 0, 0, 0, c.yaw + Math.PI / 2).group.position.copy(R).y -= 0.015; // 品の幅を、歩く向きにそろえて、体の脇に提げる
  }

  ring(c) {
    const g = c.path.game;
    this.spread(this.use('dohyo', 'g' + g.id, c.near, { radius: 1.4 }), g.c[0], g.c[1], (g.turn * Math.PI) / 180, 1.3, 0.014, c.ground, c.z);
  }

  /**
   * 傘。右の手に持ち、motion.kasa の dir（軸の向き。人の局所）に向ける。差している間は、風の来るほう（西）へ少し傾け、
   * すれ違う人がいれば、その人と反対の側へ傾ける（傘かしげ）。後ろへは傾けすぎない（自分の額に当たる）。
   */
  umbrella(c) {
    const q = c.motion.kasa,
      { storm, season, wind } = this.env;
    this.hand(R, c, -1);
    heading(D, q.dir, c.yaw);
    if (q.open > 0.05) {
      const blow = windAt(wind, c.x, c.y, season),
        west = q.open * Math.min(0.3, 0.12 * (storm?.rain ?? 0) + 0.42 * blow);
      let ex = -west,
        ey = 0;
      for (const o of c.list) {
        if (o.i === c.i || o.i === c.path?.tsure || o.path?.tsure === c.i) continue;
        const dx = c.x - o.x,
          dy = c.y - o.y,
          d = Math.hypot(dx, dy);
        if (d > 1.9 || d < 0.05) continue;
        const k = (0.42 * q.open * smooth(Math.min(1, (1.9 - d) / 0.8))) / d;
        ex += dx * k;
        ey += dy * k;
      }
      // 自分の頭のほう（握った右の手から見て、左の後ろ）へは、少ししか傾けない（紙が頭に触れない）
      const [hl, hb] = c.path?.pair ? [0.71, 0.71] : [0.46, 0.89],
        hx = -hl * Math.cos(c.yaw) - hb * Math.sin(c.yaw),
        hy = hl * Math.sin(c.yaw) - hb * Math.cos(c.yaw),
        over = ex * hx + ey * hy - 0.21;
      if (over > 0) {
        ex -= over * hx;
        ey -= over * hy;
      }
      const long = Math.hypot(ex, ey),
        most = Math.min(1, 0.46 / (long || 1));
      D.x += ex * most;
      D.z -= ey * most;
      D.normalize();
    }
    const v = this.use('kasa', c.i, c.fine, { kind: c.who.hand === 'janome' ? 'janome' : 'ban', seed: c.i % 12 });
    v.group.position.copy(R);
    v.group.quaternion.setFromUnitVectors(UP, D).multiply(facing(Q2, c.yaw));
    v.set({ open: q.open, snow: season === 'yuki' ? 0.7 : 0 });
    if (this.audit) this.kasas?.push({ i: c.i, at: R.clone(), dir: D.clone(), open: q.open, radius: v.radius });
  }

  /** 水たまりのしぶき。跳んだ足もとに、輪になって上がる。 */
  spray(c) {
    const { k, w } = c.motion.splash;
    if (k <= 0 || k >= 1 || c.d > 45) return;
    const v = this.use('shibuki', c.i, c.near);
    this.put(v, c.x, c.y, c.z, c.yaw);
    v.set(k, w);
  }

  /** 店先の雨覆い。品を並べた店の軒から、通りへ張り出す。cover(n) は出ぐあい。 */
  awnings(mise, cover, ground) {
    const { focus } = this.env;
    mise.forEach(([x, y, yaw, width], n) => {
      const d = Math.hypot(x - focus.x, y - focus.y);
      if (d > 85) return;
      const k = cover(n);
      if (k < 0.02) return;
      const z = ground(x, y);
      if (z == null) return;
      const v = this.use('amaoi', 'mise' + n, d < 34, { width: Math.round(width * 4) / 4, seed: n % 5 });
      this.put(v, x, y, z, (yaw * Math.PI) / 180);
      v.group.scale.set(1, 1, 0.06 + 0.94 * k);
    });
  }

  /** 凧と糸と糸巻き。 */
  kite(c, id) {
    const { motion: m, path } = c,
      g = path.game,
      q = m.kite;
    this.hand(R, c, -1);
    this.hand(L, c, 1);
    const reel = this.use('itomaki', id, c.near);
    reel.group.position.copy(L);
    facing(reel.group.quaternion, c.yaw);
    const v = this.use('tako', id, true, { kind: g.kite, size: 'oo', seed: g.id % 5 });
    const base = this.floors.get(id) ?? c.z; // 凧の高さは、始めに揚げた所の地面から（駈けても、地面の凸凹で上下しない）
    this.floors.set(id, base);
    v.group.position.set(q.x, base + q.z, -q.y);
    // 表を、糸の来るほう（風上の下）へ向け、風で左右に傾く
    Z.subVectors(R, v.group.position).normalize();
    X.crossVectors(UP, Z).normalize();
    Y.crossVectors(Z, X);
    v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)).multiply(Q2.setFromAxisAngle(AHEAD, q.lean));
    v.group.updateMatrixWorld();
    v.setString(v.group.worldToLocal(A.copy(R)));
    v.group.userData.wind.forEach(({ mesh }, n) => {
      const t = this.env.wind * 5.2 + n * 1.3;
      mesh.rotation.set(0.35 + 0.75 * q.w + 0.2 * Math.sin(t), 0, 0.22 * Math.sin(t * 0.8 + 1));
    });
  }

  /** 羽子板と羽根。 */
  volley(c, id) {
    const { motion: m, path, near } = c,
      g = path.game;
    this.hand(R, c, -1);
    heading(D, m.blade, c.yaw);
    // 板の面（+z）を、打つ向きへ向ける
    const v = this.use('hagoita', id + ':' + g.order, near, { seed: (g.id + g.order) % 4 });
    this.stand(v, R, D, c.yaw);
    const q = hane(g, m.t);
    const hit = this.audit && q.p && nearHit(g, m.t);
    if (hit && hit.who === g.order && Math.abs(hit.since) < 0.013) {
      v.group.updateMatrixWorld();
      const at = v.group.localToWorld(A.set(0, 0.25, 0));
      this.audit.push(['打つ瞬間の羽根と羽子板', Math.hypot(at.x - q.p[0], at.y - c.z - q.p[2], at.z + q.p[1])]);
    }
    if (q.held === g.order) {
      // 左の手の上（拾ったあと・打ち出す前）
      this.hand(L, c, 1);
      const b = this.use('hane', id, near);
      const rise = q.u > -0.3 && q.u < 0 ? (q.u + 0.3) / 0.3 : 0;
      b.group.position.copy(L).y += 0.03 + 0.12 * rise;
      b.group.quaternion.identity();
    } else if (g.order === 0 && q.p) {
      const b = this.use('hane', id, near);
      b.group.position.set(q.p[0], c.z + q.p[2], -q.p[1]);
      // 重い黒い玉が先、羽が後ろ
      D.set(-q.v[0], -q.v[2], q.v[1]).normalize();
      if (q.down) D.set(0.8, 0.45, 0.4).normalize();
      b.group.quaternion.setFromUnitVectors(UP, D);
    }
  }

  /** 火消しごっこの、まとい・はしご・鳶口。 */
  brigade(c, who) {
    const { path, motion: m, near } = c;
    this.hand(R, c, -1);
    if (path.gear === 'tobi') {
      const up = m.raise ?? 0;
      heading(D, [0.05, 0.86 + 0.1 * up, -0.5 + 0.62 * up], c.yaw);
      this.stand(this.use('tobi', who, near), R, D, c.yaw);
      return;
    }
    this.hand(L, c, 1);
    if (path.gear === 'matoi') {
      // 柄は、下の左手から上の右手へ
      D.subVectors(R, L);
      const apart = D.length();
      const v = this.use('matoi', who, near, { seed: path.game.id % 2 });
      this.stand(v, A.addVectors(L, R).multiplyScalar(0.5), D.normalize(), c.yaw, m.spin ?? 0);
      if (this.audit) this.audit.push(['まといの柄と両手', Math.abs(apart - 0.353 * path.k)]);
      return;
    }
    // はしごは、両肩に寝かせて担ぐ。首は、横木の間に入る。手は左右の竪木を握る
    const v = this.use('hashigo', who, near);
    A.addVectors(L, R).multiplyScalar(0.5);
    X.subVectors(L, R).normalize(); // 体の左
    heading(D, [0, 0, 1], c.yaw);
    Y.crossVectors(D, X).normalize();
    Z.crossVectors(X, Y); // はしごの長い向き（前）
    v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Z, Y.crossVectors(X, Z)));
    const reach = 0.222 * path.k + 0.5365; // 手の、はしごの下の端からの長さ
    v.group.position.copy(A).addScaledVector(Z, -reach);
    if (this.audit) {
      const rail = 0.126 - (0.019 * reach) / 1.25;
      this.audit.push(['はしごの竪木と手', Math.abs(L.distanceTo(R) / 2 - rail)]);
    }
  }

  /** 握りが原点・+y が先の棒を、手の点に、世界の向き dir へ立てる。 */
  stand(v, at, dir, yaw, spin = 0) {
    v.group.position.copy(at);
    heading(X, [1, 0, 0], yaw);
    Z.crossVectors(X, dir).normalize();
    X.crossVectors(dir, Z);
    v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, dir, Z));
    if (spin) v.group.quaternion.multiply(Q2.setFromAxisAngle(UP, spin));
  }

  /** あやとり: 2 人の指の先を控え、そろったら糸を張る。 */
  string(c, id) {
    const { path, spec } = c,
      tips = tipsOf(spec);
    const p = posed(tips, spec, c.build, c.motion, c.id, c.scale);
    const pair = this.fingers.get(id) || this.fingers.set(id, []).get(id);
    pair[path.game.order] = [0, 1, 2, 3].map((k) => toWorld(new THREE.Vector3(), p, k, c)); // 右の親指・人さし指、左の親指・人さし指
    if (!pair[0] || !pair[1]) return;
    const q = passing(c.motion.t),
      a = pair[q.holder],
      b = pair[1 - q.holder];
    // 取る子は向かい側にいるので、左右が入れ替わる
    const at = [b[2], b[3], b[0], b[1]].map((v, k) => a[k].clone().lerp(v, q.move));
    const [ra, rb, la, lb] = at,
      between = (u, v, k) => u.clone().lerp(v, k);
    const shape = q.n % 3;
    let lines;
    if (shape === 0) lines = [[ra, la], [rb, lb], [between(ra, la, 0.33), between(rb, lb, 0.33)], [between(ra, la, 0.67), between(rb, lb, 0.67)], [ra, rb], [la, lb]];
    else if (shape === 1) lines = [[ra, lb], [rb, la], [ra, la], [rb, lb], [ra, rb], [la, lb]];
    else {
      const low = between(between(ra, la, 0.5), between(rb, lb, 0.5), 0.5).add(A.set(0, -0.055, 0));
      lines = [[ra, low], [la, low], [rb, low], [lb, low], [rb, lb], [ra, la]];
    }
    this.use('ito', id, true).set(lines);
  }

  /** 水鉄砲と、飛ぶ水。 */
  squirt(c, who) {
    const { motion: m, near } = c;
    this.hand(R, c, -1);
    this.hand(L, c, 1);
    // 左の手で竹の筒を、右の手で後ろの突き棒を握る。右の手の近さの分だけ、突き棒が入る
    const gap = D.subVectors(L, R).length();
    D.divideScalar(gap || 1);
    const v = this.use('mizudeppo', who, near);
    v.set({ push: Math.min(1, Math.max(0, (0.355 - gap) / 0.195)) });
    this.aim(v, L, D);
    if (this.audit && m.squirt != null) this.audit.push(['水鉄砲の突き棒と右手', Math.abs(gap + v.grips.plunger.z)]);
    if (m.squirt != null && c.d < 45) {
      const w = this.use('uchimizu', who, near, { height: 0.85, seed: 1 });
      v.group.updateMatrixWorld();
      w.group.position.copy(v.group.localToWorld(A.copy(v.mouth)));
      facing(w.group.quaternion, Math.atan2(D.x, -D.z));
      w.group.scale.set(0.2, 0.55, 1.12);
      w.set(m.squirt);
    }
  }

  /**
   * 地面に敷く物（土俵の輪・莚・濡れた面）を、地面の傾きに沿わせて置く。r は大きさ（半径）、up は地面から浮かせる高さ。
   * まわり 8 か所と、まん中の高さから面を決め、いちばん出っ張った所より上に置く（起伏に埋もれない）。同じ所では、1 度だけ測る。
   */
  spread(v, x, y, yaw, r, up, ground, z) {
    const key = [x.toFixed(2), y.toFixed(2), r].join();
    let bed = this.beds.get(key);
    if (!bed) {
      const at = (dx, dy) => ground(x + dx, y + dy) ?? z;
      const rim = Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI * i) / 4,
          dx = r * Math.sin(a),
          dy = r * Math.cos(a);
        return [dx, dy, at(dx, dy)];
      });
      const mean = rim.reduce((q, p) => q + p[2], 0) / 8,
        gx = rim.reduce((q, p) => q + p[0] * p[2], 0) / (4 * r * r),
        gy = rim.reduce((q, p) => q + p[1] * p[2], 0) / (4 * r * r); // 東・北への傾き（最小二乗）
      const bump = Math.max(at(0, 0) - mean, ...rim.map(([dx, dy, h]) => h - (mean + gx * dx + gy * dy)));
      bed = { h: mean + Math.min(0.06, Math.max(0, bump)), up: new THREE.Vector3(-gx, 1, gy).normalize() };
      if (this.beds.size > 400) this.beds.clear();
      this.beds.set(key, bed);
    }
    world(v.group.position, x, y, bed.h + up);
    v.group.quaternion.setFromUnitVectors(UP, bed.up).multiply(facing(Q2, yaw));
    return v;
  }

  /** 1 人ぶんの持ち物・置いてある物。c = { i, spec, motion, id, build, x, y, z（足もと）, yaw（体の向き）, scale, near, d, path, ground }。 */
  carry(c) {
    const { path, motion } = c;
    if (c.act === 'kasa') this.umbrella(c);
    else if (motion.maki) this.sprinkle(c);
    else if (c.role === 'yomawari') this.watch(c);
    else if (c.act === 'chochin') this.lantern(c, lampOf(c.role) || 'yumihari');
    else if (path?.game && (!motion.off || motion.motsu)) this.play(c); // motsu: 夕立で軒へ入る間も、道具を持っている組
    else if (TOTE.has(c.act)) this.tote(c);
    else if (path?.game?.kind === 'sumo' && path.game.order === 0) this.ring(c); // 土俵の輪は、子がいなくても残る
    if (motion.splash) this.spray(c);
    if (path?.bench) {
      const [x, y, yaw] = path.bench;
      this.put(this.use('endai', c.i, c.near, { seed: c.i % 3 }), x, y, c.z, (yaw * Math.PI) / 180);
    }
  }
}
/** 点 a から b まで、たるんだ縄を n 本に分けた [始め, 終わり] の並び。drop は、まん中の下がり（m）、side は横のうねり。 */
function slack(a, b, n, drop, side = 0.02) {
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n,
      p = a.clone().lerp(b, k);
    p.y -= 4 * drop * k * (1 - k);
    p.x += side * Math.sin(k * 7);
    p.z += side * Math.sin(k * 9 + 1) * (i && i < n ? 1 : 0);
    if (i === 0 || i === n) p.copy(i ? b : a);
    return p;
  });
  return pts.slice(1).map((p, i) => [pts[i], p]);
}
const TOTE = new Set(['hasamibako', 'yari', 'toshidama', 'kaimono']);
// あやとりの指の先（figure_town.js の workArm の string の指）: 右の親指・人さし指、左の親指・人さし指
const tipSets = new WeakMap();
function tipsOf(spec) {
  let t = tipSets.get(spec);
  if (!t) {
    t = [-1, 1].flatMap((side) =>
      [-1, 1].map((d) => {
        const [x, y, z] = spec.grips?.[side] || spec.hands[side].hand;
        return { part: spec.hands[side].part || 'body', side, at: [(x + d * 0.041) * spec.h, (y + 0.092) * spec.h, (z + 0.017) * spec.h] };
      }),
    );
    tipSets.set(spec, t);
  }
  return t;
}
// 形の作り方で、返り値が Group そのもの・{ group }・{ mesh } とまちまちなので、{ group, … } にそろえる
// 地面に敷く薄い物と、手前へ寄せて描く度合い。道の面は、遠くでちらつかないように少し手前へ寄せて描いてある（materials.js の
// polygonOffset -2）ので、薄い物はもう少し寄せないと、道の下に隠れる。莚の上の道具は、莚よりさらに手前。
const LAID = { mushiro: -3, dohyo: -3, wet: -3, kisago: -4, tama: -4, mamagoto: -5 };
function layFlat(group, bias) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (bias === -3) o.castShadow = false; // 薄い面が自分に影を落とすと、縞になる
    Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: bias, polygonOffsetUnits: bias });
  });
}
const unify = (v) => (v.isObject3D ? { group: v } : v.group ? v : { ...v, group: v.mesh });
