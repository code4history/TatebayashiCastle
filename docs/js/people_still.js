// 立ち止まっている人の動き（演出。館林の資料の裏づけは無い）。three.js に頼らない。
//
//   場面（TOMARI）  そこにいる理由のある人の、その場のしぐさ: 高札を読んで聞かせる人と聞く人・木戸守・山伏・博労・馬上の武士と供・
//                  人を待つ武士と供・ひと休みの職人・寺の人（立ち話・子の手を引いて参る・掃く・経を読む・合掌）
//   土台（alive）   立ち止まっている人の全員に重ねる: 息・重心の移し替え・そばを通る人へ向く目
//
// 組の持ち方は people_games.js の path.game と同じ（model3d/people_still.py が置く）。局所の +x が左、+z が前（turn の向き）。
// 姿の値のうち、この部品だけの物: free（よそを見てよい割合）・greet（そばを通る人に会釈する割合）・hold（物や相手に手を添えているので、体を動かさない）。
// 音の部品へ渡す値: broom（ほうきの軸）・tsuku（棒や錫杖を突いてからの秒。突いていない間は null）・fumi（馬の蹄が着いてからの秒）。
import { facing, stand, walk, wrap } from './people_koyomi.js';
import { restless, stampOf, steedPoint } from './people_uma.js';

/** いまの空の明るさ（people.js が毎こま入れる）。夜は、提灯を提げて立つ。 */
export const mood = { night: false, storm: null, pace: 1 }; // pace: 歩く人と馬の時計の進み（雪の日は遅い）
export const TOMARI = new Set(['tomari']);

const TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const mod = (x, n) => ((x % n) + n) % n;
const span = (u, from, to, edge = 0.5) => smooth((u - from) / edge) * smooth((to - u) / edge);
/** 時刻 at に、幅 width の山を 1 つ。 */
const beat = (u, at, width) => Math.max(0, 1 - ((u - at) / width) ** 2) ** 2;
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const up = (v, k) => v.map((q) => q * k);
/** 下ろした手（身長比）。 */
const DOWN = { [-1]: [-0.235, 0.775, 0.1], 1: [0.235, 0.775, 0.1] };
/** 額の前・笠の縁・腰の後ろ・腰の脇・肩（右の手。左は x を返す）。 */
const BROW = [-0.06, 1.5, 0.2],
  BRIM = [-0.185, 1.5, 0.2],
  WAIST = [-0.15, 0.95, -0.1],
  FLANK = [-0.215, 0.95, -0.01],
  SHOULDER = [-0.15, 1.31, 0.1];
const left = ([x, y, z]) => [-x, y, z];

const at = (g, x, z, a) => Object.assign(stand(g, x, z, a), { chat: 1 });
/** 組の局所の点 to が、(x, z) に立って a を向く人から見て、どちらか（左が正）。 */
const toward = ([x, z], a, to) => wrap(Math.atan2(to[0] - x, to[1] - z) - a);
/** 顔を to へ向ける。首で足りない分は、体ごと少しひねる。 */
function lookAt(m, from, a, to, w = 1) {
  const d = toward(from, a, to),
    head = clamp(d, -1.0, 1.0);
  m.look = mix(m.look, head, w);
  m.sway = (m.sway ?? 0) + w * clamp(d - head, -0.4, 0.4);
}
/** 高さ y・水平に dist 離れた所へ、顔を上げ下げする。高い所は、背も少し反らせて見上げる。 */
const raise = (m, eye, dist, y, w = 1) => {
  const a = Math.atan2(y - eye, dist);
  m.nod = mix(m.nod, clamp(-a / 0.29, -1.75, 1.7), w);
  m.stoop = (m.stoop ?? 0) - 0.16 * w * clamp(a - 0.2, 0, 0.6);
};
/** 組の局所の点 [x, 高さ, z] → (px, pz) に立って a を向く人の局所。 */
const local = ([x, y, z], [px, pz], a) => {
  const dx = x - px,
    dz = z - pz;
  return [dx * Math.cos(a) - dz * Math.sin(a), y, dx * Math.sin(a) + dz * Math.cos(a)];
};
const turnA = (a, b, k) => a + wrap(b - a) * k;

/**
 * 行って、しばらく居て、戻る。home・goal は [左, 前, 向き（左が正）]。leave は出る時刻、stay は居る秒、v は歩く速さ。
 * via は途中の点の並び。pivot があれば、歩き出す前に、その秒をかけて、その場で向き直る（手をつないだ 2 人が、振り回されないように）。
 * 返すのは { m, at: 'home' | 'go' | 'there' | 'back', s: その段に入ってからの秒, p: 立つ所 [左, 前], a: 向き, T: 片道の秒, spin: その場で向き直っている割合（0 か、0〜1）,
 *   calm: 立ち止まって落ち着いている割合（歩き出す前と着いたあとに、なだらかに 0 へ。続きの揺れに掛けて、段の変わり目で途切れないようにする） }。
 */
function visit(g, u, home, goal, { leave, stay, v = 0.7, via = [], pivot = 0 }) {
  const pts = [home, ...via, goal],
    long = pts.slice(1).reduce((s, q, n) => s + Math.hypot(q[0] - pts[n][0], q[1] - pts[n][1]), 0),
    T = long / v,
    b0 = leave + T + stay,
    b1 = b0 + T,
    turn = 1.15;
  const dir = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]),
    first = dir(pts[0], pts[1]),
    last = dir(pts.at(-2), pts.at(-1));
  let m,
    stage,
    s,
    a,
    spin = 0,
    calm = 0;
  const go = u >= leave && u < leave + T,
    back = u >= b0 && u < b1;
  if (go || back) {
    stage = go ? 'go' : 'back';
    s = u - (go ? leave : b0);
    m = walk(g, go ? pts : [...pts].reverse(), s / T, T);
    const along = wrap(g.turn * RAD - m.yaw),
      from = go ? (pivot ? first : home[2]) : pivot ? last + Math.PI : goal[2],
      to = go ? goal[2] : pivot ? first + Math.PI : home[2];
    if (back) m.travel += long;
    a = turnA(turnA(from, along, smooth(s / turn)), to, smooth((s - T + turn) / turn));
  } else {
    stage = u >= leave + T && u < b0 ? 'there' : 'home';
    const after = u >= b1;
    s = stage === 'there' ? u - leave - T : after ? u - b1 : u;
    const q = stage === 'there' ? goal : home;
    a = q[2];
    if (pivot) {
      const w = stage === 'there' ? smooth((s - stay + pivot) / pivot) : after ? 1 - smooth(s / pivot) : smooth((u - leave + pivot) / pivot);
      a = turnA(a, stage === 'there' ? last + Math.PI : after ? first + Math.PI : first, w);
      if (w > 0 && w < 1) spin = after && stage === 'home' ? 1 - w : w;
    }
    calm = stage === 'there' ? smooth(s / 1) * smooth((stay - s) / 1) : after ? smooth(s / 1) : smooth((leave - u) / 1);
    m = stand(g, q[0], q[1], a);
    m.travel = stage === 'there' ? long : after ? 2 * long : 0;
  }
  m.chat = 1;
  m.yaw = facing(g, a);
  // 歩いた分の、組の局所の場所
  const dx = m.x - g.c[0],
    dy = m.y - g.c[1],
    c = Math.cos(g.turn * RAD),
    n = Math.sin(g.turn * RAD);
  return { m, at: stage, s, p: [-c * dx + n * dy, n * dx + c * dy], a, T, spin, calm };
}

// ---- 高札場 ----
// 札は、横長の板が 7 枚で 2 段（形は model3d/shapes/kosatsuba.py）。字は縦書きで、右の行から左へ読む。まわりを高さ 1.98 m の木柵が囲むので、人は柵の外から、見上げて読む。
/** 札: [まん中の左右（読む人の左が正）, 幅, 下の端, 上の端]（m）。読む人の右から左へ、上の段が先。形とずれたら、tests/town/test_people_still.py が落ちる。 */
export const BOARDS = [
  [-1.19, 1.4, 2.73, 3.23], // 毒薬
  [0.36, 1.55, 2.73, 3.23], // 忠孝
  [1.55, 0.68, 2.79, 3.15], // 鉄砲
  [-1.62, 0.81, 2.2, 2.62], // 切支丹
  [-0.69, 0.9, 2.2, 2.62], // 駄賃の 2 枚め
  [0.44, 1.2, 2.18, 2.64], // 駄賃の 1 枚め
  [1.57, 0.91, 2.21, 2.61], // 火付
];
/** 札の面の前後（台の中心が 0。読む人は負の側）。 */
export const FACE = -0.21;
const LINES = 6, // 1 枚を、何回に分けて追うか
  LINE = 2.1, // 1 行を読む秒
  EYE = 1.5; // 目の高さ（身長比）
