// 御殿の役所の部屋（昼）: 家老部屋の寄合・勘定奉行役所の算盤・用所の書役・渡り廊下を文箱を捧げて行く小使。three.js に頼らない。
//
// もとにした記録: 部屋の名は二の丸の間取図（家老部屋・家老部屋 二ノ間・用所・勘定奉行役所・廊下・入側）、年寄の顔ぶれは弘化 5 年の武鑑。だれが・何をしていたかは演出。
import { KIZA, Mochi, Nin, kaoOf, nigiru, smooth, te, unit } from './people_shiro_goten_kata.js';
import { kakimono } from './people_shiro_goten_kaku.js';
import { ma, yukaOf } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';

const PI = Math.PI,
  HIGASHI = PI / 2,
  NISHI = -PI / 2,
  HOKU = PI,
  T_ = 0.735, // 畳の高さ
  HIZA = te('hiza'),
  KATAGINU = { sho: true, ogi: true, tabi: 0xe9e5da, uchi: true },
  KOZUKAI = { cloth: 0x4a4638, lower: 0x4c5048, hem: 0.62, suneiro: 0x3a4048, sleeve: 0.24, sodeguchi: 0.05, tabi: 0x3a4a5e, uchi: true };
const naraberu = (who, things) => {
  for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of things) (m.keys.sort((p, q) => p.t - q.t), m.opens.sort((p, q) => p.t - q.t));
};
const oku = (kind, p, z, opt, owner) => new Mochi(kind, { on: 'yuka', p, z }, opt, owner),
  suwari = (look, [x, z], a, yuka, o = {}) => new Nin({ x, z, a, shisei: 'seiza', h: look.h ?? 1, yuka, ...o }),
  mune = (y, p, dirY, dirZ) => (t) => { const { chest: c, where: w } = y.muneAt(t); return { p: Nin.stage(w, c.point(p)), y: Nin.dirStage(w, c.dir(dirY)), z: Nin.dirStage(w, c.dir(dirZ)) }; },
  miru = (y, t, to, long = 0.6, o = {}) => y.look(t, long, (s) => ({ to: kaoOf(to, s), max: 1.2, ...o })),
  /** 両手の間に持つ物（盆・文箱・束）。 */
  ryote = (y, up = 0.0, mae = 0.03) => (t) => { const q = y.core(t), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p), d = Nin.dirStage(q.where, [0, 0, 1]); return { p: [0, 1, 2].map((i) => (a[i] + b[i]) / 2 + (i === 1 ? up : 0) + mae * d[i]), y: [0, 1, 0], z: d }; },
  /** 物を両手で持つ手（幅 w の物を、低い所で）。 */
  HAKOBU = (w = 0.14, high = 1.05, mae = 0.3) => ({ p: [-w, high, mae], f: [0.2, 0.02, 1], n: [0.75, 0.65, -0.1], hold: 'hira', pole: [-0.8, -0.75, 0] }),
  /** 目八分に捧げる。 */
  SASAGE = (w = 0.13) => HAKOBU(w, 1.24, 0.35);

