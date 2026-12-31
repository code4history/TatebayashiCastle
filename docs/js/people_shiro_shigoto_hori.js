// 堀ざらい（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py の horizarai、道具は people_shiro_shigoto_props.js。
//
// もとの記録は、嘉永元年 10 月の藩の願いの「惣堀埋候ニ付浚」だけ（行ったかどうか・人数・道具は書いていない）。
// 鋤簾で底の泥を舟に揚げ、岸で畚（もっこ）に移して土手へ運ぶ、という、堀や川を浚う普請の一般の姿として置いた。
//
// 組の座標は、水ぎわが原点・水のほうが前（+z）・岸は −z。舟 g.fune = [[左, 前, 舳先の向き（度）], …] は、0 が沖で鋤簾を使う舟、1 が岸に着けて泥を揚げる舟。
//   sao     棹の人（舟ごとに 1 人。艫に立ち、底に突いた棹で舟を止める。16 秒ごとに突き直す）
//   joren   鋤簾の人（沖の舟。10 秒で 1 掻き: 振り出す → 底へ差す → 手前へ掻く → 引き上げる → 舟の中へあける。4 掻きごとに、ひと息）
//   age     泥を揚げる人（岸の舟。畚が下に来ると、鍬で 3 度、畚へ移す。間は、鍬にもたれて待つ）
//   mokko   畚の 2 人組（2 組が、28 秒ずれて同じ手順: 水ぎわに下ろす → 泥を待つ → かつぐ → 岸を斜めに登る → 土手の上であける → 向き直って下る）
//   narasu  鍬で均す人（あけた泥を、手前へ掻いて広げる。畚が来ると、手を止めて待つ）
//   mihari  見張りの役人（羽織。土手の上から見て、ときどき指図する）・yasumu 休む人（腰を下ろして、汗をふき、水を飲む）
//
// 音の部品へ渡す値（「それからの秒」）: zabu（鋤簾が水に入る）・bota（泥が舟・畚に落ちる）・zaku（鍬が泥に入る）・tsuku（棹を突く）
import { BROW, DOWN, at, beat, blend, clamp, dirToLocal, gaze, lengthOf, mix, mod, seen, since, smooth, span, speak, toward, track, turned, unit, up, wrap } from './people_shiro_shigoto_kata.js';

const PI = Math.PI,
  RAD = PI / 180;
/** 寸法（m）: 田舟（長さ・幅・舷の高さ）・棹・鋤簾の柄・畚の棒と、棒から籠の底まで・鍬（造形の makeKuwa: 左の手まで・刃先まで・刃先の下がり）。 */
export const FUNE = { long: 5.4, wide: 1.1, side: 0.3 };
export const SAO = 4.4;
export const JOREN = { long: 3.2, hands: 0.72 };
export const MOKKO = { pole: 2.3, hang: 0.78, kata: [-0.19, 1.375], half: 1.05, r: 0.36 };
export const KUWA = { left: 0.467, tip: 1.129, drop: 0.285 };
export const HORI = { mokko: 56, lag: 28, joren: 10, rest: 8, sao: 16 };
/** 水面の、舟の板からの高さ（負）と、堀の底。 */
const waterOf = (g) => -g.deck_m,
  bottomOf = (g) => -g.deck_m - 1.0;
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });
const boatAxis = (g, n) => g.fune[n][2] * RAD;

