// 狂言の稽古の、演じる所の前後: 礼・支度・片づけ・師の直し・ひと休みの茶。
//
// 稽古は、曲の全部ではなく、決めた所だけをする。座って礼をし、師が「今日は、どこの所だけ」と言い、支度をして、そこだけを演じ、済んだら、また座って礼をする。
//   hajime 始めの礼 ／ narabu 佐渡狐の支度（正先に脇差を置いて並ぶ） ／ owari 佐渡狐の終わりの礼と、脇差の片づけ ／ naoshi 師の直し ／ shimai 終わりの礼 ／ cha 茶
// 狐塚の支度と片づけ（縄を掛ける・解く）は、people_yukari_kozuka.js。
import { EASE, TE, Yaku, gripAlong, gripL, mirror, toward } from './people_yukari_kata.js';
import { kataru } from './people_yukari_koe.js';
import { OBI_TE, touch } from './people_yukari_kozuka.js';
import { OBI } from './people_yukari_mono.js';
import { ECHIGO, HIZA_OGI, KAKE, KAMAE_OGI, SADO, SAKI, SOSHA, TATE_ZA, mekuru } from './people_yukari_sado.js';

const YOMU = [0.02, 0.62, 0], // 膝の本を読む顔
  MID = [0.0, 0.2]; // 茶の盆を置く所（車座のまん中）
/** 礼をする座: 師は奥で正面を向き、権之進（見る人から左）と友人（右）が、師のほうへ向いて座る。頭を下げても当たらない広さ。 */
export const ZA = { S: { x: -0.04, z: -1.05, a: 0 }, D: { x: -0.86, z: 0.28, a: 2.2 }, E: { x: 0.86, z: 0.4, a: -2.25 } };
const cha3 = (x, z) => ({ x, z, a: toward([x, z], MID) }),
  /** 茶を飲む座（車座。礼の座から、膝で寄る）。 */
  CHA = { S: cha3(-0.16, -0.44), D: cha3(-0.66, 0.3), E: cha3(0.66, 0.46) };
/** 座ったまま、膝で寄る（2 度に分けて）。返り値は、着いた時刻。 */
function yoru(y, t, { x, z, a }) {
  const half = [(y.x + x) / 2, (y.z + z) / 2], turn = Math.atan2(Math.sin(a - y.a), Math.cos(a - y.a));
  y.trunk(t, 0.3, { lean: 0.2, curl: 0.05 });
  y.shift(t, 0.38, half, { yaw: y.a + turn / 2 });
  y.shift(t + 0.52, 0.38, [x, z], { yaw: y.a + turn / 2 });
  y.trunk(t + 0.9, 0.35, 'suwaru');
  return t + 0.9;
}
const seeing = (ko, T) => (t, y, long = 0.5) => ko.look(T(t), long, (s) => ({ to: [y.whereAt(s).x, y.whereAt(s).z, 1.3] }));
/** 座ったままの礼: 両の手をついて、頭を下げる。ogi が真なら、右の手は扇を握ったまま。返り値は、手を膝へ戻した時刻。 */
export function zarei(y, t, { fukai = 0.84, tome = 0.7, ogi = false } = {}) {
  const z = 0.31 + 0.19 * fukai, // 浅い礼ほど、手は膝の近くにつく
    TSUKU = { free: true, p: [-0.1, 0.05, z], f: [0.42, -0.1, 1], n: [0, -1, 0], hold: 'hira', pole: [-1, 0.4, -0.2] };
  y.hand('L', t, 0.7, mirror(TSUKU));
  y.hand('R', t, 0.7, ogi ? { free: true, p: [-0.13, 0.065, z - 0.02], ...gripAlong([0.75, 0.02, 0.62], [0.1, -1, 0]), pole: [-1, 0.4, -0.2] } : TSUKU);
  y.trunk(t + 0.05, 0.8, { lean: fukai, curl: 0.26 });
  y.look(t + 0.05, 0.75, [0, 0.38, 0]);
  const up = t + 0.85 + tome;
  y.trunk(up, 0.75, 'suwaru');
  y.look(up, 0.7, [0, 0.03, 0]);
  y.hand('L', up + 0.15, 0.6, 'hiza');
  y.hand('R', up + 0.15, 0.6, ogi ? HIZA_OGI : TE.hiza);
  return up + 0.75;
}
/** 本を膝に開いている子の礼（頭と上体だけ）。 */
const koRei = (ko, t) => {
  ko.trunk(t, 0.7, { lean: 0.3, curl: 0.16 });
  ko.look(t, 0.6, [0, 0.5, 0]);
  ko.trunk(t + 1.3, 0.7, 'suwaru');
  ko.look(t + 1.3, 0.6, YOMU);
};
const yakuOf = ({ S, D, E }) => ({ naomoto: S, gonnoshin: D, tomo: E, futari: [D, E] });

// ================================================================ 始めの礼
/** 座って礼をして、師が、今日する所を言う（id のせりふ）。二人は答えて、軽く頭を下げる。返り値は、立ち始める時刻。 */
export function hajime(T0, { S, D, E, ko }, serifu, id) {
  const T = (t) => T0 + t,
    iu = kataru(T0, yakuOf({ S, D, E }), serifu);
  for (const [y, t] of [[D, 0.5], [E, 0.57]]) zarei(y, T(t));
  zarei(S, T(0.73), { fukai: 0.55 });
  koRei(ko, T(0.65));
  const q = iu(id, 3.1, '座って礼をしてから、今日する所を言う');
  S.look(T(3.05), 0.4, (s) => ({ to: [D.whereAt(s).x, D.whereAt(s).z, 0.85], max: 1.1 }));
  S.look(T(q.t0 + (q.t1 - q.t0) * 0.45), 0.45, (s) => ({ to: [E.whereAt(s).x, E.whereAt(s).z, 0.85], max: 1.1 }));
  S.hand('R', T(q.t0 + 0.3), 0.6, { p: [-0.13, 1.0, 0.4], f: [0.1, 0.05, 1], n: [0.45, -0.85, 0.1], hold: 'hira', pole: [-1, -0.4, 0] }); // 手のひらで、前を示す
  S.hand('R', T(q.t1 - 0.5), 0.6, 'hiza');
  for (const y of [D, E]) y.look(T(3.05), 0.5, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 0.9], max: 1.1 }));
  const r = iu('礼2', q.t1 + 0.25, '二人が答えて、軽く頭を下げる');
  for (const [y, t] of [[D, r.t0], [E, r.t0 + 0.06]]) {
    y.trunk(T(t), 0.45, { lean: 0.34, curl: 0.12 });
    y.look(T(t), 0.4, [0, 0.35, 0]);
    y.trunk(T(t + 0.75), 0.5, 'suwaru');
    y.look(T(t + 0.75), 0.45, [0, 0.03, 0]);
  }
  S.look(T(r.t1 - 0.2), 0.5, [0, 0.03, 0]);
  return T(r.t1 + 0.1);
}

