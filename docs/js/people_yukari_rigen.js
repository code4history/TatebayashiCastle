// 長澤理玄の家の昼: 座敷の診察（母に抱かれた子の脈・舌・薬）、縁の薬研、庭の作りかけの翼。three.js に頼らない。
//
// もとにした記録は docs/research/yukari.md の 3 節: 総髪に鉢巻・いつも差していた朱鞘の長剣・豪放な人となり、
// 「人にして空中を飛べざることなし」と、雀の羽の割合で羽翼をこしらえた話。だれが手伝い、だれが見ていたかは、この模型で決めた。
//
// 筋（ひと巡り 126 秒ほど）: 理玄が子の脈をとり、舌を出させ（自分が先に、おどけて出して見せる）、百味箪笥の薬を匙で量って包み、母へ渡す。
// 子が庭の翼を指さすと、理玄は膝を打って立ち、庭へ降り、弟の弘が羽を結んでいる翼を腕に付けて、ばさりと打つ。せっかく付けた羽が、五枚抜けて落ちる。
// 理玄は笑って戻り、弘は、また一枚ずつ結び直す。となりの子が二人、塀の上からのぞいている。縁では、父の周玄が薬研を押している。
//
// 座敷の座標: 九畳のまん中が原点・+z が庭・+x は庭を向いた人の左（見る人から右）。y は畳の面が 0。
import { ANKLE, NECK, add, clamp, cross, frameOf, mix, quatOf, slerp, smooth, unit } from './people_yukari_hone.js';
import { TE, Yaku, aruku, gripL, hash, mirror, toward } from './people_yukari_kata.js';
import { Mono, gripOf } from './people_yukari_mono.js';

const PI = Math.PI,
  TAU = PI * 2,
  UP = [0, 1, 0];

// ---- 人の見かけ（people_yukari_yakusha.js の makeYakusha）----
export const LOOK = {
  rigen: { seed: 2, hair: 'bald', kami: ['sohatsu', 'hachimaki'], cloth: 0x34425a, lower: 0x4d443a, stripe: 0x3b342c, obi: 0x1b1c20, mon: false, tabi: 0xe6e0d0, h: 1.02 },
  shugen: { seed: 5, hair: 'bald', kami: ['hige'], cloth: 0x5d5a52, lower: null, obi: 0x2c2a28, mon: false, tabi: 0xe6e0d0, h: 0.95 },
  hiroshi: { seed: 1, cloth: 0x4a6482, lower: 0x5c5444, mon: false, tabi: null, h: 0.97, sleeve: 0.13 },
  haha: { role: 'onna', seed: 1, hair: 'marumage', cloth: 0x86604a, lower: null, obi: 0x2f3d52, mon: false, tabi: null, h: 0.93, sleeve: 0.4 },
  osanago: { seed: 5, hair: 'short', young: true, atama: 1.62, wide: 1.1, tall: 0.93, cloth: 0xb0483a, lower: null, obi: 0x3a3a30, mon: false, tabi: null, h: 0.5, sleeve: 0.17, hem: 0.5 },
  tarobo: { seed: 0, hair: 'short', young: true, atama: 1.18, wide: 1.05, tall: 0.96, cloth: 0x3f5878, lower: null, obi: 0x5a4a30, mon: false, tabi: null, h: 0.76, sleeve: 0.2, hem: 0.62 },
  okiyo: { seed: 4, hair: 'chigo', young: true, atama: 1.38, wide: 1.07, tall: 0.94, cloth: 0xb86a4c, lower: null, obi: 0x7a2f2a, mon: false, tabi: null, h: 0.62, sleeve: 0.24, hem: 0.7 },
};

// ---- 床と地面の高さ ----
/** 畳の面から、縁の板まで・家を据えた地面まで・沓脱石（まん中と、上の面の高さ）。 */
export const EN = -0.035,
  TSUCHI = -0.385,
  ISHI = { x: 0.72, z: 3.1, h: 0.217 };
/** 庭の地面の、家を据えた所からの高低（m）。町では people_yukari_props.js が、町の地面から読む形に差し替える。 */
export const jimen = { at: () => 0 };
export const tsuchi = (x, z) => TSUCHI + jimen.at(x, z),
  yuka = (x, z) => (z < 1.86 ? 0 : z < 2.76 ? EN : Math.abs(x - ISHI.x) < 0.6 && z < 3.42 ? tsuchi(ISHI.x, ISHI.z) + ISHI.h : tsuchi(x, z));

/** 歩いて、着いてから end へ向き直る（始めも、向きが大きく違えば、先に向き直る）。 */
export const yuku = (y, t, pts, end = null, o = {}) => {
  const go = toward([y.x, y.z], pts[0]), d = Math.atan2(Math.sin(go - y.a), Math.cos(go - y.a)), t1 = aruku(y, Math.abs(d) > 0.7 ? y.turn(t, y.a + d) : t, pts, o);
  return end == null ? t1 : y.turn(t1, end);
};

// ---- 物と人の所 ----
/** 理玄の座る所・母の座る所・薬の卓・百味箪笥・薬研・周玄。 */
export const SEAT = { x: 0.42, z: -0.72, a: -1.15 },
  HAHA = { x: -0.72, z: -0.5, a: 1.25 },
  LAP = { fore: 0.2, migi: 0.075, y: 0.21, a: 0.2 },
  TAKU = { p: [0.172, 0, -0.065], a: -0.36 }, // 理玄が立つとき、膝が卓の角に当たらない所
  TANSU = { p: [0.62, 0, -1.6] },
  YAGEN = { p: [11.62, EN, 2.27] },
  SHUGEN = { x: 12.13, z: 2.27, a: -PI / 2 };
const onTaku = (left, fore, y = 0.2) => [TAKU.p[0] + left * Math.cos(TAKU.a) + fore * Math.sin(TAKU.a), y, TAKU.p[2] - left * Math.sin(TAKU.a) + fore * Math.cos(TAKU.a)];
const FORE_T = [Math.sin(TAKU.a), 0, Math.cos(TAKU.a)],
  LEFT_T = [Math.cos(TAKU.a), 0, -Math.sin(TAKU.a)];
/** 引き出しのしまう所（前板のまん中）と、卓に置く所。紙・匙の所。 */
const DASHI = [TANSU.p[0] + 0.055, 0.7325, TANSU.p[2] + 0.2],
  DASHI_T = onTaku(0.17, -0.13, 0.25),
  KAMI = onTaku(-0.03, -0.06, 0.2005),
  SAJI = onTaku(-0.17, -0.05, 0.206);

// ---- 翼 ----
/** 翼を台にのせたときの、付け根の所（高さは地面から）と、弘の座る所・籠。付いている羽の数（全部で 60 枚）と、結ぶ 1 枚ずつの所。 */
export const TSUBASA = { root: [1.3, 0.662, 9.4], n: 60, base: 35 },
  HIRO = { x: 1.05, z: 8.9, a: 0 },
  KAGO = [0.74, 8.66],
  MAI = 5;
const ITO = [0.6, 0.032, 0.0]; // 糸巻を置く所（翼の座標）
const slotOf = (k) => [0.05 + 0.128 * k, 0.018, -0.02]; // 翼の座標（+x が先・+z が前縁）
export const restWing = () => ({ p: [TSUBASA.root[0], tsuchi(TSUBASA.root[0], TSUBASA.root[2]) + TSUBASA.root[1], TSUBASA.root[2]], y: UP, z: [0, 0, -1] });
export const onWing = (f, [x, y, z]) => {
  const X = cross(f.y, f.z);
  return [0, 1, 2].map((i) => f.p[i] + X[i] * x + f.y[i] * y + f.z[i] * z);
};
/** 羽の落ちる所。 */
const CHIRU = [[0.35, 8.3], [1.0, 7.8], [-0.3, 7.95], [1.45, 8.25], [-0.02, 8.62]];

/** 弘が 1 枚結ぶのにかける秒と、始まり。 */
const YUU = { t0: 1.7, long: 15 };

// ================================================================ 理玄（座敷）
const HIZA = { ...TE.hiza, pole: [-0.6, -0.35, -0.6] },
  IRO = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });
/** つまんだ物の先を tip へ、d の向きに当てる右手（reach = つまむ所から先まで）。n は手のひらの向き。 */
export const tsumamu = (tip, d, n, reach = 0.075) => {
  const z = unit(d), x = unit(add(n, z, -(n[0] * z[0] + n[1] * z[1] + n[2] * z[2]))), y = cross(z, x), q = add(tip, z, -reach);
  return { stage: true, p: [0, 1, 2].map((i) => q[i] - 0.028 * x[i] - 0.034 * y[i] - 0.064 * z[i]), f: z, n: x, hold: 'tsumami' };
};
const PINCH = [0.028, 0.034, 0.064];
/** 子の頭のてっぺん（座敷の座標）。 */
const kashira = (K, t) => {
  const q = K.core(t), n = q.chest.point([0, NECK, 0]);
  return Yaku.stage(q.where, [n[0], n[1] + 0.47, n[2] - 0.02]);
};

