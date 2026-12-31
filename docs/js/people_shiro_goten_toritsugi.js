// 二の丸の玄関の、取次の侍 2 人（昼）: 板の間に並んで座り、登る人・下がる人に礼をする。供を呼ぶ。登城の刻を横帳に控える。three.js に頼らない。
//
// もとにした記録: 二の丸の間取図の「玄関」と、その内の板の間・広間。取次が何人で・どこに座ったか、何をしていたかは演出。
import { Mochi, Nin, te } from './people_shiro_goten_kata.js';

const NISHI = -Math.PI / 2,
  HIZA = te('hiza');
export const TORI = {
  kita: { seed: 1, gray: 0.45, cloth: 0x3e4048, kataginu: 0x5c5a4e, lower: 0x5c5a4e, sho: true, ogi: true, tabi: 0xe9e5da, mon: true, wide: 1.03, uchi: true },
  minami: { seed: 3, cloth: 0x37423e, kataginu: 0x4a5a6c, lower: 0x4a5a6c, sho: true, ogi: true, tabi: 0xe9e5da, mon: true, h: 0.98, uchi: true },
};
/** 主人が玄関の前に着いてから（chaku + 0.5）、式台へ上がるまで・板の間へ上がるまで（秒。people_shiro_goten_genkan.js の段取り）。 */
const ITA = 7.8;

