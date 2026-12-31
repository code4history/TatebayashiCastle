// 剣の稽古の動き（演出）: 木刀の素振り・父子（兄弟）の打ち込み。three.js に頼らない。部品は people_bugei_kata.js、置き場所は model3d/people_bugei.py。
//
// 木刀の構えは、左の手（柄の端）の所と、仰ぎ角・左への振れ・刃のひねりで決め、右の手と切先は、そこから求める。長さは身長比（大人 = 1）で書き、背丈 k を掛ける。
// どの流派の型でもない（館林の剣術の流派は、資料で見つかっていない）。
import { BROW, DOWN, at, beat, between, blend, clamp, edge, hash, held, keyed, left, lookAt, mix, mod, okuri, ring, since, smooth, span, strike, toLocal, twoHands, up, wrap } from './people_bugei_kata.js';
import { turnTo, walk } from './people_koyomi.js';

/** 木刀の、右の手から左の手まで（m。buke_props.js の makeBokuto）。 */
export const BOKUTO = 0.165;
const SMALL = 0.8; // 子どもの木刀の大きさ
/** 構え [左の手の 左・高さ・前, 仰ぎ角, 左への振れ, 刃のひねり, かがみ, うなずき]（身長比とラジアン）。 */
const CHUDAN = [0, 0.93, 0.225, 0.36, 0, 0, 0.02, 0.05],
  // 振りかぶり: 左のこぶしは額の上、切先は後ろへ 45 度ほど
  JODAN = [0, 1.5, 0.185, 2.32, 0, 0, -0.05, -0.12],
  JODAN_KO = [0, 1.57, 0.245, 2.2, 0, 0, -0.04, -0.1], // 子どもは頭が大きいので、こぶしを前へ高く
  // 振り下ろした所: 面の高さで止める・腹の高さまで下ろす
  MEN = [0, 1.02, 0.29, 0.13, 0, 0, 0.09, 0.1],
  HARA = [0, 0.87, 0.26, -0.06, 0, 0, 0.12, 0.2];
/** 斜めに切り下ろした所。s は 1 = 右上から左下へ・-1 = 左上から右下へ。 */
const kesa = (s) => [0.07 * s, 0.86, 0.24, -0.1, 0.42 * s, -0.5 * s, 0.12, 0.2];
const kesaUp = (s, k) => [-0.05 * s, k < 0.85 ? 1.57 : 1.48, k < 0.85 ? 0.24 : 0.17, 2.2, -0.42 * s, 0.35 * s, -0.04, -0.1];
const jodan = (k) => (k < 0.85 ? JODAN_KO : JODAN);

/** 構えの値 → 木刀（人の局所）。size は木刀の大きさ。 */
function sword(q, k, size) {
  const e = edge(q[3], q[4], q[5]);
  return { kind: 'bokuto', scale: size, ...held([q[0] * k, q[1] * k, q[2] * k], e, BOKUTO * size), grips: [0, -BOKUTO], name: '木刀' };
}
/** 構えの値を姿に入れる（両手で持つ）。 */
function wield(m, q, k, size) {
  const t = sword(q, k, size);
  m.tools = [t];
  m.arms = twoHands(t, BOKUTO * size);
  m.stoop = q[6];
  m.nod = q[7] - (0.5 * q[6]) / 0.29;
  return t;
}
/** 構え from から、右の手だけで切先を下げて持つ所へ、割合 w で移す。柄の端が腰に当たらないように、いちど右の外へ開いてから下ろす。 */
function lowerBy(from, k, size, w) {
  if (w <= 0) return from;
  const aside = { kind: 'bokuto', scale: size, p: up([-0.3, 0.98, 0.31], k), ...edge(-0.08, 0.08, 0) },
    low = { kind: 'bokuto', scale: size, p: up([-0.305, 0.8, 0.13], k), ...edge(-0.92, 0.14, 0) },
    half = 0.46;
  const q = w < half ? between(from, aside, smooth(w / half)) : between(aside, low, smooth((w - half) / (1 - half)));
  return { ...q, grips: [0, w > 0.02 ? null : -BOKUTO], name: '木刀' };
}

/**
 * 素振り（1 人）。数えるように続けて振り、ひとしきり振ると、下ろして汗をぬぐい、息を整えて、また構える。
 * g.kata: 0 = 踏み込んでは下がる正面の振り・1 = その場で大きく振る・2 = 左右へ切り下ろす。g.kazu は 1 度に振る数、g.beat は 1 振りの秒。
 */