/** 札 j の字を、右の行から左へ、上から下へ追う目の先 [左, 高さ]。 */
export function eyesOn(u, j) {
  const [x, wide, low, top] = BOARDS[clamp(j, 0, BOARDS.length - 1)],
    n = Math.max(0, Math.min(LINES - 1, Math.floor(u / LINE))),
    p = clamp(u / LINE - n),
    down = smooth(p / 0.78),
    back = smooth((p - 0.8) / 0.2);
  return [x + 0.8 * wide * ((n + back) / LINES - 0.42), top - 0.06 - (top - low - 0.12) * (down - back)];
}
const READ = LINES * LINE; // 1 枚を読む秒
const READER = [-0.55, -2.35], // 読んで聞かせる人の立つ所（台の中心が 0）
  HEARER = [0.62, -2.5];
/** 読んで聞かせる人（0）と、聞く人（1）。上の段と下の段を 1 枚ずつ読むごとに、向き合って話し、うなずき、礼をする。 */
function kosatsu({ g, t, k }) {
  const T = 52,
    n = Math.floor(t / T),
    u = t - n * T,
    pair = [[1, 4], [0, 3], [2, 6], [1, 5]][mod(n, 4)],
    later = u > 17;
  const read = span(u, 0.4, 13.1) + span(u, 20.4, 33.2),
    tell = span(u, 13.2, 20.3, 0.7),
    ask = span(u, 33.4, 44, 0.8),
    rest = span(u, 44.6, 51.8, 0.8);
  const eye = (lag) => eyesOn(clamp((later ? u - 20.6 : u - 0.5) - lag, 0, READ), pair[later ? 1 : 0]);
  if (g.order === 0) {
    const a = 0.38 * (tell + ask),
      m = at(g, ...READER, a),
      [ex, ey] = eye(0);
    lookAt(m, READER, a, [ex, FACE], read);
    raise(m, EYE * k, FACE - READER[1], ey, read);
    lookAt(m, READER, a, HEARER, tell + ask);
    m.nod += tell * (0.5 * beat(mod(u, 2.3), 1, 0.4) + 0.1) + ask * (0.9 * beat(u, 37.2, 0.35) + 0.8 * beat(u, 38.1, 0.35) + 0.6 * beat(u, 42.6, 0.4));
    m.bow = 0.7 * beat(u, 46.2, 0.7);
    // 右の手: 読む行を指でたどる（腕は、背の反りで動いた肩の付け根から、斜め上へ伸ばす）。話す間は、手ぶりを添える
    const back = 0.065 * m.nod + 0.23 * m.bow + (m.stoop ?? 0),
      S = [-0.174 * k, (0.84 + 0.37 * Math.cos(back)) * k, 0.37 * Math.sin(back) * k],
      q = local([ex, ey, FACE], READER, a + (m.sway ?? 0)),
      d = q.map((v, i) => v - S[i]),
      l = Math.hypot(...d);
    const talk = [-0.13 + 0.07 * Math.sin(t * 2.1), 1.04 + 0.07 * Math.sin(t * 1.7 + 1), 0.3 + 0.04 * Math.sin(t * 2.9)],
      say = Math.max(tell, ask * span(u, 38.6, 43.4, 0.6));
    m.arms = { [-1]: { p: up(blend(DOWN[-1], talk, say), k), to: S.map((v, i) => v + (0.5 * k * d[i]) / l), k: read } };
    m.gesture = 0.25 * say * (0.5 + 0.5 * Math.sin(t * 1.3));
    m.free = rest;
    return m;
  }
  const a = -0.42 * (tell + ask),
    m = at(g, ...HEARER, a),
    [ex, ey] = eye(0.35);
  lookAt(m, HEARER, a, [ex, FACE], read);
  raise(m, EYE * k, FACE - HEARER[1], ey, 0.9 * read);
  lookAt(m, HEARER, a, READER, tell + ask);
  // 聞きながらうなずき、分からない所を尋ね、笑って、礼を言う
  m.nod += read * 0.45 * (beat(u, 7.7, 0.35) + beat(u, 27.9, 0.35)) + tell * (0.9 * beat(u, 15.4, 0.35) + 0.8 * beat(u, 17.8, 0.35) + 0.8 * beat(u, 18.7, 0.35)) + ask * (0.8 * beat(u, 40.3, 0.35) + 0.7 * beat(u, 41.4, 0.35));
  m.gesture = ask * (1.1 * span(u, 34, 36.8, 0.6) + 1.5 * span(u, 42, 44, 0.5));
  m.roll = 0.03 * ask * span(u, 33.8, 37.4, 0.8);
  m.bow = 1.2 * beat(u, 45.9, 0.85) + 0.18 * span(u, 42, 44, 0.4) * (0.5 + 0.5 * Math.sin(t * 13));
  m.free = rest;
  return m;
}
/** 高札場の正面の柵の、竪の棒: まん中（0）からの前後・棒の間（m）・棒の太さの半分（kosatsuba.py の _side・_bar）。 */
export const SAKU = { z: -0.94, step: 4.58 / 27, r: 0.0385 };
/**
 * 高札場へ来て、読んで帰る人（行き先を持って歩く人の、行き先での姿。people_motion.js の trip）。u は着いてからの秒、stay は居る秒、k は身長の比。
 * 近い札から順に読む。spot は立つ所 [左, 前]（台の中心が 0。people_still.py の COMERS）。gear が yomikasa なら、右の手で笠の縁を上げて見上げる。
 * saku なら、柵の竪の棒に両手でつかまり、のぞき込んで、下の段から読む。1 枚読むごとに、片手を持ち替える。
 */
export function reading(u, stay, k, gear, spot = [0, -3.4]) {
  const on = span(u, 0.7, stay - 0.4, 0.8),
    [x, back] = spot,
    grab = gear === 'saku',
    z = back - FACE, // 札の面から
    order = BOARDS.map(([bx], j) => [Math.abs(bx - x) + (j < 3 ? (grab ? 3 : 0) : grab ? 0 : 0.35), j]).sort((a, b) => a[0] - b[0]),
    s = Math.max(0, u - 0.9),
    n = Math.floor(s / READ),
    [ex, ey] = eyesOn(s - n * READ, order[n % (grab ? 4 : order.length)][1]),
    face = grab ? 0 : Math.atan2(-0.55 * x, -back), // 立つ向き（板のまん中寄り。people_still.py の yaw と同じ）
    a = Math.atan2(ey - EYE * k, Math.hypot(ex - x, z));
  const q = { look: wrap(Math.atan2(ex - x, -z) - face) * on, nod: clamp(-a / 0.29, -1.75, 0.4) * on, stoop: -0.16 * on * clamp(a - 0.2, 0, 0.6), free: 1 - on };
  if (gear === 'yomikasa') q.arms = { [-1]: { p: up(blend(DOWN[-1], BRIM, span(u, 1.1, stay - 1.2, 0.8)), k) } };
  if (grab) {
    const f = s - n * READ,
      swap = n > 0 ? Math.sin(Math.PI * smooth((f - 0.1) / 1.1)) : 0; // 札を移るとき、代わる代わる、片手を離して握り直す
    q.stoop += 0.12 * on; // 柵のほうへ寄りかかる
    q.arms = Object.fromEntries([-1, 1].map((side) => {
      const w = span(u, 0.8 + 0.25 * (side + 1), stay - 1.1, 0.7), off = side === (n % 2 ? 1 : -1) ? swap : 0;
      return [side, { p: up(DOWN[side], k), to: [side * SAKU.step, (side < 0 ? 1.27 : 1.17) * k + 0.05 * off, SAKU.z - back - 0.16 * off], k: w }];
    }));
  }
  return q;
}

// ---- 町の口の木戸守 ----
/**
 * 棒を突いて立ち、通る人に会釈し、右手から左手へ持ち替え、ときどき木戸の外を見に出る。g.out は、外をうかがう所 [左, 前, 向き]、g.via は扉の端をよける途中の点。
 * g.haya（早馬の通る時刻。people_motion.js の passTimes）のある人は、出て戻るまでの間に早馬が来る回は、持ち場に残る。
 */
