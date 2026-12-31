// 藩主の座敷と南の庭（春と夏の昼）: 上段之間で書見をする藩主・刀持ちの小姓・茶を運ぶ小姓・近習 2 人・庭を掃く者・松の手入れの 2 人。three.js に頼らない。
//
// もとにした記録: 藩主は「毎年八月参府・毎年二月御暇」（弘化 5 年の武鑑）で、春と夏は館林にいる。居所は二の丸（嘉永元年 10 月の普請願の図）。
// 部屋は、二の丸の間取図の「上段之間」「壱ノ間」「入側」。だれが・どこに座り・何をしたかは演出で、書いた物は無い。
//
// 筋（ひと巡り LEN 秒）: 書見 → 目を上げて庭をながめる → 小姓が茶を捧げて来て、膝行して差し出す → 三口で飲む → 立って縁まで出る。
// 庭の者は手を止めて控え、近習は畳に手を突く。藩主は松を見て、扇で枝を指し、ひと言。うなずいて、座へ戻り、また本を開く。
//
// 組の座標: 原点は、壱ノ間と入側の境のまん中（間取図の 32.5, 12）。+z が南の庭・+x が東。高さは据え付けから。
import { IRO, KIZA, Mochi, Nin, SEIZA, kaoOf, nigiru, smooth, te, toward, unit } from './people_shiro_goten_kata.js';
import { FL, JODAN, TATAMI, ma, yukaOf } from './people_shiro_goten_ma.js';
import { niwa } from './people_shiro_goten_niwa.js';

export const O = [32.5, 12];
const P = ma(O),
  PI = Math.PI,
  UP = [0, 1, 0],
  lerp = (a, b, k) => a + (b - a) * k,
  at = ([x, z], y) => [x, y, z];
const J = FL + JODAN + TATAMI, // 上段の畳
  H = FL + TATAMI, // 座敷の畳
  SHIKI = 0.033; // 褥の厚み

// ---- 所 ----
/** 藩主の座・書見台・脇息。 */
export const ZA = P(32.5, 16.4),
  DAI = [ZA[0] - 0.05, ZA[1] + 0.6],
  KYO = [ZA[0] + 0.42, ZA[1] + 0.05];
const ZA_KATANA = P(33.25, 16.55), // 刀持ち（藩主の左うしろ）
  ZA_E = P(33.62, 14.35), // 近習（東の側。西を向く）
  ZA_W = P(31.38, 14.35), // 近習（西の側。東を向く）
  EN_TONO = P(33.0, 10.27), // 縁に出て立つ所（柱と柱の間）
  CHA0 = P(31.75, 18.0), // 茶の小姓の出る所（床の間の裏の入側）
  CHA1 = P(34.72, 18.0),
  CHA2 = P(34.72, 15.98),
  CHA_ZA = P(34.34, 15.98), // 上段のきわ（入側）
  CHA_MAE = [ZA[0] + 0.7, ZA[1] + 0.86]; // 膝行して寄る所
/** 庭の、手入れをする松（間取図の 36.85, 5.41）。町の松の所は、置く側（people_shiro_goten.py）が matsu で渡す。 */
export const MATSU = P(36.85, 5.41);

export const LOOK = {
  tono: { seed: 1, cloth: 0xa9b7b8, lower: 0x6a6c76, stripe: 0x4a4c56, mon: true, sho: true, ogi: true, tabi: 0xf0ece2, uchi: true, h: 1.02 },
  katana: { seed: 3, hair: 'wakashu', young: true, atama: 0.86, cloth: 0x7d5a77, kataginu: 0x46645e, lower: 0x46645e, sho: true, tabi: 0xf0ece2, h: 0.9, mon: true, uchi: true, sleeve: 0.46 },
  cha: { seed: 5, hair: 'wakashu', young: true, atama: 0.86, cloth: 0xb08a5a, kataginu: 0x3f5670, lower: 0x3f5670, sho: true, tabi: 0xf0ece2, h: 0.88, mon: true, uchi: true, sleeve: 0.46 },
  kinju1: { seed: 4, cloth: 0x2f3440, kataginu: 0x5d6b78, lower: 0x6d6558, stripe: 0x57503f, sho: true, ogi: true, tabi: 0xf0ece2, mon: true, uchi: true },
  kinju2: { seed: 0, gray: 0.35, cloth: 0x453a30, kataginu: 0x55524a, lower: 0x4c5560, stripe: 0x3a4149, sho: true, ogi: true, tabi: 0xf0ece2, mon: true, wide: 1.04, uchi: true },
  niwaban: { seed: 5, hair: 'bald', kaburi: 'hokkamuri', cloth: 0x3a4a3c, hem: 0.4, suneiro: 0x2d3440, momo: 0x2d3440, sleeve: 0.1, sodeguchi: 0.1, obi: 0x3a3a34, h: 0.97 },
  ueki1: { seed: 2, cloth: 0x27384f, happi: 0xd9d2c0, hem: 0.36, suneiro: 0x232a38, momo: 0x232a38, sleeve: 0.1, sodeguchi: 0.1, obi: 0x5a4a38 },
  ueki2: { seed: 0, cloth: 0x2f3d4a, hem: 0.38, suneiro: 0x2b3038, momo: 0x2b3038, sleeve: 0.1, sodeguchi: 0.1, obi: 0x4a3f34, h: 0.96, wide: 0.97 },
};
/** 組の中の順（people_shiro_goten.py と同じ）。 */
export const ORDER = ['tono', 'katana', 'cha', 'kinju1', 'kinju2', 'niwaban', 'ueki1', 'ueki2'];