// ---- 棹 ----
/** 棹（組の局所）{ foot: 底に突いた先, d: 上の向き, plant: 突き直している割合 }。舟 n の艫の、外の側に突く。 */
export function saoAt(g, n, t) {
  const [x, z, deg] = g.fune[n],
    a = deg * RAD,
    out = n ? 1 : 1, // どちらの舟も、沖の側に突く
    stern = [x - 1.9 * Math.sin(a), z - 1.9 * Math.cos(a)],
    u = mod(t + 5 * n, HORI.sao),
    lift = span(u, 12.6, 15.4, 0.9), // 抜いて、突き直す
    lean = 0.16 + 0.05 * Math.sin((2 * PI * u) / HORI.sao) - 0.1 * lift,
    foot = [stern[0] + 0.25 * Math.sin(a) + out * 0.95 * Math.cos(a) * 0 + 0.0, bottomOf(g) + 0.75 * lift, stern[1] + 0.95 * out + 0.25 * Math.cos(a)],
    // 上の端は、人の右の前へ倒れる
    d = unit([-(lean + 0.02) * Math.sin(a) * 0 - 0.03, 1, -out * (0.42 - 0.2 * lift)]);
  return { foot, d, lift, stern, a, tsuku: since(u, [15.2], 0.8) };
}
function sao(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    s = saoAt(g, n, t),
    a = s.a + (n ? 0.5 : 0.35), // 舳先のほうを向き、棹のほうへ少し開く
    m = at(g, s.stern[0], s.stern[1], a),
    { here } = seen(g, m),
    A = hands(k),
    on = (h) => here([0, 1, 2].map((e) => s.foot[e] + s.d[e] * (h - s.foot[1]) / s.d[1])); // 棹の、高さ h の所（舟の板から）
  A[-1] = { to: on(1.42 * k - 0.25 * s.lift) };
  A[1] = { to: on(1.02 * k - 0.2 * s.lift) };
  Object.assign(m, { arms: A, hold: 1, free: 0.3 });
  m.stoop = 0.1 + 0.1 * Math.sin((2 * PI * mod(t + 5 * n, HORI.sao)) / HORI.sao) + 0.08 * s.lift;
  m.nod = 0.15;
  m.look = (n ? -0.6 : 0.5) * span(mod(t, 31), 4, 15, 2) + 0.3 * Math.sin(0.23 * t + n);
  m.sao = s;
  m.fune = { n, bob: 0.012 * Math.sin(0.9 * t + 2 * n), roll: 0.02 * Math.sin(0.7 * t + n) };
  m.tsuku = s.tsuku;
  return m;
}

// ---- 鋤簾 ----
/** 鋤簾の、先（刃）と、右の手（柄の上の手）の所（人の局所。舟の板の上に、沖を向いて立つ）。u は 1 掻きの中の秒。 */
export function jorenAt(g, u, k = 1) {
  const w = waterOf(g),
    b = bottomOf(g) + 0.06,
    rows = [
      // [時刻, 先 x, y, z, 右の手 x, y, z]
      [0, [0.95, 0.4, 0.22, -0.28, 1.0, -0.05]],
      [1.6, [0.2, 0.95, 1.9, -0.26, 1.15, -0.14]],
      [3.0, [0.1, b, 2.35, -0.24, 1.36, 0.24]], // 底へ差す
      [5.2, [0.1, b - 0.03, 1.0, -0.25, 1.08, -0.08]], // 手前へ掻く
      [7.0, [0.12, 0.52, 0.82, -0.27, 1.5, 0.12]], // 柄を立てて、引き上げる
      [8.4, [0.95, 0.48, 0.24, -0.28, 1.0, -0.05]], // 舟の中へ回して、あける
      [10, [0.95, 0.4, 0.22, -0.28, 1.0, -0.05]],
    ],
    q = track(rows, u),
    T = q.slice(0, 3),
    R = [q[3] * k, q[4] * k, q[5] * k],
    d = unit(R.map((v, n) => v - T[n]));
  return { T, R, d, L: R.map((v, n) => v - d[n] * JOREN.hands), dump: span(u, 8.3, 9.6, 0.4), wet: T[1] < w };
}
function joren(path, t) {
  const g = path.game,
    k = path.k,
    [x, z, deg] = g.fune[0],
    a = deg * RAD,
    m = at(g, x + 0.5 * Math.sin(a), z + 0.5 * Math.cos(a), 0),
    T = 4 * HORI.joren + HORI.rest,
    v = mod(t, T),
    resting = v >= 4 * HORI.joren,
    u = resting ? 0 : v % HORI.joren,
    r = resting ? v - 4 * HORI.joren : 0,
    q = jorenAt(g, u, k),
    A = { [-1]: { to: q.R }, 1: { to: q.L } };
  m.stoop = track([[0, 0.12], [1.6, 0.12], [3.0, 0.46], [5.2, 0.3], [7.0, 0.06], [8.4, 0.16], [10, 0.12]], u);
  m.dip = 0.1 * span(u, 2.2, 5.6, 0.8);
  m.twist = 0.55 * (smooth((u - 7.6) / 0.8) + (v < HORI.joren ? 0 : 1 - smooth((u - 0.6) / 0.8))); // 舟の中へ回して、次の掻きで戻す
  m.nod = 0.35;
  m.look = 0.5 * span(u, 7.8, 9.8, 0.6);
  if (resting) {
    // 鋤簾を舟の中に立てて、額の汗をぬぐい、岸を見る
    const w = span(r, 0.4, HORI.rest - 0.6, 0.8),
      wipe = span(r, 1.6, 4.6, 0.6);
    if (wipe > 0) A[-1] = { p: up([BROW[0] + 0.05 * Math.sin(4.4 * r), BROW[1], BROW[2]], k), to: q.R, k: 1 - wipe };
    m.stoop = 0.12 - 0.1 * w;
    m.look = -0.9 * span(r, 4.6, 7.2, 0.7);
    m.twist = 0.55 * (1 - smooth(r / 1.2)) - 0.3 * span(r, 4.6, 7.2, 0.7);
    m.nod = 0.1;
  }
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.joren = { tip: q.T, d: q.d, dump: q.dump, load: !resting && u > 5 && u < 8.9 ? 1 : 0 };
  m.zabu = resting ? null : since(u, [2.5], 0.9);
  m.bota = resting ? null : since(u, [8.9], 0.8);
  return m;
}

