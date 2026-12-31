// 居合の稽古の動き（演出）。三つ数えるほどの静けさから、抜き付け → 切り下ろし → 血振り → 納刀。three.js に頼らない。部品は people_bugei_kata.js。
//
// 刀は、鞘の口（鯉口）K と、抜ける向き e で決める。鞘に入っている間、刀身は −e を向き、右の手は K から e の向きへ離れていく（抜いた長さ s）。左の手は鯉口を握り、鞘を後ろへ引く。
// 刀身は 60 cm（makeKatana）。館林の居合の流派は、資料で見つかっていない。
import { DOWN, at, beat, blend, clamp, cross, dot, edge, held, keyed, mix, mod, okuri, since, smooth, span, strike, unit, up } from './people_bugei_kata.js';
import { arcTo } from './people_bugei_ken.js';

export const KATANA = { blade: 0.6, guard: 0.062, left: -0.15 }; // 刀身の長さ・右の手から鍔まで・右の手から左の手まで（m）
const K0 = [0.172, 0.925, 0.13], // 帯に差した鯉口（身長比）
  E0 = unit([-0.17, 0.26, 0.95]),
  K1 = [0.235, 0.875, -0.03], // 鞘を引いた所
  E1 = unit([-0.45, 0.3, 0.84]);
const IAI = 27, // ひと巡り
  NUKI = 5.6, // 抜き付ける
  KIRI = 6.95, // 切り下ろす
  CHI = 9.1, // 血振り
  NOTO = 11.2; // 納刀を始める
/** 向き [左・上・前] を、水平の角と仰ぎ角で混ぜる（刀身が、体の前を回る）。 */
const swing = (a, b, k) => {
  const az = (d) => Math.atan2(d[0], d[2]),
    el = (d) => Math.asin(clamp(d[1], -1, 1)),
    p = mix(az(a), az(b), k),
    q = mix(el(a), el(b), k);
  return [Math.sin(p) * Math.cos(q), Math.sin(q), Math.cos(p) * Math.cos(q)];
};
const square = (y, d) => unit(y.map((v, i) => v - dot(y, d) * d[i]));
const sword = (p, d, y) => ({ kind: 'katana', scale: 1, p, d, y: square(y, d), name: '刀' });

