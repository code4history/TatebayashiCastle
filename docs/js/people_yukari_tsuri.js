// 狂言「釣狐」の、罠に掛かる所（夜の曲）。老狐 = 石川直幹・猟師 = 権之進。行灯 1 つ。庭に、本物の狐が 1 匹来て、稽古をじっと見る。
//
// 稽古するのは、終わりの所だけ。四つんばいの古狐が、餌に飛び付いて罠に掛かる。前足のように両手をそろえ、片足でぴょんぴょんと跳ね、転がって足を宙へ上げ、
// 猟師と縄を引き合って、外れたはずみに、四つんばいで逃げる。始めと終わりに、座って礼をする。
// 済んだところで、縁の先の狐と、直幹の目が合う。三秒ほど、どちらも動かない。狐は、悠々と歩いて去る。
//
// 体の使い方・跳ねる間・立ち位置は、監修の狂言師が示した公演の記録を見て合わせた（docs/research/yukari.md の 5 節）。
// 面と装束は無く、袴の股立ちを取って、足を見せる。舞台の座標は people_yukari_kata.js と同じ。
import { ANKLE, HIP, clamp, smooth } from './people_yukari_hone.js';
import { EASE, Yaku, aruku, gripAlong, toward } from './people_yukari_kata.js';
import { kataru } from './people_yukari_koe.js';
import { zarei } from './people_yukari_ma.js';
import { karada, yokeru } from './people_yukari_yokeru.js';

const PI = Math.PI;
/** 罠の所・餌の下がる向きと、餌・猟師のひそむ所・行灯・礼をする二人の座る所。 */
const SUTE = [-0.2, 0.98],
  MUKI = [-0.88, -0.47],
  ESA = [SUTE[0] + 0.19 * MUKI[0], 0.24, SUTE[1] + 0.19 * MUKI[1]];
export const WANA = { on: 'yuka', p: [SUTE[0], 0, SUTE[1]], y: [0, 1, 0], z: [MUKI[0], 0, MUKI[1]] },
  KAGE = { x: 0.62, z: -0.42, a: toward([0.62, -0.42], SUTE) },
  ANDON = [1.78, 1.42],
  YORU = { S: { x: -0.72, z: 0.06, a: 1.2 }, D: { x: 0.74, z: 0.06, a: -1.2 } };
/** 身を伏せて隠れる姿（左の手に、縄の端）。 */
const FUSE = {
  karada: { lean: 1.14, curl: 0.3, roll: 0, twist: 0 },
  kao: [0, 0.55, 0],
  R: { free: true, p: [-0.19, 0.05, 0.53], f: [0.2, -0.08, 1], n: [0, -1, 0], hold: 'hira', pole: [-1, 0.4, -0.2] },
  L: { free: true, p: [0.15, 0.06, 0.5], f: [-0.3, -0.08, 1], n: [0, -1, 0], hold: 'kobushi', pole: [1, 0.4, -0.2] },
};
/** はじけた罠の棒が、倒れる所。 */
const TAORE = [0.42, 0.03, 1.36];
/** 庭の狐の座る所（座敷の座標。縁の先の庭）と、着く時刻・立つ時刻。 */
export const NIWA = { at: [-0.42, 4.5], kuru: 3.6, saru: 113 };

/** 左右を返した手（左の手の形で書いた物）。 */
const flip = (q) => ({ ...q, p: [-q.p[0], q.p[1], q.p[2]], f: [-q.f[0], q.f[1], q.f[2]], n: [-q.n[0], q.n[1], q.n[2]], pole: [-q.pole[0], q.pole[1], q.pole[2]] });

