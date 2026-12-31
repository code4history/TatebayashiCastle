// 町の暮らしの人の動き（演出。館林の資料の裏づけは無い）: 子守・縁台の年寄り・年寄りの立ち話。three.js に頼らない。
// その場にいる人（people.json の acts）の姿を、時刻だけから決める。返す値は people_motion.js の idle と同じ物に、次を足した物:
//   roll 体ごと左右へ傾ける角（ラジアン）・sway 体ごとの向きの揺れ・hop 体ごと持ち上がる高さ（m）・dip 膝を曲げて腰を落とす高さ
import { actOf } from './people_acts.js';

const TAU = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mod = (x, n) => ((x % n) + n) % n;

/** 時刻 t の波・山・区間。people_motion.js の idle と同じ形。 */
export const clock = (t) => ({
  wave: (period, shift = 0) => Math.sin((TAU * (t + shift)) / period),
  beat: (period, at, width) => Math.max(0, 1 - ((mod(t, period) - at) / width) ** 2) ** 2,
  span: (period, from, to, ramp = 0.6) => {
    const u = mod(t, period);
    return smooth((u - from) / ramp) * smooth((to - u) / ramp);
  },
});

/** 子守の体の揺れ。立っている間も、ゆっくり歩く間も重ねる。ときどき、膝を使って背の子をゆすり上げる。 */
export function lull(t, still = 1) {
  const { wave, span } = clock(t);
  // ゆすり上げ: 腰を落として、はね上げる（11 秒に 1 度、2 回続けて）
  const u = mod(t, 11);
  let dip = 0,
    hop = 0;
  for (const at of [7.6, 8.35]) {
    const k = (u - at) / 0.6;
    if (k > 0 && k < 1) {
      dip += 0.055 * Math.sin(Math.PI * Math.min(1, k / 0.55));
      hop += 0.022 * Math.sin(Math.PI * Math.max(0, (k - 0.5) / 0.5));
    }
  }
  const calm = 1 - 0.8 * span(11, 7.3, 9.2, 0.3);
  return { roll: 0.052 * still * calm * wave(3.3), sway: 0.13 * still * wave(6.6, 0.8), dip, hop, stoop: 0.05 + 0.9 * dip };
}

const MOVES = {
  komori(m, t, path) {
    const { beat, span } = clock(t);
    Object.assign(m, lull(t));
    const peek = span(17, 11.5, 14.6, 0.7); // 肩越しに、背の子の顔をのぞく
    m.look = (path.look ?? 0) * (1 - peek) + 0.85 * peek + 0.12 * Math.sin(t * 0.8) * (1 - peek);
    m.nod = 0.35 * peek + 0.4 * beat(17, 4, 0.5);
  },
  // 縁台に腰掛けた年寄り: 通りをながめ、隣と話し、うなずく。日なたで、うとうとする間もある
  endai(m, t, path) {
    const { wave, beat, span } = clock(t);
    const mate = path.look ?? 0,
      talk = mate ? span(26, 5, 15) : 0,
      doze = mate ? 0 : span(48, 28, 42, 2.5);
    m.look = mate * talk + (0.5 * wave(19) + 0.1 * wave(5.7)) * (1 - talk) * (1 - doze);
    m.nod = 0.9 * doze * (0.85 + 0.15 * wave(3.6)) + talk * (0.7 * beat(26, 7.4, 0.35) + 0.6 * beat(26, 11.8, 0.35)) + 0.15;
    m.stoop = 0.12 + 0.03 * wave(4.4) + 0.1 * doze;
    m.gesture = 0;
  },
  // 年寄りの立ち話: 交互に話し、腰を伸ばし、会釈する
  toshi(m, t, path) {
    const { wave, beat, span } = clock(t);
    const mine = path.turn ? span(20, 10.5, 18.5) : span(20, 1, 9);
    m.look = 0.12 * wave(5.3) + 0.35 * span(20, 18.6, 20, 0.4);
    m.gesture = 0.75 * mine * Math.max(0, wave(3.1)); // 杖を突いた手は動かない（形の側で、体に付いた部位）
    m.nod = (1 - mine) * (0.8 * beat(5, 2, 0.35) + 0.5 * beat(5, 3.1, 0.3)) + 0.15;
    m.bow = 0.5 * beat(20, path.turn ? 9.6 : 19.2, 0.7);
    m.stoop = -0.12 * beat(40, 31, 1.6); // 腰を伸ばす
    m.roll = 0.012 * wave(4.7);
  },
};

export const townMoves = (kind) => MOVES[kind];

/** その場にいる人（acts）の、時刻 seconds の姿。知らないしぐさなら null（people_motion.js の idle が決める）。 */
export function townIdle(path, seconds) {
  const move = MOVES[path.idle];
  if (!move) return null;
  const [x, y, yaw] = path.home;
  const act = actOf(path.idle) || {};
  const m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0, bow: 0, gesture: 0, stance: act.stance, seat: path.seat ?? act.seat, reach: act.reach };
  move(m, seconds + path.phase, path);
  return m;
}

