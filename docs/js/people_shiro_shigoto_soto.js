// 城の外まわりの仕事: 松の手入れと竹伐り・土居の草刈り・塀の繕い・水門の舟（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py、道具は people_shiro_shigoto_props.js。
//
// もとの記録は、草刈りが『封内経界図誌』の説明（村々に割り当て）、水門が『館林実記』の「水門ニ仮柵門」。松と竹は館林城絵馬（明治 6 年）の木の生え方だけで、仕事そのものは推し量り。
//
//   松（matsu）  kiru 梯子の上で枝を切る・osae 梯子を押さえる・atsume 落ちた枝を集めて束ねる
//   竹（take）   takekiri 根もとを鋸で挽いて倒す・harau 枝を鉈で払って、山へ引いて行く（秋と冬）
//   草（kusa）   karu 鎌で横に刈り進む（冬は、熊手で枯れ草を掻く）・tabaneru 束ねて背負い、山へ運ぶ
//   塀（hei）    nuru 鏝で塗る左官・kawara 瓦をのせる大工・koneru 漆喰をこねて鏝板へ盛る・hakobu 瓦を運ぶ
//   舟（fune）   sendo 棹の船頭・noru 見廻りの足軽 2 人・nawa 舟着きで縄を受ける人
//
// 音の部品へ渡す値（「それからの秒」）: chokin（鋏）・basa（切った枝が落ちる）・giko（鋸）・zaza（竹が倒れる）・zaku（鎌）・ton（瓦をたたく）
import { BROW, DOWN, at, beat, blend, clamp, doorway, gaze, lengthOf, mix, mod, seen, since, smooth, span, speak, staged, stay, stroll, toward, track, unit, up } from './people_shiro_shigoto_kata.js';

const PI = Math.PI;
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });
const brow = (k, u, w) => ({ p: up(DOWN[-1], k), to: up([BROW[0] + 0.05 * Math.sin(4.3 * u), BROW[1], BROW[2]], k), k: w });
const hips = (k, w) => Object.fromEntries([-1, 1].map((s) => [s, { p: up(DOWN[s], k), to: up([s * 0.2, 0.95, -0.06], k), k: w }]));

