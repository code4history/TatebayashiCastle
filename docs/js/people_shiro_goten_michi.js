// 長い道を歩く人: 道の折れ線と、時刻 → 道のりの控えから、体の所と 1 足ずつの置き場所を、その時刻の分だけ求める（何百歩もの並びを作り置きしない）。three.js に頼らない。
//
// 歩き方の約束（足は、着いている間は動かない・始めと終わりは両足をそろえる）は、people_yukari_kata.js の walk と同じ。
import { clamp, smooth, wrap } from './people_shiro_goten_kata.js';

const WIDE = 0.066,
  lerp = (a, b, k) => a + (b - a) * k;
/** 折れ線（玄関の前 → 屋敷の戸口）。道のり s は、玄関の前からの長さ（m）。 */
export class Michi {
  constructor(pts) {
    this.P = pts;
    this.S = [0];
    for (let i = 1; i < pts.length; i++) this.S.push(this.S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.L = this.S.at(-1);
  }
  /** 道のり s の点。両端の外は、まっすぐ延ばす。 */
  at(s) {
    const { S, P } = this;
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (S[m] <= s) lo = m;
      else hi = m;
    }
    const k = (s - S[lo]) / (S[hi] - S[lo]);
    return [lerp(P[lo][0], P[hi][0], k), lerp(P[lo][1], P[hi][1], k)];
  }
  /** 道のりが増える向き [左, 前]（長さ 1。角では、なめらかに回る）。 */
  muki(s) {
    const a = this.at(s - 0.6), b = this.at(s + 0.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
}
/**
 * 主人の進み: [(時刻, 道のり)] の折れ線を、幅 HABA 秒で均した物（足を速める・緩める）。D(t) は、進んだ長さ（歩く向きに増える）。
 * 行き（iki）は、道のり L から 0 へ、帰りは 0 から L へ。両端の外は、速さ v で延ばす（列の前後の人のため）。
 */
const HABA = 1.0;
export class Susumi {
  constructor(path, { iki, L, v, owari = true, tomaru = false }) {
    const d = (s) => (iki ? L - s : s);
    let q = path.map(([t, s]) => [t, d(s)]);
    if (!owari) q = iki ? q.filter(([, x]) => x < L - 1.5) : q.filter(([, x]) => x > 1.5); // 玄関の側の、足を緩める所を除く（供は、主人と別の所で止まる）
    const [a, b] = [q[0], q.at(-1)];
    this.q = [[a[0] - 60, a[1] - (!tomaru && (iki || !owari) ? 60 * v : 0)], ...q, [b[0] + 60, b[1] + (!tomaru && (!iki || !owari) ? 60 * v : 0)]]; // tomaru: 両端とも、立ち止まった所
    this.v = v;
    this.I = [0];
    for (let i = 1; i < this.q.length; i++) this.I.push(this.I[i - 1] + ((this.q[i][0] - this.q[i - 1][0]) * (this.q[i][1] + this.q[i - 1][1])) / 2);
  }
  sum(t) {
    const { q, I } = this;
    let lo = 0, hi = q.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (q[m][0] <= t) lo = m;
      else hi = m;
    }
    const x = t - q[lo][0], k = (q[hi][1] - q[lo][1]) / (q[hi][0] - q[lo][0]);
    return I[lo] + q[lo][1] * x + 0.5 * k * x * x;
  }
  at(t) {
    return (this.sum(t + HABA / 2) - this.sum(t - HABA / 2)) / HABA;
  }
}
/**
 * 輪の道 pts（組の座標。閉じていない並び）を、所々で足を止めながら、回り続ける控え。hajime は、時刻 0 の先頭の道のり、tomaru は [{ s: 道のり, long: 止まる秒, … }]。
 * 前の周の終わりと、次の周の始めも続けて作るので、どの人も「前の止まり所から、次の止まり所まで」を 1 つの歩きにすれば、ひと巡りの切れ目で、足の並びがそろう。
 * 返り値の road・S の道のりは、1 周ぶん（L）足した物。
 */
export function wa(pts, { v, hajime, tomaru }) {
  const ring = [...pts, pts[0]], L = new Michi(ring).L, road = new Michi([...ring, ...ring.slice(1), ...ring.slice(1), ...ring.slice(1, 4)]), stops = tomaru.map((q) => ({ ...q, s: q.s < hajime ? q.s + L : q.s })).sort((a, b) => a.s - b.s);
  let t = 0, s = hajime;
  for (const q of stops) (t += (q.s - s) / v), (q.t0 = t), (t += q.long), (q.t1 = t), (s = q.s);
  const len = t + (hajime + L - s) / v, path = [-1, 0, 1].flatMap((k) => stops.flatMap((q) => [[q.t0 + k * len, q.s + (k + 1) * L], [q.t1 + k * len, q.s + (k + 1) * L]]));
  return { road, L, len, stops, S: new Susumi(path, { iki: false, L: road.L, v, owari: true }) };
}
/** 折れ線の角を、半径 r ほどに丸める（people_shiro_goten.py の _marumeru と同じ式）。 */
export function marumeru(pts, r = 1.1, n = 4) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (Math.min(la, lb) < 0.02) continue;
    const w = Math.min(r, la * 0.45, lb * 0.45), u = [0, 1].map((j) => p[j] + ((a[j] - p[j]) / la) * w), v = [0, 1].map((j) => p[j] + ((b[j] - p[j]) / lb) * w);
    for (let k = 0; k <= n; k++) out.push([0, 1].map((j) => (1 - k / n) ** 2 * u[j] + 2 * (k / n) * (1 - k / n) * p[j] + (k / n) ** 2 * v[j]));
  }
  return [...out, pts.at(-1)];
}
/** 人 y が、いま居る所から点 pts を通って歩く（同じ速さ v）。足の並びを作り置きしないので、長い道でも軽い。返り値は、着く時刻。 */
export function toru(y, t, pts, { v = 1.1, step = 0.52, yoko = 0, end = null, r = 1.1 } = {}) {
  const road = new Michi(marumeru([[y.x, y.z], ...pts], r)), L = road.L, long = Math.max(1, L / v),
    S = new Susumi([[t + HABA / 2, 0], [t + HABA / 2 + long, L]], { iki: false, L, v, tomaru: true }),
    A = new Ayumi(road, S, { iki: false, aida: 0, yoko: yoko ? (d) => yoko * smooth(d / 3) * smooth((L - d) / 3) : () => 0, step: step * y.h });
  return A.aruku(y, 0, L, t, t + long + HABA, { end });
}
/**
 * 1 人の、道の歩き。susumi は主人の進み、aida は主人からの隔たり（後ろが正）、okure は動きの遅れ（秒）、yoko(d) は、道のまん中から左への寄り（m。d は進んだ長さ）。
 */
