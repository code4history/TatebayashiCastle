// 狂言「狐塚」の、いぶす所（昼の 2 曲め）。太郎冠者 = 石川直幹・次郎冠者 = 友人の藩士・主 = 権之進。
//
// 太郎冠者は、暗い田へ見舞いに来た次郎冠者と主を、狐が化けたと思い込んで、二人とも縛り上げ、舞台の前の左右に座らせた。松葉でいぶして、正体を出せ、鳴けと迫る。
// 稽古するのは、縛られた二人がいぶされる所だけ。縄は、始める前の支度（shitaku）で掛けておき、済んだら解く（hodoku）。いぶす煙は出さない（松葉と扇と、いぶされる人の体だけで見せる）。
//
// 立ち位置と間は、監修の狂言師が示した公演の記録を見て合わせた（docs/research/yukari.md の 5 節）。舞台の座標は people_yukari_kata.js と同じ（左 = 見る人から右）。
import { add, clamp, smooth } from './people_yukari_hone.js';
import { EASE, Yaku, gripAlong, gripL, toward } from './people_yukari_kata.js';
import { kataru } from './people_yukari_koe.js';
import { karada, yokeru } from './people_yukari_yokeru.js';

const PI = Math.PI,
  TAU = PI * 2;
/** 道具の置き場所（奥の襖ぎわ。床の座標）。鳴子は、立てかけてあるだけで、この所では使わない。 */
export const OKI = {
  naruko: [{ on: 'yuka', p: [-0.72, 0.44, -2.03], y: [0, 0.985, -0.17], z: [1, 0, 0] }, { on: 'yuka', p: [-0.05, 0.44, -2.03], y: [0, 0.985, -0.17], z: [1, 0, 0] }],
  matsuba: [{ on: 'yuka', p: [-0.36, 0.05, -1.95], y: [0.98, 0.06, 0.1], z: [0, 1, 0] }],
  nawa: [[-1.02, -1.98], [-1.3, -1.98]],
};
/** 縛られて座る所: 次郎冠者は見る人から右、主は左の、前の隅。 */
export const MIGI = { x: 1.34, z: 1.02, a: -0.14 },
  HIDARI = { x: -1.34, z: 1.02, a: 0.14 };
/** 太郎冠者が、始めに立つ所（正面のまん中）。 */
const MANNAKA = [0, 0.42];

/** 帯に差した扇（要が上）を、親指を下へ返して握る手。 */
export const OBI_TE = { p: [0.052, 0.985, 0.148], ...gripAlong([0.2, -0.97, -0.14], [0, 0.1, 1]), pole: [-1, 0.3, 0.1] };
/** 組の中の人 y の体の点（胸の座標）を、舞台の座標の手の行き先にする。 */
export const touch = (y, p, f, n, o = {}) => (t) => {
  const q = y.core(t);
  return { stage: true, p: Yaku.stage(q.where, q.chest.point(p)), f: Yaku.dirStage(q.where, q.chest.dir(f)), n: Yaku.dirStage(q.where, q.chest.dir(n)), hold: 'hira', ...o, ...(o.pole && { pole: Yaku.dirStage(q.where, o.pole) }) };
};

// ---- 縛られた人 ----
const USHIRODE = { R: { p: [-0.055, 0.965, -0.185], f: [0.85, -0.3, -0.1], n: [0, -0.1, -1], pole: [-1, -0.1, -0.35] }, L: { p: [0.055, 0.925, -0.19], f: [-0.85, -0.3, -0.1], n: [0, -0.1, -1], pole: [1, -0.1, -0.35] } },
  /** 膝を割って座る（縛られて）。up は、膝で伸び上がる高さ。 */
  suwari = (up = 0) => ({ hip: [0, 0.205 + up, up * 0.35], pelvis: 0.05, feet: { R: { a: [-0.1, 0.05, -0.08], yaw: 0.25, pitch: -2.9, knee: [-0.72, 0.35, 1] }, L: { a: [0.1, 0.05, -0.08], yaw: -0.25, pitch: -2.9, knee: [0.72, 0.35, 1] } } }),
  /** つま先で立って、しゃがむ。 */
  SONKYO = { hip: [0, 0.31, -0.05], pelvis: 0.12, feet: { R: { a: [-0.12, 0.135, 0.0], yaw: -0.3, pitch: -1.02, knee: [-0.5, 0.35, 1] }, L: { a: [0.12, 0.135, 0.0], yaw: 0.3, pitch: -1.02, knee: [0.5, 0.35, 1] } } };
const shibari = (y, t, long = 0.45) => {
  y.hand('R', t, long, USHIRODE.R);
  y.hand('L', t, long, USHIRODE.L);
};
/**
 * 大笑い: 体を深く折って「ハァ」と笑い出し、だんだんに起き上がって、天を仰いで笑い、もとへ戻る。fukai は、折る深さ（1 で、腰まで落とす）。
 * 返り値は、笑い終わる時刻。hold は、天を仰いでいる秒。
 */
function oowarai(y, t, { fukai = 0, hold = 1.7 } = {}) {
  y.trunk(t, 0.7, { lean: 0.98 + 0.1 * fukai, curl: 0.34, low: 0.05 + 0.24 * fukai, fore: -0.08 });
  y.look(t, 0.6, [0, 0.72, 0]);
  y.aku(t + 0.35, t + 1.3, 0.45);
  const up = t + 0.95 + 0.35 * fukai, top = up + 1.15;
  y.trunk(up, 1.15, { lean: -0.2, curl: -0.1, low: 0.01, fore: 0.03 }, { ease: smooth });
  y.look(up, 1.1, [0, -0.62, 0]);
  y.laugh(up - 0.1, top + hold + 0.25, 1);
  y.trunk(top + hold, 0.7, 'kamae');
  y.look(top + hold, 0.6, [0, 0.03, 0]);
  return top + hold + 0.7;
}