/** 夜の台本。S = 直幹・D = 権之進、mono = { wana, nawa, andon }。serifu に、せりふの一覧をためる。返り値は { len: ひと巡りの長さ, marks }。 */
export function tsurigitsune({ S, D }, mono, serifu) {
  const marks = { lands: [], korobu: [] },
    iu = kataru(0, { naomoto: S, futari: [D], furugitsune: S, ryoshi: D }, serifu),
    /** 餌の揺れ: 触れた時刻から、だんだん収まる。 */
    yure = (t) => mono.wana.yure.reduce((v, k) => v + (t > k ? 0.62 * Math.exp(-1.7 * (t - k)) * Math.sin((t - k) * 8.5) : 0), 0),
    miau = (y, h = 0.9) => (t) => ({ to: [y.whereAt(t).x, y.whereAt(t).z, h], max: 1.1 });
  mono.wana.yure = [];
  mono.wana.shape = (t) => ({ swing: yure(t) });
  S.suso = MOMODACHI;
  // ================================================================ 始めの礼
  zarei(D, 0.7);
  zarei(S, 0.9, { fukai: 0.6 });
  const r6 = iu('礼6', 3.4, '座って礼をしてから、今日する所を言う');
  S.look(3.3, 0.4, miau(D));
  D.look(3.3, 0.5, miau(S));
  S.hand('L', 3.7, 0.6, { p: [0.15, 1.0, 0.4], f: [0.15, 0.05, 1], n: [-0.4, -0.85, 0.1], hold: 'hira', pole: [1, -0.4, 0] }); // 罠を、手のひらで示す
  S.look(4.6, 0.5, { to: [...SUTE, 0.3], max: 1.1 });
  S.look(r6.t1 - 1.2, 0.5, miau(D));
  S.hand('L', r6.t1 - 0.5, 0.6, 'hiza');
  const r2 = iu('礼2', r6.t1 + 0.25, '答えて、軽く頭を下げる');
  D.trunk(r2.t0, 0.45, { lean: 0.34, curl: 0.12 });
  D.look(r2.t0, 0.4, [0, 0.35, 0]);
  D.trunk(r2.t0 + 0.75, 0.5, 'suwaru');
  D.look(r2.t0 + 0.75, 0.45, [0, 0.03, 0]);
  S.look(r2.t1 - 0.2, 0.4, [0, 0.03, 0]);
  // ================================================================ 支度: 猟師は、縄の端を取って、ものかげへ。狐は、罠のそばで、四つんばいに
  const A = r2.t1 + 0.15, NERAU = [-0.82, 0.58],
    d0 = D.turn(D.walk(D.turn(D.rise(A), 2.9, 1.1), [[KAGE.x, KAGE.z]], { v: 0.6, step: 0.24 }), KAGE.a, 1.05);
  D.sit(d0 + 0.02, { hands: false, long: 1.05 });
  D.trunk(d0 + 1.0, 0.7, FUSE.karada);
  D.look(d0 + 1.0, 0.6, FUSE.kao);
  D.hand('R', d0 + 0.7, 0.9, FUSE.R);
  D.hand('L', d0 + 0.7, 0.9, FUSE.L);
  mono.nawa.at.push({ t: d0 + 1.65, kind: 'taguru', long: 0.3 });
  const s1 = S.walk(S.turn(S.rise(A + 0.1), -0.4, 0.8), [NERAU], { v: 0.5, step: 0.2, end: toward(NERAU, SUTE) }),
    Y = Math.max(s1 + 0.1, d0 + 0.9),
    hau = { v: 0.86, step: 0.21, toe: 0, lift: 0.025, wide: 0.12, back: 0.42, te: { mae: 0.35, wide: 0.13 }, round: 0.5, ramp: 0.3 },
    /** 四つの足の置き場所を決め直す（はう前・跳んだあと）。 */
    tsuki = (t, long) => {
      S.tsuki(t, long, 'R', 0.36, 0.13);
      S.tsuki(t, long, 'L', 0.36, 0.13);
    };
  // ================================================================ 四つんばいの狐が、餌に飛び付いて、罠に掛かる
  marks.Y = Y;
  S.pose(Y, 0.6, 'yotsu');
  S.trunk(Y, 0.6, { lean: 1.32, curl: 0.12 });
  tsuki(Y - 0.01, 0.01);
  S.hand('R', Y + 0.05, 0.55, S.hau('R'));
  S.hand('L', Y + 0.05, 0.55, S.hau('L'));
  S.look(Y + 0.1, 0.5, { to: [...SUTE, 0.24] });
  // 前足で、ちょいと触る
  const TATAKU = (k) => ({ stage: true, p: [ESA[0] + (S.x - ESA[0]) * (0.5 - 0.36 * k), 0.12 + 0.12 * k, ESA[2] + (S.z - ESA[2]) * (0.5 - 0.36 * k)], f: [Math.sin(S.a), -0.3, Math.cos(S.a)], n: [0, -1, 0], pole: [-0.6 * Math.cos(S.a), 0.2, 0.6 * Math.sin(S.a)] }),
    M2 = Y + 1.5; // 稽古の始まり
  S.trunk(M2, 0.7, (s) => ({ lean: 1.36, curl: 0.16 + 0.05 * Math.sin((s - M2) * 21), fore: 0.05 }), { ease: (x) => Math.min(1, x * 6) }); // くんくんと嗅ぐ
  // 四つんばいのまま、うしろへ跳びのく
  const m2 = M2 + 1.19;
  S.trunk(m2 - 0.39, 0.3, { lean: 1.3, curl: 0.12 });
  S.shift(m2 - 0.34, 0.34, [S.x - 0.26 * Math.sin(S.a), S.z - 0.26 * Math.cos(S.a)], { hop: 0.08, feet: true });
  tsuki(m2 - 0.34, 0.34);
  S.oto.hyoshi.push(m2);
  // 尻を振って、飛び付く
  const M3 = m2 + 0.4;
  S.trunk(M3, 0.75, (s) => ({ lean: 1.42, curl: 0.05, side: 0.045 * Math.sin((s - M3) * 15), low: 0.05, fore: -0.06 }), { ease: (x) => Math.min(1, x * 5) });
  const W = M3 + 1.05;
  marks.W = W;
  S.shift(W - 0.2, 0.26, [S.x + 0.3 * Math.sin(S.a), S.z + 0.3 * Math.cos(S.a)], { hop: 0.07, feet: true });
  S.tsuki(W - 0.2, 0.26, 'L', 0.35, 0.13);
  S.trunk(W - 0.15, 0.22, { lean: 1.3, curl: 0.35, fore: 0.12 }, { ease: EASE.hayai });
  S.look(W, 0.18, [0, 0.35, 0], { ease: EASE.hayai });
  S.hand('R', W - 0.2, 0.26, TATAKU(0.9), { ease: EASE.hayai });
  mono.wana.yure.push(W + 0.02);
  mono.nawa.at.push({ t: W + 0.1, kind: 'kakaru', long: 0.16 });
  mono.wana.put(W + 0.12, { on: 'yuka', p: TAORE, y: [0.83, 0.05, 0.5], z: [0, 1, 0], arc: 0.12 }, 0.4); // 罠の棒は、はじけて倒れる

  // ================================================================ 罠に掛かる: 転がる・片足で跳ねる・引き合う
  const HIKARE = [1.3, 0.12], // 猟師の踏ん張る所
    F0 = [-0.46, 0.7],
    A0 = toward(F0, HIKARE) - 0.3, // 体は、少し客のほうへ開く
    hiki = [{ t: -1, v: 0 }],
    /** 縄の引き: 正は猟師が引く・負は狐が引く。 */
    pull = (t) => {
      let i = hiki.length - 1;
      while (i > 0 && hiki[i].t > t) i--;
      const a = hiki[Math.max(0, i - 1)].v;
      return a + (hiki[i].v - a) * smooth((t - hiki[i].t) / 0.28);
    },
    hiku = (t, v) => hiki.push({ t, v }),
    /** 着地の沈み（0〜1）。 */
    fumi = (t) => {
      for (const k of marks.lands) if (t > k && t < k + PER - TOBU + 0.03) return Math.sin((PI * (t - k)) / (PER - TOBU + 0.03));
      return 0;
    },
    /** 前足のようにそろえて曲げた、両の手。引かれると、前へ伸びる。 */
    TSUME = (side) => (t) => {
      const k = side === 'R' ? -1 : 1, p = pull(t), mae = Math.max(0, p), ato = Math.max(0, -p),
        maru = marks.korobu.reduce((v, q) => Math.max(v, smooth((t - q + 0.3) / 0.25) * (1 - smooth((t - q - 0.55) / 0.3))), 0); // あお向けに転がる間は、腿の外へ出す
      return { p: [k * 0.062, 1.17 + 0.05 * mae - 0.025 * fumi(t) - k * 0.012 + 0.1 * maru, 0.32 + 0.16 * mae - 0.04 * ato + 0.12 * maru], f: [-k * 0.12, -0.75 + 0.62 * mae, 0.52 + 0.4 * mae], n: [-k * 0.15, -0.58, -0.78], pole: [k * 0.35, -0.95, -0.15] };
    },
    /** 片足立ち: up の足を、うしろへ折って上げる。 */
    KATA = (up) => (t) => {
      const s = up === 'L' ? 1 : -1, w = fumi(t);
      return { hip: [-s * 0.052, HIP - 0.07, -0.03], pelvis: 0.24, feet: { [up]: { a: [s * 0.1, 0.4 + 0.07 * w, -0.34 - 0.05 * w], yaw: s * 0.1, pitch: -1.2, knee: [s * 0.28, -0.2, 1] } } };
    },
    KAGAMU = (t) => ({ lean: 0.24 + 0.2 * pull(t) + 0.06 * fumi(t), curl: 0.26, roll: 0.04 * Math.sin(t * 2.1), twist: 0.08 * Math.sin(t * 2.9), low: 0.042 * fumi(t) }),
    MIRU = { to: [HIKARE[0], HIKARE[1], 1.25], max: 1.3 };
  /** ころがる: しゃがむ → 尻をつく → 背を丸めて、あお向けに、足を宙へ → くるりと起きて座る → しゃがむ。返り値は、しゃがみ終わる時刻。 */
  const korogaru = (t0, { ato = 0.34, hold = 0.6, hajime = true } = {}) => {
    const d = [Math.sin(S.a), Math.cos(S.a)], o = [S.x, S.z], at = (k) => [o[0] - k * d[0], o[1] - k * d[1]], ug = { feet: true };
    let t = t0;
    if (hajime) {
      S.pose(t, 0.24, SHAGAMU);
      S.trunk(t, 0.24, { lean: 0.45, curl: 0.42 });
      t += 0.24;
    }
    hiku(t, -1);
    S.shift(t, 0.3, at(0.14), ug);
    S.pose(t, 0.3, SHIRI);
    S.trunk(t, 0.3, { lean: -0.12, curl: 0.55 });
    S.oto.hyoshi.push(t + 0.27);
    t += 0.3;
    marks.korobu.push(t + 0.32);
    S.shift(t, 0.32, at(ato), ug);
    S.pose(t, 0.32, (s) => {
      const u = s - t0, q = (v) => ({ a: [v * 0.13, 0.7 + 0.05 * Math.sin(u * 11 + v), -0.06 + 0.05 * Math.sin(u * 11 + v + 1)], yaw: v * 0.15, pitch: 1.55, knee: [v * 0.45, 0.1, -1] });
      return { hip: [0, 0.18, 0.0], pelvis: -1.9, feet: { R: q(-1), L: q(1) } }; // 足で、宙を蹴る
    });
    S.trunk(t, 0.32, { lean: -1.72, curl: 0.72 });
    S.look(t, 0.3, [0, -1.15, 0]);
    S.oto.hyoshi.push(t + 0.3);
    t += 0.32 + hold;
    hiku(t, 0.4);
    S.shift(t, 0.34, at(0.14), ug);
    S.pose(t, 0.34, SHIRI);
    S.trunk(t, 0.34, { lean: -0.05, curl: 0.5 });
    S.look(t, 0.3, MIRU);
    t += 0.34;
    S.shift(t, 0.26, o, ug);
    S.pose(t, 0.26, SHAGAMU);
    S.trunk(t, 0.26, { lean: 0.5, curl: 0.4 });
    return t + 0.26;
  };
  /** 片足で、ぴょんぴょんと跳ねる。steps は 1 跳ねごとの、猟師のほうへの移り（m）。返り値は、終わる時刻。 */
  const haneru = (t0, up, steps, { yaw = S.a, hop = 0.066 } = {}) => {
    const a0 = S.a;
    // つづけて跳んでいるときは、その前の、宙にいる間に、足を替える。しゃがんだ姿からは、伸び上がる
    if (t0 - (marks.lands.at(-1) ?? 0) < 0.2) S.pose(t0 - PER + 0.02, TOBU - 0.04, KATA(up));
    else {
      S.pose(t0 - 0.24, 0.34, KATA(up));
      S.trunk(t0 - 0.24, 0.34, KAGAMU);
    }
    let was = null;
    steps.forEach((k, i) => {
      const t = t0 + PER * i, a = Math.atan2(HIKARE[0] - S.x, HIKARE[1] - S.z), v = Math.sign(k);
      if (v !== was) hiku(t - 0.05, v * 0.9);
      was = v;
      S.shift(t, TOBU, [S.x + k * Math.sin(a), S.z + k * Math.cos(a)], { yaw: a0 + (yaw - a0) * ((i + 1) / steps.length), hop, toe: -0.5, ease: (x) => clamp(x) });
      marks.lands.push(t + TOBU);
      S.oto.hyoshi.push(t + TOBU);
    });
    return t0 + PER * steps.length;
  };
  // 掛かった、と尻をついて、もんどり打つ
  S.brow(W + 0.1, 0.1, 1);
  S.shift(W + 0.3, 0.42, F0, { yaw: A0, feet: true });
  S.pose(W + 0.3, 0.42, SHIRI);
  S.trunk(W + 0.3, 0.42, { lean: 0, curl: 0.5 });
  S.hand('R', W + 0.3, 0.35, TSUME('R'));
  S.hand('L', W + 0.3, 0.35, TSUME('L'));
  S.look(W + 0.35, 0.3, MIRU);
  S.oto.hyoshi.push(W + 0.68);
  S.kuchi.push({ t0: W + 0.3, t1: W + 1.4, big: 1.2, rate: 1, n: 3 });
  iu('釣12', W + 0.3, '罠に掛かって、もんどり打つ', { muon: true });
  const s0 = korogaru(W + 0.74, { hajime: false, hold: 0.42, ato: 0.26 }),
    a1 = haneru(haneru(s0 + 0.26, 'L', [0, 0, 0, -0.07, -0.07, -0.07, 0]), 'R', [0.09, 0.09, 0.09, 0, 0, -0.06, -0.06]),
    k1 = korogaru(a1 + 0.02),
    b1 = haneru(k1 + 0.26, 'L', [0.04, 0.05, 0.04], { hop: 0.085 }),
    k2 = korogaru(b1 + 0.02, { hold: 0.55 }),
    c1 = haneru(k2 + 0.26, 'R', [0, 0, -0.05, -0.05, -0.05, 0], { yaw: A0 - 0.45 }),
    c2 = haneru(c1, 'L', [0.09, 0.1, 0.1, 0.09, 0, 0], { yaw: A0 + 0.2 }),
    c3 = haneru(c2, 'R', [-0.1, -0.1, -0.1, -0.08], { yaw: A0 });
  Object.assign(marks, { a: s0 + 0.26, a1, k1, k2, c3 });
  S.kuchi.push({ t0: s0, t1: c3 + 1, big: 0.7, rate: 1 / PER / 2, n: 7 });
  iu('釣14', s0 + 0.3, '片足で跳ね、転がり、足で宙を蹴る。跳ねる息に合わせて、くり返す', { muon: true });
  // 深くしゃがんで、縄を張り、のけぞって引く
  hiku(c3, -1);
  S.pose(c3, 0.35, { hip: [0, 0.4, -0.2], pelvis: 0.15, feet: { R: { a: [-0.15, ANKLE, 0.12], yaw: -0.3, pitch: 0.12, knee: [-0.35, 0.5, 1] }, L: { a: [0.15, ANKLE, 0.12], yaw: 0.3, pitch: 0.12, knee: [0.35, 0.5, 1] } } });
  S.trunk(c3, 0.35, (s) => ({ lean: 0.02 + 0.05 * Math.sin((s - c3) * 13), curl: 0.32, twist: 0.12 * Math.sin((s - c3) * 9) }));
  const NOBASU = (side) => { const k = side === 'R' ? -1 : 1; return { p: [k * 0.06, 1.16 - k * 0.012, 0.47], f: [-k * 0.1, 0.05, 1], n: [-k * 0.5, -0.8, 0], pole: [k * 0.5, -0.8, 0] }; };
  S.hand('R', c3, 0.35, NOBASU('R'));
  S.hand('L', c3, 0.35, NOBASU('L'));
  S.shake(c3 + 0.2, 0.3, 1);
  // ---- 猟師: 跳ね起きて、縄をたぐる。引いては、引かれる ----
  D.brow(W + 0.15, 0.15, 1);
  D.pose(W + 0.12, 0.32, 'katahiza');
  D.pose(W + 0.42, 0.34, 'tatsu');
  D.trunk(W + 0.12, 0.4, { lean: 0.2 });
  D.look(W + 0.15, 0.3, (s) => ({ to: [S.whereAt(s).x, S.whereAt(s).z, 0.9], max: 1.4 }));
  D.brow(W + 1.5, 0.4, 0);
  let d = D.walk(D.turn(W + 0.45, toward(HIKARE, F0), 0.42), [HIKARE], { v: 1.1, step: 0.24, wide: 0.12, face: toward(HIKARE, F0) });
  const TAGURU = (side) => (t) => {
      // 前へ伸ばして握り、腰へ引く。左右が、かわるがわる
      const k = side === 'R' ? -1 : 1, p = pull(t), u = (t - W) / 1.06 + (k > 0 ? 0.5 : 0), f = u - Math.floor(u), nobi = f < 0.36 ? smooth(f / 0.36) : 1 - smooth((f - 0.36) / 0.64), stretch = clamp(-p),
        z = 0.2 + 0.28 * nobi, y = 0.98 + 0.07 * nobi + (f < 0.36 ? 0.05 * Math.sin((PI * f) / 0.36) : 0);
      return { p: [k * 0.045, y + (1.12 - y) * stretch, z + (0.47 - 0.06 * (k + 1) - z) * stretch], f: [-k * 0.45, 0.05, 0.9], n: [-k * 0.6, -0.7, 0], pole: [k * 0.9, -0.55, -0.2] };
    },
    O = c3 + 1.15;
  marks.O = O;
  D.hand('R', W + 0.08, 0.35, TAGURU('R'));
  D.hand('L', W + 0.08, 0.35, TAGURU('L'));
  D.trunk(W + 0.85, 0.4, (t) => ({ lean: 0.06 - 0.2 * Math.max(0, pull(t)) + 0.34 * Math.max(0, -pull(t)), curl: 0.05, low: 0.09, roll: 0.03 * Math.sin(t * 5.9) }));
  // 縄をたぐり、引き合いながら、切れ切れに言う
  for (const [id, t, act] of [['釣13の1', W + 0.6, '跳ね起きて縄を取る'], ['釣13の2', W + 3.0, '縄をたぐる'], ['釣13の3', W + 5.6, '引かれては、踏みとどまる'], ['釣13の4', W + 12.0, '狐の転ぶ所で、縄を高くあおる'], ['釣13の5', W + 15.9, 'さらに引き合う']]) iu(id, t, act, { big: 0.85, rate: 3.2 });
  // 引かれて、たたらを踏み、また踏みとどまる
  const fumu = (t, k) => {
    const a = toward([D.x, D.z], F0);
    d = D.walk(Math.max(t, d), [[D.x + k * Math.sin(a), D.z + k * Math.cos(a)]], { v: 0.7, step: 0.17, wide: 0.14, face: a, toe: 0.08 });
  };
  fumu(marks.a + 3 * PER, 0.2);
  fumu(marks.a + 7 * PER, -0.24);
  fumu(a1 + 0.3, 0.26);
  fumu(k1, -0.2);
  fumu(b1 + 0.3, 0.22);
  fumu(k2 + 2 * PER, 0.12);
  fumu(c1, -0.34);
  fumu(c2, 0.22);
  // 狐が転んで起きる所で、縄を高くあおる
  D.hand('R', k1 - 0.1, 0.3, { p: [-0.2, 1.5, 0.2], f: [0.3, 0.75, 0.4], n: [0.5, -0.4, 0.5], pole: [-1, -0.1, -0.1] });
  D.hand('R', b1 - 0.35, 0.35, TAGURU('R'));

  // ================================================================ 縄が外れて、逃げる
  mono.nawa.at.push({ t: O, kind: 'nuketa', long: 0.5 });
  S.shake(O, 0.1, 0);
  // はずみで、うしろへひっくり返り、四つんばいに
  const ug = [S.x - 0.3 * Math.sin(S.a), S.z - 0.3 * Math.cos(S.a)], NIGE = [[-1.5, 0.05], [-1.66, -0.75], [-1.3, -1.5]];
  S.shift(O, 0.3, ug, { feet: true });
  S.pose(O, 0.28, SHIRI);
  S.trunk(O, 0.28, { lean: -0.35, curl: 0.4 }, { ease: EASE.hayai });
  S.hand('RL', O, 0.25, { p: [-0.16, 1.32, 0.3], f: [-0.2, 0.5, 0.6], n: [0.2, -0.7, 0.5], hold: 'kobushi', pole: [-0.7, -0.6, 0] }, { ease: EASE.hayai });
  S.oto.hyoshi.push(O + 0.27);
  const o1 = S.turn(O + 0.36, toward(ug, NIGE[0]), 0.55);
  S.pose(O + 0.42, 0.45, 'yotsu');
  S.trunk(O + 0.42, 0.45, { lean: 1.32, curl: 0.12 });
  tsuki(O + 0.42, 0.01);
  S.hand('R', O + 0.45, 0.4, S.hau('R'));
  S.hand('L', O + 0.45, 0.4, S.hau('L'));
  S.look(O + 0.5, 0.35, [0, -0.1, 0]);
  const o2 = S.walk(o1 + 0.02, NIGE, { ...hau, v: 1.5, step: 0.3, lift: 0.05 });
  // 猟師は、縄を振り上げて、尻もちをつく。起きて、追う
  D.hand('RL', O, 0.3, { p: [-0.26, 1.46, 0.22], f: [-0.1, 0.9, 0.2], n: [0.4, -0.2, 0.8], hold: 'kobushi', pole: [-1, -0.2, -0.1] }, { ease: EASE.hayai });
  D.trunk(O, 0.3, { lean: -0.2, curl: 0 }, { ease: EASE.hayai });
  D.pose(O + 0.3, 0.42, SHIRIMOCHI);
  D.trunk(O + 0.3, 0.42, { lean: -0.28, curl: 0.16 });
  D.oto.hyoshi.push(O + 0.68);
  D.hand('R', O + 0.36, 0.4, { free: true, p: [-0.3, 0.05, -0.42], f: [-0.3, -0.4, -0.85], n: [0, -0.9, 0.4], hold: 'hira', pole: [-0.8, 0.4, -0.4] });
  D.hand('L', O + 0.36, 0.4, { p: [0.16, 0.98, 0.32], f: [-0.4, 0, 0.9], n: [-0.4, -0.85, 0.1], pole: [0.8, -0.6, 0] });
  D.brow(O, 0.12, 1);
  iu('釣15', O + 0.1, '縄が外れて、尻もちをつく。狐は、四つんばいで逃げる', { big: 1.1, rate: 3 });
  const D1 = O + 1.35;
  D.pose(D1, 0.45, 'katahiza');
  D.pose(D1 + 0.42, 0.42, 'tatsu');
  D.trunk(D1, 0.45, { lean: 0.35, curl: 0.05 });
  D.brow(D1, 0.3, 0);
  D.hand('RL', D1 - 0.02, 0.5, { p: [-0.17, 1.2, 0.52], f: [0.0, 0.32, 1], n: [0.25, -0.6, 0.7], hold: 'hira', pole: [-1, -0.45, 0] });
  mono.nawa.at.push({ t: D1 + 0.2, kind: 'yuka', long: 0.35 });
  const OU = [0.02, -0.4], d2 = D.walk(D.turn(D1 + 0.75, toward([D.x, D.z], OU), 0.35), [OU], { v: 1.35, step: 0.33, toe: 0.05, lift: 0.02, end: toward(OU, [-1.3, -1.4]) });
  D.trunk(D1 + 0.8, 0.35, { lean: 0.27 });
  const a16 = iu('釣16の1', Math.max(D1 + 0.7, O + 2.6), '起きて、あたりへ呼ばわる', { big: 1, rate: 4.6 });
  iu('釣16の2', a16.t1 + 0.1, '両手を出して追う', { big: 1, rate: 4.6 });

  // ================================================================ 稽古が済む: 座へ戻って礼
  const M = Math.max(o2, d2 + 0.6, a16.t1 + 1.3) + 0.75;
  marks.M = M;
  S.shift(M, 0.7, [S.x - 0.32 * Math.sin(S.a), S.z - 0.32 * Math.cos(S.a)], { feet: true }); // 体を、足の上へ戻す
  S.pose(M + 0.05, 0.75, 'sugu');
  S.trunk(M + 0.05, 0.8, 'sugu');
  S.look(M, 0.7, [0.1, 0.05, 0]);
  S.hand('R', M - 0.08, 0.8, 'sageru');
  S.hand('L', M - 0.08, 0.8, flip({ p: [-0.225, 0.745, 0.075], f: [0.04, -1, 0.2], n: [1, 0, 0], pole: [-0.75, -0.62, -0.3] }));
  D.trunk(M, 0.6, 'sugu');
  D.pose(M, 0.5, 'sugu');
  D.hand('RL', M, 0.6, 'sageru');
  const sug = { v: 0.85, step: 0.42, hands: '', lean: 0.03 },
    r0 = aruku(S, S.turn(M + 0.8, toward([S.x, S.z], [YORU.S.x, YORU.S.z]), 0.9), [[YORU.S.x, YORU.S.z]], { ...sug, step: 0.32, end: YORU.S.a }),
    r1 = aruku(D, D.turn(M + 0.7, 0.9, 0.9), [[YORU.D.x, YORU.D.z]], { ...sug, step: 0.28, end: YORU.D.a });
  D.look(M + 0.2, 0.5, miau(S, 1.3));
  S.sit(r0 + 0.05);
  D.sit(r1 + 0.05);
  const r3 = iu('礼3', Math.max(r0, r1) + 1.45, '座へ戻って、稽古の切り上げを告げる');
  iu('礼4', r3.t1 + 0.35, '答えて、礼をする');
  zarei(D, r3.t1 + 0.2);
  const rei = zarei(S, r3.t1 + 0.4, { fukai: 0.6 });
  // 直幹は、立って縁の近くへ。ふと、庭を見る
  const EN = [-0.66, 1.66], m1 = aruku(S, S.turn(S.rise(rei + 0.15), -0.2, 0.75), [[-0.9, 0.9], EN], { ...sug, step: 0.34, end: 0.05 });
  // ---- 目が合う ----
  S.look(m1 - 0.25, 0.45, { to: [NIWA.at[0], NIWA.at[1], 0.05] });
  // 権之進は、倒れた罠の棒のそばへ来て、やはり庭を見る
  const f0 = aruku(D, D.turn(D.rise(rei + 0.5), 0.1, 0.8), [[0.55, 0.62]], { ...sug, step: 0.28, end: -0.35 });
  D.look(Math.max(f0, m1 + 0.7), 0.6, { to: [NIWA.at[0], NIWA.at[1], 0.05] });
  NIWA.deau = m1;
  const ME = m1 + 0.5 + 3.4; // 三秒あまり、どちらも動かない
  NIWA.saru = ME;
  NIWA.kikime = [W, k1 - 1.4, k2 - 1.3, c2, O];
  // 狐が歩き出す。首で見送る
  S.look(ME + 0.7, 2.6, (s) => {
    const k = clamp((s - ME - 0.7) / 3.2);
    return { to: [NIWA.at[0] - 1.7 * k, NIWA.at[1] + 1.6 * k * k, 0.1], max: 1.2 };
  }, { ease: (x) => Math.min(1, x * 4) });
  S.trunk(ME + 2.6, 0.6, { lean: 0.3, curl: 0.1 }); // 狐に、軽く頭を下げる
  S.trunk(ME + 3.7, 0.7, 'sugu');
  S.look(ME + 3.7, 0.6, [0, 0.03, 0]);
  D.look(ME + 1.0, 0.6, (s) => ({ to: [NIWA.at[0] - 1.7 * clamp((s - ME - 0.7) / 3.2), NIWA.at[1] + 1.2 * clamp((s - ME - 0.7) / 3.2) ** 2, 0.1], max: 1.2 }));
  D.look(ME + 3.6, 0.6, [0, 0.03, 0]);
  // ================================================================ 始めの所へ
  const T1 = ME + 4.4,
    n1 = S.sit(aruku(S, S.turn(T1, PI + 0.1, 1.05), [[-0.92, 0.75], [YORU.S.x, YORU.S.z]], { ...sug, step: 0.32, end: YORU.S.a }) + 0.05);
  // 権之進は、倒れた罠の棒を拾い、もとの所へ立て直して、座へ戻る
  const f1 = aruku(D, D.turn(T1 + 0.1, 0.1, 0.5), [[0.55, 1.0]], { ...sug, step: 0.25, end: -0.35 }),
    TATERU = { stage: true, p: [SUTE[0], 0.2, SUTE[1]], ...gripAlong([0.03, 1, 0.03], [-0.5, 0, 0.85]), pole: [0.6, 0.2, 0.75] };
  D.reachDown(f1 + 0.5, 'R', { stage: true, p: [TAORE[0] + 0.1, 0.045, TAORE[2] + 0.06], f: [-0.3, -0.45, 0.85], n: [0, -0.9, -0.4], pole: [-0.6, 0.4, -0.3] }, { down: 0.5, up: 0.5, stand: 'sugu' });
  D.pose(f1 + 0.95, 0.4, 'sugu');
  mono.wana.put(f1 + 0.5, { on: 'R', who: D, slide: -0.2 }, 0.3);
  D.hand('R', f1 + 0.53, 0.6, { p: [-0.16, 1.02, 0.36], ...gripAlong([0.05, 1, 0.05], [0.85, 0, -0.5]), pole: [-1, -0.3, 0] });
  mono.nawa.at.push({ t: f1 + 1.2, kind: 'motsu', long: 0.5 });
  const f3 = aruku(D, D.turn(f1 + 1.15, -1.7, 0.6), [[0.3, 0.8]], { ...sug, step: 0.22, end: -0.8 });
  D.reachDown(f3 + 0.5, 'R', TATERU, { down: 0.5, up: 0.5, lean: 0.95, stand: 'sugu' });
  D.pose(f3 + 0.95, 0.4, 'sugu');
  mono.wana.put(f3 + 0.5, mono.wana.keys[0].at, 0.12);
  mono.nawa.at.push({ t: f3 + 0.5, kind: 'suteta', long: 0.45 });
  D.hand('R', f3 + 0.6, 0.5, 'sageru');
  const f2 = D.sit(aruku(D, D.turn(f3 + 1.1, 2.7, 0.85), [[YORU.D.x, YORU.D.z]], { ...sug, step: 0.26, end: YORU.D.a }) + 0.05);
  return { len: Math.max(n1 + 0.4, f2 + 0.4, NIWA.saru + 15.5), marks: { ...marks, t0: M2, t1: M } };
}
/** 片足で跳ねる間（公演の記録から測った 1 秒に 2.9 度）と、宙にいる秒。 */
const PER = 0.35,
  TOBU = 0.24;
