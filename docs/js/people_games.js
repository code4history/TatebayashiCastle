// 子どもの遊びの動き（演出。遊びの種類は、江戸期の子ども絵などによる。館林の記録によるものではない）。three.js に頼らない。
//   相撲・いも虫ごろごろ・あやとり・火消しごっこ・ままごと・きさごはじき・水鉄砲・凧揚げ・羽根つき
// どこにいるかと姿は、時刻だけで決まる（同じ組の子は、同じ時計で動く）。勝ち負け・打ち損じは、回ごとに変わる（hash）。
//
// path.game = { kind, id: 組の番号, c: [東, 北] 遊びのまん中, order: 順, turn: 向き（度）, … }（model3d/people_play.py）。
// path.k は子の背丈の比、path.home は [東, 北, 向き]。座標は現地（x = 東・y = 北）、向きは北から時計回り（ラジアン）。
import { EXTRA } from './people_extra.js';
import { KOTO, kotoAt } from './people_koyomi.js';
import { YUKI, yukiAt } from './people_snow.js';
import { TOMARI, tomariAt } from './people_still.js';
import { clock } from './people_town.js';
import { windAt } from './wind.js';

/** 風の時計（main.js の weather.clock）と、人の時計の差。木や暖簾と同じ突風が、凧にも来るように、People が毎こま入れる。 */
export const air = { shift: 0 };
const TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mod = (x, n) => ((x % n) + n) % n;
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;
/** 回ごとに変わる、決まった数（0〜1）。 */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const toward = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const step = (p, yaw, far) => [p[0] + Math.sin(yaw) * far, p[1] + Math.cos(yaw) * far];
/** 体の向き yaw の人が点 q を見るときの、首の角度（左が正）。 */
const gaze = (p, yaw, q, most = 0.95) => Math.max(-most, Math.min(most, -wrap(toward(p, q) - yaw)));

const still = (x, y, yaw) => ({ x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 0, look: 0, nod: 0, bow: 0, gesture: 0 });
// 両手の行き先（体の座標。身長比 × 背丈）。w は、基準の手（しぐさの形）から、どれだけ動かすか
const both = (k, [x, y, z], w = 1) => ({ [-1]: { p: [-x * k, y * k, z * k], w }, 1: { p: [x * k, y * k, z * k], w } });

// 尻もち（people_motion.js の「ぶつかったあとの動き」と同じ形）。t は、ついてからの秒
function tumble(m, t, k) {
  const up = 0.66 * k,
    down = smooth(t / 0.28) * (1 - smooth((t - 1.7) / 0.8));
  if (down > 0.02) {
    m.stance = 'sit';
    m.seat = Math.round((up + (0.06 - up) * down) * 50) / 50;
  }
  return down;
}

// ---- 相撲 ----
const BOUT = 27, // 1 番の秒
  MEET = 4.3, // 立ち合って、組むころ
  RING = 1.4; // 土俵の半径（street_props.js の makeDohyo）