function zashiki({ S, H, K }, m, T) {
  const say = (y, a, b, o) => y.say(T + a, T + b, o),
    nod = (y, t, base = [0, 0.05, 0], n = 1) => {
      for (let i = 0; i < n; i++) {
        y.look(T + t + i * 0.62, 0.26, [base[0], base[1] + 0.26, base[2] ?? 0]);
        y.look(T + t + i * 0.62 + 0.3, 0.28, base);
      }
    },
    TOKO = { to: [K.x, K.z, 0.66] }; // 子の顔
  // ---- 脈 ----
  S.look(T + 0.2, 0.5, TOKO);
  say(S, 0.5, 1.9, { big: 0.45 });
  S.trunk(T + 0.4, 0.9, { lean: 0.33, curl: 0.12 });
  S.hand('L', T + 0.5, 0.95, IRO([-0.135, 0.372, -0.47], [-1, 0.12, -0.04], [0.1, 1, 0.05], 'hira', [0.2, -0.75, 0.6]));
  H.look(T + 0.6, 0.6, { to: [K.x + 0.2, K.z, 0.45] });
  H.trunk(T + 0.8, 0.8, { lean: 0.12, curl: 0.06 });
  H.hand('R', T + 0.9, 0.8, IRO([-0.33, 0.43, -0.37], [0.6, -0.15, -0.55], [0.2, -0.75, -0.6], 'hira', [-0.4, -0.6, 0.6]));
  H.hand('R', T + 2.9, 0.9, DAKU.R);
  K.hand('L', T + 1.2, 1.1, IRO([-0.165, 0.43, -0.485], [1, -0.12, -0.08], [0.06, 1, 0.05], 'hira', [0.1, -0.8, -0.5]));
  K.look(T + 1.3, 0.6, { to: [S.x, S.z, 0.8] });
  S.hand('R', T + 2.4, 1.0, IRO([-0.15, 0.53, -0.515], [-0.62, -0.78, 0.1], [0.78, -0.62, 0], 'myaku', [-0.1, 0.1, -1]));
  S.look(T + 2.4, 0.6, { to: [-0.18, -0.49, 0.42] });
  // 目を閉じて、指の先に聴く
  S.lids(T + 4.0, 0.5, 1);
  S.look(T + 4.0, 0.9, [0.16, 0.12, 0.16]);
  S.trunk(T + 4.0, 0.9, { lean: 0.27, curl: 0.12 });
  H.look(T + 4.2, 0.8, { to: [S.x, S.z, 0.82] });
  S.look(T + 7.4, 0.8, [0.12, 0.2, -0.08]);
  K.look(T + 6.2, 0.5, { to: [S.x, S.z, 0.95], tilt: 0.25 }); // 鉢巻を、ふしぎそうに見る
  K.look(T + 8.6, 0.5, { to: [S.x, S.z, 0.8], tilt: -0.15 });
  S.lids(T + 10.4, 0.35, 0);
  S.look(T + 10.4, 0.5, [0, 0.02, 0]);
  nod(S, 10.9, [0, 0.05, 0], 2);
  S.hand('R', T + 11.7, 0.9, HIZA);
  S.hand('L', T + 12.0, 0.9, mirror(HIZA));
  K.hand('L', T + 12.0, 0.8, mirror(OITE));
  S.trunk(T + 11.9, 0.8, { lean: 0.12, curl: 0.06 });
  // ---- 舌。「あーん」と口を指すと、子は口を結んで、母の胸へ顔を伏せる ----
  S.look(T + 13.0, 0.4, TOKO);
  S.hand('R', T + 13.0, 0.7, { p: [-0.055, 1.335, 0.225], f: [0.35, 0.42, -0.84], n: [0.8, 0.2, 0.55], hold: 'yubi', pole: [-0.8, -0.6, 0.1] });
  S.trunk(T + 13.0, 0.7, { lean: 0.22, curl: 0.08 });
  S.aku(T + 13.4, T + 15.2, 0.85);
  K.look(T + 14.0, 0.45, [-1.25, 0.12, -0.2]);
  K.trunk(T + 14.0, 0.6, { lean: -0.02, curl: 0.1, twist: -0.55, roll: -0.16 });
  K.lids(T + 14.2, 0.3, 0.9);
  H.look(T + 14.4, 0.5, { to: [K.x, K.z, 0.6] });
  H.hand('R', T + 14.6, 0.8, IRO([-0.52, 0.5, -0.3], [-0.45, 0.35, -0.8], [0.1, -0.1, -1], 'hira', [-0.5, -0.8, 0.4]));
  say(H, 15.0, 16.4, { big: 0.3 });
  // 理玄は、頭をかいて……
  S.hand('R', T + 15.4, 0.6, (t) => ({ p: [-0.13, 1.545 + 0.012 * Math.sin((t - T) * 17), -0.035], f: [0.72, 0.62, -0.1], n: [0.6, -0.72, 0.2], hold: 'hira', pole: [-1, 0.25, 0.1] }));
  S.look(T + 15.4, 0.6, [0.1, -0.06, 0.2]);
  S.trunk(T + 15.5, 0.6, { lean: 0.05, curl: 0.04 });
  // べっかんこう: 下まぶたを指で引いて、舌を出す
  S.look(T + 17.3, 0.35, TOKO);
  S.trunk(T + 17.3, 0.5, { lean: 0.34, curl: 0.12 });
  S.hand('R', T + 17.3, 0.6, { p: [-0.085, 1.385, 0.185], f: [0.3, 0.62, -0.72], n: [0.85, 0.05, 0.4], hold: 'yubi', pole: [-0.9, -0.45, 0.1] });
  S.aku(T + 17.8, T + 21.3, 0.8);
  S.bero(T + 17.9, 0.3, 1);
  S.brow(T + 17.7, 0.4, 1);
  S.look(T + 18.5, 0.4, { ...TOKO, tilt: 0.3 });
  S.look(T + 19.5, 0.4, { ...TOKO, tilt: -0.3 });
  H.look(T + 17.9, 0.5, { to: [S.x, S.z, 0.85] });
  H.laugh(T + 18.6, T + 20.6, 0.4);
  K.lids(T + 18.0, 0.3, 0);
  K.look(T + 18.2, 0.6, { to: [S.x, S.z, 0.8], tilt: -0.1 });
  K.trunk(T + 18.7, 0.7, NOBI);
  K.laugh(T + 19.2, T + 20.9, 0.8);
  H.hand('R', T + 19.4, 0.9, DAKU.R);
  S.look(T + 20.6, 0.4, TOKO);
  S.bero(T + 21.0, 0.25, 0);
  S.brow(T + 21.2, 0.4, 0);
  S.hand('R', T + 21.2, 0.8, HIZA);
  // 子も、まねて出す。すかさず、のぞき込む
  K.aku(T + 21.2, T + 24.6, 0.9);
  K.bero(T + 21.4, 0.35, 1);
  K.look(T + 21.2, 0.4, { to: [S.x, S.z, 0.8], tilt: 0 });
  S.trunk(T + 21.8, 0.7, { lean: 0.5, curl: 0.12 });
  S.look(T + 21.9, 0.4, { ...TOKO, tilt: 0.24 });
  S.look(T + 23.1, 0.45, { ...TOKO, tilt: -0.22 });
  K.bero(T + 24.1, 0.3, 0);
  nod(S, 24.2, [0.06, 0.16, 0], 1);
  // 頭をなでる
  const YORU = [SEAT.x + 0.17 * Math.sin(SEAT.a), SEAT.z + 0.17 * Math.cos(SEAT.a)]; // 膝で寄って
  S.shift(T + 24.55, 0.5, YORU);
  S.trunk(T + 24.7, 0.7, { lean: 0.64, curl: 0.18 });
  S.shift(T + 27.95, 0.55, [SEAT.x, SEAT.z]);
  S.hand('R', T + 24.8, 0.75, (t) => {
    const p = kashira(K, t), k = Math.sin(clamp((t - T - 25.5) / 0.55, 0, 4) * PI) * 0.035;
    return IRO([p[0] + 0.035 + k, p[1] + 0.028, p[2] - 0.02], [-0.96, -0.12, 0.18], [-0.1, -1, 0], 'hira', [-0.3, -0.5, -0.8]);
  });
  K.look(T + 25.3, 0.5, { to: [S.x, S.z, 0.72], tilt: 0.1 });
  S.hand('R', T + 27.8, 0.85, HIZA);
  S.trunk(T + 27.9, 0.8, { lean: 0.08, curl: 0.05 });
  // 母へ、見立てを話す
  S.look(T + 27.9, 0.5, { to: [H.x, H.z, 0.86] });
  say(S, 28.4, 31.4, { big: 0.5 });
  S.hand('R', T + 28.7, 0.7, { p: [-0.17, 1.0, 0.34], f: [0.25, 0.1, 1], n: [0.1, 1, -0.1], hold: 'hira', pole: [-0.7, -0.8, 0] });
  H.look(T + 28.2, 0.5, [0.1, 0.04, 0]);
  nod(H, 29.6, [0.1, 0.05, 0], 2);
  S.hand('R', T + 31.2, 0.7, HIZA);

  // ---- 百味箪笥から、引き出しごと抜いて、卓へ ----
  const back = toward([S.x, S.z], [DASHI[0], DASHI[2]]);
  S.look(T + 31.6, 0.4, [-0.7, 0.05, 0]);
  S.trunk(T + 31.7, 0.55, { lean: 0.08, curl: 0.04, low: -0.05 });
  let t = S.turn(T + 31.7, back, 1.15) - T; // 32.85
  S.look(T + 32.3, 0.5, { to: [DASHI[0], DASHI[2], DASHI[1]] });
  S.trunk(T + 32.5, 0.8, { lean: 0.34, curl: 0.06 });
  const tsumami = ([x, y, z]) => IRO([x, y - 0.018, z + 0.095], [0, 0.02, -1], [-1, 0, 0], 'tsumami', [0.6, -0.8, 0.2]);
  S.hand('R', T + 32.4, 0.9, tsumami(DASHI));
  const PULL = [DASHI[0], DASHI[1], DASHI[2] + 0.28],
    dashi = m.dashi;
  // 引く: 引き出しは、手と一緒に、まっすぐ前へ
  dashi.put(T + 33.6, { on: 'yuka', p: PULL, z: [0, 0, 1] }, 0.85);
  S.hand('R', T + 33.6, 0.85, tsumami(PULL), { ease: smooth });
  S.trunk(T + 33.6, 0.85, { lean: 0.12, curl: 0.05 });
  // 両手で抱えて、卓へ向き直る
  const kakae = (s) => ({ p: [s * 0.068, 0.462, 0.385], f: [0, 0.05, 1], n: [-s, 0, 0], hold: 'hira', free: true, pole: [s * 0.7, -0.7, -0.1] });
  S.hand('L', T + 33.9, 0.6, IRO([PULL[0] - 0.066, PULL[1] - 0.01, PULL[2] - 0.06], [0.1, 0, -1], [1, 0, 0], 'hira', [-0.6, -0.8, 0.2]));
  S.hand('L', T + 34.55, 0.6, kakae(1));
  S.hand('R', T + 34.55, 0.6, kakae(-1));
  dashi.put(T + 34.55, { on: 'hiza', who: S, p: [0, 0.47, 0.31], y: UP, z: [0, 0, -1] }, 0.6);
  t = S.turn(T + 34.8, TAKU.a, 1.15) - T; // 35.95
  S.look(T + 35.0, 0.6, { to: [DASHI_T[0], DASHI_T[2], 0.2] });
  S.trunk(T + 35.9, 0.7, { lean: 0.36, curl: 0.14 });
  const oku = (s) => { const p = add(add(DASHI_T, LEFT_T, s * 0.068), FORE_T, 0.075); return IRO([p[0], p[1] + 0.004, p[2]], [FORE_T[0], -0.12, FORE_T[2]], LEFT_T.map((v) => -s * v), 'hira', [s * 0.8, -0.2, -0.6]); };
  dashi.put(T + 35.95, { on: 'yuka', p: DASHI_T, z: FORE_T.map((v) => -v) }, 0.65);
  S.hand('R', T + 35.95, 0.65, oku(-1));
  S.hand('L', T + 35.95, 0.65, oku(1));
  K.look(T + 32.5, 0.6, { to: [DASHI[0], DASHI[2], 0.75] });
  H.look(T + 32.4, 0.7, [-0.05, 0.02, 0]);
  K.look(T + 35.4, 0.6, { to: [KAMI[0], KAMI[2], 0.3] });
  H.look(T + 36.2, 0.7, { to: [KAMI[0], KAMI[2], 0.3] });

  // ---- 匙で量る（3 杯） ----
  const PALM = unit([0.62, -0.35, -0.42]),
    D0 = unit([0.18, -0.72, 0.66]),
    KONA = add(add(DASHI_T, FORE_T, 0.1), UP, -0.004), // 引き出しの中の、粉の面
    dip = add(KONA, UP, -0.006);
  S.hand('R', T + 36.75, 0.6, tsumamu(add(SAJI, [0, 0.02, 0]), D0, PALM, 0.03));
  S.look(T + 36.8, 0.4, { to: [KAMI[0], KAMI[2], 0.2] });
  S.hand('L', T + 36.85, 0.7, (() => { const p = add(add(DASHI_T, LEFT_T, 0.074), FORE_T, 0.03); return IRO([p[0], p[1] + 0.02, p[2]], [FORE_T[0], -0.2, FORE_T[2]], LEFT_T.map((v) => -v), 'hira', [0.8, -0.2, -0.6]); })());
  m.saji.put(T + 37.4, { on: 'R', who: S, off: PINCH }, 0.12);
  let u = 37.55;
  for (let k = 0; k < 3; k++) {
    // すくう → 指で、すり切る → 紙へ移して、とんと打つ
    S.hand('R', T + u, 0.55, tsumamu(add(KONA, UP, 0.045), D0, PALM));
    S.hand('R', T + u + 0.55, 0.32, tsumamu(dip, unit([0.24, -0.5, 0.83]), PALM));
    S.hand('R', T + u + 0.95, 0.5, tsumamu(add(KONA, UP, 0.09), unit([0.05, -0.06, 1]), PALM));
    m.saji.open(T + u + 0.95, 1, 0.01);
    S.look(T + u + 0.2, 0.4, { to: [KONA[0], KONA[2], 0.22] });
    S.hand('R', T + u + 1.5, 0.6, tsumamu(add(KAMI, UP, 0.075), unit([-0.12, -0.05, 1]), PALM));
    S.look(T + u + 1.5, 0.5, { to: [KAMI[0], KAMI[2], 0.2] });
    S.hand('R', T + u + 2.12, 0.28, tsumamu(add(KAMI, UP, 0.04), unit([-0.12, -0.72, 0.72]), unit([0.9, 0.1, 0.2])));
    m.saji.open(T + u + 2.34, 0, 0.01);
    m.kami.open(T + u + 2.3, (k + 1) / 3, 0.3);
    u += 2.75;
  }
  // 匙を置く（45.8）
  S.hand('R', T + 45.9, 0.55, tsumamu(add(SAJI, [0, 0.012, 0]), D0, PALM, 0.03));
  m.saji.put(T + 46.45, { on: 'yuka', p: SAJI, y: UP, z: FORE_T }, 0.12);
  // ---- 紙をたたむ ----
  const hashi = (l, f, y = 0.02) => add(add(add(KAMI, LEFT_T, l), FORE_T, f), UP, y),
    nR = unit([0.55, -0.8, -0.05]),
    tip = (p, s) => ({ ...tsumamu(p, unit([s * 0.25, -0.75, 0.55]), nR, 0.006), pole: [-0.9, -0.2, -0.5] }),
    tipL = (p) => {
      // 左の手は、右の手の左右を返して作る（卓の向きの中で）
      const z = unit([-0.25, -0.75, 0.55]), x = unit(add([-0.55, -0.8, -0.05], z, -([-0.55, -0.8, -0.05][0] * z[0] + 0.8 * 0.75 - 0.05 * 0.55))), y = cross(z, x).map((v) => -v);
      return { stage: true, p: [0, 1, 2].map((i) => p[i] - 0.028 * x[i] - 0.034 * y[i] - 0.07 * z[i]), f: z, n: x, hold: 'tsumami', pole: [0.9, -0.2, -0.5] };
    };
  S.hand('L', T + 46.3, 0.6, tipL(hashi(0.066, -0.05)));
  S.hand('R', T + 46.65, 0.5, tip(hashi(-0.066, -0.05), 1));
  S.hand('R', T + 47.2, 0.65, tip(hashi(0.02, -0.02, 0.026), 1), { arc: [0, 0.05, 0] });
  m.tsutsumi.open(T + 47.2, 0.35, 0.65);
  S.hand('R', T + 47.95, 0.4, tip(hashi(-0.035, 0.0, 0.02), 1));
  S.hand('L', T + 47.95, 0.65, tipL(hashi(-0.012, 0.0, 0.026)), { arc: [0, 0.05, 0] });
  m.tsutsumi.open(T + 47.95, 0.65, 0.65);
  S.hand('L', T + 48.75, 0.45, tipL(hashi(0.035, 0.03, 0.02)));
  S.hand('R', T + 48.75, 0.45, tip(hashi(-0.032, 0.035, 0.02), 1));
  S.hand('R', T + 49.25, 0.6, tip(hashi(-0.012, -0.03, 0.024), 1), { arc: [0, 0.04, 0] });
  S.hand('L', T + 49.25, 0.6, tipL(hashi(0.016, -0.03, 0.024)), { arc: [0, 0.04, 0] });
  m.tsutsumi.open(T + 49.25, 1, 0.6);
  // 手のひらで押さえて、すっとならす
  S.hand('R', T + 50.0, 0.4, IRO(hashi(-0.02, -0.03, 0.034), [FORE_T[0], -0.1, FORE_T[2]], [0, -1, -0.1], 'hira', [-0.8, 0.1, -0.6]));
  S.hand('R', T + 50.45, 0.4, IRO(hashi(0.03, -0.0, 0.032), [FORE_T[0], -0.1, FORE_T[2]], [0, -1, -0.1], 'hira', [-0.8, 0.1, -0.6]));

  // ---- 母へ渡す ----
  const sasage = (s) => ({ p: [s * 0.045, 0.5, 0.42], f: [-s * 0.18, 0.12, 1], n: [-s * 0.3, 1, -0.05], hold: 'hira', free: true, pole: [s * 0.8, -0.7, -0.2] }),
    mid = (y, high = 0.02) => (s) => {
      const q = y.core(s), p = mix(q.R.p, q.L.p, 0.5);
      return { p: Yaku.stage(q.where, [p[0], p[1] + high, p[2] + 0.02]), y: UP, z: [Math.sin(q.where.a), 0, Math.cos(q.where.a)] };
    };
  S.hand('L', T + 50.6, 0.45, { ...sasage(1), free: false, stage: true, ...(() => { const p = hashi(0.05, -0.02, 0.012); return { p, f: [-LEFT_T[0] * 0.6 + FORE_T[0], 0.05, -LEFT_T[2] * 0.6 + FORE_T[2]], n: UP }; })() });
  m.tsutsumi.put(T + 51.05, { on: mid(S) }, 0.45);
  S.hand('RL', T + 51.05, 0.5, sasage(-1));
  S.trunk(T + 51.1, 0.6, { lean: 0.1, curl: 0.05 });
  S.look(T + 51.2, 0.5, [-0.5, 0.05, 0]);
  S.turn(T + 51.3, SEAT.a, 0.85);
  S.look(T + 51.9, 0.4, { to: [H.x, H.z, 0.86] });
  const watasu = (s) => { const p = [-0.115, 0.53, -0.42 + s * 0.05]; return { ...IRO(p, [-1, 0.05, 0.12 - s * 0.12], [0, 1, -s * 0.2], 'hira', [0.2, -0.8, s * 0.5]) }; };
  S.trunk(T + 52.2, 0.6, { lean: 0.36, curl: 0.1 });
  S.hand('R', T + 52.2, 0.6, watasu(-1));
  S.hand('L', T + 52.2, 0.6, watasu(1));
  say(S, 52.6, 53.9);
  K.look(T + 52.0, 0.5, { to: [-0.12, -0.42, 0.55] });
  H.look(T + 52.0, 0.5, { to: [-0.12, -0.42, 0.55] });
  const uke = (s) => IRO([-0.165, 0.505, -0.42 - s * 0.062], [1, 0.05, s * 0.12], [0, 1, s * 0.25], 'hira', [-0.2, -0.8, -s * 0.6]);
  H.trunk(T + 52.4, 0.7, { lean: 0.24, curl: 0.08 });
  H.hand('R', T + 52.4, 0.75, uke(-1));
  H.hand('L', T + 52.4, 0.75, uke(1));
  m.tsutsumi.put(T + 53.45, { on: mid(H, 0.024) }, 0.3);
  S.hand('RL', T + 53.75, 0.75, HIZA);
  S.trunk(T + 53.8, 0.7, { lean: 0.08, curl: 0.05 });
  // 押し戴いて、ふところへ
  H.hand('RL', T + 54.1, 0.75, { p: [-0.05, 0.9, 0.33], f: [0.25, 0.15, 1], n: [0.25, 1, 0.05], hold: 'hira', free: true, pole: [-0.9, -0.4, 0] });
  H.trunk(T + 54.1, 0.75, { lean: 0.2, curl: 0.16 });
  H.look(T + 54.2, 0.6, [0, 0.34, 0]);
  H.hand('RL', T + 55.7, 0.8, { p: [-0.045, 1.1, 0.185], f: [0.72, 0.3, 0.1], n: [0.1, 0.15, -1], hold: 'hira', pole: [-0.8, -0.6, 0.2] });
  H.look(T + 55.8, 0.5, [0, 0.4, 0]);
  m.tsutsumi.put(T + 56.55, null);
  H.trunk(T + 55.7, 0.8, { lean: 0.06, curl: 0.05 });
  H.look(T + 56.8, 0.5, [0.05, 0.03, 0]);
  H.hand('R', T + 57.0, 0.9, DAKU.R);
  H.hand('L', T + 57.0, 0.9, DAKU.L);
  // 朝に一度と、指を立てて念を押す
  S.look(T + 54.2, 0.4, { to: [H.x, H.z, 0.88] });
  S.hand('R', T + 55.0, 0.65, { p: [-0.17, 1.2, 0.3], f: [0.04, 1, 0.12], n: [0.1, -0.12, 1], hold: 'yubi', pole: [-0.8, -0.8, 0] });
  say(S, 55.5, 58.4);
  S.hand('R', T + 56.6, 0.22, { p: [-0.17, 1.165, 0.33], f: [0.04, 0.95, 0.35], n: [0.1, -0.35, 0.95], hold: 'yubi', pole: [-0.8, -0.8, 0] });
  S.hand('R', T + 56.85, 0.25, { p: [-0.17, 1.2, 0.3], f: [0.04, 1, 0.12], n: [0.1, -0.12, 1], hold: 'yubi', pole: [-0.8, -0.8, 0] });
  nod(H, 57.6, [0.05, 0.05, 0], 2);
  S.hand('R', T + 58.4, 0.6, HIZA);

  // ---- 引き出しを戻す ----
  S.look(T + 58.7, 0.4, { to: [DASHI_T[0], DASHI_T[2], 0.2] });
  S.turn(T + 58.7, TAKU.a, 0.7);
  S.trunk(T + 58.9, 0.6, { lean: 0.36, curl: 0.14 });
  S.hand('R', T + 58.9, 0.65, oku(-1));
  S.hand('L', T + 58.9, 0.65, oku(1));
  dashi.put(T + 59.6, { on: 'hiza', who: S, p: [0, 0.47, 0.31], y: UP, z: [0, 0, -1] }, 0.5);
  S.hand('R', T + 59.6, 0.5, kakae(-1));
  S.hand('L', T + 59.6, 0.5, kakae(1));
  S.trunk(T + 59.6, 0.5, { lean: 0.08, curl: 0.04, low: -0.05 });
  S.look(T + 59.9, 0.5, [-0.7, 0.05, 0]);
  S.turn(T + 59.9, back, 1.15);
  S.look(T + 60.5, 0.5, { to: [DASHI[0], DASHI[2], DASHI[1]] });
  dashi.put(T + 61.05, { on: 'yuka', p: PULL, z: [0, 0, 1] }, 0.55);
  S.hand('L', T + 61.05, 0.55, IRO([PULL[0] - 0.066, PULL[1] - 0.01, PULL[2] - 0.06], [0.1, 0, -1], [1, 0, 0], 'hira', [-0.6, -0.8, 0.2]));
  S.hand('R', T + 61.05, 0.55, IRO([PULL[0] + 0.066, PULL[1] - 0.01, PULL[2] - 0.04], [-0.1, 0, -1], [-1, 0, 0], 'hira', [0.6, -0.8, 0.2]));
  const osu = ([x, y, z]) => IRO([x, y - 0.0, z + 0.03], [0, 0.6, -0.8], [0, -0.8, -0.6], 'hira', [0.6, -0.8, 0.2]);
  S.hand('L', T + 61.75, 0.5, mirror(HIZA));
  S.hand('R', T + 61.65, 0.3, osu(PULL));
  S.trunk(T + 61.8, 0.7, { lean: 0.34, curl: 0.06 });
  dashi.put(T + 62.0, { on: 'yuka', p: DASHI, z: [0, 0, 1] }, 0.6);
  S.hand('R', T + 62.0, 0.6, osu(DASHI), { ease: smooth });
  S.hand('R', T + 62.75, 0.7, HIZA);
  S.trunk(T + 62.75, 0.6, { lean: 0.08, curl: 0.04, low: -0.05 });
  S.look(T + 62.8, 0.5, [0.7, 0.05, 0]);
  S.turn(T + 62.8, SEAT.a, 1.15);
  S.trunk(T + 63.5, 0.6, { lean: 0.08, curl: 0.05 });
  S.look(T + 63.5, 0.5, { to: [H.x, H.z, 0.86] });

  // ---- 礼。子は、庭の翼を指さす ----
  H.trunk(T + 64.0, 0.6, { lean: 0.26, curl: 0.22 });
  H.look(T + 64.0, 0.55, [0, 0.55, 0]);
  say(H, 64.1, 65.2, { big: 0.3 });
  H.trunk(T + 65.3, 0.6, { lean: 0.06, curl: 0.05 });
  H.look(T + 65.3, 0.55, [0.05, 0.03, 0]);
  S.look(T + 64.4, 0.4, [0.02, 0.24, 0]);
  S.look(T + 65.1, 0.4, { to: [K.x, K.z, 0.66] });
  K.look(T + 64.6, 0.5, { to: [0.2, 9.4, 0.4] });
  K.trunk(T + 65.4, 0.5, { lean: 0.22, curl: 0.04 });
  K.hand('R', T + 65.6, 0.5, { ...TE.sasu, hold: 'yubi' });
  K.say(T + 65.9, T + 67.6, { big: 0.8, rate: 4 });
  K.look(T + 66.9, 0.4, { to: [S.x, S.z, 0.85] });
  K.look(T + 67.9, 0.4, { to: [0.2, 9.4, 0.4] });
  H.look(T + 66.2, 0.5, { to: [0.6, 9.4, 0.5], max: 1.15 });
  // 母は、あわてて手を下ろさせる
  H.hand('R', T + 67.1, 0.5, IRO([-0.6, 0.515, -0.2], [0.35, -0.2, -0.85], [0.15, -0.95, 0.1], 'hira', [-0.5, -0.8, 0.3]));
  H.look(T + 67.0, 0.4, { to: [K.x, K.z, 0.6] });
  K.hand('R', T + 67.8, 0.6, OITE);
  H.hand('R', T + 67.75, 0.7, DAKU.R);
  H.look(T + 68.2, 0.5, [0.05, 0.12, 0]);
  S.look(T + 66.6, 0.5, { to: [0.6, 9.4, 0.5], max: 1.2 });
  S.trunk(T + 67.3, 0.5, { lean: -0.02, curl: 0.02 });
  S.look(T + 67.4, 0.4, [0, -0.06, 0]);
  S.laugh(T + 67.4, T + 69.6);
  // 膝を打って、立つ
  S.hand('R', T + 68.9, 0.3, { ...HIZA, p: [-0.18, 0.5, 0.2] });
  S.hand('R', T + 69.22, 0.14, HIZA);
  void t;
}

