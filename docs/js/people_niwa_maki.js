// 薪割りの動き（演出）: 台に立てた薪へ斧を振り下ろし、割れて落ちた 2 つを 1 つずつ拾って薪の山へ放り、次の丸太を取って来て台に立てる。three.js に頼らない。
//
// 館林の武家の屋敷でだれが薪を割ったかの記録は無い（江戸後期の、ふつうの仕事として置く）。
// 組の前（+z）に台、左の前に割った薪の山、右の前に丸太の山がある。どこにいるか・斧と薪がどこにあるかは、時刻だけで決まる。
// 斧の p は、右の手で握る所（buke_props.js の makeOno の原点）。刃の先は、そこから先へ 0.558 m・下へ 0.142 m。割るときは両手、拾う間は左の手で刃のそばを持って提げる。
import { BROW, DOWN, at, blend, clamp, dirToLocal, dirToTeam, dot, edge, keyed, mix, mod, plus, since, smooth, span, stepped, strolled, toLocal, toTeam, unit, up, whereIs } from './people_bugei_kata.js';

/** 置き場所（組の局所。m）と寸法: 台のまん中・台の高さ・薪の長さの半分と太さ・山のまん中 [左, 前]。 */
export const MAKI = { block: [0, 1.02], top: 0.308, half: 0.174, r: 0.078, heap: [1.42, 0.98], raw: [-1.14, 0.7], head: 0.558, blade: 0.142 };
const U = 11.8, // 薪 1 本の秒
  N = 5, // ひと続きに割る数
  REST = 14, // 息を整える秒
  S1 = [0, 0.36], // 拾う・立てるときに、台へ寄る所
  S2 = [0.27, 0.36], // 左の薪を拾う所
  ASIDE = [-0.4, 0.44], // 丸太を取る所
  RAW = [-1.0, 0.3, 0.7]; // 取る丸太
export const MAKIWARI = N * U + REST;
const deg = Math.PI / 180;

// ---- 斧 ----
const AIM = [-0.02, 0.81, 0.465, -0.02],
  HIGH = [-0.03, 1.65, 0.21, 126 * deg],
  STUCK = [-0.01, 0.725, 0.545, -32.5 * deg];
const chop = (x) => {
  const t = clamp(x);
  return 0.35 * t + 0.65 * t * t;
};
const AXE = [[0, AIM], [0.8, AIM], [1.75, HIGH], [2.2, HIGH], [2.5, STUCK, chop], [2.8, STUCK], [U, STUCK]];
const pose = (q) => ({ p: q.slice(0, 3), ...edge(q[3]) });
/** 両手で割るときの、斧の姿（組の局所）{ p, d, y }。s は薪 1 本の中の秒。 */
export const axeAt = (s) => pose(keyed(AXE, s));
/** 刃の先の点。 */
export const bladeOf = (q) => q.p.map((v, n) => v + MAKI.head * q.d[n] - MAKI.blade * q.y[n]);
/** 刃が薪の上の面に届く時刻。 */
export const HIT = (() => {
  for (let s = 2.2; s < 2.5; s += 0.001) if (bladeOf(axeAt(s))[1] <= MAKI.top + 2 * MAKI.half) return s;
  return 2.45;
})();
const CHOKE = 0.42; // 提げるとき、左の手で持つ所（刃のそば）
const mingle = (a, b, w) => {
  const d = unit(blend(a.d, b.d, w)),
    y = blend(a.y, b.y, w),
    h = dot(y, d);
  return { p: blend(a.p, b.p, w), d, y: unit(y.map((v, n) => v - h * d[n])) };
};

// ---- 薪 ----
const PICK = [4.5, 6.35], // 拾う時刻（右の薪・左の薪）
  TOSS = [5.35, 7.15], // 放る時刻
  FLY = 0.46,
  TAKE = 8.55, // 丸太を取る時刻
  SET = 10.45; // 台に立てる時刻