// ---- 岸の舟から、畚へ ----
/** 畚の組 n の時計（0 = 水ぎわに着く）。 */
const mokkoClock = (t, n) => mod(t - n * HORI.lag, HORI.mokko);
/** 鍬で移す 3 度の、泥が畚に落ちる時刻（畚の時計）。 */
export const SCOOPS = [6.6, 9.8, 13.0];
function age(path, t) {
  const g = path.game,
    k = path.k,
    [bx, bz, deg] = g.fune[1],
    ba = deg * RAD,
    n = mod(t, HORI.mokko) < HORI.lag ? 0 : 1, // いま下に来ている畚
    c = mokkoClock(t, n),
    W = g.mokko[n][0],
    // 畚の正面へ、舟の中を 1〜2 歩移る
    prev = g.mokko[1 - n][0],
    slide = smooth(c / 3),
    px = mix(prev[0], W[0], slide) + 0.15,
    m = at(g, px, bz + 0.05, PI),
    { here } = seen(g, m),
    heap = here([px - 0.95 * Math.sin(ba), 0.16, bz - 0.95 * Math.cos(ba) * 0 - 0.1]), // 舟の中の泥の山（人の左）
    far = here([W[0], 0.42, W[1] + 0.05]), // 畚の籠の上（舟の板からの高さは、岸の傾きの分だけ高い）
    span_ = Math.hypot(far[0], far[2]),
    goal = [far[0] * Math.min(1, 1.5 / span_), far[1], far[2] * Math.min(1, 1.5 / span_)], // 鍬の届く所まで運んで、あとは放る
    A = hands(k);
  if (c < 3) Object.assign(m, { stride: 0.5 * span(c, 0.2, 2.8, 0.6), travel: Math.abs(W[0] - prev[0]) * slide, speed: 0.5 });
  // 鍬の刃先の行き先: 山に差す → 持ち上げて回す → 畚の上で返す
  let tip = [0.35, 0.1, 0.55],
    turn = 0, // 刃を返す
    idle = 1,
    zaku = null,
    bota = null;
  for (const s of SCOOPS) {
    const e = c - (s - 2.3);
    if (e < 0 || e > 3.1) continue;
    tip = track([[0, [0.35, 0.1, 0.55]], [0.7, [heap[0], heap[1] + 0.25, heap[2] + 0.05]], [1.2, [heap[0], heap[1] - 0.06, heap[2]]], [1.75, [heap[0] * 0.5, 0.5, 0.75]], [2.3, [goal[0], goal[1] + 0.22, goal[2] - 0.15]], [2.6, [goal[0], goal[1] + 0.2, goal[2] - 0.1]], [3.1, [0.35, 0.1, 0.55]]], e);
    turn = span(e, 2.2, 2.9, 0.25);
    idle = 0;
    zaku = since(e, [1.1], 0.6);
    bota = since(e, [2.4], 0.7);
  }
  // 鍬は、刃先から柄を、右の腰のほうへ引いた向きに持つ
  const grip0 = [-0.24 * k, 0.98 * k, 0.02],
    d = unit(tip.map((v, i) => v - grip0[i])),
    y = unit([0.25 * turn, 1 - 1.6 * turn, 0.2]),
    grip = tip.map((v, i) => v - d[i] * KUWA.tip + y[i] * KUWA.drop * (1 - 2 * turn));
  A[-1] = { to: grip };
  A[1] = { to: grip.map((v, i) => v + d[i] * KUWA.left) };
  m.kuwa = { p: grip, d, y };
  m.stoop = 0.12 + 0.32 * clamp((0.75 - tip[1]) / 0.8);
  m.twist = clamp(0.5 * tip[0], -0.3, 0.55);
  m.nod = 0.3;
  if (c > 15) {
    // 待つ間: 鍬を舟の板に突いて、柄の先に両手を重ね、登って行く組を見上げる
    const w = span(c, 15.4, HORI.lag - 0.8, 0.9),
      rest = { p: [-0.02, 0.98 * k, 0.3], d: [0, -0.985, 0.17], y: [0, 0.17, 0.985] },
      dd = unit(blend(d, rest.d, w)),
      yy = unit(blend(y, rest.y, w)),
      p = blend(grip, rest.p, w);
    m.kuwa = { p, d: dd, y: yy };
    A[-1] = { to: [p[0] - dd[0] * 0.1 * w, p[1] - dd[1] * 0.1 * w, p[2] - dd[2] * 0.1 * w] };
    A[1] = { to: blend(grip.map((v, i) => v + d[i] * KUWA.left), [p[0] + 0.02, p[1] + 0.04, p[2]], w) };
    m.stoop = mix(m.stoop, 0.06, w);
    m.nod = 0.3 - 0.45 * span(c, 19, 26, 1.2);
    m.look = 0.35 * span(c, 19, 26, 1.2);
    m.twist *= 1 - w;
  }
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.doro = idle ? 0 : 1;
  m.zaku = zaku;
  m.bota = bota;
  return m;
}