// ================================================================ 家老部屋（84 秒）
/** 筋: 年寄 2 人が、絵図をはさんで向き合い、扇の先で示し合う。小使が炭（夏は茶）を持って来ると、口をつぐみ、下がるのを待って、また顔を寄せる。やがて、うなずき合って、決まる。 */
export const karo = (() => {
  // 組の座標は、間取図に対して 90 度回してある（+z が図の西・+x が図の南）。南の二ノ間ごしに見る人から、2 人の横顔が見えるように
  const O = [36.25, 41], LEN = 84;
  const LOOK = {
    ue: { seed: 0, gray: 0.8, cloth: 0x3e3a34, kataginu: 0x4a4854, lower: 0x4a4854, ...KATAGINU, mon: true, wide: 1.05, fat: 1.05 },
    shita: { seed: 4, gray: 0.4, cloth: 0x37404a, kataginu: 0x5a5344, lower: 0x5a5344, ...KATAGINU, mon: true, h: 0.98 },
    sumi: { seed: 3, ...KOZUKAI },
    cha: { seed: 5, ...KOZUKAI, cloth: 0x3f4a4c },
  };
  let C = null;
  const make = () => {
    const yuka = () => T_, who = {}, things = [], a = (who.ue = suwari(LOOK.ue, [0.05, -0.82], 0, yuka)), b = (who.shita = suwari(LOOK.shita, [-0.02, 0.84], HOKU, yuka));
    const EZU = [0.02, T_ + 0.002, 0.0];
    things.push(oku('kami', EZU, [0, 0, 1], { w: 0.74, l: 0.5, gyo: 6, iro: 0xe3d6b4, seed: 11 }, a), oku('kami', [0.62, T_ + 0.002, -0.16], [0.2, 0, 1], { w: 0.4, l: 0.17, gyo: 10, seed: 4 }, a), oku('fubako', [0.72, T_, 0.24], [0.1, 0, 1], {}, b), oku('tabakobon', [0.78, T_, 0.72], [-1, 0, 0], { seed: 2 }, b));
    for (const m of things) m.shape ??= m.kind === 'kami' ? () => 1 : null;
    const HIBACHI = [-1.12, T_, 0.02], hibachi = oku('hibachi', HIBACHI, [1, 0, 0], { seed: 1 }, a);
    hibachi.toki = ['aki', 'fuyu', 'yuki', 'haru'];
    things.push(hibachi);
    // ---- 扇
    const ogi = (y, seed) => { const m = new Mochi('ogi', null, { seed }, y); things.push(m); return m; }, oa = ogi(a, 0), ob = ogi(b, 1);
    /** 扇の先で、絵図の点を指す。 */
    const sasu = (y, m, t, long, pt) => {
      const saki = (u) => { const p = pt(u); return [p[0], T_ + 0.03 + 0.01 * Math.sin(u * 3), p[1]]; }, d = (u) => { const w = y.whereAt(u), h = Nin.stage(w, [-0.17, 0.5, 0.34]), s = saki(u); return unit([s[0] - h[0], s[1] - h[1], s[2] - h[2]]); },
        teNo = (u) => { const s = saki(u), e = d(u); return s.map((v, i) => v - 0.29 * e[i]); };
      m.put(t, { on: (u) => ({ p: teNo(u), y: d(u), z: [0, 1, 0] }) }, 0.5);
      y.hand('R', t, long, (u) => nigiru('R', teNo(u), d(u), [Math.cos(y.whereAt(u).a) * 0.8, -0.4, -Math.sin(y.whereAt(u).a) * 0.8]));
    };
    /** 帯から扇を抜く・差す。 */
    const nuku = (y, m, t, on) => {
      const OBI = { p: [-0.06, 1.0, 0.18], f: [0.5, -0.5, -0.1], n: [0.4, 0, -1], hold: 'tsumami', pole: [-0.95, -0.4, 0] };
      y.hand('R', t, 0.5, OBI);
      y.nugu(t + 0.5, 'ogi', on);
      m.put(t + 0.5, on ? { on: 'R', who: y } : null);
    };
    // ---- 顔を寄せて、示し合う
    let t = 1.0;
    a.trunk(t, 1.0, { lean: 0.52, curl: 0.12 });
    a.look(t, 0.8, [0, 0.5, 0]);
    b.trunk(t + 0.6, 1.0, { lean: 0.52, curl: 0.12 });
    b.look(t + 0.5, 0.8, [0, 0.5, 0]);
    nuku(a, oa, t + 0.4, true);
    const KAWA = (u) => [0.24 - 0.42 * smooth((u - 3.4) / 3.2), -0.06 + 0.1 * smooth((u - 3.4) / 3.2)];
    sasu(a, oa, t + 1.3, 0.8, KAWA);
    a.say(t + 2.4, t + 6.6, { big: 0.4 });
    miru(b, t + 4.6, a);
    b.look(t + 5.6, 0.6, [0, 0.5, 0]);
    // b が、首をかしげ、別の所を指す
    t = 8.4;
    b.look(t, 0.7, [0.05, 0.42, 0.14]);
    b.hand('L', t, 0.7, { p: [0.03, 1.33, 0.165], f: [-0.75, 0.45, -0.1], n: [-0.2, 0.1, -1], hold: 'tsumami', pole: [0.95, -0.55, 0.1] });
    b.te('L', t + 2.4, 0.7, 'hiza');
    nuku(b, ob, t + 1.6, true);
    sasu(b, ob, t + 2.5, 0.8, (u) => [-0.2 + 0.05 * Math.sin((u - t) * 1.6), 0.08]);
    b.say(t + 3.2, t + 6.8, { big: 0.4 });
    a.te('R', t + 1.0, 0.8, 'hiza');
    oa.put(t + 1.0, { on: 'R', who: a }, 0.4);
    miru(a, t + 3.4, b);
    a.look(t + 5.4, 0.35, [0, 0.36, 0]);
    a.look(t + 5.8, 0.4, [0, 0.2, 0]);
    // ---- 小使が来る: 口をつぐむ
    const KURU = 19.0, IRU = [3.1, 3.0], MICHI = [[2.6, 1.62], [0.6, 1.6], [-1.0, 1.58]], MAE = [-1.2, 1.02];
    miru(a, KURU, who.ue, 0.1);
    a.look(KURU + 0.4, 0.5, [0.6, 0.05, 0]);
    a.trunk(KURU + 0.3, 0.9, { lean: 0.04, curl: 0.03 });
    b.te('R', KURU + 0.4, 0.8, 'hiza');
    ob.put(KURU + 0.4, { on: 'R', who: b }, 0.4);
    b.trunk(KURU + 0.5, 0.9, { lean: 0.05, curl: 0.03 });
    b.look(KURU + 0.9, 0.6, [-1.0, 0.08, 0]);
    b.look(KURU + 3.0, 0.8, [0.1, 0.3, 0]);
    a.look(KURU + 3.6, 0.8, [0.35, 0.22, 0]);
    let KAERI = 0;
    for (const k of ['sumi', 'cha']) {
      const y = (who[k] = new Nin({ x: IRU[0], z: IRU[1], a: HOKU, shisei: 'sugu', h: LOOK[k].h ?? 1, yuka, karada: { lean: 0.12, curl: 0.06 }, kao: [0, 0.2, 0], R: HAKOBU(0.15), L: { ...HAKOBU(0.15), p: [0.15, 1.05, 0.3], f: [-0.2, 0.02, 1], n: [-0.75, 0.65, -0.1], pole: [0.8, -0.75, 0] } })), s0 = KURU - 1.2;
      y.kakure(-1, s0);
      const motsu = k === 'sumi' ? new Mochi('sumitori', { on: ryote(y, -0.06) }, {}, y) : new Mochi('shirabon', { on: ryote(y, 0.01) }, {}, y);
      things.push(motsu);
      let s = toru(y, s0, [...MICHI, [MAE[0], MAE[1] + 0.4], MAE], { v: 0.95, step: 0.4, end: HOKU });
      y.trunk(s0, 0.5, y.todoku({ lean: 0.1, curl: 0.05 }));
      // 敷居ぎわで膝を突いて一礼 → 火鉢（夏は、年寄の前）へ
      s = y.suwaru(s, { long: 1.4, hands: false });
      const OKI = [MAE[0] + 0.12, T_, MAE[1] - 0.44], RL = (p, f, n) => ({ stage: true, p, f, n, hold: 'hira' });
      y.trunk(s, 0.7, { lean: 0.66, curl: 0.12 });
      y.look(s, 0.6, [0, 0.6, 0]);
      // 北（−z）を向いているので、右の手は +x の側
      const TORU = (u) => (y.hand('R', u, 0.7, RL([OKI[0] + 0.145, T_ + 0.08, OKI[2] + 0.03], [-0.15, -0.45, -0.9], [-0.85, 0.35, 0])), y.hand('L', u, 0.7, RL([OKI[0] - 0.145, T_ + 0.08, OKI[2] + 0.03], [0.15, -0.45, -0.9], [0.85, 0.35, 0])));
      TORU(s + 0.1);
      motsu.put(s + 0.75, { on: 'yuka', p: OKI, z: [0, 0, -1] }, 0.25);
      s = y.rei(s + 1.0, 'gyo', { down: 0.8, hold: 0.6, up: 0.9 });
      if (k === 'sumi') {
        // 火箸で、炭を 3 つ、くべる
        y.shikko(s, [MAE[0] - 0.1, MAE[1] - 0.24]);
        s += 1.0;
        const hibashi = new Mochi('hibashi', null, {}, y), HI = (n) => [HIBACHI[0] + 0.05 * (n - 1), T_ + 0.31, HIBACHI[2] + 0.1 + 0.03 * n], TORI = (n) => [OKI[0] - 0.02 + 0.02 * n, T_ + 0.13, OKI[2] - 0.02];
        things.push(hibashi);
        y.trunk(s, 0.7, { lean: 0.46, curl: 0.13 });
        y.look(s, 0.6, [0.1, 0.62, 0]);
        y.te('L', s, 0.6, 'hiza');
        const keys = [[s, TORI(0)]];
        for (let n = 0; n < 3; n++) (keys.push([s + 0.7 + n * 2.3, TORI(n)], [s + 1.8 + n * 2.3, HI(n)], [s + 2.2 + n * 2.3, HI(n)]));
        const at = (u) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= u) i++; const [t0, p] = keys[i], [t1, q] = keys[Math.min(i + 1, keys.length - 1)], w = t1 > t0 ? smooth((u - t0) / (t1 - t0)) : 0; return p.map((v, j) => v + (q[j] - v) * w + (j === 1 ? 0.1 * Math.sin(PI * w) * (Math.hypot(q[0] - p[0], q[2] - p[2]) > 0.1 ? 1 : 0) : 0)); };
        const D = unit([-0.12, -0.86, -0.5]), g = (u) => at(u).map((v, i) => v - 0.2 * D[i]);
        hibashi.put(s + 0.6, { on: (u) => ({ p: g(u), y: D, z: [1, 0, 0] }) }, 0.2);
        y.hand('R', s, 0.65, (u) => ({ ...nigiru('R', g(u), D.map((v) => -v), [0.5, 0, -0.6]), hold: 'tsumami' }));
        for (let n = 0; n < 3; n++) { const m = new Mochi('sumi', null, {}, y); m.put(s + 0.75 + n * 2.3, { on: (u) => ({ p: at(u), y: [0, 1, 0], z: [0.3 * n, 0, 1] }) }); m.put(s + 1.9 + n * 2.3, { on: 'yuka', p: HI(n).map((v, i) => v - (i === 1 ? 0.012 : 0)), z: [0.3 * n + 0.2, 0, 1] }); m.put(LEN - 2, null); things.push(m); }
        s += 7.6;
        hibashi.put(s, null);
        y.look(s, 0.6, [0.2, 0.6, 0]);
        // 灰をならして、息を吹きかける
        y.trunk(s, 0.7, { lean: 0.62, curl: 0.16 });
        y.te('R', s, 0.6, 'hiza');
        y.aku(s + 0.7, s + 1.8, 0.22);
        s += 2.2;
        y.trunk(s, 0.7, { lean: 0.1, curl: 0.05 });
        s += 0.4;
      } else {
        // 盆ごと進んで、東を向き、茶を、2 人のわきへ 1 つずつ
        const yu = [0, 1].map((n) => { const m = new Mochi('yunomi', { on: (u) => { const f = motsu.frame(u); return f && { ...f, p: [f.p[0] + (n ? 0.07 : -0.07), f.p[1] + 0.012, f.p[2]] }; } }, { seed: 3 }, y); things.push(m); return m; });
        y.trunk(s, 0.6, { lean: 0.6, curl: 0.1 });
        TORU(s);
        motsu.put(s + 0.72, { on: ryote(y, 0.01) }, 0.2);
        y.hand('RL', s + 0.8, 0.7, HAKOBU(0.15, 1.0, 0.3));
        y.trunk(s + 0.8, 0.7, { lean: 0.12, curl: 0.05 });
        s = y.shikko(s + 1.5, [MAE[0], 0.02]);
        y.shift(s, 0.6, [MAE[0], 0.02], { yaw: HIGASHI });
        const BON = [MAE[0] + 0.42, T_, 0.02];
        s += 0.7;
        y.trunk(s - 0.2, 0.7, { lean: 0.84, curl: 0.12 });
        y.look(s, 0.5, [0, 0.6, 0]);
        y.hand('R', s, 0.6, RL([BON[0] - 0.02, T_ + 0.06, BON[2] + 0.14], [0.9, -0.4, -0.15], [0, 0.35, -0.85]));
        y.hand('L', s, 0.6, RL([BON[0] - 0.02, T_ + 0.06, BON[2] - 0.14], [0.9, -0.4, 0.15], [0, 0.35, 0.85]));
        motsu.put(s + 0.6, { on: 'yuka', p: BON, z: [1, 0, 0] }, 0.2);
        s += 0.9;
        for (const [n, sd, k] of [[0, 'L', -1], [1, 'R', 1]]) {
          const from = (u) => motsu.frame(u).p, e = [-0.44, T_, k * 0.5], m0 = [BON[0], T_ + 0.045, BON[2]];

          y.pose(s - 0.2, 0.3, 'seiza');
          y.trunk(s, 0.5, { lean: 1.05, curl: 0.15, twist: -0.12 * k });
          y.hand(sd, s, 0.55, RL([m0[0], m0[1], m0[2] + k * 0.05], [0.8, -0.5, -0.2 * k], [0, 0.1, -k]));
          yu[n].put(s + 0.55, { on: 'yuka', p: [m0[0], T_ + 0.012, m0[2]] });
          yu[n].put(s + 0.6, { on: 'yuka', p: e, arc: 0.07 }, 0.9);
          y.hand(sd, s + 0.6, 0.9, RL([e[0] - 0.02, e[1] + 0.045, e[2] + k * 0.04], [0.8, -0.5, 0.1 * k], [0, 0.1, -k]));
          y.te(sd, s + 1.6, 0.6, 'hiza');
          yu[n].put(LEN - 2, null);
          s += 1.9;
        }
        y.trunk(s - 0.2, 0.7, { lean: 0.1, curl: 0.05 });
      }
      y.pose(s - 0.1, 0.4, 'seiza');
      s = y.rei(s, 'gyo', { down: 0.8, hold: 0.7, up: 0.9 });
      // 持って来た物を取って、下がる
      if (k === 'sumi') {
        s = y.shikko(s, MAE) + 0.1;
        TORU(s);
        motsu.put(s + 0.75, { on: ryote(y, -0.06) }, 0.3);
      } else {
        const w = y.whereAt(s), B = [w.x + 0.42, T_ + 0.06, w.z];
        y.hand('R', s, 0.6, RL([B[0] - 0.02, B[1], B[2] + 0.14], [0.9, -0.4, -0.15], [0, 0.35, -0.85]));
        y.hand('L', s, 0.6, RL([B[0] - 0.02, B[1], B[2] - 0.14], [0.9, -0.4, 0.15], [0, 0.35, 0.85]));
        motsu.put(s + 0.75, { on: ryote(y, 0.01) }, 0.3);
      }
      y.trunk(s, 0.7, { lean: 0.6, curl: 0.1 });
      y.look(s, 0.6, [0, 0.6, 0]);
      const H = HAKOBU(0.15);
      y.hand('RL', s + 0.8, 0.8, H);
      y.trunk(s + 0.8, 0.8, { lean: 0.12, curl: 0.05 });
      y.look(s + 0.9, 0.7, [0, 0.2, 0]);
      s = y.tatsu(s + 1.0, { hands: null, long: 1.4 });
      KAERI = Math.max(KAERI, s);
      s = toru(y, s, [...[...MICHI].reverse(), IRU], { v: 0.95, step: 0.4 });
      y.kakure(s, LEN + 1);
      y.shift(s + 0.1, 0.1, IRU, { yaw: HOKU });
      y.look(s + 0.1, 0.2, [0, 0.2, 0]);
    }
    who.sumi.toki = ['aki', 'fuyu', 'yuki', 'haru'];
    // ---- 下がるのを目で送り、また顔を寄せる
    t = KAERI + 0.6;
    b.look(t - 0.4, 0.6, [-1.0, 0.08, 0]);
    a.look(t, 0.6, [0.6, 0.06, 0]);
    miru(a, t + 2.0, b);
    miru(b, t + 1.8, a);
    a.trunk(t + 2.4, 0.9, { lean: 0.48, curl: 0.1 });
    b.trunk(t + 2.7, 0.9, { lean: 0.3, curl: 0.09 });
    b.say(t + 3.0, t + 5.6, { big: 0.35 });
    a.look(t + 4.4, 0.35, [0, 0.34, 0]);
    a.look(t + 4.8, 0.4, [0, 0.12, 0]);
    sasu(a, oa, t + 5.6, 0.8, (u) => [0.02 + 0.03 * Math.sin(u * 2), -0.02]);
    a.look(t + 5.4, 0.6, [0, 0.5, 0]);
    b.look(t + 5.8, 0.6, [0, 0.5, 0]);
    a.say(t + 6.4, t + 9.4, { big: 0.42 });
    // ---- 決まる: 扇で膝を打ち、うなずき合う
    t += 10.4;
    a.hand('R', t, 0.5, { ...HIZA, p: [-0.16, 0.47, 0.26] });
    oa.put(t, { on: 'R', who: a }, 0.4);
    a.te('R', t + 0.55, 0.14, 'hiza');
    a.trunk(t, 0.7, { lean: 0.05, curl: 0.03 });
    miru(a, t + 0.2, b);
    miru(b, t + 0.7, a);
    b.trunk(t + 0.8, 0.7, { lean: 0.06, curl: 0.03 });
    b.trunk(t + 1.8, 0.6, { lean: 0.3, curl: 0.05 });
    b.trunk(t + 2.8, 0.8, { lean: 0.05, curl: 0.03 });
    a.trunk(t + 2.2, 0.6, { lean: 0.2, curl: 0.04 });
    a.trunk(t + 3.1, 0.8, { lean: 0.05, curl: 0.03 });
    nuku(a, oa, t + 4.0, false);
    a.te('R', t + 4.6, 0.7, 'hiza');
    nuku(b, ob, t + 4.4, false);
    b.te('R', t + 5.0, 0.7, 'hiza');
    // 庭をながめて、ひと息
    a.look(t + 5.4, 1.0, [0.95, 0.0, 0]);
    b.look(t + 6.2, 1.0, [-0.95, 0.0, 0]);
    a.look(LEN - 1.6, 1.0, [0, 0.05, 0]);
    b.look(LEN - 1.4, 1.0, [0, 0.05, 0]);
    naraberu(who, things);
    return { who, things, len: LEN, marks: { KAERI, kime: t } };
  };
  return { O, LOOK, ORDER: Object.keys(LOOK), cast: () => (C ??= make()) };
})();

