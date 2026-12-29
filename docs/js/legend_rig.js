// 腕の動く人（three.js）。伝説の人が、道具を手で持つための骨組み。
//
// 町の人（figure.js）と同じ体・着物・袖で、腕だけを、肩・肘・手首で曲げる。手の行き先（世界の点か、体の局所の点）を決めると、
// 肘の位置を計算して、手がそこへ届く。町の人のしぐさ（people_roles.js の ACTS）は、決まった形の腕を往復させる作りで、
// 道具の動きに手を合わせることができないので、伝説の人だけ、この骨組みを使う。
//
// 使い方:
//   const f = rigFigure({ role: 'chonin', id: 21, seed: 1 });          // 引数は townFigure と同じ
//   c.put(f.group, x, y, 0, yaw, true);                                 // 1. 人を置く
//   hoe.position.set(…); hoe.rotation.set(…);                           // 2. 道具を置く（f.group の子でも、世界に置いてもよい）
//   f.set({ travel, stride, bow, hands: f.grab(hoe) });                 // 3. 姿勢を決める。grab は、道具の握る所（userData.grips）を、右手・左手の行き先にする
// 手に付けて動かす物（提灯・撥・筆など）は、手の行き先を決めてから f.carry(prop) で、握る所を手に合わせて置く。
//
// 体の局所の座標: 足もとが原点・前が +z・上が +y・**右手が −x**・左手が +x。長さは m。
import * as THREE from 'three';

import { ARM, BUILDS, SKINS } from './figure.js';
import { FigureMesh } from './figure_mesh.js';
import { fistHand, flatHand, pinchHand } from './legend_hands.js';
import { townFigure } from './legend_kit.js';

const V = (a) => new THREE.Vector3(...a);
const TAU = Math.PI * 2;
const WRIST = 0.061; // 手首から、握った手のまん中まで（m。身長の係数 1）
const HANDS = { fist: fistHand, flat: flatHand, pinch: pinchHand };
const UP = new THREE.Vector3(0, 1, 0);

const handGeo = new Map();
function handGeometry(kind, side, skin, detail) {
  const key = `${kind}/${side}/${skin}/${detail}`;
  let g = handGeo.get(key);
  if (!g) {
    const m = new FigureMesh(detail);
    HANDS[kind](m, side, skin);
    g = m.geometry();
    handGeo.set(key, g);
  }
  return g;
}

/** a から b へ向ける、いちばん小さい回し。 */
const swing = (a, b) => new THREE.Quaternion().setFromUnitVectors(a, b);

/**
 * 肩 S から、手首 W へ届く肘の位置。長さは L1（上腕）・L2（前腕）。pole のほうへ肘を曲げる。
 * 届かないときは、腕を 12% まで伸ばし、残りは届かない長さ gap として返す。
 */
export function solveArm(S, W, L1, L2, pole) {
  const d = W.clone().sub(S);
  let dist = d.length() || 1e-6;
  const dir = d.multiplyScalar(1 / dist);
  const full = (L1 + L2) * 0.998;
  const stretch = Math.min(1.12, Math.max(1, dist / full));
  const reach = Math.min(dist, full * stretch);
  const gap = dist - reach;
  const l1 = L1 * stretch, l2 = L2 * stretch;
  dist = Math.max(reach, Math.abs(l1 - l2) + 0.01);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (p.lengthSq() < 1e-6) p.set(0, -1, 0).addScaledVector(dir, dir.y);
  p.normalize();
  const E = S.clone().addScaledVector(dir, a).addScaledVector(p, h);
  return { E, W: S.clone().addScaledVector(dir, reach), gap, stretch };
}

/** 手を合わせて拝む手（w 0〜1）。y・z は、合わせた手の高さと前後（身長 1.6 m くらいの人の、立ったときの胸の前）。礼をしても、座っても、胸の前に付いて行く。 */
export const pray = (w = 1, y = 1.13, z = 0.25) => ({
  R: { p: [0, y, z], axis: [0, 0, -1], n: [-1, 0, 0], hold: 'flat', w, chest: true },
  L: { p: [0, y, z], axis: [0, 0, -1], n: [1, 0, 0], hold: 'flat', w, chest: true },
});

/**
 * ひらいた手（hold 'flat'）を、指の先の向き fingers と、手のひらが向くほう palm で書く（体の局所）。side = -1 右手・1 左手。
 * axis（親指の側）と n を、じかに書くと、手のひらが裏返りやすい。膝に置く・口もとを覆う・差し伸べる手は、これで書く。
 */
