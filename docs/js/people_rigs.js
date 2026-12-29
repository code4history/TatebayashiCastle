// 町を行き来する乗り物（町駕籠・大八車）の動き（演出。館林の資料の裏づけは無い）。three.js に頼らない（試験と点検から読める）。
//
// 1 組 = 乗り物 1 つ + 担ぎ手・引く人・押す人・客。道順は、行きと帰りで道の反対の側を通る、閉じた線（model3d/people_rigs.py が引く）。
// 線の上の所々（stops）で止まって、下ろして休み、また動く。どこにいるかは時刻だけで決まる（先を横切る馬や、ほかの乗り物を待った遅れだけは覚える）。
// 座標は現地（x = 東・y = 北。m）、向きは北から時計回り（ラジアン）。乗り物の局所は、前が +z・左が +x・上が +y（street_props.js と同じ）。
const TAU = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mod = (x, n) => ((x % n) + n) % n;
const mix = (a, b, k) => a + (b - a) * k;
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;

/** 向き yaw の物の局所の点 [左 x, 前 z] → 現地の [東, 北]。 */
export const outward = (x, y, yaw, left, ahead) => [
  x - Math.cos(yaw) * left + Math.sin(yaw) * ahead,
  y + Math.sin(yaw) * left + Math.cos(yaw) * ahead,
];
/** 現地の点 → 向き yaw の物の局所 [左, 前]。 */
export const inward = (x, y, yaw, px, py) => {
  const dx = px - x,
    dy = py - y;
  return [-Math.cos(yaw) * dx + Math.sin(yaw) * dy, Math.sin(yaw) * dx + Math.cos(yaw) * dy];
};

// ---- 寸法（street_props.js の makeKago・makeDaihachi の返り値と同じ。試験で突き合わせる）----
export const KAGO = {
  reach: 1.2, // 棒のまん中から、担ぎ手の肩まで
  shoulder: 0.15, // 担ぎ手の体のまん中から、棒を載せる左の肩まで
  height: 1.3, // 棒の高さ
  drop: 0.17, // 下ろしたときに、棒が下がる高さ
  seat: 0.315, // 担いでいるときの座面の高さ
  sink: 0.12, // 客の腰が、座布団に沈む深さ
  sit: [0.1, -0.15], // 客の座る所（座面のまん中から [左, 前]）。力綱が顔の前に来ないように、少し左の後ろに座る
  rope: [0.855, 0.26], // 棒から下がる力綱の、手掛けの輪の [高さ, 前]
  long: 1.75, // まん中から、棒の先と、前後の人の体の外まで
  wide: 0.62,
};
export const CART = {
  radius: 0.63, // 車輪の半径（車軸の高さ）
  bar: [0.975, 1.925], // 梶棒の横木の [高さ, 車軸から前へ]
  grip: 0.21, // 横木を握る手の、まん中からの左右
  back: [1.026, -0.91], // 後ろの押し棒の [高さ, 車軸から]
  ahead: 0.32, // 引く人の体から、横木を握る手まで
  push: 0.55, // 押す人の体から、手のひらまで
  long: 2.3, // 車軸から、引く人の前・押す人の後ろまで
  wide: 0.62,
};
const barLong = Math.hypot(CART.bar[0] - CART.radius, CART.bar[1]),
  barRise = Math.atan2(CART.bar[0] - CART.radius, CART.bar[1]);
/** 梶棒の横木を、車軸の地面から h の高さに置くときの、荷台の傾き（ラジアン。下げるほど大きい）。 */
export const tiltFor = (h) => barRise - Math.asin(Math.max(-1, Math.min(1, (h - CART.radius) / barLong)));
/** 荷台が tilt だけ傾いたときの、荷台の点 [高さ, 前] の、車軸の地面からの [高さ, 前]。 */
export const onBed = ([h, z], tilt) => [
  CART.radius + (h - CART.radius) * Math.cos(tilt) - z * Math.sin(tilt),
  (h - CART.radius) * Math.sin(tilt) + z * Math.cos(tilt),
];

