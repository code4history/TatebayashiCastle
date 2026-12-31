// 城の手仕事: 塩硝の調合・武具の手入れ・籾蔵の積みかえ（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py、道具は people_shiro_shigoto_props.js。
//
// もとの記録は、塩硝が『館林実記』の「塩硝調合所」「塩硝蔵番人小屋」と寺島家の図、武具蔵と籾蔵は秋元図の建物だけ。だれが・何人で・どんな手順で、は演出。
//
//   塩硝（ensho）  tsuku 石臼を搗く 2 人（1.5 秒に 1 打ち。半拍ずれて交互。12 打ちで、ひと息）・furui ふるいにかける人・ban 六尺棒の番人
//   武具（bugu）   yari 槍の穂を拭う・tsuru 弓の弦を張り替える（春・秋・冬）／hosu 綱に干す 2 人（夏）・gusoku 具足の紐を直す・hakobu 具足櫃を運ぶ・aratame 帳面で改める役人
//   籾蔵（momi）   hakobu 俵を運ぶ 2 人（出す → 風を通す → 戻す）・tsumu 積む人・sashi 刺しで籾を見る人・aratame 帳面の役人
//
// 音の部品へ渡す値（「それからの秒」）: ton（杵が臼に落ちる）・sara（ふるい）・don（俵を下ろす）
import { BROW, DOWN, at, beat, blend, clamp, doorway, gaze, lengthOf, mix, mod, seen, since, smooth, span, speak, staged, stay, stroll, toward, track, unit, up } from './people_shiro_shigoto_kata.js';
import { TAWARA } from './people_shiro_shigoto_kome.js';

const PI = Math.PI;
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });
const brow = (k, u, w, side = -1) => ({ p: up(DOWN[side], k), to: up([-side * BROW[0] + 0.05 * Math.sin(4.3 * u), BROW[1], BROW[2]], k), k: w });
const LAP = (s, k) => [s * 0.11 * k, 0.262 * k, 0.2 * k];

