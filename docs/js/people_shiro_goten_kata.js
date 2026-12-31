// 御殿と登城の人の、動きの部品: 座る・立つ・礼・膝行・歩く・物を捧げて運ぶ。three.js に頼らない。
//
// 土台は、名の知られた人の家の動きの帳面（people_yukari_kata.js の Yaku）。ここでは、長い台本でも速く引ける帳面 Nin と、武家の立ち居を足す。
// 立ち居は、江戸後期の武家の、ふつうの作法（左から座り、右から立つ。礼は、背をまっすぐにして腰から折る）から置いた物で、館林の作法を書いた資料は見つかっていない。
//
// 座標は、組の局所 [左, 前]（m）。高さは、御殿を据えた高さが 0（床は 0.7 m 上。people_shiro_goten_ma.js）。
import { ANKLE, HIP, SHANK, THIGH, add, chestOf, clamp, mix, smooth, unit } from './people_yukari_hone.js';
import { EASE, KARADA, SHISEI, TE, Yaku, mirror, toward, wrap } from './people_yukari_kata.js';
import { Mono } from './people_yukari_mono.js';

export { TE, mirror, toward, wrap, clamp, smooth, unit };
const TAU = Math.PI * 2,
  lerp = (a, b, k) => a + (b - a) * k;
/** 時刻の順に並んだ帳面の、いま効いている行（t0 <= t の、いちばん後ろ）。 */
const last = (m, t, key = 't0') => {
  let lo = 0, hi = m.length - 1;
  if (hi < 0 || m[0][key] > t) return -1;
  while (lo < hi) {
    const i = (lo + hi + 1) >> 1;
    if (m[i][key] <= t) lo = i;
    else hi = i - 1;
  }
  return lo;
};

// ---- 手の置き所（右手。左手は mirror）----
export const KATA = {
  /** 立って、体の脇に下ろした手。肘は後ろ（腕を張らない）。 */
  waki: { p: [-0.212, 0.742, 0.06], f: [0.05, -1, 0.16], n: [1, 0, 0.1], pole: [-0.42, -0.05, -1] },
  /** 袴の前、ももの付け根に添えた手（武士の立ち姿・座敷を歩く時）。 */
  momo: { p: [-0.172, 0.795, 0.148], f: [0.26, -0.95, 0.2], n: [0.16, -0.12, -1], hold: 'hira', pole: [-0.9, -0.1, -0.55] },
  /** 座って、ももの上に置いた手。 */
  hiza: { ...TE.hiza, p: [-0.15, 0.318, 0.235], f: [0.5, -0.16, 1], pole: [-1, 0.0, -0.4] },
  /** 座って、膝の前の床に、指の先をそろえて突いた手（草の礼）。 */
  yuka1: { p: [-0.13, 0.062, 0.455], f: [0.3, -0.5, 0.95], n: [0.1, -0.85, -0.45], hold: 'hira', free: true, pole: [-0.85, 0.35, -0.45] },
  /** 手のひらを床に置いた手（行の礼・真の礼）。両の人さし指の間は、こぶし 1 つ。 */
  yuka2: { p: [-0.088, 0.022, 0.505], f: [0.42, -0.04, 1], n: [0.02, -1, 0.02], hold: 'hira', free: true, pole: [-0.95, 0.3, -0.35] },
  /** 左の手を、差した刀の鯉口に添える（左手で書く）。 */
  koiguchi: { p: [0.205, 0.9, 0.12], f: [-0.62, -0.42, 0.66], n: [-0.72, 0.25, -0.5], pole: [1, -0.25, -0.75] },
  /** 帯の前で、軽く重ねた手（役人・女の人）。 */
  kumu: { p: [-0.052, 0.93, 0.205], f: [0.95, -0.24, 0.16], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.95, -0.45, 0] },
  /** 物を、両手で、目の高さより少し低く捧げる（目八分）。 */
  sasage: { p: [-0.125, 1.255, 0.335], f: [0.12, 0.1, 1], n: [0.55, 0.8, 0.0], hold: 'hira', pole: [-0.75, -0.75, 0.1] },
  /** 胸の前で、書付などを両手で持つ。 */
  mochi: { p: [-0.115, 1.055, 0.29], f: [0.3, 0.06, 0.95], n: [0.85, 0.45, -0.1], hold: 'tsumami', pole: [-0.8, -0.75, 0] },
};
export const te = (name, side = 'R') => (side === 'R' ? KATA[name] : name === 'koiguchi' ? KATA[name] : mirror(KATA[name]));
/** 組の座標の点へ伸ばす手（右手で書く。向きは指 f・手のひら n）。 */
export const IRO = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });

