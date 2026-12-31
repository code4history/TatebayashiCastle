// 武芸の動きの部品（剣・槍・弓・薙刀が使う）。three.js に頼らない。
//
// 座標は 2 つ: 組の局所 [左, 上, 前]（path.game の c と turn。people_koyomi.js の out）と、人の局所 [左, 上, 前]（足もとが原点・体の向きが前）。長さは m。
// 道具は { kind, p: 右の手で握る所, d: 先の向き, y: 峰（上の面）の向き, … }（人の局所）で持ち、手の行き先は同じ値から取る。だから、手は道具から離れない。
import { stand, turnTo, walk } from './people_koyomi.js';

export const TAU = Math.PI * 2;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, k) => a + (b - a) * k;
export const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
export const mod = (x, n) => ((x % n) + n) % n;
export const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;
export const span = (u, from, to, edge = 0.5) => smooth((u - from) / edge) * smooth((to - u) / edge);
/** 時刻 at に、幅 width の山を 1 つ。 */
export const beat = (u, at, width) => Math.max(0, 1 - ((u - at) / width) ** 2) ** 2;
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const up = (v, k) => v.map((q) => q * k);
export const plus = (a, b, k = 1) => a.map((v, n) => v + b[n] * k);
export const len = (v) => Math.hypot(...v);
export const unit = (v) => {
  const l = len(v) || 1;
  return v.map((q) => q / l);
};
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** 事が起きた時刻の並び marks から、いちばん新しい物からの秒（音の部品が読む）。life 秒より前なら null。 */
export const since = (u, marks, life = 1) => {
  let best = null;
  for (const at of marks) if (u >= at && u - at < life && (best == null || u - at < best)) best = u - at;
  return best;
};

// ---- 緩急 ----
/** 振り下ろし: だんだん速くなり、締めて止まる。 */
export const strike = (x) => {
  const t = clamp(x);
  return 0.6 * t * t + 0.4 * smooth(t);
};
/** 止まった所で、わずかに跳ね返って落ち着く（0 から始まり 0 に戻る）。t は止まってからの秒。 */
export const ring = (t, deep = 1, rate = 5.5, fade = 9) => (t > 0 ? deep * Math.sin(TAU * rate * t) * Math.exp(-fade * t) : 0);

/**
 * こまの並び keys = [[時刻, 値の並び, 緩急（この こまへ来るときの。無ければ smooth）], …] を、時刻 u で補間する。値は数の並び。
 */
export function keyed(keys, u) {
  let n = 0;
  while (n < keys.length - 1 && u >= keys[n + 1][0]) n++;
  const a = keys[n],
    b = keys[n + 1];
  if (!b) return a[1];
  return blend(a[1], b[1], (b[2] || smooth)((u - a[0]) / (b[0] - a[0] || 1)));
}

// ---- 組の座標と、人の局所 ----
/** 組の局所の点 → pos に立って、向き a（左が正）を向く人の局所。 */
export const toLocal = ([x, y, z], [px, pz], a) => {
  const dx = x - px,
    dz = z - pz,
    c = Math.cos(a),
    s = Math.sin(a);
  return [dx * c - dz * s, y, dx * s + dz * c];
};
/** その逆。 */
export const toTeam = ([x, y, z], [px, pz], a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [px + x * c + z * s, y, pz + z * c - x * s];
};
/** 向きだけを移す（人の局所 → 組、組 → 人の局所）。 */
export const dirToTeam = (d, a) => toTeam(d, [0, 0], a);
export const dirToLocal = (d, a) => toLocal(d, [0, 0], a);
/** 組の局所の (x, z) に立って a を向く、しぐさの無い姿。 */
export const at = (g, x, z, a) => Object.assign(stand(g, x, z, a), { chat: 1 });
/** 顔を、組の局所の点 to へ向ける。首で足りない分は、体ごと少しひねる（body が真のとき）。 */
export function lookAt(m, [x, z], a, to, w = 1, body = false) {
  const d = wrap(Math.atan2(to[0] - x, to[1] - z) - a),
    head = clamp(d, -1.1, 1.1);
  m.look = mix(m.look, head, w);
  if (body) m.sway = (m.sway ?? 0) + w * clamp(d - head, -0.4, 0.4);
}

