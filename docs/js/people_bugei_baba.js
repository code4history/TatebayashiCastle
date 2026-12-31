// 馬場の騎馬の稽古の動き（演出）。three.js に頼らない。人の姿は people_bugei.js（KINDS）が、置き場所は model3d/people_bugei.py が決める。
//
// 裏宿の土手に沿う「馬場 百二十間」（『館林の話』57 頁「廢藩當時までは、家中の子弟の練習用として東西に長き馬場があつた」）。だれが・何人で・どう乗ったかは演出。
// 乗り手は、馬場の軸から左右へ half（m）離れた 2 本の線と、両端の半円をつないだ輪を、左回りに回る。速さは輪の場所で決まる（常歩 → 速歩 → 駈歩 → 速歩 → 常歩 で端へ行き、
// 半円を常歩で回って戻る）。どの乗り手も 1 周の秒は同じなので、間はいつまでも詰まらない。どこにいるかと脚の運びは、人の時計（seconds）と、夕立の時計だけで決まる。
import { DOWN, up } from './people_bugei_kata.js';
import { mood } from './people_still.js';
import { restless, saddleUp } from './people_uma.js';

const TAU = Math.PI * 2;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const mod = (x, n) => ((x % n) + n) % n;
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;
const unit = ([x, y]) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

// ---- 輪 ----
const GRID = 0.25, // 表の刻み（m）
  REACH = 0.95; // 前後の脚の、線の上での離れの半分。向きは、この 2 点を結ぶ線（曲がり始めがなだらかになる）