// ---- 姿勢 ----
const flipFeet = ({ hip, pelvis, feet: { R, L } }) => {
  const f = (q) => ({ a: [-q.a[0], q.a[1], q.a[2]], yaw: -(q.yaw ?? 0), pitch: q.pitch ?? 0, knee: [-q.knee[0], q.knee[1], q.knee[2]] });
  return { hip: [-hip[0], hip[1], hip[2]], pelvis, feet: { R: f(L), L: f(R) } };
};
/** 左の膝を突き、右の足を前に置いた形（座る途中・立つ途中・控える侍）。 */
export const HIDARI = flipFeet(SHISEI.katahiza);
/** 両膝を床に、つま先を立てて、腰をかかとの上に浮かせる（跪座）。 */
export const KIZA = {
  hip: [0, 0.315, -0.02],
  pelvis: 0.05,
  feet: { R: { a: [-0.07, 0.115, -0.135], yaw: 0.02, pitch: -1.18, knee: [-0.26, 0.25, 1] }, L: { a: [0.07, 0.115, -0.135], yaw: -0.02, pitch: -1.18, knee: [0.26, 0.25, 1] } },
};
export const SEIZA = SHISEI.seiza;
/** あぐら（供の者・足軽）。すねを前で組む。 */
export const AGURA = { hip: [0, 0.135, -0.06], pelvis: -0.06, feet: { R: { a: [0.17, 0.062, 0.2], yaw: 1.35, pitch: 0, knee: [-1, 0.32, 0.45] }, L: { a: [-0.15, 0.062, 0.335], yaw: -1.35, pitch: 0, knee: [1, 0.32, 0.45] } } };
/** 腰掛けた形。high は座の高さ、mae は足を前へ出す長さ、hiraki は膝の開き。 */
export const kakeru = (high = 0.45, mae = 0.27, hiraki = 0.14) => ({
  hip: [0, high + 0.095, -0.015],
  pelvis: 0,
  feet: Object.fromEntries([['R', -1], ['L', 1]].map(([k, s]) => [k, { a: [s * hiraki, ANKLE, mae], yaw: s * 0.25, pitch: 0, knee: [s * (0.2 + 1.6 * (hiraki - 0.1)), 0.7, 1] }])),
});
/** しゃがむ（かかとを付けて、深く）。 */
export const SHAGAMU = { hip: [0, 0.27, -0.15], pelvis: 0.3, feet: { R: { a: [-0.105, ANKLE + 0.02, 0.0], yaw: -0.28, pitch: -0.12, knee: [-0.5, 0.75, 1] }, L: { a: [0.105, ANKLE + 0.02, 0.03], yaw: 0.28, pitch: -0.12, knee: [0.5, 0.75, 1] } } };