export function toritsugi(C) {
  const { R } = C, T = R.meguri, mod = (x) => ((x % T) + T) % T,
    all = R.kumi.flatMap((k) => [{ t: mod(k.chaku + 0.5), k, noboru: true }, { t: mod(k.deru), k, noboru: false }]).sort((a, b) => a.t - b.t);
  // 人の出入りが、いちばん長く空く所から、ひと巡りを始める
  let h0 = 0, wide = -1;
  all.forEach((e, i) => {
    const n = all[(i + 1) % all.length], gap = mod(n.t - e.t) || T;
    if (gap > wide) (wide = gap), (h0 = e.t + Math.min(gap - 20, 34));
  });
  h0 = mod(h0);
  const jikan = (u) => h0 + mod(u - h0), ev = all.map((e) => ({ ...e, t: jikan(e.t) })).sort((a, b) => a.t - b.t), out = {};
  for (const [name, z, a] of [['kita', -2.3, NISHI + 0.12], ['minami', 2.42, NISHI - 0.12]]) {
    const y = new Nin({ x: 4.8, z, a, shisei: 'seiza', h: TORI[name].h ?? 1, yuka: C.yuka }), kita = name === 'kita';
    y.jikan = jikan;
    let free = h0 + 0.5; // 手の空く時刻
    const cho = new Mochi('cho', null, { aki: true }, y), fude = new Mochi('fude', null, {}, y);
    if (kita) C.things.push(cho, fude);
    ev.forEach((e, i) => {
      const { t, k, noboru } = e, next = ev[i + 1]?.t ?? h0 + T, up = k.kaku;
      // ---- 供を呼ぶ（若いほう）----
      if (!kita && !noboru && k.tomo.length) {
        const chugen = k.tomo.includes('chugen'), c = t - (chugen ? 21.6 : 12.4);
        if (c > free) {
          y.look(c - 0.4, 0.5, chugen ? [0.18, -0.02, 0] : [-0.95, 0.02, 0]);
          y.trunk(c - 0.4, 0.6, { lean: 0.16, curl: 0.03 });
          y.say(c, c + 1.5, { big: 0.75, rate: 3.6 });
          if (chugen) y.hand('R', c - 0.2, 0.5, (u) => ({ p: [-0.27, 1.16 + 0.03 * Math.sin((u - c) * 11), 0.36], f: [-0.05, 0.25 - 0.8 * Math.max(0, Math.sin((u - c) * 11)), 1], n: [0.2, -1, 0], hold: 'hira', pole: [-0.9, -0.6, 0] })); // 手招き
          y.te('R', c + 1.7, 0.6, HIZA);
          y.trunk(c + 1.7, 0.7, { lean: 0.05, curl: 0.03 });
          y.look(c + 1.9, 0.7, [0, 0.05, 0]);
          free = Math.max(free, c + 2.6);
        }
      }
      // ---- 礼 ----
      const d = noboru ? (up > 2 ? t - 0.3 : t + 3.4) : t + (up > 2 ? 4.4 : 5.6), kaku = up === 4 ? 'shin' : up === 3 ? 'gyo' : kita ? 'so' : 'gyo',
        oki = noboru ? t + ITA + (up > 2 ? 2.4 : 1.5) : t + (up > 2 ? 14.6 : 11.5), at = Math.max(free, d - (kita ? 0 : 0.18));
      if (at < oki - 2.4) {
        y.look(at - 0.8, 0.6, noboru ? [0, 0.02, 0] : [kita ? 0.9 : -0.9, 0, 0]);
        free = y.rei(at, kaku, { down: 1.1, hold: oki - at - 1.1 + (kita ? 0 : 0.2), up: 1.3 }) + 0.2;
      }
      // ---- 上がった人の名と刻を、横帳に控える（年かさのほう）----
      if (kita && noboru && next - free > 13) {
        const s = free + 0.8;
        y.hand('L', s, 0.7, { p: [0.08, 1.12, 0.2], f: [-0.6, 0.2, 0.3], n: [-0.3, 0, -1], hold: 'tsumami', pole: [0.9, -0.6, 0] }); // 懐から
        cho.put(s + 0.7, { on: 'L', who: y, off: [0, 0, 0.05] });
        const HON = { p: [0.075, 0.985, 0.315], f: [-0.75, 0.12, 0.55], n: [0.35, 0.95, 0.1], hold: 'tsumami', pole: [0.9, -0.7, 0] };
        y.hand('L', s + 0.75, 0.7, HON);
        cho.put(s + 0.75, { on: (u) => mochi(y, u, [-0.04, 1.02, 0.345], [0, 0.94, -0.34], [0.12, 0.34, 0.93]) }, 0.7);
        y.hand('R', s + 0.4, 0.6, { p: [-0.02, 0.98, 0.17], f: [0.6, -0.3, -0.2], n: [0.2, -0.1, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] }); // 矢立から筆を
        const kaki = (u) => { const i = (u - s) * 1.0; return { p: [-0.075 - 0.012 * Math.sin(i * 0.9), 1.135 - 0.018 * (0.5 + 0.5 * Math.sin(i * 5.2)), 0.35 + 0.006 * Math.sin(i * 7.7)], f: [0.55, -0.55, 0.45], n: [0.75, 0.35, -0.5], hold: 'tsumami', pole: [-0.95, -0.5, 0.1] }; };
        fude.put(s + 1.0, { on: (u) => mochi(y, u, tePos(kaki, u), [0.18, 0.96, -0.2], [0, 0.2, 1]) });
        y.hand('R', s + 1.05, 0.6, kaki);
        y.look(s + 0.6, 0.6, [0.02, 0.52, 0]);
        y.trunk(s + 0.6, 0.8, { lean: 0.09, curl: 0.09 });
        const e2 = Math.min(s + 6.6, next - 6);
        fude.put(e2, null);
        y.hand('R', e2 - 0.4, 0.5, { p: [-0.02, 0.98, 0.17], f: [0.6, -0.3, -0.2], n: [0.2, -0.1, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
        y.te('R', e2 + 0.3, 0.7, 'hiza');
        y.hand('L', e2 + 0.1, 0.7, { p: [0.07, 1.13, 0.19], f: [-0.6, 0.2, 0.3], n: [-0.3, 0, -1], hold: 'tsumami', pole: [0.9, -0.6, 0] });
        cho.put(e2 + 0.1, { on: 'L', who: y, off: [0, 0, 0.05] }, 0.6);
        cho.put(e2 + 0.8, null);
        y.te('L', e2 + 0.9, 0.7, 'hiza');
        y.look(e2 + 0.4, 0.7, [0, 0.04, 0]);
        y.trunk(e2 + 0.4, 0.8, { lean: 0.05, curl: 0.03 });
        free = e2 + 1.8;
      }
      // ---- 間が空けば、外を見る・ひと言かわす・あくびをかみ殺す ----
      const end = next - 24;
      for (let n = 0; free + 1 < end; n++) {
        const s = free + 1.6 + ((i * 7 + n * 3) % 4) * 0.7, w = (i + n) % 4;
        if (s > end) break;
        if (w === 0) {
          // 若いほうが話しかけ、年かさのほうがうなずく
          y.look(s, 0.7, kita ? [0.95, 0.05, 0] : [-0.95, 0.03, 0]);
          if (!kita) y.say(s + 0.5, s + 2.3, { big: 0.35 });
          else y.look(s + 2.3, 0.35, [0.95, 0.2, 0]), y.look(s + 2.65, 0.4, [0.95, 0.05, 0]);
          y.look(s + 3.4, 0.8, [0, 0.04, 0]);
        } else if (w === 1) {
          y.look(s, 0.9, [kita ? -0.35 : 0.3, 0.02, 0]);
          y.look(s + 3.0, 0.8, [0, 0.05, 0]);
        } else if (w === 2 && !kita) {
          y.look(s, 0.6, [0.35, 0.14, 0]);
          y.aku(s + 0.5, s + 2.0, 0.45);
          y.hand('R', s + 0.2, 0.6, { p: [-0.03, 1.39, 0.17], f: [0.85, 0.45, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
          y.te('R', s + 2.2, 0.7, 'hiza');
          y.look(s + 2.4, 0.7, [0, 0.04, 0]);
        } else if (w === 2) {
          y.look(s + 0.9, 0.5, [0.95, 0.05, 0]); // あくびを見とがめる
          y.look(s + 3.0, 0.7, [0, 0.03, 0]);
        } else y.trunk(s, 1.0, { lean: 0.02, curl: 0.02 }), y.trunk(s + 2.4, 1.0, { lean: 0.05, curl: 0.03 });
        free = s + 4.4;
      }
    });
    for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
    out[name] = y;
  }

  return out;
}
/** 胸の前で持つ物の置き方（胸の座標）。 */
const mochi = (y, t, p, dirY, dirZ) => {
  const { chest: c, where: w } = y.muneAt(t);
  return { p: Nin.stage(w, c.point(p)), y: Nin.dirStage(w, c.dir(dirY)), z: Nin.dirStage(w, c.dir(dirZ)) };
};
const tePos = (f, u) => { const q = f(u).p; return [q[0] + 0.012, q[1] + 0.03, q[2] + 0.005]; };
