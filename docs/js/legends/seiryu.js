// 清竜様の井戸（『館林の伝説』56〜57 頁）。延宝 4 年（1676）の春、福寿院の井戸から水が一丈余り噴き上がり、近くの町屋が水浸しになった。
// 水路を掘って城の濠へ落とすと収まり、井戸の底に、十二単の女官姿の清竜権現が光り輝いていた。井戸の脇に社が再建され、参詣でにぎわった。
// 舞台は、福寿院の境内。原点 = 井戸のまん中、x = 東、y = 北。井戸の縁は ±0.68（高さ 0.54）・柱は ±0.9・軒は前後（y ±1.3）で高さ 1.9、妻（東西）は下まで 2.07 空く。
// 社は (−7, −6)（東向き）、濠は西へ 66 m（木戸守の長屋の北を抜けて、地面が下がる）。
//
// 筋（秒）: 0〜5 昼。釣瓶で水を汲む母と、そばの子。桶が揺れ、井戸がしぶきを吐く ／ 5〜11.8 水が噴き上がり、あふれて町屋のほうへ広がる。母は子の手を引き、荷を抱えた人が逃げる ／
//   11.8〜16 夕暮れ。鍬で水路を掘り、最後の土を切る ／ 16〜22 水が水路を走り、夕日の中を濠へ落ちる ／ 22.2〜25.4 夜。提灯を頼りに、こわごわ井戸をのぞき込む ／
//   25.4〜29.7 底からの光が、皆の顔を下から照らす。底に、女官の姿 ／ 29.7〜36.6 光の玉が井戸を出て、十二単の清竜権現になる。扇を下ろして、顔を見せる ／ 36.6〜41.6 袖を広げる。皆が手を合わせる ／ 41.6〜45 光は、社へ
import * as THREE from 'three';

