// 雪の日の町の人と、館林の子の遊び（ネツキ・タケナンゴ）の動き（演出。館林の資料の裏づけは無い。遊びの名だけが、館林の民俗の本にある）。three.js に頼らない。
//
//   雪かき      戸口の前の雪を、木の鋤で押して集め、すくって脇へ投げる
//   雪玉の投げ合い  2 人ずつに分かれて、雪をすくい、握り、投げる。当たれば身をすくめ、外れれば横へ跳ぶ
//   雪だるま作り   2 つの玉を転がして大きくし、重ね、手でたたいて達磨の形にする。始めから出来上がりまで 1 度だけ（くり返さない）
//   ネツキ      先のとがった棒を、順に地面へ打ち込む。前の子の棒を倒せば勝ち
//   タケナンゴ    4 本の竹べらを放り上げ、手の甲で受ける
//
// 組の持ち方は people_games.js の path.game と同じ。道具の寸法は street_props_winter.js（試験で突き合わせる）。
// 歩く人の歩みの遅さ・雨具・傘は、people.js が PACE・SHORT と people_rain.js の snowWear で決める。
export const PACE = 0.74, // 雪の日の、歩く人の時計の進み（速さが、この割合になる）
  SHORT = 0.8; // 雪の日の歩幅
/** 雪の日になった時刻（人の時計。雪だるま作りの始まり。people.js が入れる）。 */
export const began = { at: 0 };
/** 雪の日に出さない遊び・しぐさ（地べたに座る・しゃがむ・外の縁台に腰掛ける）と、出さない乗り物。 */
export const REST = new Set(['mamagoto', 'kisago', 'draw', 'sumo', 'imomushi', 'ayatori', 'temari', 'koma', 'komami', 'endai', 'wash']);

const RAD = Math.PI / 180,
  TAU = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const mod = (x, n) => ((x % n) + n) % n;
const pulse = (u, a, b, edge = 0.3) => smooth((u - a) / edge) * smooth((b - u) / edge);
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** 組の局所の点 [左, 前] → 現地の [東, 北]。 */
const out = (g, x, z) => {
  const s = Math.sin(g.turn * RAD),
    c = Math.cos(g.turn * RAD);
  return [g.c[0] - c * x + s * z, g.c[1] + s * x + c * z];
};
const stand = (g, x, z, a = 0) => {
  const [px, py] = out(g, x, z);
  return { x: px, y: py, yaw: g.turn * RAD - a, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0, bow: 0, gesture: 0 };
};
const two = (right, left, k = 1) => ({ [-1]: { to: right.map((v) => v * k) }, 1: { to: left.map((v) => v * k) } });

// ---- 雪かき ----
export const SCOOP = 8.4; // すくって投げる 1 回の秒
/**
 * 鋤の構え（かく人の局所）: 下の握り p・軸の向き d（へらから柄の先へ）・へらに載った雪 load。u は 1 回の中の秒。
 * 柄の先が腹に当たらないように、体を turn だけ右へ開いて、柄を右の腰の脇へ通す。
 */
