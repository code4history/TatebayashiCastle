// 清竜様の井戸（『館林の伝説』56〜57 頁）。延宝 4 年（1676）の春、福寿院の井戸から水が一丈余り噴き上がり、近くの町屋が水浸しになった。
// 水路を掘って城の濠へ落とすと収まり、井戸の底に、十二単の女官姿の清竜権現が光り輝いていた。井戸の脇に社が再建され、参詣でにぎわった。
// 舞台は、福寿院の境内。原点 = 井戸のまん中。舞台の向きは、境内の建物と塀にそろえてある（向き 100.5）: x（右）= 南南西・y（前）= 東南東。
// まわり（局所の [右, 前]）: 東の塀（肴町の通りとの境）は y 3.25。その外が通り（y 5〜12）と町屋（軒が y 13）。塀の切れ目（東の口）は x 7.5〜12。
//   本堂は南西（壁は x > 1.65・y < −5.3、軒は x > 0.25・y < −3.9）。北（x < 0）が広い庭で、清龍権現の社は (−16.6, −11.4)（+x を向く。正面の口は x −14）。濠は西へ 78 m。
// いまの井戸は、玉垣と葵の紋の付いた姿（権現をまつった後の姿）なので、景の間だけ c.cut で描かず、話の時代の素朴な井戸（石の枠・4 本柱・板葺きの屋根）を、景の中に立てる。
// 景の井戸: 縁は ±0.68（高さ 0.54）・柱は ±0.82・軒は y ±1.3 で高さ 1.9、妻（±x。南と北）は下まで 2.07 空く。
//
// 筋（秒）: 0〜5 昼。釣瓶で水を汲む母と、そばの子。桶が揺れ、井戸がしぶきを吐く ／ 5〜11.8 水が噴き上がり、あふれて、塀の外の通りと町屋のほうへ広がる。母は子の手を引いて庭へ逃げ、通りでは、荷を抱えた人が逃げる ／
//   11.8〜16 夕暮れ。鍬で水路を掘り、最後の土を切る ／ 16〜22 水が水路を走り、夕日の中を濠へ落ちる ／ 22.2〜25.4 夜。提灯を頼りに、こわごわ井戸をのぞき込む ／
//   25.4〜29.7 底からの光が、皆の顔を下から照らす。底に、女官の姿 ／ 29.7〜36.6 光の玉が井戸を出て、十二単の清竜権現になる。扇を下ろして、顔を見せる ／ 36.6〜39.9 袖を広げる。皆が手を合わせ、礼をする ／
//   39.9〜45 姿がほどけて、光が、庭の上を長く流れ、奥の社へ帰る。皆が、顔を上げて見送る。社の口が光る
// カメラ: 昼は北北西の庭から（井戸の向こうに、東の塀と町屋。終わりに上がって、塀ごしに通りを見る）。夕暮れは、井戸の側から水路にそって西へ。夜は南から（井戸と権現の向こうに、庭と社）。
import * as THREE from 'three';

import { angDiff, clamp01, easeIn, easeOut, face, hash, hold, lerp, lerpAng, pulse, rise, sm, walker } from '../legend_core.js';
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
const GLIM = 25.4, BALL = 29.7, FORM = 31.7, FACE = 34.0, BLESS = 37.0, GONE = 39.9; // 底の光・光の玉が出る・姿になる・顔を見せる・袖を広げる・光に戻る（光は、庭の上を長く流れて、奥の社へ）
const PRAY = 35.2; // 皆が手を合わせ始める
const DEITY = [2.35, 0], FRONT = 88; // 権現が浮かぶ所（井戸の南）と、向く方（カメラの側）
const SHRINE = [-14.0, -11.4], SHRINE_Z = 2.0; // 社の正面の口と、その高さ（社の地面は、井戸より 0.7 m 高い）
const YAW = 100.5, RAD = Math.PI / 180;
/** 井戸からの [東, 北]（m）→ 舞台の局所の [右, 前]。 */
const EN = (e, n) => [e * Math.cos(YAW * RAD) - n * Math.sin(YAW * RAD), e * Math.sin(YAW * RAD) + n * Math.cos(YAW * RAD)];
/** 方位（北から時計回りの度）→ 舞台の局所の向き。 */
const AZ = (deg) => (((deg - YAW) % 360) + 360) % 360;
/** 水路（井戸の溜まりから、本堂の北の庭を抜け、木戸守の長屋の北を通って、西の濠まで。[東, 北] で控える）。濠端の柵は、支柱の間の、下の横木の下を通す。 */
const CANAL = [[-1.55, 0.9], [-3.6, 2.9], [-6.5, 4.3], [-11, 4.6], [-16, 4.0], [-22, 2.6], [-28, 1.0], [-34.5, -0.1], [-43.5, -0.5], [-55.5, -3.3], [-65.5, -6.3], [-71.5, -7.55], [-75.1, -7.725], [-79, -7.7], [-83, -7.6]].map(([e, n]) => EN(e, n));
const ACC = CANAL.reduce((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - CANAL[i - 1][0], p[1] - CANAL[i - 1][1])] : [0]), []);
const CANAL_LEN = ACC[ACC.length - 1], FENCE = ACC[12]; // 長さ（約 84 m）・柵を抜ける所（道にそった長さ）
const MOAT_Z = -2.83; // 濠の水面（井戸の地面から）
/** 水路の、始まりから s m の点 [右, 前]（折れ線の長さで引く）。 */
const canalAt = (s) => { let i = 0; while (i < CANAL.length - 2 && ACC[i + 1] < s) i++; const u = clamp01((s - ACC[i]) / (ACC[i + 1] - ACC[i])); return [lerp(CANAL[i][0], CANAL[i + 1][0], u), lerp(CANAL[i][1], CANAL[i + 1][1], u)]; };
/** 水路の岸: s m の所から、流れの左（+）・右（−）へ lat m。返り値 [右, 前, 水路を向く向き, 流れの向き [右, 前]]。 */
const bank = (s, lat) => { const a = canalAt(s - 0.3), b = canalAt(s + 0.3), l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, [x, y] = canalAt(s); return [x - ty * lat, y + tx * lat, (Math.atan2(ty * Math.sign(lat), -tx * Math.sign(lat)) / RAD + 360) % 360, [tx, ty]]; };