export const SUBURI_REST = 12.5; // 休む秒
export function suburi(path, t) {
  const g = path.game,
    k = path.k,
    size = k < 0.85 ? SMALL : 1,
    P = g.beat ?? 1.5,
    N = g.kazu ?? 12,
    T = N * P + SUBURI_REST,
    u = mod(t, T),
    kata = g.kata ?? 0;
  const n = Math.floor(u / P),
    on = n < N,
    w = on ? u / P - n : 0, // 1 振りの中の割合
    s = n % 2 ? -1 : 1;
  // 1 振り: 0〜0.52 で振りかぶり、0.6〜0.75 で振り下ろし、止める
  const topOf = (i) => (kata === 2 ? kesaUp(i % 2 ? -1 : 1, k) : kata === 1 ? (k < 0.85 ? [0, 1.6, 0.25, 2.36, 0, 0, -0.05, -0.1] : [0, 1.53, 0.2, 2.56, 0, 0, -0.07, -0.1]) : jodan(k)),
    endOf = (i) => (kata === 2 ? kesa(i % 2 ? -1 : 1) : kata === 1 ? HARA : MEN);
  const step = 0.4 * k,
    moves = [];
  if (kata === 0) for (let i = 0; i < N; i++) moves.push([(i + (i % 2 ? 0.4 : 0.44)) * P, 0.46 * P, [0, i % 2 ? -step : step]]);
  if (kata === 2) for (let i = 0; i < N; i++) moves.push([(i + 0.42) * P, 0.44 * P, [0.06 * k * (i % 2 ? -1 : 1), i % 2 ? -0.24 * k : 0.24 * k]]);
  const f = okuri(moves, u, 0, k, { fore: 0.16 * k, turn: 0.12 }),
    m = at(g, f.x, f.z, 0);
  Object.assign(m, { feet: f.feet, speed: f.speed, fumikomu: since(u, f.step, 0.8) });
  const hits = Array.from({ length: N }, (_, i) => (i + 0.68) * P);
  m.furu = since(u, hits, 1);
  if (on) {
    const from = n ? endOf(n - 1) : CHUDAN,
      top = topOf(n),
      end = endOf(n),
      q = keyed([[0, from], [0.1, from], [0.54, top], [0.6, top], [0.755, end, strike], [1, end]], w);
    // 止めた所で、わずかに切先が返る
    q[3] += ring((w - 0.755) * P, kata === 0 ? 0.05 : 0.035);
    wield(m, q, k, size);
    m.drop = 0.028 + 0.022 * span(w, 0.7, 0.98, 0.12) - 0.012 * span(w, 0.4, 0.64, 0.15);
    m.look = 0;
    return m;
  }
  // 休み: 構えに戻す → 下ろす → 左の袖で額をぬぐう → 息を整え、肩を回す → 構え直す
  const v = u - N * P,
    last = endOf(N - 1),
    ready = keyed([[0, last], [1.0, CHUDAN], [SUBURI_REST - 2.2, CHUDAN], [SUBURI_REST, CHUDAN]], v),
    down = smooth((v - 1.3) / 1.1) * (1 - smooth((v - SUBURI_REST + 2.6) / 1.2)); // 下ろしている割合
  const tool = lowerBy(wield(m, ready, k, size), k, size, down);
  m.tools = [tool];
  const wipe = span(v, 2.9, 6.4, 0.6),
    huff = span(v, 1.6, 9.4, 0.9),
    roll = span(v, 6.9, 9.3, 0.6),
    hand = blend(blend(DOWN[1], left([BROW[0] - 0.02 - 0.05 * Math.sin(t * 4.4), BROW[1] + 0.01, BROW[2] - 0.03]), wipe), [0.24, 0.86 + 0.05 * Math.sin(v * 3.1), 0.06 + 0.07 * Math.cos(v * 3.1)], roll);
  m.arms = { [-1]: { to: tool.p }, 1: { p: up(hand, k), to: tool.p.map((c, i) => c - BOKUTO * size * tool.d[i]), k: 1 - smooth(down / 0.35) } };
  m.stoop = mix(m.stoop, 0.09 + 0.035 * Math.sin(t * 5.2), huff); // 肩で息をする
  m.nod = mix(m.nod, 0.35 * wipe + 0.1, down);
  m.look = 0.45 * down * Math.sin((v - 2) * 0.75) * (1 - wipe);
  m.drop = 0.028 * (1 - down);
  m.footing = 1;
  m.free = 0.7 * down * (1 - wipe);
  return m;
}

