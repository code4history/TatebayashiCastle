// 長澤理玄の家の、時計の割り振り: ふだんは、台本（people_yukari_rigen.js）をくり返す。夏の夕立のときは、理玄は庭へ出ずに診察を続け、
// 弘は、翼を抱えて縁へ駆け込み、もう一度走って羽の籠を取って来て、縁に腰掛けて、濡れた羽を一枚ずつ抜く。塀の上の子は、となりの家へ走って帰る。上がると、もとの所へ戻して、始めから続ける。
// three.js に頼らない。
import { add, clamp, cross, frameOf, mix, quatOf, slerp, smooth, unit } from './people_yukari_hone.js';
import { TE, Yaku, aruku, gripAlong, gripL, mirror, toward } from './people_yukari_kata.js';
import { Mono } from './people_yukari_mono.js';
import { mood } from './people_still.js';
import { EN, HANASU, HERI, HIRO, KAERI, KAGO, KOSHI, MATSU, NOZOKU, TSUBASA, cast, onWing, restWing, tsuchi, tsumamu, yuku, shizumu } from './people_yukari_rigen.js';
import { STORM } from './storm.js';

const PI = Math.PI,
  UP = [0, 1, 0],
  mod = (x, n) => ((x % n) + n) % n,
  lerp = (a, b, k) => a + (b - a) * k;
/** 座敷の場がひと区切りする時刻（理玄が薬をしまって座り直した所）・くり返しの始めに戻してよい、いちばん遅い時刻・弘が羽を結ぶくり返し。 */
const KUGIRI = 64,
  HAJIME = 31.6,
  YUU = [1.7, 76.7],
  MAZE = 0.9; // 姿を混ぜて、つなぐ秒
/** 夕立の巡りの中で、弘が降り出しに気づく時刻・台本を始めから続ける時刻（早くても）。 */
const FURU = STORM.rain[0] - 0.6,
  AGARU = 140;

/** 巡り 1 つの段取り。P = 巡りの始まりの、台本の時刻。c = 座敷のひと区切りに着く時刻・n・run = 座敷の場をくり返す回数と 1 回の長さ・E = 始めから続ける時刻。 */
function dandori(P, L) {
  const c = KUGIRI - P + (P > KUGIRI ? L : 0),
    E = Math.max(AGARU, c + KUGIRI - HAJIME),
    n = Math.ceil((E - c) / KUGIRI - 1e-9);
  return { P, c, E, n, run: (E - c) / n };
}
/** いまの巡り { s: 巡りの始まりからの秒, P, c, E, … }。夕立の無いときは null。 */
function meguri(t, L) {
  const now = mood.storm;
  if (!now?.marks) return null;
  let d = dandori(mod(now.T0 - STORM.cycle * now.marks.round, L), L);
  for (let k = Math.min(now.marks.round, 6); k > 0; k--) d = dandori(mod(STORM.cycle - d.E, L), L);
  return { ...d, s: t - now.T0, round: now.marks.round };
}
/** 時刻 t の、台本の割り振り: { S: { u, from, k }: 座敷と薬研（from の姿から、k の割合で移る）, B: 弘と塀の子（同じ形。ame があれば、夕立の段取りの時刻）, fuyu: 結び足した羽の数 }。 */
export function toki(t, C = cast()) {
  const L = C.len, m = meguri(t, L);
  if (!m) return { S: { u: mod(t, L) }, B: { u: mod(t, L) }, fuyu: 0 };
  const { s, P, c, E, run } = m,
    tsunagu = (u, since, from) => (since < MAZE ? { u, from, k: smooth(since / MAZE) } : { u });
  if (s >= E) return { S: tsunagu(s - E, s - E, KUGIRI), B: { u: s - E }, fuyu: 0 };
  const S = s < c ? { u: mod(P + s, L) } : tsunagu(KUGIRI - run + ((s - c) % run), (s - c) % run, KUGIRI);
  let B, fuyu = 0;
  if (s < FURU) {
    const raw = P + s, over = raw - YUU[1];
    if (P > KUGIRI || over < 0) B = { u: mod(raw, L) };
    else {
      const long = YUU[1] - YUU[0];
      fuyu = 5 * (1 + Math.floor(over / long));
      B = tsunagu(YUU[0] + (over % long), over % long, YUU[1] - 0.05);
    }
  } else B = { ame: s, m };
  return { S, B, fuyu };
}