// ---- 本 ----
const C5 = Math.cos(0.5), S5 = Math.sin(0.5);
/** 書見台の、本の面の点（読む人の左が +u・上が +v・面からの高さ up）→ 組の座標。 */
const hon = (u, v, up = 0.03) => [DAI[0] + u, J + 0.415 + up * C5 + v * S5, DAI[1] + 0.03 + v * C5 - up * S5];
/** 目で行を追う: 右の丁から左の丁へ 10 行。1 行は GYO 秒。 */
const GYO = 2.2;
const yomu = (t0) => (t) => {
  const u = Math.max(0, t - t0) / GYO, i = Math.floor(u) % 10, f = u - Math.floor(u), k = smooth(f / 0.86), next = smooth((f - 0.88) / 0.12);
  return { to: [...[hon(lerp(-0.115, 0.115, (i + next * (i < 9 ? 1 : -9)) / 9), lerp(0.09, -0.09, k * (1 - next)))].map(([x, y, z]) => [x, z, y])[0]] };
};
/** 丁をめくる（左の手）。t に紙の端をつまみ、右へ返す。返り値は、手を戻し始める時刻。 */
function mekuru(y, m, t) {
  const go = (s) => smooth((s - t - 0.1) / 0.85), edge = (s) => { const a = PI * go(s); return hon(0.128 * Math.cos(a), -0.07 + 0.02 * Math.sin(a), 0.034 + 0.126 * Math.sin(a)); };
  y.hand('L', t - 0.62, 0.62, IRO(hon(0.135, -0.075, 0.05), [-0.75, -0.2, 0.6], [-0.3, -0.85, -0.3], 'tsumami', [0.8, -0.7, -0.3]));
  // 手は、丁が立ち上がって向こうへ倒れかかる所まで付いて行って、放す
  const te1 = (s) => edge(Math.min(s, t + 0.56));
  y.hand('L', t + 0.05, 0.1, (s) => IRO(te1(s), unit([-0.75 + 0.5 * go(s), -0.1, 0.6]), unit([-0.4, -0.7 + 0.9 * go(s), -0.3]), 'tsumami', [0.8, -0.7, -0.3]));
  m.open(t + 0.08, 0.02, 0.04).open(t + 0.12, 1, 0.8).open(t + 1.05, 0, 0);
  return t + 1.05;
}
/** 脇息に置いた左の手・ももの上の右の手。 */
const HIJI = IRO([KYO[0] - 0.02, J + 0.31, KYO[1] + 0.12], [-0.12, -0.12, 1], [0.05, -1, -0.05], 'hira', [0.75, -0.75, -0.7]),
  YORU = { lean: 0.07, curl: 0.06, roll: 0.05 }; // 脇息へ、わずかに寄る

/** 刀持ちの手（胸の座標）。右の手は袱紗ごしに鞘のまん中・左の手は鞘の下。 */
const KATANA_R = { p: [-0.235, 1.045, 0.245], f: [0.75, 0.0, 0.62], n: [0.62, 0.0, -0.75], hold: 'kobushi', pole: [-0.85, -0.75, 0.05] },
  KATANA_L = { p: [-0.185, 0.83, 0.262], f: [-0.8, -0.05, 0.55], n: [0.0, 1.0, 0.1], hold: 'hira', pole: [0.75, -0.7, 0.1] };

