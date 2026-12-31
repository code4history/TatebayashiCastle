// 立ち止まっている馬の、首・尾・脚の動き（演出）。gait.js が形に当て、people_still.js が時刻から決める。three.js に頼らない。
//
// motion.steed = { nod: 首を下げる角・turn: 首を左へ向ける角・shake: 首を振るひねり・tail: 尾の振れ・lean: 体の横ゆれ（m）・breath: 息・
//   hooves: [右前, 左前, 右後, 左後] の上げ具合（0〜1）・fold: { side, k }: 前脚を折って持ち上げる（蹄を見る） }。角はラジアン。
// 座標は、人の形と同じ（足もとが原点・前 +z・上 +y・左 +x。m）。馬の肩の高さは約 1.3 m（horse.js）。
const TAU = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mod = (x, n) => ((x % n) + n) % n;
const span = (u, from, to, edge = 0.3) => ease((u - from) / edge) * ease((to - u) / edge);
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const WITHERS = [1.16, 0.42], // 首の付け根の [高さ, 前後]（馬の座標）
  ELBOW = [0.95, 0.462], // 前脚の付け根
  KNEE = [0.436, 0.444]; // 前脚の膝
/** 馬の原点（人の形の座標の [左, 前]）。乗る馬は足もと、引く馬は人の左の前（figure.js の mount）。 */
export const steedOrigin = (ride) => (ride ? [0, 0] : [0.86, 0.28]);
const neckOf = (y, z) => Math.max(ease((y - 1.16) / 0.34) * ease((z - 0.08) / 0.28), ease((z - 0.74) / 0.12));

/** 馬の体の点 [x, y, z] が、首と尾の動きで移る先。手を添える所を決めるのにも使う。 */
export function steedPoint(s, ride, [x, y, z], out = [0, 0, 0]) {
  const [ox, oz] = steedOrigin(ride);
  let u = x - ox,
    w = z - oz;
  const neck = neckOf(y, w);
  if (neck > 0) {
    const a = (s.nod ?? 0) * neck,
      b = (s.turn ?? 0) * neck,
      c = Math.cos(a),
      d = Math.sin(a),
      dy = y - WITHERS[0],
      dz = w - WITHERS[1];
    y = WITHERS[0] + dy * c - dz * d;
    w = WITHERS[1] + dz * c + dy * d;
    if (s.shake) {
      const r = s.shake * ease((w - 0.5) / 0.35),
        up = y - 1.5;
      [u, y] = [u * Math.cos(r) - up * Math.sin(r), 1.5 + up * Math.cos(r) + u * Math.sin(r)];
    }
    const e = w - 0.3;
    [u, w] = [u * Math.cos(b) + e * Math.sin(b), 0.3 + e * Math.cos(b) - u * Math.sin(b)];
  } else if (s.fly && w < -0.65 && y < 1.0) {
    // 走る馬の尾: 根もとから後ろへなびく（先ほど大きく持ち上がる）。左右の振れ（tail）も重ねる
    const k = clamp((1.0 - y) / 0.35),
      a = s.fly * k * (1 - 0.34 * clamp((0.75 - y) / 0.35)), // 先は、弧を描いて垂れる
      dy = y - 1.0,
      dz = w + 0.8;
    y = 1.0 + dy * Math.cos(a) - dz * Math.sin(a);
    w = -0.8 + dz * Math.cos(a) + dy * Math.sin(a);
    u += 0.3 * (s.tail ?? 0) * k;
  } else if (s.tail && w < -0.65) {
    const far = clamp((-w - 0.65) / 0.22) * clamp((1.25 - y) / 0.85);
    u += 0.42 * s.tail * far;
    w -= 0.1 * Math.abs(s.tail) * far;
  } else if (s.breath && y < 1.28 && Math.abs(w) < 0.6) u *= 1 + 0.018 * s.breath * (1 - Math.abs(w) / 0.6);
  out[0] = u + ox + (s.lean ?? 0);
  out[1] = y;
  out[2] = w + oz;
  return out;
}

// ---- 動いている馬（馬場の騎馬。people_bugei.js が決める motion.uma）----
// motion.uma = { phase: 完歩の位相, bound: 1 完歩の長さ（m）, w: [常歩, 速歩, 駈歩] の割合（合わせて 1）, lead: 駈歩で先に出る前脚の側（1 = 左）,
//   y: 体の上下（m）, pitch: 前後の揺れ（ラジアン。正 = 前が上がる）, seat: 乗り手の腰の [上下, 前後]（m）, ほかに nod・turn・tail・fly（尾のなびき）は steedPoint と同じ }
/** 乗る人を鞍の上に置くための持ち上げ（m）。背丈の比 k が小さい人ほど、高く持ち上げる（腰が鞍に沈まないように）。 */
export const saddleUp = (k) => 0.566 + 0.77 * (1 - k);
/** 動いている馬の体の点が移る先: 首と尾の動きのあと、腹のまん中を軸に前後へ揺れ、上下する。 */
export function umaPoint(u, p, out = [0, 0, 0]) {
  steedPoint(u, true, p, out);
  const c = Math.cos(u.pitch ?? 0),
    s = Math.sin(u.pitch ?? 0),
    dy = out[1] - 1,
    z = out[2];
  out[1] = 1 + dy * c + z * s + (u.y ?? 0);
  out[2] = z * c - dy * s;
  return out;
}

