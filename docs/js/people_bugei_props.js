// 武芸の稽古と馬場の道具を、画面に出す（three.js）。形は buke_props.js、動きは people_bugei.js が決め、ここは置くだけ。
//
// 動きの側が姿の値に入れる物:
//   tools  手に持つ道具の並び [{ kind: MAKE の名前, p, d, y, scale, opt, grips: [右, 左]（柄の上の、手までの長さ。点検用）, name }]。p・d・y は人の局所（people_bugei_kata.js）
//   muchi  鞭 { p, d }（人の局所）か { k, flick }（馬上の人の右の手）   uma・steed  馬の体（手綱と縄の先の、轡の所を求める）   hiki  馬を引く縄の相手
import * as Finish from './shiage_props.js';
import * as THREE from 'three';
import * as BUKE from './buke_props.js';
import { out } from './people_koyomi.js';
import { FigureMesh, textile } from './figure_mesh.js';
import { posed } from './gait.js';
import { horse } from './horse.js';
import { hoofPoint, steedPoint, umaPoint } from './people_uma.js';
import { FLOOR, HOSHIKUSA, TUB, bobaAt, bobaUma } from './people_bugei_umaya.js';
import { HAKO } from './people_bugei_wana.js';
import { makiAt, shaftAt } from './people_bugei_yumi.js';
import { Parts, node } from './street_props.js';