// ---- 道順 ----
const STEP = 0.1;
// 閉じた線を、等間隔の点に直す。at(s) は、始めから s m の所。
function loopOf(points) {
  const lens = [0],
    n = points.length;
  for (let i = 1; i <= n; i++) {
    const a = points[i - 1],
      b = points[i % n];
    lens.push(lens[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = lens[n],
    count = Math.max(8, Math.round(length / STEP)),
    step = length / count;
  const xs = new Float64Array(count + 1),
    ys = new Float64Array(count + 1);
  for (let k = 0, i = 1; k <= count; k++) {
    const s = k * step;
    while (i < n && s > lens[i]) i++;
    const a = points[i - 1],
      b = points[i % n],
      t = clamp((s - lens[i - 1]) / (lens[i] - lens[i - 1] || 1));
    xs[k] = mix(a[0], b[0], t);
    ys[k] = mix(a[1], b[1], t);
  }
  return { length, count, step, xs, ys };
}
function sample(track, s, xs = track.xs, ys = track.ys) {
  const u = mod(s, track.length) / track.step,
    i = Math.min(track.count - 1, Math.floor(u)),
    t = u - i;
  return [mix(xs[i], xs[i + 1], t), mix(ys[i], ys[i + 1], t)];
}

// 梶棒の先（横木）を引かれた車軸の道。横木との間は、いつも同じ長さ。曲がり角では、内側を遅れて回る。
function follow(track) {
  const { count, xs, ys, step } = track,
    ax = new Float64Array(count + 1),
    ay = new Float64Array(count + 1),
    roll = new Float64Array(count + 1);
  let [x, y] = sample(track, -CART.bar[1]);
  for (let lap = 0; lap < 2; lap++) {
    // 1 周めは、始まりの向きをなじませる
    roll[0] = 0;
    for (let k = 0; k <= count; k++) {
      const dx = xs[k] - x,
        dy = ys[k] - y,
        d = Math.hypot(dx, dy) || 1,
        go = d - CART.bar[1];
      const nx = x + (dx / d) * go,
        ny = y + (dy / d) * go;
      if (k) roll[k] = roll[k - 1] + Math.max(0, go);
      [x, y] = [nx, ny];
      ax[k] = x;
      ay[k] = y;
    }
  }
  return { ...track, ax, ay, roll, step };
}

const ACC = 1.15; // 歩き出し・止まるときの加減速（m/s²）
/** 設計図の側の 1 組（people.json の rigs）を、動きを求める形に直す。 */
export function prepareRig(r) {
  let track = loopOf(r.loop);
  if (r.kind === 'daihachi') track = follow(track);
  const stops = r.stops.map((p) => ({ ...p }));
  let t = 0;
  stops.forEach((p, n) => {
    const next = stops[(n + 1) % stops.length];
    const far = mod(next.s - p.s, track.length) || track.length;
    const v = Math.min(p.v, Math.sqrt(far * ACC));
    Object.assign(p, { from: t, far, cruise: v, go: far / v + v / ACC });
    t += p.hold + p.go;
  });
  return { ...r, ...track, track, stops, cycle: t, offset: (r.phase ?? 0) * t };
}

/** 時刻 → 線の上の位置・速さ・いまの段。hold は、止まってからの秒（動いている間は null）、left は、動き出すまでの秒。 */
export function clockAt(rig, seconds) {
  const t = mod(seconds + rig.offset, rig.cycle);
  let n = rig.stops.length - 1;
  while (n > 0 && t < rig.stops[n].from) n--;
  const p = rig.stops[n],
    u = t - p.from;
  if (u < p.hold) return { n, stop: p, s: p.s, v: 0, hold: u, left: p.hold - u, travel: p.s };
  const w = u - p.hold,
    ta = p.cruise / ACC,
    rest = p.go - w;
  // 台形の速さ: 加速 → 一定 → 減速
  let d, v;
  if (w < ta) {
    v = ACC * w;
    d = 0.5 * ACC * w * w;
  } else if (rest < ta) {
    v = ACC * rest;
    d = p.far - 0.5 * ACC * rest * rest;
  } else {
    v = p.cruise;
    d = 0.5 * p.cruise * ta + p.cruise * (w - ta);
  }
  return { n, stop: p, s: p.s + d, v, hold: null, left: rest, travel: p.s + d, since: w };
}

// 手の行き先を、a から b へ動かす途中（k 0〜1）。体をよけて、前へふくらませる。
const glide = (a, b, k, out = 0.16) => {
  const w = smooth(k),
    up = out * Math.sin(Math.PI * w);
  return [mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w) + up];
};
// from〜to の間だけ 1（前後 edge 秒でならす）
const span = (t, from, to, edge = 0.5) => smooth((t - from) / edge) * smooth((to - t) / edge);

const HANG = (side) => [side * 0.25, 0.77, 0.07], // 下ろした手
  BROW = (side) => [side * 0.03, 1.5, 0.15]; // 額の汗をぬぐう手

// ---- 町駕籠 ----
const LOWER = 0.9, // 籠を下ろす・持ち上げる秒
  STEP_OUT = 0.9; // 棒の下から出る・入る秒

/** 止まっている間の、棒の持ち上がり（1 = 担いでいる）と、担ぎ手が棒の下から出た割合。 */
export function lowered(hold, left) {
  if (hold == null) return { lift: 1, out: 0 };
  const lift = Math.max(1 - smooth(hold / LOWER), smooth((LOWER - left) / LOWER));
  const out = smooth((hold - LOWER) / STEP_OUT) * smooth((left - LOWER) / STEP_OUT);
  return { lift, out };
}

/** 駕籠の 1 組の、時刻 seconds の姿。crew は前・後ろの担ぎ手、riders は客（乗っていない間は歩くか、見えない）。 */
export function kagoAt(rig, seconds) {
  const q = clockAt(rig, seconds);
  const at = (s) => sample(rig, s);
  // 棒の両端は、同じ線の上の、2.4 m 離れた 2 点。曲がり角では、後ろの人が前の人の通った所を通る。
  const F = at(q.s + KAGO.reach);
  let back = q.s - KAGO.reach,
    R = at(back);
  for (let i = 0; i < 5; i++) {
    const d = Math.hypot(F[0] - R[0], F[1] - R[1]);
    back -= 2 * KAGO.reach - d;
    R = at(back);
  }
  const yaw = Math.atan2(F[0] - R[0], F[1] - R[1]);
  const x = (F[0] + R[0]) / 2,
    y = (F[1] + R[1]) / 2;
  const { lift, out } = lowered(q.hold, q.left);
  const moving = q.hold == null;
  const stride = moving ? smooth(q.v / 0.9) : 0;
  const crew = [F, R].map(([fx, fy], n) => {
    // 体のまん中は、棒から右へ 0.15 m。休む間は、さらに右へ半歩出て、道の方へ体を開く。
    const [px, py] = outward(fx, fy, yaw, -KAGO.shoulder - 0.36 * out, -0.05 * out);
    const m = {
      rig: true,
      post: n ? 'rear' : 'front',
      x: px,
      y: py,
      tx: Math.sin(yaw),
      ty: Math.cos(yaw),
      yaw: yaw + out * (n ? 0.42 : 0.75),
      speed: q.v,
      stride,
      travel: q.travel,
      beat: n ? 0.5 : 0, // 前の人の左足と、後ろの人の右足が、一緒に出る
      jog: 0.75 * stride,
      dip: KAGO.drop * (1 - lift) * (1 - out),
      bow: 0.25 * stride,
      edge: 99,
    };
    if (!moving && out > 0) {
      // 半歩ずれる足
      const shuffle = Math.sin(Math.PI * out);
      m.stride = Math.max(m.stride, 0.5 * shuffle);
      m.travel += 0.45 * out;
      rest(m, q.hold - LOWER - STEP_OUT + (n ? 1.1 : 0), q.left - LOWER - STEP_OUT, out, n, q.n);
    }
    return m;
  });
  const phase = q.travel / 1.22;
  // 籠は、棒の下で、歩みに合わせて左右と前後に揺れる。止まるときは、前へ振れて、おさまる。
  const slow = moving && q.left < 1.3 ? Math.sin((Math.PI * q.left) / 1.3) : 0,
    start = moving && q.since < 1.3 ? Math.sin((Math.PI * q.since) / 1.3) : 0;
  return {
    kind: 'kago',
    q,
    x,
    y,
    yaw,
    lift,
    out,
    speed: q.v,
    sway: 0.05 * stride * Math.sin(TAU * phase + 0.6),
    pitch: 0.028 * stride * Math.sin(2 * TAU * phase + 1.2) - 0.05 * slow + 0.045 * start,
    crew,
    riders: (rig.riders || []).map((r) => riderAt(rig, r, q, x, y, yaw)),
  };
}

// 休む間のしぐさ: 杖にもたれて息をつき、手ぬぐいで汗をぬぐい、相棒の方を見る。t は休み始めてから、left は残りの秒。
function rest(m, t, left, out, n, stop) {
  const w = out * smooth(left / 0.8);
  const calm = 1 - smooth(t / 9);
  m.bow = 0.3 * out + w * (0.35 + 0.22 * Math.sin(t * 3.7)) * (0.4 + 0.6 * calm); // 肩で息をする
  const swap = (n + stop) % 2 ? 2.6 : 0;
  const wipe = w * Math.max(span(t, 1.4 + swap, 4.4 + swap), 0.9 * span(t, 11.5 - swap, 14.2 - swap));
  const talk = w * span(t, 6.2, 9.6, 0.8);
  const rub = 0.045 * Math.sin(t * 7);
  const brow = BROW(1);
  brow[0] += rub * wipe;
  m.arms = { 1: { p: glide(glide([0.15, 1.3, 0.26], HANG(1), out), brow, wipe, 0.14) } };
  m.nod = 0.7 * wipe - 0.2 * talk + 0.25 * talk * Math.sin(t * 5) ** 2;
  m.look = (n ? -0.55 : 0.9) * talk + 0.3 * w * Math.sin(t * 0.7 + n * 2);
  m.chat = 0;
}

const GET = 2.4, // 乗る・降りる秒
  WALK = 0.95; // 客の歩く速さ
const pathOf = (points) => {
  const lens = [0];
  for (let i = 1; i < points.length; i++)
    lens.push(lens[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, lens, length: lens.at(-1) };
};
function along(path, d) {
  const { points, lens } = path;
  let i = 1;
  while (i < points.length - 1 && d > lens[i]) i++;
  const t = clamp((d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1)),
    a = points[i - 1],
    b = points[i];
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])];
}

