// 三の丸の屋敷（嘉永のころは侍屋敷）の、玄関の客と、井戸端の男たち（昼）。three.js に頼らない。
//
// もとにした記録: 三の丸の御殿の間取図の「御玄関」「御門」と式台、秋元図の腰掛と井戸。嘉永元年 10 月の普請願の図に、三の丸は「侍屋敷」。千貫門の内なので、井戸端で働くのも男だけ。だれが訪ね、何をしたかは演出。
//
// 玄関の筋（132 秒）: 忘れっぽい客。「頼もう」「どうれ」。書付を渡し、式台に腰を掛けて茶をよばれ、返書を懐に、供を連れて帰りかける。扇を置き忘れて呼び止められ、額を打って笑う。また帰りかけて、肝心の用を思い出し、もう一度「頼もう」。
import { AGURA, KIZA, Mochi, Nin, SHAGAMU, furu, kakeru, kaoOf, smooth, te, unit } from './people_shiro_goten_kata.js';
import { ido } from './people_shiro_goten_ido.js';
import { jimen } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';
import { houkiOf, houkiTe } from './people_shiro_goten_niwa.js';

const PI = Math.PI,
  HIGASHI = PI / 2,
  NISHI = -PI / 2,
  HOKU = PI,
  jimenNo = (x, z) => (jimen.at ? jimen.at(x, z) : 0),
  st = (p, f, n, hold = 'hira') => ({ stage: true, p, f, n, hold }),
  up = ([x, h, z]) => [x, jimenNo(x, z) + h, z],
  narabu = (who, things) => {
    for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
    for (const m of things) m.keys.sort((p, q) => p.t - q.t), m.opens.sort((p, q) => p.t - q.t);
  },
  FL = 0.7, SHIKI = 0.35, HASHI = 4.545, // 式台の、東の端
  MAE_X = HASHI + 0.5, // 式台の前に立つ所（屋根の下）
  CHUGEN = { hem: 0.34, suneiro: 0x2a3140, momo: null, sleeve: 0.13, sodeguchi: 0.1, bokuto: true, obi: 0x6a5a3a, hakimono: 'waraji' };
/** 御玄関と北どなりの部屋・式台・腰掛の床の高さ（原点は、御玄関の東の口のまん中。+x が東の庭、+z が南）。 */
const yuka = (x, z) => (x > 0 && x < HASHI && Math.abs(z) < 2.28 ? SHIKI : x > -5.95 && x <= 0 && z > -9.1 && z < 4.6 ? FL + 0.035 : jimenNo(x, z) + (x > 11.2 && x < 16.2 && z > 3.33 && z < 6.4 ? 0.12 : 0));

