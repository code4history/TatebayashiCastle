// 岡谷瑳磨介の家の昼: 母の白蓮院から握り飯を受けて袂に入れ、子の手を引き、もう 1 人を背負って、裏の竹やぶを歩く。three.js に頼らない。
//
// もとにした記録は docs/research/yukari.md の 4 節: 酒を断つために「毎日夕刻になると母なる白蓮院に乞ふて握飯を二つ三つ袂に入れて、
// 子供の守をしながら裏の竹藪へ運動に出掛けて凌いだ」。どの子を連れ、どこで何をしたかは、この模型で決めた。
//
// 筋: 縁の前で、母から握り飯を二つ受けて押し戴き、左の袂へ。三つめは、上の子へ。手を引いて竹やぶへ入り、歩きながら食べる。
// 竹の間で足が止まり、手がひとりでに盃を口へ運ぶ。空の手に気づいて首を振り、二つめの握り飯に、大きくかぶり付く。背の子が、頭をぺちぺちとたたく。
// その間に、縁では母が、次の三つを握っている。
//
// 座敷の座標: 十畳のまん中が原点・+z が裏の庭（南）・+x は庭を向いた人の左。y は畳の面が 0。
import { ANKLE, add, clamp, mix, smooth, unit } from './people_yukari_hone.js';
import { TE, Yaku, aruku, mirror, toward } from './people_yukari_kata.js';
import { Mono } from './people_yukari_mono.js';
import { mazeru } from './people_yukari_rigen_ame.js';
import { mood } from './people_still.js';
import { STORM } from './storm.js';

const PI = Math.PI,
  TAU = PI * 2,
  UP = [0, 1, 0],
  mod = (x, n) => ((x % n) + n) % n;
export const LOOK = {
  samanosuke: { seed: 0, gray: 0.05, cloth: 0x4a5a5c, lower: null, obi: 0x23262b, mon: false, tabi: null, h: 1.0, sleeve: 0.4 },
  byakuren: { role: 'onna', seed: 3, hair: 'bald', kami: ['zukin'], cloth: 0x6d6673, lower: null, obi: 0x3a3640, mon: false, tabi: 0xe6e0d0, h: 0.9, sleeve: 0.38 },
  ueno: { seed: 2, hair: 'short', young: true, atama: 1.3, wide: 1.06, tall: 0.95, cloth: 0x5f7d52, lower: null, obi: 0x6a5232, mon: false, tabi: null, h: 0.66, sleeve: 0.18, hem: 0.62 },
  senaka: { seed: 1, hair: 'short', young: true, atama: 1.66, wide: 1.1, tall: 0.93, cloth: 0xc58a3c, lower: null, obi: 0x7a3a2a, mon: false, tabi: null, h: 0.43, sleeve: 0.15, hem: 0.55 },
  tsuma: { role: 'onna', seed: 4, hair: 'marumage', cloth: 0x4d5f78, lower: null, obi: 0x6d4a3a, mon: false, tabi: null, h: 0.93, sleeve: 0.38 },
};
// ---- 床と地面 ----
export const EN = -0.035,
  TSUCHI = -0.385;
/** 庭の地面の、家を据えた所からの高低（m）。町では、町の地面から読む形に差し替える（chikei）。 */
export const jimen = { at: () => 0 };
const tsuchi = (x, z) => TSUCHI + jimen.at(x, z),
  yuka = (x, z) => (z < 2.3 ? 0 : z < 3.21 ? EN : tsuchi(x, z));

// ---- 所 ----
/** 立って受ける所・子の立つ所・母の座る所・盆と、握り飯 3 つ・飯櫃。 */
export const TATSU = { x: 0.08, z: 3.76, a: PI },
  KO = { x: 0.62, z: 3.52, a: PI + 0.3 },
  HAHA = { x: -0.06, z: 2.72, a: 0 };
const BON = [0.285, EN, 2.965],
  OKI = [[0.22, 2.925], [0.315, 2.935], [0.265, 3.01]].map(([x, z]) => [x, EN + 0.043, z]),
  HITSU = [-0.43, EN, 2.84];
/** 竹やぶの道: 菜園の左を回って、株の間を入り、2 列の間を歩いて、別の株の間から出る。菜園のふちを通って戻る。折れ線（置き場所の規則 rules/people.json の michi と同じ）。 */
export const MICHI = [[3.8, 8.9], [3.8, 16.6], [2.35, 17.7], [2.35, 19.0], [-2.0, 19.0], [-2.0, 16.75], [3.9, 16.75], [3.9, 12.4], [3.9, 8.8], [1.3, 4.75]];
const TOMARU = 5, // 足の止まる所（株と株の間。庭から見える）までの、点の数
  SHAGAMU = 8; // 子がしゃがむ所までの、点の数

const IRO = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });
const HIZA = { ...TE.hiza, pole: [-0.6, -0.35, -0.6] };

/** 握り飯のまわりの手（右手。胸の座標）: 口もと・胸の前。 */
const KUCHI = { p: [-0.045, 1.345, 0.215], f: [0.6, 0.35, -0.45], n: [0.3, 0.75, -0.5], hold: 'tsumami', pole: [-0.8, -0.7, 0.1] },
  MUNE = { p: [-0.13, 1.08, 0.3], f: [0.45, 0.25, 0.8], n: [0.25, 0.85, -0.35], hold: 'tsumami', pole: [-0.9, -0.5, 0] };
/** 食べる: t に口もとへ運び、かじって、胸の前でもぐもぐ。返り値は、のみこむ時刻。m は握り飯・kui は食べた割合。 */
function kajiru(y, t, m, kui, { te = [KUCHI, MUNE], kamu = 1.5, big = 0.9 } = {}) {
  y.hand('R', t, 0.5, te[0]);
  y.look(t + 0.1, 0.4, [-0.05, 0.12, 0]);
  y.aku(t + 0.22, t + 0.72, big);
  m.open(t + 0.6, kui, 0.06);
  y.hand('R', t + 0.72, 0.5, te[1]);
  y.look(t + 0.8, 0.4, [0, 0.03, 0]);
  y.say(t + 0.85, t + 0.85 + kamu, { big: 0.28, rate: 2.3 });
  return t + 0.85 + kamu;
}