/** いぶされる人の、体の動き。[始まりの秒, 移る秒, 上体 { lean, curl, twist, roll }, 顔 [左右, 上下, かしげ], 伸び上がる高さ] の並び。 */
const NOGARERU = {
  // 次郎冠者: 顔をそむける・仰ぐ・膝で伸び上がる・深くうつむく、を、ゆっくり大きく
  jiro: [
    [0.7, 0.45, { lean: -0.1, twist: 0.3, roll: 0.22 }, [0.95, -0.28, 0.12], 0],
    [2.5, 0.4, { lean: 0.05, twist: 0, roll: -0.04 }, [0.0, -0.12, 0], 0.13],
    [3.3, 0.4, { lean: 0.02, twist: 0.34, roll: 0.12 }, [1.15, 0.02, 0], 0.08],
    [4.9, 0.5, { lean: 0.5, curl: 0.2, twist: 0.25, roll: 0.14 }, [0.75, 0.55, 0], 0],
    [6.5, 0.45, { lean: -0.12, twist: -0.06, roll: -0.05 }, [-0.1, -0.45, -0.08], 0.03],
    [7.9, 0.42, { lean: 0.02, twist: -0.36, roll: -0.22 }, [-1.0, -0.12, -0.12], 0],
    [9.2, 0.38, { lean: 0.08, twist: 0.05, roll: 0.02 }, [0.1, -0.2, 0], 0.17],
    [10.4, 0.5, { lean: 0.66, curl: 0.3, twist: 0.32, roll: 0.16 }, [0.7, 0.68, 0.1], 0],
    [12.4, 0.5, { lean: 0.0, twist: 0.16, roll: 0.12 }, [0.55, -0.35, 0.15], 0],
    [13.7, 0.5, { lean: 0.16, twist: 0, roll: 0 }, [0, 0.12, 0], 0],
  ],
  // 主: 向こうへ体ごと倒れ込んでは起きる、を、せわしなく
  aruji: [
    [0.5, 0.35, { lean: -0.12, twist: -0.12, roll: -0.12 }, [-0.35, -0.25, 0], 0],
    [1.4, 0.4, { lean: 0.42, curl: 0.16, twist: -0.42, roll: -0.3 }, [-0.95, 0.42, -0.1], 0],
    [2.7, 0.35, { lean: 0.0, twist: -0.1, roll: -0.08 }, [0.1, -0.2, 0], 0.04],
    [3.5, 0.4, { lean: 0.5, curl: 0.2, twist: -0.42, roll: -0.26 }, [-0.8, 0.55, 0], 0],
    [4.8, 0.35, { lean: -0.1, twist: -0.3, roll: -0.24 }, [-1.0, -0.2, -0.1], 0.05],
    [5.7, 0.38, { lean: 0.4, curl: 0.18, twist: 0.12, roll: 0.02 }, [0.1, 0.6, 0], 0],
    [6.9, 0.36, { lean: 0.04, twist: -0.2, roll: -0.1 }, [-0.2, -0.35, 0], 0.12],
    [7.8, 0.4, { lean: 0.55, curl: 0.24, twist: -0.46, roll: -0.34 }, [-1.05, 0.5, -0.1], 0],
    [9.4, 0.4, { lean: -0.08, twist: -0.34, roll: -0.2 }, [-0.9, -0.3, 0], 0.03],
    [10.5, 0.42, { lean: 0.6, curl: 0.28, twist: -0.3, roll: -0.2 }, [-0.6, 0.66, 0], 0],
    [12.3, 0.5, { lean: 0.12, twist: 0, roll: 0 }, [0, 0.1, 0], 0],
  ],
};
/** 体をよじって、煙をよける。せき込みは、深くうつむいた所で。 */
function nogareru(y, t0, list) {
  let up = 0;
  y.lids(t0 + 0.7, 0.3, 0.85);
  for (const [a, long, body, face, rise] of list) {
    y.trunk(t0 + a, long, { lean: 0, curl: 0.05, roll: 0, twist: 0, ...body }, { ease: EASE.te });
    y.look(t0 + a, long * 0.9, face);
    if (rise !== up) y.pose(t0 + a, long, suwari(rise));
    up = rise;
    if ((body.curl ?? 0) >= 0.2) for (let i = 0; i < 3; i++) y.kuchi.push({ t0: t0 + a + long + 0.05 + i * 0.38, t1: t0 + a + long + 0.4 + i * 0.38, big: 1.1, rate: 1 / 0.38, n: i });
    else if (body.lean < 0) y.say(t0 + a + long, t0 + a + long + 0.7, { big: 0.9, rate: 3 });
  }
  const end = t0 + list.at(-1)[0] + 0.4;
  y.lids(end, 0.35, 0);
}

/** 扇であおぐ右の手（体の局所の胸の座標）。t0 からの秒で、1 秒に 3 度あまり、小刻みに振る。 */
const AOGU = 3.2;
const aogu = (t0) => (t) => {
  const w = Math.sin(TAU * AOGU * (t - t0)), e = 1.02 + 0.38 * w; // 扇の先の上がり具合
  return { p: [-0.1, 1.08 + 0.018 * w, 0.35 + 0.014 * w], ...gripAlong([0.12, Math.sin(e), Math.cos(e)], [0.93, 0.1 * w, 0.3]), pole: [-0.95, -0.4, -0.05] };
};
/** 松葉を持って歩く左の手。 */
const MOTSU = { p: [0.19, 1.0, 0.28], ...gripL([-0.15, 0.78, 0.6], [-0.8, 0.2, -0.5]), pole: [1, -0.3, -0.1] };
/** 松葉を、煙がかかるように差し出す左の手。 */
const MATSU = { p: [0.05, 1.0, 0.5], ...gripL([-0.1, 0.5, 0.86], [-0.35, 0.85, -0.3]), pole: [0.6, -0.9, 0] };

/** 奥を向いて、床の物を上から握る左の手。 */
const uekaraL = (y) => gripL(y, [0, -1, 0.6]);
/** 縛られた人の、すぐうしろ。 */
const USHIRO = (at, d = 0.44) => [at.x - d * Math.sin(at.a), at.z - d * Math.cos(at.a)];
/** 束ねた縄を、袴に触れないように提げる、右の手。 */
const NAWA_TE = { p: [-0.35, 0.9, 0.24], f: [0.05, -0.8, 0.6], n: [0.85, -0.1, -0.5], pole: [-1, -0.1, -0.2] };
/** 腰に提げた縄を押さえる、左の手。 */
const KOSHI_TE = { p: [0.15, 0.93, 0.13], f: [-0.6, -0.5, 0.5], n: [-0.6, 0, -0.8], pole: [1, 0, -0.2] };

