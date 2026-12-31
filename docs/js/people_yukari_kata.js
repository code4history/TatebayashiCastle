// 動きの帳面: 人 1 人の動きを「いつ・どこへ・どの型へ」で書き溜め、時刻から姿（people_yukari_yakusha.js の set に渡す値）を引く。three.js に頼らない。
//
// 狂言の型は「動く」と「止まる」の差で見せるので、動かない間は何も書かない（書いていない間は、ぴたりと止まる）。
// 舞台の座標は [左, 前]（m。舞台のまん中が原点・前 = 見る人のいる庭のほう。左は、庭を向いて立つ人の左 = 見る人から右）。向き a は、前を向くのが 0・左を向くのが正。
//
// 足は、床に着いている間は、置いた所から動かない。体は、両足のまん中を保って、なめらかに進む（すり足: 頭の高さが変わらない）。
import { ANKLE, HIP, SHANK, THIGH, add, chestOf, clamp, cross, flat, frameOf, len, mix, quatOf, rot, slerp, smooth, unit } from './people_yukari_hone.js';

const TAU = Math.PI * 2,
  WIDE = 0.066; // 足の、まん中からの隔たり
/** 履物の底の厚み（m）。 */
export const SOKO = 0.02;
export const wrap = (a) => a - TAU * Math.round(a / TAU);
const lerp = (a, b, k) => a + (b - a) * k;
/** 番号から決まる 0〜1 の数。 */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** 点 [x, z] から点 [x, z] への向き。 */
export const toward = ([x, z], [u, v]) => Math.atan2(u - x, v - z);

// ---- 緩急 ----
export const EASE = {
  smooth,
  /** ゆっくり出て、すっと伸び、きちんと止まる（型の手）。 */
  te: (x) => smooth(clamp(x) ** 1.18),
  /** ぱっと戻る（とぼける・跳びのく）。 */
  hayai: (x) => 1 - (1 - clamp(x)) ** 3,
  /** 同じ速さで（なぞる手）。 */
  nazoru: (x) => {
    const t = clamp(x), e = 0.16;
    return t < e ? (t * t) / (2 * e * (1 - e)) : t > 1 - e ? 1 - (1 - t) ** 2 / (2 * e * (1 - e)) : (t - e / 2) / (1 - e);
  },
};

// ---- 手の型（右手で書く。左手は左右を返す）。座標は「まっすぐ立ったときの胸」----
const FLIP = ([x, y, z]) => [-x, y, z];
export const TE = {
  /** 構え: 肘を張って腕を丸く、こぶしは腿の前。 */
  kamae: { p: [-0.225, 0.86, 0.175], f: [0.3, -0.72, 0.62], n: [0.7, -0.1, -0.72], pole: [-1, -0.05, -0.12] },
  /** 自然に下ろした手。 */
  sageru: { p: [-0.225, 0.745, 0.075], f: [0.04, -1, 0.2], n: [1, 0, 0] },
  /** 座って、腿の上に置いた手（体の局所）。 */
  hiza: { p: [-0.155, 0.312, 0.215], f: [0.42, -0.16, 1], n: [0.06, -1, -0.12], hold: 'hira', free: true, pole: [-1, 0.05, -0.35] },
  /** 膝に開いた本の、両わきを持つ手（体の局所）。 */
  hon: { p: [-0.15, 0.335, 0.27], f: [0.42, -0.05, 1], n: [0.7, 0.7, -0.25], hold: 'tsumami', free: true, pole: [-1, -0.1, -0.3] },
  /** 前を指す。 */
  sasu: { p: [-0.13, 1.17, 0.5], f: [0.14, 0.0, 1], n: [0.9, -0.42, 0], hold: 'hira', pole: [-0.9, -0.5, 0] },
};
export const mirror = (q) => ({ ...q, f: FLIP(q.f), n: FLIP(q.n), ...(q.p && { p: FLIP(q.p) }), ...(q.pole && { pole: FLIP(q.pole) }) });

// ---- 体の置き方。値は体の局所。feet の無い姿勢は、足の帳面のとおりに立つ ----
const sit = (s) => ({ a: [s * 0.06, 0.05, -0.05], yaw: s * -0.12, pitch: -2.9, knee: [s * 0.3, 0.5, 1] });
export const SHISEI = {
  /** 構えて立つ: 腰を入れ、膝をゆるめる。 */
  tatsu: { hip: [0, HIP - 0.045, -0.03], pelvis: 0.16 },
  /** ふつうに立つ。 */
  sugu: { hip: [0, HIP - 0.026, 0], pelvis: 0.03 },
  /** 片膝（右の膝を床に）。座る・立つ途中と、下に居る形。 */
  katahiza: { hip: [0, 0.43, -0.02], pelvis: 0.08, feet: { R: { a: [-0.085, 0.105, -0.27], yaw: 0, pitch: -1.12, knee: [-0.12, 0.2, 1] }, L: { a: [0.095, ANKLE, 0.24], yaw: 0.1, pitch: 0, knee: [0.18, 0.5, 1] } } },
  /** 両膝を床に、腰を立てる。 */
  hizadachi: { hip: [0, 0.41, 0.1], pelvis: 0.06, feet: { R: { a: [-0.08, 0.05, -0.2], yaw: 0, pitch: -2.98, knee: [-0.14, -0.2, 1] }, L: { a: [0.08, 0.05, -0.2], yaw: 0, pitch: -2.98, knee: [0.14, -0.2, 1] } } },
  seiza: { hip: [0, 0.212, 0], pelvis: 0.05, feet: { R: sit(-1), L: sit(1) } },
  /** 床の物を拾う: 膝を深く折って、腰を落とす。 */
  hirou: { hip: [0, 0.34, -0.12], pelvis: 0.55 },
  /** 狐の、四つんばい。膝を床に近く折り、つま先で立つ。 */
  yotsu: { hip: [0, 0.36, -0.2], pelvis: 1.05, feet: { R: { a: [-0.13, 0.115, -0.44], yaw: -0.2, pitch: -1.05, knee: [-0.45, -0.5, 1] }, L: { a: [0.13, 0.115, -0.44], yaw: 0.2, pitch: -1.05, knee: [0.45, -0.5, 1] } } },
};

