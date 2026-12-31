// 城の仕事の動きの部品。three.js に頼らない。武芸の部品（people_bugei_kata.js）に、城の組で要る物を足す。
//
// 座標は 2 つ: 組の局所 [左, 上, 前]（path.game の c と turn）と、人の局所 [左, 上, 前]（足もとが原点・体の向きが前）。長さは m。向き（a）は、組の前（+z）から左回りが正。
import { DOWN, at, blend, clamp, mix, mod, smooth, span, strolled, toLocal, turned, unit, up, whereIs, wrap } from './people_bugei_kata.js';

export * from './people_bugei_kata.js';

/** 腰の軸（胴を傾ける軸）の [高さ, 前後]（身長比）と、その姿の胴の傾き。正座としゃがみは gait.js の座り方を測った値（people_kurashi.js の SEIZA と同じ）。 */
export const SEIZA = [0.3007, -0.0164, 0.02],
  TATSU = [0.84, 0, 0];
const ARM = 0.59, // 肩から手のまん中まで（身長比。people_arms.js の chainOf の、握りこぶしの手）
  KATA = [0.174, 0.37]; // 肩の、体のまん中から・腰の軸から（身長比）
/** 胴を a だけ前へ傾けたときの、肩の所（人の局所）。 */
export const shoulderAt = (k, side, a, pose = TATSU) => [side * KATA[0] * k, (pose[0] + KATA[1] * Math.cos(a + pose[2])) * k, (pose[1] + KATA[1] * Math.sin(a + pose[2])) * k];
/** 手を p（人の局所）へ伸ばすのに要る、いちばん小さい胴の傾き（lo〜hi）。腕は、長さの ratio 倍まで伸ばす。どう傾けても届かないときは、いちばん近づく傾き（手の行き先が動いても、傾きが飛ばない）。 */
export function leanFor(p, k, side, { pose = TATSU, ratio = 0.93, lo = 0, hi = 0.9 } = {}) {
  const short = (a) => {
    const s = shoulderAt(k, side, a, pose);
    return Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) - ratio * ARM * k;
  };
  if (short(lo) <= 0) return lo;
  const N = 8,
    step = (hi - lo) / N;
  let best = lo,
    least = short(lo);
  for (let n = 1; n <= N; n++) {
    const a = lo + step * n,
      s = short(a);
    if (s <= 0) {
      let from = a - step,
        to = a;
      for (let i = 0; i < 8; i++) {
        const mid = (from + to) / 2;
        if (short(mid) > 0) from = mid;
        else to = mid;
      }
      return to;
    }
    if (s < least) [best, least] = [a, s];
  }
  let from = Math.max(lo, best - step),
    to = Math.min(hi, best + step);
  for (let i = 0; i < 12; i++) {
    const a = from + (to - from) / 3,
      b = to - (to - from) / 3;
    if (short(a) < short(b)) to = b;
    else from = a;
  }
  best = (from + to) / 2;
  if (short(best) > 0) return best;
  from = Math.max(lo, best - step); // 刻みの間で、わずかに届く所があった
  to = best;
  for (let i = 0; i < 8; i++) {
    const mid = (from + to) / 2;
    if (short(mid) > 0) from = mid;
    else to = mid;
  }
  return to;
}
/** 折れ線の長さ。 */
export const lengthOf = (pts) => pts.slice(1).reduce((s, q, n) => s + Math.hypot(q[0] - pts[n][0], q[1] - pts[n][1]), 0);
/** 向き a（左回りが正）の、前 [左, 前] と、左 [左, 前]。 */
export const ahead = (a) => [Math.sin(a), Math.cos(a)];
export const aside = (a) => [Math.cos(a), -Math.sin(a)];
/** 点 p から q を見る向き。 */
export const toward = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
/** 組の局所の [左, 前] の点 c から、向き a の前へ f・左へ s。 */
export const off = (c, a, f, s = 0) => [c[0] + Math.sin(a) * f + Math.cos(a) * s, c[1] + Math.cos(a) * f - Math.sin(a) * s];
/** 姿 m の人から見た、組の局所の点（[左, 高さ, 前]）。返すのは { P: 立つ所, a: 向き, here: 組 → 人の局所 }。 */
export function seen(g, m) {
  const [P, a] = whereIs(g, m);
  return { P, a, here: (p) => toLocal(p, P, a) };
}
/**
 * 出入りの口（戸口・門。組の局所の [左, 前] の並び）までの、いちばん近い隔たり（m）を、姿 m の edge に入れる。
 * 人は、戸口と門の中でだけ、現れて消える（点検の道具 tools/people_check.mjs が、この値で確かめる）。
 */