/**
 * 支度: 師が奥から縄を 2 筋取り、前の左右に立って待つ二人を、うしろから順に縛って座らせ、正面のまん中へ出る。
 * 始めは、三人とも礼の座に座っている。返り値は、師が正面に立った時刻。
 */
export function shitaku(T0, { taro: S, jiro: E, aruji: D, ko }, mono) {
  const T = (t) => T0 + t,
    [nD, nE] = mono.nawa;
  // 二人は、前の隅へ行って、正面を向いて立つ
  E.rise(T(0.2));
  E.look(T(0.5), 0.5, [0, 0.03, 0]);
  E.walk(E.turn(T(1.2), 0.85, 1.0), [[MIGI.x, MIGI.z]], { v: 0.75, step: 0.3, end: MIGI.a });
  D.rise(T(0.3));
  D.look(T(0.6), 0.5, [0, 0.03, 0]);
  D.walk(D.turn(T(1.3), -0.8, 1.0), [[HIDARI.x, HIDARI.z]], { v: 0.75, step: 0.3, end: HIDARI.a });
  // 師は、奥の縄を 2 筋取る。1 筋は手に、もう 1 筋は腰に
  S.rise(T(0));
  S.look(T(0.4), 0.5, [0, 0.03, 0]);
  const s1 = S.walk(S.turn(T(1.05), -1.95, 1.0), [[-0.62, -1.32], [-1.12, -1.5]], { v: 0.85, step: 0.3, end: -PI }) - T0,
    NW = OKI.nawa.map(([x, z]) => ({ stage: true, p: [x, 0.11, z + 0.12], f: [0, -0.8, -0.6], n: [0, -0.6, 0.8], pole: [1, -0.1, 0.4] }));
  S.reachDown(T(s1 + 0.45), 'R', NW[0], { down: 0.5, up: 0 });
  nD.at.push({ t: T(s1 + 0.45), kind: 'te', who: S });
  S.hand('L', T(s1 + 0.12), 0.45, { ...NW[1], pole: [-1, -0.1, 0.4] });
  nE.at.push({ t: T(s1 + 0.58), kind: 'te', who: S, side: 'L' });
  S.pose(T(s1 + 0.66), 0.5, 'tatsu');
  S.trunk(T(s1 + 0.66), 0.5, 'kamae');
  S.look(T(s1 + 0.7), 0.4, [0, 0.03, 0]);
  S.hand('R', T(s1 + 0.56), 0.55, NAWA_TE, { arc: [-0.14, 0, 0.12] });
  S.hand('L', T(s1 + 0.66), 0.5, KOSHI_TE, { arc: [0.12, 0, 0.1] });
  nE.at.push({ t: T(s1 + 1.16), kind: 'koshi', who: S, long: 0.2 });
  S.hand('L', T(s1 + 1.24), 0.4, 'kamae');
  /** うしろから縄を掛け、二巻きして締め、座らせる。返り値は、体を起こした時刻（組の秒）。相手は、じっと待つ。 */
  const shibaru = (y, at, nawa, t) => {
    const ue = (s) => ({ p: [s * 0.2, 1.5, 0.34], f: [-s * 0.25, 0.75, 0.6], n: [-s * 0.5, -0.5, 0.6], pole: [s, 0, 0.1] }),
      mae = (s) => touch(y, [s * 0.33, 1.13, 0.1], [-s * 0.2, -0.3, 0.9], [-s, 0, 0], { hold: 'kobushi', pole: [s, 0.1, -0.5] }),
      ushiro = (s, w) => touch(y, [s * w, 1.09, -0.26], [-s * 0.5, -0.2, 0.85], [-s * 0.6, -0.1, -0.5], { hold: 'kobushi', pole: [s, -0.2, -0.5] });
    nawa.at.push({ t: T(t - 0.05), kind: 'kakeru', who: y, by: S, long: 0.35 });
    S.look(T(t - 0.4), 0.4, [0, 0.05, 0]);
    S.hand('R', T(t - 0.1), 0.45, ue(-1));
    S.hand('L', T(t - 0.1), 0.45, ue(1));
    S.trunk(T(t), 0.4, { lean: 0.12, curl: 0.02 });
    // 肩ごしに、前へ落として、うしろへ引く
    S.hand('R', T(t + 0.42), 0.36, mae(-1));
    S.hand('L', T(t + 0.42), 0.36, mae(1));
    S.hand('R', T(t + 0.84), 0.36, ushiro(-1, 0.2));
    S.hand('L', T(t + 0.84), 0.36, ushiro(1, 0.2));
    S.trunk(T(t + 0.45), 0.35, { lean: 0.24 });
    nawa.at.push({ t: T(t + 1.2), kind: 'maku', who: y, by: S, until: T(t + 2.05) });
    shibari(y, T(t + 0.85), 0.5);
    y.trunk(T(t + 0.85), 0.5, { lean: 0.06, curl: 0.02 });
    // もうひと巻き: 両の手を、うしろで繰り合わせる
    const kuru2 = (s) => (tt) => {
      const u = clamp((tt - T(t + 1.23)) / 0.8), a = TAU * 1.5 * u + (s > 0 ? PI : 0), q = ushiro(s, 0.1 + 0.13 * Math.abs(Math.cos(a)))(tt);
      return { ...q, p: add(q.p, [0, 0.07 * Math.sin(a), 0]) };
    };
    S.hand('R', T(t + 1.2), 0.2, kuru2(-1));
    S.hand('L', T(t + 1.2), 0.2, kuru2(1));
    // 締める
    S.hand('R', T(t + 2.05), 0.25, ushiro(-1, 0.3));
    S.hand('L', T(t + 2.05), 0.25, ushiro(1, 0.3));
    nawa.at.push({ t: T(t + 2.07), kind: 'shimeta', who: y, by: S });
    // 肩に手を添えて、座らせる
    const kata = (s) => touch(y, [s * 0.15, 1.31, -0.05], [-s * 0.1, -0.3, 0.95], [0, -1, -0.1], { pole: [s, 0.2, -0.4] });
    S.hand('R', T(t + 2.35), 0.35, kata(-1));
    S.hand('L', T(t + 2.35), 0.35, kata(1));
    S.trunk(T(t + 2.65), 0.9, { lean: 0.62, curl: 0.1, low: 0.12 });
    S.look(T(t + 2.65), 0.6, [0, 0.35, 0]);
    y.pose(T(t + 2.65), 0.5, 'hizadachi');
    y.pose(T(t + 3.1), 0.45, suwari());
    y.trunk(T(t + 2.4), 1.0, { lean: 0.08, curl: 0.05 });
    S.hand('RL', T(t + 3.6), 0.4, 'kamae');
    S.trunk(T(t + 3.6), 0.4, 'kamae');
    S.look(T(t + 3.6), 0.4, [0, 0.03, 0]);
    return t + 3.85;
  };
  const s2 = S.walk(S.turn(T(s1 + 1.1), 0.1, 0.95), [[-1.32, -0.2], USHIRO(HIDARI)], { v: 1.05, step: 0.35, end: HIDARI.a }) - T0,
    a1 = shibaru(D, HIDARI, nD, s2 + 0.1);
  // もう 1 筋を腰から取って、次郎冠者のうしろへ
  S.hand('L', T(a1), 0.4, KOSHI_TE);
  S.hand('R', T(a1 + 0.35), 0.4, { p: [0.05, 0.98, 0.26], f: [0.8, -0.4, 0.2], n: [0.2, -0.4, -0.9], pole: [-1, -0.2, 0] });
  nE.at.push({ t: T(a1 + 0.42), kind: 'te', who: S, side: 'L', long: 0.15 });
  nE.at.push({ t: T(a1 + 0.75), kind: 'te', who: S, long: 0.15 });
  S.hand('RL', T(a1 + 0.85), 0.45, 'kamae');
  const s3 = S.walk(S.turn(T(a1 - 0.1), 1.75, 0.8), [[-0.6, 0.2], [0.5, 0.05], USHIRO(MIGI)], { v: 1.1, step: 0.36, end: MIGI.a }) - T0,
    b1 = shibaru(E, MIGI, nE, s3 + 0.1);
  // 正面のまん中へ
  const s4 = S.walk(S.turn(T(b1 - 0.1), -1.7, 0.8), [[0.7, 0.35], MANNAKA], { v: 0.85, step: 0.32, end: 0 }) - T0;
  if (ko) {
    const see = (t, y) => ko.look(T(t), 0.5, (s) => ({ to: [y.whereAt(s).x, y.whereAt(s).z, 1.2] }));
    see(1.6, S);
    see(s2, D);
    ko.look(T(a1 + 0.4), 0.5, [0.02, 0.62, 0]);
    see(s3 + 0.6, E);
  }
  return T(s4);
}