// ---- 父子・兄弟の打ち込み ----
const APART = 0.86, // 打つ子の、始めの所（組のまん中から手前へ。m）
  CLASH = 0.58, // 打つ側の木刀の、当たる所（右の手から。大人の木刀での長さ）
  CATCH = 0.3, // 受ける側の木刀の、当たる所（右の手から）
  LEAP = 0.52, // 子の踏み込み（身長比）
  UTI = [2.6, 5.0, 7.4, 10.2, 12.6], // 打ち込む時刻
  RAISE = 0.72, // 打つ前に、振りかぶり始める秒
  HIT = 0.17, // 振り下ろす秒
  FIX = [17.9, 31.6]; // 親がそばへ来て、手を添えて直している間
export const UCHI = 46; // ひと巡り
/** 打ち込みの当たる時刻。 */
export const UCHI_HITS = UTI.map((s) => s + HIT);
/** 回ごとの打つ所 [左右のずれ, 高さ, 打つ木刀の左への振れ]: 正面・右上から・左上から。高さは子の背丈に合わせる。 */
const aimOf = (n, k) => [[0, 1.5 * k, 0], [0.09, 1.44 * k, 0.28], [-0.09, 1.44 * k, -0.28]][n % 3];
/** 子（打つ側）の足の運び。team の前（+z）が、打つ向き。 */
const koMoves = (k) => UTI.flatMap((s) => [[s - 0.34, 0.5, [0, LEAP * k]], [s + 0.72, 0.8, [0, -LEAP * k]]]);
const chichiMoves = () => UTI.flatMap((s) => [[s - 0.42, 0.5, [0, 0.12]], [s + 0.85, 0.8, [0, -0.12]]]);
/** 打つ瞬間の形: 子の立つ所 z・子の右の手 hand（子の局所）・当たる点 X（組の局所）・親の始めの所 [左, 前]。kid は子の背丈の比。 */
function meeting(kid, aim, size) {
  const hand = [0, 1.17 * kid, 0.42 * kid],
    z = -APART + LEAP * kid,
    point = (q) => clashOf([0, hand[1], z + hand[2]], q, size);
  return { z, hand, X: point(aim), oya: [-0.14, point(aimOf(0, kid))[2] + 0.47 + 0.12] };
}

