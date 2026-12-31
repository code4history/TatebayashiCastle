// 白洲の訴え（春〜冬の昼。雪の日と夜は無い）: 白洲に面した広間休憩所に、奉行格の役人・書役・取次。砂の筵に、訴え出た百姓と名主・町人。両脇に足軽。three.js に頼らない。
//
// もとにした記録: 二の丸の間取図の字「白洲」と、それに面した細長い部屋「広間休憩所」。どんな訴えが・どう聞かれたかを書いた物は無く、筋は演出。
// 静かな聞き取りの場面だけ。縄・責め・刑罰は作らない。
//
// 筋（ひと巡り 172 秒）: 百姓 2 人と名主が、堰の水のことを申し出る → 名主が書付を差し出し、取次が受けて、役人が読む → 役人が尋ね、年かさの百姓が手ぶりで答える。若い百姓は言いよどみ、名主が助ける
//   → 役人が「追って沙汰する」と言い、一同は頭を下げて引く → 町人 2 人が入れ替わり、帳面を出して、代わる代わる言い分を述べる → 引いて、始めへ戻る。書役は、ずっと書いている
import { HIDARI, KIZA, Mochi, Nin, SHAGAMU, kaoOf, nigiru, smooth, te } from './people_shiro_goten_kata.js';
import { kakimono } from './people_shiro_goten_kaku.js';
import { ma, yukaOf } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';

export const O = [16, 23.1];
const P = ma(O),
  PI = Math.PI,
  HIGASHI = PI / 2,
  NISHI = -PI / 2,
  LEN = 172;
const NORAGI = { hem: 0.42, suneiro: 0x3a4150, momo: 0x3a4150, sleeve: 0.16, sodeguchi: 0.05, hakimono: 'waraji' };
export const LOOK = {
  bugyo: { seed: 4, gray: 0.3, cloth: 0x33383f, kataginu: 0x545a68, lower: 0x545a68, sho: true, ogi: true, tabi: 0xe9e5da, mon: true, wide: 1.03, fat: 1.04, uchi: true },
  kaki: { seed: 1, cloth: 0x4a4540, kataginu: 0x4c5a50, lower: 0x4c5a50, sho: true, tabi: 0xe9e5da, h: 0.97, uchi: true, wide: 0.97 },
  tori: { seed: 5, cloth: 0x3a4048, kataginu: 0x6a6250, lower: 0x6a6250, sho: true, tabi: 0xe9e5da, h: 0.98, uchi: true },
  ashi1: { seed: 3, cloth: 0x27384f, happi: 0xe8e2d2, hem: 0.36, suneiro: 0x232a38, momo: 0x232a38, sleeve: 0.13, sodeguchi: 0.1, sho: true, kaburi: 'jingasa', hakimono: 'waraji' },
  ashi2: { seed: 2, gray: 0.3, cloth: 0x27384f, happi: 0xe8e2d2, hem: 0.36, suneiro: 0x232a38, momo: 0x232a38, sleeve: 0.13, sodeguchi: 0.1, sho: true, kaburi: 'jingasa', hakimono: 'waraji', h: 0.98 },
  nanushi: { seed: 0, gray: 0.75, cloth: 0x4b463c, haori: 0x35322c, sleeve: 0.36, tabi: 0x3a4048, wide: 1.02, h: 0.96 },
  hya1: { seed: 2, gray: 0.55, cloth: 0x4a4a3c, ...NORAGI, h: 0.95, obi: 0x6a5a48 },
  hya2: { seed: 5, cloth: 0x54503f, ...NORAGI, h: 1.0, obi: 0x4a4438 },
  cho1: { seed: 1, gray: 0.2, cloth: 0x3d4a58, haori: 0x2c333c, sleeve: 0.38, tabi: 0xd9d2c4, obi: 0x7a6a48, wide: 1.06, fat: 1.12 },
  cho2: { seed: 3, cloth: 0x5a4a44, sleeve: 0.38, tabi: 0x3a4048, obi: 0x33393f, h: 0.98, wide: 0.95 },
};
export const ORDER = Object.keys(LOOK);

const EN = P(16.75, 0)[0], // 部屋の西の端（縁のふち）
  ZA = { nanushi: [-2.35, -7.5], hya1: [-2.9, -6.35], hya2: [-2.9, -5.3], cho1: [-2.9, -6.7], cho2: [-2.9, -5.55] }, // 筵の上の座
  HIKAE = { nanushi: [-6.7, -7.65], hya1: [-7.7, -7.7], hya2: [-8.6, -7.65], cho1: [-9.8, -7.6], cho2: [-10.7, -7.65] }, // 次を待つ所（北の土塀ぎわ）
  OFUKU = { lean: 1.12, curl: 0.12 };