// ================================================================ 松の手入れ
export const MATSU = { cut: 7, fall: 5.2 }; // 1 枝を切る秒・切り始めてから、落ちるまで
/** 梯子の、高さ h の所の、幹からの離れ（組の +z）。 */
export const hashigoAt = (g, h) => g.hashigo[0] * (1 - h / g.hashigo[1]);
/** 切る枝の所（組の局所。回ごとに変わる）と、落ちる枝の姿。 */
export function edaAt(g, t) {
  const n = Math.floor(t / MATSU.cut),
    u = t - n * MATSU.cut,
    side = n % 2 ? 1 : -1,
    from = [side * (0.32 + 0.1 * (n % 3)), g.noboru + 1.5 + 0.12 * (n % 3), 0.42],
    v = u - MATSU.fall,
    to = [g.ochi[0] + 0.5 * side + 0.2 * (n % 3), 0.05, g.ochi[1] + 0.3 * (n % 2)],
    k = clamp(v / 0.75);
  return { n, u, side, from, fall: v >= 0 ? { p: [mix(from[0], to[0], k), mix(from[1], to[1], k * k), mix(from[2], to[2], k)], spin: 3 * k, on: v > 0.75 } : null, to };
}
function kiru(path, t) {
  const g = path.game,
    k = path.k,
    lift = g.noboru,
    z = hashigoAt(g, lift) + 0.12,
    m = at(g, 0, z, PI), // 幹を向く
    e = edaAt(g, t),
    mine = ([x, y, zz]) => [-x, y - lift, z - zz], // 組 → 人の局所（幹を向いているので、左右と前後が逆）
    rail = (h, s) => mine([-s * 0.24, h, hashigoAt(g, h)]),
    snip = span(e.u, 1.2, MATSU.fall + 0.2, 0.6),
    chew = 0.03 * Math.sin(9 * e.u) * snip,
    cut = mine(e.from),
    hand = e.side < 0 ? 1 : -1, // 枝の側の手で切る（組の −x は、人の左）
    A = {};
  A[hand] = { to: blend(rail(lift + 1.2, hand), [cut[0], cut[1] - 0.12 + chew, cut[2] - 0.1], snip) };
  A[-hand] = { to: rail(lift + 1.25, -hand) };
  m.arms = A;
  m.stoop = 0.12 - 0.08 * snip;
  m.nod = -0.5 * snip + 0.5 * span(e.u, MATSU.fall + 0.2, MATSU.cut - 0.2, 0.4); // 枝を見上げ、落ちた枝を見下ろす
  m.look = -hand * 0.45 * snip;
  Object.assign(m, { hold: 1, free: 0 });
  m.hasami = snip > 0.5 ? { side: hand } : null;
  m.eda = e.fall && !e.fall.on ? e.fall : null;
  m.hashigo = 1;
  m.chokin = snip > 0.9 ? mod(e.u, 0.7) : null;
  m.basa = since(e.u, [MATSU.fall + 0.75], 0.8); // 枝が、地面に着いてからの秒
  return m;
}
function osae(path, t) {
  const g = path.game,
    k = path.k,
    z = g.hashigo[0] + 0.42,
    m = at(g, 0, z, PI),
    e = edaAt(g, t),
    duck = beat(e.u, MATSU.fall + 0.35, 0.5),
    rail = (h, s) => [s * 0.24, h, z - hashigoAt(g, h)];
  m.arms = { [-1]: { to: rail(1.2, -1) }, 1: { to: rail(1.2, 1) } };
  m.nod = -0.65 + 0.9 * duck; // 見上げている。枝が落ちて来ると、首をすくめる
  m.stoop = 0.02 + 0.12 * duck;
  m.look = 0.3 * e.side * span(e.u, MATSU.fall + 0.6, MATSU.cut, 0.4);
  void k;
  Object.assign(m, { hold: 1, free: 0 });
  return m;
}
/** 落ちた枝を集めて、山で束ねる。 */
export const ATSUME = 30;
function atsume(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, ATSUME),
    A0 = [g.ochi[0] + 0.3, g.ochi[1] + 0.9],
    Y = [g.yama[0] - 0.7, g.yama[1] - 0.2],
    a0 = toward(A0, g.ochi),
    a1 = toward(Y, g.yama),
    m = staged([[0, stay(g, A0, a0)], [6, stroll(g, [A0, Y], a0, a1, 5)], [11, stay(g, Y, a1)], [24, stroll(g, [Y, A0], a1, a0, 5)], [29, stay(g, A0, a0)]], u),
    e = mod(u - 29, ATSUME), // 戻って来てからの秒
    pick = span(e, 0, 6.4, 0.8),
    tie = span(u, 11.6, 19.6, 0.9),
    low = clamp(pick + tie),
    A = hands(k);
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.85 * low });
  const carry = span(u, 5.2, 11.8, 0.6); // 枝を抱えて運ぶ
  for (const s of [-1, 1]) {
    const base = blend(up(DOWN[s], k), up([s * 0.18, 0.98, 0.3], k), carry);
    A[s] = { p: base };
    if (pick > 0) A[s] = { p: base, to: [s * (0.16 + 0.1 * Math.sin(2.1 * e + s)), 0.2, 0.42 + 0.08 * Math.cos(2.1 * e)], k: clamp(pick) * (1 - carry) };
    if (tie > 0) A[s] = { p: base, to: [s * 0.14 * Math.cos(2.6 * u), 0.3 + 0.06 * Math.sin(2.6 * u), 0.45], k: tie * (1 - carry) };
  }
  const rest = span(u, 20.4, 23.6, 0.7);
  if (rest > 0) Object.assign(A, hips(k, rest));
  m.stoop = 0.1 * low - 0.08 * rest;
  m.nod = 0.3 * low;
  Object.assign(m, { arms: A, free: 0.2 });
  m.eda = carry > 0.5 ? 1 : 0; // 抱えた枝
  return m;
}