function kido({ g, t, k }) {
  const T = 58,
    u = mod(t, T),
    trip = (leave) => visit(g, u, [0, 0, 0], g.out || [0, 1.2, 0], { leave, stay: 9, v: 0.72, via: g.via }),
    plan = trip(27),
    over = 27 + 9 + 2 * plan.T, // 戻った時刻
    horse = !!g.haya && g.haya.at.some((s) => mod(s - (t - u + 25) * mood.pace, g.haya.cycle) < (over - 25 + 1.5) * mood.pace),
    q = horse ? trip(1e9) : plan,
    { m } = q;
  const toLeft = smooth((u - 14.5) / 1.2) * (1 - smooth((u - over - 2) / 1.2)), // 棒の移り具合（0 = 右手・1 = 左手）
    both = span(u, 13.6, 16.8, 0.5) + span(u, over + 1.1, over + 4.3, 0.5);
  // 突く: 棒を少し浮かせて、地面へコツと落とす。歩く間は浮かせておく
  const taps = [6.2, 7.1, 20.4, 27 + q.T + 0.2, over + 0.3, over + 8.4];
  let lift = 0.05 * smooth((m.speed ?? 0) / 0.25),
    since = null;
  for (const b of taps) {
    lift = Math.max(lift, 0.075 * smooth((u - b + 0.55) / 0.35) * (u < b ? 1 - smooth((u - b + 0.16) / 0.16) ** 2 : 0));
    if (u >= b && u < b + 1.2) since = u - b;
  }
  const x = mix(-0.29, 0.29, toLeft),
    z = 0.3 + 0.06 * Math.sin(Math.PI * toLeft);
  m.bo = { x, z, lift };
  m.tsuku = since;
  const hold = (side, w) => ({ p: up(DOWN[side], k), to: [x, (side < 0 ? 1.13 : 1.01) * k + lift, z], k: w });
  m.arms = { [-1]: hold(-1, Math.max(1 - toLeft, both)), 1: hold(1, Math.max(toLeft, both)) };
  if (q.at === 'there') {
    // 木戸の外を、伸び上がるようにして見渡す。空いた手は腰へ
    const w = span(q.s, 0.3, 8.8, 0.7);
    m.look = 0.75 * w * Math.sin(q.s * 0.85 - 0.6);
    m.stoop = 0.09 * w;
    m.nod = -0.2 * w;
    m.arms[-1] = { p: up(blend(DOWN[-1], FLANK, w), k) };
    m.free = 0.3;
  } else {
    // 首を回す・肩をほぐす
    const w = span(u, over + 10, over + 13.6, 0.6),
      idle = q.calm; // 見に出ている間は、行く先を見る
    m.look = 0.34 * Math.sin((TAU * t) / 23) * (1 - w) * idle + 0.5 * w * Math.sin((u - over - 10) * 1.9);
    m.nod = 0.35 * w * Math.cos((u - over - 10) * 1.9);
    m.free = 1;
  }
  m.greet = 1;
  return m;
}

// ---- 興蔵寺の山伏 ----
/** 数珠を繰って唱える 2 人。何度か繰ると、数珠を押しもんで、深く拝む。 */
function tonaeru({ g, t, k }) {
  const T = 38,
    u = mod(t, T),
    s = t - 0.3 * g.order,
    m = at(g, g.order ? 0.56 : -0.56, 0, 0);
  const rub = span(u, 25, 29.4, 0.6),
    deep = span(u, 29.8, 34, 1.0),
    chant = 1 - Math.max(rub, deep);
  const tempo = 0.5 - 0.5 * Math.cos(TAU * 1.05 * s);
  m.nod = 0.35 + 0.16 * chant * tempo + 0.5 * deep;
  m.stoop = 0.03 + 0.02 * chant * tempo;
  m.bow = 2.3 * deep;
  const y = 1.12 + 0.24 * rub + 0.1 * deep,
    z = 0.275 - 0.03 * rub,
    r = 0.028 * rub * Math.sin(TAU * 3.1 * t),
    c = 0.012 * chant;
  m.arms = {
    [-1]: { p: up([-0.026, y + c * Math.sin(TAU * 1.05 * s) + r, z + c * Math.cos(TAU * 1.05 * s)], k) },
    1: { p: up([0.026, y - r, z], k) },
  };
  m.juzu = { y, z, swing: 0.25 * chant * Math.sin(TAU * 1.05 * s) + 0.9 * r * 20 };
  m.free = 0;
  return m;
}
/** 向かい合って、山の道の話をする 2 人（左の手は杖）。話す番は、9 秒ごとに替わる。 */
function kataru({ g, t, k }) {
  const T = 36,
    u = mod(t, T),
    me = g.order,
    m = at(g, 0, me ? 0.62 : -0.62, me ? Math.PI : 0),
    turn = u < 10 ? 0 : u < 19 ? 1 : u < 27 ? 0 : 1,
    mine = turn === me,
    p = u < 10 ? u : u < 19 ? u - 10 : u < 27 ? u - 19 : u - 27,
    w = span(p, 0.4, 8.2, 0.7);
  // 話す人は、右の手で峰の形をなぞり、遠くを指す
  const far = me ? 0 : span(u, 21, 25.4, 0.7),
    draw = [-0.1 + 0.14 * Math.sin(p * 1.5), 1.16 + 0.1 * Math.sin(p * 2.3 + 1), 0.34];
  m.arms = { [-1]: { p: up(blend(blend(DOWN[-1], draw, mine ? w : 0), [-0.42, 1.36, 0.36], far), k) } };
  m.nod = mine ? 0.25 * w * Math.sin(p * 3.1) : 0.8 * (beat(p, 2.4, 0.35) + beat(p, 3.3, 0.35) + beat(p, 6.6, 0.4));
  m.look = 0.1 * Math.sin(t * 0.7 + me) * (1 - far) - 0.75 * (me ? -1 : 1) * span(u, 21.4, 25.8, 0.8);
  m.stoop = -0.1 * span(u, 30, 33.6, 0.6); // 体を反らせて笑う
  m.roll = 0.012 * Math.sin(t * 9) * span(u, 30.4, 33, 0.5);
  m.free = 0.35;
  return m;
}
/** 錫杖を突いて堂の前へ歩み出て、鐶を鳴らし、礼をして戻る人。 */
function shakujo({ g, t, k }) {
  const T = 46,
    u = mod(t, T),
    q = visit(g, u, [0, 0, 0], g.out || [0, 2.4, 0], { leave: 11, stay: 13, v: 0.46 }),
    { m } = q;
  const pace = 0.5; // 何 m ごとに突くか
  let lift = 0,
    since = null;
  if (m.speed > 0.08) {
    const s = mod(m.travel, pace) / pace;
    lift = 0.11 * Math.sin(Math.PI * clamp((s - 0.18) / 0.82));
    since = (s * pace) / 0.46;
  } else {
    // その場で、続けて突いて鐶を鳴らす
    const b = q.at === 'there' ? [2, 2.7, 3.4, 4.6] : [5, 5.7, 6.4];
    for (const c of b) {
      lift = Math.max(lift, 0.1 * smooth((q.s - c + 0.5) / 0.3) * (q.s < c ? 1 - smooth((q.s - c + 0.14) / 0.14) ** 2 : 0));
      if (q.s >= c && q.s < c + 1) since = q.s - c;
    }
  }
  const deep = q.at === 'there' ? span(q.s, 6, 10.5, 1.1) : 0;
  m.shaku = { x: -0.27, z: 0.31, lift, ring: since == null ? 0 : Math.exp(-3 * since) * Math.sin(since * 60) };
  m.tsuku = since != null && since < 1.2 ? since : null;
  m.bow = 2.0 * deep;
  m.nod = 0.3 * deep + 0.1;
  m.arms = {
    [-1]: { p: up(DOWN[-1], k), to: [-0.27, 1.12 * k + lift, 0.31], k: 1 },
    1: { p: up([0.035, 1.16 + 0.03 * deep, 0.21], k) }, // 片手で拝む
  };
  m.free = q.at === 'home' ? 0.6 * (1 - deep) : 0;
  return m;
}
/** 笈の紐を締め直す人。しゃがんで紐を引き、立って腰を伸ばす。笈は、前の地面に置いてある。 */
function oi({ g, t, k }) {
  const T = 48,
    u = mod(t, T),
    m = at(g, 0, 0, 0),
    low = smooth((u - 1.5) / 1.6) * (1 - smooth((u - 28) / 1.7));
  m.stance = 'crouch';
  m.depth = low;
  const tug = Math.max(0, Math.sin(TAU * 0.55 * u)) ** 2 * span(u, 4, 26, 0.6),
    hand = (s) => [s * (0.05 + 0.13 * (s < 0 ? tug : Math.max(0, Math.sin(TAU * 0.55 * u + 1.2)) ** 2 * span(u, 4, 26, 0.6))), 0.56 + 0.05 * tug, 0.42];
  // 立っている間: 腰の後ろに両手を当てて反り、額をぬぐう
  const back = span(u, 31, 37, 0.8),
    wipe = span(u, 38.4, 42.4, 0.6),
    rub = 0.05 * Math.sin(t * 5);
  m.arms = {
    [-1]: { p: up(blend(blend(DOWN[-1], WAIST, back), [BROW[0] + rub, BROW[1], BROW[2]], wipe), k), to: hand(-1), k: low },
    1: { p: up(blend(DOWN[1], left(WAIST), back), k), to: hand(1), k: low },
  };
  m.stoop = -0.2 * back + 0.05 * tug;
  m.nod = 0.6 * low - 0.5 * back + 0.2 * wipe;
  m.oi = 1;
  m.free = 0.5 * (1 - low);
  return m;
}