/** 1 番の筋書き: 勝つ方・組んでいる長さ・組んだ 2 人のまん中と向き。 */
function bout(g, t) {
  const n = Math.floor(t / BOUT),
    u = t - n * BOUT,
    h = (k) => hash(g.id * 17.3 + n * 5.7 + k);
  const win = h(1) < 0.5 ? 0 : 1,
    end = 10.5 + 4 * h(2);
  const turn = g.turn * RAD;
  // 組んでいる間の、2 人のまん中（土俵のまん中から）と、0 番の子のいる向き
  const pair = (v) => {
    const q = v - MEET,
      f = smooth(q / 1.4);
    return {
      c: [0.4 * f * Math.sin(0.9 * q + 6 * h(4)), 0.4 * f * Math.sin(1.27 * q + 6 * h(5))],
      a: turn + f * (0.7 * Math.sin(0.62 * q) + 1.6 * (h(6) - 0.5) * clamp(q / 6)),
      gap: 0.185 + 0.022 * f * Math.sin(3.4 * q),
    };
  };
  return { n, u, win, end, turn, pair };
}
function sumo(path, t) {
  const g = path.game,
    k = path.k,
    b = bout(g, t),
    { u, end, turn } = b;
  const me = g.order,
    sign = me ? -1 : 1,
    lost = b.win !== me;
  const home = step(g.c, turn, sign * 1.05),
    facing = turn + (me ? 0 : Math.PI); // まん中を向く
  const m = still(home[0], home[1], facing);
  // 勝った方・負けた方の、終わりの場所
  const last = b.pair(end),
    out = last.a + (b.win ? 0 : Math.PI), // 押し出す向き（勝った子 → 負けた子）
    along = last.c[0] * Math.sin(out) + last.c[1] * Math.cos(out),
    side = [last.c[0] - along * Math.sin(out), last.c[1] - along * Math.cos(out)];
  const rim = Math.sqrt(Math.max(0.2, RING * RING - side[0] ** 2 - side[1] ** 2)); // その向きの、輪まで
  const goal = lost ? rim + 0.42 : rim - 0.3;
  const finish = [g.c[0] + side[0] + goal * Math.sin(out), g.c[1] + side[1] + goal * Math.cos(out)];
  const held = smooth((u - MEET + 0.25) / 0.35) * (1 - smooth((u - end - 1.25) / 0.3)); // 組んでいる割合
  if (u < MEET) {
    // 礼 → しゃがんで仕切る → 立ち合い
    const low = smooth((u - 1.5) / 0.7) * (1 - smooth((u - 3.45) / 0.35));
    m.bow = 1.5 * smooth((u - 0.3) / 0.35) * (1 - smooth((u - 1.0) / 0.35));
    if (low > 0.02) [m.stance, m.depth] = ['crouch', 0.8 * low];
    const rush = smooth((u - 3.55) / (MEET - 3.55)),
      gap = b.pair(MEET).gap,
      d = mix(1.05, gap, rush);
    [m.x, m.y] = step(g.c, turn, sign * d);
    m.travel = 1.05 - d;
    m.stride = Math.sin(Math.PI * rush);
    m.speed = m.stride * 1.2;
    m.arms = both(k, blend([0.24, 0.75, 0.08], [0.16, 0.93, 0.33], low), 1 - held);
  } else if (u < end + 1.5) {
    // 組んで押し合い、片方が輪の外へ出る
    const p = b.pair(Math.min(u, end)),
      push = smooth((u - end) / 1.5);
    const a = [g.c[0] + p.c[0] + sign * p.gap * Math.sin(p.a), g.c[1] + p.c[1] + sign * p.gap * Math.cos(p.a)];
    [m.x, m.y] = blend(a, finish, push);
    m.yaw = p.a + (me ? 0 : Math.PI);
    // 押される方は、後ろ向きに足を運ぶ
    m.travel = (lost ? -1 : 1) * 1.5 * push + 0.12 * Math.sin(3.4 * (u - MEET));
    m.stride = 0.35 + 0.65 * Math.sin(Math.PI * push);
    m.speed = 0.4 + 1.6 * m.stride;
    m.stoop = 0.1 * Math.sin(3.4 * (u - MEET)) * (me ? 1 : -1) + 0.12 * push * (lost ? -1.6 : 1);
    m.roll = 0.05 * Math.sin(2.1 * (u - MEET) + me);
    if (held < 1) m.arms = both(k, lost ? [0.42, 1.05, 0.12] : [0.24, 0.9, 0.3], 1 - held);
  } else {
    // 負けた方は尻もち、勝った方は両手を上げる。それから、もとの所へ戻って向かい合う
    const v = u - end - 1.5;
    const back = smooth((v - 3.0) / 2.6),
      way = toward(finish, home),
      face = last.a + (me ? 0 : Math.PI);
    [m.x, m.y] = blend(finish, home, back);
    const far = Math.hypot(home[0] - finish[0], home[1] - finish[1]);
    m.travel = far * back;
    m.stride = smooth(Math.min(back, 1 - back) * 7) * clamp(far);
    m.speed = m.stride;
    m.yaw = face + wrap(way - face) * smooth((v - 2.6) / 0.6);
    m.yaw += wrap(facing - m.yaw) * smooth((v - 5.3) / 0.8);
    let arms = [0.24, 0.75, 0.08];
    // 押し合いの終わりの傾きから、起き上がる
    const ease = smooth(v / 0.4),
      q = end + 1.5 - MEET,
      was = 0.1 * Math.sin(3.4 * q) * (me ? 1 : -1) + 0.12 * (lost ? -1.6 : 1);
    m.roll = 0.05 * Math.sin(2.1 * q + me) * (1 - ease);
    if (lost) {
      const down = tumble(m, v, k);
      m.stoop = mix(was, -0.2 - 0.2 * down, ease);
      arms = blend(arms, [0.3, 0.72, -0.12], down);
      m.nod = 0.6 * smooth((v - 0.5) / 0.4) * (1 - smooth((v - 2) / 0.5));
    } else {
      const cheer = smooth(v / 0.3) * (1 - smooth((v - 2.0) / 0.5));
      arms = blend(arms, [0.27, 1.75, 0.08], cheer);
      m.hop = 0.05 * cheer * Math.abs(Math.sin(v * 7));
      m.stoop = mix(was, -0.24, ease);
      m.look = 0.4 * cheer;
    }
    m.arms = both(k, arms);
  }
  if (!m.stoop && held < 1) m.stoop = -0.22 * (1 - held); // 組むとき用に前へ倒れた形を、立っている間は起こす
  return m;
}
/** 相撲を見る子。取り組みのまん中を目で追い、押し出す所で立ち上がったり、手を上げたりする。 */
function watcher(path, t) {
  const g = path.game,
    k = path.k,
    { u, end, pair } = bout(g, t),
    [x, y, yaw] = path.home;
  const m = still(x, y, yaw),
    me = g.order,
    p = pair(Math.max(MEET, Math.min(u, end))),
    seen = [g.c[0] + p.c[0], g.c[1] + p.c[1]];
  m.look = gaze([x, y], yaw, seen, 0.7);
  const hot = smooth((u - end + 0.4) / 0.4) * (1 - smooth((u - end - 3.2) / 0.6)),
    warm = smooth((u - MEET) / 0.6) * (1 - smooth((u - end - 3.2) / 0.6));
  const beat = Math.sin(t * (6.1 + 0.7 * me) + me);
  m.hop = path.gear === 'miruta' ? 0.09 * hot * Math.max(0, beat) : 0;
  m.roll = 0.05 * warm * Math.sin(t * 1.7 + me);
  if (path.gear === 'miru') [m.stance, m.depth] = ['crouch', 1 - 0.75 * hot];
  const rest = path.gear === 'miru' ? [0.15, 0.94, 0.33] : [0.24, 0.76, 0.09];
  m.arms = both(k, blend(blend(rest, [0.12, 1.08, 0.3], 0.55 * warm), [0.25, 1.62 + 0.1 * beat, 0.16], hot));
  m.nod = path.gear === 'miru' ? -0.3 : 0.1;
  return m;
}