// ---- 両手で握る刀・木刀・竹刀・薙刀 ----
/** 先の向きと峰の向き。rise は仰ぎ角（0 = 水平に前・90 度 = 真上・それより大きければ後ろへ倒れる）、side は左への振れ、roll は刃のひねり。 */
export function edge(rise, side = 0, roll = 0) {
  const c = Math.cos(rise),
    s = Math.sin(rise),
    cy = Math.cos(side),
    sy = Math.sin(side),
    d = [sy * c, s, cy * c];
  let y = [-sy * s, c, -cy * s];
  if (roll) {
    const x = cross(y, d);
    y = y.map((v, n) => v * Math.cos(roll) + x[n] * Math.sin(roll));
  }
  return { d, y };
}
/** 先を点 to（人の局所）へ向けて握る。p は右の手。峰は、なるべく up のほうへ。 */
export function aimed(p, to, above = [0, 1, 0]) {
  const d = unit(to.map((v, n) => v - p[n])),
    h = dot(above, d);
  return { p, d, y: unit(above.map((v, n) => v - h * d[n])) };
}
/** 左の手の位置 left と向きから、右の手（gap だけ先）を決める。 */
export const held = (left, { d, y }, gap) => ({ p: plus(left, d, gap), d, y });
/** 道具 q を両手で持つ腕。gap は右の手から左の手まで（左が手もと）。 */
export const twoHands = (q, gap) => ({ [-1]: { to: q.p }, 1: { to: plus(q.p, q.d, -gap) } });
/** 2 つの構えの間（向きは、回しながら混ぜる）。 */
export function between(a, b, k) {
  const d = unit(blend(a.d, b.d, k)),
    y0 = blend(a.y, b.y, k),
    h = dot(y0, d);
  return { ...a, ...b, p: blend(a.p, b.p, k), d, y: unit(y0.map((v, n) => v - h * d[n])) };
}

// ---- 足 ----
/**
 * 送り足。moves = [[始まり, 秒, [左, 前]（組の局所で動く分）], …] を時刻 u までたどり、体のまん中と、両足の置き場所を返す。
 * 進むほうの足が先に出て、残りの足が引き付ける。足は、着いている間は地面に留まる。a は体の向き、stance は構えの足 { fore: 右足の前への出, wide: 横の開き, turn: 後ろ足のつま先の開き }（m）。
 * 返すのは { x, z, feet（gait.js の feet。身長比）, speed, step: [足の着いた時刻, …] }。
 */
export function okuri(moves, u, a, k, { fore = 0.17, wide = 0, turn = 0, lead = -1 } = {}) {
  const c = Math.cos(a),
    s = Math.sin(a),
    R = [0, 0],
    L = [0, 0],
    marks = [];
  let liftR = 0,
    liftL = 0;
  const run = (v) => {
    R[0] = R[1] = L[0] = L[1] = 0;
    for (const [t0, long, [mx, mz]] of moves) {
      if (v <= t0) continue;
      const ahead = mx * s + mz * c, // 体の向きへ進む分
        right = lead < 0 ? ahead >= 0 : ahead < 0, // 右足から出るか
        p1 = (v - t0) / (0.62 * long),
        p2 = (v - t0 - 0.38 * long) / (0.62 * long),
        [pr, pl] = right ? [p1, p2] : [p2, p1],
        kr = smooth(pr),
        kl = smooth(pl);
      R[0] += mx * kr;
      R[1] += mz * kr;
      L[0] += mx * kl;
      L[1] += mz * kl;
      if (v === u) {
        const high = Math.min(0.05, 0.03 + 0.05 * Math.hypot(mx, mz)) * k;
        liftR = Math.max(liftR, high * Math.sin(Math.PI * clamp(pr)));
        liftL = Math.max(liftL, high * Math.sin(Math.PI * clamp(pl)));
        marks.push(t0 + 0.62 * long, t0 + long);
      }
    }
    return [(R[0] + L[0]) / 2, (R[1] + L[1]) / 2];
  };
  const p = run(u + 0.02),
    q = run(u - 0.02),
    [x, z] = run(u);
  const foot = ([fx, fz], side, high) => {
    const dx = fx - x,
      dz = fz - z,
      front = side === lead ? fore : -fore;
    return [(front + dx * s + dz * c) / k, high / k, (side * wide + dx * c - dz * s) / k, side === lead ? 0 : turn * side];
  };
  return { x, z, feet: [foot(R, -1, liftR), foot(L, 1, liftL)], speed: Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.04, step: marks };
}
/** 足の形だけ（動かない構え）。 */
export const stanceOf = (k, { fore = 0.17, wide = 0, turn = 0, lead = -1 } = {}) => [-1, 1].map((side) => [(side === lead ? fore : -fore) / k, 0, (side * wide) / k, side === lead ? 0 : turn * side]);
/** 立った姿（足の置き場所の基準のまま）から、構えの足へ、k の割合で移す。rest は、その人の形の、足の前後のずれ（右・左）。 */
export const easeFeet = (feet, w) => (w >= 1 ? feet : feet.map((f) => f.map((v) => v * w)));

