// 愛宕の御神木「火を吐く御神木」（『館林の伝説』143〜144 頁。明治 4 年 1 月の話。docs/research/sosho16-densetsu.md 2 節）。
// 修験宗の廃止で荒れた愛宕神社の老杉を、商人が神主を言いくるめて買い、木挽が大鋸を当てると、強風とともに、梢から火を吐いて、
// 神主の居宅が全焼した。梢の火は、木挽が梯子を何本もつないで消した。のち、有志が金を出して、木を買い戻した。
//
// 主役は火。夕暮れに鋸を当て、風が出て、暮れ、梢が火を吐く。火は、まわりの人・幹・木立を照らす。明け方、焦げた木に、注連縄が張られる。
// 舞台は、愛宕神社の拝殿の北の空き地。原点 = 大杉の根もと、y = 塚のほう（西北西）、x = 興蔵寺のほう（北東）。下の「東・南」は、この舞台の右と手前。カメラは通りの側から（塚と社と木立が、奥に見える）。風は、奥の左から。
//
// 筋（秒。目安）:
//   0〜4 夕暮れ。木挽 2 人が、大鋸を提げて、まっすぐ歩いて来る。商人が幹を指し、老女が手を合わせ、村の男が止める ／ 4〜8 向かい合って、同じ拍子で鋸を引く ／
//   8〜10 風。枝が鳴り、葉が飛び、皆が見上げる ／ 10〜12 幹を伝って見上げると、梢が火を吐く ／ 12〜14 木挽が尻もちをつき、商人が真っ先に逃げる ／
//   12〜18 火の粉が神主の家へ飛び、屋根が燃える。水を掛けるが、家は焼け落ちる ／ 14〜21 逃げた木挽が、つないだ梯子を担いで戻り、幹に立てる ／
//   22〜29 桶を提げて登り、梢へ水を掛ける。下から、次の桶が上がる。もう一度掛けて、火が収まる ／（暗転）／ 31〜35 明け方。焦げた木に、2 人が注連縄を回して結ぶ ／ 36〜 皆が手を合わせる
import * as THREE from 'three';

import { clamp, clamp01, easeOut, face, hash, hold, lerp, lerpAng, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { FigureMesh } from '../figure_mesh.js';
import { glowSprite, glowTexture } from '../legend_kit.js';
import { armorMount, flames, makeAtagoProps } from '../legend_props.js';
import { act, place, pray, rigFigure } from '../legend_rig.js';
import { makeFellingSaw, makeLadder, makeTeoke, makeWaterThrow, wearHachimaki } from '../legend_tools.js';

const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);

// ---------------------------------------------------------------- 舞台の割り
const TREE = 0.8; // 大杉の倍率（17.8 m。目通りの径は 2 m ほど。記録の「目通り二十尺五寸」に合わせる）
const TOP = [0, 0, 14.0]; // 梢の火の根もと
const HOUSE = [12.5, 4.5], HOUSE_YAW = 12, ROOF = [HOUSE[0], HOUSE[1], 3.6]; // 神主の居宅（風下）
const SAW_S = 1.4, SAW_Y = -1.17, SAW_Z = 0.9, SAW_TILT = 0.68, STROKE = 0.2; // 大鋸の倍率・当てる線（幹の南の面）・高さ・刃の傾き・引く幅
const MEN_X = 1.36, MEN_Y = -1.4; // 木挽の立つ所（東西に、向かい合う）
const BASE = [2.55, -0.25], LEAN = 12.5; // 梯子の足（幹の東）。西へ 12.5 度もたせて上端を幹に当てる
const LAD_UP = 90 + LEAN, CLIMB_TOP = 5.7, CLIMB_GAP = 1.65, PAIL_LAND = Math.sqrt((CLIMB_TOP + 1.2 - 0.16) / 4.9); // つないだ梯子（長さ 8.3 m）を立てた角・上の人の足の高さ（梯子にそって）・下の人との間・落とした桶が地面に着くまでの秒
const TUB = [7.6, 2.5]; // 天水桶
const RW = 1.72, RR = 1.22, ROPE_Z = 1.25; // 注連縄を回すときの、人の輪・縄の輪の半径と高さ
const still = (x, y, yaw) => ({ x, y, yaw, travel: 0, stride: 0, run: false, moving: false });

// ---------------------------------------------------------------- 時刻
// 木挽: 1 列で、まっすぐ歩いて来て、幹の南で、東西に分かれて向かい合う
const kIn = [
  walker({ at: [3.0, -2.45], t: 0 }, [{ go: [[1.7, -1.85], [-0.9, -1.85], [-MEN_X, MEN_Y]], speed: 1.5, r: 0.5 }, { mark: 'stop' }, { face: 90 }, { mark: 'arrive' }]),
  walker({ at: [5.38, -3.55], t: 0 }, [{ go: [[3.0, -2.45], [1.9, -1.9], [MEN_X, MEN_Y]], speed: 1.5, r: 0.5 }, { face: 270 }, { mark: 'arrive' }]),
];
const ARR = Math.max(kIn[0].marks.arrive, kIn[1].marks.arrive), K1_STOP = kIn[0].marks.stop;
const SAW0 = ARR + 0.7, BEAT = 1.25; // 引き始め・1 往復
const WIND = SAW0 + 2.6, STOP = WIND + 1.3; // 風が出る・手が止まる
const FIRE = STOP + 1.2; // 梢が火を吐く
const FALL = FIRE + 1.75, UP = FALL + 1.3; // 火を見上げて、立ちすくむ → 尻もち・立って逃げる
const SPARK = FIRE + 3.6, HFIRE = SPARK + 1.3; // 火の粉が飛ぶ・屋根に火が付く
const BUCKET = HFIRE + 3.1, COLLAPSE = HFIRE + 4.2; // 家に水を掛ける・焼け落ちる
const SLID = [[-MEN_X - 0.62, MEN_Y], [MEN_X + 0.62, MEN_Y]]; // 尻もちで下がった所
const AWAY = [[6.6, -7.4], [5.4, -4.8]]; // 逃げて、立ち止まる所
// 梯子: 町の男 3 人が、足の端を先にして、東からまっすぐ走って来る。足を幹の東に据え、後ろの人が、押し上げながら歩いて、立てる
const LADDER = FIRE + 3.0;
const ladIn = walker({ at: [22, BASE[1]], t: LADDER }, [{ go: [BASE], run: true, speed: 3.4 }, { mark: 'plant' }]);
const CARRY = [1.3, 4.1, 6.9], HAND0 = 1.38, HAND1 = 1.75; // 担ぐ人の、足の端からの長さ・肩の高さ・押し上げる手の高さ
const PLANT = ladIn.marks.plant, RAISE = PLANT + 0.45, WALKUP = 2.3, UPRIGHT = RAISE + WALKUP + 0.55;
const G0 = Math.sqrt(CARRY[2] ** 2 - HAND0 ** 2), G1 = 0.9; // 後ろの人の、足の端からの距離（据えたとき・押し上げきる前）
const MOUNT = [BASE[0] + 0.22, BASE[1]]; // 梯子に取り付く所（梯子の東・すぐ外）
const H2_AT = [MOUNT[0] + 0.62, MOUNT[1] - 0.78], K1_AT = [BASE[0] + 0.2, BASE[1] - 0.43];
// 木挽: 尻もちから立って、逃げ、立ち止まって振り返る。梯子が立つと、走って戻る（1 = 梯子を押さえる・2 = 桶を受けて登る）
const kFlee = [
  walker({ at: SLID[0], yaw: 90, t: UP }, [{ go: [[-2.4, -3.5], [2.2, -6.6], AWAY[0]], run: true, speed: 3.6, r: 1.2 }, { face: [0, 0] }, { until: UPRIGHT - 1.5 }, { go: [[4.4, -2.6], K1_AT], run: true, speed: 3.4, r: 0.8 }, { face: [BASE[0] - 0.3, BASE[1]] }]),
  walker({ at: SLID[1], yaw: 270, t: UP + 0.2 }, [{ go: [[3.3, -3.7], AWAY[1]], run: true, speed: 3.6, r: 1.2 }, { face: [0, 0] }, { until: UPRIGHT - 1.6 }, { go: [[5.6, -1.2], [4.2, MOUNT[1]], MOUNT], run: true, speed: 3.4, r: 0.8 }, { mark: 'ready' }, { face: 270 }]),
];
const READY = kFlee[1].marks.ready;
const CLIMB = READY + 0.85, CLIMB_V = 1.7; // 登り始め（桶を受けてから）・登る速さ（m/s）
const TOPT = CLIMB + CLIMB_TOP / CLIMB_V; // 上に着く
const THROW1 = TOPT + 0.5, CLIMB2 = CLIMB + 1.5, PASS = THROW1 + 1.0, THROW2 = PASS + 1.6, OUT = THROW2 + 0.8; // 1 杯め・次の人が登る・桶が上がる・2 杯め・火が収まる
const DAWN = OUT + 1.6; // 暗転のまん中。明け方へ
const WRAP = DAWN + 0.05;
// 注連縄: 幹の裏（北寄り）から 2 人が東と西を回って、暗転明けの 34 秒には幹の両脇に現れ、南で出会う
const ringPts = (bs) => bs.map((b) => [RW * sin(b), RW * cos(b)]);
const kWrap = [
  walker({ at: ringPts([282])[0], yaw: 192, t: WRAP }, [{ go: ringPts([264, 240, 214, 191]), speed: 1.35, r: 0.8 }, { face: [0, 0] }, { mark: 'meet' }]),
  walker({ at: ringPts([78])[0], yaw: 168, t: WRAP }, [{ go: ringPts([96, 120, 146, 169]), speed: 1.35, r: 0.8 }, { face: [0, 0] }, { mark: 'meet' }]),
];
const TIE = Math.max(kWrap[0].marks.meet, kWrap[1].marks.meet) + 0.2, PRAY = TIE + 1.6;
const DUR = Math.ceil((PRAY + 4.0) * 2) / 2;
const kBack = [
  walker({ at: ringPts([191])[0], yaw: 11, t: TIE + 0.7 }, [{ go: [[-1.7, -2.9]], speed: 0.9 }, { face: [0, 0] }]),
  walker({ at: ringPts([169])[0], yaw: 349, t: TIE + 0.7 }, [{ go: [[2.1, -2.5]], speed: 0.9 }, { face: [0, 0] }]),
];
// 梯子を担いだ 3 人の、立てたあと: 先の人は、梯子の西（幹の側）で足もとを押さえ、まん中の人は北の桁を押さえ、後ろの人は下がって見上げる
const FOOT = [BASE[0] - 0.55, BASE[1] + 0.22], HOLD = [BASE[0] + 0.15, BASE[1] + 0.5], BACK = [5.5, -0.45];
const tFoot = walker({ at: [BASE[0] + CARRY[0], BASE[1] + 0.3], yaw: 270, t: PLANT + 0.1 }, [{ go: [[BASE[0] + 0.2, BASE[1] + 0.68], FOOT], speed: 1.5, r: 0.3 }, { face: [BASE[0], BASE[1]] }]);
const tHold = walker({ at: [BASE[0] + G1, BASE[1] + 0.34], yaw: 270, t: UPRIGHT }, [{ go: [HOLD], speed: 1.0, r: 0.1 }, { face: [BASE[0] - 0.2, BASE[1] - 0.1] }]);
const tBack = walker({ at: [BASE[0] + G1, BASE[1] - 0.34], yaw: 270, t: UPRIGHT }, [{ go: [BACK], speed: 1.5, r: 0.3 }, { face: [0, 0] }]);