// ---- いも虫ごろごろ: しゃがんで前の子の腰につかまり、体を左右に振りながら、小さな輪を少しずつ進む ----
function imomushi(path, t) {
  const g = path.game,
    r = g.r,
    beat = 1.5;
  const s = 0.14 * t + 0.022 * Math.sin((TAU * t) / beat);
  const a = g.turn * RAD - s / r + (0.37 / r) * g.order; // 左回り（まん中が左）
  const x = g.c[0] + r * Math.sin(a),
    y = g.c[1] + r * Math.cos(a);
  const m = still(x, y, a - Math.PI / 2);
  m.stance = 'crouch';
  m.travel = s;
  m.speed = 0.14;
  m.stride = 0.3;
  m.roll = 0.13 * Math.sin((TAU * t) / beat - 0.45 * g.order);
  m.look = 0.25 * Math.sin(t * 0.6 + g.order * 1.9);
  m.nod = -0.25;
  if (!g.order) m.arms = both(path.k, [0.17, 0.93, 0.34]); // 先頭の子は、膝に手を置く
  return m;
}

// ---- 火消しごっこ: まとい・はしご・鳶口の子が、列を作って駈け、止まって、まといを振る ----
const DASH = 9.5, // 駈ける秒
  SHOW = 8, // まといを振る秒
  RUN = 2.15; // 駈ける速さ
const ovals = new Map();
// 楕円の縁の、道のりから角度への表
function oval(a, b) {
  const key = a + '/' + b;
  if (!ovals.has(key)) {
    const n = 240,
      len = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) {
      const p = (TAU * (i - 0.5)) / n;
      len[i] = len[i - 1] + (Math.hypot(a * Math.sin(p), b * Math.cos(p)) * TAU) / n;
    }
    ovals.set(key, { n, len, length: len[n] });
  }
  return ovals.get(key);
}
function hikeshi(path, t) {
  const g = path.game,
    k = path.k,
    cycle = DASH + SHOW,
    n = Math.floor(t / cycle),
    u = t - n * cycle,
    ta = 0.9;
  const lap = RUN * (DASH - ta);
  const run = u < ta ? (RUN * u * u) / (2 * ta) : u < DASH - ta ? RUN * (u - ta / 2) : u < DASH ? lap - (RUN * (DASH - u) ** 2) / (2 * ta) : lap;
  const v = u < ta ? (RUN * u) / ta : u < DASH - ta ? RUN : u < DASH ? (RUN * (DASH - u)) / ta : 0;
  const { n: N, len, length } = oval(g.a, g.b);
  const spot = (s) => {
    const q = mod(s, length);
    let i = Math.min(N - 1, Math.floor((q / length) * N));
    while (len[i] > q) i--;
    while (len[i + 1] < q) i++;
    const p = (TAU * (i + (q - len[i]) / (len[i + 1] - len[i]))) / N; // 左回り
    const lx = g.a * Math.cos(p),
      ly = g.b * Math.sin(p),
      c = Math.cos(g.turn * RAD),
      s0 = Math.sin(g.turn * RAD);
    return [g.c[0] + lx * c - ly * s0, g.c[1] + lx * s0 + ly * c];
  };
  const s = n * lap + run - 0.98 * g.order,
    p = spot(s),
    yaw = toward(spot(s - 0.25), spot(s + 0.25));
  const m = still(p[0], p[1], yaw);
  const go = v / RUN,
    show = smooth((u - DASH - 0.1) / 0.7) * smooth((cycle - u - 0.1) / 0.6);
  Object.assign(m, { play: go > 0.02, dash: go, travel: s, speed: v, stride: smooth(go * 1.6) });
  m.yaw = yaw - 1.35 * show; // 止まったら、輪の内側を向く
  const w = u - DASH;
  if (path.gear === 'matoi') {
    // まといを、上げ下げしながら回す
    const pump = show * (0.5 + 0.5 * Math.sin(w * 5.2));
    const lift = 0.05 + 0.24 * pump;
    m.arms = { [-1]: { p: [0.013 * k, (1.31 + lift) * k, (0.365 + 0.02 * pump) * k] }, 1: { p: [0.013 * k, (0.957 + lift) * k, (0.35 + 0.01 * pump) * k] } };
    m.spin = s * 0.9 + 2.4 * show * Math.sin(w * 2.6);
    m.nod = -0.6 * show;
    m.dip = 0.05 * show * (1 - pump);
  } else if (path.gear === 'tobi') {
    // 鳶口を掲げて、掛け声
    const up = show * smooth(0.5 + 0.8 * Math.sin(w * 2.6 + g.order));
    m.arms = { [-1]: { p: blend([-0.17, 1.03, 0.24], [-0.2, 1.5, 0.3], up).map((q) => q * k) } };
    m.raise = up;
    m.hop = 0.05 * show * Math.max(0, Math.sin(w * 5.2));
    m.nod = -0.4 * up;
  } else {
    // はしごをかついだ子は、体を揺らして拍子を取る
    m.roll = 0.05 * show * Math.sin(w * 2.6);
    m.dip = 0.04 * show * (0.5 + 0.5 * Math.sin(w * 5.2));
  }
  return m;
}