const RINGS = new WeakMap();
/** 輪 ring = { axis: [[東, 北], …]（馬場のまん中の線。西から東へ）, half } の表。s は、南の線の西の端から、左回りに測った道のり（m）。 */
export function ringOf(ring) {
  let r = RINGS.get(ring);
  if (r) return r;
  const { axis, half } = ring,
    d = axis.slice(1).map((p, k) => unit([p[0] - axis[k][0], p[1] - axis[k][1]])),
    last = d.length - 1;
  const lane = (side) =>
    axis.map((p, k) => {
      const a = d[Math.max(0, k - 1)],
        b = d[Math.min(last, k)],
        l = (side * half) / (1 + a[0] * b[0] + a[1] * b[1]);
      return [p[0] - (a[1] + b[1]) * l, p[1] + (a[0] + b[0]) * l];
    });
  const arc = (c, [x, y]) =>
    Array.from({ length: 41 }, (_, n) => {
      const a = -Math.PI / 2 + (Math.PI * n) / 40;
      return [c[0] + half * (Math.cos(a) * x - Math.sin(a) * y), c[1] + half * (Math.cos(a) * y + Math.sin(a) * x)];
    });
  const south = lane(-1),
    north = lane(1).reverse(),
    parts = [south, arc(axis.at(-1), d[last]), north, arc(axis[0], [-d[0][0], -d[0][1]])];
  const long = (list) => list.slice(1).reduce((s, p, n) => s + Math.hypot(p[0] - list[n][0], p[1] - list[n][1]), 0);
  const ends = [0];
  for (const p of parts) ends.push(ends.at(-1) + long(p));
  // 等間隔に取り直す
  const L = ends[4],
    N = Math.round(L / GRID),
    step = L / N,
    pts = parts.flat(),
    P = new Float64Array(2 * N);
  let at = 0,
    n = 0;
  for (let i = 1; i <= pts.length && n < N; i++) {
    const a = pts[i - 1],
      b = pts[i % pts.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (n < N && n * step <= at + l + 1e-9) {
      const k = l ? (n * step - at) / l : 0;
      P[2 * n] = a[0] + (b[0] - a[0]) * k;
      P[2 * n + 1] = a[1] + (b[1] - a[1]) * k;
      n++;
    }
    at += l;
  }
  r = { L, N, step, P, ends, half, paces: new Map(), plans: new Map() };
  RINGS.set(ring, r);
  return r;
}
/** 輪の上の点（折れ線の補間）。 */
function pointAt(r, s) {
  const f = mod(s, r.L) / r.step,
    i = Math.floor(f) % r.N,
    j = (i + 1) % r.N,
    k = f - Math.floor(f);
  return [mix(r.P[2 * i], r.P[2 * j], k), mix(r.P[2 * i + 1], r.P[2 * j + 1], k)];
}
/** 輪の上の馬: [東, 北, 向き, 曲がり（1/m。左が正）]。 */
export function onRing(r, s) {
  const [ax, ay] = pointAt(r, s - REACH),
    [bx, by] = pointAt(r, s + REACH),
    [cx, cy] = pointAt(r, s - 3 * REACH),
    [dx, dy] = pointAt(r, s + 3 * REACH),
    [x, y] = pointAt(r, s),
    yaw = Math.atan2(bx - ax, by - ay);
  return [x, y, yaw, -wrap(Math.atan2(dx - x, dy - y) - Math.atan2(x - cx, y - cy)) / (3 * REACH)];
}

// ---- 速さ ----
/** 直線の速さ: [始めからの m か、終わりまでの m（負）, 毎秒 m]。 */
const PACES = {
  // 駈歩まで上げる
  kake: { arc: 1.5, lane: [[0, 1.5], [5, 1.75], [13, 3.0], [24, 3.15], [33, 5.0], [44, 5.4], [-40, 5.4], [-28, 3.3], [-15, 3.0], [-5, 1.8], [0, 1.5]] },
  // 速歩だけ
  ji: { arc: 1.5, lane: [[0, 1.5], [5, 1.75], [15, 3.0], [30, 3.4], [-30, 3.4], [-15, 3.0], [-5, 1.8], [0, 1.5]] },
  // 引き馬（常歩）
  hiki: { arc: 0.98, lane: [[0, 0.98], [6, 1.1], [-6, 1.1], [0, 0.98]] },
};
/** 1 完歩の長さ（m）。速いほど長い（肩の高さ 1.3 m の馬の見立て）。 */
export const boundOf = (v) => 1.06 + 0.375 * v;
/** 歩様の表: 輪の刻みごとの、速さ V・始めからの秒 T・脚の運びの位相 F。time は 1 周の秒（どの歩き方も、kake の秒にそろえる。hiki は別）。 */
export function paceOf(r, style) {
  let t = r.paces.get(style);
  if (t) return t;
  const { arc, lane } = PACES[style],
    V = new Float64Array(r.N + 1),
    T = new Float64Array(r.N + 1),
    F = new Float64Array(r.N + 1);
  const speed = (s) => {
    const n = s < r.ends[1] ? 0 : s < r.ends[2] ? 1 : s < r.ends[3] ? 2 : 3;
    if (n % 2) return arc;
    const u = s - r.ends[n],
      L = r.ends[n + 1] - r.ends[n],
      half = lane.length >> 1,
      rows = lane.map(([at, v], i) => [i >= half && (at < 0 || i === lane.length - 1) ? L + at : at, v]);
    let i = 1;
    while (i < rows.length - 1 && u > rows[i][0]) i++;
    return mix(rows[i - 1][1], rows[i][1], smooth((u - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0] || 1)));
  };
  for (let n = 0; n <= r.N; n++) V[n] = speed(mod(n * r.step, r.L));
  for (let n = 1; n <= r.N; n++) T[n] = T[n - 1] + (2 * r.step) / (V[n] + V[n - 1]);
  const want = style === 'ji' ? paceOf(r, 'kake').time : T[r.N],
    f = want / T[r.N];
  for (let n = 0; n <= r.N; n++) (T[n] *= f), (V[n] /= f);
  for (let n = 1; n <= r.N; n++) F[n] = F[n - 1] + r.step / boundOf((V[n] + V[n - 1]) / 2);
  const g = Math.round(F[r.N]) / F[r.N]; // 1 周で、ちょうど何完歩かにそろえる
  for (let n = 0; n <= r.N; n++) F[n] *= g;
  t = { V, T, F, time: want, beats: F[r.N], top: style === 'kake' ? 1 : 0 };
  r.paces.set(style, t);
  return t;
}
const pick = (a, f) => {
  const i = Math.min(a.length - 2, Math.floor(f));
  return mix(a[i], a[i + 1], f - i);
};
/** 輪の時計 u（秒）→ { s（道のり。周を重ねて増える）, v, phase }。 */
function lapAt(r, p, u) {
  const n = Math.floor(u / p.time),
    t = u - n * p.time;
  let lo = 0,
    hi = r.N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (p.T[m] <= t) lo = m;
    else hi = m;
  }
  const k = clamp((t - p.T[lo]) / (p.T[hi] - p.T[lo] || 1)),
    f = lo + k;
  return { s: n * r.L + f * r.step, v: pick(p.V, f), phase: n * p.beats + pick(p.F, f) };
}
/** 道のり s のときの、輪の時計。 */
const clockAt = (r, p, s) => {
  const n = Math.floor(s / r.L);
  return n * p.time + pick(p.T, (s - n * r.L) / r.step);
};

