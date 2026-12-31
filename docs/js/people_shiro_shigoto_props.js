// 城の仕事の道具を、画面に出す（three.js）。形は people_shiro_shigoto_katachi.js、動きは people_shiro_shigoto*.js が決め、ここは置くだけ。
//
// 登録は people_props.js（MAKE・DRAW・AWAY）。書き方は people_bugei_props.js と同じ。
// 動きの側が姿の値に入れる物（扶持米の渡し）:
//   fuda { side }            手に持つ札          fude { tip, d }   筆（人の局所の、穂先と軸の向き）
//   masu { p, pitch, roll, fill, heap }（組の局所）・nagare { k, to }（袋へ落ちる米）   bo { p, d }  斗掻き（人の局所）
//   fukuro { mode, side | p, open, fill }      袋（畳んだ・口を開いた・提げた・地面に置いた）
//   shoiko { stand, at, load, nawa, fukuro }   背負子（stand 0 = 背の上 〜 1 = at に立ててある）
//   tawara { kata, oku: { p, axis } }          俵（kata 1 = 肩の上 〜 0 = oku の所）
import * as THREE from 'three';
import { posed } from './gait.js';
import { hold, palm, spot } from './people_bugei_props.js';
import { out } from './people_koyomi.js';
import * as K from './people_shiro_shigoto_katachi.js';
import { FUNE, JOREN, MOKKO, SAO, saoAt } from './people_shiro_shigoto_hori.js';
import { MASU, SHOIKO, TAWARA, masuAxes, planOf } from './people_shiro_shigoto_kome.js';
import { FUNE as NORIBUNE, TAKE, hashigoAt } from './people_shiro_shigoto_soto.js';
import { ENSHO, MOMI, slotAt } from './people_shiro_shigoto_te.js';
import { TEPPO } from './people_shiro_shigoto_teppo.js';
import { makeDaihachi } from './street_props.js';

const V = () => new THREE.Vector3();
const A = V(),
  B = V(),
  C = V(),
  X = V(),
  Y = V(),
  Z = V(),
  UP = new THREE.Vector3(0, 1, 0),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion();

/** 尻を地面に下ろして止めてある大八車（梶棒が地面に着く）。 */
function makeKuruma(o) {
  const v = makeDaihachi({ ...o, load: 'none' });
  v.set({ tilt: v.restTilt });
  return v;
}
export const MAKE = {
  tawara: K.makeTawara,
  shoiko: K.makeShoiko,
  masu: K.makeMasu,
  tokaki: K.makeTokaki,
  yakufude: K.makeFude,
  chomen: K.makeChomen,
  fudayama: K.makeFudayama,
  fuda: K.makeFuda,
  fukuro: K.makeFukuro,
  nagare: K.makeNagare,
  kuruma: makeKuruma,
  doro: K.makeDoro,
  tabune: K.makeTabune,
  sao: K.makeSao,
  joren: K.makeJoren,
  mokko: K.makeMokko,
  koshikake: K.makeKoshikake,
  teppo: K.makeTeppo,
  karuka: K.makeKaruka,
  saihai: K.makeSaihai,
  ogi: K.makeOgi,
  kemuri: K.makeKemuri,
  tegine: K.makeTegine,
  furui: K.makeFurui,
  rokushaku: K.makeRokushaku,
  kiseru_s: K.makeKiseruS,
  suyari: K.makeSuyari,
  yarikake: K.makeYarikake,
  gusokubitsu: K.makeGusokubitsu,
  yokocho: K.makeYokocho,
  mushiboshi: K.makeMushiboshi,
  sashi: K.makeSashi,
  hitotsukami: K.makeHitotsukami,
  nugui: K.makeNuno,
  shikigi: K.makeShikigi,
  matsubashigo: K.makeHashigo,
  eda: K.makeEda,
  edayama: K.makeEdayama,
  kodogu: K.makeKodogu,
  take: K.makeTake,
  takeyama: K.makeTakeyama,
  kumade_s: K.makeKumadeS,
  kusa: K.makeKusa,
  ashiba: K.makeAshiba,
  kawara: K.makeKawara,
  konebune: K.makeKonebune,
  koteita: K.makeKoteita,
};