/** いぶす所。始めは、太郎冠者が正面のまん中に立ち、二人は縛られて前の隅に座っている。返り値は { end, marks }。serifu に、せりふの一覧をためる。 */
export function kitsunezuka(T0, { taro: S, jiro: E, aruji: D, ko }, mono, serifu) {
  const T = (t) => T0 + t,
    iu = kataru(T0, { taro: S, jiro: E, aruji: D }, serifu),
    [mS] = mono.matsuba,
    miru = (y, max = 1.1) => (s) => ({ to: [y.whereAt(s).x, y.whereAt(s).z, 1.35], max });
  // ================================================================ 「狐は松葉で燻べると厭がるといふ」
  const a13 = iu('塚13', 0.7, '正面に立ち、縛った二人を見くらべてから、奥へ松葉と扇を取りに行く');
  S.look(T(0.25), 0.45, { to: [MIGI.x, MIGI.z, 0.7], max: 0.95 });
  S.look(T(a13.t0 + 0.9), 0.55, { to: [HIDARI.x, HIDARI.z, 0.7], max: 0.95 });
  S.look(T(a13.t0 + 2.2), 0.45, [0, 0.0, 0]);
  S.hand('R', T(a13.t0 + 2.3), 0.5, { p: [-0.12, 1.08, 0.42], f: [0.12, 0.1, 1], n: [0.5, -0.8, 0.1], hold: 'hira', pole: [-1, -0.45, 0] }); // 「燻べると」
  S.hand('R', T(a13.t1 - 1.2), 0.5, 'kamae');
  for (const y of [E, D]) y.look(T(0.6), 0.6, miru(S));
  // ================================================================ 松葉と扇を取る
  const s5 = S.walk(S.turn(T(a13.t1 - 0.1), PI - 0.45, 0.9), [[-0.35, -0.6], [-0.42, -1.5]], { v: 1.2, end: PI }) - T0;
  S.reachDown(T(s5 + 0.42), 'L', { stage: true, p: OKI.matsuba[0].p, ...uekaraL(OKI.matsuba[0].y), pole: [-1, 0.1, 0.4] }, { down: 0.5, up: 0.5 });
  mS.put(T(s5 + 0.42), { on: 'L', who: S });
  S.hand('L', T(s5 + 0.45), 0.6, MOTSU);
  const s6 = S.walk(S.turn(T(s5 + 0.95), 0.15, 1.0), [[-0.1, -0.2]], { v: 1.0, end: 0.06 }) - T0;
  for (const y of [E, D]) y.look(T(s6 - 1.0), 0.6, miru(S, 1.15));
  // 帯の扇を抜いて、ぱっと開き、松葉と見くらべて、見る人へ見せる
  S.hand('R', T(s6 - 1.3), 0.4, OBI_TE);
  mono.ogi.taro.put(T(s6 - 0.88), { on: 'R', who: S }, 0.1);
  S.hand('R', T(s6 - 0.8), 0.45, { p: [-0.21, 1.12, 0.33], ...gripAlong([-0.25, 0.92, 0.2], [0.35, 0, -0.93]), pole: [-1, -0.4, 0] });
  mono.ogi.taro.open(T(s6 - 0.4), 1, 0.22);
  S.oto.ogi.push(T(s6 - 0.2));
  S.look(T(s6 - 0.1), 0.4, [0.35, 0.2, 0]);
  S.look(T(s6 + 0.75), 0.4, [0, 0.0, 0]);

  // ================================================================ いぶす
  /** 相手 at のほうを向いて、膝をため、松葉を差し出し、扇で小刻みにあおぐ。1 足ずつ、にじり寄る。言うのは ids の [番号, 始まりの秒, しぐさ]。 */
  const ibusu = (t, at, stand, long, ids, fukaku = 0) => {
    const face = toward(stand, [at.x, at.z]), near = [stand[0] + 0.16 * Math.sin(face), stand[1] + 0.16 * Math.cos(face)];
    const kamae = { lean: 0.46 + fukaku, curl: 0.05, low: 0.02, twist: -0.3 }, semaru = { lean: 0.62 + fukaku, curl: 0.03, low: 0.05, twist: -0.36 };
    S.pose(T(t), 0.6, 'sugu');
    S.trunk(T(t), 0.6, kamae);
    S.look(T(t), 0.5, { to: [at.x, at.z, 0.86] });
    S.hand('L', T(t), 0.6, MATSU);
    S.hand('R', T(t + 0.1), 0.55, aogu(T(t)));
    // 足は前後に開いて踏む
    const go = S.walk(T(t + 1.0), [near], { v: 0.3, step: 0.13, toe: 0.05, face }),
      s = S.foot('L');
    S.place(go + 0.1, 0.4, 'L', { x: s.x + 0.11 * Math.sin(face), z: s.z + 0.11 * Math.cos(face), a: face + 0.1 });
    for (const [id, a, act] of ids) iu(id, t + a, act);
    // いぶしながら、のぞき込む・あごを出して迫る
    S.trunk(T(t + 4.6), 0.7, semaru);
    S.trunk(T(t + 7.2), 0.7, kamae);
    S.trunk(T(t + 9.4), 0.7, semaru);
    return t + long;
  };
  /** 手を止めて、扇を下げ、正面を向く。 */
  const tomeru = (t, to = 0) => {
    // 扇と松葉は、外へ開いて持つ（笑って深くかがんでも、膝に当たらない）
    S.hand('R', T(t), 0.5, { p: [-0.33, 0.88, 0.17], ...gripAlong([-0.6, -0.42, 0.68], [0.75, 0, 0.6]), pole: [-1, -0.05, -0.2] });
    S.hand('L', T(t + 0.05), 0.55, { p: [0.34, 0.9, 0.17], ...gripL([0.62, -0.3, 0.7], [-0.75, 0, 0.6]), pole: [1, -0.05, -0.2] });
    S.pose(T(t), 0.5, 'tatsu');
    S.trunk(T(t), 0.5, 'kamae');
    S.look(T(t + 0.1), 0.4, [0, 0.03, 0]);
    return S.turn(T(t + 0.15), to, 0.75) - T0;
  };
  const F1 = [-0.1, 0.56], // 次郎冠者へ向かう所（見る人から右を向く）
    F2 = [0.08, 0.66], // 主へ向かう所（見る人から左を向く）
    s7 = S.walk(T(s6 + 1.2), [F1], { v: 0.62, step: 0.27, end: toward(F1, [MIGI.x, MIGI.z]) }) - T0,
    I1 = s7 + 0.05,
    x1 = ibusu(I1, MIGI, F1, 14.4, [['塚14', 0.9, '次郎冠者へ、扇であおぎながら、にじり寄る'], ['塚15', 5.0, 'あごを出して、のぞき込む'], ['塚17', 9.5, 'さらに迫る']]);
  iu('塚16', I1 + 6.6, '体をよじって煙をよけ、深くうつむいて、せき込む（2 度）', { muon: true });
  nogareru(E, T(I1), NOGARERU.jiro);
  D.look(T(I1 + 0.6), 0.6, { to: [MIGI.x, MIGI.z, 0.8], max: 1.0 });
  D.look(T(I1 + 6.5), 0.5, [-0.2, 0.05, 0]);
  D.look(T(I1 + 9.5), 0.5, { to: [MIGI.x, MIGI.z, 0.8], max: 1.0 });
  // ================================================================ 大笑い（1 度め。つづけて、くるりと回って 2 度め）
  const w0 = tomeru(x1, 0.1) + 0.05, w1 = oowarai(S, T(w0), { hold: 1.0 }) - T0;
  iu('塚18', w0 + 0.95, '扇と松葉を外へ開いて笑い、くるりと回って、もう一度、もっと大きく笑う', { muon: true });
  // 小さく回って、正面へ
  const back1 = S.walk(S.turn(T(w1 - 0.2), PI - 0.9, 0.95), [[0.22, 0.12]], { v: 0.8, step: 0.26 }) - T0,
    r1 = S.turn(T(back1), 0.1, 1.15) - T0,
    w2 = oowarai(S, T(r1 + 0.05), { fukai: 1, hold: 2.2 }) - T0;
  E.look(T(x1 + 1.0), 0.5, miru(S));
  E.look(T(w1 + 1.4), 0.5, [0.1, 0.25, 0]);
  E.trunk(T(x1 + 1.2), 0.8, (s) => ({ lean: 0.14 + 0.03 * Math.sin((s - T(x1)) * 5.2), curl: 0.08, roll: 0, twist: 0 })); // 肩で息をする
  D.look(T(x1 + 1.5), 0.5, miru(S));
  // ================================================================ 主をいぶす
  S.look(T(w2), 0.4, [-0.7, 0.05, 0]);
  const s8 = S.walk(T(w2 + 0.1), [F2], { v: 0.55, step: 0.25, end: toward(F2, [HIDARI.x, HIDARI.z]) }) - T0,
    I2 = s8 + 0.05;
  D.trunk(T(I2 - 0.9), 0.5, { lean: -0.1, curl: 0, roll: -0.08 }); // 来るぞ、と、のけぞる
  const x2 = ibusu(I2, HIDARI, F2, 13.4, [['塚19', 0.6, '主へ向かって、あおぐ'], ['塚20', 5.0, 'のぞき込む'], ['塚21', 9.2, 'さらに迫る']], 0.12);
  iu('塚22', I2 + 6.6, '体をよじって煙をよけ、深くうつむいて、せき込む（2 度）', { muon: true });
  nogareru(D, T(I2), NOGARERU.aruji);
  E.trunk(T(I2 - 0.6), 0.5, { lean: 0.08, curl: 0.05 });
  E.look(T(I2 + 0.5), 0.6, { to: [HIDARI.x, HIDARI.z, 0.8], max: 1.0 });
  E.look(T(I2 + 6.0), 0.5, [0.2, 0.05, 0]);
  E.look(T(I2 + 8.6), 0.5, { to: [HIDARI.x, HIDARI.z, 0.8], max: 1.0 });
  const w4 = tomeru(x2, -0.05) + 0.05, w3 = oowarai(S, T(w4), { fukai: 0.6, hold: 1.9 }) - T0;
  iu('塚23', w4 + 1.0, '正面へ向き直って笑う', { muon: true });
  D.look(T(x2 + 1.0), 0.5, miru(S));
  D.trunk(T(x2 + 1.2), 0.8, (s) => ({ lean: 0.14 + 0.03 * Math.sin((s - T(x2)) * 5.2), curl: 0.08, roll: 0, twist: 0 }));
  // ---- 隅の子 ----
  if (ko) {
    const YOMU = [0.02, 0.62, 0], see = (t, y, long = 0.5) => ko.look(T(t), long, (s) => ({ to: [y.whereAt(s).x, y.whereAt(s).z, 1.3] }));
    see(0.8, S);
    ko.look(T(s5), 0.5, YOMU);
    see(I1 + 1.2, E);
    ko.laugh(T(I1 + 4.8), T(I1 + 6.4), 0.6);
    see(x1 + 1, S);
    ko.laugh(T(w1 - 1.5), T(w1), 0.7);
    see(I2 + 1, D);
    ko.look(T(I2 + 6), 0.5, YOMU);
    see(x2 + 1, S);
  }
  return { end: T(w3), marks: { I1: T(I1), x1: T(x1), w1: T(w1), w2: T(w2), I2: T(I2), x2: T(x2), w3: T(w3) } };
}

