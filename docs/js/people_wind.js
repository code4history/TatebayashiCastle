// 西風（秋・冬・雪）の中を歩く町の人（演出。館林の資料の裏づけは無い）。three.js に頼らない（試験から読める）。
//
// 風は wind.js の式（木の葉・暖簾・土ぼこりと同じ突風が、同じ時に通り過ぎる）。時刻は空の時計（main.js の weather.clock）。
//   西へ向かう人  前かがみになって頭を下げ、少し遅くなる
//   東へ向かう人  背を押されて、少し反り、少し速くなる
//   横から受ける人・立っている人  風上（西）へわずかに体を傾け、顔をそむける
//   裾と袖        風下（東）へなびく（gait.js の motion.wind）
//   手            笠を押さえる・袖で顔をかばう・着物の前を押さえる（手の空いている人の 3 人に 1 人ほど）
// 速さは、その人の時計の遅れ（People.waits の lag）で変える。道筋からは外れない。
// 担ぐ・引く・押す人と客、馬と口取り、遊びの組と立ち話の組は、歩みも姿勢も変えない（着物だけがなびく。手が道具や相手から離れないように）。
import { chance } from './people_rain.js';
import { WIND, windAt } from './wind.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;

/** 風が吹く季節か（春と夏は、そよぐくらいなので、町の人は変えない）。 */
export const windy = (season) => !!WIND[season] && WIND[season].base > 0.2;
/** 風の強さ w（0〜1）から、突風の度合い（0 = ふだんの風 〜 1）と、着物のなびき（0〜1）。 */
export const gustOf = (w) => smooth((w - 0.42) / 0.34);
export const flutterOf = (w) => clamp((w - 0.16) / 0.72);

export const HEAD_WIND = 0.3, // 向かい風の突風で、遅くなる割合
  TAIL_WIND = 0.15; // 追い風の突風で、速くなる割合

// 右の手のひらの行き先（形の座標。身長比）
const DOWN = [-0.24, 0.8, 0.06],
  BRIM = [-0.185, 1.5, 0.2], // 笠の縁
  FACE = [-0.045, 1.475, 0.215], // 額の前（袖が顔にかかる）
  HEM = [-0.075, 0.72, 0.235]; // 着物の前
/** その人の右の手の使い方: 'kasa'（笠を押さえる）・'kao'（袖で顔をかばう）・'suso'（着物の前を押さえる）・null。 */
export function gripOf(i, who) {
  if (!who.right || chance(i, 41) > (who.brim ? 0.75 : 0.4)) return null;
  if (who.brim) return 'kasa';
  return who.woman && chance(i, 42) < 0.6 ? 'suso' : 'kao';
}
const GOAL = { kasa: BRIM, kao: FACE, suso: HEM };

/**
 * 画面の近くの人（people.js の candidates）に、風を受けさせる。who(i) は people_rain.js の rainWho の返り値。
 * waits は人の番号 → { lag, … }（people_motion.js の giveWay と同じ表）。
 */
export function breeze(list, { clock, season, waits, dt, who }) {
  if (!windy(season)) return;
  for (const c of list) {
    const w = windAt(clock, c.x, c.y, season),
      f = flutterOf(w),
      g = gustOf(w);
    const m = (c.motion ||= { x: c.x, y: c.y, yaw: c.yaw, speed: 0, stride: 0, travel: 0 });
    // 風の吹いて行く向き（東）を、体の向きから見た [左, 前] に直す
    const yaw = c.yaw - (m.sway ?? 0);
    m.wind = { f, x: -Math.cos(yaw), z: Math.sin(yaw), t: clock + c.i * 1.7 };
    const into = -Math.sin(c.yaw), // 1 = 西を向く・-1 = 東を向く
      side = Math.cos(c.yaw); // 1 = 北を向く（風は左から）
    if (c.horse || c.groom || c.post || m.stance || m.play) continue;
    const p = who(c.i),
      walking = m.tx != null && m.speed > 0.15,
      calm = m.off || m.hidden ? 0 : 1;
    if (c.act === 'kaze') m.palm = [...DOWN, 0]; // 4 つめは、手を上げた割合
    if (walking && !c.fixed && calm) {
      const k = into > 0 ? HEAD_WIND * into * g : TAIL_WIND * into * g; // 正なら遅く
      m.speed *= 1 - k;
      m.stride = (m.stride ?? 1) * (1 - 0.35 * Math.max(0, k));
      if (dt > 0) {
        const s = waits.get(c.i) || { lag: 0, held: 0, ease: 1 };
        s.lag += k * dt;
        waits.set(c.i, s);
      }
    }
    // 遊びの組・立ち話の相手・道具を使う人は、体を傾けない
    if (c.path?.game || c.path?.idle || c.path?.maki || c.act === 'kasa') continue;
    const lean = (walking ? 1 : 0.45) * calm * (p.elder ? 0.6 : 1);
    m.stoop = (m.stoop ?? 0) + lean * g * (into > 0 ? 0.2 * into : 0.075 * into);
    m.roll = (m.roll ?? 0) - 0.05 * lean * g * side; // 風上の側へ
    if (!m.gesture) m.nod = (m.nod ?? 0) + lean * g * (0.35 + 0.75 * Math.max(0, into));
    if (!walking) m.look = mix(m.look ?? 0, clamp(-0.7 * side, -0.7, 0.7), 0.7 * g); // 立っている人は、顔をそむける
    // 笠・顔・着物の前へ、手をやる
    const hold = c.act === 'kaze' ? gripOf(c.i, p) : null;
    if (hold) {
      const up = smooth((g - 0.3 - 0.2 * chance(c.i, 43)) / 0.4) * (hold === 'kao' ? smooth((into + 0.5) / 0.6) : 1);
      m.palm = [...DOWN.map((v, n) => mix(v, GOAL[hold][n], up) + (n === 2 ? 0.1 * Math.sin(Math.PI * up) : 0)), up];
    }
  }
}