export const genkan = (() => {
  const LEN = 132, MATSU = 7, LOOK = {
    kyaku: { seed: 0, gray: 0.3, cloth: 0x4a4650, haori: 0x2c3440, lower: 0x5a5648, stripe: 0x48453a, dai: true, sho: true, tabi: 0xe6e2d6, mon: true, wide: 1.06, fat: 1.12 },
    tori: { seed: 1, cloth: 0x3c4440, kataginu: 0x545f58, lower: 0x545f58, sho: true, ogi: true, tabi: 0xe9e5da, mon: true, h: 0.98, uchi: true },
    cha: { seed: 3, cloth: 0x4a5a58, lower: 0x4c4e5a, sho: true, tabi: 0x3a4a5e, h: 0.95, young: true, uchi: true },
    waka: { seed: 5, cloth: 0x3f5248, lower: 0x4a4f5c, dai: true, sho: true, tabi: 0x2f3a4a, hem: 0.66, suneiro: 0x2a3140, sleeve: 0.3 },
    chu: { seed: 2, gray: 0.4, cloth: 0x24344a, happi: 0xe0d6c0, ...CHUGEN, h: 0.95 },
  };
  let C = null;
  // 奥: 北どなりの部屋の、東寄りの隅（開けた境の、壁の陰。玄関の外からは見えない）
  const OKU_A = [-1.2, -6.6], OKU_C = [-1.7, -8.0], KUCHI_A = [[-3.2, -1.2], [-4.4, -3.5], [-4.35, -5.5]], KUCHI_C = [[-3.7, -5.9], [-3.55, -4.1], [-0.9, -1.55]];
  const make = () => {
    const who = {}, things = [], mono = (kind, y, opt = {}, at = null) => { const m = new Mochi(kind, at, opt, y); things.push(m); return m; }, MAE = [HASHI + 0.45, 0];
    const k = (who.kyaku = new Nin({ x: MAE[0], z: MAE[1], a: NISHI, shisei: 'sugu', yuka, haku: true, h: 1, karada: { lean: 0.02, curl: 0.03 }, kao: [0, 0, 0], R: te('momo'), L: te('momo', 'L') })),
      a = (who.tori = new Nin({ x: -3.4, z: 3.6, a: NISHI + 0.5, shisei: 'seiza', yuka, h: LOOK.tori.h })), c = (who.cha = new Nin({ x: OKU_C[0], z: OKU_C[1], a: NISHI, shisei: 'sugu', yuka, h: LOOK.cha.h, karada: { lean: 0.05, curl: 0.04 } })),
      ogi = mono('ogi', k, { seed: 1 }), fumi = mono('tegami', k), hen = mono('tegami', a), yu = mono('yunomi', c, { seed: 2 }), dai = mono('shirabon', c, { w: 0.24, l: 0.2 });
    const miru = (y, t, to, long = 0.55) => y.look(t, long, (s) => ({ to: kaoOf(to, s), max: 1.15 })), ryote = (y, dy = 0.0) => (u) => { const q = y.core(u), p = Nin.stage(q.where, q.R.p), r = Nin.stage(q.where, q.L.p), d = Nin.dirStage(q.where, [0, 0, 1]); return { p: p.map((v, i) => (v + r[i]) / 2 + (i === 1 ? dy : 0) + 0.03 * d[i]), y: [0, 1, 0], z: d }; },
      FUTOKORO = { p: [0.0, 1.13, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] }, SASAGE = { p: [-0.09, 1.16, 0.36], f: [0.2, 0.1, 1], n: [0.75, 0.65, -0.1], hold: 'hira', pole: [-0.8, -0.75, 0] };
    k.nugu(-1, 'ogi', true);
    ogi.keys[0].at = { on: 'R', who: k, flip: true };
    ogi.put(0.2, { on: 'R', who: k, flip: true });
    // ================================================================ 「頼もう」「どうれ」
    k.trunk(0.3, 0.6, { lean: -0.05, curl: -0.02 });
    k.look(0.3, 0.5, [0, -0.08, 0]);
    k.say(0.9, 2.5, { big: 0.95, rate: 2.4 });
    k.trunk(2.8, 0.6, { lean: 0.02, curl: 0.03 });
    k.look(2.8, 0.6, [0.12, 0, 0.06]); // 耳を澄ます
    a.look(1.6, 0.4, [1.0, 0, 0]);
    a.say(2.6, 3.9, { big: 0.8, rate: 2.2 });
    let t = a.tatsu(3.4, { long: 1.5, hands: 'momo' });
    t = a.yuku(t, [[-2.4, 2.2], [-0.9, 0.4], [HASHI - 0.75, 0.05]], { how: 'suri', v: 0.95, step: 0.42, end: HIGASHI });
    t = a.suwaru(t);
    k.look(6, 0.6, [0, 0.05, 0]);
    // 互いに礼
    const REI = t + 0.2;
    a.rei(REI, 'gyo', { down: 1.0, hold: 0.9, up: 1.2 });
    k.ritsurei(REI + 0.3, 0.42, { down: 0.9, hold: 0.6, up: 0.9, hands: 'RL', modosu: 'momo' });
    miru(k, REI + 3.2, a);
    miru(a, REI + 3.3, k);
    k.say(REI + 3.6, REI + 6.0, { big: 0.55 });
    a.look(REI + 5.0, 0.3, [0, 0.12, 0]);
    a.look(REI + 5.3, 0.4, [0, -0.12, 0]);
    // 扇を左へ持ち替え、懐の書付を出して渡す
    t = REI + 6.4;
    ogi.put(t, { on: 'L', who: k, flip: true }, 0.3);
    k.hand('L', t - 0.2, 0.4, { p: [0.14, 0.98, 0.26], f: [-0.4, -0.1, 0.9], n: [-0.6, 0.2, -0.5], hold: 'kobushi', pole: [0.9, -0.6, 0] });
    k.hand('R', t + 0.2, 0.6, FUTOKORO);
    fumi.put(t + 0.85, { on: 'R', who: k, off: [0, 0, 0.09] });
    k.look(t + 0.2, 0.5, [0, 0.4, 0]);
    k.hand('R', t + 0.95, 0.8, { p: [-0.05, 1.02, 0.5], f: [0.1, -0.1, 1], n: [0.4, 0.85, 0], hold: 'tsumami', pole: [-0.85, -0.7, 0] });
    k.trunk(t + 0.95, 0.8, { lean: 0.32, curl: 0.05 });
    miru(k, t + 1.2, a);
    const W1 = t + 2.3, tegW = (m, T) => (side) => (u) => { const f = m.frame(Math.min(u, T)), q = a.whereAt(u), kk = side === 'R' ? -1 : 1; return { stage: true, p: f.p.map((v, i) => v + kk * 0.05 * [Math.cos(q.a), 0, -Math.sin(q.a)][i] - 0.05 * [Math.sin(q.a), 0, Math.cos(q.a)][i]), f: Nin.dirStage(q, [-kk * 0.2, 0.1, 0.95]), n: Nin.dirStage(q, [-kk * 0.7, 0.7, 0]), hold: 'tsumami' }; };
    a.trunk(W1 - 1.0, 0.9, { lean: 0.36, curl: 0.05 });
    a.hand('R', W1 - 0.9, 0.85, tegW(fumi, W1)('R'));
    a.hand('L', W1 - 0.9, 0.85, tegW(fumi, W1)('L'));
    fumi.put(W1 + 0.05, { on: ryote(a, 0.01) }, 0.15);
    k.trunk(W1 + 0.2, 0.7, { lean: 0.03, curl: 0.03 });
    k.te('R', W1 + 0.2, 0.7, 'momo');
    a.trunk(W1 + 0.2, 0.8, { lean: 0.06, curl: 0.03 });
    a.hand('RL', W1 + 0.2, 0.8, SASAGE);
    a.say(W1 + 0.8, W1 + 2.0, { big: 0.45 });
    // 取次は、書付を捧げて奥へ
    t = a.tatsu(W1 + 2.2, { hands: null, long: 1.6 });
    t = a.turn(t, NISHI - 0.05, 1.1);
    a.trunk(t, 0.4, a.todoku({ lean: 0.05, curl: 0.03 }));
    t = toru(a, t, [[-0.6, 0.35], ...KUCHI_A, OKU_A], { v: 1.0, step: 0.43, r: 0.8 });
    a.kakure(t, t + MATSU);
    fumi.put(t, null);
    const NAKA = t;
    // ================================================================ 客は、庭をながめ、式台に腰を掛ける。若侍が茶を出す
    t = k.turn(W1 + 4, 0.35, 1.0);
    k.look(t, 0.7, [0.3, -0.1, 0]);
    k.trunk(t, 0.8, { lean: -0.05, curl: -0.02 });
    k.look(t + 1.6, 1.0, [-0.4, -0.06, 0]);
    t = k.turn(t + 3.0, HIGASHI, 0.9);
    const KAKE = kakeru(SHIKI - 0.02, 0.3, 0.13);
    k.pose(t, 0.95, KAKE);
    k.shift(t, 0.95, [k.x - 0.68, k.z - 0.0], { feet: false, ease: smooth });
    for (const [sd, s] of [['R', -1], ['L', 1]]) k.place(t, 0.6, sd, { x: MAE[0] - 0.38, z: -s * 0.13, a: HIGASHI + s * 0.2 }, { toe: 0.1 });
    k.trunk(t, 0.5, { lean: 0.42, curl: 0.06 });
    k.trunk(t + 0.6, 0.6, { lean: 0.06, curl: 0.05 });
    const HZ = { p: [-0.19, 0.5, 0.22], f: [0.4, -0.35, 0.85], n: [0.25, -0.9, -0.3], free: true, pole: [-1, 0.1, -0.25] };
    k.hand('RL', t + 0.3, 0.7, HZ);
    k.sori(t, 0.7, 0.5);
    // 扇は、右のわき（式台の上）へ
    const OG = [HASHI - 0.12, SHIKI + 0.012, 0.42];
    k.hand('L', t + 1.2, 0.5, { p: [0.03, 0.9, 0.34], f: [-0.4, -0.1, 0.9], n: [-0.4, 0.3, -0.7], hold: 'kobushi', pole: [0.9, -0.6, 0] });
    k.hand('R', t + 1.3, 0.5, { p: [-0.03, 0.88, 0.34], f: [0.4, -0.1, 0.9], n: [0.4, 0.3, -0.7], hold: 'kobushi', pole: [-0.9, -0.6, 0] });
    ogi.put(t + 1.8, { on: 'R', who: k, flip: true }, 0.15);
    k.hand('R', t + 1.95, 0.7, st([OG[0], OG[1] + 0.03, OG[2]], [0.3, -0.5, 0.7], [0, -1, 0]));
    k.look(t + 1.8, 0.5, [-0.7, 0.5, 0]);
    k.trunk(t + 1.8, 0.6, { lean: 0.12, curl: 0.05, roll: -0.12 });
    ogi.put(t + 2.65, { on: 'yuka', p: OG, y: [1, 0, 0.15], z: [0, 1, 0] });
    k.hand('RL', t + 2.8, 0.7, HZ);
    k.trunk(t + 2.8, 0.7, { lean: 0.06, curl: 0.05 });
    k.look(t + 2.8, 0.7, [0.2, 0.0, 0]);
    const KOSHI = t;
    // 若侍: 茶を捧げて出る
    const C0 = KOSHI - 7.2;
    c.kakure(-1, C0);
    c.hand('RL', C0 - 0.2, 0.1, SASAGE);
    dai.keys[0].at = { on: ryote(c, 0.0) };
    yu.keys[0].at = { on: ryote(c, 0.012) };
    c.trunk(C0, 0.4, c.todoku({ lean: 0.05, curl: 0.04 }));
    c.look(C0, 0.4, [0, 0.15, 0]);
    let s = toru(c, C0, [...KUCHI_C, [HASHI - 0.72, -0.62]], { v: 0.88, step: 0.38, r: 0.7, end: HIGASHI - 0.35 });
    s = c.suwaru(s, { hands: false, long: 1.5 });
    const CH = [HASHI - 0.22, SHIKI, -0.4];
    c.trunk(s, 0.8, { lean: 0.84, curl: 0.12 });
    c.look(s, 0.6, [0, 0.55, 0]);
    c.hand('R', s, 0.8, st([CH[0] - 0.04, SHIKI + 0.06, CH[2] + 0.12], [0.9, -0.3, -0.1], [0, 0.4, -0.9]));
    c.hand('L', s, 0.8, st([CH[0] - 0.04, SHIKI + 0.06, CH[2] - 0.12], [0.9, -0.3, 0.1], [0, 0.4, 0.9]));
    dai.put(s + 0.8, { on: 'yuka', p: CH, z: [1, 0, 0] }, 0.15);
    yu.put(s + 0.8, { on: 'yuka', p: [CH[0], SHIKI + 0.012, CH[2]] }, 0.15);
    s = c.rei(s + 1.1, 'gyo', { down: 0.8, hold: 0.6, up: 0.9 });
    k.look(s - 2.2, 0.5, [0.95, 0.2, 0]);
    k.trunk(s - 1.4, 0.5, { lean: 0.2, curl: 0.05 });
    k.trunk(s - 0.6, 0.6, { lean: 0.06, curl: 0.05 });
    c.pose(s + 0.2, 0.4, KIZA);
    // 客は、左の手で茶を取り、ふうと吹いて、ひと口。うまそうに息をつく
    t = s;
    k.look(t, 0.5, [0.8, 0.5, 0]);
    k.trunk(t, 0.6, { lean: 0.16, curl: 0.06, twist: 0.4 });
    k.hand('L', t, 0.7, st([CH[0] + 0.01, SHIKI + 0.055, CH[2] + 0.04], [-0.3, -0.5, -0.8], [0.4, 0, -0.8], 'kobushi'));
    yu.put(t + 0.75, { on: (u) => { const q = k.core(u), p = Nin.stage(q.where, q.L.p), nomu = smooth((u - NOMU) / 0.6) * smooth((NOMU + 2.2 - u) / 0.6); return { p: [p[0], p[1] - 0.03, p[2]].map((v, i) => v - 0.02 * Nin.dirStage(q.where, [1, 0, 0])[i]), y: Nin.dirStage(q.where, unit([0, 1, -0.55 * nomu])), z: [0, 0, 1] }; } });
    const NOMU = t + 3.4;
    k.trunk(t + 0.9, 0.7, { lean: 0.05, curl: 0.05, twist: 0 });
    k.hand('L', t + 0.9, 0.8, { p: [0.05, 1.1, 0.27], f: [-0.75, 0.15, 0.4], n: [-0.4, 0.2, -0.9], hold: 'kobushi', pole: [0.9, -0.7, 0] });
    k.hand('R', t + 1.0, 0.8, { p: [-0.05, 1.06, 0.27], f: [0.75, 0.15, 0.4], n: [0.3, 0.9, -0.2], hold: 'hira', pole: [-0.9, -0.7, 0] });
    k.look(t + 1.0, 0.6, [0, 0.35, 0]);
    k.aku(t + 2.0, t + 3.0, 0.2);
    k.hand('L', NOMU, 0.7, { p: [0.045, 1.35, 0.185], f: [-0.75, 0.2, 0.2], n: [-0.4, 0.2, -0.9], hold: 'kobushi', pole: [0.9, -0.5, 0] });
    k.hand('R', NOMU, 0.7, { p: [-0.045, 1.31, 0.185], f: [0.75, 0.2, 0.2], n: [0.3, 0.9, -0.2], hold: 'hira', pole: [-0.9, -0.5, 0] });
    k.look(NOMU, 0.6, [0, -0.02, 0]);
    k.hand('L', NOMU + 2.0, 0.8, { p: [0.05, 0.98, 0.27], f: [-0.75, 0.15, 0.4], n: [-0.4, 0.2, -0.9], hold: 'kobushi', pole: [0.9, -0.7, 0] });
    k.hand('R', NOMU + 2.0, 0.8, { p: [-0.05, 0.94, 0.27], f: [0.75, 0.15, 0.4], n: [0.3, 0.9, -0.2], hold: 'hira', pole: [-0.9, -0.7, 0] });
    k.look(NOMU + 2.2, 0.8, [0.1, -0.12, 0]);
    k.aku(NOMU + 3.0, NOMU + 4.2, 0.3);
    k.trunk(NOMU + 3.0, 0.9, { lean: 0.1, curl: 0.08 });
    // ================================================================ 返書
    const DE = NAKA + MATSU;
    a.te('RL', NAKA + 0.5, 0.3, 'momo');
    a.turn(NAKA + 0.5, NISHI, 1.0);
    a.hand('RL', DE - 1, 0.3, SASAGE);
    hen.put(DE - 0.5, { on: ryote(a, 0.01) });
    a.trunk(DE, 0.4, a.todoku({ lean: 0.05, curl: 0.03 }));
    t = toru(a, DE, [...[...KUCHI_A].reverse(), [-0.6, 0.3], [HASHI - 0.72, 0.2]], { v: 1.0, step: 0.43, r: 0.8, end: HIGASHI });
    t = a.suwaru(t, { hands: false });
    // 客は、茶を戻して、立って受ける
    const TATSU = t - 2.8;
    k.trunk(TATSU - 1.2, 0.6, { lean: 0.16, curl: 0.06, twist: 0.4 });
    k.look(TATSU - 1.2, 0.5, [0.8, 0.45, 0]);
    k.hand('L', TATSU - 1.2, 0.7, st([CH[0] + 0.01, SHIKI + 0.055, CH[2] + 0.04], [-0.3, -0.5, -0.8], [0.4, 0, -0.8], 'kobushi'));
    k.hand('R', TATSU - 1.2, 0.7, HZ);
    yu.put(TATSU - 0.45, { on: 'yuka', p: [CH[0], SHIKI + 0.012, CH[2]] }, 0.12);
    k.hand('L', TATSU - 0.32, 0.45, HZ);
    k.trunk(TATSU, 0.5, { lean: 0.44, curl: 0.06, twist: 0 });
    k.pose(TATSU + 0.1, 0.85, 'sugu');
    k.shift(TATSU + 0.1, 0.85, [MAE[0] - 0.38, 0], { feet: false, ease: smooth });
    k.te('RL', TATSU + 0.4, 0.7, 'momo');
    k.sori(TATSU, 0.6, 0);
    k.trunk(TATSU + 0.7, 0.6, { lean: 0.04, curl: 0.03 });
    let r = k.walk(TATSU + 1.0, [MAE], { v: 0.6, step: 0.32, toe: 0.1 });
    r = k.turn(r, NISHI, 0.9);
    miru(k, r - 0.4, a);
    const W2 = Math.max(t + 1.8, r + 1.0);
    a.trunk(W2 - 1.0, 0.9, { lean: 0.4, curl: 0.05 });
    a.hand('RL', W2 - 1.0, 0.9, { p: [-0.09, 1.3, 0.47], f: [0.2, 0.1, 1], n: [0.75, 0.65, -0.1], hold: 'hira', pole: [-0.8, -0.75, 0] });
    k.trunk(W2 - 0.9, 0.8, { lean: 0.5, curl: 0.06 });
    const uke = (side) => (u) => { const f = hen.frame(Math.min(u, W2)), q = k.whereAt(u), kk = side === 'R' ? -1 : 1; return { stage: true, p: f.p.map((v, i) => v + kk * 0.06 * [Math.cos(q.a), 0, -Math.sin(q.a)][i] - 0.06 * [Math.sin(q.a), 0, Math.cos(q.a)][i]), f: Nin.dirStage(q, [-kk * 0.2, -0.1, 0.95]), n: Nin.dirStage(q, [-kk * 0.7, 0.7, 0]), hold: 'tsumami' }; };
    k.hand('R', W2 - 0.85, 0.8, uke('R'));
    k.hand('L', W2 - 0.85, 0.8, uke('L'));
    hen.put(W2 + 0.05, { on: ryote(k, 0.012) }, 0.12);
    // 押しいただいて、懐へ
    k.trunk(W2 + 0.15, 0.7, { lean: 0.12, curl: 0.05 });
    k.hand('RL', W2 + 0.15, 0.7, { p: [-0.07, 1.44, 0.3], f: [0.15, 0.3, 0.95], n: [0.75, 0.65, -0.1], hold: 'hira', pole: [-0.85, -0.6, 0] });
    k.look(W2 + 0.3, 0.6, [0, 0.4, 0]);
    k.hand('RL', W2 + 1.7, 0.7, { p: [-0.06, 1.14, 0.2], f: [0.55, 0.15, 0.3], n: [0.5, 0, -0.9], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
    hen.put(W2 + 2.4, null);
    k.te('RL', W2 + 2.5, 0.6, 'momo');
    a.te('RL', W2 + 0.3, 0.7, 'hiza');
    a.trunk(W2 + 0.3, 0.8, { lean: 0.05, curl: 0.03 });
    a.rei(W2 + 2.4, 'gyo', { down: 0.9, hold: 1.3, up: 1.2 });
    t = k.ritsurei(W2 + 2.6, 0.42, { down: 0.8, hold: 0.6, up: 0.8, modosu: 'momo' });
    // ================================================================ 供 2 人: 腰掛で待つ
    const KX = [13.1, 13.95], KZ = 5.92, KOSHI2 = kakeru(0.41, 0.34, 0.13), za = (name, x) => { const y = (who[name] = new Nin({ x, z: KZ, a: HOKU, shisei: KOSHI2, h: LOOK[name].h ?? 1, yuka, haku: true, karada: { lean: 0.12, curl: 0.09 }, kao: [0, 0.06, 0], R: { ...HZ, p: [-0.19, 0.56, 0.23] }, L: { ...HZ, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] } })); for (const [sd, s2] of [['R', -1], ['L', 1]]) y.ashi[sd][0].to = { x: x - s2 * 0.13, z: KZ - 0.34 * y.h, a: HOKU + s2 * 0.25 }; y.sori(-1, 0.1, 0.5); return y; }, w = za('waka', KX[0]), b = za('chu', KX[1]);
    const SUWARI = { R: { ...HZ, p: [-0.19, 0.56, 0.23] }, L: { ...HZ, p: [0.19, 0.56, 0.23], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] } };
    const tatu = (y, q) => { y.trunk(q, 0.4, { lean: 0.46, curl: 0.07 }); y.pose(q + 0.1, 0.8, 'sugu'); y.shift(q + 0.1, 0.8, [y.x, y.z - 0.34 * y.h], { feet: false, ease: smooth }); y.trunk(q + 0.6, 0.6, { lean: 0.06, curl: 0.04 }); y.te('RL', q + 0.4, 0.6, 'waki'); y.sori(q, 0.6, 0); return q + 1; }, suwa = (y, q) => { y.pose(q, 0.9, KOSHI2); y.shift(q, 0.9, [y.x, y.z + 0.34 * y.h], { feet: false, ease: smooth }); y.trunk(q, 0.5, { lean: 0.42, curl: 0.08 }); y.trunk(q + 0.6, 0.6, { lean: 0.12, curl: 0.09 }); y.hand('R', q + 0.2, 0.75, SUWARI.R); y.hand('L', q + 0.2, 0.75, SUWARI.L); y.sori(q, 0.6, 0.5); return q + 1; };
    // 待つ間: 中間はうとうと。若党は、玄関のほうをうかがう
    w.look(4, 0.7, [0.85, 0.02, 0]);
    w.look(9, 0.8, [0, 0.06, 0]);
    b.look(3, 1.2, [0, 0.45, 0.06]);
    b.lids(3, 1, 0.9);
    b.trunk(3, 1.4, { lean: 0.16, curl: 0.16 });
    w.look(KOSHI + 1.5, 0.7, [0.85, 0.02, 0]);
    w.look(KOSHI + 4, 0.5, [-0.9, 0.08, 0]); // 「腰を落ち着けたぞ」と、相棒へ
    w.say(KOSHI + 4.4, KOSHI + 6.2, { big: 0.4 });
    b.lids(KOSHI + 4.8, 0.2, 0);
    b.look(KOSHI + 5.0, 0.3, [0.85, 0.04, 0]);
    b.trunk(KOSHI + 5.0, 0.5, { lean: 0.08, curl: 0.08 });
    b.look(KOSHI + 7, 0.7, [0, 0.1, 0]);
    b.trunk(KOSHI + 8, 0.9, { lean: 0.14, curl: 0.14 });
    w.look(KOSHI + 7, 0.7, [0.3, 0.05, 0]);
    // ================================================================ 客が帰りかける → 供が付く
    const KAERI = t + 0.3;
    t = k.turn(KAERI, HIGASHI, 1.1);
    const aruki = (y, q, pts, o = {}) => { y.trunk(q, 0.45, y.todoku({ lean: 0.06, curl: 0.04 })); for (const sd of 'RL') y.hand(sd, q, 0.45, furu(sd, 0.75)); y.look(q, 0.6, [0, 0.04, 0]); const e = toru(y, q, pts, o); y.te('RL', e - 0.3, 0.5, y === k ? 'momo' : 'waki'); y.trunk(e - 0.2, 0.5, { lean: 0.04, curl: 0.04 }); return e; };
    const YOBU = t + 7.4; // 呼び止める時刻
    t = aruki(k, t, [[9, -0.1], [13.6, -0.2]], { v: 1.05 });
    let w1 = tatu(w, KAERI + 1.4), b1 = tatu(b, KAERI + 1.7);
    w.look(KAERI + 0.9, 0.5, [0.8, 0.02, 0]);
    b.look(KAERI + 1.2, 0.4, [0.8, 0.02, 0]);
    w1 = aruki(w, w1, [[KX[0], 2.6], [KX[0] + 0.2, 1.4]], { v: 1.0, end: HOKU, r: 0.5 });
    b1 = aruki(b, b1, [[KX[1], 2.6], [KX[1] + 0.5, 1.7]], { v: 1.0, end: HOKU, r: 0.5 });
    // 取次が、忘れた扇に気づく
    a.look(YOBU - 3.4, 0.5, [-0.5, 0.45, 0]);
    a.brow(YOBU - 3.0, 0.3, 0.9);
    a.trunk(YOBU - 2.8, 0.7, { lean: 0.95, curl: 0.12, twist: -0.3 });
    a.hand('R', YOBU - 2.8, 0.8, st([OG[0], OG[1] + 0.03, OG[2]], [0.7, -0.6, -0.1], [0, -1, 0], 'tsumami'));
    const ogi2 = mono('ogi', a, { seed: 1 });
    ogi.put(YOBU - 2.0, null);
    ogi2.put(YOBU - 2.0, { on: 'R', who: a, flip: true });
    a.trunk(YOBU - 1.8, 0.6, { lean: 0.04, curl: 0.02, twist: 0 });
    a.hand('R', YOBU - 1.8, 0.6, { p: [-0.26, 1.32, 0.34], f: [0, 0.6, 0.8], n: [0.5, 0.2, 0.8], hold: 'kobushi', pole: [-0.9, -0.5, 0] });
    miru(a, YOBU - 1.6, k, 0.4);
    a.say(YOBU, YOBU + 1.8, { big: 0.9, rate: 3.4 });
    // 客が立ち止まり、振り向いて、額を打つ
    t = Math.max(t, YOBU + 1.0);
    k.look(t - 0.4, 0.4, [0.9, 0, 0]);
    t = k.turn(t, NISHI, 1.0);
    k.hand('R', t, 0.4, { p: [-0.13, 1.1, 0.26], f: [0.5, 0.2, 0.7], n: [0.3, -0.7, -0.5], hold: 'hira', pole: [-0.9, -0.6, 0] }); // 腰と懐をさぐる
    k.brow(t, 0.3, 0.9);
    k.hand('R', t + 0.7, 0.35, { p: [-0.075, 1.56, 0.2], f: [0.75, 0.6, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.95, -0.3, 0.1] });
    k.hand('R', t + 1.05, 0.1, { p: [-0.06, 1.52, 0.128], f: [0.75, 0.6, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.95, -0.3, 0.1] }); // ぴしゃり
    (k.oto.hitai ||= []).push(t + 1.15); // 音
    k.look(t + 1.1, 0.2, [0, 0.16, 0]);
    k.laugh(t + 1.4, t + 3.0, 0.8);
    k.te('R', t + 2.2, 0.6, 'momo');
    k.brow(t + 1.6, 0.4, 0);
    k.look(t + 2.2, 0.5, [0, 0.0, 0]);
    // 供は、顔を見合わせて、肩を落とす
    w.look(t + 1.2, 0.5, [-0.9, 0.05, 0]);
    b.look(t + 1.4, 0.5, [0.9, 0.05, 0]);
    for (const y of [w, b]) (y.trunk(t + 2.4, 0.4, { lean: 0.0, curl: 0.0 }), y.trunk(t + 3.0, 0.8, { lean: 0.12, curl: 0.12 }));
    b.say(t + 3.4, t + 4.6, { big: 0.35 });
    let w2 = aruki(w, w.turn(t + 5.0, 0, 0.9), [[KX[0], 3.0], [KX[0], KZ - 0.34]], { v: 0.95, r: 0.4 }), b2 = aruki(b, b.turn(t + 5.3, 0, 0.9), [[KX[1], 3.0], [KX[1], KZ - 0.34 * b.h]], { v: 0.95, r: 0.4 });
    w2 = suwa(w, w.turn(w2, HOKU, 0.9));
    b2 = suwa(b, b.turn(b2, HOKU, 0.9));
    w.look(w2, 0.6, [0, 0.06, 0]);
    b.look(b2, 0.6, [0, 0.06, 0]);
    // 客は戻って、扇を受け、笑い合う
    t = aruki(k, t + 3.0, [[9, -0.05], MAE], { v: 1.25, end: NISHI });
    const W3 = t + 1.2;
    a.trunk(W3 - 1.0, 0.8, { lean: 0.44, curl: 0.05 });
    a.hand('R', W3 - 1.0, 0.9, { p: [0.07, 1.42, 0.45], f: [0.15, 0.25, 0.95], n: [0.5, 0.8, 0], hold: 'kobushi', pole: [-0.85, -0.7, 0] });
    k.trunk(W3 - 0.8, 0.7, { lean: 0.46, curl: 0.06, twist: 0.12 });
    k.hand('R', W3 - 0.8, 0.75, (u) => { const f = ogi2.frame(Math.min(u, W3)); return f ? { stage: true, p: f.p.map((v, i) => v + 0.12 * f.y[i]), f: [-0.9, 0.1, -0.2], n: [0, 0.6, 0.8], hold: 'tsumami' } : te('momo'); });
    ogi2.put(W3 + 0.05, null);
    ogi.put(W3 + 0.05, { on: 'R', who: k, flip: true });
    k.trunk(W3 + 0.2, 0.6, { lean: 0.03, curl: 0.03, twist: 0 });
    k.hand('R', W3 + 0.2, 0.7, { p: [-0.12, 1.0, 0.3], f: [0.4, 0.1, 0.9], n: [0.6, 0.2, -0.6], hold: 'kobushi', pole: [-0.9, -0.6, 0] });
    a.te('R', W3 + 0.3, 0.7, 'hiza');
    a.trunk(W3 + 0.3, 0.7, { lean: 0.05, curl: 0.03 });
    k.laugh(W3 + 0.6, W3 + 2.4, 0.7);
    a.laugh(W3 + 1.0, W3 + 2.2, 0.25);
    a.rei(W3 + 2.4, 'gyo', { down: 0.8, hold: 0.8, up: 1.0 });
    t = k.ritsurei(W3 + 2.5, 0.36, { down: 0.7, hold: 0.5, up: 0.7, hands: 'L', modosu: 'momo' });
    // 取次は奥へ。客は帰りかけて 3 歩、はたと止まる
    let e = a.tatsu(t + 0.6, { long: 1.5, hands: 'momo' });
    e = a.turn(e, NISHI, 1.0);
    e = a.yuku(e, [[-0.6, 0.3], [-2.4, 2.0], [-3.4, 3.6]], { how: 'suri', v: 1.0, step: 0.42, end: NISHI + 0.5 });
    a.suwaru(e);
    t = k.turn(t + 0.3, HIGASHI, 1.0);
    k.trunk(t, 0.4, k.todoku({ lean: 0.05, curl: 0.04 }));
    k.hand('L', t, 0.4, furu('L', 0.7));
    t = toru(k, t, [[MAE[0] + 2.6, 0]], { v: 1.0 });
    k.te('L', t - 0.2, 0.4, 'momo');
    k.look(t, 0.4, [0, 0.15, 0.14]); // はて
    k.brow(t, 0.4, 0.7);
    k.hand('R', t + 0.4, 0.6, { p: [-0.05, 1.3, 0.24], f: [0.5, 0.5, 0.5], n: [0.4, 0, -0.9], hold: 'kobushi', pole: [-0.9, -0.6, 0] }); // 扇の先で、あごをつつく
    k.look(t + 2.4, 0.2, [0, -0.06, 0]);
    k.brow(t + 2.4, 0.2, 1);
    k.hand('R', t + 2.5, 0.35, { p: [-0.02, 1.02, 0.32], f: [0.8, 0.1, 0.5], n: [0.2, -0.9, 0], hold: 'kobushi', pole: [-0.9, -0.6, 0] });
    k.hand('L', t + 2.2, 0.4, { p: [0.05, 0.96, 0.32], f: [-0.7, 0.1, 0.6], n: [-0.1, 0.95, 0], hold: 'hira', pole: [0.9, -0.6, 0] }); // 手のひらを、扇でぽんと打つ
    k.brow(t + 3.2, 0.5, 0);
    k.te('L', t + 3.4, 0.5, 'momo');
    k.te('R', t + 3.4, 0.6, 'momo');
    t = k.turn(t + 3.3, NISHI, 1.0);
    k.trunk(t, 0.4, k.todoku({ lean: 0.05, curl: 0.04 }));
    t = toru(k, t, [MAE], { v: 1.1, end: NISHI });
    k.trunk(t, 0.5, { lean: 0.02, curl: 0.03 });
    k.look(t, 0.5, [0, 0, 0]);
    const MODORU = t;
    // 若侍が、茶を下げる
    const SAGE = W3 + 4.4 + 7;
    c.pose(TATSU + 3.6, 0.4, 'seiza');
    s = c.rei(TATSU + 4, 'so', { down: 0.7, hold: 1.2, up: 0.8 });
    c.trunk(SAGE - 9, 0.8, { lean: 0.84, curl: 0.12 });
    c.look(SAGE - 9, 0.6, [0, 0.55, 0]);
    c.hand('R', SAGE - 9, 0.8, st([CH[0] - 0.04, SHIKI + 0.06, CH[2] + 0.12], [0.9, -0.3, -0.1], [0, 0.4, -0.9]));
    c.hand('L', SAGE - 9, 0.8, st([CH[0] - 0.04, SHIKI + 0.06, CH[2] - 0.12], [0.9, -0.3, 0.1], [0, 0.4, 0.9]));
    dai.put(SAGE - 8.1, { on: ryote(c, 0.0) }, 0.2);
    yu.put(SAGE - 8.1, { on: ryote(c, 0.012) }, 0.2);
    c.hand('RL', SAGE - 8, 0.8, SASAGE);
    c.trunk(SAGE - 8, 0.8, { lean: 0.05, curl: 0.03 });
    c.look(SAGE - 7.8, 0.6, [0, 0.15, 0]);
    s = c.tatsu(SAGE - 7, { hands: null, long: 1.5 });
    s = c.turn(s, NISHI, 1.0);
    c.trunk(s, 0.4, c.todoku({ lean: 0.05, curl: 0.04 }));
    s = toru(c, s, [...[...KUCHI_C].reverse(), OKU_C], { v: 1.0, step: 0.4, r: 0.7 });
    c.kakure(s, LEN + 1);
    c.shift(s + 0.2, 0.1, OKU_C, { yaw: NISHI });
    narabu(who, things);

    return { who, things, len: LEN, marks: { REI, W1, NAKA, KOSHI, NOMU, TATSU, W2, KAERI, YOBU, W3, MODORU, w2, b2, e, s } };
  };
  /** 夕立のとき（people_shiro_goten_ame.js）: 場ごと手を止める。庭に出ていた客は、式台の屋根の下へ、供は腰掛へ戻って待つ。 */
  const ame = {
    tomeru: true,
    yado: (K, g, u) => {
      const soto = (k) => K.who[k].whereAt(u), out = {}, k = soto('kyaku');
      if (k.x > MAE_X) out.kyaku = { to: [MAE_X - 0.1, -1.0], a: HIGASHI };
      for (const [n, x] of [['waka', 13.1], ['chu', 13.95]]) if (soto(n).z < 5.2) out[n] = { to: [x, 5.0], a: HOKU };
      return out;
    },
  };
  return { LOOK, ORDER: Object.keys(LOOK), ame, cast: () => (C ??= make()) };
})();