// ---- あやとり: 向かい合う 2 人が、代わる代わる糸を取る ----
const TAKE = 7.5; // 1 回の秒
/** 糸の受け渡し: いま持っている子（0・1）と、相手の手へ移った割合。n は何回めか（形が変わる）。 */
export function passing(t) {
  const n = Math.floor(t / TAKE),
    u = t - n * TAKE;
  return { n, holder: mod(n, 2), move: smooth((u - 5.2) / 1.0), near: smooth((u - 3.4) / 1.3) * (1 - smooth((u - 6.3) / 0.9)), u };
}
function ayatori(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    q = passing(t),
    mine = q.holder === g.order;
  const m = still(x, y, yaw);
  const hold = [0.174, 1.151, 0.349],
    show = mine ? 1 - q.move : q.move; // 糸を持っている割合
  // 持つ子は、手を少し開いて待つ。取る子は、手を寄せて、糸をすくい取る
  const wait = 0.02 * Math.sin(t * 1.3 + g.order);
  const free = [0.2, 1.0, 0.22],
    reach = [0.1, 1.17, 0.47];
  const idle = blend(free, reach, mine ? 0 : q.near);
  const p = blend(idle, [hold[0] + wait, hold[1] + 0.5 * wait, hold[2] - 0.05 * (mine ? q.near : 0)], show);
  m.arms = both(k, p);
  m.nod = 0.75 - 0.5 * smooth((q.u - 0.4) / 0.5) * (1 - smooth((q.u - 1.8) / 0.6)) * (mine ? 0 : 1);
  m.bow = 0.35 + 0.35 * (mine ? 0 : q.near);
  m.look = 0.06 * Math.sin(t * 0.9 + g.order * 2);
  m.roll = 0.015 * Math.sin(t * 0.8 + g.order);
  return m;
}

// ---- ままごと: 莚の三方に座り、母親役が椀によそって、2 人が受け取って食べるまねをする ----
function mamagoto(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    { span, beat, wave } = clock(t);
  const T = 24,
    m = still(x, y, yaw);
  m.stance = 'seiza';
  m.depth = 1;
  const base = [
    [-0.09, 0.857, 0.371],
    [0.129, 0.897, 0.255],
  ];
  let right = base[0],
    left = base[1];
  if (!g.order) {
    // 母親役: よそって、左の子・右の子へ順に渡す
    const stir = span(T, 0.5, 6.4, 0.5),
      give = [span(T, 7, 10.2, 0.7), span(T, 11.4, 14.6, 0.7)];
    right = blend(right, [-0.05 + 0.05 * Math.sin(t * 5), 0.84, 0.44 + 0.04 * Math.cos(t * 5)], stir);
    right = blend(right, [0.2, 0.98, 0.5], give[0]);
    right = blend(right, [-0.36, 0.98, 0.42], give[1]);
    m.look = 0.75 * give[0] - 0.75 * give[1] + 0.2 * wave(9);
    m.nod = 0.75 * stir + 0.3 * give[0] + 0.3 * give[1];
    m.bow = 0.6 * (give[0] + give[1]);
  } else {
    // 客の役: 受け取って、口へ運び、おじぎをする
    const s = g.order === 1 ? 0 : 4.4,
      take = span(T, 8 + s, 11 + s, 0.6),
      eat = span(T, 11.4 + s, 17 + s, 0.6);
    const cup = 0.5 + 0.5 * Math.sin((t - s) * 2.2);
    left = blend(blend(left, [0.1, 0.97, 0.42], take), [0.05, 1.16, 0.25], eat);
    right = blend(blend(right, [-0.1, 0.97, 0.4], take), [-0.05, 1.12 + 0.13 * cup, 0.24 - 0.06 * cup], eat);
    m.bow = 1.1 * beat(T, 19 + s * 0.6, 0.7);
    m.nod = 0.35 + 0.3 * eat;
    m.look = (g.order === 1 ? -0.5 : 0.5) * (1 - eat) * (0.6 + 0.4 * wave(7));
  }
  m.arms = { [-1]: { p: right.map((v) => v * k) }, 1: { p: left.map((v) => v * k) } };
  return m;
}