// ---- 馬寄場の博労（馬は、人の左の前。1 つの形の中で、人だけが動く。motion.man）----
/** 場所を移る: rows = [[時刻, 左, 前, 向き], …]。間は、足を運びながら移る。 */
function among(m, u, rows) {
  let n = 0;
  while (n < rows.length - 1 && u >= rows[n + 1][0]) n++;
  const a = rows[n],
    b = rows[n + 1];
  if (!b || a.length === 5) {
    // 5 つめの値があれば、次の行まで移っている間
    const w = b ? smooth((u - a[0]) / (b[0] - a[0])) : 0,
      to = b || a;
    m.man = { x: mix(a[1], to[1], w), z: mix(a[2], to[2], w), a: turnA(a[3], to[3], w) };
    m.stride = b ? 0.45 * Math.sin(Math.PI * clamp((u - a[0]) / (b[0] - a[0]))) : 0;
    m.travel = 0.5 * (n + w);
    return m.man;
  }
  m.man = { x: a[1], z: a[2], a: a[3] };
  m.travel = 0.5 * n;
  return m.man;
}
/** 届く所にある割合（0〜1）。なでる手は、相手が遠のいたら離す。 */
const within = (q, side, k) => 1 - smooth((Math.hypot(q[0] - side * 0.174 * k, q[1] - 1.21 * k, q[2]) - 0.47 * k) / (0.17 * k));
/** 馬の体の点を、いまの首の動きで移し、人の局所へ直す。 */
const onHorse = (steed, man, p) => local(steedPoint(steed, false, p), [man.x, man.z], man.a);
/** 首をなで、軽くたたき、前脚を持ち上げて蹄を見る。 */
function naderu({ g, t, k }) {
  const T = 54,
    u = mod(t, T),
    m = at(g, 0, 0, 0),
    steed = restless(t, g.id, 0.85), // なでられて、落ち着いている
    BY = [0.3, 0.62, 0.75],
    LEG = [0.4, 1.0, 2.78];
  const man = among(m, u, [[0, ...BY], [22, ...BY, 1], [25, ...LEG], [42, ...LEG, 1], [45, ...BY]]);
  const pick = smooth((u - 26.6) / 1.6) * (1 - smooth((u - 39.4) / 1.5)); // 脚を持ち上げている割合
  steed.fold = { side: -1, k: pick };
  if (pick > 0) {
    steed.hooves[0] = steed.hooves[1] = 0; // 前脚を取られている間は、ほかの脚で踏ん張る
    steed.hooves[2] *= 1 - pick;
    steed.hooves[3] *= 1 - pick;
    steed.nod += 0.12 * pick;
    steed.turn = mix(steed.turn, -0.3, pick * span(u, 30, 36, 1.2)); // 首を回して、足もとの人を見る
  }
  m.steed = steed;
  m.fumi = stampOf(steed, t);
  const bend = smooth((u - 25.2) / 1.5) * (1 - smooth((u - 40.2) / 1.6));
  m.stoop = 1.02 * bend;
  m.dip = 0.17 * bend || undefined;
  // 右の手: 首をなで下ろす → たたく → 蹄を支える
  const c = Math.cos((TAU * u) / 2.7),
    pat = span(u, 16.5, 21.5, 0.5),
    tap = 0.05 * Math.max(0, Math.sin(TAU * 1.5 * u));
  const neck = onHorse(steed, man, [0.86 - 0.185 - pat * tap, 1.36 + 0.1 * c * (1 - pat), 0.28 + 0.5 + 0.15 * c * (1 - pat)]),
    hoof = local([0.7, 0.42, 0.6], [man.x, man.z], man.a),
    near = 1 - smooth((u - 21.8) / 0.8) + smooth((u - 45.2) / 1.2);
  m.arms = {
    [-1]: { p: up(DOWN[-1], k), to: blend(neck, hoof, bend), k: Math.max(near * within(neck, -1, k), bend) },
    1: { p: up([0.17, 1.03, 0.3], k), to: [hoof[0] + 0.1, hoof[1] + 0.09 + 0.02 * Math.sin(t * 6), hoof[2] - 0.04], k: pick },
  };
  m.look = near * 0.45 * (1 - bend);
  m.hold = 1;
  m.nod = 0.7 * bend + 0.15 * near * c;
  m.free = 0.15 * (1 - bend);
  return m;
}
/** 首を振り上げる馬の轡を取って、鼻筋をなで、なだめる。 */
function nadameru({ g, t, k }) {
  const T = 42,
    u = mod(t, T),
    m = at(g, 0, 0, 0),
    steed = restless(t, g.id, 0.8),
    FACE = [0.57, 1.84, 2.57],
    man = among(m, u, [[0, ...FACE]]);
  // 14 秒ごとに、馬が首を振り上げる。なでられると、だんだん下がる
  const v = mod(u, 21),
    fuss = span(v, 1, 5.4, 0.5),
    calm = span(v, 7, 19, 2);
  steed.nod += 0.17 * fuss * Math.sin(TAU * 1.15 * v) - 0.08 * fuss + 0.2 * calm;
  steed.turn = steed.turn * 0.5 + 0.14 * fuss * Math.sin(TAU * 0.6 * v);
  steed.hooves[1] = Math.max(steed.hooves[1], fuss * Math.max(0, Math.sin(TAU * 1.0 * v)));
  m.steed = steed;
  m.fumi = stampOf(steed, t);
  const c = 0.5 - 0.5 * Math.cos((TAU * v) / 2.4);
  const nose = onHorse(steed, man, [0.86, 1.63 - 0.17 * c, 0.28 + 0.98 + 0.17 * c]),
    cheek = onHorse(steed, man, [0.86 - 0.14, 1.45, 0.28 + 1.03]);
  m.arms = { [-1]: { p: up([-0.16, 1.05, 0.3], k), to: [nose[0], nose[1], nose[2] - 0.05], k: calm * within(nose, -1, k) }, 1: { p: up([0.2, 1.1, 0.3], k), to: [cheek[0], cheek[1], cheek[2] - 0.03], k: 1 } };
  m.stoop = clamp((Math.hypot(cheek[0] - 0.174, cheek[1] - 1.21, cheek[2]) - 0.44) * 2.2, 0, 0.45); // 遠のいた頭へ、身を乗り出す
  m.nod = -0.3 * fuss + 0.1;
  m.look = 0.05 * Math.sin(t);
  m.hold = 1;
  m.free = 0.1;
  return m;
}

