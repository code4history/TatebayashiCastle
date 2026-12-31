// 草地の馬場の、引き馬（昼）: 口取りが、鞍を外した馬を引いて、輪をゆっくり回る。three.js に頼らない。
//
// もとにした記録: 秋元図の二の丸の「馬屋」と、その南の空き地（草地の馬場は、広さと並びからの見立て）。引いて歩かせて馬を慣らすのは、ふつうの馬の世話。だれが・何をしたかは演出。
// 筋（輪を 1 周する間）: 途中で馬が立ち止まり、首を上げて動かなくなる。口取りは縄を 2 度引き、あきらめて頭をかき、懐の菜を食べさせる。馬は機嫌を直して、また歩き出す。
import { Mochi, Nin, smooth, unit, wrap } from './people_shiro_goten_kata.js';
import { jimen } from './people_shiro_goten_ma.js';
import { Ayumi, wa } from './people_shiro_goten_michi.js';
import { restless, umaPoint } from './people_uma.js';

const TAU = 2 * Math.PI,
  jimenNo = (x, z) => (jimen.at ? jimen.at(x, z) : 0),
  hr = (t, a, b, e = 0.6) => smooth((t - a) / e) * smooth((b - t) / e);
export const LOOK = { kuchi: { seed: 1, gray: 0.2, cloth: 0x22303e, happi: 0xe0d8c4, hem: 0.36, suneiro: 0x2a3140, momo: 0x2a3140, sleeve: 0.1, sodeguchi: 0.14, obi: 0x6a5a3a, hakimono: 'waraji', wide: 1.02 } };
export const ORDER = ['kuchi'];
const memo = new WeakMap(),
  V = 0.95, // 歩く速さ（m/秒）
  YOKO = -0.62, // 口取りは、馬の右の前
  ATO = 1.26, // 馬の足もとの真ん中は、口取りより、これだけ後ろ
  TOMARU = 21; // 立ち止まる長さ（秒）