/** 人 1 人の帳面。 */
export class Nin extends Yaku {
  constructor(o = {}) {
    super(o);
    this.kage = []; // 見えない間 [始め, 終わり]
    this.nuita = []; // 身に着けた物を外した・着けた { t, name, on }
    if (o.shisei === 'sugu' || o.shisei === undefined) {
      if (!o.R) this.keys.R[0].v = te('waki');
      if (!o.L) this.keys.L[0].v = te('waki', 'L');
    }
    if (o.shisei === 'seiza') {
      if (!o.R) this.keys.R[0].v = te('hiza');
      if (!o.L) this.keys.L[0].v = te('hiza', 'L');
    }
  }
  /** まだ何も書いていない帳面の、始めに立つ所を決め直す。 */
  okinaoru(x, z, a) {
    const wide = 0.066 * this.h;
    Object.assign(this, { x, z, a, rest: { x, z, a } });
    for (const [side, s] of [['R', -1], ['L', 1]]) this.ashi[side][0].to = { x: x + s * wide * Math.cos(a), z: z - s * wide * Math.sin(a), a: a + s * 0.05 };
  }
  // ---- 速く引く（people_yukari_kata.js と同じ答え）----
  whereAt(t) {
    const m = this.ido, i = last(m, t), base = this.soot(t);
    if (i < 0) return { ...this.rest, hop: base, base, h: this.h };
    const q = m[i], u = Math.min(t, q.t1), [x, z] = q.at(u);
    return { x, z, a: q.yaw(u), hop: (q.hop ? q.hop(u) : 0) + base, base, h: this.h };
  }
  footAt(side, t) {
    const all = this.ashi[side], i = Math.max(0, last(all, t)), one = (this.solo ||= {});
    if (all[i].ayumi) one[side] = { i: -1, m: [all[i].ayumi(side, t)] }; // 長い道の歩き（people_shiro_goten_michi.js）
    else if (one[side]?.i !== i) one[side] = { i, m: [all[i]] };
    this.ashi[side] = one[side].m;
    const q = super.footAt(side, t);
    this.ashi[side] = all;
    return q;
  }
  soko(side, t) {
    const l = this.haki[side];
    return l[Math.max(0, last(l, t, 't'))].v;
  }
  chain(track, t, read, blend) {
    const ks = this.keys[track], i = Math.max(0, last(ks, t));
    let j = i;
    while (j > 0 && ks[j].t1 > t) j--;
    let v = read(ks[j].v, ks[j].t1 > ks[j].t0 ? (t - ks[j].t0) / (ks[j].t1 - ks[j].t0) : 1);
    for (let n = j + 1; n <= i; n++) {
      const q = ks[n], u = (t - q.t0) / (q.t1 - q.t0);
      v = blend(v, read(q.v, u), (q.ease ?? smooth)(u), q, u);
    }
    return v;
  }
  // ---- 出入り・身に着けた物 ----
  /** t0 から t1 の間は、見えない（襖の奥・建物の中）。 */
  kakure(t0, t1) {
    this.kage.push([t0, t1]);
    return t1;
  }
  hiddenAt(t) {
    return this.kage.some(([a, b]) => t >= a && t < b);
  }
  /** 時刻 t に、身に着けた物 name を外す（on = true）・着ける。 */
  nugu(t, name, on = true) {
    this.nuita.push({ t, name, on });
    return this;
  }
  nuguAt(t) {
    let o = null;
    for (const q of this.nuita) if (q.t <= t) (o ||= {})[q.name] = q.on;
    return o;
  }
  /** 差した刀の、鞘の先を上げる角。 */
  sori(t0, long, v) {
    (this.keys.sori ||= [{ t0: -1e9, t1: -1e9, v: 0 }]).push({ t0, t1: t0 + Math.max(0.001, long), v, ease: smooth });
    return this;
  }
  at(t) {
    const q = super.at(t);
    if (this.kage.length) q.hidden = this.hiddenAt(t);
    if (this.nuita.length) q.nugu = this.nuguAt(t);
    if (this.keys.sori) q.sori = this.chain('sori', t, (v) => v, lerp);
    if (this.susoAt) q.hem = this.susoAt(t);
    return q;
  }

  /** 胸だけを求める { chest, where }（肩に載せた物の置き方。手がその物を追っていても、堂々巡りにならない）。 */
  muneAt(t) {
    if (this.mune?.t === t) return this.mune;
    const hip = this.chain('shisei', t, (v) => (typeof v === 'string' ? SHISEI[v] : typeof v === 'function' ? v(t) : v).hip, mix),
      B = this.chain('karada', t, (v) => (typeof v === 'function' ? { ...KARADA.kamae, ...v(t) } : v), (a, b, k) => Object.fromEntries(['lean', 'curl', 'roll', 'twist', 'low', 'side', 'fore'].map((n) => [n, lerp(a[n] ?? 0, b[n] ?? 0, k)])));
    return (this.mune = { t, where: this.whereAt(t), chest: chestOf({ hip: add(hip, [B.side ?? 0, -(B.low ?? 0), B.fore ?? 0]), lean: B.lean, roll: B.roll, twist: B.twist, curl: B.curl }) });
  }

  // ---- 手と顔の近道 ----
  te(side, t0, long, name, o) {
    for (const s of side) this.hand(s, t0, long, typeof name === 'string' ? te(name, s) : s === 'L' && side === 'RL' ? mirror(name) : name, o);
    return t0 + long;
  }
  /** 見る。to は、組の座標 [左, 前, 高さ] か、ほかの人（その顔）か、時刻から返す関数。 */
  miru(t0, long, to, o = {}) {
    const v = to instanceof Yaku ? (t) => ({ to: kaoOf(to, t), ...o }) : typeof to === 'function' ? (t) => ({ to: to(t), ...o }) : { to, ...o };
    return this.look(t0, long, v);
  }
  /** 前を向く。down は、伏せ目の角。 */
  mae(t0, long = 0.5, down = 0.04) {
    return this.look(t0, long, [0, down, 0]);
  }