// ---- 畚の 2 人組 ----
/** 道（折れ線）の、始めから s m の所と、向き。両端の外は、端の線をのばす。角では、前後 0.45 m で、なだらかに向きを変える。 */
const along = (pts, s) => ({ p: onWay(pts, s), a: toward(onWay(pts, s - 0.45), onWay(pts, s + 0.45)) });
function onWay(pts, s) {
  let n = 1,
    done = 0;
  for (; n < pts.length - 1; n++) {
    const l = Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]);
    if (s <= done + l) break;
    done += l;
  }
  const a = pts[n - 1],
    b = pts[n],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    w = (s - done) / l;
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
}
/**
 * 畚の組の、時刻 c の段取り。返すのは { s: 棒のまん中の、道の上の所, up: 登る向きか, down: 棒を地面に下ろしている割合, load: 泥, tip: あけている割合,
 *   crouch: しゃがみ, turn: 向き直っている割合（0〜1）, walk: 歩いている, at: 地面に下ろした所 }。
 */
export function mokkoAt(g, n, c) {
  const way = g.mokko[n],
    L = lengthOf(way),
    go = smooth((c - 20) / 16) * 1,
    ease = (x) => (x < 0.12 ? (x * x) / (2 * 0.12 * 0.88) : x > 0.88 ? 1 - (1 - x) ** 2 / (2 * 0.12 * 0.88) : (x - 0.06) / 0.88),
    s = c < 20 ? 0 : c < 36 ? L * ease((c - 20) / 16) : c < 43 ? L : c < 54 ? L * (1 - ease((c - 43) / 11)) : 0;
  void go;
  return {
    L, s,
    up: c >= 54 || c < 41, // 登る向きを向いている（41〜43 と 54〜56 に、向き直る）
    turn: c >= 41 && c < 43 ? smooth((c - 41) / 1.8) : c >= 54 ? smooth((c - 54) / 1.8) : 0,
    down: smooth((c - 0.6) / 1.6) * (1 - smooth((c - 17.4) / 1.6)), // 水ぎわで、棒を下ろしている
    crouch: span(c, 0.2, 2.8, 0.9) + span(c, 16.8, 19.6, 0.9) + 0.8 * span(c, 36.2, 40.2, 0.9),
    load: c < 6 ? 0 : c < 38 ? [0.34, 0.67, 1][SCOOPS.filter((q) => c >= q).length - 1] ?? 0 : Math.max(0, 1 - (c - 38) / 1.2),
    tip: span(c, 37.4, 40.2, 0.7),
    speed: c >= 20 && c < 36 ? L / 16 : c >= 43 && c < 54 ? L / 11 : 0,
    walk: (c >= 20 && c < 36) || (c >= 43 && c < 54),
  };
}
function mokko(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    back = path.ato, // 1 = 登るときの後ろ
    c = mokkoClock(t, n),
    q = mokkoAt(g, n, c),
    way = g.mokko[n],
    here_ = along(way, q.s + (back ? -1 : 1) * MOKKO.half),
    aUp = here_.a,
    a = q.up ? aUp + (c >= 54 ? PI * (1 - q.turn) : 0) : aUp + PI * (c < 43 ? q.turn : 1),
    m = at(g, here_.p[0], here_.p[1], a),
    A = hands(k);
  if (q.walk) {
    const v = q.speed * 4 * (q.s / q.L) * (1 - q.s / q.L) + 0.15; // 見かけの速さ（歩みの大きさだけに使う）
    Object.assign(m, { travel: c < 41 ? q.s : q.L + (q.L - q.s), speed: q.speed, stride: smooth(v / 0.4), beat: back ? 0.5 : 0, pace: c < 41 ? 0.8 : 1 });
  } else if (q.turn > 0 && q.turn < 1) Object.assign(m, { stride: 0.4 * Math.sin(PI * q.turn), travel: 1.2 * q.turn, speed: 0.1 });
  // 棒は、登るときの右の肩。下るときは、向きが逆なので、左の肩
  const right = smooth((Math.cos(wrap(a - aUp)) + 0.35) / 0.7), // 右の肩でかつぐ割合
    carried = 1 - q.down,
    low = clamp(q.crouch),
    base = { [-1]: blend(up(DOWN[-1], k), up([-0.2, 1.42, 0.17], k), carried * right), 1: blend(up(DOWN[1], k), up([0.2, 1.42, 0.17], k), carried * (1 - right)) };
  if (low > 0.01) Object.assign(m, { stance: 'crouch', depth: 0.85 * low });
  for (const s of [-1, 1]) A[s] = { p: base[s] };
  m.stoop = (c < 41 && q.walk ? 0.16 : 0.04) + 0.1 * low;
  m.nod = 0.15 + 0.2 * low;
  // 泥を待つ間: 腰を伸ばし、額をぬぐって、舟の人を見る
  if (c > 3 && c < 17) {
    const wipe = span(c, back ? 8 : 4.6, back ? 11.6 : 8, 0.6);
    if (wipe > 0) A[-1] = { p: base[-1], to: up([BROW[0] + 0.05 * Math.sin(4.2 * c), BROW[1], BROW[2]], k), k: wipe };
    A[1] = { p: blend(base[1], up([0.2, 0.95, -0.05], k), span(c, 4, 16, 1)) };
    const { P, a: aa } = seen(g, m);
    gaze(m, P, aa, [g.fune[1][0], g.fune[1][1]], span(c, 4.4, 15.6, 1) * 0.8, 0.35);
    m.stoop = -0.04 * span(c, 4, 16, 1);
    m.nod += speak(c, back ? 5 : 11, back ? 7.6 : 14);
  }
  // あける: 籠の縁を、両手で返す
  if (q.tip > 0) {
    const { here } = seen(g, m),
      D = along(way, q.L).p,
      rim = here([D[0], 0.24 + 0.25 * q.tip, D[1]]);
    for (const s of [-1, 1]) A[s] = { p: base[s], to: [rim[0] + s * 0.17, rim[1], rim[2] * 0.6], k: q.tip };
    m.stoop += 0.25 * q.tip;
  }
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.mokko = { n, back, down: q.down, load: q.load, tip: q.tip, at: along(way, c < 30 ? 0 : q.L).p, a: aUp, c };
  m.bota = since(c, [38.2], 0.8);
  return m;
}