// ほかの人
const M0 = [-3.0, -2.9]; // 商人
const merchant = walker({ at: M0, yaw: face(-M0[0], -M0[1] + 0.6), t: 0 }, [{ until: FIRE + 1.9 }, { go: [[-3.6, -6.5], [-9, -14], [-18, -27]], run: true, speed: 3.9, r: 1.5 }]);
const N0 = [4.6, -3.9], N1 = [9.4, 0.95]; // 神主
const priest = walker({ at: N0, yaw: face(-N0[0], -N0[1] + 1), t: 0 }, [{ until: SPARK + 0.9 }, { go: [[7.6, -1.6], N1], run: true, speed: 3.0, r: 0.8 }, { face: HOUSE }]);
const V1 = [-5.0, -1.5], V2 = [-5.2, -3.6]; // 老女・村の男
const villager = walker({ at: V2, yaw: face(-V2[0], -V2[1]), t: 0 }, [{ until: 1.2 }, { go: [[-4.2, -3.1]], speed: 1.2, r: 0.2 }, { face: M0 }, { until: WIND + 1.2 }, { face: [0, 0] }]);
// 桶の人 1: 家へ走って、水を掛け、天水桶で汲み直して、梯子へ。木挽のあとから登って、桶を上げる
const H1_AT = [10.9, 1.25], H1_TUB = [TUB[0] + 0.75, TUB[1] - 0.15], H1_WAIT = [3.8, 0.7];
const bucket1 = walker({ at: [21, 1.0], t: SPARK + 0.6 }, [{ go: [[14, 1.0], H1_AT], run: true, speed: 3.4, r: 1 }, { face: HOUSE }, { until: BUCKET + 1.5 }, { go: [H1_TUB], run: true, speed: 3.0, r: 0.5 }, { face: TUB }, { mark: 'tub' },
  { wait: 0.9 }, { go: [[5.2, 1.4], H1_WAIT], run: true, speed: 3.0, r: 0.6 }, { face: MOUNT }, { until: CLIMB + 0.35 }, { go: [[3.45, 0.05], MOUNT], speed: 1.65, r: 0.15 }, { face: 270 }]);
const DIP = bucket1.marks.tub;
// 桶の人 2: 梯子のあとから、南の側を走って来て、木挽 2 に渡す
const bucket2 = walker({ at: [22, -2.3], t: PLANT - 2.9 }, [{ go: [[10, -2.2], H2_AT], run: true, speed: 3.3, r: 1 }, { face: MOUNT }]);

/** 梯子の姿: 足の端の位置 [x, y, 高さ]・立ち上がりの角 th（0 = 寝ている。LAD_UP = 幹にもたれる）。寝ているとき、先は東。g = 押し上げる手の真下の、足の端からの距離。 */
function ladderAt(t) {
  const s = ladIn(t);
  if (t < PLANT) return { x: s.x, y: s.y, z: HAND0, th: 0, s, g: CARRY[2], hand: HAND0, phase: 0 };
  // 据える: 足の端を地面へ下ろす（後ろは、肩のまま）
  const plant = rise(t, PLANT, RAISE), z = HAND0 * (1 - plant);
  // 押し上げながら歩く: 後ろの人が、手を頭の上へ上げ、足の端のほうへ歩く。手の真下 g と、手の高さから、角が決まる
  const u = clamp01((t - RAISE) / WALKUP), g = lerp(G0, G1, u * u * (3 - 2 * u)), hand = lerp(HAND0, HAND1, rise(t, RAISE, RAISE + 0.5));
  const walkTh = Math.atan2(hand - z, g) / RAD, push = sm((t - RAISE - WALKUP) / 0.55);
  return { x: s.x, y: s.y, z, th: lerp(walkTh, LAD_UP, push), s, g, hand, phase: t < RAISE ? 1 : push > 0 ? 3 : 2, walking: u > 0.03 && u < 0.97 };
}
/** 梯子を担ぐ・押し上げる人（足から d0 の所・梯子の南北どちら側か side）。押し上げるときは、手の掛かる所の真下を、足のほうへ歩く。 */
function bearer(t, L, d0, side) {
  const run = { travel: L.s.travel, stride: L.s.stride, run: L.s.run, moving: L.s.moving };
  if (t < PLANT) return { s: { x: L.x + d0, y: L.y + side * 0.3, yaw: 270, ...run }, mode: 'carry', d: d0, side };
  // 手の掛かる所: 自分の持ち場か、手の高さ（頭の上）の所の、足に近いほう。その真下に立つ。立ちきる前は、その場で腕を伸ばして押し、手が離れる
  const d = Math.min(d0, L.hand / Math.max(0.05, sin(Math.min(Math.max(L.th, 1), 90)))), g = L.phase === 3 ? G1 : d * cos(L.th), walking = L.walking && d < d0 - 0.01;
  return { s: { x: L.x + g, y: L.y + side * 0.34, yaw: 270, travel: run.travel + (d0 - g), stride: walking ? 0.9 : 0, run: false, moving: walking }, mode: 'push', d, side, off: L.phase === 3 ? sm((L.th - 66) / 14) : 0 };
}
/** 梯子の上の人: 足が、梯子にそって h m の所。体は、梯子の東（外）に 0.22 m。西（幹）を向く。 */
const climber = (h) => ({ x: BASE[0] + h * cos(LAD_UP) + 0.22, y: BASE[1], z: h * sin(LAD_UP), yaw: 270 });
/** 登る人の足の高さ（梯子にそって）。 */
const climbH = (t, t0, top) => clamp((t - t0) * CLIMB_V, 0, top);

/** 木挽 i（0 = 西に立つほう・1 = 東）の、時刻 t の姿。 */
function kobiki(t, i) {
  const sgn = i ? 1 : -1;
  if (t >= DAWN) { // 明け方: 注連縄を回して結び、下がって拝む
    return { s: t < TIE + 0.7 ? kWrap[i](t) : kBack[i](t), mode: 'rope', pray: rise(t, PRAY, PRAY + 0.9), deep: hold(t, PRAY + 1.2, PRAY + 2.1, DUR - 2.3, DUR - 1.5) };
  }
  if (t < FALL) { // 鋸を提げて来る → 引く → 見上げる
    return { s: kIn[i](t), mode: 'saw', carry: i ? 1 : 1 - rise(t, K1_STOP - 0.2, K1_STOP + 0.05), set: rise(t, ARR - 0.05, ARR + 0.7), sawing: hold(t, SAW0, SAW0 + 0.4, STOP - 0.2, STOP + 0.3), lookUp: rise(t, STOP + 0.2, STOP + 0.9), recoil: rise(t, FIRE + 0.05, FIRE + 0.4) };
  }
  // 尻もち → 立って、逃げる → 立ち止まって、振り返る → 梯子へ戻る
  if (t < UP + 0.2 * i) {
    const k = easeOut((t - FALL) / 0.45);
    return { s: still(lerp(sgn * MEN_X, SLID[i][0], k), MEN_Y, i ? 270 : 90), mode: 'fall', sit: rise(t, FALL, FALL + 0.3) * (1 - rise(t, UP - 0.5 + 0.2 * i, UP + 0.2 * i)) };
  }
  const s = kFlee[i](t);
  if (i === 0) return { s, mode: 'flee', gape: s.moving ? 0 : 1, brace: t > UPRIGHT && !s.moving ? rise(t, kFlee[0].end, kFlee[0].end + 0.5) : 0 };
  if (t < CLIMB) return { s, mode: 'flee', gape: s.moving || t > UPRIGHT - 1.25 ? 0 : 1, take: rise(t, READY + 0.25, READY + 0.55) };
  const h = climbH(t, CLIMB, CLIMB_TOP);
  return { s: null, mode: 'climb', h, moving: h < CLIMB_TOP - 0.01, throw1: (t - THROW1) / 0.9, drop: t - THROW1 - 0.72, reach: hold(t, PASS, PASS + 0.5, PASS + 0.75, PASS + 1.2), got: t >= PASS + 0.62 ? 1 : 0, throw2: (t - THROW2) / 0.9 };
}

