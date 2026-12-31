// 槍と薙刀の素稽古の動き（演出）。three.js に頼らない。部品は people_bugei_kata.js、置き場所は model3d/people_bugei.py。
//
// 組の前（+z）が、突く向き。人は左足を前に出し、胸を右へ開いて（半身）立ち、槍は体の右の脇（組の局所の x = SHAFT）を通る。
// 槍は、左の手の中をすべらせて（しごいて）突く。だから、柄の上の左の手の所は、突くあいだに変わる。長さは身長比で書き、背丈 k を掛ける。
// 館林の槍術・薙刀の流派は、資料で見つかっていない。女の薙刀は、ほかの藩の例による見立て。
import { DOWN, TAU, at, blend, clamp, dirToLocal, hash, keyed, mix, mod, okuri, ring, since, smooth, span, strike, toLocal, unit, up } from './people_bugei_kata.js';

const SHAFT = -0.27; // 槍の通る線（体のまん中から右へ）
const REST = 0.099; // 立った形の、足の左右の位置（身長比。figure.js）
/** 半身の足: 左足を前、右足を後ろへ。half は前後の開きの半分（m）、a は体の向き。 */
function hanmi(half, a, k, move = null) {
  const c = Math.cos(a),
    s = Math.sin(a),
    foot = (side) => {
      const dz = (side > 0 ? half : -half) + (move ? move[side < 0 ? 0 : 1][0] : 0),
        dx = 0.045 * k * side;
      return [(dx * s + dz * c) / k, move ? move[side < 0 ? 0 : 1][1] : 0, (dx * c - dz * s) / k - side * REST, side > 0 ? -a * 0.85 : -a * 0.15];
    };
  return [foot(-1), foot(1)];
}

// ---- 槍 ----
/** 突きの種類 [突く高さ, 穂先の上がり]: 中・上・下。 */
const LEVEL = [[1.0, 0.05], [1.16, 0.2], [0.86, -0.13]];
const TSUKI = 3.4, // 1 突きの秒
  THRUST = 2.02, // その中の、突き終わる時刻
  YARI_REST = 11;