// ---- 夕立: 降り出したら、その場で馬を止め、外の縁へ寄って待つ。上がったら、また走り出す ----
const LOST = 74, // 1 回の夕立で遅れる秒（どの乗り手も同じにして、間を保つ）
  ASIDE = 1.15, // 外へ寄る幅（m）
  TICK = 0.05;
function rainPlan(r, p, at, now) {
  const { marks, T0 } = now,
    key = [marks.round, T0.toFixed(2), at, p.time.toFixed(2)].join();
  let q = r.plans.get(key);
  if (q) return q;
  const base = at * p.time - LOST * marks.round,
    C = T0 + marks.r0 + 0.6 + 1.3 * mod(at * 7.3, 1), // 手綱を引く時刻
    a = lapAt(r, p, C + base);
  const down = [],
    up = [];
  let { s, v, phase } = a;
  const row = (list) => list.push([s, v, phase]);
  for (row(down); v > 0; row(down)) {
    const dv = Math.min(v, 1.35 * TICK);
    s += (v - dv / 2) * TICK;
    phase += ((v - dv / 2) / boundOf(v)) * TICK;
    v -= dv;
  }
  const [sH, , fH] = down.at(-1);
  for (row(up); up.length < 400; row(up)) {
    const goal = lapAt(r, p, clockAt(r, p, s)).v,
      dv = Math.min(goal - v, 0.95 * TICK);
    if (dv < 1e-3) break;
    s += (v + dv / 2) * TICK;
    phase += ((v + dv / 2) / boundOf(v)) * TICK;
    v += dv;
  }
  const uR = clockAt(r, p, s),
    rise = (up.length - 1) * TICK,
    R = C + LOST + (uR - (C + base)) - rise; // 走り出す時刻
  // 走り出してからの脚の運びを、輪の表の位相に、なだらかにつなぐ
  const goal = lapAt(r, p, uR).phase,
    span = phase - fH,
    want = span + wrap((goal - phase) * TAU) / TAU;
  for (const q of up) q[2] = fH + (q[2] - fH) * (span ? want / span : 1);
  const shift = Math.round(goal - (fH + want)); // 周の数の違い
  q = { C, R, down, up, sH, shift };
  if (r.plans.size > 60) r.plans.clear();
  r.plans.set(key, q);
  return q;
}
const rowAt = (list, t) => {
  const f = clamp(t / TICK, 0, list.length - 1),
    i = Math.min(list.length - 2, Math.floor(f));
  return list[i].map((v, n) => mix(v, list[i + 1][n], f - i));
};
/**
 * 乗り手の、時刻 seconds の所: { x, y, yaw, s, v（毎秒 m）, phase（脚の運び）, bend（曲がり）, rest（止まっている割合） }。
 * g は { ring, style（PACES の名前）, at（1 周のうちの、始まりの割合） }。夕立の間は、止まって待つ。
 */
export function rideAt(g, seconds) {
  const r = ringOf(g.ring),
    p = paceOf(r, g.style ?? 'kake'),
    now = mood.storm;
  let q,
    out = 0;
  if (!now) q = lapAt(r, p, seconds + g.at * p.time);
  else {
    const n = now.marks.round,
      w = rainPlan(r, p, g.at, now),
      t0 = (w.down.length - 1) * TICK,
      t1 = (w.up.length - 1) * TICK;
    out = ASIDE * smooth((seconds - w.C) / Math.max(2.4, t0)) * (1 - smooth((seconds - w.R) / Math.max(3, t1)));
    if (seconds < w.C) q = lapAt(r, p, seconds + g.at * p.time - LOST * n);
    else if (seconds < w.R + t1) {
      const [s, v, phase] = seconds < w.R ? rowAt(w.down, seconds - w.C) : rowAt(w.up, seconds - w.R);
      q = { s, v, phase };
    } else {
      q = lapAt(r, p, seconds + g.at * p.time - LOST * (n + 1));
      q.phase -= w.shift;
    }
  }
  let [x, y, yaw, bend] = onRing(r, q.s);
  if (out) {
    // 輪の外（右）へ寄る
    const lane = (d) => [x + d * Math.cos(yaw), y - d * Math.sin(yaw)];
    [x, y] = lane(out);
  }
  return { x, y, yaw, s: q.s, v: q.v, phase: q.phase, bend, rest: 1 - smooth(q.v / 0.7), aside: out };
}

