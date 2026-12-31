// 夏の夕立の間の、御殿と登城の人。歩き続ける人（登城の列・引き馬・見廻りの組頭）は笠をかぶり、庭や井戸端で働く人は、いったん軒へ入って、上がると、もとの所へ戻る。three.js に頼らない。
//
// 雨宿りの帳面は、その人が「いま居る所・いまの姿」から作る（場のどこで降り出しても、跳ばない）。手に持っていた物は、立っている人は持ったまま走り、しゃがんでいる人は、その場に置く。
// 場の側（BA の 1 つ）は、ame に { tomeru, yado, kasa } を書く:
//   tomeru  真なら、雨の間、場の時計を止める（外の人が、そろって手を止める場）。無ければ、座敷の人などは、台本のまま続ける
//   yado(C, g) → { 名: { to: [左, 前], a: 立つ向き, via: 途中の点の並び, how: 'shagamu' なら、しゃがんで待つ, okure・modoru: 離れるとき・戻るときの遅れ（秒） } }   名の無い人は、止まった場なら、その場で空をながめて待つ
//   kasa(C, g, name) → 笠をかぶる人なら、(所) → 0〜1（屋根の下では 0）。雪の日は、降っている間じゅうかぶる
import { Nin, SHAGAMU, clamp, smooth, unit } from './people_shiro_goten_kata.js';
import { mood } from './people_still.js';
import { mazeru } from './people_yukari_rigen_ame.js';
import { STORM } from './storm.js';

/** 巡りの始まりからの秒: 暗くなって、軒へ走り出す・上がって、戻り始める。場を止める長さ。 */
export const NIGERU = STORM.rain[0] - 3,
  MODORU = STORM.rain[3] + 1.5,
  NAGASA = 92;
const MAZE = 0.9, // 姿をつなぐ秒
  mod = (x, n) => ((x % n) + n) % n,
  dirOf = (w, d) => Nin.dirStage(w, d);
/** いまの夕立 { s: 巡りの始まりからの秒, round, T0 }。夏でなければ null。 */
export const ima = (t) => {
  const n = mood.storm;
  return n?.marks ? { s: t - n.T0, round: n.marks.round, T0: n.T0 } : null;
};
/** 場の時計: 止める場では、雨の間の NAGASA 秒を、ぬいて数える。 */
export function tokei(S, t) {
  const a = S.ame?.tomeru ? ima(t) : null;
  return a ? t - NAGASA * a.round - clamp(a.s - NIGERU, 0, NAGASA) : t;
}
/** 笠のかぶり具合（0 = 無し、1 = かぶっている）。seed は人ごとのずれ。 */
export function kasaOf(t, seed = 0) {
  const a = ima(t);
  if (!a || a.s < NIGERU) return 0;
  const h = mod(seed * 0.618, 1);
  return smooth((a.s - NIGERU - 1.2 - 2.6 * h) / 0.9) * (1 - smooth((a.s - MODORU - 3 - 5 * h) / 0.9));
}
/** 笠へ手をやる: k が動いている間だけ、右の手（だめなら左）が、縁へ上がる。 */
export function kaburu(q, k, side = 'R') {
  if (!(k > 0)) return q;
  q = { ...q, kasa: k };
  const w = 4 * k * (1 - k);
  if (w < 0.02) return q;
  const s = side === 'R' ? -1 : 1, f = q.face ?? [0, 0, 0], to = { p: [s * 0.2 + 0.1 * Math.sin(f[0]), 1.56 + q.hip[1] - 0.79, 0.1 + 0.05 * Math.cos(f[0])], f: unit([-s * 0.25, 0.85, 0.2]), n: unit([-s, 0.1, 0]) }, h = q[side], e = Math.min(1, 1.35 * w);
  q[side] = { ...h, p: h.p.map((v, i) => v + (to.p[i] - v) * e), f: unit(h.f.map((v, i) => v + (to.f[i] - v) * e)), n: unit(h.n.map((v, i) => v + (to.n[i] - v) * e)), hold: e > 0.5 ? 'tsumami' : h.hold };
  return q;
}