export class Ayumi {
  constructor(michi, susumi, { iki, aida, okure = 0, yoko, step }) {
    Object.assign(this, { michi, susumi, iki, aida, okure, yoko, step });
  }
  /** 進んだ長さ。 */
  d(t) {
    return this.susumi.at(t - this.okure) - this.aida;
  }
  /** 進んだ長さが d になる時刻（t0 と t1 の間で探す）。 */
  toki(d, t0, t1) {
    for (let i = 0; i < 34; i++) {
      const m = (t0 + t1) / 2;
      if (this.d(m) < d) t0 = m;
      else t1 = m;
    }
    return t1;
  }
  /** 進んだ長さ d での所 [左, 前]。 */
  at(d) {
    const s = this.iki ? this.michi.L - d : d, p = this.michi.at(s), u = this.michi.muki(s), k = (this.iki ? 1 : -1) * this.yoko(d); // 歩く向きの左: 行きは [-u1, u0] の逆
    return [p[0] - u[1] * k, p[1] + u[0] * k];
  }
  muki(d) {
    const a = this.at(d - 0.22), b = this.at(d + 0.22);
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  /**
   * 人 y の帳面に、進んだ長さ A から B までの歩きを 1 つ書く。t0・t1 は、始めと終わりの時刻。hajime・owari は、止まった所から歩き出す・止まる長さ（m。0 なら、控えの速さのまま）、
   * end は、着いた時の体の向き。返り値は着く時刻。
   */
  aruku(y, A, B, t0, t1, { hajime = 0, owari = 0, end = null, wide = WIDE } = {}) {
    const L = B - A;
    if (L < 0.02) return t0;
    // 控えの速さの所から、立ち止まる・歩き出す所へのつなぎ
    const v = this.susumi.v ?? 1.05,
      d = (t) => {
        if (hajime && t < t0 + (2 * hajime) / v) return A + (v * v * Math.max(0, t - t0) ** 2) / (4 * hajime);
        if (owari && t > t1 - (2 * owari) / v) return B - (v * v * Math.max(0, t1 - t) ** 2) / (4 * owari);
        return clamp(this.d(t), A, B);
      },
      toki = (x) => {
        if (x <= A) return t0;
        if (x >= B) return t1;
        let a = t0, b = t1;
        for (let i = 0; i < 30; i++) {
          const m = (a + b) / 2;
          if (d(m) < x) a = m;
          else b = m;
        }
        return b;
      },
      N = Math.max(1, Math.round(L / this.step)), e = L / N, a0 = y.a, last = end ?? this.muki(B), first = y.first, k0 = first === 'R' ? 1 : 0, // k 足めが右か: (k + k0) が偶数
      // 体の向き。始めと終わりのなじませ方は、回る側を始めに決めておく（途中で、逆回りに飛ばないように）
      way0 = this.muki(A + 0.05), dS = wrap(way0 - a0), zone = Math.min(0.62, L * 0.7),
      susumu = (x) => {
        const k = smooth((x - A) / Math.min(0.5, L * 0.6)), way = this.muki(x + 0.05);
        return k >= 1 ? way : a0 + (dS + wrap(way - way0)) * k;
      },
      aE = end == null ? 0 : susumu(B - zone), dE = end == null ? 0 : wrap(last - aE),
      yaw = (x) => {
        const a = susumu(x), k = end == null ? 0 : smooth((x - B + zone) / Math.min(0.6, L * 0.66));
        return k > 0 ? a + (dE - wrap(a - aE)) * k : a;
      },
      plant = (x, side) => {
        const [px, pz] = this.at(x), a = x >= B ? last : yaw(x + 0.08), k = side === 'R' ? -1 : 1, w = wide * y.h;
        return { x: px + k * w * Math.cos(a), z: pz - k * w * Math.sin(a), a: a + k * 0.05 };
      },
      from = { R: y.foot('R'), L: y.foot('L') },
      memo = { R: null, L: null },
      ippo = (side, k) => {
        // k 足め（1 〜 N + 1。N + 1 足めは、足をそろえる）
        if (memo[side]?.k === k) return memo[side].q;
        const q = { t0: toki(clamp(A + (k - 1.4) * e, A, B)), t1: k > N ? t1 : toki(clamp(A + (k - 0.58) * e, A, B)), from: k > 2 ? plant(A + (k - 2) * e, side) : from[side], to: plant(Math.min(B, A + k * e), side), toe: k > N ? 0.1 : 0.24, lift: 0.016 };
        memo[side] = { k, q };
        return q;
      },
      ayumi = (side, t) => {
        // いま着いている（または、運んでいる）足: 上がり始めが t より前の、いちばん後ろの 1 足
        let k = clamp(Math.floor((d(t) - A) / e + 1.4 + 1e-9), 0, N + 1);
        if (k > 0 && ((k + k0) % 2 === 0) !== (side === 'R')) k--;
        return k < 1 ? { t0: -1e9, t1: -1e9, to: from[side] } : ippo(side, k);
      };
    y.ido.push({ t0, t1, at: (t) => this.at(d(t)), yaw: (t) => yaw(d(t)) });
    for (const side of ['R', 'L']) y.ashi[side].push({ t0, t1, to: plant(B, side), ayumi });
    [y.x, y.z] = this.at(B);
    y.a = last;
    y.first = (N + 1 + k0) % 2 === 0 ? 'L' : 'R';
    return t1;
  }
}