/** 股立ちを取った袴の裾（すねにそった所。1 = 足首）。 */
const MOMODACHI = 0.6;
/** しゃがむ・尻をついて膝を立てる（狐）・尻もち（猟師）。 */
const SHAGAMU = { hip: [0, 0.3, -0.1], pelvis: 0.25, feet: { R: { a: [-0.12, 0.1, 0.03], yaw: -0.25, pitch: -0.45, knee: [-0.35, 0.4, 1] }, L: { a: [0.12, 0.1, 0.03], yaw: 0.25, pitch: -0.45, knee: [0.35, 0.4, 1] } } },
  SHIRI = { hip: [0, 0.135, -0.05], pelvis: -0.3, feet: { R: { a: [-0.13, ANKLE, 0.3], yaw: -0.2, pitch: 0.1, knee: [-0.3, 1, 0.5] }, L: { a: [0.13, ANKLE, 0.3], yaw: 0.2, pitch: 0.1, knee: [0.3, 1, 0.5] } } },
  SHIRIMOCHI = { hip: [0, 0.13, -0.24], pelvis: -0.35, feet: { R: { a: [-0.13, ANKLE, 0.34], yaw: -0.25, pitch: 0.3, knee: [-0.3, 1, 0.5] }, L: { a: [0.13, ANKLE, 0.36], yaw: 0.2, pitch: 0.35, knee: [0.3, 1, 0.5] } } };