// ================================================================ 勘定奉行役所（72 秒）
/** 筋: 読み手が帳面の数を読み上げ、算盤方が珠をはじく。合わない。奥の役人が顔を上げる。もう一度。こんどは合って、書役が書き留める。 */
export const kanjo = (() => {
  const O = [29.5, 29.5], LEN = 72;
  const LOOK = {
    yomi: { seed: 1, cloth: 0x3a4450, haori: 0x2e3436, lower: 0x50544c, ...KATAGINU, wide: 0.98 },
    soro: { seed: 5, gray: 0.3, cloth: 0x4a4238, kataginu: 0x4c5a5e, lower: 0x4c5a5e, ...KATAGINU, h: 0.97 },
    kami: { seed: 0, gray: 0.55, cloth: 0x393c44, kataginu: 0x5c5648, lower: 0x5c5648, ...KATAGINU, mon: true, wide: 1.04, fat: 1.06 },
    kaki: { seed: 2, cloth: 0x44404a, haori: 0x2b3038, lower: 0x4a4e58, ...KATAGINU, h: 0.98 },
  };
  let C = null;
  const make = () => {
    const yuka = yukaOf(O), who = {}, things = [];
    const soro = (who.soro = suwari(LOOK.soro, [0.9, -1.12], 0.18, yuka)), yomi = (who.yomi = suwari(LOOK.yomi, [0.95, 0.86], HOKU - 0.1, yuka)), kami = (who.kami = suwari(LOOK.kami, [-1.95, -0.35], HIGASHI, yuka)), kaki = (who.kaki = suwari(LOOK.kaki, [-1.95, 1.5], HIGASHI + 0.25, yuka));
    const tsukue = (y, D) => { const at = [y.x + D * Math.sin(y.a), y.z + D * Math.cos(y.a)], z = [Math.sin(y.a), 0, Math.cos(y.a)]; things.push(oku('fuzukue', [at[0], T_, at[1]], z, {}, y)); return { at, z, de: ([x, h, w]) => [at[0] + x * z[2] + w * z[0], T_ + 0.281 + h, at[1] - x * z[0] + w * z[2]], muki: ([x, h, w]) => [x * z[2] + w * z[0], h, w * z[2] - x * z[0]] }; };
    const D1 = tsukue(soro, 0.44), D2 = tsukue(yomi, 0.44), D3 = tsukue(kami, 0.46);
    // ---- 読み手: 帳面を開いて、行を指でたどりながら読む
    things.push(oku('cho', D2.de([0.02, 0.006, 0]), D2.z, { aki: true, tate: true }, yomi), oku('taba', D2.de([0.34, 0, 0]), D2.muki([0.2, 0, 1]), { n: 3, h: 0.014 }, yomi));
    // ---- 算盤
    const KAZU = 1.45, soroban = oku('soroban', D1.de([-0.02, 0, -0.02]), D1.z, { seed: 2 }, soro);
    things.push(soroban, oku('cho', D1.de([0.3, 0.006, 0.02]), D1.z, { aki: true }, soro));
    // ---- 書役
    const W = kakimono(kaki, { at: [kaki.x + 0.43 * Math.sin(kaki.a), kaki.z + 0.43 * Math.cos(kaki.a)], a: kaki.a, top: T_ + 0.281, kami: { w: 0.36, l: 0.26, gyo: 10 }, suzuri: [-0.32, 0.0], kamiAt: [0.02, 0], seed: 7 });
    tsukue(kaki, 0.43);
    things.push(oku('suzuri', W.de([-0.32, 0, 0]), W.muki([0, 0, 1]), {}, kaki), ...W.things);
    // ---- 役人の机: 束と硯箱
    things.push(oku('taba', D3.de([0.26, 0, 0]), D3.muki([0.1, 0, 1]), { n: 4, h: 0.016 }, kami), oku('suzuri', D3.de([-0.3, 0, 0]), D3.z, {}, kami), oku('kami', D3.de([0, 0, 0]), D3.z, { w: 0.34, l: 0.22, gyo: 9, seed: 6 }, kami));
    things.at(-1).shape = () => 1;
    const hajiku = []; // 珠をはじく時刻
    soroban.shape = (t) => hajiku.filter((q) => q <= t).length;
    /** 読み上げと算盤、n 件。返り値は終わる時刻。 */
    const yomiage = (t, n, from) => {
      yomi.trunk(t - 0.6, 0.7, { lean: 0.3, curl: 0.12 });
      yomi.look(t - 0.6, 0.6, [0, 0.55, 0]);
      soro.trunk(t - 0.5, 0.7, { lean: 0.32, curl: 0.12 });
      soro.look(t - 0.5, 0.6, [0, 0.58, 0]);
      yomi.te('L', t - 0.6, 0.6, 'hiza');
      yomi.hand('L', t - 0.5, 0.6, { stage: true, p: D2.de([0.12, 0.02, -0.08]), f: D2.muki([-0.3, -0.12, 0.9]), n: [0, -1, 0], hold: 'hira' });
      // 指は、行の上から下へ、右から左へ
      yomi.hand('R', t - 0.5, 0.5, (u) => { const k = Math.max(0, (u - t) / KAZU), i = Math.min(n - 1, Math.floor(k)), f = k - i, e = f > 0.8 ? smooth((f - 0.8) / 0.2) : 0, x = -0.13 + 0.03 * (from + i + e); return { stage: true, p: D2.de([x, 0.045 + 0.015 * Math.sin(PI * e), 0.08 - 0.13 * Math.min(1, f / 0.8) * (1 - e)]), f: D2.muki([0.25, -0.7, 0.65]), n: D2.muki([0.3, -0.6, -0.7]), hold: 'yubi' }; });
      soro.hand('L', t - 0.5, 0.6, { stage: true, p: D1.de([0.15, 0.04, -0.03]), f: D1.muki([-0.3, -0.2, 0.9]), n: [0, -1, 0], hold: 'hira' });
      soro.hand('R', t - 0.5, 0.5, (u) => { const k = (u - t) / KAZU, f = k - Math.floor(k), n4 = Math.floor(f * 4), g = f * 4 - n4, x = -0.12 + 0.055 * n4 + 0.055 * smooth((g - 0.5) / 0.5); return { stage: true, p: D1.de([x, 0.062 + 0.014 * Math.sin(PI * g), 0.0 - 0.022 * Math.sin(g * 6.3)]), f: D1.muki([0.35, -0.75, 0.55]), n: D1.muki([0.6, -0.3, -0.7]), hold: 'yubi' }; });
      for (let i = 0; i < n; i++) {
        yomi.say(t + i * KAZU, t + i * KAZU + 1.12, { big: 0.5, rate: 5.4 });
        for (let j = 0; j < 4; j++) hajiku.push(t + (i + j / 4 + 0.12) * KAZU);
      }
      return t + n * KAZU;
    };
    let t = yomiage(1.4, 9, 0);
    // 合わない: 算盤方が答えを言い、読み手は首をかしげて、行をたどり直す
    soro.look(t + 0.2, 0.5, [0, 0.12, 0]);
    soro.trunk(t + 0.2, 0.7, { lean: 0.14, curl: 0.06 });
    soro.hand('R', t + 0.2, 0.6, { stage: true, p: D1.de([-0.02, 0.05, -0.05]), f: D1.muki([0.3, -0.4, 0.85]), n: [0, -1, 0], hold: 'hira' });
    soro.say(t + 0.7, t + 2.2, { big: 0.5 });
    yomi.look(t + 2.0, 0.6, [0, 0.5, 0.16]);
    yomi.hand('R', t + 1.8, 0.7, { p: [-0.05, 1.42, 0.15], f: [0.6, 0.6, 0.0], n: [0.3, 0.1, -1], hold: 'yubi', pole: [-0.95, -0.4, 0.1] });
    yomi.look(t + 3.8, 0.35, [-0.25, 0.1, 0]);
    yomi.look(t + 4.15, 0.35, [0.25, 0.1, 0]);
    yomi.look(t + 4.5, 0.4, [0, 0.08, 0]);
    yomi.say(t + 3.8, t + 5.0, { big: 0.45 });
    soro.brow(t + 4.2, 0.3, 0.8);
    soro.look(t + 4.6, 0.5, [0, 0.5, 0]);
    // 奥の役人が、顔を上げて、せき払い
    kami.look(t + 4.6, 0.6, [0.35, 0.0, 0]);
    kami.trunk(t + 4.6, 0.7, { lean: 0.03, curl: 0.01 });
    kami.hand('R', t + 5.4, 0.5, { p: [-0.02, 1.38, 0.17], f: [0.8, 0.45, -0.1], n: [0.1, 0.1, -1], hold: 'kobushi', pole: [-0.9, -0.5, 0.1] });
    kami.aku(t + 5.9, t + 6.4, 0.4);
    kami.te('R', t + 6.8, 0.6, 'hiza');
    for (const [y, k] of [[soro, -1.1], [yomi, 1.0]]) (y.look(t + 6.4, 0.35, [k, 0.05, 0]), y.trunk(t + 6.7, 0.4, { lean: 0.42, curl: 0.08 }), y.trunk(t + 7.4, 0.6, { lean: 0.2, curl: 0.08 }), y.look(t + 7.6, 0.6, [0, 0.45, 0]), y.te('RL', t + 6.6, 0.5, 'hiza'));
    soro.brow(t + 7.4, 0.4, 0);
    // もう一度、初めから。算盤を鳴らして、ご破算
    t += 9.2;
    soro.hand('R', t - 0.9, 0.35, { stage: true, p: D1.de([-0.16, 0.05, 0.02]), f: D1.muki([0.5, -0.5, 0.6]), n: [0, -1, 0], hold: 'hira' });
    soro.hand('R', t - 0.5, 0.3, { stage: true, p: D1.de([0.14, 0.05, 0.02]), f: D1.muki([0.5, -0.5, 0.6]), n: [0, -1, 0], hold: 'hira' });
    hajiku.push(t - 0.3);
    soro.oto.gohasan = [t - 0.3]; // 音: ご破算で払う
    t = yomiage(t + 0.4, 9, 0);
    soro.look(t + 0.2, 0.5, [0, 0.1, 0]);
    soro.trunk(t + 0.2, 0.7, { lean: 0.1, curl: 0.05 });
    soro.say(t + 0.5, t + 1.9, { big: 0.55 });
    yomi.look(t + 1.7, 0.5, [0, 0.1, 0]);
    yomi.brow(t + 1.8, 0.3, 0.8);
    yomi.hand('R', t + 1.7, 0.35, { p: [-0.17, 0.62, 0.33], f: [0.4, -0.2, 0.9], n: [0.2, -0.9, -0.2], hold: 'hira', free: true, pole: [-1, 0.1, -0.3] });
    yomi.te('R', t + 2.1, 0.16, 'hiza'); // 膝を打つ
    yomi.look(t + 2.4, 0.3, [0, 0.35, 0]);
    yomi.look(t + 2.7, 0.4, [0, 0.05, 0]);
    yomi.brow(t + 3.2, 0.4, 0);
    yomi.laugh(t + 2.6, t + 4.0, 0.3);
    soro.laugh(t + 2.9, t + 4.2, 0.3);
    soro.te('RL', t + 2.4, 0.7, 'hiza');
    kami.look(t + 2.2, 0.6, [0.35, 0.02, 0]);
    kami.look(t + 3.6, 0.35, [0.35, 0.24, 0]);
    kami.look(t + 4.0, 0.5, [0.2, 0.05, 0]);
    // 書役へ、答えを告げる
    yomi.look(t + 5.0, 0.6, [1.05, 0.06, 0]);
    yomi.say(t + 5.4, t + 7.4, { big: 0.5 });
    kaki.look(t + 5.2, 0.6, [0.55, 0.0, 0]);
    kaki.look(t + 7.2, 0.35, [0.5, 0.2, 0]);
    yomi.look(t + 8.0, 0.8, [0, 0.12, 0]);
    yomi.te('L', t + 8.0, 0.7, 'hiza');
    yomi.trunk(t + 8.0, 0.8, { lean: 0.05, curl: 0.03 });
    soro.trunk(t + 8.4, 0.8, { lean: 0.05, curl: 0.03 });
    const Y = t;
    // ---- 書役は、ほかの帳面を書いていて、告げられた数を書き留める
    W.yasumu(-3);
    const K = { lean: 0.36, curl: 0.13 }, KK = { lean: 0.06, curl: 0.04 };
    let s = W.toru(2.0);
    kaki.trunk(1.8, 0.8, K);
    W.kaku(s, Y + 4.6);
    W.yasumu(Y + 4.6);
    kaki.trunk(Y + 4.8, 0.7, KK);
    s = W.toru(Y + 8.0);
    kaki.trunk(Y + 7.9, 0.7, K);
    W.kaku(s, Math.min(LEN - 3, s + 7.5));
    W.yasumu(Math.min(LEN - 3, s + 7.5));
    kaki.trunk(LEN - 2.6, 0.8, { lean: 0.05, curl: 0.03 });
    kaki.look(LEN - 2.4, 0.8, [0, 0.05, 0]);
    // ---- 奥の役人: 書付を読み、朱を入れるように、指でたどる
    kami.trunk(2, 0.9, { lean: 0.22, curl: 0.1 });
    kami.look(2, 0.8, (u) => [0.06 * Math.sin(u * 0.9), 0.5 + 0.03 * Math.sin(u * 3.1), 0]);
    kami.look(LEN - 2, 0.9, [0, 0.05, 0]);
    kami.trunk(LEN - 2, 0.9, { lean: 0.05, curl: 0.03 });
    for (const y of [yomi, soro]) (y.look(LEN - 2, 0.8, [0, 0.05, 0]), y.te('RL', LEN - 1.6, 0.6, 'hiza'));
    // 算盤の数は、初めへ戻す（ひと巡りの間に、はじいた数だけ進む）
    soro.oto.tama = hajiku.filter((q) => !soro.oto.gohasan.includes(q)); // 音: 珠をはじく
    naraberu(who, things);
    return { who, things, len: LEN, marks: { Y } };
  };
  return { O, LOOK, ORDER: Object.keys(LOOK), cast: () => (C ??= make()) };
})();

