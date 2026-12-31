// 米渡場の、扶持米の渡し（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py の fuchimai、道具は people_shiro_shigoto_props.js。
//
// もとの記録は『館林実記』の「米渡場 弐間半ニ四間 折廻シ庇」だけ。だれが・何人で・どんな手順で渡したかは演出で、館林の資料の裏づけは無い
// （札を帳場に出し、一斗枡と斗掻きで量り、俵で受け取る、という、蔵米を渡す所の一般の姿として置いた）。
//
// 組の座標は、米渡場のまん中が原点・正面（南）が前（+z）・建物の +x が左。板の間（床の高さ g.floor）は −x、土間は +x。建物の形（shapes/shiro_koya.py の komewatashi）と同じ数を、layout に持つ。
//
// 時計は 1 つ（組の時計 t）。「間」g.slot（秒）ごとに、受け取る人が 1 人ずつ進む:
//   受け取る人（uke。8 人が、間ずつ遅れて同じ道のりをたどる）
//     御蔵役所の戸口から出る → 列の後ろ → 1 つ前 → 帳場の前（札を出す・待つ・礼）→ 土間（袋の口を開けて、端数の米を受ける・口を縛る・礼）
//     → 庇の外（背負子を下ろして立てる・俵を載せてもらう・縄を掛ける・袋を載せる・背負って立つ）→ 御蔵の道を丸戸張門へ → 門の中で見えなくなる
//   蔵役人（fuda: 札を受けて読み上げる・cho: 帳面に付ける）・升取り（masu: 一斗枡ですくって、袋へあける・kaki: 斗掻きで掻いて、数を呼ぶ）は、間ごとに同じ手順
//   俵かつぎ（katsugi。4 人）は、間の 4 倍で 1 巡り。米蔵の戸口から俵を肩にかついで来て、膝を折って背負子の爪の上に立て、縄を掛けるのを手伝い、背負って立つのを後ろから押し上げ、汗をぬぐって戻る
//   車の番（ban。2 人）は、大八車のそばで、順を待って話す
//
// 音の部品へ渡す値（どれも「それからの秒」。無い間は null）: zaku（枡を米に差す）・kaku（斗掻きで掻く）・kotsu（斗掻きを箱の縁に当てる）・sara（米を袋へあける）・don（俵を爪に下ろす）・gyu（縄を締める）
import { BROW, DOWN, ahead, aside, at, beat, blend, clamp, doorway, gaze, leanFor, lengthOf, mix, mod, off, pivot, seen, SEIZA, since, smooth, span, speak, staged, stay, stepped, stroll, toward, track, up } from './people_shiro_shigoto_kata.js';

const PI = Math.PI,
  V_IN = 1.15, // 手ぶらで歩く速さ
  V_OUT = 1.0, // 俵を背負って歩く速さ
  V_TAWARA = 0.85, // 俵を肩にかついで歩く速さ
  V_BACK = 1.25;
/** 俵（四斗俵）と、背負子の寸法（m）。形は people_shiro_shigoto_katachi.js。 */
export const TAWARA = { r: 0.225, half: 0.38 };
export const SHOIKO = { tsume: 0.14, wide: 0.36, tall: 0.92, back: 0.2, worn: [0.8, -0.125, 1.3, -0.115], rise: 0.52 }; // 爪の高さ・幅・丈・爪の上の俵のまん中までの出・背に負ったときの、背の 2 点 [下の高さ, 前後, 上の高さ, 前後]・負ったときの、足もとの高さ
export const MASU = { w: 0.35, h: 0.22, grip: 0.12 };
export const BO = 0.5; // 斗掻きの長さ

const PLANS = new Map();
/** 建物の中の物の所と、時刻の割り振り。 */
export function planOf(g) {
  let p = PLANS.get(g.id);
  if (p) return p;
  const S = g.slot,
    [, b] = g.half,
    fl = g.floor,
    top = fl + 0.36, // 机の上
    Q = g.queue,
    aQ = Q.map((q, n) => (n ? toward(q, Q[n - 1]) : PI)), // 列の人の向き（先頭は帳場を向く）
    tQ2 = lengthOf(g.come) / V_IN,
    tQ0 = tQ2 + 2 * S,
    tM = tQ0 + 37.5,
    tE = tM + 29,
    tL = tE + 38,
    U = [3.25, 0.78], // 土間で米を受ける人の立つ所
    spots = g.spots.map(([x, z, deg], j) => {
      const a = (deg * PI) / 180,
        E = [x, z];
      return { E, a, man: off(E, a, 0.5), back: off(E, a, 0.15), load: off(E, a, -0.66), bale: off(E, a, -SHOIKO.back), via: g.via[j] };
    }),
    out = spots.map((s) => [s.back, s.via, ...g.go]),
    tOut = out.map((w) => lengthOf(w) / V_OUT),
    carry = g.hakobu.map((w, j) => [...w.slice(0, -1), spots[j].load]),
    tCarry = carry.map((w) => lengthOf(w) / V_TAWARA),
    tBack = carry.map((w) => lengthOf(w) / V_BACK);
  p = {
    S, cycle: S * g.uketori, b, fl, top, Q, aQ, tQ2, tQ0, tM, tE, tL, U, spots, out, tOut, carry, tCarry, tBack,
    hand: [Q[0][0], fl + 0.42, b - 0.04], // 札を渡す所（板の間の端の上）
    cho: [-1.42, top + 0.014, 1.42], // 帳面のまん中
    suzuri: [-1.04, top + 0.085, b - 0.84], // 硯の墨（建物の硯箱）
    yama: [-2.06, top + 0.012, 1.5], // 受けた札を重ねる所
    hako: { x: [1.47, 2.79], z: [b - 1.0 - 0.45, b - 1.0 + 0.45], rim: 0.64, kome: 0.6 }, // 米の箱（建物の形）
    rest: [2.02, 0.6, 1.02], // 枡を据える所（箱の米の上）
    kuchi: [2.9, 0.84, 0.74], // 受ける袋の口
    toMasu: [Q[0], [-1.3, 3.85], [2.3, 3.8], [3.22, 2.6], U],
  };
  PLANS.set(g.id, p);
  return p;
}
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });
const reach = (side, k, to, w, from = DOWN[side]) => ({ p: up(from, k), to, k: clamp(w) });
const LAP = { [-1]: [-0.11, 0.262, 0.2], 1: [0.11, 0.262, 0.2] }; // 正座した膝の上の手

