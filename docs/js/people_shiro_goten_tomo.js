// 二の丸の腰掛で、主人の下がりを待つ中間 4 人と、「お下がり」を呼びに来る小使（昼）。three.js に頼らない。
//
// もとにした記録: 二の丸の間取図の字「腰掛」。だれが待ち、何をしていたかは演出。
// 筋: 年かさの A（きせる）と若い B は、1 本のきせるを回しのみし、主人たちの噂で笑う。C は居眠りをして B の肩へもたれ、ひじで小突かれる。D は気が短く、立って門のほうをうかがう。
//     「お下がり」の声がすると、呼ばれた組の供（people_shiro_goten_genkan.js）が、あわてて駈け出す。C は、自分の主人かと飛び起きて、違うと知って座り直す。
import { Mochi, Nin, SHAGAMU, furu, mirror, smooth, unit } from './people_shiro_goten_kata.js';
import { HIZA_K, KAKERU, KOSHI_X, ZA, tatsuKoshi, kakaru } from './people_shiro_goten_genkan.js';
import { KEN } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';

const PI = Math.PI,
  HIGASHI = PI / 2,
  P = (x, y) => [(x - 16) * KEN, (23.1 - y) * KEN],
  rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // 決まった乱数
const kanban = (iro, happi, o) => ({ cloth: iro, happi, hem: 0.34, suneiro: 0x2a3140, momo: null, sleeve: 0.13, sodeguchi: 0.1, bokuto: true, obi: 0x6a5a3a, hakimono: 'waraji', ...o });
export const TOMO = {
  a: kanban(0x2b2f3c, 0xd9cfae, { seed: 0, gray: 0.6, wide: 1.06, fat: 1.1, h: 0.97 }),
  b: kanban(0x1f3440, 0xe2dac6, { seed: 3, h: 1.0 }),
  c: kanban(0x33303c, 0xe0d6c0, { seed: 2, h: 0.98, wide: 0.98 }),
  d: kanban(0x24344a, 0xe8e2d2, { seed: 5, h: 0.92, wide: 0.95 }),
  koe: { seed: 4, cloth: 0x4a4436, hem: 0.4, suneiro: 0x2b3240, momo: 0x2b3240, sleeve: 0.1, sodeguchi: 0.12, obi: 0x39424e, h: 0.96, hakimono: 'zori' },
};
const SEKI = { a: 3, b: 4, c: 5, d: 8 },
  /** 腕を組んで、手を袖に入れる（C）。 */
  UDEGUMI = { p: [0.085, 1.02, 0.175], f: [0.95, 0.08, -0.2], n: [0.1, 0.2, -1], hold: 'hira', pole: [-0.85, -0.7, 0.1] },
  UDEGUMI_L = { p: [-0.085, 1.0, 0.195], f: [-0.95, 0.08, -0.2], n: [-0.1, 0.2, -1], hold: 'hira', pole: [0.85, -0.7, 0.1] };

