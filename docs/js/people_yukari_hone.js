// 名のある人の家の人（people_yukari_yakusha.js）の骨の計算。three.js に頼らない（動きの帳面 people_yukari_kata.js と、試験からも読む）。
//
// 体の局所: 足もとが原点・前が +z・上が +y・左手が +x。長さは m（身長の係数 1 の人）。角は左を向くのが正（ラジアン）。
export const HIP = 0.82, // 立った腰の高さ
  ANKLE = 0.068; // 床に立つ足首の高さ
export const THIGH = 0.38,
  SHANK = 0.357,
  UPPER = 0.262,
  FORE = 0.243,
  WRIST = 0.062, // 手首から、手のまん中まで
  NECK = 1.34, // 首の付け根
  SPINE = NECK - HIP,
  SHOULDER = [0.176, 1.226, -0.004],
  HIPS = 0.092; // 股の付け根の、まん中からの隔たり
export const TAU = Math.PI * 2;

// ---- 三つ組の計算（配列のまま。毎こま何度も使うので、作り直さない）----
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
/** a から、向き d（長さ 1）に沿う分を除く。 */
export const flat = (a, d) => add(a, d, -dot(a, d));

/** 回し方（3×3。行の並び）: 左右 yaw → 前後 pitch（前へ倒すのが正）→ 横 roll の順に掛ける。 */
export function turnOf(yaw = 0, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // Y(yaw)・X(pitch)・Z(−roll)。roll は左（+x）へ倒すのが正
  return [cy * cr - sy * sp * sr, cy * sr + sy * sp * cr, sy * cp, -cp * sr, cp * cr, -sp, -sy * cr - cy * sp * sr, -sy * sr + cy * sp * cr, cy * cp];
}
export const rot = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const times = (a, b) => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6];
  return o;
};
/** 2 本の骨で a から b へ届く、まん中の節。pole のほうへ曲げる。届かないときは、まっすぐ伸ばす。 */
export function bendAt(a, b, l1, l2, pole) {
  const d = sub(b, a),
    far = len(d) || 1e-6,
    u = [d[0] / far, d[1] / far, d[2] / far],
    r = clamp(far, Math.abs(l1 - l2) + 0.004, (l1 + l2) * 0.9995),
    x = (l1 * l1 - l2 * l2 + r * r) / (2 * r),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = flat(pole, u);
  if (len(p) < 1e-4) p = flat([0, -1, 0.3], u);
  return { mid: add(add(a, u, x), unit(p), h), end: add(a, u, r), gap: Math.max(0, far - r) };
}

/** 直交する 2 つの向き（y・z）⇔ 四元数。2 つの向きの間を、いちばん近い回りで、なめらかに回す（手首の返し・道具の持ち替え）。 */
export const quatOf = ({ y, z }) => {
  const x = cross(y, z), m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], tr = m[0] + m[4] + m[8];
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    return [(m[7] - m[5]) * s, (m[2] - m[6]) * s, (m[3] - m[1]) * s, 0.25 / s];
  }
  if (m[0] > m[4] && m[0] > m[8]) {
    const s = 2 * Math.sqrt(1 + m[0] - m[4] - m[8]);
    return [0.25 * s, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s];
  }
  if (m[4] > m[8]) {
    const s = 2 * Math.sqrt(1 + m[4] - m[0] - m[8]);
    return [(m[1] + m[3]) / s, 0.25 * s, (m[5] + m[7]) / s, (m[2] - m[6]) / s];
  }
  const s = 2 * Math.sqrt(1 + m[8] - m[0] - m[4]);
  return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, 0.25 * s, (m[3] - m[1]) / s];
};
export const slerp = (a, b, k) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d = Math.min(1, Math.abs(d));
  const w = Math.acos(d), n = Math.sin(w), [u, v] = n < 1e-4 ? [1 - k, k] : [Math.sin((1 - k) * w) / n, Math.sin(k * w) / n];
  return a.map((c, i) => c * u + b[i] * v * s);
};
export const frameOf = ([x, y, z, w]) => ({ y: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], z: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)] });

/**
 * 上体の座標。「まっすぐ立ったときの胸」の点・向きを、腰の所 hip・上体の倒れ lean・横への倒れ roll・ひねり twist・背の丸まり curl の付いた、体の局所へ移す。
 * 返り値: { B: 腰から上の回し方, point(p), dir(d, 高さ), back(p): point の逆 }
 */
export function chestOf({ hip = [0, HIP, 0], yaw = 0, lean = 0, roll = 0, twist = 0, curl = 0 }) {
  const B = turnOf(yaw + twist, lean, roll),
    // 背骨: 腰から首の付け根まで、curl だけ、上へ行くほど前へ曲がる
    bend = (y) => curl * clamp((y - HIP) / SPINE) ** 2,
    steps = 8,
    spine = [[0, 0, 0]];
  for (let i = 0; i < steps; i++) {
    const a = bend(HIP + (SPINE * (i + 0.5)) / steps),
      d = SPINE / steps;
    spine.push([0, spine[i][1] + Math.cos(a) * d, spine[i][2] + Math.sin(a) * d]);
  }
  const along = (y) => {
      const s = (y - HIP) / SPINE;
      if (s <= 0) return [0, y - HIP, 0];
      const u = Math.min(1, s) * steps,
        i = Math.min(steps - 1, Math.floor(u)),
        p = mix(spine[i], spine[i + 1], u - i);
      if (s <= 1) return p;
      const a = bend(NECK),
        d = y - NECK;
      return [0, p[1] + Math.cos(a) * d, p[2] + Math.sin(a) * d];
    },
    point = ([x, y, z]) => {
      const a = bend(y),
        c = along(y),
        s = Math.sin(a),
        k = Math.cos(a);
      return add(hip, rot(B, [x, c[1] - z * s, c[2] + z * k]));
    },
    dir = ([x, y, z], at = 1.1) => {
      const a = bend(at),
        s = Math.sin(a),
        k = Math.cos(a);
      return rot(B, [x, y * k - z * s, y * s + z * k]);
    };
  return { B, point, dir };
}