/** 済んだら、師が扇をおさめ、二人の縄を解き、縄と松葉を奥へ戻して、三人とも礼の座へ戻る。za は、座る所 { S, D, E }。返り値は、三人が座った時刻。 */
export function hodoku(T0, { taro: S, jiro: E, aruji: D, ko }, mono, za) {
  const T = (t) => T0 + t,
    [nD, nE] = mono.nawa,
    [mS] = mono.matsuba;
  // 扇を閉じて帯へ、松葉は帯のうしろへ挟む
  mono.ogi.taro.open(T(0.1), 0, 0.25);
  S.oto.ogi.push(T(0.3));
  S.hand('R', T(0.35), 0.5, OBI_TE);
  mono.ogi.taro.put(T(0.86), { on: 'obi', who: S }, 0.1);
  S.hand('R', T(1.0), 0.4, 'kamae');
  S.look(T(0.2), 0.4, { to: [MIGI.x, MIGI.z, 0.8], max: 1.1 });
  const HASAMU = (t) => {
    const q = S.core(t), c = q.chest;
    return { p: Yaku.stage(q.where, c.point([0.2, 0.99, -0.1])), y: Yaku.dirStage(q.where, c.dir([0.25, 0.75, -0.6])), z: Yaku.dirStage(q.where, c.dir([0.9, 0, 0.35])) };
  };
  S.hand('L', T(0.4), 0.55, { p: [0.24, 0.98, 0.02], ...gripL([0.25, 0.75, -0.6], [-0.9, 0, -0.35]), pole: [0.9, 0, -0.5] });
  mS.put(T(0.96), { on: HASAMU }, 0.12);
  S.hand('L', T(1.12), 0.45, 'kamae');
  /** うしろから縄を解いて、腰に提げる。返り値は、体を起こした時刻（組の秒）。 */
  const toku = (y, nawa, t) => {
    const te = (s) => (tt) => touch(y, [s * 0.05, 1.02 + 0.03 * Math.sin((tt - T(t)) * 9 + s), -0.24], [-s * 0.4, -0.2, 0.9], [-s * 0.6, 0, -0.5], { hold: 'tsumami', pole: [s, -0.3, -0.4] })(tt);
    S.pose(T(t - 0.1), 0.5, { hip: [0, 0.4, -0.05], pelvis: 0.12, feet: SONKYO.feet });
    S.trunk(T(t - 0.1), 0.5, { lean: 0.42, curl: 0.12 });
    S.look(T(t - 0.1), 0.4, [0, 0.35, 0]);
    S.hand('R', T(t), 0.4, te(-1));
    S.hand('L', T(t), 0.4, te(1));
    nawa.at.push({ t: T(t + 1.1), kind: 'nukeru', who: y, long: 0.45 });
    y.hand('RL', T(t + 1.15), 0.5, 'hiza');
    y.trunk(T(t + 1.2), 0.5, 'suwaru');
    y.look(T(t + 1.2), 0.4, [0, 0.05, 0]);
    S.hand('R', T(t + 1.2), 0.4, { free: true, p: [-0.12, 0.26, 0.4], f: [0.15, -0.8, 0.6], n: [0.2, -0.5, -0.8], pole: [-1, 0.2, -0.2] });
    nawa.at.push({ t: T(t + 1.6), kind: 'te', who: S, long: 0.6 });
    S.hand('L', T(t + 1.2), 0.4, 'kamae');
    S.hand('R', T(t + 1.7), 0.45, NAWA_TE);
    S.pose(T(t + 1.75), 0.55, 'tatsu');
    S.trunk(T(t + 1.75), 0.55, 'kamae');
    S.look(T(t + 1.8), 0.4, [0, 0.03, 0]);
    return t + 2.3;
  };
  const s1 = S.walk(S.turn(T(0.9), 1.9, 0.8), [[0.75, 0.32], USHIRO(MIGI, 0.5)], { v: 1.0, step: 0.34, end: MIGI.a }) - T0,
    a1 = toku(E, nE, s1 + 0.1);
  // 1 筋めは、左の手へ持ち替えて腰に
  S.hand('L', T(a1 - 0.1), 0.35, { p: [0.05, 0.96, 0.26], f: [-0.8, -0.4, 0.2], n: [-0.2, -0.4, -0.9], pole: [1, -0.2, 0] });
  S.hand('R', T(a1 - 0.1), 0.35, { p: [-0.02, 0.98, 0.27], f: [0.8, -0.4, 0.2], n: [0.2, -0.4, -0.9], pole: [-1, -0.2, 0] });
  nE.at.push({ t: T(a1 + 0.26), kind: 'te', who: S, side: 'L', long: 0.15 });
  S.hand('L', T(a1 + 0.4), 0.4, KOSHI_TE);
  nE.at.push({ t: T(a1 + 0.8), kind: 'koshi', who: S, long: 0.2 });
  S.hand('R', T(a1 + 0.35), 0.4, 'kamae');
  S.hand('L', T(a1 + 0.95), 0.4, 'kamae');
  const s2 = S.walk(S.turn(T(a1 - 0.05), -1.75, 0.8), [[0.5, 0.05], [-0.6, 0.2], USHIRO(HIDARI, 0.5)], { v: 1.1, step: 0.36, end: HIDARI.a }) - T0,
    b1 = toku(D, nD, s2 + 0.1);
  // 縄を 2 筋とも奥の床へ置き、松葉も戻す
  const s3 = S.walk(S.turn(T(b1 - 0.05), 2.95, 1.0), [[-1.32, -0.2], [-1.12, -1.5]], { v: 1.05, step: 0.35, end: PI }) - T0,
    OKU = (x, side) => ({ stage: true, p: [x, 0.1, OKI.nawa[0][1] + 0.12], f: [0, -0.8, -0.6], n: [0, -0.6, 0.8], pole: [side === 'R' ? 1 : -1, -0.1, 0.4] });
  S.hand('L', T(s3 - 0.45), 0.4, KOSHI_TE);
  nE.at.push({ t: T(s3), kind: 'te', who: S, side: 'L', long: 0.15 });
  S.reachDown(T(s3 + 0.5), 'R', OKU(OKI.nawa[1][0] + 0.14, 'R'), { down: 0.45, up: 0 });
  S.hand('L', T(s3 + 0.12), 0.45, OKU(OKI.nawa[1][0], 'L'));
  nD.at.push({ t: T(s3 + 0.5), kind: 'oku', p: OKI.nawa[0], long: 0.2 });
  nE.at.push({ t: T(s3 + 0.56), kind: 'oku', p: OKI.nawa[1], long: 0.2 });
  S.hand('RL', T(s3 + 0.72), 0.45, 'kamae');
  S.pose(T(s3 + 0.78), 0.5, 'tatsu');
  S.trunk(T(s3 + 0.78), 0.5, 'kamae');
  S.look(T(s3 + 0.85), 0.4, [0, 0.03, 0]);
  const s4 = S.walk(T(s3 + 1.2), [[-0.46, -1.5]], { v: 0.9, step: 0.3, face: PI }) - T0;
  S.hand('L', T(s4 - 0.5), 0.45, { p: [0.24, 0.98, 0.02], ...gripL([0.25, 0.75, -0.6], [-0.9, 0, -0.35]), pole: [0.9, 0, -0.5] });
  mS.put(T(s4), { on: 'L', who: S }, 0.12);
  S.reachDown(T(s4 + 0.55), 'L', { stage: true, p: OKI.matsuba[0].p, ...uekaraL(OKI.matsuba[0].y), pole: [-1, 0.1, 0.4] }, { down: 0.45, up: 0.45, arc: [0.12, 0.05, 0.1] });
  mS.put(T(s4 + 0.55), OKI.matsuba[0], 0.1);
  S.hand('L', T(s4 + 0.6), 0.5, 'kamae');
  // 三人とも、礼の座へ戻る
  const s5 = S.sit(S.walk(S.turn(T(s4 + 1.0), 0.35, 1.05), [[za.S.x, za.S.z]], { v: 0.8, step: 0.3, end: za.S.a }) + 0.05),
    e1 = E.sit(E.walk(E.turn(E.rise(T(a1 + 0.3)), -2.1, 0.9), [[za.E.x, za.E.z]], { v: 0.75, step: 0.3, end: za.E.a }) + 0.05),
    d1 = D.sit(D.walk(D.turn(D.rise(T(b1 + 0.3)), 2.1, 0.9), [[za.D.x, za.D.z]], { v: 0.75, step: 0.3, end: za.D.a }) + 0.05);
  if (ko) {
    ko.look(T(0.6), 0.5, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.2] }));
    ko.look(T(b1), 0.5, [0.02, 0.62, 0]);
  }
  return Math.max(s5, e1, d1);
}

