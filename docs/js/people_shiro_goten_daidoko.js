// 二の丸の台所（昼。働くのは男だけ）: 帳付けの侍・青物と川魚を納めに来た町人・飯炊き・囲炉裏の鍋・膳を運ぶ者・水くみ・薪割り。three.js に頼らない。
//
// もとにした記録: 二の丸の間取図の「土間」「板敷」と囲炉裏の印・井戸の印。千貫門の内は「婦女子の出入を厳禁」（『尾曳稲荷神社誌』13 頁）なので、台所方も男。だれが・何をしていたかは演出。
import { AGURA, HIDARI, Mochi, Nin, SHAGAMU, furu, kakeru, kaoOf, nigiru, smooth, toward, unit } from './people_shiro_goten_kata.js';
import { FL, ma, yukaOf } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';

export const O = [14, 35.5];
const P = ma(O),
  PI = Math.PI,
  HIGASHI = PI / 2,
  NISHI = -PI / 2,
  HOKU = PI,
  DOMA = 0.06,
  LEN = 96;
const SHIGOTO = { hem: 0.4, suneiro: 0x2b3240, momo: 0x2b3240, sleeve: 0.08, sodeguchi: 0.14, hakimono: 'waraji' };
export const LOOK = {
  cho: { seed: 1, gray: 0.35, cloth: 0x3e4440, haori: 0x2e3238, lower: 0x50544e, sho: true, tabi: 0x3a4a5e, wide: 1.03, uchi: true },
  yao: { seed: 5, cloth: 0x4a5a3c, ...SHIGOTO, kaburi: 'hokkamuri', hair: 'bald', obi: 0x6a5a40, h: 0.98 },
  uo: { seed: 2, gray: 0.2, cloth: 0x2f4456, happi: 0xe2dcc8, ...SHIGOTO, obi: 0x7a5a3a, wide: 1.04 },
  meshi: { seed: 0, gray: 0.5, cloth: 0x4a4038, ...SHIGOTO, obi: 0x39424e, h: 0.95, uchi: true },
  nabe: { seed: 3, cloth: 0x3a4652, ...SHIGOTO, sleeve: 0.12, obi: 0x6a5a40, wide: 1.06, fat: 1.12, uchi: true },
  zen: { seed: 4, cloth: 0x4c4436, lower: 0x4a4e48, hem: 0.62, suneiro: 0x3a4048, sleeve: 0.22, sodeguchi: 0.06, tabi: 0x3a4a5e, uchi: true, h: 0.98 },
  mizu: { seed: 5, cloth: 0x2c3a4c, happi: 0xd9cfae, ...SHIGOTO, obi: 0x5a4a38, h: 1.0 },
  maki: { seed: 2, cloth: 0x4c4a3a, ...SHIGOTO, sodeguchi: 0.2, obi: 0x2f3640, wide: 1.05, h: 0.99 },
};
export const ORDER = Object.keys(LOOK);

const memo = new WeakMap();
export function cast(g) {
  let C = memo.get(g.ido);
  if (!C) memo.set(g.ido, (C = make(g)));
  return C;
}
const furuTe = (y, t, long = 0.45) => { for (const s of 'RL') y.hand(s, t, long, furu(s, 0.85)); };