export function openHand(side, p, fingers, palm, { w = 1, chest = false } = {}) {
  const f = V(fingers).normalize(), n = V(palm);
  n.addScaledVector(f, -n.dot(f)).normalize().negate();
  return { p, axis: f.cross(n.clone().multiplyScalar(side)), n, hold: 'flat', w, chest };
}

/**
 * 台本の人（legend_core.js の walker の返り値 s）を、舞台に置いて、歩かせる。motion は、上に重ねる姿勢（bow・hands など）。
 * 道具を世界に置いてから手を伸ばすときは、place → 道具を置く → f.set の順に、分けて呼ぶ。
 */
export function place(f, s, c, lz = 0) {
  c.put(f.group, s.x, s.y, lz, s.yaw, true);
}
export function act(f, s, motion = {}) {
  f.set({ travel: s.travel, stride: s.stride, run: s.run, ...motion });
}

const hangQ = new THREE.Quaternion(), hangV = new THREE.Vector3(), hangE = new THREE.Euler();
/** 吊り下げた物（提灯の胴など）を、持つ棒の傾きにかかわらず、まっすぐ下へ垂らす。sx・sz は、揺れ（ラジアン。前後・左右）。棒を置いたあとに呼ぶ。 */
export function hang(o, sx = 0, sz = 0) {
  o.parent.updateWorldMatrix(true, false);
  o.parent.getWorldQuaternion(hangQ);
  hangV.set(0, 0, 1).applyQuaternion(hangQ);
  const yaw = Math.atan2(hangV.x, hangV.z);
  o.quaternion.setFromEuler(hangE.set(sx, yaw, sz, 'YXZ')).premultiply(hangQ.invert());
}

/**
 * 腕の動く人。返り値は townFigure と同じ { group, mesh, spec, set } に、次を足した物（skin で、手の色を変えられる）:
 * - set(motion) の motion.hands = { R, L }。それぞれ { p, axis, hold, n, w, pole }（体の局所の座標）。
 *     p    握った手のまん中が行く点（Vector3 か [x, y, z]）
 *     axis 棒の向き（親指の側。無ければ、手なりに）
 *     hold 'fist'（既定。握る）・'flat'（手のひらを当てる。n = 触れる面の外向きの法線）・'pinch'（つまむ）
 *     w    0〜1。手を伸ばす途中（0 は、歩くときの腕のまま。1 で届く）
 *     pole 肘を向けるほう（無ければ、下・外）
 *     chest true なら、p・axis・n は「まっすぐ立ったときの体」の座標。礼・前かがみ・座る姿勢に、胸と一緒に付いて行く（拝む手・膝に置く手・胸に抱える物）
 *     slide [負, 正]（m）。棒を握る手が届かないとき、棒にそって、この範囲で滑らせて届かせる（鍬・槍・棹など）
 *   書かなかった手は、町の人と同じく、歩みに合わせて振る。
 * - grab(prop, { R: 'right', L: 'left' }, w) → hands。道具の userData.grips の、名前の付いた所へ、手を伸ばす。
 *     名前の代わりに { p, axis, hold, slide }（道具の座標）も渡せる。w は { R, L } で別々にもできる。
 * - carry(prop, 'R', grip) … set のあとに呼ぶ。握る所が手に来るように、道具を置く（道具は f.group の子にしておく）。
 * - R・L … 手の Object3D（手の座標: 原点 = 握りのまん中・+y = 親指の側・+z = 拳の先）。物を子に付けると、手と一緒に動く。
 * - gap … { R, L } 手が届かなかった長さ（m。0 なら届いている。点検に使う）
 * - joints … { R, L } それぞれ { S 肩, E 肘, W 手首, H 手のまん中 }（体の局所の Vector3。set のたびに変わる）。大袖・領巾のように、腕に付いて垂れる物を作るときに読む
 */