// ================================================================ 庭の狐
/** 庭の狐の道（座敷の座標の、閉じた折れ線。始めの点が、座る所）。置き場所の側（people_yukari.py）が、角を丸めて渡す。 */
export const MICHI = [[-0.42, 4.5], [-1.3, 4.72], [-2.08, 5.5], [-2.12, 6.9], [-1.6, 9.1], [0.9, 10.4], [3.4, 9.6], [3.6, 7.4], [2.4, 5.3], [0.9, 4.6]];
const roads = new WeakMap();
const roadOf = (way) => {
  let r = roads.get(way);
  if (!r) {
    const S = [0];
    for (let i = 1; i <= way.length; i++) S.push(S[i - 1] + Math.hypot(way[i % way.length][0] - way[i - 1][0], way[i % way.length][1] - way[i - 1][1]));
    roads.set(way, (r = { S, L: S.at(-1), at: (d) => {
      const q = Math.min(S.at(-1) - 1e-6, Math.max(0, d));
      let i = 1;
      while (S[i] < q) i++;
      const k = (q - S[i - 1]) / (S[i] - S[i - 1] || 1), a = way[i - 1], b = way[i % way.length];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    } }));
  }
  return r;
};
/**
 * 時刻 t（0〜len）の、庭の狐。S は直幹の帳面。返り値: { x, z, a: 体の向き（座敷の座標）, v: 速さ, kitsune: people_niwa_props.js の狐の姿 }。
 * 歩いて来て、座敷を向いて座り、尾を体に巻く。直幹が跳ぶたびに、耳を立てて首をかしげる。目が合っている間は、毛の先も動かさない。
 */