// ---- 均す人 ----
function narasu(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    [x, z] = g.narasu[n],
    D = g.mokko[n].at(-1),
    a = toward([x, z], D),
    m = at(g, x, z, a),
    c = mokkoClock(t, n),
    busy = 1 - span(c, 33.5, 42.5, 1.2), // 畚が来て、あける間は、手を止める
    u = mod(t + 1.3 * n, 2.9),
    reach = Math.hypot(D[0] - x, D[1] - z) - 0.2,
    A = hands(k),
    // 刃先: 泥の山の向こうへ下ろし、手前へ掻く
    tip = track([[0, [0, 0.55, reach * 0.72]], [0.75, [0.05, 0.6, reach + 0.25]], [1.15, [0.05, 0.03, reach + 0.2]], [2.2, [0.02, 0.03, reach - 0.55]], [2.9, [0, 0.55, reach * 0.72]]], u),
    grip0 = [-0.2 * k, 1.0 * k, 0.05],
    d = unit(tip.map((v, i) => v - grip0[i])),
    y = unit([0, 1, 0.2]),
    work = tip.map((v, i) => v - d[i] * KUWA.tip + y[i] * KUWA.drop),
    rest = { p: [-0.02, 0.98 * k, 0.32], d: [0, -0.985, 0.17], y: [0, 0.17, 0.985] },
    dd = unit(blend(rest.d, d, busy)),
    yy = unit(blend(rest.y, y, busy)),
    p = blend(rest.p, work, busy);
  m.kuwa = { p, d: dd, y: yy };
  A[-1] = { to: [p[0] - dd[0] * 0.08 * (1 - busy), p[1] - dd[1] * 0.08 * (1 - busy), p[2] - dd[2] * 0.08 * (1 - busy)] };
  A[1] = { to: blend([p[0] + 0.02, p[1] + 0.04, p[2]], p.map((v, i) => v + dd[i] * KUWA.left), busy) };
  m.stoop = 0.05 + busy * (0.16 + 0.16 * clamp((0.8 - tip[1]) / 0.8));
  m.nod = 0.3 * busy;
  m.look = (1 - busy) * 0.5 * (n ? -1 : 1);
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.doroyama = { at: D };
  m.zaku = busy > 0.9 ? since(u, [1.15], 0.5) : null;
  return m;
}