import { clamp01, easeIn, easeOut, hash, hold, lerp, lerpAng, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { glowSprite, lam } from '../legend_kit.js';
import { makeHoe } from '../legend_props.js';
import { act, hang, openHand, place, pray, rigFigure } from '../legend_rig.js';
import { makeChochin, makeTeoke } from '../legend_tools.js';
import { gongenPicture, makeGongen } from './gongen.js';
import { P, burstOf, groundPatch, makeChannel, makeDrops, makeEnv, makeFlight, makeFlood, makeFountain, makePool, makeRings, makeShaft, makeWellShaft } from './mizu.js';

const DUR = 45;
const RUMBLE = 2.6, SPIT = 4.2, BLOW = 5.3; // 桶が揺れ始める・しぶきを吐く・噴き上がる
const DUSK = 11.8, BREAK = 15.8, MOAT = 20.3, NIGHT = 22.2; // 場面の切り替わり・最後の土を切る・水が濠に着く・夜
const GLIM = 25.4, BALL = 29.7, FORM = 31.7, FACE = 34.0, BLESS = 37.4, GONE = 41.6; // 底の光・光の玉が出る・姿になる・顔を見せる・袖を広げる・光に戻る
const PRAY = 35.2; // 皆が手を合わせ始める
const DEITY = [2.35, 0], FRONT = 74; // 権現が浮かぶ所と、向く方（カメラの側）
const SHRINE = [-4.9, -6.0];
/** 水路（井戸の溜まりから、西の濠まで）。木を避け、長屋の北を抜け、濠端の柵は、支柱の間（y −3.93〜−3.12）の、下の横木の下を通す。 */
const CANAL = [[-1.7, 0.45], [-4, 0.95], [-7.2, 1.55], [-12, 2.35], [-20, 3.9], [-29, 3.7], [-41, 0.9], [-51, -2.1], [-57, -3.35], [-60.6, -3.525], [-64.5, -3.5], [-68.5, -3.4]];
const CANAL_LEN = 68, FENCE = 60.2; // 長さ・柵を抜ける所（道にそった長さ）

// ---------------------------------------------------------------- 人の動き
// 昼: 母（釣瓶を引く）・子（桶のそばにしゃがむ）・行商・荷を担いだ男・包みを抱えた女
const GRAB = 6.0; // 母が、子の手を取る
const day = {
  mother: walker({ at: [1.02, 0], yaw: 270 }, [{ until: 4.3 }, { face: 62, dur: 0.34 }, { go: [[2.3, 0.75], [4.5, 2.4], [4.15, 4.5], [1.6, 6.2], [-2.6, 7.1], [-9.5, 9.0], [-15, 9.8]], run: true, speed: 3.3, r: 1.3 }]),
  pedlar: walker({ at: [7.2, -7.4] }, [{ go: [[2.0, -7.0]], speed: 1.15 }, { face: [0, 0] }, { until: 6.4 }, { go: [[-1.2, -8.6], [-4.4, -9.6]], run: true, speed: 2.7 }, { face: [0, 0] }]),
  porter: walker({ at: [15.6, 1.6], t: 5.9 }, [{ go: [[12.2, 3.4], [6.6, 6.6], [0.6, 12.4], [-4, 15]], run: true, speed: 2.35, r: 2 }]),
  wife: walker({ at: [16.6, 2.6], t: 6.2 }, [{ go: [[13.4, 5.0], [8.6, 8.6], [2.8, 14.6]], run: true, speed: 2.25, r: 2 }]),
};
const childRun = walker({ at: [2.12, 1.45], yaw: 235 }, [{ until: 4.26 }, { face: 72, dur: 0.38 }, { go: [[3.3, 1.75], [5.5, 2.95]], run: true, speed: 2.6, r: 0.5 }]);
/** 子: 噴き出す水に、先に逃げ出す。追いついた母に手を取られてからは、母の右手の側（水と反対の側）に付いて走る（つないだ手が離れない）。 */
day.child = (t) => {
  const q = childRun(t);
  if (t <= GRAB - 0.35) return q;
  const m = day.mother(t), k = rise(t, GRAB - 0.35, GRAB + 0.45), h = (m.yaw * Math.PI) / 180, tx = m.x + 0.56 * Math.cos(h) + 0.34 * Math.sin(h), ty = m.y - 0.56 * Math.sin(h) + 0.34 * Math.cos(h); // 母の右手の側・少し前
  return { ...m, x: lerp(q.x, tx, k), y: lerp(q.y, ty, k), yaw: lerpAng(q.yaw, m.yaw, k), travel: q.travel + 1.3 * (m.travel - day.mother(GRAB - 0.35).travel), run: true };
};
// 夕暮れ: 鍬の 3 人と、指図する僧。1 人めは、最後に溜まりの縁へ寄って、土を切る
const DIG = [
  { at: [-5.0, 2.32], yaw: 180, to: [-3.15, 1.98] },
  { at: [-6.6, 0.28], yaw: 0, to: [-4.55, -0.14] },
  { at: [-8.3, 2.92], yaw: 180, to: [-6.3, 2.55] },
];
const BEAT = 1.02, SHIFT = 13.45;
const diggers = DIG.map((d, i) => walker({ at: d.at, yaw: d.yaw, t: DUSK }, [{ until: SHIFT + 0.12 * i }, { go: [d.to], speed: 1.5, r: 0.1 }, { face: d.yaw }]));
const guide = walker({ at: [-9.9, 0.3], yaw: 60, t: DUSK }, [{ until: 12.4 }, { face: 278, dur: 0.45 }, { until: BREAK + 0.1 }, { face: 262 }]);
// 夜: 井戸を囲んでのぞき込み、光に退いて、権現の前（東の側）の左右に座る
const PEEP = [ // 始めの所・のぞく所・逃げて座るまでの道
  { key: 'monk', from: [-4.9, 0.7], at: [-1.32, 0.05], flee: [[-1.75, -1.5], [-0.3, -2.4], [1.1, -2.5]] },
  { key: 'dig0', from: [-4.6, 3.3], at: [-0.72, 1.42], flee: [[-0.4, 2.0], [1.0, 2.05]] },
  { key: 'dig1', from: [-2.4, 5.3], at: [0.02, 1.48], flee: [[0.8, 2.3], [2.15, 2.62]] },
  { key: 'dig2', from: [0.4, -5.6], at: [0.62, -1.48], flee: [[1.3, -2.2], [3.9, -2.65]] },
  { key: 'mother', from: [-2.3, -4.8], at: [-0.3, -1.46], flee: [[0.5, -2.3], [2.7, -2.95]] },
  { key: 'child', from: [-3.0, -5.3], at: [-0.98, -1.55], flee: [[0.0, -2.9], [2.1, -2.55]] },
];
const night = Object.fromEntries(PEEP.map((p, i) => {
  const half = [lerp(p.from[0], p.at[0], 0.74), lerp(p.from[1], p.at[1], 0.74)], look = (q) => [DEITY[0] - 0 * q[0], DEITY[1]];
  return [p.key, walker({ at: p.from, t: NIGHT - 1.4 }, [
    { go: [half], speed: 1.15 }, { until: 23.5 + 0.16 * ((i * 5) % 6) }, { go: [p.at], speed: 0.72, r: 0.3 }, { face: [0, 0] }, { until: BALL + 0.25 + 0.09 * ((i * 4) % 6) },
    { go: p.flee, speed: 2.3, run: true, r: 0.5 }, { face: look(p.at) }, { mark: '座る' }])];
}));
/** あとから、鳥居のほうから来て座る 2 人（参詣）。 */
const late = [
  walker({ at: [10.5, 5.6], t: 31.4 }, [{ go: [[7.2, 5.4], [3.05, 3.2]], speed: 2.1 }, { face: DEITY }, { mark: '座る' }]),
  walker({ at: [11.6, -5.6], t: 30.6 }, [{ go: [[6.4, -4.9], [0.9, -4.0], [-0.45, -2.45]], speed: 2.5 }, { face: DEITY }, { mark: '座る' }]),
];

/** 鍬の 1 打ち: u（0〜1）から、振り上げ up と、引き drag。0.66 で当たる。 */
function stroke(u) {
  const up = u < 0.46 ? sm(u / 0.46) : u < 0.53 ? 1 : 1 - easeIn((u - 0.53) / 0.13);
  return { up: clamp01(up), drag: u > 0.68 ? sm((u - 0.68) / 0.2) * (1 - sm((u - 0.88) / 0.12)) : 0 };
}
const phase = (t, i) => (t - DUSK) / BEAT + 0.35 + i * 0.36;
/** 鍬が土に当たる時刻（しぶきと泥を出す）。 */
const HITS = DIG.flatMap((d, i) => Array.from({ length: 5 }, (_, n) => ({ i, t: DUSK + (n + 0.66 - 0.35 - i * 0.36) * BEAT })).filter((h) => h.t > DUSK && h.t < BREAK + 0.1 && Math.abs(h.t - SHIFT - 0.7) > 0.62));

/** あふれた水の、まん中から水ぎわまで（m）。 */
const spread = (t) => 17 * rise(t, BLOW + 0.2, 12.4) ** 0.72;
const blow = (t) => (t < BLOW ? 0.16 * pulse(t, SPIT + 0.16, 0.42) : t < DUSK ? easeOut((t - BLOW) / 1.7) : lerp(0.82, 0.5, rise(t, 13, BREAK - 0.4)) * (1 - rise(t, BREAK + 0.6, BREAK + 3.6)));
const head = (t) => (t < BREAK ? 0 : 1.4 * (t - BREAK) + 62.5 * clamp01((t - BREAK) / (MOAT - BREAK)) ** 1.75);

function state(t) {
  const n = t >= NIGHT, up = rise(t, BALL, BALL + 1.0), out = rise(t, BALL + 0.6, FORM);
  const form = rise(t, FORM, FORM + 1.7) * (1 - rise(t, GONE, GONE + 1.5));
  return {
    fade: hold(t, 0, 0.9, DUR - 1.3, DUR),
    sky: { dusk: hold(t, 9.8, DUSK + 0.4, 21.0, 22.6), night: 0.86 * rise(t, 20.8, NIGHT), dawn: 0 },
    part: t < DUSK ? 'day' : t < NIGHT ? 'dusk' : 'night',
    // 釣瓶: 桶の高さと、震え
    pail: { z: t < 1.75 ? lerp(-0.55, 0.92, sm(t / 1.75)) : 0.92, shake: hold(t, RUMBLE, RUMBLE + 0.5, BLOW + 0.2, BLOW + 0.3), gone: t > BLOW + 0.12 },
    rumble: hold(t, RUMBLE, SPIT, BLOW, BLOW + 0.2),
    water: { k: blow(t), t },
    flood: t < DUSK ? { d: spread(t), wet: spread(t), foam: 1 } : { d: lerp(14, 0, rise(t, BREAK + 0.5, 20.4)), wet: 15 * (1 - 0.35 * rise(t, 24, 40)), foam: 1 - rise(t, BREAK, BREAK + 2), a: t < NIGHT ? 1 : 0 },
    canal: { dug: [t < BREAK ? lerp(8.6, 3.4, rise(t, DUSK, BREAK - 0.1)) : t < NIGHT ? 0 : 3.6, CANAL_LEN], head: Math.min(CANAL_LEN, head(t)), a: t < NIGHT ? 1 : 0 },
    dig: DIG.map((_, i) => {
      const s = diggers[i](t), p = phase(t, i), u = p - Math.floor(p), stop = rise(t, BREAK + 0.02 + 0.1 * i, BREAK + 0.4 + 0.1 * i);
      const q = stroke(u), work = (1 - stop) * (1 - hold(t, SHIFT - 0.25, SHIFT + 0.05, SHIFT + 0.85, SHIFT + 1.25));
      return { s, up: q.up * work, drag: q.drag * work, cheer: rise(t, BREAK + 0.5 + 0.15 * i, BREAK + 1.1 + 0.15 * i) };
    }),
    guide: { s: guide(t), point: hold(t, 12.2, 12.8, 14.4, 15.0) + rise(t, BREAK + 0.2, BREAK + 0.7) },
    seen: rise(t, GLIM, GLIM + 1.4), fig: hold(t, 26.9, 28.0, BALL - 0.2, BALL + 0.4),
    glow: hold(t, GLIM, 27.8, BALL + 0.6, FORM + 1.5), peek: hold(t, 27.0, 28.0, BALL - 0.1, BALL + 0.6), // peek = カメラが、井戸をのぞき込んでいる間
    awe: PEEP.map((_, i) => hold(t, GLIM + 0.5 + 0.13 * ((i * 5) % 6), GLIM + 0.85 + 0.13 * ((i * 5) % 6), GLIM + 1.7, GLIM + 2.5)),
    ball: { a: hold(t, BALL - 0.1, BALL + 0.35, FORM + 0.5, FORM + 1.4), x: DEITY[0] * out, y: DEITY[1] * out, z: lerp(0.35, 1.05, up) + 1.35 * out },
    deity: { a: form, z: 1.02 + 0.07 * Math.sin(t * 0.9) + 0.5 * rise(t, FORM, FACE + 1.4) + 0.12 * rise(t, FACE, GONE), fan: 1 - rise(t, FACE, FACE + 1.3), bless: rise(t, BLESS, BLESS + 1.8), nod: 0.75 * rise(t, FACE + 1.0, FACE + 2.2) },
    pray: rise(t, PRAY, PRAY + 1), bow: hold(t, 39.3, 40.2, 41.4, 42.4),
    holy: rise(t, GONE + 0.9, GONE + 2.2),
    n,
  };
}

// ---------------------------------------------------------------- カメラ
const canalAt = (() => { // 水路の、始まりから s m の点（折れ線の長さで引く）
  const acc = [0];
  for (let i = 1; i < CANAL.length; i++) acc.push(acc[i - 1] + Math.hypot(CANAL[i][0] - CANAL[i - 1][0], CANAL[i][1] - CANAL[i - 1][1]));
  return (s) => { let i = 0; while (i < CANAL.length - 2 && acc[i + 1] < s) i++; const u = clamp01((s - acc[i]) / (acc[i + 1] - acc[i])); return [lerp(CANAL[i][0], CANAL[i + 1][0], u), lerp(CANAL[i][1], CANAL[i + 1][1], u)]; };
})();
/** 水の先を追うカメラの、見る点（ゆるやかに走り出して、ゆるやかに止まる）。 */
const chase = (t) => { const [x, y] = canalAt(65 * sm((t - BREAK + 0.1) / 6.1)); return [x, y, lerp(0.45, -2.4, sm((-x - 46) / 21))]; };
const cam = shots([
  { t: 0, at: [0.5, 0.3, 1.15], dist: 10.5, az: 306, el: 6, lens: 1.6 },
  { t: 2.4, at: [0.75, 0.35, 1.05], dist: 7.0, az: 313, el: 5, lens: 1.75 },
  { t: 4.3, at: [0.75, 0.3, 1.05], dist: 6.4, az: 316, el: 5, lens: 1.75 },
  { t: 6.0, at: [0.3, 0.8, 1.7], dist: 12.5, az: 315, el: 4, lens: 1.35 },
  { t: 8.2, at: [0.6, 1.2, 1.6], dist: 16, az: 316, el: 7, lens: 1.4 },
  { t: 11.75, at: [5.2, 5.0, 1.25], dist: 13.5, az: 312, el: 6, lens: 1.6 },
  { t: DUSK, at: [-5.0, 1.1, 0.95], dist: 8.6, az: 50, el: 5, lens: 1.6, cut: true },
  { t: 14.2, at: [-4.6, 1.05, 0.9], dist: 7.8, az: 53, el: 6, lens: 1.7 },
  { t: BREAK, at: [-4.0, 1.0, 0.55], dist: 7.2, az: 58, el: 12, lens: 1.6 },
  { t: 17.9, at: chase, follow: 0.35, dist: 9.5, az: 87, el: 14, lens: 1.4 },
  { t: 19.2, at: chase, follow: 0.35, dist: 12, az: 88, el: 15, lens: 1.4 },
  { t: 20.8, at: chase, follow: 0.35, dist: 11, az: 81, el: 34, lens: 1.35 },
  { t: NIGHT - 0.05, at: chase, follow: 0.35, dist: 9, az: 74, el: 48, lens: 1.4 }, // 濠に広がる水の輪が、暗くなって
  { t: NIGHT, at: [-0.05, 0, 0.62], dist: 4.4, az: 98, el: 34, lens: 1.6, cut: true }, // 静まった、暗い井戸の口へ
  { t: 23.5, at: [-0.4, 0, 1.12], dist: 8.2, az: 96, el: 7, lens: 1.7 },
  { t: 24.8, at: [-0.35, 0, 1.08], dist: 6.4, az: 92, el: 7, lens: 1.75 },
  { t: 26.5, at: [-0.4, 0, 1.0], dist: 5.0, az: 90, el: 10, lens: 1.8 },
  { t: 27.5, at: [-0.2, 0, 0.85], dist: 2.6, az: 90, el: 24, lens: 1.35 }, // 妻の下をくぐって
  { t: 28.4, at: [0.02, 0, 0.35], dist: 1.74, az: 90, el: 64, lens: 1.15 }, // 井戸の口から、深い底をのぞく
  { t: 29.5, at: [-0.02, 0, 0.3], dist: 1.72, az: 90, el: 65, lens: 1.35 },
  { t: 30.4, at: [0.1, 0, 1.0], dist: 3.9, az: 88, el: 16, lens: 1.35 },
  { t: 31.6, at: [1.0, 0, 1.6], dist: 7.6, az: 82, el: 5, lens: 1.5 },
  { t: 33.4, at: [2.3, 0, 2.35], dist: 6.6, az: 78, el: -5, lens: 1.6 },
  { t: 35.4, at: [2.37, 0, 3.02], dist: 3.9, az: 76, el: -7, lens: 2.5 },
  { t: 36.6, at: [2.37, 0, 3.0], dist: 4.0, az: 75, el: -7, lens: 2.4 },
  { t: 38.8, at: [2.3, 0, 2.15], dist: 7.6, az: 72, el: -2, lens: 1.55 },
  { t: 41.4, at: [1.9, -0.4, 1.95], dist: 8.8, az: 66, el: 1, lens: 1.5 },
  { t: 45, at: [-1.6, -3.0, 1.4], dist: 10, az: 58, el: 4, lens: 1.6 },
]);
function hero(t) {
  if (t < BLOW) return { at: [day.mother(t).x, day.mother(t).y, 1.25] };
  if (t < DUSK) return { at: [-1.5, 1.9, 1.5] }; // 手前の側の、水の膜
  if (t < BREAK + 0.5) { const s = diggers[1](t); return { at: [s.x, s.y, 1.1] }; }
  if (t < 20.6) { const [x, y] = canalAt(Math.min(62, head(t))); return { at: [x, y, lerp(0.3, -0.3, clamp01((-x - 46) / 16))] }; } // 水の先
  if (t < NIGHT) return null;
  if (t < 27) return { at: [-1.3, 0, 1.25] };
  if (t < BALL) return { at: [0, 0, 0.55] };
  if (t < FORM) return null;
  if (t < GONE + 0.8) return { at: [DEITY[0], DEITY[1], 3.0] };
  return null;
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 2 点の間に、棒（高さ 1 の円柱）を渡す。 */
const UP = V(0, 1, 0), dv = V(0, 0, 0);
function span(m, a, b, r) {
  dv.copy(b).sub(a);
  const l = dv.length() || 1e-4;
  m.position.copy(a).addScaledVector(dv, 0.5);
  m.quaternion.setFromUnitVectors(UP, dv.multiplyScalar(1 / l));
  m.scale.set(r, l, r);
}

function build() {
  const g = new THREE.Group(), root = new THREE.Group(), env = makeEnv();
  g.add(root);
  // ---- 水と光
  const fountain = makeFountain(env, { from: SPIT, to: 19.2, top: 3.35 });
  const east = (a) => 1 + 0.42 * Math.max(0, Math.cos(a - Math.PI / 2)) ** 3 + 0.1 * Math.sin(a * 3 + 1);
  const flood = makeFlood(env, { max: 21, segs: 76, rings: 20, reach: east, tint: 0x6b6f62, body: 0.5 });
  const canal = makeChannel(env, CANAL, { spill: 61.8, narrow: [{ at: FENCE, len: 2.2, k: 0.66 }] });
  const well = makeWellShaft(env, { half: 0.485, depth: 1.3, picture: gongenPicture(), up: 90, lift: 0.56, zoom: 1.7 }); // 深い底に、権現の姿
  well.mesh.position.y = 0.562;
  const frame = new THREE.Group(); // 井戸の口の木の枠（模型の水の、口からの盛り上がりを隠す）
  for (const [x, z, w, d] of [[0, 0.52, 1.16, 0.09], [0, -0.52, 1.16, 0.09], [0.52, 0, 0.09, 0.95], [-0.52, 0, 0.09, 0.95]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), lam(0x6d5237)); m.position.set(x, 0.555, z); m.receiveShadow = true; frame.add(m); }
  frame.userData.touch = frame.userData.stay = true;
  const list = [], rings = [];
  for (let i = 0; i < 5; i++) list.push(...burstOf({ t: RUMBLE + 0.25 + 0.34 * i, at: P(0, 0, 0.6), n: 7 + 5 * i, up: 1.6 + 0.35 * i, out: 0.35, spread: 0.3, s: 0.035, life: 0.6, seed: i }));
  list.push(...burstOf({ t: SPIT, at: P(0, 0, 0.6), n: 90, up: 4.4, out: 0.9, spread: 0.3, s: 0.055, life: 0.95, dt: 0.25, seed: 9 }));
  for (const [k, w] of [['mother', 0], ['child', 1], ['porter', 0], ['wife', 0], ['pedlar', 0]]) for (let t = 6.0; t < DUSK; t += 0.2) { // 水の中を走る足もと
    const s = day[k](t), r = Math.hypot(s.x, s.y);
    if (s.v < 0.8 || r > spread(t) * east(Math.atan2(s.x, s.y))) continue;
    list.push(...burstOf({ t, at: P(s.x, s.y, 0.05), n: 8, up: 2.1, out: 1.1, spread: 0.18, s: 0.05, life: 0.55, seed: t * 7 + w }));
    if (Math.round(t * 5) % 2) rings.push({ t, p: P(s.x, s.y, 0.07), r: 0.9, life: 1.0, a: 0.6, n: 2 });
  }
  const fallAt = canalAt(64.2);
  for (let i = 0; i < 12; i++) list.push(...burstOf({ t: MOAT + 0.05 + 0.15 * i, at: P(fallAt[0] - 0.6, fallAt[1], -2.55), n: 26, up: 2.6, out: 1.5, spread: 0.5, s: 0.09, life: 0.9, seed: 40 + i }));
  for (let i = 0; i < 7; i++) rings.push({ t: MOAT + 0.1 + 0.3 * i, p: P(fallAt[0] - 1.9, fallAt[1], -2.53), r: 4.6, life: 2.2, a: 1, n: 4 });
  const drops = makeDrops(env, list, { floor: -2.6 });
  const mud = makeDrops(env, HITS.flatMap((h, n) => { const s = diggers[h.i](h.t), d = DIG[h.i].yaw ? -1 : 1; return burstOf({ t: h.t, at: P(s.x, s.y + d * 1.02, 0.12), n: 26, up: 2.5, out: 0.9, spread: 0.14, s: 0.07, life: 0.75, dt: 0.05, seed: n * 3 + 50, dir: P(-0.4, -d * 0.7, 0) }); }).concat(burstOf({ t: BREAK + 0.02, at: P(-3.1, 0.85, 0.12), n: 90, up: 3.6, out: 1.8, spread: 0.4, s: 0.09, life: 0.9, seed: 91 })), { color: 0x6d5138, floor: 0.02 });
  const ripples = makeRings(env, rings);
  // 光: 井戸の口からの柱・玉・地面の照り・飛ぶ粒（井戸 → 権現、権現 → 社）
  const shaft = makeShaft(env, { r0: 0.42, r1: 1.15, color: 0xffdf9a });
  const ball = glowSprite(0xfff0c4, 1, 0), core = glowSprite(0xffffff, 1, 0), veil = glowSprite(0xffd68c, 1, 0), pool = makePool(0xffc878, 9), shrineGlow = glowSprite(0xffcf86, 5.5, 0), door = glowSprite(0xffe8bc, 1.9, 0);
  const body = (i) => { const a = hash(i * 1.7) * Math.PI * 2, h = hash(i * 2.9), w = lerp(0.62, 0.16, h ** 0.7), z = (i < 500 ? 1.1 : 1.65) + 1.75 * h; return P(DEITY[0] + Math.cos(a) * w * 0.7, DEITY[1] + Math.sin(a) * w, z); };
  for (const o of [ball, core, veil]) o.material.depthTest = false; // まぶしさは、井戸の柱や軒に切られない
  const swirl = makeFlight(env, [
    ...Array.from({ length: 260 }, (_, i) => ({ t: BALL + 0.1 + 2.2 * hash(i * 5.1), life: 1.2 + 0.9 * hash(i * 7.7), a: P(0.3 * (hash(i) - 0.5), 0.3 * (hash(i * 2) - 0.5), 0.5), b: body(i), bow: V(1.2 * (hash(i * 3) - 0.5), 0.5 * hash(i * 4), 1.6 * (hash(i * 6) - 0.5)), s: 0.05 + 0.07 * hash(i * 8), k: 0.9 })),
    ...Array.from({ length: 330 }, (_, i) => ({ t: GONE + 1.3 * hash(i * 3.7), life: 1.5 + 0.7 * hash(i * 6.1), a: body(i + 500), b: i % 4 ? P(SHRINE[0] - 0.4, SHRINE[1] + 1.1 * (hash(i * 9) - 0.5), 0.75 + 1.1 * hash(i * 11)) : P(0.3 * (hash(i) - 0.5), 0.3 * (hash(i * 2) - 0.5), 0.6), bow: V(0.9 * (hash(i * 3) - 0.5), 1.4 * hash(i * 4) + 0.3, 1.2 * (hash(i * 6) - 0.5)), s: 0.05 + 0.07 * hash(i * 8), k: 0.95 })),
    ...Array.from({ length: 120 }, (_, i) => { const a = hash(i * 1.3) * Math.PI * 2, r = 0.8 + 3.2 * hash(i * 2.7); const p = P(DEITY[0] + Math.cos(a) * r, DEITY[1] + Math.sin(a) * r, 4.2 + 1.0 * hash(i * 5)); return { t: BLESS + 0.2 + 4.6 * hash(i * 3.3), life: 2.6 + hash(i * 4), a: p, b: p.clone().add(V(0.4 * (hash(i * 6) - 0.5), -3.9, 0.4 * (hash(i * 7) - 0.5))), s: 0.045 + 0.05 * hash(i * 8), k: 0.7 }; }), // 袖から降る光
  ], { colors: [0xffb94e, 0xffe2a0] });
  root.add(fountain.group, flood.mesh, canal.group, well.mesh, frame, drops, mud, ripples, shaft.mesh, ball, core, veil, pool, shrineGlow, door, swirl);

  // ---- 釣瓶と桶
  const wood = lam(0x6f5338), hemp = lam(0xb39a68);
  const gear = new THREE.Group();
  gear.userData.touch = true;
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 10), wheel = new THREE.Mesh(cyl, wood), ropeW = new THREE.Mesh(cyl, hemp), ropeE = new THREE.Mesh(cyl, hemp), tail = new THREE.Mesh(cyl, hemp), hook = new THREE.Mesh(cyl, wood);
  wheel.rotation.x = Math.PI / 2; wheel.scale.set(0.095, 0.05, 0.095); wheel.position.set(-0.05, 1.9, 0);
  hook.scale.set(0.012, 0.16, 0.012); hook.position.set(-0.05, 2.02, 0);
  const pail = makeTeoke(), tub = makeTeoke();
  pail.scale.setScalar(0.82);
  tub.userData.touch = tub.userData.stay = pail.userData.touch = true;
  gear.add(wheel, hook, ropeW, ropeE, tail, pail);
  for (const m of [ropeW, ropeE, tail, wheel]) m.castShadow = true;
  root.add(gear, tub);

  // ---- 人
  const who = (role, id, seed, label, o = {}) => { const f = rigFigure({ role, id, seed, ...o }); Object.assign(f.group.userData, { label, indoor: '井戸の軒の下に立ってのぞく' }); g.add(f.group); return f; };
  const mother = who('onna', 61, 3, '母'), child = who('kodomo', 5, 1, '子'), pedlar = who('chonin', 14, 2, '行商'), porter = who('chonin', 6, 0, '荷を担ぐ男', { detail: false }), wife = who('onna', 74, 1, '包みの女', { detail: false });
  const men = [who('chugen', 14, 1, '掘る男1'), who('shokunin', 9, 4, '掘る男2'), who('chonin', 22, 5, '掘る男3')], monk = who('bozu', 4, 1, '住僧');
  child.group.userData.close = true;
  const hoes = men.map((f) => { const h = makeHoe(); h.userData.touch = true; f.group.add(h); return h; });
  const pack = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 9), lam(0x3f6b52)), chest = new THREE.Group(), bundle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), lam(0x8a4a5c));
  pack.scale.set(1.15, 0.85, 0.8); bundle.scale.set(1.1, 0.85, 0.85);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.56), lam(0x6a4326)), e = lam(0x2a211c); chest.add(m); for (const y of [-0.05, 0.06]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.012, 0.565), e); b.position.y = y; chest.add(b); } }
  for (const [o, f] of [[pack, pedlar], [chest, porter], [bundle, wife]]) { o.traverse((q) => { q.castShadow = true; }); o.userData.touch = true; f.group.add(o); }
  const lamp = makeChochin({ text: '' });
  lamp.userData.touch = true;
  const lampGlow = glowSprite(0xffb050, 1.4, 0.55);
  lamp.userData.swing.add(lampGlow);
  lampGlow.position.y = -0.29;
  const deity = makeGongen();
  deity.group.userData.touch = true;
  g.add(deity.group);

  const wV = V(0, 0, 0), wA = V(0, 0, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler();
  /** 2 人がつないだ手（2 人の足もとの高さから 0.8 m）。 */
  const joined = (f, x, y) => { const h = lerp(mother.group.position.y, child.group.position.y, 0.5) + 0.8; f.group.updateMatrixWorld(); return f.group.worldToLocal(V(x, h, -y)); };
  const local = (f, x, y, z, c) => { const [wx, wy] = c.at(x, y); f.group.updateMatrixWorld(); return f.group.worldToLocal(V(wx, c.baseZ + z, -wy)); };
  /** 鍬の置き方（人の局所）: 振り上げ up・引き drag・掲げて喜ぶ cheer。 */
  function poseHoe(h, d) {
    h.position.set(-0.02, lerp(0.8, 1.36, d.up) + 0.05 * d.drag, lerp(0.3, 0.12, d.up) - 0.16 * d.drag);
    q0.setFromEuler(e0.set(lerp(0.52, -2.2, d.up) + 0.1 * d.drag, 0, 0));
    if (d.cheer > 0) { h.position.lerp(wV.set(-0.28, 1.28, 0.16), d.cheer); q0.slerp(q1.setFromEuler(e0.set(-1.45, 0.05, -0.12)), d.cheer); }
    h.quaternion.copy(q0);
  }
  const GR = (h) => ({ R: { ...h.userData.grips[0], slide: [-0.1, 0.3] }, L: { ...h.userData.grips[1], slide: [-0.45, 0.4] } });
  const both = (fn) => ({ R: fn(-1), L: fn(1) }), DOWN = [0, -1, 0], TO_SELF = [0, 0, -1];
  /** 座って膝に置く手（座りきるにつれて、置く）・のけぞって前にかざす両手・拝む手。k は背丈の割合（子は 0.66）。 */
  const kneesOf = (sit, k = 1) => both((s) => openHand(s, [s * 0.11 * k, 0.3 * k, 0.3 * k], [-s * 0.35, -0.1, 1], DOWN, { w: sm((sit - 0.45) / 0.55) }));
  const guard = (w, y = 1.3, k = 1) => both((s) => openHand(s, [s * 0.2 * k, (y - (s > 0 ? 0.05 : 0)) * k, 0.33 * k], [-s * 0.2, 1, 0.15], [0, -0.1, 1], { w, chest: true }));
  const prayBy = (w, k) => pray(w, 1.13 * k, 0.25 * k);
  let ground = null;

  function people(st, c) {
    const t = c.t, isDay = st.part === 'day', isDusk = st.part === 'dusk', isNight = st.part === 'night';
    // 昼
    mother.group.visible = child.group.visible = isDay || isNight;
    pedlar.group.visible = isDay;
    porter.group.visible = isDay ? t > 5.9 : t > 31.4;
    wife.group.visible = isDay ? t > 6.2 : t > 30.6;
    pack.visible = isDay;
    chest.visible = bundle.visible = isDay;
    if (isDay) {
      const m = day.mother(t), k = day.child(t), run = t > GRAB;
      place(mother, m, c); place(child, k, c);
      const mid = c.at(lerp(m.x, k.x, 0.54), lerp(m.y, k.y, 0.54)); // つないだ手
      // 縄を手繰る: 右手と左手が、かわるがわる、上でつかんで下へ引く
      const pull = (side) => { const u = ((t / 1.05 + (side > 0 ? 0.5 : 0)) % 1 + 1) % 1, down = u < 0.56 ? sm(u / 0.56) : 1 - sm((u - 0.56) / 0.44); return { z: lerp(1.38, 0.98, down), off: u < 0.56 ? 0 : 0.07 * Math.sin((Math.PI * (u - 0.56)) / 0.44) }; };
      const stopT = 1.75, work = 1 - rise(t, stopT, stopT + 0.3), hz = [-1, 1].map((s) => { const q = pull(s), z = lerp(s < 0 ? 1.3 : 1.1, q.z, work); return { x: 0.14 + (0.6 * (1.93 - z)) / 0.91 + q.off * work, z }; }); // 手は、滑車からの縄の線の上
      const peer = hold(t, 2.9, 3.6, SPIT - 0.02, SPIT + 0.18), fright = hold(t, SPIT + 0.02, SPIT + 0.22, 4.44, 4.75), reach = hold(t, GRAB - 0.05, GRAB + 0.35, 99, 100);
      let hands;
      if (fright > 0.01) hands = guard(fright, 1.32);
      else if (reach > 0.01) { const p = joined(mother, mid[0], mid[1]); hands = { R: { p, axis: [0.4, 0.2, 1], w: reach } }; }
      else hands = { R: { p: local(mother, hz[0].x, 0.02, hz[0].z, c), axis: [0, 1, 0.1], w: 1 - rise(t, SPIT, SPIT + 0.1) }, L: { p: local(mother, hz[1].x, -0.02, hz[1].z, c), axis: [0, 1, 0.1], w: 1 - rise(t, SPIT, SPIT + 0.1) } };
      act(mother, m, { hands, stoop: 0.15 * (1 - reach) + 0.05 * work * Math.sin(t * 6) + 0.27 * peer - 0.42 * fright, nod: 0.9 * peer - 0.5 * fright + 0.12, look: 0.35 * hold(t, RUMBLE, RUMBLE + 0.3, 3.1, 3.6), feet: m.moving ? undefined : [[-0.12, 0], [0.16, 0]], drop: m.moving ? 0 : 0.03 });
      const low = 1 - rise(t, SPIT - 0.5, SPIT + 0.05), held = rise(t, GRAB - 0.05, GRAB + 0.35);
      act(child, k, { stance: low > 0.01 ? 'crouch' : undefined, depth: 0.95 * low, stoop: -0.2 * hold(t, SPIT - 0.1, SPIT + 0.1, 4.3, 4.6), nod: 0.4 * low, look: 0.5 * low * Math.sin(t * 1.3) - 0.5 * hold(t, 4.7, 5.0, 5.5, 5.8),
        hands: held > 0.01 ? { L: { p: joined(child, mid[0], mid[1]), axis: [-0.4, 0.3, 1], w: held } } : low > 0.3 ? { R: openHand(-1, [-0.05, 0.3, 0.26], [0.25, -0.35, 1], DOWN, { w: low }) } : guard(hold(t, SPIT + 0.05, SPIT + 0.35, 5.2, 5.5), 1.24, 0.66) });
      const p = day.pedlar(t), fear = hold(t, 5.35, 5.75, 6.5, 6.9);
      place(pedlar, p, c);
      const hug = both((s) => openHand(s, [s * 0.13, s < 0 ? 1.0 : 0.93, 0.36], [-s * 0.95, 0.2, 0], TO_SELF, { chest: true })); // 包みを、前から抱える
      pack.position.set(0, 0.99 + 0.02 * Math.sin(p.travel * 6), 0.24);
      act(pedlar, p, { hands: hug, stoop: -0.24 * fear + (p.run ? 0.1 : 0), nod: -0.4 * fear, look: p.run ? 0.5 * Math.sin(t * 1.7) : 0 });
      const q = day.porter(t);
      if (porter.group.visible) {
        place(porter, q, c);
        chest.position.set(-0.2, 1.47 + 0.02 * Math.sin(q.travel * 6), 0.0); chest.rotation.set(0, 0, 0.06);
        act(porter, q, { hands: { R: openHand(-1, [-0.3, 1.42, 0.28], [0.2, 1, 0], TO_SELF), L: openHand(1, [-0.04, 1.48, 0.29], [-0.7, 0.75, 0], TO_SELF) } });
      }
      const w = day.wife(t);
      if (wife.group.visible) {
        place(wife, w, c);
        bundle.position.set(0, 0.95, 0.24);
        act(wife, w, { hands: hug, look: 0.6 * Math.sin(t * 1.2) });
      }
      void run;
    }
    // 夕暮れ
    monk.group.visible = isDusk || isNight;
    men.forEach((f, i) => { f.group.visible = isDusk || isNight; hoes[i].visible = isDusk; });
    lamp.visible = isNight && t < 33;
    if (isDusk) {
      c.lamp(-3.2, 4.6, 1.5, 17, { color: 0xffac78, reach: 13 }); // 水の照り返し（逆光の人の顔が、つぶれないように）
      men.forEach((f, i) => {
        const d = st.dig[i], h = hoes[i], dn = 1 - d.up;
        place(f, d.s, c);
        poseHoe(h, d);
        const w = 1 - d.cheer;
        act(f, d.s, { hands: d.cheer > 0.5 ? { R: f.grab(h, GR(h)).R, L: { p: [0.34, 1.62, 0.12], axis: [0, 1, 0.1], w: d.cheer } } : f.grab(h, GR(h)), stoop: w * lerp(0.5, -0.1, d.up) - 0.1 * d.cheer, nod: w * lerp(0.35, -0.2, d.up) - 0.35 * d.cheer, look: d.cheer * (i === 1 ? -0.9 : 0.9),
          feet: d.s.moving ? undefined : [[-0.2, 0], [0.24, 0]], drop: d.s.moving ? 0 : w * (0.05 + 0.07 * dn) });
      });
      const m = st.guide;
      place(monk, m.s, c);
      act(monk, m.s, { hands: { R: openHand(-1, [-0.2, 1.3, 0.52], [0, 0.05, 1], [1, 0, 0], { w: clamp01(m.point), chest: true }) }, look: 0, nod: -0.1, stoop: 0.06 * m.point });
    }
    // 夜
    if (isNight) {
      const list2 = { monk, dig0: men[0], dig1: men[1], dig2: men[2], mother, child };
      PEEP.forEach((p, i) => {
        const f = list2[p.key], s = night[p.key](t), arrive = 24.4 + 0.12 * i, T0 = night[p.key].marks['座る'];
        const lean = hold(t, arrive, arrive + 0.9, BALL - 0.1, BALL + 0.2), awe = st.awe[i], jump = hold(t, BALL - 0.05 + 0.05 * i, BALL + 0.2 + 0.05 * i, BALL + 0.45, BALL + 0.8), sit = rise(t, T0, T0 + 0.9), pr = st.pray * sm((t - PRAY - 0.18 * i) / 0.8), stare = rise(t, T0 + 0.3, T0 + 1.1) * (1 - 0.8 * st.pray);
        place(f, s, c);
        let hands;
        const front = [0.5, 0, 0]; void front;
        const k = f.spec.h, knees = kneesOf(sit, k);
        if (sit > 0.02) hands = pr > 0.01 ? prayBy(pr, k) : p.key === 'dig2' ? { R: openHand(-1, [-0.1, 1.02, 0.5], [0.05, 0.3, 1], [1, 0, 0], { w: stare, chest: true }), L: knees.L } : knees; // 指をさす人もいる
        else if (awe > 0.01 && p.key !== 'monk' && p.key !== 'mother') hands = guard(awe, 1.24, k);
        else if (jump > 0.01) hands = guard(jump, 1.3, k);
        else if (p.key === 'dig1' && lean > 0.01) hands = { R: { p: local(f, night.dig0(t).x + 0.31, night.dig0(t).y + 0.03, 1.06, c), axis: [0.6, 0.2, 0.8], w: lean } }; // 隣の袖をつかむ
        else if (p.key === 'child' && lean > 0.01) hands = { R: { p: local(f, night.mother(t).x - 0.2, night.mother(t).y - 0.05, 0.86, c), axis: [0.3, 0.6, 0.8], w: lean } };
        else if (lean > 0.01 && p.key !== 'monk') hands = both((q) => openHand(q, [q * 0.13, 0.78, 0.3], [-q * 0.35, -0.6, 1], [0, -1, -0.4], { w: lean })); // 膝に手を当てて、のぞく
        const holdLamp = p.key === 'monk' && t < 33;
        if (holdLamp) hands = { ...(sit > 0.02 ? knees : {}), ...(awe > 0.01 ? { L: guard(awe, 1.3).L } : {}), R: { p: lean > 0.01 ? [-0.2, lerp(0.98, 1.12, lean), lerp(0.36, 0.42, lean)] : [-0.25, 0.98, 0.34], axis: [0.15, 0.2, 1] } };
        const back = awe * (p.key === 'child' ? 0.5 : 1);
        act(f, s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, stoop: 0.42 * lean * (1 - 0.9 * back) - 0.18 * back - 0.2 * jump, nod: 0.85 * lean * (1 - back) + 0.2 * back - 0.5 * stare + 0.5 * pr * (0.4 + 0.6 * st.bow), bow: 1.3 * st.bow * pr, look: lean * (1 - awe) * 0.18 * Math.sin(t * 1.4 + i * 2) + back * (i % 2 ? 0.7 : -0.7) * hold(t, GLIM + 1.2, GLIM + 1.6, GLIM + 2.1, GLIM + 2.6), hands });
        if (holdLamp) { f.carry(lamp, 'R'); lamp.visible = sit < 0.5; hang(lamp.userData.swing, 0.08 * s.stride * Math.sin(s.travel * 4.6), 0.05 * Math.sin(t * 2.2)); }
      });
      [porter, wife].forEach((f, i) => {
        if (!f.group.visible) return;
        const s = late[i](t), sit = rise(t, late[i].marks['座る'], late[i].marks['座る'] + 0.9), pr = st.pray * sm((t - late[i].marks['座る'] - 1.0) / 0.8);
        place(f, s, c);
        act(f, s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, nod: -0.3 * (1 - pr) + 0.4 * pr, bow: 1.2 * st.bow * pr, hands: pr > 0.01 ? prayBy(pr, f.spec.h) : sit > 0.01 ? kneesOf(sit, f.spec.h) : undefined });
      });
    }
  }

  return {
    group: g,
    look: (name) => (name === 'hand' ? mother.R.getWorldPosition(V(0, 0, 0)) : name === 'face' ? deity.figure.mesh.localToWorld(V(0, 1.4, 0)) : name === 'dig' ? men[1].R.getWorldPosition(V(0, 0, 0)) : null),
    update(st, c) {
      const t = c.t;
      ground = groundPatch(c, ground, [-72, -22, 34, 26], 1);
      c.put(root, 0, 0, 0, 0);
      env.set(st, c);
      flood.lay(ground); canal.lay(ground, -2.56);
      fountain.set(st.water);
      flood.set(st.flood);
      canal.set(st.canal);
      canal.group.visible = st.part !== 'day';
      well.set({ glow: st.glow, fig: st.fig, stir: st.rumble });
      // 釣瓶
      gear.visible = st.part === 'day' && !st.pail.gone;
      if (gear.visible) {
        const j = st.pail.shake, sx = 0.05 * j * Math.sin(t * 43), sz = 0.045 * j * Math.cos(t * 37), z = st.pail.z + 0.05 * j * Math.abs(Math.sin(t * 29));
        pail.position.set(0.05 + sx, z - 0.33, sz);
        pail.rotation.set(0.35 * sz * 6, t * 0.4 * (1 - j), -sx * 5);
        pail.visible = z > 0.62;
        span(ropeW, V(0.05, 1.93, 0), V(0.05 + sx, z, sz), 0.011);
        span(ropeE, V(-0.14, 1.93, 0), V(-0.74, 1.02 + 0.01 * Math.sin(t * 40) * j, 0), 0.011);
        span(tail, V(-0.74, 1.02, 0), V(-0.8, 0.05, 0.06), 0.011);
        wheel.rotation.y = t < 1.75 ? t * 7 : 0;
      }
      // 手桶（流されて、浮いて回る）
      const f = rise(t, 6.0, 12.0);
      tub.visible = st.part === 'day';
      const [tx, ty] = [lerp(1.82, 7.6, f), lerp(0.72, 5.2, f) + 0.6 * Math.sin(f * 7)];
      tub.position.copy(P(tx, ty, ground.z(tx, ty) + (f > 0 ? 0.03 + 0.02 * Math.sin(t * 5) : 0.012 * st.rumble * Math.abs(Math.sin(t * 34)))));
      tub.rotation.set(f > 0 ? 0.22 * Math.sin(t * 2.3) : 0, 1.4 + 5 * f, f > 0 ? 0.3 * Math.min(1, f * 8) + 0.12 * Math.sin(t * 3.1) : 0);

      people(st, c);

      // ---- 光
      const b = st.ball, D = st.deity;
      const flick = 0.95 + 0.05 * Math.sin(t * 5.3);
      shaft.set(0.5 * st.glow * flick * (1 - 0.8 * st.peek), lerp(1.0, 1.9, st.glow));
      shaft.mesh.position.set(0, 0.56, 0);
      for (const [s, size, a] of [[ball, 1.5, 1], [core, 0.6, 1], [veil, 3.4, 0.55]]) {
        s.visible = b.a > 0.01;
        s.position.copy(P(b.x, b.y, b.z));
        s.scale.setScalar(size * (0.6 + 0.5 * b.a + 1.1 * rise(t, FORM - 0.2, FORM + 0.9)) * flick);
        s.material.opacity = a * b.a;
      }
      c.put(deity.group, DEITY[0], DEITY[1], D.z, FRONT);
      deity.group.scale.setScalar(1.14);
      deity.set({ t, a: D.a, fan: D.fan, bless: D.bless, nod: D.nod, look: 0.04 * Math.sin(t * 0.8), wind: 1 + 0.5 * pulse(t, FORM + 1, 1.6) });
      const div = Math.max(D.a, 0.8 * b.a);
      pool.visible = div > 0.01 || st.glow > 0.01;
      pool.position.copy(P(lerp(0, DEITY[0], clamp01(b.x / DEITY[0])), 0, 0.12));
      pool.material.opacity = 0.34 * Math.max(div, 0.45 * st.glow) * flick;
      shrineGlow.visible = door.visible = st.holy > 0.01;
      shrineGlow.position.copy(P(SHRINE[0] + 0.3, SHRINE[1], 1.7));
      door.position.copy(P(SHRINE[0] - 0.5, SHRINE[1], 1.5));
      shrineGlow.material.opacity = 0.5 * st.holy; door.material.opacity = 0.8 * st.holy;
      // 灯り: 提灯 → 井戸の底 → 権現 → 社
      if (st.part === 'night') {
        lampGlow.material.opacity = 0.5 * flick;
        if (div > 0.05) {
          const k = st.holy, x = lerp(b.x, SHRINE[0] + 1.2, k), y = lerp(b.y, SHRINE[1], k), z = lerp(lerp(b.z, 1.4, D.a), 1.6, k); // 灯りは、権現の体の芯に（本人は、自分の光だけで見せる）
          c.lamp(x + 0.7 * (1 - clamp01(b.x / DEITY[0])) * (1 - k), y, z, lerp((20 + 24 * div) * lerp(0.1, 1, clamp01(b.x / DEITY[0]) ** 2), 26, k) * flick, /* 井戸の口にいる間は、そばの人が白く飛ばない明るさに */ { color: 0xffd69a, reach: 17 });
          env.lamp(root.localToWorld(P(x, y, z)), 0xffcf86, 1.4 * div);
        } else if (st.holy > 0.05) c.lamp(SHRINE[0] + 1.2, SHRINE[1], 1.6, 26 * st.holy * flick, { color: 0xffd69a, reach: 14 });
        else if (st.glow > 0.02) { c.lamp(0, 0, 0.5, (3 + 7.5 * st.glow) * flick, { color: 0xffe0a4, reach: 9 }); env.lamp(root.localToWorld(P(0, 0, 0.7)), 0xffe0a4, st.glow); }
        else { lamp.userData.lamp.getWorldPosition(wA); const h = (c.stage[2] * Math.PI) / 180, dx = wA.x - c.stage[0], dn = -wA.z - c.stage[1]; c.lamp(dx * Math.cos(h) - dn * Math.sin(h), dx * Math.sin(h) + dn * Math.cos(h), wA.y - c.baseZ + 0.05, 9 * flick, { color: 0xffa550, reach: 10 }); }
      }
    },
  };
}

export default {
  act: 'seiryu',
  info: { dur: DUR, season: 'haru', stage: [-463, -388, 0], ref: { a: [-463, -388], yaw: 0 }, reach: 1.0, through: ['shrine:seiryu:well'], clear: [[-463, -388, 24], [-492, -386, 16], [-520, -390, 14]], zones: [[-523, -391, 40]] },
  state, cam, hero, build,
};