// ================================================================ 佐渡狐の支度
const o = OBI.kogatana, OL = Math.hypot(...o.y),
  /** 帯の脇差の所から、鞘の向きに d ずれた点。 */
  zure = (d) => o.p.map((v, i) => v + (d * o.y[i]) / OL),
  /** 帯へ差し込む手（d は、差し切るまでの残り）: 左の手は鍔のそばを、右の手は鞘のほうを握る。 */
  SASU_L = (d) => ({ p: zure(d), f: [-0.6, -0.8, -0.02], n: [-0.62, 0.48, -0.61], pole: [1, -0.3, -0.4] }),
  SASU_R = (d) => ({ p: zure(d - 0.105), ...gripAlong(o.y, [0.2, 0.8, -0.2]), pole: [-1, -0.3, 0.1] }),
  /** 脇差を横にして、胸の前に両手で持つ・額へ頂く（左の手が鞘を上から握り、右の手が柄を下から受ける。柄は右）。 */
  YOKO = (y, z) => ({ L: { p: [0.03, y, z], ...gripL([-1, 0.04, 0.05], [0, -1, 0]), pole: [1, -0.35, 0] }, R: { p: [-0.12, y - 0.035, z + 0.01], f: [0.1, 0.1, 1], n: [0.1, 1, -0.1], hold: 'hira', pole: [-1, -0.5, 0] } }),
  MOTSU = YOKO(1.08, 0.33),
  ITADAKU = YOKO(1.55, 0.25);
/** 帯の脇差を抜いて、胸の前に横にして持つ。 */
function nuku(y, t, k) {
  y.hand('L', t, 0.45, SASU_L(0));
  k.put(t + 0.5, { on: 'L', who: y });
  y.hand('L', t + 0.52, 0.22, SASU_L(0.16));
  y.hand('L', t + 0.74, 0.5, MOTSU.L, { arc: [0.02, 0.05, 0.12] });
  y.hand('R', t + 0.8, 0.5, MOTSU.R);
}
/** 正先に下に居て、脇差を頂き、床に置いて、立つ。t は着いた時刻。返り値は、立ち上がった時刻。 */
function oku(y, t, k, at) {
  const yuka = (s, x, h) => ({ stage: true, p: [at.p[0] + x, h, at.p[2]], f: [0, -0.15, 1], n: [0, s === 'L' ? -1 : 1, -0.15], hold: s === 'L' ? 'kobushi' : 'hira', pole: [s === 'L' ? 1 : -1, 0.5, -0.3] });
  y.sit(t, { hands: false, long: 0.9 });
  for (const s of ['R', 'L']) y.hand(s, t + 0.45, 0.45, ITADAKU[s]);
  y.look(t + 0.85, 0.3, [0, 0.36, 0]);
  y.trunk(t + 0.92, 0.3, { lean: 0.2, curl: 0.1 });
  y.trunk(t + 1.3, 0.45, { lean: 0.98, curl: 0.2, fore: 0.05 });
  y.look(t + 1.3, 0.4, [0, 0.5, 0]);
  y.hand('L', t + 1.3, 0.45, yuka('L', 0, 0.05), { arc: [0, 0.03, 0.12] });
  y.hand('R', t + 1.3, 0.45, yuka('R', -0.15, 0.035), { arc: [0, 0.03, 0.12] });
  k.put(t + 1.76, at, 0.08);
  y.hand('RL', t + 1.84, 0.36, 'hiza');
  y.trunk(t + 1.88, 0.4, 'suwaru');
  y.look(t + 1.95, 0.4, [0, 0.05, 0]);
  return y.rise(t + 2.1, { long: 0.95 });
}
/** 礼の座から立って、越後・佐渡の順に、賭けた脇差を正先へ置き、三人が横に並んで座る。mono = { ogi: 直幹の扇, kogatana: { E, D } }。返り値は、並び終わった時刻。 */
export function narabu(T0, { S, D, E, ko }, mono) {
  const T = (t) => T0 + t,
    see = seeing(ko, T);
  // 奏者は、ワキ座に下に居て、帯の扇を取る
  S.rise(T(0.1));
  S.look(T(0.5), 0.5, [0, 0.03, 0]);
  const s1 = S.walk(S.turn(T(1.15), 1.4, 0.85), [[0.66, -0.55], [1.16, 0.28], SOSHA], { v: 0.92, step: 0.33, end: -0.06 });
  S.sit(s1 + 0.1, { hands: false });
  S.hand('L', s1 + 0.5, 0.7, 'hiza');
  S.hand('R', s1 + 0.7, 0.55, { ...OBI_TE });
  mono.ogi.put(s1 + 1.3, { on: 'R', who: S }, 0.1);
  S.hand('R', s1 + 1.45, 0.65, TATE_ZA);
  // 越後
  E.rise(T(0), { long: 0.95 });
  E.look(T(0.4), 0.5, [0, 0.03, 0]);
  const e1 = E.walk(E.turn(T(0.9), -0.45, 1.0), [SAKI], { v: 0.8, step: 0.3, end: 0 });
  nuku(E, e1 - 1.75, mono.kogatana.E);
  const e2 = oku(E, e1, mono.kogatana.E, KAKE[0]),
    e3 = E.walk(e2, [[0.8, 0.12]], { v: 0.75, step: 0.26, face: -0.15 }); // 右のうしろへ引いて、佐渡の置くのを待つ
  E.look(e2 + 0.2, 0.4, (s) => ({ to: [D.whereAt(s).x, D.whereAt(s).z, 1.1], max: 1.1 }));
  // 佐渡
  D.rise(e2 - 2.0, { long: 0.95 });
  D.look(e2 - 1.6, 0.5, [0, 0.03, 0]);
  const d1 = D.walk(D.turn(e2 - 1.05, 0.42, 1.0), [[-0.32, 1.0], SAKI], { v: 0.95, step: 0.33, end: 0 });
  nuku(D, d1 - 2.1, mono.kogatana.D);
  const d2 = oku(D, d1, mono.kogatana.D, KAKE[1]),
    d3 = D.walk(D.turn(d2 - 0.05, -1.5, 0.75), [[-0.5, 1.03], SADO], { v: 1.0, step: 0.34, end: 0.06 });
  D.sit(d3 + 0.05, { long: 1.1 });
  E.look(d2 + 1.0, 0.5, [0, 0.03, 0]);
  const e4 = E.walk(Math.max(e3, d2 + 1.25), [[0.34, 0.5], ECHIGO], { v: 0.85, step: 0.3, end: 0 });
  E.sit(e4 + 0.05, { long: 1.1 });
  see(1.6, S);
  see(4.2, E);
  ko.look(T(7.0), 0.5, YOMU);
  see(d1 - T0 + 0.6, D);
  return Math.max(d3, e4) + 1.25;
}