function state(t) {
  const dawn = t >= DAWN;
  const fireUp = rise(t, FIRE, FIRE + 0.55);
  const crown = dawn ? 0 : fireUp * (1 - 0.5 * rise(t, THROW1 + 0.55, THROW1 + 1.5) - 0.5 * rise(t, THROW2 + 0.55, THROW2 + 1.4));
  const hfire = dawn ? 0 : rise(t, HFIRE, HFIRE + 2.2) * (1 - 0.7 * rise(t, COLLAPSE + 0.6, COLLAPSE + 6));
  const wind = hold(t, WIND, WIND + 1.5, OUT - 1.5, OUT + 1);
  const L = ladderAt(t);
  const kob = [kobiki(t, 0), kobiki(t, 1)];
  const sawPh = ((t - SAW0) / BEAT) * 2 * Math.PI;
  const lookUp = rise(t, STOP + 0.3, STOP + 1.0) * (1 - rise(t, SPARK - 0.2, SPARK + 0.5));
  const deep = (d) => hold(t, PRAY + 1.2 + d, PRAY + 2.1 + d, DUR - 2.3, DUR - 1.5);
  // 桶の人 1: 家へ → 天水桶 → 梯子の下 → 登って、桶を上げる
  const c2 = t >= CLIMB2 && !dawn, h1 = climbH(t, CLIMB2, CLIMB_TOP - CLIMB_GAP);
  const b1 = dawn ? { s: still(4.4, -4.3, face(-4.4, 4.3)), mode: 'pray', pray: rise(t, PRAY + 0.1, PRAY + 1.0), deep: deep(0.05) }
    : c2 ? { s: null, mode: 'climb', h: h1, moving: h1 < CLIMB_TOP - CLIMB_GAP - 0.01, lift: hold(t, PASS - 0.35, PASS + 0.25, PASS + 0.7, PASS + 1.2), have: t < PASS + 0.62 ? 1 : 0 }
      : { s: bucket1(t), mode: 'ground', on: t > SPARK + 0.6, swing: (t - BUCKET) / 0.9, full: t < BUCKET + 0.45 || t > DIP + 0.55, dip: hold(t, DIP, DIP + 0.35, DIP + 0.55, DIP + 0.9), flinch: pulse(t, COLLAPSE + 0.35, 0.45), lookUp: rise(t, CLIMB - 0.5, CLIMB + 0.3) * (1 - rise(t, CLIMB + 0.5, CLIMB + 0.9)), shift: rise(t, CLIMB + 0.2, CLIMB2 - 0.15) };
  const b2 = dawn ? { s: still(5.5, -3.2, face(-5.5, 3.2)), mode: 'pray', pray: rise(t, PRAY + 0.4, PRAY + 1.3), deep: deep(0.15) }
    : { s: bucket2(t), mode: 'ground', on: t > PLANT - 2.9, have: t < READY + 0.45 ? 1 : 0, offer: hold(t, READY - 0.15, READY + 0.2, READY + 0.55, READY + 0.95), lookUp: rise(t, CLIMB + 0.3, CLIMB + 1.1) };
  return {
    fade: hold(t, 0, 1.1, DUR - 1.4, DUR), veil: hold(t, DAWN - 0.8, DAWN - 0.1, DAWN + 0.1, DAWN + 0.9), // 火の夜から明け方への暗転
    // 夕暮れ → 風とともに暮れる → 火の夜 →（暗転）→ 明け方
    sky: dawn ? { dawn: 0.9 - 0.3 * rise(t, PRAY + 1, DUR - 1), night: 0.22 * (1 - rise(t, PRAY, DUR - 1)) }
      : { dusk: 0.9 * (1 - rise(t, WIND - 0.5, FIRE - 0.2)), night: 0.12 + 0.72 * rise(t, WIND - 0.5, FIRE - 0.2) },
    dawn, t, wind, crown, hfire,
    spit: pulse(t, FIRE + 0.3, 0.6) + 0.85 * pulse(t, SPARK + 0.2, 0.9) + 0.5 * pulse(t, SPARK + 2.4, 0.8), // 火を吐く（横へ噴く）
    charred: dawn ? 1 : rise(t, FIRE + 1, OUT), burnt: dawn ? 1 : rise(t, HFIRE + 1, COLLAPSE + 2), fallen: dawn ? 1 : rise(t, COLLAPSE, COLLAPSE + 1.1),
    steam: hold(t, THROW1 + 0.5, THROW1 + 1.0, THROW1 + 2.0, THROW1 + 3.0) + hold(t, THROW2 + 0.5, THROW2 + 1.0, OUT + 1.2, OUT + 2.4),
    saw: { x: STROKE * Math.sin(sawPh) * (kob[0].sawing || 0), on: !dawn, sawing: kob[0].sawing || 0 },
    ladder: { x: L.x, y: L.y, z: L.z, th: L.th, on: !dawn && t > LADDER },
    kob,
    merchant: { s: merchant(t), point: hold(t, 0.6, 1.2, ARR - 0.2, ARR + 0.6), lookUp, jump: pulse(t, FIRE + 0.35, 0.3), on: !dawn && t < FIRE + 7.5 },
    priest: { s: dawn ? still(3.2, -3.6, face(-3.2, 3.6)) : priest(t), lookUp, awe: rise(t, FIRE + 0.1, FIRE + 0.5) * (1 - rise(t, SPARK + 0.7, SPARK + 1.0)),
      despair: dawn ? 0 : hold(t, HFIRE + 1.2, HFIRE + 1.7, COLLAPSE - 0.2, COLLAPSE + 0.7), kneel: dawn ? 0 : rise(t, COLLAPSE + 0.9, COLLAPSE + 1.9), pray: rise(t, PRAY, PRAY + 0.9), deep: deep(0) },
    // 老女: はじめから終わりまで、木に手を合わせる。火が出ると、ひざをつく
    crone: { s: dawn ? still(-3.3, -3.5, face(3.3, 3.5)) : still(V1[0], V1[1], face(-V1[0], -V1[1])), kneel: dawn ? 1 : rise(t, FIRE + 0.4, FIRE + 1.3), bob: 0.5 + 0.5 * Math.sin(t * 2.6), lookUp: lookUp * 0.7, deep: deep(0) },
    villager: { s: dawn ? still(-2.2, -4.3, face(2.2, 4.3)) : villager(t), stop: hold(t, 2.0, 2.6, WIND + 0.4, WIND + 1.2), lookUp, point: dawn ? 0 : hold(t, FIRE + 1.6, FIRE + 2.1, HFIRE + 3, HFIRE + 4), pray: rise(t, PRAY + 0.2, PRAY + 1.1), deep: deep(0.1) },
    // 町の男（梯子のまん中を担ぐ）: 立てたあとは、梯子を押さえる
    // 梯子を担いで来る町の男 3 人（先・まん中・後ろ）。立てたあとは、足もとを押さえる・桁を押さえる・下がって見上げる
    men: [0, 1, 2].map((i) => (dawn ? { s: still([-4.4, 3.9, -5.6][i], [-4.6, -5.6, -3.6][i], face([4.4, -3.9, 5.6][i], [4.6, 5.6, 3.6][i])), mode: 'pray', pray: rise(t, PRAY + 0.3 + 0.1 * i, PRAY + 1.2 + 0.1 * i), deep: deep(0.1), on: true }
      : i === 0 && t >= PLANT + 0.1 ? { s: tFoot(t), mode: 'foot', brace: rise(t, UPRIGHT - 0.3, UPRIGHT + 0.2), on: true }
        : t < UPRIGHT ? { ...bearer(t, L, CARRY[i], i === 2 ? -1 : 1), on: t > LADDER }
          : i === 1 ? { s: tHold(t), mode: 'hold', grip: rise(t, tHold.end, tHold.end + 0.4), on: true } : { s: tBack(t), mode: 'watch', on: true })),
    bucket1: b1, bucket2: b2,
    rope: dawn ? { a: [0, 1].map((i) => { const s = kWrap[i](Math.min(t, TIE + 0.7)); return ((Math.atan2(s.x, s.y) / RAD) + 360) % 360; }), tie: rise(t, TIE - 0.2, TIE + 0.4), hold: 1 - rise(t, TIE + 0.4, TIE + 0.8) } : null,
  };
}