export function iai(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, IAI),
    m = at(g, 0, 0, 0);
  // 足: 抜き付けで右足を踏み出し、切り下ろしで、もう一歩。血振りで左足を引き付け、納めながら退く
  const moves = [[NUKI - 0.24, 0.5, [0, 0.36 * k]], [KIRI - 0.26, 0.5, [0, 0.3 * k]], [16.4, 0.7, [0, -0.33 * k]], [17.3, 0.7, [0, -0.33 * k]]],
    f = okuri(moves, u, 0, k, { fore: 0.1 * k + 0.09 * k * span(u, NUKI - 0.3, 15.5, 0.5), turn: 0.14 });
  Object.assign(m, at(g, f.x, f.z, 0), { feet: f.feet, speed: f.speed });
  // 鞘: 抜くときと納めるときに、左の手で後ろへ引いて、外へひねる
  const pull = smooth((u - NUKI + 0.62) / 0.55) * (1 - smooth((u - NUKI - 0.9) / 0.6)) + smooth((u - NOTO - 0.2) / 1.0) * (1 - smooth((u - NOTO - 2.5) / 1.5)),
    K = up(blend(K0, K1, pull), k),
    e = unit(blend(E0, E1, pull)),
    back = e.map((v) => -v);
  m.saya = { p: K, d: back };
  /** 鞘から s（m）だけ抜いた刀。 */
  const drawn = (s) => sword(K.map((v, i) => v + e[i] * (KATANA.guard + s)), back, [0, -1, 0]);
  const FRONT = sword(up([-0.3, 1.12, 0.41], k), unit([-0.24, 0.04, 0.97]), [1, 0.1, 0.2]), // 抜き付けた所（横一文字）
    TOP = { ...sword([0, 0, 0], [0, 0, 1], [0, 1, 0]), ...held(up([0, 1.5, 0.185], k), edge(2.3), -KATANA.left) },
    CUT = { ...TOP, ...held(up([0, 0.84, 0.27], k), edge(-0.12), -KATANA.left) },
    FURI = sword(up([-0.4, 0.93, 0.2], k), unit([-0.3, -0.34, 0.89]), [0.75, 0.5, 0.3]), // 血振り
    OUT = KATANA.blade * 0.985;
  let q,
    left = 0, // 左の手が柄にある割合
    grip = 0; // 左の手が鯉口にある割合
  const hand = smooth((u - 3.0) / 1.2) * (1 - smooth((u - 15.6) / 1.1)); // 右の手が柄にある割合
  if (u < NUKI) {
    // 静かに立つ → 手を掛ける → じりじり抜き、鞘を離れる瞬間に速くなる
    const s = OUT * (0.42 * smooth((u - 4.35) / 0.75) + 0.58 * clamp((u - 5.12) / (NUKI - 0.13 - 5.12)) ** 2.2),
      free = strike((u - NUKI + 0.13) / 0.13);
    q = drawn(s);
    if (free > 0) {
      const d = swing(q.d, FRONT.d, free);
      q = sword(blend(q.p, FRONT.p, free), d, blend(q.y, cross([0, 1, 0], d), smooth(free * 2)));
    }
    grip = smooth((u - 2.8) / 1.0);
  } else if (u < KIRI + 0.9) {
    q = u < NUKI + 0.42 ? FRONT : u < KIRI - 0.22 ? arcTo(FRONT, TOP, smooth((u - NUKI - 0.42) / (KIRI - 0.3 - NUKI - 0.42))) : arcTo(TOP, CUT, strike((u - KIRI + 0.22) / 0.22));
    left = smooth((u - NUKI - 0.72) / 0.3);
    grip = 1 - smooth((u - NUKI - 0.36) / 0.3);
  } else if (u < NOTO) {
    q = arcTo(CUT, FURI, smooth((u - CHI + 0.26) / 0.26));
    left = 1 - smooth((u - CHI + 0.62) / 0.3);
    grip = smooth((u - CHI + 0.35) / 0.5);
  } else {
    // 納刀: 刀身を左へ回して、峰を鯉口に載せ、先まで引いて、静かに納める
    const v = u - NOTO,
      turn = smooth(v / 1.35),
      at0 = drawn(OUT);
    if (v < 1.35) {
      const d = swing(FURI.d, at0.d, turn),
        mid = up([-0.13, 1.06, 0.45], k);
      const p = turn < 0.5 ? blend(FURI.p, mid, smooth(turn * 2)) : blend(mid, at0.p, smooth(turn * 2 - 1));
      q = sword(p, d, blend(FURI.y, at0.y, turn));
    } else q = drawn(OUT * (1 - smooth((v - 1.5) / 2.3)));
    grip = 1 - smooth((u - 15.9) / 1.1);
  }
  m.katana = q;
  // 右の手: 立っている間は下ろし、柄へ掛ける
  const right = { p: up(DOWN[-1], k), to: q.p, k: hand },
    mouth = K.map((v, i) => v - e[i] * 0.035),
    lh = q.p.map((v, i) => v + q.d[i] * KATANA.left),
    goal = left > 0 ? blend(mouth, lh, left) : mouth;
  m.arms = { [-1]: right, 1: { p: up(DOWN[1], k), to: goal, k: Math.max(grip, left) } };
  m.grips = { right: hand > 0.999 ? 1 : 0, saya: grip > 0.999 && left < 0.001 ? 1 : 0, left: left > 0.999 ? 1 : 0 };
  // 体
  const cut = span(u, KIRI - 0.2, KIRI + 1.4, 0.25);
  m.twist = 0.42 * smooth((u - 4.6) / 0.8) * (1 - smooth((u - NUKI + 0.12) / 0.16)) - 0.16 * span(u, NUKI - 0.02, NUKI + 0.8, 0.14) + 0.46 * smooth((u - NOTO - 0.5) / 0.9) * (1 - smooth((u - NOTO - 2.0) / 1.4));
  m.drop = 0.02 + 0.05 * span(u, 4.2, 10.5, 0.9) + 0.03 * cut;
  m.stoop = 0.02 + 0.05 * span(u, 4.0, NUKI, 0.6) + 0.09 * cut + 0.05 * span(u, NOTO + 0.4, 15, 0.8);
  m.look = -0.4 * m.twist;
  m.nod = -0.5 * (m.stoop / 0.29) + 0.35 * span(u, NOTO + 1.0, NOTO + 1.9, 0.4) + 0.75 * (span(u, 19.6, 21.4, 0.6) + 0); // 納めたあと、一礼
  m.bow = 1.2 * span(u, 19.4, 21.8, 0.8);
  m.look += 0.25 * Math.sin((u - 22) * 0.9) * span(u, 22, 26, 0.8);
  m.furu = since(u, [NUKI - 0.05, KIRI - 0.05, CHI], 1);
  m.fumikomu = since(u, f.step, 0.8);
  m.tsuba = since(u, [NOTO + 3.8], 1); // 鍔が鯉口に当たってからの秒
  m.free = 0;
  return m;
}
export const IAI_KINDS = { iai };