// ================================================================ 竹伐り
export const TAKE = { round: 44, saw: 15, fall: 2.6, long: 6.6 };
/** 伐る竹の姿。返すのは { tilt: 倒れた角（0 = 立っている 〜 π/2）, drag: 引いて行く割合, gone: 山に載せた }。 */
export function takeAt(u) {
  const tilt = (PI / 2 - 0.04) * clamp((u - TAKE.saw - 0.6) / TAKE.fall) ** 2;
  return { tilt, drag: smooth((u - 33) / 6), gone: u > 39.6 };
}
function takekiri(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, TAKE.round),
    P = [g.ne[0] - 0.1, g.ne[1] - 1.0],
    m = at(g, P[0], P[1], 0),
    saw = span(u, 1, TAKE.saw, 0.8),
    push = span(u, TAKE.saw - 0.2, TAKE.saw + 2.2, 0.6),
    low = clamp(saw - push),
    A = hands(k),
    s = 0.13 * Math.sin(2 * PI * 1.7 * u) * saw;
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.8 * low });
  // 鋸は右の手。左の手は、竹を押さえる
  const over = smooth((u - TAKE.saw + 0.4) / 0.9); // 鋸を置いて、両手で押す
  A[-1] = { p: up(DOWN[-1], k), to: blend([-0.12 + s, 0.24, 0.72], [0.02, 1.2, 0.9], over), k: clamp(saw + push) };
  A[1] = { p: up(DOWN[1], k), to: [0.1, mix(0.55, 1.3, push), 0.92], k: clamp(saw + push) };
  const rest = span(u, 20, 30, 1);
  if (rest > 0) A[-1] = brow(k, u, span(u, 21, 25, 0.6));
  m.stoop = 0.15 * low + 0.12 * push - 0.06 * rest;
  m.nod = 0.4 * low - 0.5 * span(u, TAKE.saw + 0.4, TAKE.saw + 3.4, 0.5); // 倒れる竹を見上げる
  m.look = -0.7 * span(u, 22, 38, 1.5); // 払う人を見る
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.noko = saw > 0.5 && over < 0.1 ? { p: A[-1].to } : null;
  m.take = { ...takeAt(u), ne: g.ne };
  m.giko = saw > 0.9 ? mod(u, 1 / 1.7) : null;
  m.zaza = since(u, [TAKE.saw + 0.6], TAKE.fall + 0.8); // 竹が、倒れ始めてからの秒
  return m;
}
function harau(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, TAKE.round),
    home = [g.ne[0] + 1.9, g.ne[1] - 2.65],
    // 倒れた竹は、根もとから −x（組の右）へ寝る。その手前を、梢のほうへ移りながら払う
    a = [g.ne[0] - 1.6, g.ne[1] - 0.6],
    b = [g.ne[0] - 4.6, g.ne[1] - 0.6],
    butt = [g.ne[0] - 0.4, g.ne[1] - 0.55],
    Y = g.yama,
    aH = toward(home, g.ne),
    m = staged([[0, stay(g, home, aH)], [18.8, stroll(g, [home, a], aH, 0, 2.6)], [21.4, stroll(g, [a, b], 0, 0, 8.2)], [29.6, stroll(g, [b, butt], 0, PI / 2 + 0.6, 3.2)], [32.8, stay(g, butt, PI / 2 + 0.6)], [33.4, stroll(g, [butt, [Y[0] + 0.6, Y[1]]], PI / 2 + 0.6, PI / 2, 5.6)], [39, stay(g, [Y[0] + 0.6, Y[1]], PI / 2)], [40.4, stroll(g, [[Y[0] + 0.6, Y[1]], home], PI / 2, aH, 3.4)], [43.8, stay(g, home, aH)]], u),
    chop = span(u, 21.6, 29.4, 0.5),
    c = 0.5 + 0.5 * Math.sin(2 * PI * 1.1 * u),
    drag = span(u, 32.9, 39.4, 0.5),
    A = hands(k);
  if (chop > 0) A[-1] = { p: up(DOWN[-1], k), to: [-0.16, 0.42 + 0.5 * c, 0.55], k: chop };
  if (drag > 0) for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [s * 0.1 - 0.25, 0.72, -0.1], k: drag }; // 竹の根もとを、脇に抱えて引く
  m.stoop = 0.3 * chop + 0.08 * drag + 0.02;
  m.nod = 0.35 * chop;
  if (u < 18) m.look = 0.2 * Math.sin(0.4 * u);
  Object.assign(m, { arms: A, free: 0.3 });
  m.nata = chop > 0.4 ? { side: -1 } : null;
  m.hiku = drag > 0.5 ? 1 : 0;
  return m;
}