// ================================================================ 蔵役人
/** 札を受けて読み上げる人（板の間の端に正座）。y は、受け取る人が前に着いてからの秒。 */
function fuda(path, t) {
  const g = path.game,
    k = path.k,
    P = planOf(g),
    y = mod(t - P.tQ0, P.S),
    [sx, sz] = g.seats[1],
    m = at(g, sx, sz, 0),
    here = (p) => [p[0] - sx, p[1] - P.fl, p[2] - sz];
  Object.assign(m, { stance: 'seiza', depth: 1, hold: 1, free: 0 });
  const A = hands(k);
  A[-1] = { p: up(LAP[-1], k) };
  A[1] = { p: up(LAP[1], k) };
  // 受ける（4.3〜5.6）: 身を乗り出して、両手で受ける
  const give = here(P.hand),
    take = span(y, 3.6, 5.9, 0.9),
    read = [-0.04 * k, 0.5 * k, 0.3 * k], // 胸の前で読む
    lap = up(LAP[-1], k),
    yama = here(P.yama);
  let stoop = 0.05,
    nod = 0.15,
    look = 0;
  const R = track([[3.4, lap], [4.9, [give[0] - 0.03, give[1], give[2] - 0.07]], [5.4, [give[0] - 0.03, give[1], give[2] - 0.07]], [6.6, read], [10.6, read], [11.8, lap], [24.6, lap], [25.4, [0.02, 0.34 * k, 0.24 * k]], [26, lap]], y);
  A[-1] = { to: R };
  stoop += take * leanFor([give[0] - 0.03, give[1], give[2] - 0.07], k, -1, { pose: SEIZA, lo: 0.1, hi: 0.7 });
  // 左の手: 受けるときに添える → 道を指す（21.5〜24.5）→ 札を受け取って、机の端に重ねる（25〜28）
  const point = span(y, 21.4, 24.4, 0.7),
    pile = span(y, 25.2, 28.4, 0.8),
    L = track([[3.6, up(LAP[1], k)], [4.9, [give[0] + 0.09, give[1] - 0.01, give[2] - 0.09]], [5.5, [give[0] + 0.09, give[1] - 0.01, give[2] - 0.09]], [6.6, up(LAP[1], k)], [21.2, up(LAP[1], k)], [22.3, [0.5 * k, 0.56 * k, 0.3 * k]], [23.9, [0.5 * k, 0.56 * k, 0.3 * k]], [25, [0.06, 0.34 * k, 0.24 * k]], [25.5, [0.06, 0.34 * k, 0.24 * k]], [26.9, [yama[0], yama[1] + 0.03, yama[2]]], [27.6, [yama[0], yama[1] + 0.03, yama[2]]], [28.8, up(LAP[1], k)]], y);
  A[1] = { to: L };
  stoop += 0.12 * pile;
  // 首: 札を読む → 帳付けへ読み上げる → 受け取る人を見る → 道を指す → 次の人を呼ぶ
  nod += 0.45 * span(y, 6.2, 8.4, 0.5) + speak(y, 8.4, 10.6) + speak(y, 21.6, 24) + 0.25 * beat(y, 1.3, 0.5) + 0.3 * beat(y, 25.4, 0.6);
  look += 1.0 * span(y, 8.3, 10.7, 0.6) + 0.55 * span(y, 14, 17, 0.9) + 0.75 * span(y, 22.2, 23.8, 0.6) + 0.9 * pile;
  const call = span(y, P.S - 5, P.S - 2.4, 0.6); // 次の人を、手で招く
  if (call > 0) {
    A[-1] = { p: up(LAP[-1], k), to: [-0.14 * k, (0.6 + 0.05 * Math.sin(9 * y)) * k, (0.36 + 0.05 * Math.cos(9 * y)) * k], k: call };
    nod += 0.2 * beat(y, P.S - 3.6, 0.5);
    look -= 0.35 * call;
  }
  Object.assign(m, { arms: A, stoop, nod, look: clamp(look, -1, 1) });
  // 札: 右の手（5〜25）→ 左の手（25〜27.2）→ 机の端
  m.fuda = y >= 5.05 && y < 25.2 ? { side: -1 } : y >= 25.2 && y < 27.2 ? { side: 1 } : null;
  return m;
}
/** 帳面に付ける人（机に向かって正座）。 */
function cho(path, t) {
  const g = path.game,
    k = path.k,
    P = planOf(g),
    y = mod(t - P.tQ0, P.S),
    [sx, sz] = g.seats[0],
    m = at(g, sx, sz, 0),
    here = (p) => [p[0] - sx, p[1] - P.fl, p[2] - sz];
  Object.assign(m, { stance: 'seiza', depth: 1, hold: 1, free: 0 });
  // 筆の穂先の行き先（組の局所）。升取りの呼ぶ数に印を付ける（5.8〜7.2）→ 硯（10.4〜12.6）→ 名と高を書く（12.8〜19.6）
  const C = P.cho,
    col = -0.105 + 0.026 * (Math.floor((t - P.tQ0) / P.S) % 8), // 1 人に 1 行。右から左へ
    wait = [C[0] - 0.13, C[1] + 0.07, C[2] - 0.08], // 筆を立てて待つ
    ink = (s) => [P.suzuri[0] + 0.012 * Math.cos(6 * s), P.suzuri[1] + 0.006, P.suzuri[2] + 0.012 * Math.sin(6 * s)],
    write = (s) => {
      // 上（向こう）から下（手前）へ、7 字。1 字ごとに、筆を上げて運ぶ
      const n = Math.min(6.999, s),
        c = n - Math.floor(n),
        down = smooth(c / 0.14) * (1 - smooth((c - 0.72) / 0.2));
      return [C[0] + col + 0.008 * Math.sin(13 * c + n) * down, C[1] + 0.012 * (1 - down), C[2] + 0.095 - 0.027 * (Math.floor(n) + 0.25 + 0.5 * c)];
    },
    tick = [C[0] + col + 0.026, C[1], C[2] - 0.1];
  let tip, down = 0;
  if (y < 5.6) tip = wait;
  else if (y < 7.4) {
    const w = span(y, 5.7, 7.3, 0.45);
    tip = blend(wait, [tick[0], tick[1] + 0.004 * (1 - w), tick[2] + 0.012 * smooth((y - 6.2) / 0.5)], w);
    down = w;
  } else if (y < 10.3) tip = wait;
  else if (y < 12.8) {
    const w = span(y, 10.4, 12.7, 0.6);
    tip = blend(wait, ink(y), w);
    down = 0.6 * w;
  } else if (y < 19.9) {
    const w = span(y, 12.8, 19.8, 0.5);
    tip = blend(wait, write((y - 13.1) * 1.08), w);
    down = w;
  } else tip = wait;
  const T = here(tip),
    FUDE = [0.1, -0.93, 0.26], // 筆の、軸の向き（握り → 穂先）
    grip = [T[0] - FUDE[0] * 0.13, T[1] - FUDE[1] * 0.13, T[2] - FUDE[2] * 0.13],
    press = here([C[0] + 0.17, C[1] + 0.012, C[2] - 0.07]); // 左の手で、帳面を押さえる
  m.arms = { [-1]: { to: grip }, 1: { to: press } };
  m.stoop = Math.max(leanFor(grip, k, -1, { pose: SEIZA, lo: 0.06, hi: 0.6 }), leanFor(press, k, 1, { pose: SEIZA, lo: 0.06, hi: 0.6 }));
  // 首: 升取りの声（左の土間）→ 印 → 札を読み上げる声（右）→ 硯と帳面 → 受け取る人を見て、うなずく
  m.nod = 0.2 + 0.4 * down + 0.3 * beat(y, 5.2, 0.45) + 0.3 * beat(y, 9.6, 0.45) + 0.32 * beat(y, 20.6, 0.5);
  m.look = clamp(0.95 * span(y, 3.4, 5.8, 0.6) - 0.95 * span(y, 7.7, 10.2, 0.6) - 0.7 * span(y, 19.9, 21.6, 0.6) + 0.3 * span(y, 30, 36, 1.5) - 0.3 * span(y, 38, 44, 1.5), -1, 1);
  m.fude = { tip: T, d: FUDE };
  m.kaku_ = down;
  return m;
}