/** 子の木刀と体（組の局所）。u は、巡りの始まりからの秒。 */
function koAt(u, k, seed) {
  const size = k < 0.85 ? SMALL : 1,
    f = okuri(koMoves(k), u, 0, k, { fore: 0.15 * k, turn: 0.12 }),
    pos = [f.x, -APART + f.z];
  let n = 0;
  while (n < UTI.length - 1 && u >= UTI[n + 1] - RAISE - 0.02) n++;
  return { size, f, pos, n, s: u - UTI[n], aim: aimOf(n + seed, k) };
}
/** 当たる点（組の局所）: 子の右の手から、木刀の CLASH の所。 */
const clashOf = (hand, aim, size) => {
  const dx = aim[0] - hand[0],
    dy = aim[1] - hand[1],
    l = CLASH * size;
  return [aim[0], aim[1], hand[2] + Math.sqrt(Math.max(0.01, l * l - dx * dx - dy * dy))];
};
export function uchikomi(path, t) {
  const g = path.game,
    u = mod(t, UCHI),
    seed = Math.floor(t / UCHI) + g.id,
    kid = g.kid ?? 0.72; // 子の背丈の比
  if (path.gear === 'mimamoru') return mimamoru(path, t, u);
  const q = koAt(u, kid, seed),
    side = 1; // 親は、子の右へ回る
  const { z: zHit, hand: HAND, X, oya } = meeting(kid, q.aim, q.size);
  const fix = span(u, FIX[0], FIX[1], 0.9); // 直されている割合
  if (path.gear !== 'uke') {
    // ---- 子 ----
    const k = path.k,
      m = at(g, q.pos[0], q.pos[1], 0);
    Object.assign(m, { feet: q.f.feet, speed: q.f.speed, drop: 0.03 });
    const s = q.s;
    // 直されながら、ゆっくり 2 度振る
    const slow = u > FIX[0] + 3 && u < FIX[1] ? slowAt(u, k) : null;
    let tool;
    if (slow != null) {
      tool = wield(m, slow, k, q.size);
    } else {
      const local = toLocal(X, [0, zHit], 0), // 打つ所（打つ瞬間の子の局所）
        hit = { kind: 'bokuto', scale: q.size, p: HAND, grips: [0, -BOKUTO], name: '木刀', ...aimTo(HAND, plus3(local, [0, 0.016, -0.016])) },
        rest = sword(CHUDAN, k, q.size),
        top = sword([0.05 * Math.sign(q.aim[2]), ...jodan(k).slice(1, 4), -0.5 * q.aim[2], 0, 0, 0], k, q.size);
      const raise = smooth((s + RAISE) / 0.5),
        cut = strike(s / HIT),
        back = smooth((s - HIT - 0.72) / 0.6), // 下がりながら、構えに戻す（受けた木刀の下へ、すり抜けない）
        jolt = ring(s - HIT, 0.07, 7, 11);
      if (s < -RAISE || s > HIT + 1.35) tool = rest;
      else if (s < 0) tool = arcTo(rest, top, raise);
      else if (s < HIT) tool = arcTo(top, hit, cut);
      else tool = arcTo(jolted(hit, jolt), rest, back);
      m.tools = [tool];
      m.arms = twoHands(tool, BOKUTO * q.size);
      m.stoop = 0.03 - 0.07 * raise * (s < 0 ? 1 : 0) + 0.12 * (s >= 0 ? cut * (1 - back) : 0);
      m.nod = -0.32;
      m.drop = 0.03 + 0.02 * (s > 0 ? 1 - back : 0);
    }
    // 直されている間と、終わりの礼
    const hear = span(u, FIX[0] + 0.2, FIX[0] + 3.2, 0.5) + span(u, FIX[1] - 1.6, FIX[1] + 1.4, 0.5);
    m.look = -0.75 * hear;
    m.nod += -0.4 * hear + 0.8 * beat(u, FIX[0] + 2.2, 0.35) + 0.8 * beat(u, FIX[1] + 0.4, 0.35);
    const rei = span(u, 40.2, 43.2, 0.7);
    m.bow = 1.7 * rei;
    if (rei > 0 || (u > 34 && u < 45)) {
      const low = smooth((u - 38.6) / 0.9) * (1 - smooth((u - 43.6) / 0.9));
      if (low > 0) {
        tool = lowerBy(sword(CHUDAN, k, q.size), k, q.size, low);
        m.tools = [tool];
        m.arms = { [-1]: { to: tool.p }, 1: { p: up(DOWN[1], k), to: tool.p.map((c, i) => c - BOKUTO * q.size * tool.d[i]), k: 1 - smooth(low / 0.35) } };
        // 礼で上体を倒しても、木刀は手と一緒に動く
      }
    }
    m.utsu = since(u, UCHI_HITS, 1);
    m.fumikomu = since(u, q.f.step, 0.8);
    return m;
  }
  // ---- 親（受ける側）----
  const k = path.k,
    face = Math.PI,
    f = okuri(chichiMoves().map(([a, b, [x, z]]) => [a, b, [x, -z]]), u, face, k, { fore: 0.17 * k, turn: 0.12 });
  // 子のそばへ歩いて行き、直して、戻る
  const home = oya,
    beside = [-0.44 * side, -APART - 0.1],
    way = [home, [-0.72 * side, 0.35], [-0.9 * side, -0.55], beside],
    go = 3.0,
    out0 = 15.1,
    back0 = FIX[1] + 0.6;
  let m;
  if (u > out0 && u < out0 + go) m = Object.assign(walk(g, way, (u - out0) / go, go), { chat: 1 });
  else if (u > back0 && u < back0 + go) m = Object.assign(walk(g, [...way].reverse(), (u - back0) / go, go), { chat: 1 });
  const near = u >= out0 + go && u <= back0; // 子の脇にいる
  const RAD = Math.PI / 180,
    yawOf = (a) => g.turn * RAD - a;
  if (m) {
    // 歩き始めと終わりで、向きを混ぜる
    const w = u < back0 ? u - out0 : u - back0,
      from = u < back0 ? yawOf(face) : yawOf(0.35),
      to = u < back0 ? yawOf(0.35) : yawOf(face);
    m.yaw = turnTo(turnTo(from, m.yaw, smooth(w / 0.8)), to, smooth((w - go + 0.9) / 0.9));
  } else if (near) m = at(g, beside[0], beside[1], 0.35 * side);
  else m = Object.assign(at(g, oya[0] + f.x, oya[1] + f.z, face), { feet: f.feet, speed: f.speed });
  const pos = near ? beside : [oya[0] + f.x, oya[1] + f.z],
    carry = smooth((u - 14.3) / 0.9) * (1 - smooth((u - back0 - go - 0.3) / 0.9)); // 木刀を下ろして提げている割合
  // 受け: 腰を落とし、切先を右の上へ寝かせて、子の木刀を、鎬のまん中で受ける
  const Xl = toLocal(X, [oya[0], oya[1] - 0.12], face),
    dir = aimTo([0, 0, 0], [-0.88, 0.32 + 0.35 * Math.abs(q.aim[2]), 0.3]).d,
    hand = Xl.map((v, n) => v - CATCH * dir[n] + [0, -0.012, -0.012][n]),
    guard = { kind: 'bokuto', scale: 1, p: hand, grips: [0, -BOKUTO], name: '木刀', ...aimTo(hand, plus3(hand, dir), [0, 0.6, 1]) },
    rest = sword(CHUDAN, k, 1),
    s = q.s,
    take = s > -0.62 && s < 1.7 ? smooth((s + 0.6) / 0.5) * (1 - smooth((s - HIT - 0.95) / 0.55)) : 0;
  let tool = arcTo(rest, guard, take);
  if (s > HIT) tool = jolted(tool, -ring(s - HIT, 0.035, 7, 11));
  tool = lowerBy(tool, k, 1, carry);
  m.tools = [tool];
  const lh = tool.p.map((c, i) => c - BOKUTO * tool.d[i]);
  m.arms = { [-1]: { to: tool.p }, 1: { p: up(DOWN[1], k), to: lh, k: 1 - smooth(carry / 0.35) } };
  if (!m.stride) {
    const low = clamp((1.32 - Xl[1]) / 0.4); // 相手が小さいほど、腰を落とす
    m.drop = 0.03 * (1 - carry) + 0.05 * take * low;
    m.stoop = 0.03 + (0.05 + 0.12 * low) * take;
    m.twist = 0.16 * take;
  }
  // 顔: 向き合う間は子を、そばでは子の手もとを見る。歩く間は行く手（移り変わりは、なだらかに）
  const by = smooth((u - out0 - go) / 0.5) * (1 - smooth((u - back0 + 0.5) / 0.5)),
    apart = 1 - smooth((u - out0 + 0.5) / 0.5) + smooth((u - back0 - go) / 0.5);
  lookAt(m, pos, near ? 0.35 * side : face, near ? [0, q.pos[1] + 0.35] : q.pos, Math.max(by, apart));
  m.nod = 0.35 + 0.5 * beat(u, 13.2, 0.35) + 0.4 * beat(u, 14.0, 0.35);
  if (near) {
    // 左の手を、子の握りに添える。言い聞かせ、2 度、一緒に振る
    const v = u - out0 - go,
      hold = smooth((v - 1.1) / 0.8) * (1 - smooth((u - FIX[1] + 1.5) / 0.7)),
      pat = span(u, FIX[1] - 1.2, FIX[1] + 0.4, 0.4), // 肩をたたく
      kids = u > FIX[0] + 3 && u < FIX[1] ? sword(slowAt(u, kid), kid, q.size) : sword(CHUDAN, kid, q.size),
      at0 = toLocal([kids.p[0] - 0.035, kids.p[1] + 0.055, q.pos[1] + kids.p[2] - 0.01], beside, 0.35 * side),
      shoulder = toLocal([-0.12 * kid, 1.27 * kid + 0.02 + 0.03 * Math.abs(Math.sin((u - FIX[1]) * 7)), q.pos[1] - 0.02], beside, 0.35 * side);
    m.arms[1] = { p: up(DOWN[1], k), to: blend(at0, shoulder, pat), k: Math.max(hold, pat) };
    const far = Math.hypot(at0[0] - 0.174, at0[1] - 1.21, at0[2]);
    m.stoop = 0.1 + hold * clamp((far - 0.42) * 1.5, 0, 0.42);
    m.dip = hold * clamp((1.0 - at0[1]) * 0.18, 0, 0.09) || undefined;
    m.nod = 0.5 - 0.3 * m.stoop + 0.5 * beat(u, FIX[0] + 1.4, 0.4) + 0.5 * beat(u, FIX[1] + 0.2, 0.4);
    m.sway = 0;
  }
  const rei = span(u, 40.4, 43, 0.7);
  m.bow = 0.7 * rei;
  m.utsu = null; // 当たった音は、打つ側の値だけを使う
  return m;
}
const plus3 = (a, b) => a.map((v, n) => v + b[n]);
/** 点 to へ先を向けた木刀の向き。above は峰の向き。 */
function aimTo(p, to, above = [0, 1, 0]) {
  const l = Math.hypot(...to.map((v, n) => v - p[n])),
    d = to.map((v, n) => (v - p[n]) / l),
    h = d.reduce((s, v, n) => s + v * above[n], 0),
    y = above.map((v, n) => v - h * d[n]),
    e = Math.hypot(...y);
  return { d, y: y.map((v) => v / e) };
}
/** 2 つの構えの間を、切先が弧を描いて移る（向きは、横の軸のまわりに回す）。 */
export function arcTo(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return { ...b };
  const rise = (d) => Math.atan2(d[1], d[2]),
    yaw = (d) => Math.asin(clamp(d[0], -1, 1));
  // 仰ぎ角（0 = 前・90 度 = 上・それより大きいと後ろ）と、左右の傾きで混ぜる
  let ra = rise(a.d),
    rb = rise(b.d);
  if (ra < -1.6) ra += 2 * Math.PI;
  if (rb < -1.6) rb += 2 * Math.PI;
  const r = mix(ra, rb, k),
    s = mix(yaw(a.d), yaw(b.d), k),
    d = [Math.sin(s), Math.sin(r) * Math.cos(s), Math.cos(r) * Math.cos(s)],
    n = [0, Math.cos(r), -Math.sin(r)], // 傾き 0 のときの峰
    // それぞれの構えの、峰のひねり
    twist = (q, rr) => {
      const base = [0, Math.cos(rr), -Math.sin(rr)],
        side = [q.d[1] * base[2] - q.d[2] * base[1], q.d[2] * base[0] - q.d[0] * base[2], q.d[0] * base[1] - q.d[1] * base[0]];
      return Math.atan2(q.y.reduce((s, v, i) => s + v * side[i], 0), q.y.reduce((s, v, i) => s + v * base[i], 0));
    },
    ta = twist(a, ra),
    tb = twist(b, rb),
    tw = ta + wrap(tb - ta) * k,
    x = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]],
    xl = Math.hypot(...x) || 1;
  let y = n.map((v, i) => v * Math.cos(tw) + (x[i] / xl) * Math.sin(tw));
  const h = y.reduce((s, v, i) => s + v * d[i], 0);
  y = y.map((v, i) => v - h * d[i]);
  const yl = Math.hypot(...y) || 1;
  return { ...b, p: blend(a.p, b.p, k), d, y: y.map((v) => v / yl) };
}
/** 当たった勢いで、切先が a だけ跳ねる。 */
function jolted(q, a) {
  if (!a) return q;
  const r = Math.atan2(q.d[1], q.d[2]) + a,
    s = Math.asin(clamp(q.d[0], -1, 1));
  return { ...q, d: [Math.sin(s), Math.sin(r) * Math.cos(s), Math.cos(r) * Math.cos(s)] };
}
/** 手を添えてもらいながらの、ゆっくりした 2 度の振り。 */
function slowAt(u, k) {
  const v = u - FIX[0] - 3,
    TOP = jodan(k),
    END = [0, 0.96, 0.3, 0.2, 0, 0, 0.07, 0.1];
  return keyed([[0, CHUDAN], [0.6, CHUDAN], [2.3, TOP], [2.9, TOP], [4.3, END], [5.0, END], [6.5, TOP], [7.0, TOP], [8.2, END], [9.2, CHUDAN]], v);
}
/** 縁や庭の隅で見ている母（きょうだい）。打つたびに小さくうなずき、直される間は、身を乗り出す。 */
function mimamoru(path, t, u) {
  const g = path.game,
    [x, y, yaw] = path.home,
    m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0.1, bow: 0, gesture: 0 };
  const w = span(u, FIX[0], FIX[1], 1);
  for (const s of UTI) m.nod += 0.45 * beat(u, s + 0.5, 0.35);
  m.look = 0.16 * Math.sin(t * 0.6 + g.id) - 0.12 * w;
  m.stoop = 0.03 + 0.05 * w + 0.02 * Math.sin(t * 0.4);
  m.gesture = 0.45 * span(u, 33.6, 37, 0.7) + 0.2 * beat(u, UTI[2] + 0.7, 0.6);
  m.nod += 0.6 * beat(u, 34.6, 0.4) + 0.5 * beat(u, 41.8, 0.5);
  if (path.lift) Object.assign(m, { stance: path.stance ?? 'seiza', depth: 1 });
  m.free = 0.25;
  return m;
}
export const KEN = { suburi, uchikomi };