// ================================================================ 塩硝の調合
export const ENSHO = { beat: 1.5, strokes: 12, rest: 8, kine: 1.25, usu: 0.34, rim: 0.56 }; // 1 打ちの秒・ひと続きの数・ひと息の秒・杵の長さ・臼の底と縁の高さ
const BOUT = ENSHO.beat * ENSHO.strokes + ENSHO.rest;
/** 杵の下の端の高さ（臼の底からの持ち上げ）。p は 1 打ちの中の割合（0 = 落ちた瞬間）。 */
export const kineAt = (p) => (p < 0.55 ? 0.62 * smooth(p / 0.55) : 0.62 * (1 - ((p - 0.55) / 0.45) ** 2));
function tsuku(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    [x, z] = g.tatsu[n],
    usu = g.usu[n],
    m = at(g, x, z, toward([x, z], usu)),
    { here } = seen(g, m),
    T = 2 * BOUT,
    v = mod(t + n * ENSHO.beat * 0.5, T), // 2 人は、半拍ずれる
    bout = Math.floor(v / BOUT),
    w = v - bout * BOUT,
    working = w < ENSHO.beat * ENSHO.strokes,
    p = working ? mod(w, ENSHO.beat) / ENSHO.beat : 0,
    r = working ? 0 : w - ENSHO.beat * ENSHO.strokes,
    lift = working ? kineAt(p) : 0,
    foot = here([usu[0], ENSHO.usu + lift, usu[1]]), // 杵の下の端
    A = hands(k),
    grip = (h) => [foot[0], foot[1] + h, foot[2]];
  A[-1] = { to: grip(0.78) };
  A[1] = { to: grip(0.52) };
  m.stoop = 0.1 + 0.24 * (1 - lift / 0.62);
  m.dip = 0.05 * (1 - lift / 0.62);
  m.nod = 0.3;
  m.kine = { foot };
  if (!working) {
    // ひと息: 杵を臼に立てて、額をぬぐう。0 番の人は、2 度めに、腰の煙管に手をやって、番人に止められる
    const wipe = span(r, 0.8, 3.6, 0.6);
    if (wipe > 0) A[-1] = { ...brow(k, r, wipe), p: undefined, to: blend(grip(0.78), up([BROW[0], BROW[1], BROW[2]], k), wipe) };
    m.stoop = 0.34 - 0.24 * span(r, 0, ENSHO.rest, 0.7) - 0.06 * span(r, 0.6, ENSHO.rest - 0.8, 0.8); // 臼から身を起こし、終わりに、また構える
    if (n === 0 && bout === 1) {
      const out = span(r, 3.9, 6.6, 0.6); // 煙管を出しかける
      if (out > 0) A[-1] = { to: blend(grip(0.78), [-0.16 * k, 1.02 * k, 0.26 * k], out) };
      m.kiseru = r > 4.3 && r < 6.3 ? 1 : 0;
      m.look = -0.8 * span(r, 5.2, 7.2, 0.5); // 番人のほうを見て
      m.bow = 0.5 * beat(r, 6.7, 0.7); // 頭を下げる
    }
  }
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  m.ton = working ? p * ENSHO.beat : null;
  return m;
}
function furui(path, t) {
  const g = path.game,
    k = path.k,
    bon = g.bon,
    home = [bon[0], bon[1] + 0.66],
    m = at(g, ...home, PI),
    { here } = seen(g, m),
    u = mod(t, 16),
    shake = span(u, 1, 9.5, 0.6),
    x = 0.07 * Math.sin(2 * PI * 2.4 * u) * shake,
    scoop = span(u, 10.5, 14.5, 0.8), // ふるった粉を、手桶へ移す
    c = here([bon[0], 0.44, bon[1]]),
    oke = here([g.oke[0], 0.5, g.oke[1]]),
    mid = blend(c, [oke[0] * 0.8, oke[1], c[2]], scoop * (u < 12.5 ? smooth((u - 10.5) / 1.6) : 1 - smooth((u - 12.6) / 1.6)) / Math.max(scoop, 0.01));
  Object.assign(m, { stance: 'crouch', depth: 0.9 });
  m.arms = { [-1]: { to: [mid[0] - 0.2 + x, mid[1], mid[2]] }, 1: { to: [mid[0] + 0.2 + x, mid[1], mid[2]] } };
  m.stoop = 0.1;
  m.nod = 0.4;
  m.look = 0.5 * span(u, 11.5, 13.5, 0.6);
  Object.assign(m, { hold: 1, free: 0 });
  m.furui = { p: [mid[0] + x, mid[1], mid[2]], tilt: 0.9 * span(u, 12, 13.4, 0.4) };
  m.sara = shake > 0.9 ? mod(u, 1 / 2.4) : null;
  return m;
}
/** 番人。持ち場と見廻りの先を行き来し、搗く人が煙管を出しかけると、止めに来る。 */
function enshoBan(path, t) {
  const g = path.game,
    k = path.k,
    [home, far] = g.ban,
    T = 2 * BOUT,
    v = mod(t, T),
    stop = BOUT + ENSHO.beat * ENSHO.strokes + 4.4, // 0 番の人が、煙管を出す時刻
    near = [g.tatsu[0][0] + 0.9, g.tatsu[0][1] + 1.25],
    aH = toward(home, g.usu[1]),
    aN = toward(near, g.tatsu[0]),
    walk = lengthOf([home, far]) / 0.8,
    stages = [
      // 止めに行った先から、持ち場へ戻る（前の巡りの続き）
      [-1e9, stay(g, near, aN)],
      [2.8, stroll(g, [near, home], aN, aH, 3)],
      [5.8, stay(g, home, aH)],
      [9, stroll(g, [home, far], aH, toward(far, g.usu[0]), walk)],
      [9 + walk, stay(g, far, toward(far, g.usu[0]))],
      [16 + walk, stroll(g, [far, home], toward(far, g.usu[0]), aH, walk)],
      [16 + 2 * walk, stay(g, home, aH)],
      [stop, stroll(g, [home, near], aH, aN, 2.4)],
      [stop + 2.4, stay(g, near, aN)],
    ],
    m = staged(stages, v),
    A = hands(k),
    e = mod(v - stop, T),
    halt = span(e, 1.2, 5.6, 0.6); // 左の手のひらを出して、止める
  // 六尺棒は、右の手で突いて持つ
  A[-1] = { p: up([-0.27, 1.05, 0.17], k) };
  m.bo = { p: up([-0.27, 1.05, 0.17], k) };
  if (halt > 0) A[1] = { p: up(DOWN[1], k), to: [0.16 * k, 1.2 * k, 0.46 * k], k: halt };
  m.look = (m.look ?? 0) + 0.35 * Math.sin(0.31 * t) * (1 - halt) + 0.5 * halt * Math.sin(5 * e) * span(e, 2.6, 4.6, 0.4); // 首を横に振る
  m.nod = speak(e, 2.2, 4.8) + 0.1;
  Object.assign(m, { arms: A, free: 0.3 });
  return m;
}