// ================================================================ 升取り
/** 枡の姿（組の局所）。x は、受ける人が土間に着いてからの秒。返すのは { p: 底のまん中, pitch: 口を前（+z）へ倒す角, roll: 口を左（+x）へ倒す角, fill: 米の量, heap: 盛り }。 */
export function masuAt(P, x) {
  const R = P.rest,
    K = P.kuchi,
    over = [K[0] - 0.2, K[1] + 0.16, K[2]], // 袋の口の上（あける前）
    keys = [
      // [時刻, 左, 高さ, 前, pitch, roll]
      [1.6, [...R, 0, 0]],
      [2.5, [2.2, 0.82, 1.06, 0, 0]],
      [3.2, [2.22, 0.76, 1.2, 1.15, 0]],
      [3.9, [2.22, 0.55, 1.36, 1.2, 0]], // 米に差す
      [4.8, [2.2, 0.6, 1.14, 0.3, 0]],
      [5.5, [...R, 0, 0]], // 米の上に据える
      [9.9, [...R, 0, 0]],
      [10.9, [2.4, 0.95, 0.92, 0, 0]],
      [12, [...over, 0, 0]],
      [13.1, [K[0] - 0.13, K[1] + 0.2, K[2], 0, 1.95]], // あける
      [14.7, [K[0] - 0.13, K[1] + 0.22, K[2], 0, 2.05]],
      [15.5, [...over, 0, 0.2]],
      [16.8, [...R, 0, 0]],
    ],
    q = track(keys, clamp(x, 1.6, 16.8));
  const fill = x < 3.9 ? 0 : x < 12.6 ? smooth((x - 3.9) / 0.5) : 1 - smooth((x - 12.6) / 1.5),
    heap = x < 4.4 ? 0 : x < 6.6 ? smooth((x - 4.4) / 0.5) : x < 8.9 ? 1 - 0.55 * smooth((x - 6.7) / 0.8) - 0.45 * smooth((x - 8.05) / 0.8) : 0;
  return { p: q.slice(0, 3), pitch: q[3], roll: q[4], fill: clamp(fill), heap: clamp(heap) };
}
/** 枡の、上の向きと、左の側板の向き（組の局所）。 */
export function masuAxes({ pitch, roll }) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // 上（0,1,0）を、x 軸のまわりに pitch（+z へ倒す）、それから z 軸のまわりに roll（+x へ倒す）
  return { up: [sr * cp, cr * cp, sp], side: [cr, -sr, 0] };
}
/** 斗掻きの姿（組の局所）。返すのは { p: 握る端, d: 先の向き, stroke: 掻いている割合 }。 */
export function boAt(P, x) {
  const R = P.rest,
    y = R[1] + MASU.h + 0.012,
    // 枡の口の上を、手前（北）から向こう（南）へ 2 度掻く。棒は、口の幅に渡す（握りは西の端）
    z0 = R[2] - 0.2,
    z1 = R[2] + 0.21,
    pass = (u) => (u < 0 ? 0 : u < 0.9 ? smooth(u / 0.9) : u < 1.4 ? 1 - smooth((u - 0.9) / 0.5) : 0),
    lift = (u) => (u > 0.9 && u < 1.4 ? 0.06 * Math.sin((PI * (u - 0.9)) / 0.5) : 0),
    u1 = x - 6.6,
    u2 = x - 8.0,
    w = Math.max(pass(u1), pass(u2)),
    on = span(x, 6.3, 9.5, 0.4),
    kotsu = beat(x, 9.9, 0.22); // 箱の縁に当てて、米を落とす
  return { p: [R[0] - 0.24, y + lift(u1) + lift(u2) + 0.12 * (1 - on) - 0.04 * kotsu, mix(z0, z1, w)], d: [1, 0, 0], on, stroke: (u1 > 0 && u1 < 0.9) || (u2 > 0 && u2 < 0.9) ? 1 : 0 };
}
/** 時刻 x の前後 0.3 秒で均した値（枡や棒が速く動く間も、腰は、ゆっくり傾ける）。 */
const narasu = (f, x) => [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].reduce((s, d) => s + f(x + d) / 7, 0);
/** 一斗枡ですくって、袋へあける人。 */
function masu(path, t) {
  const g = path.game,
    k = path.k,
    P = planOf(g),
    x = mod(t - P.tM, P.S),
    [sx, sz] = g.masu[0],
    m = at(g, sx, sz, 0),
    here = (p) => [p[0] - sx, p[1], p[2] - sz],
    q = masuAt(P, x),
    busy = span(x, 1.2, 17.2, 0.6),
    grips = (x_) => {
      const at_ = masuAt(P, x_),
        { up: U, side: S } = masuAxes(at_);
      return [-1, 1].map((s) => here([0, 1, 2].map((n) => at_.p[n] + U[n] * MASU.grip + s * S[n] * (MASU.w / 2 + 0.02))));
    },
    [R, L] = grips(x);
  const A = { [-1]: reach(-1, k, R, busy), 1: reach(1, k, L, busy) };
  // 体: 箱へかがむ・左（袋）へひねる
  m.stoop = busy * narasu((x_) => Math.max(...grips(x_).map((p, n) => leanFor(p, k, n ? 1 : -1, { hi: 0.6 }))), x) + 0.03;
  m.twist = 0.5 * span(x, 10.6, 15.6, 0.9);
  m.dip = 0.07 * span(x, 3.0, 5.2, 0.7);
  m.nod = 0.3 * busy + 0.3 * beat(x, 21, 0.5);
  m.look = 0.75 * span(x, 11.2, 15.4, 0.8) + 0.8 * span(x, 17.6, 21.6, 0.8);
  // 手を休める間: 前掛けで手をぬぐう → 腰を伸ばす → 相棒と話す → 次の人を見る
  if (x > 17.2) {
    const wipe = span(x, 22.4, 26.8, 0.6),
      rub = 0.03 * Math.sin(7 * x),
      hips = span(x, 28.4, 33, 0.8),
      talk = span(x, 34.2, 41, 0.8);
    for (const s of [-1, 1]) {
      if (wipe > 0) A[s] = { p: up(DOWN[s], k), to: [s * 0.1 * k, (0.78 + s * rub) * k, 0.17 * k], k: wipe };
      if (hips > 0) A[s] = { p: up(DOWN[s], k), to: [s * 0.2 * k, 0.95 * k, -0.06 * k], k: hips };
    }
    m.stoop += 0.1 * wipe - 0.12 * hips;
    m.nod += 0.2 * wipe - 0.25 * hips + speak(x, 37.6, 40.6);
    m.look += -0.8 * talk - 0.5 * span(x, 42, 45.6, 0.8);
    if (talk > 0) A[1] = { p: up(DOWN[1], k), to: [0.2 * k, (0.92 + 0.04 * Math.sin(5 * x)) * k, 0.3 * k], k: span(x, 37.4, 40.4, 0.6) };
  }
  m.look = clamp(m.look, -1, 1);
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.masu = q;
  // 袋へ落ちる米（あけている間）
  m.nagare = x > 12.75 && x < 14.6 ? { k: span(x, 12.75, 14.6, 0.3), to: P.kuchi } : null;
  m.zaku = since(x, [3.7], 1);
  m.sara = since(x, [12.8], 1.8);
  return m;
}
/** 斗掻きで掻いて、数を呼ぶ人。 */
function kaki(path, t) {
  const g = path.game,
    k = path.k,
    P = planOf(g),
    x = mod(t - P.tM, P.S),
    [sx, sz] = g.masu[1],
    a = 0.62, // 枡のほうへ、少し左を向いて立つ
    m = at(g, sx, sz, a),
    { here } = seen(g, m),
    bo = boAt(P, x),
    A = hands(k);
  // 棒: 掻かない間は、右の手に提げる（先を下へ）
  const idle = { p: [-0.27 * k, 0.74 * k, 0.12 * k], d: [0.05, -0.99, 0.12] },
    work = { p: here(bo.p), d: [Math.cos(a), 0, Math.sin(a)] },
    w = bo.on,
    d = blend(idle.d, work.d, w),
    l = Math.hypot(...d),
    p = blend(idle.p, work.p, w),
    lean = (x_) => {
      const b = boAt(P, x_);
      return b.on * Math.max(leanFor(blend(idle.p, here(b.p), b.on), k, -1, { hi: 0.6 }), 0.2);
    };
  m.bo = { p, d: d.map((v) => v / l) };
  A[-1] = { to: p };
  // 左の手: 掻く間は、枡の縁を押さえる → 数を呼ぶとき、口に添える
  const edge = here([P.rest[0] - MASU.w / 2 - 0.01, P.rest[1] + MASU.h - 0.02, P.rest[2] - 0.12]),
    call = span(x, 12.4, 16, 0.6);
  A[1] = reach(1, k, edge, span(x, 5.6, 9.6, 0.6));
  if (call > 0) A[1] = { p: up(DOWN[1], k), to: [0.1 * k, 1.44 * k, 0.15 * k], k: call };
  m.stoop = 0.04 + narasu(lean, x) - 0.06 * call;
  m.nod = 0.35 * w - 0.25 * call + speak(x, 12.9, 15.6, 3.1);
  m.look = 0.5 * span(x, 1.5, 6, 0.8) - 1.0 * call;
  m.twist = -0.45 * call; // 帳場のほうへ、身をひねって呼ぶ
  // 手を休める間
  if (x > 17) {
    const wipe = span(x, 22, 27, 0.6),
      talk = span(x, 34.2, 41, 0.8);
    if (wipe > 0) A[1] = { p: up(DOWN[1], k), to: up([-BROW[0] + 0.05 * Math.sin(4.3 * x), BROW[1], BROW[2]], k), k: wipe };
    m.nod += 0.15 * wipe + speak(x, 34.4, 37.4) + 0.25 * beat(x, 39.2, 0.5);
    m.look += 0.55 * talk + 0.9 * span(x, 17.6, 21.4, 0.8) + 0.6 * span(x, 42, 45.6, 0.8);
    if (talk > 0) A[1] = { p: up(DOWN[1], k), to: [0.22 * k, (0.95 + 0.04 * Math.sin(5.4 * x)) * k, 0.28 * k], k: span(x, 34.4, 37.2, 0.6) };
  }
  m.look = clamp(m.look, -1, 1);
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.kaku = bo.stroke ? mod(x - 6.6, 1.4) : null;
  m.kotsu = since(x, [9.9], 0.6);
  return m;
}