/** 子を抱く母の手（座敷の座標）。左は背から腰へ、右は膝の上へ。 */
const DAKU = {
  L: { stage: true, p: [-0.42, 0.4, -0.515], f: [0.75, -0.1, 0.55], n: [-0.4, 0, 0.9], hold: 'hira', pole: [0.2, -0.75, -0.7] },
  R: { stage: true, p: [-0.5, 0.35, -0.255], f: [0.55, -0.1, -0.7], n: [0.15, -0.95, -0.2], hold: 'hira', pole: [-0.5, -0.75, 0.5] },
};
/** 膝に置いた、子の手。 */
const OITE = { p: [-0.12, 0.33, 0.24], f: [0.4, -0.25, 0.9], n: [0.1, -1, -0.1], hold: 'hira', free: true, pole: [-0.8, -0.6, -0.2] },
  NOBI = { lean: 0.04, curl: 0.04, roll: 0, twist: 0 };
/** 膝の上に、腰かけた子。 */
const HIZANOUE = { hip: [0, 0.1, 0], pelvis: 0, feet: { R: { a: [-0.09, -0.2, 0.44], yaw: -0.15, pitch: -0.5, knee: [-0.25, 1, 0.8] }, L: { a: [0.09, -0.2, 0.44], yaw: 0.15, pitch: -0.5, knee: [0.25, 1, 0.8] } } };

