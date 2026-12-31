// 夜の屋敷を歩く狐の動き（演出）。three.js に頼らない。道すじは model3d/people_niwa_kitsune.py、形と脚の運びは people_niwa_props.js。
//
// もとになる記録（『尾曳之跡』23〜25 頁）: 狐は「夜は藩士の邸中を徘徊して、食餌を索め、絶て人を憚るの状なく」。だから、驚いて走り去らず、縁の下や勝手口を順に嗅いで回る。
// path.game = { way: 閉じた道すじ [[東, 北], …], stops: [[道のり, 秒, しぐさ, 見る先の東, 北], …] }。どこにいるかと姿は、時刻だけで決まる。
import { clamp, mix, mod, smooth, span, wrap } from './people_bugei_kata.js';

const WALK = 0.72, // 歩く速さ（m/秒）
  TROT = 1.7, // 小走り
  ACC = 1.2,
  FAR = 7; // これより遠い所へは、小走りで行く
/** 脚 1 巡りで進む長さ（歩き・小走り。m）と、そのうち足が着いている割合。 */
export const PACE = [0.42, 0.6];
export const STANCE = [0.6, 0.5];
const LEG = 0.27; // 脚の付け根の高さ
/** 脚の振れ幅（ラジアン）。着いている間に足の下がる長さが、体の進む長さと同じになる値（足が地面で滑らない）。 */
export const SWING = PACE.map((l, i) => Math.asin((l * STANCE[i]) / (2 * LEG)));
const plans = new WeakMap();
/** 輪の、道のりと時刻の割り付け。g.v があれば、いつもその速さ（庭を歩く人）。 */
export function planOf(g) {
  let p = plans.get(g);
  if (p) return p;
  const n = g.way.length,
    at = [0];
  for (let i = 1; i <= n; i++) at.push(at[i - 1] + Math.hypot(g.way[i % n][0] - g.way[i - 1][0], g.way[i % n][1] - g.way[i - 1][1]));
  const L = at[n];
  let t = 0,
    beat = 0;
  const legs = g.stops.map(([from, stay, what, ...see], i) => {
    const len = mod(g.stops[(i + 1) % g.stops.length][0] - from, L) || L,
      trot = !g.v && len > FAR ? 1 : 0,
      top = Math.min(g.v ?? (trot ? TROT : WALK), Math.sqrt(len * ACC)),
      long = len / top + top / ACC,
      q = { from, len, stay, what, see: see.length ? see : null, t0: t, top, long, trot, beat };
    t += stay + long;
    beat += len / PACE[trot];
    return q;
  });
  plans.set(g, (p = { way: g.way, at, L, legs, T: t, beats: beat }));
  return p;
}
/** 道のり d の点。 */
export function pointAt({ way, at, L }, d) {
  d = mod(d, L);
  let lo = 0,
    hi = at.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (at[m] <= d) lo = m;
    else hi = m;
  }
  const k = (d - at[lo]) / (at[hi] - at[lo] || 1),
    a = way[lo],
    b = way[hi % way.length];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
/** 台形の速さで進んだ道のりと、いまの速さ。 */
export function run({ top, long, len }, s) {
  const r = top / ACC;
  if (s < r) return [0.5 * ACC * s * s, ACC * s];
  if (s > long - r) return [len - 0.5 * ACC * (long - s) ** 2, ACC * (long - s)];
  return [top * (s - r / 2), top];
}
export function kitsune(path, t) {
  const g = path.game,
    p = planOf(g),
    lap = Math.floor(t / p.T),
    u = t - lap * p.T;
  let i = p.legs.length - 1;
  while (i > 0 && u < p.legs[i].t0) i--;
  const q = p.legs[i],
    s = u - q.t0,
    still = s < q.stay,
    [d, v] = still ? [0, 0] : run(q, Math.min(q.long, s - q.stay)),
    far = q.from + d,
    [x, y] = pointAt(p, far),
    a = pointAt(p, far + 0.3),
    b = pointAt(p, far - 0.3),
    yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
  // 頭: 歩く間は低く、ときどき地面を嗅ぐ。止まると、しぐさごとに
  const w = still ? smooth(s / 0.6) * (1 - smooth((s - q.stay + 0.6) / 0.6)) : 0,
    nose = still ? 0 : 0.35 * Math.max(0, Math.sin(far * 0.55 + g.id)) * (q.trot ? 0.4 : 1);
  let down = mix(0.26, 0.12, q.trot * clamp(v / TROT)) + nose,
    turn = 0.12 * Math.sin(t * 0.9 + g.id),
    ears = 0,
    sit = 0;
  if (still) {
    const see = q.see ? clamp(-wrap(Math.atan2(q.see[0] - x, q.see[1] - y) - yaw), -1, 1) : 0; // 左が正
    if (q.what === 'kagu') {
      // 地面を嗅ぎ回る。ときどき顔を上げて、あたりを聞く
      const up = span(s, 0.52 * q.stay, 0.52 * q.stay + 1.5, 0.35);
      down = mix(down, mix(0.96 + 0.05 * Math.sin(s * 9), -0.05, up), w);
      turn = mix(turn, mix(0.5 * see + 0.32 * Math.sin(s * 1.9), 0.4 * Math.sin(g.id + i), up), w);
      ears = w * up;
    } else if (q.what === 'en') {
      // 縁の下をのぞいて嗅ぐ
      down = mix(down, 0.55 + 0.12 * Math.sin(s * 7), w);
      turn = mix(turn, see + 0.12 * Math.sin(s * 1.6), w);
      ears = 0.5 * w * Math.max(0, Math.sin(s * 2.3));
    } else {
      // 腰を下ろすか、立ったまま、耳を立てて聞く
      sit = (g.id + i) % 2 ? smooth((s - 0.2) / 0.8) * (1 - smooth((s - q.stay + 0.9) / 0.7)) : 0;
      down = mix(down, -0.12, w);
      turn = mix(turn, 0.75 * Math.sin((s - 0.8) * 1.05) * smooth((s - 0.6) / 0.8), w);
      ears = w;
    }
  }
  const beat = lap * p.beats + q.beat + d / PACE[q.trot];
  return {
    x, y, yaw, travel: far, speed: v, stride: 0, chat: 0, look: 0, nod: 0, bow: 0, gesture: 0, ghost: true, t,
    act: null, // 夜に歩く人が提げる提灯を、持たせない
    kitsune: { beat, trot: q.trot, go: smooth(v / 0.35), v, down, turn, ears, sit, id: g.id },
  };
}
export const KITSUNE_KINDS = { kitsune };
