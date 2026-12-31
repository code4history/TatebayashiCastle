// 藩主が江戸にいる間（秋・冬・雪の昼）の、二の丸の座敷のまわり: 障子を閉めた縁を拭く小者 2 人・留守の番の侍・庭を掃く者（雪の日は出ない）。three.js に頼らない。
//
// もとにした記録: 藩主は「毎年八月参府・毎年二月御暇」（弘化 5 年の武鑑）。留守の間に、だれが・何をしていたかは演出で、書いた物は無い。
//
// 筋: 小者は、縁の端から端まで雑巾を押して駈け、桶ですすいで絞る。留守の番は、障子の桟を指でなぞって、ほこりを見せる。小者は頭をかいて、もう一度拭く。
// 番は、日の当たる縁の角に座り、庭をながめるうちに舟をこぐ。桶の音で、はっと背すじを伸ばす。
import { IRO, Mochi, Nin, kaoOf, nigiru, smooth, te, toward } from './people_shiro_goten_kata.js';
import { FL, ma, yukaOf } from './people_shiro_goten_ma.js';
import { houkiOf, houkiTe, sageru } from './people_shiro_goten_niwa.js';

export const O = [32.5, 12];
const P = ma(O),
  PI = Math.PI;
export const LOOK = {
  ban: { seed: 0, gray: 0.55, cloth: 0x4a4438, haori: 0x2b2f33, lower: 0x5a5a52, stripe: 0x46463f, sho: true, ogi: true, tabi: 0x3a4a5e, mon: true, wide: 1.03 },
  fuku1: { seed: 3, cloth: 0x26344c, hem: 0.4, suneiro: 0x2b3240, momo: 0x2b3240, sleeve: 0.08, sodeguchi: 0.13, obi: 0x5a4a38, h: 0.96 },
  fuku2: { seed: 5, cloth: 0x3a4240, hem: 0.4, suneiro: 0x2b3240, momo: 0x2b3240, sleeve: 0.08, sodeguchi: 0.13, obi: 0x4a3a30, h: 0.94, wide: 0.96 },
  haku: { seed: 2, hair: 'bald', kaburi: 'hokkamuri', cloth: 0x34443a, hem: 0.4, suneiro: 0x2d3440, momo: 0x2d3440, sleeve: 0.1, sodeguchi: 0.1, obi: 0x3a3a34, h: 0.98 },
};
export const ORDER = ['ban', 'fuku1', 'fuku2', 'haku'];
/** 縁のまん中の線: 南の縁（前へ 3.18）と東の縁（左へ 5.91）。 */
const EN_S = P(32.5, 10.25)[1],
  EN_E = P(35.75, 12)[0];
/** 雑巾がけの姿: 尻を上げて、両手で雑巾を押す。 */
const OSU = { hip: [0, 0.47, -0.1], pelvis: 0.95 },
  OSU_T = { lean: 1.42, curl: 0.12 },
  OSU_R = { p: [-0.085, 0.05, 0.56], f: [0.15, -0.12, 1], n: [0, -1, -0.1], hold: 'hira', free: true, pole: [-0.95, 0.3, -0.2] };