// ---- 置き方 ----
/** 組の局所の向き [左, 上, 前] → 世界の向き。 */
function dir(v, g, [x, y, z]) {
  const a = (g.turn * Math.PI) / 180;
  return v.set(-Math.cos(a) * x + Math.sin(a) * z, y, -(Math.sin(a) * x + Math.cos(a) * z));
}
/** 組の局所の点 [左, 高さ, 前] → 世界。高さは、その点の地面から（base があれば、そこから）。 */
function point(v, c, g, [x, y, z], base = null) {
  const [e, n] = out(g, x, z);
  return v.set(e, (base ?? c.ground(e, n) ?? c.z) + y, -n);
}
/** 物 v を、組の局所の p に、前（+z）を zdir・上（+y）を ydir に向けて置く。 */
function lay(v, c, g, p, zdir = [0, 0, 1], ydir = [0, 1, 0], base = null) {
  point(v.group.position, c, g, p, base);
  dir(Z, g, zdir).normalize();
  dir(Y, g, ydir);
  Y.addScaledVector(Z, -Y.dot(Z)).normalize();
  X.crossVectors(Y, Z);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return v;
}
/** 建物の床・机の上の物の、もとの高さ（建物を据えた所の地面）。 */
const floorOf = (c, g) => c.ground(...g.c) ?? c.z;
/** 手のまん中（世界）。 */
const handAt = (v, props, c, side) => {
  const h = palm(props, c, side);
  return h ? spot(v, c, h) : null;
};

// ---- 扶持米の渡し ----
const BACK = [
    { part: 'body', side: 0, at: [0, SHOIKO.worn[0], SHOIKO.worn[1]] },
    { part: 'body', side: 0, at: [0, SHOIKO.worn[2], SHOIKO.worn[3]] },
  ],
  KATA = [
    { part: 'body', side: 0, at: [-0.2, 1.385, -0.06] },
    { part: 'body', side: 0, at: [-0.2, 1.385, 0.24] },
  ];