// ================================================================ 土居の草刈り
export const KUSA = { round: 46, mow: 32, sweep: 2, span: 2.6 };
function karu(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    u = mod(t + 11 * n, KUSA.round),
    z0 = (n - (g.karu - 1) / 2) * g.aida,
    face = (g.muki * PI) / 2, // 法を見上げる向き
    w = u < KUSA.mow ? u / KUSA.mow : u < 37 ? 1 : u < 43.5 ? 1 - smooth((u - 37) / 6.5) : 0,
    z = z0 - KUSA.span / 2 + KUSA.span * w,
    back = u >= 37 && u < 43.5,
    m = at(g, 0, z, back ? face + g.muki * 0.0 : face),
    work = span(u, 0.3, KUSA.mow, 0.8),
    s = mod(u, KUSA.sweep) / KUSA.sweep, // 1 振りの中の割合
    A = hands(k);
  Object.assign(m, { travel: KUSA.span * (back ? 1 + (1 - w) : w), speed: back ? KUSA.span / 6.5 : KUSA.span / KUSA.mow, stride: back ? 0.8 : 0.35 * work });
  if (g.fuyu) {
    // 冬: 熊手で、枯れ草を手前へ掻く
    const tip = track([[0, [0, 0.5, 0.9]], [0.3, [0.05, 0.05, 1.45]], [0.8, [0, 0.05, 0.75]], [1, [0, 0.5, 0.9]]], s),
      grip0 = [-0.2 * k, 1.0 * k, 0.05],
      d = unit(tip.map((v, i) => v - grip0[i])),
      p = tip.map((v, i) => v - d[i] * 1.25);
    A[-1] = { p: up(DOWN[-1], k), to: p, k: work };
    A[1] = { p: up(DOWN[1], k), to: p.map((v, i) => v + d[i] * 0.5), k: work };
    m.kumade = work > 0.5 ? { p, d } : back || u >= KUSA.mow ? { p: [-0.26 * k, 0.95 * k, 0.12], d: unit([0, -0.98, 0.2]) } : { p, d };
    m.stoop = 0.22 * work;
    m.nod = 0.3 * work;
  } else {
    // 鎌: 左の手で草をつかみ、右の手の鎌を、右から左へ払う
    const arc = smooth(s / 0.55) * (1 - smooth((s - 0.75) / 0.25)),
      R = [mix(-0.42, 0.12, arc), 0.2, mix(0.36, 0.52, Math.sin(PI * arc))],
      L = [0.2, 0.3, 0.5 - 0.1 * arc];
    A[-1] = { p: up(DOWN[-1], k), to: R, k: work };
    A[1] = { p: up(DOWN[1], k), to: L, k: work };
    if (work > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.62 * work });
    m.stoop = 0.3 * work;
    m.nod = 0.35 * work;
    m.kama = { side: -1 };
    m.zaku = work > 0.9 ? s * KUSA.sweep : null;
  }
  // 刈り終わりに、腰を伸ばして、汗をぬぐう
  const rest = span(u, KUSA.mow + 0.4, 37, 0.8);
  if (rest > 0) {
    A[1] = { p: up(DOWN[1], k), to: up([0.2, 0.95, -0.06], k), k: rest };
    if (!g.fuyu) A[-1] = { p: up(DOWN[-1], k), to: up([-0.24, 0.8, 0.1], k), k: rest };
    m.stoop = -0.1 * rest;
    m.nod = -0.2 * rest;
  }
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  return m;
}
function tabaneru(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, KUSA.round),
    A0 = [-1.6 * g.muki, 0],
    Y = g.yama,
    a0 = toward(A0, [0, 0]),
    aY = toward(A0, Y),
    m = staged([[0, stay(g, A0, a0)], [16, stroll(g, [A0, Y], a0, aY, 9)], [25, stay(g, Y, aY)], [30, stroll(g, [Y, A0], aY, a0, 8)], [38, stay(g, A0, a0)]], u),
    e = mod(u - 39, KUSA.round), // 戻って来てからの秒
    tie = span(e, 0, KUSA.round - 39 + 11.5, 0.9),
    load = span(u, 12, 27, 0.8), // 束を背負っている
    low = clamp(tie) + 0.6 * span(u, 12, 14.6, 0.7) + 0.5 * span(u, 25.4, 27.6, 0.6),
    A = hands(k);
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.85 * clamp(low) });
  for (const s of [-1, 1]) {
    const base = blend(up(DOWN[s], k), up([s * 0.16, 1.27, 0.08], k), load); // 背の束の縄を、肩で握る
    A[s] = { p: base };
    if (tie > 0) A[s] = { p: base, to: [s * 0.16 * Math.cos(2.4 * e), 0.26 + 0.05 * Math.sin(2.4 * e), 0.44], k: clamp(tie) * (1 - load) };
  }
  m.stoop = 0.12 * clamp(low) + 0.18 * load;
  m.nod = 0.3 * clamp(tie);
  if (m.stride && load > 0.5) m.pace = 0.88;
  Object.assign(m, { arms: A, free: 0.2 });
  m.taba = { se: load > 0.5 ? 1 : 0, ji: u < 12.6 || u > 39 ? 1 : 0 };
  m.kusayama = { at: Y };
  return m;
}