function make() {
  const yuka = yukaOf(O),
    // ================================================================ 縁を拭く
    fuku = (name, from, a0) => {
      const y = new Nin({ x: from[0], z: from[1], a: a0, shisei: 'seiza', h: LOOK[name].h, yuka, karada: { lean: 0.42, curl: 0.1 }, kao: [0, 0.6, 0] }), zokin = new Mochi('zokin', null, {}, y);
      const ryote = (t) => { const q = y.core(t), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p); return { p: [(a[0] + b[0]) / 2, Math.max(q.where.hop + 0.004, (a[1] + b[1]) / 2 - 0.036), (a[2] + b[2]) / 2], y: [0, 1, 0], z: Nin.dirStage(q.where, [0, 0, 1]) }; };
      return { y, zokin, ryote };
    },
    A = fuku('fuku1', [2.55, EN_S - 0.05], PI / 2),
    B = fuku('fuku2', [EN_E + 0.02, 0.6], 0),
    okeA = [A.y.x + 0.52, FL, A.y.z],
    okeB = [B.y.x, FL, B.y.z + 0.52],
    things = [A.zokin, B.zokin, new Mochi('oke', { on: 'yuka', p: okeA }, {}, A.y), new Mochi('oke', { on: 'yuka', p: okeB }, { seed: 1 }, B.y)];
  /** 桶ですすいで、絞る。t に桶へ手を入れる。返り値は、絞り終える時刻。 */
  const susugu = ({ y, zokin, ryote }, oke, t) => {
      const w = (s, k, high, wide) => IRO([oke[0] + k * wide * Math.cos(y.whereAt(s).a), oke[1] + high, oke[2] - k * wide * Math.sin(y.whereAt(s).a)], [Math.sin(y.whereAt(s).a) - k * 0.3 * Math.cos(y.whereAt(s).a), -0.6, Math.cos(y.whereAt(s).a) + k * 0.3 * Math.sin(y.whereAt(s).a)], [-k * Math.cos(y.whereAt(s).a), 0, k * Math.sin(y.whereAt(s).a)], 'kobushi');
      zokin.put(t, { on: ryote });
      (y.oto.susugu ||= []).push(t); // 音: 桶ですすいで、絞る
      y.trunk(t - 0.5, 0.6, { lean: 0.66, curl: 0.12 });
      y.look(t - 0.5, 0.5, [0, 0.8, 0]);
      for (const [s, k] of [['R', -1], ['L', 1]]) {
        y.hand(s, t - 0.4, 0.5, (q) => w(q, k, 0.2 + 0.05 * Math.sin((q - t) * 9 + (k > 0 ? 1.6 : 0)), 0.07));
        y.hand(s, t + 1.7, 0.45, (q) => w(q, k, 0.44 + 0.012 * Math.sin((q - t) * 5), 0.085)); // 上げて、ねじって絞る
      }
      y.trunk(t + 1.7, 0.5, { lean: 0.36, curl: 0.09 });
      y.look(t + 1.7, 0.5, [0, 0.62, 0]);
      return t + 3.4;
    },
    /** 雑巾を押して、点の並びを駈ける。 */
    osu = ({ y, zokin, ryote }, t, pts, v = 1.45) => {
      y.pose(t, 0.55, OSU);
      y.trunk(t, 0.55, OSU_T);
      y.look(t, 0.5, [0, 0.35, 0]);
      y.hand('RL', t, 0.5, OSU_R);
      zokin.put(t, { on: ryote });
      let s = t + 0.55;
      for (const p of pts) {
        const a = toward([y.x, y.z], p);
        if (Math.abs(Math.atan2(Math.sin(a - y.a), Math.cos(a - y.a))) > 0.6) s = y.turn(s, a, 0.8);
        s = y.walk(s, [p], { v, step: 0.36, toe: 0.5, lift: 0.02, ramp: 0.35, end: a });
      }
      for (let q = t + 0.75; q < s - 0.3; q += 0.56) (y.oto.fuku ||= []).push(q); // 音: 雑巾が、縁の板をすべる
      return s;
    },
    /** 桶の前へ戻って座る。 */
    suwaru = ({ y }, t, a) => {
      let s = y.turn(t, a, 0.7);
      y.pose(t, 0.7, 'seiza');
      y.trunk(t, 0.7, { lean: 0.3, curl: 0.1 });
      y.te('RL', t - 0.3, 0.6, 'hiza');
      s = Math.max(s, t + 0.75);
      return s;
    };
  // 南の縁の 1 人: 西へ、折り返して東へ
  const SA = [2.55, EN_S - 0.05], NISHI = -7.4;
  let t = susugu(A, okeA, 0.6);
  t = osu(A, t, [[1.4, EN_S + 0.14], [NISHI, EN_S + 0.14], [NISHI + 0.6, EN_S + 0.26], [SA[0] - 0.1, EN_S + 0.26]]); // 障子ぎわへよけた留守の番の前を、縁の外寄りで通る
  A.y.shift(t, 0.4, SA, { yaw: PI / 2 });
  t = suwaru(A, t + 0.4, PI / 2);
  const m = { susugu: [0.6] };
  // 額をぬぐって、ひと息
  A.y.te('L', t, 0.5, 'hiza');
  A.y.hand('R', t, 0.55, { p: [-0.06, 1.485, 0.15], f: [0.95, 0.15, 0.1], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  A.y.hand('R', t + 0.55, 0.5, { p: [-0.13, 1.47, 0.12], f: [0.9, 0.2, 0.3], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  A.y.trunk(t, 0.5, { lean: 0.02, curl: 0.03 });
  A.y.look(t, 0.5, [0, -0.1, 0]);
  A.zokin.put(t, { on: 'yuka', p: [SA[0] + 0.3, FL + 0.002, SA[1] - 0.24] }, 0.2);
  const YOBU = t + 1.6; // 番が、桟をなぞる
  // ================================================================ 留守の番
  const BA = [-4.3, EN_S + 0.08], S = new Nin({ x: BA[0], z: BA[1], a: 0.15, shisei: 'sugu', yuka, R: te('kumu'), L: { ...te('kumu', 'L'), p: [0.05, 0.945, 0.19] }, karada: { lean: 0.02, curl: 0.05 }, kao: [0.1, 0.05, 0] });
  // 庭をながめて立つ → 小者が駈けて来るのをよけて、半歩引く → 障子の桟へ
  S.look(4.6, 0.5, (s) => ({ to: kaoOf(A.y, s), max: 1.3 }));
  S.shift(6.4, 0.6, [BA[0], EN_S - 0.32], { toe: 0.1 });
  S.trunk(6.4, 0.5, { lean: -0.05, curl: 0.03 });
  S.trunk(8.6, 0.6, { lean: 0.02, curl: 0.05 });
  S.look(10.5, 0.5, (s) => ({ to: kaoOf(A.y, s), max: 1.3 }));
  S.look(13.5, 0.7, [0.1, 0.05, 0]);
  const SAN = [0.35, EN_S - 0.42], sT = Math.max(YOBU - 5.2, 14.5);
  let s = S.turn(sT, PI / 2, 0.8);
  S.te('RL', sT, 0.6, 'momo');
  s = S.yuku(s, [[SAN[0], EN_S - 0.12]], { how: 'suri', v: 0.85, end: PI - 0.25 });
  // 桟を、左から右へなぞって、指の腹を見る
  const nazoru = (q) => { const k = smooth((q - s - 0.6) / 1.1); return IRO([SAN[0] + 0.36 - 0.36 * k, FL + 1.19, EN_S - 0.5], [-0.1, 0.25, -1], [0, -0.9, -0.4], 'yubi', [0.5, -0.9, 0.2]); };
  S.hand('R', s, 0.6, nazoru);
  S.look(s, 0.5, (q) => ({ to: [SAN[0] + 0.36 - 0.36 * smooth((q - s - 0.6) / 1.1), EN_S - 0.56, FL + 1.2] }));
  S.hand('R', s + 1.85, 0.6, { p: [-0.05, 1.27, 0.27], f: [0.5, 0.75, 0.2], n: [0.2, 0.2, -1], hold: 'yubi', pole: [-0.9, -0.7, 0.1] });
  S.look(s + 1.85, 0.5, [0.05, 0.3, 0]);
  S.brow(s + 2.3, 0.3, 0.8);
  m.nazoru = s + 0.6;
  // 小者のほうへ向き、指を見せる
  const MISE = s + 3.1;
  S.turn(MISE, toward(SAN, SA) - 0.15, 0.8);
  S.look(MISE + 0.1, 0.5, (q) => ({ to: kaoOf(A.y, q) }));
  S.hand('R', MISE + 0.5, 0.5, { p: [-0.1, 1.18, 0.4], f: [0.15, 0.8, 0.5], n: [0.1, 0.5, -0.9], hold: 'yubi', pole: [-0.9, -0.7, 0.1] });
  S.say(MISE + 0.7, MISE + 2.2, { big: 0.5, rate: 4.4 });
  S.brow(MISE + 2.4, 0.5, 0);
  // 小者: 見て、手を突いて詫び、頭をかき、もう一度拭く
  A.y.look(YOBU, 0.5, (q) => ({ to: kaoOf(S, q), max: 1.3 }));
  A.y.te('R', YOBU, 0.6, 'hiza');
  A.y.turn(MISE + 0.2, toward(SA, SAN), 0.6);
  A.y.brow(MISE + 1.2, 0.2, 1);
  let r = A.y.rei(MISE + 2.3, 'gyo', { down: 0.6, hold: 0.5, up: 0.8 });
  A.y.brow(MISE + 2.6, 0.3, 0);
  A.y.hand('R', r - 0.1, 0.5, (q) => ({ p: [-0.1 + 0.014 * Math.sin(q * 20), 1.585, -0.075], f: [0.35, 0.6, -0.7], n: [0.5, -0.3, 0.8], hold: 'hira', pole: [-0.9, 0.3, 0.1] }));
  A.y.look(r - 0.1, 0.4, [-0.2, 0.3, 0.1]);
  A.y.te('R', r + 1.2, 0.5, 'hiza');
  // 番は、うなずいて、日なたへ
  S.look(MISE + 3.8, 0.35, [0.1, 0.3, 0]);
  S.look(MISE + 4.3, 0.4, [0.1, 0.08, 0]);
  S.te('RL', MISE + 3.6, 0.7, 'momo');
  const HINATA = [-6.9, EN_S + 0.06];
  s = S.turn(MISE + 5.0, -PI / 2, 0.95);
  s = S.yuku(s, [[HINATA[0], HINATA[1]]], { how: 'suri', v: 0.8, end: 0 });
  s = S.suwaru(s + 0.2, { long: 1.9 });
  m.suwaru = s;
  A.zokin.put(r + 1.7, { on: A.ryote }, 0.3);
  A.y.turn(r + 1.4, PI / 2, 0.6);
  t = susugu(A, okeA, r + 2.5);
  m.susugu.push(r + 2.5);
  const SAITO = t;
  t = osu(A, t, [[-1.9, EN_S - 0.2], [SA[0] - 0.1, EN_S + 0.18]], 1.6);
  A.y.shift(t, 0.4, SA, { yaw: PI / 2 });
  t = suwaru(A, t + 0.4, PI / 2);
  // 番は庭を見て、だんだん舟をこぐ。桶の音で、はっとする
  S.mae(s, 0.6, 0.05);
  S.miru(s + 1.2, 1.2, [-3, 14, 3]);
  S.lids(s + 4.0, 2.2, 0.75);
  S.look(s + 4.2, 1.8, [0.05, 0.22, 0]);
  const KOGU = s + 6.4;
  S.lids(KOGU, 0.8, 1);
  S.trunk(KOGU, 1.0, (q) => { const u = (q - KOGU) / 3.1, k = u - Math.floor(u), d = smooth(k / 0.82) * (1 - smooth((k - 0.86) / 0.14)); return { lean: 0.06 + 0.2 * d, curl: 0.06 + 0.16 * d, roll: 0.05 * Math.sin(u * 2.1) }; });
  S.look(KOGU, 1.0, (q) => { const u = (q - KOGU) / 3.1, k = u - Math.floor(u), d = smooth(k / 0.82) * (1 - smooth((k - 0.86) / 0.14)); return [0.06, 0.2 + 0.42 * d, 0.05 * Math.sin(u * 2.1)]; });
  const OTO = Math.max(t + 1.4, KOGU + 9.0); // 小者が、桶を鳴らす
  m.oto = OTO;
  (A.y.oto.oke ||= []).push(OTO); // 音: 桶を鳴らす
  A.y.hand('R', OTO - 0.6, 0.5, IRO([okeA[0] - 0.12, FL + 0.27, okeA[2] - 0.1], [0.6, -0.7, 0.1], [0.2, -0.9, 0], 'hira'));
  A.y.trunk(OTO - 0.6, 0.5, { lean: 0.42, curl: 0.1 });
  A.y.look(OTO + 0.1, 0.3, (q) => ({ to: kaoOf(S, q), max: 1.4 }));
  S.lids(OTO + 0.08, 0.1, 0);
  S.brow(OTO + 0.08, 0.12, 1);
  S.trunk(OTO + 0.1, 0.28, { lean: -0.04, curl: 0 });
  S.look(OTO + 0.1, 0.25, [0.3, -0.05, 0]);
  S.look(OTO + 1.2, 0.5, [-0.2, 0.02, 0]);
  S.brow(OTO + 1.3, 0.5, 0);
  S.te('R', OTO + 1.4, 0.6, { p: [-0.02, 1.33, 0.2], f: [0.75, 0.55, -0.1], n: [0.15, 0.1, -1], hold: 'kobushi', pole: [-0.9, -0.5, 0.1] }); // せき払い
  S.say(OTO + 2.0, OTO + 2.7, { big: 0.7, rate: 3 });
  S.trunk(OTO + 1.9, 0.4, { lean: 0.08, curl: 0.06 });
  S.te('R', OTO + 3.0, 0.6, 'hiza');
  S.trunk(OTO + 3.0, 0.7, { lean: 0.04, curl: 0.03 });
  A.y.hand('R', OTO + 0.9, 0.5, { p: [-0.04, 1.36, 0.17], f: [0.6, 0.65, 0.1], n: [0.3, 0.2, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] }); // 口もとをおさえて笑う
  A.y.laugh(OTO + 1.2, OTO + 2.4, 0.3);
  A.y.trunk(OTO + 1.0, 0.5, { lean: 0.22, curl: 0.12 });
  // 始めの所へ
  s = S.tatsu(OTO + 5.0, { long: 1.8 });
  s = S.turn(s, PI / 2, 0.8);
  s = S.yuku(s, [BA], { how: 'suri', v: 0.8, end: 0.15 });
  S.hand('R', s, 0.7, te('kumu'));
  S.hand('L', s, 0.7, { ...te('kumu', 'L'), p: [0.05, 0.945, 0.19] });
  S.trunk(s, 0.7, { lean: 0.02, curl: 0.05 });
  S.look(s, 0.7, [0.1, 0.05, 0]);
  const LEN = Math.max(s + 1.4, 88);
  A.y.te('RL', OTO + 2.7, 0.6, 'hiza');
  A.y.trunk(LEN - 0.8, 0.7, { lean: 0.42, curl: 0.1 });
  A.y.look(LEN - 0.8, 0.7, [0, 0.6, 0]);
  A.zokin.put(t, { on: A.ryote }, 0.2);
  // ================================================================ 東の縁の 1 人
  const SB = [EN_E + 0.02, 0.6], KITA = -10.2;
  let b = susugu(B, okeB, 5.0);
  m.susugu.push(5.0);
  b = osu(B, b, [[EN_E - 0.12, KITA], [EN_E + 0.16, SB[1] - 0.1]], 1.4);
  B.y.shift(b, 0.4, SB, { yaw: 0 });
  b = suwaru(B, b + 0.4, 0);
  B.y.te('RL', b, 0.5, 'hiza');
  B.zokin.put(b, { on: B.ryote });
  // 角ごしに、番に見とがめられた仲間をのぞき、首をすくめる
  B.y.look(MISE + 0.8, 0.5, [-1.1, 0.05, 0]);
  B.y.trunk(MISE + 0.8, 0.6, { lean: 0.3, curl: 0.06, twist: -0.35 });
  B.y.trunk(MISE + 3.4, 0.5, { lean: 0.34, curl: 0.16, low: 0.01 });
  B.y.look(MISE + 3.4, 0.5, [0, 0.6, 0]);
  b = susugu(B, okeB, MISE + 5.2);
  m.susugu.push(MISE + 5.2);
  b = osu(B, b, [[EN_E - 0.12, KITA], [EN_E + 0.16, SB[1] - 0.1]], 1.5);
  B.y.shift(b, 0.4, SB, { yaw: 0 });
  b = suwaru(B, b + 0.4, 0);
  B.y.te('RL', b, 0.5, 'hiza');
  B.zokin.put(b, { on: B.ryote });
  B.y.trunk(LEN - 0.8, 0.7, { lean: 0.42, curl: 0.1 });
  B.y.look(LEN - 0.8, 0.7, [0, 0.6, 0]);
  // ================================================================ 庭を掃く者
  const H0 = [-1.5, 7.6], H1 = [-10.4, 8.9], ha = toward(H0, H1), H = new Nin({ x: H0[0], z: H0[1], a: ha, shisei: 'sugu', h: LOOK.haku.h, yuka, haku: true, karada: { lean: 0.17, curl: 0.07 }, kao: [0.05, 0.5, 0] }), houki = new Mochi('takeboki', { on: houkiOf(H, 0) }, { seed: 1 }, H);
  H.keys.R[0].v = houkiTe(houkiOf(H, 0))[0];
  H.keys.L[0].v = houkiTe(houkiOf(H, 0))[1];
  let h = H.walk(0.2, [H1], { v: 0.126, step: 0.24, toe: 0.1, lift: 0.01 });
  H.trunk(0, 0.5, (q) => ({ lean: 0.17, curl: 0.08, twist: 0.1 * Math.sin((2 * PI * q) / 1.55 - 0.6) }));
  h = Math.min(h, LEN - 14);
  // 空を見て、ほうきを提げて戻る
  const sage = sageru(H);
  houki.put(h + 0.3, { on: sage }, 0.6);
  H.hand('R', h + 0.3, 0.6, (q) => { const f = sage(q); return nigiru('R', f.p, f.y, [Math.cos(H.whereAt(q).a), 0, -Math.sin(H.whereAt(q).a)]); });
  H.te('L', h + 0.3, 0.6, 'waki');
  H.trunk(h + 0.3, 0.7, { lean: -0.05, curl: 0.02 });
  H.miru(h + 0.4, 0.8, [-12, 9, 9]);
  H.mae(h + 3.0, 0.6, 0.1);
  h = H.turn(h + 3.0, toward(H1, H0), 0.9);
  h = H.yuku(h, [H0], { te: null, v: 0.95, step: 0.46 });
  h = H.turn(h, ha, 0.9);
  const g = houkiOf(H, LEN), [R, L] = houkiTe(g);
  houki.put(LEN - 0.62, { on: g }, 0.6);
  H.hand('R', LEN - 0.62, 0.6, R);
  H.hand('L', LEN - 0.62, 0.6, L);
  H.trunk(LEN - 0.62, 0.6, { lean: 0.17, curl: 0.07 });
  H.look(LEN - 0.62, 0.6, [0.05, 0.5, 0]);
  things.push(houki);
  return { who: { ban: S, fuku1: A.y, fuku2: B.y, haku: H }, things, len: LEN, marks: { ...m, saido: SAITO }, kakaru: { A: t, B: b, H: h } };
}
let made = null;
export const cast = () => (made ||= make());