/** 割った薪の山の、いちばん上の 4 つの所（あとから放った薪が、ここに載る）[左, 高さ, 前, 軸の向き（水平。左が正）]。 */
export const SLOTS = [[-0.12, 0.262, -0.07, 0.5], [0.13, 0.268, 0.06, -0.35], [-0.2, 0.2, 0.17, 1.2], [0.2, 0.205, -0.17, 2.1]];
const slotAt = (n) => {
  const [x, y, z, a] = SLOTS[n];
  return { p: [MAKI.heap[0] + x, y, MAKI.heap[1] + z], axis: [Math.sin(a), 0.08, Math.cos(a)], out: [0, -1, 0] };
};
/** 台に立てた薪の半分（side は −1 が右・1 が左）。axis は木目の向き、out は丸いほうの面の向き。 */
const standing = (side) => ({ p: [MAKI.block[0], MAKI.top + MAKI.half, MAKI.block[1]], axis: [0, 1, 0], out: [side, 0, 0] });
const DOWNED = [0.37, MAKI.r, 0.85]; // 割れて落ちた所（右は x を返す）
/** 2 つの置き方の間。木目の向きは、どちら向きでも同じ形なので、近いほうへ回す。 */
const spin = (a, b, w) => ({ p: blend(a.p, b.p, w), axis: blend(a.axis, dot(a.axis, b.axis) < 0 ? b.axis.map((v) => -v) : b.axis, w), out: blend(a.out, b.out, w) });
/** 割れて落ちる（v は割れてからの秒）。 */
function falling(side, v) {
  const x = clamp(v / 0.5),
    turn = (Math.PI / 2) * smooth(x * 1.15),
    hop = v > 0.5 ? 0.04 * Math.sin(Math.PI * clamp((v - 0.5) / 0.16)) : 0;
  return {
    p: [side * DOWNED[0] * (1 - (1 - x) ** 2), mix(MAKI.top + MAKI.half, DOWNED[1], x * x) + hop, mix(MAKI.block[1], DOWNED[2], x)],
    axis: [side * Math.sin(turn), Math.cos(turn), 0],
    out: [side * Math.cos(turn), -Math.sin(turn), 0],
  };
}