function make() {
  const S = new Yaku({ ...TATSU, shisei: 'sugu', h: LOOK.samanosuke.h, yuka, haku: true, karada: { lean: 0.09, curl: 0.05 }, R: TE.sageru, L: mirror(TE.sageru), kao: { to: [HAHA.x, HAHA.z, 0.75] } }),
    M = new Yaku({ ...HAHA, shisei: 'seiza', h: LOOK.byakuren.h, yuka: () => EN, karada: { lean: 0.09, curl: 0.12 }, R: HIZA, L: mirror(HIZA), kao: { to: [TATSU.x, TATSU.z, 1.0] } }),
    K = new Yaku({ ...KO, shisei: 'sugu', h: LOOK.ueno.h, yuka, haku: true, karada: { lean: 0.03, curl: 0.03 }, R: TE.sageru, L: mirror(TE.sageru), kao: { to: [HAHA.x, HAHA.z, 0.7] } }),
    A = new Yaku({ x: 0, z: 0, a: 0, shisei: ONBU, h: LOOK.senaka.h, karada: { lean: 0.12, curl: 0.12 }, R: TSUKAMARU, L: mirror(TSUKAMARU), kao: [-0.5, 0.05, 0.12] }),
    nigiri = OKI.map((p) => new Mono('nigiri', { on: 'yuka', p, y: UP, z: [0.3, 0, 1] })),
    w = {};
  A.brow(-1, 0.1, 0.4);
  K.brow(-1, 0.1, 0.4);
  // ================================================================ 受ける
  S.say(0.4, 1.3);
  S.trunk(0.3, 0.5, { lean: 0.34, curl: 0.1 });
  S.trunk(1.2, 0.5, { lean: 0.09, curl: 0.05 });
  M.look(1.3, 0.25, [0.1, 0.3, 0]);
  M.look(1.6, 0.3, { to: [OKI[0][0], OKI[0][2], 0.02] });
  /** 母が盆から 1 つ取って、両の手で差し出す。受け取る点 p。返り値は、渡す時刻。 */
  const watasu = (t, m, from, p) => {
    M.look(t, 0.5, { to: [from[0], from[2], 0] });
    M.trunk(t, 0.45, { lean: 0.62, curl: 0.18, twist: 0.56 });
    M.hand('R', t, 0.5, IRO([from[0] - 0.035, from[1] + 0.035, from[2] - 0.03], [0.5, -0.5, 0.7], [0.75, -0.3, -0.5], 'tsumami', [-0.8, -0.2, -0.4]));
    m.put(t + 0.55, { on: 'R', who: M, off: [0.045, 0.012, 0.045] }, 0.08);
    const d = unit([p[0] - HAHA.x, 0, p[2] - HAHA.z]), side = [d[2], 0, -d[0]];
    M.trunk(t + 0.65, 0.5, { lean: 0.54, curl: 0.18, twist: Math.atan2(d[0], d[2]) * 0.95 });
    M.hand('R', t + 0.65, 0.55, IRO(add(add(p, d, -0.075), side, -0.03), unit(add(d, side, 0.35)), unit(add(UP, side, 0.5)), 'hira', add([0, -0.9, 0], side, -0.6)));
    M.hand('L', t + 0.65, 0.55, IRO(add(add(p, d, -0.075), side, 0.035), unit(add(d, side, -0.35)), unit(add(UP, side, -0.5)), 'hira', add([0, -0.9, 0], side, 0.6)));
    m.put(t + 0.7, { on: 'yuka', p: add(p, UP, 0.03), y: UP, z: d }, 0.5);
    return t + 1.45;
  };
  const DAN = [0.06, 0.4, 3.24]; // 手から手へ渡る点
  let t = 2.0;
  for (let i = 0; i < 2; i++) {
    const g = watasu(t, nigiri[i], OKI[i], DAN);
    S.look(g - 0.6, 0.4, { to: [DAN[0], DAN[2], DAN[1]] });
    S.trunk(g - 0.6, 0.5, { lean: 0.44, curl: 0.12 });
    S.hand('R', g - 0.5, 0.5, IRO(add(DAN, [-0.0, -0.02, 0.07]), [-0.1, 0.1, -1], [0, 1, 0.1], 'hira', [0.8, -0.8, 0.2]));
    nigiri[i].put(g, { on: 'R', who: S, off: [0.042, 0, 0.02] }, 0.2);
    M.look(g - 0.4, 0.4, { to: [TATSU.x, TATSU.z, 1.0] });
    M.hand('RL', g + 0.1, 0.6, HIZA);
    M.trunk(g + 0.1, 0.6, { lean: 0.09, curl: 0.12 });
    // 押し戴いて、左の袂へ落とす
    S.hand('R', g + 0.08, 0.5, { p: [-0.05, 1.33, 0.28], f: [0.3, 0.1, 1], n: [0.1, 1, 0], hold: 'hira', pole: [-0.9, -0.6, 0] });
    S.look(g + 0.1, 0.45, [0, 0.42, 0]);
    S.trunk(g + 0.1, 0.5, { lean: 0.26, curl: 0.12 });
    S.hand('L', g + 0.55, 0.5, { p: [0.14, 1.04, 0.32], f: [-0.75, 0.05, 0.6], n: [-0.3, 0.2, -0.9], hold: 'kobushi', pole: [1, -0.05, -0.1] });
    S.look(g + 0.7, 0.4, [0.25, 0.42, 0]);
    S.trunk(g + 0.7, 0.4, { lean: 0.1, curl: 0.07 });
    S.hand('R', g + 0.75, 0.55, { p: [0.085, 0.97, 0.29], f: [0.85, -0.15, 0.2], n: [0.1, 0.3, -0.95], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
    nigiri[i].put(g + 1.32, null);
    S.hand('R', g + 1.45, 0.45, 'sageru');
    if (i) S.hand('L', g + 1.5, 0.5, 'sageru');
    S.look(g + 1.45, 0.4, { to: [HAHA.x, HAHA.z, 0.75] });
    t = g + 1.35;
  }
  // 三つめは、上の子へ
  const KP = [0.45, 0.2, 3.26], g3 = watasu(t, nigiri[2], OKI[2], KP);
  K.trunk(g3 - 0.75, 0.45, { lean: 0.22, curl: 0.04 });
  const RYOTE = (k) => ({ stage: true, ...(() => { const d = unit([KP[0] - KO.x, 0, KP[2] - KO.z]), s = [d[2], 0, -d[0]]; return { p: add(add(KP, d, -0.05), s, k * 0.03).map((v, i) => v - (i === 1 ? 0.02 : 0)), f: unit(add(d, s, -k * 0.25)), n: unit(add(UP, s, -k * 0.3)), pole: add([0, -1, 0], s, k * 0.5) }; })(), hold: 'hira' });
  K.hand('R', g3 - 0.6, 0.55, RYOTE(-1));
  K.hand('L', g3 - 0.6, 0.55, RYOTE(1));
  K.look(g3 - 0.6, 0.4, { to: [KP[0], KP[2], KP[1]] });
  nigiri[2].put(g3, { on: 'L', who: K, off: [-0.042, 0, 0.03] }, 0.2);
  K.trunk(g3 + 0.15, 0.35, { lean: 0.42, curl: 0.14 });
  K.look(g3 + 0.15, 0.3, [0, 0.45, 0]);
  K.trunk(g3 + 0.65, 0.4, { lean: 0.03, curl: 0.03 });
  K.look(g3 + 0.7, 0.35, [0, 0.05, 0]);
  K.hand('R', g3 + 0.6, 0.5, 'sageru');
  const KMUNE = { p: [0.13, 1.02, 0.3], f: [-0.35, 0.35, 0.8], n: [-0.4, 0.75, -0.3], hold: 'tsumami', pole: [0.9, -0.5, 0] };
  K.hand('L', g3 + 0.5, 0.5, KMUNE);
  M.look(g3 - 0.3, 0.4, { to: [KO.x, KO.z, 0.5] });
  M.hand('RL', g3 + 0.1, 0.6, HIZA);
  M.trunk(g3 + 0.1, 0.6, { lean: 0.09, curl: 0.12 });
  // 礼
  t = g3 + 1.0;
  S.trunk(t, 0.5, { lean: 0.5, curl: 0.12 });
  S.look(t, 0.45, [0, 0.45, 0]);
  S.trunk(t + 0.95, 0.5, { lean: 0.06, curl: 0.05 });
  S.look(t + 1.0, 0.4, { to: [KO.x, KO.z, 0.5], max: 1.3 });
  M.trunk(t + 0.1, 0.5, { lean: 0.3, curl: 0.2 });
  M.look(t + 0.1, 0.4, [0, 0.35, 0]);
  M.trunk(t + 0.9, 0.5, { lean: 0.09, curl: 0.12 });
  // ================================================================ 手を引いて、竹やぶへ
  const DERU = t + 1.6, HAYASA = 0.54;
  w.deru = DERU;
  /** つないだ手の点: 二人のまん中。 */
  const tsunagu = (s) => {
      const a = S.whereAt(s), b = K.whereAt(s), p = mix([a.x, a.hop, a.z], [b.x, b.hop, b.z], 0.52);
      return [p[0], p[1] + 0.69, p[2]];
    },
    teS = (s) => { const a = S.whereAt(s).a, l = [Math.cos(a), 0, -Math.sin(a)]; return IRO(add(tsunagu(s), l, -0.035), unit(add(l, UP, -1.1)), unit(add(l, [Math.sin(a), 0, Math.cos(a)], -0.8)), 'kobushi', add([-0.4 * Math.sin(a), -0.3, -0.4 * Math.cos(a)], l, 0.8)); },
    teK = (s) => { const a = K.whereAt(s).a, l = [Math.cos(a), 0, -Math.sin(a)]; return IRO(add(add(tsunagu(s), l, 0.03), UP, -0.045), unit(add(l, UP, 1.6).map((v, i) => (i === 1 ? v : -v))), unit(add(l, [Math.sin(a), 0, Math.cos(a)], 0.4)), 'kobushi', add([-0.5 * Math.sin(a), -0.2, -0.5 * Math.cos(a)], l, -0.8)); };
  /** 二人が、手をつないで並んで歩く。子は、瑳磨介の左 0.5 m の所を、角の外では足を速めて、付いて行く。 */
  const issho = (t0, pts, end) => {
    const from = [K.x, K.z],
      t1 = aruku(S, t0, pts, { v: HAYASA, step: 0.38, round: 0.9, hands: '', lean: 0.07, end }),
      T = t1 - t0, n = Math.round(T / 0.2),
      waki = (u) => { const q = S.whereAt(t0 + clamp(u, 0, T)); return [q.x + 0.5 * Math.cos(q.a), q.z - 0.5 * Math.sin(q.a)]; },
      P = Array.from({ length: n + 1 }, (_, i) => {
        const u = (i / n) * T, w = Math.min(0.7, u, T - u), p = [0, 1].map((k) => (waki(u - w)[k] + waki(u - w / 2)[k] + waki(u)[k] + waki(u + w / 2)[k] + waki(u + w)[k]) / 5), k = smooth(u / 2.2);
        return [from[0] + (p[0] - from[0]) * k, from[1] + (p[1] - from[1]) * k];
      }),
      D = [0];
    for (let i = 1; i <= n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    aruku(K, t0, P.slice(1), {
      step: 0.24, round: 0.08, hands: '', lean: 0.05, end,
      ayumi: (L) => ({ T, sAt: (u) => { const x = clamp((u / T) * n, 0, n), i = Math.min(n - 1, Math.floor(x)); return ((D[i] + (D[i + 1] - D[i]) * (x - i)) * L) / D[n]; } }),
    });
    return t1;
  };
  S.look(DERU - 0.35, 0.4, [0, 0.03, 0]);
  const out = toward([S.x, S.z], MICHI[0]);
  S.turn(DERU - 0.6, out, 1.0);
  K.turn(DERU - 0.95, out + 0.1, 1.2);
  t = issho(DERU + 0.45, MICHI.slice(0, TOMARU), 0.3 - PI);
  w.tomaru = t;
  S.hand('L', DERU + 0.1, 0.6, teS);
  K.hand('R', DERU + 0.1, 0.6, teK);
  K.look(DERU + 0.8, 0.5, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.35], max: 1.2 }));
  K.look(DERU + 2.4, 0.5, [0, 0.04, 0]);
  // 歩きながら、右の手を左の袂へ入れて、1 つめを出す
  const E1 = DERU + 5.2;
  S.look(E1, 0.4, [0.4, 0.45, 0]);
  S.trunk(E1, 0.5, (s) => ({ ...ARUKI(S, s), twist: 0.16 }));
  S.hand('R', E1, 0.7, (s) => {
    const a = S.whereAt(s).a, l = [Math.cos(a), 0, -Math.sin(a)], F = [Math.sin(a), 0, Math.cos(a)];
    return IRO(add(add(add(teS(s).p, l, -0.06), UP, 0.12), F, 0.03), unit(add(add(l, UP, -0.6), F, 0.25)), unit(add(l, F, -3)), 'tsumami', add(add([0, -0.5, 0], l, -0.8), F, 0.2));
  });
  nigiri[0].put(E1 + 0.85, { on: 'R', who: S, off: [0.042, 0.008, 0.04] });
  S.hand('R', E1 + 0.95, 0.6, MUNE);
  S.trunk(E1 + 0.95, 0.5, (s) => ARUKI(S, s));
  S.look(E1 + 1.0, 0.4, [0, 0.03, 0]);
  t = kajiru(S, E1 + 1.9, nigiri[0], 0.4);
  t = kajiru(S, t + 0.5, nigiri[0], 0.75);
  t = kajiru(S, t + 0.5, nigiri[0], 1);
  nigiri[0].put(t - 1.4, null);
  S.hand('R', t - 0.6, 0.5, 'sageru');
  // 上の子も、かじりながら歩く（握り飯は左の手）
  const KTE = [mirror(KUCHI), KMUNE], kaj = (s, k) => {
    K.hand('L', s, 0.45, KTE[0]);
    K.aku(s + 0.2, s + 0.65, 0.9);
    nigiri[2].open(s + 0.55, k, 0.06);
    K.hand('L', s + 0.65, 0.45, KTE[1]);
    K.say(s + 0.75, s + 2.6, { big: 0.32, rate: 2.6 });
  };
  [[3.6, 0.3], [8.0, 0.55], [12.6, 0.8], [17.2, 1]].forEach(([a, k]) => kaj(DERU + a, k));
  nigiri[2].put(DERU + 17.9, null);
  K.hand('L', DERU + 18.0, 0.5, mirror(TE.sageru));
  // 竹を見上げる・背の子が、葉を指さす
  const TAKE = w.tomaru - 7.5;
  K.look(TAKE, 0.6, [0.5, -0.5, 0.1]);
  K.look(TAKE + 2.4, 0.6, [0, 0.03, 0]);
  A.look(TAKE - 1, 0.7, [0.75, -0.4, 0]);
  A.hand('L', TAKE - 0.6, 0.6, { p: [0.32, 1.42, 0.3], f: [0.45, 0.65, 0.6], n: [-0.3, -0.6, 0.7], hold: 'yubi', pole: [0.8, -0.7, 0] });
  A.say(TAKE, TAKE + 1.4, { big: 0.8, rate: 2.6 });
  A.hand('L', TAKE + 2.0, 0.6, mirror(TSUKAMARU));
  A.look(TAKE + 2.2, 0.6, [-0.5, 0.05, 0.12]);
  S.look(TAKE + 0.4, 0.6, [0.35, -0.4, 0]);
  S.look(TAKE + 2.6, 0.6, [0, 0.05, 0]);
  // ================================================================ 足が止まる。手が、ひとりでに盃を運ぶ
  const Z = w.tomaru + 0.5;
  w.sakazuki = Z;
  S.look(Z - 0.2, 0.6, [0.1, 0.16, 0]);
  S.hand('L', Z, 0.6, 'sageru');
  K.hand('R', Z, 0.6, 'sageru');
  K.look(Z + 0.5, 0.5, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.45], max: 1.25 }));
  const SAKA = { p: [-0.02, 1.2, 0.31], f: [0.55, 0.25, 0.75], n: [0.5, 0.55, -0.65], hold: 'tsumami', pole: [-0.9, -0.5, 0] };
  S.hand('R', Z + 0.5, 1.0, SAKA, { ease: smooth });
  S.lids(Z + 1.1, 0.5, 0.75);
  S.hand('R', Z + 1.75, 0.8, { ...SAKA, p: [-0.018, 1.352, 0.165], f: [0.6, 0.45, 0.45] }, { ease: smooth });
  S.trunk(Z + 2.2, 0.7, { lean: -0.12, curl: -0.02 });
  S.look(Z + 2.1, 0.7, [0, -0.4, 0]); // くいと、あおる
  // 空の手に気づく
  S.trunk(Z + 3.7, 0.5, { lean: 0.09, curl: 0.06 });
  S.hand('R', Z + 3.6, 0.6, { p: [-0.05, 1.16, 0.33], f: [0.35, 0.3, 0.85], n: [0.15, 0.85, -0.5], hold: 'hira', pole: [-0.9, -0.6, 0] });
  S.look(Z + 3.6, 0.5, [-0.05, 0.42, 0]);
  S.lids(Z + 3.5, 0.2, 0);
  S.brow(Z + 3.8, 0.3, 1);
  for (let i = 0; i < 4; i++) S.look(Z + 4.7 + 0.3 * i, 0.28, [i % 2 ? 0.32 : -0.32, 0.25, 0]); // いやいや、と首を振る
  S.brow(Z + 5.6, 0.4, 0);
  S.look(Z + 6.0, 0.3, [0, 0.3, 0]);
  // 背の子が、頭をぺちぺち
  const pechi = (s) => { const q = Math.max(0, Math.sin((s - Z - 4.9) * TAU * 1.9)); return { p: [-0.12, 1.5 + 0.12 * q, 0.42 - 0.03 * q], f: [0.15, 0.35 + 0.5 * q, 1], n: [0, -1, 0.35], hold: 'hira', pole: [-0.9, -0.3, 0] }; };
  A.look(Z + 4.4, 0.5, [0, 0.12, 0]);
  A.hand('R', Z + 4.5, 0.4, pechi);
  A.laugh(Z + 4.9, Z + 7.4, 0.8);
  A.hand('R', Z + 7.2, 0.5, TSUKAMARU);
  A.look(Z + 7.6, 0.6, [-0.5, 0.05, 0.12]);
  S.trunk(Z + 6.3, 0.4, { lean: -0.03, curl: 0.02 });
  S.laugh(Z + 6.3, Z + 7.9, 0.75);
  K.laugh(Z + 6.7, Z + 8.0, 0.6);
  // 二つめを袂から出して、大きくかぶり付く
  t = Z + 7.9;
  S.look(t, 0.35, [0.35, 0.42, 0]);
  S.trunk(t, 0.4, { lean: 0.09, curl: 0.06 });
  S.hand('L', t, 0.5, { p: [0.14, 1.04, 0.32], f: [-0.75, 0.05, 0.6], n: [-0.3, 0.2, -0.9], hold: 'kobushi', pole: [1, -0.05, -0.1] });
  S.hand('R', t + 0.1, 0.55, { p: [0.085, 0.97, 0.29], f: [0.85, -0.15, 0.2], n: [0.1, 0.3, -0.95], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
  nigiri[1].put(t + 0.8, { on: 'R', who: S, off: [0.042, 0.008, 0.04] });
  S.hand('L', t + 0.95, 0.5, 'sageru');
  t = kajiru(S, t + 0.95, nigiri[1], 0.55, { big: 1.2, kamu: 2.0 });
  // ================================================================ また手を引いて、戻る
  const KAERI = t - 0.9;
  w.kaeri = KAERI;
  const G = issho(KAERI, MICHI.slice(TOMARU, SHAGAMU), null);
  S.hand('L', KAERI - 0.5, 0.6, teS);
  K.hand('R', KAERI - 0.5, 0.6, teK);
  K.look(KAERI + 0.2, 0.5, [0, 0.03, 0]);
  t = kajiru(S, KAERI + 2.6, nigiri[1], 1);
  nigiri[1].put(KAERI + 3.4, null);
  S.hand('R', t - 0.6, 0.5, { p: [-0.13, 0.93, -0.235], f: [0.8, -0.15, 0.1], n: [0, 0.6, 0.8], hold: 'hira', pole: [-1, 0.1, -0.5] }); // うしろへ回して、背の子の尻を支える
  // 菜園のふちで、上の子がしゃがんで、葉のかげをのぞく。瑳磨介も腰をかがめて、一緒に見る
  w.shagamu = G;
  const [HX, HZ] = MICHI[SHAGAMU - 1], WA = { to: [HX - 1.45, HZ - 0.1, -0.3] };
  S.hand('L', G - 0.1, 0.6, 'sageru');
  K.hand('R', G - 0.1, 0.6, 'sageru');
  K.turn(G + 0.15, -PI / 2 - 0.1, 0.9);
  K.pose(G + 1.0, 0.6, { hip: [0, 0.31, -0.17], pelvis: 0.42 });
  K.trunk(G + 1.0, 0.6, { lean: 0.42, curl: 0.16 });
  K.look(G + 0.7, 0.5, WA);
  K.hand('L', G + 1.1, 0.55, { p: [0.17, 0.42, 0.24], f: [-0.4, -0.3, 0.9], n: [-0.1, -0.95, -0.2], hold: 'hira', free: true, pole: [1, 0.1, -0.2] });
  K.hand('R', G + 1.1, 0.55, mirror({ p: [0.17, 0.42, 0.24], f: [-0.4, -0.3, 0.9], n: [-0.1, -0.95, -0.2], hold: 'hira', free: true, pole: [1, 0.1, -0.2] }));
  K.hand('R', G + 2.3, 0.45, { p: [-0.1, 0.47, 0.5], f: [0.1, -0.42, 0.9], n: [0.3, -0.85, -0.4], hold: 'yubi', free: true, pole: [-0.9, -0.2, -0.1] });
  K.say(G + 2.5, G + 4.0, { big: 0.7, rate: 3.2 });
  K.look(G + 4.0, 0.4, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 1.1], max: 1.3 }));
  K.look(G + 5.2, 0.4, WA);
  S.turn(G + 0.4, -PI + 0.62, 0.9);
  S.look(G + 0.9, 0.6, WA);
  S.trunk(G + 1.6, 0.7, { lean: 0.44, curl: 0.12 });
  S.hand('RL', G + 1.7, 0.7, { p: [-0.13, 0.6, 0.17], f: [0.2, -0.75, 0.6], n: [0.1, -0.6, -0.8], hold: 'hira', free: true, pole: [-1, 0.1, -0.3] });
  S.look(G + 4.3, 0.3, { to: [HX - 0.5, HZ, 0.2] });
  S.say(G + 4.5, G + 5.6, { big: 0.5 });
  S.look(G + 5.7, 0.4, WA);
  A.look(G + 1.4, 0.7, [-0.55, 0.42, 0]);
  A.lids(G - 0.5, 0.5, 0);
  // 立って、また手をつなぐ
  const T2 = G + 7.0;
  K.trunk(T2, 0.4, { lean: 0.3, curl: 0.08 });
  K.pose(T2 + 0.1, 0.6, 'sugu');
  K.trunk(T2 + 0.4, 0.4, { lean: 0.05, curl: 0.03 });
  K.hand('RL', T2 + 0.1, 0.5, 'sageru');
  S.trunk(T2, 0.6, { lean: 0.07, curl: 0.05 });
  S.hand('RL', T2 + 0.1, 0.6, 'sageru');
  S.look(T2 + 0.3, 0.5, [0, 0.03, 0]);
  K.look(T2 + 0.4, 0.5, [0, 0.03, 0]);
  S.turn(T2 + 0.6, PI, 0.75);
  K.turn(T2 + 0.75, PI, 0.75);
  w.tsuku = issho(T2 + 1.5, MICHI.slice(SHAGAMU), null);
  S.hand('L', T2 + 1.0, 0.6, teS);
  K.hand('R', T2 + 1.0, 0.6, teK);
  // 背の子は、うとうとする
  A.lids(T2 + 5, 1.2, 1);
  A.look(T2 + 5, 1.6, [-0.75, 0.3, 0.3]);
  A.lids(w.tsuku + 0.6, 0.6, 0);
  A.look(w.tsuku + 0.6, 0.9, [-0.5, 0.05, 0.12]);
  // 縁の前へ戻って、母へ向く
  t = w.tsuku;
  S.hand('L', t - 0.4, 0.6, 'sageru');
  K.hand('R', t - 0.4, 0.6, 'sageru');
  S.hand('R', t - 0.2, 0.6, 'sageru');
  t = S.turn(aruku(S, t + 1.1, [[TATSU.x, TATSU.z]], { v: 0.7, step: 0.3 }), TATSU.a); // 子を先にやって、あとから
  const k1 = K.turn(aruku(K, w.tsuku, [[KO.x, KO.z]], { v: 0.7, step: 0.25 }), KO.a);
  S.look(t - 0.5, 0.5, { to: [HAHA.x, HAHA.z, 0.75] });
  S.trunk(t, 0.45, { lean: 0.09, curl: 0.05 });
  K.look(k1 - 0.4, 0.5, { to: [HAHA.x, HAHA.z, 0.7] });
  K.trunk(k1, 0.4, { lean: 0.03, curl: 0.03 });
  const L = Math.max(t, k1) + 1.0;
  // ================================================================ 縁の母: 見送って、手を合わせ、次の三つを握る
  const mite = (s) => { const q = S.whereAt(s); return { to: [q.x, q.z, 1.0], max: 1.1 }; };
  M.look(DERU - 0.4, 0.5, mite);
  M.hand('RL', DERU + 5, 0.8, { p: [-0.012, 1.04, 0.24], f: [0.05, 1, 0.25], n: [1, 0, 0], hold: 'hira', free: false, pole: [-0.8, -0.8, 0] });
  M.trunk(DERU + 5.2, 0.8, { lean: 0.24, curl: 0.2 });
  M.look(DERU + 5.4, 0.7, [0, 0.35, 0]);
  M.lids(DERU + 5.6, 0.4, 1);
  M.lids(DERU + 8.2, 0.4, 0);
  M.trunk(DERU + 8.2, 0.7, { lean: 0.09, curl: 0.12 });
  M.hand('RL', DERU + 8.3, 0.7, HIZA);
  M.look(DERU + 8.3, 0.6, mite);
  /** 1 つ握る（11 秒）: 飯櫃から取って、両の手で、くるり、くるりと握り、盆へ。 */
  const nigiru = (t0, m, at) => {
    const te = (k) => (s) => {
      const u = s - t0 - 1.6, q = u * TAU * 0.85, on = clamp((s - t0 - 1.5) / 0.3), a = 0.5 * Math.sin(q) * on, press = 0.012 * (1 + Math.cos(2 * q)) * on;
      return { free: true, p: [k * (0.012 + 0.018 * Math.cos(q) * on), 0.56 + k * (0.042 - press) * Math.cos(a), 0.3 + k * 0.03 * Math.sin(a)], f: k > 0 ? [-0.75, -0.1, 0.6 + 0.3 * a] : [0.75, 0.15, 0.6 - 0.3 * a], n: [0.1 * k, -k, -0.25 * k + 0.3 * a], hold: 'hira', pole: [k, -0.45, -0.1] };
    };
    M.look(t0, 0.4, { to: [HITSU[0], HITSU[2], 0.1] });
    M.trunk(t0, 0.5, { lean: 0.5, curl: 0.18, roll: -0.16, twist: -0.1 });
    M.hand('R', t0, 0.55, IRO([HITSU[0] + 0.05, HITSU[1] + 0.26, HITSU[2] + 0.02], [-0.35, -0.9, 0.1], [0.8, -0.3, 0.2], 'tsumami', [-0.9, 0.1, -0.3]));
    M.hand('R', t0 + 0.6, 0.2, IRO([HITSU[0] + 0.03, HITSU[1] + 0.2, HITSU[2] + 0.02], [-0.35, -0.9, 0.1], [0.8, -0.3, 0.2], 'tsumami', [-0.9, 0.1, -0.3]));
    m.open(t0 + 0.7, 0, 0.01);
    m.put(t0 + 0.85, { on: 'R', who: M, off: [0.04, 0.0, 0.055] });
    M.hand('R', t0 + 0.9, 0.6, te(-1));
    M.hand('L', t0 + 0.8, 0.6, te(1));
    const naka = (s) => { const q = M.core(s), p = mix(q.R.p, q.L.p, 0.5), r = Math.floor((s - t0) * 1.7) * 1.05; return { p: Yaku.stage(q.where, p), y: UP, z: [Math.sin(r), 0, Math.cos(r)] }; };
    m.put(t0 + 1.35, { on: naka }, 0.2);
    M.trunk(t0 + 0.9, 0.5, { lean: 0.14, curl: 0.18 });
    M.look(t0 + 1.0, 0.4, [0, 0.45, 0]);
    M.look(t0 + 4.4, 0.6, mite); // 握りながら、竹やぶを見やる
    M.look(t0 + 6.4, 0.6, [0, 0.45, 0]);
    // 盆へ
    M.look(t0 + 8.3, 0.4, { to: [at[0], at[2], 0] });
    M.trunk(t0 + 8.4, 0.5, { lean: 0.62, curl: 0.18, twist: 0.56 });
    M.hand('R', t0 + 8.4, 0.6, IRO([at[0] - 0.035, at[1] + 0.035, at[2] - 0.03], [0.5, -0.5, 0.7], [0.75, -0.3, -0.5], 'tsumami', [-0.8, -0.2, -0.4]));
    m.put(t0 + 8.45, { on: 'yuka', p: at, y: UP, z: [0.3, 0, 1] }, 0.55);
    M.hand('L', t0 + 8.2, 0.55, mirror(HIZA));
    M.hand('R', t0 + 9.2, 0.6, HIZA);
    M.trunk(t0 + 9.2, 0.6, { lean: 0.09, curl: 0.12 });
    M.look(t0 + 9.3, 0.5, mite);
    return t0 + 10;
  };
  let g = nigiru(Math.max(E1 + 13, DERU + 19), nigiri[0], OKI[0]);
  g = nigiru(g + 1.2, nigiri[2], OKI[2]);
  g = nigiru(Math.max(g + 1.2, KAERI + 4.4), nigiri[1], OKI[1]);
  M.look(Math.max(g + 0.5, w.tsuku + 0.5), 0.6, { to: [TATSU.x, TATSU.z, 1.0] });
  w.nigiri = g;
  const things = [
    { kind: 'obon', opt: {}, frame: () => ({ p: BON, y: UP, z: [0, 0, 1] }), value: () => undefined },
    { kind: 'ohitsu', opt: {}, frame: () => ({ p: HITSU, y: UP, z: [0, 0, 1] }), value: () => undefined },
    ...nigiri,
    { kind: 'obuhimo', opt: {}, frame: (s) => himoOf(S.core(s)), value: () => undefined },
  ];
  nigiri.forEach((q) => (q.shape = (s) => ({ kui: q.value(s) })));
  return { who: { samanosuke: S, byakuren: M, ueno: K, senaka: A }, things, len: Math.max(L, g + 1.2), marks: w };
}
/** 歩く間の上体（aruku と同じ、腰の沈み）。 */
const ARUKI = (y, t) => {
  const w = y.whereAt(t);
  let high = 0.794;
  for (const s of ['R', 'L']) {
    const f = y.footAt(s, t), d = Math.hypot(f.x - w.x, f.z - w.z) / y.h;
    high = Math.min(high, (f.y + f.up - w.base) / y.h + ANKLE + 0.02 + Math.sqrt(Math.max(0.09, 0.534 - d * d)));
  }
  return { lean: 0.07, curl: 0.05, roll: 0, twist: 0, low: 0.794 - high };
};
/** 背負われた子: 足で、背の人の腰をはさむ。 */
const ONBU = { hip: [0, 0.3, 0], pelvis: 0.1, feet: { R: { a: [-0.3, 0.02, 0.42], yaw: -0.4, pitch: -0.5, knee: [-1, 0.6, 0.6] }, L: { a: [0.3, 0.02, 0.42], yaw: 0.4, pitch: -0.5, knee: [1, 0.6, 0.6] } } },
  TSUKAMARU = { p: [-0.17, 1.27, 0.3], f: [0.15, 0.1, 1], n: [0.1, -0.95, 0.2], hold: 'hira', pole: [-0.8, -0.7, 0] };