/** 下ろした手（肘がほぼ伸びる高さ。これより高いと、肘が張って見える）・額の前・腰の脇（身長比。右の手。左は x を返す）。 */
export const DOWN = { [-1]: [-0.257, 0.665, 0.075], 1: [0.257, 0.665, 0.075] };
export const BROW = [-0.06, 1.5, 0.2];
export const left = ([x, y, z]) => [-x, y, z];

// ---- 場所を移る（同じ組の座標で、向きをなじませて）----
/** その場に立って、向き a0 から a1 へ、u0 から long 秒で、足を踏み替えて向き直る。 */
export function turned(g, x, z, a0, a1, u, u0, long) {
  const w = smooth((u - u0) / long),
    m = at(g, x, z, a0 + (a1 - a0) * w),
    v = 4 * w * (1 - w);
  if (v > 0.001) Object.assign(m, { stride: 0.42 * smooth(v * 1.6), travel: Math.abs(a1 - a0) * 0.4 * w, speed: 0.1 });
  return m;
}
/** 体の向きを保って、moves のとおりに足を運ぶ。 */
export function stepped(g, k, moves, u, [x0, z0], a) {
  const s = okuri(moves, u, a, k, { fore: 0 }),
    m = at(g, x0 + s.x, z0 + s.z, a);
  return Object.assign(m, { feet: s.feet, footing: 1, speed: s.speed });
}
/** 点の並びを歩き、始めは a0 から、終わりは a1 へ、向きをなじませる。歩き出す向きが大きく違うときは、先に足を踏み替えて向き直る。 */
export function strolled(g, pts, u, u0, long, a0, a1) {
  const first = Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]),
    wait = Math.abs(wrap(first - a0)) > 2 ? 0.7 : 0,
    m = Object.assign(walk(g, pts, clamp((u - u0 - wait) / (long - wait)), long - wait), { chat: 1 }),
    yaw = (a) => (g.turn * Math.PI) / 180 - a,
    turn = smooth((u - u0) / (0.8 + 0.4 * wait));
  m.yaw = turnTo(turnTo(yaw(a0), m.yaw, turn), yaw(a1), smooth((u - u0 - long + 0.9) / 0.9));
  if (wait && u - u0 < wait) Object.assign(m, { stride: Math.max(m.stride, 0.4 * span(u - u0, 0, 1.1, 0.25)), travel: 0.5 * (u - u0 - wait) });
  return m;
}
/** 姿 m の、組の局所での立つ所 [左, 前] と、体の向き（左が正）。手の行き先を toLocal で人の局所に直すときに使う。 */
export function whereIs(g, m) {
  const t = (g.turn * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t),
    dx = m.x - g.c[0],
    dy = m.y - g.c[1];
  return [[-c * dx + s * dy, s * dx + c * dy], wrap(t - m.yaw)];
}
