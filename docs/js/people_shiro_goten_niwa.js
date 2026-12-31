// 藩主の座敷の、南の庭の 3 人（春と夏の昼）: 竹ぼうきで掃く庭番・三脚の梯子で松の枝を刈り込む者・落ちた松葉を集める手伝い。three.js に頼らない。
//
// 藩主が縁に出ると、手を止めて、地面に両手を突いて控える。声が掛かると、もう一段、頭を下げる。戻られてから、顔を見合わせて、仕事に返る。
// 書いた物は無く、だれが・何をしていたかは演出。
import { IRO, Mochi, Nin, SEIZA, clamp, kaoOf, nigiru, smooth, toward, unit } from './people_shiro_goten_kata.js';
import { KYATATSU_DAN as DAN, KYATATSU_NOBI as NOBI } from './people_shiro_goten_sunpo.js';
import { yukaOf } from './people_shiro_goten_ma.js';

const PI = Math.PI,
  UP = [0, 1, 0],
  lerp = (a, b, k) => a + (b - a) * k;

// ---- 竹ぼうき ----
/** 掃く人の、柄の所。y の体の向きに合わせる: 穂先は、右から左の前へ払って、少し浮かせて戻す（1 払い HARAI 秒）。 */
export const HARAI = 1.55;
export function houkiOf(y, t0, k = 1) {
  return (t) => {
    const w = y.whereAt(t), p = ((((t - t0) / HARAI) % 1) + 1) % 1, go = smooth(p / 0.52) * (1 - smooth((p - 0.52) / 0.48)), up = p > 0.52 ? Math.sin((PI * (p - 0.52)) / 0.48) : 0,
      tip = [lerp(-0.44, 0.16, go) * k, 0.02 + 0.06 * up, lerp(0.52, 0.7, go)], top = [0.13, 1.15, 0.24], d = unit([top[0] - tip[0], top[1] - tip[1], top[2] - tip[2]]),
      low = [0, 1, 2].map((i) => tip[i] + 0.8 * d[i]);
    return { p: Nin.stage(w, low), y: Nin.dirStage(w, d), z: Nin.dirStage(w, [0, 0, 1]) };
  };
}
/** ほうきを握る両手（右が下・左が上）。 */
export const houkiTe = (f) => [(t) => { const q = f(t), r = q.z; return nigiru('R', q.p.map((v, i) => v + 0.17 * q.y[i]), q.y, [r[2], 0, -r[0]], [-r[2] - 0.5 * r[0], -0.4, r[0] - 0.5 * r[2]]); }, (t) => { const q = f(t), r = q.z; return nigiru('L', q.p.map((v, i) => v + 0.52 * q.y[i]), q.y, [-r[2], 0, r[0]], [r[2] - 0.5 * r[0], -0.4, -r[0] - 0.5 * r[2]]); }];
/** 提げて歩くほうき（穂を後ろの下へ）。 */
export const sageru = (y) => (t) => {
  const w = y.whereAt(t);
  return { p: Nin.stage(w, [-0.27, 0.79, 0.12]), y: Nin.dirStage(w, unit([-0.04, 0.8, 0.6])), z: Nin.dirStage(w, [0, -0.6, 0.8]) };
};

