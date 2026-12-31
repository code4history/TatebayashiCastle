// 弓の稽古の動き（演出）: 巻藁に向かい、足踏み → 弓構え → 打起し → 引分け → 会 → 離れ → 残心。2 本射ると、巻藁へ歩いて矢を抜き、戻る。three.js に頼らない。
//
// 組の前（+z）が、射る向き。人は、左の肩を的のほうへ向けて立つ（胸は組の右を向く。体の向き a = −90 度）。だから、人の局所では +x（左）が射る向き。
// 弓は左の手の点が原点で、つるは射る向きの反対側にある。右の手は、いつもつるの上にあるように、弓の引き具合（draw）から求める（buke_props.js の makeYumi と同じ式）。
// 館林の弓術の流派は、資料で見つかっていない。
import { DOWN, at, beat, blend, clamp, mix, mod, since, smooth, span, stanceOf, unit, up, wrap } from './people_bugei_kata.js';
import { turnTo, walk } from './people_koyomi.js';

const SHOT = 15.5, // 1 本の秒
  FETCH = 17, // 矢を抜きに行って、戻る秒
  LOOSE = 9.6, // 1 本の中の、離れの時刻
  FACE = -Math.PI / 2;
export const YUMI = 2 * SHOT + FETCH;
/** 巻藁の面の、組の局所の前後（人の立つ所が 0）。 */
export const MAKI = 2.62;
/** 巻藁の所 { z: 面の前後, scale }。子どもには、低い巻藁を近くに据える。 */
export const makiAt = (k) => (k < 0.85 ? { z: MAKI * 0.86, scale: 0.86 } : { z: MAKI, scale: 1 });
/** つるの、弓の握りからの離れ（弓の大きさ 1 のとき。makeYumi の set と同じ）。 */
export const nockOf = (draw) => 0.15 + 0.75 * draw;
/** 巻藁に刺さった矢の、筈の所（makeMakiwara の arrows と同じ。巻藁のまん中から [左右, 高さ, 前後]）。 */
export const shaftAt = (i) => [0.09 * Math.cos(i * 2), 1.35 + 0.085 * Math.sin(i * 2), -1.09];