// ---- 馬上の武士と供・待つ人 ----
/** 馬を止めて待つ武士（0）と、轡を取る供（1）。供は馬の首をなで、主人に呼ばれて見上げ、うなずく。 */
function norite({ g, t, k }) {
  const T = 50,
    u = mod(t, T),
    steed = restless(t, g.id, g.count > 1 ? 0.7 : 0.25), // 轡を取られている馬は、あまり首を振らない
    call = span(u, 26, 36.5, 0.8);
  if (g.order === 0) {
    const m = at(g, 0, 0, 0);
    m.steed = steed;
    m.fumi = stampOf(steed, t);
    // 行く手をながめ、供のほうへ身を傾けて言いつけ、背筋を伸ばす
    m.look = mix(0.45 * Math.sin((TAU * t) / 19) + 0.12 * Math.sin((TAU * t) / 6.3), -0.62, call);
    m.nod = call * (0.9 + 0.3 * beat(u, 31, 0.4) + 0.3 * beat(u, 34, 0.4)) + 0.1;
    m.stoop = 0.12 * call - 0.07 * span(u, 40, 45, 0.9);
    m.free = 0.7 * (1 - call);
    return m;
  }
  const P = [-0.52, 1.12],
    a = mix(1.35, 1.85, call),
    m = at(g, ...P, a),
    put = (p) => local(steedPoint(steed, true, p), P, a);
  const stroke = span(u, 3, 14, 0.8) + span(u, 41, 48, 0.8),
    c = Math.cos((TAU * u) / 2.8),
    bit = put([-0.15, 1.42, 1.05]),
    neck = put([-0.2, 1.36 + 0.09 * c, 0.72 + 0.12 * c]);
  m.arms = {
    [-1]: { p: up(DOWN[-1], k), to: [bit[0], bit[1], bit[2] - 0.03], k: 1 },
    1: { p: up(blend(DOWN[1], left(FLANK), span(u, 16, 24, 0.8)), k), to: neck, k: stroke * within(neck, 1, k) },
  };
  m.stoop = clamp((Math.hypot(bit[0] + 0.174, bit[1] - 1.21, bit[2]) - 0.47) * 2.2, 0, 0.35);
  lookAt(m, P, a, [0, 0.1], call);
  m.nod = mix(0.1 + 0.15 * stroke * c, -1.25, call) + call * (0.9 * beat(u, 31.9, 0.35) + 0.9 * beat(u, 35, 0.4));
  m.bow = 0.8 * beat(u, 37.6, 0.7);
  m.look += 0.3 * (1 - call) * Math.sin((TAU * t) / 11);
  m.sway = 0;
  m.hold = 1;
  m.free = 0.6 * (1 - call) * (1 - stroke);
  return m;
}
/** 人を待つ武士。左の手を鯉口に添え、少し歩いては戻り、待つ相手の来るほうをうかがう。g.out は歩く先、g.see は、うかがう先 [左, 前]。 */
function machi({ g, t }) {
  const T = 52,
    u = mod(t, T),
    goal = g.out || [0, 1.6, 0],
    q = visit(g, u, [0, 0, 0], goal, { leave: 15, stay: 12, v: 0.62 }),
    { m } = q;
  const see = g.see || [0, 9],
    w = q.at === 'there' ? span(q.s, 0.8, 9.6, 0.9) : q.at === 'home' && u < 15 ? span(u, 3, 9, 0.9) : 0;
  lookAt(m, q.p, q.a, see, w);
  m.stoop = 0.07 * w; // 首を伸ばして見る
  m.nod = -0.15 * w + 0.5 * beat(u, 11.5, 0.5); // ため息
  m.roll = 0.01 * Math.sin(t * 0.7);
  m.gesture = 0;
  m.free = (1 - w) * (q.at === 'home' || q.at === 'there' ? 1 : 0.3);
  return m;
}
const POLE = { ground: [-0.44, 0.39, 0.16], shoulder: [-0.17, 1.3, 0] }; // 挟箱の棒の、肩に当たる所（人の局所。m）
/** 挟箱の供。下ろして待ち、担ぎ直し、門の奥をうかがって、また下ろす。 */
function tomo({ g, t, k }) {
  const T = 56,
    u = mod(t, T),
    m = at(g, 0, 0, 0),
    lift = smooth((u - 17.2) / 2.0) * (1 - smooth((u - 35.4) / 2.0)), // 0 = 地面・1 = 肩の上
    grab = smooth((u - 15.4) / 1.2) * (1 - smooth((u - 38.2) / 1.0)),
    bend = span(u, 15.2, 18.8, 1.3) + span(u, 35.8, 39.6, 1.3);
  const P = blend(POLE.ground, [POLE.shoulder[0], POLE.shoulder[1] * k, POLE.shoulder[2]], lift);
  P[0] -= 0.12 * Math.sin(Math.PI * lift);
  m.hako = { p: P, tilt: 0.22 * Math.sin(Math.PI * lift) }; // 組の座標（この人は、向きも場所も変えない）
  m.hold = 1;
  m.stoop = 0.85 * bend;
  m.dip = 0.16 * bend || undefined;
  // 右の手は棒の先の側。左の手は、かがむ間、膝に突く。下ろしている間は、腰に手を当てる
  const hip = span(u, 2, 13, 0.8) + span(u, 45, 53.5, 0.8);
  m.arms = {
    [-1]: { p: up(blend(DOWN[-1], FLANK, hip), k), to: [P[0], P[1] + 0.26 * Math.sin(m.hako.tilt), P[2] + 0.26], k: grab },
    1: { p: up(DOWN[1], k), to: up([0.13, 0.57, 0.2], k), k: bend },
  };
  const peer = span(u, 22, 32, 1);
  m.look = clamp(toward([0, 0], 0, g.see || [0, 9]), -1.05, 1.05) * peer; // 体は動かさず、首だけで見る
  m.stoop += 0.06 * peer;
  // 肩をほぐす
  const loosen = span(u, 40.4, 44.4, 0.5);
  m.roll = 0.05 * loosen * Math.sin((u - 40.4) * 3.6);
  m.nod = 0.5 * bend + 0.3 * loosen;
  m.free = (1 - peer) * (1 - bend);
  return m;
}
/** 道具箱を下ろして、ひと休みの職人。汗をぬぐい、箱に腰を掛けてあおぎ、立って伸びをし、肩を回す。箱は、すぐ後ろ。 */
function yasumi({ g, t, k }) {
  const T = 60,
    u = mod(t, T),
    sit = smooth((u - 17.4) / 1.6) * (1 - smooth((u - 38.6) / 1.5)),
    m = at(g, 0, -0.36 * sit, 0);
  if (sit > 0) Object.assign(m, { stance: 'sit', seat: 0.34, depth: sit });
  const wipe = span(u, 2, 8.4, 0.6),
    nape = span(u, 9.2, 14.6, 0.7),
    fan = span(u, 20, 37, 0.8),
    stretch = span(u, 41.6, 46.4, 1.1),
    shrug = span(u, 48, 55, 0.6),
    ring = (u - 48) * 2.4;
  let r = blend(DOWN[-1], [BROW[0] + 0.07 * Math.sin(t * 4.2), BROW[1], BROW[2]], wipe);
  r = blend(r, [-0.13, 1.36 + 0.04 * Math.sin(t * 3.4), 0.1], nape);
  r = blend(r, [-0.17, 1.17 + 0.05 * Math.sin(TAU * 1.7 * t), 0.3 + 0.03 * Math.cos(TAU * 1.7 * t)], fan);
  r = blend(r, [-0.1, 1.7, 0.02], stretch);
  r = blend(r, [SHOULDER[0], SHOULDER[1], 0.17], shrug); // 手拭いは、胸の前へ垂れる
  let l = blend(DOWN[1], [0.15, 0.98, 0.25], sit);
  l = blend(l, [0.1, 1.7, 0.02], stretch);
  l = blend(l, [0.25, 0.92 + 0.06 * Math.sin(ring), 0.05 + 0.08 * Math.cos(ring)], shrug);
  m.arms = { [-1]: { p: up(r, k) }, 1: { p: up(l, k) } };
  m.stoop = -0.14 * stretch + 0.06 * sit;
  m.nod = 0.15 * wipe + 0.5 * nape - 0.9 * stretch + 0.25 * shrug;
  m.look = 0.5 * fan * Math.sin((TAU * t) / 12) - 0.3 * nape;
  m.roll = 0.03 * shrug * Math.sin(ring);
  m.cloth = { flap: Math.sin(TAU * 1.7 * t) * fan + 0.3 * Math.sin(t * 4.2) * wipe, out: Math.max(nape, shrug, 2.4 * Math.sqrt(stretch * (1 - stretch))) }; // 首をぬぐう・肩に掛ける・腕を上げ下げする間は、端が胸の前へ垂れる
  m.dogu = [0, -0.36];
  m.free = 0.8 * (1 - Math.max(wipe, nape, stretch, shrug));
  return m;
}