// ================================================================ 受け取る人
/** 背負子を背から下ろして立てる（0 → 1）・背に負う（1 → 0）間の、立てた所からの離れ（1 = 立ててある）。 */
const shed = (w) => smooth((w - 1.4) / 3.2);
/**
 * 俵を載せる所の時計 w（受け取る人が着いてからの秒）の、背負子と荷。
 * 返すのは { stand: 立ててある割合（0 = 背の上）, load: 俵が載っている, nawa: 掛けた縄の数, fukuro: 袋が載っている }。
 */
export function loadAt(w) {
  return { stand: w < 30.6 ? shed(w) : 1 - smooth((w - 30.6) / 1.1), load: w >= 14 ? 1 : 0, nawa: w < 18.2 ? 0 : w < 21.4 ? 1 : 2, fukuro: w >= 26.6 ? 1 : 0 };
}
function uke(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban ?? 0,
    P = planOf(g),
    j = n % 2,
    sp = P.spots[j],
    v = mod(t - n * P.S, P.cycle),
    Q = P.Q,
    aQ = P.aQ,
    aU = -PI / 2, // 土間では、升取り（西）を向く
    aE = sp.a + PI, // 背負子を向く
    S = P.S,
    doorA = toward(g.come[0], g.come[1]);
  const stages = [
    [0, stroll(g, g.come, doorA, aQ[2], P.tQ2)],
    [P.tQ2, stay(g, Q[2], aQ[2])],
    [P.tQ0 - S - 3.2, stroll(g, [Q[2], Q[1]], aQ[2], aQ[1], 3.6)],
    [P.tQ0 - S + 0.4, stay(g, Q[1], aQ[1])],
    [P.tQ0 - 4, stroll(g, [Q[1], Q[0]], aQ[1], aQ[0], 3.6)],
    [P.tQ0 - 0.4, stay(g, Q[0], aQ[0])],
    [P.tQ0 + 28, stroll(g, P.toMasu, aQ[0], aU, 9.5)],
    [P.tM, stay(g, P.U, aU)],
    [P.tM + 22, stroll(g, [P.U, [4.15, 1.2], j ? [5.7, 2.25] : [5.05, 0.25], sp.man], aU, aE, 7)],
    [P.tE, stay(g, sp.man, aE)],
    [P.tE + 27, pivot(g, sp.man, aE, sp.a, 1.6)],
    [P.tE + 28.6, (s) => stepped(g, k, [[0.1, 0.62, [(sp.back[0] - sp.man[0]) / 2, (sp.back[1] - sp.man[1]) / 2]], [0.8, 0.62, [(sp.back[0] - sp.man[0]) / 2, (sp.back[1] - sp.man[1]) / 2]]], s, sp.man, sp.a)],
    [P.tL, stroll(g, P.out[j], sp.a, toward(g.go.at(-2), g.go.at(-1)), P.tOut[j])],
    [P.tL + P.tOut[j], () => Object.assign(at(g, ...g.go.at(-1), 0), { hidden: true })],
  ];
  const m = doorway(g, staged(stages, v), [g.come[0], g.go.at(-1)]),
    { P: me, a, here } = seen(g, m),
    A = hands(k);
  m.free = 0;
  let stoop = 0,
    nod = 0,
    look = 0;
  // ---- 持ち物: 空の袋（畳んで左の手）→ 土間で口を開く → 口を縛って右の手に提げる → 地面に置く → 俵の上 ----
  const x = v - P.tM, // 土間に着いてからの秒
    w = v - P.tE, // 俵を載せる所に着いてからの秒
    y = v - P.tQ0, // 帳場の前に着いてからの秒
    L = loadAt(w);
  let fukuro = { mode: 'tatami', side: 1 };
  A[1] = { p: up([0.255, 0.69, 0.09], k) };
  if (v < 1.2) m.hidden = true; // 戸口の中
  // ---- 列で待つ ----
  if (v >= P.tQ2 && y < 0) {
    const q = v - P.tQ2;
    look = 0.5 * Math.sin(0.37 * q + n) * span(q, 2, P.tQ0 - P.tQ2 - 6, 2);
    nod = 0.1 + speak(q, 9 + 3 * (n % 3), 13 + 3 * (n % 3)) + 0.2 * beat(q, 30 + 2 * (n % 2), 0.6);
    // 前の人が進むのを見て、進む
    look *= 1 - span(q, S - 6, S + 1, 1.5);
  }
  // ---- 帳場の前: 礼 → 懐から札を出して、両手で差し出す → 待つ → 礼 ----
  if (y >= -0.4 && y < 28) {
    const give = here(P.hand),
      chest = [-0.03 * k, 1.12 * k, 0.14 * k],
      R = track([[1.7, up(DOWN[-1], k)], [2.5, chest], [2.9, chest], [4.3, [give[0], give[1], give[2] + 0.07]], [5.3, [give[0], give[1], give[2] + 0.07]], [6.6, up(DOWN[-1], k)]], y),
      offer = span(y, 3.3, 5.6, 0.7);
    A[-1] = { p: up(DOWN[-1], k), to: R, k: span(y, 1.7, 6.6, 0.4) };
    m.bow = 0.5 * beat(y, 0.9, 0.9) + 0.6 * beat(y, 25.2, 1.1);
    stoop = 0.08 * span(y, 0, 27, 1) + offer * Math.max(0.12, leanFor(R, k, -1, { hi: 0.5 }));
    nod = 0.12 + 0.25 * offer;
    // 帳付けの筆を見る → 指された土間を見る
    look = -0.45 * span(y, 12, 19, 1.2) + 0.7 * span(y, 22.3, 25, 0.7);
    m.fuda = y >= 2.75 && y < 5.05 ? { side: -1 } : null;
  }
  // ---- 土間: 袋の口を両手で開いて、枡の米を受ける → 口をねじって縛る → 礼 ----
  if (x >= -1 && x < 23) {
    const K = here(P.kuchi),
      open = span(x, 0.6, 17.2, 0.9),
      sag = 0.05 * smooth((x - 13) / 1.5), // 米の重さで、口が下がる
      mouth = [K[0], K[1] - sag, K[2]],
      twist = span(x, 16.6, 20.2, 0.5),
      turn = 0.05 * Math.sin(5.5 * x) * twist;
    A[1] = reach(1, k, [mouth[0] + 0.125 * (1 - twist) + turn, mouth[1], mouth[2] - 0.02], smooth((x - 0.3) / 0.9) * (1 - smooth((x - 19.6) / 0.8)), [0.255, 0.69, 0.09]);
    A[-1] = reach(-1, k, [mouth[0] - 0.125 * (1 - twist) - turn, mouth[1] + 0.02 * twist, mouth[2] - 0.02], span(x, 0.9, 20.4, 0.8));
    fukuro = x < 0.6 ? fukuro : { mode: 'kuchi', p: mouth, open: 1 - twist, fill: smooth((x - 12.9) / 1.6), tied: x > 19.6 ? 1 : 0 };
    stoop = 0.1 * open + 0.06 * sag * 20 * 0.05;
    nod = 0.3 * open;
    look = 0.5 * span(x, 2, 11, 1);
    m.bow = 0.5 * beat(x, 21.2, 0.9);
    if (x >= 20.4) fukuro = { mode: 'sage', side: -1 };
  }
  if (x >= 20.4) {
    // 縛った袋を、右の手に提げる（重いので、少し傾く）
    if (w < 0.4) A[1] = { p: up(DOWN[1], k) };
    A[-1] = { p: up([-0.27, 0.69, 0.06], k) };
    fukuro = { mode: 'sage', side: -1 };
    if (w < 0) m.roll = -0.03;
  }
  // ---- 俵を載せる所 ----
  if (w >= 0) {
    const E = sp.E,
      R = aside(sp.a), // 背負子の、右の柱へ向く向き（負うとき、人の左）
      F = ahead(sp.a),
      post = (s, h) => [E[0] + s * R[0] * SHOIKO.wide / 2, h, E[1] + s * R[1] * SHOIKO.wide / 2],
      bale = [sp.bale[0], SHOIKO.tsume + TAWARA.half, sp.bale[1]],
      ji = off(sp.man, aE, 0.12, -0.5); // 袋を置く所（人の右）
    // 0〜1.3 袋を下ろす
    const set = span(w, 0.2, 1.6, 0.5);
    if (w < 24.4) {
      fukuro = w < 1.0 ? { mode: 'sage', side: -1 } : { mode: 'ji', p: [ji[0], 0, ji[1]] };
      if (set > 0) A[-1] = reach(-1, k, here([ji[0], 0.36, ji[1]]), set, [-0.27, 0.69, 0.06]);
      stoop += 0.45 * set;
      m.dip = 0.12 * set;
    }
    // 1.4〜4.6 背負子を、肩から外して前に立てる。左の手で柱を持って回す
    const offK = L.stand,
      swing = span(w, 1.2, 4.9, 0.6);
    if (w >= 1 && w < 6) {
      const strap = (s) => up([s * 0.17, 1.3, 0.05], k),
        top = (s) => here(post(-s, SHOIKO.tall - 0.05)); // 向き合うので、人の左は、背負子の右
      // 袋を置いた手を上げて、肩の紐に掛け、背負子の柱へ移す（左の手が先）
      A[1] = { p: blend(up(DOWN[1], k), strap(1), smooth((w - 1.0) / 0.9)), to: top(1), k: smooth((w - 2.2) / 1.6) };
      A[-1] = w < 1.9 ? reach(-1, k, here([ji[0], 0.36, ji[1]]), set, [-0.27, 0.69, 0.06]) : { p: blend(up([-0.27, 0.69, 0.06], k), strap(-1), smooth((w - 1.9) / 0.9)), to: top(-1), k: smooth((w - 3.0) / 1.6) };
      stoop += 0.1 * swing;
    }
    // 6〜14 俵を載せてもらう。背負子の上を両手で押さえて、足を踏ん張る
    if (w >= 6 && w < 14.6) {
      for (const s of [-1, 1]) A[s] = { to: here(post(-s, SHOIKO.tall - 0.05)) };
      const kamae = smooth((w - 6) / 0.8);
      stoop += 0.14 * kamae + 0.06 * beat(w, 11.2, 1.2);
      nod = 0.3 * kamae + 0.25 * beat(w, 13.2, 0.5);
      m.dip = 0.05 * span(w, 8, 13, 1);
    }
    // 14〜24 縄: 上の横木から縄を取って、俵の向こうへ投げる → 柱の下へ回して締める → 結ぶ
    if (w >= 14.6 && w < 24.4) {
      const coil = here(post(-1, SHOIKO.tall + 0.02)),
        over = here([bale[0], bale[1] + TAWARA.half + 0.12, bale[2]]),
        low = (s, c) => here(post(-s, 0.34 + 0.06 * Math.sin(c))),
        knot = here(post(-1, 0.62)),
        Rr = track([[14.6, here(post(1, SHOIKO.tall - 0.05))], [15.3, coil], [16.4, over], [17.2, over], [18.2, low(1, 0)], [19.4, low(1, 2.4)], [20.6, low(1, 4.6)], [21.4, low(1, 6)], [22.4, knot], [23.6, knot], [24.4, up(DOWN[-1], k)]], w),
        Ll = track([[14.6, here(post(-1, SHOIKO.tall - 0.05))], [18, here(post(-1, SHOIKO.tall - 0.05))], [19, low(-1, 1)], [21.4, low(-1, 5)], [22.4, [knot[0] + 0.07, knot[1] - 0.02, knot[2]]], [23.6, [knot[0] + 0.07 + 0.02 * Math.sin(6 * w), knot[1] - 0.02, knot[2]]], [24.4, up(DOWN[1], k)]], w);
      A[-1] = { to: Rr };
      A[1] = { to: Ll };
      const down = span(w, 17.8, 21.8, 0.7);
      const okiru = 1 - smooth((w - 23.5) / 0.9); // 結び終えて、身を起こす
      stoop += 0.13 * okiru + 0.4 * down - 0.14 * beat(w, 21.2, 0.5); // 締めるときに、身を引く
      m.dip = 0.14 * down;
      nod = 0.3 * okiru + 0.2 * down;
    }
    // 24.4〜27 袋を拾って、俵の上に載せる
    if (w >= 24.4 && w < 27) {
      const pick = here([ji[0], 0.36, ji[1]]),
        top = here([bale[0], bale[1] + TAWARA.half + 0.2, bale[2]]),
        Rr = track([[24.4, up(DOWN[-1], k)], [25.1, pick], [25.5, pick], [26.4, top], [26.7, top], [27, up(DOWN[-1], k)]], w),
        low = span(w, 24.5, 25.9, 0.5);
      A[-1] = { to: Rr };
      A[1] = { p: up(DOWN[1], k), to: here([bale[0] - 0.1 * R[0], bale[1] + TAWARA.half + 0.16, bale[2] - 0.1 * R[1]]), k: span(w, 25.8, 26.9, 0.4) };
      stoop += 0.5 * low;
      m.dip = 0.14 * low;
      look = -0.5 * low;
      fukuro = w < 25.3 ? { mode: 'ji', p: [ji[0], 0, ji[1]] } : w < 26.6 ? { mode: 'sage', side: -1 } : null;
    }
    if (w >= 26.6) fukuro = null;
    // 27〜31.6 向き直って、背を背負子に当て、しゃがんで肩を入れる。31.6〜35 立つ
    if (w >= 28.4) {
      const low = w < 35 ? smooth((w - 29.6) / 1.3) * (1 - smooth((w - 31.9) / 2.6)) : 0,
        strap = (s) => up([s * 0.16, 1.27, 0.07], k);
      if (low > 0.01) Object.assign(m, { feet: undefined, footing: undefined, stance: 'crouch', depth: 0.82 * clamp(low) });
      for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: undefined, k: 0 };
      for (const s of [-1, 1]) A[s] = { p: blend(up(DOWN[s], k), strap(s), smooth((w - 29.8) / 1.2)) };
      stoop += 0.2 * smooth((w - 31.4) / 1.4) + 0.14 * span(w, 31.6, 34.6, 0.9); // 重さで前かがみ。立ち上がるときは、もっと
      nod = 0.2 + 0.2 * span(w, 31.4, 34.6, 0.8);
      // 35〜38 荷をゆすって納め、後ろの人へ、肩越しに礼
      if (w >= 34.6 && w < 38) {
        m.dip = 0.05 * (beat(w, 35.4, 0.3) + beat(w, 36.1, 0.3));
        look = 0.9 * span(w, 36.2, 37.8, 0.5);
        nod += 0.3 * beat(w, 37.1, 0.4);
      }
    }
  }
  Object.assign(m, { arms: A, stoop: stoop + (m.stoop ?? 0), nod: nod + (m.nod ?? 0), look: clamp(look, -1, 1) });
  if (w >= 38) Object.assign(m, { pace: 0.86 }); // 俵を負って歩く: 歩幅は小さい
  // 背負子: いつも背に負っている。俵を載せる所でだけ、下ろして立てる
  m.shoiko = { stand: w >= 0 && w < 40 ? L.stand : 0, at: [sp.E[0], sp.E[1], sp.a], load: w >= 14 ? 1 : 0, nawa: w >= 0 ? L.nawa : 0, fukuro: w >= 26.6 ? 1 : 0 };
  if (m.hidden) m.shoiko = null;
  m.fukuro = m.hidden ? null : fukuro;
  m.gyu = w > 0 ? since(w, [21.2], 0.8) : null;
  return m;
}