/** C は座敷の側（people_shiro_goten_tono.js）の組。matsu は松の根もと [左, 前]。 */
export function niwa(C, O, LOOK, matsu) {
  const { DERU, KAERU, len: LEN, who } = C, T = who.tono, V = unit([0.6, 0, 0.8]), HASHI = [matsu[0] - 0.77, matsu[1] - 1.77], MUKI = Math.atan2(V[0], V[2]),
    jimen = yukaOf(O),
    dan = (i) => 0.62 - NOBI * DAN * i + 0.05, // 段 i に掛けた足の、梯子のまん中からの隔たり
    ue = (s) => [HASHI[0] - V[0] * s, HASHI[1] - V[2] * s],
    // 梯子の段の上の高さ
    yuka = (x, z) => {
      const s = -((x - HASHI[0]) * V[0] + (z - HASHI[1]) * V[2]), side = Math.abs((x - HASHI[0]) * V[2] - (z - HASHI[1]) * V[0]);
      if (side < 0.3 && s < dan(1) + 0.054 && s > 0) return jimen(HASHI[0], HASHI[1]) + DAN * clamp(Math.round((0.67 - s) / (NOBI * DAN)), 1, 5);
      return jimen(x, z);
    };
  // ================================================================ 掃く庭番
  const EA = [-7.7, 7.5], EB = [-3.3, 6.6], EC = [-7.5, 8.7], ED = [-3.2, 8.0], a1 = toward(EA, EB), a2 = toward(EC, ED), KI = DERU + 0.9, // 気づく
    E = new Nin({ x: EA[0], z: EA[1], a: a1, shisei: 'sugu', h: LOOK.niwaban.h, yuka: jimen, haku: true, karada: { lean: 0.17, curl: 0.07 }, kao: [0.05, 0.5, 0] }),
    houki = new Mochi('takeboki', null, { seed: 1 }, E),
    HAYASA = 0.15,
    haku = (t0, to, t1) => {
      const f = houkiOf(E, t0), [R, L] = houkiTe(f), D = Math.hypot(to[0] - E.x, to[1] - E.z), far = Math.min(D, HAYASA * (t1 - t0)), k = far / D;
      houki.put(t0, { on: f }, 0.5);
      E.hand('R', t0, 0.5, R);
      E.hand('L', t0, 0.5, L);
      E.trunk(t0, 0.6, (t) => ({ lean: 0.17, curl: 0.08, twist: 0.1 * Math.sin((2 * PI * (t - t0)) / HARAI - 0.6) }));
      E.look(t0, 0.6, (t) => [0.12 * Math.sin((2 * PI * (t - t0)) / HARAI - 0.6), 0.52, 0]);
      return E.walk(t0 + 0.2, [[E.x + (to[0] - E.x) * k, E.z + (to[1] - E.z) * k]], { v: HAYASA, step: 0.24, toe: 0.1, lift: 0.01 });
    },
    modoru = (t0, to, a) => {
      const f = sageru(E);
      houki.put(t0, { on: f }, 0.6);
      E.hand('R', t0, 0.6, (t) => { const q = f(t); return nigiru('R', q.p, q.y, [Math.cos(E.whereAt(t).a), 0, -Math.sin(E.whereAt(t).a)]); });
      E.te('L', t0, 0.6, 'waki');
      let t = E.turn(t0 + 0.1, toward([E.x, E.z], to), 0.9);
      t = E.yuku(t, [to], { te: null, v: 0.95, step: 0.46 });
      E.mae(t0 + 0.3, 0.6, 0.1);
      return E.turn(t, a, 0.9);
    };
  E.keys.R[0].v = houkiTe(houkiOf(E, 0))[0];
  E.keys.L[0].v = houkiTe(houkiOf(E, 0))[1];
  houki.keys[0].at = { on: houkiOf(E, 0) };
  // 2 筋を、代わる代わる
  let t = 0, i = 0;
  const lane = [[EA, EB, a1], [EC, ED, a2]];
  while (t < KI - 9) {
    const [, to] = lane[i % 2], long = Math.min(Math.hypot(to[0] - E.x, to[1] - E.z) / HAYASA + 0.5, KI - 0.6 - t);
    t = haku(t, to, t + long);
    if (t > KI - 9) break;
    i++;
    t = modoru(t + 0.3, lane[i % 2][0], lane[i % 2][2]);
  }
  if (t < KI - 0.3) haku(t, lane[i % 2][1], KI - 0.4);
  // 縁に出られたのを見て、ほうきを脇に寝かせ、両手を突く
  const hikaeru = (y, s, { depth = 0.98, oku = null } = {}) => {
      y.look(s, 0.35, (q) => ({ to: kaoOf(T, q) }));
      y.brow(s, 0.2, 0.9);
      const a = toward([y.x, y.z], [T.whereAt(DERU).x, T.whereAt(DERU).z]);
      let q = y.turn(s + 0.45, a, 0.7);
      oku?.(q);
      y.brow(s + 1.4, 0.5, 0);
      q = y.suwaru(q + 0.05, { long: 1.35, sabaki: false });
      y.te('RL', q - 0.45, 0.7, 'yuka2');
      y.trunk(q - 0.4, 0.9, { lean: depth, curl: 0.12 });
      y.look(q - 0.5, 0.8, [0, 0.95, 0]);
      return q + 0.5;
    },
    /** 言葉を受けて、さらに低く。 */
    fukaku = (y, s) => {
      y.trunk(s, 0.5, { lean: 1.18, curl: 0.14, low: 0.012 });
      y.look(s, 0.5, [0, 1.12, 0]);
      y.trunk(s + 2.2, 0.8, { lean: 0.98, curl: 0.12 });
      y.look(s + 2.2, 0.8, [0, 0.95, 0]);
    };
  const NEKASU = (q) => {
    // 右のわきの地面へ
    const w = E.whereAt(q), p = Nin.stage(w, [-0.52, 0.03, 0.1]), d = Nin.dirStage(w, [0.05, 0, 1]);
    E.hand('R', q - 0.35, 0.75, (s) => { const f = houki.frame(s) ?? { p, y: d }; return nigiru('R', f.p, f.y, [Math.cos(w.a), 0.2, -Math.sin(w.a)]); });
    E.te('L', q - 0.45, 0.5, 'momo');
    houki.put(q - 0.3, { on: 'yuka', p, y: d, z: UP }, 0.8);
  };
  const E1 = hikaeru(E, KI, { oku: NEKASU });
  fukaku(E, C.marks.ogi + 2.6);
  // 戻られてから、顔を上げ、立って、また掃く
  const OKI = KAERU + 9.5;
  E.okiru(OKI, 1.1, 0.0);
  E.look(OKI + 0.5, 0.6, (q) => ({ to: kaoOf(T, q) }));
  E.miru(OKI + 2.0, 0.6, [HASHI[0], HASHI[1], 0.9]); // 庭師と目を合わせる
  E.look(OKI + 2.9, 0.4, [0.8, 0.2, 0]);
  const w1 = E.whereAt(OKI), tori = Nin.stage(w1, [-0.52, 0.03, 0.1]), nagasa = Nin.dirStage(w1, [0.05, 0, 1]);
  E.hand('R', OKI + 2.1, 0.7, nigiru('R', tori, nagasa, [Math.cos(w1.a), 0.2, -Math.sin(w1.a)]));
  E.trunk(OKI + 2.1, 0.6, { lean: 0.5, curl: 0.1, twist: -0.3 });
  houki.put(OKI + 2.85, { on: sageru(E) }, 0.8);
  E.hand('R', OKI + 2.85, 0.8, (q) => { const f = sageru(E)(q); return nigiru('R', f.p, f.y, [Math.cos(E.whereAt(q).a), 0, -Math.sin(E.whereAt(q).a)]); });
  t = E.tatsu(OKI + 3.0, { long: 1.5, hands: null });
  E.te('L', OKI + 3.0, 0.7, 'momo');
  t = modoru(t + 0.1, EA, a1);
  // 始めの姿（LEN の所）へつなぐ
  const T9 = LEN;
  if (t < T9 - 0.6) {
    const g = houkiOf(E, T9), [R, L] = houkiTe(g);
    houki.put(T9 - 0.62, { on: g }, 0.6);
    E.hand('R', T9 - 0.62, 0.6, R);
    E.hand('L', T9 - 0.62, 0.6, L);
    E.trunk(T9 - 0.62, 0.6, { lean: 0.17, curl: 0.07 });
    E.look(T9 - 0.62, 0.6, [0.05, 0.5, 0]);
  }

  // ================================================================ 梯子の上で、松を刈り込む者
  const NOBORI = 4, foot = dan(NOBORI), F0 = ue(foot + 0.12),
    F = new Nin({ x: F0[0], z: F0[1], a: MUKI, shisei: 'sugu', h: LOOK.ueki1.h ?? 1, yuka, haku: true, karada: { lean: 0.1, curl: 0.05 } });
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, p = ue(foot);
    F.ashi[s][0].to = { x: p[0] + k * 0.085 * Math.cos(MUKI), z: p[1] - k * 0.085 * Math.sin(MUKI), a: MUKI + k * 0.12 };
  }
  const hasami = new Mochi('karikomi', null, {}, F),
    // 刈る所（葉の棚のふち）を、右から左へ、5 つ。1 つに 3 度、鋏を入れる
    NERAI = [[-0.34, 2.72, 0.42], [-0.17, 2.8, 0.46], [0.02, 2.83, 0.47], [0.2, 2.8, 0.46], [0.34, 2.7, 0.42]].map(([x, y, z]) => [x, y - DAN * NOBORI, z]),
    HITOTSU = 1.05, // 1 度の開け閉め
    kiru = (t) => {
      // いまの刈る所と、鋏の開き
      const u = t / (HITOTSU * 4), n = ((Math.floor(u) % 8) + 8) % 8, j = [0, 1, 2, 3, 4, 3, 2, 1][n], j2 = [1, 2, 3, 4, 3, 2, 1, 0][n], f = (u - Math.floor(u)) * 4, go = smooth((f - 3.1) / 0.85), v = f < 3 ? f - Math.floor(f) : 0;
      return { p: NERAI[j].map((a, i) => lerp(a, NERAI[j2][i], go) + (i === 2 ? 0.02 * Math.sin(PI * v) : 0)), hiraki: f < 3 ? smooth(v / 0.4) * (1 - smooth((v - 0.55) / 0.22)) : 0.25 * Math.sin(PI * clamp((f - 3.1) / 0.85)) };
    },
    sakiOf = (t) => {
      const w = F.whereAt(t), q = kiru(t), d = unit([q.p[0] * 0.45, 0.82, 0.5]);
      return { p: Nin.stage(w, [q.p[0] - 0.18 * d[0], q.p[1] - 0.18 * d[1], q.p[2] - 0.18 * d[2]]), y: Nin.dirStage(w, d), z: Nin.dirStage(w, [0, -0.5, 0.86]), h: q.hiraki };
    },
    /** 両の手は、柄の先。side は右 −1・左 1。 */
    eTe = (frame, side) => (t) => {
      const f = frame(t), h = 0.26 * (f.h ?? 0), x = [f.y[1] * f.z[2] - f.y[2] * f.z[1], f.y[2] * f.z[0] - f.y[0] * f.z[2], f.y[0] * f.z[1] - f.y[1] * f.z[0]], // 鋏の左右（+x）
        a = side * (0.105 + h), p = f.p.map((v, i) => v - 0.36 * (Math.cos(a) * f.y[i]) + 0.36 * Math.sin(a) * x[i]), d = unit(f.p.map((v, i) => v - p[i]));
      return nigiru(side < 0 ? 'R' : 'L', p, d, x.map((v) => -side * v), x.map((v, i) => side * 0.75 * v - (i === 1 ? 0.75 : 0)));
    };
  hasami.shape = (t) => ({ hiraki: hasami.frame(t)?.h ?? 0 });
  hasami.keys[0].at = { on: sakiOf };
  F.keys.R[0].v = eTe(sakiOf, -1);
  F.keys.L[0].v = eTe(sakiOf, 1);
  F.keys.kao[0].v = (t) => ({ to: ((p) => [p[0], p[2], p[1] + 0.12])(sakiOf(t).p) });
  // 途中で 1 度、身を引いて、枝ぶりを見る
  const MIRU = 46;
  const saguru = (t) => { const w = F.whereAt(t); return { p: Nin.stage(w, [-0.02, 0.98, 0.36]), y: Nin.dirStage(w, unit([0.45, 0.62, 0.55])), z: Nin.dirStage(w, unit([0, -0.7, 0.7])), h: 0 }; };
  hasami.put(MIRU, { on: saguru }, 0.7);
  F.hand('R', MIRU, 0.7, eTe(saguru, -1));
  F.hand('L', MIRU, 0.7, eTe(saguru, 1));
  F.trunk(MIRU, 0.8, { lean: -0.05, curl: 0.02 });
  F.look(MIRU + 0.1, 0.6, [-0.35, -0.35, 0.12]);
  F.look(MIRU + 1.8, 0.8, [0.4, -0.3, -0.1]);
  hasami.put(MIRU + 3.9, { on: sakiOf }, 0.7);
  F.hand('R', MIRU + 3.9, 0.7, eTe(sakiOf, -1));
  F.hand('L', MIRU + 3.9, 0.7, eTe(sakiOf, 1));
  F.trunk(MIRU + 3.9, 0.7, { lean: 0.1, curl: 0.05 });
  F.look(MIRU + 3.9, 0.6, F.keys.kao[0].v);
  // ================================================================ 手伝い: 膝を突いて、落ちた松葉を笊へ
  const HIROI = { lean: 0.66, curl: 0.14 }, G0 = [HASHI[0] - 0.95, HASHI[1] + 0.95], ga = 0.95,
    G = new Nin({ x: G0[0], z: G0[1], a: ga, shisei: SEIZA, h: LOOK.ueki2.h, yuka: jimen, haku: true, karada: HIROI, kao: [0, 0.75, 0] }),
    zaru = new Mochi('zaru', { on: 'yuka', p: [G0[0] + 0.42 * Math.cos(ga) + 0.42 * Math.sin(ga), 0, G0[1] - 0.42 * Math.sin(ga) + 0.42 * Math.cos(ga)] }, { goods: 'na' }, G),
    chiri = new Mochi('matsuba', { on: 'yuka', p: [HASHI[0] + 0.35, 0.004, HASHI[1] + 0.75] }, { seed: 2 }, G),
    HIROU = 2.6;
  // 右の手で 2 度つまんで寄せ、笊へ放る。笊は左のわき
  const hirou = (t0) => (t) => {
      const u = ((t - t0) / HIROU) % 1, v = u < 0 ? u + 1 : u, n = Math.floor((t - t0) / HIROU), x = lerp(0.1 * Math.sin(n * 2.3), 0.1 * Math.sin((n + 1) * 2.3), smooth((v - 0.66) / 0.34)), // つまむ所は 1 度ごとに少し違う（手が戻る間に移る）
        a = [-0.2 + x, 0.04, 0.46], b = [-0.02 + x, 0.045, 0.45], c = [0.34, 0.24, 0.36],
        q = v < 0.3 ? a.map((p, i) => lerp(p, b[i], smooth(v / 0.3))) : v < 0.62 ? b.map((p, i) => lerp(p, c[i], smooth((v - 0.3) / 0.32)) + (i === 1 ? 0.12 * Math.sin((PI * (v - 0.3)) / 0.32) : 0)) : c.map((p, i) => lerp(p, a[i], smooth((v - 0.66) / 0.34)));
      return { p: q, f: [0.25, -0.75, 0.55], n: [0.45, -0.5, -0.6], hold: 'tsumami', free: true, pole: [-0.9, 0.1, -0.2] };
    },
    G_L = { p: [0.155, 0.33, 0.24], f: [-0.3, -0.3, 1], n: [-0.06, -1, -0.2], hold: 'hira', free: true, pole: [1, 0.1, -0.35] };
  G.keys.R[0].v = hirou(0);
  G.keys.L[0].v = G_L;
  // 鋏の音のほうを、ときどき見上げる
  for (const q of [17, 58]) {
    G.look(q, 0.6, (z) => ({ to: kaoOf(F, z) }));
    G.look(q + 2.4, 0.6, [0, 0.75, 0]);
    G.trunk(q - 0.1, 0.7, { lean: 0.3, curl: 0.06 });
    G.trunk(q + 2.4, 0.7, HIROI);
    G.te('R', q - 0.1, 0.6, 'hiza');
    G.hand('R', q + 2.5, 0.6, hirou(0));
  }
  // 縁の方に気づき、立って、梯子の者のすねを、軽くたたく
  G.look(KI + 0.2, 0.35, (q) => ({ to: kaoOf(T, q), max: 1.5 }));
  G.trunk(KI + 0.15, 0.4, { lean: 0.12, curl: 0.05 });
  G.brow(KI + 0.3, 0.2, 1);
  G.te('RL', KI + 0.2, 0.4, 'hiza');
  let g = G.tatsu(KI + 0.6, { long: 0.95 });
  const GT = [HASHI[0] - 0.42 - V[0] * 0.3, HASHI[1] + 0.32 - V[2] * 0.3];
  g = G.yuku(g - 0.1, [GT], { how: 'isogu', v: 1.3, step: 0.42, end: toward(GT, ue(0.4)) });
  const sune = (q) => { const f = F.footAt('L', q), p = [f.x - 0.02, f.y + 0.2 + 0.02 * Math.sin(q * 17), f.z - 0.03], w = G.whereAt(q), d = unit([p[0] - w.x, 0.05, p[2] - w.z]); return IRO([p[0] - 0.06 * d[0], p[1], p[2] - 0.06 * d[2]], d, [d[2], 0, -d[0]], 'hira', [-0.3, -0.9, 0]); };
  G.look(g - 0.5, 0.35, (q) => ({ to: kaoOf(F, q), max: 1.5 }));
  G.hand('R', g - 0.6, 0.7, sune);
  G.say(g - 0.1, g + 0.6, { big: 0.4, rate: 5 });
  const YOBU = g - 0.1;
  G.te('R', YOBU + 1.0, 0.6, 'waki');
  G.brow(YOBU + 1.4, 0.4, 0);
  const GZ = [HASHI[0] - 1.62, HASHI[1] + 0.42];
  g = G.turn(YOBU + 1.3, toward(GT, GZ), 0.5);
  g = G.yuku(g, [GZ], { how: 'isogu', v: 1.1, step: 0.4 });
  const G1 = hikaeru(G, g - 0.3);
  fukaku(G, C.marks.ogi + 2.45);
  // 手伝いに呼ばれて、下を見る → 縁を見る → 急いで、しかし音を立てずに下りる
  hasami.put(YOBU + 0.3, { on: saguru }, 0.5);
  F.hand('L', YOBU + 0.3, 0.5, eTe(saguru, 1));
  F.hand('R', YOBU + 0.3, 0.5, eTe(saguru, -1));
  F.trunk(YOBU + 0.3, 0.5, { lean: 0.08, curl: 0.04 });
  F.look(YOBU + 0.25, 0.4, [-0.9, 0.7, 0]);
  F.look(YOBU + 1.0, 0.45, (q) => ({ to: kaoOf(T, q), max: 1.35 }));
  F.brow(YOBU + 1.1, 0.2, 1);
  F.brow(YOBU + 2.4, 0.4, 0);
  // 鋏を右の手に提げ、左の手を梯子の段に掛けて下りる
  const tsukamu = (h) => { const p = ue(0.62 - NOBI * h); return IRO([p[0] + 0.12 * Math.cos(MUKI), h + 0.02 + jimen(HASHI[0], HASHI[1]), p[1] - 0.12 * Math.sin(MUKI)], [-0.8 * Math.cos(MUKI) + 0.5 * V[0], -0.1, 0.8 * Math.sin(MUKI) + 0.5 * V[2]], [V[0], 0.25, V[2]], 'kobushi', [0.6 * Math.cos(MUKI) - 0.3 * V[0], -0.8, -0.6 * Math.sin(MUKI) - 0.3 * V[2]]); },
    teSage = (y) => (t) => { const w = y.whereAt(t); return { p: Nin.stage(w, [-0.27, 0.5, 0.12]), y: Nin.dirStage(w, unit([-0.05, -1, 0.12])), z: Nin.dirStage(w, [0, 0.1, 1]), h: 0 }; };
  let s = YOBU + 1.7;
  hasami.put(s, { on: teSage(F) }, 0.6);
  F.hand('R', s, 0.6, (t0) => { const f = teSage(F)(t0); return nigiru('R', f.p.map((v, n) => v - 0.36 * f.y[n]), f.y, [Math.cos(F.whereAt(t0).a), 0, -Math.sin(F.whereAt(t0).a)]); });
  F.look(s, 0.5, [0, 0.75, 0]);
  s += 0.35;
  F.trunk(s, 0.4, F.todoku({ lean: 0.09, curl: 0.05 }));
  F.te('L', s, 0.4, 'waki');
  for (let n = NOBORI - 1; n >= 0; n--) {
    // 1 段に 2 足。体は、足に少し先立って下がる
    const u = 0.4, d = n ? dan(n) : dan(1) + 0.24, p = ue(d);
    for (const [k, side] of [[0, 'R'], [1, 'L']]) {
      const e = side === 'R' ? -1 : 1;
      F.place(s + k * u, u * 0.95, side, { x: p[0] + e * 0.085 * Math.cos(MUKI), z: p[1] - e * 0.085 * Math.sin(MUKI), a: MUKI + e * 0.12 }, { toe: 0.1, lift: 0.03 });
    }
    F.shift(s + 0.1, u * 1.9, ue(d + (n ? 0.12 : 0.02)), { feet: false });
    if (n) F.hand('L', s + u * 0.8, 0.35, tsukamu(Math.min(1.8, DAN * n + 1.0)));
    s += u * 2;
  }
  F.te('L', s - 0.3, 0.5, 'waki');
  // 2 足下がって向き直り、鋏を置いて、手を突く
  const FZ = [HASHI[0] - 1.35, HASHI[1] - 0.55];
  F.mae(s - 0.2, 0.4, 0.2);
  s = F.turn(s, toward([F.x, F.z], FZ), 0.6);
  s = F.yuku(s, [FZ], { te: null, how: 'isogu', v: 1.2, step: 0.42 });
  const F1 = hikaeru(F, s - 0.35, { oku: (q) => {
    const w = F.whereAt(q), p = Nin.stage(w, [-0.4, 0.02, 0.44]);
    hasami.put(q - 0.15, { on: 'yuka', p, y: Nin.dirStage(w, [0.1, 0, 1]), z: UP }, 0.7);
  } });
  fukaku(F, C.marks.ogi + 2.3);
  // ================================================================ 戻られたあと
  F.okiru(OKI + 0.4, 1.1, 0);
  G.okiru(OKI + 0.7, 1.1, 0);
  F.look(OKI + 0.9, 0.5, (q) => ({ to: kaoOf(T, q) }));
  F.look(OKI + 2.2, 0.5, (q) => ({ to: kaoOf(G, q) }));
  G.look(OKI + 2.0, 0.5, (q) => ({ to: kaoOf(F, q) }));
  // 額の汗を、手の甲でぬぐって、笑い合う
  F.hand('R', OKI + 2.5, 0.6, { p: [-0.055, 1.485, 0.155], f: [0.95, 0.15, 0.1], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  F.hand('R', OKI + 3.1, 0.5, { p: [-0.13, 1.47, 0.12], f: [0.9, 0.2, 0.3], n: [0.1, 0.1, 1], hold: 'hira', pole: [-0.9, -0.35, 0.1] });
  F.te('R', OKI + 3.7, 0.6, 'hiza');
  F.laugh(OKI + 3.0, OKI + 4.2, 0.35);
  G.laugh(OKI + 3.3, OKI + 4.4, 0.4);
  // 手伝いは、もとの所へ
  g = G.tatsu(OKI + 4.3, { long: 1.5 });
  g = G.turn(g, toward([G.x, G.z], G0), 0.6);
  g = G.yuku(g, [G0], { v: 0.8, step: 0.4, end: ga });
  g = G.suwaru(g, { long: 1.3, sabaki: false });
  G.trunk(g, 0.7, HIROI);
  G.look(g, 0.7, [0, 0.75, 0]);
  G.hand('L', g, 0.7, G_L);
  G.hand('R', g + 0.1, 0.7, hirou(LEN));
  // 刈る者は、鋏を取って、梯子へ
  s = OKI + 4.6;
  const wf = F.whereAt(s), fh = Nin.stage(wf, [-0.4, 0.02, 0.44]), fd = Nin.dirStage(wf, [0.1, 0, 1]);
  F.hand('R', s, 0.6, nigiru('R', fh.map((v, n) => v - 0.36 * fd[n] + (n === 1 ? 0.03 : 0)), fd, [Math.cos(wf.a), 0, -Math.sin(wf.a)]));
  F.trunk(s, 0.6, { lean: 0.72, curl: 0.12, twist: -0.3 });
  F.look(s, 0.5, [-0.5, 0.75, 0]);
  hasami.put(s + 0.65, { on: teSage(F) }, 0.7);
  F.hand('R', s + 0.65, 0.7, (t0) => { const f = teSage(F)(t0); return nigiru('R', f.p.map((v, n) => v - 0.36 * f.y[n]), f.y, [Math.cos(F.whereAt(t0).a), 0, -Math.sin(F.whereAt(t0).a)]); });
  s = F.tatsu(s + 0.8, { long: 1.4, hands: null });
  F.te('L', s - 1.0, 0.6, 'waki');
  const KIWA = ue(dan(1) + 0.26);
  s = F.turn(s, toward([F.x, F.z], KIWA), 0.6);
  s = F.yuku(s, [KIWA], { te: null, v: 0.95, step: 0.45, end: MUKI });
  F.look(s - 0.3, 0.5, [0, -0.1, 0]);
  F.hand('L', s, 0.45, tsukamu(1.05));
  F.trunk(s, 0.4, F.todoku({ lean: 0.09, curl: 0.05 }));
  for (let n = 1; n <= NOBORI; n++) {
    const u = 0.52, p = ue(dan(n));
    for (const [k, side] of [[0, 'R'], [1, 'L']]) {
      const e = side === 'R' ? -1 : 1;
      F.place(s + k * u, u * 0.95, side, { x: p[0] + e * 0.085 * Math.cos(MUKI), z: p[1] - e * 0.085 * Math.sin(MUKI), a: MUKI + e * 0.12 }, { toe: 0.1, lift: 0.04 });
    }
    F.shift(s + 0.12, u * 1.9, ue(dan(n) + 0.12), { feet: false });
    if (n < NOBORI) F.hand('L', s + u * 0.7, 0.4, tsukamu(Math.min(1.8, DAN * n + 1.05)));
    else F.te('L', s, 0.5, 'waki');
    s += u * 2;
  }
  // 鋏を構え直す
  hasami.put(s, { on: saguru }, 0.6);
  F.hand('R', s, 0.6, eTe(saguru, -1));
  F.hand('L', s, 0.6, eTe(saguru, 1));
  F.look(s, 0.5, [0, -0.3, 0]);
  const tsugi = (q) => { const f = kiru(q - LEN), w = F.whereAt(q), d = unit([f.p[0] * 0.45, 0.82, 0.5]); return { p: Nin.stage(w, [f.p[0] - 0.18 * d[0], f.p[1] - 0.18 * d[1], f.p[2] - 0.18 * d[2]]), y: Nin.dirStage(w, d), z: Nin.dirStage(w, [0, -0.5, 0.86]), h: f.hiraki }; };
  const KAMAE = Math.max(s + 0.8, LEN - 5);
  hasami.put(KAMAE, { on: tsugi }, 0.7);
  F.hand('R', KAMAE, 0.7, eTe(tsugi, -1));
  F.hand('L', KAMAE, 0.7, eTe(tsugi, 1));
  F.trunk(KAMAE, 0.7, { lean: 0.1, curl: 0.05 });
  F.look(KAMAE, 0.6, (q) => ({ to: ((p) => [p[0], p[2], p[1] + 0.12])(tsugi(q).p) }));

  Object.assign(C.who, { niwaban: E, ueki1: F, ueki2: G });
  C.things.push(houki, hasami, zaru, chiri, new Mochi('kyatatsu', { on: 'yuka', p: [HASHI[0], 0, HASHI[1]], z: [-V[0], 0, -V[2]] }, {}, G));
  Object.assign(C.marks, { kizuku: KI, hikae: [E1, F1, G1], okiru: OKI, noboru: s, kiru: (t0) => kiru(t0) });
  C.kakaru = { E: t, F: s, G: g }; // 仕事に返り終わる時刻（LEN より前であること）
  return C;
}
