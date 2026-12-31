// 書く人の手: 机の上の紙に、筆で縦の行を書き進め、硯で筆を整える。three.js に頼らない。
//
// 机の座標: まん中が原点・+z が、書く人から見て向こう・+x が、書く人の左。行は右（−x）から左へ、上（+z）から下へ書く。
import { Mochi, clamp, smooth, unit } from './people_shiro_goten_kata.js';

const lerp = (a, b, k) => a + (b - a) * k,
  hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 1 行の秒・行の間・墨を付け直す行の数。 */
export const GYO = 3.1;
/**
 * 書く場を作る。y は書く人、o = { at: 机のまん中 [左, 前], a: 書く人の向き, top: 紙の面の高さ, kami: { w, l, gyo }, suzuri: 硯の所（机の座標）, long: 1 枚の秒 }。
 * 返り値: { things, kaku(t0, t1): その間、書く, yasumu(t): 筆を置いて手を膝へ, kiru(t): 筆を持ったまま止める }。
 */
export function kakimono(y, { at, a, top, kami = { w: 0.4, l: 0.28, gyo: 9 }, suzuri = [-0.33, 0.0], kamiAt = [0.0, -0.01], ireru = 3, moji = 0, seed = 0, jimu = 'hiza' }) {
  const c = Math.cos(a), s = Math.sin(a), de = ([x, h, z]) => [at[0] + x * c + z * s, top + h, at[1] - x * s + z * c], muki = ([x, h, z]) => [x * c + z * s, h, z * c - x * s],
    fude = new Mochi('fude', null, {}, y), sheet = new Mochi('kami', { on: () => ({ p: de([kamiAt[0], 0, kamiAt[1]]), y: [0, 1, 0], z: muki([0, 0, 1]) }) }, { ...kami, seed }, y),
    spans = [], // 書いている間 [t0, t1, 始めの字の進み]
    N = kami.gyo, OKI = de([suzuri[0] + 0.02, 0.05, suzuri[1] + 0.02]);
  let made = moji;
  /** 時刻 t に、書き進んだ行の数（小数）と、筆の先の所。 */
  const sugata = (t) => {
    const q = spans.find(([p, r]) => t >= p && t < r) ?? spans.filter(([p]) => p <= t).at(-1);
    if (!q) return { n: moji, p: de([kamiAt[0] - kami.w / 2, 0.03, kamiAt[1] + 0.4 * kami.l]) };
    // 1 巡り = 行 ireru つ（GYO 秒ずつ）+ 墨を付ける 2.2 秒
    const L = ireru * GYO + 2.2, u = Math.max(0, Math.min(t, q[1]) - q[0]), k = Math.floor(u / L), f = u - k * L, i = Math.min(ireru - 1, Math.floor(f / GYO)), v = clamp((f - i * GYO) / GYO), line = q[2] + k * ireru + i, n = ((line % N) + N) % N,
      long = 0.62 + 0.24 * hash(n), pt = (m, w) => { const x = -kami.w / 2 + ((m + 0.6) * kami.w) / (N + 0.2); return [kamiAt[0] + x, 0, kamiAt[1] + kami.l * (0.42 - long * w)]; };
    if (f >= ireru * GYO) {
      // 硯へ
      const w = (f - ireru * GYO) / 2.2, go = smooth(w / 0.32) * (1 - smooth((w - 0.7) / 0.3)), p0 = pt((n) % N, 1), p1 = pt((n + 1) % N, 0), from = w < 0.5 ? p0 : p1, ink = [suzuri[0] + 0.012, 0.045, suzuri[1] - 0.02 + 0.018 * Math.sin(w * 26)];
      const p = [0, 1, 2].map((j) => lerp(from[j], ink[j], go));
      p[1] += 0.05 * Math.sin(Math.PI * clamp(w / 0.34)) + 0.05 * Math.sin(Math.PI * clamp((w - 0.68) / 0.32)) + 0.012 * go;
      return { n: line + 1, p: de(p) };
    }
    const K = n === N - 1 ? 0.62 : 0.86, w = clamp(v / K), p = pt(n, w), beat = w * 9, e = v > K ? smooth((v - K) / (1 - K)) : 0, next = pt((n + 1) % N, 0);
    p[0] += 0.004 * Math.sin(beat * 6.28 * 0.9 + n);
    p[1] = 0.004 + 0.007 * Math.max(0, Math.sin(beat * 6.28)) + (n === N - 1 ? 0.07 : 0.035) * Math.sin(Math.PI * e);
    if (e) (p[0] = lerp(p[0], next[0], e)), (p[2] = lerp(p[2], next[2], e));
    return { n: line + w, p: de(p) };
  };
  sheet.shape = (t) => { const n = sugata(t).n; return (((n % N) + N) % N) / N; };
  const D = unit(muki([-0.1, 1, -0.16])), // 筆の軸（上へ・書く人の側へ少し傾く）
    fudeNo = (t) => { const { p } = sugata(t); return { p: p.map((v, i) => v + 0.1 * D[i]), y: D, z: muki([0, 0, 1]) }; },
    migi = (t) => { const f = fudeNo(t); return { stage: true, p: [0, 1, 2].map((i) => f.p[i] + 0.035 * D[i] + muki([-0.02, 0, -0.02])[i]), f: muki([0.55, -0.5, 0.62]), n: muki([0.8, 0.1, -0.55]), hold: 'tsumami', pole: muki([-0.85, -0.2, -0.45]) }; },
    hidari = { stage: true, p: de([kamiAt[0] + kami.w * 0.42, 0.018, kamiAt[1] - kami.l * 0.36]), f: muki([-0.35, -0.12, 0.9]), n: [0, -1, 0], hold: 'hira', pole: muki([0.9, 0.1, -0.4]) };
  return {
    things: [fude, sheet], sheet, fude, de, muki, sugata,
    saki: (t) => { const { p } = sugata(t); return { to: [p[0], p[2], p[1]] }; },
    kaku(t0, t1, { hajime = 0.6 } = {}) {
      spans.push([t0 + hajime, t1, made]);
      made += Math.ceil((t1 - t0 - hajime) / ((ireru * GYO + 2.2) / ireru));
      fude.put(t0 + hajime * 0.6, { on: fudeNo }, hajime * 0.4);
      y.hand('R', t0, hajime, migi);
      y.hand('L', t0, hajime, hidari);
      y.look(t0, 0.6, (t) => { const { p } = sugata(t); return { to: [p[0], p[2], p[1]] }; });
      return t1;
    },
    /** 筆を硯の縁に置いて、手を戻す。 */
    yasumu(t, hands = jimu) {
      fude.put(t + 0.05, { on: () => ({ p: OKI, y: muki([0.05, 0.12, 1]), z: [0, 1, 0] }) }, 0.5);
      y.hand('R', t, 0.55, { stage: true, p: OKI.map((v, i) => v + (i === 1 ? 0.03 : 0)), f: muki([0.4, -0.6, 0.6]), n: muki([0.5, -0.4, -0.7]), hold: 'tsumami' });
      if (hands) y.te('RL', t + 0.6, 0.7, hands);
      return t + 1.3;
    },
    /** 置いた筆を取る。 */
    toru(t) {
      y.hand('R', t, 0.6, { stage: true, p: OKI.map((v, i) => v + (i === 1 ? 0.03 : 0)), f: muki([0.4, -0.6, 0.6]), n: muki([0.5, -0.4, -0.7]), hold: 'tsumami' });
      return t + 0.6;
    },
  };

}