/**
 * 客。on の止まり場で、家（門）から出て来て乗り、off の止まり場で降りて、行き先へ入る。中にいる間は見えない。
 * r = { on, off: 止まり場の番号, from: 家から駕籠まで, to: 駕籠から行き先まで（どちらも [東, 北] の並び。戸口の中から・中まで） }
 */
function riderAt(rig, r, q, x, y, yaw) {
  r.way ||= { from: pathOf(r.from), to: pathOf(r.to) };
  const m = { rig: true, post: 'rider', x, y, yaw, speed: 0, stride: 0, travel: 0, hidden: false, edge: 99 };
  // 背を丸めて、右の手で力綱につかまる（屋根に頭が当たらない）。背の曲がった年寄りは、そのままの背で座る
  const [bend, chin] = r.aged ? [0.1, 0.25] : [0.44, 0.15];
  const seated = () => Object.assign(m, { aboard: 1, rope: 1, stance: 'seiza', depth: 1, stoop: bend, nod: chin, look: 0.06 + 0.24 * Math.sin(q.travel * 0.13 + 1) });
  // 乗り降り。k は 0 = 乗っている 〜 1 = 籠の外に立っている。戸口の側（side）へ、かがんで出る。
  const getting = (k, end) => {
    const turn = smooth(k / 0.35),
      slide = smooth((k - 0.25) / 0.5),
      up = smooth((k - 0.6) / 0.4);
    const [ex, ey, eyaw] = end;
    const [lx, lz] = inward(x, y, yaw, ex, ey),
      face = yaw + turn * wrap(yaw - Math.sign(lx || 1) * (Math.PI / 2) - yaw);
    Object.assign(m, {
      aboard: 1 - slide,
      exit: [lx * slide, lz * slide],
      yaw: face + up * wrap(eyaw - face),
      stance: 'seiza',
      depth: 1 - up,
      rope: 1 - smooth(k / 0.2), // 出るときは、力綱を放してから向きを変える
      stoop: mix(bend, 0.95, turn) * (1 - up),
      nod: chin * (1 - turn),
      stride: 0.3 * Math.sin(Math.PI * slide),
      travel: 0.5 * slide,
    });
    [m.x, m.y] = outward(x, y, yaw, lx * slide, lz * slide);
  };
  const steps = (path, d, hidden) => {
    const [px, py, face] = along(path, d);
    Object.assign(m, {
      x: px,
      y: py,
      yaw: face,
      travel: d,
      speed: WALK,
      stride: smooth(Math.min(d, path.length - d) / 0.3 + 0.2),
      hidden,
      tx: Math.sin(face),
      ty: Math.cos(face),
    });
  };
  const N = rig.stops.length,
    since = mod(q.n - r.on, N),
    trip = mod(r.off - r.on, N) || N;
  if (q.n === r.off && q.hold != null) {
    // 着いた: 籠が下りてから出て、行き先へ入る
    const t = q.hold - LOWER - 0.4,
      to = r.way.to,
      gone = t - GET;
    if (t < 0) return seated();
    if (gone < 0) return (getting(t / GET, along(to, 0)), m);
    if (gone * WALK < to.length) return (steps(to, gone * WALK, false), m);
    if (r.on !== r.off) return Object.assign(m, { hidden: true });
  }
  if (q.n === r.on && q.hold != null) {
    // 出発: 持ち上げる前に乗り終わる
    const t = q.left - LOWER - STEP_OUT - 0.3,
      from = r.way.from,
      walk = t - GET;
    if (t <= 0) return seated();
    if (walk <= 0) {
      const [ex, ey] = along(from, from.length);
      const [lx, lz] = inward(x, y, yaw, ex, ey);
      getting(t / GET, [ex, ey, Math.atan2(x - ex, y - ey) + 0 * (lx + lz)]);
      return m;
    }
    const d = from.length - walk * WALK;
    if (d > 0) return (steps(from, d, false), m);
    return Object.assign(m, { hidden: true });
  }
  // 走っている間と、途中の休み
  const riding = q.hold == null ? since < trip : since > 0 && since < trip;
  return riding ? seated() : Object.assign(m, { hidden: true });
}