/** 槍をしごいて突く（1 人。g.kazu 突いて、息を整える）。g.sync の付いた人どうしは、同じ時計と、同じ癖 g.kuse（突く高さと払い方の並び）で、そろって突く。 */
export function yari(path, t, seconds) {
  const g = path.game,
    k = path.k,
    N = g.kazu ?? 6,
    T = N * TSUKI + YARI_REST,
    clock = g.sync ? seconds : t,
    kuse = g.kuse ?? g.id,
    u = mod(clock, T),
    n = Math.floor(u / TSUKI),
    on = n < N,
    s = on ? u - n * TSUKI : 0,
    [high, rise] = LEVEL[Math.floor(3 * hash((on ? n : N - 1) * 1.7 + kuse * 3.1 + Math.floor(clock / T))) % 3],
    sweep = on && hash(n * 2.3 + kuse) < 0.45 ? 1 : 0; // 突く前に、払う
  // 右の手の前後（体のまん中から）・踏み込み・体の向き
  const load = on ? span(s, 0.95, 1.95, 0.4) : 0,
    out = on ? strike((s - THRUST + 0.24) / 0.24) * (1 - smooth((s - THRUST - 0.16) / 0.36)) : 0,
    shigoki = on ? 0.045 * Math.sin(TAU * 1.9 * s) * span(s, 0.12, 1.1, 0.18) : 0,
    step = 0.36 * k,
    moves = [];
  for (let i = 0; i < N; i++) moves.push([i * TSUKI + THRUST - 0.3, 0.46, [0, step]], [i * TSUKI + THRUST + 0.5, 0.62, [0, -step]]);
  const a = mix(-0.72, -0.24, out) - 0.1 * load,
    f = okuri(moves, u, 0, 1, { fore: 0, lead: 1 }),
    m = at(g, f.x, f.z, a),
    feet = hanmi(0.31 * k + 0.05 * k * out, a, k, f.feet.map(([z, y]) => [z, y / k])),
    calm = on ? 0 : 1;
  Object.assign(m, { feet, speed: f.speed, drop: 0.075 + 0.03 * out, stoop: 0.05 + 0.1 * out, chat: 1 });
  m.look = -a * 0.95; // 顔は、突く先へ
  // 槍の軸（組の局所。体のまん中から）
  const y0 = mix(0.92, high, Math.max(out, 0.5 * load)) * k,
    circle = sweep * span(s, 1.15, 1.85, 0.25),
    ang = (TAU * (s - 1.15)) / 0.7,
    d = unit([0.02 + 0.115 * circle * Math.sin(ang), mix(0.09, rise, Math.max(out, load)) + 0.1 * circle * Math.cos(ang) * (circle > 0 ? 1 : 0) - 0.02, 1]),
    zR = (mix(-0.33, 0.17, out) - 0.05 * load + shigoki) * k,
    R = [SHAFT * k - 0.05 * circle, y0 - 0.05 * k, zR], // 払う間は、柄を体から離す
    zL = (0.32 - 0.07 * load) * k, // 前の手は、筒のように、同じ所で柄を受ける
    gap = (zL - zR) / d[2];
  let tool = place(R, d, a, gap, k);
  if (on) {
    m.tools = [tool];
    m.arms = { [-1]: { to: tool.p }, 1: { to: tool.p.map((v, i) => v + tool.d[i] * gap) } };
  } else {
    // 石突を突いて、槍を立てて休む。空いた左の手で、額をぬぐう
    const v = u - N * TSUKI,
      w = smooth((v - 0.4) / 1.3) * (1 - smooth((v - YARI_REST + 1.9) / 1.4)),
      turn = mix(a, 0, w),
      stand = { p: [-0.31 * k, 1.06 * k, 0.2 * k], d: unit([0, 1, 0.02]) },
      now = { p: tool.p, d: tool.d },
      mid = { p: [-0.33 * k, 0.98 * k, 0.24 * k], d: unit([0.05, 0.62, 0.78]) },
      q = w < 0.5 ? pair(now, mid, smooth(w * 2)) : pair(mid, stand, smooth(w * 2 - 1));
    Object.assign(m, at(g, f.x, f.z, turn), { feet: feet.map((r, i) => blend(r, [(i ? -0.05 : 0.05), 0, (i ? 0.05 : -0.05), (i ? 0.25 : -0.25)], w)), drop: 0.075 * (1 - w), stoop: 0.05 });
    // 右の手を柄の上へすべらせて、立てた槍の石突（握る所の 34 cm 手もと）を、地面に着ける
    const reach = (stand.p[1] - 0.34 * scaleOf(k)) * w;
    tool = { kind: 'keikoyari', scale: scaleOf(k), p: q.p.map((c, i) => c - q.d[i] * reach), d: q.d, y: [1, 0, 0], grips: [reach / scaleOf(k), null], name: '槍' };
    m.tools = [tool];
    const wipe = span(v, 3.0, 6.6, 0.6),
      L = tool.p.map((c, i) => c + tool.d[i] * (gap + reach));
    m.arms = { [-1]: { to: q.p }, 1: { p: up(blend(DOWN[1], [0.07 + 0.05 * Math.sin(t * 4.4), 1.51, 0.17], wipe), k), to: L, k: 1 - smooth(w / 0.3) } };
    m.look = mix(-a * 0.95, 0.4 * Math.sin((v - 2) * 0.8) * (1 - wipe), w);
    m.nod = 0.3 * wipe;
    m.stoop = 0.05 + 0.03 * Math.sin(t * 5) * span(v, 1, 8, 1);
    m.free = 0.6 * w * (1 - wipe);
  }
  m.nod = (m.nod ?? 0) - (on ? 0.4 * (m.stoop / 0.29) : 0);
  const ends = Array.from({ length: N }, (_, i) => i * TSUKI + THRUST);
  m.tsuku2 = since(u, ends, 1); // 突き切ってからの秒
  m.fumikomu = since(u, ends.map((e) => e - 0.01), 0.8);
  return m;
}
const scaleOf = (k) => (k < 0.85 ? 0.78 : 1);
/** 槍の軸（組の局所。体のまん中から）を、体の向き a の人の局所の道具にする。gap は、右の手から左の手まで。 */
const place = (R, d, a, gap, k) => ({ kind: 'keikoyari', scale: scaleOf(k), p: toLocal(R, [0, 0], a), d: dirToLocal(d, a), y: [0, 1, 0], grips: [0, gap / scaleOf(k)], name: '槍' });
const pair = (a, b, w) => ({ p: blend(a.p, b.p, w), d: unit(blend(a.d, b.d, w)) });

// ---- 薙刀 ----
const NAGI = 26; // ひと巡り
/**
 * 構えの値 [右の手 左・高さ・前, 先の向き 左・上・前, 右の手から左の手まで, 体の向き, 腰の落とし, かがみ]（組の局所。体のまん中から。身長比）。
 * 中段 → 八相に上げ、踏み込んで斜めに切り下ろす → 脛を払う → 突く → 引いて中段。
 */