/** 薪を割る人（0）。 */
export function maki(path, t) {
  const g = path.game,
    k = path.k,
    T = mod(t, MAKIWARI),
    resting = T >= N * U,
    n = Math.floor(T / U) + N * Math.floor(t / MAKIWARI), // 何本め
    s = resting ? 0 : T % U,
    r = resting ? T - N * U : 0;
  let m;
  // ---- 立つ所 ----
  if (s < 7.2) m = stepped(g, k, [[3.2, 0.62, S1], [5.4, 0.56, [S2[0] - S1[0], S2[1] - S1[1]]]], s, [0, 0], 0);
  else if (s < 8.2) m = strolled(g, [S2, ASIDE], s, 7.2, 1.0, 0, -1.28);
  else if (s < 8.95) m = at(g, ...ASIDE, -1.28);
  else if (s < 9.95) m = strolled(g, [ASIDE, S1], s, 8.95, 1.0, -1.28, 0);
  else m = stepped(g, k, [[10.6, 0.62, [-S1[0], -S1[1]]]], s, S1, 0);
  const [P, a] = whereIs(g, m),
    here = (p) => toLocal(p, P, a),
    out = (p) => toTeam(p, P, a);

  // ---- 斧: 両手で振る ↔ 左の手で提げる ----
  // 柄の先が腰を抜けないように、前から脇へ寄せてから引き、出すときは前へ送ってから寄せる
  const carried = smooth((s - 2.8) / 0.5) * (1 - smooth((s - 11.15) / 0.55)),
    choke = mix(-0.105, CHOKE, smooth((s - 3.2) / 0.4) * (1 - smooth((s - 10.8) / 0.4))), // 左の手の、柄の上の所
    bow = span(s, 3.75, 4.95, 0.6) + span(s, 5.6, 6.8, 0.6) + 0.55 * span(s, 8.1, 9.0, 0.45), // しゃがみ
    side = { p: [0.275 * k, (0.7 - 0.3 * clamp(bow)) * k, (0.13 + 0.1 * clamp(bow)) * k], ...edge(-0.2, 0.06) }, // 提げた手の所（人の局所）
    sideAxe = { p: out(plus(side.p, side.d, -choke)), d: dirToTeam(side.d, a), y: dirToTeam(side.y, a) };
  let axe = s < 2.8 ? axeAt(s) : s > U - 0.15 ? pose(AIM) : mingle(s < 7 ? pose(STUCK) : pose(AIM), sideAxe, carried);
  if (s > 7) axe.p[1] += 0.5 * carried * (1 - carried); // 立てた薪に触れないように、少し持ち上げて越す
  let slideR = 0.05 + 0.09 * smooth((s - 0.8) / 0.7) - 0.14 * smooth((s - 1.95) / 0.45) + 0.05 * smooth((s - 10.9) / 0.4), // 振り上げるまで刃のほうを持ち、振り下ろしながら手もとへすべる
    slideL = choke;
  if (resting) {
    // 斧の頭を地面に着けて、柄の先に手を重ねる
    const w = smooth(r / 1.1) * (1 - smooth((r - REST + 1.2) / 1.2)),
      up_ = smooth((r - 0.3) / 0.9) * (1 - smooth((r - REST + 1.1) / 0.9));
    axe = { p: blend(axe.p, [0.02, 0.612, 0.35], w), ...edge(mix(AIM[3], -88 * deg, w)) };
    slideR = mix(0.05, -0.16, up_);
    slideL = mix(-0.105, -0.1, up_);
  }
  const R = plus(axe.p, axe.d, slideR),
    L = plus(axe.p, axe.d, slideL),
    freeR = smooth((s - 2.8) / 0.3) * (1 - smooth((s - 11.3) / 0.35)); // 右の手が斧から離れている割合

  // ---- 体 ----
  const bend = smooth((s - 2.2) / 0.3) * (1 - smooth((s - 2.85) / 0.5)), // 振り下ろした腰
    lean = smooth((s - 9.9) / 0.4) * (1 - smooth((s - 10.55) / 0.4)); // 丸太を立てるとき
  if (bow > 0.01) Object.assign(m, { feet: undefined, footing: undefined, stance: 'crouch', depth: clamp(bow) });
  else if (m.feet) m.drop = 0.03 + 0.07 * bend + 0.05 * lean;
  m.stoop = 0.16 + 0.26 * bend + 0.34 * clamp(bow) + 0.34 * lean - 0.18 * span(s, 1.1, 2.3, 0.4);
  m.nod = 0.3 + 0.15 * clamp(bow);

  // ---- 薪: 割れて落ちる → 1 つずつ拾う → 山へ放る → 次の丸太 ----
  const pair = 2 * mod(n, 2), // この回の薪が載る、山の 2 つの所
    pieces = [-1, 1].map((side_, j) => {
      const goal = slotAt(pair + j);
      if (s < HIT || s >= SET || resting) return standing(side_);
      if (s < PICK[j]) return falling(side_, s - HIT);
      if (s < TOSS[j] + FLY) {
        // 右の手に付いて行く（人の局所）: 拾う → 腰の前 → 左へ振って放す
        const v = Math.min(s, TOSS[j]) - PICK[j],
          long = TOSS[j] - PICK[j],
          held = keyed([[0, here(plus([side_ * DOWNED[0], DOWNED[1], DOWNED[2]], [0, 1, 0], 0.02))], [0.42 * long, [-0.1 * k, 0.62 * k, 0.42 * k]], [0.66 * long, [-0.16 * k, 0.72 * k, 0.4 * k]], [long, [0.2 * k, 1.0 * k, 0.5 * k]]], v),
          turn = 0.7 * smooth((v - 0.6 * long) / (0.4 * long)),
          q = { p: out(plus(held, [0, 1, 0], -0.02)), axis: dirToTeam([Math.cos(turn), 0.1 * turn, -Math.sin(turn)], a), out: [0, -1, 0] };
        if (s < TOSS[j]) return q;
        const w = (s - TOSS[j]) / FLY,
          f = spin(q, goal, w);
        f.p[1] = mix(q.p[1], goal.p[1], w) + 0.85 * w * (1 - w);
        return f;
      }
      if (s < 7.9) return null; // 山に載った
      // 次の丸太（半分を 2 つ合わせた形）: 山から右の手で取り、提げて運び、台に立てる
      const from = { p: RAW, axis: [0, 0, 1], out: [0, side_, 0] };
      if (s < TAKE) return from;
      const c = keyed([[TAKE, here(RAW)], [9.05, [-0.2 * k, 0.8 * k, 0.4 * k]], [9.95, [-0.15 * k, 0.86 * k, 0.42 * k]]], s),
        carry = { p: out(c), axis: dirToTeam([0.96, 0.1, 0.25], a), out: dirToTeam([0, side_, 0], a) };
      return spin(carry, standing(side_), smooth((s - 9.8) / 0.62));
    });

  // ---- 手 ----
  const hands = { [-1]: { p: up(DOWN[-1], k), to: here(R), k: 1 - freeR }, 1: { to: here(L) } };
  if (freeR > 0) {
    const topOf = (q) => plus(q.p, [0, 1, 0], 0.03),
      // 右の手の行き先を、拾う・放る・取る・立てる、の順につなぐ
      j = s < 5.75 ? 0 : 1,
      side_ = j ? 1 : -1,
      ground = plus([side_ * DOWNED[0], DOWNED[1], DOWNED[2]], [0, 1, 0], 0.03),
      after = [0.26 * k, 1.05 * k, 0.48 * k];
    let to, w;
    if (s < PICK[j]) [to, w] = [here(ground), smooth((s - PICK[j] + 0.75) / 0.65)];
    else if (s < TOSS[j]) [to, w] = [here(topOf(pieces[j])), 1];
    else if (s < 7.9) [to, w] = [after, 1 - smooth((s - TOSS[j] - 0.05) / 0.45)];
    else {
      const q = pieces[0],
        up_ = smooth((s - 9.8) / 0.62), // 横に持った丸太が立つにつれて、手は上の端の脇へ移る
        grip = plus(plus(q.p, unit(q.axis), 0.1 * up_), blend([0, 1, 0], [0, 0, -1], up_), mix(0.03, 0.05, up_));
      [to, w] = [here(grip), smooth((s - TAKE + 0.6) / 0.5) * (1 - smooth((s - SET) / 0.3))];
    }
    const off = { p: up(DOWN[-1], k), to, k: w };
    // 斧へ戻る・斧から離れるあいだは、下ろした手を通る
    hands[-1] = freeR > 0.999 ? off : { p: up(DOWN[-1], k), to: here(R), k: 1 - freeR };
  }
  if (resting) {
    // 額の汗をぬぐい、腰を伸ばす
    const wipe = span(r, 2.4, 6.2, 0.6),
      go = 0.05 * Math.sin((r - 2.4) * 4.1);
    if (wipe > 0) hands[-1] = { p: up([BROW[0] + go, BROW[1], BROW[2]], k), to: here(R), k: 1 - wipe };
    m.stoop = 0.16 - 0.08 * span(r, 0.4, 12.8, 1) - 0.1 * span(r, 7.4, 10.4, 0.8);
    m.nod = 0.3 * (1 - smooth(r / 1.2)) + 0.12 * wipe - 0.4 * span(r, 7.4, 10.4, 0.8) + 0.3 * smooth((r - REST + 1.4) / 1);
    m.look = 0.6 * span(r, 6.4, 7.6, 0.5) - 0.5 * span(r, 10.6, 12.4, 0.5);
  }
  m.arms = hands;
  m.hold = 1;
  m.free = 0;
  // 握っている手だけ、柄とのすき間を測る（点検用）
  m.tools = [{ kind: 'ono', p: here(axe.p), d: dirToLocal(axe.d, a), y: dirToLocal(axe.y, a), grips: [freeR < 0.005 && !(resting && r > 2.3 && r < 6.9) ? slideR : null, slideL], name: '斧' }];
  // 薪（組の局所）。bare は、山のいちばん上で、いま空いている所（割れてから、次が載るまで）
  m.takigi = { pieces, bare: resting || s < HIT ? [] : [0, 1].filter((j) => s < TOSS[j] + FLY).map((j) => pair + j) };
  m.wari = resting ? null : since(s, [HIT], 1.2); // 斧が薪に入ってからの秒
  m.oku = resting ? null : since(s, TOSS.map((v) => v + FLY), 0.8); // 放った薪が、山に落ちてからの秒
  return m;
}
export const MAKI_KINDS = { maki };