// ================================================================ 理玄（庭）
/** 翼の打ち（付け根での上げ下げの角）。weigh: 重さをみる間・flap: 大きく打つ間（どちらも時刻）。 */
function utsu(t, { weigh, flap }) {
  const env = (a, b, e = 0.45) => smooth((t - a) / e) * smooth((b - t) / e),
    w = 0.12 + 0.17 * Math.sin((TAU * (t - weigh[0])) / 2.15 - 0.6),
    n = FLAPS * TAU * ((t - flap[0]) / (flap[1] - flap[0])),
    // 打ち下ろしは速く、上げるのは、ゆっくり
    f = 0.1 + 0.62 * Math.sin(n - 0.35 * Math.sin(n));
  return w * env(...weigh) + f * env(...flap, 0.6);
}
const FLAPS = 5;

function niwaDe({ S, B }, m, t0) {
  const w = {};
  // ---- 立って、縁から庭へ ----
  let t = S.rise(t0, { hands: false, long: 1.1 });
  S.hand('RL', t0 + 0.2, 0.8, 'sageru');
  S.look(t0 + 0.1, 0.5, [0.6, 0.02, 0]);
  t = S.turn(t - 0.1, 0.75, 0.6);
  S.look(t - 0.3, 0.5, [0, 0.03, 0]);
  t = aruku(S, t, [[0.92, -0.32], [0.86, 0.1], [0.5, 1.25], [0.5, 1.95], [ISHI.x, 2.4]], { v: 1.12, end: 0 }); // 卓の角をよけてから、障子の口（x ±0.8）のまん中寄りを通る
  S.look(t - 1.0, 0.4, [0, 0.35, 0]);
  t = aruku(S, t, [[ISHI.x, ISHI.z]], { v: 0.95, step: 0.66, face: 0 });
  for (const s of ['R', 'L']) S.haku(S.ashi[s].at(-1).t1, s, true);
  w.haku = t;
  S.look(t - 0.2, 0.5, [0, 0.02, 0]);
  // ---- 翼の付け根へ回り、家のほうを向く ----
  t = yuku(S, t + 0.15, [[1.75, 5.9], [2.1, 8.45], [1.52, 9.38]], PI, { v: 1.25, step: 0.58 });
  S.look(t - 2.2, 0.6, { to: [0.4, 9.4, 0.3] });
  S.say(t - 1.6, t + 0.2);
  w.tsuku = t;
  // ---- かがんで、左の腕を骨にそわせ、付け根を右の手で支えて、持ち上げる ----
  w.motsu = t + 1.35;
  w.tatsu = t + 3.1;
  S.pose(t, 1.1, { hip: [0, 0.6, -0.08], pelvis: 0.35 });
  S.trunk(t, 1.1, { lean: 0.42, curl: 0.1, roll: 0.12 });
  S.look(t, 0.7, [0.75, 0.42, 0]);
  const tsubasa = (s, me) => wingOf(S, w, s, me);
  /** 翼の横木を握る左の手・付け根を押さえる右の手。 */
  const nigiri = (s, u, me) => {
      const f = tsubasa(s, me), g = gripL(f.z, f.y.map((v) => -v));
      return { stage: true, p: onWing(f, [0.47, -0.052, 0]), f: g.f, n: g.n, pole: add([0, -0.9, 0], f.z, -0.5) };
    },
    sasae = (s, u, me) => {
      const f = tsubasa(s, me), X = cross(f.y, f.z);
      return { stage: true, p: onWing(f, [0.09, 0.03, 0.045]), f: unit(add(X, f.z, -0.5)), n: unit(add(f.y.map((v) => -v), f.z, -0.35)), hold: 'hira', pole: add([0, -0.8, 0], X, -0.7) };
    };
  S.hand('L', t + 0.25, 1.05, nigiri);
  S.hand('R', t + 0.35, 1.0, sasae);
  S.pose(w.motsu, w.tatsu - w.motsu, 'sugu');
  S.trunk(w.motsu, w.tatsu - w.motsu, { lean: 0.0, curl: 0.02 });
  S.look(w.motsu + 0.9, 0.7, [0.95, -0.02, 0]);
  // 足を開いて、踏ん張る
  S.place(t + 0.5, 0.5, 'L', { x: S.x - 0.17, z: S.z - 0.06, a: PI + 0.25 });
  S.place(t + 0.95, 0.45, 'R', { x: S.x + 0.16, z: S.z + 0.05, a: PI - 0.25 });
  // ---- 上げ下げして、重さをみる ----
  t = w.tatsu;
  w.weigh = [t + 0.1, t + 4.5];
  S.trunk(t + 0.1, 0.5, (s) => ({ lean: 0.02, curl: 0.02, roll: 0.06 - 0.2 * utsu(s, w), twist: 0, low: 0.02 + 0.05 * Math.sin((TAU * (s - w.weigh[0])) / 2.15) ** 2 }));
  S.look(t + 2.3, 0.5, [0.8, 0.12, 0.1]);
  S.say(t + 2.9, t + 4.2, { big: 0.4 });
  S.look(t + 3.6, 0.5, (s) => ({ to: [B.whereAt(s).x, B.whereAt(s).z, 1.0], max: 1.2 }));
  // ---- 「見ておれ」と座敷を見て、ばさり、ばさり ----
  S.look(t + 4.6, 0.5, { to: [K0.x, K0.z, 0.6] });
  S.say(t + 4.9, t + 6.0, { big: 0.8 });
  w.flap = [t + 6.0, t + 14.0];
  S.trunk(w.flap[0], 0.5, (s) => {
    const f = utsu(s, w), v = utsu(s + 0.06, w) - utsu(s - 0.06, w);
    return { lean: 0.04 - 0.5 * v, curl: 0.03, roll: 0.05 - 0.22 * f, twist: 0.12 * f, low: 0.05 + 0.075 * f };
  });
  S.look(w.flap[0] + 1.2, 0.6, [0.35, -0.12, 0]);
  S.brow(w.flap[0], 0.4, 0.7);
  S.look(w.flap[0] + 5.2, 0.5, [0.6, 0.02, 0]);
  w.chiru = [1.62, 3.2, 3.36, 4.82, 6.42].map((v) => w.flap[0] + v);
  // ---- 羽が散ったのに気づき、大笑い ----
  t = w.flap[1];
  S.trunk(t, 0.5, { lean: 0.05, curl: 0.05 });
  S.look(t - 0.2, 0.45, [0.25, 0.42, 0]);
  S.brow(t + 0.6, 0.4, 0);
  S.look(t + 1.0, 0.4, (s) => ({ to: [B.whereAt(s).x, B.whereAt(s).z, 1.1], max: 1.2 }));
  S.laugh(t + 1.2, t + 3.7);
  // ---- 台へ戻す ----
  w.oku = t + 3.6;
  w.oita = t + 5.2;
  S.pose(w.oku, w.oita - w.oku, { hip: [0, 0.6, -0.08], pelvis: 0.35 });
  S.trunk(w.oku, w.oita - w.oku, { lean: 0.42, curl: 0.1, roll: 0.12 });
  S.look(w.oku, 0.6, [0.75, 0.42, 0]);
  t = w.oita;
  S.hand('L', t + 0.1, 0.8, mirror(TE.sageru));
  S.hand('R', t + 0.1, 0.8, 'sageru');
  S.pose(t + 0.1, 0.8, 'sugu');
  S.trunk(t + 0.1, 0.8, { lean: 0.03, curl: 0.03 });
  // ---- 弘へ「すまぬ」と片手で拝み、塀の上の子へ「おい」と手を上げる ----
  t = S.turn(t + 0.7, toward([S.x, S.z], [2.75, 8.2]) - TAU, 0.8);
  S.look(t - 0.6, 0.4, (s) => ({ to: [B.whereAt(s).x, B.whereAt(s).z, 1.25] }));
  S.hand('R', t - 0.1, 0.45, { p: [-0.03, 1.22, 0.26], f: [0.12, 1, 0.1], n: [1, -0.1, 0.1], hold: 'hira', pole: [-0.9, -0.5, 0] });
  S.trunk(t, 0.45, { lean: 0.2, curl: 0.08 });
  S.say(t, t + 1.5);
  S.trunk(t + 1.1, 0.5, { lean: 0.03, curl: 0.03 });
  w.sumanu = t;
  t = S.turn(t + 1.5, toward([S.x, S.z], [-3.4, 8.7]), 1.1);
  S.look(t - 0.7, 0.4, { to: [-3.4, 8.65, 1.5] });
  S.hand('R', t - 0.75, 0.6, { p: [-0.24, 1.42, 0.24], f: [0.05, 1, 0.1], n: [0.1, -0.1, 1], hold: 'hira', pole: [-0.9, -0.4, 0] });
  S.say(t - 0.2, t + 0.8, { big: 0.9, rate: 3.5 });
  w.oi = t;
  S.laugh(t + 0.9, t + 1.8, 0.6);
  // ---- 戻る。沓脱石の上で庭へ向き直り、翼をもう一度眺めてから、うしろ向きに上がって草履を脱ぐ ----
  S.look(t + 1.6, 0.5, [0, 0.03, 0]);
  t = yuku(S, t + 1.4, [[2.45, 7.6], [1.9, 5.3], [0.95, 3.75], [ISHI.x, ISHI.z]], null, { v: 1.3, step: 0.58 });
  t = S.turn(t, 0, 1.15);
  S.look(t - 0.8, 0.5, { to: [0.6, 9.4, 0.5] });
  const n0 = { R: S.ashi.R.length, L: S.ashi.L.length },
    t1 = S.walk(t + 0.75, [[ISHI.x, 2.42]], { v: 0.62, step: 0.36, face: 0 });
  S.trunk(t + 0.6, 0.4, { lean: 0.1, curl: 0.04 });
  S.look(t + 0.7, 0.4, [0, 0.4, 0]);
  for (const s of ['R', 'L']) S.haku(S.ashi[s][n0[s]].t0 + 0.001, s, false);
  w.nugu = Object.fromEntries(['R', 'L'].map((s) => [s, S.ashi[s][n0[s]].t0 + 0.001]));
  t = S.turn(t1, PI, 1.0);
  S.look(t - 0.7, 0.5, { to: [K0.x, K0.z, 0.7] });
  t = aruku(S, t, [[0.5, 1.95], [0.5, 1.2], [0.86, -0.3], [SEAT.x, SEAT.z]], { v: 1.1, end: SEAT.a });
  t = S.sit(t, { hands: false, long: 1.2 });
  S.hand('RL', t - 0.95, 0.8, HIZA);
  S.trunk(t - 0.4, 0.5, { lean: 0.08, curl: 0.05 });
  S.look(t - 0.6, 0.5, { to: [K0.x, K0.z, 0.66] });
  w.modoru = t;
  return w;
}
const K0 = { x: HAHA.x + LAP.fore * Math.sin(HAHA.a) - LAP.migi * Math.cos(HAHA.a), z: HAHA.z + LAP.fore * Math.cos(HAHA.a) + LAP.migi * Math.sin(HAHA.a), a: LAP.a };
/** 翼の置き方（付け根の所 p・上 y・前縁 z）。台の上と、理玄の左の腕に付けた所の間を移る。me は理玄の骨（手を決める途中なら、その途中の物）。 */
function wingOf(S, w, t, me = S.core(t)) {
  const rest = restWing(), k = smooth((t - w.motsu) / (w.tatsu - w.motsu)) * (1 - smooth((t - w.oku) / (w.oita - w.oku)));
  if (k <= 0) return rest;
  const { where } = me, root = Yaku.stage(where, me.chest.point([0.168, 1.268, 0.01])), a = where.a, f = utsu(t, w),
    // 体のひねり・傾きは、翼にも少し伝わる
    L = [Math.cos(a), 0, -Math.sin(a)], F = [Math.sin(a), 0, Math.cos(a)], X = unit(add(add(L.map((v) => v * Math.cos(f)), UP, Math.sin(f)), F, -0.1)),
    v = clamp((utsu(t + 0.05, w) - utsu(t - 0.05, w)) * 1.6, -0.35, 0.35), // 打ち下ろすときは、前縁が下がる
    Z0 = add(F, UP, v), Z = unit(add(Z0, X, -(Z0[0] * X[0] + Z0[1] * X[1] + Z0[2] * X[2]))), Y = cross(Z, X), q = frameOf(slerp(quatOf({ y: rest.y, z: rest.z }), quatOf({ y: Y, z: Z }), k));
  return { p: mix(rest.p, root, k), ...q };
}