const UP = new THREE.Vector3(0, 1, 0);
const V = () => new THREE.Vector3();
const A = V(),
  B = V(),
  X = V(),
  Y = V(),
  Z = V(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion();

// ---- 形 ----
/** ひも（手綱・引き縄）。点の並びを、細い筒でつなぐ。 */
function makeHimo({ detail = true, count = 8, r = 0.009, color = 0xd9cfb6 } = {}) {
  const group = node(),
    mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, detail ? 5 : 3), new THREE.MeshLambertMaterial({ color }), count);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  group.add(mesh);
  return {
    group,
    /** lines = [[点, 点, …], …]（世界の座標）。 */
    set(lines) {
      let n = 0;
      for (const pts of lines)
        for (let i = 1; i < pts.length && n < count; i++, n++) {
          A.copy(pts[i - 1]);
          B.copy(pts[i]);
          const l = A.distanceTo(B) || 1e-4;
          Q.setFromUnitVectors(UP, Z.subVectors(B, A).divideScalar(l));
          mesh.setMatrixAt(n, M.compose(X.addVectors(A, B).multiplyScalar(0.5), Q, Y.set(1, l, 1)));
        }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
/** 馬場の縁の埒（丸太の低い柵）。原点は、まん中の足もと。長いほうが x。形の係の物が無いので、ここで小さく作った仮の形。 */
function makeRachi({ detail = true, length = 4, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    wood = [0x7a5f42, 0x86694a, 0x6d553c][seed % 3],
    n = Math.max(1, Math.round(length / 1.35));
  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + (length * i) / n;
    m.rod(wood, [x, -0.1, 0], [x + 0.012 * ((i % 2) - 0.5), 0.96, 0.01], 0.046, 0.038, detail ? 6 : 3);
  }
  for (const [y, z] of [[0.86, 0.045], [0.45, -0.045]])
    for (let i = 0; i < Math.ceil(length / 2.1); i++) {
      const a = -length / 2 - 0.12 + 2.1 * i,
        b = Math.min(length / 2 + 0.12, a + 2.25);
      m.rod(0x8f7350, [a, y + 0.012 * (i % 2), z], [b, y - 0.008, z], 0.034, 0.028, detail ? 6 : 3);
    }
  if (detail) for (let i = 0; i <= n; i++) Finish.lash(m, -length / 2 + length * i / n, i);
  m.add(group);
  return { group };
}

/** 鞍を外した馬（御厩）。造形の担当の馬（horse.js）を描かせ、鞍の始まり（最初の strip）から後を捨てる。原点は足もとの真ん中、前が +z。 */
class Bare extends FigureMesh {
  strip() {
    this.done = true;
  }
  rod(...q) {
    if (!this.done) super.rod(...q);
  }
}
let hide = null;
function makeUma({ detail = true, seed = 0 } = {}) {
  const m = new Bare(detail);
  horse(m, 0, 0, seed, true);
  const g = m.geometry(),
    rest = g.attributes.position.array.slice(),
    { parts } = g.userData,
    p = [0, 0, 0];
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  g.boundingSphere.radius += 0.6;
  hide ||= new THREE.MeshLambertMaterial({ vertexColors: true, map: textile() });
  const mesh = new THREE.Mesh(g, hide),
    group = node();
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return {
    group,
    /** s は people_uma.js の restless の返り値。 */
    set(s) {
      const pos = g.attributes.position.array;
      parts.forEach(({ name, side, rest: offset, start }, n) => {
        const end = parts[n + 1]?.start ?? rest.length,
          front = offset > 0,
          lift = name === 'hoof' ? (s.hooves?.[(side > 0 ? 1 : 0) + (front ? 0 : 2)] ?? 0) : 0;
        for (let a = start; a < end; a += 3) {
          if (name === 'hoof') {
            const [y, z] = lift ? hoofPoint(front, lift, 0, rest[a + 1], rest[a + 2]) : [rest[a + 1], rest[a + 2]];
            pos[a] = rest[a] + (s.lean ?? 0) * (1 - Math.min(1, Math.max(0, (1.03 - rest[a + 1]) / 0.89)));
            pos[a + 1] = y;
            pos[a + 2] = z;
            continue;
          }
          [p[0], p[1], p[2]] = [rest[a], rest[a + 1], rest[a + 2]];
          steedPoint(s, true, p, p);
          [pos[a], pos[a + 1], pos[a + 2]] = p;
        }
      });
      g.attributes.position.needsUpdate = true;
    },
  };
}

/** 居合の刀。原点は右の手の握り、+z が切先、+y が峰。刀身 60 cm・反り 1.4 cm。形の係の物が無いので、ここで小さく作った仮の形。 */
function makeKatana({ detail = true, seed = 0 } = {}) {
  if (detail) {
    const group = node(), m = new Parts(detail, seed);
    Finish.hilt(m, seed);
    Finish.blade(m);
    m.add(group);
    return { group };
  }
  const group = node(),
    m = new Parts(detail, seed),
    steel = 0xc4ccd0,
    ito = [0x23262e, 0x3a2f2a][seed % 2],
    n = 3,
    at = (t) => 0.062 + 0.6 * t,
    rise = (t) => 0.014 * (2 * t - 1) ** 2 - 0.014,
    wide = (t) => (t > 0.94 ? 0.0135 * (1 - (t - 0.94) / 0.066) : 0.0145 - 0.003 * t);
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      p = (t, x, y) => [x, rise(t) + y * wide(t), at(t)];
    for (const s of [-1, 1]) {
      const q = [p(a, 0, 1), p(b, 0, 1), p(b, s * 0.0034, 0.1), p(a, s * 0.0034, 0.1)],
        r = [p(a, s * 0.0034, 0.1), p(b, s * 0.0034, 0.1), p(b, 0, -1), p(a, 0, -1)];
      if (s > 0) q.reverse(), r.reverse();
      m.face(steel, ...q, 0.86);
      m.face(0xe6eaec, ...r, 1);
    }
  }
  m.rod(0x3a3330, [0, 0, 0.055], [0, 0, 0.061], 0.037, 0.037, 6); // 鍔
  m.rod(0xb08a4a, [0, 0, 0.062], [0, -0.001, 0.08], 0.0165, 0.0155, 6);
  m.rod(ito, [0, 0, 0.055], [0, 0.004, -0.2], 0.0165, 0.0155, 4);
  m.rod(0x4a4038, [0, 0.004, -0.2], [0, 0.0045, -0.212], 0.0175, 0.0165, 6);
  m.add(group);
  return { group };
}
/** 鞘と下げ緒。原点は鯉口、+z が鐺（鞘の先）、+y が峰の側。 */
function makeSaya({ detail = true, seed = 0 } = {}) {
  if (detail) {
    const group = node(), m = new Parts(detail, seed);
    Finish.scabbard(m, seed);
    m.add(group);
    return { group };
  }
  const group = node(),
    m = new Parts(detail, seed),
    c = [0x1b1716, 0x3a1d18, 0x26282c][seed % 3],
    n = 3,
    y = (t) => 0.014 * (2 * t - 1) ** 2 - 0.014;
  for (let i = 0; i < n; i++) m.rod(c, [0, y(i / n), (0.63 * i) / n], [0, y((i + 1) / n), (0.63 * (i + 1)) / n], 0.0205 - 0.003 * (i / n), 0.0205 - (0.003 * (i + 1)) / n, 4);
  m.rod(0x8a7a5a, [0, y(0), -0.003], [0, y(0), 0.012], 0.0215, 0.0215, 4);
  m.oval(0x4a4a50, 0.022, y(0.14), 0.09, 0.008, 0.008, 0.014, 6);
  m.add(group);
  return { group };
}
/** 脇差（帯に差したまま）。原点は鯉口、+z が鐺。 */
function makeWakizashi({ detail = true, seed = 0 } = {}) {
  if (detail) {
    const group = node(), m = new Parts(detail, seed);
    Finish.hilt(m, seed, true);
    Finish.scabbard(m, 0, true);
    m.add(group);
    return { group };
  }
  const group = node(),
    m = new Parts(detail, seed);
  m.rod(0x1b1716, [0, 0, 0], [0, 0.004, 0.42], 0.018, 0.015, 4);
  m.rod(0x3a3330, [0, 0, -0.006], [0, 0, 0], 0.03, 0.03, 6);
  m.rod(0x23262e, [0, 0, -0.006], [0, 0.002, -0.14], 0.0155, 0.0145, 4);
  m.add(group);
  return { group };
}

export const MAKE = {
  katana: makeKatana,
  saya: makeSaya,
  wakizashi: makeWakizashi,
  uma: makeUma,
  umahake: BUKE.makeUmahake,
  kaibaoke: BUKE.makeKaibaoke,
  wara: BUKE.makeWara,
  yumi: BUKE.makeYumi,
  ya: BUKE.makeYa,
  makiwara: BUKE.makeMakiwara,
  bokuto: BUKE.makeBokuto,
  shinai: BUKE.makeShinai,
  keikoyari: BUKE.makeKeikoYari,
  naginata: BUKE.makeNaginata,
  muchi: BUKE.makeMuchi,
  shogi: BUKE.makeShogi,
  boguoki: BUKE.makeBoguOki,
  rachi: makeRachi,
  tazuna: (o) => makeHimo({ ...o, count: 8 }),
  kuchinawa: (o) => makeHimo({ ...o, count: 5, r: 0.0085, color: 0xb79a5c }),
  hakowana: BUKE.makeHakowana,
};

// ---- 置き方 ----
/** 人の局所の点 [左, 上, 前] → 世界。体の傾き（roll）・はねる高さ・床の高さも入れる。 */
export function spot(v, c, [x, y, z]) {
  const roll = c.motion.roll ?? 0;
  if (roll) [x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
  const cs = Math.cos(c.yaw),
    sn = Math.sin(c.yaw),
    f = c.scale ?? 1;
  return v.set(c.x - f * (cs * x - sn * z), c.z + (c.up ?? (c.path.lift ?? 0) + (c.motion.hop ?? 0)) + f * y, -(c.y + f * (sn * x + cs * z)));
}
/** 人の局所の向き → 世界の向き。 */
function turn(v, c, [x, y, z]) {
  const cs = Math.cos(c.yaw),
    sn = Math.sin(c.yaw);
  return v.set(-cs * x + sn * z, y, -(sn * x + cs * z)).normalize();
}
/** 手のまん中（人の局所）。 */
export function palm(props, c, side) {
  if (!c.spec.hands?.[side]) return null;
  props.hand(A, c, side); // 姿勢の計算を通して、c.handsAt に入れる
  const k = side < 0 || !c.spec.hands[-1] ? 0 : 3;
  return [c.handsAt[k], c.handsAt[k + 1], c.handsAt[k + 2]];
}
/** 原点が握る所・+z が先・+y が峰の道具を、人の局所の p・d・y に置く。 */
export function hold(props, c, v, { p, d, y, scale = 1 }) {
  spot(v.group.position, c, p);
  turn(Z, c, d);
  turn(Y, c, y ?? [0, 1, 0]);
  Y.addScaledVector(Z, -Y.dot(Z)).normalize();
  X.crossVectors(Y, Z);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  v.group.scale.setScalar(scale);
  return v;
}
/** 点検: 手が、道具の柄の上にあるか。grips は、握る所からの長さ（右・左。null なら、その手は離している）。 */
function audit(props, c, t, name) {
  if (!props.audit) return;
  [-1, 1].forEach((side, n) => {
    const g = t.grips?.[n],
      h = g == null ? null : palm(props, c, side);
    if (h) props.audit.push([`${name}と${side < 0 ? '右' : '左'}手`, Math.hypot(...h.map((v, i) => v - t.p[i] - t.d[i] * g * (t.scale ?? 1)))]);
  });
}
/** 手に持つ道具（motion.tools）を、全部置く。 */
export function tools(props, c) {
  (c.motion.tools || []).forEach((t, n) => {
    hold(props, c, props.use(t.kind, n ? c.i + '/' + n : c.i, c.near, { seed: c.i % 2, ...t.opt }), t);
    audit(props, c, t, t.name ?? t.kind);
  });
}

/** 馬の体の点（馬の座標）→ 世界。乗り手 c の足もとが、馬の原点。 */
const onHorse = (v, c, p) => spot(v, c, c.motion.uma ? umaPoint(c.motion.uma, p) : steedPoint(c.motion.steed, true, p));
const BIT = (s) => [s * 0.121, 1.437, 1.08], // 轡の環
  NECK = (s) => [s * 0.178, 1.5, 0.67]; // 首の脇（手綱が触れる所）
/** 馬上の人の、左右の手綱。 */
function reins(props, c) {
  const v = props.use('tazuna', c.i, c.near),
    lines = [-1, 1].map((s) => {
      // 右の手で鞭を入れる・首をたたく間は、2 本とも左の手で持つ
      const free = s < 0 && ((c.motion.muchi?.k ?? 0) > 0.02 || c.motion.oneHand),
        h = palm(props, c, free ? 1 : s) ?? [0, 1.6, 0.35],
        a = spot(V(), c, [h[0] + (free ? -0.03 : 0), h[1], h[2]]),
        b = onHorse(V(), c, NECK(s)),
        e = onHorse(V(), c, BIT(s));
      const sag = V().lerpVectors(b, e, 0.5);
      sag.y -= c.motion.slack ? 0.07 : 0.015;
      return [a, b, sag, e];
    });
  v.set(lines);
  if (props.audit)
    for (const s of [-1, 1]) {
      const to = c.motion.arms?.[s]?.to;
      if (to) props.audit.push([`手綱を持つ${s < 0 ? '右' : '左'}手と、行き先`, Math.hypot(...palm(props, c, s).map((q, n) => q - to[n]))]);
    }
}
/** 馬上の人の右の手の鞭（ふだんは、手綱と一緒に、先を後ろの下へ向けて持つ）。 */
function whip(props, c) {
  const { k, flick } = c.motion.muchi,
    h = palm(props, c, -1);
  const d = [-0.62 + 0.34 * k, -0.42 - 0.2 * flick * k, -0.66 - 0.1 * k + 0.4 * k * (1 - flick)]; // 膝の外へ逃がす
  const l = Math.hypot(...d),
    n = d.map((v) => v / l);
  hold(props, c, props.use('muchi', c.i, c.near, { seed: c.i % 2 }), { p: h.map((v, i) => v + 0.09 * n[i]), d: n, y: [0, 1, 0] }); // 柄の端を握る（馬のたてがみに当たらない）
}
/** 口取りの左の手から、轡へ張る縄。 */
function lead(props, c, horse) {
  const h = palm(props, c, 1),
    a = spot(V(), c, h),
    b = V();
  if (horse.uma) {
    // 動いている馬: 馬の場所と向きから
    const p = umaPoint(horse.uma, BIT(-1)),
      cs = Math.cos(horse.yaw),
      sn = Math.sin(horse.yaw);
    b.set(horse.x - cs * p[0] + sn * p[2], (c.ground(horse.x, horse.y) ?? c.z) + p[1], -(horse.y + sn * p[0] + cs * p[2]));
  } else {
    // 立ち止まっている馬: 組の原点に、組の向きで立っている
    const g = c.path.game,
      p = steedPoint(horse.steed, true, BIT(-1)),
      [e, n] = out(g, p[0], p[2]);
    b.set(e, (c.ground(...g.c) ?? c.z) + p[1], -n);
  }
  const mid = V().lerpVectors(a, b, 0.5);
  mid.y -= 0.09 * a.distanceTo(b);
  const tail = spot(V(), c, [h[0] + 0.02, h[1] - 0.3, h[2] + 0.03]);
  props.use('kuchinawa', c.i, c.near).set([[tail, a, mid, b]]);
}

function baba(props, c) {
  const { motion: m } = c,
    g = c.path.game;
  if (c.spec.tazuna) reins(props, c);
  if (m.muchi?.d) {
    hold(props, c, props.use('muchi', c.i, c.near, { seed: c.i % 2 }), { y: [0, 1, 0], ...m.muchi });
    audit(props, c, { ...m.muchi, grips: [0, null] }, '鞭');
  } else if (m.muchi) whip(props, c);
  if (m.hiki) lead(props, c, m.hiki);
  left(props, c);
}
/** 置いたままの物: 床几・埒・巻藁・防具。夕立で人が軒へ走っている間も、その場に残る（people_props.js の left が呼ぶ）。夜と、人の出ない季節は、床几と防具は片付けて、埒と巻藁だけが残る。 */
function left(props, c) {
  const { path } = c,
    g = path.game,
    [hx, hy, yaw] = path.home,
    at = (kind, who, opt, x, y, a) => props.put(props.use(kind, who, c.near, opt), x, y, c.ground(x, y) ?? c.z, a);
  if (c.motion && path.gear === 'shogikake') at('shogi', c.i, { seed: c.i % 3 }, hx, hy, yaw);
  if (c.motion && path.gear === 'gekimi') at('boguoki', c.i, { seed: c.i % 2 }, hx + 0.62 * Math.sin(yaw), hy + 0.62 * Math.cos(yaw), yaw + Math.PI);
  if (g.order) return;
  if (g.rachi) at('rachi', 'g' + g.id, { length: g.rachi[2], seed: g.id % 3 }, ...out(g, g.rachi[0], g.rachi[1]), (g.turn * Math.PI) / 180 - (g.rachi[3] ?? 0));
  if (g.kind === 'yumi') {
    // 巻藁: 面を、射る人へ向ける（刺さっている矢は、前のこまのまま）
    const { z, scale } = makiAt(path.k);
    at('makiwara', 'g' + g.id, { seed: g.id % 3 }, ...out(g, 0, z + 0.375 * scale), (g.turn * Math.PI) / 180).group.scale.setScalar(scale);
  }
}
left.each = true; // 床几と防具は、1 人ずつの物
export const AWAY = { babamiru: left, nozoku: left, gekimi: left, yumi: left, umaban: (props, c) => boba(props, c, null) };
/** 御厩の馬房の馬と、藁の山。馬飼いが引き上げた夜や、軒へ入っている夕立の間も、いる。u は、草を配る段取りの中の秒（いなければ null）。 */
function boba(props, c, u) {
  const g = c.path.game,
    turn = (g.turn * Math.PI) / 180,
    { focus, seconds } = props.env,
    z = (x, y) => c.ground(...out(g, x, y)) ?? c.z,
    base = Math.min(z(-13, 2.7), z(13, 2.7), z(-13, -2.7), z(13, -2.7)) + FLOOR;
  g.uma
    .map(([j, coat]) => {
      const [e, n] = out(g, ...bobaAt(j));
      return { j, coat, e, n, d: Math.hypot(e - focus.x, n - focus.y) };
    })
    .sort((p, q) => p.d - q.d)
    .forEach((q, rank) => {
      const v = props.put(props.use('uma', `boba${g.id}/${q.j}`, q.d < 22, { seed: q.coat }), q.e, q.n, base, turn);
      // 近い 3 頭は毎こま、ほかは 0.2 秒ごとに動かす（1 頭の形を動かす計算が 0.7 ms ほど掛かる）
      if (rank < 3 || v.boba == null || Math.abs(seconds - v.boba) > 0.2) {
        v.set(bobaUma(g, q.j, seconds, u));
        v.boba = seconds;
      }
    });
  const [a, b] = out(g, ...HOSHIKUSA);
  props.put(props.use('wara', 'boba' + g.id, c.near, { seed: g.id % 3 }), a, b, z(...HOSHIKUSA), turn + 0.7);
}
/** 草を配る馬飼い: 手に持つ束と、馬房の馬。 */
function umaban(props, c) {
  const { kusa_: k, boba: u, arms } = c.motion;
  if (props.audit) for (const s of [-1, 1]) props.audit.push([`馬飼いの${s < 0 ? '右' : '左'}手と、行き先`, Math.hypot(...palm(props, c, s).map((q, n) => q - arms[s].to[n]))]);
  if (k) hold(props, c, props.use('umahake', c.i, c.near, { seed: 9 }), { p: k.p, d: [0.98, 0.1, 0.12], y: [0, 0.2, -1] }).group.scale.setScalar(0.9 + 1.3 * k.k);
  boba(props, c, u);
}


/** 御厩: つないだ馬（0 番の人が持ち主）・藁の束・桶・藁の山・つなぐ柵と縄。 */
function umaya(props, c) {
  const { motion: m } = c,
    g = c.path.game,
    turn = (g.turn * Math.PI) / 180,
    base = c.ground(...g.c) ?? c.z;
  if (props.audit)
    for (const s of [-1, 1]) {
      const to = m.arms?.[s]?.to;
      if (to && (m.arms[s].k ?? 1) > 0.98) props.audit.push([`御厩の${s < 0 ? '右' : '左'}手と、行き先`, Math.hypot(...palm(props, c, s).map((q, n) => q - to[n]))]);
    }
  if (g.order) return;
  const v = props.put(props.use('uma', 'g' + g.id, c.near, { seed: g.coat ?? 0 }), ...g.c, base, turn);
  v.set(m.uma_);
  // つなぐ柵（馬の前）と、轡からの縄
  const [e, n] = out(g, 0.95, 0.9),
    rail = props.put(props.use('rachi', 'g' + g.id, c.near, { length: 2.7, seed: g.id % 3 }), e, n, c.ground(e, n) ?? base, turn + Math.PI / 2);
  rail.group.visible = g.scene !== 'arau';
  const from = steedPoint(m.uma_, true, [0.121, 1.437, 1.08]),
    at = (x, y, z) => {
      const [a, b] = out(g, x, z);
      return V().set(a, base + y, -b);
    };
  if (g.scene !== 'arau') props.use('kuchinawa', 'g' + g.id, c.near).set([[at(...from), at((from[0] + 0.93) / 2, Math.min(from[1], 0.9) - 0.12, (from[2] + 1.1) / 2), at(0.93, 0.86, 1.12), at(0.97, 0.62, 1.14)]]);
  if (m.hake) hold(props, c, props.use('umahake', c.i, c.near), { p: [m.hake.p[0], m.hake.p[1], m.hake.p[2] - 0.02], d: [0.98, 0.05, 0.18], y: [0, 0, -1] });
  if (m.oke) {
    const [a, b] = out(g, ...TUB);
    props.put(props.use('teoke', c.i, c.near, { seed: c.i % 3, water: true }), a, b, c.ground(a, b) ?? base, turn + 0.6);
  }
  if (m.oke2) {
    const q = m.oke2.p;
    spot(A, c, [q[0], q[1] - 0.262, q[2]]);
    const w = props.use('kaibaoke', c.i, c.near, { seed: c.i % 3 });
    w.group.position.copy(A);
    w.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw);
    const [a, b] = out(g, -2.55, 0.62);
    props.put(props.use('wara', 'g' + g.id, c.near, { seed: g.id % 3 }), a, b, c.ground(a, b) ?? base, turn + 0.9);
  }
}
/** 居合: 刀・鞘・脇差。 */
function iai(props, c) {
  const { motion: m } = c,
    k = c.path.k,
    q = m.katana,
    opt = { seed: c.i % 3 };
  hold(props, c, props.use('katana', c.i, c.near, opt), q);
  hold(props, c, props.use('saya', c.i, c.near, opt), { p: m.saya.p, d: m.saya.d, y: [0, -1, 0] }); // 刃を上にして差す
  hold(props, c, props.use('wakizashi', c.i, c.near, opt), { p: [0.178 * k, 0.876 * k, 0.1 * k], d: [0.12, -0.26, -0.96], y: [0, -1, 0] });
  audit(props, c, { ...q, grips: [m.grips.right ? 0 : null, m.grips.left ? -0.15 : null] }, '刀の柄');
  if (props.audit && m.grips.saya) {
    const h = palm(props, c, 1);
    props.audit.push(['鯉口と左手', Math.max(0, Math.hypot(...h.map((v, i) => v - m.saya.p[i])) - 0.035)]);
  }
}
/** 弓: 弓・つがえた矢（飛ぶ矢）・巻藁・抜いて手に持つ矢。 */
function yumi(props, c) {
  const { motion: m } = c,
    g = c.path.game,
    q = m.yumi,
    v = hold(props, c, props.use('yumi', c.i, c.near, { seed: c.i % 2 }), q),
    base = c.ground(...g.c) ?? c.z;
  v.set({ draw: q.draw, buzz: q.buzz });
  audit(props, c, { p: q.p, d: q.d, grips: [null, 0] }, '弓の握り');
  left(props, c);
  props.use('makiwara', 'g' + g.id, c.near, { seed: g.id % 3 }).set({ shafts: m.makiwara.shafts });
  const arrow = (key, p, d) => hold(props, c, props.use('ya', c.i + key, c.near, { seed: 0 }), { p, d, y: [0, 1, 0], scale: q.scale });
  if (m.ya?.nock) {
    arrow('', m.ya.nock, m.ya.d);
    if (props.audit) props.audit.push(['つがえた矢の筈と右手', Math.hypot(...palm(props, c, -1).map((h, i) => h - m.ya.nock[i]))]);
  } else if (m.ya) {
    // 弓から、巻藁の刺さる所へ
    const [x, y, z] = shaftAt(m.ya.to),
      s = m.makiwara.scale,
      a = c.path.game.turn,
      goal = [x * s, y * s, m.makiwara.z + (0.375 + z) * s], // 組の局所
      from = spot(V(), c, m.ya.from),
      [ge, gn] = out(g, goal[0], goal[2]),
      to = V().set(ge, base + goal[1], -gn),
      u = props.use('ya', c.i, c.near, { seed: 0 });
    u.group.position.lerpVectors(from, to, m.ya.fly);
    u.group.scale.setScalar(q.scale);
    const f = (a * Math.PI) / 180;
    u.group.quaternion.setFromUnitVectors(Z.set(0, 0, 1), X.set(Math.sin(f), 0, -Math.cos(f)));
  }
  if (m.motsu) {
    const h = palm(props, c, -1);
    for (let i = 0; i < m.motsu; i++) {
      const d = [0.17 + 0.05 * i, -0.87, 0.45]; // 羽根の側を握り、先を右の下へ向けて提げる
      arrow('/m' + i, h.map((v, n) => v - 0.16 * d[n]), d);
    }
  }
}

// ---- 犬狩の箱わな ----
const KATA = [-1, 1].map((s) => [{ part: 'body', side: 0, at: [s * HAKO.kata[0], HAKO.kata[1], 0] }]), // 棒を載せる、右と左の肩
  pairs = new WeakMap(); // 画面 → 組 → [前の人, 後ろの人]（同じこまの姿がそろったら、わなを 2 人の肩に載せる）
function wana(props, c) {
  const { motion: m, path } = c,
    g = path.game,
    w = m.hako,
    teams = pairs.get(props) || pairs.set(props, new Map()).get(props),
    men = teams.get(g.id) || teams.set(g.id, []).get(g.id),
    turn = (g.turn * Math.PI) / 180;
  men[g.order] = c;
  if (props.audit)
    for (const s of [-1, 1]) {
      const { to, k = 1 } = m.arms[s];
      if (to && k > 0.98 && !m.kara) props.audit.push([`箱わなの棒と戸に掛ける${s < 0 ? '右' : '左'}手`, Math.hypot(...palm(props, c, s).map((q, n) => q - to[n]))]);
    }
  if (men[0]?.motion.t !== men[1]?.motion.t) return;
  const v = props.use('hakowana', 'g' + g.id, c.near, { seed: g.id % 3 }),
    [e, n] = out(g, 0, w.z),
    base = c.ground(e, n) ?? c.z;
  v.set({ open: w.open, carry: true });
  v.pole.position.set(w.x, w.y, 0);
  props.put(v, e, n, base + 0.004 * w.jolt, turn);
  if (!w.lifted) return;
  // 担いでいる間: 棒が、2 人の肩の上に来るように据える。沈みきった所では、わなは地面に着く
  const ends = men.map((q) => spot(V(), q, posed(KATA[Math.cos(q.yaw - turn) > 0 ? 0 : 1], q.spec, q.build, q.motion, q.id ?? q.i, 1)));
  Z.subVectors(ends[0], ends[1]).normalize();
  X.crossVectors(UP, Z).normalize();
  Y.crossVectors(Z, X);
  A.addVectors(ends[0], ends[1]).multiplyScalar(0.5).addScaledVector(Y, -HAKO.pole);
  if (A.y <= base + 0.002) return;
  v.group.position.copy(A);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

export const DRAW = { wana, baba, hikiuma: baba, babamiru: baba, babamachi: baba, nozoku: baba, suburi: tools, uchikomi: tools, gekiken: tools, gekimi: left, yari: tools, naginata: tools, iai, yumi, umaya, umaban };