/** 人の体に付いた点（基準の姿の座標）の、いまの所（世界）。 */
function onBody(c, pts, n, v) {
  const p = posed(pts, c.spec, c.build, c.motion, c.id ?? c.i, 1);
  return spot(v, c, [p[3 * n], p[3 * n + 1], p[3 * n + 2]]);
}
/** 背負子。背の上（体と一緒に傾く）と、立ててある所の間を移す。 */
function shoiko(props, c) {
  const s = c.motion.shoiko,
    g = c.path.game,
    v = props.use('shoiko', c.i, c.near, { seed: c.i % 3 });
  v.set({ worn: s.stand < 0.5, load: s.load, nawa: s.nawa, fukuro: s.fukuro });
  // 背の上: 背の 2 点から、上の向きを取る。前は、体の向き
  const low = onBody(c, BACK, 0, A),
    top = onBody(c, BACK, 1, B);
  Y.subVectors(top, low).normalize();
  Z.set(Math.sin(c.yaw), 0, -Math.cos(c.yaw));
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  C.copy(low).addScaledVector(Y, -(SHOIKO.worn[0] - SHOIKO.rise)).addScaledVector(Z, -0.035);
  if (s.stand > 0.001) {
    // 立ててある所: 少し後ろ（荷の側）へ倒して立つ
    const [x, z, a] = s.at;
    point(A, c, g, [x, 0, z]);
    dir(Z, g, [Math.sin(a), 0, Math.cos(a)]).normalize();
    Y.set(0, 1, 0).addScaledVector(Z, -0.05).normalize();
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    X.crossVectors(Y, Z);
    Q2.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    // 人の体を抜けないように、横へ回して運ぶ
    const k = s.stand,
      far = Math.min(0.5, Math.max(0, C.distanceTo(A) - 0.25)),
      arc = Math.sin(Math.PI * k);
    B.set(-Math.cos(c.yaw), 0, -Math.sin(c.yaw)); // 人の左
    C.lerp(A, k).addScaledVector(B, 0.95 * far * arc);
    C.y += 0.1 * far * arc;
    Q.slerp(Q2, k);
  }
  v.group.position.copy(C);
  v.group.quaternion.copy(Q);
}
/** 袋。 */
function fukuro(props, c) {
  const f = c.motion.fukuro,
    g = c.path.game,
    seed = c.i % 3;
  if (f.mode === 'ji') return lay(props.use('fukuro', c.i, c.near, { seed, mode: 'ji' }), c, g, f.p);
  if (f.mode === 'kuchi') {
    const v = props.use('fukuro', c.i, c.near, { seed, mode: 'kuchi' });
    // 口は、両手の間。持つ人の左右に、口の幅を合わせる
    spot(v.group.position, c, f.p);
    v.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw);
    v.set(f);
    return v;
  }
  const h = handAt(A, props, c, f.side);
  if (!h) return null;
  const v = props.use('fukuro', c.i, c.near, { seed, mode: f.mode });
  v.group.position.copy(h);
  v.group.position.y -= 0.03;
  v.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw);
  return v;
}
/** 肩にかついだ俵（motion.tawara = { kata: 1 = 肩の上 〜 0 = oku の所, oku: { p, axis } }）。 */
function katsugu(props, c) {
  const { motion: m, path } = c,
    g = path.game,
    t = m.tawara;
  if (!t) return;
  const v = props.use('tawara', c.i, c.near, { seed: c.i % 3 });
  // 肩の上: 肩の 2 点から、俵の軸（前の端を、少し上げてかつぐ）
  const back = onBody(c, KATA, 0, A),
    front = onBody(c, KATA, 1, B);
  Z.subVectors(front, back).normalize();
  Z.y += 0.13;
  Z.normalize();
  Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize();
  X.crossVectors(Y, Z);
  C.lerpVectors(back, front, 0.62).addScaledVector(Y, TAWARA.r - 0.015).addScaledVector(X, -0.13); // X は、人の左。俵は、右の肩の外寄りに載る（頭に当たらない）
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  if (t.kata < 0.999) {
    // 爪の上に立てる: 前の端を下にして、起こす
    point(A, c, g, t.oku.p);
    dir(Z, g, t.oku.axis[1] ? [0, -1, 0] : t.oku.axis);
    if (t.oku.axis[1]) Y.set(Math.sin(c.yaw), 0, -Math.cos(c.yaw));
    else Y.set(0, 1, 0);
    X.crossVectors(Y, Z);
    Q2.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    const k = 1 - t.kata;
    C.lerp(A, k);
    C.y += 0.1 * Math.sin(Math.PI * k);
    Q.slerp(Q2, k);
  }
  v.group.position.copy(C);
  v.group.quaternion.copy(Q);
}
function fuchimai(props, c) {
  const { motion: m, path } = c,
    g = path.game,
    P = planOf(g),
    floor = floorOf(c, g);
  switch (path.yaku) {
    case 'cho': {
      // 帳面・札の山（机の上）と、大八車は、0 番の人の分として置く
      lay(props.use('chomen', 'g' + g.id, c.near), c, g, [P.cho[0], P.top, P.cho[2]], [0, 0, 1], [0, 1, 0], floor);
      lay(props.use('fudayama', 'g' + g.id, c.near), c, g, [P.yama[0], P.top, P.yama[2]], [0.3, 0, 1], [0, 1, 0], floor);
      const [kx, kz, deg] = g.kuruma,
        a = (deg * Math.PI) / 180;
      lay(props.use('kuruma', 'g' + g.id, c.near, { seed: g.id % 3 }), c, g, [kx, 0, kz], [Math.sin(a), 0, Math.cos(a)]);
      if (m.fude) hold(props, c, props.use('yakufude', c.i, c.near), { p: m.fude.tip, d: m.fude.d.map((q) => -q), y: [0, 0, 1] });
      break;
    }
    case 'masu': {
      const q = m.masu,
        { up, side } = masuAxes(q),
        v = lay(props.use('masu', 'g' + g.id, c.near), c, g, q.p, [-(up[1] * side[2] - up[2] * side[1]), -(up[2] * side[0] - up[0] * side[2]), -(up[0] * side[1] - up[1] * side[0])], up);
      v.set(q);
      if (m.nagare) {
        // 枡の、袋の側の縁から、袋の口へ
        const lip = [0, 1, 2].map((n) => q.p[n] + up[n] * MASU.h + side[n] * (MASU.w / 2 - 0.02)),
          f = props.use('nagare', 'g' + g.id, c.near);
        point(f.group.position, c, g, lip);
        f.group.quaternion.identity();
        f.set({ length: Math.max(0.05, lip[1] - m.nagare.to[1] + 0.12), k: m.nagare.k, t: m.t ?? 0 });
      }
      if (props.audit && (m.arms[-1].k ?? 1) > 0.98)
        for (const s of [-1, 1]) {
          const to = m.arms[s].to;
          props.audit.push([`枡と${s < 0 ? '右' : '左'}手`, Math.hypot(...palm(props, c, s).map((w, n) => w - to[n]))]);
        }
      break;
    }
    case 'kaki':
      if (m.bo) hold(props, c, props.use('tokaki', c.i, c.near), { p: m.bo.p, d: m.bo.d });
      break;
    case 'fuda':
    case 'uke': {
      if (m.fuda) {
        const h = handAt(A, props, c, m.fuda.side);
        if (h) {
          const v = props.use('fuda', c.i, c.near);
          v.group.position.copy(h);
          v.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw);
          v.group.rotateX(path.yaku === 'uke' ? -0.5 : -0.9);
        }
      }
      if (m.fukuro) fukuro(props, c);
      if (m.shoiko) shoiko(props, c);
      break;
    }
    case 'katsugi':
      katsugu(props, c);
      break;
    default:
  }
}