function make(MATSU) {
  const yuka = yukaOf(O, (px, py, x, z) => (Math.abs(x - ZA[0]) < 0.46 && z > ZA[1] - 0.55 && z < ZA[1] + 0.42 ? J + SHIKI : null)),
    T = new Nin({ x: ZA[0], z: ZA[1], a: 0, shisei: 'seiza', h: LOOK.tono.h, yuka, karada: YORU, L: HIJI, kao: yomu(-6) }),
    A = new Nin({ x: ZA_KATANA[0], z: ZA_KATANA[1], a: -0.12, shisei: 'seiza', h: LOOK.katana.h, yuka, R: KATANA_R, kao: [0.1, 0.1, 0] }),
    B = new Nin({ x: CHA0[0], z: CHA0[1], a: PI / 2, shisei: 'sugu', h: LOOK.cha.h, yuka, R: te('sasage'), L: te('sasage', 'L'), kao: [0, 0.12, 0] }),
    C = new Nin({ x: ZA_E[0], z: ZA_E[1], a: -PI / 2 - 0.12, shisei: 'seiza', h: 1, yuka, kao: [0.05, 0.14, 0] }),
    D = new Nin({ x: ZA_W[0], z: ZA_W[1], a: PI / 2 + 0.12, shisei: 'seiza', h: 1, yuka, kao: [-0.05, 0.14, 0] }),
    dai = new Mochi('shokendai', { on: 'yuka', p: at(DAI, J) }, {}, T),
    kyo = new Mochi('kyosoku', { on: 'yuka', p: at(KYO, J) }, {}, T),
    shiki = new Mochi('shitone', { on: 'yuka', p: [ZA[0], J, ZA[1] - 0.06] }, {}, T),
    daito = new Mochi('daito', { on: 'R', who: A, flip: true, slide: -0.2 }, { seed: 0 }, A),
    fukusa = new Mochi('fukusa', { on: 'R', who: A, flip: true }, {}, A),
    ogi = new Mochi('ogi', null, { seed: 1 }, T),
    m = {};
  // 茶碗と台: 台は両の手のまん中に載る
  const te2 = (y, up = 0.028) => (t) => {
    const q = y.core(t), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p), f = Nin.dirStage(q.where, [0, 0, 1]);
    return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + up, (a[2] + b[2]) / 2], y: UP, z: f };
  };
  const chadai = new Mochi('chadai', { on: te2(B) }, {}, B),
    chawan = new Mochi('chawan', { on: te2(B, 0.078) }, {}, B);

  // ================================================================ 書見（0 〜）
  m.mekuru = [9.6];
  T.look(-5.9, 0.1, yomu(-6));
  mekuru(T, dai, 9.6);
  T.hand('L', 10.3, 0.9, HIJI);
  T.look(9.9, 0.6, yomu(10.4));
  // 鋏の音に、目を上げる
  m.nagame = 21.5;
  T.miru(21.5, 1.1, [1.2, 14, 1.9]);
  T.trunk(21.6, 1.2, { lean: 0.015, curl: 0.03, roll: 0.075 });
  T.brow(21.7, 0.5, 0.35);
  T.miru(25.0, 1.6, [2.4, 14, 3.4]); // 梢と、空
  T.brow(26.6, 0.6, 0);
  T.look(29.2, 1.0, yomu(29.6));
  T.trunk(29.2, 1.2, YORU);

  // ================================================================ 茶（26 〜）
  m.cha = 25.4;
  B.kakure(-1e9, 25.4);
  let b = B.yuku(25.4, [CHA1, CHA2], { how: 'suri', te: null, v: 0.84, round: 0.5 });
  b = B.turn(b, -PI / 2, 0.75);
  b = B.yuku(b - 0.05, [CHA_ZA], { how: 'suri', te: null, step: 0.3 });
  B.mae(b, 0.4, 0.2);
  b = B.suwaru(b + 0.1, { hands: false });
  // 台を、膝の前に置く
  const OKI = [CHA_ZA[0] - 0.44, H, CHA_ZA[1]], OKU = IRO([OKI[0] + 0.0, H + 0.035, OKI[2] + 0.105], [-0.9, -0.25, -0.35], [0, 0.5, -0.9], 'hira', [0.1, 0.4, 1]), OKU_L = IRO([OKI[0] + 0.0, H + 0.035, OKI[2] - 0.105], [-0.9, -0.25, 0.35], [0, 0.5, 0.9], 'hira', [0.1, 0.4, -1]);
  B.hand('R', b, 0.9, OKU);
  B.hand('L', b, 0.9, OKU_L);
  B.trunk(b, 0.9, { lean: 0.8, curl: 0.1 });
  B.look(b, 0.7, [0, 0.66, 0]);
  chadai.put(b + 0.95, { on: 'yuka', p: OKI, z: [-1, 0, 0] }, 0.1);
  chawan.put(b + 0.95, { on: 'yuka', p: [OKI[0], H + 0.05, OKI[2]], z: [-1, 0, 0] }, 0.1);
  b = B.rei(b + 1.1, 'gyo', { down: 1.05, hold: 0.8, up: 1.1 });
  m.rei = b;
  // また捧げて、立って、上段へ
  B.hand('R', b, 0.7, OKU);
  B.hand('L', b, 0.7, OKU_L);
  B.trunk(b, 0.7, { lean: 0.8, curl: 0.1 });
  B.look(b, 0.6, [0, 0.62, 0]);
  chadai.put(b + 0.8, { on: te2(B) }, 0.12);
  chawan.put(b + 0.8, { on: te2(B, 0.078) }, 0.12);
  B.te('RL', b + 0.85, 0.9, 'sasage');
  B.trunk(b + 0.85, 0.9, { lean: 0.04, curl: 0.03 });
  B.look(b + 0.9, 0.7, [0, 0.12, 0]);
  b = B.tatsu(b + 1.6, { hands: null });
  const IRI = [ZA[0] + 1.62, ZA[1] + 0.98];
  b = B.yuku(b, [[2.35, CHA_ZA[1] + 0.02], IRI], { how: 'suri', te: null, v: 0.6, step: 0.34, end: toward(IRI, CHA_MAE) });
  b = B.suwaru(b + 0.05, { hands: false, long: 1.3, to: KIZA });
  b = B.shikko(b, CHA_MAE);
  const MUKAU = toward(CHA_MAE, [ZA[0], ZA[1] + 0.12]);
  B.shift(b, 0.55, CHA_MAE, { yaw: MUKAU });
  B.pose(b, 0.7, SEIZA);
  b += 0.7;
  // 台ごと、目より低く差し出す。目は伏せる
  const DASU = [ZA[0] + 0.33, J + 0.485, ZA[1] + 0.47], V = [Math.sin(MUKAU), 0, Math.cos(MUKAU)], S = [Math.cos(MUKAU), 0, -Math.sin(MUKAU)], // V 前・S 左
    dasu = (k) => IRO([DASU[0] + k * 0.1 * S[0], DASU[1] - 0.028, DASU[2] + k * 0.1 * S[2]], unit([V[0] - k * 0.1 * S[0], 0.05, V[2] - k * 0.1 * S[2]]), unit([-k * 0.75 * S[0], 0.7, -k * 0.75 * S[2]]), 'hira', [k * S[0] * 0.8, -0.8, k * S[2] * 0.8]);
  B.hand('R', b, 1.0, dasu(-1));
  B.hand('L', b, 1.0, dasu(1));
  B.trunk(b, 1.0, { lean: 0.42, curl: 0.09 });
  B.look(b + 0.1, 0.9, [0, 0.62, 0]);
  const W = b + 1.0; // 差し出し終える
  m.dasu = W;

  // 藩主: 本から目を離し、手を膝に。小姓のほうへ向いて、茶碗を取る
  T.look(W - 5.4, 0.8, (t) => ({ to: kaoOf(B, t) }));
  T.te('RL', W - 3.2, 0.9, 'hiza');
  T.trunk(W - 3.4, 1.2, { lean: 0.05, curl: 0.03 });
  T.trunk(W + 0.1, 0.9, { lean: 0.24, curl: 0.05, twist: 0.34 });
  T.miru(W, 0.6, [DASU[0], DASU[2], DASU[1] + 0.08]);
  T.hand('R', W + 0.15, 0.85, IRO([DASU[0] - 0.062, DASU[1] + 0.088, DASU[2] - 0.03], [0.82, -0.08, 0.5], [0.45, 0, -0.85], 'hira', [-0.8, -0.65, -0.1]));
  T.hand('L', W + 0.35, 0.85, IRO([DASU[0] + 0.02, DASU[1] - 0.012, DASU[2] - 0.14], [0.05, 0.1, 1], [0, 1, 0.1], 'hira', [0.8, -0.8, -0.1]));
  const TORU = W + 1.1;
  /** 茶碗を持つ右の手（茶碗の右のわきに添える）と、下から受ける左の手。茶碗の所は [左, 上, 前]（胸の座標）。 */
  const motsu = (p, k = 0) => [{ p: [p[0] - 0.066, p[1] + 0.035, p[2] - 0.022], f: [0.55, 0.1 + 0.25 * k, 0.8], n: [0.85, 0, -0.5], hold: 'hira', pole: [-0.85, -0.7, -0.05] }, { p: [p[0] + 0.012, p[1] - 0.022, p[2] - 0.03], f: [-0.45, 0.05 + 0.2 * k, 0.9], n: [0, 1, -0.05 - 0.4 * k], hold: 'hira', pole: [0.85, -0.75, -0.05] }];
  const MUNE = [0, 1.02, 0.29], KUCHI = [0, 1.325, 0.205],
    nomu = (t0, long, p, k = 0) => { const [r, l] = motsu(p, k); T.hand('R', t0, long, r); T.hand('L', t0, long, l); };
  /** 茶碗は、藩主の両の手の間。傾きは k。 */
  let katamuki = () => 0;
  chawan.put(TORU, { on: (t) => {
    const q = T.core(t), r = Nin.stage(q.where, q.R.p), l = Nin.stage(q.where, q.L.p), g = q.chest, side = Nin.dirStage(q.where, g.dir([1, 0, 0])), fw = Nin.dirStage(q.where, g.dir([0, 0, 1])), k = katamuki(t);
    const p = [0, 1, 2].map((i) => 0.5 * (r[i] + 0.062 * side[i] + 0.022 * fw[i] - (i === 1 ? 0.035 : 0)) + 0.5 * (l[i] - 0.012 * side[i] + 0.03 * fw[i] + (i === 1 ? 0.022 : 0)));
    return { p, y: unit([-fw[0] * Math.sin(k), Math.cos(k), -fw[2] * Math.sin(k)]), z: unit([fw[0], 0, fw[2]]) };
  } }, 0.16);
  m.toru = TORU;
  nomu(TORU + 0.12, 1.2, MUNE);
  T.trunk(TORU + 0.2, 1.2, { lean: 0.05, curl: 0.05 });
  T.look(TORU + 0.4, 0.9, [0, 0.42, 0]);
  // 軽く押し戴いて、三口
  nomu(TORU + 1.5, 0.7, [0, 1.16, 0.27]);
  T.look(TORU + 1.5, 0.7, [0, 0.3, 0]);
  const KUTI = [TORU + 2.7, TORU + 4.9, TORU + 7.0];
  m.susuru = KUTI.map((s) => s + 0.75);
  KUTI.forEach((s, i) => {
    nomu(s, 0.75, KUCHI, 1);
    T.look(s, 0.75, [0, -0.02 - 0.05 * i, 0]);
    T.trunk(s, 0.8, { lean: 0.02 - 0.03 * i, curl: 0.02 });
    nomu(s + 1.35, 0.7, [0, 1.13, 0.28]);
    T.look(s + 1.35, 0.6, [0, 0.16, 0]);
    T.trunk(s + 1.35, 0.7, { lean: 0.05, curl: 0.04 });
  });
  chawan.open(0, 1, 0);
  KUTI.forEach((s, i) => chawan.open(s + 0.8, [0.68, 0.34, 0.03][i], 0.5));
  katamuki = (t) => KUTI.reduce((k, s, i) => Math.max(k, (0.62 + 0.24 * i) * smooth((t - s - 0.5) / 0.35) * smooth((s + 1.5 - t) / 0.3)), 0);
  T.lids(KUTI[2] + 0.4, 0.3, 0.6);
  T.lids(KUTI[2] + 1.3, 0.3, 0);
  // 小姓は、待つ間、台を膝の上に引いて、頭を下げている
  const HIZA_DAI = { p: [-0.105, 0.985, 0.33], f: [0.1, 0.0, 1], n: [0.7, 0.7, 0], hold: 'hira', pole: [-0.85, -0.7, 0.1] };
  B.te('RL', TORU + 0.7, 0.9, HIZA_DAI);
  B.trunk(TORU + 0.7, 0.9, { lean: 0.2, curl: 0.06 });
  B.look(TORU + 0.7, 0.9, [0, 0.55, 0]);
  // 茶碗を戻す
  const KAESU = KUTI[2] + 2.5;
  m.kaesu = KAESU;
  T.miru(KAESU - 0.5, 0.6, [DASU[0], DASU[2], DASU[1]]);
  B.hand('R', KAESU - 0.6, 0.8, dasu(-1));
  B.hand('L', KAESU - 0.6, 0.8, dasu(1));
  B.trunk(KAESU - 0.6, 0.8, { lean: 0.42, curl: 0.09 });
  T.trunk(KAESU - 0.2, 0.9, { lean: 0.24, curl: 0.05, twist: 0.34 });
  T.hand('R', KAESU - 0.2, 0.9, IRO([DASU[0] - 0.062, DASU[1] + 0.088, DASU[2] - 0.03], [0.82, -0.08, 0.5], [0.45, 0, -0.85], 'hira', [-0.8, -0.65, -0.1]));
  T.hand('L', KAESU - 0.2, 0.9, IRO([DASU[0] + 0.02, DASU[1] + 0.028, DASU[2] - 0.14], [0.05, 0.1, 1], [0, 1, 0.1], 'hira', [0.8, -0.8, -0.1]));
  const MODOSU = KAESU + 0.8;
  chawan.put(MODOSU, { on: te2(B, 0.078) }, 0.16);
  T.te('RL', MODOSU + 0.12, 0.8, 'hiza');
  T.trunk(MODOSU + 0.15, 0.9, { lean: 0.04, curl: 0.03 });
  T.look(MODOSU + 0.2, 0.4, [0.42, 0.34, 0]); // 小姓へ、軽くうなずく
  T.look(MODOSU + 0.65, 0.5, [0.42, 0.14, 0]);
  // 小姓は下がる
  b = MODOSU + 0.6;
  B.te('RL', b, 0.8, HIZA_DAI);
  B.trunk(b, 0.8, { lean: 0.1, curl: 0.05 });
  B.pose(b + 0.3, 0.5, KIZA);
  b = B.shikko(b + 0.7, [ZA[0] + 1.42, ZA[1] + 1.02], { tempo: 0.56 });
  B.trunk(b, 0.6, { lean: 0.4, curl: 0.08 });
  B.look(b, 0.5, [0, 0.6, 0]);
  B.trunk(b + 0.95, 0.6, { lean: 0.05, curl: 0.03 });
  B.te('RL', b + 0.95, 0.7, 'sasage');
  B.look(b + 1.0, 0.6, [0, 0.12, 0]);
  b = B.tatsu(b + 1.1, { hands: null, long: 1.4, from: false });
  b = B.yuku(b + 0.05, [[ZA[0] + 1.75, ZA[1] + 1.1]], { how: 'suri', te: null, v: 0.42, step: 0.24, face: B.a, back: 0 }); // 1 足、うしろへ引いてから向き直る
  b = B.turn(b, PI / 2, 0.95);
  b = B.yuku(b, [CHA2, CHA1, CHA0], { how: 'suri', te: null, v: 0.88, round: 0.45 });
  B.kakure(b, 1e9);
  m.saru = b;

  // ================================================================ 立って、縁へ
  const TATSU = MODOSU + 9.2;
  m.tatsu = TATSU;
  // 庭へ目をやって、近習に声を掛ける
  T.miru(MODOSU + 1.6, 1.1, [0.6, 14, 2.0]);
  T.trunk(MODOSU + 1.6, 1.2, { lean: 0.02, curl: 0.03 });
  T.look(MODOSU + 5.0, 0.7, (t) => ({ to: kaoOf(C, t) }));
  T.say(MODOSU + 5.6, MODOSU + 6.9, { big: 0.32, rate: 4.2 });
  T.brow(MODOSU + 5.6, 0.4, 0.3);
  T.brow(MODOSU + 7.1, 0.4, 0);
  let t = T.tatsu(TATSU, { long: 1.9, hands: 'momo' });
  T.mae(TATSU + 0.4, 0.8, 0.12);
  const UE = [[ZA[0] - 0.42, ZA[1] + 0.22], [ZA[0] - 0.62, ZA[1] + 1.25], [0.1, -5.7], [EN_TONO[0], -2.9], EN_TONO];
  T.yuku(t, UE, { how: 'suri', v: 0.72, round: 0.55, end: 0.1 });
  const DERU = T.ido.at(-1).t1;
  m.deru = DERU;
  T.te('R', DERU - 0.2, 0.7, 'waki');
  T.te('L', DERU - 0.2, 0.7, 'momo');
  // 近習: 声に手を突いて答え、立たれると、真の礼で送る
  C.look(MODOSU + 5.2, 0.5, (s) => ({ to: kaoOf(T, s) }));
  C.rei(MODOSU + 7.1, 'gyo', { down: 0.8, hold: 0.6, up: 0.9 });
  C.say(MODOSU + 8.0, MODOSU + 8.5, { big: 0.4, rate: 3 });
  for (const [y, s] of [[C, TATSU + 2.75], [D, TATSU + 1.2]]) {
    y.look(s - 0.3, 0.3, [0, 0.3, 0]);
    y.rei(s, 'shin', { down: 1.2, hold: 99, modosu: false });
  }
  // 藩主が過ぎると、近習の 1 人は起きて付いて行き、入側に控える
  const SUGI = t + 6.6;
  let c = C.okiru(SUGI, 1.1);
  D.okiru(SUGI + 1.2, 1.5, 0.12);
  c = C.tatsu(c, { hands: 'momo', long: 1.35 });
  const HIKAE = [-0.32, 1.35];
  c = C.yuku(c - 0.1, [[1.35, -2.9], [0.3, -1.0], HIKAE], { how: 'suri', v: 0.95, round: 0.6, end: 0.42 });
  c = C.suwaru(c, { long: 1.45 });
  C.rei(c + 0.1, 'so', { down: 0.7, hold: 0.8, up: 0.8 });
  // 刀持ちは、左うしろを、2 足おくれて
  A.look(TATSU, 0.6, (s) => ({ to: kaoOf(T, s) }));
  A.hand('L', TATSU, 0.7, KATANA_L);
  let a = A.tatsu(TATSU + 0.5, { hands: null, long: 1.7 });
  A.mae(a, 0.6, 0.1);
  const A_HIKAE = [1.72, 1.32];
  a = A.yuku(a + 0.55, [[ZA_KATANA[0] - 0.15, ZA_KATANA[1] + 1.15], [0.95, -5.75], [1.75, -3.0], A_HIKAE], { how: 'suri', te: null, v: 0.76, round: 0.5, end: 0.05 });
  a = A.suwaru(a, { hands: false, long: 1.7 });
  A.te('L', a - 0.5, 0.6, 'hiza');
  A.look(a, 0.6, (s) => ({ to: kaoOf(T, s) }));

  // ================================================================ 縁から、庭を見る
  t = DERU;
  T.miru(t - 1.2, 1.1, [1.0, 9, 0.6]); // まず、足もとの庭
  T.miru(t + 1.8, 1.6, [MATSU[0] - 1.2, MATSU[1] - 1.6, 1.6]); // 松と、梯子から下りる者
  T.turn(t + 2.0, 0.42, 1.0);
  T.miru(t + 6.2, 1.4, [MATSU[0], MATSU[1], 3.6]); // 梢
  T.trunk(t + 6.2, 1.4, { lean: -0.01, curl: 0.0 });
  T.miru(t + 10.2, 1.0, [MATSU[0] - 1.6, MATSU[1] - 2, 0.6]); // 控えたのを見届ける
  T.trunk(t + 10.2, 1.0, { lean: 0.04, curl: 0.03 });
  T.miru(t + 12.6, 0.9, [MATSU[0] - 0.4, MATSU[1], 2.4]);
  // 扇を抜いて、枝を指す
  const OGI = t + 12.8;
  m.ogi = OGI;
  T.hand('R', OGI, 0.6, { p: [-0.07, 0.985, 0.2], f: [0.78, 0.2, 0.35], n: [0.1, -0.1, -1], hold: 'tsumami', pole: [-0.95, -0.35, 0] });
  T.nugu(OGI + 0.62, 'ogi');
  ogi.put(OGI + 0.62, { on: 'R', who: T });
  const YUBI = (s) => {
    const w = T.whereAt(s), d = unit([MATSU[0] - 0.4 - w.x, 1.75, MATSU[1] - w.z]), p = [w.x + d[0] * 0.52 - 0.16 * Math.cos(w.a), w.hop + 1.23, w.z + d[2] * 0.52 + 0.16 * Math.sin(w.a)];
    return nigiru('R', p, d, [0.75, 0.55, -0.35], [-0.8, -0.75, 0]);
  };
  T.hand('R', OGI + 0.75, 1.0, YUBI);
  T.say(OGI + 1.5, OGI + 3.4, { big: 0.36, rate: 4.0 });
  T.hand('R', OGI + 4.0, 0.9, { p: [-0.12, 0.99, 0.235], f: [0.7, 0.05, 0.6], n: [0.2, 0.1, -1], hold: 'kobushi', pole: [-0.95, -0.4, 0] });
  T.hand('R', OGI + 4.95, 0.6, { p: [-0.07, 0.985, 0.2], f: [0.78, 0.2, 0.35], n: [0.1, -0.1, -1], hold: 'tsumami', pole: [-0.95, -0.35, 0] });
  T.nugu(OGI + 5.6, 'ogi', false);
  ogi.put(OGI + 5.6, null);
  T.te('R', OGI + 5.7, 0.7, 'waki');
  T.look(OGI + 4.4, 0.6, [0.42, 0.16, 0]); // うなずく
  T.look(OGI + 5.0, 0.5, [0.42, 0.02, 0]);
  // 近習は、松を見て、頭を下げる
  C.miru(OGI + 1.3, 0.7, [MATSU[0], MATSU[1], 2.4]);
  C.rei(OGI + 3.5, 'so', { down: 0.7, hold: 0.7, up: 0.9 });
  C.say(OGI + 4.2, OGI + 4.8, { big: 0.4, rate: 3 });
  // 風と空。ひと息ついて、庭の者へうなずく
  T.miru(OGI + 6.6, 1.2, [-1.5, 14, 6.5]);
  T.trunk(OGI + 6.7, 1.3, { lean: -0.03, curl: -0.01 });
  T.lids(OGI + 8.1, 0.4, 0.55);
  T.lids(OGI + 9.3, 0.4, 0);
  T.trunk(OGI + 9.4, 1.0, { lean: 0.03, curl: 0.03 });
  T.look(OGI + 9.6, 0.7, [0.2, 0.32, 0]);
  T.look(OGI + 10.4, 0.6, [0.1, 0.05, 0]);

  // ================================================================ 戻る
  const KAERU = OGI + 11.2;
  m.kaeru = KAERU;
  t = T.turn(KAERU, PI, 1.5);
  T.te('RL', KAERU + 0.3, 0.7, 'momo');
  T.mae(KAERU + 0.3, 0.7, 0.08);
  C.rei(KAERU - 0.2, 'gyo', { down: 0.9, hold: 3.6, up: 1.1 });
  A.look(KAERU, 0.5, [0, 0.35, 0]);
  A.trunk(KAERU, 0.8, { lean: 0.28, curl: 0.05 });
  t = T.yuku(t, [[EN_TONO[0], -2.9], [0.1, -5.7], [ZA[0] - 0.62, ZA[1] + 1.25], [ZA[0] - 0.42, ZA[1] + 0.2], ZA], { how: 'suri', v: 0.74, round: 0.55, end: 0 });
  T.te('RL', t - 0.1, 0.5, 'momo');
  t = T.suwaru(t + 0.05, { long: 1.9 });
  m.suwaru = t;
  D.rei(KAERU + 5.0, 'shin', { down: 1.2, hold: 3.4, up: 1.4 });
  D.look(KAERU + 11.5, 0.6, [-0.05, 0.14, 0]);
  // 刀持ちと近習も、もとの座へ
  A.trunk(KAERU + 3.0, 0.8, { lean: 0.05, curl: 0.03 });
  A.hand('L', KAERU + 3.0, 0.7, KATANA_L);
  a = A.tatsu(KAERU + 3.4, { hands: null, long: 1.6 });
  A.mae(a, 0.5, 0.1);
  a = A.turn(a, PI, 1.1);
  a = A.yuku(a, [[1.75, -3.0], [0.95, -5.75], [ZA_KATANA[0] - 0.1, ZA_KATANA[1] + 1.15], ZA_KATANA], { how: 'suri', te: null, v: 0.8, round: 0.5, end: -0.12 });
  a = A.suwaru(a, { hands: false, long: 1.7 });
  A.te('L', a - 0.5, 0.7, 'hiza');
  A.look(a, 0.6, [0.1, 0.1, 0]);
  c = C.tatsu(KAERU + 5.9, { hands: 'momo', long: 1.4 });
  c = C.turn(c, -PI + 0.5, 0.95);
  c = C.yuku(c, [[0.3, -1.0], [1.35, -2.9], ZA_E], { how: 'suri', v: 0.9, round: 0.6, end: -PI / 2 - 0.12 });
  c = C.suwaru(c, { long: 1.6 });
  C.look(c, 0.5, [0.05, 0.14, 0]);
  // 藩主は、脇息に手を置いて、また本へ
  T.hand('L', t + 0.5, 0.9, HIJI);
  T.trunk(t + 0.5, 1.1, YORU);
  const LEN = Math.max(t + 13, a + 1, c + 1); // しばらくは、静かに読む
  T.look(t + 0.6, 0.9, yomu(LEN - 6));
  m.len = LEN;
  return { who: { tono: T, katana: A, cha: B, kinju1: C, kinju2: D }, things: [dai, kyo, shiki, daito, fukusa, ogi, chadai, chawan], len: LEN, marks: m, DERU, KAERU };
}
let made = {};
/** 配役と道具。g は、組の値（matsu: 松の根もとの所 [左, 前]）。 */
export const cast = (g = null) => (made[(g?.matsu ?? MATSU).join()] ||= niwa(make(g?.matsu ?? MATSU), O, LOOK, g?.matsu ?? MATSU));
/** 夕立のとき（people_shiro_goten_ame.js）: 庭番は縁の西の端の軒へ、植木の 2 人は松の下へ入る。座敷の人は、そのまま続ける（庭の人が戻るまでは、雨をながめている形になる）。 */
export const ame = {
  yado: (C, g) => {
    const [mx, mz] = g?.matsu ?? MATSU;
    return { niwaban: { to: [-15.1, 4.05], a: 0.1 }, ueki1: { to: [mx + 0.55, mz - 0.75], a: Math.PI + 0.35 }, ueki2: { to: [mx + 0.95, mz + 0.1], a: Math.PI - 0.1 } };
  },
};