// ---- 寺の門の内 ----
/** 向かい合って話す 2 人。g.kuse で、話の弾み方を替える。 */
function hanashi({ g, t }) {
  const T = 40,
    u = mod(t + 7 * (g.kuse ?? 0), T),
    me = g.order,
    m = at(g, 0, me ? 0.53 : -0.53, me ? Math.PI : 0);
  // 話す番: 0〜11 は 0 番、11〜20 は 1 番、20〜26 は 0 番。26〜31 は 2 人で笑い、31〜40 は、そろって境内をながめる
  const mine = me ? span(u, 11.2, 19.8, 0.6) : span(u, 0.4, 10.8, 0.6) + span(u, 20.2, 25.8, 0.6),
    hear = me ? span(u, 0.4, 10.8, 0.6) + span(u, 20.2, 25.8, 0.6) : span(u, 11.2, 19.8, 0.6),
    laugh = span(u, 26.2, 30.8, 0.5),
    see = span(u, 31.6, 39.2, 0.9);
  m.gesture = mine * (0.35 + 0.3 * Math.sin(t * 1.9) + 0.35 * beat(mod(u, 5.2), 2.6, 0.9)) + 1.35 * laugh * (me === (g.kuse ?? 0) % 2 ? 1 : 0.55);
  m.nod = hear * (0.9 * beat(mod(u + me, 3.7), 1.6, 0.34) + 0.6 * beat(mod(u + me, 3.7), 2.3, 0.3)) + 0.2 * mine * Math.sin(t * 2.7);
  m.bow = laugh * (0.22 + 0.14 * Math.sin(t * 12 + me)) + 0.5 * beat(u, 20, 0.6);
  m.look = 0.12 * Math.sin(t * 0.83 + 2 * me) * (1 - see);
  lookAt(m, [0, me ? 0.53 : -0.53], me ? Math.PI : 0, g.see || [6, 2], see);
  m.roll = 0.02 * hear * Math.sin(t * 0.6);
  m.free = 0.3 * (1 - laugh);
  return m;
}
/** 連れ立って堂の前へ進み、並んで拝み、戻る 2 人。戻ると、話をする。g.out は、拝む所 [左, 前, 向き]。 */
function sankei({ g, t }) {
  const goal = g.out || [0, 5, 0],
    v = g.pace ?? 0.66,
    far = Math.hypot(goal[0], goal[1]) / v,
    T = 2 * far + 34,
    u = mod(t, T),
    side = g.order ? -0.34 : 0.34,
    away = Math.atan2(goal[0], goal[1]),
    // 並びは、歩く向きに直角にそろえる
    home = [side * Math.cos(away), -side * Math.sin(away), away + (g.order ? 0.75 : -0.75)],
    end = [goal[0] + side * Math.cos(goal[2]), goal[1] - side * Math.sin(goal[2]), goal[2]];
  const q = visit(g, u, home, end, { leave: 14, stay: 13, v: Math.hypot(end[0] - home[0], end[1] - home[1]) / far }),
    { m } = q;
  if (q.at === 'there') {
    const pray = span(q.s, 1.2, 9.2, 0.9);
    m.gesture = 1.5 * pray; // 袖の中でそろえた手を、胸の前へ上げて合わせる
    m.bow = 1.5 * span(q.s, 2.2, 8, 1.2) + 0.7 * beat(q.s, 10.2, 0.8);
    m.nod = 0.5 * pray;
    m.free = 0;
  } else if (q.at === 'home') {
    // 向き合って話す（始めと、戻ったあと）
    const p = u < 14 ? u : u - (T - 7);
    m.gesture = (g.order ? 0.7 * beat(p, 4, 1) : 0.7 * beat(p, 1.6, 1) + 0.8 * beat(p, 8.4, 1.1));
    m.nod = g.order ? 0.8 * (beat(p, 2.6, 0.35) + beat(p, 9.6, 0.35)) : 0.8 * beat(p, 5.2, 0.35);
    m.free = 0.5;
  } else {
    // 歩きながら、ときどき顔を見合わせる
    m.look = (g.order ? 0.8 : -0.8) * (q.at === 'back' ? 1 : 1) * span(q.s, 0.4 * q.T, 0.75 * q.T, 0.7);
    m.free = 0;
  }
  return m;
}
/** 子の手を引いて拝みに行く。大人（0）の右の手と、子（1）の左の手をつなぐ。kid は子の背丈・big は大人の背丈の比。 */
const HAND = [-0.262, 0.72, 0.07]; // 大人の、下ろした右の手（身長比。people_acts.js の tebiki と同じ）
function tebiki({ g, t, k }) {
  const goal = g.out || [0, 5, 0],
    v = 0.52,
    far = Math.hypot(goal[0], goal[1]) / v,
    T = 2 * far + 38,
    u = mod(t, T),
    away = Math.atan2(goal[0], goal[1]),
    q = visit(g, u, [0, 0, away], goal, { leave: 11, stay: 18, v, pivot: 2.4 });
  if (g.order === 0) {
    const { m } = q;
    m.hold = 1;
    if (q.at === 'there') {
      m.gesture = 1.3 * span(q.s, 3, 10, 0.8);
      m.bow = 1.3 * span(q.s, 4, 9, 1.1);
      m.nod = 0.5 * span(q.s, 3, 10, 0.8) + 0.5 * beat(q.s, 1.4, 0.5);
      m.look = -0.75 * (span(q.s, 0.5, 2.8, 0.5) + span(q.s, 11, 14.5, 0.6)); // 子の顔を見る
    } else {
      const w = q.at === 'home' ? span(q.s, 2, 6.5, 0.7) : span(q.s, 0.35 * q.T, 0.7 * q.T, 0.6);
      m.look = -0.8 * w;
      m.nod = 0.75 * w + 0.4 * w * beat(mod(u, 3), 1.4, 0.35);
      m.free = 0.4 * (1 - w);
    }
    return m;
  }
  // 子は、大人の右に並ぶ。歩くときは少し弾み、止まっている間は、つないだ手を振って足をぶらつかせる
  const { p, a } = q,
    gap = 0.5,
    dx = -gap * Math.cos(a),
    dz = gap * Math.sin(a),
    m = Object.assign(at(g, p[0] + dx, p[1] + dz, a), { travel: q.m.travel + 1.5 * q.spin, speed: q.m.speed, stride: Math.max(q.m.stride, 0.6 * Math.sin(Math.PI * q.spin)) });
  const big = 0.93,
    swing = q.at === 'home' ? 0.05 * Math.sin(t * 2.6) : 0.02 * Math.sin(t * 5);
  m.arms = { 1: { p: up([0.16, 0.95, 0.14], k), to: [gap + HAND[0] * big, HAND[1] * big, HAND[2] * big + swing * 0.3], k: 1 } };
  m.hold = 1;
  m.hop = q.m.speed > 0.2 ? 0.02 * Math.abs(Math.sin(q.m.travel * 4.2)) : 0;
  if (q.at === 'there') {
    m.bow = 1.6 * span(q.s, 5, 8.6, 0.6) + 0.6 * beat(q.s, 10.4, 0.6); // 大人をまねて、少し遅れて頭を下げる
    m.look = 0.8 * (span(q.s, 2.2, 4.6, 0.4) + span(q.s, 11.4, 14, 0.5));
    m.nod = -0.7 * (span(q.s, 2.2, 4.6, 0.4) + span(q.s, 11.4, 14, 0.5));
  } else if (q.at === 'home') {
    m.look = 0.85 * span(q.s, 2.4, 6.2, 0.75) + 0.5 * q.calm * Math.sin(t * 0.9) * (1 - span(q.s, 2.4, 6.2, 0.75));
    m.nod = -0.8 * span(q.s, 2.4, 6.2, 0.75);
    m.roll = 0.05 * q.calm * Math.sin(t * 2.6);
    m.free = 0.5;
  }
  return m;
}
/** 年寄り（1）の腕に手を添えて、ゆっくり歩く娘（0）。 */
function itawaru({ g, t, k }) {
  const goal = g.out || [0, 3.4, 0],
    v = 0.34,
    far = Math.hypot(goal[0], goal[1]) / v,
    T = 2 * far + 37.5, // 戻ってから、腰を伸ばし終えるまで
    u = mod(t, T),
    away = Math.atan2(goal[0], goal[1]),
    q = visit(g, u, [0, 0, away], goal, { leave: 12, stay: 14, v, pivot: 3.2 }),
    still = q.at === 'home' || q.at === 'there';
  if (g.order === 1) {
    const { m } = q,
      ache = still ? span(q.s, 6.4, 10.2, 0.8) : 0;
    m.hold = 1;
    m.stoop = 0.05 - 0.16 * ache; // 腰を伸ばす
    m.nod = -0.5 * ache + 0.3 * (1 - ache) + 0.7 * (still ? beat(q.s, 3.4, 0.4) + beat(q.s, 4.5, 0.4) : 0);
    m.look = still ? -0.7 * span(q.s, 1.6, 5.6, 0.6) : 0;
    m.free = 0.3;
    return m;
  }
  const { p, a } = q,
    gap = 0.52,
    m = Object.assign(at(g, p[0] - gap * Math.cos(a), p[1] + gap * Math.sin(a), a), { travel: q.m.travel + 1.6 * q.spin, speed: q.m.speed, stride: Math.max(q.m.stride, 0.6 * Math.sin(Math.PI * q.spin)) });
  m.arms = { 1: { p: up([0.2, 0.95, 0.18], k), to: [gap - 0.27, 0.86, 0.06], k: 1 } };
  m.hold = 1;
  m.look = still ? 0.9 * span(q.s, 1, 5.2, 0.6) - 0.5 * span(q.s, 7, 10.6, 0.7) : 0.7 * span(q.s, 1, q.T - 1, 0.8);
  m.nod = (still ? 0.5 * span(q.s, 1, 5.2, 0.6) : 0) + 0.35 * (1 - q.calm); // 歩く間は、足もとを見る
  m.free = 0.2;
  return m;
}
/** 境内を見回す人。少し歩いて、堂の屋根を見上げ、襟もとを直して戻る。g.see は、見る先 [左, 前]。 */
function miwatasu({ g, t }) {
  const T = 48,
    u = mod(t, T),
    q = visit(g, u, [0, 0, 0], g.out || [0, 2.2, 0], { leave: 13, stay: 14, v: 0.6 }),
    { m } = q;
  if (q.at === 'there') {
    const w = span(q.s, 0.9, 9, 0.9);
    lookAt(m, q.p, q.a, g.see || [0, 12], w);
    m.nod = -1.15 * w + 0.3 * w * Math.sin(q.s * 0.9);
    m.gesture = 1.1 * span(q.s, 10, 12.8, 0.6); // 袖を合わせて、襟もとへ
    m.bow = 0.9 * beat(q.s, 12, 0.8);
  } else if (q.at === 'home') {
    m.look = 0.75 * q.calm * Math.sin((TAU * t) / 15) * (1 - span(u, 5, 9, 0.8));
    m.gesture = 0.95 * span(u, 5, 8.6, 0.7);
    m.nod = 0.4 * span(u, 5, 8.6, 0.7);
  }
  m.free = q.at === 'home' ? 0.9 : 0.1;
  return m;
}
/** 竹ぼうきで境内を掃く僧。ときどき手を止めて、柄にもたれ、通る人に頭を下げる。 */
function souji({ g, t, k }) {
  const T = 44,
    u = mod(t, T),
    wide = g.wide ?? 1.1,
    on = 1 - span(u, 30, 41, 0.8), // 掃いている割合
    s = u < 30 ? u : u < 41 ? 30 : u - 11, // 掃いた秒（手を止めた間は進まない）
    p = (TAU * s) / 33,
    x = wide * Math.sin(p),
    v = ((wide * TAU) / 33) * Math.cos(p) * (on > 0.5 ? 1 : 0),
    m = at(g, x, 0, 0.4 * Math.cos(p) * on);
  Object.assign(m, { travel: Math.abs(x) * 0.7 + 4 * Math.floor(s / 16.5), speed: Math.abs(v), stride: 0.4 * smooth(Math.abs(v) / 0.12) });
  const sw = t * 2.45, // people_koyomi.js の竹ぼうきと同じく、軸の向き d が往復する
    a = 0.28 * Math.sin(sw) * on,
    raw = [0.5 - a - 0.42 * (1 - on), 0.93, -0.06 - 0.05 * Math.cos(sw) * on],
    l = Math.hypot(...raw),
    d = raw.map((q) => q / l),
    low = [-0.13 + 0.06 * (1 - on), 0.8 + 0.04 * (1 - on), 0.36];
  m.arms = { [-1]: { to: low }, 1: { to: low.map((c, n) => c + 0.44 * d[n]) } };
  m.broom = { p: low, d };
  m.stoop = 0.12 * on + 0.03;
  m.nod = 0.75 * on - 0.2 * (1 - on);
  m.sway = 0.1 * Math.sin(sw) * on;
  m.look = 0.5 * (1 - on) * Math.sin((u - 30) * 0.6);
  m.free = 1 - on;
  m.greet = 1 - on;
  return m;
}
/** 経の本を開いて読む僧。折りを繰り、少し歩いては戻る。 */
function kyo({ g, t, k }) {
  const T = 54,
    u = mod(t, T),
    q = visit(g, u, [0, 0, 0], g.out || [0, 2.4, 0], { leave: 18, stay: 14, v: 0.36 }),
    { m } = q;
  const w = 1 - span(u, 47, 53, 0.9), // 読んでいる割合（終わりに、押しいただく）
    turn = mod(t, 8.2),
    page = turn < 7.2 ? smooth((turn - 6.2) / 1.0) : 0, // 繰っている 1 折り
    over = smooth((turn - 6.2) / 1.0) * (1 - smooth((turn - 7.2) / 0.8)), // 右の手が、本の左へ渡っている割合
    y = 1.06 + 0.3 * (1 - w),
    z = 0.33 + 0.09 * (1 - w); // 押しいただくときは、下げた頭の前へ出す
  // 行を追って、うつむいた顔が、右から左へゆっくり動く
  m.nod = 1.05 * w + 0.07 * w * Math.sin(t * 2.6) + 0.3 * (1 - w);
  m.look = 0.16 * w * (2 * (smooth(turn / 6.2) - smooth((turn - 6.4) / 1.7)) - 1);
  m.bow = 1.2 * span(u, 48, 52.4, 0.9);
  m.stoop = 0.04;
  m.arms = { [-1]: { p: up([-0.125 + 0.17 * over, y + 0.05 * Math.sin(Math.PI * over) + 0.02 * over, z + 0.02], k) }, 1: { p: up([0.125, y, z + 0.02], k) } };
  m.kyo = { y, z, page, over, open: 1 - 0.75 * (1 - w) };
  m.free = 0;
  return m;
}
/** 参る人（0）と僧（1）。女は歩み寄って手を合わせ、僧は合掌で応え、堂の話をする。 */
function gassho({ g, t }) {
  const T = 50,
    u = mod(t, T);
  if (g.order === 0) {
    const q = visit(g, u, [0, -1.75, 0.35], [0, -0.55, 0], { leave: 7, stay: 26, v: 0.6 }),
      { m } = q;
    if (q.at === 'there') {
      m.gesture = 1.45 * (span(q.s, 0.5, 5.4, 0.8) + span(q.s, 21.4, 25.6, 0.8));
      m.bow = 1.6 * (span(q.s, 1.3, 4.6, 1) + span(q.s, 22, 25, 0.9));
      m.nod = 0.4 * span(q.s, 0.5, 5.4, 0.8) + 0.85 * (beat(q.s, 9.4, 0.35) + beat(q.s, 12.2, 0.35) + beat(q.s, 13.1, 0.35) + beat(q.s, 18.7, 0.35));
      lookAt(m, q.p, q.a, g.see || [5, 6], span(q.s, 14, 18, 0.8));
      m.free = 0;
    } else m.free = 0.7;
    return m;
  }
  const m = at(g, 0, 0.6, Math.PI),
    s = u - 9; // 女が前に立ってからの秒
  m.gesture = 1.4 * (span(s, 1.1, 6, 0.8) + span(s, 22, 26.2, 0.8)) + 0.75 * span(s, 13.6, 18, 0.7);
  m.bow = 0.95 * (span(s, 1.9, 5.2, 1) + span(s, 22.6, 25.6, 0.9));
  m.nod = 0.25 + 0.5 * (beat(s, 8.2, 0.4) + beat(s, 10.8, 0.4) + beat(s, 19.6, 0.4));
  lookAt(m, [0, 0.6], Math.PI, g.see || [5, 6], span(s, 13.8, 17.4, 0.8));
  const alone = 1 - smooth((s + 1.2) / 1.2) + smooth((s - 27) / 1.2); // 1 人でいる間
  m.look = mix(m.look, 0.3 * Math.sin((TAU * t) / 13), alone);
  m.free = 0.8 * alone;
  m.greet = alone;
  return m;
}
/** 決まった場面の無い人: その場で、まわりをながめ、足を踏み替える。 */
function tatazumu({ g, t }) {
  const u = mod(t, 33),
    m = at(g, 0, 0, 0);
  m.look = 0.6 * Math.sin((TAU * t) / 17) * (1 - span(u, 12, 17, 0.9));
  m.nod = 0.5 * span(u, 12, 17, 0.9);
  m.gesture = 0.5 * span(u, 20, 23.5, 0.8);
  m.free = 1;
  return m;
}