  // ---- 座る・立つ ----
  /** 座る（左の膝から）。袴の裾を、右の手で軽くさばく。返り値は、座り終える時刻。 */
  suwaru(t, { long = 1.75, hands = true, sabaki = true, lean = 0.05, to = SEIZA } = {}) {
    const k = long / 1.75;
    this.pose(t, 0.72 * k, HIDARI);
    this.pose(t + 0.68 * k, 0.5 * k, KIZA);
    this.pose(t + 1.14 * k, 0.6 * k, to);
    this.trunk(t, 0.55 * k, { lean: 0.24, curl: 0.05 });
    this.trunk(t + 0.8 * k, 0.8 * k, { lean, curl: 0.03 });
    if (hands) {
      if (sabaki) this.hand('R', t + 0.06, 0.42 * k, { p: [-0.075, 0.7, 0.2], f: [0.62, -0.7, 0.3], n: [0.1, -0.3, -1], hold: 'hira', pole: [-0.95, -0.1, -0.2] });
      else this.te('R', t, 0.4 * k, 'momo');
      this.te('L', t, 0.45 * k, 'momo');
      this.te('RL', t + 0.86 * k, 0.72 * k, 'hiza');
    }
    return t + long;
  }
  /** 立つ（右の足から）。返り値は、立ち終える時刻。 */
  tatsu(t, { long = 1.55, hands = 'waki', lean = 0.05, from = true } = {}) {
    const k = long / 1.55;
    if (from) this.pose(t, 0.4 * k, KIZA);
    this.pose(t + 0.34 * k, 0.5 * k, HIDARI);
    this.pose(t + 0.8 * k, 0.72 * k, 'sugu');
    this.trunk(t, 0.45 * k, { lean: 0.2, curl: 0.03 });
    this.trunk(t + 0.85 * k, 0.66 * k, { lean, curl: 0.03 });
    if (hands) {
      this.te('RL', t + 0.1, 0.5 * k, 'momo');
      this.te('RL', t + 0.92 * k, 0.6 * k, hands);
    }
    return t + long;
  }
  // ---- 礼 ----
  /**
   * 座った礼。kaku: 'so'（草。指の先を膝の前に突く。15 度）・'gyo'（行。手のひらを突く。45 度）・'shin'（真。額が手に近づくまで）。
   * down・hold・up は、折る・止める・起こす秒（起こすほうが、ゆっくり）。返り値は、起き直る時刻。
   */
  rei(t, kaku = 'gyo', { down = 1.1, hold = 0.9, up = 1.4, modosu = true } = {}) {
    const [lean, hand, face, low] = { so: [0.44, 'yuka1', 0.4, 0], gyo: [0.86, 'yuka2', 0.78, 0], shin: [1.16, 'yuka2', 1.12, 0.012] }[kaku];
    this.te('RL', t, down * 0.82, hand);
    this.trunk(t + down * 0.08, down * 0.92, { lean, curl: 0.09, low }, { ease: smooth });
    this.look(t, down, [0, face, 0]);
    const s = t + down + hold;
    if (!modosu) return s;
    this.trunk(s, up, { lean: 0.05, curl: 0.03 }, { ease: smooth });
    this.look(s + up * 0.2, up * 0.8, [0, 0.05, 0]);
    this.te('RL', s + up * 0.3, up * 0.7, 'hiza');
    return s + up;
  }
  /** 伏せた礼から、起き直る。 */
  okiru(t, up = 1.3, down = 0.05) {
    this.trunk(t, up, { lean: 0.05, curl: 0.03 }, { ease: smooth });
    this.look(t + up * 0.2, up * 0.8, [0, down, 0]);
    this.te('RL', t + up * 0.3, up * 0.7, 'hiza');
    return t + up;
  }
  /** 立った礼。kaku は腰を折る角（会釈 0.26・敬礼 0.52・最敬礼 0.8）。手は、ももの前を膝のほうへ、すべらせる。 */
  ritsurei(t, kaku = 0.52, { down = 0.8, hold = 0.7, up = 1.0, hands = 'RL', modosu = 'waki' } = {}) {
    const k = kaku / 0.8;
    if (hands) this.te(hands, t, down, { p: [-0.15 + 0.02 * k, 0.8 - 0.17 * k, 0.15 + 0.01 * k], f: [0.18, -0.98, 0.14], n: [0.15, -0.1, -1], hold: 'hira', pole: [-0.9, -0.15, -0.5] });
    this.trunk(t, down, { lean: kaku, curl: 0.05 }, { ease: smooth });
    this.look(t, down, [0, kaku * 0.86, 0]);
    const s = t + down + hold;
    if (modosu === null) return s;
    this.trunk(s, up, { lean: 0.05, curl: 0.03 }, { ease: smooth });
    this.look(s, up, [0, 0.04, 0]);
    if (hands) this.te(hands, s + 0.1, up * 0.9, modosu);
    return s + up;
  }
  /**
   * 膝行: 跪座のまま、膝を交互に送って進む（または下がる）。to は着く所 [左, 前]。返り値は、着く時刻。
   * 手は使わない（捧げ物を持ったまま進める）。
   */
  shikko(t, to, { hiza = 0.22, tempo = 0.62, end = true } = {}) {
    const from = [this.x, this.z], L = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(1, Math.round(L / hiza)), long = n * tempo, s0 = t + 0.32,
      back = Math.cos(Math.atan2(to[0] - from[0], to[1] - from[1]) - this.a) < 0 ? -1 : 1, d = (L / n) * back;
    this.pose(t, 0.34, KIZA);
    this.pose(s0, 0.18, (s) => {
      // 1 歩ごとに、片方の膝が前へ出て、体が乗る。出ていないほうは、床に残る（体から見ると、下がっていく）
      const u = clamp((s - s0) / tempo, 0, n - 1e-6), k = Math.floor(u), f = u - k, lift = Math.sin(Math.PI * clamp((f - 0.08) / 0.8)),
        go = (odd) => (k % 2 === odd ? lerp(-0.5, 0.5, smooth((f - 0.08) / 0.8)) : lerp(0.5, -0.5, f)) * d * (u >= n - 1e-5 ? 0 : 1),
        fade = smooth((s - s0) / 0.3) * smooth((s0 + long - s) / 0.3),
        foot = (side, odd) => {
          const q = KIZA.feet[side], z = go(odd) * fade;
          return { ...q, a: [q.a[0], q.a[1] + 0.012 * (k % 2 === odd ? lift : 0), q.a[2] + z], knee: [q.knee[0] * (1 + 0.5 * (k % 2 === odd ? lift : 0)), q.knee[1] + 0.05 * (k % 2 === odd ? lift : 0), 1] };
        };
      return { hip: [0.012 * Math.sin(Math.PI * u) * fade, KIZA.hip[1] + 0.008 * lift * fade, KIZA.hip[2]], pelvis: 0.05, feet: { R: foot('R', 0), L: foot('L', 1) } };
    });
    this.shift(s0, long, to, { ease: (x) => x });
    if (end) this.pose(s0 + long, 0.2, KIZA);
    return s0 + long;
  }