/**
 * 縄の形: 舞台の座標の点の並び。at は [{ t, kind, … }]。
 *   oku 奥の床に束ねて置く ／ te 束ねて手（side）に提げる ／ koshi 腰に提げる ／ kakeru by の両の手から、who の前へ回して掛ける ／ maku 胸に巻き付いていく ／ shimeta 締めた ／ nukeru ほどけて床へ落ちる
 */
export function nawaShape(nawa) {
  const coil = (c, r, tall, turns = 4) => Array.from({ length: 61 }, (_, i) => {
      const a = (i / 60) * TAU * turns;
      return tall ? [c[0] + r * 0.5 * Math.cos(a), c[1] - 0.15 + 0.15 * Math.sin(a + PI / 2), c[2] + r * 0.5 * Math.sin(a) * 0.6] : [c[0] + r * Math.cos(a) * (0.86 + 0.14 * (i / 60)), 0.012 + 0.011 * Math.floor((i / 60) * turns), c[2] + r * Math.sin(a) * (0.86 + 0.14 * (i / 60))];
    }),
    MAWARU = 3 * TAU; // 巻いた角（背のまん中で始まり、背のまん中で終わる。結び目は背）
  /** 胸に巻いた縄（背のまん中から巻き始める）。sum は巻いた角、loose は緩み。 */
  const maki = (who, t, sum, loose = 0) => {
    const y = who.core(t), n = 60;
    return Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n, a = PI + sum * u, h = 1.145 - 0.03 * ((sum * u) / TAU);
      return Yaku.stage(y.where, y.chest.point([(0.318 + 0.06 * loose) * Math.sin(a), h, (0.212 + 0.08 * loose) * Math.cos(a)]));
    });
  };
  const shape = (s, t) => {
    if (s.kind === 'oku') return coil([s.p[0], 0, s.p[1]], 0.12, false);
    if (s.kind === 'te') {
      const c = s.who.core(t), h = c[s.side ?? 'R'];
      return coil(Yaku.stage(c.where, h.p), 0.16, true);
    }
    if (s.kind === 'koshi') {
      const c = s.who.core(t);
      return coil(Yaku.stage(c.where, c.chest.point([0.2, 1.0, -0.06])), 0.13, true);
    }
    if (s.kind === 'kakeru') {
      // 両の手の間の縄が、相手の前を回る
      const c = s.by.core(t), w = s.who.core(t), R = Yaku.stage(c.where, c.R.p), L = Yaku.stage(c.where, c.L.p),
        lR = w.chest.B && Yaku.local(w.where, R), lL = Yaku.local(w.where, L), aR = Math.atan2(lR[0], lR[2]), aL = Math.atan2(lL[0], lL[2]),
        rR = Math.hypot(lR[0], lR[2]), rL = Math.hypot(lL[0], lL[2]), out = [];
      for (let i = 0; i <= 44; i++) {
        const u = i / 44, a = aR + (aL - aR) * u, k = Math.sin(PI * u), e = Math.hypot(0.33 * Math.sin(a), 0.24 * Math.cos(a)), r = Math.max(e, rR + (rL - rR) * u + (e - (rR + rL) / 2) * k);
        out.push(Yaku.stage(w.where, [r * Math.sin(a), lR[1] + (lL[1] - lR[1]) * u - 0.1 * k, r * Math.cos(a)]));
      }
      for (let m = 1; m <= 6; m++) out.push([L[0] + 0.012 * m, L[1] - 0.075 * m, L[2] - 0.01 * m]);
      return out;
    }
    if (s.kind === 'maku') {
      // 縄の先は、体のまわりを回りながら、外へふくらんで垂れる（手から先へまっすぐ結ぶと、体を通り抜ける）
      const k = clamp((t - s.t) / (s.until - s.t)), w = s.who.whereAt(t), pts = maki(s.who, t, TAU * 0.98 + (MAWARU - TAU * 0.98) * k), e = pts.at(-1), o = [e[0] - w.x, e[2] - w.z], l = Math.hypot(...o) || 1, tail = [];
      for (let m = 1; m <= 6; m++) tail.push([e[0] + (o[0] / l) * 0.03 * m, e[1] - 0.07 * m, e[2] + (o[1] / l) * 0.03 * m]);
      return [...pts, ...tail];
    }
    if (s.kind === 'shimeta') {
      const y = s.who.core(t), pts = maki(s.who, t, MAWARU), e = pts.at(-1), g = Yaku.stage(y.where, y.chest.point([0.02, 1.0, -0.225]));
      return [...pts, [(e[0] + g[0]) / 2, (e[1] + g[1]) / 2, (e[2] + g[2]) / 2], g, [g[0], g[1] - 0.08, g[2]], [g[0] + 0.01, Math.max(0.02, g[1] - 0.17), g[2]]];
    }
    // nukeru: 巻いた輪が、ゆるんで、膝のまわりの床へ落ちる
    const k = smooth((t - s.t) / s.long), w = s.who.whereAt(t), pts = maki(s.who, t, MAWARU, k);
    return pts.map((p, i) => {
      const a = PI + (MAWARU * i) / (pts.length - 1), r = 0.46 + 0.16 * Math.cos(a) + 0.03 * Math.sin(a * 2.3); // 前は膝の先へ、うしろは腰のすぐあとへ落ちる
      return [p[0] + (w.x + r * Math.sin(a + w.a) + 0.1 * Math.sin(w.a) - p[0]) * k, p[1] + (0.014 + 0.012 * (i / pts.length) - p[1]) * k * k, p[2] + (w.z + r * Math.cos(a + w.a) + 0.1 * Math.cos(w.a) - p[2]) * k];
    });
  };
  /** 持つ人・縛る人・縛られる人の体をよける。床に置いた縄は、そのまま。束ねて提げた縄は、束のまま横へずらす。 */
  const TABA = new Set(['te', 'koshi']), MAKI = new Set(['maku', 'shimeta', 'nukeru']),
    yoke = (pts, t, ...states) => {
      const men = new Map();
      for (const q of states) if (q.kind !== 'oku') for (const y of [q.who, q.by]) if (y) men.set(y, (men.get(y) ?? false) || (y === q.who && MAKI.has(q.kind)));
      return yokeru(pts, [...men].map(([y, shibari]) => karada(y, t, shibari)), { rigid: states.every((q) => TABA.has(q.kind)) });
    };
  const pick = (l, u) => {
    const s = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(s)), k = s - i;
    return [0, 1, 2].map((c) => l[i][c] + (l[i + 1][c] - l[i][c]) * k);
  };
  return (t) => {
    let i = nawa.at.length - 1;
    while (i > 0 && nawa.at[i].t > t) i--;
    const q = nawa.at[i], prev = nawa.at[i - 1], now = shape(q, t), long = q.kind === 'nukeru' ? 0 : (q.long ?? (q.kind === 'shimeta' || q.kind === 'maku' ? 0.12 : 0.3));
    if (!prev || t - q.t >= long) return yoke(now, t, q);
    // 形の違う 2 つの間は、点を同じ数にそろえて混ぜる（前の形も、いまの時刻で動かす）
    const was = shape(prev, t), k0 = (t - q.t) / long, k = smooth(k0);
    if (prev.kind === 'nukeru') {
      // 床に落ちた輪は、体のまわりを回しながら、手もとへ手繰り寄せる（まっすぐ寄せると、脚を抜ける）
      const w = prev.who.whereAt(t), c = now[0], to = Math.atan2(c[0] - w.x, c[2] - w.z), k1 = smooth(k0 / 0.7), k2 = smooth((k0 - 0.45) / 0.55);
      return yoke(Array.from({ length: 61 }, (_, j) => {
        const a = pick(was, j / 60), b = pick(now, j / 60), x = a[0] - w.x, z = a[2] - w.z, r = Math.max(0.34, Math.hypot(x, z)) * (1 - 0.25 * k1), g = Math.atan2(x, z), d = g + Math.atan2(Math.sin(to - g), Math.cos(to - g)) * k1;
        return [w.x + r * Math.sin(d), a[1] + 0.03 * k1, w.z + r * Math.cos(d)].map((v, i) => v + (b[i] - v) * k2);
      }), t, q, prev);
    }
    return yoke(Array.from({ length: 61 }, (_, j) => {
      const a = pick(was, j / 60), b = pick(now, j / 60);
      return a.map((x, c) => x + (b[c] - x) * k);
    }), t, q, prev);
  };
}