// ---- 堀ざらい ----
/** 舟の板の高さ（水ぎわの地面 + 水面から板まで）。 */
const deckOf = (c, g) => (c.ground(...g.c) ?? c.z) + g.deck_m;
/** 舟 n と、棹。s は saoAt の値（無ければ、棹は舟の中に寝かせてある）。 */
function fune(props, c, n, s = null, bob = 0, roll = 0) {
  const g = c.path.game,
    [x, z, deg] = g.fune[n],
    a = (deg * Math.PI) / 180,
    base = deckOf(c, g),
    v = lay(props.use('tabune', `g${g.id}/${n}`, c.near, { seed: n, long: FUNE.long, wide: FUNE.wide, side: FUNE.side }), c, g, [x, bob, z], [Math.sin(a), 0, Math.cos(a)], [roll * Math.cos(a), 1, -roll * Math.sin(a)], base);
  v.set({ doro: n ? 0.7 : 1 });
  const pole = props.use('sao', `g${g.id}/${n}`, c.near, { length: SAO });
  if (s) lay(pole, c, g, s.foot, s.d, [0, 0, 1], base);
  else lay(pole, c, g, [x - 0.3 * Math.cos(a) - 2 * Math.sin(a), FUNE.side + 0.03, z + 0.3 * Math.sin(a) - 2 * Math.cos(a)], [Math.sin(a), 0.02, Math.cos(a)], [0, 1, 0], base);
}
const MOKKO_KATA = [-1, 1].map((s) => [{ part: 'body', side: 0, at: [s * Math.abs(MOKKO.kata[0]), MOKKO.kata[1], 0] }]),
  pairs = new WeakMap();