/** 2 つの姿を混ぜる。 */
export function mazeru(a, b, k) {
  const hand = (p, q) => {
      const g = frameOf(slerp(quatOf({ y: p.n, z: p.f }), quatOf({ y: q.n, z: q.f }), k));
      return { p: mix(p.p, q.p, k), f: g.z, n: g.y, pole: unit(add(mix(p.pole, q.pole, k), [0, 0, 0.0001])), hold: k > 0.45 ? q.hold : p.hold, sode: lerp(p.sode ?? 0, q.sode ?? 0, k), free: true };
    },
    foot = (p, q) => ({ a: mix(p.a, q.a, k), yaw: lerp(p.yaw, q.yaw, k), pitch: lerp(p.pitch, q.pitch, k), knee: mix(p.knee, q.knee, k) }),
    num = (n) => lerp(a[n] ?? 0, b[n] ?? 0, k),
    w = a.where, v = b.where;
  return {
    ...b,
    where: { ...v, x: lerp(w.x, v.x, k), z: lerp(w.z, v.z, k), a: w.a + Math.atan2(Math.sin(v.a - w.a), Math.cos(v.a - w.a)) * k, hop: lerp(w.hop ?? 0, v.hop ?? 0, k) },
    hip: mix(a.hip, b.hip, k), face: mix(a.face, b.face, k), R: hand(a.R, b.R), L: hand(a.L, b.L), foot: { R: foot(a.foot.R, b.foot.R), L: foot(a.foot.L, b.foot.L) },
    ...Object.fromEntries(['pelvis', 'lean', 'curl', 'roll', 'twist', 'mouth', 'bero', 'brow', 'lids'].map((n) => [n, num(n)])),
  };
}
const poseAt = (y, { u, from, k }) => (from == null ? y.at(u) : mazeru(y.at(from), y.at(u), k));

// ================================================================ 夕立の間の、弘と塀の子
/** いまの姿 q から始まる、新しい帳面。 */
function tsuzuki(y, q, more = {}) {
  const te = (h) => ({ p: h.p, f: h.f, n: h.n, hold: h.hold, pole: h.pole, sode: h.sode, free: true }), w = q.where;
  return new Yaku({ x: w.x, z: w.z, a: w.a, h: y.h, yuka: y.yuka, shisei: { hip: q.hip, pelvis: q.pelvis, feet: q.foot }, karada: { lean: q.lean, curl: q.curl, roll: q.roll, twist: q.twist }, R: te(q.R), L: te(q.L), kao: q.face, ...more });
}
const IRO = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });
/** 翼を持つ所に立つ弘・縁の前に立つ所・腰掛ける所・縁に置いた翼・縁の下に置いた籠。 */
const MOTSU = { x: 0.35, z: 8.92 },
  MAE = { x: -0.8, z: 3.2 },
  KOSHIKAKE = { x: -1.02, z: 2.64 },
  OKU = [-1.6, 3.02];
const enWing = () => ({ p: [-1.72, EN + 0.035, 2.42], y: UP, z: [0, 0, 1] }),
  between = (a, b, k) => ({ p: mix(a.p, b.p, k), ...frameOf(slerp(quatOf(a), quatOf(b), k)) });