/** 折れ線の角を丸めた道。at(s) → [x, z, 進む向き]。 */
function roadOf(pts, round = 0.34) {
  const P = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1], b = pts[i + 1];
    if (!a || !b) return void P.push(p);
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(round, la * 0.48, lb * 0.48),
      u = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r], v = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, m = 1 - t;
      P.push([m * m * u[0] + 2 * m * t * p[0] + t * t * v[0], m * m * u[1] + 2 * m * t * p[1] + t * t * v[1]]);
    }
  });
  const S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = S.at(-1),
    point = (s) => {
      const q = clamp(s, 0, L);
      let i = 1;
      while (i < S.length - 1 && S[i] < q) i++;
      const k = (q - S[i - 1]) / (S[i] - S[i - 1] || 1);
      return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)];
    };
  return {
    L,
    at(s) {
      const a = point(Math.max(0, s - 0.06)), b = point(Math.min(L, s + 0.06)), p = point(s);
      return [p[0], p[1], Math.atan2(b[0] - a[0], b[1] - a[1])];
    },
  };
}

/** 録った声から取った、口の開きの、1 秒あたりの数。 */
export const KUCHI = 25;

/** 帳面 1 冊 = 人 1 人。 */
export class Yaku {
  /** yuka: 立つ所の高さ (x, z) → y（舞台の座標。無ければ、どこも 0）。haku: 始めから履物を履いているか。 */
  constructor({ x = 0, z = 0, a = 0, shisei = 'tatsu', karada = null, R = null, L = null, kao = null, h = 1, yuka = null, haku = false } = {}) {
    Object.assign(this, { x, z, a, h, yuka, first: 'L', suso: null }); // suso: 袴の裾を上げる（股立ち）。null は、ふつうの丈
    this.haki = { R: [{ t: -1e9, v: haku ? SOKO : 0 }], L: [{ t: -1e9, v: haku ? SOKO : 0 }] };
    this.ido = []; // 体の移り: { t0, t1, at(t) → [x, z], yaw(t) }
    this.rest = { x, z, a };
    const wide = WIDE * h, F = (s) => ({ x: x + s * wide * Math.cos(a), z: z - s * wide * Math.sin(a), a: a + s * 0.05 });
    this.ashi = { R: [{ t0: -1e9, t1: -1e9, to: F(-1) }], L: [{ t0: -1e9, t1: -1e9, to: F(1) }] };
    const first = (v) => [{ t0: -1e9, t1: -1e9, v }];
    const seat = shisei === 'seiza' ? TE.hiza : TE.kamae;
    this.keys = {
      shisei: first(shisei),
      karada: first(karada ? { roll: 0, twist: 0, ...karada } : shisei === 'tatsu' ? KARADA.kamae : KARADA.suwaru),
      kao: first(kao ?? [0, 0.03, 0]),
      R: first(R ?? seat),
      L: first(L ?? mirror(seat)),
      mayu: first(0),
      me: first(0),
      yure: first(0),
      bero: first(0),
    };
    this.kuchi = [];
    this.koe = []; // 録った声のせりふ { t0, t1, kuchi }
    this.warai = [];
    this.hiraki = [];
    this.tsuku = { R: [], L: [] }; // 床に突いた手（はう間）
    this.oto = { hyoshi: [], ogi: [] };
    this.memo = [];
  }