// ---------------------------------------------------------------- カメラ
const kAt = (t) => { const a = kIn[0](t), b = kIn[1](t); return [(a.x + b.x) * 0.3, (a.y + b.y) * 0.3 - 0.5, 1.0]; };
const climbAt = (t) => [BASE[0] - 0.6, BASE[1], climbH(t, CLIMB, CLIMB_TOP) + 1.4];
const cam = shots([
  // 夕暮れの境内。塚の社と木立を背に、大杉。木挽が、鋸を提げて来る（カメラは南南東から。手前の木立を避ける）
  { t: 0, at: [1.5, -0.5, 4.5], dist: 21, az: 158, el: 1, lens: 1.0 },
  { t: ARR - 1.1, at: kAt, dist: 7.4, az: 146, el: 5, lens: 1.55 }, // 歩いて来る木挽 2 人
  { t: SAW0 + 0.7, at: [0, -1.32, 0.98], dist: 5.5, az: 138, el: 5, lens: 1.85 }, // 向かい合って大鋸を引く寄り
  { t: WIND + 0.3, at: [-0.15, -1.32, 1.05], dist: 5.8, az: 150, el: 4, lens: 1.75 },
  { t: STOP + 0.8, at: [0, -1, 2.6], dist: 11, az: 162, el: -4, lens: 1.25 }, // 風。皆が見上げる
  { t: FIRE + 0.5, at: [0.4, 0, 11.4], dist: 21, az: 160, el: -25, lens: 1.0 }, // 幹を伝って見上げる。梢が火を吐く
  { t: FIRE + 1.5, at: [1.4, 0, 12.0], dist: 22, az: 158, el: -24, lens: 1.0 },
  // 根もと: 尻もちをつく木挽と、真っ先に逃げる商人を中央に（神主は枠外へ）
  { t: FIRE + 1.55, cut: true, at: [-0.9, -2.0, 0.92], dist: 6.8, az: 184, el: 6, lens: 1.35 },
  { t: UP + 0.9, at: [-1.4, -2.8, 1.02], dist: 8.2, az: 186, el: 5, lens: 1.2 },
  // 火の粉が、神主の家へ。屋根が燃え、水を掛けるが、焼け落ちる。その前を、梯子が走る
  { t: UP + 0.95, cut: true, at: [5.0, 1.2, 7.0], dist: 27, az: 166, el: -8, lens: 1.0 },
  { t: HFIRE + 0.6, at: [6.5, 1.8, 6.0], dist: 25, az: 170, el: -7, lens: 1.0 },
  { t: BUCKET + 0.2, at: [10.6, 2.6, 2.4], dist: 13.5, az: 178, el: 2, lens: 1.25 },
  { t: COLLAPSE + 0.4, at: [10.4, 2.6, 2.2], dist: 13, az: 180, el: 3, lens: 1.25 },
  // 梯子が立つ・登る
  { t: RAISE + 1.5, at: [5.0, -0.6, 2.6], dist: 18, az: 170, el: -2, lens: 1.0 },
  { t: UPRIGHT + 0.4, at: [2.6, -0.6, 3.4], dist: 15, az: 166, el: -6, lens: 1.1 },
  { t: CLIMB + 1.0, at: climbAt, dist: 9.4, az: 146, el: -10, lens: 1.25 },
  { t: THROW1 + 0.3, at: [1.1, -0.2, 8.4], dist: 11.4, az: 138, el: -15, lens: 1.0 }, // 梢の火を枠の上に見せつつ、水掛けと 2 人に寄る
  { t: PASS + 0.5, at: [1.2, -0.25, 7.9], dist: 10.4, az: 134, el: -16, lens: 1.0 }, // 手桶の受け渡しを中央に、枠の上に梢の火
  { t: THROW2 + 0.5, at: [1.0, -0.2, 8.6], dist: 11.6, az: 140, el: -16, lens: 1.0 }, // 2 杯めの水掛けで火が収まる
  { t: DAWN - 0.1, at: [1.0, -0.4, 8.6], dist: 18, az: 156, el: -16, lens: 1.0 },
  // 明け方: 焦げた木に、注連縄を回す
  { t: DAWN, cut: true, at: [0, -1.0, 1.4], dist: 9.5, az: 162, el: 4, lens: 1.5 },
  { t: TIE + 0.3, at: [0, -1.3, 1.25], dist: 8.2, az: 166, el: 4, lens: 1.8 },
  { t: PRAY + 1.6, at: [0, -1.6, 2.6], dist: 13, az: 162, el: -2, lens: 1.2 },
  { t: DUR, at: [0, -0.5, 6.5], dist: 23, az: 158, el: -8, lens: 1.0 },
]);

function hero(t) {
  if (t < STOP) return { at: [0, -1.3, 1.0] };
  if (t < FIRE + 1.55) return { at: [0, 0, lerp(2, 13, rise(t, STOP + 0.6, FIRE + 0.4))] };
  if (t < SPARK + 0.3) return { at: [-0.8, -2.0, 0.95] };
  if (t < COLLAPSE + 1) return { at: [lerp(3, HOUSE[0], rise(t, SPARK, HFIRE + 1.5)), 1.5, lerp(8, 2.5, rise(t, SPARK, HFIRE + 1.5))] };
  if (t < CLIMB) return { at: [BASE[0], BASE[1], 2.5] };
  if (t < DAWN) return { at: [BASE[0] - 0.8, BASE[1], Math.min(8.2, climbH(t, CLIMB, CLIMB_TOP) + 2.0)] };
  return { at: [0, -1.2, 1.3] };
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dress = (cloth, fabric, obi = 0x26282c) => ({ key: `atago${cloth}/${fabric}`, cloth, fabric, tint: null, gain: 1, obi });
const UPV = new THREE.Vector3(0, 1, 0);
const lerpP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// 梯子の上の桶の受け渡し: 下の人は、桶の底を、左の手のひらで、肩の高さ PALM_Y から、頭の上 LIFT_Y へ差し上げる。上の人は、その柄 REACH（上の人の体の座標）へ、左手を下ろす
const PALM_Y = 1.1, LIFT_Y = 1.69;
const REACH = [0.3 + 0.075, LIFT_Y + 0.398 - CLIMB_GAP * sin(LAD_UP), 0.1 + CLIMB_GAP * cos(LAD_UP)];

/** 神主の烏帽子（頭に付いて動く）。 */
function wearEboshi(f) {
  const m = new FigureMesh(true), k = 0x15130f;
  m.loft(k, [[1.5, 0.098, 0.112], [1.6, 0.09, 0.105, 0, -0.012], [1.69, 0.062, 0.088, 0, -0.03], [1.735, 0.02, 0.05, 0, -0.045]], { count: 10 });
  m.rod(k, [0, 1.52, -0.1], [0, 1.6, -0.17], 0.03, 0.012, 5);
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.scale.setScalar(f.spec.h);
  const mount = new THREE.Group();
  mount.add(mesh);
  const follow = armorMount(f.mesh.geometry, 'head', 0, mount);
  const set = f.set;
  f.set = (motion) => { set(motion); follow?.(); };
  f.group.add(mount);
}

/** 天水桶（火の用心の大きな桶）。足もとが原点。 */
function makeTub() {
  const m = new FigureMesh(true), n = 14, r0 = 0.4, r1 = 0.47, h = 0.82, wood = 0x8a6238;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360, b = ((i + 1) / n) * 360, c = i % 2 ? 0x94693c : wood;
    m.strip(c, [[[r0 * sin(a), 0, r0 * cos(a)], [r1 * sin(a), h, r1 * cos(a)]], [[r0 * sin(b), 0, r0 * cos(b)], [r1 * sin(b), h, r1 * cos(b)]]]);
    m.strip(0x5a4026, [[[(r1 - 0.04) * sin(a), h, (r1 - 0.04) * cos(a)], [(r0 - 0.03) * sin(a), 0.06, (r0 - 0.03) * cos(a)]], [[(r1 - 0.04) * sin(b), h, (r1 - 0.04) * cos(b)], [(r0 - 0.03) * sin(b), 0.06, (r0 - 0.03) * cos(b)]]]);
    m.strip(c, [[[r1 * sin(a), h, r1 * cos(a)], [(r1 - 0.04) * sin(a), h, (r1 - 0.04) * cos(a)]], [[r1 * sin(b), h, r1 * cos(b)], [(r1 - 0.04) * sin(b), h, (r1 - 0.04) * cos(b)]]]);
    for (const y of [0.12, 0.62]) { const r = r0 + (r1 - r0) * (y / h) + 0.006; m.strip(0x2a2622, [[[r * sin(a), y - 0.02, r * cos(a)], [r * sin(a), y + 0.02, r * cos(a)]], [[r * sin(b), y - 0.02, r * cos(b)], [r * sin(b), y + 0.02, r * cos(b)]]]); }
  }
  const g = new THREE.Group(), mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  const water = new THREE.Mesh(new THREE.CircleGeometry(r1 - 0.05, 14).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x4f6e72 }));
  water.position.y = h - 0.09;
  g.add(mesh, water);
  return g;
}

/** 光る粒・けむり（火の粉・木くず・葉・水けむり）。pos に世界の座標を入れる。 */
function motes(n, color, size, additive = true) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, map: glowTexture(), transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.ghost = true;
  return { pts, pos, mat, done() { geo.attributes.position.needsUpdate = true; } };
}