export const cast = (g) => memo.get(g.wa) ?? memo.set(g.wa, make(g)).get(g.wa);
function make(g) {
  const { road, S, L, len: LEN, stops: [{ s, t0: T0, t1: T1 }] } = wa(g.wa, { v: V, hajime: 8, tomaru: [{ s: g.tomaru, long: TOMARU }] }), HOHABA = L / Math.round(L / 1.42), S1 = s + L; // HOHABA は 1 完歩の長さ（1 周で、ちょうど何完歩か）
  const A = new Ayumi(road, S, { iki: false, aida: 0, yoko: () => YOKO, step: 0.5 }), TABERU = T0 + 13.2; // 菜を食べ始める
  // ---- 馬
  let last = null;
  /** 馬の所 [左, 前]・向きと、体の動き（people_uma.js の motion.uma と同じ値）。 */
  const uma = (t) => {
    if (last?.t === t) return last;
    const d = S.at(t) - ATO, [x, z] = road.at(d), a = road.at(d - 0.8), b = road.at(d + 0.9), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), c = road.at(d + 2.6), v = (S.at(t + 0.06) - S.at(t - 0.06)) / 0.12, go = smooth(v / 0.55), phase = d / HOHABA, cos = (n, at) => Math.cos(TAU * n * (phase - at)), idle = restless(t, 2.3, 0.9),
      iya = hr(t, T0 + 0.6, TABERU - 1.2, 0.8), kuu = hr(t, TABERU - 1.4, TABERU + 4.6, 0.9), kami = hr(t, TABERU, TABERU + 4.2, 0.4) * Math.sin(TAU * 1.5 * t), hipparu = hr(t, T0 + 3.2, T0 + 4.5, 0.35) + hr(t, T0 + 5.4, T0 + 6.7, 0.35);
    return (last = {
      t, x, z, yaw,
      u: {
        phase, bound: HOHABA, w: [1, 0, 0], lead: 1, go,
        y: go * 0.011 * cos(2, 0.05), pitch: go * 0.011 * cos(2, 0.2),
        nod: go * 0.05 * cos(2, 0.38) + (1 - go) * 0.05 * Math.sin(t * 1.3) - 0.2 * iya + 0.1 * hipparu + 0.14 * kuu + 0.03 * kami,
        turn: go * Math.max(-0.35, Math.min(0.35, 0.8 * wrap(Math.atan2(c[0] - x, c[1] - z) - yaw))) + 0.16 * iya - 0.2 * kuu - 0.05 * hipparu, // いやがって、よそを向く・菜のほうへ向く
        shake: (1 - go) * (0.22 * hr(t, T0 + 7.0, T0 + 7.8, 0.2) * Math.sin(TAU * 5.5 * t)),
        tail: (1 - go) * idle.tail + go * 0.16 * Math.sin(TAU * phase),
        fly: 0.12 * go, breath: Math.sin((TAU * Math.round(LEN / 3.6) * t) / LEN),
      },
    });
  };
  /** 馬の体の点（馬の座標）→ 組の座標。 */
  const ten = (t, p) => { const q = uma(t), [x, y, z] = umaPoint(q.u, p), s = Math.sin(q.yaw), c = Math.cos(q.yaw); return [q.x + x * c + z * s, jimenNo(q.x, q.z) + y, q.z - x * s + z * c]; };
  const d0 = s, [x0, z0] = A.at(d0), y = new Nin({ x: x0, z: z0, a: A.muki(d0), shisei: 'sugu', h: 1, yuka: jimenNo, haku: true, karada: { lean: 0.05, curl: 0.05 }, kao: [0, 0.04, 0] }), things = [],
    /** 轡の下の縄を短く持つ、左の手。 */
    KUTSUWA = { p: [0.29, 1.1, 0.08], f: [0.45, 0.25, -0.1], n: [0.1, -0.5, 0.85], hold: 'kobushi', pole: [0.8, -0.7, -0.3] }, NAWA = { p: [-0.21, 0.86, 0.12], f: [0.1, -0.7, 0.6], n: [0.9, 0, 0.1], hold: 'kobushi', pole: [-0.9, -0.3, -0.5] };
  const horse = new Mochi('hikiuma', { on: (t) => { const q = uma(t); return { p: [q.x, jimenNo(q.x, q.z), q.z], y: [0, 1, 0], z: [Math.sin(q.yaw), 0, Math.cos(q.yaw)] }; } }, { seed: g.ke ?? 1 }, y);
  horse.shape = (t) => uma(t).u;
  const nawa = new Mochi('himo', { on: () => ({ p: [0, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }) }, {}, y);
  // 轡 → 左の手 → たるんで、右の手
  nawa.shape = (t) => { const q = y.core(t), l = Nin.stage(q.where, q.L.p), r = Nin.stage(q.where, q.R.p), b = ten(t, [-0.121, 1.437, 1.08]), m = l.map((v, i) => (v + r[i]) / 2 - (i === 1 ? 0.16 : 0)); return [b, l, m, r]; };
  y.keys.L[0].v = KUTSUWA;
  y.keys.R[0].v = NAWA;
  things.push(horse, nawa);
  y.trunk(T1 - LEN - 0.6, 0.45, y.todoku({ lean: 0.05, curl: 0.05 }));
  // ---- 歩く: ときどき、振り返って馬を見る・声を掛ける
  A.aruku(y, d0, S1, T1 - LEN - 0.5, T0 + 0.5);
  const miru = (t, long) => (y.look(t, 0.6, [0.95, -0.14, 0]), y.look(t + long, 0.7, [0, 0.05, 0]));
  miru(4, 1.6);
  miru(T0 * 0.45, 2.4);
  y.say(T0 * 0.45 + 0.6, T0 * 0.45 + 2.2, { big: 0.4 });
  miru(T0 * 0.8, 1.4);
  // ---- 動かない
  const a0 = y.a, home = [y.x, y.z];
  y.look(T0 + 0.4, 0.4, [0.9, -0.1, 0]);
  y.trunk(T0 + 0.5, 0.4, { lean: -0.04, curl: 0.02, twist: 0.25 });
  let t = y.turn(T0 + 1.0, a0 + 2.35, 1.1); // 馬の顔と向かい合う
  const KAO = (u) => ({ to: ten(u, [-0.1, 1.5, 0.98]), max: 1.1 });
  y.look(T0 + 1.4, 0.6, KAO);
  y.trunk(T0 + 1.2, 0.7, { lean: 0.05, curl: 0.04, twist: 0 });
  const RYO = (k) => ({ p: [k * 0.05 - 0.02, 1.04, 0.36 + 0.03 * k], f: [-k * 0.5, 0.2, 0.8], n: [0.1, -0.8, 0.4], hold: 'kobushi', pole: [k * 0.9, -0.7, 0] });
  y.hand('L', T0 + 1.2, 0.8, RYO(1));
  y.hand('R', T0 + 1.6, 0.7, RYO(-1));
  // 1 歩さがって、ぐい、ぐいと引く
  const SAGARU = [home[0] - 0.34 * Math.sin(y.a), home[1] - 0.34 * Math.cos(y.a)];
  y.walk(T0 + 2.0, [SAGARU], { v: 0.5, step: 0.2, face: y.a });
  for (const u of [T0 + 3.1, T0 + 5.3]) {
    y.trunk(u, 0.4, { lean: -0.2, curl: -0.02 });
    y.pose(u, 0.4, { hip: [0, 0.75, -0.13], pelvis: -0.1 });
    y.hand('RL', u, 0.35, { ...RYO(-1), p: [-0.05, 1.02, 0.42] });
    y.trunk(u + 1.3, 0.5, { lean: 0.05, curl: 0.05 });
    y.pose(u + 1.3, 0.5, 'sugu');
  }
  y.say(T0 + 3.3, T0 + 4.3, { big: 0.7 });
  y.say(T0 + 5.5, T0 + 6.5, { big: 0.8 });
  // 首をぶるっと振られて、あきらめる: 頭をかいて、あたりを見る
  y.trunk(T0 + 7.1, 0.4, { lean: -0.1, curl: 0.0 });
  y.trunk(T0 + 8.0, 0.7, { lean: 0.03, curl: 0.09 });
  y.hand('L', T0 + 7.6, 0.6, { p: [0.17, 0.98, 0.26], f: [0.1, 0.1, 1], n: [-0.5, -0.8, 0], hold: 'kobushi', pole: [0.9, -0.6, 0] });
  y.hand('R', T0 + 8.0, 0.6, (u) => ({ p: [-0.13, 1.63 + 0.018 * Math.sin(u * 13), -0.02], f: [0.6, 0.35, -0.5], n: [0.6, -0.6, 0.3], hold: 'tsumami', pole: [-0.95, 0.3, 0] }));
  y.look(T0 + 8.2, 0.7, [-0.75, -0.04, 0.08]);
  y.look(T0 + 9.6, 0.7, [0.55, 0.0, 0.08]);
  // 懐の菜を出して、口もとへ
  const na = new Mochi('na', null, {}, y);
  things.push(na);
  y.look(T0 + 10.5, 0.4, [0, 0.42, 0]);
  y.hand('R', T0 + 10.4, 0.6, { p: [0.0, 1.13, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
  na.put(T0 + 11.1, { on: (u) => { const q = y.core(u), p = Nin.stage(q.where, q.R.p); return { p, y: Nin.dirStage(q.where, unit([0.2, 0.75, 0.6])), z: Nin.dirStage(q.where, [0, -0.6, 0.75]) }; } });
  const KUCHI = (u) => { const p = ten(u, [-0.03, 1.3, 1.2]), q = y.whereAt(u), d = [p[0] - q.x, 0, p[2] - q.z], l = Math.hypot(d[0], d[2]); return { stage: true, p: [p[0] - (0.07 * d[0]) / l, p[1] - 0.09, p[2] - (0.07 * d[2]) / l], f: [d[0] / l, 0.25, d[2] / l], n: [0, 0.9, 0], hold: 'hira' }; };
  y.hand('R', T0 + 11.3, 0.9, { p: [-0.12, 1.24, 0.38], f: [0.1, 0.5, 0.85], n: [0.6, 0.3, -0.5], hold: 'kobushi', pole: [-0.9, -0.6, 0] });
  y.look(T0 + 11.2, 0.6, KAO);
  y.trunk(T0 + 11.4, 0.6, { lean: 0.1, curl: 0.05 });
  y.walk(TABERU - 2.4, [home], { v: 0.5, step: 0.2, face: y.a });
  y.hand('R', TABERU - 1.0, 0.9, KUCHI);
  y.trunk(TABERU - 1.0, 0.8, { lean: 0.2, curl: 0.06 });
  na.put(TABERU + 3.6, null);
  y.laugh(TABERU + 1.2, TABERU + 3.4, 0.6);
  // 鼻づらをなでて、歩き出す
  y.hand('R', TABERU + 3.9, 0.7, (u) => { const p = ten(u, [-0.115, 1.47 + 0.05 * Math.sin(u * 4.2), 0.98]); return { stage: true, p, f: Nin.dirStage(y.whereAt(u), [0.3, 0.45, 0.8]), n: Nin.dirStage(y.whereAt(u), [0.4, -0.1, 0.9]), hold: 'hira' }; });
  y.say(TABERU + 4.2, TABERU + 5.6, { big: 0.45 });
  t = T1 - 2.0;
  y.hand('R', t - 0.6, 0.7, NAWA);
  y.hand('L', t - 0.4, 0.8, KUTSUWA);
  y.trunk(t - 0.4, 0.7, y.todoku({ lean: 0.05, curl: 0.05 }));
  t = y.turn(t, a0, 1.1);
  y.look(t - 0.6, 0.6, [0.5, -0.05, 0]);
  A.aruku(y, S1, S1 + L, T1 - 0.5, T0 + LEN + 0.5);
  y.look(t + 1.4, 0.6, [0, 0.05, 0]);
  miru(T1 + (LEN - T1) * 0.35, 1.6);
  miru(T1 + (LEN - T1) * 0.7, 2.0);
  for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of things) m.keys.sort((p, q) => p.t - q.t);

  return { who: { kuchi: y }, things, len: LEN, marks: { T0, TABERU, T1 } };
}
/** 夕立のとき（people_shiro_goten_ame.js）: 馬のそばを離れず、笠をかぶって回り続ける。 */
export const ame = { kasa: () => () => 1 };