/** 背の子の、舞台での所（背負う人の姿 q から）。 */
export function senakaOf(q, h) {
  const p = Yaku.stage(q.where, q.chest.point([0, 1.0, -0.235])), hip = 0.3 * h;
  return { x: p[0], z: p[2], a: q.where.a + 0.5 * (q.twist ?? 0), hop: p[1] - hip, h };
}
// ================================================================ 夕立の間: 縁に並んで腰掛け、雨を見る
/** 雨宿りに腰掛ける所（x）: 瑳磨介・上の子。縁の柱（x ±0.91・2.73）の間。 */
const SUWARU = [1.55, 2.12];
/** long 秒の、雨宿りの帳面。始めも終わりも、台本の始めの姿。 */
function amayadori(C, long) {
  const at = (y, more) => new Yaku({ x: y.rest.x, z: y.rest.z, a: y.rest.a, h: y.h, yuka: y.yuka, shisei: 'sugu', haku: true, karada: { lean: 0.09, curl: 0.05 }, R: TE.sageru, L: mirror(TE.sageru), ...more }),
    S = at(C.who.samanosuke, { kao: { to: [HAHA.x, HAHA.z, 0.75] } }),
    K = at(C.who.ueno, { karada: { lean: 0.03, curl: 0.03 }, kao: { to: [HAHA.x, HAHA.z, 0.7] } }),
    M = new Yaku({ ...HAHA, shisei: 'seiza', h: LOOK.byakuren.h, yuka: () => EN, karada: { lean: 0.09, curl: 0.12 }, R: HIZA, L: mirror(HIZA), kao: { to: [TATSU.x, TATSU.z, 1.0] } }),
    A = new Yaku({ x: 0, z: 0, a: 0, shisei: ONBU, h: LOOK.senaka.h, karada: { lean: 0.12, curl: 0.12 }, R: TSUKAMARU, L: mirror(TSUKAMARU), kao: [-0.5, 0.05, 0.12] }),
    OKU = { p: [-0.14, 0.61, 0.34], f: [0.2, -0.3, 0.95], n: [0.1, -0.95, -0.25], hold: 'hira', free: true, pole: [-0.9, -0.1, -0.4] },
    /** 縁に腰掛ける: 前に立って向き直り、腰を下ろす。hip は、座る腰の高さ（体の局所）。 */
    suwaru = (y, t0, x, hip) => {
      const t = y.turn(aruku(y, y.turn(t0, PI / 2 + (x > 1.8 ? 0.1 : 0)), [[x, 3.56]], { v: 0.8, step: y.h > 0.9 ? 0.32 : 0.24 }), 0);
      y.shift(t, 0.6, [x, 3.09], { feet: false });
      y.pose(t, 0.6, { hip: [0, hip, 0], pelvis: 0.02 });
      y.trunk(t, 0.3, { lean: 0.32, curl: 0.05 });
      y.trunk(t + 0.35, 0.4, { lean: 0.08, curl: 0.08 });
      y.hand('RL', t + 0.2, 0.5, OKU);
      y.look(t, 0.5, [0, 0.03, 0]);
      return t + 0.8;
    },
    tatsu = (y, t, o) => {
      y.trunk(t, 0.35, { lean: 0.42, curl: 0.05 });
      y.shift(t + 0.15, 0.55, [y.x, 3.56], { feet: false });
      y.pose(t + 0.15, 0.6, 'sugu');
      y.trunk(t + 0.45, 0.45, { lean: 0.05, curl: 0.05 });
      y.hand('RL', t + 0.1, 0.5, 'sageru');
      const t1 = y.turn(aruku(y, y.turn(t + 0.8, toward([y.x, 3.56], [o.x, o.z])), [[o.x, o.z]], { v: 0.8, step: y.h > 0.9 ? 0.32 : 0.24 }), o.a);
      y.trunk(t1, 0.4, { lean: y === S ? 0.09 : 0.03, curl: y === S ? 0.05 : 0.03 });
      y.look(t1 - 0.4, 0.5, { to: [HAHA.x, HAHA.z, y === S ? 0.75 : 0.7] });
      return t1 + 0.4;
    };
  const k0 = suwaru(K, 0.2, SUWARU[1], 0.55), s0 = suwaru(S, 0.9, SUWARU[0], 0.448), end = long - 6.2;
  // 背の子をゆすりながら、空を見る。上の子は、足をぶらぶらさせ、手を出して雨を受ける
  S.trunk(s0, 0.6, (t) => ({ lean: 0.1, curl: 0.09, roll: 0.05 * Math.sin((t - s0) * 2.1), twist: 0.04 * Math.sin((t - s0) * 2.1 + 0.6) }));
  for (let t = s0 + 0.6, k = 0; t < end - 9; t += 11.5, k++) {
    S.look(t, 0.6, [0.15, -0.4, 0]);
    S.look(t + 3.0, 0.6, (q) => ({ to: [K.whereAt(q).x, K.whereAt(q).z, 0.75], max: 1.2 }));
    S.say(t + 3.4, t + 5.2, { big: 0.5 });
    S.look(t + 6.0, 0.6, k % 2 ? { to: [HAHA.x, HAHA.z, 0.75], max: 1.3 } : [-0.1, -0.25, 0]);
    M.look(t + 1.0, 0.6, [0.1, -0.35, 0]);
    M.look(t + 6.0, 0.6, { to: [SUWARU[0], 3.09, 0.8], max: 1.2 });
    if (k % 2) M.say(t + 6.6, t + 8.6, { big: 0.4 });
    M.look(t + 9.6, 0.6, [0, 0.12, 0]);
    K.look(t + 0.4, 0.4, [0, -0.45, 0]);
    K.trunk(t + 1.0, 0.5, { lean: 0.36, curl: 0.05 });
    K.hand('R', t + 1.0, 0.6, { p: [-0.12, 1.1, 0.52], f: [0.05, 0.05, 1], n: [0, 1, 0], hold: 'hira', pole: [-0.8, -0.7, 0] });
    K.look(t + 1.6, 0.5, [-0.1, 0.2, 0]);
    K.laugh(t + 2.4, t + 3.8, 0.7);
    K.trunk(t + 4.4, 0.5, { lean: 0.08, curl: 0.08 });
    K.hand('R', t + 4.4, 0.5, OKU);
    K.look(t + 4.4, 0.5, { to: [SUWARU[0], 3.09, 0.9], max: 1.25 });
    K.look(t + 7.4, 0.5, [0, 0.0, 0]);
    A.look(t + 2, 0.8, [0.4, -0.3, 0]);
    A.look(t + 7, 0.8, [-0.5, 0.05, 0.12]);
  }
  const m1 = Math.max(tatsu(K, end - 0.1, KO), tatsu(S, end + 0.5, TATSU));
  S.look(end - 0.5, 0.5, [0, -0.4, 0]);
  S.keys.kao.sort((a, b) => a.t0 - b.t0);
  M.look(end + 1, 0.6, { to: [TATSU.x, TATSU.z, 1.0] });
  K.brow(-1, 0.1, 0.4);
  A.brow(-1, 0.1, 0.4);
  return { who: { samanosuke: S, byakuren: M, ueno: K, senaka: A }, end: m1 };
}
/**
 * 夕立の巡り。上がった（AGARU）あとに、台本を始めから続ける。次の雲が湧く頃には、ちょうど縁へ戻っている。
 * 夕立のある日の、1 回めの巡りだけは、歩いている途中で雲が湧く。足を速めて、降り出す前（TSUKU）に戻る。遠くにいて間に合わないときは、早足（HAYAASHI 倍）のまま、少し濡れて戻る。
 * 握り飯を受けている途中なら、そのまま縁に残る。
 */