// ================================================================ 佐渡狐の、終わりの礼と片づけ
/** 並んだまま向き合って礼をし、越後が、正先の脇差を 2 本とも取って、1 本を佐渡へ返す。返り値は、師の直しを始める時刻。 */
export function owari(T0, { S, D, E, ko }, serifu, mono) {
  const T = (t) => T0 + t,
    iu = kataru(T0, yakuOf({ S, D, E }), serifu),
    { E: kE, D: kD } = mono.kogatana;
  S.hand('R', T(0), 0.5, HIZA_OGI);
  S.look(T(0.1), 0.4, [0, 0.03, 0]);
  S.turn(T(0.2), -0.9, 0.65);
  E.look(T(0.3), 0.4, [0, 0.03, 0]);
  E.turn(T(0.35), 0.74, 0.7); // 頭を下げても、向かいの師に当たらない向き
  E.trunk(T(0.35), 0.5, 'suwaru');
  D.turn(T(0.4), 0.95, 0.75);
  D.trunk(T(0.35), 0.5, 'suwaru');
  D.look(T(0.4), 0.4, [0, 0.03, 0]);
  const q = iu('礼3', 1.0, '三人が向き合って座り直し、師が、稽古の切り上げを告げる'),
    b = q.t1 + 0.2;
  iu('礼4', b + 0.15, '二人が答えて、三人で礼をする');
  zarei(D, T(b));
  zarei(E, T(b + 0.06));
  zarei(S, T(b + 0.2), { fukai: 0.45, ogi: true });
  koRei(ko, T(b + 0.1));
  // ---- 越後は、正先の 2 本を、両の手のひらにすくい、自分の 1 本を帯へ差す ----
  const t = b + 2.55, naka = (KAKE[0].p[2] + KAKE[1].p[2]) / 2,
    SUKUU = (s, x) => ({ stage: true, p: [KAKE[0].p[0] + x, 0.03, naka], f: [0, 0.05, 1], n: [0, 1, 0], hold: 'hira', pole: [s === 'L' ? 1 : -1, 0.5, -0.3] }),
    KAKAERU = { R: { p: [-0.12, 1.04, 0.36], f: [0.12, 0.12, 1], n: [0, 1, -0.12], hold: 'hira', pole: [-1, -0.45, 0] }, L: { p: [0.17, 1.04, 0.36], f: [-0.12, 0.12, 1], n: [0, 1, -0.12], hold: 'hira', pole: [1, -0.45, 0] } };
  E.turn(T(t), 0.36, 0.6);
  E.look(T(t + 0.1), 0.4, [0, 0.5, 0]);
  E.trunk(T(t + 0.4), 0.45, { lean: 1.02, curl: 0.2, fore: 0.08 });
  E.hand('R', T(t + 0.4), 0.45, SUKUU('R', -0.1), { arc: [-0.03, 0.05, 0.05] });
  E.hand('L', T(t + 0.4), 0.45, SUKUU('L', 0.15), { arc: [0.03, 0.05, 0.05] });
  for (const [k, z, z1] of [[kE, KAKE[0].p[2] - naka, 0.018], [kD, KAKE[1].p[2] - naka, -0.018]]) {
    k.put(T(t + 0.88), { on: 'R', who: E, slide: -0.1, off: [0, 0, z] });
    k.put(T(t + 0.92), { on: 'R', who: E, slide: -0.1, off: [0, 0, z1] }, 0.35); // 2 本を寄せる
  }
  E.trunk(T(t + 1.0), 0.5, 'suwaru');
  for (const s of ['R', 'L']) E.hand(s, T(t + 1.0), 0.5, KAKAERU[s], { arc: [0, 0.03, 0.1] });
  E.look(T(t + 1.1), 0.4, [0.1, 0.3, 0]);
  E.hand('L', T(t + 1.6), 0.3, { p: [0.03, 1.1, 0.36], ...gripL([-1, 0.04, 0.05], [0, -1, 0]), pole: [1, -0.35, 0] });
  kE.put(T(t + 1.92), { on: 'L', who: E }, 0.08);
  E.hand('L', T(t + 2.0), 0.42, SASU_L(0.3), { arc: [0.05, 0.08, 0.1] });
  E.hand('R', T(t + 2.0), 0.4, { ...KAKAERU.R, p: [-0.2, 1.0, 0.4] });
  E.hand('L', T(t + 2.42), 0.32, SASU_L(0));
  kE.put(T(t + 2.75), { on: 'obi', who: E }, 0.12);
  // ---- もう 1 本を、佐渡へ返す ----
  E.turn(T(t + 1.7), -1.45, 0.95);
  D.look(T(t + 0.6), 0.5, (s) => ({ to: [E.whereAt(s).x, E.whereAt(s).z, 0.8], max: 1.1 }));
  D.shift(T(t + 1.9), 0.5, [SADO[0] + 0.24, SADO[1] + 0.01], { yaw: 1.55 });
  E.look(T(t + 2.7), 0.4, (s) => ({ to: [D.whereAt(s).x, D.whereAt(s).z, 0.85], max: 1.1 }));
  E.hand('L', T(t + 2.85), 0.4, { ...KAKAERU.L, p: [0.2, 1.0, 0.44] });
  E.hand('R', T(t + 2.85), 0.45, { ...KAKAERU.R, p: [-0.1, 1.0, 0.44] });
  const uke = (s, u, me) => {
    // 越後の手のひらの間の、鞘を上から握る
    const q2 = E.core(s), p = Yaku.stage(q2.where, q2.R.p.map((v, i) => v + (i === 0 ? 0.205 : 0))), a = me.where.a;
    return { stage: true, p, f: [Math.sin(a), 0, Math.cos(a)], n: [0, -1, 0], pole: [-Math.cos(a), 0.3, Math.sin(a)] };
  };
  D.hand('R', T(t + 3.0), 0.45, uke);
  D.hand('L', T(t + 3.0), 0.45, 'hiza');
  kD.put(T(t + 3.47), { on: 'R', who: D, slide: 0.105 }, 0.06);
  E.hand('RL', T(t + 3.6), 0.45, 'hiza');
  D.hand('R', T(t + 3.55), 0.42, SASU_R(0.3), { arc: [0, 0.05, 0.08] });
  D.look(T(t + 3.5), 0.4, [0.22, 0.5, 0]);
  D.hand('R', T(t + 3.97), 0.32, SASU_R(0));
  kD.put(T(t + 4.3), { on: 'obi', who: D }, 0.12);
  D.hand('R', T(t + 4.4), 0.4, 'hiza');
  D.look(T(t + 4.4), 0.4, [0, 0.03, 0]);
  E.look(T(t + 4.0), 0.4, [0, 0.03, 0]);
  return T(t + 3.4);
}