// ---- 馬の体と乗り手 ----
/** 歩様の割合 [常歩, 速歩, 駈歩]。canter が 0 なら、駈歩にしない。 */
export function gaitOf(v, canter = 1) {
  const c = canter * smooth((v - 3.7) / 0.75),
    t = smooth((v - 1.85) / 0.7) * (1 - c);
  return [1 - t - c, t, c];
}
/**
 * 動いている馬の体（people_uma.js の motion.uma）と、乗り手の腰。q は rideAt の返り値、seed は馬ごとの癖、t は秒。
 * 駈歩では、後ろ脚が着くとき前が上がり、前脚で支えるとき前が下がって首を伸ばす。乗り手は鐙に立って、腰を少し浮かせる（和式の立ち透かし）。
 */
export function umaOf(q, seed, t, canter = 1) {
  const w = gaitOf(q.v, canter),
    [walk, trot, run] = w,
    go = smooth(q.v / 0.5),
    f = q.phase,
    cos = (n, at) => Math.cos(TAU * n * (f - at)),
    idle = restless(t, seed, 0.35),
    lead = 1; // 左回りなので、駈歩は左手前
  const y = go * (walk * 0.011 * cos(2, 0.05) - trot * 0.034 * cos(2, 0.215) + run * 0.055 * cos(1, 0.935)),
    pitch = go * (walk * 0.011 * cos(2, 0.2) + run * 0.082 * cos(1, 0.08));
  return {
    phase: f,
    bound: boundOf(q.v),
    w,
    lead,
    y,
    pitch,
    // 首: 常歩は 1 完歩に 2 度うなずき、駈歩は体の揺れと逆に伸び縮みする
    nod: go * (0.05 * walk * cos(2, 0.38) + 0.018 * trot * cos(2, 0.3) + run * (0.11 * cos(1, 0.6) + 0.05)) + (1 - go) * (idle.nod + 0.12),
    turn: clamp(1.5 * q.bend, -0.4, 0.4) * go + (1 - go) * idle.turn,
    shake: (1 - go) * idle.shake,
    tail: mix(idle.tail, 0.22 * Math.sin(TAU * f + seed) * (1 - 0.4 * run), go),
    fly: go * (0.12 * walk + 0.42 * trot + run * (0.98 + 0.1 * cos(1, 0.2))),
    breath: Math.sin((TAU * t) / (go > 0.5 ? 1.1 : 3.9)),
    // 乗り手の腰: 常歩は鞍に座り、速歩と駈歩は少し浮かせて、揺れを膝で受ける
    seat: [walk * y + trot * (0.034 + 0.4 * y) + run * (0.05 + 0.45 * y), 0.035 * trot + 0.06 * run],
  };
}
/** 蹄が地面に着いてからの秒（いちばん新しい 1 本。音の部品が読む）。止まっている間は null。 */
export function hoofbeat(q, canter = 1) {
  if (q.v < 0.4) return null;
  const [walk, trot] = gaitOf(q.v, canter),
    marks = walk > 0.5 ? [0, 0.5, 0.25, 0.75] : trot > 0.5 ? [0, 0.5] : [0, 0.25, 0.27, 0.5],
    rate = q.v / boundOf(q.v);
  // 位相が marks になるたびに着く（常歩と速歩は、右の後ろ脚の位相が 0 で着く）
  const past = Math.min(...marks.map((m) => mod(walk > 0.5 || trot > 0.5 ? q.phase + m : q.phase - m, 1))) / rate;
  return past < 0.8 ? past : null;
}
/** 乗り手の姿（鞍の上）を m に入れる。k は背丈の比、q は rideAt、uma は umaOf。gaze は、前の馬や師範のほうを見る [割合, 角]。 */
export function norikata(m, q, uma, k, t, { gaze = [0, 0], green = 0, whip = false } = {}) {
  const [walk, trot, run] = uma.w,
    go = smooth(q.v / 0.5),
    f = uma.phase,
    up = saddleUp(k),
    cos = (n, at) => Math.cos(TAU * n * (f - at));
  Object.assign(m, { x: q.x, y: q.y, yaw: q.yaw, travel: q.s, speed: q.v, stride: go, chat: 1, uma, tx: Math.sin(q.yaw), ty: Math.cos(q.yaw), act: undefined });
  m.roll = -0.9 * Math.atan((q.v * q.v * q.bend) / 9.8) + go * walk * 0.012 * cos(1, 0.1); // 曲がるほうへ、馬ごと少し傾く
  m.stoop = 0.03 + 0.14 * trot + run * (0.33 + 0.045 * cos(1, 0.62)) - 0.05 * green * walk;
  m.nod = -0.72 * (m.stoop / 0.29) + 0.25 * green; // 顔は行く手へ向けたまま
  m.look = mix(clamp(2.2 * q.bend, -0.5, 0.5) * go, gaze[1], gaze[0]);
  // 手綱を持つ両手: 馬の首が伸び縮みする分だけ、前へ送る（駈歩）・戻す
  const wide = whip ? 0.05 : 0, // 鞭を持つ右の手は、たてがみの外へ
    send = go * (0.02 * walk * cos(2, 0.38) + 0.055 * run * cos(1, 0.6)),
    hand = (s) => [s * (0.092 + 0.02 * green) - (s < 0 ? wide : 0), up + (1.03 - 0.03 * run) * k + uma.seat[0] * 0.8, 0.31 * k + 0.045 + uma.seat[1] + 0.115 * run + 0.04 * trot + send];
  m.arms = { [-1]: { to: hand(-1) }, 1: { to: hand(1) } };
  m.hizume = hoofbeat(q, uma.w[2] > 0 ? 1 : 0);
  m.fumi = m.hizume;
  return m;
}