/** 弓を引く姿 [左の手 左・高さ・前, 引き具合]（人の局所・身長比）。 */
const STAGE = {
  tate: [0.29, 0.86, 0.16, 0], // 弓を立てて提げる
  kamae: [0.17, 1.02, 0.37, 0.02], // 弓構え: 体の前で、矢をつがえる
  uchi: [0.16, 1.63, 0.3, 0.05], // 打起し: 両のこぶしを、額の上へ
  dai: [0.42, 1.55, 0.22, 0.33], // 引き分けの途中
  kai: [0.6, 1.305, 0.168, 0.93], // 会: いっぱいに引いて、ねらう（矢は頬の前、つるは胸の前を通る）
};
export function yumi(path, t) {
  const g = path.game,
    k = path.k,
    size = k < 0.85 ? 0.76 : 1,
    u = mod(t, YUMI),
    shot = u < 2 * SHOT ? Math.floor(u / SHOT) : 2,
    s = shot < 2 ? u - shot * SHOT : u - 2 * SHOT,
    { z: far, scale: M } = makiAt(k);
  let m,
    shafts = shot,
    held = STAGE.tate,
    on = 0, // 矢をつがえて、右の手がつるにある割合
    look = 0;
  if (shot < 2) {
    m = at(g, 0, 0, FACE);
    // 射の順。引きは、だんだん遅く、会で止まる
    const rows = [[0, STAGE.tate], [1.2, STAGE.tate], [2.4, STAGE.kamae], [3.7, STAGE.kamae], [5.0, STAGE.uchi], [5.5, STAGE.uchi], [6.5, STAGE.dai], [6.8, STAGE.dai], [8.1, STAGE.kai], [LOOSE, STAGE.kai], [LOOSE + 0.1, [0.635, 1.3, 0.12, 0]], [12.3, [0.63, 1.295, 0.12, 0]], [13.6, STAGE.tate], [SHOT, STAGE.tate]];
    let n = 0;
    while (n < rows.length - 1 && s >= rows[n + 1][0]) n++;
    held = rows[n + 1] ? blend(rows[n][1], rows[n + 1][1], smooth((s - rows[n][0]) / (rows[n + 1][0] - rows[n][0]))) : rows[n][1];
    if (s > LOOSE) held[3] = 0;
    on = s < LOOSE ? smooth((s - 2.0) / 0.9) : 0;
    look = smooth((s - 3.4) / 0.8) * (1 - smooth((s - 12.6) / 0.9));
    shafts = shot + (s > LOOSE + 0.07 ? 1 : 0);
    const spread = shot ? 1 : smooth((s - 0.2) / 1.1);
    m.feet = [-1, 1].map((side) => [0, shot ? 0 : 0.04 * Math.sin(Math.PI * clamp((s - (side > 0 ? 0.2 : 0.75)) / 0.55)), side * 0.17 * (shot ? 1 : smooth((s - (side > 0 ? 0.2 : 0.75)) / 0.55)), side * 0.42 * spread]);
    m.drop = 0.012 * spread;
  } else {
    // 矢を抜きに行く
    const G = 4.0,
      goal = [-0.42, far - 0.86],
      way = [[0, 0], [-0.3, 0.7], goal];
    if (s < 0.8) m = at(g, 0, 0, FACE);
    else if (s < 0.8 + G) m = Object.assign(walk(g, way, (s - 0.8) / G, G), { chat: 1 });
    else if (s < 10.6) m = at(g, ...goal, 0.32);
    else if (s < 10.6 + G) m = Object.assign(walk(g, [...way].reverse(), (s - 10.6) / G, G), { chat: 1 });
    else m = at(g, 0, 0, FACE);
    const RAD = Math.PI / 180,
      yaw = (a) => g.turn * RAD - a;
    if (s >= 0.8 && s < 0.8 + G) m.yaw = turnTo(turnTo(yaw(FACE), m.yaw, smooth((s - 0.8) / 0.7)), yaw(0.32), smooth((s - 0.8 - G + 0.8) / 0.8));
    if (s >= 10.6 && s < 10.6 + G) m.yaw = turnTo(turnTo(yaw(0.32), m.yaw, smooth((s - 10.6) / 0.8)), yaw(FACE), smooth((s - 10.6 - G + 0.9) / 0.9));
    if (!m.stride) {
      // 足は、開いた所から閉じて歩き出す
      const w = s < 0.8 ? 1 - smooth(s / 0.7) : 0;
      m.feet = [-1, 1].map((side) => [0, 0, side * 0.17 * w, side * 0.42 * w]);
      m.footing = w;
      m.drop = 0.012 * w;
    }
    shafts = s < 6.4 ? 2 : s < 8.4 ? 1 : 0;
  }
  // 弓: 提げている間は立て、構えるにつれて、つるを体のほうへ回す
  const hold = shot < 2 ? smooth((s - 1.2) / 1.2) * (1 - smooth((s - 12.3) / 1.3)) : 0,
    L = up(held.slice(0, 3), k),
    turn = mix(Math.PI + 0.25, Math.PI / 2, hold), // 提げている間は、つるを前の外へ向ける（体に触れない）
    d = [Math.sin(turn), 0, Math.cos(turn)], // 射る向き（人の局所の左）
    lean = mix(0.12, 0.05, hold),
    y = unit([-d[0] * 0.02, 1, lean]),
    draw = held[3] * (size < 1 ? 0.92 : 1),
    back = nockOf(draw) * size,
    nock = L.map((v, i) => v - d[i] * back);
  m.yumi = { p: L, d, y, scale: size, draw, buzz: shot < 2 && s > LOOSE && s < LOOSE + 0.9 ? (s - LOOSE) / 0.9 : 0 };
  // 矢: つがえている間・飛んでいる間（巻藁の、次の矢の所へ）
  if (shot < 2) {
    if (on > 0.98) m.ya = { nock, d, scale: size };
    else if (s >= LOOSE && s < LOOSE + 0.07) m.ya = { fly: (s - LOOSE) / 0.07, from: nock, d, scale: size, to: shot };
  }
  m.makiwara = { shafts, z: far, scale: M };
  // 右の手: 腰 → つる → 離れて、後ろへ開く → 腰
  const HIP = m.stride || shot === 2 ? [-0.26, 0.85, 0.1] : [-0.21, 0.93, 0.07],
    OPEN = [-0.62, 1.27, -0.03];
  let right;
  if (shot < 2) {
    const fly = s >= LOOSE ? smooth((s - LOOSE) / 0.13) * (1 - smooth((s - 12.3) / 1.2)) : 0,
      from = s >= LOOSE && s < LOOSE + 0.14 ? L.map((v, i) => v - d[i] * nockOf(0.93) * size) : up(HIP, k);
    right = s < LOOSE ? { p: up(HIP, k), to: nock, k: on } : { to: blend(from, up(OPEN, k), fly) };
    // 引く腕の肘は、肩の高さで後ろへ張る
    const pullw = span(s, 5.6, LOOSE + 0.02, 0.8);
    if (pullw > 0.01) right.elbow = unit(blend([-0.5, -0.8, -0.2], [-0.93, 0.12, -0.34], pullw));
  } else {
    // 巻藁の矢を、1 本ずつ、ひねりながら抜く
    const i = s < 7.4 ? 1 : 0,
      v = s < 7.4 ? s - 4.8 : s - 7.4,
      reach = s > 4.9 && s < 9.9 ? smooth((v - 0.1) / 0.8) * (1 - smooth((v - 1.65) / 0.7)) : 0,
      tug = smooth((v - 1.0) / 0.6),
      q = shaftAt(i),
      goal = [-0.42, far - 0.86],
      // 矢の、面から 12 cm の所（巻藁は、射る人のほうへ −z の面を向ける）→ 人の局所
      x = q[0] * M - goal[0],
      z = far - (0.12 + 0.3 * tug) * M - goal[1],
      a = 0.32,
      to = [x * Math.cos(a) - z * Math.sin(a), q[1] * M, x * Math.sin(a) + z * Math.cos(a)];
    right = { p: up(HIP, k), to, k: reach };
    m.nod = 0.15 * reach;
    if (reach > 0) m.stoop = 0.08 * reach;
    m.nuku = reach > 0.95 && tug > 0.02 ? { i, tug } : null;
    m.motsu = s > 6.4 ? (s > 8.4 ? 2 : 1) : 0; // 抜いて、右の手に持っている矢の数
  }
  m.arms = { [-1]: right, 1: { to: L } };
  if (hold > 0.3) m.arms[1].elbow = [0.1, -0.75, -0.55];
  m.look = 1.38 * look;
  m.nod = (m.nod ?? 0) - 0.1 * look;
  m.stoop = (m.stoop ?? 0) - 0.02 * hold;
  if (shot === 2) m.look = 0.3 * Math.sin(s * 0.9) * (m.stride ? 1 : 0.4);
  m.bow = shot === 2 ? 0.6 * beat(s, 16.2, 0.6) : 0;
  m.hanare = shot < 2 ? since(s, [LOOSE], 1) : null; // 矢が離れてからの秒
  m.atari = shot < 2 ? since(s, [LOOSE + 0.07], 1) : null; // 巻藁に刺さってからの秒
  m.free = 0;
  return m;
}
export const YUMI_KINDS = { yumi };