// ================================================================ 弘（羽を結ぶ）
export const KOSHI = { hip: [0, 0.385, -0.02], pelvis: 0.1, feet: { R: { a: [-0.15, ANKLE, 0.27], yaw: -0.25, pitch: 0, knee: [-0.4, 0.9, 1] }, L: { a: [0.15, ANKLE, 0.27], yaw: 0.25, pitch: 0, knee: [0.4, 0.9, 1] } } };

/** 翼の骨に置いた手（休み）。 */
export const MATSU = { p: [-0.16, 0.71, 0.33], f: [0.35, -0.3, 0.9], n: [0.2, -1, 0], hold: 'kobushi', free: true, pole: [-0.9, -0.3, -0.3] };
function hiroshi({ B, S }, m, w, len) {
  const G = (x, z) => tsuchi(x, z),
    rest = restWing();
  // ---- 5 枚を、1 枚ずつ結ぶ ----
  for (let k = 0; k < MAI; k++) {
    const T = YUU.t0 + YUU.long * k,
      slot = onWing(rest, slotOf(k)),
      bone = onWing(rest, [slotOf(k)[0], 0, 0]),
      hane = m.hane[k];
    // 籠から 1 枚選ぶ
    B.look(T, 0.45, { to: [KAGO[0], KAGO[1], G(...KAGO) + 0.2] });
    B.trunk(T + 0.1, 0.75, { lean: 0.66, curl: 0.14, roll: -0.42, twist: -0.3 });
    B.hand('R', T + 0.15, 0.85, () => IRO([KAGO[0] + 0.05, G(...KAGO) + 0.33, KAGO[1] + 0.02], [-0.25, -0.95, -0.1], [0.85, -0.2, 0.3], 'tsumami', [-0.9, 0.2, -0.2]));
    hane.put(T + 1.1, { on: 'R', who: B, off: PINCH });
    // 目の前に立てて、光に透かし、羽の乱れを、根もとから先へなでてそろえる
    B.trunk(T + 1.2, 0.7, { lean: 0.02, curl: 0.05 });
    B.hand('R', T + 1.2, 0.8, { p: [-0.1, 1.06, 0.33], f: [0.16, 0.97, 0.12], n: [0.6, -0.1, -0.75], hold: 'tsumami', pole: [-0.8, -0.8, 0] }, { arc: [-0.14, 0.12, 0.08] }); // 膝の外を回して
    B.look(T + 1.5, 0.5, [-0.06, -0.12, 0.08]);
    for (let j = 0; j < 2; j++) {
      B.hand('L', T + 2.0 + 1.05 * j, 0.42, { p: [0.03, 1.17, 0.37], f: [-0.95, 0.12, 0.05], n: [0.05, 0.2, -1], hold: 'tsumami', pole: [0.8, -0.7, 0] });
      B.hand('L', T + 2.45 + 1.05 * j, 0.6, { p: [0.055, 1.49, 0.41], f: [-0.95, 0.12, 0.05], n: [0.05, 0.2, -1], hold: 'tsumami', pole: [0.8, -0.3, 0] }, { ease: smooth });
    }
    // 骨へ当てる
    B.look(T + 4.2, 0.4, { to: [slot[0], slot[2], slot[1]] });
    B.trunk(T + 4.2, 0.7, { lean: 0.26 + 0.03 * k, curl: 0.16, twist: -0.08 * k });
    const dir = unit([-0.07, -0.02, 1]);
    B.hand('R', T + 4.2, 0.75, tsumamu(slot, dir, [0, -1, 0], 0.0));
    B.hand('L', T + 4.35, 0.75, IRO([slot[0] + 0.052, slot[1] + 0.045, slot[2] - 0.045], [-0.42, -0.42, 0.8], [-0.2, -0.86, -0.46], 'hira', [0.9, 0.1, -0.5]));
    hane.put(T + 5.05, null);
    m.tsuke.push([T + 5.05, 1]);
    // 糸巻を取り、6 回まわして巻く
    const spool = onWing(rest, ITO);
    B.hand('R', T + 5.15, 0.5, IRO([spool[0] - 0.01, spool[1] + 0.055, spool[2] - 0.02], [0.35, -0.8, 0.45], [0.75, 0.1, 0.6], 'kobushi', [-0.8, 0.1, -0.5]));
    m.itomaki.put(T + 5.65, { on: 'R', who: B }, 0.1);
    const v0 = T + 6.2, per = 0.78, turns = 6,
      maki = (s) => {
        const n = clamp((s - v0) / per, 0, turns), q = TAU * (n - 0.11 * Math.sin(TAU * n)), r = 0.092;
        return IRO([bone[0] - 0.02 + 0.004 * n, bone[1] + 0.012 + r * Math.cos(q), bone[2] - 0.045 - r * 0.85 * Math.sin(q)], [0.3, -0.35, 0.88], [0.9, 0.1, -0.25], 'kobushi', [-0.85, 0.0, -0.55]);
      };
    B.hand('R', T + 5.75, 0.45, maki);
    m.ito.push([T + 5.75, T + 13.0, bone]);
    // きゅっと締めて、歯で糸を切る
    B.hand('R', T + 11.0, 0.3, IRO([bone[0] - 0.05, bone[1] + 0.2, bone[2] - 0.17], [0.3, 0.1, 0.9], [0.9, -0.3, -0.25], 'kobushi', [-0.85, -0.3, -0.4]), { ease: (x) => 1 - (1 - clamp(x)) ** 3 });
    B.trunk(T + 11.0, 0.35, { lean: 0.12, curl: 0.14 });
    B.trunk(T + 11.7, 0.5, { lean: 0.46, curl: 0.34 });
    B.look(T + 11.7, 0.45, { to: [bone[0], bone[2], bone[1]] });
    B.hand('R', T + 11.7, 0.5, IRO([bone[0] - 0.05, bone[1] + 0.13, bone[2] - 0.11], [0.4, 0.3, 0.85], [0.9, -0.3, -0.25], 'kobushi', [-0.85, -0.2, -0.5]));
    B.look(T + 12.45, 0.18, [0.24, 0.62, 0.12]); // 首をひねって、ぷつり
    B.trunk(T + 12.9, 0.55, { lean: 0.14, curl: 0.08 });
    // 手のひらで、羽をならす
    B.look(T + 12.75, 0.4, { to: [slot[0], slot[2] + 0.2, slot[1]] });
    m.itomaki.put(T + 13.35, { on: 'yuka', p: spool, y: [1, 0, 0], z: [0, 0, 1] }, 0.12);
    B.hand('R', T + 12.85, 0.5, IRO([spool[0] - 0.01, spool[1] + 0.055, spool[2] - 0.02], [0.35, -0.8, 0.45], [0.75, 0.1, 0.6], 'kobushi', [-0.8, 0.1, -0.5]));
    B.trunk(T + 13.4, 0.6, { lean: 0.54, curl: 0.13, twist: 0.12 });
    B.hand('R', T + 13.5, 0.4, IRO([slot[0] + 0.01, slot[1] + 0.035, slot[2] + 0.0], [0, -0.08, 1], [0, -1, -0.08], 'hira', [-0.85, 0.1, -0.5]));
    B.hand('R', T + 13.95, 0.6, IRO([slot[0] - 0.01, slot[1] + 0.03, slot[2] + 0.2], [0, -0.08, 1], [0, -1, -0.08], 'hira', [-0.85, 0.1, -0.5]), { ease: smooth });
    B.hand('L', T + 13.4, 0.8, mirror(MATSU));
    if (k === 1) {
      // 塀の上の目に気づいて、じろり
      B.look(T + 13.3, 0.35, { to: [-3.4, 8.6, 1.4], max: 1.3 });
      B.look(T + 14.9, 0.4, { to: [KAGO[0], KAGO[1], 0] });
    }
    if (k === 3) B.look(T + 13.6, 0.5, { to: [-1.0, 9.6, 0.4], tilt: 0.2 }); // 翼の先まで見渡して、首をかしげる
  }
  const end = YUU.t0 + YUU.long * MAI,
    MAENI = [HIRO.x, HIRO.z + 0.25], // 腰掛けの前に立つ所
    WAKI = [1.6, 9.1]; // その左
  // ---- 兄が来る。立って、わきへよける ----
  B.look(end + 0.1, 0.4, (t) => ({ to: [S.whereAt(t).x, S.whereAt(t).z, 1.3], max: 1.2 }));
  B.hand('R', end + 0.1, 0.7, 'sageru');
  B.hand('L', end + 0.1, 0.7, mirror(TE.sageru));
  // 腰掛けと翼の間に立って、左へ抜ける
  B.shift(end + 0.2, 0.7, MAENI, { feet: false });
  B.pose(end + 0.25, 0.7, 'sugu');
  B.trunk(end + 0.15, 0.4, { lean: 0.42, curl: 0.05 });
  B.trunk(end + 0.55, 0.45, { lean: 0.05, curl: 0.05 });
  const YOKE = [2.72, 7.95],
    WING = [0.4, 9.4],
    aW = toward(YOKE, WING);
  let t = B.turn(aruku(B, B.turn(end + 0.92, PI / 2, 0.5), [[1.7, 9.1], [2.8, 8.85], YOKE], { v: 1.25 }), aW);
  const ani = (o = {}) => (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.35], max: 1.2, ...o });
  B.look(t - 0.6, 0.5, ani());
  // 重さをみる間は、得意げに腕を組んで、うなずく
  const kumu = { p: [0.06, 1.13, 0.205], f: [1, 0.12, 0.05], n: [0.05, 0.1, -1], hold: 'kobushi', pole: [-0.7, -0.8, 0.35] };
  B.hand('R', w.tatsu - 0.4, 0.7, kumu);
  B.hand('L', w.tatsu - 0.3, 0.7, { p: [-0.06, 1.075, 0.23], f: [-1, 0.12, 0.05], n: [-0.05, 0.1, -1], hold: 'kobushi', pole: [0.7, -0.8, 0.35] });
  B.look(w.tatsu + 2.6, 0.25, [0, 0.3, 0]);
  B.look(w.tatsu + 2.9, 0.3, ani());
  B.look(w.tatsu + 3.3, 0.25, [0, 0.28, 0]);
  B.look(w.tatsu + 3.6, 0.3, ani());
  // 打ち始めると、腕がほどけ、羽が抜けるたびに、体が前へ出る
  t = w.flap[0] + 1.2;
  B.hand('RL', t, 0.5, { p: [-0.19, 1.05, 0.33], f: [0.05, 0.5, 0.85], n: [0.6, 0.4, 0.6], hold: 'hira', pole: [-0.9, -0.6, -0.2] });
  B.aku(t + 0.3, w.flap[1] + 1.2, 0.6);
  B.brow(t + 0.2, 0.4, 1);
  B.trunk(t, 0.5, { lean: 0.2, curl: 0.04 });
  const tobu = [m.hane[1], w.chiru[1]];
  B.look(w.chiru[1], 0.3, (s) => { const f = tobu[0].frame(s); return f ? { to: [f.p[0], f.p[2], f.p[1]], max: 1.2 } : { to: [CHIRU[1][0], CHIRU[1][1], 0], max: 1.2 }; });
  // 一枚を、つかもうとして、つかみそこねる
  t = aruku(B, w.chiru[1] + 0.25, [[1.72, 7.75]], { v: 1.4, step: 0.5, hands: '' });
  B.hand('R', w.chiru[1] + 0.35, 0.5, (s) => { const f = tobu[0].frame(s) ?? { p: [1.1, 0.3, 7.8] }, [x, y, z] = Yaku.local(B.whereAt(s), f.p); return { p: [clamp(x, -0.4, 0.1), clamp(y, 0.85, 1.4), clamp(z, 0.2, 0.46)], f: [0.05, 0.05, 1], n: [0.2, -1, 0], hold: 'hira', free: true, pole: [-0.8, -0.5, 0] }; });
  B.trunk(w.chiru[1] + 0.4, 0.5, { lean: 0.42, curl: 0.08 });
  B.hand('R', t + 0.7, 0.5, { p: [-0.22, 0.95, 0.3], f: [0.05, -0.4, 0.9], n: [0.3, -0.9, 0], hold: 'hira' });
  B.trunk(t + 0.8, 0.6, { lean: 0.12, curl: 0.06 });
  B.look(t + 1.0, 0.4, ani());
  // 終わると、がっくり
  t = w.flap[1];
  B.look(t + 0.2, 0.5, { to: [0.6, 8.3, -0.3] });
  B.hand('RL', t + 1.2, 0.7, 'sageru');
  B.trunk(t + 1.2, 0.9, { lean: 0.22, curl: 0.4, low: 0.04 });
  B.brow(t + 1.2, 0.5, 0);
  B.look(w.sumanu - 0.3, 0.5, ani());
  B.trunk(w.sumanu, 0.6, { lean: 0.06, curl: 0.12 });
  // 「もうよい」と手を振る
  B.hand('R', w.sumanu + 0.7, 0.5, (s) => ({ p: [-0.17 + 0.06 * Math.sin((s - w.sumanu) * 9), 1.16, 0.34], f: [0.1, 0.95, 0.3], n: [0.1, -0.3, 1], hold: 'hira', pole: [-0.8, -0.7, 0] }));
  B.hand('R', w.sumanu + 2.1, 0.5, 'sageru');
  // ---- 5 枚を拾い集める ----
  const order = [3, 1, 0, 2, 4];
  t = w.sumanu + 2.5;
  let n = 0;
  for (const k of order) {
    const [x, z] = CHIRU[k], from = [B.x, B.z], d = Math.hypot(x - from[0], z - from[1]), go = toward(from, [x, z]),
      off = 0.34, stand = [x - off * Math.sin(go), z - off * Math.cos(go)];
    t = d > off + 0.12 ? yuku(B, t, [stand], null, { v: 1.05, step: 0.45, hands: 'R' }) : B.turn(t, go);
    const y = tsuchi(x, z), g = t + 0.5;
    B.look(t - 0.1, 0.5, { to: [x, z, y] });
    // 膝を折って拾い、左の手に束ねる
    B.pose(t - 0.15, 0.55, { hip: [0, 0.31, -0.1], pelvis: 0.55 });
    B.trunk(t - 0.15, 0.55, { lean: 1.2, curl: 0.22, fore: 0.07, twist: 0.2 });
    B.hand('R', t - 0.05, 0.55, () => tsumamu([x, y + 0.03, z], unit([Math.sin(go) * 0.4, -0.9, Math.cos(go) * 0.4]), [Math.cos(go) * 0.8, 0, -Math.sin(go) * 0.8], 0.0));
    m.hane[k].put(g, { on: 'R', who: B, off: PINCH }, 0.1);
    B.hand('L', t - 0.1, 0.5, { p: [0.36, 1.0, 0.16], f: [0.7, 0.65, 0.3], n: [-0.6, 0.6, -0.5], hold: 'kobushi', pole: [0.8, -0.6, -0.2] }); // かがむ間は、束ねた羽を、わきへよける
    B.hand('L', g + 0.25, 0.5, { p: [0.1, 1.0, 0.27], f: [-0.35, 0.85, 0.4], n: [-0.7, -0.2, -0.6], hold: 'kobushi', pole: [0.8, -0.8, -0.2] });
    B.pose(g + 0.2, 0.55, 'sugu');
    B.trunk(g + 0.2, 0.55, { lean: 0.12, curl: 0.12 });
    B.look(g + 0.2, 0.45, [0.15, 0.5, 0]);
    B.hand('R', g + 0.1, 0.55, { p: [0.03, 1.02, 0.31], f: [0.3, 0.92, 0.2], n: [0.7, -0.2, -0.65], hold: 'tsumami', pole: [-0.8, -0.8, 0] }, { arc: [-0.1, 0.02, 0.16] });
    m.hane[k].put(g + 0.72, { on: 'L', who: B, slide: 0.03, spin: 0.25 * (n - 2), off: [0.012 * (n - 2), 0, 0.02 + 0.006 * n] }, 0.15);
    n++;
    t = g + 0.85;
  }
  // ---- 籠へ戻して、座る ----
  // 束ねた羽を、右の手に持ち替える（籠は、右わきにある）
  B.hand('R', t - 0.1, 0.45, { p: [-0.09, 1.0, 0.27], f: [0.35, 0.85, 0.4], n: [0.7, -0.2, -0.6], hold: 'kobushi', pole: [-0.8, -0.8, -0.2] });
  order.forEach((k, i) => m.hane[k].put(t + 0.3, { on: 'R', who: B, slide: 0.03, spin: 0.25 * (2 - i), off: [0.012 * (i - 2), 0, 0.02 + 0.006 * i] }, 0.2));
  t = yuku(B, t + 0.45, [[0.55, 8.1], [1.55, 8.25], [1.72, 8.8], WAKI], 0, { v: 1.15, step: 0.42, hands: 'L' });
  t = B.walk(t, [MAENI], { v: 0.7, step: 0.26, face: 0 });
  B.shift(t, 0.65, [HIRO.x, HIRO.z], { yaw: 0, feet: false });
  B.pose(t, 0.65, KOSHI);
  B.trunk(t, 0.35, { lean: 0.4, curl: 0.06 });
  t += 0.6;
  B.trunk(t, 0.7, { lean: 0.66, curl: 0.14, roll: -0.42, twist: -0.3 });
  B.look(t, 0.5, { to: [KAGO[0], KAGO[1], G(...KAGO) + 0.2] });
  B.hand('R', t, 0.8, () => IRO([KAGO[0] + 0.03, G(...KAGO) + 0.4, KAGO[1] + 0.02], [-0.25, -0.95, -0.1], [0.85, -0.2, 0.3], 'kobushi', [-0.9, 0.2, -0.2]), { arc: [-0.27, 0.13, 0.0] });
  B.hand('L', t + 0.05, 0.75, mirror(MATSU));
  for (let k = 0; k < MAI; k++) m.hane[k].put(t + 0.85, null);
  t += 0.95;
  B.hand('R', t, 0.7, MATSU);
  B.trunk(t, 0.7, { lean: 0.12, curl: 0.08 });
  B.look(t, 0.6, { to: [0.9, 9.5, 0.3] });
  w.suwaru = t + 0.7;
  void len;
  void hash;
}