// ---- 組の動き（path.game.kind）----
// どの組も、組ごとにずれた時計 t ではなく、同じ人の時計 seconds で動く（見る人が、いま前を通る乗り手を、目で追えるように）。
// g.ring は輪、g.riders は乗り手の並び [[歩き方, 始まりの割合], …]。
const TAKE = (g, n) => ({ ring: g.ring, style: g.riders[n][0], at: g.riders[n][1] });
/** 輪を回る乗り手（1 人の組）。g.riders[g.who] が自分。 */
function nori(path, t, seconds) {
  const g = path.game,
    q = rideAt(TAKE(g, g.who), seconds),
    uma = umaOf(q, g.id, seconds, g.riders[g.who][0] === 'kake' ? 1 : 0),
    m = norikata(stand0(), q, uma, path.k, seconds, { whip: !!g.muchi });
  // 駈歩に移る所で、鞭を後ろへ入れる
  const start = uma.w[1] > 0.05 && uma.w[2] > 0.05 && q.v > 3.7 ? 1 : 0;
  if (g.muchi) {
    const r = ringOf(g.ring),
      u = mod(q.s, r.L),
      lane = u < r.ends[1] ? u : u - r.ends[2],
      k = smooth((lane - 25) / 1.6) * smooth((33.5 - lane) / 2.4) * (q.v > 2.6 ? 1 : 0),
      flick = k * Math.max(0, Math.sin((TAU * (lane - 26)) / 3.4));
    m.muchi = { k, flick };
    const h = m.arms[-1].to,
      back = [-0.37 - 0.04 * flick, saddleUp(path.k) + (1.0 - 0.08 * flick) * path.k, -0.02 - 0.08 * flick];
    m.arms = { ...m.arms, [-1]: { to: h.map((v, n) => mix(v, back[n], k)) } };
  }
  m.start = start;
  return m;
}
const stand0 = () => ({ x: 0, y: 0, yaw: 0, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0, bow: 0, gesture: 0 });