export function shovelAt(u) {
  const push = smooth(u / 3),
    lift = smooth((u - 3.1) / 0.9),
    toss = smooth((u - 4.15) / 0.45),
    back = smooth((u - 5) / 1.2);
  const up = lift * (1 - back),
    a = mix(0.93, 0.32, up) + 0.62 * toss * (1 - back); // 軸の仰ぎ角（押す間は、へらの先が地面に着く）
  const p = [mix(-0.1, -0.16, up), mix(0.62, 0.86, up) + 0.1 * Math.sin(Math.PI * toss), mix(0.42, 0.34, up)],
    turn = mix(0.5, 0.78, up);
  return { p, turn, d: [-Math.sin(turn) * Math.cos(a), Math.sin(a), -Math.cos(turn) * Math.cos(a)], load: smooth(u / 2.4) * (1 - smooth((toss - 0.35) / 0.4)), push, up, toss, back };
}
function yukikaki(path, t) {
  const g = path.game,
    n = Math.floor(t / SCOOP),
    u = t - n * SCOOP,
    q = shovelAt(u);
  // 3 筋を順にかく。押して 1.3 m 進み、投げたあと、下がりながら次の筋へ移る
  const row = (k) => 0.55 * (mod(k, 3) - 1),
    x = 0.29 + mix(row(n), row(n + 1), q.back * smooth((u - 5) / 3)), // 鋤は体の右にある。体は、その分だけ左に立つ
    z = -0.12 + 1.3 * q.push * (1 - smooth((u - 5.2) / 3)),
    twist = 1.15 * smooth((u - 3.6) / 0.8) * (1 - q.back); // 投げる側（左）へ向く
  const m = stand(g, x, z, twist - q.turn);
  const v = u < 3 ? (1.3 * 6 * (u / 3) * (1 - u / 3)) / 3 : u > 5.2 && u < 8.2 ? (1.3 * 6 * ((u - 5.2) / 3) * (1 - (u - 5.2) / 3)) / 3 : 0;
  const upper = q.p.map((c, i) => c + 0.42 * q.d[i]);
  Object.assign(m, { travel: 1.3 * n + (u < 5.2 ? 1.3 * q.push : 1.3 * (1 + smooth((u - 5.2) / 3))), speed: v, stride: 0.8 * smooth(v / 0.35) });
  m.arms = two(upper, q.p);
  m.shovel = { p: q.p, d: q.d, turn: q.turn, load: q.load };
  m.clod = q.toss > 0.35 && u < 5.3 ? (u - 4.35) / 0.8 : null; // 飛んで行く雪のかたまり（0〜1）
  m.stoop = 0.44 * (1 - q.up) + 0.1 * q.up;
  m.nod = 0.35;
  m.look = 0.6 * q.turn; // 顔は、へらの先へ
  m.dip = 0.1 * (1 - q.up) || undefined;
  return m;
}
/** 投げた雪が落ちる所（組の局所 [左, 前]）。脇の雪の山。 */
export const HEAP = [1.95, 0.75];

// ---- 雪玉の投げ合い ----
export const THROW = 7.2, // すくって投げるまでの 1 回の秒
  RELEASE = 3.3,
  FLIGHT = 0.62;