// ================================================================ 塀の繕い
export const HEI = { stroke: 2.4, tile: 9, round: 36 };
function nuru(path, t) {
  const g = path.game,
    k = path.k,
    m = at(g, 0.55, 0.4, 0),
    u = mod(t, HEI.round),
    s = mod(u, HEI.stroke) / HEI.stroke,
    n = Math.floor(u / HEI.stroke),
    take = span(u, 26, 32, 0.8), // かがんで、下から鏝板を受ける
    load = n % 4 === 3 ? span(s, 0.05, 0.6, 0.2) : 0, // 鏝板から、鏝にすくう
    wall = g.kabe - 0.4 - 0.17, // 塀の面までの前後（人の局所）
    x = mix(0.28 - 0.14 * ((n + 3) % 4), 0.28 - 0.14 * (n % 4), smooth(s / 0.25)), // 1 筋ごとに、横へ移る
    stroke = [x, 0.35 + 0.85 * smooth(s / 0.7) * (1 - smooth((s - 0.8) / 0.2)), wall], // 下から上へ塗り上げて、戻す
    board = [0.22 * k, 0.98 * k, 0.3 * k],
    A = {};
  A[-1] = { to: blend(blend(stroke, [board[0] - 0.1, board[1] + 0.05, board[2]], load), [-0.2, 0.9, 0.3], take) };
  A[1] = { to: blend(board, [0.45, 0.12, -0.25], take) };
  if (take > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.8 * take });
  m.arms = A;
  m.stoop = 0.05 + 0.1 * take;
  m.nod = 0.1 + 0.3 * load - 0.25 * smooth(s) * (1 - load) * (1 - take);
  m.look = 0.7 * take;
  Object.assign(m, { hold: 1, free: 0 });
  m.kote = 1;
  m.ashiba = 1;
  return m;
}
function kawara(path, t) {
  const g = path.game,
    k = path.k,
    m = at(g, -0.65, 0.4, 0),
    u = mod(t, HEI.tile),
    top = [0, 2.14 - g.ashiba, g.kabe - 0.4], // 塀の屋根の上（人の局所）
    pile = [-0.28, 0.16, 0.05],
    pos = track([[0, pile], [1.2, pile], [2.6, [0, 0.9, 0.3]], [4, [0.05 * Math.sin(t), top[1] + 0.1, top[2]]], [4.6, [0, top[1], top[2]]], [9, [0, top[1], top[2]]]], u),
    low = span(u, 0.2, 1.8, 0.5),
    tap = span(u, 5, 7.4, 0.3),
    A = {};
  const set = smooth((u - 4.4) / 0.6); // 瓦を置いて、手を移す
  for (const s of [-1, 1]) A[s] = { to: blend([pos[0] + s * 0.13, pos[1], pos[2]], s < 0 ? [0.02, top[1] + 0.06 + 0.12 * Math.abs(Math.sin(5 * u)) * tap, top[2]] : [0.16, top[1] + 0.03, top[2]], set) };
  if (u > 7.6) for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: A[s].to, k: 1 - smooth((u - 7.6) / 1) };
  if (u < 1) for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: A[s].to, k: smooth(u / 0.9) };
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.8 * low });
  m.arms = A;
  m.stoop = 0.04 + 0.1 * low;
  m.nod = 0.3 * low - 0.2 * span(u, 3.4, 7.6, 0.6);
  Object.assign(m, { hold: 1, free: 0 });
  m.kawara = u > 0.9 && u < 4.7 ? { p: pos } : null;
  m.ton = tap > 0.8 ? mod(u, PI / 5) : null;
  return m;
}
function koneru(path, t) {
  const g = path.game,
    k = path.k,
    m = at(g, 1.75, -1.15, 0),
    u = mod(t, HEI.round),
    s = mod(u, 1.8) / 1.8,
    give = span(u, 25, 32, 0.9), // 鏝板に盛って、足場の上へ差し上げる
    tip = track([[0, [0.1, 0.12, 0.55]], [0.5, [0.1, 0.1, 0.95]], [1, [-0.1, 0.12, 0.55]]], s),
    grip0 = [-0.2 * k, 1.0 * k, 0.05],
    d = unit(tip.map((v, i) => v - grip0[i])),
    y = unit([0, 1, 0.2]),
    p = tip.map((v, i) => v - d[i] * 1.129 + y[i] * 0.285),
    A = hands(k);
  A[-1] = { to: p };
  A[1] = { to: p.map((v, i) => v + d[i] * 0.467) };
  m.kuwa = { p, d, y };
  if (give > 0) {
    // 鍬を右の手に立てて持ち、左の手の鏝板を、左官の足もとへ差し上げる
    const upTo = [-0.75, 1.02, 0.85],
      rest = { p: [-0.3 * k, 0.95 * k, 0.2], d: [0, -0.985, 0.17], y: [0, 0.17, 0.985] },
      pp = blend(p, rest.p, give),
      dd = unit(blend(d, rest.d, give));
    m.kuwa = { p: pp, d: dd, y: unit(blend(y, rest.y, give)) };
    A[-1] = { to: pp };
    A[1] = { to: blend(p.map((v, i) => v + d[i] * 0.467), upTo, give) };
    m.look = 0.5 * give;
    m.nod = -0.3 * give;
    m.ita = give > 0.3 ? 1 : 0;
  }
  m.stoop = 0.2 * (1 - give);
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  return m;
}
function hakobu(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t + 9, HEI.round),
    Y = g.yama,
    F = [-0.65, -0.62],
    aY = toward(Y, [Y[0] - 0.8, Y[1]]),
    way = [[Y[0] + 0.7, Y[1]], F],
    walk = lengthOf(way) / 0.9,
    m = staged([[0, stay(g, way[0], aY)], [4, stroll(g, way, aY, 0, walk)], [4 + walk, stay(g, F, 0)], [9 + walk, stroll(g, [F, way[0]], 0, aY, walk * 0.8)], [9 + 1.8 * walk, stay(g, way[0], aY)]], u),
    low = span(u, 0.4, 3.6, 0.7),
    e = u - 4 - walk,
    lift = e > 0 ? span(e, 0.4, 4.2, 0.7) : 0,
    held = u > 2.6 && e < 3.4,
    A = hands(k);
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.8 * low });
  const grip = smooth((u - 1.8) / 0.8) * (e < 0 ? 1 : 1 - smooth((e - 3.4) / 0.9)); // 瓦に手を掛けている割合
  for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [s * 0.14, mix(mix(0.2, 0.95, smooth((u - 2.6) / 1.4)), 1.55, lift) * k, 0.34], k: grip };
  const wipe = span(u, 9 + 1.8 * walk + 2, HEI.round - 1, 0.8);
  if (wipe > 0) A[-1] = brow(k, u, span(u, 9 + 1.8 * walk + 2, 9 + 1.8 * walk + 6, 0.6));
  m.stoop = 0.1 * low;
  m.nod = 0.2 * low - 0.35 * lift;
  Object.assign(m, { arms: A, free: 0.2 });
  m.kawara = held && grip > 0.95 ? { p: [0, A[-1].to[1], 0.34], n: 4 } : null;
  m.kawarayama = { at: Y };
  return m;
}