function make(g) {
  const base = yukaOf(O), yuka = (x, z) => base(x, z), who = {}, things = [], put = (kind, p, z, opt, y) => { const m = new Mochi(kind, { on: 'yuka', p, z }, opt, y); things.push(m); return m; };
  const mono = (kind, opt, y, at = null) => { const m = new Mochi(kind, at, opt, y); things.push(m); return m; };
  const miru = (y, t, to, long = 0.55) => y.look(t, long, (s) => ({ to: kaoOf(to, s), max: 1.15 })), st = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });
  // ================================================================ 上がり框に掛けた、帳付けの侍
  const KAMACHI = P(16.5, 0)[0], cho = (who.cho = new Nin({ x: KAMACHI + 0.2, z: 0.35, a: NISHI, shisei: kakeru(FL - DOMA, 0.32, 0.12), h: 1, yuka: (x, z) => (Math.abs(x - KAMACHI) < 0.5 && Math.abs(z - 0.35) < 0.5 ? DOMA : yuka(x, z)), haku: true, karada: { lean: 0.14, curl: 0.09 }, kao: [0, 0.45, 0] }));
  for (const [s, k] of [['R', -1], ['L', 1]]) cho.ashi[s][0].to = { x: KAMACHI - 0.12, z: 0.35 - k * 0.12 * -1 * -1, a: NISHI + k * 0.2 };
  const mune = (y, p, dY, dZ) => (t) => { const { chest: c, where: w } = y.muneAt(t); return { p: Nin.stage(w, c.point(p)), y: Nin.dirStage(w, c.dir(dY)), z: Nin.dirStage(w, c.dir(dZ)) }; };
  const HON = { p: [0.085, 0.985, 0.315], f: [-0.75, 0.12, 0.55], n: [0.35, 0.95, 0.1], hold: 'tsumami', pole: [0.9, -0.7, 0] }, FUDE_OKU = { p: [-0.17, 1.02, 0.28], f: [0.4, 0.2, 0.85], n: [0.7, 0.2, -0.6], hold: 'tsumami', pole: [-0.95, -0.5, 0.1] };
  mono('cho', { aki: true }, cho, { on: mune(cho, [-0.03, 1.02, 0.345], [0, 0.94, -0.34], [0.12, 0.34, 0.93]) });
  cho.keys.L[0].v = HON;
  cho.keys.R[0].v = FUDE_OKU;
  const kaku = (t0) => (u) => { const i = u - t0; return { p: [-0.075 - 0.012 * Math.sin(i * 0.9), 1.135 - 0.018 * (0.5 + 0.5 * Math.sin(i * 5.2)), 0.35 + 0.006 * Math.sin(i * 7.7)], f: [0.55, -0.55, 0.45], n: [0.75, 0.35, -0.5], hold: 'tsumami', pole: [-0.95, -0.5, 0.1] }; };
  mono('fude', {}, cho, { on: (u) => { const q = cho.core(u), p = Nin.stage(q.where, q.R.p), d = Nin.dirStage(q.where, [0.1, 0.97, -0.2]); return { p: p.map((v, i) => v + 0.02 * d[i]), y: d, z: Nin.dirStage(q.where, [0, 0.2, 1]) }; } });
  /** 帳面に付ける。 */
  const tsukeru = (t, long = 3.4) => {
    cho.hand('R', t, 0.5, kaku(t));
    cho.look(t, 0.5, [0.02, 0.52, 0]);
    cho.hand('R', t + long, 0.5, FUDE_OKU);
    return t + long + 0.4;
  };
  // ================================================================ 青物屋: かごの菜を見せて、台所のざるへ移す
  const yao = (who.yao = new Nin({ x: 3.05, z: 1.15, a: 1.15, shisei: HIDARI, h: LOOK.yao.h, yuka, haku: true, karada: { lean: 0.3, curl: 0.1 }, kao: [0, 0.4, 0], R: { p: [-0.13, 0.565, 0.27], f: [0.3, -0.4, 1], n: [0, -1, -0.25], hold: 'hira', free: true, pole: [-1, 0.1, -0.35] }, L: { p: [0.12, 0.4, 0.2], f: [0, -0.8, 0.5], n: [0, -0.5, -0.9], hold: 'hira', free: true, pole: [1, 0.1, -0.35] } }));
  const kago = [3.02, DOMA, 1.62], kago2 = [2.45, DOMA, 1.5], zaru = [3.5, DOMA, 1.2];
  put('nikago', kago, [0.4, 0, 1], { goods: 'na' }, yao);
  put('nikago', kago2, [1, 0, 0.3], { goods: 'imo' }, yao);
  put('zaru', zaru, [0, 0, 1], { goods: 'na' }, yao);
  put('tenbin', [2.75, DOMA + 0.02, 2.25], [1, 0, 0.12], {}, yao);
  /** 菜を 1 把、取って、見せて、ざるへ。 */
  const na = (t) => {
    const m = mono('daikon', { seed: 1 }, yao), A = [kago[0], DOMA + 0.3, kago[2]], B = [zaru[0], DOMA + 0.16, zaru[2]];
    yao.look(t, 0.5, { to: [A[0], A[2], A[1]] });
    yao.trunk(t, 0.6, { lean: 0.62, curl: 0.12, twist: -0.45 });
    yao.hand('R', t, 0.6, st(A, [-0.1, -0.85, 0.4], [0.5, 0, 0.6], 'tsumami'));
    m.put(t + 0.6, { on: (u) => { const q = yao.core(u), p = Nin.stage(q.where, q.R.p), d = Nin.dirStage(q.where, [0.75, 0.35, 0.5]); return { p, y: Nin.dirStage(q.where, [0, 1, -0.3]), z: d }; } });
    yao.trunk(t + 0.7, 0.7, { lean: 0.16, curl: 0.06 });
    yao.hand('R', t + 0.7, 0.8, { p: [-0.06, 1.16, 0.4], f: [0.5, 0.1, 0.8], n: [0.2, 0.9, -0.2], hold: 'kobushi', pole: [-0.9, -0.7, 0] });
    miru(yao, t + 0.8, cho);
    yao.say(t + 1.3, t + 3.2, { big: 0.6, rate: 6 });
    miru(cho, t + 0.9, yao);
    cho.look(t + 2.4, 0.3, [0.1, 0.36, 0]);
    cho.look(t + 2.7, 0.4, [0.1, 0.2, 0]);
    yao.look(t + 3.5, 0.5, { to: [B[0], B[2], B[1]] });
    yao.trunk(t + 3.5, 0.7, { lean: 0.7, curl: 0.14, twist: 0.4 });
    yao.hand('R', t + 3.5, 0.8, st(B, [0.7, -0.6, 0.3], [0, -0.3, 0.9], 'tsumami'));
    m.put(t + 4.3, { on: 'yuka', p: [B[0], DOMA + 0.12, B[2]], z: [0.5, 0, 0.8] }, 0.15);
    yao.trunk(t + 4.5, 0.7, { lean: 0.3, curl: 0.1 });
    yao.hand('R', t + 4.5, 0.6, { p: [-0.13, 0.565, 0.27], f: [0.3, -0.4, 1], n: [0, -1, -0.25], hold: 'hira', free: true, pole: [-1, 0.1, -0.35] });
    m.put(LEN - 1, null);
    return t + 5;
  };
  // ================================================================ 川魚屋: 盤台の鯉をつかんで見せる → 跳ねて、あわてる
  const uo = (who.uo = new Nin({ x: 2.85, z: -0.75, a: HIGASHI + 0.05, shisei: SHAGAMU, h: 1, yuka, haku: true, karada: { lean: 0.12, curl: 0.11 }, kao: [0.3, 0.1, 0] })), HIZA = { p: [-0.12, 0.43, 0.25], f: [0.5, -0.3, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, 0, -0.3] }, HL = { ...HIZA, p: [0.12, 0.43, 0.25], f: [-0.5, -0.3, 0.8], pole: [1, 0, -0.3] };
  uo.keys.R[0].v = HIZA;
  uo.keys.L[0].v = HL;
  const dai = [3.42, DOMA, -0.72];
  put('bandai', dai, [1, 0, 0], { sakana: 5 }, uo);
  put('bandai', [2.95, DOMA, -1.55], [1, 0, 0.2], { sakana: 3, seed: 2 }, uo);
  const koi = (t) => {
    const m = mono('uo', { s: 1.25 }, uo), D = [dai[0] - 0.02, DOMA + 0.14, dai[2]];
    uo.look(t, 0.5, [0, 0.7, 0]);
    uo.trunk(t, 0.7, { lean: 0.98, curl: 0.2 });
    for (const [s, k] of [['R', 1], ['L', -1]]) uo.hand(s, t, 0.7, st([D[0], D[1], D[2] + k * 0.1], [0.5, -0.8, -k * 0.3], [0, 0, -k], 'tsumami'));
    // 両手でつかんで、上げる。跳ねるたびに、手が揺れる
    (uo.oto.koi ||= []).push(t + 1.6); // 音: 鯉が跳ねる
    const hane = (u) => (u > t + 1.6 && u < t + 4.4 ? 0.05 * Math.sin((u - t) * 23) * Math.max(0, Math.sin((u - t - 1.6) * 2.24)) : 0);
    m.put(t + 0.75, { on: (u) => { const q = uo.core(u), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p); return { p: a.map((v, i) => (v + b[i]) / 2), y: Nin.dirStage(q.where, [0, 1, 0.25 + 4 * hane(u)]), z: Nin.dirStage(q.where, [0.1 + 3 * hane(u), 0, 1]) }; } });
    uo.trunk(t + 0.9, 0.7, { lean: 0.06, curl: 0.07 });
    for (const [s, k] of [['R', -1], ['L', 1]]) uo.hand(s, t + 0.9, 0.7, (u) => ({ p: [k * 0.085, 1.12 + hane(u), 0.36], f: [-k * 0.3, 0.1, 0.9], n: [-k * 0.6, 0.75, 0], hold: 'kobushi', pole: [k * 0.9, -0.7, 0] }));
    miru(uo, t + 1.1, cho);
    uo.say(t + 1.3, t + 2.4, { big: 0.7 });
    miru(cho, t + 1.2, uo);
    cho.trunk(t + 1.7, 0.4, { lean: 0.02, curl: 0.06 }); // しぶきを、のけぞってよける
    cho.brow(t + 1.7, 0.2, 0.8);
    yao.look(t + 1.6, 0.5, [0.95, 0.05, 0]);
    uo.look(t + 2.4, 0.3, [0, 0.4, 0]);
    uo.aku(t + 2.4, t + 3.4, 0.6);
    uo.brow(t + 2.4, 0.2, 0.9);
    yao.laugh(t + 2.6, t + 4.6, 0.8);
    uo.trunk(t + 4.0, 0.6, { lean: 0.98, curl: 0.2 });
    for (const [s, k] of [['R', 1], ['L', -1]]) uo.hand(s, t + 4.0, 0.6, st([D[0], D[1], D[2] + k * 0.1], [0.5, -0.8, -k * 0.3], [0, 0, -k], 'tsumami'));
    m.put(t + 4.65, null);
    // 手をぬぐって、頭をかく
    uo.trunk(t + 4.9, 0.7, { lean: 0.1, curl: 0.1 });
    uo.brow(t + 4.9, 0.4, 0);
    miru(uo, t + 5.0, cho);
    uo.hand('L', t + 4.9, 0.6, HL);
    uo.hand('R', t + 4.9, 0.6, { p: [-0.09, 1.51, 0.0], f: [0.4, 0.5, -0.7], n: [0.6, -0.6, 0.2], hold: 'hira', pole: [-0.9, 0.1, 0.1] });
    uo.laugh(t + 5.2, t + 6.6, 0.6);
    cho.trunk(t + 4.6, 0.7, { lean: 0.14, curl: 0.09 });
    cho.brow(t + 4.6, 0.4, 0);
    cho.laugh(t + 5.0, t + 6.2, 0.35);
    uo.hand('R', t + 6.8, 0.6, HIZA);
    yao.look(t + 5.6, 0.6, [0, 0.4, 0]);
    return t + 7.4;
  };
  let t = na(1.0);
  t = na(t + 0.6);
  t = tsukeru(t + 0.2);
  t = koi(t + 1.0);
  t = tsukeru(t, 4.0);
  // 数をめぐって、ひと言ふた言: 侍が指を 2 本立て、魚屋が 3 本立てて返す
  miru(cho, t + 0.4, uo);
  miru(uo, t + 0.4, cho);
  cho.hand('R', t + 0.6, 0.5, { p: [-0.12, 1.24, 0.34], f: [0.05, 1, 0.1], n: [0.1, 0.1, 1], hold: 'yubi', pole: [-0.9, -0.6, 0] });
  cho.say(t + 0.8, t + 2.0, { big: 0.5 });
  uo.look(t + 2.2, 0.28, [0.4, 0.05, 0]);
  uo.look(t + 2.5, 0.28, [-0.1, 0.05, 0]);
  uo.look(t + 2.8, 0.28, [0.3, 0.05, 0]);
  uo.hand('R', t + 2.4, 0.5, { p: [-0.14, 1.26, 0.32], f: [0.05, 1, 0.1], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.6, 0] });
  uo.say(t + 2.8, t + 4.6, { big: 0.65, rate: 6 });
  cho.look(t + 4.8, 0.5, [0, -0.12, 0]);
  cho.hand('R', t + 4.6, 0.6, FUDE_OKU);
  cho.look(t + 6.4, 0.3, [0.05, 0.34, 0]);
  uo.hand('R', t + 4.9, 0.6, HIZA);
  uo.trunk(t + 6.8, 0.5, { lean: 0.42, curl: 0.12 });
  uo.trunk(t + 7.5, 0.7, { lean: 0.12, curl: 0.11 });
  t = tsukeru(t + 7.2, 3.0);
  const T1 = t;
  t = na(t + 1.0);
  t = na(t + 0.8);
  t = tsukeru(t + 0.2, 3.6);
  // ひと息: 青物屋は汗をぬぐい、魚屋は盤台に水を打つ
  yao.hand('R', t, 0.6, { p: [-0.06, 1.485, 0.15], f: [0.95, 0.15, 0.1], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  yao.trunk(t, 0.6, { lean: 0.06, curl: 0.04 });
  yao.look(t, 0.6, [0, -0.12, 0]);
  yao.hand('R', t + 2.0, 0.6, yao.keys.R[0].v);
  yao.trunk(t + 2.0, 0.7, { lean: 0.3, curl: 0.1 });
  yao.look(t + 2.0, 0.6, [0, 0.4, 0]);
  uo.look(T1 + 1.2, 0.6, [0, 0.65, 0]);
  uo.trunk(T1 + 1.2, 0.7, { lean: 0.9, curl: 0.2 });
  uo.hand('R', T1 + 1.2, 0.6, (u) => st([dai[0] + 0.05 * Math.sin((u - T1) * 3), DOMA + 0.16 + 0.05 * Math.max(0, Math.sin((u - T1) * 6)), dai[2] + 0.06], [0.5, -0.8, 0], [0, -0.6, -0.6]));
  uo.hand('R', T1 + 6.4, 0.6, HIZA);
  uo.trunk(T1 + 6.4, 0.7, { lean: 0.12, curl: 0.11 });
  uo.look(T1 + 6.6, 0.7, [0.9, 0.05, 0]);
  uo.look(T1 + 10, 0.8, [0.3, 0.1, 0]);
  cho.look(LEN - 1.6, 0.7, [0, 0.45, 0]);
  // ================================================================ 飯炊き: かまどの前にしゃがみ、火吹竹で吹き、薪をくべ、蓋を取って湯気を見る
  const KAMA = [-1.45, DOMA, -3.5], meshi = (who.meshi = new Nin({ x: KAMA[0], z: KAMA[2] + 1.02, a: HOKU, shisei: SHAGAMU, h: LOOK.meshi.h, yuka, haku: true, karada: { lean: 0.3, curl: 0.16 }, kao: [0, 0.25, 0], R: HIZA, L: HL }));
  const kamado = put('kamado', KAMA, [0, 0, -1], {}, meshi), fuku = [], futa = mono('futa', {}, meshi), take = mono('hifukidake', {}, meshi), yuge = mono('kemuri', { r: 0.62 }, meshi);
  put('makitaba', [KAMA[0] + 0.62, DOMA, KAMA[2] + 0.92], [1, 0, 0.1], { n: 5 }, meshi);
  put('mizugame', [-3.55, DOMA, 3.0], [0, 0, 1], {}, meshi).shape = (u) => 0.55 + 0.3 * smooth((u - 47) / 9) - 0.3 * smooth((u - 62) / 30) ;
  // 吹く: 竹を口に当て、火口へ（かまどの前から見て、焚き口は奥の −z。火の口は x = 0）
  const fukuT = (t0, n) => {
    meshi.hand('R', t0, 0.6, { p: [-0.02, 1.345, 0.29], f: [0.55, 0.2, 0.75], n: [0.3, 0.9, -0.3], hold: 'kobushi', pole: [-0.9, -0.6, 0] });
    meshi.hand('L', t0, 0.6, { p: [0.04, 1.27, 0.42], f: [-0.55, 0.2, 0.75], n: [-0.3, 0.9, -0.3], hold: 'kobushi', pole: [0.9, -0.6, 0] });
    take.put(t0, { on: mune(meshi, [0, 1.3, 0.42], [0, 0.9, 0.4], [0, -0.42, 0.9]) });
    meshi.look(t0, 0.5, [0, 0.36, 0]);
    for (let i = 0; i < n; i++) {
      const u = t0 + 0.9 + i * 2.3;
      meshi.trunk(u - 0.5, 0.5, { lean: 0.24, curl: 0.1 }); // 息を吸って
      meshi.aku(u, u + 1.4, 0.18);
      meshi.trunk(u, 1.3, { lean: 0.42, curl: 0.2 });
      fuku.push([u, u + 1.6]);
      (meshi.oto.hifuki ||= []).push(u); // 音: 火吹き竹
    }
    const e = t0 + 0.9 + n * 2.3;
    take.put(e, null);
    meshi.hand('R', e, 0.6, HIZA);
    meshi.hand('L', e, 0.6, HL);
    meshi.trunk(e, 0.6, { lean: 0.3, curl: 0.16 });
    return e + 0.6;
  };

  const kuberu = (t0) => {
    const m = mono('makiwari1', {}, meshi), A = [KAMA[0] + 0.45, DOMA + 0.17, KAMA[2] + 0.86], B = [KAMA[0] + 0.02, DOMA + 0.13, KAMA[2] + 0.53];
    meshi.trunk(t0, 0.6, { lean: 0.6, curl: 0.16, twist: -0.6 });
    meshi.look(t0, 0.5, [-0.6, 0.4, 0]);
    meshi.hand('R', t0, 0.65, st(A, [0.6, -0.6, -0.5], [-0.3, -0.7, 0], 'kobushi'));
    m.put(t0 + 0.65, { on: (u) => { const q = meshi.core(u); return { p: Nin.stage(q.where, q.R.p), y: [0, 0.15, -1], z: [0, 1, 0.1] }; } });
    meshi.trunk(t0 + 0.8, 0.8, { lean: 0.98, curl: 0.2, twist: 0 });
    meshi.look(t0 + 0.8, 0.5, [0, 0.55, 0]);
    meshi.hand('R', t0 + 0.8, 0.8, st(B, [0.1, -0.35, -0.9], [0.8, 0.2, 0], 'kobushi'));
    m.put(t0 + 1.7, null);
    meshi.hand('R', t0 + 1.8, 0.6, HIZA);
    meshi.trunk(t0 + 1.8, 0.7, { lean: 0.3, curl: 0.16 });
    return t0 + 2.6;
  };
  let m1 = fukuT(1.0, 3);
  m1 = kuberu(m1 + 1.2);
  m1 = kuberu(m1 + 0.4);
  m1 = fukuT(m1 + 1.4, 2);
  // 立って、まん中の釜の蓋を取り、湯気に顔をそむけて、のぞく
  const F0 = m1 + 2.0;
  let s = F0;
  meshi.pose(s, 0.9, 'sugu');
  meshi.te('RL', s + 0.1, 0.7, 'waki');
  meshi.trunk(s, 0.9, { lean: 0.2, curl: 0.08 });
  s = meshi.walk(s + 0.9, [[KAMA[0], KAMA[2] + 0.6]], { v: 0.6, step: 0.3 });
  const FH = [KAMA[0], DOMA + 0.86, KAMA[2]];
  meshi.trunk(s, 0.6, { lean: 0.56, curl: 0.09 });
  meshi.look(s, 0.5, [0, 0.55, 0]);
  meshi.hand('R', s, 0.6, st([FH[0] + 0.1, FH[1], FH[2] + 0.06], [-0.3, -0.5, -0.8], [-0.3, -0.8, 0.3], 'kobushi'));
  futa.put(s + 0.6, { on: (u) => { const q = meshi.core(u), p = Nin.stage(q.where, q.R.p); return { p: [p[0] - 0.08, p[1] - 0.05, p[2] - 0.05], y: Nin.dirStage(q.where, [0.35 * smooth((u - s - 0.7) / 0.5), 1, 0]), z: [1, 0, 0] }; } });
  const AK = s + 0.6;
  meshi.hand('R', s + 0.75, 0.7, { p: [-0.36, 1.12, 0.36], f: [0.3, 0.2, 0.9], n: [0.2, -0.9, 0.2], hold: 'kobushi', pole: [-0.9, -0.5, 0] });
  meshi.look(s + 0.9, 0.35, [0.7, -0.1, 0.1]);
  meshi.trunk(s + 0.9, 0.4, { lean: 0.02, curl: 0.03 });
  meshi.hand('L', s + 1.0, 0.4, (u) => ({ p: [0.12 + 0.09 * Math.sin(u * 8), 1.32, 0.36], f: [-0.3, 0.8, 0.4], n: [-0.3, 0, 1], hold: 'hira', pole: [0.9, -0.5, 0] })); // 湯気をあおぐ
  meshi.look(s + 2.6, 0.6, [0, 0.5, 0]);
  meshi.trunk(s + 2.6, 0.7, { lean: 0.42, curl: 0.1 });
  meshi.te('L', s + 2.8, 0.6, 'waki');
  meshi.look(s + 4.4, 0.3, [0, 0.7, 0]);
  meshi.look(s + 4.7, 0.4, [0, 0.5, 0]);
  meshi.hand('R', s + 5.2, 0.7, st([FH[0] + 0.1, FH[1], FH[2] + 0.06], [-0.3, -0.5, -0.8], [-0.3, -0.8, 0.3], 'kobushi'));
  futa.put(s + 5.95, null);
  const SH = s + 5.95;
  kamado.shape = (u) => ({ hi: 0.45 + 0.5 * Math.max(0, ...fuku.map(([a, b]) => smooth((u - a) / 0.5) * smooth((b + 1.6 - u) / 1.6))) + 0.06 * Math.sin(u * 7.3), futa: u < AK || u >= SH });
  yuge.keys[0].at = { on: 'yuka', p: [KAMA[0], DOMA + 0.8, KAMA[2]] };
  yuge.shape = (u) => ({ t: u, koi: 0.12 + 0.85 * smooth((u - AK) / 0.4) * smooth((SH + 1.2 - u) / 1.2), hiro: 0.25 });
  meshi.te('R', SH + 0.1, 0.6, 'waki');
  meshi.trunk(SH + 0.1, 0.7, { lean: 0.16, curl: 0.08 });
  s = meshi.walk(SH + 0.4, [[KAMA[0], KAMA[2] + 1.02]], { v: 0.6, step: 0.3, face: HOKU });
  meshi.pose(s, 0.9, SHAGAMU);
  meshi.hand('R', s + 0.2, 0.7, HIZA);
  meshi.hand('L', s + 0.2, 0.7, HL);
  meshi.trunk(s, 0.8, { lean: 0.3, curl: 0.16 });
  meshi.look(s, 0.6, [0, 0.25, 0]);
  s = kuberu(s + 3.0);
  s = fukuT(s + 2.0, 3);
  meshi.look(s + 1.4, 0.7, [0.95, 0.0, 0]); // 土間のやりとりを、振り返って見る
  meshi.look(s + 5.0, 0.7, [0, 0.25, 0]);
  if (s + 13 < LEN) s = kuberu(s + 7);
  meshi.trunk(LEN - 1.2, 0.8, { lean: 0.3, curl: 0.16 });
  meshi.look(LEN - 1.2, 0.8, [0, 0.25, 0]);
  meshi.hand('R', LEN - 1.2, 0.7, HIZA);
  meshi.hand('L', LEN - 1.2, 0.7, HL);
  // ================================================================ 囲炉裏の鍋: 板敷に座って、かき混ぜ、味を見る
  const RO = [P(19, 0)[0], FL, P(0, 36.1)[1]], nabe = (who.nabe = new Nin({ x: RO[0] + 0.78, z: RO[2], a: NISHI, shisei: AGURA, h: 1, yuka, karada: { lean: 0.4, curl: 0.14 }, kao: [0, 0.42, 0], L: { p: [0.16, 0.24, 0.2], f: [-0.4, -0.2, 0.9], n: [0, -1, 0], hold: 'hira', free: true, pole: [1, 0.1, -0.3] } })), irori = put('irori', RO, [1, 0, 0], { takasa: 2.6 }, nabe), sha = mono('shakushi', {}, nabe), yuge2 = mono('kemuri', { r: 0.5 }, nabe);
  irori.shape = (u) => ({ hi: 0.6 + 0.12 * Math.sin(u * 5.1) + 0.08 * Math.sin(u * 11.7), yure: 0.012 * Math.sin(u * 2.4) });
  yuge2.keys[0].at = { on: 'yuka', p: [RO[0], FL + 0.52, RO[2]] };
  yuge2.shape = (u) => ({ t: u + 3, koi: 0.42, hiro: 0.2 });
  const KM = (u) => { const a = (u * 2 * PI * 36) / LEN; return [RO[0] + 0.05 + 0.07 * Math.cos(a), FL + 0.53, RO[2] + 0.07 * Math.sin(a)]; }, D0 = unit([-0.72, -0.62, 0.18]), sakiTo = (p) => p.map((v, i) => v - 0.3 * D0[i]), kaki = (u) => sakiTo(KM(u)), kakiTe = (u) => ({ ...nigiru('R', kaki(u), D0, [0.2, 0.75, 0.6]), hold: 'kobushi' });
  sha.keys[0].at = { on: (u) => ({ p: kaki(u), z: D0, y: [-0.6, 0.75, 0.1] }) };
  nabe.keys.R[0].v = kakiTe;
  const ajimi = (t0) => {
    // すくって、口もとへ運び、吹いて、すする。うなずく
    const KUCHI = { p: [-0.13, 1.385, 0.36], f: [0.65, 0.15, 0.6], n: [0.2, 0.85, -0.4], hold: 'kobushi', pole: [-0.95, -0.4, 0] };
    nabe.hand('R', t0, 0.9, KUCHI);
    sha.put(t0, { on: (u) => { const q = nabe.core(u), p = Nin.stage(q.where, q.R.p); return { p, z: Nin.dirStage(q.where, unit([0.55, 0.05, -0.55])), y: [0, 1, 0] }; } }, 0.6);
    nabe.trunk(t0, 0.8, { lean: 0.08, curl: 0.07 });
    nabe.look(t0 + 0.2, 0.6, [0.1, 0.18, 0]);
    nabe.aku(t0 + 1.2, t0 + 2.2, 0.2);
    nabe.look(t0 + 2.4, 0.4, [0.1, 0.05, 0]);
    nabe.aku(t0 + 2.6, t0 + 3.2, 0.3);
    nabe.lids(t0 + 3.2, 0.3, 0.8);
    nabe.look(t0 + 3.6, 0.35, [0, 0.25, 0]);
    nabe.look(t0 + 3.95, 0.35, [0, 0.05, 0]);
    nabe.lids(t0 + 4.4, 0.3, 0);
    nabe.hand('R', t0 + 4.6, 0.9, kakiTe);
    sha.put(t0 + 4.6, { on: (u) => ({ p: kaki(u), z: D0, y: [-0.6, 0.75, 0.1] }) }, 0.9);
    nabe.trunk(t0 + 4.6, 0.8, { lean: 0.4, curl: 0.14 });
    nabe.look(t0 + 4.8, 0.6, [0, 0.42, 0]);
    return t0 + 6;
  };
  ajimi(14);
  ajimi(58);
  // ================================================================ 膳を運ぶ者: 囲炉裏の東の膳を取り、奥の口へ。空の手で戻る
  const TANA = [P(21.4, 0)[0], FL, P(0, 37.15)[1]], OKU = P(22.5, 33.6), zen = (who.zen = new Nin({ x: OKU[0], z: OKU[1], a: HOKU, shisei: 'sugu', h: LOOK.zen.h, yuka, karada: { lean: 0.06, curl: 0.05 }, kao: [0, 0.1, 0] }));
  for (const [i, x] of [-0.85, -0.42, 0.02, 0.45].entries()) put('zen', [TANA[0] + x, FL + 0.13, TANA[2] - 0.12], [0, 0, 1], { seed: i }, zen);
  const RYO = (y, up = 0.0) => (u) => { const q = y.core(u), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p), d = Nin.dirStage(q.where, [0, 0, 1]); return { p: a.map((v, i) => (v + b[i]) / 2 + (i === 1 ? up : 0) + 0.05 * d[i]), y: [0, 1, 0], z: d }; };
  let z0 = 1.5;
  zen.kakure(-1, z0);
  for (let n = 0; n < 2; n++) {
    zen.trunk(z0, 0.4, zen.todoku({ lean: 0.07, curl: 0.05 }));
    zen.te('RL', z0, 0.3, 'momo');
    let e = toru(zen, z0, [P(22.4, 35.6), [TANA[0] + 0.35 - 0.45 * n, TANA[2] + 0.62]], { v: 1.0, step: 0.42, end: HOKU });
    e = zen.suwaru(e, { long: 1.3, hands: false, to: HIDARI });
    const m = mono('zen', { seed: n + 1 }, zen), A = [zen.x, FL + 0.13, zen.z - 0.48];
    m.put(z0 - 1, { on: 'yuka', p: [A[0], A[1], A[2]], z: [0, 0, 1] });
    zen.trunk(e, 0.7, { lean: 0.86, curl: 0.12 });
    zen.look(e, 0.6, [0, 0.6, 0]);
    for (const [sd, k] of [['R', 1], ['L', -1]]) zen.hand(sd, e, 0.7, st([A[0] + k * 0.19, A[1] + 0.01, A[2] + 0.04], [-k * 0.15, -0.35, -0.9], [-k * 0.85, 0.4, 0]));
    m.put(e + 0.72, { on: RYO(zen) }, 0.2);
    zen.hand('RL', e + 0.85, 0.8, { p: [-0.19, 1.13, 0.34], f: [0.15, 0.05, 1], n: [0.8, 0.6, -0.1], hold: 'hira', pole: [-0.85, -0.75, 0] });
    zen.trunk(e + 0.85, 0.8, { lean: 0.05, curl: 0.03 });
    zen.look(e + 1, 0.6, [0, 0.12, 0]);
    e = zen.tatsu(e + 1.4, { hands: null, long: 1.5 });
    zen.trunk(e - 0.1, 0.5, zen.todoku({ lean: 0.05, curl: 0.04 }));
    e = toru(zen, e, [P(22.4, 35.6), OKU], { v: 0.85, step: 0.38 });
    zen.kakure(e, e + (n ? LEN : 21));
    m.put(e, null);
    zen.turn(e + 0.3, HOKU, 0.7);
    zen.te('RL', e + 0.3, 0.2, 'momo');
    zen.look(e + 0.3, 0.2, [0, 0.1, 0]);
    z0 = e + 21;
  }
  // ================================================================ 水くみ: 井戸で手桶 2 つを満たし、両手に提げて、土間の水甕へ
  const [ix, iz] = g.ido, U = unit([-4.545 - ix, 0, 0.45 - iz]), IDO = [ix + 0.98 * U[0], iz + 0.98 * U[2]], muki = toward(IDO, [ix, iz]), mizu = (who.mizu = new Nin({ x: IDO[0], z: IDO[1], a: muki, shisei: 'sugu', h: 1, yuka, haku: true, karada: { lean: 0.3, curl: 0.08 }, kao: [0, 0.6, 0] })), tsuru = mono('tsurubeoke', {}, mizu);
  const YO = [Math.cos(muki), 0, -Math.sin(muki)], MA = [Math.sin(muki), 0, Math.cos(muki)], jimenNo = (x, z) => [x, yuka(x, z), z], // YO は人の左・MA は人の前
    OKI = (k) => jimenNo(IDO[0] - k * 0.4 * YO[0] + 0.02 * MA[0], IDO[1] - k * 0.4 * YO[2] + 0.02 * MA[2]); // k: 右が 1・左が −1
  const oke = [1, -1].map((k) => { const kara = mono('teoke', { water: false }, mizu), mitasu = mono('teoke', { water: true }, mizu); kara.keys[0].at = { on: () => ({ p: OKI(k), y: [0, 1, 0], z: MA }) }; return { k, kara, mitasu }; });
  const NAWA = 2.0; // 縄を下ろす深さ
  /** 1 杯くんで、手桶 q へあける（12.4 秒）。 */
  const kumu = (t0, q) => {
    const R0 = [ix + 0.4 * U[0], 0, iz + 0.4 * U[2]], y0 = yuka(ix, iz), sage = (u) => { const v = u - t0; return v < 2.6 ? NAWA * smooth(v / 2.6) : v < 3.4 ? NAWA : NAWA * (1 - Math.min(1, (Math.floor((v - 3.4) / 0.9) + smooth(((v - 3.4) % 0.9) / 0.72)) / 5)); };
    const FUCHI = y0 + 0.86, at = (u) => ({ p: [R0[0], FUCHI - sage(u), R0[2]], y: [0, 1, 0], z: YO });
    tsuru.put(t0 - 0.05, { on: at });
    kumiT.push([t0, sage, FUCHI]);
    (mizu.oto.ochi ||= []).push(t0 + 2.6); // 音: 釣瓶が水に着く・縄をたぐる 5 手・手桶へあける
    (mizu.oto.taguru ||= []).push(...[0, 1, 2, 3, 4].map((i) => t0 + 3.4 + 0.9 * i));
    (mizu.oto.akeru ||= []).push(t0 + 8.1 + 1.4);
    mizu.trunk(t0 - 0.4, 0.5, { lean: 0.34, curl: 0.09 });
    mizu.look(t0 - 0.4, 0.5, [0, 0.72, 0]);
    // 縄をたぐる手: 右と左が、代わる代わる
    for (const [sd, k, f0] of [['R', 1, 0], ['L', -1, 0.5]]) mizu.hand(sd, t0 - 0.4, 0.4, (u) => { const v = u - t0, ph = ((((v - 3.4) / 1.8 + f0) % 1) + 1) % 1, h = v < 3.4 ? 1.12 + 0.05 * Math.sin(v * 8 + f0 * 6.3) : 1.0 + 0.32 * (ph < 0.5 ? 1 - smooth(ph / 0.5) : smooth((ph - 0.5) / 0.5)); return st([R0[0] - k * 0.03 * YO[0], y0 + h, R0[2] - k * 0.03 * YO[2]], unit([k * 0.7 * YO[0] + 0.5 * MA[0], 0.2, k * 0.7 * YO[2] + 0.5 * MA[2]]), unit([k * 0.5 * YO[0] - 0.3 * MA[0], -0.4, k * 0.5 * YO[2] - 0.3 * MA[2]]), 'kobushi'); });
    // 桶を両手で取り、わきの手桶へ傾ける
    const A = t0 + 8.1, B = OKI(q.k), MOTSU = (u) => { const w = smooth((u - A - 0.5) / 0.9), p = [R0[0], FUCHI, R0[2]], e = [B[0] + 0.1 * MA[0] - q.k * 0.02 * YO[0], B[1] + 0.52, B[2] + 0.1 * MA[2] - q.k * 0.02 * YO[2]], tilt = smooth((u - A - 1.4) / 0.7) * (1 - smooth((u - A - 2.6) / 0.45)); return { p: p.map((v, i) => v + (e[i] - v) * w), y: unit([-MA[0] * 1.5 * tilt, 1 - 0.7 * tilt, -MA[2] * 1.5 * tilt]), z: YO }; };
    tsuru.put(A, { on: MOTSU });
    for (const [sd, k] of [['R', 1], ['L', -1]]) mizu.hand(sd, A - 0.1, 0.5, (u) => { const f = MOTSU(u); return st(f.p.map((v, i) => v + 0.12 * f.y[i] - k * 0.13 * YO[i]), unit([MA[0] * 0.8, -0.4, MA[2] * 0.8]), YO.map((v) => k * v)); });
    mizu.trunk(A + 0.3, 0.9, { lean: 0.9, curl: 0.14, twist: -q.k * 0.7 });
    mizu.pose(A + 0.3, 0.9, { hip: [0, 0.66, -0.12], pelvis: 0.25 });
    mizu.look(A + 0.3, 0.6, [-q.k * 0.4, 0.6, 0]);
    q.kara.put(A + 2.2, null);
    q.mitasu.put(A + 2.2, { on: () => ({ p: B, y: [0, 1, 0], z: MA }) });
    tsuru.put(A + 3.3, { on: at }, 0.3);
    tsuru.put(A + 3.62, null);
    mizu.trunk(A + 3.2, 0.7, { lean: 0.3, curl: 0.08, twist: 0 });
    mizu.pose(A + 3.2, 0.7, 'sugu');
    mizu.te('RL', A + 3.5, 0.5, 'waki');
    return A + 4.1;
  };
  const kumiT = [];
  tsuru.shape = (u) => { const q = kumiT.filter(([v]) => v - 0.1 <= u).at(-1); return { nawa: q && u < q[0] + 8.1 ? Math.max(0.05, 0.86 + 0.36 - (0.86 - q[1](u)) - 0.33) : 0.02 }; };
  let w = kumu(0.8, oke[0]);
  w = kumu(w + 0.1, oke[1]);

  /** 手桶 2 つを、両わきから提げて立つ（ageru = true）・下ろす。 */
  const TEOKE = (k) => (u) => { const c = mizu.core(u), h = k > 0 ? c.R : c.L, p = Nin.stage(c.where, h.p), d = Nin.dirStage(c.where, [0, 0, 1]), yure = 0.05 * Math.sin(u * 6.1 + (k > 0 ? 0 : 1.4)) * aruite(u); return { p: [p[0], p[1] - 0.335, p[2]], y: unit([d[0] * yure, 1, d[2] * yure]), z: d }; };
  const ayunda = [], aruite = (u) => Math.max(0, ...ayunda.map(([a, b]) => smooth((u - a) / 0.6) * smooth((b - u) / 0.6)));
  const TORU = (k, high = 0.33) => { const p = (u) => { const q = mizu.whereAt(u); return Nin.stage(q, [-k * 0.4, high, 0.02]); }; return (u) => ({ ...st(p(u), [0, -1, 0], Nin.dirStage(mizu.whereAt(u), [k * 0.95, 0, 0.1]), 'kobushi') }); };
  const ageru = (t0, on) => {
    mizu.pose(t0, 0.7, { hip: [0, 0.46, -0.16], pelvis: 0.45 });
    mizu.trunk(t0, 0.7, { lean: 0.42, curl: 0.07 });
    mizu.look(t0, 0.5, [0, 0.4, 0]);
    mizu.hand('R', t0, 0.65, TORU(1));
    mizu.hand('L', t0, 0.65, TORU(-1));
    if (!on) return t0 + 0.7;
    mizu.pose(t0 + 0.85, 0.9, 'sugu');
    mizu.trunk(t0 + 0.85, 0.9, { lean: 0.1, curl: 0.05 });
    mizu.look(t0 + 1.0, 0.6, [0, 0.12, 0]);
    const HAKO = { p: [-0.27, 0.715, 0.04], f: [0.02, -1, 0.06], n: [1, 0, 0.1], hold: 'kobushi', pole: [-0.5, 0, -1] };
    mizu.hand('RL', t0 + 0.9, 0.85, HAKO);
    return t0 + 1.9;
  };
  let e0 = ageru(w, true);
  for (const q of oke) q.mitasu.put(w + 0.7, { on: TEOKE(q.k) }, 0.1);
  const KAME = [-3.55, 3.0], MAE = [KAME[0] + 0.05, KAME[1] - 0.72], SOTO = [[-6.4, 0.35], [-4.6, 0.5], [-3.4, 0.9]];
  mizu.trunk(e0, 0.5, mizu.todoku({ lean: 0.1, curl: 0.05 }));
  const a0 = e0;
  e0 = toru(mizu, e0, [...SOTO, MAE], { v: 1.05, step: 0.44, r: 0.8, end: 0 });
  ayunda.push([a0, e0]);
  // 下ろして、1 つずつ持ち上げて、甕へあける
  e0 = ageru(e0, false);
  const KW = mizu.whereAt(e0), OK2 = (k) => { const p = Nin.stage({ ...KW, hop: 0 }, [-k * 0.4, 0, 0.02]); return [p[0], DOMA, p[2]]; };
  for (const q of oke) q.mitasu.put(e0 - 0.05, { on: 'yuka', p: OK2(q.k), z: [0, 0, 1] }, 0.1);
  for (const q of oke) {
    const p = OK2(q.k), E = e0, G = (u) => { const v = smooth((u - E - 0.8) / 1.0) * (1 - smooth((u - E - 4.0) / 1.0)), tilt = smooth((u - E - 1.9) / 0.7) * (1 - smooth((u - E - 3.5) / 0.5)), t1 = [KAME[0], DOMA + 0.98, KAME[1] - 0.3]; return { p: p.map((c, i) => c + (t1[i] - c) * v), y: unit([0, 1 - 0.75 * tilt, 1.6 * tilt]), z: [0, 0, 1] }; };
    mizu.trunk(e0, 0.7, { lean: 0.9, curl: 0.14, twist: -q.k * 0.7 });
    mizu.look(e0, 0.5, [-q.k * 0.5, 0.6, 0]);
    for (const [sd, k] of [['R', -1], ['L', 1]]) mizu.hand(sd, e0, 0.7, (u) => { const f = G(u); return st(f.p.map((v, i) => v + (0.12 + (k > 0) * 0.05) * f.y[i] + k * 0.15 * [1, 0, 0][i]), [-k * 0.2, -0.2, 0.95], [-k, 0.1, 0]); });
    q.mitasu.put(e0 + 0.75, { on: G });
    mizu.pose(e0 + 0.9, 0.9, 'sugu');
    mizu.trunk(e0 + 0.9, 0.9, { lean: 0.26, curl: 0.07, twist: 0 });
    mizu.look(e0 + 1.0, 0.6, [0, 0.5, 0]);
    q.mitasu.put(e0 + 3.4, null);
    q.kara.put(e0 + 3.4, { on: G });
    mizu.pose(e0 + 4.0, 0.9, { hip: [0, 0.46, -0.16], pelvis: 0.45 });
    mizu.trunk(e0 + 4.0, 0.9, { lean: 0.6, curl: 0.12, twist: -q.k * 0.4 });
    q.kara.put(e0 + 5.05, { on: 'yuka', p, z: [0, 0, 1] });
    e0 += 5.2;
  }
  const HAIRU = e0; // 甕の水が増えた時刻
  const g2 = ageru(e0, true);
  for (const q of oke) q.kara.put(e0 + 0.7, { on: TEOKE(q.k) }, 0.1);
  mizu.trunk(g2, 0.5, mizu.todoku({ lean: 0.09, curl: 0.05 }));
  const b0 = toru(mizu, g2, [...[...SOTO].reverse(), IDO], { v: 1.3, step: 0.5, r: 0.8, end: muki });
  ayunda.push([g2, b0]);
  const b1 = ageru(b0, false);
  for (const q of oke) q.kara.put(b1 - 0.05, { on: () => ({ p: OKI(q.k), y: [0, 1, 0], z: MA }) }, 0.1);
  mizu.pose(b1 + 0.1, 0.8, 'sugu');
  mizu.te('RL', b1 + 0.1, 0.6, 'waki');
  mizu.trunk(b1 + 0.1, 0.8, { lean: 0.0, curl: 0.0 }); // 腰を伸ばして、汗をぬぐう
  mizu.look(b1 + 0.2, 0.6, [0.2, -0.1, 0]);
  mizu.hand('R', b1 + 0.9, 0.5, { p: [-0.06, 1.485, 0.15], f: [0.95, 0.15, 0.1], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  mizu.te('R', b1 + 2.4, 0.6, 'waki');
  mizu.trunk(LEN - 1.0, 0.8, { lean: 0.3, curl: 0.08 });
  mizu.look(LEN - 1.0, 0.8, [0, 0.6, 0]);
  const MIZU_END = b1 + 3;
  // ================================================================ 薪割り: 2 打ちで 1 本
  const DAI = [-9.4, 0, 3.6], maki = (who.maki = new Nin({ x: DAI[0] + 0.02, z: DAI[2] + 0.8, a: HOKU, shisei: 'sugu', h: LOOK.maki.h, yuka, haku: true, karada: { lean: 0.22, curl: 0.06 }, kao: [0, 0.45, 0] })), wari = mono('makiwari', {}, maki), ono = mono('ono', {}, maki), MARU = [DAI[0] + 0.46, 0, DAI[2] + 0.6], YAMA = [DAI[0] + 1.5, 0, DAI[2] - 0.45];
  wari.keys[0].at = { on: () => ({ p: [DAI[0], yuka(DAI[0], DAI[2]), DAI[2]], y: [0, 1, 0], z: [0, 0, 1] }) };
  things.push(new Mochi('makiyama', { on: () => ({ p: [YAMA[0], yuka(YAMA[0], YAMA[2]), YAMA[2]], y: [0, 1, 0], z: [1, 0, 0] }) }, {}, maki));
  for (const [i, [x, z]] of [[0.0, 0.0], [0.17, 0.09], [0.04, 0.19], [0.22, -0.1]].entries()) things.push(new Mochi('maruta', { on: () => ({ p: [MARU[0] + x, yuka(MARU[0], MARU[2]), MARU[2] + z], y: [0, 1, 0], z: [0, 0, 1] }) }, { seed: i }, maki));
  // 斧: 構え → 振りかぶる → 打つ
  const KAMAE = { p: [0.0, 0.88, 0.27], d: unit([0.0, -0.45, 0.89]) }, AGE = { p: [0.0, 1.47, 0.2], d: unit([0.0, 0.78, -0.62]) }, UTSU = { p: [0.0, 0.72, 0.34], d: unit([0.0, -0.16, 0.98]) },
    onoAt = [], onoOf = (u) => { let i = 0; while (i < onoAt.length - 1 && onoAt[i + 1][0] <= u) i++; const [t0, a, , ease] = onoAt[i], nx = onoAt[i + 1]; if (!nx) return a; const k = (nx[3] ?? smooth)((u - t0) / (nx[0] - t0)), b = nx[1]; void ease; return { p: a.p.map((v, j) => v + (b.p[j] - v) * k), d: unit(a.d.map((v, j) => v + (b.d[j] - v) * k + (j === 1 ? 0.6 * Math.sin(PI * k) * (Math.abs(a.d[2] - b.d[2]) > 1 ? 1 : 0) : 0))) }; };
  const onoFrame = (u) => { const q = onoOf(u), wA = maki.whereAt(u), d = Nin.dirStage(wA, q.d); return { p: Nin.stage(wA, q.p), z: d, y: Nin.dirStage(wA, unit([0, q.d[2], -q.d[1]])) }; }, onoTe = (side) => (u) => { const f = onoFrame(u), slide = side === 'R' ? 0.15 : -0.05; return { ...nigiru(side, f.p.map((v, i) => v + slide * f.z[i]), f.z, Nin.dirStage(maki.whereAt(u), [side === 'R' ? 0.8 : -0.8, -0.3, 0])) }; };
  const waru = []; // [割れる時刻, 次の丸太を据える時刻]
  onoAt.push([-5, KAMAE]);
  ono.keys[0].at = { on: onoFrame };
  maki.keys.R[0].v = onoTe('R');
  maki.keys.L[0].v = onoTe('L');
  const utsu = (t0) => {
    onoAt.push([t0, KAMAE], [t0 + 0.95, AGE], [t0 + 1.12, AGE], [t0 + 1.36, UTSU, 0, (k) => Math.max(0, Math.min(1, k)) ** 1.8], [t0 + 1.7, UTSU], [t0 + 2.3, KAMAE]);
    maki.trunk(t0, 0.9, { lean: -0.12, curl: -0.03 });
    maki.trunk(t0 + 1.12, 0.26, { lean: 0.44, curl: 0.1 }, { ease: (k) => k * k });
    maki.pose(t0 + 1.12, 0.26, { hip: [0, 0.7, -0.06], pelvis: 0.2 });
    maki.look(t0 + 0.1, 0.6, [0, 0.5, 0]);
    maki.trunk(t0 + 1.75, 0.6, { lean: 0.22, curl: 0.06 });
    maki.pose(t0 + 1.75, 0.6, 'sugu');
    return t0 + 2.4;
  };
  const ippon = (t0) => {
    let q = utsu(t0);
    q = utsu(q + 0.2);
    const W = q - 1.04;
    ((maki.oto.utsu ||= []).push(t0 + 1.36), (maki.oto.wari ||= []).push(W)); // 音: 1 打ちめは食い込むだけ、2 打ちめで割れる
    // 斧を左の手に提げ、割れた薪を右の山へ放り、次の丸太を据える
    const SAGE = { p: [0.27, 0.72, 0.1], d: unit([0.05, -0.75, 0.6]) };
    onoAt.push([q, KAMAE], [q + 0.6, SAGE]);
    maki.te('R', q, 0.4, 'waki');
    const H = [DAI[0] + 0.3, 0.12, DAI[2] + 0.36], hou = mono('maruta', { waru: true }, maki), R = (u) => { const c = maki.core(u); return { p: Nin.stage(c.where, c.R.p).map((v, i) => v - (i === 1 ? 0.17 : 0)), y: [0, 1, 0.1], z: [0, 0, 1] }; };
    maki.trunk(q + 0.3, 0.6, { lean: 1.05, curl: 0.2, twist: -0.3 });
    maki.pose(q + 0.3, 0.6, { hip: [0, 0.6, -0.12], pelvis: 0.45 });
    maki.look(q + 0.3, 0.5, [-0.3, 0.6, 0]);
    maki.hand('R', q + 0.3, 0.6, (u) => st([H[0], H[1] + 0.2 + yuka(H[0], H[2]), H[2]], [0, -0.9, -0.3], [0.8, 0, 0], 'kobushi'));
    hou.put(q + 0.9, { on: R });
    maki.trunk(q + 1.0, 0.6, { lean: 0.2, curl: 0.08, twist: -0.35 });
    maki.pose(q + 1.0, 0.6, 'sugu');
    maki.hand('R', q + 1.0, 0.5, { p: [-0.4, 0.92, 0.32], f: [-0.4, -0.3, 0.8], n: [0.8, 0.2, 0.3], hold: 'kobushi', pole: [-0.8, -0.6, 0.0] });
    hou.put(q + 1.55, { on: 'yuka', p: [YAMA[0] - 0.1, 0.5, YAMA[2] + 0.1], y: [0.2, 0.3, 1], z: [1, 0, 0], arc: 0.35 }, 0.55);
    hou.put(q + 3.4, null);
    const N = [MARU[0] + 0.04, 0, MARU[2] + 0.19], maru = mono('maruta', { seed: 9 }, maki);
    maki.look(q + 1.7, 0.5, [-0.7, 0.5, 0]);
    maki.trunk(q + 1.7, 0.7, { lean: 0.8, curl: 0.16, twist: -0.6 });
    maki.pose(q + 1.7, 0.7, { hip: [0, 0.6, -0.12], pelvis: 0.45 });
    maki.hand('R', q + 1.7, 0.7, () => st([N[0], 0.3 + yuka(N[0], N[2]), N[2] - 0.02], [0.3, -0.85, 0], [0, 0, 0.9], 'kobushi'));
    maru.put(q + 2.4, { on: (u) => { const c = maki.core(u); return { p: Nin.stage(c.where, c.R.p).map((v, i) => v - (i === 1 ? 0.3 : 0)), y: [0, 1, 0], z: [0, 0, 1] }; } });
    maki.trunk(q + 2.5, 0.8, { lean: 1.02, curl: 0.14, twist: 0 });
    maki.pose(q + 2.5, 0.7, { hip: [0, 0.72, -0.08], pelvis: 0.3 });
    maki.pose(q + 3.5, 0.6, 'sugu');
    maki.look(q + 2.5, 0.5, [0, 0.6, 0]);
    maki.hand('R', q + 2.5, 0.85, () => st([DAI[0] + 0.07, 0.62 + yuka(DAI[0], DAI[2]), DAI[2] + 0.02], [-0.2, -0.6, -0.7], [-0.6, 0, 0.6], 'kobushi'));
    maru.put(q + 3.4, null);
    waru.push([W, q + 3.4]);
    maki.trunk(q + 3.5, 0.6, { lean: 0.22, curl: 0.06 });
    onoAt.push([q + 3.3, SAGE], [q + 4.0, KAMAE]);
    maki.hand('R', q + 3.5, 0.5, onoTe('R'));
    maki.look(q + 3.5, 0.5, [0, 0.45, 0]);
    return q + 4.2;
  };
  let k = 0.8;
  for (let n = 0; n < 9 && k < LEN - 11; n++) {
    k = ippon(k) + 0.3;
    if (n % 3 === 2) {
      // 腰をたたいて、ひと息
      maki.trunk(k, 0.8, { lean: -0.1, curl: -0.04 });
      maki.look(k, 0.7, [0.3, -0.15, 0]);
      maki.trunk(k + 2.2, 0.8, { lean: 0.22, curl: 0.06 });
      maki.look(k + 2.2, 0.7, [0, 0.45, 0]);
      k += 3.2;
    }
  }
  wari.shape = (u) => { const q = waru.find(([a, b]) => u >= a && u < b); return { split: q ? smooth((u - q[0]) / 0.35) : 0 }; };
  for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of things) m.keys.sort((p, q) => p.t - q.t);
  onoAt.sort((p, q) => p[0] - q[0]);

  return { who, things, len: LEN, marks: { t, F0, SH, HAIRU, MIZU_END, k, s } };
}
/** 夕立のとき（people_shiro_goten_ame.js）: 外の水くみと薪割りは、台所の土間の口の内へ入る。中の人は、そのまま続ける。 */
export const ame = { yado: () => ({ mizu: { to: [-3.15, -0.55], a: -Math.PI / 2, via: [[-6.0, 0.2], [-4.6, 0.1]], okure: 0, modoru: 1.4 }, maki: { to: [-3.2, 1.5], a: -Math.PI / 2 - 0.2, via: [[-6.2, 1.2], [-4.6, 0.9]], okure: 0.6, modoru: 0 } }) };