const SPOTS = [[0.95, -2.8], [-0.95, -2.6], [-0.95, 2.8], [0.95, 2.6]];
const shift = (k) => [0, 3.6, 1.7, 5.3][k];
/** k 番の子の n 回めの投げ: 相手の番号・当たるか・手を離れる時刻。 */
export function pitch(g, k, n) {
  const h = (j) => hash(g.id * 13.7 + k * 5.1 + n * 3.3 + j);
  return { to: (k < 2 ? 2 : 0) + (h(1) < 0.5 ? 0 : 1), hit: h(2) < 0.58, side: h(3) < 0.5 ? 1 : -1, at: n * THROW + RELEASE - shift(k) };
}
/** k 番の子に向かって来る玉のうち、いちばん近いもの: 着くまでの秒 due（着いたあとは負）と、当たるか。 */
function incoming(g, k, t) {
  let best = null;
  for (const j of k < 2 ? [2, 3] : [0, 1]) {
    const n = Math.floor((t + shift(j)) / THROW);
    for (const q of [pitch(g, j, n), pitch(g, j, n - 1)]) {
      const due = q.at + FLIGHT - t;
      if (q.to === k && due < 0.75 && due > -1.3 && (!best || Math.abs(due) < Math.abs(best.due))) best = { ...q, due };
    }
  }
  return best;
}
function yukigassen(path, t) {
  const g = path.game,
    k = path.k,
    o = g.order,
    [x, z] = SPOTS[o],
    n = Math.floor((t + shift(o)) / THROW),
    u = t + shift(o) - n * THROW,
    mine = pitch(g, o, n),
    come = incoming(g, o, t);
  const dodge = come && !come.hit ? smooth((0.6 - come.due) / 0.5) * (1 - smooth((-come.due - 0.35) / 0.8)) : 0,
    hurt = come?.hit ? smooth((0.02 - come.due) / 0.08) * (1 - smooth((-come.due - 0.45) / 0.6)) : 0;
  const face = o < 2 ? 0 : Math.PI,
    aim = SPOTS[mine.to],
    a = Math.atan2(aim[0] - x, aim[1] - z);
  const near = wrap(a - face) * pulse(u, 1.9, 4.2, 0.5);
  const m = stand(g, x + 0.36 * dodge * (come?.side ?? 0), z, face + near);
  const scoop = pulse(u, 0, 1.25, 0.35),
    pack = pulse(u, 1.1, 2.35, 0.3),
    wind = pulse(u, 2.3, RELEASE + 0.06, 0.4),
    let_go = smooth((u - RELEASE + 0.16) / 0.2) * (1 - smooth((u - RELEASE - 0.3) / 0.5));
  if (scoop > 0.02) Object.assign(m, { stance: 'crouch', depth: scoop });
  const rub = 0.03 * Math.sin(t * 13);
  let right = [-0.23, 0.8, 0.1],
    left = [0.23, 0.8, 0.1];
  const low = 1 - 0.42 * scoop; // しゃがむと、手の行き先も下がる
  right = blend(right, [-0.1, 0.3 / low, 0.5], scoop);
  left = blend(left, [0.1, 0.3 / low, 0.5], scoop);
  right = blend(right, [-0.05, 1.0 + rub, 0.34], pack);
  left = blend(left, [0.05, 1.0 - rub, 0.34], pack);
  right = blend(right, [-0.34, 1.42, -0.12], wind);
  left = blend(left, [0.2, 1.12, 0.4], wind);
  right = blend(right, [-0.1, 1.24, 0.52], let_go);
  right = blend(right, [-0.09, 1.38, 0.28], Math.max(hurt, 0.6 * dodge));
  left = blend(left, [0.09, 1.36, 0.28], Math.max(hurt, 0.6 * dodge));
  m.arms = { [-1]: { p: right.map((v) => v * k) }, 1: { p: left.map((v) => v * k) } };
  m.stoop = 0.22 * let_go - 0.12 * wind - 0.14 * hurt;
  m.nod = 0.9 * hurt + 0.3 * scoop;
  m.hop = 0.12 * 4 * clamp(dodge) * (1 - clamp(dodge));
  // 笑って、はねる
  const laugh = pulse(u, 4.4, 6.6, 0.4) * (mine.hit ? 1 : 0.3);
  if (!dodge && !hurt) m.hop += 0.07 * laugh * Math.abs(Math.sin(t * 7));
  m.ball = u > 1.3 && u < RELEASE ? { r: mix(0.5, 1, smooth((u - 1.3) / 0.8)) } : null; // 手の中の玉
  // 飛ぶ玉: 手を離れた所 → 相手の胸（外れる玉は、脇をかすめて後ろの地面へ）
  const f = (u - RELEASE) / FLIGHT;
  if (f >= 0 && f < 2.1) {
    const from = [x + 0.1 * (o < 2 ? -1 : 1) * k, 1.3 * k, z + 0.5 * k * (o < 2 ? 1 : -1)],
      back = o < 2 ? 1 : -1;
    const to = mine.hit ? [aim[0], 0.98 * k, aim[1] - 0.12 * back] : [aim[0] - 0.42 * mine.side * (o < 2 ? 1 : 1), 0.02, aim[1] + 1.5 * back];
    m.flying = { from, to, f: clamp(f), burst: f > 1 ? (f - 1) / 1.1 : 0, rise: 0.42 };
  }
  return m;
}
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;