// ================================================================ 師の直し
/** 佐渡狐の並びの所から、師が立って、権之進の構えを直し、並んで運びと足拍子を見せ、礼の座へ戻る。mono = { ogi: 直幹の扇 }。返り値は { end: 三人が座った時刻, hakobi: 二人の運びの始まり }。 */
export function naoshi(T0, { S, D, E, ko }, serifu, mono) {
  const T = (t) => T0 + t,
    iu = kataru(T0, yakuOf({ S, D, E }), serifu),
    see = seeing(ko, T);
  // 師は、立って出て、扇でまん中を指す
  const MAN = [-0.06, 0.38],
    YOKO = -1.05; // 権之進は、横を向いて構える（うしろの師の手が、見る人から見える）
  S.rise(T(0.1), { hands: false });
  S.hand('R', T(0.35), 0.9, KAMAE_OGI);
  S.hand('L', T(0.5), 0.7, 'kamae');
  S.look(T(0.3), 0.6, (t) => ({ to: [D.whereAt(t).x, D.whereAt(t).z, 1.0] }));
  S.walk(T(1.3), [[0.74, 0.3]], { v: 0.7, step: 0.28, end: -1.2 });
  const a1 = iu('型1', 2.6, '扇で、まん中を指して呼ぶ');
  S.hand('R', T(2.7), 0.5, { p: [-0.12, 1.06, 0.42], ...gripAlong([-0.1, -0.2, 0.95], [0.9, -0.2, 0]), pole: [-1, -0.45, 0] });
  S.hand('R', T(a1.t1 - 0.2), 0.5, KAMAE_OGI);
  D.rise(T(3.0));
  D.look(T(3.6), 0.4, [0, 0.03, 0]);
  D.walk(D.turn(T(4.1), toward([D.x, D.z], MAN), 0.4), [MAN], { v: 0.8, end: YOKO });
  // 友人は、右の側へよけて座り、見ている
  E.rise(T(1.9));
  E.look(T(2.4), 0.4, [0, 0.03, 0]);
  const e0 = E.walk(E.turn(T(2.9), 1.3, 0.95), [[0.6, 1.2], [1.26, 0.98], [1.36, 0.36]], { v: 0.8, step: 0.32, end: -1.5 });
  E.sit(e0 + 0.05);
  E.look(e0 + 0.6, 0.6, (t) => ({ to: [D.whereAt(t).x, D.whereAt(t).z, 1.1] }));
  // 扇を帯へ差して、うしろへ回る
  S.hand('R', T(5.3), 0.5, { ...OBI_TE });
  mono.ogi.put(T(5.82), { on: 'obi', who: S }, 0.1);
  S.hand('R', T(5.95), 0.45, 'kamae');
  const s1 = S.walk(T(6.1), [[MAN[0] - 0.56 * Math.sin(YOKO), MAN[1] - 0.56 * Math.cos(YOKO)]], { v: 0.5, step: 0.25, end: YOKO }) - T0;
  // 腰に手を添えて、落とさせる
  S.trunk(T(s1), 0.5, { lean: 0.36, curl: 0.06, low: 0.07 });
  S.look(T(s1), 0.4, [0, 0.42, 0]);
  S.hand('R', T(s1 + 0.1), 0.5, touch(D, [-0.21, 0.9, -0.03], [0.15, -0.35, 1], [1, 0.1, 0], { pole: [-1, 0, -0.3] }));
  S.hand('L', T(s1 + 0.1), 0.5, touch(D, [0.21, 0.9, -0.03], [-0.15, -0.35, 1], [-1, 0.1, 0], { pole: [1, 0, -0.3] }));
  iu('型2', s1 + 0.4, 'うしろへ回り、腰に両手を添えて落とさせる');
  D.trunk(T(s1 + 0.9), 0.9, { lean: 0.2, curl: 0.04, low: 0.05 }, { ease: EASE.nazoru });
  S.trunk(T(s1 + 0.9), 0.9, { lean: 0.42, curl: 0.06, low: 0.12 }, { ease: EASE.nazoru });
  // 肘を張らせる
  const HIJI = (x, y) => [touch(D, [-x, y, -0.05], [0.3, 0.1, 1], [0.4, 0.9, 0.1], { pole: [-1, 0, -0.3] }), touch(D, [x, y, -0.05], [-0.3, 0.1, 1], [-0.4, 0.9, 0.1], { pole: [1, 0, -0.3] })];
  S.trunk(T(s1 + 2.6), 0.5, { lean: 0.3, curl: 0.05, low: 0.04 });
  [HIJI(0.33, 0.97), HIJI(0.4, 1.02)].forEach(([r, k], i) => {
    S.hand('R', T(s1 + 2.6 + 0.75 * i), i ? 0.6 : 0.5, r);
    S.hand('L', T(s1 + 2.6 + 0.75 * i), i ? 0.6 : 0.5, k);
  });
  iu('型3', s1 + 3.0, '肘を外へ張らせる');
  const HIROI = { p: [-0.245, 0.865, 0.19], f: [0.34, -0.68, 0.64], n: [0.7, -0.1, -0.72], pole: [-1, 0.12, -0.08] };
  D.hand('RL', T(s1 + 3.4), 0.6, HIROI, { ease: EASE.nazoru });
  S.hand('RL', T(s1 + 4.3), 0.45, 'kamae');
  S.trunk(T(s1 + 4.3), 0.45, 'kamae');
  S.look(T(s1 + 4.3), 0.4, [0, 0.03, 0]);
  // 右どなりに並んで構え、運びを見せる
  const TONARI = [-0.92, 0.38], s2 = S.walk(S.turn(T(s1 + 4.5), -2.2, 0.6), [[0.05, -0.24], [-0.7, -0.2], TONARI], { v: 0.85, step: 0.32, end: 0 }) - T0;
  D.turn(T(s1 + 5.6), 0, 0.8);
  S.look(T(s1 + 5.6), 0.4, (t) => ({ to: [D.whereAt(t).x, D.whereAt(t).z, 1.1] }));
  S.look(T(s2 + 0.2), 0.4, [0, 0.03, 0]);
  D.look(T(s2 - 0.3), 0.4, [-0.75, 0.1, 0]); // 横目で師の構えを見る
  D.look(T(s2 + 0.9), 0.4, [0, 0.03, 0]);
  iu('型4', s2 + 0.2, 'となりに並んで構え、運びと足拍子を見せる');
  const go = { v: 0.52, step: 0.29, first: 'L' }, s3 = Math.max(S.walk(T(s2 + 1.4), [[TONARI[0], 1.24]], go), D.walk(T(s2 + 1.5), [[MAN[0], 1.24]], go)) - T0;
  // 足拍子: 師が踏み、あとから踏む
  S.stamp(T(s3 + 0.6), 'R');
  S.stamp(T(s3 + 1.15), 'L');
  D.look(T(s3 + 0.35), 0.3, [-0.7, 0.4, 0]);
  D.look(T(s3 + 1.35), 0.3, [0, 0.03, 0]);
  D.stamp(T(s3 + 1.95), 'R');
  D.stamp(T(s3 + 2.5), 'L');
  S.look(T(s3 + 1.4), 0.35, [0.85, 0.35, 0]);
  S.look(T(s3 + 2.6), 0.2, [0.8, 0.45, 0]);
  S.look(T(s3 + 2.85), 0.3, [0.8, 0.05, 0]);
  const a5 = iu('型5', s3 + 2.8, 'うなずく。権之進が頭を下げる');
  D.look(T(s3 + 3.0), 0.3, [-0.7, 0.05, 0]);
  D.trunk(T(a5.t1 - 0.4), 0.35, { lean: 0.38, curl: 0.08 });
  D.trunk(T(a5.t1 + 0.1), 0.4, 'kamae');
  D.hand('RL', T(a5.t1 - 0.4), 0.5, 'kamae');
  D.look(T(a5.t1 + 0.2), 0.3, [0, 0.03, 0]);
  S.look(T(a5.t1 + 0.1), 0.3, [0, 0.03, 0]);
  // ---- 礼の座へ戻る ----
  const s4 = S.walk(S.turn(T(a5.t1 + 0.2), -2.85, 0.9), [[-1.08, 0.2], [-0.8, -0.75], [ZA.S.x, ZA.S.z]], { v: 0.85, step: 0.32, end: ZA.S.a }),
    d4 = D.walk(D.turn(T(a5.t1 + 0.9), -2.2, 0.85), [[ZA.D.x + 0.25, 0.8], [ZA.D.x, ZA.D.z]], { v: 0.75, step: 0.3, end: ZA.D.a });
  E.rise(T(a5.t1 - 0.4));
  E.look(T(a5.t1), 0.4, [0, 0.03, 0]);
  const e4 = E.walk(T(a5.t1 + 0.8), [[ZA.E.x, ZA.E.z]], { v: 0.7, step: 0.28, end: ZA.E.a });
  for (const [y, t] of [[S, s4], [D, d4], [E, e4]]) y.sit(t + 0.05);
  // 子は、読んだ所を指でたどりながら待つ
  see(1.2, S);
  ko.look(T(3.6), 0.5, YOMU);
  mekuru(ko, T(4.8));
  see(s1 + 0.8, D);
  ko.look(T(s2 - 0.4), 0.5, YOMU);
  see(s3 + 0.5, S);
  ko.look(T(a5.t1), 0.5, YOMU);
  return { end: Math.max(s4, d4, e4) + 1.35, hakobi: T(s2 + 1.5) };
}