  // ---- 歩く ----
  /** 上体の値に、両足とも床へ届くだけ腰を下げる分を足す（歩幅が広い時・段や梯子を上り下りする時）。trunk に渡す。 */
  todoku(v) {
    const leg = (THIGH + SHANK) * 0.992, tall = SHISEI.sugu.hip[1];
    return (s) => {
      const w = this.whereAt(s);
      let high = tall;
      for (const k of ['R', 'L']) {
        const f = this.footAt(k, s), d = Math.hypot(f.x - w.x, f.z - w.z) / this.h;
        high = Math.min(high, (f.y + f.up - w.base) / this.h + ANKLE + 0.02 + Math.sqrt(Math.max(0.09, leg * leg - d * d)));
      }
      return { roll: 0, twist: 0, ...v, low: tall - high };
    };
  }
  /**
   * 歩く。how: 'suri'（座敷のすり足）・'michi'（道の歩き）・'isogu'（小走り）。手は、te で決める（null なら、いまの手のまま。'furu' なら振る）。
   * 返り値は、着く時刻。
   */
  yuku(t, pts, { how = 'michi', te: hands = how === 'suri' ? 'momo' : 'furu', v = null, step = null, lean = null, swing = 0.8, ...more } = {}) {
    const [v0, s0, l0, toe, lift] = { suri: [0.74, 0.4, 0.06, 0.13, 0], michi: [1.02, 0.52, 0.045, 0.24, 0.016], isogu: [1.75, 0.66, 0.13, 0.3, 0.035] }[how],
      speed = v ?? v0, st = (step ?? s0) * this.h, li = lean ?? l0,
      t1 = this.walk(t, pts, { v: speed, step: st, toe, lift, ramp: how === 'suri' ? 0.45 : 0.4, ...more });
    this.pose(t - 0.05, 0.4, 'sugu');
    this.trunk(t, 0.45, this.todoku({ lean: li, curl: 0.04 }));
    if (hands === 'furu') {
      for (const s of 'RL') this.hand(s, t, 0.45, furu(s, swing));
      this.te('RL', t1 - 0.25, 0.5, 'waki');
    } else if (hands) this.te('RL', t, 0.45, hands);
    this.trunk(t1 - 0.05, 0.45, { lean: li * 0.7, curl: 0.03 });
    return t1;
  }
}
/** 歩く人の、腕の振り（前へ出た足と、逆の腕が前へ出る）。肘は後ろ（腕を横へ張らない）。 */
export const furu = (side, k = 1) => (t, u, me) => {
  const s = side === 'R' ? -1 : 1, d = clamp((me.foot.L.a[2] - me.foot.R.a[2]) * (side === 'R' ? 1 : -1), -0.6, 0.6) * k;
  return { p: [s * 0.212, 0.752 + 0.12 * d * d, 0.05 + 0.38 * d], f: [-s * 0.05, -1, 0.16 + 0.8 * d], n: [-s, 0, 0.1], pole: [s * 0.42, -0.05, -1] };
};
/** 人の顔の所 [左, 前, 高さ]（組の座標）。 */
export function kaoOf(y, t) {
  const w = y.whereAt(t), q = y.keys ? y.chain('shisei', t, (v) => ({ h: (typeof v === 'string' ? SHISEI[v] : typeof v === 'function' ? v(t) : v).hip[1] }), (a, b, k) => ({ h: lerp(a.h, b.h, k) })).h : HIP;
  return [w.x, w.z, w.hop + (q + 0.64) * (w.h ?? 1)];
}
/** 同じ動きをくり返す人の、始めと終わりをつなぐ: 帳面の終わり len の姿が、始めの姿と同じになっているか（試験と、作るときの確かめ）。 */
export const tsunagari = (y, len) => {
  const a = y.at(0), b = y.at(len), d = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
  return { tokoro: Math.hypot(a.where.x - b.where.x, a.where.z - b.where.z), muki: Math.abs(wrap(a.where.a - b.where.a)), koshi: d(a.hip, b.hip), R: d(a.R.p, b.R.p), L: d(a.L.p, b.L.p), kao: d(a.face, b.face), lean: Math.abs(a.lean - b.lean) };
};

