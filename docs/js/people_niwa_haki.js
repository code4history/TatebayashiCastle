// 庭掃きの動き（演出）: 竹ぼうきで、庭の 3 筋を順に掃いて、行き止まりに寄せる。秋と冬は、落ち葉を掃き寄せて山にする。three.js に頼らない。
//
// 組の前（+z）が、掃いて行く向き。3 筋の始まり（後ろの左・まん中・右）から、前のまん中の山（PILE）へ、すぼまるように掃く。
// 左の手が柄の上、右の手が下。穂先は地面を右から左の前へ払い、少し浮かせて戻す。1 払いごとに、小さく 1 歩進む。
// 落ち葉の 1 枚ずつの所も、時刻だけで決まる: 風に乗って落ちて来る → 地面にある → 穂先に押されて進む → 山に混じる。
import { DOWN, TAU, at, blend, clamp, hash, mix, mod, okuri, smooth, span, strolled, unit, up, whereIs } from './people_bugei_kata.js';

/** 落ち葉の山のまん中（組の局所 [左, 前]）と、3 筋の始まりの所。 */
export const PILE = [0, 1.75];
const STARTS = [[-1.0, -2.15], [0.95, -2.2], [0, -2.35]],
  REACH = 0.92, // 筋の終わりで、山のまん中から立つ所まで
  STROKE = 1.5, // 1 払いの秒
  TIDY = 2, // 山のきわで、寄せ直す払いの数
  BACK = 4.6, // 次の筋の始まりへ歩く秒
  REST = 11;
const LANES = STARTS.map(([x, z]) => {
  const l = Math.hypot(PILE[0] - x, PILE[1] - z),
    a = Math.atan2(PILE[0] - x, PILE[1] - z), // 進む向き（左が正）
    far = l - REACH,
    n = Math.round(far / 0.25); // 払いの数
  return { from: [x, z], to: [x + far * Math.sin(a), z + far * Math.cos(a)], a, far, n, sweep: n * STROKE, long: (n + TIDY) * STROKE + BACK };
});
const T0 = LANES.map((_, j) => LANES.slice(0, j).reduce((s, q) => s + q.long, 0));
export const HAKI = LANES.reduce((s, q) => s + q.long, 0) + REST;
const FRONT = 0.62; // 立つ所から、穂先まで

/** 穂先の所（人の局所 [左, 高さ, 前]）。p は 1 払いの中の割合（0〜0.52 で払い、あとで戻す）。 */
export function tipAt(p) {
  const go = smooth(p / 0.52) * (1 - smooth((p - 0.52) / 0.48)),
    lift = p > 0.52 ? Math.sin((Math.PI * (p - 0.52)) / 0.48) : 0;
  return [mix(-0.42, 0.14, go), 0.055 * lift, mix(0.5, 0.68, go)];
}
/** いまの筋と、その中の秒。筋のあとは、ひと休み（lane = 3）。 */
export function laneAt(u) {
  for (let j = 2; j >= 0; j--) if (u >= T0[j]) return u < T0[j] + LANES[j].long ? { j, s: u - T0[j] } : { j: 3, s: u - T0[2] - LANES[2].long };
  return { j: 0, s: 0 };
}
/** 筋 j の、秒 s までに穂先が進んだ道のり（筋の始まりから）。 */
const frontAt = (L, s) => {
  const i = clamp(s / L.sweep) * L.n,
    n = Math.floor(i);
  return ((n + smooth((i - n) / 0.52)) / L.n) * L.far + FRONT;
};