export function doorway(g, m, doors) {
  const [P] = whereIs(g, m);
  m.edge = Math.min(...doors.map((d) => Math.hypot(P[0] - d[0], P[1] - d[1])));
  return m;
}
/** 顔を、組の局所の点 to（[左, 前]）へ向ける割合 w。首で足りない分は、腰から上をひねる（足は動かさない）。 */
export function gaze(m, P, a, to, w = 1, twist = 0.45) {
  const d = wrap(toward(P, to) - a),
    head = clamp(d, -1.0, 1.0);
  m.look = mix(m.look ?? 0, head, w);
  if (twist) m.twist = (m.twist ?? 0) + w * clamp(d - head, -twist, twist);
  return m;
}
/** 時刻 u の、こまの並び rows = [[時刻, 値], …] の値（数は、なだらかに混ぜる）。 */
export function track(rows, u) {
  let n = 0;
  while (n < rows.length - 1 && u >= rows[n + 1][0]) n++;
  const a = rows[n],
    b = rows[n + 1];
  if (!b || u <= a[0]) return a[1];
  const w = smooth((u - a[0]) / (b[0] - a[0] || 1));
  return Array.isArray(a[1]) ? blend(a[1], b[1], w) : mix(a[1], b[1], w);
}
/** 腕の値 { p, to, k } の、いまの手の所。 */
export const handOf = (q) => (q.to ? (q.p ? blend(q.p, q.to, q.k ?? 1) : q.to) : q.p);
/**
 * 夕立で手を止めて、軒へ行くときの、体の移り。was は手を止めたときの姿、w は 0（その姿）〜 1（ふつうの姿）。side の手は、下ろす（下ろし終わったら、歩みに合わせて振る）。
 * 首・腰・足の開きは、ふつうの姿 m へ、なだらかに戻す。
 */
export function hodoku(m, was, k, w, sides = [-1, 1]) {
  const arms = {},
    out = {};
  if (w < 1) for (const s of sides) if (was.arms?.[s]) arms[s] = { p: blend(handOf(was.arms[s]), up(DOWN[s], k), w) };
  for (const f of ['look', 'nod', 'twist', 'stoop', 'bow', 'dip', 'drop']) if (was[f] && w < 1) out[f] = (m[f] ?? 0) + was[f] * (1 - w);
  if (was.feet && w < 1) Object.assign(out, { feet: was.feet.map((q) => q.map((v) => v * (1 - w))), footing: 1 - w });
  return Object.assign(out, { arms });
}
/** 持ち物の姿 { p, d } a から b へ、w だけ移した姿。 */
export const utsusu = (a, b, w) => ({ ...a, p: blend(a.p, b.p, w), d: unit(blend(a.d, b.d, w)) });
/** 話す間の、小さなうなずき（口の代わり）。 */
export const speak = (u, from, to, rate = 5.2) => 0.1 * span(u, from, to, 0.3) * (0.5 + 0.5 * Math.sin(rate * u));
/**
 * 段の並びで動く人。stages = [[始まり, (s, long) => 姿], …]（始まりの早い順。s は、その段に入ってからの秒、long は、次の段までの秒）。
 */
export function staged(stages, u) {
  let n = 0;
  while (n < stages.length - 1 && u >= stages[n + 1][0]) n++;
  return stages[n][1](u - stages[n][0], (stages[n + 1]?.[0] ?? Infinity) - stages[n][0]);
}
/** 立って、向き a0 から a1 へ向き直る段（long 秒）。 */
export const pivot = (g, [x, z], a0, a1, long) => (s) => turned(g, x, z, a0, a0 + wrap(a1 - a0), s, 0, long);
/** 点の並びを歩く段（long 秒。始めは a0 を向き、終わりは a1 を向く）。 */
export const stroll = (g, pts, a0, a1, long) => (s) => strolled(g, pts, s, 0, long, a0, a1);
/** その場に立つ段。 */
export const stay = (g, [x, z], a) => () => at(g, x, z, a);