  // ---- 足 ----
  foot(side) {
    return this.ashi[side].at(-1).to;
  }
  /**
   * すり足で歩く。pts は通る点の並び（いま居る所からの続き）。v は速さ（m/秒）、step は 1 足の長さ、face は体の向き（無ければ進むほう）、
   * end は着いたときの向き（最後の 2 足で向き直る）、first は出す足、toe はつま先を上げる角、lift は足を浮かす高さ（走るとき）、
   * ayumi は進み方（道のり L → { T: 掛かる秒, sAt(始めからの秒) → 進んだ長さ }。無ければ、同じ速さ v）。返り値は、着く時刻。
   */
  walk(t0, pts, { v = 0.72, step = 0.37, face = null, end = null, first = this.first, toe = 0.15, lift = 0, ramp = 0.34, round = 0.34, wide = WIDE, back = 0, te = null, ayumi = null } = {}) {
    const road = roadOf([[this.x, this.z], ...pts], round), L = road.L;
    if (L < 0.01) return t0;
    const N = Math.max(1, Math.round(L / step)), d = L / N, speed = Math.min(v, L / ramp), own = ayumi?.(L), T = own?.T ?? L / speed + ramp, acc = speed / ramp,
      sAt = (t) => {
        const u = clamp(t - t0, 0, T);
        if (own) return own.sAt(u);
        if (u < ramp) return 0.5 * acc * u * u;
        if (u > T - ramp) return L - 0.5 * acc * (T - u) ** 2;
        return speed * (u - ramp / 2);
      },
      tAt = (s) => {
        let lo = t0, hi = t0 + T;
        for (let i = 0; i < 40; i++) {
          const m = (lo + hi) / 2;
          if (sAt(m) < s) lo = m;
          else hi = m;
        }
        return hi;
      },
      a0 = this.a, last = end ?? face ?? road.at(L)[2],
      // 体の向き: 進む向きへ、始めの 1 足と終わりの 2 足でなじませる
      yawS = (s) => {
        const way = face ?? road.at(s + 0.05)[2], begin = smooth(s / Math.min(0.42, L * 0.6)), close = end == null ? 0 : smooth((s - (L - Math.min(0.62, L * 0.7))) / Math.min(0.6, L * 0.66));
        let a = a0 + wrap(way - a0) * begin;
        a += wrap(last - a) * close;
        return a;
      },
      plant = (s, side, off = -back, w = wide) => {
        const [x, z] = road.at(s), a = yawS(Math.min(L, s + (s < L ? 0.08 : 0))), k = side === 'R' ? -1 : 1;
        return { x: x + k * w * Math.cos(a) + off * Math.sin(a), z: z - k * w * Math.sin(a) + off * Math.cos(a), a: a + k * 0.05 };
      };
    let side = first;
    for (let k = 1; k <= N + 1; k++) {
      const s0 = clamp((k - 1.5) * d + 0.1 * d, 0, L), s1 = clamp((k - 0.5) * d - (k > N ? 0 : 0.08 * d), 0, L), to = Math.min(L, k * d);
      const from = this.foot(side), t = k > N ? t0 + T : tAt(s1);
      this.ashi[side].push({ t0: Math.max(tAt(s0), this.ashi[side].at(-1).t1), t1: t, from, to: plant(to, side), toe: k > N ? 0.4 * toe : toe, lift });
      if (te) {
        // はう: 斜めの手が、足と一緒に出る（te = { mae: 体のまん中から前へ, wide }）
        const h = side === 'R' ? 'L' : 'R', q = this.tsuku[h];
        q.push({ t0: Math.max(tAt(s0), q.at(-1)?.t1 ?? -1e9), t1: t, from: q.at(-1)?.to ?? plant(0, h, te.mae, te.wide), to: plant(to, h, te.mae, te.wide), lift: 0.045 });
      }
      side = side === 'R' ? 'L' : 'R';
    }
    // 着いたとき、両足とも最後の向きにそろえる
    const yaw = (t) => yawS(sAt(t));
    this.ido.push({ t0, t1: t0 + T, at: (t) => road.at(sAt(t)), yaw });
    [this.x, this.z] = road.at(L);
    this.a = yaw(t0 + T);
    this.first = side;
    return t0 + T;
  }
  /** 手を床に突く所を置く（はい始める前）。mae・wide は体のまん中から。 */
  tsuki(t0, long, side, mae, wide) {
    const k = side === 'R' ? -1 : 1, a = this.a;
    const was = this.tsuku[side].at(-1)?.to ?? null;
    this.tsuku[side].push({ t0, t1: t0 + long, from: was && long > 0.05 ? was : null, to: { x: this.x + k * wide * Math.cos(a) + mae * Math.sin(a), z: this.z - k * wide * Math.sin(a) + mae * Math.cos(a), a }, lift: was && long > 0.05 ? 0.04 : 0 });
  }
  /** はう手の行き先（hand に渡す）。突いている間は、床の所から動かない。 */
  hau(side) {
    return (t) => {
      const m = this.tsuku[side];
      let i = m.length - 1;
      while (i > 0 && m[i].t0 > t) i--;
      const q = m[i], u = clamp((t - q.t0) / (q.t1 - q.t0)), k = q.from ? smooth(u) : 1, f = q.from ?? q.to, x = lerp(f.x, q.to.x, k), z = lerp(f.z, q.to.z, k), a = f.a + wrap(q.to.a - f.a) * k;
      return { stage: true, p: [x, 0.03 + (q.from && u < 1 ? q.lift * Math.sin(Math.PI * u) : 0), z], f: [Math.sin(a), -0.12, Math.cos(a)], n: [0, -1, 0], hold: 'kobushi', pole: [(side === 'R' ? -1 : 1) * 0.7 * Math.cos(a) - 0.5 * Math.sin(a), 0.35, -(side === 'R' ? -1 : 1) * 0.7 * Math.sin(a) - 0.5 * Math.cos(a)] };
    };
  }
  /** その場で向き直る。足が先（外の足を掛け、内の足を開き、そろえる）、体はあとから付いて行く。 */
  turn(t0, to, dur = null) {
    const D = wrap(to - this.a), long = Math.max(dur ?? 0.42 + 0.34 * Math.abs(D), Math.abs(D) / 3.3), a0 = this.a, { x, z } = this,
      outer = D > 0 ? 'R' : 'L', inner = D > 0 ? 'L' : 'R', small = Math.abs(D) < 0.75,
      at = (side, a, ahead = 0, k = 1) => {
        const s = side === 'R' ? -1 : 1;
        return { x: x + s * k * WIDE * Math.cos(a) + ahead * Math.sin(a), z: z - s * k * WIDE * Math.sin(a) + ahead * Math.cos(a), a: a + s * 0.05 };
      },
      go = (side, u0, u1, goal, toe = 0.1) => this.ashi[side].push({ t0: t0 + u0 * long, t1: t0 + u1 * long, from: this.foot(side), to: goal, toe, lift: 0.002 });
    if (small) {
      go(inner, 0, 0.55, at(inner, a0 + D));
      go(outer, 0.42, 1, at(outer, a0 + D));
    } else {
      go(outer, 0, 0.4, at(outer, a0 + 0.55 * D, 0.045, 0.75));
      go(inner, 0.3, 0.74, at(inner, a0 + D));
      go(outer, 0.62, 1, at(outer, a0 + D));
    }
    this.ido.push({ t0, t1: t0 + long, at: () => [x, z], yaw: (t) => a0 + D * smooth((t - t0 - 0.1 * long) / (0.86 * long)) });
    this.a = a0 + D;
    return t0 + long;
  }
  /** 足拍子: その足を上げて、トンと踏む。時刻 t に床を打つ。 */
  stamp(t, side = 'R', high = 0.11) {
    const at = this.foot(side);
    this.ashi[side].push({ t0: t - 0.34, t1: t, from: at, to: at, toe: 0, stamp: high });
    this.oto.hyoshi.push(t);
    return t;
  }
  /** 足を 1 つだけ動かす（組の座標。体は動かさない）。 */
  place(t0, long, side, { x, z, a = this.a }, { toe = 0.12, lift = 0 } = {}) {
    this.ashi[side].push({ t0, t1: t0 + long, from: this.foot(side), to: { x, z, a }, toe, lift });
    return t0 + long;
  }
  /** 体のまん中だけを移す（足を決めてある動き・跳ぶ・はう）。to は [x, z]、yaw は着いたときの向き。hop は跳ぶ高さ。 */
  shift(t0, long, to, { yaw = this.a, ease = smooth, hop = 0, feet = true, toe = 0 } = {}) {
    const from = [this.x, this.z], a0 = this.a, D = wrap(yaw - a0), k = (t) => ease((t - t0) / long);
    this.ido.push({ t0, t1: t0 + long, at: (t) => [lerp(from[0], to[0], k(t)), lerp(from[1], to[1], k(t))], yaw: (t) => a0 + D * k(t), hop: hop ? (t) => { const u = clamp((t - t0) / long); return 4 * u * (1 - u) * hop; } : null });
    if (feet)
      for (const side of ['R', 'L']) {
        const s = side === 'R' ? -1 : 1, a = a0 + D;
        this.ashi[side].push({ t0, t1: t0 + long, from: this.foot(side), to: { x: to[0] + s * WIDE * Math.cos(a), z: to[1] - s * WIDE * Math.sin(a), a: a + s * 0.05 }, toe, lift: 0, body: true });
      }
    [this.x, this.z] = to;
    this.a = a0 + D;
    return t0 + long;
  }