// ---------------------------------------------------------------- 人の動き
// 昼: 母（釣瓶を引く）・子（桶のそばにしゃがむ）・行商・荷を担いだ男・包みを抱えた女
const GRAB = 6.0; // 母が、子の手を取る
// 母は、井戸の南で釣瓶を引く。子は、その南西。水が噴くと、井戸の西を回って、北の庭を、門のほうへ逃げる。行商は、東の口から入って来て、口から通りへ逃げ出す。
// 荷を担いだ男と、包みを抱えた女は、塀の外の、肴町の通りを走る（水の広がる町屋の前。カメラが上がると、塀ごしに見える）。
const day = {
  mother: walker({ at: [1.02, 0], yaw: 270 }, [{ until: 4.3 }, { face: 118, dur: 0.34 }, { go: [[1.9, -1.5], [0.9, -3.1], [-1.4, -3.95], [-4.5, -5.7], [-7.6, -9.6], [-9.7, -15], [-10.3, -21]], run: true, speed: 3.3, r: 1.3 }]),
  pedlar: walker({ at: [9.9, 2.6] }, [{ go: [[8.6, 1.2], [5.2, 0.5]], speed: 1.15 }, { face: [0, 0] }, { until: 6.4 }, { go: [[8.6, 1.3], [10.2, 3.7], [10.6, 7.4]], run: true, speed: 2.7 }, { face: [0, 0] }]),
  porter: walker({ at: [6.5, 10.6], t: 5.9 }, [{ go: [[2.5, 9.8], [-5, 9.0], [-13, 8.6], [-20, 8.8]], run: true, speed: 2.35, r: 2 }]),
  wife: walker({ at: [8.2, 11.0], t: 6.2 }, [{ go: [[4.0, 10.4], [-4, 10.0], [-12, 9.6]], run: true, speed: 2.25, r: 2 }]),
};
const childRun = walker({ at: [2.12, -1.45], yaw: 305 }, [{ until: 4.26 }, { face: 208, dur: 0.38 }, { go: [[1.5, -2.6], [0.3, -3.6]], run: true, speed: 2.6, r: 0.5 }]);
/** 子: 噴き出す水に、先に逃げ出す。追いついた母に手を取られてからは、母の左手の側（水と反対の側）に付いて走る（つないだ手が離れない）。 */
day.child = (t) => {
  const q = childRun(t);
  if (t <= GRAB - 0.35) return q;
  const m = day.mother(t), k = rise(t, GRAB - 0.35, GRAB + 0.45), h = (m.yaw * Math.PI) / 180, tx = m.x - 0.56 * Math.cos(h) + 0.34 * Math.sin(h), ty = m.y + 0.56 * Math.sin(h) + 0.34 * Math.cos(h); // 母の左手の側・少し前
  return { ...m, x: lerp(q.x, tx, k), y: lerp(q.y, ty, k), yaw: lerpAng(q.yaw, m.yaw, k), travel: q.travel + 1.3 * (m.travel - day.mother(GRAB - 0.35).travel), run: true };
};
// 夕暮れ: 鍬の 3 人と、指図する僧。1 人めは、最後に溜まりの縁へ寄って、土を切る
// 水路の、本堂の側の岸（流れの左）に並ぶ（カメラは、庭の側から見て、水を追う）。s = 水路にそった所・to = 寄ってからの所・lat = 岸（左 +）
const DIG = [{ s: 3.4, to: 1.5, lat: 1.18 }, { s: 5.0, to: 2.95, lat: 1.3 }, { s: 6.75, to: 4.7, lat: 1.19 }].map((d) => ({ ...d, a: bank(d.s, d.lat), b: bank(d.to, d.lat) }));
const BEAT = 1.02, SHIFT = 13.45;
const diggers = DIG.map((d, i) => walker({ at: [d.a[0], d.a[1]], yaw: d.a[2], t: DUSK }, [{ until: SHIFT + 0.12 * i }, { go: [[d.b[0], d.b[1]]], speed: 1.5, r: 0.1 }, { face: d.b[2] }]));
const GUIDE = bank(8.6, 1.8);
const guide = walker({ at: [GUIDE[0], GUIDE[1]], yaw: (Math.atan2(DIG[1].a[0] - GUIDE[0], DIG[1].a[1] - GUIDE[1]) / RAD + 360) % 360, t: DUSK }, [{ until: 12.4 }, { face: canalAt(24), dur: 0.45 }, { until: BREAK + 0.1 }, { face: canalAt(17) }]);
// 夜: 井戸を囲んでのぞき込み、光に退いて、権現の前（南の側）の左右に座る
const PEEP = [ // 始めの所・のぞく所・逃げて座るまでの道
  { key: 'monk', from: [-4.9, 0.7], at: [-1.32, 0.05], flee: [[-1.75, -1.5], [-0.3, -2.4], [1.1, -2.5]] },
  { key: 'dig0', from: [-4.6, 2.4], at: [-0.72, 1.42], flee: [[-0.4, 2.0], [1.0, 2.05]] },
  { key: 'dig1', from: [3.6, 2.5], at: [0.02, 1.48], flee: [[0.8, 2.3], [2.15, 2.62]] },
  { key: 'dig2', from: [-0.9, -5.6], at: [0.62, -1.48], flee: [[1.3, -2.2], [3.9, -2.65]] },
  { key: 'mother', from: [-2.3, -4.8], at: [-0.3, -1.46], flee: [[0.5, -2.3], [2.7, -2.95]] },
  { key: 'child', from: [-3.0, -5.3], at: [-0.98, -1.55], flee: [[0.0, -2.9], [2.1, -2.55]] },
];
const night = Object.fromEntries(PEEP.map((p, i) => {
  const half = [lerp(p.from[0], p.at[0], 0.74), lerp(p.from[1], p.at[1], 0.74)], look = (q) => [DEITY[0] - 0 * q[0], DEITY[1]];
  return [p.key, walker({ at: p.from, t: NIGHT - 1.4 }, [
    { go: [half], speed: 1.15 }, { until: 23.5 + 0.16 * ((i * 5) % 6) }, { go: [p.at], speed: 0.72, r: 0.3 }, { face: [0, 0] }, { until: BALL + 0.25 + 0.09 * ((i * 4) % 6) },
    { go: p.flee, speed: 2.3, run: true, r: 0.5 }, { face: look(p.at) }, { mark: '座る' }])];
}));
/** あとから、本堂の北の軒先を回って来て座る 2 人（参詣）。 */
const late = [
  walker({ at: [-0.3, -10.4], t: 31.4 }, [{ go: [[-1.4, -7.0], [-1.7, -4.4], [-1.3, -3.4]], speed: 2.1 }, { face: DEITY }, { mark: '座る' }]),
  walker({ at: [-0.6, -9.2], t: 30.6 }, [{ go: [[-1.0, -6.5], [-1.0, -3.6], [-0.45, -2.45]], speed: 1.9 }, { face: DEITY }, { mark: '座る' }]),
];