/** 畚: 2 人の肩に棒を渡す。水ぎわでは、地面に下ろす。 */
function mokko(props, c) {
  const { motion: m, path } = c,
    g = path.game,
    q = m.mokko,
    teams = pairs.get(props) || pairs.set(props, new Map()).get(props),
    key = g.id + '/' + q.n,
    men = teams.get(key) || teams.set(key, []).get(key);
  men[q.back] = c;
  if (!men[0] || !men[1] || men[0].motion.mokko.c !== men[1].motion.mokko.c) return;
  const v = props.use('mokko', 'g' + key, c.near, { seed: q.n, pole: MOKKO.pole, hang: MOKKO.hang, r: MOKKO.r }),
    turn = (g.turn * Math.PI) / 180 - q.a,
    ends = men.map((w) => onBody(w, MOKKO_KATA[Math.cos(w.yaw - turn) > 0 ? 0 : 1], 0, V()));
  v.group.position.set(0, 0, 0);
  v.group.quaternion.identity();
  // かついだ姿: 棒は 2 人の肩の間（前の人が +z）
  Z.subVectors(ends[0], ends[1]).normalize();
  X.crossVectors(UP, Z).normalize();
  Y.crossVectors(Z, X);
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  C.addVectors(ends[0], ends[1]).multiplyScalar(0.5);
  C.y += 0.03;
  B.copy(C); // 籠を吊る所
  if (q.down > 0.001) {
    // 地面に下ろす: 籠は地面に着き、棒は籠の縁に渡る
    point(A, c, g, [q.at[0], 0, q.at[1]]);
    dir(Z, g, [Math.sin(q.a), 0, Math.cos(q.a)]).normalize();
    X.crossVectors(UP, Z).normalize();
    Q2.setFromRotationMatrix(M.makeBasis(X, UP, Z));
    Q.slerp(Q2, q.down);
    C.lerp(X.copy(A).setY(A.y + 0.27), q.down);
    B.lerp(X.copy(A).setY(A.y + MOKKO.hang), q.down);
  }
  v.pole.position.copy(C);
  v.pole.quaternion.copy(Q);
  v.kago.position.copy(B);
  v.kago.quaternion.setFromAxisAngle(UP, Math.PI - turn);
  v.set({ load: q.load, tip: q.tip, slack: q.down });
}
/** 手に持つ鍬（造形の makeKuwa。原点は右の手）。 */
const kuwa = (props, c) => c.motion.kuwa && hold(props, c, props.use('kuwa', c.i, c.near, { seed: c.i % 3 }), c.motion.kuwa);
function horizarai(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  switch (path.yaku) {
    case 'sao':
      fune(props, c, m.fune.n, m.sao, m.fune.bob, m.fune.roll);
      break;
    case 'joren': {
      const j = m.joren,
        v = hold(props, c, props.use('joren', c.i, c.near, { length: JOREN.long }), { p: j.tip, d: j.d, y: [-0.9 * j.dump, 1 - 1.7 * j.dump, 0.25] });
      v.set({ load: j.load && j.dump < 0.5 });
      break;
    }
    case 'age':
      kuwa(props, c);
      break;
    case 'mokko':
      mokko(props, c);
      break;
    case 'narasu': {
      kuwa(props, c);
      const [x, z] = m.doroyama.at;
      lay(props.use('doro', c.i, c.near, { seed: path.ban, r: 0.8, h: 0.2 }), c, g, [x, 0, z]);
      break;
    }
    case 'yasumu': {
      const [x, z] = g.yasumu,
        a = 0.5;
      lay(props.use('koshikake', c.i, c.near, { h: 0.3 }), c, g, [x - 0.02 * Math.sin(a), 0, z - 0.02 * Math.cos(a)]);
      lay(props.use('teoke', c.i, c.near, { seed: 1, water: true }), c, g, [x - 0.52 * Math.cos(a) + 0.22 * Math.sin(a), 0, z + 0.52 * Math.sin(a) + 0.22 * Math.cos(a)]);
      if (m.hishaku) {
        const h = palm(props, c, m.hishaku.side);
        if (h) hold(props, c, props.use('hishaku', c.i, c.near), { p: h, d: m.hishaku.aim.map((w, n) => w - h[n]) });
      }
      break;
    }
    default:
  }
}
/** 夜と雪の日: 舟は、岸に着けたまま残る（棹は、舟の中に寝かせる）。 */
function horiLeft(props, c) {
  for (const n of [0, 1]) fune(props, c, n);
}

// ---- 弓の稽古 ----
/** 矢（造形の makeYa。原点は筈、+z が矢尻）を、矢尻が組の局所の p に来るように、的へ向けて置く。 */
function stuck(props, c, key, p) {
  const g = c.path.game,
    v = props.use('ya', key, c.near, { seed: 0 });
  return lay(v, c, g, [p[0], p[1] + 0.05, p[2] - 0.8], [0, -0.06, 1], [0, 1, 0], c.ground(...out(g, p[0], p[2])) ?? c.z);
}
function matoba(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.yumi) {
    // 射る人: 弓・つがえた矢・飛ぶ矢・刺さっている矢
    const q = m.yumi;
    hold(props, c, props.use('yumi', c.i, c.near, { seed: c.i % 2 }), q).set({ draw: q.draw, buzz: q.buzz });
    if (m.ya?.nock) hold(props, c, props.use('ya', c.i, c.near, { seed: 0 }), { p: m.ya.nock, d: m.ya.d, y: [0, 1, 0] });
    else if (m.tobu) {
      const from = spot(A, c, m.tobu.from),
        to = point(B, c, g, [m.tobu.to[0], m.tobu.to[1], m.tobu.to[2] - 0.86]),
        v = props.use('ya', c.i, c.near, { seed: 0 });
      Z.subVectors(to, from).normalize();
      v.group.position.lerpVectors(from, to, m.tobu.k);
      v.group.position.y += 0.35 * Math.sin(Math.PI * m.tobu.k); // 少し山なりに飛ぶ
      v.group.quaternion.setFromUnitVectors(X.set(0, 0, 1), Z);
    }
    (m.sasaru || []).forEach((p, n) => stuck(props, c, `${c.i}/s${n}`, p));
  }
  if (m.tateyumi) hold(props, c, props.use('yumi', c.i, c.near, { seed: c.i % 2 }), { p: m.tateyumi.p, d: [0.3, 0, 0.95], y: [0.04, 1, 0.02] }).set({ draw: 0, buzz: 0 });
  if (m.ya_) {
    const h = palm(props, c, 1);
    if (h) for (let i = 0; i < m.ya_; i++) hold(props, c, props.use('ya', `${c.i}/m${i}`, c.near, { seed: 0 }), { p: [h[0] + 0.012 * (i % 3), h[1] + 0.3, h[2] - 0.06 + 0.012 * i], d: [0.05 * (i % 2), -0.96, 0.26], y: [0, 0.26, 0.96] });
  }
}