export function rigFigure(o) {
  const f = townFigure({ ...o, rig: true });
  const { spec, group, mesh } = f;
  const geo = mesh.geometry, base = f.base;
  const k = spec.h, seed = o.seed ?? 0, build = BUILDS[seed], id = o.id ?? 0, detail = o.detail ?? true, tone = o.skin ?? SKINS[seed];
  const parts = geo.userData.parts, rest = base.attributes.position.array, restN = base.attributes.normal.array;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  nor.setUsage(THREE.DynamicDrawUsage);
  const scale = (p, s) => V([s * p[0] * k * build, p[1] * k, p[2] * k]);
  const arms = [[-1, 'R'], [1, 'L']].map(([side, key]) => {
    const find = (name) => {
      const j = parts.findIndex((q) => q.name === name && q.side === side);
      return [parts[j].start / 3, (parts[j + 1]?.start ?? rest.length) / 3];
    };
    const S0 = scale(ARM.shoulder, side), E0 = scale(ARM.elbow, side), W0 = scale(ARM.wrist, side), H0 = scale(ARM.hand, side);
    const hand = new THREE.Mesh(handGeometry('fist', side, tone, detail), mesh.material);
    hand.castShadow = true;
    hand.name = `hand${key}`;
    const node = new THREE.Group();
    node.name = key;
    hand.scale.setScalar(k);
    node.add(hand);
    group.add(node);
    return {
      side, key, sleeve: find('rigSleeve'), fore: find('rigFore'), S0, E0, W0, H0, hand, node,
      L1: E0.distanceTo(S0), L2: W0.distanceTo(E0), dU0: E0.clone().sub(S0).normalize(), dF0: W0.clone().sub(E0).normalize(),
      bones: { upper: new THREE.Matrix4(), fore: new THREE.Matrix4() },
    };
  });
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const bound = []; // 腕に付けた物（具足の袖・籠手）
  const vec = (p) => (p.isVector3 ? p : V(p));
  const plain = f.set;

  /** 部位の頂点を、骨の回しと位置で置く（at0 を at へ。回しは q）。 */
  function skin([a, b], at0, at, q, above = null) {
    for (let i = a; i < b; i++) {
      const y = rest[i * 3 + 1];
      if (above !== null && y < above) continue;
      v.set(rest[i * 3], y, rest[i * 3 + 2]).sub(at0).applyQuaternion(q).add(at);
      n.set(restN[i * 3], restN[i * 3 + 1], restN[i * 3 + 2]).applyQuaternion(q);
      pos.setXYZ(i, v.x, v.y, v.z);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }

  f.gap = { R: 0, L: 0 };
  f.joints = Object.fromEntries(['R', 'L'].map((key) => [key, { S: new THREE.Vector3(), E: new THREE.Vector3(), W: new THREE.Vector3(), H: new THREE.Vector3() }]));
  group.userData.rig = f; // 点検（手が届いているか）に使う
  f.set = (motion = {}) => {
    plain(motion.run ? { ...motion, play: true, speed: 0 } : motion); // 走る: 膝を上げ、前へ傾く（gait.js の走る形）
    const amount = motion.stride ?? 0, gesture = motion.gesture ?? 0;
    const cycle = motion.run ? 1.17 : (spec.legs ? 1.22 : 1.02) * k;
    const phase = (motion.travel ?? 0) / cycle + id * 0.371;
    const wide = motion.run ? 1.9 : 1;
    for (const A of arms) {
      const { side, key, sleeve, fore } = A;
      // 肩の位置と、胴の向き（体の姿勢を付けたあとの、印の 3 点から）
      const i0 = sleeve[0];
      const S = new THREE.Vector3().fromBufferAttribute(pos, i0);
      const up = new THREE.Vector3().fromBufferAttribute(pos, i0 + 1).sub(S).normalize();
      const fwd = new THREE.Vector3().fromBufferAttribute(pos, i0 + 2).sub(S);
      fwd.addScaledVector(up, -fwd.dot(up)).normalize();
      const sideV = new THREE.Vector3().crossVectors(up, fwd); // 左手の側（+x）
      const torso = q0.setFromRotationMatrix(m4.makeBasis(sideV, up, fwd)).clone();
      // 町の人と同じ、腕の振り（歩み）と、片手を上げるしぐさ
      const angle = -side * amount * 0.39 * wide * Math.cos(TAU * phase) - gesture * (side === 1 ? 0.97 : 0.19);
      const turn = new THREE.Quaternion().setFromAxisAngle(X.set(1, 0, 0), angle);
      const still = (p) => v.copy(p).sub(A.S0).applyQuaternion(turn).applyQuaternion(torso).add(S).clone();
      const E1 = still(A.E0), W1 = still(A.W0), H1 = still(A.H0);
      if (motion.run) { // 走る腕は、肘を曲げて振る
        const bend = new THREE.Quaternion().setFromAxisAngle(sideV, -1.15 * amount);
        for (const p of [W1, H1]) p.sub(E1).applyQuaternion(bend).add(E1);
      }
      const g = motion.hands?.[key];
      const w = g ? g.w ?? 1 : 0;
      const kind = g && w > 0.35 ? g.hold || 'fist' : 'fist';
      // 手なりの向き: 親指が前・少し内
      const thumb0 = fwd.clone().multiplyScalar(0.9).addScaledVector(up, 0.35).addScaledVector(sideV, -side * 0.25).normalize();
      let H = H1, axis = thumb0, flatN = null, pole = E1.clone().sub(S).normalize();
      if (g) {
        const target = vec(g.p).clone();
        const turned = (a) => { const q = vec(a).clone().normalize(); return g.chest ? q.applyQuaternion(torso) : q; };
        if (g.chest) target.sub(A.S0).applyQuaternion(torso).add(S);
        if (g.slide && g.axis) {
          // 棒にそって、届く所まで滑らせる（いちばん少ない滑り）
          const a = turned(g.axis), r = (A.L1 + A.L2 + WRIST * k) * 0.95;
          const q = target.clone().sub(S), b = q.dot(a), c0 = q.lengthSq() - r * r;
          if (c0 > 0) {
            const root = Math.sqrt(Math.max(0, b * b - c0));
            const pick = [-b + root, -b - root].sort((x, y) => Math.abs(x) - Math.abs(y))[0];
            target.addScaledVector(a, THREE.MathUtils.clamp(pick, g.slide[0], g.slide[1]));
          }
        }
        if (kind === 'flat' && g.n) { flatN = turned(g.n); target.addScaledVector(flatN, 0.016 * k); }
        H = H1.clone().lerp(target, w);
        if (g.axis) axis = thumb0.clone().lerp(turned(g.axis), w).normalize();
        // 肘は、下・外・少し後ろへ。手が肩より高いときは、外・前へ
        const high = THREE.MathUtils.smoothstep(H.y - S.y, -0.05 * k, 0.3 * k);
        const auto = sideV.clone().multiplyScalar(side * (0.55 + 0.35 * high)).addScaledVector(up, -0.8 + 0.65 * high).addScaledVector(fwd, -0.35 + 0.6 * high);
        const want = g.pole ? vec(g.pole).clone() : auto;
        pole = pole.lerp(want.normalize(), w).normalize();
      }
      // 手の向き（+y = 棒の向き・+z = 前腕の先の向き）と、手首の位置。前腕の向きと互いに決まるので、3 度くり返す
      let dF = H.clone().sub(S).normalize(), W = W1, E = E1, gap = 0, stretch = 1;
      for (let r = 0; r < 3; r++) {
        if (flatN && w > 0.35) {
          X.copy(flatN).multiplyScalar(side);
          Y.copy(axis).addScaledVector(X, -axis.dot(X));
          if (Y.lengthSq() < 1e-4) Y.copy(up).addScaledVector(X, -up.dot(X));
          Y.normalize();
          Z.crossVectors(X, Y);
        } else {
          Y.copy(axis);
          Z.copy(dF).addScaledVector(Y, -dF.dot(Y));
          if (Z.lengthSq() < 0.03) Z.addScaledVector(fwd, 0.5).addScaledVector(up, 0.2).addScaledVector(Y, -(fwd.dot(Y) * 0.5 + up.dot(Y) * 0.2));
          Z.normalize();
          X.crossVectors(Y, Z);
        }
        W = H.clone().addScaledVector(Z, -WRIST * k);
        ({ E, W, gap, stretch } = solveArm(S, W, A.L1, A.L2, pole));
        dF = W.clone().sub(E).normalize();
      }
      f.gap[key] = w > 0.98 ? gap : 0;
      void stretch;
      const dU = E.clone().sub(S).normalize();
      // 上腕: まず前後に振り上げ（胴の横の軸のまわり）、残りを、いちばん小さい回しで合わせる（真上へ上げても、ねじれが飛ばない）
      const d0 = A.dU0.clone().applyQuaternion(torso);
      const th = (d) => Math.atan2(d.dot(fwd), -d.dot(up));
      const lift = new THREE.Quaternion().setFromAxisAngle(sideV, th(d0) - th(dU));
      const qU = swing(d0.clone().applyQuaternion(lift), dU).multiply(lift).multiply(torso);
      const qF = swing(A.dF0.clone().applyQuaternion(qU), dF).multiply(qU);
      // 袖: 肘より上は上腕と一緒に、肘より下は、肘から真下へ垂れる（重さで垂れるので、腕を上げても横へ突き出さない）
      skin(sleeve, A.S0, S, qU);
      const hang = swing(up, UP).multiply(torso);
      for (let i = sleeve[0] + 3; i < sleeve[1]; i++) {
        const y = rest[i * 3 + 1];
        if (y > A.E0.y) continue;
        v.set(rest[i * 3], y, rest[i * 3 + 2]).sub(A.E0).applyQuaternion(hang).add(E);
        n.set(restN[i * 3], restN[i * 3 + 1], restN[i * 3 + 2]).applyQuaternion(hang);
        pos.setXYZ(i, v.x, v.y, v.z);
        nor.setXYZ(i, n.x, n.y, n.z);
      }
      skin(fore, A.E0, E, qF);
      // 手
      const gk = handGeometry(kind, side, tone, detail);
      if (A.hand.geometry !== gk) A.hand.geometry = gk;
      const at = W.clone().addScaledVector(Z, WRIST * k);
      A.node.position.copy(at);
      const J = f.joints[key];
      J.S.copy(S); J.E.copy(E); J.W.copy(W); J.H.copy(at);
      A.node.quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
      A.bones.upper.compose(S, qU, X.set(1, 1, 1)).multiply(m4.makeTranslation(-A.S0.x, -A.S0.y, -A.S0.z));
      A.bones.fore.compose(E, qF, X.set(1, 1, 1)).multiply(m4.makeTranslation(-A.E0.x, -A.E0.y, -A.E0.z));
    }
    pos.needsUpdate = nor.needsUpdate = true;
    for (const b of bound) b();
  };

  /** 腕に付ける物（腕を下ろした形で作ったメッシュ。具足の袖・籠手など）を、上腕と前腕に分けて付いて行かせる。 */
  f.bindArm = (piece, side) => {
    const A = arms[side < 0 ? 0 : 1];
    const g = piece.geometry, p = g.attributes.position, q = g.attributes.normal;
    const p0 = p.array.slice(), n0 = q ? q.array.slice() : null;
    const nm = new THREE.Matrix3();
    bound.push(() => {
      for (const [bone, up] of [[A.bones.upper, true], [A.bones.fore, false]]) {
        nm.setFromMatrix4(bone);
        for (let i = 0; i < p.count; i++) {
          if ((p0[i * 3 + 1] > A.E0.y) !== up) continue;
          v.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]).applyMatrix4(bone);
          p.setXYZ(i, v.x, v.y, v.z);
          if (n0) { n.set(n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]).applyMatrix3(nm); q.setXYZ(i, n.x, n.y, n.z); }
        }
      }
      p.needsUpdate = true;
      if (q) q.needsUpdate = true;
    });
  };

  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  /** 道具の座標 → 体の局所の座標。 */
  function toBody(prop) {
    if (prop.parent === group) {
      prop.updateMatrix();
      return rel.copy(prop.matrix);
    }
    group.updateWorldMatrix(true, false);
    prop.updateWorldMatrix(true, false);
    return rel.copy(inv.copy(group.matrixWorld).invert()).multiply(prop.matrixWorld);
  }
  const gripOf = (prop, name) => {
    const g = prop.userData.grips?.find((q) => q.name === name);
    if (!g) throw new Error(`握る所 ${name} が無い（ある物: ${(prop.userData.grips || []).map((q) => q.name).join('・')}）`);
    return g;
  };
  f.grab = (prop, map = { R: 'right', L: 'left' }, w = 1) => {
    const m = toBody(prop), out = {};
    for (const key of ['R', 'L']) {
      if (!map[key]) continue;
      const g = typeof map[key] === 'string' ? gripOf(prop, map[key]) : map[key];
      out[key] = {
        p: g.p.clone().applyMatrix4(m), axis: g.axis?.clone().transformDirection(m), n: g.n?.clone().transformDirection(m), hold: g.hold || 'fist', slide: g.slide,
        w: typeof w === 'number' ? w : w[key] ?? 1,
      };
    }
    return out;
  };
  f.carry = (prop, key = 'R', name = 'right') => {
    const g = typeof name === 'string' ? gripOf(prop, name) : name;
    const A = arms[key === 'R' ? 0 : 1];
    if (prop.parent !== group) group.add(prop);
    // 道具の中の、握る所の座標（+y = axis）を、手の座標に重ねる
    const y = g.axis.clone().normalize(), z = new THREE.Vector3(0, 0, 1);
    if (g.fore) z.copy(g.fore);
    z.addScaledVector(y, -z.dot(y));
    if (z.lengthSq() < 1e-4) z.set(0, -1, 0).addScaledVector(y, y.y); // 前へ向けて持つ棒（提灯の柄など）: 道具の下が、拳の先（下げた腕の先）
    z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    m4.makeBasis(x, y, z).setPosition(g.p).invert();
    A.node.updateMatrix();
    rel.copy(A.node.matrix).multiply(m4);
    rel.decompose(prop.position, prop.quaternion, v);
  };
  [f.R, f.L] = arms.map((A) => A.node);
  f.set({});
  return f;
}