const AGARU = 117,
  WAKU = 6,
  TSUKU = STORM.rain[0] - 1.5,
  HAYAASHI = 1.8;
let yado = null;
/** 時刻 t の割り振り: { u: 台本の時刻 } か { yado: 雨宿りの帳面, s: その中の時刻, from: 残るときの、台本の時刻 }。 */
export function toki(t, C = cast()) {
  const now = mood.storm, L = C.len;
  if (!now?.marks) return { u: mod(t, L) };
  const s = t - now.T0, P = now.marks.round ? mod(STORM.cycle - AGARU, L) : mod(now.T0, L), c0 = L - P,
    stay = P < C.marks.deru - 0.7, k = clamp((c0 - WAKU) / (TSUKU - WAKU), 1, HAYAASHI), c = stay ? 0 : c0 <= WAKU ? c0 : WAKU + (c0 - WAKU) / k;
  if (s >= AGARU) return { u: s - AGARU };
  if (s < c) return { u: s > WAKU ? P + WAKU + (s - WAKU) * k : P + s };
  const key = c.toFixed(3);
  if (yado?.key !== key || yado.C !== C) yado = { key, C, ...amayadori(C, AGARU - c) };
  return { yado, s: s - c, from: stay && s < 1 ? P : null };
}

/** 庭の地面の高低を、町の地面から読み直す（ground(x, z) は、家を据えた所からの高さ。まだ無ければ null）。2 m ごとに読んで、間をつなぐ。 */
const HIROSA = { x: [-4, 6], z: [2, 22], step: 2 };
let hyo = null,
  tabi = 0;