// ---- 鉄炮の稽古 ----
function teppo(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.teppo) hold(props, c, props.use('teppo', c.i, c.near, { seed: c.i % 3, long: TEPPO.long, grip: TEPPO.grip }), { p: m.teppo.p, d: m.teppo.d }).set({ fuse: m.teppo.fuse });
  if (m.karuka) hold(props, c, props.use('karuka', c.i, c.near, { length: TEPPO.rod }), m.karuka);
  if (m.kemuri) {
    // 煙は、放った所（組の局所）に残って、風下（東）へ流れる
    const v = props.use('kemuri', c.i, c.near);
    point(v.group.position, c, g, m.kemuri.at);
    v.group.quaternion.identity();
    v.set({ age: m.kemuri.age, d: dir(Z, g, [0, 0.05, 1]).normalize(), pan: point(Y, c, g, m.kemuri.pan).sub(v.group.position), drift: X.set(0.4, 0, 0.08), life: TEPPO.smoke });
  }
  if (m.saihai) hold(props, c, props.use('saihai', c.i, c.near), m.saihai);
  if (m.ogi) {
    const h = palm(props, c, -1);
    if (h) hold(props, c, props.use('ogi', c.i, c.near, { seed: 1 }), { p: h, d: [0, 0, 1], y: [0, 1, 0] });
  }
}

// ---- 塩硝・武具・籾蔵 ----
/** 手のひらに、小さな物を持つ。 */
function inHand(props, c, kind, side, { d = [0, 0, 1], y = [0, 1, 0], up = 0, opt = {} } = {}) {
  const h = palm(props, c, side);
  return h ? hold(props, c, props.use(kind, c.i + '/' + kind, c.near, opt), { p: [h[0], h[1] + up, h[2]], d, y }) : null;
}
/** 帳面で改める役人の、帳面と筆。 */
function aratame(props, c) {
  inHand(props, c, 'yokocho', 1, { up: 0.03 });
  inHand(props, c, 'yakufude', -1, { d: [0.1, 0.9, -0.3], up: -0.1 });
}
function ensho(props, c) {
  const { motion: m } = c;
  if (m.kine) hold(props, c, props.use('tegine', c.i, c.near, { length: ENSHO.kine }), { p: m.kine.foot, d: [0, 1, 0], y: [0, 0, 1] });
  if (m.kiseru) inHand(props, c, 'kiseru_s', -1, { d: [0.3, 0.3, 0.9] });
  if (m.furui) hold(props, c, props.use('furui', c.i, c.near), { p: m.furui.p, d: [0, 0, 1], y: [Math.sin(m.furui.tilt), Math.cos(m.furui.tilt), 0] });
  if (m.bo) hold(props, c, props.use('rokushaku', c.i, c.near), { p: m.bo.p, d: [0, 1, 0.02], y: [0, 0, 1] });
}
function bugu(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.yari) {
    hold(props, c, props.use('suyari', c.i, c.near), { p: m.yari.p, d: m.yari.d });
    for (const x of [-0.45, 0.75]) hold(props, c, props.use('yarikake', c.i + '/' + x, c.near), { p: [x, 0, 0.47], d: [1, 0, 0] });
    if (m.nuno) inHand(props, c, 'nugui', -1);
  }
  if (m.yumi) hold(props, c, props.use('yumi', c.i, c.near, { seed: c.i % 2 }), m.yumi).set({ draw: m.yumi.draw, buzz: 0 });
  if (m.gusoku) {
    const [x, z] = m.gusoku.at;
    lay(props.use('gusokubitsu', c.i, c.near, { seed: c.i % 3, gusoku: true }), c, g, [x, 0, z], [Math.sin(m.gusoku.a), 0, Math.cos(m.gusoku.a)]);
  }
  if (m.hitsu) hold(props, c, props.use('gusokubitsu', c.i, c.near, { seed: 1 }), { p: m.hitsu.p, d: [0, 0, 1] });
  else if (m.oita) {
    const [x, z] = g.hako.at(-1),
      a = toward2(g.hako.at(-2), g.hako.at(-1));
    lay(props.use('gusokubitsu', c.i, c.near, { seed: 1 }), c, g, [x + 0.42 * Math.sin(a), 0, z + 0.42 * Math.cos(a)], [Math.sin(a), 0, Math.cos(a)]);
  }
  if (m.cho) aratame(props, c);
  if (path.yaku === 'hosu' && path.ban === 0) {
    const [a, b] = g.tsuna,
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    lay(props.use('mushiboshi', 'g' + g.id, c.near, { seed: g.id % 3, length: Math.round(L * 10) / 10 }), c, g, [a[0], 0, a[1]], [b[0] - a[0], 0, b[1] - a[1]]);
  }
}
const toward2 = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
/** 籾蔵の前の、俵の山（count 俵）と、敷き木。 */
function yama(props, c, count) {
  const g = c.path.game,
    [x, z] = g.yama;
  lay(props.use('shikigi', 'g' + g.id, c.near), c, g, [x, 0, z]);
  for (let i = 0; i < MOMI.n; i++) {
    if (i >= count) break;
    const s = slotAt(i);
    lay(props.use('tawara', `g${g.id}/y${i}`, c.near, { seed: i % 3 }), c, g, [x + s[0], s[1], z + s[2]], [1, 0, 0]);
  }
}
function momi(props, c) {
  const { motion: m } = c;
  if (m.tawara) katsugu(props, c);
  if (m.yama) yama(props, c, m.yama.count);
  if (m.sashi) hold(props, c, props.use('sashi', c.i, c.near), m.sashi);
  if (m.momi) inHand(props, c, 'hitotsukami', 1, { up: 0.03 });
  if (m.cho) aratame(props, c);
}