function hiroshiAme(B0, q, fuyu, m) {
  const B = tsuzuki(B0, q, { haku: true }),
    G = (x, z) => tsuchi(x, z),
    s0 = FURU,
    keys = [], // 翼: [時刻, 移る秒, 置き方（時刻 → { p, y, z }）]
    kago = new Mono('kagohane', { on: 'yuka', p: [KAGO[0], G(...KAGO), KAGO[1]] }),
    hane = new Mono('umo', null),
    nuku = [], // 羽を抜いた時刻
    wing = (t) => {
      let i = keys.length - 1;
      while (i >= 0 && keys[i][0] > t) i--;
      if (i < 0) return restWing();
      const [a, long, at] = keys[i], k = smooth((t - a) / long);
      return k >= 1 ? at(t) : between(i ? keys[i - 1][2](t) : restWing(), at(t), k);
    },
    /** 体の前に、水平に抱えた翼。 */
    kakaeta = (t) => {
      const w = B.whereAt(t), f = [Math.sin(w.a), 0, Math.cos(w.a)];
      return { p: Yaku.stage(w, [0.95, 0.96, 0.4]), y: UP, z: f.map((v) => -v) };
    },
    /** 骨を下から握る両の手（翼の座標の x）。 */
    nigiru = (t, long, right, left) => {
      const te = (x, grip, k) => (s) => {
        const f = wing(s), X = cross(f.y, f.z), g = grip(X.map((v) => k * v), UP);
        return { stage: true, p: onWing(f, [x, -0.02, 0.012]), f: g.f, n: g.n, pole: add([0, -1, 0], X, 0.5 * k) };
      };
      B.hand('R', t, long, te(right, gripAlong, 1));
      B.hand('L', t, long, te(left, gripL, -1));
    },
    kagoTe = (c, k) => (s) => {
      // 籠のふちに添える手
      const f = kago.frame(s), a = B.whereAt(s).a, L = [Math.cos(a), 0, -Math.sin(a)], F = [Math.sin(a), 0, Math.cos(a)];
      return IRO(add(add(f.p, L, k * 0.2), UP, 0.13), unit(add(F, UP, -0.35)), L.map((v) => -k * v), 'hira', add([0, -0.9, 0], L, 0.6 * k));
    },
    /** 籠を取る・置く。at は、床の籠の所。 */
    toru = (t, at) => {
      B.look(t - 0.1, 0.35, { to: [at[0], at[1], G(...at) + 0.2] });
      B.pose(t, 0.45, { hip: [0, 0.36, -0.14], pelvis: 0.55 });
      B.trunk(t, 0.45, { lean: 1.0, curl: 0.2, fore: 0.05 });
      B.hand('R', t + 0.02, 0.45, kagoTe(at, -1));
      B.hand('L', t + 0.02, 0.45, kagoTe(at, 1));
      return t + 0.5;
    },
    tatsu = (t, lean = 0.1) => {
      B.pose(t, 0.45, 'sugu');
      B.trunk(t, 0.45, { lean, curl: 0.05 });
      B.look(t + 0.05, 0.35, [0, 0.05, 0]);
      return t + 0.45;
    },
    motte = (t) => {
      // 抱えた籠は、体の向きと所だけから決める（籠のふちの手が、籠から決まるので）
      kago.put(t, { on: (s) => { const w = B.whereAt(s); return { p: Yaku.stage(w, [0, 0.86, 0.36]), y: UP, z: [Math.sin(w.a), 0, Math.cos(w.a)] }; } }, 0.45);
      return tatsu(t, 0.02);
    },
    oku = (t, at) => {
      B.pose(t, 0.4, { hip: [0, 0.36, -0.14], pelvis: 0.55 });
      B.trunk(t, 0.4, { lean: 1.0, curl: 0.2, fore: 0.05 });
      kago.put(t, { on: 'yuka', p: [at[0], G(...at), at[1]] }, 0.42);
      return t + 0.45;
    },
    HASHIRU = { v: 2.35, step: 0.74, lean: 0.17, ramp: 0.35 };
  // ---- ぽつり、と来る。空を見上げ、手をかざす ----
  B.look(s0, 0.3, [0.15, -0.55, 0]);
  B.trunk(s0 + 0.05, 0.4, { lean: 0.02, curl: 0.02 });
  B.hand('R', s0 + 0.1, 0.45, { p: [-0.2, 1.12, 0.36], f: [0.1, 0.1, 1], n: [0, 1, -0.1], hold: 'hira', pole: [-0.8, -0.7, 0] });
  B.hand('L', s0 + 0.1, 0.45, mirror(TE.sageru));
  B.brow(s0 + 0.1, 0.25, 1);
  B.aku(s0 + 0.2, s0 + 1.1, 0.5);
  B.look(s0 + 0.85, 0.3, { to: [0.3, 9.4, 0.4] });
  tatsu(s0 + 0.85);
  B.hand('R', s0 + 0.95, 0.4, 'sageru');
  B.brow(s0 + 1.6, 0.4, 0);
  // ---- 翼を抱えて、縁へ ----
  let t = B.turn(aruku(B, s0 + 1.25, [[MOTSU.x, MOTSU.z]], { v: 1.2, step: 0.36 }), 0, 0.5);
  B.trunk(t - 0.2, 0.4, { lean: 0.42, curl: 0.1 });
  B.look(t - 0.2, 0.3, [0, 0.45, 0]);
  nigiru(t - 0.2, 0.45, 1.24, 0.66);
  keys.push([t + 0.3, 0.45, kakaeta]);
  t = tatsu(t + 0.3, 0.02);
  t = B.turn(t, PI, 0.95);
  B.look(t - 0.4, 0.3, { to: [MAE.x, MAE.z, 0] });
  t = aruku(B, t, [[-0.45, 6.0], [MAE.x, MAE.z]], { ...HASHIRU, hands: '', end: PI });
  keys.push([t - 0.05, 0.55, enWing]);
  B.pose(t - 0.05, 0.5, { hip: [0, 0.5, -0.16], pelvis: 0.5 });
  B.trunk(t - 0.05, 0.5, { lean: 0.92, curl: 0.16, fore: 0.05 });
  B.look(t - 0.1, 0.4, [0, 0.5, 0]);
  t = tatsu(t + 0.55);
  B.hand('RL', t - 0.35, 0.4, 'sageru');
  // ---- もう一度走って、籠を ----
  t = yuku(B, t, [[-0.5, 6.0], [0.5, 8.24]], toward([0.5, 8.24], KAGO), HASHIRU);
  t = motte(toru(t, KAGO));
  t = yuku(B, t, [[-0.55, 6.0], [-1.35, 3.55]], toward([-1.35, 3.55], OKU), { ...HASHIRU, hands: '' });
  t = tatsu(oku(t, OKU), 0.05);
  B.hand('RL', t - 0.4, 0.4, 'sageru');
  // ---- 縁に腰掛ける ----
  t = yuku(B, t, [[KOSHIKAKE.x, 3.1]], 0, { v: 0.8, step: 0.3 });
  const suwaru = t + 0.05;
  B.shift(suwaru, 0.6, [KOSHIKAKE.x, KOSHIKAKE.z], { feet: false });
  B.pose(suwaru, 0.6, { hip: [0, 0.462, 0], pelvis: 0.02 });
  B.trunk(suwaru, 0.3, { lean: 0.35, curl: 0.05 });
  B.trunk(suwaru + 0.35, 0.4, { lean: 0.08, curl: 0.08 });
  B.hand('RL', suwaru + 0.2, 0.5, { p: [-0.13, 0.6, 0.36], f: [0.2, -0.3, 0.95], n: [0.1, -0.95, -0.25], hold: 'hira', free: true, pole: [-0.9, -0.1, -0.4] });
  // 顔の雨をぬぐう
  const HIZA = { p: [-0.13, 0.6, 0.36], f: [0.2, -0.3, 0.95], n: [0.1, -0.95, -0.25], hold: 'hira', free: true, pole: [-0.9, -0.1, -0.4] };
  t = suwaru + 1.0;
  B.hand('R', t, 0.5, { p: [0.02, 1.47, 0.175], f: [0.75, 0.6, 0], n: [0.2, 0, -1], hold: 'hira', pole: [-0.9, -0.45, 0.2] });
  B.hand('R', t + 0.55, 0.5, { p: [-0.09, 1.38, 0.14], f: [0.55, 0.75, 0], n: [0.35, 0, -1], hold: 'hira', pole: [-0.9, -0.55, 0.2] }, { ease: smooth });
  B.look(t, 0.4, [0, 0.12, 0]);
  B.lids(t + 0.1, 0.2, 1);
  B.lids(t + 1.0, 0.25, 0);
  B.hand('R', t + 1.15, 0.5, HIZA);
  B.look(t + 1.2, 0.5, [0.2, -0.3, 0]);
  // ---- 濡れた羽を、一枚ずつ抜いて、ふって、籠へ ----
  const KAERU = m.E - 24.5; // もとの所へ戻し始める（籠と翼を戻して座るまで、24 秒あまり）
  t += 2.4;
  for (let k = 0; t < KAERU - 6.5; k++) {
    const x = -0.62 - 0.1 * (k % 3), at = [x, EN + 0.07, 2.2];
    B.look(t, 0.5, { to: [at[0], at[2], at[1]], max: 1.4 });
    B.trunk(t, 0.7, { lean: 0.12, curl: 0.12, twist: 0.95, roll: 0.16 });
    B.hand('R', t + 0.05, 0.8, { ...tsumamu(at, unit([0.3, -0.75, -0.6]), [-0.75, -0.3, 0.1], 0), pole: [0.2, 0.35, 0.9] });
    hane.put(t + 1.0, { on: 'R', who: B, off: [0.028, 0.034, 0.064] });
    nuku.push(t + 1.0);
    B.trunk(t + 1.1, 0.7, { lean: 0.08, curl: 0.08 });
    B.hand('R', t + 1.1, 0.8, { p: [-0.06, 1.12, 0.36], f: [0.2, 0.95, 0.2], n: [0.75, -0.1, -0.65], hold: 'tsumami', pole: [-0.8, -0.8, 0] });
    B.look(t + 1.2, 0.5, [-0.05, 0.06, 0.08]);
    // ふって、しずくを切る
    B.hand('R', t + 2.0, 1.1, (s) => ({ p: [-0.1 + 0.05 * Math.sin((s - t) * 19), 1.08, 0.38], f: [0.2 + 0.5 * Math.sin((s - t) * 19), 0.9, 0.3], n: [0.75, -0.1, -0.65], hold: 'tsumami', pole: [-0.8, -0.8, 0] }), { ease: (v) => Math.min(1, v * 6) });
    B.look(t + 3.0, 0.5, { to: [OKU[0], OKU[1], G(...OKU) + 0.2] });
    B.trunk(t + 3.05, 0.6, { lean: 0.5, curl: 0.12, roll: -0.36 });
    B.hand('R', t + 3.05, 0.65, IRO([OKU[0] + 0.05, G(...OKU) + 0.33, OKU[1] - 0.02], [-0.25, -0.95, -0.1], [0.85, -0.2, 0.3], 'tsumami', [-0.9, 0.2, -0.2]));
    hane.put(t + 3.72, null);
    B.trunk(t + 3.8, 0.6, { lean: 0.06, curl: 0.06 });
    B.hand('R', t + 3.8, 0.6, HIZA);
    B.look(t + 3.9, 0.6, k % 2 ? [-0.25, -0.35, 0] : [0.35, -0.3, 0.05]); // 雨空を見る
    t += 6.2;
  }
  // ---- 上がる。空を見て、籠を戻し、翼を戻して、続きへ ----
  t = KAERU;
  B.look(t - 0.6, 0.5, [0.1, -0.5, 0]);
  B.trunk(t, 0.4, { lean: 0.45, curl: 0.05 });
  B.look(t + 0.1, 0.4, [0, 0.05, 0]);
  B.shift(t + 0.2, 0.55, [KOSHIKAKE.x, 3.06], { feet: false });
  B.pose(t + 0.2, 0.6, 'sugu');
  B.trunk(t + 0.45, 0.4, { lean: 0.05, curl: 0.05 });
  B.hand('RL', t + 0.1, 0.5, 'sageru');
  const KAE = { v: 1.75, step: 0.64 };
  t = yuku(B, t + 0.85, [[-1.3, 3.5]], toward([-1.3, 3.5], OKU), { v: 1.0, step: 0.34 });
  t = motte(toru(t, OKU));
  t = yuku(B, t, [[-0.55, 6.0], [0.5, 8.24]], toward([0.5, 8.24], KAGO), { ...KAE, hands: '' });
  t = tatsu(oku(t, KAGO), 0.05);
  B.hand('RL', t - 0.4, 0.4, 'sageru');
  t = yuku(B, t, [[-0.5, 6.0], [MAE.x, MAE.z]], PI, KAE);
  B.pose(t, 0.5, { hip: [0, 0.5, -0.16], pelvis: 0.5 });
  B.trunk(t, 0.5, { lean: 0.92, curl: 0.16, fore: 0.05 });
  B.look(t, 0.4, [0, 0.5, 0]);
  nigiru(t + 0.05, 0.5, 1.24, 0.66);
  keys.push([t + 0.6, 0.5, kakaeta]);
  t = B.turn(tatsu(t + 0.6, 0.02), 0, 0.95);
  t = aruku(B, t, [[-0.4, 6.0], [MOTSU.x, MOTSU.z - 0.06]], { ...KAE, hands: '', end: 0 });
  keys.push([t, 0.5, restWing]);
  B.trunk(t, 0.45, { lean: 0.4, curl: 0.1 });
  B.look(t, 0.35, [0, 0.45, 0]);
  t = tatsu(t + 0.5);
  B.hand('RL', t - 0.35, 0.4, 'sageru');
  t = B.turn(aruku(B, t, [[HIRO.x, HIRO.z - 0.02]], { v: 1.1, step: 0.36 }), 0, 0.5);
  B.shift(t, 0.4, [HIRO.x, HIRO.z], { feet: true });
  B.pose(t, 0.6, KOSHI);
  B.trunk(t, 0.6, { lean: 0.12, curl: 0.08 });
  B.hand('RL', t + 0.1, 0.55, MATSU);
  B.look(t + 0.2, 0.5, { to: [0.9, 9.5, 0.3] });
  B.owari = t + 0.75; // 始めの姿になる時刻
  return {
    y: B, wing, kago, hane,
    /** 翼に付いている羽の数の、割合。 */
    grow: (s) => (TSUBASA.base + Math.max(0, fuyu - nuku.reduce((n, a) => n + (s >= a ? 1 : 0), 0))) / TSUBASA.n,
  };
}
/** 塀の上の子: 雨に首をすくめて、引っ込み、台から飛び下りて、家の勝手口へ走って帰る。上がると、また来て、台によじ登る。 */
function koAme(y0, q, m, i) {
  const { x, z } = q.where,
    up = y0.yuka(),
    y = tsuzuki(y0, q, { yuka: (u, v) => (Math.hypot(u - x, v - z) < 0.3 ? up : tsuchi(u, v)) }),
    t = FURU + 0.5 + 0.35 * i, deep = { lean: 0.1, curl: 0.1, ...shizumu(y, 0.44) }, ORIRU = [x - 0.72, z];
  y.z0 = y0.z0;
  y.look(t - 0.4, 0.3, [0.2, -0.45, 0]);
  y.hand('RL', t, 0.25, HANASU);
  y.trunk(t + 0.02, 0.42, deep);
  // 塀のかげで、うしろへ向いて、飛び下りる
  y.look(t + 0.6, 0.3, [0, 0.2, 0]);
  y.shift(t + 0.95, 0.42, ORIRU, { yaw: -PI / 2, hop: 0.1 });
  y.trunk(t + 1.3, 0.35, { lean: 0.3, curl: 0.1 });
  const t1 = aruku(y, t + 1.5, KAERI, { v: 1.95 - 0.15 * i, step: 0.42, lean: 0.22 });
  // 帰って来て、台によじ登り、へりに手を掛ける
  const kuru = m.E - 12.2 + 0.7 * i;
  y.look(kuru - 1, 0.1, [0, 0, 0]);
  const t2 = aruku(y, y.turn(kuru, PI, 0.5), [...KAERI.slice(0, -1).reverse(), ORIRU], { v: 1.25, step: 0.36 }),
    back = y.turn(t2, PI / 2, 0.5);
  y.trunk(back, 0.35, { lean: 0.5, curl: 0.1, low: 0.12 / y.h });
  y.hand('RL', back, 0.35, { p: [-0.13, 1.0, 0.42], f: [0.1, -0.3, 1], n: [0, -1, 0], hold: 'hira', pole: [-0.8, -0.3, 0] });
  y.shift(back + 0.35, 0.55, [x, z], { yaw: PI / 2 });
  y.trunk(back + 0.6, 0.5, deep);
  y.hand('RL', back + 0.75, 0.3, HANASU);
  y.look(back + 0.8, 0.4, { to: [HIRO.x, HIRO.z, 0.6] });
  y.brow(back, 0.1, 0.45);
  const peek = Math.max(back + 1.3, m.E - 4.4 + 0.4 * i);
  y.trunk(peek, 0.9, { lean: 0.05, curl: 0.04, ...shizumu(y, 0.16) });
  for (const s of ['R', 'L']) y.hand(s, peek + 0.65, 0.35, HERI(y, s));
  y.trunk(peek + 2.0, 0.9, { lean: 0.05, curl: 0.04, ...shizumu(y, 0.02) });
  y.kieru = [t1 - 0.05, kuru + 0.05]; // 勝手口の内にいる間
  return y;
}
let ame = null;
function ameOf(C, m) {
  const key = `${m.round}/${m.P.toFixed(2)}/${m.E.toFixed(2)}`;
  if (ame?.key !== key || ame.C !== C) {
    const { B, fuyu } = toki0(C, m), pose = (n) => poseAt(C.who[n], B), k = Math.round(fuyu + (C.kazu(B.u) - 0));
    ame = { key, C, hiro: hiroshiAme(C.who.hiroshi, pose('hiroshi'), k, m), ko: Object.fromEntries(NOZOKU.map(({ who }, i) => [who, koAme(C.who[who], pose(who), m, i)])) };
  }
  return ame;
}
/** 降り出しに気づく瞬間の、弘の割り振り。 */
function toki0(C, m) {
  const raw = m.P + FURU, long = YUU[1] - YUU[0], over = raw - YUU[1];
  return m.P > KUGIRI || over < 0 ? { B: { u: mod(raw, C.len) }, fuyu: 0 } : { B: { u: YUU[0] + (over % long) }, fuyu: 5 * (1 + Math.floor(over / long)) };
}