// ---- 大八車 ----
const SET = 1.7; // 梶棒を下ろす・持ち上げる秒

/** 大八車の 1 組の、時刻 seconds の姿。x, y は車軸のまん中、down は梶棒の下り（0 = 引いている 〜 1 = 地面）。 */
export function cartAt(rig, seconds) {
  const q = clockAt(rig, seconds);
  const [hx, hy] = sample(rig, q.s),
    [x, y] = sample(rig, q.s, rig.ax, rig.ay);
  const yaw = Math.atan2(hx - x, hy - y);
  const u = mod(q.s, rig.length) / rig.step,
    i = Math.min(rig.count - 1, Math.floor(u));
  const roll = Math.floor(q.s / rig.length) * rig.roll[rig.count] + mix(rig.roll[i], rig.roll[i + 1], u - i);
  const moving = q.hold == null,
    down = moving ? 0 : Math.min(smooth(q.hold / SET), smooth(q.left / SET));
  const stride = moving ? smooth(q.v / 0.6) : 0;
  const loaded = !!q.stop.load && q.stop.load !== 'none';
  // 引く人は、線の進む向きへ少し体を向ける（梶棒の枠の中なので、大きくは向けない）。
  const [bx, by] = sample(rig, q.s + 0.7);
  const lead = Math.max(-0.24, Math.min(0.24, 0.55 * wrap(Math.atan2(bx - hx, by - hy) - yaw)));
  const face = yaw + lead;
  // 休むときは、梶棒を下ろしてから、枠の中で体を起こす。
  const eased = moving ? 0 : smooth((q.hold - SET) / 0.9) * smooth((q.left - SET) / 0.9);
  const [px, py] = outward(hx, hy, face, 0, -CART.ahead - 0.1 * eased);
  const common = { rig: true, speed: q.v, stride, travel: q.travel, tx: Math.sin(yaw), ty: Math.cos(yaw), edge: 99 };
  const effort = loaded ? 1 : 0.45;
  const puller = {
    ...common,
    post: 'puller',
    x: px,
    y: py,
    yaw: face + 0.9 * eased,
    beat: 0,
    calm: 0.8,
    dip: 0.36 * down * (1 - eased),
    stoop: (0.12 * effort - 0.1) * (1 - down) + 0.78 * down * (1 - eased) - 0.33 * eased, // 重い車ほど前へ倒れる
    nod: -0.6 * (1 - down) * effort,
    hold: 1 - smooth((down - 0.8) / 0.12), // 手が横木を握っている割合（下り切る前に放す）
  };
  if (eased > 0) idleCart(puller, q.hold - SET - 0.9, q.left - SET - 0.9, eased, 0, q.n);
  const crew = [puller];
  for (let n = 0; n < (rig.pushers || 0); n++) {
    // 押す人は、荷台の後ろの棒に両手を当てる。2 人のときは左右に分かれ、少し内へ向く。
    const two = rig.pushers > 1,
      s = n ? -1 : 1,
      side = two ? 0.28 * s : 0,
      turn = two ? 0.17 * s : 0; // 左の人は右へ向く
    const reach = CART.push - 0.05,
      free = moving ? 0 : smooth((q.hold - 0.3) / 0.8) * smooth((q.left - 0.3) / 0.8);
    const left = side * (1 + 0.9 * free), // 休む間は、2 人の間を空ける
      behind = CART.back[1] - reach * Math.cos(turn) - 0.5 * free;
    const [ax, ay] = outward(x, y, yaw, left, behind);
    const m = {
      ...common,
      post: 'pusher',
      n,
      x: ax,
      y: ay,
      yaw: yaw + turn + (n ? -0.5 : 0.6) * free,
      beat: 0.23 + 0.4 * n,
      calm: 0.6,
      travel: q.travel - 0.5 * free,
      stoop: (loaded ? 0.1 : -0.2) * stride * (1 - free) - 0.4 * free,
      nod: -0.5 * (1 - free),
      hold: 1 - free,
    };
    if (free > 0) {
      m.stride = Math.max(m.stride, 0.4 * Math.sin(Math.PI * free));
      idleCart(m, q.hold - 1.1, q.left - 1.1, free, n + 1, q.n);
    }
    crew.push(m);
  }
  return { kind: 'daihachi', q, x, y, yaw, roll, down, speed: q.v, load: q.stop.load || 'none', crew, riders: [] };
}