// ---- 雪だるま作り ----
/** 作り始めてから q 秒の様子: 転がす玉（組の局所の場所・半径・転がった角）と、据えた雪だるまの段（null = まだ無い）。 */
const PATHS = [
  { from: [-3.6, -1.4], to: [0, 0], bend: [1.6, -2.6], r: [0.13, 0.36], t: [0, 34] },
  { from: [3.4, -1.0], to: [0.78, 0.1], bend: [1.2, -3.0], r: [0.09, 0.24], t: [39, 62] },
];
export const BUILD = { stack: 69, carve: 92, done: 118 };
export function snowmanAt(q) {
  const ball = PATHS.map(({ from, to, bend, r, t }) => {
    const k = clamp((q - t[0]) / (t[1] - t[0])),
      e = smooth(k),
      u = 1 - e,
      p = [0, 1].map((n) => u * u * from[n] + 2 * u * e * bend[n] + e * e * to[n]),
      d = [0, 1].map((n) => 2 * u * (bend[n] - from[n]) + 2 * e * (to[n] - bend[n])),
      far = Math.hypot(to[0] - from[0], to[1] - from[1]) + 1.6;
    return { p, d: Math.atan2(d[0], d[1]), r: mix(r[0], r[1], e), roll: (far * e) / mix(r[0], r[1], 0.6), moving: k > 0 && k < 1, k, on: q >= t[0], speed: (far * 6 * k * (1 - k)) / (t[1] - t[0]) };
  });
  // 2 つめの玉は、62〜69 秒に持ち上げて載せる
  const lift = smooth((q - 63.5) / 4.5);
  const stage = q < BUILD.stack ? null : q < BUILD.carve ? mix(0.36, 0.64, smooth((q - BUILD.stack) / 18)) : mix(0.68, 1, smooth((q - BUILD.carve) / 20));
  return { ball, lift, stage };
}
function yukidaruma(path, t, seconds) {
  const g = path.game,
    k = path.k,
    o = g.order,
    q = g.done ? BUILD.done + 40 + seconds : Math.max(0, seconds - g.wait); // done = はじめから出来上がっている組
  const s = snowmanAt(q),
    side = o ? -1 : 1;
  const place = (p, a) => stand(g, p[0], p[1], a);
  const behind = ({ p, d, r }, gap) => [p[0] - Math.sin(d) * (r + 0.34) + Math.cos(d) * gap, p[1] - Math.cos(d) * (r + 0.34) - Math.sin(d) * gap];
  let m, push = 0, pat = 0, hold = 0, low = 0.6;
  const [a, b] = s.ball;
  const toward = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
  const go = (from, to, w, secs, end, via = null) => {
    // 次の場所へ歩く（via は、雪だるまを回って行くときの、途中の所）
    const e = smooth(w),
      u = 1 - e,
      p = via ? [0, 1].map((n) => u * u * from[n] + 2 * u * e * (2 * via[n] - (from[n] + to[n]) / 2) + e * e * to[n]) : blend(from, to, e),
      far = Math.hypot(to[0] - from[0], to[1] - from[1]) * (via ? 1.3 : 1),
      dir = via ? toward(e < 0.5 ? from : via, e < 0.5 ? via : to) : toward(from, to);
    const v = (far * 6 * clamp(w) * (1 - clamp(w))) / secs;
    return Object.assign(place(p, dir + wrap(end - dir) * smooth((w - 0.8) / 0.2)), { travel: far * e, speed: v, stride: smooth(v / 0.5) });
  };
  // 2 人の並び順: 次の場所へ行く道が交わらない側に付く
  const cross = (f, h) => Math.hypot(f(1)[0] - h(1)[0], f(1)[1] - h(1)[1]) + Math.hypot(f(-1)[0] - h(-1)[0], f(-1)[1] - h(-1)[1]) > Math.hypot(f(1)[0] - h(-1)[0], f(1)[1] - h(-1)[1]) + Math.hypot(f(-1)[0] - h(1)[0], f(-1)[1] - h(1)[1]);
  const [endA] = snowmanAt(PATHS[0].t[1]).ball,
    startB = snowmanAt(PATHS[1].t[0]).ball[1],
    endB = snowmanAt(PATHS[1].t[1]).ball[1];
  const second = side * (cross((k) => behind(endA, 0.24 * k), (k) => behind(startB, 0.24 * k)) ? -1 : 1), // 2 つめの玉の、左右
    raise = second * (cross((k) => behind(endB, 0.24 * k), (k) => [0.78, 0.1 + 0.52 * k]) ? -1 : 1); // 持ち上げるときの、前後
  const home = raise > 0 ? [0.92, 0.55] : [-0.92, 0.6]; // 仕上げで立つ所（達磨の左右の前）
  if (o === 2) {
    // 小さい子: 脇で見て、はねる
    m = place([-1.5, 1.35], toward([-1.5, 1.35], s.ball[q < 39 ? 0 : 1].p));
    m.gesture = 0.9 * pulse(mod(t, 11), 3, 5.4, 0.5);
    m.hop = q > BUILD.done || mod(t, 13) < 2 ? 0.08 * Math.abs(Math.sin(t * 6.3)) : 0;
    if (q > BUILD.stack) m.yaw = g.turn * RAD - toward([-1.5, 1.35], [0, 0]);
  } else if (q < 34) {
    m = place(behind(a, 0.24 * side), a.d);
    push = 1;
    low = a.r;
    Object.assign(m, { travel: a.roll * a.r, speed: a.speed, stride: smooth(a.speed / 0.3) });
  } else if (q < 39) m = go(behind(endA, 0.24 * side), behind(startB, 0.24 * second), (q - 34) / 5, 5, startB.d);
  else if (q < 62) {
    m = place(behind(b, 0.24 * second), b.d);
    push = 1;
    low = b.r;
    Object.assign(m, { travel: b.roll * b.r, speed: b.speed, stride: smooth(b.speed / 0.3) });
  } else if (q < 71) {
    // 玉の前後に回って、2 人で持ち上げ、載せる
    const at = blend([0.78, 0.1], [0, 0], s.lift),
      face = raise > 0 ? Math.PI : 0,
      w = (q - 62) / 1.5;
    const from = behind(endB, 0.24 * second),
      to = [0.78, 0.1 + 0.52 * raise],
      mid = [(from[0] + to[0]) / 2 - 0.78, (from[1] + to[1]) / 2 - 0.1],
      wide = 0.62 / (Math.hypot(...mid) || 1);
    m = w < 1 ? go(from, to, w, 1.5, face, [0.78 + mid[0] * wide, 0.1 + mid[1] * wide]) : place([at[0], at[1] + 0.52 * raise], face);
    hold = smooth((q - 63) / 0.7) * (1 - smooth((q - 69.5) / 0.8));
    m.lifted = mix(0.24, 0.94, s.lift);
  } else {
    const w = (q - 71) / 1.8;
    m = w < 1 ? go([0, 0.52 * raise], home, w, 1.8, toward(home, [0, 0]), raise > 0 ? [0.55, 0.72] : [-0.85, -0.35]) : place(home, toward(home, [0, 0]));
    pat = smooth((q - 72.8) / 0.6) * (1 - smooth((q - BUILD.done) / 1));
  }
  let right = [-0.23, 0.8, 0.08],
    left = [0.23, 0.8, 0.08];
  if (o < 2) {
    // 手を、押す玉・持ち上げる玉・達磨の肌へ
    right = blend(right, [-0.13, Math.max(0.5, low * 1.5) / k, 0.36], push);
    left = blend(left, [0.13, Math.max(0.5, low * 1.5) / k, 0.36], push);
    const h = (m.lifted ?? 0.3) / k;
    right = blend(right, [-0.2, h, 0.34], hold);
    left = blend(left, [0.2, h, 0.34], hold);
    const beat = Math.max(0, Math.sin(t * 6.2 + 2 * o)),
      beat2 = Math.max(0, -Math.sin(t * 6.2 + 2 * o)),
      hy = 0.95 + 0.25 * Math.sin(t * 0.7 + o);
    right = blend(right, [-0.12, hy, 0.34 + 0.08 * beat], pat);
    left = blend(left, [0.12, hy - 0.12, 0.34 + 0.08 * beat2], pat);
    m.stoop = 0.45 * push * (1 - 0.5 * clamp(low / 0.4)) + 0.32 * hold * (1 - s.lift);
    m.dip = 0.07 * push || undefined;
    m.nod = 0.3 * push + 0.2 * pat;
    m.arms = two(right, left, k);
    if (q > BUILD.done) {
      // 出来上がり: 手を打って喜び、ときどき肌をなでる
      const clap = pulse(mod(t + 4 * o, 15), 2, 5, 0.4),
        rub = pulse(mod(t + 4 * o, 15), 8, 12, 0.5),
        open = 0.5 + 0.5 * Math.sin(t * 12);
      m.arms = two(blend(blend(right, [-0.03 - 0.1 * open, 1.12, 0.32], clap), [-0.1, 1.0 + 0.1 * Math.sin(t * 3), 0.42], rub), blend(blend(left, [0.03 + 0.1 * open, 1.12, 0.32], clap), [0.12, 0.92, 0.4], 0.6 * rub), k);
      m.hop = 0.06 * clap * Math.abs(Math.sin(t * 6));
      m.look = 0.4 * Math.sin(t * 0.6 + o) * (1 - rub);
    }
  }
  if (o === 0) m.snowman = s;
  return m;
}

