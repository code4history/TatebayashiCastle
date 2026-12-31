// 庭をながめて歩く隠居の動き（演出）。three.js に頼らない。道すじは model3d/people_niwa.py が、庭の空きから作る。
//
// 手を後ろで組んで、ゆっくり歩く。木の前では梢を見上げ、菜園や植木の前では、かがんで葉に触れ、ときどき腰を伸ばす。
// path.game = { way: 閉じた道すじ [[東, 北], …], stops: [[道のり, 秒, しぐさ, 見る先の東, 北], …], v: 速さ }（狐の輪と同じ書き方）。
import { DOWN, beat, blend, clamp, mix, smooth, span, toLocal, up, wrap } from './people_bugei_kata.js';
import { planOf, pointAt, run } from './people_niwa_kitsune.js';

const BACK = [0.075, 0.86, -0.165]; // 腰の後ろで組んだ手（右の手は x を返す）
export function niwaaruki(path, t) {
  const g = path.game,
    k = path.k,
    p = planOf(g),
    u = ((t % p.T) + p.T) % p.T;
  let i = p.legs.length - 1;
  while (i > 0 && u < p.legs[i].t0) i--;
  const q = p.legs[i],
    s = u - q.t0,
    still = s < q.stay,
    [d, v] = still ? [0, 0] : run(q, Math.min(q.long, s - q.stay)),
    far = q.from + d,
    [x, y] = pointAt(p, far),
    a = pointAt(p, far + 0.35),
    b = pointAt(p, far - 0.35),
    way = Math.atan2(a[0] - b[0], a[1] - b[1]);
  // 止まると、見る先へ、足を踏み替えて向き直る
  const turnW = still ? smooth((s - 0.1) / 1.3) * (1 - smooth((s - q.stay + 1.4) / 1.3)) : 0,
    face = q.see ? wrap(Math.atan2(q.see[0] - x, q.see[1] - y) - way) : 0,
    step = still && q.see ? 4 * turnW * (1 - turnW) * Math.min(1, Math.abs(face)) : 0;
  const m = { x, y, yaw: way + face * turnW, travel: far + 0.35 * Math.abs(face) * turnW, speed: v, stride: Math.max(smooth(v / 0.4), 0.45 * step), chat: 1, look: 0, nod: 0, bow: 0, gesture: 0, stoop: 0.03, t };
  const w = still ? smooth((s - 1.0) / 0.9) * (1 - smooth((s - q.stay + 1.9) / 0.9)) : 0;
  let right = up([-BACK[0], BACK[1], BACK[2]], k),
    left = up(BACK, k),
    hold = 1; // 後ろで組んでいる割合（右の手）
  if (q.what === 'ki') {
    // 梢を見上げて、枝ぶりを見る
    m.nod = -1.25 * w;
    m.stoop = mix(0.03, -0.1, w);
    m.look = 0.32 * w * Math.sin((s - 1) * 0.8);
  } else if (q.what === 'ha') {
    // かがんで、葉に触れる
    const to = toLocal([0.02, 0.36, 0.62], [0, 0], 0);
    m.stance = w > 0.01 ? 'crouch' : undefined;
    m.depth = 0.75 * w;
    m.stoop = 0.03 + 0.3 * w;
    m.nod = 0.75 * w;
    right = blend(blend(right, up(DOWN[-1], k), clamp(3 * w)), [to[0] + 0.05 * Math.sin(s * 1.7), to[1] + 0.03 * Math.sin(s * 2.6), to[2]], smooth((w - 0.3) / 0.7));
    left = blend(left, up([0.17, 0.52, 0.3], k), smooth((w - 0.2) / 0.8));
    hold = 1 - clamp(2 * w);
  } else {
    // 腰を伸ばして、あたりを見る
    const ache = span(s, 1.4, 4.2, 0.8) * w;
    m.stoop = 0.03 - 0.13 * ache;
    m.nod = -0.35 * ache;
    m.look = 0.6 * w * Math.sin((s - 1) * 0.7) * (1 - ache);
  }
  if (!still) {
    m.look = 0.45 * Math.sin(far * 0.62 + g.id) * smooth(v / 0.3);
    m.nod = 0.1 + 0.25 * beat((far * 0.21 + g.id) % 1, 0.5, 0.3);
  }
  m.arms = { [-1]: { to: right, elbow: hold > 0.5 ? [-0.75, -0.2, -0.6] : undefined }, 1: { to: left, elbow: hold > 0.5 ? [0.75, -0.2, -0.6] : undefined } };
  m.free = 0;
  return m;
}
export const INKYO_KINDS = { niwaaruki };