// ---- きさごはじき: しゃがんで、順に指ではじく ----
export const FLICK = 3.2; // 1 人の番の秒
/** いまはじいている子と、はじいてからの秒（負は、ねらっている間）。count は人数。 */
export const flicking = (t, count) => {
  const n = Math.floor(t / FLICK),
    u = t - n * FLICK;
  return { n, who: mod(n, count), since: u - 1.9 };
};
function kisago(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    f = flicking(t, g.count ?? 2),
    mine = f.who === g.order;
  const m = still(x, y, yaw);
  m.stance = 'crouch';
  const aim = mine ? smooth((f.since + 1.6) / 0.6) * (1 - smooth((f.since - 0.5) / 0.5)) : 0,
    snap = mine ? smooth(f.since / 0.07) * (1 - smooth((f.since - 0.18) / 0.35)) : 0;
  const right = blend([-0.15, 0.93, 0.35], [-0.12, 0.79, 0.555 + 0.045 * snap], aim);
  m.arms = { [-1]: { p: right.map((v) => v * k) } };
  m.nod = 0.75 - 0.6 * (mine ? 0 : smooth((f.since - 0.6) / 0.3) * (1 - smooth((f.since - 1.2) / 0.3)));
  m.look = mine ? 0 : 0.2 * Math.sin(t * 0.9 + g.order);
  m.roll = 0.02 * Math.sin(t * 0.9 + g.order * 2);
  return m;
}

// ---- 水鉄砲（夏）: 離れて向かい合い、代わる代わる撃つ。撃たれる方は、身をよじって逃げる ----
export const SHOT = 6.4; // 2 人で 1 回りの秒
export const squirting = (t, order) => mod(t - order * (SHOT / 2), SHOT) - 1.7; // 撃ってからの秒（負は、構えている間）
function mizudeppo(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home;
  const mine = squirting(t, g.order),
    other = squirting(t, 1 - g.order);
  const m = still(x, y, yaw);
  // 撃たれる: 横へ跳んで、腕で顔をかばう
  const flee = smooth((other + 0.15) / 0.25) * (1 - smooth((other - 0.9) / 0.7)),
    side = g.order ? 1 : -1;
  const jump = smooth(other / 0.35) * (1 - smooth((other - 1.0) / 0.8));
  m.x += Math.cos(yaw) * 0.34 * jump * side;
  m.y -= Math.sin(yaw) * 0.34 * jump * side;
  m.hop = 0.11 * Math.sin(Math.PI * clamp(other / 0.38)) * (other > 0 ? 1 : 0);
  m.stoop = -0.12 * flee;
  m.sway = 0.5 * flee * side;
  m.roll = -0.12 * flee * side;
  // 撃つ: 腰を落としてねらい、棒を押し込む
  const aim = smooth((mine + 1.3) / 0.5) * (1 - smooth((mine - 0.75) / 0.5)),
    press = smooth(mine / 0.4) * (1 - smooth((mine - 0.9) / 0.6));
  m.dip = 0.07 * aim;
  // 筒を胸の前に構え、右の手で、後ろの棒を押し込む
  const front = blend([0.08, 0.98, 0.36], [0.03, 1.12, 0.5], aim),
    rear = blend([-0.14, 0.94, 0.14], [-0.07, 1.08, 0.11 + 0.14 * press], aim);
  m.arms = { [-1]: { p: rear.map((v) => v * k) }, 1: { p: front.map((v) => v * k) } };
  m.squirt = mine >= 0 && mine < 0.75 ? mine / 0.75 : null;
  m.nod = 0.2 * aim;
  m.bow = 0.6 * smooth((mine - 1.6) / 0.4) * (1 - smooth((mine - 2.8) / 0.4)); // 笑ってかがむ
  return m;
}

