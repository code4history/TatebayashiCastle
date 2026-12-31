// 腕を、決めた所へ伸ばす（町の人の、道具を持つ腕）。肩と肘で曲げ、手が行き先に届くようにする。three.js に頼らない（試験から読める）。
//
// 使えるのは、figure_town.js の workArm で作った腕（仕事着の人と、握りの形〔shape〕の付いたしぐさ）。ふつうの袖の腕は、gait.js がこれまでどおり振る。
// 手の行き先は、握りのまん中の点。座標は人の局所（足もとが原点・前 +z・上 +y・左手 +x。m）。
import { rainLift } from './figure_rain.js';
import { incline } from './figure_town.js';
import { saddleUp } from './people_uma.js';

const len = (a) => Math.hypot(a[0], a[1], a[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

/** その側の腕が、曲げられる腕か（仕事着の腕か、握りの形のある腕）。 */
export const bendable = (spec, side) => !spec.rig && !!(spec.hands?.[side]?.shape || ((spec.hanten || spec.tasuki) && spec.hands?.[side]));

/** 基準の姿の、肩・肘・手のまん中（形と同じ座標。figure.js と figure_town.js の workArm が置く所）。build は体の横幅の比（figure.js の BUILDS）。 */
export function chainOf(spec, side, build = 1) {
  const k = spec.h,
    set = spec.hands[side];
  const hand = set.hand.slice();
  if (set.shape) hand[0] /= build;
  if (spec.elderly && set.shape) {
    const d = Math.max(0, Math.min(0.54, (hand[1] - 0.81) / 0.94));
    hand[1] += d * 0.06;
    hand[2] -= d * (0.14 + 0.32 * d);
  }
  const elbow = set.elbow || [side * 0.243, 0.964, 0.024],
    shoulder = spec.tilt ? incline(spec, side * 0.174, 1.21, 0) : [side * 0.174, 1.21, 0];
  const up = (spec.rain ? rainLift(spec) : 0) + (spec.horse === 'ride' ? saddleUp(k) / k : 0); // 足駄の高さと、馬上の人の鞍の高さ
  const place = ([x, y, z]) => {
    if (spec.elderly) {
      const d = Math.max(0, Math.min(0.54, y - 0.81));
      z += d * (0.14 + 0.32 * d);
      y -= d * 0.06;
    }
    return [x * k * build, (y + up) * k, z * k];
  };
  return { S: place(shoulder), E: place(elbow), H: place(hand) };
}

// 点 p から線分 a–b までの距離
function away(p, a, b) {
  const ab = sub(b, a),
    ap = sub(p, a);
  const t = clamp(dot(ap, ab) / (dot(ab, ab) || 1));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}

/** 袂の袋の頂点の印（bindArms の fore）。 */
export const HANG = 2;
/** 形の頂点を、上腕と前腕に振り分ける。返すのは、部位の番号 → { S, E, H, L1, L2, fore（頂点ごとの、前腕の割合） }。1 つの形に 1 度だけ。 */
export function bindArms(base, spec, build = 1) {
  const rest = base.attributes.position.array,
    parts = base.userData.parts,
    out = [];
  for (let j = 0; j < parts.length; j++) {
    const { side, start, name } = parts[j];
    if (!side || name === 'leg' || name === 'stilt' || name === 'hoof' || parts[j].low || !bendable(spec, side)) continue; // low は、馬上の人の脚と鐙（figure.js）
    const end = parts[j + 1]?.start ?? rest.length,
      { S, E, H } = chainOf(spec, side, build);
    const fore = new Float32Array((end - start) / 3),
      hang = parts[j].hang; // 袂のある袖（figure_town.js の tamoto）: 上腕に付く所は 0、肘から垂れる袋は HANG
    for (let a = start, n = 0; a < end; a += 3, n++) {
      if (hang && n < hang.length) {
        fore[n] = hang[n] ? HANG : 0;
        continue;
      }
      const p = [rest[a], rest[a + 1], rest[a + 2]];
      fore[n] = smooth(clamp(0.5 + (away(p, S, E) - away(p, E, H)) / 0.09));
    }
    out[j] = { side, S, E, H, L1: len(sub(E, S)), L2: len(sub(H, E)), fore };
  }
  return out;
}

// 向き a から b へ回す行列（どちらも長さ 1）。
function turn(a, b, m) {
  const c = dot(a, b),
    x = a[1] * b[2] - a[2] * b[1],
    y = a[2] * b[0] - a[0] * b[2],
    z = a[0] * b[1] - a[1] * b[0];
  const k = 1 / Math.max(1 + c, 1e-4);
  m[0] = c + k * x * x;
  m[1] = k * x * y - z;
  m[2] = k * x * z + y;
  m[3] = k * x * y + z;
  m[4] = c + k * y * y;
  m[5] = k * y * z - x;
  m[6] = k * x * z - y;
  m[7] = k * y * z + x;
  m[8] = c + k * z * z;
  return m;
}
const apply = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const unit = (v) => {
  const l = len(v) || 1e-9;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const scratch = new Float64Array(9);

/**
 * 手を p へ伸ばしたときの、上腕と前腕の回し方。届かないときは、腕を 8% まで伸ばし、残りを gap（m）で返す。
 * 肘は、基準の姿の張り出しのまま動かし、手が遠くへ行くほど、下・外へ向ける。hint があれば、肘をその向き（弓を引く腕など）へ張る。
 */
export function solveArm(arm, p, out = {}, hint = null) {
  const { side, S, E, H } = arm;
  const to = sub(p, S),
    d = len(to) || 1e-6,
    dir = [to[0] / d, to[1] / d, to[2] / d];
  const full = arm.L1 + arm.L2,
    stretch = Math.min(1.08, Math.max(1, d / (full * 0.995)));
  const l1 = arm.L1 * stretch,
    l2 = arm.L2 * stretch;
  const reach = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(d, (l1 + l2) * 0.999));
  // 肘の向き
  const line = unit(sub(H, S)),
    e = sub(E, S),
    on = dot(e, line);
  let pole = [e[0] - line[0] * on, e[1] - line[1] * on, e[2] - line[2] * on];
  pole = len(pole) > 0.004 ? unit(apply(turn(line, dir, scratch), pole)) : [side * 0.5, -0.8, -0.2];
  const q = smooth(clamp(Math.hypot(p[0] - H[0], p[1] - H[1], p[2] - H[2]) / 0.45)) * 0.85,
    low = [side * 0.55, -0.8, -0.22];
  pole = hint ? hint.slice() : pole.map((v, n) => v * (1 - q) + low[n] * q);
  const along = dot(pole, dir);
  pole = pole.map((v, n) => v - along * dir[n]);
  pole = len(pole) > 1e-4 ? unit(pole) : unit([side * dir[1] || 1e-3, -side * dir[0], 0]);
  const a = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach),
    h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  out.S = S;
  out.E = E;
  out.fore = arm.fore;
  out.E2 = [0, 1, 2].map((n) => S[n] + dir[n] * a + pole[n] * h);
  out.H2 = [0, 1, 2].map((n) => S[n] + dir[n] * reach);
  out.gap = d - reach;
  out.k = stretch;
  out.up = turn(unit(e), unit(sub(out.E2, S)), out.up || new Float64Array(9));
  out.fo = turn(unit(sub(H, E)), unit(sub(out.H2, out.E2)), out.fo || new Float64Array(9));
  return out;
}