// ================================================================ 水門の舟
export const FUNE = { round: 300, board: 30, cast: 36, turn: [136, 152], land: 252, tie: 262, long: 5.4 };
/** 舟の姿（組の局所）{ x, z: まん中, a: 舳先の向き（組の前から左回り）, way: 進んでいる割合 }。舟着きの沖の端に、舳先を沖へ向けて着ける。 */
export function funeAt(g, t) {
  const u = mod(t, FUNE.round),
    z0 = -g.half[1] - 3.3, // 着けてあるときの、舟のまん中
    ease = (x) => (x < 0.1 ? (x * x) / (2 * 0.1 * 0.9) : x > 0.9 ? 1 - (1 - x) ** 2 / (2 * 0.1 * 0.9) : (x - 0.05) / 0.9),
    out = ease(clamp((u - FUNE.cast) / (FUNE.turn[0] - FUNE.cast))),
    back = ease(clamp((u - FUNE.turn[1]) / (FUNE.land - FUNE.turn[1]))),
    turn = smooth((u - FUNE.turn[0]) / (FUNE.turn[1] - FUNE.turn[0])),
    home = smooth((u - FUNE.land - 14) / 20), // 戻ってから、舳先を沖へ回し直す
    d = g.oki * (out - back),
    a = PI + PI * turn - PI * home; // 沖（−z）を向くのが π
  return { x: 1.1 * Math.sin(PI * turn) * 3 - 0.0, z: z0 - d - 2.2 * Math.sin(PI * (turn - home)) * 0, a, u, speed: (g.oki / 100) * ((u > FUNE.cast && u < FUNE.turn[0]) || (u > FUNE.turn[1] && u < FUNE.land) ? 1 : 0) };
}
/** 舟の上の点（舟の局所 [左, 前（舳先）]）→ 組の局所 [左, 前]。 */
const onBoat = (b, x, z) => [b.x + x * Math.cos(b.a) + z * Math.sin(b.a), b.z - x * Math.sin(b.a) + z * Math.cos(b.a)];
function sendo(path, t) {
  const g = path.game,
    k = path.k,
    b = funeAt(g, t),
    [x, z] = onBoat(b, 0, -1.9),
    m = at(g, x, z, b.a + 0.3),
    u = b.u,
    going = smooth((u - FUNE.cast) / 2) * (1 - smooth((u - FUNE.turn[0] + 2) / 2)) + smooth((u - FUNE.turn[1]) / 2) * (1 - smooth((u - FUNE.land + 2) / 2)), // 棹で押している割合
    p = mod(t, 5.6) / 5.6, // 棹を差して、押して、抜く
    push = going * smooth(p / 0.6) * (1 - smooth((p - 0.72) / 0.26)),
    lift = going * span(p, 0.66, 0.98, 0.14),
    A = {};
  // 棹（人の局所）: 右の後ろへ突いて押す。抜くときは、立てて前へ送る
  const top = [-0.34, 1.5 - 0.25 * push + 0.2 * lift, 0.3 - 0.45 * push + 0.2 * lift],
    d = unit([0.02, 1, 0.42 * push - 0.1 * lift + 0.1]);
  A[-1] = { to: top };
  A[1] = { to: top.map((v, i) => v - d[i] * 0.5) };
  m.arms = A;
  m.stoop = 0.08 + 0.2 * push;
  m.nod = 0.1;
  m.look = -0.2;
  m.funasao = { top, d };
  m.fune = { ...b, bob: 0.012 * Math.sin(0.8 * t), tied: u < FUNE.board + 4 || u > FUNE.tie ? 1 : 0 };
  Object.assign(m, { hold: 1, free: 0 });
  return m;
}
function noru(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    b = funeAt(g, t),
    u = b.u,
    end = -g.half[1] + 0.5,
    lane = 0.3 - 0.6 * n,
    gate = [lane * 0.6, g.mon[1] + 0.3],
    edge = [lane, end],
    seat = (bb) => onBoat(bb, 0.12 - 0.24 * n, 0.55 - 1.15 * n),
    T0 = 4 + 3 * n, // 門を出る
    walk = lengthOf([gate, edge]) / 1.0,
    tStep = FUNE.board - 9 + 3 * n, // 舟へ下りる
    tUp = FUNE.tie + 3 + 3 * n, // 舟から上がる
    tomo = [0, -g.half[1] - 1.2], // 舟の艫（舟着きの端のすぐ先）
    hop = (zz) => g.pier + g.dan * clamp((zz - g.half[1] - 0.6) / 2.2); // 舟着きの板・石段の高さ（舟の板から）
  let m;
  if (u < T0 || u > tUp + 5 + walk) return Object.assign(at(g, ...gate, PI), { hidden: true });
  if (u < T0 + walk) m = stroll(g, [gate, edge], PI, PI, walk)(u - T0);
  else if (u < tStep) m = at(g, ...edge, PI);
  else if (u < tStep + 5) m = stroll(g, [edge, tomo, seat(funeAt(g, t - u + FUNE.board))], PI, PI, 5)(u - tStep);
  else if (u < tUp) {
    const [x, z] = seat(b);
    m = at(g, x, z, b.a);
  } else if (u < tUp + 5) {
    const tsuita = funeAt(g, t - u + FUNE.tie + 1); // 岸に着いた舟
    m = stroll(g, [seat(tsuita), tomo, edge], tsuita.a, 0, 5)(u - tUp);
  }
  else m = stroll(g, [edge, gate], 0, 0, walk)(u - tUp - 5);
  const aboard = smooth((u - tStep) / 1.6) * (1 - smooth((u - tUp) / 1.6)), // 舟の上にいる割合
    sit = smooth((u - tStep - 5) / 1.6) * (1 - smooth((u - tUp + 2) / 1.6)),
    zNow = -Math.sin((g.turn * PI) / 180) * 0 + (u < tStep || u >= tUp + 2 ? null : 0);
  void zNow;
  doorway(g, m, [gate]);
  // 足もとの高さ: 舟の板（0）〜 舟着きの板・石段
  const zz = seen(g, m).P[1];
  m.hop = (1 - aboard) * hop(zz);
  if (sit > 0.02) Object.assign(m, { stance: 'sit', seat: 0.3, depth: sit });
  const A = hands(k);
  for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [s * 0.13 * k, 0.5 * k, 0.26 * k], k: sit };
  m.arms = A;
  // 沖では、岸と水の上を見廻す
  m.look = sit * 0.8 * Math.sin(0.21 * t + 2 * n);
  m.nod = 0.1 * sit;
  Object.assign(m, { free: 0.2 });
  return m;
}
function nawa(path, t) {
  const g = path.game,
    k = path.k,
    b = funeAt(g, t),
    u = b.u,
    P = [0.55, -g.half[1] + 0.6],
    m = at(g, P[0], P[1], PI),
    A = hands(k),
    off = span(u, FUNE.board + 1, FUNE.cast + 1, 0.8), // 縄を解いて、舟へ投げ入れる
    take = span(u, FUNE.land + 2, FUNE.tie + 4, 0.8), // 投げられた縄を受けて、杭へ掛ける
    low = clamp(off + take),
    c = 0.1 * Math.sin(3 * u);
  m.hop = g.pier;
  if (low > 0.02) Object.assign(m, { stance: 'crouch', depth: 0.7 * low });
  for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [s * 0.1 - 0.3 + c * s, 0.3, 0.4 + 0.05 * s], k: low };
  const wave = span(u, FUNE.cast + 2, FUNE.cast + 8, 0.8); // 見送る
  if (wave > 0) A[-1] = { p: up(DOWN[-1], k), to: [-0.22 * k, 1.5 * k, 0.2 * k], k: wave };
  // 待つ間は、沖の舟を見る
  const { P: me, a } = seen(g, m);
  gaze(m, me, a, [b.x, b.z], 1 - low, 0.3);
  m.nod = 0.3 * low;
  m.stoop = 0.1 * low;
  Object.assign(m, { arms: A, free: 0.3 });
  return m;
}

const pick = (table) => (path, t) => table[path.yaku](path, t);
export const SOTO_KINDS = {
  matsu: pick({ kiru, osae, atsume }),
  take: pick({ takekiri, harau }),
  kusa: pick({ karu, tabaneru }),
  hei: pick({ nuru, kawara, koneru, hakobu }),
  fune: pick({ sendo, noru, nawa }),
};
void since;
void speak;
void stay;