// ---- 凧揚げ（年末年始）: 西風を背に、東の空へ揚げる。突風で凧が上がり、糸を引いて、ときどき西へ駈けて揚げ直す ----
const GUST = 41; // 揚げ直しの間隔（秒）
const PULL = 5; // 駈ける長さ（m）
/** 凧の場所 [東, 北, 地面からの高さ] と、傾き。風（冬の西風）に合わせて、上下・左右に動く。 */
export function kiteAt(g, t, seconds) {
  const w = windAt(seconds + air.shift, g.c[0], g.c[1], 'fuyu'),
    u = mod(t, GUST);
  // 風が落ちて下がり、駈けると、また上がる
  const sink = smooth((u - 33.5) / 2.6) * (1 - smooth((u - 36.6) / 3.4));
  const drift = 0.2 * Math.sin(t * 0.19 + g.id) + 0.09 * Math.sin(t * 0.47 + 2 * g.id);
  const far = g.far * (1 - 0.06 * sink),
    high = g.high * (0.9 + 0.16 * (w - 0.5)) - 4.6 * sink + 0.5 * Math.sin(t * 0.9 + g.id) * (0.5 + w);
  return { x: g.c[0] + far * Math.cos(drift), y: g.c[1] + far * Math.sin(drift), z: high, w, lean: 0.16 * Math.sin(t * 1.3 + g.id) * (0.4 + w) + 0.5 * drift, sink };
}
function tako(path, t, seconds) {
  const g = path.game,
    k = path.k,
    u = mod(t, GUST),
    kite = kiteAt(g, t, seconds);
  // 34.6 秒から西へ駈け、そのあと、ゆっくり東へ戻る
  const dash = smooth((u - 34.6) / 0.5) * (1 - smooth((u - 37.2) / 0.5)),
    out = smooth((u - 34.6) / 3.0),
    back = smooth(u / 9);
  const west = PULL * (u > 30 ? out : 1 - back);
  const m = still(g.c[0] - west, g.c[1], 0);
  const face = toward([m.x, m.y], [kite.x, kite.y]);
  const running = u > 30 ? smooth((u - 33.7) / 0.95) * (1 - smooth((u - 37.4) / 1.0)) : 0;
  m.yaw = face - (mod(face + Math.PI / 2 + 0.5, TAU) - 0.5) * running; // 駈ける間は西を向く（いつも、北を通って向き直る）
  m.travel = u > 30 ? PULL * out : PULL + PULL * back;
  m.speed = u > 30 ? (PULL * 6 * clamp((u - 34.6) / 3) * (1 - clamp((u - 34.6) / 3))) / 3 : back < 1 ? (PULL * 6 * clamp(u / 9) * (1 - clamp(u / 9))) / 9 : 0;
  m.stride = smooth(m.speed / 0.6);
  if (dash > 0.02) Object.assign(m, { play: true, dash: 0.7 * dash });
  // 糸を引く: 風が強いときは体を反らし、2 つずつ手繰る
  const tug = Math.max(0, Math.sin(t * 3.1)) * smooth(Math.sin(t * 0.37 + g.id) * 2) * (1 - running);
  m.stoop = -0.1 * kite.w * (1 - running) - 0.08 * tug;
  m.arms = { [-1]: { p: [-0.199 * k, (1.437 - 0.27 * tug + 0.05 * kite.w) * k, (0.342 - 0.1 * tug) * k] }, 1: { p: [0.112 * k, (1.067 + 0.05 * tug) * k, 0.241 * k] } };
  m.kite = kite;
  return m;
}

// ---- 羽根つき（年末年始）: 2 人が交互に打つ。羽根は弧を描いて飛び、受け損じると、拾って、また始める ----
export const VOLLEY = 1.12; // 打ってから、相手が打つまで
const SERVE = 1.5, // 構えてから打ち出すまで
  FETCH = 5.2; // 落ちた羽根を拾って戻るまで
const scores = new Map();
/** 組ごとの、打ち合いの筋書き。何回続けて、どちらが受け損じるか。 */
function rallies(id) {
  if (!scores.has(id)) {
    const list = [];
    let from = 0,
      server = 0;
    for (let n = 0; n < 7; n++) {
      const hits = 3 + Math.floor(8 * hash(id * 9.1 + n));
      const time = SERVE + hits * VOLLEY + FETCH;
      list.push({ n, from, server, hits, time });
      from += time;
      server = (server + hits) % 2; // 受け損じた子が拾って、次に打ち出す
    }
    if (server) {
      // 1 巡りの終わりで、始めの子に戻す
      const last = list.at(-1);
      last.hits++;
      last.time += VOLLEY;
      from += VOLLEY;
    }
    scores.set(id, { list, cycle: from });
  }
  return scores.get(id);
}
// 打つ所（子の局所 [左, 上, 前]。m）。羽子板のまん中が、打つ瞬間にここへ来る
const HIT = [-0.13, 1.06, 0.4],
  FACE = [-0.2, 0.86, 0.47], // 打つ瞬間の、羽子板の先の向き
  BLADE = 0.25; // 握りから、板のまん中まで