export function niwaKitsune(t, len, S, way = MICHI) {
  const road = roadOf(way), MAE = toward(way[0], [-0.3, 0.7]), { kuru, saru, deau, kikime } = NIWA,
    away = t > saru - 1 ? t - saru : t + len - saru, // 立ち上がってからの秒（座っている間は大きな値）
    walk = len - saru + kuru, // 歩いている秒
    go0 = 0.9, T = walk - go0, ramp = 0.9, v = road.L / (T - ramp), u = away - go0;
  // 歩く間の道のり
  const d = u <= 0 ? 0 : u >= T ? road.L : u < ramp ? (0.5 * v * u * u) / ramp : u > T - ramp ? road.L - (0.5 * v * (T - u) ** 2) / ramp : v * (u - ramp / 2),
    speed = u <= 0 || u >= T ? 0 : v * Math.min(1, u / ramp, (T - u) / ramp),
    moving = away < walk, [x, z] = road.at(moving ? d : 0),
    head = (q) => { const a = road.at(Math.max(0, q - 0.25)), b = road.at(Math.min(road.L, q + 0.25)); return Math.atan2(b[0] - a[0], b[1] - a[1]); },
    turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  let a = MAE;
  if (moving) {
    a = turnTo(MAE, head(Math.max(0.25, d)), smooth((away - 0.5) / 1.3));
    a = turnTo(a, MAE, smooth((away - walk + 1.5) / 1.5));
  }
  const since = moving && away > 2 ? 0 : t - kuru, // 座りに着いてからの秒
    sit = moving && away > 1.2 ? 0 : smooth((since + 0.2) / 1.0) * (1 - (away < 2 ? smooth(away / 0.85) : 0)),
    maki = moving && away > 1.2 ? 0 : smooth((since - 0.9) / 1.2) * (1 - (away < 2 ? smooth(away / 0.6) : 0)),
    // 直幹を目で追う
    s = S.whereAt(t), to = Math.atan2(s.x - x, s.z - z) - a, see = clamp(Math.atan2(Math.sin(to), Math.cos(to)), -0.8, 0.8);
  let tilt = 0, ears = 0.55 + 0.45 * Math.max(0, Math.sin(t * 0.7)) ** 8, back = 0;
  kikime.forEach((k, i) => {
    const w = smooth((t - k - 0.12) / 0.22) * (1 - smooth((t - k - 1.7 - 0.5 * (i % 3)) / 0.6));
    tilt += (i % 2 ? -0.38 : 0.38) * w;
    ears = Math.max(ears, smooth((t - k) / 0.1) * (1 - smooth((t - k - 2.4) / 0.7)));
    back = Math.max(back, smooth((t - k) / 0.12) * (1 - smooth((t - k - 0.7) / 0.8)));
  });
  const still = smooth((t - deau + 0.2) / 0.5) * (t < saru + 0.1 ? 1 : 0); // 目が合っている間
  tilt *= 1 - still;
  ears = Math.max(ears, still);
  const calm = sit * (1 - still), w = speed / v;
  return {
    x, z, a, v: speed, off: moving && away > 1.2,
    kitsune: {
      beat: moving ? (d / road.L) * 44 : 0, trot: 0, // 脚は 44 巡りでひと回り（1 巡り 0.42 m ほど。座る前後で、脚と尾の揺れがつながる数）
       go: smooth(speed / 0.35), v: speed, id: 0,
      down: sit * (-0.06 - 0.1 * back + 0.03 * calm * Math.sin(t * 1.3)) + (1 - sit) * w * (0.24 + 0.3 * Math.max(0, Math.sin(d * 0.8))),
      turn: sit * see + (1 - sit) * 0.14 * Math.sin(t * 0.9) * w, ears: sit * ears + (1 - sit) * 0.3, sit, tilt: tilt * sit, maki: maki * sit,
    },
  };
}