export function tomomachi(C) {
  const { R } = C, T = R.meguri, mod = (x) => ((x % T) + T) % T, H0 = 240, jikan = (u) => H0 + mod(u - H0), Y = {},
    // 「お下がり」の声: 腰掛で待つ供のいる組だけ（people_shiro_goten_genkan.js の tomo と同じ時刻）
    yobu = R.kumi.filter((k) => k.tomo.includes('zori')).map((k) => jikan(k.deru - 78 + 0)).sort((a, b) => a - b);
  for (const k of 'abcd') {
    const i = SEKI[k], y = (Y[k] = new Nin({ x: KOSHI_X, z: P(0, ZA[i])[1], a: HIGASHI, shisei: KAKERU, h: TOMO[k].h, yuka: C.yuka, haku: true, R: HIZA_K, L: { ...HIZA_K, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] }, karada: { lean: 0.12, curl: 0.09 }, kao: [0, 0.06, 0] }));
    // 足は、腰掛の前の床に
    for (const s of ['R', 'L']) y.ashi[s][0].to = { x: KOSHI_X + 0.34 * y.h, z: y.z + (s === 'R' ? 1 : -1) * 0.13 * y.h, a: HIGASHI + (s === 'R' ? -1 : 1) * 0.25 };
    y.sori(H0 - 5, 0.1, 0.5);
    y.jikan = jikan;
  }
  const { a, b, c, d } = Y;
  c.keys.R[0].v = UDEGUMI;
  c.keys.L[0].v = UDEGUMI_L;
  c.keys.karada[0].v = { lean: 0.15, curl: 0.16, roll: 0, twist: 0 };
  c.keys.kao[0].v = [0.05, 0.42, 0.05];
  c.keys.me[0].v = 0.9;
  // ---------------------------------------------------------------- きせると煙草盆
  const bon = [KOSHI_X + 0.06, 0.533, (a.z + b.z) / 2],
    onBon = ([x, y, z]) => [bon[0] + z, bon[1] - 0.12 + y + C.yuka(bon[0], bon[2]), bon[2] - x]; // 盆の座標 → 舞台（盆の長い向きは北・前は東）
  const kiseru = new Mochi('kiseru', null, {}, a), kemuri = new Mochi('kemuri', null, { r: 0.36 }, a), hi = new Mochi('kemuri', null, { r: 0.2 }, a);
  C.things.push(new Mochi('tabakobon', { on: () => ({ p: onBon([0, 0, 0]), y: [0, 1, 0], z: [1, 0, 0] }) }, { seed: 1 }, a), kiseru, kemuri, hi);
  const puff = []; // 煙を吐く { t, y }
  kemuri.shape = (t) => { const q = puff.find((p) => t >= p.t && t < p.t + 2.6); return { t: t * 1.6, koi: q ? 0.75 * smooth((t - q.t) / 0.25) * smooth((q.t + 2.6 - t) / 1.8) : 0, hiro: 0.5 }; };
  kemuri.keys[0].at = { on: (t) => { const q = puff.find((p) => t >= p.t - 0.1 && t < p.t + 2.7); return q ? { p: kuchi(q.y, q.t + 0.2 + 0.0 * t, 0.1), y: [0, 1, 0], z: [0, 0, 1] } : null; } };
  const lit = []; // 火の付いている間 [t0, t1]
  hi.shape = (t) => { const q = lit.find(([x, y]) => t >= x && t < y); return { t, koi: q ? 0.5 * smooth((t - q[0]) / 1) * smooth((q[1] - t) / 1.5) : 0, hiro: 0.22 }; };
  hi.keys[0].at = { on: (t) => (lit.some(([x, y]) => t >= x && t < y) ? ((f) => f && { p: f.p.map((v, i) => v + 0.15 * f.z[i] + 0.024 * f.y[i]), y: [0, 1, 0], z: [0, 0, 1] })(kiseru.frame(t)) : null) };
  /** 口もと（舞台の座標）。mae は、唇から前へ。 */
  const kuchi = (y, t, mae = 0) => { const q = y.muneAt(t); return Nin.stage(q.where, q.chest.point([0, 1.41, 0.1 + mae])); };
  /** きせるの置き方: 手の所 p・雁首の向き z・火皿の向き y。どれも、人 y の胸の座標。 */
  const mochi = (y, p, z, up = [0, 1, 0]) => (t) => { const { chest: q, where: w } = y.muneAt(t); return { p: Nin.stage(w, q.point(p)), y: Nin.dirStage(w, q.dir(up)), z: Nin.dirStage(w, q.dir(z)) }; };
  const KUWAE = { p: [-0.036, 1.383, 0.232], z: unit([-0.25, -0.22, 0.93]) }, SAGE = { p: [-0.13, 1.13, 0.31], z: unit([0.25, 0.25, 0.9]) }, HIZA = { p: [-0.13, 0.93, 0.33], z: unit([0.45, 0.02, 0.9]) },
    TE = (q) => ({ p: q.p.map((v, i) => v - 0.012 * (i === 1)), f: [0.62, 0.28, 0.6], n: [0.25, 0.75, -0.6], hold: 'tsumami', pole: [-0.9, -0.65, 0] });
  /** 盆の火・灰吹へ、きせるを運ぶ手（舞台の座標）。side: 盆は、A の左・B の右。 */
  const hiE = (y, saki, z) => { const t = onBon(saki), dz = unit(z), g = [0, 1, 2].map((i) => t[i] - 0.148 * dz[i] + (i === 1 ? 0.026 : 0)); return { frame: () => ({ p: g, y: [0, -1, 0], z: dz }), te: { stage: true, p: g, f: [0.5, -0.5, dz[2] * 0.6], n: [-0.3, -0.8, 0.1], hold: 'tsumami' } }; };
  const motsu = (y, t, long, q) => {
    kiseru.put(t, { on: q.frame ?? mochi(y, q.p, q.z) }, long);
    y.hand('R', t, long, q.te ?? TE(q));
  };
  motsu(a, H0 - 30, 0.1, HIZA);
  // ---------------------------------------------------------------- 小さなしぐさ
  const miru = (y, t, to, long = 0.55) => y.look(t, long, typeof to === 'string' ? (s) => ({ to: kao(Y[to], s) }) : to),
    kao = (y, t) => { const q = y.muneAt(t); return ((p) => [p[0], p[2], p[1]])(Nin.stage(q.where, q.chest.point([0, 1.46, 0.03]))); },
    moto = (y, t, long = 0.7) => {
      y.trunk(t, long, y === c ? { lean: 0.15, curl: 0.16 } : { lean: 0.12, curl: 0.09 });
      y.look(t, long, y === c ? [0.05, 0.42, 0.05] : [0, 0.06, 0]);
      if (y === c) (y.hand('R', t, long, UDEGUMI), y.hand('L', t, long, UDEGUMI_L), y.lids(t + 0.3, 1.2, 0.9));
      else y.hand('L', t, long, { ...HIZA_K, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] });
      if (y === b || y === d) y.hand('R', t, long, HIZA_K);
      if (y === a) motsu(a, t, long, HIZA);
    },
    warau = (y, t, long, k = 0.8) => {
      y.laugh(t, t + long, k);
      y.trunk(t, 0.4, { lean: 0.02, curl: 0.05 });
      y.trunk(t + long, 0.6, { lean: 0.12, curl: 0.09 });
      return t + long;
    },
    unazuku = (y, t, base) => { y.look(t, 0.28, [base, 0.26, 0]); y.look(t + 0.28, 0.35, [base, 0.05, 0]); };
  const HIDARI_E = 0.95, MIGI_E = -0.95; // 左どなり・右どなりを見る顔の角

  // ================================================================ 回しのみ（27 秒）
  const tabako = (t) => {
    const fire = hiE(a, [0.054, 0.142, 0], [-0.35, -0.42, -0.72]);
    miru(a, t, [0.75, 0.5, 0]);
    a.trunk(t, 0.8, { lean: 0.3, curl: 0.1, twist: 0.32 });
    motsu(a, t + 0.1, 0.9, fire);
    a.trunk(t + 2.1, 0.8, { lean: 0.1, curl: 0.09 });
    let s = t + 2.1;
    const fukasu = (y, s1, n) => {
      // くわえて吸い、下ろして吐く
      for (let i = 0; i < n; i++) {
        motsu(y, s1, 0.75, KUWAE);
        y.look(s1, 0.6, [0, 0.1, 0]);
        y.lids(s1 + 0.8, 0.4, 0.45);
        motsu(y, s1 + 1.9, 0.7, SAGE);
        y.lids(s1 + 1.9, 0.4, 0);
        y.look(s1 + 2.0, 0.5, [0, -0.16, 0]);
        y.aku(s1 + 2.25, s1 + 3.7, 0.3);
        puff.push({ t: s1 + 2.35, y });
        s1 += 4.1;
      }
      return s1;
    };
    lit.push([t + 1.4, t + 23.5]);
    s = fukasu(a, s, 2);
    // 吸い口を手のひらでぬぐって、となりへ
    a.hand('L', s, 0.45, { p: [-0.03, 1.12, 0.26], f: [-0.7, 0.2, 0.55], n: [-0.4, -0.7, -0.5], hold: 'hira', pole: [0.9, -0.6, 0] });
    a.look(s, 0.4, [0.1, 0.4, 0]);
    s += 0.8;
    const WATASU = { p: [0.2, 1.08, 0.37], z: unit([0.55, 0.1, 0.75]) };
    a.trunk(s, 0.7, { lean: 0.14, curl: 0.09, twist: 0.3 });
    motsu(a, s, 0.7, WATASU);
    a.hand('L', s, 0.6, { ...HIZA_K, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] });
    a.look(s, 0.5, [HIDARI_E, 0.1, 0]);
    a.say(s + 0.4, s + 1.2, { big: 0.35 });
    b.look(s, 0.5, [MIGI_E, 0.12, 0]);
    // B が受け取る: A の手の先へ、右の手を
    const uke = (u) => { const f = kiseru.frame(u); return { stage: true, p: f.p.map((v, i) => v + 0.05 * f.z[i]), f: [0.35, 0.2, 0.9], n: [0.2, 0.8, -0.3], hold: 'tsumami' }; };
    b.trunk(s + 0.2, 0.7, { lean: 0.16, curl: 0.09, twist: -0.25 });
    b.hand('R', s + 0.25, 0.75, uke);
    s += 1.15;
    motsu(b, s, 0.75, SAGE);
    a.hand('R', s + 0.05, 0.7, HIZA_K);
    a.trunk(s, 0.7, { lean: 0.12, curl: 0.09 });
    b.trunk(s, 0.7, { lean: 0.1, curl: 0.09 });
    unazuku(b, s + 0.1, MIGI_E * 0.8);
    s = fukasu(b, s + 0.8, 1);
    // 2 服めは、深く吸いすぎて、むせる
    motsu(b, s, 0.7, KUWAE);
    b.look(s, 0.5, [0, -0.02, 0]);
    motsu(b, s + 2.0, 0.35, SAGE);
    puff.push({ t: s + 2.1, y: b });
    for (let i = 0; i < 3; i++) {
      const u = s + 2.15 + 0.5 * i;
      b.trunk(u, 0.12, { lean: 0.3, curl: 0.2 }, { ease: smooth });
      b.trunk(u + 0.14, 0.3, { lean: 0.17, curl: 0.12 });
      b.look(u, 0.12, [0.1, 0.5, 0]);
      b.look(u + 0.14, 0.3, [0.05, 0.25, 0]);
      b.aku(u, u + 0.3, 0.7);
    }
    miru(a, s + 2.3, 'b', 0.35);
    warau(a, s + 2.7, 1.9, 0.75);
    s += 4.2;
    // 灰を落として、返す
    const hai = hiE(b, [-0.057, 0.2, 0.0], [-0.3, -0.35, 0.75]);
    b.trunk(s, 0.7, { lean: 0.3, curl: 0.1, twist: -0.3 });
    b.look(s, 0.5, [-0.7, 0.5, 0]);
    motsu(b, s, 0.8, hai);
    for (const u of [s + 0.95, s + 1.3]) {
      const up = { frame: (q) => ((f) => ({ ...f, p: [f.p[0], f.p[1] + 0.05, f.p[2]] }))(hai.frame(q)), te: { ...hai.te, p: [hai.te.p[0], hai.te.p[1] + 0.05, hai.te.p[2]] } };
      motsu(b, u - 0.14, 0.13, up);
      motsu(b, u, 0.09, hai);
      (b.oto.kiseru ||= []).push(u + 0.09); // 音
    }
    s += 1.6;
    a.look(s - 0.3, 0.5, [HIDARI_E * 0.8, 0.3, 0]);
    a.trunk(s - 0.1, 0.7, { lean: 0.18, curl: 0.09, twist: 0.42 });
    b.trunk(s, 0.6, { lean: 0.14, curl: 0.09, twist: -0.3 });
    const KAESU = { p: [-0.29, 1.03, 0.31], z: unit([-0.35, 0.1, 0.9]) };
    motsu(b, s, 0.6, KAESU);
    a.hand('R', s + 0.1, 0.6, (u) => { const f = kiseru.frame(u); return { stage: true, p: f.p.map((v, i) => v - 0.05 * f.z[i]), f: [0.55, 0.1, -0.5], n: [0.1, 0.8, -0.5], hold: 'tsumami' }; });
    s += 0.75;
    motsu(a, s, 0.7, HIZA);
    moto(b, s + 0.05);
    a.trunk(s, 0.7, { lean: 0.12, curl: 0.09 });
    a.look(s + 0.2, 0.6, [0, 0.06, 0]);
    return s + 1.0;
  };
  // ================================================================ うわさ話（24 秒）
  const uwasa = (t) => {
    // A が、口もとに手を立てて、B へ顔を寄せる
    a.look(t, 0.5, [HIDARI_E, 0.08, 0]);
    b.look(t + 0.5, 0.5, [MIGI_E, 0.08, 0]);
    a.trunk(t + 0.2, 0.8, { lean: 0.22, curl: 0.09, twist: 0.3, roll: 0 });
    b.trunk(t + 0.5, 0.8, { lean: 0.2, curl: 0.09, twist: -0.22 });
    a.hand('L', t + 0.3, 0.6, { p: [0.05, 1.42, 0.2], f: [-0.1, 0.95, 0.25], n: [-0.9, 0.05, 0.3], hold: 'hira', pole: [0.9, -0.6, 0.1] });
    a.say(t + 0.9, t + 4.2, { big: 0.4 });
    b.brow(t + 2.6, 0.4, 0.8);
    unazuku(b, t + 1.8, MIGI_E);
    d.look(t + 2.5, 0.6, [MIGI_E, 0.05, 0]); // D が、遠くから聞き耳を立てる
    d.trunk(t + 3.0, 0.8, { lean: 0.34, curl: 0.1, twist: -0.2 });
    // 主人の歩きぶりをまねる: 胸を張り、あごを引き、ひげをなでる
    let s = t + 4.8;
    a.look(s, 0.5, [0, -0.1, 0]);
    a.trunk(s, 0.7, { lean: -0.06, curl: -0.02 });
    a.brow(s, 0.4, 0.8);
    a.hand('L', s, 0.6, (u) => ({ p: [0.035, 1.35 - 0.06 * smooth(((u - s) % 1.5) / 1.1), 0.175], f: [-0.75, 0.35, -0.25], n: [-0.2, 0.2, -1], hold: 'tsumami', pole: [0.95, -0.5, 0.1] }));
    a.say(s + 0.5, s + 3.4, { big: 0.6, rate: 3.4 });
    a.look(s + 1.4, 0.5, [0.35, -0.12, 0]);
    a.look(s + 2.4, 0.5, [-0.3, -0.12, 0]);
    s += 3.7;
    // B は膝を打って笑う。D は、ひと足おくれて笑う
    a.brow(s, 0.4, 0);
    b.brow(s, 0.3, 0);
    for (const u of [s + 0.25, s + 0.8, s + 1.35]) {
      b.hand('R', u - 0.24, 0.2, { p: [-0.2, 0.74, 0.27], f: [0.4, -0.25, 0.85], n: [0.25, -0.9, -0.3], hold: 'hira', free: true, pole: [-1, 0.1, -0.25] });
      b.hand('R', u, 0.12, { ...HIZA_K, hold: 'hira' });
    }
    warau(b, s, 3.0, 1);
    warau(a, s + 0.6, 2.2, 0.7);
    d.say(s + 0.4, s + 1.3, { big: 0.4 });
    b.look(s + 2.6, 0.5, [HIDARI_E, 0.05, 0]);
    a.look(s + 2.6, 0.5, [HIDARI_E * 0.9, 0.03, 0]);
    a.say(s + 3.0, s + 4.6, { big: 0.55 });
    warau(d, s + 4.8, 2.4, 0.9);
    d.hand('R', s + 4.9, 0.5, { p: [-0.06, 1.0, 0.18], f: [0.8, -0.1, 0.2], n: [0.1, 0, -1], hold: 'hira', pole: [-0.9, -0.6, 0] }); // 腹を押さえる
    // C が、うるさそうに身じろぎする
    c.look(s + 3.4, 0.6, [0.35, 0.3, 0.12]);
    c.trunk(s + 3.4, 0.9, { lean: 0.12, curl: 0.16, twist: 0.2 });
    s += 7.6;
    for (const y of [a, b, c, d]) moto(y, s);
    return s + 1.2;
  };
  // ================================================================ 居眠り（21 秒）
  const inemuri = (t) => {
    // 3 度、舟をこいで、だんだん深く
    let s = t;
    for (const [k, up] of [[0.5, 1.9], [0.62, 2.0], [0.7, 1.5]]) {
      c.look(s, 1.3, [0, k, 0.08]);
      c.trunk(s, 1.4, { lean: 0.15 + 0.22 * (k - 0.3), curl: 0.18 + 0.12 * k });
      c.look(s + 1.4, 0.25, [0, 0.25, 0]);
      c.trunk(s + 1.4, 0.3, { lean: 0.12, curl: 0.13 });
      s += up;
    }
    miru(b, t + 3.6, [HIDARI_E, 0.12, 0]);
    // B の肩へ、もたれる（C の右）
    c.look(s, 1.2, [-0.2, 0.42, -0.34]);
    c.trunk(s, 1.3, { lean: 0.16, curl: 0.15, roll: 0.24, side: -0.05 });
    b.trunk(s + 0.9, 0.35, { lean: 0.1, curl: 0.07, roll: 0.07 });
    b.brow(s + 0.9, 0.25, 0.8);
    miru(b, s + 1.6, [MIGI_E, 0.0, 0]);
    miru(a, s + 0.9, [HIDARI_E, 0.05, 0]);
    // A が、指を立てて「しっ」と笑う。B は、ひじで小突く
    a.hand('L', s + 1.7, 0.5, { p: [0.0, 1.41, 0.17], f: [-0.05, 1, 0.05], n: [-0.2, 0.0, -1], hold: 'yubi', pole: [0.95, -0.6, 0.1] });
    a.laugh(s + 2.2, s + 3.4, 0.25);
    miru(b, s + 2.9, [HIDARI_E, 0.18, 0]);
    const hiji = { p: [0.13, 1.02, 0.13], f: [-0.7, 0.35, 0.4], n: [0, -0.4, -1], pole: [1, 0.05, -0.1] };
    b.hand('L', s + 3.0, 0.4, hiji);
    for (const u of [s + 3.6, s + 4.05]) (b.trunk(u - 0.02, 0.12, { lean: 0.1, curl: 0.07, roll: -0.1, side: 0.035 }), b.trunk(u + 0.12, 0.22, { lean: 0.1, curl: 0.07, roll: 0.03 }));
    // C が、はっと起きて、口をぬぐい、頭を下げる
    s += 4.15;
    c.lids(s, 0.12, 0);
    c.brow(s, 0.12, 1);
    c.trunk(s, 0.24, { lean: -0.05, curl: 0.0, roll: -0.03 }, { ease: smooth });
    c.look(s, 0.22, [0.5, -0.1, 0]);
    c.look(s + 0.45, 0.25, [-0.8, 0, 0]);
    c.hand('R', s + 0.7, 0.4, { p: [-0.02, 1.405, 0.155], f: [0.8, 0.35, -0.1], n: [0.15, 0.1, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
    c.hand('R', s + 1.15, 0.3, { p: [-0.07, 1.39, 0.15], f: [0.8, 0.35, 0.1], n: [0.15, 0.1, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
    c.hand('L', s + 0.2, 0.5, { ...HIZA_K, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] });
    c.brow(s + 1.3, 0.4, 0);
    c.hand('R', s + 1.6, 0.4, { p: [-0.09, 1.52, 0.02], f: [0.4, 0.5, -0.7], n: [0.6, -0.6, 0.2], hold: 'hira', pole: [-0.9, 0.1, 0.1] }); // 頭をかく
    for (const u of [s + 1.9, s + 2.7]) (c.trunk(u, 0.3, { lean: 0.32, curl: 0.1, twist: -0.25 }), c.trunk(u + 0.34, 0.36, { lean: 0.12, curl: 0.07, twist: -0.2 }));
    b.hand('L', s + 0.4, 0.6, { ...HIZA_K, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] });
    b.brow(s + 0.4, 0.3, 0);
    warau(a, s + 0.7, 2.8, 0.85);
    warau(b, s + 1.0, 2.4, 0.9);
    d.look(s + 0.6, 0.5, [MIGI_E, 0.05, 0]);
    warau(d, s + 1.2, 1.8, 0.6);
    s += 4.4;
    for (const y of [a, b, c, d]) moto(y, s + (y === c ? 0.8 : 0));
    return s + 1.6;
  };
  // ================================================================ 門をうかがう（26 秒）
  const mon = (t) => {
    d.look(t, 0.5, [-0.4, -0.02, 0]);
    d.say(t + 0.2, t + 1.1, { big: 0.4 });
    let s = tatsuKoshi(d, t + 0.9);
    a.look(s, 0.6, (u) => ({ to: kao(d, u), max: 1.2 }));
    b.look(s + 0.2, 0.6, (u) => ({ to: kao(d, u), max: 1.2 }));
    const za = [d.x, d.z], [bx, bz] = P(1.35, 36.1), [mx, mz] = P(3.3, 31.7);
    s = aruku(d, s, [[bx, bz], P(2.4, 34.6), [mx, mz]], { v: 1.15, r: 0.4, end: -0.55 });
    // 小手をかざして、つま先立ちで、道のほうを見る
    d.hand('R', s, 0.5, { p: [-0.07, 1.545, 0.17], f: [0.85, 0.1, 0.25], n: [0.15, -0.95, 0.25], hold: 'hira', pole: [-0.95, -0.2, 0.2] });
    d.look(s, 0.5, [0.25, -0.05, 0]);
    d.look(s + 1.6, 0.7, [-0.35, -0.05, 0]);
    d.trunk(s + 0.4, 0.8, { lean: 0.12, curl: 0.0 });
    s += 3.4;
    d.te('R', s, 0.5, 'waki');
    d.look(s, 0.4, [0, 0.3, 0]);
    d.trunk(s, 0.6, { lean: 0.12, curl: 0.12 }); // 肩を落とす
    s = aruku(d, s + 0.8, [P(2.4, 34.6), [bx, bz], za], { v: 0.95, r: 0.4 }); // za は、立ち上がった所（座のすぐ前）
    s = d.turn(s, HIGASHI, 1.0);
    // 「まだか」と問われて、首を振る
    a.say(s - 3.4, s - 2.6, { big: 0.45 });
    d.look(s - 2.4, 0.25, [0.35, 0.05, 0]);
    d.look(s - 2.1, 0.25, [-0.35, 0.05, 0]);
    d.look(s - 1.8, 0.25, [0.3, 0.05, 0]);
    d.look(s - 1.5, 0.3, [0, 0.06, 0]);
    s = kakaru(d, s);
    a.trunk(s - 0.6, 0.6, { lean: 0.06, curl: 0.13 });
    b.look(s - 0.4, 0.5, [MIGI_E, 0.05, 0]);
    for (const y of [a, b, d]) moto(y, s + 0.8);
    return s + 1.8;
  };
  // ================================================================ 「お下がり」の声（14 秒）
  const koe = (t) => {
    const at = P(5.6, 33.6), to = { to: [at[0], at[1], 1.45] };
    [[a, 0.45], [b, 0.35], [d, 0.25]].forEach(([y, w]) => (y.look(t + w, 0.3, to), y.trunk(t + w, 0.4, { lean: 0.04, curl: 0.05 })));
    // C が飛び起きて、立って、襟を直しながら 2 足出る → 違うと知って、座り直す
    c.lids(t + 0.55, 0.1, 0);
    c.brow(t + 0.55, 0.12, 1);
    c.look(t + 0.55, 0.2, to);
    c.trunk(t + 0.5, 0.25, { lean: -0.06, curl: 0 });
    let s = tatsuKoshi(c, t + 0.95, { long: 0.55, hands: null });
    c.hand('RL', t + 1.0, 0.45, { p: [-0.05, 1.18, 0.19], f: [0.6, 0.6, -0.2], n: [0.3, -0.2, -1], hold: 'tsumami', pole: [-0.9, -0.5, 0] });
    const za = [c.x, c.z];
    s = c.walk(s, [[za[0] + 0.72, za[1]]], { v: 0.95, step: 0.36, toe: 0.2, lift: 0.015 });
    c.look(s, 0.3, to);
    b.look(t + 2.6, 0.4, (u) => ({ to: kao(c, u), max: 1.25 }));
    b.say(t + 3.4, t + 4.6, { big: 0.5 });
    b.hand('R', t + 3.2, 0.4, (u) => ({ p: [-0.16, 1.18, 0.36 + 0.03 * Math.sin((u - t) * 9)], f: [0.1, 0.75, 0.65], n: [0.3, -0.6, 0.75], hold: 'hira', pole: [-0.9, -0.6, 0] })); // 「違う、違う」
    c.look(t + 4.5, 0.35, [-0.9, 0.05, 0]);
    c.brow(t + 5.2, 0.4, 0);
    c.te('RL', t + 5.0, 0.5, 'waki');
    c.trunk(t + 5.0, 0.6, { lean: 0.12, curl: 0.13 });
    warau(b, t + 5.2, 2.2, 0.8);
    warau(a, t + 5.4, 2.0, 0.7);
    s = c.walk(t + 5.6, [[za[0], za[1]]], { v: 0.6, step: 0.36, face: HIGASHI, toe: 0.05, lift: 0.015 });
    s = kakaru(c, s + 0.1);
    d.look(t + 6.5, 0.7, [-0.7, 0.03, 0]); // 帰って行く組を、うらやましそうに見送る
    d.trunk(t + 8, 1.0, { lean: 0.2, curl: 0.14 });
    s = Math.max(s, t + 10.5);
    for (const y of [a, b, c, d]) moto(y, s + 0.3);
    return s + 1.6;
  };
  const LONG = { tabako: 30, uwasa: 21, inemuri: 21, mon: 27 }, JUN = [['uwasa', uwasa], ['tabako', tabako], ['inemuri', inemuri], ['mon', mon]];
  let t = H0 + 2, n = 0;
  const end = H0 + T;
  C.tomoban = [];
  for (const stop of [...yobu, end]) {
    for (;;) {
      const [name, f] = JUN[n % 4], aki = 3 + 3 * (((n * 7) % 5) / 5);
      if (t + LONG[name] + 2 > stop - 1) break;
      C.tomoban.push([name, t]);
      t = f(t) + aki;
      n++;
    }
    if (stop < end) {
      C.tomoban.push(['koe', stop]);
      t = koe(stop) + 3;
    }
  }
  // ================================================================ 呼びに来る小使: ふだんは、台所の土間の隅（口の脇）に、しゃがんで控えている
  const uchi = P(12.15, 36.95), tatsu = P(5.6, 33.6), KUCHI = [P(12.4, 36.0), P(11.2, 35.8)], MUKU = 0.6, MATSU = { karada: { lean: 0.26, curl: 0.15 }, te: { p: [-0.13, 0.46, 0.3], f: [0.5, -0.2, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, 0, -0.3] } },
    k = (Y.koe = new Nin({ x: uchi[0], z: uchi[1], a: MUKU, shisei: SHAGAMU, h: TOMO.koe.h, yuka: C.yuka, haku: true, karada: MATSU.karada, kao: [0, 0.1, 0], R: MATSU.te, L: mirror(MATSU.te) }));
  k.jikan = jikan;
  let naka = H0;
  const hikaeru = (t0, t1) => {
    // 待つ間: 竈のほうを見る・口の外をのぞく・首を回す
    for (let u = t0 + 3, i = Math.round(t0); u < t1 - 6; u += 9 + 5 * rnd(i), i++) {
      const c = i % 3;
      if (c === 0) (k.look(u, 0.7, [0.75, 0.05, 0]), k.look(u + 4, 0.8, [0, 0.16, 0]));
      else if (c === 1) (k.look(u, 0.6, [-0.95, -0.02, 0]), k.trunk(u, 0.8, { lean: 0.16, curl: 0.08, twist: -0.25 }), k.look(u + 3.4, 0.7, [0, 0.1, 0]), k.trunk(u + 3.4, 0.8, { ...MATSU.karada, twist: 0 }));
      else (k.look(u, 0.9, [0.2, 0.3, 0.25]), k.look(u + 1.2, 1.0, [-0.2, 0.3, -0.25]), k.look(u + 2.6, 0.7, [0, 0.1, 0]));
    }
  };
  for (const y0 of yobu) {
    // 台所の口から小走りに出て、腰掛へ向かって呼ばわる
    const D = [uchi, ...KUCHI, tatsu].reduce((l, p, i, q) => (i ? l + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0), s0 = y0 - D / 1.5 - 1.3;
    hikaeru(naka, s0 - 1);
    k.pose(s0 - 0.9, 0.8, 'sugu');
    k.trunk(s0 - 0.9, 0.7, { lean: 0.08, curl: 0.05 });
    k.te('RL', s0 - 0.95, 0.5, 'waki');
    k.look(s0 - 1.0, 0.4, [-0.9, 0, 0]);
    let s = aruku(k, s0, [...KUCHI, tatsu], { v: 1.5, lean: 0.12, r: 0.6, end: toKoshi(tatsu) });
    k.hand('R', s - 0.2, 0.45, { p: [-0.075, 1.425, 0.175], f: [0.25, 0.75, 0.55], n: [0.95, 0.1, -0.2], hold: 'hira', pole: [-0.95, -0.4, 0.1] });
    k.hand('L', s - 0.2, 0.45, { p: [0.075, 1.425, 0.175], f: [-0.25, 0.75, 0.55], n: [-0.95, 0.1, -0.2], hold: 'hira', pole: [0.95, -0.4, 0.1] });
    k.trunk(y0 - 0.2, 0.4, { lean: -0.06, curl: 0 });
    k.look(y0 - 0.3, 0.4, [0, -0.08, 0]);
    k.say(y0, y0 + 2.0, { big: 0.95, rate: 2.6 });
    k.te('RL', y0 + 2.4, 0.6, 'waki');
    k.trunk(y0 + 2.4, 0.6, { lean: 0.07, curl: 0.05 });
    k.look(y0 + 3.2, 0.3, [0, 0.25, 0]);
    k.look(y0 + 3.5, 0.4, [0, 0.04, 0]);
    s = aruku(k, y0 + 4.2, [...[...KUCHI].reverse(), uchi], { v: 1.15, r: 0.6 });
    s = k.turn(s + 0.2, MUKU, 0.8);
    k.pose(s, 0.8, SHAGAMU);
    k.trunk(s, 0.8, MATSU.karada);
    k.te('RL', s + 0.4, 0.6, MATSU.te);
    k.look(s, 0.6, [0, 0.1, 0]);
    naka = s + 1;
  }
  hikaeru(naka, end);
  for (const y of Object.values(Y)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of [kiseru]) m.keys.sort((p, q) => p.t - q.t);
  return Y;
}
const toKoshi = ([x, z]) => Math.atan2(KOSHI_X - x, P(0, 34.3)[1] - z);
/** 腕を振って歩く。 */
function aruku(y, t, pts, { lean = 0.07, ...o } = {}) {
  y.trunk(t, 0.45, y.todoku({ lean, curl: 0.05 }));
  y.look(t, 0.5, [0, 0.05, 0]);
  for (const s of 'RL') y.hand(s, t, 0.45, FURU(s));
  const s = toru(y, t, pts, o);
  y.trunk(s - 0.3, 0.5, { lean: 0.07, curl: 0.05 });
  y.te('RL', s - 0.3, 0.5, 'waki');
  return s;
}
const FURU = (s) => furu(s, 0.85);