// ================================================================ 狐塚の、終わりの礼
/** 礼の座で礼をして、切り上げる。返り値は、手を膝へ戻した時刻。 */
export function shimai(T0, { S, D, E, ko }, serifu) {
  const T = (t) => T0 + t,
    iu = kataru(T0, yakuOf({ S, D, E }), serifu);
  const q = iu('礼3', 0.45, '礼の座へ戻って、師が、稽古の切り上げを告げる'),
    b = q.t1 + 0.2;
  S.look(T(0.4), 0.4, (s) => ({ to: [D.whereAt(s).x, D.whereAt(s).z, 0.85], max: 1.0 }));
  iu('礼4', b + 0.15, '二人が答えて、三人で礼をする');
  zarei(D, T(b));
  zarei(E, T(b + 0.06));
  koRei(ko, T(b + 0.1));
  return zarei(S, T(b + 0.2), { fukai: 0.55 }) + 0.1;
}

// ================================================================ ひと休みの茶
/** 盆と湯のみの、ふだんの所（十一郎の前の床）。湯のみは、盆のまん中からのずれ [左, 前]。 */
export const BON = { p: [1.47, 0, -1.25], a: -0.82 },
  WAN = [[0.085, 0.075], [0.02, -0.095], [0.115, -0.045]];