// 車を止めて休む間のしぐさ: 腕を下ろし、汗をぬぐい、荷と相棒を見る。free は、手が空いている割合。
function idleCart(m, t, left, free, n, stop) {
  const w = free * smooth(left / 0.8);
  const swap = 1.9 * ((n + stop) % 3);
  const wipe = w * Math.max(span(t, 0.8 + swap, 3.6 + swap), span(t, 12 + swap, 14.4 + swap));
  const fan = w * span(t, 6.4 + swap * 0.5, 9.8 + swap * 0.5);
  m.bow = 0.35 * w * (0.6 + 0.4 * Math.sin(t * 3.4)) * (1 - 0.6 * smooth(t / 10));
  m.nod = 0.6 * wipe + (m.nod ?? 0) * (1 - free);
  m.look = w * (0.6 * Math.sin(t * 0.55 + 1.7 * n) + (n ? 0.3 : -0.4) * fan);
  m.rest = { free, wipe, fan, t, n };
}

/**
 * 地面の高さ（車軸の下 z、足もと feet）と車の姿から、荷台の傾き（返り値）と、手の行き先（crew の arms）を決める。
 * 引いている間、横木は引く人の足もとから 0.975 m（坂では、荷台が傾く）。休む間は、横木が地面に着く。
 */