const SCENES = { kosatsu, kido, tonaeru, kataru, shakujo, oi, naderu, nadameru, norite, machi, tomo, yasumi, hanashi, sankei, tebiki, itawaru, miwatasu, souji, kyo, gassho, tatazumu };
export const SCENE_NAMES = Object.keys(SCENES);
/** 夜: 提灯を提げて、始めの所に立つ。棒を持つ木戸守は、昼と同じ番をする。 */
function atNight(path, t) {
  const [x, y, yaw] = path.home,
    u = t + 5 * path.game.order;
  return {
    x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, bow: 0, gesture: 0, act: 'chochin', free: 1,
    look: 0.7 * Math.sin((TAU * u) / 14) + 0.15 * Math.sin((TAU * u) / 4.3),
    nod: 0.3 * Math.sin((TAU * u) / 9) + 0.1,
    arms: { 1: { p: up([0.225, 0.79, 0.07], path.k ?? 1) } }, // 提灯は右の手。空いた左の手は下ろす
  };
}
export function tomariAt(path, t) {
  const { scene } = path.game;
  if (mood.night && scene !== 'kido') return atNight(path, t);
  return (SCENES[scene] || tatazumu)({ g: path.game, path, t, k: path.k ?? 1 });
}

// ---- 土台: 立ち止まっている人の全員に重ねる息・重心・目 ----
/** その場のしぐさ（people_motion.js の idle）ごとの、よそを見てよい割合。無いしぐさ（手もとの仕事）は 0。 */
const FREE = {
  guard: 1, sit: 0.9, endai: 0.8, toshi: 0.35, gossip: 0.35, bucket: 0.35, browse: 0.3, clerk: 0.5, serve: 0.4, call: 0.7, vend: 0.7, tea: 0.4, komori: 0.6, draw: 0.2, komami: 0.25, miru: 0.25, miruta: 0.35, miruko: 0.25,
};
const REACH = 7.5, // この距離までの人を見る（m）
  NEAR = 28; // 細かい形で描く距離（people.js の near）まで。遠い人は、そのまま