// ================================================================ 用所（78 秒）
/** 筋: 書役 2 人。1 人は、手本を横に置いて写す。1 人は、紙の束をそろえ、こよりをよって綴じる。小使が来て、できた束を盆に受け、捧げて運んで行く。 */
export const yosho = (() => {
  const O = [31.5, 38.25], P = ma(O), LEN = 78;
  const LOOK = {
    utsusu: { seed: 3, cloth: 0x3f4a56, haori: 0x30302e, lower: 0x4e524a, ...KATAGINU, h: 0.98 },
    tojiru: { seed: 0, gray: 0.6, cloth: 0x4a4540, haori: 0x2c3438, lower: 0x545048, ...KATAGINU, wide: 1.03 },
    hakobu: { seed: 5, ...KOZUKAI, cloth: 0x454a3e, h: 0.97 },
  };
  let C = null;
  const make = () => {
    const yuka = yukaOf(O), who = {}, things = [], a = (who.utsusu = suwari(LOOK.utsusu, [-0.88, -0.72], 0.08, yuka)), b = (who.tojiru = suwari(LOOK.tojiru, [0.86, -0.62], -0.12, yuka));
    const dai = (y, D) => { const at = [y.x + D * Math.sin(y.a), y.z + D * Math.cos(y.a)], c = Math.cos(y.a), s = Math.sin(y.a); things.push(oku('fuzukue', [at[0], T_, at[1]], [s, 0, c], {}, y)); return { at, de: ([x, h, z]) => [at[0] + x * c + z * s, T_ + 0.281 + h, at[1] - x * s + z * c], muki: ([x, h, z]) => [x * c + z * s, h, z * c - x * s] }; };
    dai(a, 0.43);
    const W = kakimono(a, { at: [a.x + 0.43 * Math.sin(a.a), a.z + 0.43 * Math.cos(a.a)], a: a.a, top: T_ + 0.281, kami: { w: 0.3, l: 0.27, gyo: 8 }, suzuri: [-0.34, 0.0], kamiAt: [-0.06, 0], seed: 9 });
    const tehon = oku('cho', W.de([0.29, 0.006, 0.0]), W.muki([0.1, 0, 1]), { aki: true, tate: true }, a);
    things.push(oku('suzuri', W.de([-0.34, 0, 0]), W.muki([0, 0, 1]), {}, a), tehon, ...W.things);
    // ---- 写す: 手本を見ては、書く
    W.yasumu(-3);
    const K = { lean: 0.36, curl: 0.13 };
    let s = W.toru(1.6);
    a.trunk(1.4, 0.8, K);
    W.kaku(s, LEN - 6);
    const M = { to: ((p) => [p[0], p[2], p[1]])(W.de([0.29, 0, 0.02])) };
    for (let t = 6; t < LEN - 9; t += 6.9) {
      a.look(t, 0.5, M);
      a.look(t + 1.7, 0.5, W.saki);
    }
    a.look(46, 0.6, [-0.95, 0.05, 0]); // 小使が来たのを、ちらと見る
    a.look(47.6, 0.6, W.saki);
    W.yasumu(LEN - 6);
    a.trunk(LEN - 5.6, 0.9, { lean: -0.03, curl: 0.0 }); // 腰を伸ばして
    a.look(LEN - 5.4, 0.8, [0.2, -0.12, 0]);
    a.trunk(LEN - 2.6, 0.9, { lean: 0.05, curl: 0.03 });
    a.look(LEN - 2.4, 0.9, [0, 0.05, 0]);
    // ---- 綴じる
    const B = dai(b, 0.43), taba = new Mochi('taba', null, { h: 0.022 }, b), tojita = new Mochi('taba', null, { h: 0.022, toji: true }, b), koyori = new Mochi('koyori', null, {}, b), MANAKA = B.de([0.0, 0.002, 0.0]);
    things.push(taba, tojita, koyori, oku('taba', B.de([0.33, 0, 0.02]), B.muki([-0.1, 0, 1]), { n: 4, h: 0.02 }, b), oku('taba', [b.x - 0.62, T_, b.z + 0.36], [0.2, 0, 1], { n: 6, h: 0.02 }, b));
    const te2 = (p, f, n, hold) => ({ stage: true, p, f: B.muki(f), n: B.muki(n), hold });
    /** 1 冊を綴じる（34 秒）。返り値は、綴じ終わる時刻。 */
    const toji = (t0) => {
      let t = t0;
      // 束を取って、立てて、机の上でそろえる
      b.trunk(t, 0.7, { lean: 0.24, curl: 0.09 });
      b.look(t, 0.6, [0.3, 0.5, 0]);
      b.hand('RL', t, 0.7, te2(B.de([0.33, 0.1, 0.02]), [0.2, -0.6, 0.6], [0.6, -0.5, 0], 'tsumami'));
      b.hand('R', t, 0.7, te2(B.de([0.25, 0.1, 0.0]), [0.6, -0.5, 0.5], [0.5, -0.6, 0], 'tsumami'));
      b.hand('L', t, 0.7, te2(B.de([0.42, 0.1, 0.0]), [-0.3, -0.6, 0.6], [-0.7, -0.4, 0], 'tsumami'));
      taba.put(t + 0.7, { on: 'yuka', p: B.de([0.33, 0.084, 0.02]), z: B.muki([-0.1, 0, 1]) });
      const TATE = (u) => { const f = Math.max(0, Math.sin(((u - t0 - 2.2) / 0.62) * PI)), h = u > t0 + 2.2 && u < t0 + 4.7 ? 0.05 * f : 0; return { p: B.de([0, 0.125 + h, 0]), y: B.muki([0, 0, -1]), z: [0, 1, 0] }; };
      taba.put(t + 0.75, { on: TATE }, 1.2);
      (b.oto.soroe ||= []).push(t0 + 2.2 + 0.62, t0 + 2.2 + 3 * 0.62); // 音: 束の端が、机に着く
      for (const [sd, k] of [['R', -1], ['L', 1]]) b.hand(sd, t + 0.75, 1.2, (u) => { const f = TATE(u); return te2(f.p.map((v, i) => v + B.muki([k * 0.095, 0.03, 0.0])[i]), [-k * 0.15, 0.25, 0.95], [-k, 0, 0], 'hira'); });
      b.look(t + 1.0, 0.7, [0, 0.45, 0]);
      // 寝かせて、こよりを、手のひらの間でよる
      t = t0 + 5.0;
      taba.put(t, { on: 'yuka', p: MANAKA, z: B.muki([0, 0, 1]) }, 0.8);
      b.hand('R', t, 0.8, te2(B.de([-0.1, 0.05, -0.02]), [0.3, -0.3, 0.9], [0, -1, 0], 'hira'));
      b.hand('L', t, 0.8, te2(B.de([0.1, 0.05, -0.02]), [-0.3, -0.3, 0.9], [0, -1, 0], 'hira'));
      t += 1.4;
      b.trunk(t, 0.7, { lean: 0.12, curl: 0.09 });
      const yoru = (k) => (u) => { const f = 0.035 * Math.sin((u - t) * 5.2) * k; return { p: [k * 0.012, 1.06, 0.3 + f], f: [-k * 0.12, 0.35, 0.95], n: [-k, 0, 0.1], hold: 'hira', pole: [k * 0.95, -0.5, 0] }; };
      b.hand('R', t, 0.7, yoru(-1));
      b.hand('L', t, 0.7, yoru(1));
      koyori.put(t + 0.7, { on: mune(b, [0, 1.065, 0.37], [0, 0.35, 0.95], [1, 0, 0]) });
      b.look(t + 0.2, 0.6, [0, 0.42, 0]);
      t += 6.6;
      // 右の端へ通して、結ぶ
      b.trunk(t, 0.7, { lean: 0.3, curl: 0.12 });
      const SHI = (z) => B.de([-0.07, 0.03, z]);
      koyori.put(t, { on: 'yuka', p: SHI(0.06), y: [0, 1, 0], z: B.muki([0, 0, 1]) }, 0.7);
      for (const [i, z] of [0.06, -0.06].entries()) {
        const q = t + i * 5.4;
        (b.oto.toji ||= []).push(q + 0.7); // 音: こよりを通して引く
        b.look(q, 0.6, { to: ((p) => [p[0], p[2], p[1]])(SHI(z)) });
        // 紙に通す → 引き上げる → 両手で締める
        b.hand('R', q, 0.7, (u) => { const k = (u - q - 0.7) / 1.5, h = k > 0 && k < 1 ? 0.09 * Math.sin(PI * k) : 0; return te2(SHI(z).map((v, j) => v + (j === 1 ? h + 0.01 : 0)), [0.4, -0.75, 0.4], [0.7, 0, -0.5], 'tsumami'); });
        b.hand('L', q, 0.7, te2(SHI(z).map((v, j) => v + B.muki([0.05, 0.005, 0])[j]), [-0.6, -0.65, 0.3], [-0.6, 0, -0.6], 'tsumami'));
        const s2 = q + 2.4, shime = (k) => (u) => { const w = smooth((u - s2 - 0.5) / 0.4) * (1 - smooth((u - s2 - 1.5) / 0.5)); return te2(SHI(z).map((v, j) => v + B.muki([k * (0.02 + 0.055 * w), 0.015 + 0.02 * w, 0])[j]), [-k * 0.6, -0.55, 0.45], [-k * 0.4, 0, -0.8], 'tsumami'); };
        b.hand('R', s2, 0.4, shime(-1));
        b.hand('L', s2, 0.4, shime(1));
      }
      t += 10.8;
      koyori.put(t - 0.3, null);
      taba.put(t, null);
      tojita.put(t, { on: 'yuka', p: MANAKA, z: B.muki([0, 0, 1]) });
      // 手のひらで、表をなでて、押さえる
      b.hand('R', t, 0.6, (u) => te2(B.de([-0.05, 0.035, 0.08 - 0.15 * smooth((u - t - 0.6) / 1.1)]), [0.3, -0.15, 0.9], [0, -1, 0], 'hira'));
      b.hand('L', t, 0.6, te2(B.de([0.11, 0.03, 0.0]), [-0.35, -0.15, 0.9], [0, -1, 0], 'hira'));
      b.look(t, 0.6, [0, 0.52, 0]);
      return t + 2.2;
    };
    const E = toji(3.0);
    // ---- 小使が、盆を持って来て、縁に膝を突く
    const c = (who.hakobu = new Nin({ x: P(29.5, 34.9)[0], z: P(0, 34.9)[1], a: HOKU, shisei: 'sugu', h: LOOK.hakobu.h, yuka, karada: { lean: 0.1, curl: 0.05 }, kao: [0, 0.15, 0], R: HAKOBU(0.15), L: { ...HAKOBU(0.15), p: [0.15, 1.05, 0.3], f: [-0.2, 0.02, 1], n: [-0.75, 0.65, -0.1], pole: [0.8, -0.75, 0] } })), bon = new Mochi('shirabon', { on: ryote(c, 0.01) }, {}, c), KURU = E - 13.5, HIZATSUKI = [b.x + 0.02, 2.2];
    things.push(bon);
    c.kakure(-1, KURU);
    c.trunk(KURU, 0.5, c.todoku({ lean: 0.09, curl: 0.05 }));
    s = toru(c, KURU, [P(29.55, 35.9), P(30.22, 36.15), P(30.26, 36.48), P(30.5, 36.75), P(30.78, 36.99), P(31.4, 36.99), HIZATSUKI], { v: 0.92, step: 0.38, r: 0.35, end: HOKU });
    s = c.suwaru(s, { long: 1.4, hands: false });
    const OKI = [HIZATSUKI[0] - 0.02, T_ - 0.033, HIZATSUKI[1] - 0.5];
    c.trunk(s, 0.7, { lean: 0.56, curl: 0.1 });
    c.look(s, 0.6, [0, 0.6, 0]);
    for (const [sd, k] of [['R', 1], ['L', -1]]) c.hand(sd, s, 0.7, { stage: true, p: [OKI[0] + k * 0.15, OKI[1] + 0.05, OKI[2] + 0.02], f: [-k * 0.2, -0.4, -0.9], n: [-k * 0.8, 0.4, 0], hold: 'hira' });
    bon.put(s + 0.7, { on: 'yuka', p: [OKI[0], T_, OKI[2]], z: [0, 0, -1] }, 0.3);
    s = c.rei(s + 1.0, 'gyo', { down: 0.8, hold: 1.0, up: 1.0 });
    // ---- 綴じた 1 冊を、両手で盆に載せる
    let t = Math.max(E + 0.2, s);
    miru(b, t - 0.6, c);
    b.look(t - 0.1, 0.4, [0, 0.35, 0]);
    b.say(t, t + 1.6, { big: 0.4 });
    for (const [sd, k] of [['R', -1], ['L', 1]]) b.hand(sd, t + 0.6, 0.6, te2(B.de([k * 0.09, 0.02, -0.02]), [-k * 0.15, -0.25, 0.95], [-k * 0.85, 0.3, 0], 'tsumami'));
    const MOTI = (u) => { const q = b.core(u), p = Nin.stage(q.where, q.R.p), r = Nin.stage(q.where, q.L.p); return { p: [0, 1, 2].map((i) => (p[i] + r[i]) / 2 + (i === 1 ? -0.01 : 0) + 0.03 * Nin.dirStage(q.where, [0, 0, 1])[i]), y: [0, 1, 0], z: Nin.dirStage(q.where, [0, 0, 1]) }; };
    tojita.put(t + 1.25, { on: MOTI }, 0.15);
    // 机の横から、膝を進めて、敷居ぎわへ
    b.hand('RL', t + 1.3, 0.7, HAKOBU(0.09, 1.08, 0.3));
    b.trunk(t + 1.3, 0.8, { lean: 0.1, curl: 0.04 });
    b.pose(t + 1.6, 0.4, KIZA);
    b.shift(t + 1.9, 0.7, [b.x + 0.5, b.z + 0.1], { yaw: -0.12 });
    b.shikko(t + 2.6, [b.x, 0.7], { hiza: 0.24, tempo: 0.55 });
    b.shift(b.ido.at(-1).t1 + 0.05, 0.4, [b.x, b.z], { yaw: -0.5 });
    b.shikko(b.ido.at(-1).t1, [1.09, 1.2], { hiza: 0.24, tempo: 0.55 });
    const W1 = b.ido.at(-1).t1;
    const NOSE = [OKI[0], T_ + 0.016, OKI[2]], G = W1 + 2.0;
    b.trunk(W1 + 0.5, 1.3, { lean: 0.85, curl: 0.12 }, { ease: smooth });
    b.look(W1 + 0.5, 0.8, [-0.1, 0.55, 0]);
    for (const [sd, k] of [['R', -1], ['L', 1]]) b.hand(sd, W1 + 0.6, 1.3, { stage: true, p: [NOSE[0] + k * 0.09, NOSE[1] + 0.045, NOSE[2] - 0.05], f: [-k * 0.15, -0.35, 0.9], n: [-k * 0.85, 0.3, 0], hold: 'tsumami' });
    tojita.put(G, { on: 'yuka', p: NOSE, z: [0, 0, -1] }, 0.12);
    b.te('RL', G + 0.3, 0.8, 'hiza');
    b.trunk(G + 0.3, 1.0, { lean: 0.06, curl: 0.03 }, { ease: smooth });
    miru(b, G + 0.6, c);
    miru(c, W1, b);
    // ---- 小使は、盆ごと捧げて、立って、運んで行く
    t = c.rei(G + 0.6, 'so', { down: 0.7, hold: 0.5, up: 0.7 });
    for (const [sd, k] of [['R', 1], ['L', -1]]) c.hand(sd, t, 0.7, { stage: true, p: [OKI[0] + k * 0.15, OKI[1] + 0.05, OKI[2] + 0.02], f: [-k * 0.2, -0.4, -0.9], n: [-k * 0.8, 0.4, 0], hold: 'hira' });
    c.trunk(t, 0.7, { lean: 0.56, curl: 0.1 });
    c.look(t, 0.5, [0, 0.6, 0]);
    bon.put(t + 0.72, { on: ryote(c, 0.01) }, 0.25);
    tojita.put(t + 0.72, { on: (u) => { const f = ryote(c, 0.026)(u); return { ...f, z: f.z.map((v) => v) }; } }, 0.25);
    c.hand('RL', t + 0.85, 0.9, SASAGE(0.15));
    c.trunk(t + 0.85, 0.9, { lean: 0.05, curl: 0.03 });
    c.look(t + 1.0, 0.8, [0, 0.0, 0]);
    s = c.tatsu(t + 1.8, { hands: null, long: 1.7 });
    c.trunk(s - 0.1, 0.5, c.todoku({ lean: 0.05, curl: 0.03 }));
    s = toru(c, s + 0.1, [P(31.4, 36.99), P(30.78, 36.99), P(30.5, 36.75), P(30.26, 36.48), P(30.22, 36.15), P(29.55, 35.9), P(29.5, 34.9)], { v: 0.8, step: 0.36, r: 0.35 });
    c.kakure(s, LEN + 1);
    tojita.put(s, null);
    c.shift(s + 0.1, 0.1, P(29.5, 34.9), { yaw: HOKU });
    c.hand('RL', s + 0.1, 0.2, HAKOBU(0.15));
    c.trunk(s + 0.1, 0.2, { lean: 0.1, curl: 0.05 });
    c.look(s + 0.1, 0.2, [0, 0.15, 0]);
    // ---- 綴じ手は、見送って、机へ戻る
    t = G + 5.5;
    b.look(t, 0.6, [0, 0.2, 0]);
    b.shikko(t + 0.4, [0.86 + 0.5, 0.7], { hiza: 0.24, tempo: 0.5 });
    b.shift(b.ido.at(-1).t1, 0.4, [b.x, b.z], { yaw: -0.12 });
    b.shikko(b.ido.at(-1).t1, [0.86 + 0.5, -0.52], { hiza: 0.24, tempo: 0.5 });
    const W2 = b.ido.at(-1).t1;
    b.shift(W2 + 0.05, 0.8, [0.86, -0.62], { yaw: -0.12 });
    b.pose(W2 + 0.9, 0.5, 'seiza');
    b.look(W2 + 1, 0.6, [0, 0.05, 0]);
    naraberu(who, things);
    return { who, things, len: LEN, marks: { E, G, W2, s } };
  };
  return { O, LOOK, ORDER: Object.keys(LOOK), cast: () => (C ??= make()) };
})();

