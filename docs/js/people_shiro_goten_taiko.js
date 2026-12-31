// 太鼓櫓の、時の太鼓を打つ者 1 人（昼）。three.js に頼らない。
//
// もとにした記録: 「太鼓櫓」（秋元図・絵馬）。時の数の打ち方は、江戸のふつうの習い（はじめに捨て太鼓を 3 つ、間をおいて、時の数）から置いた推定。香盤の線香で時を計るのも、ふつうの習いから。館林の打ち方を書いた物は見つかっていない。
// 筋（126 秒）: 香盤をのぞいて時を知り、ばちを取り、息をととのえて、捨て太鼓を 3 つ、四つ時の数を 4 つ。余韻を聞いてから、ばちを納め、線香をつぎ、窓から外をながめる。
import { KIZA, Mochi, Nin, SEIZA, nigiru, smooth, unit } from './people_shiro_goten_kata.js';

export const LOOK = { uchite: { seed: 3, gray: 0.25, cloth: 0x3a4250, lower: 0x54564c, hem: 0.6, suneiro: 0x3a4048, sleeve: 0.12, sodeguchi: 0.16, sho: true, tabi: 0x3a4a5e, uchi: true, wide: 1.05, fat: 1.05 } };
export const ORDER = ['uchite'];
const memo = new WeakMap(), PI = Math.PI;
export const cast = (g) => memo.get(g.heya) ?? memo.set(g.heya, make(g)).get(g.heya);
/** 太鼓のまん中（櫓の座標。+z が正面の窓）と、面の半径。 */
const TAIKO = [0, 0.62, 0.36], R = 0.29;
/** 打つ時刻。捨て太鼓 3 つ・間・時の数 4 つ。 */
export const UTSU = [24, 25.3, 26.6, 31.2, 35.4, 39.4, 43.2];
function make(g) {
  const [taka, haba] = g.heya, LEN = 126, y = new Nin({ x: 0, z: -0.42, a: 0, shisei: 'seiza', h: 1, yuka: () => taka, karada: { lean: 0.05, curl: 0.03 }, kao: [0, 0.05, 0] }), things = [], put = (kind, p, z, opt) => { const m = new Mochi(kind, p && { on: 'yuka', p: [p[0], taka + p[1], p[2]], z }, opt, y); things.push(m); return m; }, st = (p, f, n, hold = 'hira') => ({ stage: true, p: [p[0], taka + p[1], p[2]], f, n, hold });
  const taiko = put('odaiko', [TAIKO[0], 0, TAIKO[2]], [0, 0, 1], {}), KO = [0.74, 0, -0.42], BA = [-0.52, 0.04, -0.12];
  taiko.shape = (t) => { const q = UTSU.filter((u) => u <= t).at(-1); return { hibiki: q === undefined ? 0 : Math.exp(-(t - q) * 2.2) * Math.sin((t - q) * 60) }; };
  put('koban', KO, [-1, 0, 0], {});
  const kemuri = put('kemuri', [KO[0], 0.3, KO[2]], [0, 0, 1], { r: 0.26 });
  kemuri.shape = (t) => ({ t: t * 0.8, koi: 0.35, hiro: 0.15 });
  // ---- ばち
  const bachi = [-1, 1].map((k) => { const m = put('bachi', [BA[0] + 0.03 * k, BA[1], BA[2]], [0.1, 0, 1], {}); return { k, m }; });
  const OKU = (k) => ({ on: 'yuka', p: [BA[0] + 0.03 * k, taka + BA[1], BA[2]], z: [0.1, 0, 1] });
  /** ばちを持つ手（胸の座標）と、その向き。KAMAE は構え、AGE は振り上げ、ATE は面に当たる所。 */
  const KAMAE = (k) => ({ p: [k * 0.2, 1.02, 0.3], d: unit([-k * 0.25, 0.25, 0.95]) }), AGE = (k) => ({ p: [k * 0.26, 1.47, 0.12], d: unit([-k * 0.1, 0.95, -0.2]) }), ATE = (k) => ({ p: [k * 0.13, 1.09, 0.36], d: unit([-k * 0.22, -0.12, 0.97]) }), ORO = (k) => ({ p: [k * 0.15, 0.72, 0.28], d: unit([-k * 0.3, -0.1, 0.95]) });
  const keys = { [-1]: [[0, ORO(-1)]], 1: [[0, ORO(1)]] };
  const sugata = (k, t) => { const l = keys[k]; let i = 0; while (i < l.length - 1 && l[i + 1][0] <= t) i++; const [t0, a] = l[i], n = l[i + 1]; if (!n) return a; const w = (n[2] ?? smooth)((t - t0) / (n[0] - t0)); return { p: a.p.map((v, j) => v + (n[1].p[j] - v) * w), d: unit(a.d.map((v, j) => v + (n[1].d[j] - v) * w)) }; };
  const teNo = (k) => (t) => { const q = sugata(k, t); return { ...nigiru(k < 0 ? 'R' : 'L', q.p, q.d, [-k * 0.55, -0.7, 0], [k * 0.95, -0.35, -0.1]), stage: false }; },
    bachiNo = (k) => (t) => { const q = sugata(k, t), { chest: c, where: w } = y.muneAt(t); return { p: Nin.stage(w, c.point(q.p)), z: Nin.dirStage(w, c.dir(q.d)), y: Nin.dirStage(w, c.dir([0, 1, 0])) }; };
  // ================================================================ 香盤をのぞいて、時を知る
  let t = 1.0;
  y.look(t, 0.7, [0.95, 0.4, 0]);
  y.trunk(t, 0.9, { lean: 0.3, curl: 0.08, twist: 0.6 });
  y.look(t + 3.4, 0.3, [0.9, 0.55, 0]);
  y.look(t + 3.8, 0.5, [0.5, 0.0, 0]);
  y.brow(t + 3.4, 0.3, 0.6);
  y.trunk(t + 4.0, 0.8, { lean: 0.05, curl: 0.03, twist: 0 });
  y.look(t + 4.4, 0.6, [0, 0.05, 0]);
  y.brow(t + 5, 0.5, 0);
  // 膝を立てて、ばちを取る
  t = 7;
  y.look(t, 0.6, [-0.6, 0.6, 0]);
  y.trunk(t, 0.8, { lean: 0.92, curl: 0.14, twist: -0.5 });
  y.hand('R', t, 0.8, st([BA[0] - 0.03, 0.06, BA[2] - 0.16], [-0.2, -0.7, 0.7], [0, -0.7, -0.7], 'kobushi'));
  y.hand('L', t, 0.8, st([BA[0] + 0.05, 0.07, BA[2] - 0.1], [-0.5, -0.7, 0.5], [0, -0.7, -0.7], 'kobushi'));
  for (const { k, m } of bachi) (m.put(t + 0.85, { on: bachiNo(k) }, 0.3), (keys[k] = [[t + 0.8, ORO(k)], [t + 12.2, ORO(k)]]));
  y.hand('R', t + 0.95, 0.8, teNo(-1));
  y.hand('L', t + 0.95, 0.8, teNo(1));
  y.trunk(t + 1.0, 0.9, { lean: 0.03, curl: 0.0, twist: 0 });
  y.look(t + 1.1, 0.7, [0, 0.12, 0]);
  // 腰を上げ、膝を開き、一礼して、息を吸う
  y.pose(t + 2.6, 0.8, KIZA);
  y.trunk(t + 4.0, 0.9, { lean: 0.4, curl: 0.05 }, { ease: smooth });
  y.look(t + 4.0, 0.8, [0, 0.4, 0]);
  y.trunk(t + 6.0, 1.0, { lean: 0.02, curl: 0.0 }, { ease: smooth });
  y.look(t + 6.0, 0.9, [0, 0.08, 0]);
  y.lids(t + 8.2, 0.7, 1);
  y.trunk(t + 9, 1.4, { lean: -0.05, curl: -0.03 }); // 息を吸う
  y.lids(t + 11.2, 0.4, 0);
  // ================================================================ 打つ: 右・左・右 …。最後の 1 打ちは、両手で
  for (const k of [-1, 1]) keys[k].push([20.4, KAMAE(k)]);
  UTSU.forEach((u, i) => {
    const slow = i > 2, up = slow ? 1.5 : 0.62, last = i === UTSU.length - 1, use = last ? [-1, 1] : [i % 2 ? 1 : -1];
    for (const k of use) {
      const l = keys[k];
      if (l.at(-1)[0] < u - up - 0.35) l.push([u - up - 0.3, l.at(-1)[1]]);
      l.push([u - (slow ? 0.42 : 0.2), AGE(k)], [u - (slow ? 0.18 : 0.12), AGE(k)], [u, ATE(k), (x) => Math.max(0, Math.min(1, x)) ** 1.9], [u + 0.1, { p: ATE(k).p.map((v, j) => v + (j === 1 ? 0.03 : j === 2 ? -0.03 : 0)), d: ATE(k).d }], [u + (slow ? 1.1 : 0.55), KAMAE(k)]);
    }
    const s = last ? 0 : use[0];
    y.trunk(u - up * 0.8, up * 0.6, { lean: -0.05, curl: -0.03, twist: s * 0.16 });
    y.trunk(u - 0.14, 0.18, { lean: 0.16, curl: 0.06, twist: -s * 0.12 }, { ease: (x) => x * x });
    y.trunk(u + 0.4, slow ? 1.2 : 0.4, { lean: 0.03, curl: 0.0, twist: 0 });
  });
  // 余韻を聞く
  const E = UTSU.at(-1);
  for (const k of [-1, 1]) keys[k].push([E + 3.0, KAMAE(k)], [E + 4.4, ORO(k)]);
  y.look(E + 1.2, 1.0, [0.18, -0.06, 0.1]);
  y.lids(E + 1.4, 0.7, 0.8);
  y.lids(E + 4.6, 0.6, 0);
  y.look(E + 5, 0.8, [0, 0.08, 0]);
  y.pose(E + 6, 0.8, SEIZA);
  y.trunk(E + 7.2, 0.9, { lean: 0.42, curl: 0.05 }, { ease: smooth });
  y.look(E + 7.2, 0.8, [0, 0.4, 0]);
  y.trunk(E + 9, 1.0, { lean: 0.05, curl: 0.03 }, { ease: smooth });
  y.look(E + 9, 0.9, [0, 0.05, 0]);
  // ばちを納める
  t = E + 11;
  y.look(t, 0.6, [-0.6, 0.6, 0]);
  y.trunk(t, 0.8, { lean: 0.92, curl: 0.14, twist: -0.5 });
  y.hand('R', t, 0.8, st([BA[0] - 0.03, 0.06, BA[2] - 0.16], [-0.2, -0.7, 0.7], [0, -0.7, -0.7], 'kobushi'));
  y.hand('L', t, 0.8, st([BA[0] + 0.05, 0.07, BA[2] - 0.1], [-0.5, -0.7, 0.5], [0, -0.7, -0.7], 'kobushi'));
  for (const { k, m } of bachi) m.put(t + 0.55, OKU(k), 0.3);
  y.te('RL', t + 1.1, 0.8, 'hiza');
  y.trunk(t + 1.1, 0.9, { lean: 0.05, curl: 0.03, twist: 0 });
  y.look(t + 1.3, 0.7, [0, 0.05, 0]);
  // ================================================================ 香盤に線香をつぐ
  t += 5;
  const SEN = [KO[0], 0.24, KO[2]], sen = put('senko', null, null, {});
  y.turn(t, 0.95, 0.9);
  y.trunk(t + 0.6, 0.9, { lean: 0.86, curl: 0.12 });
  y.look(t + 0.6, 0.7, [0.3, 0.55, 0]);
  y.hand('R', t + 0.6, 0.6, { p: [0.0, 1.13, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
  sen.put(t + 1.3, { on: (u) => { const q = y.core(u); return { p: Nin.stage(q.where, q.R.p), y: [0, 1, 0], z: [0, 0, 1] }; } });
  y.hand('R', t + 1.4, 1.0, st([SEN[0] - 0.06, SEN[1] + 0.12, SEN[2] + 0.04], [0.75, -0.6, -0.2], [0.2, -0.4, 0.8], 'tsumami'));
  y.hand('R', t + 2.6, 0.9, st([SEN[0] - 0.05, SEN[1] + 0.06, SEN[2] + 0.02], [0.75, -0.6, -0.2], [0.2, -0.4, 0.8], 'tsumami'));
  sen.put(t + 3.8, null);
  y.te('R', t + 4.0, 0.9, 'hiza');
  y.trunk(t + 4.0, 0.9, { lean: 0.05, curl: 0.03 });
  y.look(t + 5.0, 0.7, [0.3, 0.2, 0]);
  // ================================================================ 膝で横の窓へ寄り、敷居に手を置いて、外をながめる（天井が低いので、立たない）
  t += 6.4;
  const W = haba / 2 - 0.62;
  let s = y.turn(t, PI / 2, 0.8);
  s = y.shikko(s + 0.1, [W, -0.5]);
  y.pose(s, 0.7, SEIZA);
  y.trunk(s, 0.8, { lean: 0.26, curl: 0.07 });
  for (const [k, sd] of [[-1, 'R'], [1, 'L']]) y.hand(sd, s + 0.1, 0.7, st([haba / 2 - 0.05, 0.25, -0.5 - k * 0.2], [1, -0.1, k * 0.2], [0, -1, 0]));
  y.look(s, 0.8, [0.4, 0.06, 0]);
  y.look(s + 3.5, 1.6, [-0.5, 0.08, 0]);
  y.look(s + 7.4, 1.0, [0.1, 0.24, 0]); // 下を通る人を見る
  y.look(s + 10.4, 0.8, [0.1, 0.02, 0]);
  y.te('RL', s + 11, 0.7, 'hiza');
  y.trunk(s + 11, 0.8, { lean: 0.05, curl: 0.03 });
  s = y.turn(s + 12, -PI / 2, 1.0);
  s = y.shikko(s + 0.1, [0, -0.42]);
  s = y.turn(s + 0.1, 0, 0.9);
  y.pose(s, 0.5, SEIZA);
  y.look(s, 0.7, [0, 0.05, 0]);
  y.lids(s + 4, 1.2, 0.75);
  y.trunk(s + 4, 1.6, { lean: 0.1, curl: 0.09 });
  y.lids(LEN - 2.2, 0.4, 0);
  y.trunk(LEN - 2.2, 0.7, { lean: 0.05, curl: 0.03 });
  y.look(LEN - 2, 0.7, [0, 0.05, 0]);
  for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const k of [-1, 1]) keys[k].sort((p, q) => p[0] - q[0]);
  for (const m of things) m.keys.sort((p, q) => p.t - q.t);

  return { who: { uchite: y }, things, len: LEN, marks: { UTSU, E, s } };
}