// ================================================================ 武具の手入れ
/** 座って、膝の前の物に、両手を使う人。work(u, k) は、右・左の手の行き先（人の局所）を返す。 */
function seated(g, [x, z], a, k) {
  const m = at(g, x, z, a);
  Object.assign(m, { stance: 'seiza', depth: 1, hold: 1, free: 0 });
  return m;
}
/** 槍の穂を拭う: 膝の前に、槍掛けに渡した槍。左の手で柄を押さえ、右の手の布で、穂を根から先へ拭う。 */
function yari(path, t) {
  const g = path.game,
    k = path.k,
    m = seated(g, g.za[0], toward(g.za[0], [0, 0]), k),
    u = mod(t, 22),
    rub = span(u, 1, 16, 0.8),
    s = 0.5 + 0.5 * Math.sin(2 * PI * 0.55 * u), // 穂の上の行き来
    blade = [-0.52 - 0.2 * s, 0.4, 0.47], // 穂は、人の右の前
    look = span(u, 16.6, 21, 0.8); // 穂を立てて、光にかざして見る
  m.arms = { [-1]: { to: blend(LAP(-1, k), [blade[0], blade[1] + 0.03, blade[2]], rub) }, 1: { to: [0.2, 0.41, 0.47] } };
  m.stoop = 0.2 * rub + 0.05;
  m.nod = 0.4 * rub - 0.2 * look;
  m.look = -0.45 * rub;
  m.yari = { p: [0.2, 0.38, 0.47], d: unit([-1, 0.25 * look, 0]) };
  m.nuno = rub > 0.5 ? 1 : 0;
  return m;
}
/** 弓の弦を張り替える: 弓を膝の前に寝かせ、上の弭に弦の輪を掛け直し、弓を起こして、張りを確かめる。 */
function tsuru(path, t) {
  const g = path.game,
    k = path.k,
    m = seated(g, g.za[1], toward(g.za[1], [0, 0]), k),
    u = mod(t, 26),
    up_ = span(u, 15, 23, 1), // 弓を立てて、弦をはじく
    tip = [0.5, 0.3, 0.45],
    R = track([[0, LAP(-1, k)], [1.5, [0.38, 0.36, 0.45]], [12, [0.42, 0.36, 0.45]], [15.5, [-0.05, 0.62, 0.4]], [22.5, [-0.05, 0.62, 0.4]], [26, LAP(-1, k)]], u),
    L = track([[0, LAP(1, k)], [1.5, tip], [12, tip], [15.5, [0.12, 0.9, 0.36]], [22.5, [0.12, 0.9, 0.36]], [26, LAP(1, k)]], u),
    wind = span(u, 2, 12, 0.6);
  m.arms = { [-1]: { to: [R[0] + 0.03 * Math.cos(5 * u) * wind + 0.05 * beat(mod(u, 2.4), 1.2, 0.3) * up_, R[1] + 0.03 * Math.sin(5 * u) * wind, R[2]] }, 1: { to: L } };
  m.stoop = 0.22 * wind + 0.04;
  m.nod = 0.45 * wind + 0.1;
  m.look = 0.5 * wind;
  // 弓: 寝かせる（握りが膝の前、上の端が左）→ 立てる
  m.yumi = { p: blend([0.0, 0.3, 0.45], [0.12, 0.72, 0.36], up_), d: unit(blend([0, 1, 0.05], [-0.3, 0, 1], up_)), y: unit(blend([1, 0.02, 0], [0.05, 1, 0], up_)), draw: 0.12 * beat(mod(u, 2.4), 1.25, 0.25) * up_ };
  return m;
}
/** 具足の紐を直す: 具足櫃に掛けた具足に向かって座り、胴の紐を結び直す。 */
function gusoku(path, t) {
  const g = path.game,
    k = path.k,
    P = g.gusoku,
    a = toward(P, [0, 0]),
    m = seated(g, P, a, k),
    u = mod(t, 19),
    tie = span(u, 1, 13, 0.8),
    h = 0.56 + 0.12 * Math.sin(0.5 * u); // 結ぶ所（胴の紐）
  m.arms = { [-1]: { to: blend(LAP(-1, k), [-0.07 + 0.03 * Math.cos(4.4 * u), h + 0.03 * Math.sin(4.4 * u), 0.56], tie) }, 1: { to: blend(LAP(1, k), [0.07 - 0.03 * Math.cos(4.4 * u), h - 0.02 * Math.sin(4.4 * u), 0.56], tie) } };
  m.stoop = 0.16 * tie + 0.04 - 0.1 * span(u, 14, 18, 0.8);
  m.nod = 0.35 * tie - 0.15 * span(u, 14, 18, 0.8);
  m.gusoku = { at: [P[0] + 0.78 * Math.sin(a), P[1] + 0.78 * Math.cos(a)], a: a + PI };
  return m;
}
/** 具足櫃を、蔵から運んで来て下ろし、空身で戻る。 */
export const HITSU = 76;
function hitsu(path, t) {
  const g = path.game,
    k = path.k,
    way = g.hako,
    L = lengthOf(way),
    go = L / 0.85,
    back = L / 1.2,
    u = mod(t, HITSU),
    home = [...way].reverse(),
    aP = toward(way.at(-2), way.at(-1)),
    stages = [
      [0, () => Object.assign(at(g, ...way[0], 0), { hidden: true })],
      [4, stroll(g, way, toward(way[0], way[1]), aP, go)],
      [4 + go, stay(g, way.at(-1), aP)],
      [4 + go + 12, stroll(g, home, aP, toward(home.at(-2), home.at(-1)), back)],
      [4 + go + 12 + back, () => Object.assign(at(g, ...way[0], 0), { hidden: true })],
    ],
    m = doorway(g, staged(stages, u), [way[0]]),
    e = u - 4 - go, // 着いてからの秒
    A = hands(k),
    held = e < 0 ? 1 : 1 - smooth((e - 1) / 2), // 抱えている割合
    y = mix(0.2, 0.98, held) * k;
  if (!m.hidden && e < 3.4) {
    for (const s of [-1, 1]) A[s] = { to: [s * 0.25, y, 0.36 * k] };
    m.hitsu = { p: [0, y - 0.2, 0.36 * k] };
    m.stoop = 0.08 + 0.42 * (1 - held);
    m.dip = 0.14 * (1 - held);
    if (m.stride) m.pace = 0.9;
  } else if (!m.hidden && e < 4.4) {
    for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [s * 0.25, 0.2 * k, 0.36 * k], k: 1 - smooth((e - 3.4) / 0.9) }; // 手を離して、身を起こす
    m.stoop = 0.5 * (1 - smooth((e - 3.4) / 0.9));
    m.dip = 0.14 * (1 - smooth((e - 3.4) / 0.9));
  } else if (!m.hidden && e < 12) {
    const wipe = span(e, 4.4, 8.4, 0.6);
    if (wipe > 0) A[-1] = brow(k, e, wipe);
    m.nod = speak(e, 8.6, 11);
  }
  if (!m.hidden && e >= 3.4) m.oita = 1; // 櫃は、下ろした所に置いてある
  Object.assign(m, { arms: A, free: 0 });
  return m;
}
/** 帳面で改める役人: 左の手の帳面に、右の手の筆で付ける。相手を順に見る。 */
function aratame(path, t) {
  const g = path.game,
    k = path.k,
    P = g.aratame,
    see = g.gusoku ?? g.yama,
    m = at(g, P[0], P[1], toward(P, see)),
    u = mod(t, 24),
    write = span(u, 9, 16, 0.7),
    book = [0.1 * k, 1.06 * k, 0.3 * k];
  m.arms = { [-1]: { p: up([-0.16, 1.0, 0.3], k), to: [book[0] - 0.05 + 0.02 * Math.sin(7 * u) * write, book[1] + 0.06, book[2] + 0.01 - 0.008 * mod(u, 4)], k: write }, 1: { p: up([0.1, 1.06, 0.3], k) } };
  m.nod = 0.42 * write + 0.25 * beat(u, 6.5, 0.6) + speak(u, 18, 21);
  m.look = 0.55 * Math.sin((2 * PI * u) / 24) * (1 - write);
  m.stoop = 0.02;
  Object.assign(m, { hold: 1, free: 0.2 });
  m.cho = { p: book };
  return m;
}
/** 虫干し: 綱に掛けた旗と陣羽織のしわを、両手でのばしながら、綱に沿って移る。 */
function hosu(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    [a, b] = g.tsuna,
    dirA = toward(a, b),
    side = n ? 1 : -1, // 綱の、どちらの側に立つか
    u = mod(t + 9 * n, 36),
    w = 0.5 - 0.5 * Math.cos((2 * PI * u) / 36), // 綱の上の行き来
    f = mix(n ? 0.55 : 0.12, n ? 0.9 : 0.45, w),
    on = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f],
    P = [on[0] + side * 0.72 * Math.cos(dirA), on[1] - side * 0.72 * Math.sin(dirA)],
    face = dirA + (side > 0 ? PI / 2 : -PI / 2),
    m = at(g, P[0], P[1], face),
    v = (2 * PI) / 36,
    speed = 0.5 * Math.abs(Math.sin(v * u)) * lengthOf([a, b]) * (n ? 0.35 : 0.33) * v,
    smoothing = mod(u, 6);
  Object.assign(m, { travel: lengthOf([a, b]) * 0.34 * w, speed, stride: smooth(speed / 0.25) * 0.7 });
  const p3 = mod(smoothing, 3) / 3,
    h = 1.5 - 0.5 * smooth(p3 / 0.7) * (1 - smooth((p3 - 0.8) / 0.2)); // 上から下へ、なで下ろして、戻す
  m.arms = { [-1]: { to: [-0.2, h * k, 0.6] }, 1: { to: [0.2, h * k, 0.6] } };
  m.nod = -0.15 + 0.3 * (1.5 - h);
  m.stoop = 0.05;
  Object.assign(m, { hold: 1, free: 0 });
  return m;
}