export function chikei(ground) {
  if (hyo && tabi++ % 90) return;
  const { x: [x0, x1], z: [z0, z1], step } = HIROSA, W = (x1 - x0) / step + 1, H = (z1 - z0) / step + 1, next = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) next.push(ground(x0 + i * step, z0 + j * step) ?? hyo?.[j * W + i] ?? null);
  if (next.some((v) => v == null) || (hyo && next.every((v, i) => Math.abs(v - hyo[i]) < 0.006))) return;
  hyo = next;
  jimen.at = (x, z) => {
    const u = clamp((x - x0) / step, 0, W - 1.001), v = clamp((z - z0) / step, 0, H - 1.001), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, at = (a, b) => hyo[(j + b) * W + i + a];
    return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q;
  };
  made = null;
}

let made = null;
export const cast = () => (made ||= make());
export const ORDER = ['byakuren', 'samanosuke', 'ueno', 'senaka'];
/** 時刻 t の、人 who の所（座敷の座標）。 */
export function whereOf(who, t) {
  const C = cast(), q = toki(t, C), W = q.yado ? q.yado.who : C.who, u = q.yado ? q.s : q.u;
  return who === 'senaka' ? senakaOf(W.samanosuke.core(u), LOOK.senaka.h) : W[who].whereAt(u);
}
/** 時刻 t の舞台: いる人の姿と、道具の置き方（people_yukari_props.js が置く）。 */
export function stageAt(t) {
  const C = cast(), q = toki(t, C), W = q.yado ? q.yado.who : C.who, u = q.yado ? q.s : q.u,
    men = Object.fromEntries(Object.entries(W).map(([k, y]) => [k, q.from == null ? y.at(u) : mazeru(C.who[k].at(q.from), y.at(u), smooth(q.s))]));
  men.senaka = { ...men.senaka, where: senakaOf(men.samanosuke, LOOK.senaka.h), lean: men.senaka.lean + 0.8 * men.samanosuke.lean, roll: 0.6 * men.samanosuke.roll };
  // 雨宿りの間、盆の握り飯と飯櫃は、始めのまま。紐は、背負う人に付く
  return { men, things: C.things.map((m) => ({ kind: m.kind, opt: m.opt, f: m.kind === 'obuhimo' ? himoOf(men.samanosuke) : m.frame(q.yado ? 0 : u), value: m.shape ? m.shape(q.yado ? 0 : u) : m.value(u) })) };
}
const himoOf = (q) => ({ p: Yaku.stage(q.where, q.chest.point([0, 1.06, 0])), y: Yaku.dirStage(q.where, q.chest.dir(UP)), z: Yaku.dirStage(q.where, q.chest.dir([0, 0, 1])) });