// ---- 水まき（演出）----
// 店の戸口の前で、左の手桶から柄杓で汲み、右から左へ振って、通りへ扇の形に撒く。2〜3 杯ごとに少し移る。撒いた所は濡れて、1 分ほどで乾く。
// 撒く直前に、落ちる所を通る人がいれば、構えたまま待つ（people_motion.js の giveWay。待った分は時計の遅れになる）。
export const DRY = 60, // 濡れた所が乾くまでの秒
  FLY = 0.5, // 水が柄杓を離れてから、地面に落ちるまでの秒
  CAST = 1.95; // 柄杓の口から、水の落ちる所のまん中まで（m）
const DIP = 3.5, // 1 杯の秒（汲む → 引く → 撒く → 戻す）
  AIM = 1.75, // 1 杯の始めから、振り出すまで（ここで待つ）
  LET = 2.08, // 水が柄杓を離れる
  STROLL = 0.75; // 移るときの速さ
// 柄杓の持ち手（体の局所。身長比）と、柄の先の向き。[秒, 手 [x, y, z], 向き [x, y, z], 前かがみ, うつむき, 腰のひねり]
const LADLE = [
  [0, [-0.3, 0.98, 0.25], [0.12, -0.28, 0.95], 0.1, 0.2, 0],
  [0.55, [-0.02, 0.985, 0.31], [0.53, -0.76, -0.37], 1.5, 1.5, 0.12],
  [0.85, [-0.03, 0.95, 0.3], [0.52, -0.78, -0.36], 1.7, 1.6, 0.12],
  [1.25, [-0.13, 1.06, 0.35], [0.25, 0.02, 0.96], 0.6, 0.7, 0],
  [1.65, [-0.4, 0.98, 0.05], [-0.72, -0.04, 0.69], 0.2, 0, -0.34],
  [1.8, [-0.41, 0.98, 0.04], [-0.75, -0.04, 0.66], 0.2, 0, -0.36],
  [2.08, [-0.22, 1.0, 0.43], [0.04, 0, 1], 0.5, 0.1, 0.02],
  [2.3, [0.03, 1.06, 0.37], [0.8, 0.08, 0.6], 0.4, 0.15, 0.28],
  [2.7, [-0.06, 1.02, 0.35], [0.5, -0.1, 0.86], 0.2, 0.25, 0.14],
  [3.5, [-0.3, 0.98, 0.25], [0.12, -0.28, 0.95], 0.1, 0.2, 0],
];
const PAIL = [0.41, 0.743, 0.105]; // 手桶を提げる左の手（体の局所。身長比）。手桶の胴が、着物の脇に当たらない所
const SCOOP = [-0.531, 0.761, 0.372]; // 汲む間の、柄杓の先から手への向き（長さ 1）
function keyed(rows, t) {
  let n = 0;
  while (n < rows.length - 2 && t > rows[n + 1][0]) n++;
  const a = rows[n],
    b = rows[n + 1],
    k = smooth((t - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((v, j) => (Array.isArray(v) ? v.map((q, i) => q + (b[j + 1][i] - q) * k) : v + (b[j + 1] - v) * k));
}

/** 撒く順（people.json の maki = { spots: [[東, 北], …], yaw, cups, rest }）を、時刻の表に直す。 */
export function prepareMaki(p) {
  const { spots, cups, rest } = p.maki,
    parts = [],
    casts = [];
  let t = 0;
  spots.forEach((at, n) => {
    for (let c = 0; c < cups[n]; c++) {
      parts.push({ kind: 'cup', from: t, to: t + DIP, at });
      casts.push({ t: t + LET + FLY, at });
      t += DIP;
    }
    const next = spots[(n + 1) % spots.length],
      far = Math.hypot(next[0] - at[0], next[1] - at[1]);
    if (n === spots.length - 1) {
      parts.push({ kind: 'rest', from: t, to: t + rest, at });
      t += rest;
    }
    const time = far / STROLL + 1.1;
    parts.push({ kind: 'walk', from: t, to: t + time, at, next, far });
    t += time;
  });
  return { ...p, parts, casts, cycle: t, face: (p.maki.yaw * Math.PI) / 180, k: p.maki.h };
}

export function sprinkle(path, seconds) {
  const { cycle, face, k } = path,
    t = mod(seconds + path.phase, cycle);
  const part = path.parts.find((q) => t < q.to) || path.parts.at(-1),
    u = t - part.from;
  const [x, y] = part.at;
  const m = { x, y, yaw: face, travel: 0, speed: 0, stride: 0, chat: 0, look: 0, nod: 0.1, bow: 0.1, clockAt: t, maki: true };
  let hand = LADLE[0][1],
    dir = LADLE[0][2];
  if (part.kind === 'cup') {
    [hand, dir, m.bow, m.nod, m.sway] = keyed(LADLE, u);
    m.scoop = smooth((u - 0.25) / 0.3) * smooth((1.15 - u) / 0.25); // 柄杓の先が、手桶の水に入っている割合
    // 落ちる所を通る人がいたら、振り出す手前で待つ
    m.ready = u > AIM - 0.1 && u < AIM;
    m.pour = u - LET;
  } else if (part.kind === 'rest') {
    const { wave, span } = clock(u);
    const w = span(1e6, 0.4, part.to - part.from - 0.4);
    m.look = 0.6 * w * wave(6.5);
    m.nod = 0.1 + 0.2 * w * Math.max(0, wave(4.1));
  } else {
    // 次の所へ: 横を向いて、少し歩いて、また通りを向く
    const [nx, ny] = part.next,
      time = part.to - part.from,
      way = Math.atan2(nx - x, ny - y),
      turn = Math.atan2(Math.sin(way - face), Math.cos(way - face));
    const go = clamp((u - 0.45) / (time - 1.1 + 0.2)),
      d = part.far * smooth(go);
    m.x = x + ((nx - x) * d) / (part.far || 1);
    m.y = y + ((ny - y) * d) / (part.far || 1);
    m.yaw = face + turn * smooth(u / 0.5) * smooth((time - u) / 0.55);
    m.travel = d;
    m.stride = smooth(Math.min(go, 1 - go) * 6) * (part.far > 0.1 ? 1 : 0);
    m.speed = m.stride * STROLL;
  }
  m.arms = { [-1]: { p: hand.map((v) => v * k) }, 1: { p: PAIL.map((v) => v * k) } };
  m.ladle = dir;
  if (m.scoop > 0) {
    // 汲む間は、柄杓の先が手桶の水に届く所へ手を持って行く（手桶は、かがんだ体の左の手から真下に下がる）
    const a = 0.23 * m.bow + 0.065 * m.nod,
      dy = (PAIL[1] - 0.84) * k,
      z = PAIL[2] * k;
    const pail = [PAIL[0] * k, 0.84 * k + dy * Math.cos(a) - z * Math.sin(a) - 0.15, dy * Math.sin(a) + z * Math.cos(a)];
    Object.assign(m.arms[-1], { to: pail.map((v, n) => v + 0.473 * SCOOP[n]), k: m.scoop, with: 1 }); // with: 手桶は左の手と一緒に動く（重心を移しても、柄杓の先が水から離れない）
  }
  // 水の落ちる所（待つかどうかの判定に使う）
  const reach = 0.3 * k + 0.45 + CAST;
  m.aim = [m.x + Math.sin(face) * reach, m.y + Math.cos(face) * reach];
  return m;
}

/**
 * 夕立で手を止めてから、家へ入って戻るまでの、手桶と柄杓の持ち方（people_rain.js が、その間の姿に重ねる）。
 * was は、手を止めたときの水まきの姿（sprinkle の返り値）、t は、手を止めてから（戻るときは、また撒き始めるまで）の秒。
 * 手桶は、撒く間と同じ所に左の手で提げ、柄杓は、汲む前と同じに、前へ向けて持つ。濡れた跡は、手を止めたときのまま（clockAt）。
 * 返り値の keep は、手を止めた姿の残る割合（0.7 秒で 0。汲みかけの手も、かがんだ体も、なだらかに戻す）。
 */
export function toteMaki(path, was, t) {
  const k = path.k,
    keep = 1 - smooth(t / 0.7),
    from = was.arms?.[-1],
    [, hand, dir] = LADLE[0];
  const right = { p: hand.map((v, n) => v * k + ((from?.p?.[n] ?? v * k) - v * k) * keep) };
  if (keep > 0 && from?.to) Object.assign(right, { to: from.to, k: (from.k ?? 1) * keep, with: 1 });
  return {
    keep,
    motion: { maki: true, clockAt: was.clockAt, ladle: dir.map((v, n) => v + ((was.ladle?.[n] ?? v) - v) * keep), scoop: (was.scoop ?? 0) * keep, arms: { [-1]: right, 1: { p: PAIL.map((v) => v * k) } } },
  };
}

/** 濡れた所: [東, 北, 濡れ具合 0〜1] の並び（立つ所ごとに 1 つ）。t は、その人の時計（m.clockAt）。続けて撒けば、また濃くなる。 */
export function wetSpots(path, t) {
  const reach = 0.3 * path.k + 0.45 + CAST;
  return path.maki.spots.map((at) => {
    let wet = 0;
    for (const c of path.casts) {
      if (c.at !== at) continue;
      const age = mod(t - c.t, path.cycle);
      wet = Math.max(wet, age < 0.18 ? age / 0.18 : 1 - age / DRY);
    }
    return [at[0] + Math.sin(path.face) * reach, at[1] + Math.cos(path.face) * reach, clamp(wet)];
  });
}