function build() {
  const g = new THREE.Group();
  const { tree, cones, crownFire, tongue, crownGlow, house, wallMat, roofMat, roof, houseFire, bark } = makeAtagoProps();
  tree.userData.auditIgnore = true; // 想像の大杉。梢は、まわりの木立の枝と重なる
  tree.userData.label = '大杉';
  cones[0].visible = false; // 枝下を高く（老木らしく・梯子の人が見えるように）
  house.userData.label = '神主の居宅';
  house.userData.touch = true;
  // 横へ噴く炎（火を吐く）と、梢の中の火
  const jet = flames(16, 4.2, 12), inner = flames(16, 9, 8);
  jet.group.position.set(0, 17.2, 0);
  inner.group.position.set(0, 12.2, 0);
  crownFire.group.scale.set(1.7, 1.35, 1.7); // 梢の火を、遠くからも見える大きさに
  crownFire.group.position.y = 16.2;
  houseFire.group.scale.set(1.5, 1.7, 1.5);
  tree.add(jet.group, inner.group);
  const halo = glowSprite(0xff7a28, 30, 0), houseGlow = glowSprite(0xff8a30, 16, 0);
  halo.userData.ghost = houseGlow.userData.ghost = true;
  const barks = [bark, ...cones.map((c) => c.material)], base = barks.map((m) => m.color.clone()), BLACK = new THREE.Color(0x14100c);
  const sparks = motes(110, 0xffb050, 0.42), dust = motes(26, 0xe6cf9a, 0.09, false), leaves = motes(70, 0x4a5a34, 0.2, false), steam = motes(46, 0xd8d8d0, 1.5, false), hsmoke = motes(30, 0x6a6058, 1.9, false);
  const tub = makeTub();
  tub.userData.label = '天水桶';
  g.add(tree, house, tub, halo, houseGlow, sparks.pts, dust.pts, leaves.pts, steam.pts, hsmoke.pts);

  // 道具
  const saw = makeFellingSaw();
  saw.scale.setScalar(SAW_S);
  saw.userData.label = '大鋸';
  saw.userData.touch = true;
  const ladder = makeLadder({ length: 4.5, joined: 2 });
  ladder.userData.label = '梯子';
  ladder.userData.touch = true;
  const pails = [makeTeoke(), makeTeoke()]; // 0 = 桶の人 1（家へ → 汲み直して、梯子の上へ）・1 = 桶の人 2 → 木挽 2
  pails.forEach((p, i) => { p.userData.label = `手桶${i + 1}`; p.userData.air = true; p.userData.touch = true; });
  const waters = [makeWaterThrow({ seed: 1 }), makeWaterThrow({ seed: 2 }), makeWaterThrow({ seed: 3 })];
  waters.forEach((w) => { w.group.userData.ghost = true; g.add(w.group); });
  // 注連縄: 節ごとに、回した所まで見せる
  const rope = new THREE.Group();
  rope.userData.label = '注連縄';
  rope.userData.touch = true;
  const SEG = 36, segs = [];
  for (let i = 0; i < SEG; i++) {
    const m = new FigureMesh(true), a0 = (i / SEG) * 360, a1 = ((i + 1) / SEG) * 360;
    // 道具の座標（前 +z = 北・右手 −x）で作る: 北から時計回りの向き a の点は [−r sin a, y, r cos a]
    for (const s of [-1, 1]) m.rod(s < 0 ? 0xc39a60 : 0xb0844d, [-RR * sin(a0), s * 0.013 * Math.sin(i * 1.7), RR * cos(a0)], [-RR * sin(a1), s * 0.013 * Math.sin((i + 1) * 1.7), RR * cos(a1)], 0.03, 0.03, 4);
    if (i % 4 === 2) { // 紙垂
      const mid = (a0 + a1) / 2, x = -(RR + 0.04) * sin(mid), z = (RR + 0.04) * cos(mid), tx = -cos(mid), tz = -sin(mid);
      for (let j = 0; j < 4; j++) {
        const o = (j % 2 ? 0.035 : 0) - 0.02, y = -0.03 - j * 0.075, w = 0.03;
        m.strip(0xf2ecd8, [[[x + tx * (o - w), y, z + tz * (o - w)], [x + tx * (o + w), y, z + tz * (o + w)]], [[x + tx * (0.035 - o - w), y - 0.085, z + tz * (0.035 - o - w)], [x + tx * (0.035 - o + w), y - 0.085, z + tz * (0.035 - o + w)]]]);
      }
    }
    const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    mesh.castShadow = true;
    rope.add(mesh);
    segs.push({ mesh, mid: (a0 + a1) / 2 });
  }
  g.add(saw, ladder, ...pails, rope);

  // 人
  const kob = [0, 1].map((i) => {
    const f = rigFigure({ role: 'shokunin', id: 21 + i * 9, seed: i ? 4 : 0, dress: dress(i ? 0x3b5474 : 0x4b6452, 0) });
    wearHachimaki(f);
    Object.assign(f.group.userData, { label: `木挽${i + 1}`, sidestep: true, air: true }); // 尻もちで後ろへ下がる・梯子の上にいる
    return f;
  });
  const merchant = rigFigure({ role: 'shonin', id: 44, seed: 5, dress: dress(0x3a2f2a, 9, 0x6a5a30) });
  Object.assign(merchant.group.userData, { label: '商人', indoor: '拝殿の軒の下を、逃げて通る' });
  const priest = rigFigure({ role: 'chonin', id: 7, seed: 3, dress: dress(0xe9e4d6, 0, 0x8f96b0) }); // 白い衣に、浅葱の帯・烏帽子
  priest.group.userData.label = '神主';
  wearEboshi(priest);
  const crone = rigFigure({ role: 'onna', id: 63, seed: 5, detail: false, dress: dress(0x5b5650, 2, 0x3a2a3a) });
  crone.group.userData.label = '老女';
  const villager = rigFigure({ role: 'hyakusho', id: 71, seed: 1, detail: false });
  villager.group.userData.label = '村の男';
  const men = [0, 1, 2].map((i) => { const f = rigFigure({ role: ['chugen', 'chonin', 'shokunin'][i], id: 83 + i * 6, seed: (i + 2) % 6, detail: false }); Object.assign(f.group.userData, { label: `町の男${i + 1}`, indoor: '拝殿の軒の下に下がって、見上げる' }); return f; });
  const bmen = [0, 1].map((i) => { const f = rigFigure({ role: i ? 'shokunin' : 'hyakusho', id: 91 + i * 5, seed: i + 1, detail: false }); Object.assign(f.group.userData, { label: `桶の人${i + 1}`, air: true }); return f; });
  g.add(...kob.map((f) => f.group), merchant.group, priest.group, crone.group, villager.group, ...men.map((f) => f.group), ...bmen.map((f) => f.group));

  const q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  let ctx = null;
  /** 舞台の局所の基底（x 右・y 上・z 手前）で決めた向きを、世界へ。 */
  const stageQ = (c) => q1.setFromAxisAngle(UPV, -c.stage[2] * RAD);
  /** 舞台の局所の点 [右, 前, 高さ] → 世界（three）。高さは、その所の地面から。 */
  const world = (c, p, out) => { const [wx, wy] = c.at(p[0], p[1]); return out.set(wx, c.groundAt(wx, wy) + p[2], -wy); };
  const palm = (side, x, y, z, w) => ({ p: [side * x, y, z], hold: 'flat', axis: [0, 1, 0], n: [0, 0, -1], w });
  const gripOf = (name) => saw.userData.grips.find((q) => q.name === name);
  /** 手桶の柄（片手で提げる。side = 柄のどちら寄りを握るか。受け渡しは、柄の左右に 1 つずつ）。 */
  const pailHand = (side) => ({ p: V(side * 0.075, 0.398, 0), axis: V(1, 0, 0), fore: V(0, -1, 0) });
  /** 梯子の桁（side: 1 = 南・−1 = 北。d = 足からの長さ）。 */
  const rail = (side, d, slide) => ({ p: V(side * 0.24, d, -0.063 * clamp(Math.floor((d - 0.35) / 3.8), 0, 1)), axis: V(0, 1, 0), slide });
  /** 桶を、世界に置く（誰の手にも無いとき）。 */
  const setDown = (pail, c, x, y, z, yaw, roll = 0) => { if (pail.parent !== g) g.add(pail); c.put(pail, x, y, z, yaw, true); pail.rotation.x = 0; pail.rotation.z = roll; };
  /** 水を掛ける振り: u（0〜1）→ 後ろへ引く（負）→ 前・上へ振り上げる（正）→ 戻す。 */
  const swingOf = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.45 ? -sm(u / 0.45) : -1 + 2 * sm((u - 0.45) / 0.25) - sm(clamp01((u - 0.72) / 0.28)));

  /** 梯子を担ぐ（近いほうの桁を、肩の上で）・押し上げる（自分の側の桁を、両手で。立ちきる前に、手が離れる）手。 */
  function ladderHands(f, d) {
    const side = d.side > 0 ? -1 : 1; // 北に立つ人は北の桁・南に立つ人は南の桁
    if (d.mode === 'carry') return f.grab(ladder, d.side > 0 ? { L: rail(side, d.d - 0.3, [-0.3, 0.3]) } : { R: rail(side, d.d - 0.3, [-0.3, 0.3]) }, 1);
    const w = 1 - (d.off || 0);
    return f.grab(ladder, { R: rail(side, d.d + (d.side > 0 ? 0.16 : -0.16), [-0.6, 0.6]), L: rail(side, d.d + (d.side > 0 ? -0.16 : 0.16), [-0.6, 0.6]) }, w);
  }
  /** 梯子を登る人を置き、右手（北の桁）と脚を動かす。返り値: 手と、歩みの数字。 */
  function climbPose(f, d, c) {
    const p = climber(d.h);
    c.put(f.group, p.x, p.y, p.z, p.yaw, true);
    const cyc = (d.h / 0.36) % 1; // 段ごとに、握り替える
    const up = d.moving ? 1.32 + 0.34 * (cyc < 0.5 ? cyc * 2 : 1) - 0.34 : 1.24;
    return { hands: f.grab(ladder, { R: rail(-1, d.h + up) }, 1), s: { travel: d.h * 1.7, stride: d.moving ? 0.7 : 0, run: false } };
  }

  return {
    group: g,
    look: (name) => (name === 'top' ? world(ctx, TOP, new THREE.Vector3()) : name === 'house' ? house.getWorldPosition(new THREE.Vector3()) : name === 'climb' ? kob[1].group.getWorldPosition(new THREE.Vector3())
      : name === 'tub' ? tub.getWorldPosition(new THREE.Vector3()) : kob[0].R.getWorldPosition(new THREE.Vector3())),
    update(st, c) {
      ctx = c;
      const t = st.t, ms0 = c.ms - c.t * 1000; // 景の始まりの時刻（ms）
      // ---- 大杉
      c.put(tree, 0, 0, 0, 0, true);
      tree.scale.setScalar(TREE);
      tree.rotation.z = st.wind * 0.035 * Math.sin(c.t * 2.9) + st.wind * 0.012;
      tree.rotation.x = st.wind * 0.02 * Math.sin(c.t * 2.2 + 1);
      cones.forEach((k, i) => { k.rotation.z = st.wind * (0.03 + 0.012 * i) * Math.sin(c.t * 3.7 + i * 1.3); k.rotation.y = st.wind * 0.05 * Math.sin(c.t * 2.3 + i); });
      const fl = st.crown * (0.92 + 0.08 * Math.sin(c.t * 9.1));
      crownFire.set(fl, c.ms);
      inner.set(0.8 * fl, c.ms + 400);
      tongue.visible = st.crown > 0.03;
      tongue.scale.set(fl * (1 + 0.1 * Math.sin(c.ms / 70)), fl * (1 + 0.18 * Math.sin(c.ms / 53)), fl * (1 + 0.1 * Math.cos(c.ms / 61)));
      crownGlow.material.opacity = 0.6 * st.crown;
      // 火を吐く: 風下（東）へ、横に噴く
      const spit = Math.min(1, st.spit) * Math.min(1, st.crown * 1.5);
      jet.group.rotation.z = -(1.15 + 0.12 * Math.sin(c.t * 6));
      jet.group.rotation.y = 0.22 * Math.sin(c.t * 1.7);
      jet.set(spit, c.ms + 900);
      world(c, [1.0, 0, TOP[2] + 1.5], halo.position);
      halo.material.opacity = 0.7 * st.crown + 0.3 * spit;
      halo.scale.setScalar(30 + 12 * spit + 2 * Math.sin(c.t * 7));
      barks.forEach((m, i) => { m.color.copy(base[i]).lerp(BLACK, i > 3 ? st.charred * 0.9 : i === 0 ? 0 : st.charred * (0.25 + 0.12 * i)); });
      // ---- 神主の居宅・天水桶
      c.put(house, HOUSE[0], HOUSE[1], 0, HOUSE_YAW, true);
      c.put(tub, TUB[0], TUB[1], 0, 0, true);
      houseFire.set(st.hfire * (0.9 + 0.1 * Math.sin(c.t * 8.3)), c.ms);
      wallMat.color.set(0xc4b48e).lerp(BLACK, st.burnt * 0.9);
      roofMat.color.set(0x4a4036).lerp(BLACK, st.burnt);
      roof.position.y = 3.5 - 1.25 * st.fallen;
      roof.rotation.z = 0.16 * st.fallen;
      roof.rotation.x = -0.1 * st.fallen;
      world(c, [HOUSE[0], HOUSE[1], 3.2], houseGlow.position);
      houseGlow.material.opacity = 0.55 * st.hfire;
      // 灯り（1 つ）: 梢の火と、家の火の、強いほうへ寄る
      const wc = 190 * st.crown + 60 * spit, wh = 130 * st.hfire, sum = wc + wh;
      if (sum > 0.5) {
        const k = wh / sum;
        c.lamp(lerp(0.8, HOUSE[0] - 1, k), lerp(-1.2, HOUSE[1] - 2.2, k), lerp(TOP[2] - 2.5, 4.2, k), Math.max(wc, wh) * (0.9 + 0.1 * Math.sin(c.t * 11)), { color: 0xff8a3a, reach: 46, follow: true });
      }
      // ---- 粒: 火の粉（梢 → 風下 → 家の屋根）
      world(c, TOP, v0); world(c, ROOF, v1);
      for (let i = 0; i < 110; i++) {
        const r = (q) => hash(i * 5.3 + q), toHouse = i < 60; // 家へ飛ぶ粒・あたりに散る粒
        const t0 = toHouse ? SPARK + 3.2 * r(1) : FIRE + 0.2 + (OUT - FIRE) * r(1), life = toHouse ? 1.5 + 0.8 * r(2) : 1.6 + 1.4 * r(2);
        const u = toHouse ? (t - t0) / life : (((t - t0) / life) % 1 + 1) % 1; // 散る粒は、火のあいだ、くり返す
        if (!(u >= 0 && u <= 1 && (toHouse || (st.crown > 0.1 && t > FIRE)) && !st.dawn)) { sparks.pos.set([0, -999, 0], i * 3); continue; }
        if (toHouse) {
          v2.lerpVectors(v0, v1, u);
          v2.y += 5.5 * u * (1 - u) + 0.5 * Math.sin(u * 9 + i);
          v2.x += (r(3) - 0.5) * 3.4 * u; v2.z += (r(4) - 0.5) * 3.4 * u;
        } else v2.set(v0.x + (2 + 9 * r(3)) * u + Math.sin(u * 6 + i) * 0.6, v0.y + (r(4) * 7 - 1) * u - 5 * u * u * r(5) + 1.5, v0.z + (r(6) - 0.4) * 6 * u);
        sparks.pos.set([v2.x, v2.y, v2.z], i * 3);
      }
      sparks.done();
      // 木くず（鋸の両端から）・風に飛ぶ葉・水けむり・家のけむり
      for (let i = 0; i < 26; i++) {
        const sgn = i % 2 ? 1 : -1, u = (((t - SAW0) / 0.62 + hash(i)) % 1 + 1) % 1, on = st.saw.sawing > 0.5 && t > SAW0 + 0.3;
        world(c, [sgn * (0.52 + 0.25 * u * hash(i + 9)) + st.saw.x * 0.2, SAW_Y - 0.06 - 0.3 * u * hash(i + 4), on ? Math.max(0.02, SAW_Z - 0.85 * u * u) : -99], v2);
        dust.pos.set([v2.x, v2.y, v2.z], i * 3);
      }
      dust.done();
      for (let i = 0; i < 70; i++) {
        const life = 2.2 + 1.5 * hash(i + 2), u = (((t - WIND) / life + hash(i)) % 1 + 1) % 1;
        const from = i % 3 ? [-3 + 6 * hash(i + 5), -2 + 4 * hash(i + 6), 8 + 8 * hash(i + 7)] : [-16, -6 + 12 * hash(i + 6), 1 + 6 * hash(i + 7)];
        world(c, [from[0] + 26 * u, from[1] - 5 * u + Math.sin(u * 9 + i), st.wind > 0.03 ? Math.max(0.1, from[2] - 6 * u * u + 1.2 * Math.sin(u * 12 + i)) : -99], v2);
        leaves.pos.set([v2.x, v2.y, v2.z], i * 3);
      }
      leaves.mat.opacity = Math.min(1, st.wind * 1.4);
      leaves.done();
      for (let i = 0; i < 46; i++) {
        const u = (c.t * 0.42 + hash(i)) % 1;
        world(c, [(hash(i + 3) - 0.5) * 4 + 2.5 * u, (hash(i + 4) - 0.5) * 3, st.steam > 0.02 || st.dawn ? TOP[2] - 1 + 7 * u : -99], v2);
        steam.pos.set([v2.x, v2.y, v2.z], i * 3);
      }
      steam.mat.opacity = st.dawn ? 0.1 : 0.34 * Math.min(1, st.steam);
      steam.done();
      for (let i = 0; i < 30; i++) {
        const u = (c.t * 0.3 + hash(i + 20)) % 1;
        world(c, [HOUSE[0] + (hash(i + 3) - 0.5) * 5 + 3 * u, HOUSE[1] + (hash(i + 4) - 0.5) * 3, st.burnt > 0.3 ? 2 + 7 * u : -99], v2);
        hsmoke.pos.set([v2.x, v2.y, v2.z], i * 3);
      }
      hsmoke.mat.opacity = 0.3 * st.burnt * (st.dawn ? 0.5 : 1);
      hsmoke.done();

      // ---- 梯子
      const L = st.ladder, K = st.kob, B1 = st.bucket1, B2 = st.bucket2;
      ladder.visible = L.on;
      if (L.on) {
        world(c, [L.x, L.y, L.z], ladder.position);
        // 梯子の座標: y = 足 → 先。寝ているとき、先は東（来たほう）。立てると、西（幹）へもたれる
        v0.set(0, 0, 1); // 横木の向き（南）
        v1.set(cos(L.th), sin(L.th), 0); // 足 → 先
        v2.crossVectors(v0, v1);
        ladder.quaternion.setFromRotationMatrix(m4.makeBasis(v0, v1, v2)).premultiply(stageQ(c));
      }
      // ---- 大鋸
      saw.visible = st.saw.on;
      if (st.saw.on && K[0].mode === 'saw') {
        // 提げて来る: 2 人の左（南）の脇に、歩く向きにそって → 当てる: 幹の南の面に、歯を斜めに切り込む（刃の面が見える）
        const a = K[0].s, b = K[1].s, yawD = face(a.x - b.x, a.y - b.y), k = K[0].set;
        const cx = (a.x + b.x) / 2 - 0.25 * cos(yawD), cy = (a.y + b.y) / 2 + 0.25 * sin(yawD);
        c.put(saw, lerp(cx, st.saw.x, k), lerp(cy, SAW_Y, k), lerp(0.92, SAW_Z, k), lerpAng(yawD + 90, 0, k), true);
        saw.rotation.x = SAW_TILT * k;
      } else if (st.saw.on) { c.put(saw, 0.1, SAW_Y, SAW_Z, 0, true); saw.rotation.x = SAW_TILT; } // 幹に食い込んだまま、残る

      // ---- 木挽
      K.forEach((d, i) => {
        const f = kob[i], sgn = i ? 1 : -1;
        if (d.mode === 'climb' || (d.mode === 'flee' && i === 1)) { if (d.s) place(f, d.s, c); return; } // 木挽 2 の手は、下で、桶と一緒に
        place(f, d.s, c);
        if (d.mode === 'saw') {
          const hd = i ? 'a' : 'b';
          const carry = f.grab(saw, { L: { p: gripOf(`${hd}.right`).p, axis: V(0, 1, 0) } }, 1).L, both = f.grab(saw, { R: `${hd}.right`, L: `${hd}.left` }, 1);
          const k = d.set, rec = d.recoil, pull = (sgn * st.saw.x) / STROKE; // 自分のほうへ引いているとき +1
          act(f, d.s, {
            // 火が出ると、鋸から手が離れ、両手を上げて、のけぞる
            hands: { L: { p: carry.p.clone().lerp(both.L.p, k).lerp(v0.set(0.24, 1.28, 0.3), rec), axis: carry.axis.clone().lerp(both.L.axis, k).lerp(v1.set(0, 1, 0), rec).normalize(), w: Math.max(d.carry, k) },
              R: { p: both.R.p.clone().lerp(v0.set(-0.24, 1.28, 0.3), rec), axis: both.R.axis.clone().lerp(v1.set(0, 1, 0), rec).normalize(), w: k } },
            stoop: d.sawing * (0.24 - 0.2 * pull) + 0.1 * k * (1 - d.sawing) - 0.25 * rec, nod: 0.35 * d.sawing - 1.0 * d.lookUp,
            feet: k > 0.5 && !d.s.moving ? [[-0.2 * d.sawing, 0], [0.24 * d.sawing, 0]] : undefined, drop: 0.1 * d.sawing,
          });
        } else if (d.mode === 'fall') {
          // 尻もち: 腰が落ち、手を後ろについて、火を見上げる
          const w = d.sit;
          act(f, d.s, { stance: w > 0.01 ? 'sit' : undefined, seat: 0.1, depth: w, stoop: -0.42 * w, nod: -0.8 * w,
            hands: { R: { p: [-0.3, 0.16, -0.24], hold: 'flat', n: [0, 1, 0], axis: [0, 0, -1], w }, L: { p: [0.3, 0.16, -0.24], hold: 'flat', n: [0, 1, 0], axis: [0, 0, -1], w } } });
        } else if (d.mode === 'flee' && i === 0) {
          // 立ち止まって、燃える木を見上げる（両手を頭へ）→ 梯子へ戻って、南の桁を押さえる
          const hands = d.brace > 0.01 ? f.grab(ladder, { R: rail(1, 1.35, [-0.4, 0.4]), L: rail(1, 1.05, [-0.4, 0.4]) }, d.brace)
            : d.gape ? { R: { p: [-0.13, 1.52, 0.1], hold: 'flat', n: [0, 1, -0.2], axis: [1, 0, 0] }, L: { p: [0.13, 1.52, 0.1], hold: 'flat', n: [0, 1, -0.2], axis: [-1, 0, 0] } } : undefined;
          act(f, d.s, { hands, nod: -0.7 * (d.gape || d.brace) });
        } else if (d.mode === 'rope') {
          // 注連縄の端を、幹に当てながら回す。出会ったら、両手で結ぶ。結んだら、下がって手を合わせる
          const a = st.rope.a[i], e = [(RR + 0.13) * sin(a + (i ? 4 : -4)), (RR + 0.13) * cos(a + (i ? 4 : -4)), ROPE_Z];
          const hands = pray(d.pray);
          if (st.rope.hold > 0.01) {
            world(c, lerpP(e, [i ? 0.08 : -0.08, -RR - 0.1, ROPE_Z], st.rope.tie), v2);
            f.group.updateWorldMatrix(true, false);
            v2.applyMatrix4(m4.copy(f.group.matrixWorld).invert());
            hands[i ? 'L' : 'R'] = { p: v2.clone(), axis: [0, 0.3, i ? -1 : 1], w: st.rope.hold };
            if (st.rope.tie > 0.3) hands[i ? 'R' : 'L'] = { p: v2.clone().add(v0.set(i ? -0.1 : 0.1, 0.03, -0.02)), axis: [0, 0.3, i ? 1 : -1], w: st.rope.hold * rise(st.rope.tie, 0.3, 0.8) };
          }
          act(f, d.s, { hands, bow: 1.2 * d.deep, stoop: 0.4 * d.deep + 0.3 * st.rope.tie * st.rope.hold, nod: 0.4 * d.pray + 0.5 * st.rope.tie * st.rope.hold });
        }
      });

      // ---- 手桶 1: 桶の人 1 が、家へ掛け、汲み直して、梯子を登り、上の木挽へ上げる
      waters.forEach((w) => w.set(c.ms));
      pails.forEach((p) => { p.visible = !st.dawn; });
      {
        const f = bmen[0], pail = pails[0];
        f.group.visible = st.dawn || B1.mode === 'climb' || B1.on;
        const inBody = (x, y, z) => { if (pail.parent !== f.group) f.group.add(pail); pail.position.set(x, y, z); pail.quaternion.identity(); };
        if (B1.mode === 'pray') { place(f, B1.s, c); act(f, B1.s, { hands: pray(B1.pray), bow: 1.2 * B1.deep, stoop: 0.4 * B1.deep, nod: 0.4 * B1.pray }); } else if (B1.mode === 'climb') {
          // 桶を、左の手のひらに載せて登り、頭の上へ差し上げる。上の人が取ったら、手を戻して、桁を握る
          const q = climbPose(f, B1, c);
          if (B1.have) { inBody(0.3, lerp(PALM_Y, LIFT_Y, B1.lift), 0.1); q.hands.L = f.grab(pail, { L: 'left' }, 1).L; pail.userData.water.visible = true; } else q.hands.L = f.grab(ladder, { L: rail(1, B1.h + 1.15) }, 1).L;
          act(f, q.s, { hands: q.hands, stoop: 0.1, nod: -0.8 });
        } else if (f.group.visible) {
          place(f, B1.s, c);
          // 提げる（右手）→ 家へ: 後ろへ引いて、振り上げる → 天水桶に沈めて、汲む → 梯子の下で、左の手のひらに載せ替える
          const sw = swingOf(B1.swing), back = Math.max(0, -sw), fwd = Math.max(0, sw);
          const hp = [-0.26 - 0.08 * back, 0.78 + 0.12 * back + 0.62 * fwd - 0.05 * B1.dip, 0.1 - 0.34 * back + 0.48 * fwd + 0.42 * B1.dip];
          const motion = { stoop: 0.14 * back - 0.08 * fwd + 0.5 * B1.dip - 0.2 * B1.flinch, nod: -0.4 * fwd + 0.5 * B1.dip - 0.7 * B1.lookUp, drop: 0.12 * B1.dip };
          if (B1.shift > 0.01) {
            const k = B1.shift;
            inBody(lerp(hp[0], 0.3, k), lerp(hp[1] - 0.398, PALM_Y, k), lerp(hp[2], 0.1, k));
            const h = f.grab(pail, { R: pailHand(1), L: 'left' }, 1);
            h.R.w = 1 - rise(k, 0.6, 0.95); h.L.w = rise(k, 0.1, 0.5);
            act(f, B1.s, { ...motion, hands: h });
          } else {
            act(f, B1.s, { ...motion, hands: { R: { p: hp, axis: [1, 0, 0.2], w: 1 } } });
            f.carry(pail, 'R', pailHand(1));
            pail.rotateX(-1.9 * fwd - 0.5 * B1.dip);
          }
          pail.userData.water.visible = B1.full;
          pail.getWorldPosition(v0);
          world(c, [HOUSE[0] - 0.6, HOUSE[1] - 0.9, 3.0], v1);
          if (t > BUCKET + 0.4 && t < BUCKET + 2.2) waters[0].burst(ms0 + (BUCKET + 0.52) * 1000, v0.clone().setY(v0.y + 0.3), v1.clone());
        }
      }
      // ---- 手桶 2: 桶の人 2 が、木挽 2 へ渡す。木挽 2 が、梯子の上から、梢へ掛けて、落とす
      {
        const f = bmen[1], pail = pails[1], d = K[1], kf = kob[1];
        f.group.visible = st.dawn || B2.on;
        if (B2.mode === 'pray') { place(f, B2.s, c); act(f, B2.s, { hands: pray(B2.pray), bow: 1.2 * B2.deep, stoop: 0.4 * B2.deep, nod: 0.4 * B2.pray }); } else if (f.group.visible) {
          place(f, B2.s, c);
          const hp = [-0.2 + 0.1 * B2.offer, 0.78 + 0.26 * B2.offer, 0.12 + 0.36 * B2.offer];
          act(f, B2.s, { hands: B2.have ? { R: { p: hp, axis: [1, 0, 0.2], w: 1 } } : undefined, stoop: 0.1 * B2.offer, nod: -0.75 * B2.lookUp });
          if (B2.have) { f.carry(pail, 'R', pailHand(1)); pail.userData.water.visible = true; }
        }
        if (d.mode === 'flee') {
          // 立ち止まって、燃える木を見上げる → 梯子へ戻り、差し出された桶の柄を、左手で取る
          const take = d.take > 0.01 ? (B2.have ? kf.grab(pail, { L: pailHand(-1) }, d.take).L : { p: [0.28, 0.8, 0.05], axis: [1, 0, 0.1], w: 1 }) : null;
          const hands = take ? { L: take } : d.gape ? { R: palm(-1, 0.2, 1.3, 0.34, 1), L: palm(1, 0.2, 1.3, 0.34, 1) } : undefined;
          act(kf, d.s, { hands, nod: -0.7 * d.gape, stoop: -0.1 * d.gape });
          if (!B2.have) kf.carry(pail, 'L', pailHand(-1));
        } else if (d.mode === 'climb') {
          const q = climbPose(kf, d, c);
          const sw = d.throw1 > 0 && d.throw1 < 1 ? swingOf(d.throw1) : d.throw2 > 0 && d.throw2 < 1 ? swingOf(d.throw2) : 0, back = Math.max(0, -sw), fwd = Math.max(0, sw);
          const carryP = [0.3 - 0.04 * fwd, 0.8 - 0.16 * back + 0.78 * fwd, 0.02 - 0.26 * back + 0.3 * fwd];
          q.hands.L = { p: lerpP(carryP, REACH, d.reach), axis: [1, 0, 0.1], w: 1 }; // 下の人の差し上げた桶の柄へ、手を下ろす
          act(kf, q.s, { hands: q.hands, nod: -0.7 + 1.3 * d.reach, stoop: 0.1 - 0.08 * fwd + 0.08 * d.reach, feet: [[0, 0], [0, 0]], drop: 0.26 * d.reach });
          if (d.drop < 0) { kf.carry(pail, 'L', pailHand(-1)); pail.rotateX(-2.1 * fwd); pail.userData.water.visible = d.throw1 < 0.6; } else {
            // 空の桶は、落とす。根もとの南に転がる
            const fall = Math.min(d.drop, PAIL_LAND), z = Math.max(0.16, CLIMB_TOP + 1.2 - 4.9 * fall * fall), p = climber(CLIMB_TOP);
            setDown(pail, c, lerp(p.x - 0.2, 1.9, fall / PAIL_LAND), lerp(p.y - 0.35, -1.75, fall / PAIL_LAND), z, 40, z > 0.17 ? fall * 5.5 : 1.5);
            pail.userData.water.visible = false;
          }
          if (d.got) { kf.carry(pails[0], 'L', pailHand(1)); pails[0].rotateX(-2.1 * (d.throw2 > 0 ? fwd : 0)); pails[0].userData.water.visible = d.throw2 < 0.6; }
          world(c, [0.75, -0.15, 11.3], v1);
          kf.L.getWorldPosition(v0);
          if (t > THROW1 + 0.5 && t < THROW1 + 2.3) waters[1].burst(ms0 + (THROW1 + 0.6) * 1000, v0.clone(), v1.clone());
          if (t > THROW2 + 0.5 && t < THROW2 + 2.3) waters[2].burst(ms0 + (THROW2 + 0.6) * 1000, v0.clone(), v1.clone());
        }
      }

      // ---- ほかの人
      {
        const m = st.merchant;
        merchant.group.visible = m.on;
        if (m.on) {
          place(merchant, m.s, c);
          const hands = m.point > 0.01 ? { R: { p: [-0.2, 1.12, 0.52], hold: 'flat', axis: [0, 1, 0], n: [-1, 0, 0], w: m.point } } : m.s.moving ? undefined
            : { R: { p: [0.1, 1.06, 0.2], axis: [0.9, 0.3, 0.2], pole: [-0.7, -0.6, 0.2], w: 1 - m.jump }, L: { p: [-0.1, 1.02, 0.215], axis: [-0.9, 0.3, 0.2], pole: [0.7, -0.6, 0.2], w: 1 - m.jump } }; // 指す → 腕を組む
          act(merchant, m.s, { hands, nod: -0.9 * m.lookUp * (m.s.moving ? 0 : 1), stoop: -0.2 * m.jump });
        }
        const n = st.priest;
        place(priest, n.s, c);
        const upw = Math.max(n.awe, n.despair);
        const nh = n.s.moving ? undefined : upw > 0.01 ? { R: palm(-1, 0.22, 1.5 + 0.06 * Math.sin(c.t * 9), 0.3, upw), L: palm(1, 0.22, 1.5 - 0.06 * Math.sin(c.t * 9), 0.3, upw) } : st.dawn ? pray(n.pray)
          : { R: { p: [0.025, 0.9, 0.2], axis: [0.7, 0.5, 0.3], w: 1 - n.kneel, chest: true }, L: { p: [-0.02, 0.93, 0.215], axis: [-0.7, 0.5, 0.3], w: 1 - n.kneel, chest: true } };
        act(priest, n.s, { hands: nh, nod: -0.9 * n.lookUp - 0.5 * n.awe + 0.8 * n.kneel + 0.4 * n.pray, stoop: -0.15 * n.awe + 0.4 * n.deep, bow: 1.4 * n.kneel + 1.2 * n.deep, stance: n.kneel > 0.01 ? 'seiza' : undefined, depth: n.kneel });
        const o = st.crone;
        place(crone, o.s, c);
        act(crone, o.s, { hands: pray(1), stoop: 0.16 + 0.12 * o.bob * (1 - o.lookUp) + 0.35 * o.deep, bow: 0.6 * o.bob * (1 - o.lookUp) + 1.2 * o.deep, nod: 0.3 - 0.9 * o.lookUp, stance: o.kneel > 0.01 ? 'seiza' : undefined, depth: o.kneel });
        const v = st.villager;
        place(villager, v.s, c);
        const vh = v.s.moving ? undefined : v.stop > 0.01 ? { R: palm(-1, 0.22, 1.2 + 0.05 * Math.sin(c.t * 7), 0.4, v.stop), L: palm(1, 0.22, 1.2 - 0.05 * Math.sin(c.t * 7), 0.4, v.stop) }
          : v.point > 0.01 ? { R: { p: [-0.24, 1.5, 0.42], hold: 'flat', axis: [0, 1, 0], n: [-1, 0, 0], w: v.point } } : st.dawn ? pray(v.pray) : undefined;
        act(villager, v.s, { hands: vh, nod: -0.9 * v.lookUp - 0.6 * v.point + 0.4 * (st.dawn ? v.pray : 0), bow: 1.2 * (st.dawn ? v.deep : 0), stoop: 0.4 * (st.dawn ? v.deep : 0) });
        st.men.forEach((h, i) => {
          const f = men[i];
          f.group.visible = h.on;
          if (!h.on) return;
          place(f, h.s, c);
          const hh = h.mode === 'pray' ? pray(h.pray) : h.mode === 'hold' ? f.grab(ladder, { R: rail(-1, 1.35, [-0.4, 0.4]), L: rail(-1, 1.05, [-0.4, 0.4]) }, h.grip)
            : h.mode === 'foot' ? (h.brace > 0.01 ? f.grab(ladder, { R: rail(1, 1.25, [-0.4, 0.4]), L: rail(-1, 1.1, [-0.4, 0.4]) }, h.brace) : undefined) : h.mode === 'watch' ? undefined : ladderHands(f, h);
          act(f, h.s, { hands: hh, nod: h.mode === 'pray' ? 0.4 * h.pray : h.mode === 'carry' ? 0 : h.s.moving && h.mode === 'watch' ? 0 : -0.6, bow: 1.2 * (h.deep || 0), stoop: 0.4 * (h.deep || 0) });
        });
      }
      // ---- 注連縄
      rope.visible = st.dawn;
      if (st.dawn) {
        c.put(rope, 0, 0, ROPE_Z, 0, true);
        // 幹の裏（北）から、西回りの端 a[0]・東回りの端 a[1] まで
        const w = lerp(st.rope.a[0], 180, st.rope.tie), e = lerp(st.rope.a[1], 180, st.rope.tie);
        for (const s of segs) s.mesh.visible = s.mid > w - 3 || s.mid < e + 3;
      }
    },
  };
}

export default {
  act: 'atago',
  info: { dur: DUR, season: 'fuyu', stand: [12, 17], stage: [-919.6, 289.2, 305], ref: { a: [-921.0, 277.4], yaw: 55.0 }, reach: 1.2, clear: [[-919.6, 289.2, 30]] },
  state, cam, hero, build,
  times: { ARR, SAW0, WIND, STOP, FIRE, FALL, UP, SPARK, HFIRE, BUCKET, COLLAPSE, LADDER, PLANT, RAISE, UPRIGHT, CLIMB, CLIMB2, TOPT, THROW1, PASS, THROW2, OUT, DAWN, WRAP, TIE, PRAY, DUR, DIP },
};