  // ---- 型の帳面 ----
  key(track, t0, long, v, { ease = null, arc = null } = {}) {
    this.keys[track].push({ t0, t1: t0 + Math.max(0.001, long), v, ease, arc });
    return t0 + long;
  }
  /** 手。side は 'R'・'L'・'RL'（左右を返して両手）。v は TE の名前・手の値・時刻から値を返す関数。arc は、途中のふくらみ（体の局所 m）。 */
  hand(side, t0, long, v, o = {}) {
    const val = typeof v === 'string' ? TE[v] : v,
      put = (s, q) => this.key(s, t0, long, q, { ease: EASE.te, ...o });
    if (side === 'RL') {
      put('R', val);
      put('L', typeof val === 'function' ? (...q) => mirror(val(...q)) : mirror(val));
    } else put(side, typeof v === 'string' && side === 'L' ? mirror(val) : val);
    return t0 + long;
  }
  /** 上体。v は KARADA の名前・値（書かない分は構え）・時刻から値を返す関数。 */
  trunk(t0, long, v, o = {}) {
    return this.key('karada', t0, long, typeof v === 'string' ? KARADA[v] : typeof v === 'function' ? v : { ...KARADA.kamae, ...v }, { ease: EASE.te, ...o });
  }
  /** 顔。v は [左右, 上下, かしげ]（体の局所）か、{ to: [x, z, 高さ] }（舞台の点を見る）か、それを返す関数。 */
  look(t0, long, v, o = {}) {
    return this.key('kao', t0, long, v, { ease: smooth, ...o });
  }
  pose(t0, long, v, o = {}) {
    return this.key('shisei', t0, long, v, { ease: smooth, ...o });
  }
  brow(t0, long, v) {
    return this.key('mayu', t0, long, v, { ease: smooth });
  }
  lids(t0, long, v) {
    return this.key('me', t0, long, v, { ease: smooth });
  }
  /** 舌を出す（0〜1）。 */
  bero(t0, long, v) {
    return this.key('bero', t0, long, v, { ease: smooth });
  }
  /** 細かい震え（笑い・力み）の強さ。 */
  shake(t0, long, v) {
    return this.key('yure', t0, long, v, { ease: smooth });
  }
  /** 構えに戻す（手・上体・顔）。 */
  kamae(t0, long = 0.7, { face = true, hands = 'RL' } = {}) {
    if (hands) this.hand(hands, t0, long, 'kamae');
    this.trunk(t0, long, 'kamae');
    if (face) this.look(t0, long, [0, 0.03, 0]);
    return t0 + long;
  }
  /** 座る（右の膝から）・立つ。 */
  sit(t0, { hands = true, long = 1.25 } = {}) {
    this.pose(t0, long * 0.5, 'katahiza');
    this.pose(t0 + long * 0.46, long * 0.54, 'seiza');
    this.trunk(t0, long, 'suwaru');
    if (hands) this.hand('RL', t0 + long * 0.35, long * 0.65, 'hiza');
    return t0 + long;
  }
  rise(t0, { hands = true, long = 1.15 } = {}) {
    this.pose(t0, long * 0.5, 'katahiza');
    this.pose(t0 + long * 0.46, long * 0.54, 'tatsu');
    this.trunk(t0, long * 0.4, { lean: 0.3 });
    this.trunk(t0 + long * 0.45, long * 0.55, 'kamae');
    if (hands) this.hand('RL', t0 + long * 0.1, long * 0.8, 'kamae');
    return t0 + long;
  }