const LEAD = { groom: [-0.66, 1.3], shihan: [1.4, -0.12] }; // 馬から見た、口取りと師範の所 [左, 前]
/** 引き馬: はじめての少年（0）・口取り（1）・脇を歩く師範（2）。 */
function hiki(path, t, seconds) {
  const g = path.game,
    q = rideAt({ ring: g.ring, style: 'hiki', at: g.at ?? 0 }, seconds),
    uma = umaOf(q, g.id, seconds, 0),
    go = smooth(q.v / 0.5),
    T = 24, // 師範が直すひと巡り
    u = mod(seconds + 3.1 * g.id, T),
    touch = go * smooth((u - 3) / 0.9) * smooth((8.4 - u) / 0.9), // 鞭の先で、背を軽く押さえる
    praise = go * smooth((u - 13) / 0.7) * smooth((18 - u) / 0.7);
  const slump = 1 - smooth((u - 4) / 1.2) * smooth((21 - u) / 5); // 直されると背筋が伸び、しばらくするとまた丸くなる
  if (g.order === 0) {
    const m = norikata(stand0(), q, uma, path.k, seconds, { green: 0.4 + 0.6 * slump, gaze: [Math.max(touch, praise) * 0.8, 0.75] });
    m.stoop += 0.17 * slump - 0.03;
    m.nod += 0.5 * slump - 0.2 * praise + 0.6 * praise * Math.max(0, Math.sin((TAU * (u - 14)) / 1.3));
    m.roll = (m.roll ?? 0) + 0.012 * slump * Math.sin(TAU * uma.phase);
    return m;
  }
  // 馬に付いて、輪の内と外を歩く。歩いた長さは、曲がりの内と外で変わる
  const [side, fore] = LEAD[g.order === 1 ? 'groom' : 'shihan'],
    c = Math.cos(q.yaw),
    s = Math.sin(q.yaw),
    r = ringOf(g.ring),
    turned = turnedAt(r, q.s),
    m = Object.assign(stand0(), { x: q.x - side * c + fore * s, y: q.y + side * s + fore * c, travel: q.s - side * turned, speed: q.v * (1 - side * q.bend), tx: s, ty: c });
  m.yaw = q.yaw - (g.order === 1 ? fore * q.bend * 0.7 : 0); // 前を歩く人は、曲がりの先を向く
  m.stride = go * clamp(Math.abs(m.speed) / 0.75, 0, 1);
  const k = path.k;
  if (g.order === 1) {
    // 口取り: 左の手で、轡の下の縄を短く持つ。ときどき振り返って、乗り手を見上げる
    const back = smooth((u - 9) / 0.7) * smooth((12 - u) / 0.7);
    m.hiki = { uma, x: q.x, y: q.y, yaw: q.yaw };
    m.arms = { 1: { to: [0.3 * k, 1.08 * k, 0.1 * k] } };
    m.look = 0.95 * back + 0.06 * Math.sin(seconds * 0.6);
    m.nod = -0.5 * back;
    m.gesture = 0;
    return m;
  }
  // 師範: 右の手の鞭で、少年の背を軽く押さえ、うなずいて、また歩く
  const boy = [-side + 0.12, saddleUp(g.boy ?? 0.82) + 1.1 * (g.boy ?? 0.82) + uma.seat[0], -fore - 0.09], // 少年の背（師範の局所）
    S = [-0.174 * k, 1.21 * k, 0],
    d = boy.map((v, n) => v - S[n]),
    l = Math.hypot(...d),
    dir = d.map((v) => v / l),
    grip = S.map((v, n) => v + dir[n] * (l - 0.81)),
    low = [-0.27 * k, 0.86 * k, 0.12 * k];
  const e = touch,
    point = [-0.16 * k, 1.12 * k, 0.32 * k];
  m.muchi = {
    p: low.map((v, n) => mix(mix(v, point[n], 0.6 * praise), grip[n], e)),
    d: ((v) => v.map((q) => q / Math.hypot(...v)))([mix(mix(0.1, -0.45, praise), dir[0], e), mix(mix(-0.72, 0.42, praise), dir[1], e), mix(mix(0.62, 0.6, praise), dir[2], e)]),
  };
  m.arms = { [-1]: { to: m.muchi.p } };
  m.look = -0.75 * Math.max(e, 0.75 * praise) - 0.3 * (1 - Math.max(e, praise)) * smooth(Math.sin(seconds * 0.37));
  m.nod = -0.25 * e + 0.5 * praise * Math.max(0, Math.sin((TAU * (u - 13.4)) / 1.3));
  m.atari = e > 0.98 ? u - 3.9 : null;
  return m;
}
/** 輪を s まで進む間に、左へ回った角（ラジアン）。 */
function turnedAt(r, s) {
  if (!r.turned) {
    r.turned = new Float64Array(r.N + 1);
    for (let n = 1; n <= r.N; n++) r.turned[n] = r.turned[n - 1] + onRing(r, (n - 0.5) * r.step)[3] * r.step;
    const f = TAU / r.turned[r.N];
    for (let n = 0; n <= r.N; n++) r.turned[n] *= f;
  }
  const n = Math.floor(s / r.L);
  return TAU * n + pick(r.turned, (s - n * r.L) / r.step);
}