/**
 * 罠の縄（舞台の座標の点の並び）。輪が餌の下に開き、余りが猟師のほうへ伸びる。
 *   taguru 端を、伏せた猟師が握る ／ kakaru 輪が古狐の手首に掛かって張り、猟師の両手を通って垂れる ／ nuketa 外れて猟師の側へ飛ぶ ／ yuka 床に落ちている ／ motsu 罠の棒と一緒に提げる ／ suteta 掛け直した罠
 */
export const wanaNawa = ({ S, D }, wana) => (nawa) => {
  const N = 60, WA = 26,
    ring = (c, r, y = 0.012, a0 = 0) => Array.from({ length: WA + 1 }, (_, i) => [c[0] + r * Math.cos(a0 + (i / WA) * 2 * PI), y, c[1] + r * Math.sin(a0 + (i / WA) * 2 * PI)]),
    tail = (a, b, sag, n = N - WA) => Array.from({ length: n }, (_, i) => {
      const k = (i + 1) / n;
      return [a[0] + (b[0] - a[0]) * k + sag[0] * Math.sin(PI * k * 2), Math.max(0.012, a[1] + (b[1] - a[1]) * k - sag[1] * 4 * k * (1 - k)), a[2] + (b[2] - a[2]) * k + sag[2] * Math.sin(PI * k * 2)];
    }),
    handOf = (y, side, t) => {
      const q = y.core(t);
      return Yaku.stage(q.where, q[side].p);
    },
    mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
    shape = (q, t) => {
      const open = ring(SUTE, 0.27, 0.012, 0.1), far = [KAGE.x - 0.3, 0.012, KAGE.z + 0.62];
      if (q.kind === 'suteta') return [...open, ...tail(open.at(-1), far, [0.02, 0, 0.07])];
      if (q.kind === 'taguru') return [...open, ...tail(open.at(-1), handOf(D, 'L', t), [0.02, 0.05, 0.07])];
      if (q.kind === 'kakaru') {
        // 前の手 → うしろの手 → 床へ垂れる
        const p = D.core(t), k = smooth((p.R.p[2] - p.L.p[2]) / 0.12 + 0.5), dR = handOf(D, 'R', t), dL = handOf(D, 'L', t), d = mix(dL, dR, k), e2 = mix(dR, dL, k),
          h = handOf(S, 'R', t), l = [d[0] - h[0], d[1] - h[1], d[2] - h[2]], n = Math.hypot(...l), e = l.map((v) => v / n), u = [-e[2], 0, e[0]],
          loop = Array.from({ length: WA + 1 }, (_, i) => { const a = (i / WA) * 2 * PI; return [h[0] - 0.045 * e[0] + 0.05 * u[0] * Math.cos(a), h[1] + 0.05 * Math.sin(a), h[2] - 0.045 * e[2] + 0.05 * u[2] * Math.cos(a)]; });
        // 余りは、袴の前へふくらんで、足の前の床へ垂れる
        const a = D.whereAt(t).a, F = [Math.sin(a), 0, Math.cos(a)], amari = Array.from({ length: 11 }, (_, i) => { const j = (i + 1) / 11, m = 0.2 * j + 0.17 * Math.sin(PI * j); return [e2[0] + F[0] * m, Math.max(0.012, e2[1] * (1 - j ** 1.25)), e2[2] + F[2] * m]; });
        return [...loop, ...tail(loop.at(-1), d, [0, 0.012, 0], 22), e2, ...amari];
      }
      if (q.kind === 'nuketa') {
        const p = Math.min(1, (t - q.t) / 0.5), d = handOf(D, 'L', t);
        return [...ring([0.3 - 0.1 * p, 0.55 + 0.05 * p], 0.15, 0.012 + 0.9 * (1 - p) ** 2, 0.4), ...tail([0.38, 0.012 + 0.9 * (1 - p) ** 2, 0.6], d, [0.05, 0.1 * p, 0.08])];
      }
      if (q.kind === 'motsu') {
        const w = wana.frame(t).p;
        return [...ring([w[0], w[2]], 0.09, w[1] - 0.02), ...tail([w[0] + 0.09, w[1] - 0.02, w[2]], [w[0] + 0.04, Math.max(0.02, w[1] - 0.75), w[2]], [0.03, 0, 0.02])];
      }
      return [...ring([0.2, 0.6], 0.15, 0.012, 0.4), ...tail([0.35, 0.012, 0.66], [1.0, 0.012, 0.42], [0.05, 0, 0.08])];
    };
  return (t) => {
    let i = nawa.at.length - 1;
    while (i > 0 && nawa.at[i].t > t) i--;
    const q = nawa.at[i], prev = nawa.at[i - 1], now = shape(q, t), long = q.long ?? 0.3;
    // 床に置いた縄は、そのまま。人が持っている間は、体をよける（輪と、握る所のすぐそばは動かさない）
    const yoke = (pts, ...states) => {
      const MEN = { taguru: [D], kakaru: [S, D], nuketa: [S, D], motsu: [D], yuka: states.length > 1 ? [D] : [] }, men = new Set(states.flatMap((s) => MEN[s.kind] ?? []));
      const te = states.every((s) => s.kind === 'kakaru'); // 手首に掛かった輪
      return yokeru(pts, [...men].map((y) => karada(y, t)), { except: te ? (i) => i <= WA + 2 : null, round: 5 });
    };
    if (!prev || t - q.t >= long) return yoke(now, q);
    const was = shape(prev, t), k = smooth((t - q.t) / long);
    return yoke(now.map((p, j) => p.map((v, c) => was[j][c] + (v - was[j][c]) * k + (c === 1 && q.kind === 'suteta' ? 0.12 * Math.sin(PI * k) : 0))), q, prev);
  };
};