// ================================================================ 俵かつぎ
/** 俵かつぎの時計 c（俵を載せる所に着いてからの秒）と、俵の、肩から爪への移り（0 = 肩の上・1 = 爪の上に立っている）。 */
export const lowerAt = (c) => smooth((c - 1.6) / 5.2);
function katsugi(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban ?? 0,
    P = planOf(g),
    j = n % 2,
    sp = P.spots[j],
    T = 4 * P.S,
    lead = P.tCarry[j] + 4, // 戸口の中で、俵を肩に載せる間
    c = mod(t - n * P.S - P.tE - 6 + lead, T) - lead,
    way = P.carry[j],
    aL = sp.a, // 背負子を向く
    home = [...way].reverse(),
    stages = [
      [-lead, () => Object.assign(at(g, ...way[0], 0), { hidden: true })],
      [-P.tCarry[j], stroll(g, way, toward(way[0], way[1]), aL, P.tCarry[j])],
      [0, stay(g, sp.load, aL)],
      [40, stroll(g, home, aL, toward(home.at(-2), home.at(-1)), P.tBack[j])],
      [40 + P.tBack[j], () => Object.assign(at(g, ...way[0], 0), { hidden: true })],
    ],
    m = doorway(g, staged(stages, c), [way[0]]),
    { here } = seen(g, m),
    A = hands(k);
  m.free = 0;
  const E = sp.E,
    R = aside(sp.a),
    bale = [sp.bale[0], SHOIKO.tsume + TAWARA.half, sp.bale[1]],
    side = (s, h) => here([bale[0] - s * R[0] * (TAWARA.r + 0.015), h, bale[2] - s * R[1] * (TAWARA.r + 0.015)]), // 俵の脇（人の s の側）
    low = lowerAt(c);
  let stoop = 0,
    nod = 0.1,
    look = 0;
  if (c < 8) {
    // かついで来る: 右の手で、俵の前の端を押さえる。下ろすときは、膝を折り、俵を前へ倒して、爪の上に立てる
    const carry = c < 1.6 ? 1 : 1 - low;
    A[-1] = { p: up([-0.2, 1.5, 0.27], k), to: side(-1, bale[1] + 0.2), k: low };
    A[1] = { p: up(DOWN[1], k), to: side(1, bale[1] + 0.05), k: smooth((c - 2.6) / 2.2) };
    stoop = 0.1 + 0.3 * Math.sin(PI * clamp((c - 1.4) / 6)) + 0.1 * low;
    m.dip = 0.17 * Math.sin(PI * clamp((c - 1.6) / 5.6));
    nod = 0.2 + 0.2 * low;
    if (m.stride) Object.assign(m, { pace: 0.88 });
    m.tawara = { kata: carry, oku: { p: bale, axis: [0, 1, 0] } };
  } else if (c < 40) {
    // 8〜18 俵の両脇を押さえる。縄の端を受けて、下へ引く（10.6〜13）
    const hold = 1 - smooth((c - 17.6) / 1.2),
      catchR = track([[10, side(-1, bale[1] + 0.2)], [10.9, here([bale[0], bale[1] + TAWARA.half + 0.1, bale[2]])], [11.5, here([bale[0], bale[1] + TAWARA.half + 0.1, bale[2]])], [12.6, side(-1, bale[1] - 0.1)], [13.4, side(-1, bale[1] + 0.2)]], c);
    A[-1] = reach(-1, k, catchR, hold);
    A[1] = reach(1, k, side(1, bale[1] + 0.05), 1 - smooth((c - 20.4) / 0.8));
    stoop = 0.1 * hold + 0.1 * beat(c, 12.4, 0.6);
    nod = 0.2 * hold;
    // 18〜21 額の汗を、右の腕でぬぐう
    const wipe = span(c, 18.9, 21.4, 0.6);
    if (wipe > 0) A[-1] = { p: up(DOWN[-1], k), to: up([BROW[0] + 0.05 * Math.sin(4.4 * c), BROW[1], BROW[2]], k), k: wipe };
    // 21.6〜29 爪の下へ手を入れて、立ち上がるのを押し上げる
    const push = span(c, 21.8, 29.4, 0.8),
      rise = smooth((c - 25.8) / 2.6), // 受け取る人が立つ（w 31.9〜34.5）
      h = mix(SHOIKO.tsume + 0.1, SHOIKO.rise + SHOIKO.tsume + 0.12, rise);
    if (push > 0) for (const s of [-1, 1]) A[s] = reach(s, k, side(s, h), push);
    stoop += 0.42 * push * (1 - 0.75 * rise);
    m.dip = 0.2 * push * (1 - rise);
    nod += 0.2 * push;
    // 29.4〜32 俵を軽くたたいて送る
    const pat = span(c, 29.6, 32.2, 0.5);
    if (pat > 0) A[-1] = { p: up(DOWN[-1], k), to: side(-1, SHOIKO.rise + SHOIKO.tsume + TAWARA.half + 0.2 - 0.05 * Math.abs(Math.sin(5.5 * c))), k: pat };
    // 32〜40 腰を伸ばし、手拭いで首をぬぐって、見送る
    const hips = span(c, 32.6, 39.4, 0.9),
      neck = span(c, 34.4, 38, 0.6);
    if (hips > 0) A[1] = { p: up(DOWN[1], k), to: up([0.2, 0.95, -0.06], k), k: hips };
    if (neck > 0) A[-1] = { p: up(DOWN[-1], k), to: up([-0.1 + 0.04 * Math.sin(5 * c), 1.36, 0.12], k), k: neck };
    stoop -= 0.1 * hips;
    nod -= 0.12 * hips;
    look = 0.2 * Math.sin(0.8 * c) * hips;
  }
  Object.assign(m, { arms: A, stoop, nod, look });
  m.don = since(c, [6.6], 0.8);
  return m;
}