/** その所 [東, 北]・向き yaw から見た、いま近くを通る乗り手: { w: 気にする割合, a: 首の角（左が正）, d: 離れ, v: 速さ, n: 何人め }。何人かが見えるときは、近い人を重く混ぜる。 */
export function passing(g, seconds, x, y, yaw, far = 34) {
  let sum = 0,
    a = 0,
    best = { w: 0, a: 0, d: 99, v: 0, n: -1 };
  g.riders.forEach((_, n) => {
    const q = rideAt(TAKE(g, n), seconds),
      dx = q.x - x,
      dy = q.y - y,
      d = Math.hypot(dx, dy),
      b = -wrap(Math.atan2(dx, dy) - yaw),
      w = smooth((far - d) / 14) * (1 / (1 + (d / 9) ** 3)) * smooth((2.5 - Math.abs(b)) / 0.7); // 真後ろへ抜けた馬は、追わない
    sum += w;
    a += w * clamp(b, -1.75, 1.75);
    if (d < best.d) best = { d, v: q.v, n, lap: Math.floor(q.s / ringOf(g.ring).L), b };
  });
  return { ...best, w: smooth(sum * 5), a: sum > 1e-6 ? a / sum : 0 };
}
/** 見る人の顔と体を、通る乗り手へ向ける。 */
function follow(m, p, w = 1, body = 0.35) {
  const k = p.w * w,
    head = clamp(p.a * (1 - body), -1.05, 1.05);
  m.look = mix(m.look, head, k);
  m.sway = (m.sway ?? 0) + k * clamp(p.a - head, -0.75, 0.75);
  m.nod = mix(m.nod, -0.22, k); // 馬上の人を見上げる
}
/** 馬見所の前: 床几に掛けた師範（0）・そばで見る侍（1〜）。 */
function miru(path, t, seconds) {
  const g = path.game,
    [x, y, yaw] = path.home,
    k = path.k,
    p = passing(g, seconds, x, y, yaw),
    m = Object.assign(stand0(), { x, y, yaw });
  const near = smooth((17 - p.d) / 6),
    seed = g.order * 3.7 + (p.n + 1) * 1.9 + (p.lap ?? 0) * 0.61,
    h = (n) => mod(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453, 1);
  m.look = 0.3 * Math.sin((TAU * t) / 17 + g.order);
  follow(m, p, 1, g.order === 0 ? 0.25 : 0.4);
  // 通り過ぎる所で、うなずく（師範は、たいてい。侍は、ときどき）
  const nods = near * smooth((p.a * (p.a > 0 ? 1 : -1) - 0.15) / 0.3) * (h(1) < (g.order ? 0.4 : 0.75) ? 1 : 0);
  m.nod += 0.75 * nods * Math.max(0, Math.sin((TAU * seconds) / 1.15));
  if (g.order === 0) {
    m.stance = 'sit';
    m.seat = 0.42;
    // 鞭を膝に立て、ときどき、乗り手を指す
    const aim = near * (h(2) < 0.6 ? 1 : 0) * p.w,
      a = clamp(p.a, -1.2, 1.2) - (m.sway ?? 0) * 1,
      rest = [-0.17 * k, 0.72, 0.36],
      out = [-0.17 * k + 0.4 * Math.sin(a), 1.02, 0.42 * Math.cos(a) + 0.02];
    m.muchi = { p: rest.map((v, n) => mix(v, out[n], aim)), d: ((v) => v.map((q) => q / Math.hypot(...v)))([mix(0.16, Math.sin(a), aim), mix(0.9, 0.16, aim), mix(0.35, Math.cos(a), aim)]) };
    m.arms = { [-1]: { to: m.muchi.p }, 1: { to: [0.16 * k, 0.6, 0.3] } };
    m.stoop = 0.05 + 0.05 * p.w;
    return m;
  }
  // 立っている侍: 腕を組む人・指さして隣と話す人
  const talk = (1 - p.w) * smooth((Math.sin((TAU * t) / 13 + g.order * 2) - 0.1) / 0.3),
    aim = near * p.w * (h(3) < 0.55 ? 1 : 0) * (g.order === 1 ? 1 : 0),
    a = clamp(p.a, -1.3, 1.3) - (m.sway ?? 0);
  const down = up(DOWN[-1], k),
    out = [-0.174 * k + 0.44 * Math.sin(a), 1.3 * k, 0.44 * Math.cos(a)];
  m.arms = { [-1]: { p: down.map((v, n) => mix(mix(v, [-0.12 * k, 1.05 * k, 0.28 * k][n], 0.8 * talk * (g.order === 1 ? 1 : 0)), out[n], aim)) } };
  m.look = mix(m.look, (g.order === 1 ? -0.9 : 0.9) * (g.flip ?? 1), 0.8 * talk);
  m.nod += 0.5 * talk * Math.max(0, Math.sin(t * 2.3 + g.order));
  m.free = 0;
  return m;
}
/** 端で順番を待つ乗り手（0）と、口取り（1）。馬は首を下げ、足を踏み替える。 */
function matsu(path, t, seconds) {
  const g = path.game,
    k = path.k,
    steed = restless(seconds, g.id, 0.3);
  steed.nod += 0.2; // 首を下げて休む
  const T = 34,
    u = mod(t, T);
  if (g.order === 0) {
    const [x, y, yaw] = path.home,
      p = passing(g, seconds, x, y, yaw, 60),
      m = Object.assign(stand0(), { x, y, yaw, steed }),
      seat = saddleUp(k),
      pat = smooth((u - 6) / 0.8) * smooth((12 - u) / 0.8),
      c = 0.5 - 0.5 * Math.cos((TAU * (u - 6)) / 1.1);
    follow(m, p, 0.85, 0);
    m.sway = 0;
    m.stoop = 0.03 + 0.17 * pat;
    // 左の手で手綱を持ち、右の手で馬の首をたたく
    const neck = [-0.17, 1.52 - 0.3 * (1 - k), 0.52 - 0.45 * (1 - k)], // 少年は、手の届く、首の付け根のほう
      hold = (s) => [s * 0.1, seat + 0.98 * k, 0.33 * k + 0.02];
    m.arms = { [-1]: { to: hold(-1).map((v, n) => mix(v, neck[n] + (n === 1 ? 0.05 * c : 0), pat)) }, 1: { to: hold(1) } };
    m.slack = 1;
    m.stamps = steed.stamps;
    m.fumi = steed.stamps ? stampAge(steed.stamps, seconds) : null;
    return m;
  }
  const [x, y, yaw] = path.home,
    m = Object.assign(stand0(), { x, y, yaw }),
    p = passing(g, seconds, x, y, yaw, 40);
  m.hiki = { steed };
  m.look = 0.35 * Math.sin((TAU * t) / 19);
  follow(m, p, 0.6, 0);
  m.sway = 0;
  m.arms = { 1: { to: [0.28 * k, 1.1 * k, 0.12 * k] } };
  m.hold = 1;
  return m;
}
const stampAge = (marks, t) => {
  let best = null;
  for (const at of marks) if (t >= at && t - at < 0.8 && (best == null || t - at < best)) best = t - at;
  return best;
};
/** 埒の外からのぞく子ども。乗り手を目で追い、駈けて来ると、伸び上がり、指をさし、はねる。 */
function nozoku(path, t, seconds) {
  const g = path.game,
    [x, y, yaw] = path.home,
    k = path.k,
    p = passing(g, seconds, x, y, yaw, 46),
    m = Object.assign(stand0(), { x, y, yaw }),
    hot = p.w * smooth((p.v - 2.6) / 1.2) * smooth((40 - p.d) / 10),
    turn = mod(Math.floor(seconds / 7) + g.order, 3) === 0 ? 1 : 0,
    rail = 0.86; // 埒の横木の高さ
  m.look = 0.4 * Math.sin((TAU * t) / 9 + 2 * g.order);
  follow(m, p, 1, 0.12);
  m.nod = mix(m.nod, -0.35, p.w);
  const hand = (s) => [s * 0.17, rail + 0.045, 0.3];
  m.arms = { [-1]: { to: hand(-1) }, 1: { to: hand(1) } };
  if (g.order === 1) {
    // しゃがんで、横木の下からのぞく子
    Object.assign(m, { stance: 'crouch', depth: 1 });
    m.arms = { [-1]: { to: [-0.13, 0.5, 0.3] }, 1: { to: [0.13, 0.5, 0.3] } };
    m.nod -= 0.5;
    m.sway = 0;
    return m;
  }
  m.stoop = 0.1 + 0.05 * Math.sin(t * 0.7 + g.order);
  // つま先立ち（横木につかまったまま伸び上がる）と、はねる・指さす
  const point = hot * (g.order === 2 ? 1 : turn);
  m.hop = 0.035 * p.w + 0.05 * hot * Math.max(0, Math.sin(TAU * 1.7 * seconds + g.order)) ** 2;
  const a = clamp(p.a, -1.2, 1.2) - (m.sway ?? 0),
    S = [-0.174 * k, 1.21 * k, 0.05];
  m.arms[-1] = { to: hand(-1).map((v, n) => mix(v - (n === 1 ? m.hop : 0), [S[0] + 0.42 * k * Math.sin(a), S[1] + 0.06, S[2] + 0.42 * k * Math.cos(a)][n], point)) };
  m.arms[1] = { to: hand(1).map((v, n) => v - (n === 1 ? m.hop : 0)) };
  return m;
}
export const BABA = { baba: nori, hikiuma: hiki, babamiru: miru, babamachi: matsu, nozoku };