// ---- ネツキ ----
export const TURN = 4.6;
/** ネツキの様子: 打つ番 who・その番の中の秒 u・地面に立っている棒と倒れた棒 [{ who, p: [左, 前], a: 傾き, down }]。拾う間は、棒が手に戻る。 */
export function netsukiAt(g, t) {
  const n = g.count ?? 3,
    round = n * TURN + 4.2,
    r = Math.floor(t / round),
    v = t - r * round,
    turn = Math.min(n, Math.floor(v / TURN)),
    u = v - turn * TURN;
  const h = (k, j) => hash(g.id * 9.1 + r * 4.7 + k * 2.3 + j);
  const spot = (k) => [0.2 * (h(k, 1) - 0.5) + 0.12 * (k - 1), 0.2 * (h(k, 2) - 0.5)];
  const sticks = [];
  const picking = turn >= n ? smooth((u - 1.2) / 0.5) : 0;
  for (let k = 0; k < n; k++) {
    const since = v - (k * TURN + HITS);
    if (since < 0 || picking > 0.5) continue;
    // 次の子の棒が当たって、倒れるか
    const next = k + 1 < n && h(k + 1, 3) < 0.55 ? v - ((k + 1) * TURN + HITS) : -1;
    sticks.push({ who: k, p: spot(k), a: 0.16 * (h(k, 4) - 0.5) * 2 + (next > 0 ? 1.4 * smooth(next / 0.22) : 0), dir: 6.28 * h(k, 5), down: next > 0.2 });
  }
  return { n, r, turn, u, sticks, spot, picking };
}
export const HITS = 1.75; // 番の始まりから、棒が地面に刺さるまで（秒）
function netsuki(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    q = netsukiAt(g, t),
    mine = q.turn === g.order,
    all = q.turn >= q.n;
  const m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0.45, bow: 0, gesture: 0 };
  // 構えて、振りかぶり、打ち下ろす
  const up = mine ? pulse(q.u, 0.5, HITS - 0.05, 0.55) : 0,
    strike = mine ? smooth((q.u - HITS + 0.2) / 0.2) * (1 - smooth((q.u - HITS - 0.45) / 0.6)) : 0,
    bend = all ? pulse(q.u, 0.7, 2.6, 0.6) : 0;
  let right = [-0.2, 0.92, 0.2],
    left = [0.23, 0.8, 0.08];
  right = blend(right, [-0.14, 1.52, 0.14], up);
  right = blend(right, [-0.02, 0.62, 0.52], strike);
  right = blend(right, [-0.05, 0.4, 0.55], bend);
  m.stoop = 0.42 * strike - 0.08 * up + 0.5 * bend;
  m.dip = 0.09 * strike + 0.12 * bend || undefined;
  m.arms = { [-1]: { to: right.map((v) => v * k) }, 1: { p: left.map((v) => v * k) } };
  m.nod += 0.3 * strike;
  if (!mine && !all && q.u > HITS && q.u < HITS + 1.6) m.hop = 0.07 * Math.abs(Math.sin(t * 7)); // はやす
  const have = !q.sticks.some((s) => s.who === g.order) && !(mine && q.u >= HITS);
  m.stick = have ? { up, strike } : null;
  if (g.order === 0) m.ground = q;
  return m;
}