/** 羽 1 枚の、落ちる道（時刻 t0 に翼の上を離れ、t1 に地面に着く）。 */
function chiru(S, w, k) {
  const t0 = w.chiru[k], [x, z] = CHIRU[k], f0 = wingOf(S, w, t0), a = onWing(f0, slotOf(k)), long = 1.75 + 0.35 * hash(k + 3), side = k % 2 ? 1 : -1, turn = 0.9 * k;
  const now = (t) => {
    const u = clamp((t - t0) / long), e = 1 - (1 - u) ** 1.7, y1 = tsuchi(x, z) + 0.012, sway = Math.sin(u * 9.5 + k) * (1 - u) * smooth(u / 0.15),
      p = [a[0] + (x - a[0]) * e + side * 0.2 * sway, a[1] + (y1 - a[1]) * (u ** 1.25), a[2] + (z - a[2]) * e + 0.12 * sway],
      yaw = turn + 2.2 * u * side, tilt = 0.75 * Math.cos(u * 9.5 + k) * (1 - u) ** 0.7;
    return { p, y: unit([Math.sin(tilt) * Math.cos(yaw), Math.cos(tilt), -Math.sin(tilt) * Math.sin(yaw)]), z: unit([Math.sin(yaw), 0, Math.cos(yaw)]) };
  };
  return { t0, at: { on: (t) => { const f = now(t), d = f.y[0] * f.z[0] + f.y[1] * f.z[1] + f.y[2] * f.z[2]; return { ...f, z: unit(add(f.z, f.y, -d)) }; } } };
}