// ================================================================ 車の番
/** 大八車のそばで、順を待って話す 2 人。0 は梶棒にもたれ、1 は腕を組んで立つ。 */
function ban(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban ?? 0,
    [x, z] = g.kurumaban[n],
    other = g.kurumaban[1 - n],
    spot = g.spots[0],
    a0 = toward([x, z], other),
    m = at(g, x, z, a0 + (n ? 0.5 : -0.4)),
    { P, a } = seen(g, m),
    u = mod(t + 7 * n, 46),
    A = hands(k),
    mine = n ? [3, 14] : [24, 36], // 自分が話す間
    watch = span(u, 15.5, 22.5, 1.2); // 俵を載せるのを、2 人で見る
  gaze(m, P, a, other, 1 - watch, 0.3);
  gaze(m, P, a, spot, watch, 0.5);
  m.nod = speak(u, ...mine) + 0.25 * (beat(u, n ? 30 : 9, 0.5) + beat(u, n ? 33 : 12, 0.5)) + 0.1;
  const tell = span(u, mine[0] + 0.5, mine[1] - 1, 0.8);
  if (n) {
    // 腕を組む。話すときは、右の手を出す
    A[-1] = { p: up([0.06, 1.02, 0.17], k) };
    A[1] = { p: up([-0.05, 1.0, 0.19], k) };
    if (tell > 0) A[-1] = { p: up([0.06, 1.02, 0.17], k), to: [-0.2 * k, (1.02 + 0.05 * Math.sin(4.6 * u)) * k, 0.34 * k], k: tell };
  } else {
    // 左の手を腰に。話すときは、右の手で門のほうを指す
    A[1] = { p: up([0.2, 0.95, -0.05], k) };
    if (tell > 0) A[-1] = { p: up(DOWN[-1], k), to: [-0.3 * k, (1.1 + 0.04 * Math.sin(4.2 * u)) * k, 0.3 * k], k: tell };
  }
  m.stoop = -0.03;
  Object.assign(m, { arms: A, free: 0.4 });
  return m;
}

const YAKU = { cho, fuda, masu, kaki, uke, katsugi, ban };
export function fuchimai(path, t) {
  return YAKU[path.yaku](path, t);
}