  /**
   * 床の物を拾う・置く。時刻 t に、手 side が目あて target（手の値。舞台の座標）に届き、up 秒で立ち上がる（0 なら、かがんだまま）。
   */
  reachDown(t, side, target, { down = 0.55, up = 0.55, lean = 1.12, stand = 'kamae', arc = null } = {}) {
    this.pose(t - down, down, 'hirou');
    this.trunk(t - down, down, { lean, curl: 0.18, fore: 0.06 });
    this.look(t - down, down * 0.8, [0, 0.62, 0]);
    this.hand(side, t - down * 0.85, down * 0.85, target, { arc }); // arc: 物を持って下ろすとき、膝の前を回す
    if (!up) return t; // 続けて、ほかの物も拾う
    this.pose(t + 0.16, up, 'tatsu');
    this.trunk(t + 0.16, up, stand);
    this.look(t + 0.2, up * 0.8, [0, 0.03, 0]);
    return t + 0.16 + up;
  }

  // ---- 口 ----
  /** 物を言う。big は口の開きの大きさ、rate は 1 秒の音の数。 */
  say(t0, t1, { big = 0.55, rate = 5.4 } = {}) {
    this.kuchi.push({ t0, t1, big, rate, n: this.kuchi.length });
    return t1;
  }
  /** 録った声で、せりふを言う。q = { long: 秒, kuchi: 口の開きの並び（1 秒に KUCHI 字。0〜z の 36 段） }（people_yukari_serifu.js）。返り値は、言い終わる時刻。 */
  serifu(t0, { long, kuchi }) {
    this.koe.push({ t0, t1: t0 + long, kuchi });
    return t0 + long;
  }
  /** 笑う: 口を大きく開けて、ハ・ハ・ハと体ごと揺する。 */
  laugh(t0, t1, k = 1) {
    this.warai.push({ t0, t1, k });
    return t1;
  }
  /** 口を開けたままにする（舌を見せる・驚く）。 */
  aku(t0, t1, k = 1) {
    this.hiraki.push({ t0, t1, k });
    return t1;
  }
  mouth(t) {
    let m = 0;
    for (const { t0, t1, k } of this.hiraki) if (t > t0 && t < t1) m = Math.max(m, k * smooth((t - t0) / 0.3) * smooth((t1 - t) / 0.35));
    for (const { t0, t1, kuchi } of this.koe) {
      if (t < t0 || t > t1) continue;
      const u = (t - t0) * KUCHI, i = Math.floor(u), at = (n) => parseInt(kuchi[n] ?? '0', 36) / 35;
      m = Math.max(m, lerp(at(i), at(i + 1), u - i));
    }
    for (const { t0, t1, big, rate, n } of this.kuchi) {
      if (t < t0 || t > t1) continue;
      const u = (t - t0) * rate, i = Math.floor(u), f = u - i, v = 0.3 + 0.7 * hash(i * 3.7 + n * 17.3 + 1),
        // 句の切れ目（2 秒あまりに 1 度）は、口を閉じて息をつぐ
        gap = i % 12 === 11 ? 0 : 1;
      m = Math.max(m, big * v * gap * Math.sin(Math.PI * f) ** 0.7 * smooth((t1 - t) / 0.12));
    }
    for (const { t0, t1, k } of this.warai) if (t > t0 && t < t1) m = Math.max(m, k * smooth((t - t0) / 0.15) * smooth((t1 - t) / 0.25) * (0.62 + 0.38 * Math.abs(Math.sin((t - t0) * Math.PI * 3.6))));
    return m;
  }