/** 姿を混ぜてつなぐ間も、所がなめらかに移るようにする。 */
const tsugi = (y, { u, from, k }) => {
  const v = y.whereAt(u);
  if (from == null) return v;
  const w = y.whereAt(from);
  return { ...v, x: lerp(w.x, v.x, k), z: lerp(w.z, v.z, k), a: w.a + Math.atan2(Math.sin(v.a - w.a), Math.cos(v.a - w.a)) * k };
};
const YARD = new Set(['hiroshi', ...NOZOKU.map((q) => q.who)]);
/** 時刻 t の、人 who の所（座敷の座標）。 */
export function whereOf(who, t) {
  const C = cast(), { S, B } = toki(t, C), y = C.who[who];
  if (!YARD.has(who)) return tsugi(y, S);
  if (B.ame == null) return tsugi(y, B);
  const a = ameOf(C, B.m), q = who === 'hiroshi' ? a.hiro.y : a.ko[who], [k0, k1] = q.kieru ?? [1e9, 1e9], w = q.whereAt(B.ame);
  // edge: 戸口までの遠さ（現れる・消える所が、戸口だと分かるように）
  return { ...w, hidden: B.ame > k0 && B.ame < k1, ...(q.kieru && { edge: Math.hypot(w.x - KAERI.at(-1)[0], w.z - KAERI.at(-1)[1]) }) };
}
/** 時刻 t の舞台: いる人の姿と、道具の置き方（people_yukari_props.js が置く）。 */
export function stageAt(t) {
  const C = cast(), { S, B, fuyu } = toki(t, C), a = B.ame == null ? null : ameOf(C, B.m), men = {};
  for (const [k, y] of Object.entries(C.who)) {
    if (!YARD.has(k)) men[k] = poseAt(y, S);
    else if (!a) men[k] = poseAt(y, B);
    else {
      const q = k === 'hiroshi' ? a.hiro.y : a.ko[k];
      men[k] = { ...q.at(B.ame), hidden: !!q.kieru && B.ame > q.kieru[0] && B.ame < q.kieru[1] };
    }
  }
  const value = (m, u) => (m.shape ? m.shape(u) : m.value(u)),
    things = C.things.map((m) => {
      const { kind, opt } = m;
      if (m.of !== 'B') {
        let v = value(m, S.u);
        if (S.from != null && kind === 'yagen') v = { z: lerp(value(m, S.from).z, v.z, S.k) }; // 車は、周玄の手と一緒に移る
        return { kind, opt, f: m.frame(S.u), value: v };
      }
      if (!a) {
        const v = value(m, B.u);
        return { kind, opt, f: m.frame(B.u), value: m.tsubasa ? { ...v, grow: Math.min(1, v.grow + fuyu / TSUBASA.n) } : v };
      }
      const s = B.ame;
      if (m.tsubasa) return { kind, opt, f: a.hiro.wing(s), value: { grow: a.hiro.grow(s), droop: -0.03 } };
      if (kind === 'kagohane') return { kind, opt, f: a.hiro.kago.frame(s) };
      return { kind, opt, f: m.hane === 0 ? a.hiro.hane.frame(s) : null };
    });
  return { men, things };
}
/** 点検用: 時刻 t の巡りの、弘と塀の子の帳面。 */
export const ameAt = (t) => {
  const C = cast(), { B } = toki(t, C);
  return B.ame == null ? null : ameOf(C, B.m);
};