/** 人 y の雨宿りの帳面。u0 は離れるときの、u1 は戻るときの、台本の時刻。 */
function chomen(y, u0, u1, D, n) {
  const w = y.whereAt(u0), e = y.whereAt(u1), hari = y.at(u0), z = new Nin({ x: w.x, z: w.z, a: w.a, shisei: 'sugu', h: y.h, yuka: D.yuka ?? y.yuka, karada: { lean: 0.05, curl: 0.05 }, kao: [0, 0.05, 0] }), k = n % 2 ? 1 : -1;
  for (const s of ['R', 'L']) z.haki[s] = [{ t: -1e9, v: y.soko(s, u0) }];
  const motsu = { R: false, L: false }; // 物を持ったまま走る手
  let t = 0.5 + (D.okure ?? 0.3 * (n % 4));
  // 空を見上げ、手のひらに雨粒を受ける
  z.look(t, 0.4, [0.3 * k, -0.42, 0]);
  z.hand('L', t + 0.1, 0.45, { p: [0.2, 1.16, 0.36], f: [0, 0.12, 1], n: [0, 1, 0], hold: 'hira', pole: [0.9, -0.7, 0] });
  t += 1.4;
  z.te('L', t, 0.4, 'waki');
  z.look(t, 0.4, [0, 0.08, 0]);
  const pts = [...(D.via ?? []), D.to], far = [[w.x, w.z], ...pts].reduce((s, p, i, l) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
  if (far > 0.35) t = z.yuku(t, pts, { how: far > 3 ? 'isogu' : 'michi', v: far > 3 ? Math.max(1.8, far / 13) : 1.0, end: D.a, round: 0.5 });
  else t = z.turn(t, D.a, 0.6);
  // 軒の下: 頭と肩をぬぐい、空をながめ、となりと話す
  z.trunk(t, 0.5, { lean: 0.05, curl: 0.05 });
  z.te('RL', t, 0.4, 'waki');
  if (D.how === 'shagamu') (z.pose(t + 0.3, 0.8, SHAGAMU), z.trunk(t + 0.3, 0.8, { lean: 0.24, curl: 0.14 }), z.te('RL', t + 0.4, 0.7, { p: [-0.13, 0.46, 0.3], f: [0.5, -0.2, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, 0, -0.3] }));
  const SEN = MODORU - NIGERU + (D.modoru ?? 0.5 * (n % 4)), nugu = (u) => {
    // 手で、額から月代へぬぐい、肩の雨を払う
    if (D.how === 'shagamu') return z.look(u, 0.6, [0.3 * k, -0.1, 0]);
    z.hand('R', u, 0.5, { p: [-0.07, 1.56, 0.15], f: [0.75, 0.6, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.95, -0.3, 0.1] });
    z.hand('R', u + 0.6, 0.45, { p: [-0.06, 1.64, 0.02], f: [0.7, 0.3, -0.5], n: [0.2, -0.9, -0.2], hold: 'hira', pole: [-0.95, 0.1, 0.1] });
    for (const i of [0, 1]) (z.hand('R', u + 1.4 + 0.5 * i, 0.22, { p: [0.12, 1.33, 0.14], f: [0.85, 0.4, 0.2], n: [0, -0.4, -0.9], hold: 'hira', pole: [-0.9, -0.6, 0] }), z.hand('R', u + 1.62 + 0.5 * i, 0.22, { p: [0.0, 1.24, 0.3], f: [0.6, 0.2, 0.7], n: [0.2, -0.8, -0.4], hold: 'hira', pole: [-0.9, -0.6, 0] }));
    z.te('R', u + 2.6, 0.5, 'waki');
  };
  nugu(t + 0.7);
  z.look(t + 3.6, 0.8, [0.2 * k, -0.32, 0]);
  for (let u = t + 7 + 1.7 * (n % 3), i = 0; u < SEN - 6; u += 8.6, i++) {
    const v = (i + n) % 4;
    if (v === 0) (z.look(u, 0.6, [0.75 * k, 0.03, 0]), z.say(u + 0.6, u + 2.6, { big: 0.4 }), z.look(u + 4.4, 0.7, [0.1 * k, -0.2, 0]));
    else if (v === 1) (z.look(u, 0.8, [-0.4 * k, -0.34, 0]), z.trunk(u, 0.9, { lean: D.how === 'shagamu' ? 0.2 : -0.02, curl: 0.02 }), z.look(u + 4.8, 0.8, [0, 0.12, 0]), z.trunk(u + 4.8, 0.9, { lean: D.how === 'shagamu' ? 0.24 : 0.05, curl: 0.05 }));
    else if (v === 2 && D.how !== 'shagamu') (z.hand('L', u, 0.7, { p: [0.02, 1.13, 0.22], f: [-0.9, 0.05, 0.15], n: [0, 0.2, -1], hold: 'hira', pole: [0.9, -0.6, 0] }), z.hand('R', u + 0.1, 0.7, { p: [-0.02, 1.18, 0.25], f: [0.9, 0.05, 0.15], n: [0, 0.2, -1], hold: 'hira', pole: [-0.9, -0.6, 0] }), z.look(u + 1.4, 0.8, [0.3 * k, -0.16, 0]), z.te('RL', u + 6.4, 0.7, 'waki')); // 腕を組む
    else (z.look(u, 0.6, [0.7 * k, 0.05, 0]), z.laugh(u + 1.2, u + 2.8, 0.4), z.look(u + 4.6, 0.7, [-0.15 * k, -0.1, 0]));
  }
  // 上がった: 軒から手を出して確かめ、戻る
  t = SEN;
  if (D.how === 'shagamu') z.pose(t - 1.2, 0.9, 'sugu'), z.trunk(t - 1.2, 0.9, { lean: 0.05, curl: 0.05 }), z.te('RL', t - 1.3, 0.6, 'waki');
  z.look(t, 0.5, [0.15 * k, -0.4, 0]);
  z.hand('L', t, 0.5, { p: [0.18, 1.14, 0.46], f: [0, 0.12, 1], n: [0, 1, 0], hold: 'hira', pole: [0.9, -0.7, 0] });
  z.te('L', t + 1.5, 0.5, 'waki');
  z.look(t + 1.5, 0.5, [0, 0.08, 0]);
  const back = [...(D.via ?? [])].reverse(), T = NAGASA - MAZE - 0.2 - (t + 1.6), long = [[z.x, z.z], ...back, [e.x, e.z]].reduce((s, p, i, l) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
  if (long > 0.35) z.yuku(t + 1.6, [...back, [e.x, e.z]], { how: long / (T - 1) > 1.5 ? 'isogu' : 'michi', v: Math.max(1.1, long / (T - 1)), end: e.a, round: 0.5 });
  else z.turn(t + 1.6, e.a, 0.8);
  for (const m of Object.values(z.keys)) m.sort((p, q) => p.t0 - q.t0);
  // 手に持っていた物の扱い
  const tatsu = hari.hip[1] > 0.62, te0 = (s) => Nin.stage(w, hari[s].p);
  return { z, w, e, hari, tatsu, motsu, te0, mono: new Map() };
}
/** 物 m を、離れるときに持っていたか: 'motsu' 持ったまま・'oku' その場に置く・null 据えた物。 */
function atsukai(N, m, u0) {
  if (N.mono.has(m)) return N.mono.get(m);
  const f = m.frame(u0);
  let r = null;
  if (f && !['tsurubeoke', 'kemuri', 'himo', 'chochin'].includes(m.kind)) {
    const p = m.frame(u0 + 0.7), q = m.frame(u0 - 0.7), ugoku = m.keys.length > 1 || [p, q].some((g) => !g || Math.hypot(...g.p.map((v, i) => v - f.p[i])) > 0.02), near = ['R', 'L'].filter((s) => Math.hypot(...N.te0(s).map((v, i) => v - f.p[i])) < 0.5);
    if (ugoku && near.length) {
      r = { f, how: N.tatsu ? 'motsu' : 'oku' };
      if (N.tatsu) for (const s of near) N.motsu[s] = true;
    }
  }
  N.mono.set(m, r ?? { f, how: null });
  return N.mono.get(m);
}

/**
 * 時刻 t の、人 name の雨宿り。無ければ null。返り値: { where, pose(), frame(m) }（人の形と道具の側が、台本の代わりに使う）。
 * u は、台本の時刻を返す関数（時刻 → 台本の時刻）。
 */
export function yadori(S, g, C, name, t, u) {
  const a = S.ame?.yado || S.ame?.tomeru ? ima(t) : null;
  if (!a || a.s < NIGERU || a.s > NIGERU + NAGASA) return null;
  const y = C.who[name], T = a.T0 + NIGERU, v = a.s - NIGERU, key = `${a.round}/${Math.round(a.T0 * 100)}`;
  C.yado ??= {};
  if (C.yado.key !== key) C.yado = { key, D: S.ame.yado?.(C, g, u(T)) ?? {}, men: new Map() };
  const D = C.yado.D[name], u0 = u(T), u1 = u(T + NAGASA);
  if (!D || y.hiddenAt(u0) || y.hiddenAt(u1)) {
    if (!S.ame.tomeru || y.hiddenAt(u0)) return null;
    // 屋根の下の人: 手を止めて、外をながめて待つ（息と、首の動き）
    const w = y.whereAt(u0), h = Object.keys(C.who).indexOf(name), k = smooth(v / 1.5) * smooth((NAGASA - v) / 1.5), yo = 0.32 * Math.sin(v * 0.31 + 2.1 * h) * smooth((v - 1) / 3);
    return { where: w, pose: () => { const q = y.at(u0); return { ...q, face: [q.face[0] + k * yo, q.face[1] - k * 0.1 * smooth(Math.sin(v * 0.23 + h) * 2), q.face[2] ?? 0], lean: q.lean + 0.012 * k * Math.sin(v * 1.5 + h) }; }, frame: (m) => m.frame(u0) };
  }
  const N = C.yado.men.get(name) ?? C.yado.men.set(name, chomen(y, u0, u1, D, Object.keys(C.who).indexOf(name))).get(name);
  for (const m of C.things) if (m.owner === y) atsukai(N, m, u0);
  const k0 = smooth(v / MAZE), k1 = smooth((v - NAGASA + MAZE) / MAZE), W = N.z.whereAt(v), now = k1 > 0 ? u(t) : u1, wy = k1 > 0 ? y.whereAt(now) : W, lerp = (p, q, k) => p + (q - p) * k, where = k1 > 0 ? { ...W, x: lerp(W.x, wy.x, k1), z: lerp(W.z, wy.z, k1), hop: lerp(W.hop ?? 0, wy.hop ?? 0, k1), a: W.a + Math.atan2(Math.sin(wy.a - W.a), Math.cos(wy.a - W.a)) * k1 } : W;
  return {
    where,
    pose: () => {
      let q = N.z.at(v);
      Object.assign(q, { nugu: N.hari.nugu, sori: N.hari.sori, hem: N.hari.hem });
      for (const s of ['R', 'L']) if (N.motsu[s]) q[s] = N.hari[s];
      if (k0 < 1) q = mazeru(N.hari, q, k0);
      if (k1 > 0) q = mazeru(q, y.at(now), k1);
      return { ...q, hidden: false };
    },
    frame: (m) => {
      const { f, how } = atsukai(N, m, u0);
      let r = f;
      if (f && how === 'motsu') {
        // 体と一緒に動く: 離れたときの体の座標での置き方のまま
        const loc = (d, p = false) => { const s = Math.sin(N.w.a), c = Math.cos(N.w.a), x = d[0] - (p ? N.w.x : 0), z = d[2] - (p ? N.w.z : 0); const h = p ? (N.w.h ?? 1) : 1; return [(x * c - z * s) / h, (d[1] - (p ? (N.w.hop ?? 0) : 0)) / h, (x * s + z * c) / h]; };
        r = { p: Nin.stage(W, loc(f.p, true)), y: dirOf(W, loc(f.y)), z: dirOf(W, loc(f.z)) };
      } else if (f && how === 'oku') {
        const low = N.w.hop + 0.05;
        r = { ...f, p: [f.p[0], f.p[1] + (Math.min(f.p[1], low) - f.p[1]) * smooth(v / 0.5), f.p[2]] };
      }
      if (k1 <= 0) return r;
      const q = m.frame(now);
      if (!q || !r) return k1 > 0.5 ? q : r;
      return { p: r.p.map((c, i) => lerp(c, q.p[i], k1)), y: unit(r.y.map((c, i) => lerp(c, q.y[i], k1) + (i === 1 ? 1e-4 : 0))), z: unit(r.z.map((c, i) => lerp(c, q.z[i], k1) + (i === 2 ? 1e-4 : 0))) };
    },
  };
}