// ---- 松と竹・草刈り・塀・水門の舟 ----
function matsu(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.hashigo) {
    // 梯子: 根もとから、幹の上の端へ
    const [b, h] = g.hashigo;
    lay(props.use('matsubashigo', 'g' + g.id, c.near, { length: Math.round(Math.hypot(b, h) * 10) / 10 + 0.3 }), c, g, [0, 0, b], [0, h, -b], [0, b, h]);
  }
  if (m.hasami) inHand(props, c, 'kodogu', m.hasami.side, { d: [0, 0.5, 0.85], opt: { kind: 'hasami' } });
  if (m.eda && m.eda.p) lay(props.use('eda', c.i, c.near, { seed: 1 }), c, g, m.eda.p, [Math.sin(m.eda.spin), 0, Math.cos(m.eda.spin)], [0, 1, 0], c.ground(...g.c) ?? c.z);
  else if (m.eda === 1) hold(props, c, props.use('eda', c.i, c.near, { seed: 2, n: 3 }), { p: [0, 1.0, 0.3], d: [1, 0, 0] });
  if (path.yaku === 'atsume') lay(props.use('edayama', 'g' + g.id, c.near), c, g, [g.yama[0], 0, g.yama[1]], [1, 0, 0.3]);
}
function takeDraw(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.noko) hold(props, c, props.use('kodogu', c.i, c.near, { kind: 'noko' }), { p: m.noko.p, d: [0.15, 0, 1], y: [0, 1, 0] });
  if (m.nata) inHand(props, c, 'kodogu', -1, { d: [0, -0.5, 0.86], opt: { kind: 'nata' } });
  if (m.take) {
    const t = m.take,
      v = props.use('take', 'g' + g.id, c.near, { length: TAKE.long }),
      // 根もとから、組の −x へ倒れる。引いて行くときは、根もとが山へ移る
      ne = [t.ne[0] + (g.yama[0] + 2.6 - t.ne[0]) * t.drag, 0.04, t.ne[1] + (g.yama[1] - t.ne[1]) * t.drag];
    lay(v, c, g, ne, [-Math.sin(t.tilt), Math.cos(t.tilt), 0], [Math.cos(t.tilt), Math.sin(t.tilt), 0]);
    v.group.visible = !t.gone;
    lay(props.use('takeyama', 'g' + g.id, c.near), c, g, [g.yama[0], 0, g.yama[1]], [1, 0, 0]);
  }
}
function kusa(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.kama) inHand(props, c, 'kodogu', m.kama.side, { d: [0, -0.3, 0.95], opt: { kind: 'kama' } });
  if (m.kumade) hold(props, c, props.use('kumade_s', c.i, c.near), m.kumade);
  if (m.taba) {
    if (m.taba.se) {
      // 背の束: 背の 2 点に付ける
      const low = onBody(c, BACK, 0, A),
        top = onBody(c, BACK, 1, B),
        v = props.use('kusa', c.i, c.near, { seed: c.i % 3 });
      Y.subVectors(top, low).normalize();
      Z.set(Math.sin(c.yaw), 0, -Math.cos(c.yaw));
      X.crossVectors(Y, Z).normalize();
      Z.crossVectors(X, Y);
      v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      v.group.position.copy(low).addScaledVector(Z, -0.3).addScaledVector(Y, 0.05);
    } else if (m.taba.ji) hold(props, c, props.use('kusa', c.i, c.near, { seed: c.i % 3 }), { p: [0, 0, 0.5], d: [0, 0, 1] });
    lay(props.use('kusa', 'g' + g.id, c.near, { seed: g.id % 3, kind: 'yama' }), c, g, [m.kusayama.at[0], 0, m.kusayama.at[1]]);
  }
}
function hei(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.ashiba) lay(props.use('ashiba', 'g' + g.id, c.near, { h: g.ashiba }), c, g, [0, 0, 0]);
  if (m.kote) {
    inHand(props, c, 'kodogu', -1, { d: [0, 0.3, 0.95], opt: { kind: 'kote' } });
    inHand(props, c, 'koteita', 1, { up: 0.03 });
  }
  if (m.kawara) hold(props, c, props.use('kawara', c.i, c.near, { n: m.kawara.n ?? 1 }), { p: m.kawara.p, d: [0, 0, 1] });
  if (path.yaku === 'kawara') hold(props, c, props.use('kawara', c.i + '/y', c.near, { n: 5 }), { p: [-0.28, 0, 0.05], d: [0, 0, 1] });
  if (m.kawarayama) lay(props.use('kawara', 'g' + g.id, c.near, { n: 9 }), c, g, [m.kawarayama.at[0] - 0.2, 0, m.kawarayama.at[1]]);
  if (m.kuwa) hold(props, c, props.use('kuwa', c.i, c.near, { seed: c.i % 3 }), m.kuwa);
  if (m.ita) inHand(props, c, 'koteita', 1, { up: 0.03 });
  if (path.yaku === 'koneru') lay(props.use('konebune', 'g' + g.id, c.near), c, g, [g.fune[0], 0, g.fune[1]]);
}
/** 水門の舟（船頭の分として置く）。 */
function noribune(props, c) {
  const { motion: m, path } = c,
    g = path.game;
  if (m.fune) {
    const b = m.fune,
      base = (c.ground(...g.c) ?? c.z) + (path.lift ?? 0);
    lay(props.use('tabune', 'g' + g.id, c.near, { seed: 2, long: NORIBUNE.long, wide: 1.1, side: 0.3 }), c, g, [b.x, b.bob, b.z], [Math.sin(b.a), 0, Math.cos(b.a)], [0, 1, 0], base).set({ doro: 0 });
  }
  if (m.funasao) hold(props, c, props.use('sao', c.i, c.near, { length: SAO }), { p: m.funasao.top.map((v, n) => v - m.funasao.d[n] * 2.9), d: m.funasao.d });
}
/** 夜: 舟は、舟着きに着けたまま残る。 */
function funeLeft(props, c) {
  const g = c.path.game,
    base = (c.ground(...g.c) ?? c.z) + (c.path.lift ?? 0);
  lay(props.use('tabune', 'g' + g.id, c.near, { seed: 2, long: NORIBUNE.long, wide: 1.1, side: 0.3 }), c, g, [0, 0, -g.half[1] - 3.3], [0, 0, -1], [0, 1, 0], base).set({ doro: 0 });
}
void hashigoAt;
export const DRAW = { fuchimai, horizarai, matoba, teppo, ensho, bugu, momi, matsu, take: takeDraw, kusa, hei, fune: noribune };
/** 人が場を離れている間（夜・季節の外）も、その場に残る物。 */
export const AWAY = { horizarai: horiLeft, fune: funeLeft };