// ================================================================ 周玄（薬研）
function yakken(G, m, w, len) {
  const [px, py, pz] = YAGEN.p,
    axle = 0.115, // 握る所の、車からの隔たり
    beat = 1.72,
    // 押す時間の帯: [始まり, 終わり]
    on = [[0, 22.6], [31, 48.5], [59.5, w.flap[0] + 0.8], [w.oita + 0.6, len]],
    amp = (t) => Math.max(...on.map(([a, b]) => smooth((t - a) / 0.8 + (a === 0 ? 1 : 0)) * smooth((b - t) / 0.8 + (b === len ? 1 : 0)))),
    n = Math.round(len / beat),
    z = (t) => 0.112 * amp(t) * Math.sin((TAU * n * t) / len);
  m.yagen.shape = (t) => ({ z: z(t) });
  const te = (side) => (t) => {
    const s = side === 'R' ? 1 : -1, q = z(t); // 周玄は −x を向くので、右手が −z（奥）…見る人から遠い側
    return IRO([px - q, py + 0.14 + 0.95 * q * q + 0.012, pz - s * axle], [-0.75, -0.5, s * 0.42], [-0.45, -0.85, s * 0.05], 'kobushi', [0.4, 0.35, -s * 0.9]);
  };
  G.hand('R', -1, 0.1, te('R'));
  G.hand('L', -1, 0.1, te('L'));
  const oshi = (t) => { const q = z(t) / 0.112; return { lean: 0.36 + 0.13 * q, curl: 0.2, roll: 0, twist: 0 }; };
  G.trunk(-1, 0.1, oshi);
  const MIRU = { to: [px, pz, 0.05] };
  G.look(-1, 0.1, MIRU);
  // ひとつまみ取って、指でこすり、香りをみる
  G.hand('R', 23.2, 0.8, tsumamuG([px + 0.03, py + 0.075, pz - 0.012]));
  G.trunk(23.2, 0.7, { lean: 0.4, curl: 0.22 });
  G.hand('R', 24.5, 0.9, { p: [-0.045, 1.3, 0.235], f: [0.35, 0.55, -0.65], n: [0.75, 0.1, 0.6], hold: 'tsumami', pole: [-0.8, -0.6, 0.1] });
  G.trunk(24.5, 0.8, { lean: 0.1, curl: 0.12 });
  G.hand('L', 24.3, 0.7, mirror(HIZA));
  G.hand('L', 29.4, 0.8, te('L'));
  G.look(24.6, 0.6, [0, 0.1, 0.05]);
  G.lids(25.3, 0.4, 0.9);
  G.lids(27.0, 0.4, 0);
  G.look(27.0, 0.4, [0.02, 0.26, 0]);
  G.look(27.5, 0.4, [0.02, 0.06, 0]);
  G.hand('R', 28.4, 0.9, tsumamuG([px + 0.03, py + 0.12, pz - 0.012]));
  G.look(28.4, 0.6, MIRU);
  G.trunk(28.4, 0.8, { lean: 0.38, curl: 0.2 });
  G.hand('R', 29.9, 0.8, te('R'));
  G.trunk(30.2, 0.6, oshi);
  // 笊から、薬草を足す
  for (let i = 0; i < 2; i++) {
    const T = 49.2 + 4.4 * i;
    G.look(T, 0.5, { to: [ZARU[0], ZARU[2], 0] });
    G.trunk(T, 0.8, { lean: 0.3, curl: 0.18, twist: -0.3 });
    G.hand('R', T + 0.1, 0.9, IRO([ZARU[0] + 0.05, py + 0.17, ZARU[2] + 0.03], [-0.5, -0.8, -0.2], [0.75, -0.4, 0.5], 'tsumami', [0.6, 0.4, -0.7]));
    m.kusa.put(T + 1.1, { on: 'R', who: G, off: PINCH });
    G.look(T + 1.5, 0.6, MIRU);
    G.trunk(T + 1.4, 0.8, { lean: 0.36, curl: 0.2 });
    G.hand('R', T + 1.4, 1.0, tsumamuG([px + 0.05, py + 0.16, pz - 0.01]));
    m.kusa.put(T + 2.7, { on: 'yuka', p: [px + 0.06, py + 0.06, pz], y: UP, z: [1, 0, 0] }, 0.35);
    m.kusa.put(T + 3.3, null);
  }
  G.hand('R', 58.2, 0.8, te('R'));
  G.trunk(58.6, 0.7, oshi);
  // 庭のさわぎに手を止め、首を振って、ふふと笑う
  const t = w.flap[0] + 1.2, NIWA = { to: [0.9, 9.4, 0.9], max: 1.3 };
  G.look(w.tatsu + 1.0, 0.7, NIWA);
  G.look(w.tatsu + 2.8, 0.6, MIRU);
  G.look(t, 0.6, NIWA);
  G.trunk(t, 0.8, { lean: 0.12, curl: 0.1, twist: 0.3 });
  G.hand('RL', t + 0.2, 0.9, HIZA);
  G.brow(t + 1, 0.6, 0.8);
  G.brow(w.flap[1], 0.6, 0);
  for (let i = 0; i < 4; i++) G.look(w.flap[1] + 0.4 + 0.42 * i, 0.38, (i % 2 ? [0.5, 0.2, 0.05] : [1.0, 0.2, -0.05]));
  G.look(w.flap[1] + 2.1, 0.5, [0.75, 0.16, 0]);
  G.laugh(w.flap[1] + 2.3, w.flap[1] + 4.0, 0.45);
  G.hand('R', w.oita - 0.8, 0.9, te('R'));
  G.hand('L', w.oita - 0.5, 0.9, te('L'));
  G.trunk(w.oita - 0.4, 0.9, oshi);
  G.look(w.oita - 0.6, 0.7, MIRU);
}
const ZARU = [11.68, EN, 1.95];
const tsumamuG = (p) => ({ ...tsumamu(p, unit([-0.35, -0.9, 0.1]), [0.6, -0.3, 0.7], 0.0), pole: [0.5, 0.3, -0.9] });

// ================================================================ 塀の上からのぞく子
/** 西の板塀の上のへり: 高さ（地面から。板 1.7 m と、その上の笠木 0.1 m。model3d/shapes/town_parts.py の itabei）と、z での所。 */
export const HEI = { x: (z) => -3.0 - 0.0475 * (17.5 - z), top: 1.8 };
export const NOZOKU = [{ who: 'tarobo', z: 8.05, up: 0.485 }, { who: 'okiyo', z: 8.78, up: 0.675 }];
/** となりの子が、雨に降られて帰る道（塀の向こう側を通って、となりの家の勝手口まで。rules/people.json の kaeri と同じ）。 */
export const KAERI = [[-4.4, 7.9], [-4.65, 5.4], [-4.65, 1.5], [-6.6, 1.5], [-6.6, 1.95]];
/** 腰を deep（m）だけ沈める。膝が板塀に当たらないように、腰を引く。 */
export const shizumu = (y, deep) => ({ low: deep / y.h, fore: (-(deep > 0.3 ? 0.5 : 0.22) * deep) / y.h });
function nozoki({ C1, C2, S, B }, w, len) {
  const kids = [C1, C2],
    // 引っ込むときは手を放し、のぞくときは、頭が出てから、へりに手を掛ける
    hide = (t, long = 0.42, deep = 0.42) => kids.forEach((y, i) => {
      y.trunk(t + 0.07 * i, long, { lean: 0.1, curl: 0.1, ...shizumu(y, deep) });
      if (deep > 0.3) y.hand('RL', t + 0.07 * i - 0.05, 0.25, HANASU);
    }),
    peek = (t, deep = 0.1, long = 0.9) => kids.forEach((y, i) => {
      y.trunk(t + 0.35 * i, long, { lean: 0.05, curl: 0.04, ...shizumu(y, deep) });
      for (const s of ['R', 'L']) y.hand(s, t + 0.35 * i + 0.7 * long + (s === 'L' ? 0.12 : 0), 0.35, HERI(y, s));
    }),
    watch = (t, to, long = 0.5) => kids.forEach((y, i) => y.look(t + 0.15 * i, long, to));
  // 弘にじろりと見られて、引っ込む
  const jiro = YUU.t0 + YUU.long + 13.6;
  hide(jiro + 0.15);
  peek(jiro + 3.4, 0.16, 1.4);
  peek(jiro + 6.5, 0.02, 0.8);
  // ひそひそ話す
  C1.look(48, 0.5, [-1.0, 0.1, 0]);
  C1.say(48.5, 50.6, { big: 0.4 });
  C2.look(48.3, 0.5, [0.9, -0.1, 0]);
  C2.look(50.8, 0.25, [0.9, 0.18, 0]);
  C2.look(51.1, 0.25, [0.9, -0.1, 0]);
  C2.say(51.6, 53.0, { big: 0.5 });
  watch(53.4, { to: [HIRO.x, HIRO.z, 0.6] });
  // 理玄が来ると、目だけ残して沈む
  const ani = (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.3], max: 1.3 });
  watch(w.haku + 0.5, ani);
  hide(w.tsuku - 2.4, 0.5, 0.17);
  peek(w.tatsu + 1.0, 0.03, 0.9);
  // 打つと、のび上がって口を開ける。小さい子は、腕を羽にして、ばたばた
  const t = w.flap[0] + 0.9;
  kids.forEach((y, i) => {
    y.trunk(t + 0.2 * i, 0.5, { lean: 0.0, curl: 0.0, low: -0.05 });
    y.aku(t + 0.2 * i, w.flap[1] - 0.5 * i, 0.85);
    y.brow(t, 0.4, 1);
    y.brow(w.flap[1] + 3, 0.5, 0.45);
    y.laugh(w.flap[1] + 0.9 + 0.2 * i, w.flap[1] + 3.6, 0.8);
  });
  const hata = (side) => (s) => {
    const k = side === 'R' ? -1 : 1, q = Math.sin(TAU * 1.55 * (s - t));
    return { p: [k * (0.42 + 0.03 * q), 1.3 + 0.2 * q, 0.04], f: [k, 0.55 * q, 0], n: [0, -1, 0.1], hold: 'hira', pole: [0, -0.5, -1] };
  };
  C2.hand('R', t + 2.3, 0.5, hata('R'));
  C2.hand('L', t + 2.3, 0.5, hata('L'));
  C2.hand('R', w.flap[1] + 1.4, 0.6, HERI(C2, 'R'));
  C2.hand('L', w.flap[1] + 1.4, 0.6, HERI(C2, 'L'));
  // 「おい」と声をかけられて、また引っ込む
  hide(w.oi + 0.35, 0.4);
  watch(w.oi + 0.4, [0, 0.2, 0], 0.3);
  watch(w.oi + 4.4, (s) => ({ to: [B.whereAt(s).x, B.whereAt(s).z, 0.7], max: 1.3 }));
  peek(w.oi + 4.0, 0.15, 1.3);
  peek(w.oi + 7.0, 0.02, 1.0);
  watch(len - 2.4, { to: [HIRO.x, HIRO.z, 0.6] });
}
/** へりから放した手。 */
export const HANASU = { p: [-0.13, 1.08, 0.2], f: [0.05, 0.7, 0.7], n: [0.2, -0.7, 0.7], hold: 'hira', pole: [-0.7, -0.8, 0] };
/** 塀の上のへりに掛けた手。 */
export const HERI = (y, side) => (t) => {
  const s = side === 'R' ? -1 : 1, z = y.z0 - s * 0.17 * y.h * 1.6; // 塀の向こうの子は +x（庭）を向くので、左手が −z
  return { stage: true, p: [HEI.x(z) + 0.012, tsuchi(HEI.x(z), z) + HEI.top + 0.022, z], f: [0.92, -0.38, 0], n: [-0.38, -0.92, 0], hold: 'hira', pole: [-0.4, -0.9, -s * 0.3] };
};

