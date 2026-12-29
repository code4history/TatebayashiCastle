// 見どころ「伝説」の演出の一覧と、舞台の置き場所（three.js に頼らない。試験・点検から読める）。
//
// 演出は、見どころ（伝説）を選んだときに始まる 1 回きりの短い芝居。1 つの景 = 1 つのファイル（legends/<名前>.js。作り方は docs/legend-scenes.md）。
// 座標は、舞台の中心を原点にした局所の座標（m）: x = 右、y = 前（舞台の向きのほう）、z = 高さ。
// 札の文は本・記録のとおりに書き、動きは娯楽として脚色してよい。
import { toHeading, toWorld } from './legend_core.js';
import { SCENES } from './legends/index.js';

export { toWorld, toHeading };

/** 演出の名 → { dur 長さ（秒）, stage [東, 北, 向き], ref 舞台を決めたときの結ぶ物の位置と向き, reach, clear, zones, … }（各景の info）。 */
export const ACTS = Object.fromEntries(Object.entries(SCENES).map(([act, sc]) => [act, sc.info]));

/**
 * 舞台を、結ぶ物の位置と向きから決める。
 * 舞台は、決めたときの物（ref.a・ref.yaw）からの相対の位置と向きで持ち、物が動いたら付いていく。
 * yawDeg は、物の向き（設計図の yaw_deg。東から反時計回りの度）。分からなければ null（位置だけ付いていく）。
 * ref の無い景（水の上など、結ぶ物の無い景）は、控えの座標のまま。
 * 返り値: [東, 北, 向き, 回した角（度。見どころの視点を回すのに使う）]
 */
export function placeStage(act, anchor, yawDeg = null) {
  const ac = ACTS[act];
  const [sx, sy, h] = ac.stage;
  if (!ac.ref || !anchor) return [sx, sy, h, 0];
  const dyaw = yawDeg != null && ac.ref.yaw != null ? yawDeg - ac.ref.yaw : 0;
  const th = (dyaw * Math.PI) / 180;
  const vx = sx - ac.ref.a[0], vy = sy - ac.ref.a[1];
  const c = Math.cos(th), s = Math.sin(th);
  return [anchor[0] + vx * c - vy * s, anchor[1] + vx * s + vy * c, h - dyaw, -dyaw];
}

/** 演出の名から、時刻 t（秒）の姿を返す。始まる前は始めの姿、終わったあとは終わりの姿。 */
export const actState = (act, t) => (SCENES[act] ? SCENES[act].state(Math.min(Math.max(t, 0), SCENES[act].info.dur)) : null);

/** 見どころを選んだときの動き方（「選んで飛ぶ」から何秒あとに始めるか）。視点が飛ぶ間（約 1.2 秒）は、静かに待つ。 */
export const LEAD_SECONDS = 1.2;