// ---- タケナンゴ ----
export const TOSS = 9;
/** 4 本の竹べら: 放り上げてから落ちるまで。hand = 手の上（1）か、莚の上（0）か、back = 手の甲か、rise = 手からの高さ（m）、spin = 回った角。 */
export function takeAt(t) {
  const u = mod(t, TOSS),
    n = Math.floor(t / TOSS),
    fly = (u - 3) / 0.62;
  return {
    u,
    who: mod(n, 2),
    gather: pulse(u, 0.4, 2.4, 0.5),
    toss: pulse(u, 2.6, 3.3, 0.25),
    back: smooth((u - 3.05) / 0.25) * (1 - smooth((u - 5.6) / 0.4)),
    held: u > 1.6 && u < 6.2 ? 1 : 0,
    rise: fly > 0 && fly < 1 ? 0.95 * 4 * fly * (1 - fly) * 0.42 : 0,
    spin: fly > 0 ? Math.PI * clamp(fly) : 0,
    lay: smooth((u - 6.2) / 0.3),
  };
}
function takenango(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    q = takeAt(t),
    mine = q.who === g.order;
  const m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0.5, bow: 0, gesture: 0, stance: 'seiza', depth: 1 };
  let right = [-0.1, 0.86, 0.34],
    left = [0.1, 0.86, 0.34];
  if (mine) {
    right = blend(right, [-0.02, 0.62, 0.6], q.gather);
    right = blend(right, [-0.05, 0.98, 0.46], smooth((q.u - 2) / 0.5) * (1 - smooth((q.u - 6.4) / 0.5)));
    right = blend(right, [-0.05, 1.12, 0.46], q.toss);
    right = blend(right, [-0.02, 0.66, 0.6], pulse(q.u, 5.7, 6.9, 0.4));
    m.nod = 0.6 - 0.9 * pulse(q.u, 2.9, 3.9, 0.2);
  } else {
    const clap = pulse(q.u, 4, 5.6, 0.3),
      open = 0.5 + 0.5 * Math.sin(t * 12);
    right = blend(right, [-0.03 - 0.08 * open, 1.08, 0.34], clap);
    left = blend(left, [0.03 + 0.08 * open, 1.08, 0.34], clap);
    m.look = 0.15 * Math.sin(t);
  }
  m.arms = { [-1]: { p: right.map((v) => v * k) }, 1: { p: left.map((v) => v * k) } };
  if (mine) m.take = q;
  return m;
}

const MOVES = { yukikaki, yukigassen, yukidaruma, netsuki, takenango };
export const YUKI = new Set(Object.keys(MOVES));
export const yukiAt = (path, t, seconds) => MOVES[path.game.kind](path, t, Math.max(0, seconds - began.at));