/** 道具。持ち主（描く人）を、帳面 owner で決める。 */
export class Mochi extends Mono {
  constructor(kind, at, opt = {}, owner = null) {
    super(kind, at, opt);
    this.owner = owner;
    if (kind === 'naruko') this.shape = null;
  }
  frame(t) {
    const m = this.keys, i = Math.max(0, last(m, t, 't')), q = m[i], now = this.place(q.at, t);
    if (!q.long || t - q.t >= q.long || i === 0) return now;
    // 移っている間だけ、もとの計算を通す
    const all = this.keys;
    this.keys = [m[i - 1], q];
    const f = super.frame(t);
    this.keys = all;
    return f;
  }
}
/** 棒の先の向き d と、手のひらの向き palm → 握る手（右手・左手）。 */
export const nigiru = (side, p, d, palm, pole = null) => {
  const y = unit(d), k = y[0] * palm[0] + y[1] * palm[1] + y[2] * palm[2], n = unit([palm[0] - y[0] * k, palm[1] - y[1] * k, palm[2] - y[2] * k]),
    c = side === 'R' ? [n[1] * y[2] - n[2] * y[1], n[2] * y[0] - n[0] * y[2], n[0] * y[1] - n[1] * y[0]] : [y[1] * n[2] - y[2] * n[1], y[2] * n[0] - y[0] * n[2], y[0] * n[1] - y[1] * n[0]];
  return { stage: true, p, f: c, n, hold: 'kobushi', ...(pole && { pole }) };
};
export { EASE, KARADA, TAU };