// ---- 見張りの役人と、休む人 ----
function mihari(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.yakunin,
    m = at(g, x, z, 0),
    { P, a } = seen(g, m),
    u = mod(t, 44),
    A = hands(k),
    point = span(u, 30, 35, 0.8); // 沖の舟へ、指図する
  for (const s of [-1, 1]) A[s] = { p: up([s * 0.09, 0.93, -0.13], k) }; // 後ろ手
  if (point > 0) A[-1] = { p: up([-0.09, 0.93, -0.13], k), to: [-0.05 * k, 1.28 * k, 0.5 * k], k: point };
  gaze(m, P, a, [g.fune[0][0], g.fune[0][1]], span(u, 26, 37, 1.5), 0.3);
  gaze(m, P, a, g.mokko[0][1], span(u, 4, 16, 2), 0.3);
  m.nod = 0.1 + speak(u, 31, 34.4, 3.4) + 0.2 * beat(u, 12, 0.6);
  m.stoop = -0.03;
  Object.assign(m, { arms: A, free: 0.5 });
  return m;
}
function yasumu(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.yasumu,
    m = at(g, x, z, 0.5),
    u = mod(t, 38),
    A = hands(k);
  Object.assign(m, { stance: 'sit', seat: 0.3, depth: 1 });
  const lap = (s) => [s * 0.12 * k, 0.5 * k, 0.24 * k],
    wipe = span(u, 2, 8, 0.7),
    // 柄杓で水を飲む: 右の脇の手桶から汲んで、口へ
    cup = track([[12, lap(-1)], [13.2, [-0.36, 0.62, 0.25]], [14.4, [-0.36, 0.58, 0.25]], [16, [-0.4 * k, 0.9 * k, 0.34 * k]], [18.6, [-0.4 * k, 0.94 * k, 0.33 * k]], [20, [-0.36, 0.62, 0.25]], [21, lap(-1)]], u),
    drink = span(u, 15.6, 19, 0.5);
  A[-1] = { to: u > 12 && u < 21 ? cup : lap(-1) };
  A[1] = { to: lap(1) };
  if (wipe > 0) A[1] = { to: blend(lap(1), [(0.06 + 0.05 * Math.sin(4 * u)) * k, 1.04 * k, 0.2 * k], wipe) }; // 腰を掛けた人の額
  m.stoop = 0.12 - 0.14 * drink + 0.1 * span(u, 12.6, 14.8, 0.6);
  m.nod = 0.2 - 0.5 * drink + 0.15 * wipe;
  m.look = 0.6 * span(u, 24, 34, 2);
  Object.assign(m, { arms: A, hold: 1, free: 0.2 });
  m.hishaku = u > 13 && u < 20.2 ? { side: -1, aim: blend([-0.52, 0.2, 0.22], [0, 0.93 * k, 0.12 * k], smooth((u - 14.8) / 1.2) * (1 - smooth((u - 18.8) / 1.2))) } : null; // 柄杓の先の向く所（手桶 → 口）
  return m;
}

const YAKU = { sao, joren, age, mokko, narasu, mihari, yasumu };
export function horizarai(path, t) {
  return YAKU[path.yaku](path, t);
}
void dirToLocal;
void turned;