/** 鍬の 1 打ち: u（0〜1）から、振り上げ up と、引き drag。0.66 で当たる。 */
function stroke(u) {
  const up = u < 0.46 ? sm(u / 0.46) : u < 0.53 ? 1 : 1 - easeIn((u - 0.53) / 0.13);
  return { up: clamp01(up), drag: u > 0.68 ? sm((u - 0.68) / 0.2) * (1 - sm((u - 0.88) / 0.12)) : 0 };
}
const phase = (t, i) => (t - DUSK) / BEAT + 0.35 + i * 0.36;
/** 鍬が土に当たる時刻（しぶきと泥を出す）。 */
const HITS = DIG.flatMap((_, i) => Array.from({ length: 5 }, (_, n) => ({ i, t: DUSK + (n + 0.66 - 0.35 - i * 0.36) * BEAT })).filter((h) => h.t > DUSK && h.t < BREAK + 0.1 && Math.abs(h.t - SHIFT - 0.7) > 0.62));

/** あふれた水の、向きごとの広がりやすさ（0 = 前〔東の塀と通り・町屋のほう〕。そちらへ、よく広がる）。 */
const toward = (a) => 1 + 0.42 * Math.max(0, Math.cos(a)) ** 3 + 0.1 * Math.sin(a * 3 + 1);
/** あふれた水の、まん中から水ぎわまで（m）。 */
const spread = (t) => 17 * rise(t, BLOW + 0.2, 12.4) ** 0.72;
const blow = (t) => (t < BLOW ? 0.16 * pulse(t, SPIT + 0.16, 0.42) : t < DUSK ? easeOut((t - BLOW) / 1.7) : lerp(0.82, 0.5, rise(t, 13, BREAK - 0.4)) * (1 - rise(t, BREAK + 0.6, BREAK + 3.6)));
const head = (t) => (t < BREAK ? 0 : 1.4 * (t - BREAK) + (CANAL_LEN - 5.5) * clamp01((t - BREAK) / (MOAT - BREAK)) ** 1.75);

function state(t) {
  const n = t >= NIGHT, up = rise(t, BALL, BALL + 1.0), out = rise(t, BALL + 0.6, FORM);
  const form = rise(t, FORM, FORM + 1.7) * (1 - rise(t, GONE, GONE + 1.5));
  return {
    fade: hold(t, 0, 0.9, DUR - 1.0, DUR),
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
    pray: rise(t, PRAY, PRAY + 1), bow: hold(t, 38.3, 39.1, 40.0, 40.9), // 礼をして、顔を上げ、流れていく光を見送る
    holy: rise(t, GONE + 2.3, GONE + 3.9), // 光が社に着く
    go: sm((t - GONE - 0.3) / 3.5), // 光が、権現の所から社へ渡る（0〜1）
    n,
  };
}