export function gripCart(state, z, feet) {
  const { crew, down, yaw, x, y } = state;
  const [pull] = crew,
    foot = feet[0] ?? z;
  const high = foot + CART.bar[0] + 0.012 * pull.stride * Math.sin((2 * TAU * pull.travel) / 1.22);
  const tilt = mix(tiltFor(high - z), tiltFor(0.03), down);
  crew.forEach((m, n) => {
    const [h, ahead] = onBed(n ? CART.back : CART.bar, tilt);
    const r = m.rest || { free: 0, wipe: 0, fan: 0, t: 0 };
    m.arms = {};
    for (const side of [-1, 1]) {
      // 横木の上の、握る所（車の局所 → 人の局所）
      const lane = n ? (crew.length > 2 ? (m.n ? -0.185 : 0.185) + side * 0.17 : side * 0.18) : side * CART.grip;
      const [gx, gy] = outward(x, y, yaw, lane, ahead);
      const [lx, lz] = inward(m.x, m.y, m.yaw, gx, gy);
      const bar = [lx, z + h - (feet[n] ?? z), lz - (n ? 0.012 : 0)];
      if (m.hold > 0.999) {
        m.arms[side] = { to: bar };
        continue;
      }
      // 手を放して、下ろす・汗をぬぐう・腰に当てる
      const brow = BROW(side);
      brow[0] += 0.04 * Math.sin(r.t * 7);
      let p = glide(HANG(side), brow, side < 0 ? r.wipe : 0, 0.14);
      if (side > 0) p = glide(p, [0.2, 1.0, 0.2 + 0.02 * Math.sin(r.t * 5)], r.fan, 0.05);
      m.arms[side] = { p, to: bar, k: smooth(m.hold) };
    }
  });
  return tilt;
}