  // ---- 引く ----
  /** 時刻 t に効いている並びを、順に混ぜる。 */
  chain(track, t, read, blend) {
    const ks = this.keys[track];
    let i = ks.length - 1;
    while (i > 0 && ks[i].t0 > t) i--;
    let j = i;
    while (j > 0 && ks[j].t1 > t) j--;
    let v = read(ks[j].v);
    for (let n = j + 1; n <= i; n++) {
      const q = ks[n], u = (t - q.t0) / (q.t1 - q.t0);
      v = blend(v, read(q.v, u), (q.ease ?? smooth)(u), q, u);
    }
    return v;
  }
  /** 体のまん中 [x, z]・向き a・跳んでいる高さ。 */
  whereAt(t) {
    const m = this.ido;
    let i = m.length - 1;
    while (i >= 0 && m[i].t0 > t) i--;
    const base = this.soot(t); // 立っている所の高さ（座敷のほかを歩く人だけ 0 でない）
    if (i < 0) return { ...this.rest, hop: base, base, h: this.h };
    const q = m[i], u = Math.min(t, q.t1), [x, z] = q.at(u);
    return { x, z, a: q.yaw(u), hop: (q.hop ? q.hop(u) : 0) + base, base, h: this.h };
  }
  /** 片足の、舞台での所 { x, z, a, up, pitch }。 */
  footAt(side, t) {
    const m = this.ashi[side];
    let i = m.length - 1;
    while (i > 0 && m[i].t0 > t) i--;
    const q = m[i], after = t - q.t1, high = this.floor(q.to) + this.soko(side, Math.max(t, q.t1)); // 履物は、足が着いた時に履き、離れた時に脱ぐ
    if (after >= 0) {
      const fade = q.toe ? q.toe * (1 - smooth(after / 0.16)) : 0;
      return { ...q.to, y: high, up: 0, pitch: fade, body: false };
    }
    const u = clamp((t - q.t0) / (q.t1 - q.t0)), k = smooth(u);
    if (q.stamp) return { ...q.to, y: high, up: q.stamp * (u < 0.62 ? smooth(u / 0.62) : 1 - ((u - 0.62) / 0.38) ** 2), pitch: 0.12 * smooth(u / 0.5) * smooth((1 - u) / 0.12), body: false };
    // 段の上り下り: 上りは、先に足を上げてから前へ。下りは、前へ出してから下ろす
    const was = this.floor(q.from) + this.soko(side, q.t0 - 1e-6), D = high - was, step = Math.abs(D) > 0.05,
      y = step ? was + D * (D > 0 ? smooth(u / 0.62) : smooth((u - 0.38) / 0.62)) : lerp(was, high, k);
    return { x: lerp(q.from.x, q.to.x, k), z: lerp(q.from.z, q.to.z, k), a: q.from.a + wrap(q.to.a - q.from.a) * k, y, up: (q.lift + (step ? 0.035 : 0)) * Math.sin(Math.PI * u), pitch: q.toe * smooth((u - 0.2) / 0.5), body: !!q.body };
  }
  floor(p) {
    return this.yuka ? this.yuka(p.x, p.z) : 0;
  }
  /** 履物の底の厚み。 */
  soko(side, t) {
    const l = this.haki[side];
    let i = l.length - 1;
    while (i > 0 && l[i].t > t) i--;
    return l[i].v;
  }
  /** 時刻 t に、その足（'R'・'L'・'RL'）の履物を履く（on = true）・脱ぐ。 */
  haku(t, side, on) {
    for (const s of side) this.haki[s].push({ t, v: on ? SOKO : 0 });
  }
  /** 体の足もとの高さ: 低いほうの足に寄せる（段では、高いほうの膝が曲がる）。 */
  soot(t) {
    if (!this.yuka && !this.soko('R', t) && !this.soko('L', t)) return 0;
    const [a, b] = ['R', 'L'].map((s) => this.footAt(s, t).y);
    return Math.min(a, b) + 0.3 * Math.abs(a - b);
  }

  /** 舞台の点・向き ⇔ 体の局所（身長の係数 h の分だけ、縮めてある）。 */
  static local(w, [x, y, z]) {
    const k = 1 / (w.h ?? 1), dx = (x - w.x) * k, dz = (z - w.z) * k, c = Math.cos(w.a), s = Math.sin(w.a);
    return [dx * c - dz * s, (y - (w.hop ?? 0)) * k, dx * s + dz * c];
  }
  static stage(w, [x, y, z]) {
    const k = w.h ?? 1, c = Math.cos(w.a), s = Math.sin(w.a);
    return [w.x + (x * c + z * s) * k, y * k + (w.hop ?? 0), w.z + (z * c - x * s) * k];
  }
  static dirLocal(w, d) {
    return Yaku.local({ x: 0, z: 0, a: w.a }, d);
  }
  static dirStage(w, d) {
    return Yaku.stage({ x: 0, z: 0, a: w.a }, d);
  }