function make() {
  const base = yukaOf(O), yuka = (x, z) => base(x, z) + (Math.abs(x + 2.85) < 0.62 && z < -4.55 && z > -7.95 ? 0.012 : 0), who = {}, things = [];
  const suwari = (name, [x, z], a, o = {}) => (who[name] = new Nin({ x, z, a, shisei: 'seiza', h: LOOK[name].h ?? 1, yuka, ...o }));
  // ================================================================ 部屋の内
  const bugyo = suwari('bugyo', P(17.12, 26.72), NISHI, { kao: [0, 0.14, 0] }), kaki = suwari('kaki', P(17.12, 25.45), NISHI + 0.1), tori = suwari('tori', P(16.9, 27.42), NISHI + 0.25);
  const D = 0.42, dai = [kaki.x + D * Math.sin(kaki.a), kaki.z + D * Math.cos(kaki.a)], YUKA_T = 0.735;
  const W = kakimono(kaki, { at: dai, a: kaki.a, top: YUKA_T + 0.281, kami: { w: 0.42, l: 0.27, gyo: 12 }, suzuri: [-0.34, 0.0], kamiAt: [0.02, -0.005], seed: 3 });
  things.push(new Mochi('fuzukue', { on: 'yuka', p: [dai[0], YUKA_T, dai[1]], z: W.muki([0, 0, 1]) }, {}, kaki), new Mochi('suzuri', { on: 'yuka', p: W.de([-0.34, 0, 0]), z: W.muki([0, 0, 1]) }, {}, kaki), ...W.things);
  const hako = [bugyo.x - 0.1, YUKA_T, bugyo.z + 0.5]; // 役人の左の、書付を入れる箱
  things.push(new Mochi('fubako', { on: 'yuka', p: hako, z: [1, 0, 0] }, {}, bugyo));
  for (const z of [-5.45, -7.05]) things.push(new Mochi('mushiro', { on: () => ({ p: [-2.88, base(-2.88, z), z], y: [0, 1, 0], z: [1, 0, 0] }) }, { w: 1.55, l: 1.15 }, bugyo));
  // ================================================================ 訴え出た人: 筵の上の組（A）は座、次の組（B）は塀ぎわ
  const A = ['nanushi', 'hya1', 'hya2'], B = ['cho1', 'cho2'], HIZA = te('hiza');
  for (const k of A) suwari(k, ZA[k], HIGASHI, { haku: false, karada: OFUKU, kao: [0, 0.95, 0], R: te('yuka2'), L: te('yuka2', 'L') });
  const SHAGA = { ...te('hiza'), p: [-0.12, 0.44, 0.26], f: [0.6, -0.25, 0.75], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, -0.1, -0.3] };
  for (const k of B) who[k] = new Nin({ x: HIKAE[k][0], z: HIKAE[k][1], a: 0.7, shisei: SHAGAMU, h: LOOK[k].h ?? 1, yuka, haku: true, karada: { lean: 0.12, curl: 0.12 }, kao: [0.3, 0.05, 0], R: SHAGA, L: { ...te('hiza', 'L'), p: [0.12, 0.44, 0.26], f: [-0.6, -0.25, 0.75], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [1, -0.1, -0.3] } });
  const { nanushi, hya1, hya2, cho1, cho2 } = who;
  // ================================================================ 足軽 2 人: 棒を立てて控える
  const ashi = (name, x, z, a) => {
    const y = (who[name] = new Nin({ x, z, a, shisei: 'sugu', yuka, haku: true, h: LOOK[name].h ?? 1, karada: { lean: 0.03, curl: 0.03 } })), bo = new Mochi('bo', null, {}, y);
    bo.keys[0].at = { on: (t) => { const w = y.whereAt(t); return { p: Nin.stage(w, [-0.29, 0, 0.17]), y: Nin.dirStage(w, [0.012, 1, -0.03]), z: Nin.dirStage(w, [0, 0.03, 1]) }; } };
    y.keys.R[0].v = (t) => { const f = bo.frame(t), w = y.whereAt(t); return nigiru('R', f.p.map((v, i) => v + 1.12 * f.y[i]), f.y, [Math.cos(w.a) + 0.5 * Math.sin(w.a), 0, -Math.sin(w.a) + 0.5 * Math.cos(w.a)]); };
    things.push(bo);
    return y;
  };
  const a1 = ashi('ashi1', -4.35, -8.0, 1.15), a2 = ashi('ashi2', -4.35, -3.7, 2.0);

  // ---------------------------------------------------------------- 部品
  const miru = (y, t, to, long = 0.6) => y.look(t, long, (s) => ({ to: kaoOf(to, s), max: 1.15 })),
    /** 顔を上げて、手は膝の前に突いたまま。 */
    omote = (y, t, lean = 0.5) => (y.trunk(t, 1.2, { lean, curl: 0.09 }, { ease: smooth }), y.look(t + 0.2, 1.0, [0, 0.08, 0]), y.te('RL', t + 0.1, 1.1, 'yuka1')),
    heifuku = (y, t, long = 0.9) => (y.te('RL', t, long * 0.85, 'yuka2'), y.trunk(t, long, OFUKU, { ease: smooth }), y.look(t, long, [0, 0.95, 0])),
    noberu = (y, t0, t1, big = 0.45) => (y.say(t0, t1, { big, rate: 5 }), miru(y, t0 - 0.3, bugyo, 0.5));
  /** 筵から進み出て、縁の上の取次へ、物を両手で差し上げる。返り値は、取次の手に渡る時刻。 */
  const sashidasu = (y, mono, t, futokoro = true) => {
    // 懐から出す
    y.trunk(t, 0.7, { lean: 0.12, curl: 0.08 });
    y.te('L', t, 0.6, 'hiza');
    y.hand('R', t, 0.7, { p: [0.0, 1.13, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
    y.look(t, 0.5, [0, 0.45, 0]);
    const RYO = (s) => { const q = y.core(s), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p), w = q.where; return { p: [(a[0] + b[0]) / 2 + 0.03 * Math.sin(w.a), (a[1] + b[1]) / 2 + 0.012, (a[2] + b[2]) / 2 + 0.03 * Math.cos(w.a)], y: Nin.dirStage(w, [0, 1, -0.1]), z: Nin.dirStage(w, [0, 0.1, 1]) }; };
    mono.put(t + 0.75, { on: RYO });

    const MOTSU = { p: [-0.07, 1.1, 0.29], f: [0.25, 0.05, 1], n: [0.85, 0.45, -0.1], hold: 'tsumami', pole: [-0.8, -0.75, 0] };
    y.hand('RL', t + 0.8, 0.6, MOTSU);
    // 立って、腰をかがめたまま進み、縁の前で膝を突く
    let s = y.tatsu(t + 1.4, { long: 1.4, hands: null, lean: 0.4 });
    y.trunk(s - 0.5, 0.6, y.todoku({ lean: 0.42, curl: 0.1 }));
    y.look(s - 0.4, 0.5, [0, 0.4, 0]);
    s = y.walk(s, [[EN - 0.93, tori.z + 0.05]], { v: 0.75, step: 0.4, end: HIGASHI, toe: 0.12 });
    y.pose(s, 0.8, HIDARI);
    y.trunk(s, 0.8, { lean: 0.2, curl: 0.05 });
    // 差し上げる
    y.hand('RL', s + 0.6, 0.8, { p: [-0.075, 1.38, 0.43], f: [0.15, 0.3, 1], n: [0.6, 0.75, -0.1], hold: 'hira', pole: [-0.8, -0.7, 0.1] });
    y.look(s + 0.7, 0.7, [0, 0.42, 0]);
    y.trunk(s + 0.7, 0.8, { lean: 0.32, curl: 0.05 });
    const T = s + 2.3;
    // 取次: 膝を進めて、身をかがめて受ける
    miru(tori, T - 3.4, y);
    tori.pose(T - 2.2, 0.5, KIZA);
    tori.trunk(T - 1.7, 1.3, { lean: 1.05, curl: 0.12 }, { ease: smooth });
    tori.look(T - 1.7, 1.0, [0, 0.55, 0]);
    const ukeru = (side) => (u) => { const f = mono.frame(Math.min(u, T)), k = side === 'R' ? -1 : 1, w = tori.whereAt(u); return { stage: true, p: [0, 1, 2].map((i) => f.p[i] + k * 0.055 * [Math.cos(w.a), 0, -Math.sin(w.a)][i]), f: Nin.dirStage(w, [-k * 0.2, -0.35, 0.9]), n: Nin.dirStage(w, [-k * 0.85, 0.3, 0.1]), hold: 'tsumami' }; };
    tori.hand('R', T - 1.3, 1.2, ukeru('R'));
    tori.hand('L', T - 1.3, 1.2, ukeru('L'));
    const TORI = (u) => { const q = tori.core(u), c = Nin.stage(q.where, q.R.p), d = Nin.stage(q.where, q.L.p); return { p: [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 0.01, (c[2] + d[2]) / 2], y: Nin.dirStage(q.where, [0, 1, -0.1]), z: Nin.dirStage(q.where, [0, 0.1, 1]) }; };
    mono.put(T + 0.02, { on: TORI }, 0.15);
    // 渡した人は、手を下ろし、頭を下げて、後ずさりして戻る
    y.te('RL', T + 0.1, 0.6, 'momo');
    fukabuka(y, T + 0.3);
    y.trunk(T + 1.5, 0.8, y.todoku({ lean: 0.4, curl: 0.08 }));
    y.pose(T + 1.5, 0.8, 'sugu');
    const home = ZA[Object.keys(who).find((k) => who[k] === y)];
    let u = y.walk(T + 2.2, [home], { v: 0.7, step: 0.36, face: HIGASHI, toe: 0.05 });
    u = y.suwaru(u + 0.1, { long: 1.3, sabaki: false });
    heifuku(y, u - 0.3);
    // 取次は、両手に捧げて役人へ向き直り、膝を寄せて差し出す
    tori.trunk(T + 0.25, 1.0, { lean: 0.1, curl: 0.04 }, { ease: smooth });
    tori.hand('RL', T + 0.3, 1.0, { p: [-0.075, 1.2, 0.33], f: [0.15, 0.15, 1], n: [0.7, 0.65, -0.1], hold: 'hira', pole: [-0.8, -0.75, 0.1] });
    tori.look(T + 0.4, 0.8, [0, 0.35, 0]);
    const G = T + 3.6; // 役人の手へ
    tori.shift(T + 1.3, 1.0, [tori.x + 0.04, tori.z + 0.05], { yaw: 0.12, feet: true }); // 南（役人のほう）を向く
    tori.trunk(G - 1.2, 1.0, { lean: 0.46, curl: 0.06 }, { ease: smooth });
    tori.hand('RL', G - 1.2, 1.0, { p: [-0.075, 1.23, 0.42], f: [0.12, 0.15, 1], n: [0.7, 0.65, -0.1], hold: 'hira', pole: [-0.8, -0.75, 0.1] });
    miru(bugyo, T + 1.6, tori);
    bugyo.trunk(G - 0.9, 0.9, { lean: 0.16, curl: 0.04, twist: -0.42 });
    const te_ = (u2) => { const f = mono.frame(Math.min(u2, G)); return { stage: true, p: [f.p[0] - 0.02, f.p[1] - 0.005, f.p[2] + 0.06], f: [0.1, -0.1, -1], n: [-0.4, 0.85, 0.1], hold: 'tsumami' }; };
    bugyo.hand('R', G - 0.9, 0.9, te_);
    // 取次は、礼をして、もとの向きへ
    tori.te('RL', G + 0.2, 0.7, 'yuka1');
    tori.pose(G + 0.1, 0.5, 'seiza');
    tori.trunk(G + 0.2, 0.7, { lean: 0.52, curl: 0.08 });
    tori.te('RL', G + 1.45, 0.7, 'hiza');
    tori.trunk(G + 1.5, 0.9, { lean: 0.05, curl: 0.03 });
    tori.shift(G + 2.0, 1.0, P(16.9, 27.42), { yaw: NISHI + 0.25 });
    tori.look(G + 2.2, 0.8, [0, 0.1, 0]);
    return [T, G, u];
  };
  const fukabuka = (y, t) => (y.trunk(t, 0.6, { lean: 0.62, curl: 0.1 }, { ease: smooth }), y.look(t, 0.5, [0, 0.6, 0]));
  /** 役人が、書付を開いて読む。返り値は読み終わる時刻。 */
  const yomu = (mono, G, long) => {
    const HON = (u) => { const { chest: c, where: w } = bugyo.muneAt(u); return { p: Nin.stage(w, c.point([0, 1.13, 0.335])), y: Nin.dirStage(w, c.dir([0, 0.88, -0.48])), z: Nin.dirStage(w, c.dir([0, 0.48, 0.88])) }; };
    mono.put(G + 0.02, { on: HON }, 0.9);
    bugyo.trunk(G + 0.1, 0.9, { lean: 0.04, curl: 0.04, twist: 0 });
    const hiro = (u) => 0.03 + 0.19 * smooth((u - G - 1.2) / 1.1) * (1 - smooth((u - G - long + 0.9) / 0.8));
    mono.open(G + 1.2, 1, 1.1);
    mono.open(G + long - 0.9, 0, 0.8);
    (bugyo.oto.hiraku ||= []).push(G + 1.3, G + long - 0.8); // 音: 書付を開く・たたむ
    for (const [s, k] of [['R', -1], ['L', 1]]) bugyo.hand(s, G + 0.1, 0.9, (u) => ({ p: [k * (hiro(u) + 0.02), 1.105, 0.325], f: [-k * 0.45, 0.35, 0.8], n: [-k * 0.6, 0.7, 0.2], hold: 'tsumami', pole: [k * 0.85, -0.7, 0] }));
    bugyo.look(G + 0.9, 0.6, (u) => { const x = smooth((u - G - 2.2) / (long - 4)); return [-0.13 + 0.26 * x, 0.47 + 0.035 * Math.sin(u * 4.2), 0]; });
    // たたんで、左の箱へ
    const E = G + long;
    mono.put(E, { on: 'yuka', p: [hako[0], hako[1] + 0.078, hako[2]], y: [0, 1, 0], z: [1, 0, 0] }, 0.8);
    bugyo.hand('L', E, 0.75, { stage: true, p: [hako[0], hako[1] + 0.1, hako[2]], f: [-0.7, -0.5, 0.3], n: [0, -1, 0], hold: 'hira' });
    bugyo.trunk(E, 0.7, { lean: 0.4, curl: 0.08, twist: 0.5 });
    bugyo.look(E, 0.5, [0.7, 0.5, 0]);
    bugyo.te('RL', E + 0.9, 0.7, 'hiza');
    bugyo.trunk(E + 0.9, 0.8, { lean: 0.05, curl: 0.03 });
    return E + 1.4;
  };
  const LOW = (y, t, to) => miru(y, t, to, 0.8);

  // ================================================================ A の組（名主と百姓 2 人）
  // 「面を上げよ」
  let t = 1.2;
  tori.look(t - 0.6, 0.5, [0.1, 0.2, 0]);
  tori.say(t, t + 1.4, { big: 0.55, rate: 4 });
  omote(nanushi, t + 1.7);
  omote(hya1, t + 2.0);
  omote(hya2, t + 3.0, 0.56);
  hya2.look(t + 3.2, 1.0, [0, 0.42, 0]); // 若い百姓は、目を上げられない
  LOW(bugyo, t + 2.4, nanushi);
  noberu(nanushi, t + 3.6, t + 6.4);
  const sojo = new Mochi('tegami', null, {}, nanushi);
  sojo.watasu = true;
  things.push(sojo);
  const [, G1, m1] = sashidasu(nanushi, sojo, t + 6.8);
  const Y1 = yomu(sojo, G1, 11.5);
  // 読む間、百姓は顔を見合わせる
  hya1.look(G1 + 3.4, 0.6, [-0.85, 0.12, 0]);
  hya2.look(G1 + 3.8, 0.5, [0.85, 0.1, 0]);
  hya1.look(G1 + 5.4, 0.7, [0, 0.12, 0]);
  hya2.look(G1 + 5.9, 0.7, [0, 0.45, 0]);
  omote(nanushi, m1 + 1.6);
  // 尋ねる → 年かさの百姓が、手ぶりで答える
  t = Y1 + 0.4;
  LOW(bugyo, t, hya1);
  bugyo.say(t + 0.7, t + 3.4, { big: 0.5, rate: 4 });
  hya1.look(t + 0.9, 0.4, [0, 0.0, 0]);
  heifuku(hya1, t + 3.3, 0.7);
  omote(hya1, t + 4.6);
  const s1 = t + 6.0;
  noberu(hya1, s1, s1 + 8.6, 0.6);
  hya1.te('RL', s1 + 0.1, 0.6, 'hiza');
  hya1.trunk(s1 + 0.1, 0.8, { lean: 0.2, curl: 0.07 });
  //   堰のほうを指し、水かさを、手のひらで示す
  hya1.hand('R', s1 + 0.9, 0.7, { p: [-0.34, 1.12, -0.05], f: [-0.6, 0.15, -0.75], n: [0.4, -0.9, 0], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
  hya1.trunk(s1 + 0.7, 0.8, { lean: 0.14, curl: 0.06, twist: -0.35 });
  hya1.hand('R', s1 + 3.0, 0.7, { p: [-0.14, 0.62, 0.42], f: [0.4, 0, 0.9], n: [0, -1, 0], hold: 'hira', free: true, pole: [-0.9, 0.1, -0.2] });
  hya1.trunk(s1 + 3.0, 0.8, { lean: 0.22, curl: 0.09 });
  hya1.hand('R', s1 + 4.6, 0.8, { p: [-0.14, 0.24, 0.42], f: [0.4, 0, 0.9], n: [0, -1, 0], hold: 'hira', free: true, pole: [-0.9, 0.1, -0.2] });
  hya1.look(s1 + 4.5, 0.6, [0, 0.45, 0]);
  miru(hya1, s1 + 6.0, bugyo);
  hya1.te('RL', s1 + 6.8, 0.9, 'yuka1');
  hya1.trunk(s1 + 6.8, 1.0, { lean: 0.5, curl: 0.09 });
  bugyo.look(s1 + 5.2, 0.35, [0.1, 0.28, 0]);
  bugyo.look(s1 + 5.6, 0.5, [0.1, 0.12, 0]);
  // 若い百姓にも尋ねる → 言いよどむ。年かさが、袖を引く。名主が言い添える
  t = s1 + 9.6;
  LOW(bugyo, t, hya2);
  bugyo.say(t + 0.6, t + 2.2, { big: 0.45, rate: 4 });
  hya2.trunk(t + 1.0, 0.3, { lean: 0.48, curl: 0.06 });
  hya2.look(t + 1.0, 0.3, [0, 0.05, 0]);
  hya2.brow(t + 1.0, 0.3, 0.8);
  hya2.look(t + 2.6, 0.5, [0.8, 0.2, 0]);
  hya2.aku(t + 2.4, t + 3.2, 0.25);
  hya1.look(t + 3.0, 0.5, [-0.9, 0.12, 0]);
  hya1.hand('R', t + 3.2, 0.6, { p: [-0.42, 0.52, 0.28], f: [-0.75, -0.2, 0.55], n: [0.3, -0.9, 0], hold: 'tsumami', free: true, pole: [-0.9, 0.1, -0.3] });
  hya1.hand('R', t + 4.4, 0.7, te('yuka1'));
  miru(hya2, t + 4.4, bugyo);
  hya2.say(t + 4.9, t + 7.2, { big: 0.35, rate: 4.4 });
  hya2.brow(t + 5.4, 0.6, 0);
  miru(nanushi, t + 6.4, hya2);
  noberu(nanushi, t + 7.6, t + 10.4);
  hya1.look(t + 8.0, 0.6, [0, 0.25, 0]);
  heifuku(hya2, t + 7.4, 0.8);
  // 「追って沙汰する」: 一同、頭を下げて、引く
  t += 11.2;
  miru(bugyo, t - 0.8, nanushi);
  bugyo.trunk(t - 0.4, 0.6, { lean: 0.0, curl: 0.01 });
  bugyo.say(t, t + 2.6, { big: 0.6, rate: 3.6 });
  [nanushi, hya1].forEach((y, i) => heifuku(y, t + 2.4 + 0.25 * i, 1.0));
  const HIKU = t + 4.8;
  tori.look(HIKU - 1.2, 0.5, [0.1, 0.2, 0]);
  tori.say(HIKU - 0.8, HIKU, { big: 0.4 });
  /** 筵を立って、塀ぎわへ引く。 */
  const hiku = (y, k, s, michi) => {
    y.trunk(s, 0.9, { lean: 0.4, curl: 0.09 }, { ease: smooth });
    y.te('RL', s, 0.8, 'hiza');
    y.look(s, 0.8, [0, 0.45, 0]);
    let u = y.tatsu(s + 0.8, { long: 1.5, hands: 'momo', lean: 0.42 });
    // 2 足、後ろへ下がってから、向きを変える
    u = y.walk(u, [[y.x - 0.75, y.z]], { v: 0.6, step: 0.36, face: HIGASHI, toe: 0.05 });
    y.haku(u - 0.1, 'RL', true); // 草履（草鞋）を履いて
    u = y.turn(u, NISHI - 0.05, 1.0);
    y.trunk(u, 0.5, y.todoku({ lean: 0.18, curl: 0.09 }));
    y.look(u, 0.6, [0, 0.2, 0]);
    y.te('RL', u, 0.6, 'waki');
    u = toru(y, u, [...michi, HIKAE[k]], { v: 0.95, step: 0.46 });
    u = y.turn(u, 0.7, 1.1);
    y.pose(u, 0.9, SHAGAMU);
    y.trunk(u, 0.9, { lean: 0.12, curl: 0.12 });
    y.look(u + 0.2, 0.9, [0.3, 0.05, 0]);
    y.hand('R', u + 0.2, 0.7, SHAGA);
    y.hand('L', u + 0.2, 0.7, { ...te('hiza', 'L'), p: [0.12, 0.44, 0.26], f: [-0.6, -0.25, 0.75], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [1, -0.1, -0.3] });
    return u + 1;
  };
  /** 塀ぎわから筵へ進んで、座って、伏す。 */
  const susumu = (y, k, s, michi) => {
    y.pose(s, 0.9, 'sugu');
    y.trunk(s, 0.9, { lean: 0.16, curl: 0.09 });
    y.te('RL', s + 0.3, 0.6, 'momo');
    let u = y.turn(s + 0.9, HIGASHI, 0.7);
    y.trunk(u, 0.5, y.todoku({ lean: 0.26, curl: 0.09 }));
    y.look(u, 0.6, [0, 0.35, 0]);
    const [x, z] = ZA[k];
    u = toru(y, u, [...michi, [x - 0.8, z]], { v: 0.9, step: 0.44, end: HIGASHI });
    y.haku(u + 0.1, 'RL', false);
    u = y.walk(u + 0.3, [[x, z]], { v: 0.6, step: 0.36, toe: 0.1 });
    u = y.suwaru(u + 0.1, { long: 1.5, sabaki: false });
    heifuku(y, u - 0.2, 1.0);
    return u + 1;
  };
  hiku(nanushi, 'nanushi', HIKU, [[-4.6, -7.0]]);
  hiku(hya1, 'hya1', HIKU + 0.7, [[-5.2, -6.45], [-7.3, -6.6]]); // 名主の座の前を、離れて通る
  hiku(hya2, 'hya2', HIKU + 1.5, [[-5.4, -5.35], [-8.2, -5.9]]);
  // 足軽が、次の組へ、手で「進め」と示す
  a1.look(HIKU + 5.0, 0.6, [-0.95, 0.02, 0]);
  a1.hand('L', HIKU + 6.0, 0.6, { p: [0.33, 1.12, 0.3], f: [-0.2, 0.05, 1], n: [-0.8, 0.5, 0.2], hold: 'hira', pole: [0.9, -0.6, 0] });
  a1.te('L', HIKU + 8.4, 0.7, 'waki');
  a1.look(HIKU + 9, 0.8, [0, 0.03, 0]);
  // ================================================================ B の組（町人 2 人）
  const IRU = HIKU + 6.8, b1 = susumu(cho1, 'cho1', IRU, [[-8.6, -5.4], [-5.0, -5.6]]), b2 = susumu(cho2, 'cho2', IRU + 0.9, [[-9.0, -4.9], [-5.0, -4.9]]);
  t = Math.max(b1, b2) + 1.0;
  tori.say(t, t + 1.3, { big: 0.55, rate: 4 });
  omote(cho1, t + 1.6);
  omote(cho2, t + 1.9);
  LOW(bugyo, t + 1.4, cho1);
  noberu(cho1, t + 3.2, t + 7.6, 0.55);
  cho1.hand('R', t + 4.2, 0.6, { p: [-0.16, 1.02, 0.34], f: [0.3, 0.15, 0.95], n: [0.5, 0.8, -0.2], hold: 'hira', pole: [-0.9, -0.6, 0] });
  cho1.te('R', t + 7.4, 0.7, 'yuka1');
  const cho = new Mochi('cho', null, { tate: true, iro: 0x5a6a78 }, cho1);
  things.push(cho);
  const [, G2, m2] = sashidasu(cho1, cho, t + 8.4);
  // 帳面は、開いて改める
  const E2 = yomuCho(bugyo, cho, G2, 7.5, hako);
  omote(cho1, m2 + 1.0);
  // もう 1 人は、首を振って言い返す。先の人が口をはさみかけて、取次にたしなめられる
  t = E2 + 0.2;
  LOW(bugyo, t, cho2);
  bugyo.say(t + 0.5, t + 1.9, { big: 0.45, rate: 4 });
  for (const [u, v] of [[2.4, 0.3], [2.7, -0.3], [3.0, 0.22], [3.3, 0]]) cho2.look(t + u, 0.28, [v, 0.08, 0]);
  cho2.say(t + 2.6, t + 8.2, { big: 0.6, rate: 5.6 });
  cho2.hand('R', t + 3.4, 0.5, { p: [-0.18, 1.08, 0.36], f: [0.2, 0.35, 0.9], n: [0.3, -0.75, 0.5], hold: 'hira', pole: [-0.9, -0.6, 0] });
  cho2.hand('R', t + 5.0, 0.5, { p: [-0.12, 1.12, 0.2], f: [0.7, 0.3, -0.2], n: [0.1, 0, -1], hold: 'hira', pole: [-0.9, -0.6, 0] }); // 胸に手を当てる
  cho2.te('R', t + 7.6, 0.8, 'yuka1');
  cho1.look(t + 4.6, 0.4, [-0.95, 0.08, 0]);
  cho1.te('RL', t + 4.6, 0.6, 'hiza');
  cho1.trunk(t + 4.8, 0.5, { lean: 0.16, curl: 0.06, twist: -0.25 });
  cho1.say(t + 5.2, t + 6.0, { big: 0.6 });
  tori.look(t + 5.8, 0.35, [-0.1, 0.25, 0]);
  tori.say(t + 6.0, t + 6.8, { big: 0.6, rate: 3 });
  tori.trunk(t + 5.9, 0.4, { lean: 0.18, curl: 0.03 });
  tori.trunk(t + 7.2, 0.7, { lean: 0.05, curl: 0.03 });
  heifuku(cho1, t + 6.5, 0.7);
  // 言い渡し
  t += 9.0;
  miru(bugyo, t - 0.6, cho1);
  bugyo.trunk(t - 0.4, 0.6, { lean: 0.0, curl: 0.01 });
  bugyo.say(t, t + 2.8, { big: 0.6, rate: 3.6 });
  heifuku(cho2, t + 2.4, 0.9);
  const HIKU2 = t + 4.6;
  tori.say(HIKU2 - 0.8, HIKU2, { big: 0.4 });
  hiku(cho1, 'cho1', HIKU2, [[-5.0, -5.4], [-8.6, -5.2]]);
  const e2 = hiku(cho2, 'cho2', HIKU2 + 0.7, [[-5.2, -4.9], [-9.2, -4.7]]);
  // 帳面は、箱から（取次が後で返す）
  cho.put(LEN - 1, null);
  sojo.put(HIKU2 + 9, null);
  // ================================================================ A の組が、また進む
  const IRU2 = HIKU2 + 6.4;
  a2.look(IRU2 - 2.0, 0.6, [0.95, 0.02, 0]);
  a2.look(IRU2 + 1.4, 0.8, [0, 0.03, 0]);
  a1.look(IRU2 - 1.4, 0.6, [-0.9, 0.02, 0]);
  a1.hand('L', IRU2 - 0.8, 0.6, { p: [0.33, 1.12, 0.3], f: [-0.2, 0.05, 1], n: [-0.8, 0.5, 0.2], hold: 'hira', pole: [0.9, -0.6, 0] });
  a1.te('L', IRU2 + 1.4, 0.7, 'waki');
  a1.look(IRU2 + 2.0, 0.8, [0, 0.03, 0]);
  const g = [susumu(nanushi, 'nanushi', IRU2, [[-4.6, -7.5]]), susumu(hya1, 'hya1', IRU2 + 0.8, [[-5.0, -6.5]]), susumu(hya2, 'hya2', IRU2 + 1.5, [[-5.2, -5.6]])];
  // ================================================================ 書役: 聞きながら書く・時々、顔を上げる
  W.yasumu(-3);
  let s = 3.4;
  const KAKU = { lean: 0.36, curl: 0.13 };
  kaki.trunk(s, 0.8, KAKU);
  for (const [from, to] of [[s, G1 - 3], [G1 + 5, Y1 + 11], [Y1 + 12.5, HIKU - 2.5], [Math.max(b1, b2) + 3, G2 - 2], [G2 + 4, HIKU2 - 1.5]]) {
    const u = W.toru(from);
    W.kaku(u, to);
    W.yasumu(to);
    kaki.look(to + 0.2, 0.6, [0.15, 0.05, 0]);
    kaki.trunk(to + 0.3, 0.7, { lean: 0.06, curl: 0.04 });
    kaki.trunk(from - 0.2, 0.7, KAKU);
  }
  // 間の、小さなしぐさ
  a2.look(20, 0.8, [0.5, 0.02, 0]);
  a2.look(24, 0.9, [0, 0.03, 0]);
  a1.trunk(40, 0.9, { lean: 0.0, curl: 0.0 });
  a1.trunk(43, 0.9, { lean: 0.03, curl: 0.03 });
  cho1.look(14, 0.7, [-0.9, 0.05, 0]);
  cho1.say(14.6, 16.6, { big: 0.3 });
  cho2.look(15, 0.6, [0.9, 0.05, 0]);
  cho2.look(18.4, 0.7, [0.3, 0.08, 0]);
  cho1.look(18.0, 0.7, [0.3, 0.05, 0]);
  // ひと巡りの終わりを、始めの姿へつなぐ
  const last = Math.max(...g, e2);
  bugyo.look(HIKU2 + 3, 0.8, [0.2, 0.16, 0]);
  bugyo.te('RL', HIKU2 + 3.4, 0.8, 'hiza');
  bugyo.look(LEN - 3, 0.9, [0, 0.14, 0]);
  bugyo.trunk(HIKU2 + 3, 0.8, { lean: 0.05, curl: 0.03 });
  tori.look(LEN - 3, 0.9, [0, 0.05, 0]);
  kaki.look(LEN - 3, 0.8, [0, 0.05, 0]);
  kaki.trunk(LEN - 3, 0.8, { lean: 0.05, curl: 0.03 });
  for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of things) (m.keys.sort((p, q) => p.t - q.t), m.opens?.sort((p, q) => p.t - q.t));

  return { who, things, len: LEN, marks: { HIKU, HIKU2, G1, G2, last } };
}
/** 帳面を手に取り、2 丁めくって、箱のわきへ置く。 */
function yomuCho(y, m, G, long, hako) {
  const HON = (u) => { const { chest: c, where: w } = y.muneAt(u); return { p: Nin.stage(w, c.point([0.02, 1.1, 0.34])), y: Nin.dirStage(w, c.dir([0, 0.86, -0.5])), z: Nin.dirStage(w, c.dir([0, 0.5, 0.86])) }; };
  m.put(G + 0.02, { on: HON }, 0.9);
  y.trunk(G + 0.1, 0.9, { lean: 0.05, curl: 0.05, twist: 0 });
  y.hand('L', G + 0.1, 0.9, { p: [0.09, 1.08, 0.33], f: [-0.5, 0.3, 0.75], n: [-0.4, 0.85, 0.2], hold: 'hira', pole: [0.85, -0.7, 0] });
  y.hand('R', G + 0.3, 0.9, (u) => { const k = ((u - G) / 1.9) % 1, a = smooth(k / 0.45) * (1 - smooth((k - 0.6) / 0.35)); return { p: [0.06 - 0.14 * a, 1.13 + 0.035 * Math.sin(Math.PI * a), 0.35], f: [0.45, 0.1, 0.85], n: [0.3, -0.9, 0], hold: 'tsumami', pole: [-0.85, -0.65, 0] }; });
  y.look(G + 0.9, 0.6, (u) => [0.03 * Math.sin(u * 2.1), 0.47 + 0.03 * Math.sin(u * 4.6), 0]);
  const E = G + long;
  m.put(E, { on: 'yuka', p: [hako[0] + 0.02, hako[1] + 0.012, hako[2] + 0.17], y: [0, 1, 0], z: [1, 0, 0] }, 0.8);
  y.hand('L', E, 0.75, { stage: true, p: [hako[0] - 0.02, hako[1] + 0.05, hako[2] + 0.1], f: [-0.6, -0.5, 0.5], n: [0, -1, 0], hold: 'hira' });
  y.trunk(E, 0.7, { lean: 0.5, curl: 0.08, twist: 0.55 });
  y.look(E, 0.5, [0.75, 0.5, 0]);
  y.te('RL', E + 0.9, 0.7, 'hiza');
  y.trunk(E + 0.9, 0.8, { lean: 0.05, curl: 0.03 });
  return E + 1.4;
}
let C = null;
export const cast = () => (C ??= make());
/** 夕立のとき（people_shiro_goten_ame.js）: 聞き取りを止めて、訴えに来た 5 人は、白洲の西の金蔵の軒の下へ入って待つ。役人は座敷から、陣笠の足軽はその場で、上がるのを待つ。 */
export const ame = {
  tomeru: true,
  yado: () => Object.fromEntries([['hya2', -4.6, 0.8], ['hya1', -5.4, 0.4], ['nanushi', -6.2, 0], ['cho1', -7.0, 1.1], ['cho2', -7.8, 0]].map(([k, z, okure]) => [k, { to: [-11.28, z], a: Math.PI / 2, okure, modoru: 1.6 - okure, ...(k[0] === 'h' && { how: 'shagamu' }) }])),
};