/** 縁のある物を両手で持つ手（胸の座標）。 */
const SASAGERU = { p: [-0.185, 0.985, 0.4], f: [0.28, 0.05, 1], n: [0.35, 0.9, 0], hold: 'hira', pole: [-1, -0.5, -0.1] };
const flatAt = (x, z, a, y = 0) => ({ p: [x, y, z], y: [0, 1, 0], z: [Math.sin(a), 0, Math.cos(a)] });

/** 礼の座から膝で寄って車座になり、十一郎の運んだ茶を飲んで、もとの座へ戻る。mono = { hon, bon, wan: [湯のみ 3 つ] }。返り値は、子が本に戻った時刻。 */
export function cha(T0, { S, D, E, ko }, serifu, mono) {
  const T = (t) => T0 + t - 1.6, // 子は、呼ばれるとすぐ動き出す
    iu = kataru(T(0), yakuOf({ S, D, E }), serifu),
    see = seeing(ko, T);
  for (const [y, k, t] of [[S, 'S', 1.75], [D, 'D', 2.0], [E, 'E', 2.15]]) yoru(y, T(t), CHA[k]);
  // ---- 十一郎が茶を運ぶ ----
  const H = ko.h, HON = { p: [1.47, 0.004, -1.86], y: [0, 1, 0], z: [-0.68, 0, 0.73] }, // 膝の右わき
    HIZA_NO = mono.hon.keys[0].at, MOCHIAGE = { ...HIZA_NO, p: [0, 0.43, 0.4] }, // 膝から前へ持ち上げた所
    HON_TE = (up) => ({ stage: true, p: [HON.p[0] + 0.09, 0.05 + up, HON.p[2] + 0.1], f: [-0.75, -0.35, -0.5], n: [0.3, -0.9, 0.2], hold: 'tsumami', pole: [-0.4, 0.5, -0.6] });
  // 本は、両手で前へ持ち上げてから、右わきの床へ回して置く（膝からまっすぐ床へ動かすと、裾を抜ける）
  ko.hand('RL', T(2.05), 0.3, { ...TE.hon, p: [-0.15, 0.45, 0.4] });
  mono.hon.put(T(2.05), MOCHIAGE, 0.3);
  mono.hon.put(T(2.35), { on: 'yuka', ...HON, arc: 0.1 }, 0.55);
  ko.hand('R', T(2.35), 0.55, HON_TE(0), { arc: [-0.06, 0.1, 0.06] });
  ko.hand('L', T(2.35), 0.5, 'hiza');
  ko.trunk(T(2.3), 0.5, { lean: 0.35, curl: 0.1, twist: -0.3 });
  ko.look(T(2.2), 0.4, [-0.45, 0.55, 0]);
  const edge = (c, a, k) => (t, u, me) => {
    // 盆のふちに添える手。c = 盆のまん中（舞台）
    const w = me.where, q = Yaku.local(w, [c[0], 0.012, c[1]]);
    void a;
    return { free: true, p: [q[0] + k * 0.215, q[1] + 0.012, q[2] - 0.02], f: [-k * 0.3, -0.25, 0.95], n: [-k * 0.85, 0.35, 0.2], hold: 'hira', pole: [k, 0, -0.3] };
  };
  ko.trunk(T(3.0), 0.55, { lean: 1.0, curl: 0.2, fore: 0.08 });
  ko.look(T(3.0), 0.45, [0, 0.6, 0]);
  ko.hand('R', T(3.0), 0.55, edge(BON.p.filter((_, i) => i !== 1), 0, -1));
  ko.hand('L', T(3.0), 0.55, edge(BON.p.filter((_, i) => i !== 1), 0, 1));
  /** 子が胸の前に捧げ持つ盆の、舞台での置き方。 */
  const held = (dx, dz) => (t) => {
    const q = ko.core(t), c = q.chest.point([0, 0.965, 0.42]), w = q.where, a = w.a, p = Yaku.stage(w, c);
    return { p: [p[0] + dx * Math.cos(a) + dz * Math.sin(a), p[1] + (dx || dz ? 0.013 : 0), p[2] + dz * Math.cos(a) - dx * Math.sin(a)], y: [0, 1, 0], z: [Math.sin(a), 0, Math.cos(a)] };
  };
  const onTray = (c, a, [dx, dz]) => flatAt(c[0] + dx * Math.cos(a) + dz * Math.sin(a), c[1] + dz * Math.cos(a) - dx * Math.sin(a), a, 0.013),
    tray = [mono.bon, ...mono.wan], off = [[0, 0], ...WAN],
    lift = (t, long = 0.6) => tray.forEach((m, i) => m.put(T(t), { on: held(...off[i]) }, long)),
    down = (t, c, a, long = 0.55) => tray.forEach((m, i) => m.put(T(t), { on: 'yuka', ...(i ? onTray(c, a, off[i]) : flatAt(c[0], c[1], a)) }, long));
  lift(3.6);
  ko.hand('RL', T(3.6), 0.6, SASAGERU);
  ko.trunk(T(3.6), 0.6, 'suwaru');
  ko.look(T(3.7), 0.5, [0, 0.2, 0]);
  ko.pose(T(4.2), 0.55, 'katahiza');
  ko.pose(T(4.72), 0.55, 'tatsu');
  ko.trunk(T(4.7), 0.5, { lean: 0.1, curl: 0.03 });
  const KZ = [0.42, -0.15], k1 = ko.walk(ko.turn(T(5.3), 0.05, 0.5), [[1.72, -0.75], [1.4, -0.05], [0.9, 0.0], KZ], { v: 0.62, step: 0.28, end: toward(KZ, MID) }) - T0;
  ko.pose(T(k1 + 0.05), 0.55, 'katahiza');
  ko.pose(T(k1 + 0.55), 0.55, 'seiza');
  ko.trunk(T(k1 + 0.1), 0.9, 'suwaru');
  const C = [MID[0] + 0.02, MID[1] - 0.02], CA = toward(KZ, MID);
  ko.trunk(T(k1 + 1.1), 0.6, { lean: 1.0, curl: 0.2, fore: 0.08 });
  ko.look(T(k1 + 1.1), 0.5, [0, 0.6, 0]);
  down(k1 + 1.1, C, CA, 0.6);
  ko.hand('R', T(k1 + 1.1), 0.6, edge(C, 0, -1));
  ko.hand('L', T(k1 + 1.1), 0.6, edge(C, 0, 1));
  ko.hand('RL', T(k1 + 1.85), 0.5, 'hiza');
  ko.trunk(T(k1 + 1.85), 0.5, 'suwaru');
  ko.look(T(k1 + 1.9), 0.4, (t) => ({ to: [S.whereAt(t).x, S.whereAt(t).z, 0.8] }));
  // ---- 茶を飲む ----
  const Q = k1 + 1.9, who = [S, E, D];
  /** 湯のみを、両手で持つ。k = 1 で口もと。 */
  const wanTe = (k) => ({ p: [-0.036, 1.07 + 0.275 * k, 0.29 - 0.115 * k], f: [0.62, 0.35, 0.65 - 0.55 * k], n: [0.75, 0, -0.62], pole: [-1, -0.45, 0] });
  who.forEach((y, i) => {
    const t = Q + 0.8 * i, at = onTray(C, CA, WAN[i]).p, m = mono.wan[i];
    y.trunk(T(t), 0.55, { lean: 0.98, curl: 0.2, fore: 0.06 });
    y.look(T(t), 0.45, [0, 0.5, 0]);
    y.hand('R', T(t), 0.55, (s, u, me) => {
      const w = me.where, b = Math.atan2(at[0] - w.x, at[2] - w.z), f = [Math.sin(b), -0.25, Math.cos(b)];
      return { stage: true, p: [at[0] - 0.035 * Math.cos(b), 0.055, at[2] + 0.035 * Math.sin(b)], f, n: [Math.cos(b), 0, -Math.sin(b)], pole: [-Math.cos(b), 0.2, Math.sin(b)] };
    });
    // 湯のみは、右の手のひらの内に立てて持つ
    const cup = (s) => {
      const q = y.core(s), h = q.R, x = h.n, p = h.p.map((v, n) => v + 0.036 * x[n]);
      return { p: Yaku.stage(q.where, [p[0], p[1] - 0.03, p[2]]), y: Yaku.dirStage(q.where, tilt(s)), z: Yaku.dirStage(q.where, [0, 0, 1]) };
    };
    const D0 = Q + 2.9 + 0.45 * i, tilt = (s) => {
      const k = Math.max(0, Math.min(1, Math.min((s - T(D0)) / 0.6, (T(D0 + 1.9) - s) / 0.5)));
      return [0, Math.cos(0.9 * k), -Math.sin(0.9 * k)];
    };
    m.put(T(t + 0.56), { on: cup }, 0.08);
    y.trunk(T(t + 0.6), 0.5, 'suwaru');
    y.hand('R', T(t + 0.6), 0.6, wanTe(0));
    y.hand('L', T(t + 0.65), 0.6, { ...mirror(wanTe(0)), p: [0.045, 1.05, 0.29], hold: 'hira' });
    y.look(T(t + 0.7), 0.5, [0, 0.35, 0]);
    // 飲む
    y.hand('R', T(D0 - 0.35), 0.6, wanTe(1));
    y.hand('L', T(D0 - 0.35), 0.6, { ...mirror(wanTe(1)), p: [0.045, 1.33, 0.17], hold: 'hira' });
    y.look(T(D0 - 0.1), 0.6, [0, -0.16, 0]);
    y.lids(T(D0), 0.3, 0.8);
    y.lids(T(D0 + 1.6), 0.3, 0);
    y.look(T(D0 + 1.6), 0.5, [0, 0.1, 0]);
    y.hand('R', T(D0 + 1.75), 0.6, wanTe(0));
    y.hand('L', T(D0 + 1.75), 0.6, { ...mirror(wanTe(0)), p: [0.045, 1.05, 0.29], hold: 'hira' });
  });
  // ---- 湯のみを盆へ戻す ----
  const R = Q + 6.4;
  who.forEach((y, i) => {
    const t = R + 0.85 * i, at = onTray(C, CA, WAN[i]);
    y.trunk(T(t), 0.55, { lean: 0.98, curl: 0.2, fore: 0.06 });
    y.look(T(t), 0.45, [0, 0.5, 0]);
    y.hand('L', T(t), 0.4, 'hiza');
    y.hand('R', T(t), 0.55, (s, u, me) => {
      const w = me.where, b = Math.atan2(at.p[0] - w.x, at.p[2] - w.z), f = [Math.sin(b), -0.25, Math.cos(b)];
      return { stage: true, p: [at.p[0] - 0.035 * Math.cos(b), 0.055, at.p[2] + 0.035 * Math.sin(b)], f, n: [Math.cos(b), 0, -Math.sin(b)], pole: [-Math.cos(b), 0.2, Math.sin(b)] };
    });
    mono.wan[i].put(T(t + 0.56), { on: 'yuka', ...at }, 0.08);
    y.hand('R', T(t + 0.62), 0.5, 'hiza');
    y.trunk(T(t + 0.62), 0.5, 'suwaru');
    y.look(T(t + 0.62), 0.4, [0, 0.05, 0]);
  });
  // ---- 師が、腰の構えを手で見せながら話す。二人はうなずいて、笑う ----
  const N = R + 2.7, n = iu('休2', N, '腰の高さを、手で見せながら話す');
  S.hand('L', T(N + 0.2), 0.5, { p: [0.17, 1.0, 0.38], f: [-0.2, 0.05, 1], n: [-0.1, -1, 0], hold: 'hira', pole: [1, -0.3, 0] });
  S.hand('L', T(N + 1.1), 0.45, { p: [0.17, 0.88, 0.4], f: [-0.2, 0.05, 1], n: [-0.1, -1, 0], hold: 'hira', pole: [1, -0.3, 0] });
  S.hand('L', T(n.t1 + 0.1), 0.5, 'hiza');
  const mukau = (h) => (t) => ({ to: [S.whereAt(t).x, S.whereAt(t).z, h] });
  for (const y of [D, E]) y.look(T(N - 0.1), 0.4, mukau(0.85));
  D.look(T(N + 1.7), 0.2, mukau(0.45)); // うなずく
  D.look(T(N + 1.95), 0.25, mukau(0.85));
  for (const y of [D, E]) {
    y.laugh(T(n.t1 + 0.3), T(n.t1 + 1.5), 0.6);
    y.look(T(n.t1 + 1.8), 0.5, [0, 0.03, 0]);
  }
  S.laugh(T(n.t1 + 0.4), T(n.t1 + 1.4), 0.5);
  // ---- 十一郎が盆を下げる ----
  const G = R + 2.45;
  ko.trunk(T(G), 0.55, { lean: 1.0, curl: 0.2, fore: 0.08 });
  ko.look(T(G), 0.45, [0, 0.6, 0]);
  ko.hand('R', T(G), 0.55, edge(C, 0, -1));
  ko.hand('L', T(G), 0.55, edge(C, 0, 1));
  lift(G + 0.6);
  ko.hand('RL', T(G + 0.6), 0.6, SASAGERU);
  ko.trunk(T(G + 0.6), 0.6, 'suwaru');
  ko.look(T(G + 0.7), 0.5, [0, 0.2, 0]);
  ko.pose(T(G + 1.2), 0.55, 'katahiza');
  ko.pose(T(G + 1.72), 0.55, 'tatsu');
  ko.trunk(T(G + 1.7), 0.5, { lean: 0.1, curl: 0.03 });
  const KA = toward([1.82, -1.6], [0.1, 0.2]), k2 = ko.turn(ko.walk(ko.turn(T(G + 2.3), 0.9, 0.7), [[0.98, -0.02], [1.5, -0.1], [1.72, -0.75], [1.82, -1.6]], { v: 0.7, step: 0.28 }), KA, 0.95) - T0;
  ko.pose(T(k2 + 0.05), 0.55, 'katahiza');
  ko.pose(T(k2 + 0.55), 0.55, 'seiza');
  ko.trunk(T(k2 + 0.1), 0.9, 'suwaru');
  ko.trunk(T(k2 + 1.1), 0.55, { lean: 1.0, curl: 0.2, fore: 0.08 });
  ko.look(T(k2 + 1.1), 0.45, [0, 0.6, 0]);
  down(k2 + 1.1, [BON.p[0], BON.p[2]], BON.a, 0.55);
  ko.hand('R', T(k2 + 1.1), 0.55, edge([BON.p[0], BON.p[2]], 0, -1));
  ko.hand('L', T(k2 + 1.1), 0.55, edge([BON.p[0], BON.p[2]], 0, 1));
  // 本を取って、続きを読む
  ko.trunk(T(k2 + 1.7), 0.4, { lean: 0.35, curl: 0.1, twist: -0.3 });
  ko.look(T(k2 + 1.65), 0.35, [-0.45, 0.55, 0]);
  ko.hand('R', T(k2 + 1.7), 0.4, HON_TE(0));
  ko.hand('L', T(k2 + 1.7), 0.4, 'hiza');
  mono.hon.put(T(k2 + 2.1), { ...MOCHIAGE, arc: 0.1 }, 0.5);
  mono.hon.put(T(k2 + 2.6), HIZA_NO, 0.3);
  ko.hand('RL', T(k2 + 2.1), 0.5, { ...TE.hon, p: [-0.15, 0.45, 0.4] });
  ko.hand('RL', T(k2 + 2.6), 0.3, 'hon');
  ko.trunk(T(k2 + 2.25), 0.5, 'suwaru');
  ko.look(T(k2 + 2.3), 0.5, YOMU);
  for (const [y, k, t] of [[S, 'S', 0], [D, 'D', 0.15], [E, 'E', 0.3]]) yoru(y, T(Math.max(n.t1 + 2.4, k2 + 0.8) + t), ZA[k]);
  return T(Math.max(k2 + 2.9, n.t1 + 3.8));
}