// ---- 夜回り ----
// 拍子木を打つ人が先に、提灯と金棒の人が右の後ろを歩く。拍子木は、歩きながら 2 つずつ打つ。所々で立ち止まり、提灯を上げて、家並みへ声を掛ける。
const CLAP = [0.5, 0.98], // 1 回りの中の、打つ時刻（チョン・チョン）
  CLAP_EVERY = 4.8;
/** 2 本の拍子木の間（m）。打つ瞬間に 0。t は秒。 */
export function clapGap(t) {
  const u = mod(t, CLAP_EVERY);
  let gap = 0.17 + 0.1 * span(u, 1.3, CLAP_EVERY - 0.2, 0.5);
  for (const at of CLAP) {
    const k = u - at;
    // 0.16 秒で寄せて打ち、0.2 秒で離す
    if (k > -0.2 && k <= 0) gap = Math.min(gap, 0.19 * smooth(-k / 0.2));
    else if (k > 0 && k < 0.24) gap = Math.min(gap, 0.17 * smooth(k / 0.24) + 0.004);
  }
  return gap;
}
export function watchAt(rig, seconds) {
  const q = clockAt(rig, seconds);
  const stride = q.hold == null ? smooth(q.v / 0.5) : 0;
  const call = q.hold == null ? 0 : smooth(q.hold / 0.8) * smooth(q.left / 0.8);
  const side = q.n % 2 ? -1 : 1; // 声を掛ける家並みの側
  const crew = [0, 1].map((n) => {
    const beside = rig.abreast ?? 0.72,
      s = q.s - (beside < 0.5 ? 1.35 : 0.95) * n;
    const [x, y] = sample(rig, s),
      [ax, ay] = sample(rig, s - 0.6),
      [bx, by] = sample(rig, s + 0.6);
    const yaw = Math.atan2(bx - ax, by - ay);
    const [px, py] = outward(x, y, yaw, n ? -beside : 0, 0);
    return { rig: true, post: n ? 'lantern' : 'clapper', x: px, y: py, yaw: yaw - side * 0.95 * call, tx: Math.sin(yaw), ty: Math.cos(yaw), speed: q.v, stride, travel: q.travel, beat: 0.31 * n, edge: 99 };
  });
  const [a, b] = crew,
    gap = clapGap(seconds);
  const lean = 0.1 * call;
  a.arms = Object.fromEntries([-1, 1].map((k) => [k, { p: [k * (0.045 + gap / 2), 1.13 + 0.12 * call - 0.12 * gap, 0.36 + lean] }]));
  a.clap = gap;
  a.nod = -0.5 * call;
  a.look = 0.25 * Math.sin(seconds * 0.7) * (1 - call);
  // 金棒は、2 歩に 1 度、持ち上げて突く
  const lift = 0.11 * Math.max(0, Math.sin((TAU * q.travel) / 1.22)) * stride;
  b.arms = { [-1]: { p: [-0.298 - 0.02 * call, 0.878 + 0.34 * call, 0.283 + 0.1 * call] }, 1: { p: [0.3, 0.98 + lift, 0.27] } };
  b.look = 0.3 * Math.sin(seconds * 0.53 + 1) * (1 - call);
  b.nod = -0.3 * call;
  return { kind: 'yomawari', q, x: a.x, y: a.y, yaw: a.yaw, speed: q.v, crew, riders: [] };
}