const spotOf = (g, who) => step(g.c, g.turn * RAD, (who ? -1 : 1) * g.gap * 0.5);
/** 打つ点（世界）。n は何回めの打ちか（回ごとに、少し左右へずれる）。 */
function strike(g, r, n) {
  const who = (r.server + n) % 2,
    p = spotOf(g, who),
    yaw = g.turn * RAD + (who ? 0 : Math.PI);
  const off = n ? 0.6 * (hash(g.id * 3.3 + r.n * 11 + n) - 0.5) : 0; // その子から見て右へ
  const side = -HIT[0] + off;
  return { who, off, at: [p[0] + Math.cos(yaw) * side + Math.sin(yaw) * HIT[2], p[1] - Math.sin(yaw) * side + Math.cos(yaw) * HIT[2], HIT[1]] };
}
function rally(g, t) {
  const s = rallies(g.id),
    q = mod(t, s.cycle);
  const r = s.list.find((v) => q < v.from + v.time) || s.list.at(-1);
  return { r, u: q - r.from - SERVE }; // u: 打ち出してからの秒
}
/** 羽根の場所 [東, 北, 高さ] と、進む向き。 */
export function hane(g, t) {
  const { r, u } = rally(g, t),
    n = Math.floor(u / VOLLEY);
  const fly = (a, b, k, time, top) => {
    const p = [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k) + 4 * top * k * (1 - k)];
    return { p, v: [(b[0] - a[0]) / time, (b[1] - a[1]) / time, (b[2] - a[2] + 4 * top * (1 - 2 * k)) / time] };
  };
  const drop = () => {
    // 受け損じて落ちる所: 受ける子の右の前
    const a = strike(g, r, r.hits - 1),
      b = strike(g, r, r.hits),
      yaw = g.turn * RAD + (b.who ? 0 : Math.PI),
      home = spotOf(g, b.who);
    const spot = [home[0] + Math.cos(yaw) * 0.5 + Math.sin(yaw) * 0.42, home[1] - Math.sin(yaw) * 0.5 + Math.cos(yaw) * 0.42, 0.03];
    return { a, b, spot };
  };
  if (u < 0) return { held: r.server, u }; // 打ち出す子の左の手の上
  if (n < r.hits - 1 || (n === r.hits - 1 && u < (r.hits - 1) * VOLLEY)) {
    const a = strike(g, r, n),
      b = strike(g, r, n + 1);
    return { ...fly(a.at, b.at, u / VOLLEY - n, VOLLEY, 0.85 + 0.35 * hash(g.id + r.n * 3 + n)), u };
  }
  const { a, b, spot } = drop(),
    w = u - (r.hits - 1) * VOLLEY,
    F = 1.3;
  if (w < F) return { ...fly(a.at, spot, w / F, F, 1.0), u };
  // 地面に落ちて、拾われるまで
  if (w < F + 2.15) return { p: spot, v: [0, 0, -1], down: true, u };
  return { held: b.who, u };
}
/** その子の、打ち合いの間の左右の位置（右が正）。[打ち出してからの秒, 位置] の並び。 */
const lanes = new Map();
function footwork(g, r, me) {
  const key = [g.id, r.n, me, r.hits].join();
  let rows = lanes.get(key);
  if (!rows) {
    rows = [[-SERVE, 0]];
    for (let n = r.server === me ? 0 : 1; n <= r.hits; n += 2) {
      const off = strike(g, r, n).off; // 最後の 1 つは、受け損じる所
      rows.push([n * VOLLEY - 0.22, off], [n * VOLLEY + 0.24, off]);
    }
    if (rows[1][0] < rows[0][0]) rows.shift();
    rows.push([rows.at(-1)[0] + 0.9, 0], [1e6, 0]);
    lanes.set(key, rows);
  }
  return rows;
}
function slide(rows, u) {
  let n = 0;
  while (n < rows.length - 2 && u > rows[n + 1][0]) n++;
  const [t0, a] = rows[n],
    [t1, b] = rows[n + 1];
  return mix(a, b, smooth((u - t0) / Math.max(1e-6, t1 - t0)));
}
/** 時刻 from より後・to までに、羽子板が羽根を打つ所 [{ t, who: 打つ子, at: [東, 北, 高さ] }, …]（音に使う。間は 1 打ちより短いこと）。 */
export function haneHits(g, from, to) {
  const { r, u } = rally(g, to),
    n = Math.floor(u / VOLLEY),
    t = to - u + n * VOLLEY;
  return n >= 0 && n < r.hits && t > from ? [{ t, ...strike(g, r, n) }] : [];
}
/** いちばん近い打ち: { who: 打つ子, since: 打ってからの秒（負は、これから） }。打ち合いの外では null。 */
export function nearHit(g, t) {
  const { r, u } = rally(g, t),
    n = Math.max(0, Math.round(u / VOLLEY));
  return n < r.hits ? { who: (r.server + n) % 2, since: u - n * VOLLEY } : null;
}
function hanetsuki(path, t) {
  const g = path.game,
    k = path.k,
    me = g.order,
    { r, u } = rally(g, t),
    yaw = g.turn * RAD + (me ? 0 : Math.PI),
    home = spotOf(g, me);
  const m = still(home[0], home[1], yaw);
  const rows = footwork(g, r, me);
  let side = slide(rows, u);
  // 自分の打つ番の、前と後ろ（秒）
  let swing = null;
  for (let n = r.server === me ? 0 : 1; n < r.hits; n += 2) {
    const v = u - n * VOLLEY;
    if (v > -0.62 && v < 0.7) swing = v;
  }
  // 受け損じる番: 手を伸ばして空を切り、落ちた羽根を拾いに行く
  const miss = (r.server + r.hits) % 2 === me,
    w = u - (r.hits - 1) * VOLLEY - 1.3; // 落ちてからの秒
  let fetch = 0,
    bend = 0;
  if (miss) {
    fetch = smooth((w - 0.3) / 0.7) * (1 - smooth((w - 2.5) / 0.9));
    bend = smooth((w - 0.9) / 0.5) * (1 - smooth((w - 2.0) / 0.6));
    const v = u - r.hits * VOLLEY;
    if (v > -0.62 && v < 0.7) swing = v;
  }
  const before = slide(rows, u - 0.05);
  m.x += Math.cos(yaw) * (side + 0.34 * fetch);
  m.y -= Math.sin(yaw) * (side + 0.34 * fetch);
  m.travel = Math.abs(side) + 0.34 * fetch + 0.05 * Math.sin(t * 5);
  m.stride = 0.22 + 0.5 * clamp(Math.abs(side - before) * 14);
  if (bend > 0.02) [m.stance, m.depth] = ['crouch', 0.95 * bend];
  const ready = { p: [-0.306, 1.2, 0.31], d: [-0.08, 0.9, 0.43] },
    back = { p: [-0.36, 1.02, -0.02], d: [-0.42, 0.62, -0.66] },
    over = { p: [-0.05, 1.5, 0.42], d: [0.12, 0.92, 0.37] };
  let p = ready.p.map((v) => v * k),
    d = ready.d;
  if (swing != null) {
    const v = swing,
      hit = HIT.map((q, n) => q - BLADE * FACE[n]);
    const wind = smooth((v + 0.6) / 0.32),
      blow = smooth((v + 0.2) / 0.2),
      after = smooth(v / 0.16),
      rest = smooth((v - 0.2) / 0.45);
    p = blend(blend(blend(blend(p, back.p.map((q) => q * k), wind), hit, blow), over.p.map((q) => q * k), after), p, rest);
    d = blend(blend(blend(blend(ready.d, back.d, wind), FACE, blow), over.d, after), ready.d, rest);
    m.hop = 0.05 * smooth((v + 0.12) / 0.12) * (1 - smooth((v - 0.02) / 0.16));
    m.stoop = 0.1 * blow * (1 - rest);
  }
  const exact = swing != null ? smooth((swing + 0.2) / 0.2) * (1 - smooth(swing / 0.12)) : 0; // 打つ瞬間は、体のゆれを差し引いて合わせる
  const shuttle = hane(g, t);
  let left = [0.127 * k, 1.117 * k, 0.372 * k];
  if (shuttle.held === me) {
    // 打ち出す: 左の手の羽根を、ふわりと上げてから打つ
    const toss = smooth((u + 0.42) / 0.3);
    left = blend([0.03 * k, 1.12 * k, 0.45 * k], [0.02 * k, 1.35 * k, 0.45 * k], toss);
  } else if (bend > 0) left = blend(left, [0.02 * k, 0.9 * k, 0.5 * k], bend);
  m.arms = { [-1]: { p, to: p, k: exact }, 1: { p: left } };
  m.blade = d;
  m.fetch = bend;
  // 羽根を目で追う
  if (shuttle.p) {
    m.look = gaze([m.x, m.y], yaw, shuttle.p, 0.6) * (shuttle.down ? 1 : 0.6);
    m.nod = shuttle.down ? 0.7 : -Math.min(1.6, Math.max(-0.2, 1.4 * (shuttle.p[2] - 1.1)));
  } else m.nod = 0.2;
  if (!miss && w > 0) m.hop = 0.07 * Math.max(0, Math.sin(w * 7)) * (1 - smooth((w - 1.2) / 0.5)); // 勝った子は、はねて喜ぶ
  return m;
}

const GAMES = { sumo, imomushi, hikeshi, ayatori, mamagoto, kisago, mizudeppo, tako, hanetsuki };
export const GAME_KINDS = Object.keys(GAMES);
/** 組の時計。組の番号でずらす。 */
export const kumiAt = (game, seconds) => seconds + mod(game.id * 7.37, 31);
/** 遊びの子の、時刻 seconds の姿。 */
export function gameAt(path, seconds) {
  const t = kumiAt(path.game, seconds);
  if (path.gear === 'miru' || path.gear === 'miruta') return Object.assign(watcher(path, t), { game: path.game.kind, t });
  const { kind } = path.game,
    more = EXTRA.get(kind); // 分野ごとのファイルの組（people_extra.js）
  if (more) return Object.assign(more(path, t, seconds), { game: kind, t });
  return Object.assign(KOTO.has(kind) ? kotoAt(path, t) : TOMARI.has(kind) ? tomariAt(path, t) : YUKI.has(kind) ? yukiAt(path, t, seconds) : GAMES[kind](path, t, seconds), { game: kind, t });
}