// ================================================================ 配役
export const ORDER = ['rigen', 'haha', 'osanago', 'hiroshi', 'shugen', 'tarobo', 'okiyo'];
function make() {
  const S = new Yaku({ ...SEAT, shisei: 'seiza', h: LOOK.rigen.h, yuka, karada: { lean: 0.08, curl: 0.05 }, R: HIZA, L: mirror(HIZA), kao: { to: [K0.x, K0.z, 0.66] } }),
    H = new Yaku({ ...HAHA, shisei: 'seiza', h: LOOK.haha.h, karada: { lean: 0.02, curl: 0.04, roll: 0.07 }, R: DAKU.R, L: DAKU.L, kao: [0.05, 0.05, 0] }),
    K = new Yaku({ ...K0, shisei: HIZANOUE, h: LOOK.osanago.h, yuka: () => LAP.y, karada: NOBI, R: OITE, L: mirror(OITE), kao: { to: [SEAT.x, SEAT.z, 0.8] } }),
    B = new Yaku({ ...HIRO, shisei: KOSHI, h: LOOK.hiroshi.h, yuka, haku: true, karada: { lean: 0.12, curl: 0.08 }, R: MATSU, L: mirror(MATSU), kao: { to: [0.9, 9.5, 0.3] } }),
    G = new Yaku({ ...SHUGEN, shisei: 'seiza', h: LOOK.shugen.h, yuka: () => EN, karada: { lean: 0.36, curl: 0.2 } }),
    kid = ({ who, z, up }) => {
      const y = new Yaku({ x: HEI.x(z) - 0.27, z, a: PI / 2, h: LOOK[who].h, yuka: () => tsuchi(-3.6, z) + 0.385 + up, karada: { lean: 0.05, curl: 0.04, low: 0.02 / LOOK[who].h }, kao: { to: [HIRO.x, HIRO.z, 0.6] } });
      y.z0 = z;
      for (const s of ['R', 'L']) y.hand(s, -1, 0.1, HERI(y, s));
      y.brow(-1, 0.1, 0.45);
      return y;
    },
    C1 = kid(NOZOKU[0]),
    C2 = kid(NOZOKU[1]),
    P = { S, H, K, B, G, C1, C2 };
  K.brow(-1, 0.1, 0.4);
  const flat = (p, a = 0, more = {}) => ({ on: 'yuka', p, y: UP, z: [Math.sin(a), 0, Math.cos(a)], ...more }),
    m = {
      dashi: new Mono('hikidashi', flat(DASHI)),
      saji: new Mono('saji', { on: 'yuka', p: SAJI, y: UP, z: FORE_T }),
      kami: new Mono('yakuho', null),
      tsutsumi: new Mono('yakuho', null),
      hane: Array.from({ length: MAI }, () => new Mono('umo', null)),
      itomaki: new Mono('itomaki', { on: 'yuka', p: onWing(restWing(), ITO), y: [1, 0, 0], z: [0, 0, 1] }),
      kusa: new Mono('matsuba', null, { seed: 2 }),
      yagen: new Mono('yagen', flat(YAGEN.p, -PI / 2)),
      tsuke: [],
      ito: [],
    };
  // 紙と、折った包みは、1 つの物。粉の量（kami.open）と、たたみ具合（tsutsumi.open）を合わせて見せる
  m.tsutsumi.put(36.4, { on: 'yuka', p: KAMI, y: UP, z: FORE_T });
  m.tsutsumi.shape = (t) => ({ fold: m.tsutsumi.value(t), kona: m.kami.value(t) });
  m.saji.shape = (t) => ({ kona: m.saji.value(t) });
  zashiki(P, m, 0);
  const w = niwaDe(P, m, 69.6),
    // ひと巡り: 理玄が座って、弘も座り直すまで
    len = 0;
  hiroshi(P, m, w, len);
  const L = Math.max(w.modoru + 1.0, w.suwaru + 0.2);
  // 羽: 翼から抜けて落ちる
  m.hane.forEach((q, k) => {
    const { t0, at } = chiru(S, w, k);
    q.keys.push({ t: t0, long: 0, at });
    q.keys.sort((a, b) => a.t - b.t);
    m.tsuke.push([t0, -1]);
  });
  m.tsuke.sort((a, b) => a[0] - b[0]);
  yakken(G, m, w, L);
  nozoki(P, w, L);
  mimamoru(P, w, L);
  const count = (t) => m.tsuke.reduce((n, [at, d]) => (t >= at ? n + d : n), 0),
    wing = Object.assign(new Mono('yokuin', { on: (t) => wingOf(S, w, t) }), {
      shape: (t) => {
        const k = smooth((t - w.motsu) / 0.8) * (1 - smooth((t - w.oku) / 1.4)), v = (utsu(t + 0.05, w) - utsu(t - 0.05, w)) / 0.1;
        return { grow: (TSUBASA.base + count(t)) / TSUBASA.n, droop: -0.03 - k * clamp(0.11 * v, -0.42, 0.42) - 0.08 * k };
      },
    }),
    ito = {
      kind: 'nawa',
      opt: { count: 10, r: 0.0016, color: 0xe9e2cf },
      frame: (t) => (m.ito.some(([a, b]) => t > a && t < b) ? { p: [0, 0, 0], y: UP, z: [0, 0, 1] } : null),
      shape: (t) => {
        const q = m.ito.find(([a, b]) => t > a && t < b), h = B.core(t), g = gripOf(h.R, 'R'), p = Yaku.stage(h.where, add(g.p, g.y, 0.02)), c = q ? add(q[2], [0, 0.018, 0.01]) : p;
        return [c, mix(c, p, 0.5).map((v, i) => v - (i === 1 ? 0.006 : 0)), p];
      },
    },
    // 沓脱石の草履
    nugi = ['R', 'L'].map((s) => Object.assign(new Mono('nugi', { on: 'yuka', p: [ISHI.x + (s === 'R' ? -1 : 1) * 0.066, 0, ISHI.z], z: [(s === 'R' ? -1 : 1) * 0.05, 0, 1] }, { side: s === 'R' ? -1 : 1 }), {
      frame(t) {
        const on = S.soko(s, t) > 0;
        return on ? null : { p: [ISHI.x + (s === 'R' ? -1 : 1) * 0.066, tsuchi(ISHI.x, ISHI.z) + ISHI.h, ISHI.z], y: UP, z: unit([(s === 'R' ? -1 : 1) * 0.05, 0, 1]) };
      },
    })),
    // 庭に置く物（高さは、町の地面に合わせる）
    niwa = (kind, x, z, a, opt = {}, y = 0) => ({ kind, opt, frame: () => ({ p: [x, tsuchi(x, z) + y, z], y: UP, z: [Math.sin(a), 0, Math.cos(a)] }), value: () => undefined });
  const [rx, , rz] = TSUBASA.root,
    things = [
      { kind: 'hyakumi', opt: {}, frame: () => ({ p: TANSU.p, y: UP, z: [0, 0, 1] }), value: () => undefined },
      m.dashi, m.saji, m.tsutsumi,
      { kind: 'taku', opt: {}, frame: () => ({ p: TAKU.p, y: UP, z: FORE_T }), value: () => undefined },
      { kind: 'akasaya', opt: {}, frame: () => ({ p: [-0.32, 0, -1.6], y: UP, z: [0, 0, 1] }), value: () => undefined },
      m.yagen, m.kusa,
      { kind: 'mushiro', opt: {}, frame: () => ({ p: [10.62, EN, 2.28], y: UP, z: [0.03, 0, 1] }), value: () => undefined },
      { kind: 'zaru', opt: { goods: 'na' }, frame: () => ({ p: ZARU, y: UP, z: [1, 0, 0.3] }), value: () => undefined },
      niwa('kutsunugi', ISHI.x, ISHI.z, 0, { pairs: 0 }),
      ...nugi,
      niwa('umadai', rx - 0.72, rz + 0.16, PI / 2),
      niwa('umadai', rx - 1.72, rz + 0.16, PI / 2),
      niwa('dai', HIRO.x, HIRO.z - 0.02, 0),
      { ...niwa('kagohane', ...KAGO, 0), of: 'B' },
      // 塀の向こうで、子の踏み台にしている樽と箱
      ...NOZOKU.map(({ z, up }, i) => niwa(i ? 'hako' : 'taru', HEI.x(z) - 0.3, z, 0.1 * i, { tall: +(0.385 + up).toFixed(3) })),
      niwa('take', -1.9, 10.9, 1.25),
      { kind: 'yokuin', opt: { side: -1 }, frame: () => ({ p: [-2.72, tsuchi(-2.72, 6.2) + 0.04, 6.2], y: unit([0.94, 0.34, 0]), z: unit([0.05, 0, 1]) }), value: () => undefined, shape: () => ({ grow: 0 }) },
      wing, ito, m.itomaki, ...m.hane,
    ];
  // of: 'B' は、弘の時計で動く物（people_yukari_rigen_ame.js）
  for (const q of [wing, ito, m.itomaki, ...m.hane]) q.of = 'B';
  wing.tsubasa = true;
  m.hane.forEach((q, k) => (q.hane = k));
  return { who: { rigen: S, haha: H, osanago: K, hiroshi: B, shugen: G, tarobo: C1, okiyo: C2 }, things, len: L, marks: w, kazu: count };
}

/** 理玄が庭にいる間の、母と子。 */
function mimamoru({ H, K, S }, w, len) {
  const NIWA = { to: [0.9, 9.4, 0.7], max: 1.2 };
  // 出て行く理玄を見送り、子の襟をなおす
  H.look(70.2, 0.5, (t) => ({ to: [S.whereAt(t).x, S.whereAt(t).z, 1.35], max: 1.15 }));
  K.look(70.0, 0.5, (t) => ({ to: [S.whereAt(t).x, S.whereAt(t).z, 1.35], max: 1.3 }));
  H.look(w.haku + 0.4, 0.5, { to: [K.x, K.z, 0.62] });
  H.hand('R', w.haku + 0.4, 0.8, { stage: true, p: [-0.47, 0.545, -0.315], f: [0.2, 0.45, -0.85], n: [0.1, -0.4, -0.9], hold: 'tsumami', pole: [-0.5, -0.8, 0.4] });
  H.hand('R', w.haku + 2.6, 0.8, DAKU.R);
  H.look(w.haku + 2.6, 0.6, NIWA);
  K.look(w.tsuku - 1, 0.5, NIWA);
  K.trunk(w.tsuku, 0.7, { lean: 0.2, curl: 0.02 });
  // 打つと、子は跳ねて手を打ち、羽のまねをする
  const t = w.flap[0] + 0.7;
  K.aku(t, t + 2.2, 0.7);
  K.brow(t, 0.3, 1);
  const hata = (side) => (s) => {
      const k = side === 'R' ? -1 : 1, q = Math.sin(TAU * 1.5 * (s - t));
      return { p: [k * (0.4 + 0.03 * q), 1.27 + 0.19 * q, 0.1], f: [k, 0.5 * q, 0.1], n: [0, -1, 0.1], hold: 'hira', pole: [0, -0.5, -1] };
    },
    hane = (s) => ({ lean: 0.1, curl: 0.02, roll: 0, twist: 0, low: -0.05 * Math.abs(Math.sin(TAU * 1.5 * (s - t))) });
  K.trunk(t, 0.4, hane);
  K.hand('R', t + 1.6, 0.4, hata('R'));
  K.hand('L', t + 1.6, 0.4, hata('L'));
  K.laugh(t + 2.4, t + 6.6, 0.9);
  K.hand('R', w.flap[1] + 0.8, 0.6, OITE);
  K.hand('L', w.flap[1] + 0.8, 0.6, mirror(OITE));
  K.trunk(w.flap[1] + 0.8, 0.6, NOBI);
  K.brow(w.flap[1] + 1, 0.5, 0.4);
  K.laugh(w.flap[1] + 1.2, w.flap[1] + 3.8, 0.7);
  // 母は、目を丸くし、羽が散ると、袖で口もとを隠して笑う
  H.brow(t, 0.4, 1);
  H.brow(w.flap[1], 0.6, 0);
  H.hand('R', w.chiru[1] + 0.4, 0.8, { p: [-0.02, 1.32, 0.19], f: [0.6, 0.72, -0.1], n: [0.25, 0.1, -1], hold: 'kobushi', pole: [-0.75, -0.7, 0.3] });
  H.laugh(w.chiru[1] + 1.0, w.flap[1] + 2.6, 0.4);
  H.hand('R', w.flap[1] + 3.0, 0.9, DAKU.R);
  // 戻って来るのを、目で迎える
  const back = (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.35], max: 1.2 });
  H.look(w.oi + 2.6, 0.6, back);
  K.look(w.oi + 2.4, 0.6, back);
  K.hand('R', w.oi + 3.4, 0.4, hata('R'));
  K.hand('L', w.oi + 3.4, 0.4, hata('L'));
  K.hand('R', w.modoru - 3.2, 0.5, OITE);
  K.hand('L', w.modoru - 3.2, 0.5, mirror(OITE));
  H.look(len - 1.2, 0.6, [0.05, 0.05, 0]);
  K.look(len - 1.4, 0.6, { to: [SEAT.x, SEAT.z, 0.8] });
}

/**
 * 庭の地面の高低を、町の地面から読み直す。ground(x, z) は、家を据えた所からの高さ（m。まだ無ければ null）。
 * 1 m ごとに読んで、間は、なだらかにつなぐ。変わったときだけ、台本を組み直す。
 */
const HIROSA = { x: [-7, 14], z: [1, 13] };
let hyo = null,
  tabi = 0;
export function chikei(ground) {
  if (hyo && tabi++ % 90) return;
  const { x: [x0, x1], z: [z0, z1] } = HIROSA, W = x1 - x0 + 1, g = (x, z) => ground(x, z) ?? hyo?.[(z - z0) * W + x - x0] ?? null;
  if (hyo && [[0, 4], [1, 9], [-4, 8], [3, 6], [-2, 11]].every(([x, z]) => Math.abs((g(x, z) ?? 0) - hyo[(z - z0) * W + x - x0]) < 0.006)) return;
  const next = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) next.push(g(x, z));
  if (next.some((v) => v == null)) return; // 地面が、まだ来ていない
  hyo = next;
  jimen.at = (x, z) => {
    const u = clamp(x - x0, 0, W - 1.001), v = clamp(z - z0, 0, z1 - z0 - 0.001), i = Math.floor(u), j = Math.floor(v), at = (a, b) => hyo[(j + b) * W + i + a], p = u - i, q = v - j;
    return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q;
  };
  made = null;
}

let made = null;
/** 配役と道具。返り値 { who: { 名前: Yaku }, things: [道具…], len: ひと巡りの秒, marks }。 */
export const cast = () => (made ||= make());