export const rigAt = (rig, seconds) => (rig.kind === 'daihachi' ? cartAt : rig.kind === 'yomawari' ? watchAt : kagoAt)(rig, seconds);

// ---- 乗り物が待つ ----
// 先を横切る馬・ほかの乗り物・すぐ前で動けない人がいる間は、足をゆるめて止まる。待ったぶんは、組の時計の遅れ（lag）として覚える。
// 馬は止まらないので、いつも待つ。乗り物どうしは、組の番号の小さい方が先に行く。10 秒待っても空かなければ、少しの間は構わずに進む。
const SEE = 2.6; // 先を見る秒
/** 乗り物 b の局所 [左, 前] で見て、これから通る所に、点 (x, y) が入るか。 */
function ahead(b, x, y, wide, time = SEE) {
  const [left, far] = inward(b.x, b.y, b.yaw, x, y);
  return Math.abs(left) < b.half + wide && far > b.long - 0.6 && far < b.long + 0.9 + b.pace * time;
}
/** 次に通る所（0.8 秒先の形）に、人がいるか。曲がるときは、曲がった先を見る。 */
function inFront(b, x, y) {
  const q = b.soon[0],
    [left, far] = inward(q.x, q.y, q.yaw, x, y);
  return Math.abs(left) < b.half + 0.16 && far > 0 && far < b.long - 0.3 && inward(b.x, b.y, b.yaw, x, y)[1] > b.long - 0.6;
}
/** 夜回りの 1 人のすぐ前に、人がいるか。 */
function facing(m, x, y) {
  const [left, far] = inward(m.x, m.y, m.yaw, x, y);
  return Math.abs(left) < 0.5 && far > 0.1 && far < 1.05;
}
export function yieldRigs(bodies, actors, waits, dt) {
  for (const b of bodies) b.pace = Math.max(b.motion.speed, b.still ? 0 : 0.9);
  for (const b of bodies) {
    const w = waits.get(b.n) || { lag: 0, ease: 1, held: 0 };
    let stop = false;
    if (!b.still) {
      for (const o of bodies) {
        if (o === b || Math.abs(o.x - b.x) > 16 || Math.abs(o.y - b.y) > 16) continue;
        // 相手の前・まん中・後ろと、1.3 秒先・2.6 秒先の所
        const hit = (p, q, wide) =>
          [-1, 0, 1].some((e) =>
            (q.still ? [0] : [0, 1.3, SEE]).some((t) => {
              const k = e * q.long + t * q.motion.speed;
              return ahead(p, q.x + Math.sin(q.yaw) * k, q.y + Math.cos(q.yaw) * k, wide);
            }),
          );
        if (!hit(b, o, o.half + 0.35)) continue;
        // 互いに相手の先をふさぐときは、番号の小さい方が先
        if (b.n < o.n && !o.still && hit(o, b, b.half + 0.35)) continue;
        stop = true;
        break;
      }
      if (!stop)
        for (const a of actors) {
          if (a.post || Math.abs(a.x - b.x) > 14 || Math.abs(a.y - b.y) > 14) continue;
          if (a.horse || a.path?.leader != null) {
            const v = a.motion?.speed ?? 0;
            if ([0, 0.8, 1.6, 2.4].some((t) => ahead(b, a.x + Math.sin(a.yaw) * v * t, a.y + Math.cos(a.yaw) * v * t, 0.75))) {
              stop = true;
              break;
            }
          } else if (b.men ? b.men.some((m) => facing(m, a.x, a.y)) : inFront(b, a.x, a.y)) {
            // すぐ前に人がいる（よけ切れていない）間は、待つ
            stop = true;
            break;
          }
        }
    }
    w.held = stop ? w.held + dt : 0;
    const wait = stop && w.held % 13 < 10;
    w.ease = clamp(w.ease + Math.max(-1.5 * dt, Math.min(1.1 * dt, (wait ? 0 : 1) - w.ease)));
    w.lag += (1 - w.ease) * dt;
    if (w.lag || waits.has(b.n)) waits.set(b.n, w);
  }
}