/** 脚の点の [高さ, 前後]（前後は馬の座標）が移る先。up は上げ具合（0〜1）、fold は折って持ち上げる割合（前脚だけ）。 */
export function hoofPoint(front, up, fold, y, z) {
  if (fold > 0) {
    // 腕は前へ、膝から下は後ろへ折る
    const w1 = 0.5 * fold * ease((1.0 - y) / 0.25),
      w2 = 1.75 * fold * ease((0.5 - y) / 0.12),
      dy = y - KNEE[0],
      dz = z - KNEE[1],
      ky = KNEE[0] + dy * Math.cos(w2) - dz * Math.sin(w2) - ELBOW[0],
      kz = KNEE[1] + dz * Math.cos(w2) + dy * Math.sin(w2) - ELBOW[1];
    return [ELBOW[0] + ky * Math.cos(w1) + kz * Math.sin(w1), ELBOW[1] + kz * Math.cos(w1) - ky * Math.sin(w1)];
  }
  const q = clamp((1.03 - y) / 0.89),
    h = 0.13 * up;
  return [y + q * h, z + q * (1 - q) * h * (front ? 2.2 : -1.9)];
}

/**
 * 手持ちぶさたな馬の、時刻 t の姿。首をゆっくり上げ下げし、ときどき大きくうなずき、首をぶるっと振り、尾で虫を払い、脚を踏み替える。
 * seed は馬ごとの癖（周期と始まりがずれる）、calm は落ち着き（1 = ほとんど首を振り上げない）。
 */
export function restless(t, seed = 0, calm = 0) {
  const own = (k) => hash(seed * 7.13 + k),
    burst = (period, at, len, edge = 0.25) => {
      const u = mod(t + own(at) * period, period) - at;
      return ease(u / edge) * ease((len - u) / edge);
    };
  const toss = burst(17 + 5 * own(1), 3, 1.9) * (1 - 0.75 * calm), // 首を大きく振り上げては下げる
    shiver = burst(26 + 9 * own(2), 9, 0.9, 0.18), // ぶるっと首を振る
    graze = burst(38 + 8 * own(3), 14, 8, 1.6) * (1 - calm); // 地面へ鼻先を下げて、匂いをかぐ
  const nod = 0.06 * Math.sin((TAU * t) / (5.1 + own(4))) + 0.04 * Math.sin((TAU * t) / 2.3 + 1) + 0.34 * toss * Math.sin(TAU * 1.25 * t) + 0.62 * graze,
    turn = 0.16 * Math.sin((TAU * t) / (13 + 4 * own(5)) + 6 * own(6)) + 0.05 * Math.sin((TAU * t) / 3.7);
  // 尾: ふだんは小さく揺れ、何秒かごとに、左右へ払う
  const flick = burst(7.5 + 3 * own(7), 1.2, 2.4, 0.4),
    tail = 0.07 * Math.sin((TAU * t) / 3.1) + 0.6 * flick * Math.sin(TAU * 0.85 * t + own(8) * 6);
  // 踏み替え: 9 秒ほどごとに、1 本ずつ上げて下ろす。ときどき、前脚で地面を掻く
  const beat = 8.6 + 2 * own(9),
    n = Math.floor(t / beat),
    u = t - n * beat,
    hooves = [0, 0, 0, 0],
    leg = Math.floor(hash(n * 3.7 + seed) * 4);
  const stamps = [n * beat + 1.75]; // 蹄が地面に着く時刻
  hooves[leg] = 0.75 * ease((u - 1) / 0.35) * ease((1.75 - u) / 0.35);
  if (hash(n * 1.9 + seed + 5) < 0.3) {
    // 前脚で、地面を 3 度掻く
    hooves[leg % 2] = Math.max(hooves[leg % 2], span(u, 4, 6.4) * (0.5 - 0.5 * Math.cos(TAU * 1.25 * (u - 4))));
    for (const q of [4.8, 5.6, 6.4]) stamps.push(n * beat + q);
  } else {
    hooves[(leg + 2) % 4] = Math.max(hooves[(leg + 2) % 4], 0.6 * ease((u - 4.6) / 0.35) * ease((5.3 - u) / 0.35));
    stamps.push(n * beat + 5.3);
  }
  return {
    nod,
    turn,
    shake: 0.24 * shiver * Math.sin(TAU * 5.5 * t),
    tail,
    lean: 0.02 * Math.sin((TAU * t) / (9.3 + own(10))),
    breath: Math.sin((TAU * t) / 3.9),
    hooves,
    stamps,
  };
}

/** 蹄が地面に着いてからの秒（音の部品が読む）。踏み替えていない間は null。 */
export function stampOf(steed, t) {
  let best = null;
  for (const at of steed.stamps || []) if (t >= at && t - at < 0.8 && (best == null || t - at < best)) best = t - at;
  return best;
}