// ================================================================ 渡り廊下（春と夏の昼。66 秒）
/** 筋: 小使が、文箱を目の高さに捧げて、入側から出て、渡り廊下を、上段のまわりの入側へ行く。口の前で膝を突いて礼をし、入る。しばらくして、空の手で戻る。 */
export const roka = (() => {
  const O = [31.5, 21], P = ma(O), LEN = 66, LOOK = { fubako: { seed: 1, ...KOZUKAI, cloth: 0x3a4450, lower: 0x565248, h: 0.98 } };
  let C = null;
  const make = () => {
    const yuka = yukaOf(O), y = new Nin({ x: P(28.2, 24.75)[0], z: P(0, 24.75)[1], a: HIGASHI, shisei: 'sugu', h: LOOK.fubako.h, yuka, karada: { lean: 0.04, curl: 0.03 }, kao: [0, 0.02, 0], R: SASAGE(0.07), L: { ...SASAGE(0.07), p: [0.07, 1.24, 0.35], f: [-0.2, 0.02, 1], n: [-0.75, 0.65, -0.1], pole: [0.8, -0.75, 0] } }), hako = new Mochi('fubako', { on: ryote(y, 0.005, 0.02) }, {}, y);
    y.trunk(0.5, 0.5, y.todoku({ lean: 0.05, curl: 0.03 }));
    y.kakure(-1, 0.5);
    let s = toru(y, 0.5, [P(30.1, 24.7), P(30.42, 24.1), P(30.72, 24.03), P(31, 23.75), P(31.3, 23.45), P(31.5, 22.8), P(31.5, 18.95)], { v: 0.82, step: 0.37, r: 0.4, end: 0 });
    // 口の前で膝を突き、箱を右に置いて、手を突く
    s = y.suwaru(s, { long: 1.6, hands: false });
    const w = y.whereAt(s), OKI = [w.x - 0.3, 0.7, w.z + 0.36];
    y.trunk(s, 0.8, { lean: 0.6, curl: 0.09, twist: -0.25 });
    y.look(s, 0.6, [-0.3, 0.6, 0]);
    for (const [sd, k] of [['R', -1], ['L', 1]]) y.hand(sd, s, 0.8, { stage: true, p: [OKI[0] + k * 0.055, OKI[1] + 0.045, OKI[2]], f: [-k * 0.2, -0.5, 0.8], n: [-k * 0.85, 0.2, 0], hold: 'tsumami' });
    hako.put(s + 0.8, { on: 'yuka', p: OKI, z: [0, 0, 1] }, 0.2);
    s = y.rei(s + 1.1, 'gyo', { down: 0.9, hold: 1.5, up: 1.1 });
    y.say(s - 2.4, s - 1.2, { big: 0.35 });
    y.trunk(s, 0.7, { lean: 0.6, curl: 0.09, twist: -0.25 });
    y.look(s, 0.6, [-0.3, 0.6, 0]);
    for (const [sd, k] of [['R', -1], ['L', 1]]) y.hand(sd, s, 0.7, { stage: true, p: [OKI[0] + k * 0.055, OKI[1] + 0.045, OKI[2]], f: [-k * 0.2, -0.5, 0.8], n: [-k * 0.85, 0.2, 0], hold: 'tsumami' });
    hako.put(s + 0.75, { on: ryote(y, 0.005, 0.02) }, 0.2);
    y.hand('RL', s + 0.85, 0.9, SASAGE(0.07));
    y.trunk(s + 0.85, 0.9, { lean: 0.04, curl: 0.03 });
    y.look(s + 1.0, 0.7, [0, 0.02, 0]);
    s = y.tatsu(s + 1.7, { hands: null, long: 1.7 });
    y.trunk(s - 0.1, 0.5, y.todoku({ lean: 0.05, curl: 0.03 }));
    s = toru(y, s, [P(31.5, 18.1), P(30.0, 17.98)], { v: 0.75, step: 0.36, r: 0.4 });
    const M = s;
    y.kakure(s, s + 9);
    hako.put(s, null);
    // 戻り: 手は、ももの前
    y.te('RL', s + 1, 0.3, 'momo');
    y.turn(s + 1, HIGASHI, 0.8);
    s += 9;
    y.trunk(s - 0.4, 0.4, y.todoku({ lean: 0.06, curl: 0.03 }));
    s = toru(y, s, [P(31.4, 18.0), P(31.5, 18.95), P(31.5, 22.8), P(31.3, 23.45), P(31, 23.75), P(30.72, 24.03), P(30.42, 24.1), P(30.1, 24.7), P(28.2, 24.75)], { v: 1.0, step: 0.4, r: 0.4 });
    y.kakure(s, LEN + 1);
    y.shift(s + 0.2, 0.1, P(28.2, 24.75), { yaw: HIGASHI });
    y.hand('RL', s + 0.3, 0.2, SASAGE(0.07));
    hako.put(s + 0.6, { on: ryote(y, 0.005, 0.02) });
    y.look(s + 0.3, 0.2, [0, 0.02, 0]);
    naraberu({ y }, [hako]);
    return { who: { fubako: y }, things: [hako], len: LEN, marks: { M, s } };
  };
  return { O, LOOK, ORDER: ['fubako'], cast: () => (C ??= make()) };
})();