/** 重心（-1 = 右脚 〜 1 = 左脚）。5〜9 秒ごとに、1 秒あまりかけて乗せ替える。人ごとにずれる。 */
export function weightAt(i, t) {
  const P = 5.2 + 3.6 * hash(i * 1.7),
    s = t / P + hash(i * 2.9 + 1),
    n = Math.floor(s),
    v = (q) => {
      const h = hash(i * 0.37 + q * 1.31);
      return (mod(q, 2) ? 1 : -1) * (h < 0.22 ? 0.15 : 0.55 + 0.45 * h);
    };
  return mix(v(n - 1), v(n), smooth(((s - n) * P) / 1.35));
}
/** 目を向ける間か（0〜1）。6〜11 秒ごとに、3 秒ほど。 */
export function glanceAt(i, t) {
  const P = 6.2 + 4.6 * hash(i * 3.1 + 2),
    u = mod(t + P * hash(i * 4.7), P);
  return smooth((u - 0.4) / 0.75) * smooth((3.6 + hash(i * 5.3) - u) / 0.85);
}
/**
 * 近くの人の並び list（people.js の candidates）の、立ち止まっている人に、息・重心・目を重ねる。
 * 目を向ける相手は、いまそばを歩いている人か馬か、駕籠・大八車（bodies）。memo は 人の番号 → いま向いている角（People が持ち、時刻が飛んだら捨てる）。
 */
export function alive(list, bodies, memo, t, dt, waits) {
  const movers = [];
  for (const c of [...list, ...bodies]) if ((c.motion?.speed ?? 0) > 0.3 || c.horse) movers.push(c);
  for (const c of list) {
    if (c.d > NEAR || c.post) continue;
    const m = (c.motion ||= { x: c.x, y: c.y, yaw: c.yaw, travel: 0, speed: 0, stride: 0, chat: 0, look: 0, nod: 0, bow: 0, gesture: 0, free: 1 });
    if (m.play || m.off || m.hop > 0.03 || m.trot || m.gallop) continue;
    const halt = c.path?.points || c.path?.tomo != null ? (m.speed > 0.05 ? 1 - (waits.get(c.path?.retsu ?? c.i)?.ease ?? 1) : 1) : (m.speed ?? 0) > 0.05 ? 0 : 1; // 立ち止まっている割合
    if (halt < 0.05) continue;
    const small = c.kid ? 0.8 : 1;
    m.breath = halt * Math.sin((TAU * t) / ((c.kid ? 2.7 : 3.5) + 0.9 * hash(c.i * 6.1)) + TAU * hash(c.i * 7.7));
    const busy = c.path?.game && !m.man && c.path.game.kind !== 'tomari'; // 道具や相手と手を合わせる遊び・行事は、体の位置を動かさない
    if (!m.stance && !m.feet && !m.dip && !m.swing && !m.work && !m.hold && !c.horse && !busy) {
      m.weight = halt * small * weightAt(c.i, t) * (m.stoop > 0.5 ? 0 : 1);
      m.roll = (m.roll ?? 0) + 0.004 * halt * Math.sin(t * 0.61 + 9 * hash(c.i)) + 0.0025 * halt * Math.sin(t * 1.37 + c.i);
    }
    // 目: 手の空いている間だけ
    const free = halt * (m.free ?? (c.path?.idle ? FREE[c.path.idle] ?? 0 : c.path?.game ? FREE[c.path.gear] ?? 0 : c.path?.points || c.path?.tomo != null ? 0.8 : 0.9));
    if (free < 0.03) {
      memo.delete(c.i);
      continue;
    }
    const w = glanceAt(c.i, t),
      yaw = c.yaw - (m.sway ?? 0);
    let best = null,
      score = REACH;
    for (const o of movers) {
      if (o === c || (c.path?.game && o.path?.game?.id === c.path.game.id)) continue;
      const dx = o.x - c.x,
        dy = o.y - c.y;
      if (Math.abs(dx) > REACH || Math.abs(dy) > REACH) continue;
      const d = Math.hypot(dx, dy),
        a = -wrap(Math.atan2(dx, dy) - yaw);
      if (d < 0.3 || Math.abs(a) > 2.1 || d + 1.2 * Math.abs(a) > score) continue;
      score = d + 1.2 * Math.abs(a);
      best = { a, d, o };
    }
    let s = memo.get(c.i);
    if (best) {
      if (!s) memo.set(c.i, (s = { a: best.a, w: dt > 0 ? 0 : w }));
      s.a += (best.a - s.a) * (dt > 0 ? 1 - Math.exp(-3.6 * dt) : 1);
    }
    if (!s) continue;
    s.w += ((best ? w : 0) - s.w) * (dt > 0 ? 1 - Math.exp(-4.5 * dt) : 1);
    if (s.w < 0.01 && !best) {
      memo.delete(c.i);
      continue;
    }
    const k = s.w * free,
      head = clamp(s.a, -1.05, 1.05);
    m.look = mix(m.look ?? 0, head, k);
    if (!m.hold) m.sway = (m.sway ?? 0) + k * clamp(s.a - head, -0.35, 0.35); // 物に手を添えている人は、首だけで見る
    m.chat = Math.max(m.chat ?? 0, k);
    if (best) m.nod = mix(m.nod ?? 0, best.o.horse ? -0.3 : best.o.kid && !c.kid ? 0.35 : c.kid && !best.o.kid ? -0.45 : 0, 0.7 * k);
    // 門番や僧は、そばを通る人に、軽く頭を下げる
    if (m.greet && best && !best.o.kid) m.bow = (m.bow ?? 0) + 0.55 * m.greet * Math.max(s.w, 0.6) * smooth((3.6 - best.d) / 1) * smooth((best.d - 1) / 0.7);
  }
}