// ================================================================ 籾蔵の積みかえ
/** 俵の山の、俵の置き所（山のまん中から [左, 高さ, 前]）。下の段 3 つ・上の段 3 つ。俵の軸は、左右。 */
export const MOMI = { n: 6, trip: 20, air: 34, idle: 16 };
const R = TAWARA.r;
export const slotAt = (i) => [0, R + 0.06 + (i >= 3 ? 2 * R * 0.9 : 0), (i % 3 - 1) * 2 * R * 1.03 + (i >= 3 ? R * 0.2 : 0)];
const MOMI_T = 2 * MOMI.n * MOMI.trip / 2 + MOMI.air + MOMI.idle;
/**
 * 籾蔵の時計。返すのは { out: 出しているか, count: 山にある俵の数, who: いま運んでいる人, s: その人の、1 往復の中の秒, bale: その俵の番号 }。
 * 2 人が、半往復ずれて、代わる代わる運ぶ（10 秒に 1 俵）。出し終えると、風を通す間（air）、戻し終えると、ひと休み（idle）。
 */
export function momiAt(t, n) {
  const half = MOMI.n * MOMI.trip / 2, // 6 俵を出す秒
    v = mod(t, MOMI_T),
    out = v < half + MOMI.air,
    w = out ? v : v - half - MOMI.air, // その段に入ってからの秒
    mine = w - n * MOMI.trip / 2, // 自分の時計
    trip = Math.floor(mine / MOMI.trip),
    s = mine - trip * MOMI.trip,
    busy = mine >= 0 && trip < MOMI.n / 2 && w < half + MOMI.trip,
    // 山の数: 置いた（出すとき）・取った（戻すとき）ぶん
    done = (k) => clamp(Math.floor((w - k * MOMI.trip / 2 - (out ? 9.2 : 8.4)) / MOMI.trip) + 1, 0, MOMI.n / 2),
    moved = done(0) + done(1);
  return { out, v, w, s: busy ? s : -1, bale: 2 * trip + n, count: out ? moved : MOMI.n - moved, airing: out && w > half, half };
}
function momiHakobu(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    q = momiAt(t, n),
    door = g.to,
    Y = g.yama,
    // 山の手前（戸口の側）に立って、山を向く
    stand = [Y[0] + (n ? 0.5 : -0.5), Y[1] - 1.05],
    a1 = 0,
    way = [door, [door[0] + (n ? 0.5 : -0.5), door[1] + 1.4], stand],
    home = [...way].reverse(),
    hid = () => Object.assign(at(g, ...door, 0), { hidden: true });
  if (q.s < 0) return hid();
  const s = q.s,
    m = doorway(g, staged([[0, stroll(g, way, 0, a1, 7.2)], [7.2, stay(g, stand, a1)], [11.2, stroll(g, home, a1, PI, 6.4)], [17.6, hid]], s), [door]),
    { here } = seen(g, m),
    A = hands(k),
    i = q.out ? q.bale : MOMI.n - 1 - q.bale, // 出すときは下から積み、戻すときは上から取る
    slot = slotAt(i),
    spot = [Y[0] + slot[0], slot[1], Y[1] + slot[2]],
    // 肩の上（1）〜 山の上（0）
    carried = q.out ? 1 - smooth((s - 7.6) / 1.8) : smooth((s - 8.2) / 1.8),
    loaded = q.out ? s < 9.4 : s > 8.2,
    reach = q.out ? span(s, 7.4, 10.4, 0.6) : span(s, 7.2, 10.2, 0.6);
  if (m.hidden) return m;
  // 手: 肩の俵を押さえる ↔ 山の俵の両端を持つ ↔ 下ろす。持ち替えるときに、跳ばない
  const R0 = here([spot[0] - 0.3, spot[1] + 0.12, spot[2]]),
    L0 = here([spot[0] + 0.3, spot[1] + 0.12, spot[2]]),
    hold = up([-0.3, 1.45, 0.31], k),
    off = q.out ? smooth((s - 9.4) / 0.9) : 1 - smooth((s - 7.2) / 0.9); // 山の俵から、手が離れている割合
  A[-1] = (q.out ? s < 9.4 : s >= 8.2) ? { p: hold, to: R0, k: 1 - carried } : { p: up(DOWN[-1], k), to: R0, k: 1 - off };
  A[1] = { p: up(DOWN[1], k), to: L0, k: q.out ? smooth((s - 7.8) / 1.2) * (1 - off) : (1 - off) * (1 - smooth((s - 9.4) / 0.9)) };
  if (loaded) {
    m.tawara = { kata: carried, oku: { p: spot, axis: [1, 0, 0] } };
    if (m.stride) m.pace = 0.88;
    m.stoop = 0.1;
  }
  m.stoop = (m.stoop ?? 0) + 0.4 * reach * clamp(1.2 - spot[1]);
  m.dip = 0.16 * reach * clamp(1.1 - spot[1]);
  m.nod = 0.15 + 0.2 * reach;
  Object.assign(m, { arms: A, free: 0 });
  m.don = q.out ? since(s, [9.2], 0.8) : null;
  return m;
}
/** 積む人: 置かれた俵を、両手で押して、そろえる。風を通す間は、腰を伸ばす。 */
function tsumu(path, t) {
  const g = path.game,
    k = path.k,
    Y = g.yama,
    P = [Y[0] + 1.25, Y[1] + 0.2],
    m = at(g, P[0], P[1], toward(P, Y)),
    { here } = seen(g, m),
    q = momiAt(t, 0),
    u = mod(q.w - 9.4, MOMI.trip / 2), // 俵が置かれてからの秒
    push = q.out && q.w > 9.4 && q.w < q.half + 3.4 ? span(u, 0.3, 2.8, 0.5) : 0, // 置かれた俵を、押してそろえる
    i = clamp(q.count - 1, 0, MOMI.n - 1),
    slot = slotAt(i),
    A = hands(k),
    end = here([Y[0] + TAWARA.half + 0.03, slot[1], Y[1] + slot[2]]);
  for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: [end[0] + s * 0.14, end[1] + 0.02, end[2] - 0.05 * beat(u, 11, 0.4)], k: clamp(push) };
  m.stoop = 0.35 * clamp(push) * clamp(1.25 - slot[1]) + 0.03;
  m.dip = 0.12 * clamp(push) * clamp(1 - slot[1]);
  if (q.airing) {
    const r = q.w - q.half,
      wipe = span(r, 3, 8, 0.6),
      hips = span(r, 9, 22, 1);
    if (wipe > 0) A[-1] = brow(k, r, wipe);
    if (hips > 0) for (const s of [-1, 1]) A[s] = { p: up(DOWN[s], k), to: up([s * 0.2, 0.95, -0.06], k), k: hips };
    m.stoop -= 0.08 * hips;
    m.look = 0.6 * span(r, 12, 20, 1.5);
    m.nod = speak(r, 13, 17);
  }
  Object.assign(m, { arms: A, free: 0.2 });
  m.yama = { count: q.count }; // 俵の山は、いつも居る、積む人の分として置く
  return m;
}
/** 刺しを入れて、籾を見る人: 風を通す間に、俵の小口へ刺しを入れ、抜いた籾を左の手のひらに受けて、見る。 */
function sashi(path, t) {
  const g = path.game,
    k = path.k,
    Y = g.yama,
    home = [Y[0] - 1.35, Y[1] + 0.9],
    near = [Y[0] - TAWARA.half - 0.62, Y[1] + 0.15],
    q = momiAt(t, 0),
    r = q.airing ? q.w - q.half : -1,
    aH = toward(home, Y),
    aN = toward(near, [Y[0], near[1]]),
    m = staged([[-1e9, stay(g, home, aH)], [2, stroll(g, [home, near], aH, aN, 2.6)], [4.6, stay(g, near, aN)], [MOMI.air - 4.4, stroll(g, [near, home], aN, aH, 2.8)], [MOMI.air - 1.6, stay(g, home, aH)]], r),
    { here } = seen(g, m),
    A = hands(k),
    u = mod(r - 5, 8),
    on = r > 5 && r < MOMI.air - 5,
    i = 3 + (Math.floor((r - 5) / 8) % 3), // 上の段の 3 俵を、順に
    slot = slotAt(i),
    hole = here([Y[0] - TAWARA.half - 0.02, slot[1], Y[1] + slot[2]]), // 俵の小口
    thrust = on ? span(u, 0.5, 3.0, 0.5) : 0,
    see = on ? span(u, 3.4, 7.4, 0.6) : 0,
    tip = blend(blend([-0.25 * k, 0.9 * k, 0.2 * k], [hole[0], hole[1], hole[2] + 0.12], thrust), [-0.08 * k, 1.08 * k, 0.3 * k], see),
    d = unit(blend([0.2, -0.2, 1], [0.6, -0.75, 0.3], see));
  A[-1] = { to: tip.map((v, n_) => v - d[n_] * 0.28) };
  A[1] = { p: up(DOWN[1], k), to: [0.07 * k, 1.0 * k, 0.32 * k], k: see }; // 左の手のひらに、籾を受ける
  m.sashi = { p: tip.map((v, n_) => v - d[n_] * 0.28), d };
  m.stoop = 0.3 * thrust * clamp(1.2 - slot[1]) + 0.06 * see;
  m.nod = 0.25 * thrust + 0.5 * see;
  m.momi = see > 0.6 ? 1 : 0;
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  return m;
}

const ENSHO_YAKU = { tsuku, furui, ban: enshoBan },
  BUGU_YAKU = { yari, tsuru, gusoku, hakobu: hitsu, aratame, hosu },
  MOMI_YAKU = { hakobu: momiHakobu, tsumu, sashi, aratame };
export const TE_KINDS = {
  ensho: (path, t) => ENSHO_YAKU[path.yaku](path, t),
  bugu: (path, t) => BUGU_YAKU[path.yaku](path, t),
  momi: (path, t) => MOMI_YAKU[path.yaku](path, t),
};
void gaze;