export function haki(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, HAKI),
    { j, s } = laneAt(u),
    L = LANES[Math.min(j, 2)],
    next = STARTS[(j + 1) % 3],
    nextA = LANES[(j + 1) % 3].a,
    work = (L.n + TIDY) * STROKE;
  let m,
    on = 0; // 掃いている割合
  if (j < 3 && s < work) {
    const step = L.far / L.n,
      moves = Array.from({ length: L.n }, (_, i) => [i * STROKE + 0.42, 0.8, [step * Math.sin(L.a), step * Math.cos(L.a)]]),
      f = okuri(moves, s, L.a, k, { fore: 0.06, lead: 1 });
    m = Object.assign(at(g, L.from[0] + f.x, L.from[1] + f.z, L.a), { feet: f.feet, footing: 1, speed: f.speed });
    on = smooth(s / 0.5) * (1 - smooth((s - work + 0.45) / 0.45));
  } else if (j < 2) m = strolled(g, [L.to, [L.to[0] + (j ? -0.55 : 0.55), L.to[1] - 0.5], next], s, work, BACK, L.a, nextA);
  else if (j === 2) m = strolled(g, [L.to, [-0.62, L.to[1] - 0.55], [-0.95, 0.1]], s, work, BACK * 0.75, L.a, -0.5); // ひと休みの所へ
  else if (s < REST - 3.4) m = at(g, -0.95, 0.1, -0.5);
  else m = strolled(g, [[-0.95, 0.1], [-1.12, -0.9], STARTS[0]], s, REST - 3.4, 3.4, -0.5, LANES[0].a);
  const lean = j === 3 ? span(s, 0.2, REST - 3.6, 0.7) : 0, // 柄にもたれて休む割合
    phase = mod(s / STROKE, 1),
    tip = tipAt(phase),
    top = [0.145, 1.17, 0.225 + (g.mae ?? 0)]; // 上の手（左）。腰の曲がった年寄りは、g.mae だけ前で持つ
  // 掃く: 上の手と穂先を通る線が、柄。提げて歩く: 右の手で中ほどを持ち、穂を後ろの下へ
  const sweep = { p: null, d: unit([top[0] * k - tip[0], top[1] * k - tip[1], top[2] * k - tip[2]]) };
  sweep.p = [tip[0] + 0.8 * sweep.d[0], tip[1] + 0.8 * sweep.d[1], tip[2] + 0.8 * sweep.d[2]];
  const trail = { p: [-0.315 * k, 0.78 * k, 0.1], d: unit([-0.02, 0.86, 0.5]) },
    prop = { p: [-0.05, 0.8, 0.36], d: unit([0.02, 1, -0.05]) }, // 立てて、両手でもたれる
    mingle = (a, b, w) => ({ p: blend(a.p, b.p, w), d: unit(blend(a.d, b.d, w)) }),
    q = mingle(mingle(trail, sweep, on), prop, lean),
    round = 4 * lean * (1 - lean),
    over = 4 * on * (1 - on);
  // 後ろから前へ回すあいだは、穂は脚の外を、柄の先は顔の前を通す
  q.p[0] -= 0.2 * round + 0.06 * over;
  q.p[2] += 0.17 * over;
  const left = on > 0 || lean > 0 ? Math.max(on, lean) : 0,
    dist = mix(Math.hypot(top[0] * k - tip[0], top[1] * k - tip[1], top[2] * k - tip[2]) - 0.8, 0.44, lean > 0 ? 1 : 0);
  m.broom = q;
  m.arms = {
    [-1]: { to: lean > 0 ? blend(q.p, q.p.map((v, n) => v + 0.36 * q.d[n]), lean) : q.p },
    1: { p: up(DOWN[1], k), to: q.p.map((v, n) => v + dist * q.d[n]), k: smooth(left) },
  };
  m.stoop = 0.03 + 0.12 * on;
  m.nod = 0.65 * on * (1 - lean) + 0.05;
  m.sway = 0.11 * on * (smooth(phase / 0.52) * (1 - smooth((phase - 0.52) / 0.48)) - 0.5);
  if (j === 3) {
    // 山を見て、空を仰ぐ
    m.look = lean * (0.75 * span(s, 1.2, 3.6, 0.6) - 0.3 * span(s, 4.2, 6.6, 0.6));
    m.nod = lean * (0.35 * span(s, 1.2, 3.6, 0.6) - 0.75 * span(s, 4.2, 6.6, 0.6));
    m.stoop = 0.06 * lean;
  }
  m.hold = 1;
  m.free = 0;
  m.haki = { u, tip: on > 0.5 ? tip : null };
  m.t = t;
  return m;
}

// ---- 落ち葉 ----
export const LEAVES = 78;
/**
 * 落ち葉 i の、ひと巡りの中の秒 u の姿 { p: [左, 高さ, 前], turn: 水平の向き, tilt: 裏返り }（組の局所）。見えない間は null。
 */
export function leafAt(i, u, seed = 0) {
  const h = (n) => hash(i * 7.13 + n * 3.7 + seed * 0.91),
    j = i % 3,
    L = LANES[j],
    along = FRONT + 0.1 + h(1) * (L.far - 0.35),
    wide = (h(2) - 0.5) * 1.05,
    place = (d, w) => [L.from[0] + d * Math.sin(L.a) + w * Math.cos(L.a), L.from[1] + d * Math.cos(L.a) - w * Math.sin(L.a)],
    end = T0[j] + L.sweep + (0.4 + 0.5 * h(3)) * TIDY * STROKE, // 山に混じる時刻
    born = mod(end + 3 + h(4) * (HAKI - (end - T0[j]) - 7), HAKI), // 次に落ちて来る時刻
    age = mod(u - born, HAKI), // 落ち始めてからの秒
    gone = mod(end - born, HAKI);
  if (age > gone) return null;
  const spinY = TAU * h(5),
    v = mod(u - T0[j], HAKI),
    front = v < L.long ? frontAt(L, v) : 0,
    fall = 2.6;
  if (age < fall) {
    // 風に乗って、揺れながら落ちて来る
    const w = age / fall,
      [x, z] = place(along, wide),
      sw = 0.22 * Math.sin(age * 4.1 + 6 * h(6)) * (1 - w);
    return { p: [x + 1.3 * (1 - w) + sw, 0.012 + 2.3 * (1 - w) ** 1.15, z + 0.5 * (1 - w) + 0.6 * sw], turn: spinY + 2.4 * (1 - w), tilt: 1.1 * (1 - w) * Math.sin(age * 5 + i) };
  }
  if (v >= L.long || front < along) {
    const [x, z] = place(along, wide);
    return { p: [x, 0.012, z], turn: spinY, tilt: 0.06 * (h(7) - 0.5) };
  }
  // 穂先に押されて進む。払いごとに少しずつ、まん中へ寄る
  const pushed = front - along,
    lead = 0.06 + 0.24 * h(8),
    d = Math.max(along, Math.min(front + lead * smooth(pushed / 0.4), L.far + REACH - 0.18 * h(9))),
    w = wide * (1 - 0.72 * smooth(pushed / (L.far * 0.8))),
    [x, z] = place(d, w),
    m = v > L.sweep ? smooth((v - L.sweep) / (end - T0[j] - L.sweep)) : 0,
    hop = 0.03 * Math.abs(Math.sin(pushed * 21 + i));
  return { p: [mix(x, PILE[0] + 0.3 * (h(10) - 0.5), m), 0.012 + hop * (1 - m) + 0.07 * m, mix(z, PILE[1] + 0.24 * (h(11) - 0.5), m)], turn: spinY + pushed * (3 + 2 * h(12)), tilt: 0.5 * Math.sin(pushed * 9 + i) * (1 - m) };
}
export const HAKI_KINDS = { haki };