// ================================================================ 井戸端（64 秒）
/** 筋: 1 人が水をくんで、たらいへあける。1 人が青菜を洗い、振って水を切る。年寄りは縁の端で豆の莢をむき、口を出す。1 人は井戸のまわりを掃く。 */
export const katte = (() => {
  const SHIGOTO = { hem: 0.4, suneiro: 0x2b3240, momo: 0x2b3240, sleeve: 0.08, sodeguchi: 0.16, hakimono: 'waraji' }, LEN = 41 * 1.55, // 掃く手（1 払い 1.55 秒）が、ちょうど切れる長さ
    LOOK = {
      kumu: { seed: 4, cloth: 0x33444c, ...SHIGOTO, obi: 0x6a5a40, wide: 1.04 },
      arau: { seed: 5, cloth: 0x4a4a3a, ...SHIGOTO, obi: 0x39424e, h: 0.97 },
      mame: { seed: 0, gray: 0.9, cloth: 0x4c4440, sleeve: 0.2, sodeguchi: 0.08, hem: 0.5, suneiro: 0x3a3f48, obi: 0x5a4a38, h: 0.92 },
      haku: { seed: 2, cloth: 0x3a4238, ...SHIGOTO, kaburi: 'hokkamuri', hair: 'bald', h: 0.98 },
    }, memo = new WeakMap();
  const make = (g) => {
    const who = {}, things = [], put = (kind, y, opt, p, z) => { const m = new Mochi(kind, p && { on: () => ({ p: up(p), y: [0, 1, 0], z }) }, opt, y); things.push(m); return m; }, [ix, iz] = g.ido;
    // ---- くむ人: 井戸の南に立つ。たらいは、その左
    const k = (who.kumu = new Nin({ x: ix, z: iz + 0.98, a: HOKU, shisei: 'sugu', yuka: jimenNo, haku: true, karada: { lean: 0.3, curl: 0.08 }, kao: [0, 0.6, 0] })), I = ido(k, things, g.ido, [0, 0, 1], jimenNo), T = [ix - 0.62, 0, iz + 1.12];
    const tarai = put('tarai', k, {}, T, [0, 0, 1]), NAGARE = () => up([T[0] + 0.2, 0.02, T[2] - 0.08]);
    let t = I.kumu(0.8, NAGARE, -1);
    // ひと息ついて、洗う人と話す
    k.look(t, 0.6, [0.75, 0.3, 0]);
    k.say(t + 0.4, t + 2.2, { big: 0.5 });
    k.trunk(t, 0.8, { lean: 0.02, curl: 0.03 });
    k.hand('RL', t + 0.2, 0.7, { p: [-0.2, 0.96, -0.02], f: [0.5, -0.4, 0.5], n: [0.5, 0.2, -0.6], hold: 'hira', pole: [-1, 0, -0.5] }); // 腰に手
    k.trunk(t + 5.4, 0.7, { lean: 0.3, curl: 0.08 });
    k.te('RL', t + 5.0, 0.5, 'waki');
    t = I.kumu(t + 6.6, NAGARE, -1);
    k.look(t, 0.6, [-0.9, 0.05, 0]); // 縁の年寄りに、言い返す
    k.trunk(t, 0.7, { lean: 0.04, curl: 0.03 });
    k.say(t + 3.0, t + 4.6, { big: 0.6 });
    k.laugh(t + 5, t + 6.6, 0.7);
    k.hand('R', t + 2.8, 0.5, { p: [-0.24, 1.18, 0.34], f: [-0.2, 0.7, 0.7], n: [0.2, 0.7, -0.7], hold: 'hira', pole: [-0.9, -0.6, 0] });
    k.te('R', t + 5, 0.6, 'waki');
    const KOTAE = t;
    t = I.kumu(Math.max(t + 8.5, 43), NAGARE, -1);
    k.trunk(LEN - 1, 0.8, { lean: 0.3, curl: 0.08 });
    k.look(LEN - 1, 0.8, [0, 0.6, 0]);
    // ---- 洗う人: たらいの南に、しゃがむ
    const a = (who.arau = new Nin({ x: T[0] - 0.05, z: T[2] + 0.62, a: HOKU, shisei: SHAGAMU, h: LOOK.arau.h, yuka: jimenNo, haku: true, karada: { lean: 0.98, curl: 0.22 }, kao: [0, 0.6, 0] })), kago = [T[0] + 0.52, 0, T[2] + 0.5], zaru = [T[0] - 0.62, 0, T[2] + 0.48];
    put('nikago', a, { goods: 'na' }, kago, [0, 0, 1]);
    put('zaru', a, { goods: 'na' }, zaru, [0, 0, 1]);
    const SOU = 10.4, arau = (k0, t0) => (u) => { const v = u - t0, w = v * 6.4 + (k0 > 0 ? 0 : 1.6); return st(up([T[0] - k0 * 0.07 + 0.03 * Math.sin(w), 0.21 + 0.03 * Math.sin(w * 0.5), T[2] + 0.05 + 0.05 * Math.cos(w)]), [k0 * 0.35, -0.75, -0.6], [-k0 * 0.8, -0.2, 0], 'kobushi'); };
    for (let n = 0; n < 6; n++) {
      // かごから 1 株 → 洗う → 振って水を切る → ざるへ
      const t0 = 0.2 + n * SOU, na = put('na', a, {}, null, null), R = (u) => { const q = a.core(u), w = smooth((u - t0 - 8.9) / 0.4), m = Nin.stage(q.where, q.R.p), l = Nin.stage(q.where, q.L.p), v = u - t0 - 7.2, f = v > 0 && v < 1.6 ? Math.sin(v * 12) : 0; return { p: m.map((c, i) => c + (l[i] - c) * w), y: Nin.dirStage(q.where, unit([0.1, -0.35 + 0.35 * f, 0.9])), z: Nin.dirStage(q.where, [0, 1, 0]) }; };
      a.hand('R', t0, 0.8, () => st(up([kago[0] - 0.1, 0.32, kago[2] - 0.02]), [0.6, -0.7, -0.2], [0, -0.4, -0.8], 'kobushi'));
      a.hand('L', t0 + 0.15, 0.5, { p: [0.13, 0.44, 0.26], f: [-0.4, -0.3, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [1, 0, -0.3] });
      a.look(t0, 0.5, [-0.6, 0.5, 0]);
      a.trunk(t0, 0.7, { lean: 0.6, curl: 0.16, twist: -0.4 });
      na.put(t0 + 0.8, { on: R });
      a.trunk(t0 + 1.0, 0.7, { lean: 0.98, curl: 0.22, twist: 0 });
      a.look(t0 + 1.0, 0.5, [0, 0.6, 0]);
      (a.oto.arau ||= []).push(...[0, 1, 2, 3, 4].map((i) => t0 + 1.9 + (i * 2 * Math.PI) / 6.4)); // 音: たらいの中で、もみ洗う
      a.hand('R', t0 + 1.2, 0.7, arau(-1, t0));
      a.hand('L', t0 + 1.2, 0.7, arau(1, t0));
      a.trunk(t0 + 6.6, 0.6, { lean: 0.5, curl: 0.14 });
      a.hand('R', t0 + 6.5, 0.6, (u) => { const v = u - t0 - 7.2, f = v > 0 && v < 1.6 ? Math.sin(v * 12) : 0; return st(up([T[0] + 0.02, 0.5 + 0.06 * f, T[2] + 0.2]), [0.2, -0.3, -0.9], [0.8, 0, 0.2], 'kobushi'); });
      a.hand('L', t0 + 6.5, 0.6, { p: [0.13, 0.44, 0.26], f: [-0.4, -0.3, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [1, 0, -0.3] });
      // 左の手に持ち替えて、左のざるへ
      a.hand('L', t0 + 8.6, 0.35, () => st(up([T[0] - 0.06, 0.5, T[2] + 0.2]), [0.2, -0.3, -0.9], [-0.8, 0, 0.2], 'kobushi'));
      a.trunk(t0 + 9.1, 0.6, { lean: 0.6, curl: 0.16, twist: 0.4 });
      a.look(t0 + 9.0, 0.4, [0.6, 0.5, 0]);
      a.hand('L', t0 + 9.25, 0.6, () => st(up([zaru[0] + 0.1, 0.18, zaru[2] - 0.02]), [-0.5, -0.7, -0.3], [0.6, -0.4, 0], 'kobushi'));
      a.hand('R', t0 + 9.2, 0.5, { p: [-0.13, 0.44, 0.26], f: [0.4, -0.3, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, 0, -0.3] });
      na.put(t0 + 9.95, null);
    }
    const HIZA_L = { p: [0.13, 0.44, 0.26], f: [-0.4, -0.3, 0.8], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [1, 0, -0.3] }, HIZA_R = { ...HIZA_L, p: [-0.13, 0.44, 0.26], f: [0.4, -0.3, 0.8], pole: [-1, 0, -0.3] };
    a.hand('R', LEN - 0.7, 0.6, HIZA_R);
    a.hand('L', LEN - 0.7, 0.6, HIZA_L);
    a.keys.R[0].v = HIZA_R;
    a.keys.L[0].v = HIZA_L;
    a.trunk(LEN - 0.7, 0.6, { lean: 0.98, curl: 0.22 });
    a.look(LEN - 0.7, 0.6, [0, 0.6, 0]);
    tarai.shape = (u) => ({ nami: Math.sin(u * 6.4) });
    // ---- 縁の端の年寄り: 豆の莢をむく
    const E = g.en, m = (who.mame = new Nin({ x: E[0], z: E[1], a: E[2], shisei: AGURA, h: LOOK.mame.h, yuka: () => FL, karada: { lean: 0.22, curl: 0.2 }, kao: [0, 0.5, 0] })), MU = LEN / 24;
    const D = (x, z) => { const c = Math.cos(E[2]), s = Math.sin(E[2]); return [E[0] + x * c + z * s, FL, E[1] - x * s + z * c]; };
    things.push(new Mochi('zaru', { on: 'yuka', p: D(-0.44, 0.14), z: [0, 0, 1] }, { goods: 'mame' }, m), new Mochi('oke', { on: 'yuka', p: D(0.43, 0.16), z: [0, 0, 1] }, { seed: 3 }, m));
    const mk = (sd) => (u) => { const n = Math.floor(u / MU), f = u / MU - n, kk = sd === 'R' ? -1 : 1, tori = smooth(f / 0.22) * (1 - smooth((f - 0.3) / 0.2)), sute = smooth((f - 0.74) / 0.14) * (1 - smooth((f - 0.9) / 0.1)), saku = Math.max(0, Math.sin((f - 0.48) * 14)) * (f > 0.48 && f < 0.72 ? 1 : 0); return sd === 'R' ? { p: [-0.045 - 0.31 * tori - 0.02 * saku, 0.36 - 0.17 * tori, 0.29 - 0.08 * tori], f: [0.5, -0.4, 0.7], n: [0.3, -0.6, -0.7], hold: 'tsumami', free: true, pole: [kk, 0, -0.3] } : { p: [0.045 + 0.32 * sute + 0.02 * saku, 0.36 - 0.08 * sute, 0.29 - 0.08 * sute], f: [-0.5, -0.4, 0.7], n: [-0.3, -0.6, -0.7], hold: 'tsumami', free: true, pole: [kk, 0, -0.3] }; };
    m.keys.R[0].v = mk('R');
    m.keys.L[0].v = mk('L');
    // 口を出す: 井戸端へ顎をしゃくって、ひと言。言い返されて、知らぬ顔
    m.look(KOTAE - 4.2, 0.6, [g.muku, 0.02, 0]);
    m.say(KOTAE - 3.6, KOTAE - 0.6, { big: 0.6, rate: 4 });
    m.trunk(KOTAE - 3.8, 0.7, { lean: 0.12, curl: 0.16 });
    m.look(KOTAE + 5.2, 0.35, [-0.4 * Math.sign(g.muku), -0.1, 0]);
    m.look(KOTAE + 7.4, 0.8, [0, 0.5, 0]);
    m.trunk(KOTAE + 7.4, 0.8, { lean: 0.22, curl: 0.2 });
    a.look(KOTAE + 5.4, 0.5, [0.4, -0.05, 0]);
    a.laugh(KOTAE + 5.4, KOTAE + 7.0, 0.6);
    a.look(KOTAE + 7.4, 0.5, [0, 0.6, 0]);
    // ---- 掃く人: 東から西へ、折り返して戻る
    const F = g.haku, h = (who.haku = new Nin({ x: F[0][0], z: F[0][1], a: NISHI, shisei: 'sugu', h: LOOK.haku.h, yuka: jimenNo, haku: true, karada: { lean: 0.17, curl: 0.07 }, kao: [0.05, 0.5, 0] })), houki = new Mochi('takeboki', null, { seed: 3 }, h), f = houkiOf(h, 0), [HR, HL] = houkiTe(f);
    things.push(houki);
    houki.keys[0].at = { on: f };
    h.keys.R[0].v = HR;
    h.keys.L[0].v = HL;
    h.trunk(-1, 0.5, (u) => ({ lean: 0.17, curl: 0.08, twist: 0.1 * Math.sin((2 * PI * u) / 1.55 - 0.6) }));
    h.look(-1, 0.5, (u) => [0.12 * Math.sin((2 * PI * u) / 1.55 - 0.6), 0.52, 0]);
    const L = Math.hypot(F[1][0] - F[0][0], F[1][1] - F[0][1]), V = L / 27;
    t = h.walk(0.4, [F[1]], { v: V, step: 0.24, toe: 0.1, lift: 0.01 });
    t = h.turn(t + 0.4, HIGASHI, 2.0);
    t = h.walk(t + 0.3, [F[0]], { v: V, step: 0.24, toe: 0.1, lift: 0.01 });
    h.turn(Math.min(t + 0.4, LEN - 2.4), NISHI, 2.0);
    narabu(who, things);
    return { who, things, len: LEN, marks: { KOTAE, t } };
  };
  /** 夕立のとき（people_shiro_goten_ame.js）: 井戸端の 3 人は、縁の軒の下へ入る。縁の年寄りは、手を止めて雨をながめる。 */
  const ame = { tomeru: true, yado: () => ({ kumu: { to: [1.4, -7.0], a: HIGASHI + 0.15 }, arau: { to: [1.4, -6.1], a: HIGASHI }, haku: { to: [1.4, -5.2], a: HIGASHI - 0.1 } }) };
  return { LOOK, ORDER: Object.keys(LOOK), ame, cast: (g) => memo.get(g.ido) ?? memo.set(g.ido, make(g)).get(g.ido) };
})();