const NG = {
  chudan: [-0.345, 0.88, -0.05, 0.07, 0.33, 0.94, 0.34, -0.62, 0.05, 0.03],
  hasso: [-0.29, 0.98, 0.15, 0.03, 0.97, -0.22, 0.3, -0.62, 0.03, 0],
  kiri: [-0.25, 0.95, 0.2, 0.11, 0.02, 1, 0.22, -0.42, 0.08, 0.1],
  sune0: [-0.38, 1.0, 0.13, -0.36, -0.4, 0.82, 0.22, -0.9, 0.06, 0.05],
  sune: [-0.25, 0.95, 0.24, 0.25, -0.45, 0.86, 0.2, -0.34, 0.09, 0.12],
  hiku: [-0.36, 0.92, -0.12, 0.05, 0.15, 0.98, 0.34, -0.75, 0.07, 0.03],
  tsuki: [-0.262, 1.0, 0.18, 0.02, 0.13, 0.99, 0.18, -0.3, 0.08, 0.1],
};
const NAGI_KEYS = [
  [0, 'chudan'], [2.4, 'chudan'], [3.5, 'hasso'], [4.0, 'hasso'], [4.32, 'kiri', strike], [5.0, 'kiri'], [6.0, 'sune0'], [6.3, 'sune0'], [6.62, 'sune', strike], [7.3, 'sune'], [8.4, 'hiku'], [8.9, 'hiku'],
  [9.18, 'tsuki', strike], [9.7, 'tsuki'], [10.9, 'chudan'], [13.4, 'chudan'], [14.6, 'hasso'], [15.1, 'hasso'], [15.42, 'kiri', strike], [16.1, 'kiri'], [17.3, 'hasso'], [17.8, 'hasso'], [18.12, 'kiri', strike], [18.9, 'kiri'], [20.4, 'chudan'], [NAGI, 'chudan'],
].map(([s, name, how]) => [s, NG[name], how]);
const NAGI_CUTS = [4.32, 6.62, 9.18, 15.42, 18.12];
const NAGI_MOVES = [[4.02, 0.42, [0, 0.34]], [6.32, 0.4, [0, 0.16]], [8.94, 0.36, [0, 0.24]], [10.0, 0.5, [0, -0.36]], [10.6, 0.5, [0, -0.38]], [15.12, 0.42, [0, 0.34]], [17.82, 0.42, [0, 0.3]], [19.3, 0.5, [0, -0.32]], [19.9, 0.5, [0, -0.32]]];
/** 薙刀の型（娘か奥方。1 人か、母と娘がそろって）。 */
export function naginata(path, t) {
  const g = path.game,
    k = path.k,
    late = g.order === 1 && g.hahako ? 0.32 : 0, // 娘は、母に少し遅れて、まねる
    u = mod(t - late, NAGI),
    q = keyed(NAGI_KEYS, u),
    a = q[7],
    f = okuri(NAGI_MOVES.map(([s, d, [x, z]]) => [s, d, [x * k, z * k]]), u, 0, 1, { fore: 0, lead: 1 }),
    [hx, hz] = path.game.hahako ? [g.order ? -0.95 : 0.95, 0] : [0, 0],
    m = at(g, hx + f.x, hz + f.z, a),
    size = k < 0.9 ? 0.88 : 0.95,
    d = unit(q.slice(3, 6)),
    R = up(q.slice(0, 3), k),
    gap = q[6] * k;
  Object.assign(m, { feet: hanmi(0.24 * k, a, k, f.feet.map(([z, y]) => [z, y / k])), speed: f.speed, drop: q[8], stoop: q[9] });
  const jolt = NAGI_CUTS.reduce((s, c) => s + ring(u - c, 0.03, 5, 9), 0),
    dir = unit([d[0], d[1] + jolt, d[2]]),
    // 刃は、振る向き（下・左）を向く: 峰は、その反対
    tool = { kind: 'naginata', scale: size, p: toLocal(R, [0, 0], a), d: dirToLocal(dir, a), y: dirToLocal(unit([0.15, Math.max(0.2, 1 - Math.abs(d[1])), -d[1] * 0.9 + 0.05]), a), grips: [0, gap / size], name: '薙刀' };
  m.tools = [tool];
  m.arms = { [-1]: { to: tool.p }, 1: { to: tool.p.map((v, i) => v + tool.d[i] * gap) } };
  m.look = clamp(-a * 0.95, -1, 1);
  m.nod = -0.4 * (q[9] / 0.29) + 0.12 * span(u, 6.2, 7.8, 0.4);
  if (g.hahako && g.order === 0) {
    // 母は、型の合い間に、娘の構えを見てうなずく
    const see = span(u, 11.4, 13.6, 0.6) + span(u, 21, 25, 0.7);
    m.look = mix(m.look, 0.95, see * 0.9);
    m.nod += 0.6 * see * Math.max(0, Math.sin((TAU * u) / 1.3));
  }
  m.furu = since(u, NAGI_CUTS, 1);
  m.fumikomu = since(u, f.step, 0.8);
  return m;
}
export const YARI = { yari, naginata };