// ---------------------------------------------------------------- カメラ
/** 水路ぞいの、地面のおおよその高さ（井戸の地面から。庭で少し上がり、濠へ向かって下がる）。 */
const lie = (s) => lerp(0.2, -0.73, clamp01((s - 15) / (FENCE - 15)));
/** 水の先を追うカメラの、見る点（ゆるやかに走り出して、ゆるやかに止まる）。 */
const chase = (t) => { const s = 8 + (CANAL_LEN - 11.5) * sm((t - BREAK - 0.3) / 6.2), [x, y] = canalAt(s); return [x, y, lerp(lie(s) + 0.45, MOAT_Z + 0.4, sm((s - FENCE + 13) / 20))]; };
const at = (e, n, z) => [...EN(e, n), z];
const cam = shots([
  // 昼: 北北西の庭から。井戸の向こうに、東の塀と、肴町の町屋
  { t: 0, at: [0.5, -0.3, 1.15], dist: 10.5, az: 234, el: 6, lens: 1.6 },
  { t: 2.4, at: [0.75, -0.35, 1.05], dist: 7.0, az: 227, el: 5, lens: 1.75 },
  { t: 4.3, at: [0.75, -0.3, 1.05], dist: 6.4, az: 224, el: 5, lens: 1.75 },
  { t: 6.0, at: [0.3, -0.8, 1.7], dist: 12.5, az: 225, el: 4, lens: 1.35 },
  { t: 8.2, at: [0.6, -0.6, 1.6], dist: 16, az: 224, el: 8, lens: 1.4 },
  { t: 11.75, at: [0.4, 5.6, 1.0], dist: 21, az: 222, el: 21, lens: 1.5 }, // 上がって、塀ごしに、水の広がる通りと、町屋の前を逃げる人
  // 夕暮れ: 井戸の側から、水路にそって西を見る（夕日のほうへ）
  { t: DUSK, at: at(-5.0, 3.4, 1.05), dist: 8.6, az: AZ(72), el: 5, lens: 1.6, cut: true },
  { t: 14.2, at: at(-4.6, 3.3, 1.0), dist: 7.8, az: AZ(75), el: 6, lens: 1.7 },
  { t: BREAK, at: at(-3.7, 2.9, 0.65), dist: 7.2, az: AZ(80), el: 12, lens: 1.6 },
  { t: 17.9, at: chase, follow: 0.35, dist: 9.5, az: AZ(79), el: 15, lens: 1.4 },
  { t: 19.2, at: chase, follow: 0.35, dist: 12, az: AZ(82), el: 15, lens: 1.4 },
  { t: 20.8, at: chase, follow: 0.35, dist: 11, az: AZ(77), el: 34, lens: 1.35 },
  { t: NIGHT - 0.05, at: chase, follow: 0.35, dist: 9, az: AZ(70), el: 48, lens: 1.4 }, // 濠に広がる水の輪が、暗くなって
  // 夜: 南から。井戸と権現の向こうに、広い庭と、奥の社
  { t: NIGHT, at: [-0.05, 0, 0.62], dist: 4.4, az: 98, el: 34, lens: 1.6, cut: true }, // 静まった、暗い井戸の口へ
  { t: 23.5, at: [-0.4, 0, 1.12], dist: 8.2, az: 96, el: 7, lens: 1.7 },
  { t: 24.8, at: [-0.35, 0, 1.08], dist: 6.4, az: 92, el: 7, lens: 1.75 },
  { t: 26.5, at: [-0.4, 0, 1.0], dist: 5.0, az: 90, el: 10, lens: 1.8 },
  { t: 27.5, at: [-0.2, 0, 0.85], dist: 2.6, az: 90, el: 24, lens: 1.35 }, // 妻の下をくぐって
  { t: 28.4, at: [0.02, 0, 0.35], dist: 1.74, az: 90, el: 64, lens: 1.15 }, // 井戸の口から、深い底をのぞく
  { t: 29.5, at: [-0.02, 0, 0.3], dist: 1.72, az: 90, el: 65, lens: 1.35 },
  { t: 30.4, at: [0.1, 0, 1.0], dist: 3.9, az: 88, el: 16, lens: 1.35 },
  { t: 31.6, at: [1.0, 0, 1.6], dist: 7.6, az: 88, el: 5, lens: 1.5 },
  { t: 33.4, at: [2.3, 0, 2.35], dist: 6.6, az: 88, el: -5, lens: 1.6 }, // 井戸の妻を背に、まっすぐ立つ権現
  { t: 35.4, at: [2.37, 0, 3.02], dist: 3.9, az: 88, el: -7, lens: 2.5 },
  { t: 36.6, at: [2.37, 0, 3.0], dist: 4.0, az: 88, el: -7, lens: 2.4 },
  { t: 38.4, at: [2.3, 0, 2.15], dist: 7.6, az: 86, el: -2, lens: 1.55 },
  { t: GONE, at: [2.0, -0.2, 1.9], dist: 8.2, az: 80, el: 1, lens: 1.5 },
  { t: 42.0, at: [-1.0, -2.6, 1.7], dist: 10.5, az: 68, el: 4, lens: 1.6 }, // 少し引いて、人の背中ごしに、庭の上を流れる光を見送る
  { t: 45, at: [-4.5, -5.0, 1.5], dist: 13.5, az: 63, el: 5, lens: 1.8 }, // 光は、奥の社へ
]);
function hero(t) {
  if (t < BLOW) return { at: [day.mother(t).x, day.mother(t).y, 1.25] };
  if (t < DUSK) return { at: [-1.5, -1.9, 1.5] }; // 手前の側の、水の膜
  if (t < BREAK + 0.5) { const s = diggers[1](t); return { at: [s.x, s.y, 1.1] }; }
  if (t < 20.6) { const s = Math.min(FENCE + 1.8, head(t)), [x, y] = canalAt(s); return { at: [x, y, lie(s) + 0.3] }; } // 水の先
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
  const flood = makeFlood(env, { max: 21, segs: 76, rings: 20, reach: toward, tint: 0x6b6f62, body: 0.5 });
  const canal = makeChannel(env, CANAL, { spill: FENCE + 1.6, narrow: [{ at: FENCE, len: 2.2, k: 0.66 }] });
  const well = makeWellShaft(env, { half: 0.485, depth: 1.3, picture: gongenPicture(), up: 90, lift: 0.56, zoom: 1.7 }); // 深い底に、権現の姿
  well.mesh.position.y = 0.562;
  // 話の時代の井戸（いまの玉垣の井戸の代わりに、景の間だけ立てる）: 石の枠・口の木の枠・4 本柱・桁と梁・板葺きの切妻（棟は x の向き。妻は南と北）
  const frame = new THREE.Group();
  {
    const dark = lam(0x4b3b2c), board = lam(0x6a5a49), under = lam(0x54463a);
    const box = (mat, w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; m.userData.keep = true; frame.add(m); return m; };
    // 石の枠（外 ±0.68・内 ±0.485・高さ 0.54）: 切石を 2 段に、目地をずらして積む
    const tone = (i) => { const k = 0.86 + 0.24 * hash(i * 3.7); return lam(new THREE.Color(0x8f8b82).multiplyScalar(k).getHex()); };
    let n = 0;
    for (const [lo, hi, cuts] of [[-0.3, 0.27, [-0.68, 0.02, 0.68]], [0.28, 0.54, [-0.68, -0.3, 0.36, 0.68]]]) for (let q = 0; q < 4; q++) for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k] + 0.006, b = cuts[k + 1] - 0.006, long = q < 2, lim = long ? 0.68 : 0.485, u0 = Math.max(a, -lim), u1 = Math.min(b, lim), sgn = q % 2 ? -1 : 1;
      if (u1 - u0 < 0.05) continue;
      if (long) box(tone(n++), u1 - u0, hi - lo, 0.195, (u0 + u1) / 2, (lo + hi) / 2, sgn * 0.5825); else box(tone(n++), 0.195, hi - lo, u1 - u0, sgn * 0.5825, (lo + hi) / 2, (u0 + u1) / 2);
    }
    for (const [x, z, w, d] of [[0, 0.52, 1.16, 0.09], [0, -0.52, 1.16, 0.09], [0.52, 0, 0.09, 0.95], [-0.52, 0, 0.09, 0.95]]) box(lam(0x6d5237), w, 0.06, d, x, 0.555, z); // 口の木の枠
    for (const x of [-0.82, 0.82]) for (const z of [-0.82, 0.82]) box(dark, 0.1, 2.3, 0.1, x, 0.9, z); // 柱
    for (const z of [-0.82, 0.82]) box(dark, 1.9, 0.1, 0.09, 0, 2.0, z); // 桁（軒の側）
    for (const x of [-0.82, 0, 0.82]) box(dark, 0.09, 0.1, 1.74, x, 2.0, 0); // 梁（まん中の梁に、滑車をつる）
    const run = Math.hypot(1.3, 0.8), tilt = Math.atan2(0.8, 1.3);
    for (const sgn of [-1, 1]) { box(board, 2.44, 0.07, run + 0.04, 0, 2.36, sgn * 0.65, sgn * tilt); box(under, 2.3, 0.03, run - 0.1, 0, 2.31, sgn * 0.65, sgn * tilt); } // 屋根の板と、その裏
    box(dark, 2.52, 0.09, 0.2, 0, 2.77, 0); // 棟
    const gable = new THREE.BufferGeometry(); // 妻の板（梁から上の三角）
    gable.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.05, -0.82, 0, 2.05, 0.82, 0, 2.56, 0], 3));
    gable.computeVertexNormals();
    for (const x of [-0.82, 0.82]) { const m = new THREE.Mesh(gable, new THREE.MeshLambertMaterial({ color: 0x5b4a3a, side: THREE.DoubleSide })); m.position.x = x; m.userData.keep = true; frame.add(m); }
  }
  frame.userData.touch = frame.userData.stay = true;
  const list = [], rings = [];
  for (let i = 0; i < 5; i++) list.push(...burstOf({ t: RUMBLE + 0.25 + 0.34 * i, at: P(0, 0, 0.6), n: 7 + 5 * i, up: 1.6 + 0.35 * i, out: 0.35, spread: 0.3, s: 0.035, life: 0.6, seed: i }));
  list.push(...burstOf({ t: SPIT, at: P(0, 0, 0.6), n: 90, up: 4.4, out: 0.9, spread: 0.3, s: 0.055, life: 0.95, dt: 0.25, seed: 9 }));
  for (const [k, w] of [['mother', 0], ['child', 1], ['porter', 0], ['wife', 0], ['pedlar', 0]]) for (let t = 6.0; t < DUSK; t += 0.2) { // 水の中を走る足もと
    const s = day[k](t), r = Math.hypot(s.x, s.y);
    if (s.v < 0.8 || r > spread(t) * toward(Math.atan2(s.x, s.y))) continue;
    list.push(...burstOf({ t, at: P(s.x, s.y, 0.05), n: 8, up: 2.1, out: 1.1, spread: 0.18, s: 0.05, life: 0.55, seed: t * 7 + w }));
    if (Math.round(t * 5) % 2) rings.push({ t, p: P(s.x, s.y, 0.07), r: 0.9, life: 1.0, a: 0.6, n: 2 });
  }
  const fallOn = canalAt(FENCE + 4.6), ringAt = canalAt(FENCE + 5.9); // 水が濠へ落ちて、しぶきの上がる所・水の輪の広がる所
  for (let i = 0; i < 12; i++) list.push(...burstOf({ t: MOAT + 0.05 + 0.15 * i, at: P(fallOn[0], fallOn[1], MOAT_Z + 0.03), n: 26, up: 2.6, out: 1.5, spread: 0.5, s: 0.09, life: 0.9, seed: 40 + i }));
  for (let i = 0; i < 7; i++) rings.push({ t: MOAT + 0.1 + 0.3 * i, p: P(ringAt[0], ringAt[1], MOAT_Z + 0.05), r: 4.6, life: 2.2, a: 1, n: 4 });
  const drops = makeDrops(env, list, { floor: MOAT_Z - 0.02 });
  const breach = canalAt(1.4); // 最後に切る土
  const mud = makeDrops(env, HITS.flatMap((h, n) => { // 鍬の先（人の前 1.02 m）から、手前と、流れの先へ飛ぶ泥
    const s = diggers[h.i](h.t), q = (s.yaw * Math.PI) / 180, fx = Math.sin(q), fy = Math.cos(q), [tx, ty] = DIG[h.i].a[3];
    return burstOf({ t: h.t, at: P(s.x + fx * 1.02, s.y + fy * 1.02, 0.3), n: 26, up: 2.5, out: 0.9, spread: 0.14, s: 0.07, life: 0.75, dt: 0.05, seed: n * 3 + 50, dir: P(0.4 * tx - 0.7 * fx, 0.4 * ty - 0.7 * fy, 0) });
  }).concat(burstOf({ t: BREAK + 0.02, at: P(breach[0], breach[1], 0.3), n: 90, up: 3.6, out: 1.8, spread: 0.4, s: 0.09, life: 0.9, seed: 91 })), { color: 0x6d5138, floor: 0.1 });
  const ripples = makeRings(env, rings);
  // 光: 井戸の口からの柱・玉・地面の照り・飛ぶ粒（井戸 → 権現、権現 → 社）
  const shaft = makeShaft(env, { r0: 0.42, r1: 1.15, color: 0xffdf9a });
  const ball = glowSprite(0xfff0c4, 1, 0), core = glowSprite(0xffffff, 1, 0), veil = glowSprite(0xffd68c, 1, 0), pool = makePool(0xffc878, 9), shrineGlow = glowSprite(0xffcf86, 5.5, 0), door = glowSprite(0xffe8bc, 1.9, 0);
  const body = (i) => { const a = hash(i * 1.7) * Math.PI * 2, h = hash(i * 2.9), w = lerp(0.62, 0.16, h ** 0.7), z = (i < 500 ? 1.1 : 1.65) + 1.75 * h; return P(DEITY[0] + Math.cos(a) * w * 0.7, DEITY[1] + Math.sin(a) * w, z); };
  for (const o of [ball, core, veil]) o.material.depthTest = false; // まぶしさは、井戸の柱や軒に切られない
  const swirl = makeFlight(env, [
    ...Array.from({ length: 260 }, (_, i) => ({ t: BALL + 0.1 + 2.2 * hash(i * 5.1), life: 1.2 + 0.9 * hash(i * 7.7), a: P(0.3 * (hash(i) - 0.5), 0.3 * (hash(i * 2) - 0.5), 0.5), b: body(i), bow: V(1.2 * (hash(i * 3) - 0.5), 0.5 * hash(i * 4), 1.6 * (hash(i * 6) - 0.5)), s: 0.05 + 0.07 * hash(i * 8), k: 0.9 })),
    // 権現の姿がほどけて、庭の上を、低い弧を描いて長く流れ、奥の社の口へ（6 つに 1 つは、井戸へ帰る）
    ...Array.from({ length: 520 }, (_, i) => ({ t: GONE + 1.9 * hash(i * 3.7) ** 0.8, life: 2.5 + 0.8 * hash(i * 6.1), a: body(i + 500), b: i % 6 ? P(SHRINE[0] - 0.3, SHRINE[1] + 0.9 * (hash(i * 9) - 0.5), SHRINE_Z - 0.5 + 1.0 * hash(i * 11)) : P(0.3 * (hash(i) - 0.5), 0.3 * (hash(i * 2) - 0.5), 0.6), bow: i % 6 ? V(0.9 * (hash(i * 3) - 0.5), 1.0 + 0.9 * hash(i * 4), 0.9 * (hash(i * 6) - 0.5)) : V(0.9 * (hash(i * 3) - 0.5), 1.4 * hash(i * 4) + 0.3, 1.2 * (hash(i * 6) - 0.5)), s: i % 6 ? 0.09 + 0.11 * hash(i * 8) : 0.05 + 0.07 * hash(i * 8), k: 0.95 })),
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
  const mother = who('onna', 61, 3, '母'), child = who('kodomo', 5, 1, '子'), pedlar = who('chonin', 14, 2, '行商'), porter = who('chonin', 6, 0, '荷を担ぐ男'), wife = who('onna', 74, 1, '包みの女');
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
    /** 見送る: 光が社へ渡る間、首を、光の行く先へ回す（s = その人の walker の値）。 */
    const seeOff = (s) => { const w = rise(c.t, GONE + 0.7, GONE + 1.9), gx = lerp(DEITY[0], SHRINE[0], st.go), gy = lerp(DEITY[1], SHRINE[1], st.go), d = angDiff(s.yaw, face(gx - s.x, gy - s.y)); return { w, look: w * 0.95 * Math.max(-1, Math.min(1, d / 80)) }; };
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
      const pull = (side) => { const u = ((t / 1.05 + (side > 0 ? 0.5 : 0)) % 1 + 1) % 1, down = u < 0.56 ? sm(u / 0.56) : 1 - sm((u - 0.56) / 0.44); return { z: lerp(1.32, 0.94, down), off: u < 0.56 ? 0 : 0.07 * Math.sin((Math.PI * (u - 0.56)) / 0.44) }; };
      const stopT = 1.75, work = 1 - rise(t, stopT, stopT + 0.3), hz = [-1, 1].map((s) => { const q = pull(s), z = lerp(s < 0 ? 1.3 : 1.1, q.z, work); return { x: 0.14 + (0.6 * (1.93 - z)) / 0.91 + q.off * work, z }; }); // 手は、滑車からの縄の線の上
      const peer = hold(t, 2.9, 3.6, SPIT - 0.02, SPIT + 0.18), fright = hold(t, SPIT + 0.02, SPIT + 0.22, 4.44, 4.75), reach = hold(t, GRAB - 0.05, GRAB + 0.35, 99, 100);
      let hands;
      if (fright > 0.01) hands = guard(fright, 1.32);
      else if (reach > 0.01) { const p = joined(mother, mid[0], mid[1]); hands = { L: { p, axis: [-0.4, 0.2, 1], w: reach } }; }
      else hands = { R: { p: local(mother, hz[0].x, 0.02, hz[0].z, c), axis: [0, 1, 0.1], w: 1 - rise(t, SPIT, SPIT + 0.1) }, L: { p: local(mother, hz[1].x, -0.02, hz[1].z, c), axis: [0, 1, 0.1], w: 1 - rise(t, SPIT, SPIT + 0.1) } };
      act(mother, m, { hands, stoop: 0.15 * (1 - reach) + 0.05 * work * Math.sin(t * 6) + 0.27 * peer - 0.42 * fright, nod: 0.9 * peer - 0.5 * fright + 0.12, look: -0.35 * hold(t, RUMBLE, RUMBLE + 0.3, 3.1, 3.6), feet: m.moving ? undefined : [[-0.12, 0], [0.16, 0]], drop: m.moving ? 0 : 0.03 });
      const low = 1 - rise(t, SPIT - 0.5, SPIT + 0.05), held = rise(t, GRAB - 0.05, GRAB + 0.35);
      act(child, k, { stance: low > 0.01 ? 'crouch' : undefined, depth: 0.95 * low, stoop: -0.2 * hold(t, SPIT - 0.1, SPIT + 0.1, 4.3, 4.6), nod: 0.4 * low, look: 0.5 * low * Math.sin(t * 1.3) + 0.5 * hold(t, 4.7, 5.0, 5.5, 5.8),
        hands: held > 0.01 ? { R: { p: joined(child, mid[0], mid[1]), axis: [0.4, 0.3, 1], w: held } } : low > 0.3 ? { L: openHand(1, [0.05, 0.3, 0.26], [-0.25, -0.35, 1], DOWN, { w: low }) } : guard(hold(t, SPIT + 0.05, SPIT + 0.35, 5.2, 5.5), 1.24, 0.66) });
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
      c.lamp(...EN(-1.6, 5.3), 1.6, 17, { color: 0xffac78, reach: 13 }); // 水の照り返し（逆光の人の顔が、つぶれないように）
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
        const back = awe * (p.key === 'child' ? 0.5 : 1), off = seeOff(s);
        act(f, s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, stoop: 0.42 * lean * (1 - 0.9 * back) - 0.18 * back - 0.2 * jump, nod: 0.85 * lean * (1 - back) + 0.2 * back - 0.5 * stare + 0.5 * pr * (0.4 + 0.6 * st.bow) * (1 - 0.8 * off.w), bow: 1.3 * st.bow * pr, look: lean * (1 - awe) * 0.18 * Math.sin(t * 1.4 + i * 2) + back * (i % 2 ? 0.7 : -0.7) * hold(t, GLIM + 1.2, GLIM + 1.6, GLIM + 2.1, GLIM + 2.6) + off.look, hands });
        if (holdLamp) { f.carry(lamp, 'R'); lamp.visible = sit < 0.5; hang(lamp.userData.swing, 0.08 * s.stride * Math.sin(s.travel * 4.6), 0.05 * Math.sin(t * 2.2)); }
      });
      [porter, wife].forEach((f, i) => {
        if (!f.group.visible) return;
        const s = late[i](t), sit = rise(t, late[i].marks['座る'], late[i].marks['座る'] + 0.9), pr = st.pray * sm((t - late[i].marks['座る'] - 1.0) / 0.8);
        place(f, s, c);
        const off = seeOff(s);
        act(f, s, { stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, nod: -0.3 * (1 - pr) + 0.4 * pr * (1 - 0.8 * off.w), look: off.look, bow: 1.2 * st.bow * pr, hands: pr > 0.01 ? prayBy(pr, f.spec.h) : sit > 0.01 ? kneesOf(sit, f.spec.h) : undefined });
      });
    }
  }

  return {
    group: g,
    look: (name) => (name === 'hand' ? mother.R.getWorldPosition(V(0, 0, 0)) : name === 'face' ? deity.figure.mesh.localToWorld(V(0, 1.4, 0)) : name === 'dig' ? men[1].R.getWorldPosition(V(0, 0, 0)) : null),
    update(st, c) {
      const t = c.t;
      ground = groundPatch(c, ground, [-26, -84, 30, 32], 1);
      c.cut(0, 0, 0.5, [1.45, 1.45, 0.95]); // いまの井戸（玉垣と葵の紋）は、景の間は描かない
      c.put(root, 0, 0, 0, 0);
      env.set(st, c);
      flood.lay(ground); canal.lay(ground, MOAT_Z + 0.04);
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
      const [tx, ty] = [lerp(1.82, 8.4, f), lerp(-0.72, 1.5, f) + 0.5 * Math.sin(f * 7)]; // 東の口のほうへ流される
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
      shrineGlow.position.copy(P(SHRINE[0] + 0.3, SHRINE[1], SHRINE_Z + 0.2));
      door.position.copy(P(SHRINE[0] - 0.5, SHRINE[1], SHRINE_Z));
      shrineGlow.material.opacity = 0.5 * st.holy; door.material.opacity = 0.8 * st.holy;
      // 灯り: 提灯 → 井戸の底 → 権現 → 社
      if (st.part === 'night') {
        lampGlow.material.opacity = 0.5 * flick;
        if (t >= GONE) { // 光が、庭の上を渡って、社へ（通る所の地面と、社の正面を照らす）
          const k = st.go;
          c.lamp(lerp(DEITY[0], SHRINE[0] + 1.2, k), lerp(DEITY[1], SHRINE[1], k), lerp(1.4, SHRINE_Z - 0.2, k) + 1.5 * Math.sin(Math.PI * k), lerp(44, 28, k) * flick, { color: 0xffd69a, reach: 17 });
        } else if (div > 0.05) {
          const x = b.x, y = b.y, z = lerp(b.z, 1.4, D.a); // 灯りは、権現の体の芯に（本人は、自分の光だけで見せる）
          c.lamp(x + 0.7 * (1 - clamp01(b.x / DEITY[0])), y, z, (20 + 24 * div) * lerp(0.1, 1, clamp01(b.x / DEITY[0]) ** 2) * flick, /* 井戸の口にいる間は、そばの人が白く飛ばない明るさに */ { color: 0xffd69a, reach: 17 });
          env.lamp(root.localToWorld(P(x, y, z)), 0xffcf86, 1.4 * div);
        }
        else if (st.glow > 0.02) { c.lamp(0, 0, 0.5, (3 + 7.5 * st.glow) * flick, { color: 0xffe0a4, reach: 9 }); env.lamp(root.localToWorld(P(0, 0, 0.7)), 0xffe0a4, st.glow); }
        else { lamp.userData.lamp.getWorldPosition(wA); const h = (c.stage[2] * Math.PI) / 180, dx = wA.x - c.stage[0], dn = -wA.z - c.stage[1]; c.lamp(dx * Math.cos(h) - dn * Math.sin(h), dx * Math.sin(h) + dn * Math.cos(h), wA.y - c.baseZ + 0.05, 9 * flick, { color: 0xffa550, reach: 10 }); }
      }
    },
  };
}

export default {
  act: 'seiryu',
  info: { dur: DUR, season: 'haru', stage: [-448.5, -383.8, YAW], ref: { a: [-448.5, -383.8], yaw: 169.5 }, reach: 1.0, through: ['shrine:seiryu:well'], cut: ['shrine:seiryu:well'], clear: [[-448.5, -383.8, 26], [-478, -382, 18], [-503, -388, 16], [-522, -391, 12]], zones: [[-523, -391, 40]] },
  state, cam, hero, build,
};