  /** 時刻 t の姿（体の局所）。where = 舞台の所。 */
  core(t) {
    const hit = this.memo.find((q) => q.t === t);
    if (hit) return hit.v;
    const w = this.whereAt(t),
      feet = {};
    for (const side of ['R', 'L']) {
      const f = this.footAt(side, t), [x, , z] = Yaku.local(w, [f.x, 0, f.z]);
      feet[side] = { a: [x, ANKLE + (f.up + f.y - w.base) / this.h + (f.pitch < 0 ? 0.15 * Math.sin(-f.pitch) : 0), z], yaw: wrap(f.a - w.a), pitch: f.pitch }; // つま先で立つと、足首が上がる
    }
    // ---- 姿勢 ----
    const read = (v) => {
        const q = typeof v === 'string' ? SHISEI[v] : typeof v === 'function' ? v(t) : v, foot = {};
        for (const side of ['R', 'L']) {
          const s = side === 'R' ? -1 : 1, f = q.feet?.[side] ?? feet[side];
          foot[side] = { a: f.a, yaw: f.yaw ?? 0, pitch: f.pitch ?? 0, knee: f.knee ?? [Math.sin(f.yaw ?? 0) + s * 0.24, 0.05, Math.cos(f.yaw ?? 0)] };
        }
        return { hip: q.hip, pelvis: q.pelvis ?? 0, foot };
      },
      S = this.chain('shisei', t, read, (a, b, k) => {
        const foot = {};
        for (const side of ['R', 'L']) {
          const p = a.foot[side], q = b.foot[side];
          foot[side] = { a: add(mix(p.a, q.a, k), [0, 0.02 * Math.sin(Math.PI * k) * (Math.abs(p.a[2] - q.a[2]) > 0.05 ? 1 : 0), 0]), yaw: lerp(p.yaw, q.yaw, k), pitch: lerp(p.pitch, q.pitch, k), knee: mix(p.knee, q.knee, k) };
        }
        return { hip: mix(a.hip, b.hip, k), pelvis: lerp(a.pelvis, b.pelvis, k), foot };
      });
    // ---- 上体 ----
    const num = (names) => (a, b, k) => Object.fromEntries(names.map((n) => [n, lerp(a[n] ?? 0, b[n] ?? 0, k)]));
    const B = this.chain('karada', t, (v) => (typeof v === 'function' ? { ...KARADA.kamae, ...v(t) } : v), num(['lean', 'curl', 'roll', 'twist', 'low', 'side', 'fore']));
    const yure = this.chain('yure', t, (v) => v, lerp);
    let lean = B.lean + yure * 0.02 * Math.sin(t * TAU * 5.5), nodL = 0;
    for (const { t0, t1, k } of this.warai) {
      const e = smooth((t - t0) / 0.25) * smooth((t1 - t) / 0.4) * k;
      if (e > 0) {
        lean += e * (-0.07 + 0.035 * Math.sin((t - t0) * TAU * 1.8));
        nodL -= e * (0.16 + 0.05 * Math.sin((t - t0) * TAU * 1.8));
      }
    }
    const hip = add(S.hip, [B.side ?? 0, -(B.low ?? 0), B.fore ?? 0]),
      chest = chestOf({ hip, lean, roll: B.roll, twist: B.twist, curl: B.curl });
    // ---- 顔 ----
    const face = this.chain('kao', t, (v0) => {
      const v = typeof v0 === 'function' ? v0(t) : v0;
      if (!v.to) return [v[0], v[1], v[2] ?? 0];
      const eye = chest.point([0, 1.46, 0.05]), g = Yaku.local(w, [v.to[0], v.to[2] ?? 1.35, v.to[1]]), d = [g[0] - eye[0], g[1] - eye[1], g[2] - eye[2]];
      const yaw = Math.atan2(d[0], d[2]), behind = 1 - smooth((Math.abs(yaw) - 2.1) / 0.8); // まうしろへ回った物は、追わずに前へ戻す
      return [clamp(yaw, -(v.max ?? 1.25), v.max ?? 1.25) * behind, clamp(-Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.6, 0.75), v.tilt ?? 0];
    }, (a, b, k) => [a[0] + (b[0] - a[0]) * k, lerp(a[1], b[1], k), lerp(a[2], b[2], k)]);
    face[1] += nodL;
    // ---- 手 ----
    const out = { where: w, hip, pelvis: S.pelvis, foot: S.foot, lean, curl: B.curl, roll: B.roll, twist: B.twist, face, chest };
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? -1 : 1;
      out[side] = this.chain(side, t, (v0, u = 1) => {
        const v = typeof v0 === 'function' ? v0(t, clamp(u), out) : v0;
        let p, f, n, pole = v.pole ?? null;
        if (v.stage) {
          p = Yaku.local(w, v.p); f = Yaku.dirLocal(w, v.f); n = Yaku.dirLocal(w, v.n); if (pole) pole = Yaku.dirLocal(w, pole);
        } else if (v.free) ({ p, f, n } = v);
        else { p = chest.point(v.p); f = chest.dir(v.f); n = chest.dir(v.n); if (pole) pole = chest.dir(pole); }
        if (!pole) {
          const S0 = chest.point([s * 0.176, 1.226, 0]), up = smooth((p[1] - S0[1] + 0.05) / 0.35);
          pole = rot(chest.B, [s * (0.75 + 0.2 * up), -0.62 + 0.5 * up, -0.3 + 0.25 * up]);
        }
        const fu = unit(f);
        return { p, f: fu, n: unit(flat(n, fu)), pole: unit(pole), hold: v.hold ?? 'kobushi', sode: v.sode ?? 0 };
      }, (a, b, k, q, u) => {
        // 手首は、指の向きと手のひらの向きを、ひとつの回しで移す
        const p = mix(a.p, b.p, k), e = Math.sin(Math.PI * k), g = frameOf(slerp(quatOf({ y: a.n, z: a.f }), quatOf({ y: b.n, z: b.f }), k));
        void u;
        return { p: q.arc ? add(p, q.arc, e) : p, f: g.z, n: g.y, pole: unit(add(mix(a.pole, b.pole, k), [0, 0, 0.0001])), hold: k > 0.45 ? b.hold : a.hold, sode: lerp(a.sode, b.sode, k) };
      });
      out[side].free = true;
    }
    this.memo.unshift({ t, v: out });
    this.memo.length = Math.min(this.memo.length, 6);
    return out;
  }
  /** 画面に出す姿。袖は、手の動きに少し遅れる。 */
  at(t) {
    const q = this.core(t), was = this.core(t - 0.13), flow = {};
    for (const side of ['R', 'L']) {
      const p = Yaku.stage(q.where, q[side].p), o = Yaku.stage(was.where, was[side].p), d = Yaku.dirLocal(q.where, [o[0] - p[0], o[1] - p[1], o[2] - p[2]]), l = len(d), k = l > 0 ? Math.min(0.17, 0.55 * l) / l : 0;
      flow[side] = d.map((v) => v * k);
    }
    const haki = { R: this.soko('R', t) > 0, L: this.soko('L', t) > 0 };
    return { ...q, ...(this.suso != null && { hem: this.suso }), flow, haki, mouth: this.mouth(t), bero: this.chain('bero', t, (v) => v, lerp), brow: this.chain('mayu', t, (v) => v, lerp), lids: this.chain('me', t, (v) => v, lerp) };
  }
}
/** ふつうに歩く人の、腕の振り（前へ出た足と、逆の腕が前へ出る）。side は 'R'・'L'、k は振りの大きさ。 */
export const furi = (side, k = 1) => (t, u, me) => {
  const s = side === 'R' ? -1 : 1, d = clamp((me.foot.L.a[2] - me.foot.R.a[2]) * (side === 'R' ? 1 : -1), -0.6, 0.6) * k;
  return { p: [s * 0.215, 0.765 + 0.12 * d * d, 0.07 + 0.42 * d], f: [-s * 0.05, -1, 0.22 + 0.85 * d], n: [-s, 0, 0.1], pole: [s * 0.5, -0.1, -1] };
};
/** ふつうに歩く（狂言の運びではない人）。書き方は Yaku.walk と同じ。手を書いた hands（'RL' など）だけ、腕を振る。返り値は、着く時刻。 */
export function aruku(y, t0, pts, { v = 1.05, step = 0.52, hands = 'RL', swing = 1, lean = 0.05, ...more } = {}) {
  const t1 = y.walk(t0, pts, { v, step, toe: 0.26, lift: 0.018, ramp: 0.42, ...more }),
    leg = (THIGH + SHANK) * 0.992,
    tall = SHISEI.sugu.hip[1];
  y.pose(t0 - 0.05, 0.4, 'sugu');
  // 両足とも床へ届くだけ、腰を下げる（歩幅が広い時・段を下りる時）
  y.trunk(t0, 0.4, (t) => {
    const w = y.whereAt(t);
    let high = tall;
    for (const s of ['R', 'L']) {
      const f = y.footAt(s, t), d = Math.hypot(f.x - w.x, f.z - w.z) / y.h;
      high = Math.min(high, (f.y + f.up - w.base) / y.h + ANKLE + 0.02 + Math.sqrt(Math.max(0.09, leg * leg - d * d)));
    }
    return { lean, curl: 0.05, roll: 0, twist: 0, low: tall - high };
  });
  for (const s of hands) y.hand(s, t0, 0.45, furi(s, swing));
  return t1;
}

/** 上体の型。low は腰をさらに落とす分、side・fore は腰を横・前へ送る分。 */
export const KARADA = {
  kamae: { lean: 0.17, curl: 0.05, roll: 0, twist: 0 },
  suwaru: { lean: 0.05, curl: 0.03, roll: 0, twist: 0 },
  sugu: { lean: 0.02, curl: 0.03, roll: 0, twist: 0 },
};

/** 手に持つ棒（扇・杖など）の向きから、手の向きを作る: 棒の先の向き d・手の甲の向く側 back（右手で書く）。 */
export function gripAlong(d, palm) {
  // こぶしの親指の側（+y）が棒の向き。f は指の向き
  const y = unit(d), n = unit(flat(palm, y));
  return { f: cross(n, y).map((v) => v), n, y };
}
/** 左の手で握る棒。y は棒の先の向き、palm は手のひらの向き（右手の gripAlong の、左右を返した物）。 */
export function gripL(d, palm) {
  const y = unit(d), n = unit(flat(palm, y));
  return { f: cross(y, n), n, y };
}
