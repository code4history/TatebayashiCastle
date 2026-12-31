// 長澤理玄の種痘（記録。遠山椿吉『長沢理玄』〔1918 年〕3〜5 頁。南條新六郎の手録と、岡谷繁実『館林叢談』を引く。docs/research/yukari.md 3 節）。
// 嘉永 4 年（1851）ごろ、藩医の長澤理玄は、天然痘から子どもを守る種痘を、館林で始めた。説いて回っても、だれも応じない。
// 理玄は、道で子どもを待ち受けて植え、怒った親に追いかけられた。岡谷瑳磨介は、わが子に先に受けさせて手本を見せ、末の子は七、八回も受けた。
// 数年のうちに、人々は進んで子を連れて来るようになった。万延元年（1860）、理玄は、金山の東の端の「出城の如き一郭」に、種痘所を建てた。
// 絶景に背を向けて家を建てたのを責められると、「眺望と種痘と何等の関係もなく」、台所にしておけば、見る人が惜しんで、景色も活きる、と笑った（同書 7〜8 頁）。
//
// 舞台は、秋元図の理玄の屋敷（裏宿二番町）の門の前の通り。原点 = 通りのまん中、y = 門のほう（北北東）・x = 東南東。
// 門は [0, 5]、その左右に生垣（y = 5）。通りは y が −7.6〜3.2。
//
// 筋（秒。目安）:
//   一幕 説く      0〜9 理玄が、腕を見せて説く。親たちは首を振り、子を隠して去る。薬箱の風車に目が留まる
//   二幕 待ち受ける 9〜19 門のかげから風車を出すと、男の子が来る。さっと植えて、風車をやる。ひと呼吸おいて、泣く
//        追われる  18〜25 箒を振り上げた父親に追われ、通りを逃げる
//   三幕 手本      25〜38 岡谷瑳磨介が、わが子を連れて来る。1 人ずつ腕を出し、末の子は、何度も列の後ろへ回る
//   四幕 種痘所    38〜57 歳月がたち、金山の種痘所の庭に、子を連れた親の列が続く。景色に見とれた客が、家の向きを惜しみ、理玄が笑う。
//        （所が変わる: 局所の原点を SITE へ移す）  勝手口から出た下女が、手を止めて、景色に見入る。みんなが振り返る
//   結び 眺め      57〜64 土居の上の、風車を持った子どもたち。田と沼と桃の林の向こうに、富士
import * as THREE from 'three';

import { clamp, clamp01, hash, hold, lerp, pulse, rise, sm, toHeading, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { glowSprite } from '../legend_kit.js';
import { place, rigFigure } from '../legend_rig.js';
import { makeEndai } from '../street_props.js';
import { groundPatch } from './mizu.js';
import { banzai, belly, box, dress, gaze, hand, makeKazaguruma, makeRigen, mouth, pointAt, refuse, shape, still } from './rigen.js';
import { makeFuji, makeMomo, makeNagaya, makeNiwa } from './shutojo.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
// ---------------------------------------------------------------- 時刻
const IDEA = 7.3, CUT1 = 9.4;
const COME = 9.6, PRICK = 15.7, GIVE = 16.5, CRY = 17.8, FATHER = 17.5, FLEE = 19.2;
const CUT2 = 25.4, FIRST = 27.4, EACH = 1.32;
const CUT3 = 38.6, VIEW = CUT3 + 10.8, LAUGH = CUT3 + 14.0, MAID = CUT3 + 15.4, CUT4 = CUT3 + 18.6, DUR = CUT3 + 25.9;

/** 金山の種痘所: 四幕からの局所の原点（舞台の原点からのずれ。玄関は [0, 5]、庭は南）。 */
const SITE = [-195.6, -338.5], YARD = [-17, -15, 22, 12.4], THICK = 0.62; // 庭は、畑の作物が隠れる厚さの盛り土
/** 土居の上（種痘所の局所）: 風車の子が立つ所・まん中と、見る向き（富士のほう）。 */
const DOTE = [37.2, -44.1], FUJI = 203;
const FAR = [6, -60, 6]; // 庭の人が見やる、南の遠く

// ---------------------------------------------------------------- 一幕: 説く
const R0 = [-1.5, 0.5];
const rigen1 = walker({ at: R0, yaw: 95, t: 0 }, [{ until: 5.0 }, { go: [[-0.55, 0.45]], speed: 0.8, r: 0.1 }, { until: 6.2 }, { face: 150, dur: 0.7 }]);
/** 断る親子 3 組: 親の所・子の所（親からのずれ）・去り始める時刻・去る先。 */
const PAIRS = [
  { p: [0.75, 0.35], k: [0.42, 0.42], yaw: 272, no: 2.9, go: 4.1, to: [[3.6, -0.5], [10.5, -1.6]], role: 'okusama', body: 'onna', kid: 'onnanoko' },
  { p: [1.55, 1.75], k: [0.5, -0.3], yaw: 246, no: 3.3, go: 4.8, to: [[4.6, 1.2], [10.8, 0.4]], role: 'aruji', body: 'otoko', kid: 'otokonoko' },
  { p: [1.05, -1.25], k: [0.45, -0.38], yaw: 298, no: 3.7, go: 5.5, to: [[4.2, -2.6], [10.5, -3.6]], role: 'inkyo', body: 'roba', kid: 'otokonoko' },
];
const leaving = PAIRS.map((q) => {
  const kid = [q.p[0] + q.k[0], q.p[1] + q.k[1]];
  return {
    parent: walker({ at: q.p, yaw: q.yaw, t: 0 }, [{ until: q.go }, { go: q.to, speed: q.role === 'inkyo' ? 1.0 : 1.35, r: 0.8 }]),
    kid: walker({ at: kid, yaw: q.yaw, t: 0 }, [{ until: q.go + 0.1 }, { go: q.to.map(([x, y]) => [x + 0.15, y + 0.55]), speed: q.role === 'inkyo' ? 1.0 : 1.35, r: 0.8 }]),
  };
});

// ---------------------------------------------------------------- 二幕: 待ち受ける・逃げる
const HIDE = [-0.95, 5.85], CATCH = [-0.11, 3.75], BOY = [0.34, 3.45];
const boyA = walker({ at: [8.8, 0.3], t: COME }, [{ go: [[5.2, 0.9], [2.4, 2.1], BOY], speed: 2.0, r: 1.0 }, { face: [CATCH[0], CATCH[1] + 0.4] }]);
const rigen2 = walker({ at: HIDE, yaw: 160, t: CUT1 }, [{ until: 14.1 }, { go: [[-0.75, 4.9], CATCH], speed: 1.7, r: 0.2 }, { face: BOY }, { until: FLEE }, { go: [[-1.6, 2.2], [-5.6, 1.4], [-9.0, 0.1], [-9.4, -1.6], [-6.0, -2.9], [0.5, -2.7], [7.5, -1.9], [13.5, -2.6]], run: true, speed: 4.4, r: 1.1 }]);
const father = walker({ at: [9.6, 0.9], t: FATHER }, [{ go: [[5.0, 1.0], [2.4, 1.9], [0.2, 2.3], [-4.6, 1.5], [-8.4, 0.5], [-9.0, -1.3], [-5.8, -2.6], [0.5, -2.45], [7.5, -1.7], [13.5, -2.4]], run: true, speed: 4.5, r: 1.1 }]);
const hiro2 = walker({ at: [0.55, 6.6], yaw: 200, t: CUT1 }, [{ until: FLEE + 0.35 }, { go: [[0.1, 4.6], [-1.6, 2.6], [-5.4, 1.9], [-8.2, 0.9], [-8.6, -1.0], [-5.6, -2.3], [0.5, -2.2], [7.5, -1.4], [13.5, -2.1]], run: true, speed: 4.35, r: 1.0 }]);

// ---------------------------------------------------------------- 三幕・四幕: 縁台で植える
const BENCH = [-1.55, 3.15], SEAT = [-1.0, 3.12], ARM = [-0.44, 3.03]; // 縁台・理玄の座る所・受ける子の立つ所
/** 列の線: 縁台の前から、東へ。s m め。 */
const LINE = [ARM, [0.75, 2.75], [2.4, 2.35], [6.5, 1.55], [12, 0.35], [20, -1.4], [30, -3.6]];
function lineAt(s) {
  let q = Math.max(0, s);
  for (let i = 1; i < LINE.length; i++) {
    const [a, b] = [LINE[i - 1], LINE[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (q <= d || i === LINE.length - 1) return [a[0] + ((b[0] - a[0]) * q) / d, a[1] + ((b[1] - a[1]) * q) / d];
    q -= d;
  }
  return LINE[0];
}
const SAMA = walker({ at: [7.4, 1.0], t: CUT2 - 0.6 }, [{ go: [[3.0, 2.6], [0.55, 4.05]], speed: 1.45, r: 0.8 }, { face: 232 }]);
// 岡谷家の子 5 人（背の順）。末の子（4）は、受けたあと、列の後ろへ走って戻り、あわせて 3 度受ける
const KIDS = [['wakato', 'otokonoko', 0.86], ['wakato', 'otokonoko', 0.78], ['musume', 'musume', 0.8], ['kodomo', 'onnanoko', 0.66], ['wakato', 'otokonoko', 0.56]];
const TURNS = [0, 1, 2, 3, 4, 4, 4]; // 受ける順（子の番号）
const AGAIN = 2.4; // 末の子が、列の外を走って戻るまで
const turnAt = (i) => FIRST + EACH * Math.min(i, 4) + AGAIN * Math.max(0, i - 4);
/** 岡谷家の子 i の、時刻 t の所・向き・歩き・腕の出し具合。 */
function okanoya(t, i) {
  const mine = TURNS.map((k, n) => (k === i ? n : -1)).filter((n) => n >= 0);
  const next = mine.find((n) => t < turnAt(n) + 0.55), last = mine.filter((n) => t >= turnAt(n) + 0.55).pop();
  const slot = (n, q) => { const done = clamp((q - turnAt(0) + 0.35) / EACH + 1, 0, 9), k = Math.floor(done), u = done - k; return 0.78 * Math.max(0, n - Math.max(0, k - 1 + sm(u / 0.45))); };
  if (last === undefined) { // まだ 1 度も受けていない: 父について来て、列に並ぶ
    const s = slot(next, t), p = lineAt(s), come = clamp01((t - CUT2 + 0.6) / 2.2), b = [6.6 + 0.85 * i, 1.0 - 0.18 * i], e = sm(come);
    const x = lerp(b[0], p[0], e), y = lerp(b[1], p[1], e), moving = come < 1 || (t > turnAt(0) + 0.5 && s > 0 && (t - turnAt(0)) % EACH < 0.6);
    return { s: { ...still(x, y, 278), travel: 6 * e + 0.8 * Math.max(0, t - turnAt(0)) / EACH, stride: moving ? 0.8 : 0 }, arm: hold(t, turnAt(next) - 0.5, turnAt(next) - 0.15, turnAt(next) + 0.4, turnAt(next) + 0.55), proud: 0 };
  }
  const v = t - turnAt(last) - 0.55; // 受け終わってから
  if (next === undefined) { // 終わった子は、手前へ抜けて、腕を見せ合う
    const to = [-1.15 + 0.62 * i, 0.55 - 0.32 * (i % 2)], k = clamp01(v / 1.15), e = sm(k), side = [ARM[0] - 0.05, 1.7];
    const go = (q) => [0, 1].map((c) => lerp(lerp(ARM[c], side[c], q), lerp(side[c], to[c], q), q)), [x, y] = go(e), [xa, ya] = go(Math.max(0, e - 0.03)), [xb, yb] = go(Math.min(1, e + 0.03));
    const dir = ((Math.atan2(xb - xa, yb - ya) * 180) / Math.PI + 360) % 360;
    return { s: { ...still(x, y, lerp(lerp(278, dir, clamp01(v / 0.3)), 170, clamp01((v - 1.15) / 0.5))), travel: 2.6 * e, stride: k < 1 ? 1 : 0 }, arm: 0, proud: hold(v, 1.0, 1.4, 6, 9) };
  }
  // 末の子: 列の外を走って、後ろへ
  const T = turnAt(next) - 0.55 - turnAt(last) - 0.55, k = clamp01(v / Math.max(0.5, T - 0.15)), loop = [[ARM[0], ARM[1]], [0.05, 2.1], [0.75, 1.85], [1.1, 2.45], [0.55, 2.9], [ARM[0], ARM[1]]];
  const P = (j) => loop[clamp(j, 0, loop.length - 1)], along = (q0) => { const q = clamp01(q0) * (loop.length - 1), n = Math.min(loop.length - 2, Math.floor(q)), u = q - n; return [0, 1].map((c) => { const [a, b, d, e] = [P(n - 1)[c], P(n)[c], P(n + 1)[c], P(n + 2)[c]]; return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); }); };
  const e0 = sm(k), [x, y] = along(e0), [xa, ya] = along(e0 - 0.02), [xb, yb] = along(e0 + 0.02), dir = (Math.atan2(xb - xa, yb - ya) * 180) / Math.PI;
  const turnTo = (a, b, w) => a + ((((b - a) % 360) + 540) % 360 - 180) * w, yaw = turnTo(turnTo(278, dir, clamp01(k / 0.16)), 278, clamp01((k - 0.92) / 0.08));
  return { s: { ...still(x, y, yaw), travel: 3.9 * e0, stride: k < 1 ? 1 : 0, run: k < 1 }, arm: rise(t, turnAt(next) - 0.45, turnAt(next) - 0.12), proud: 0 };
}
/** 遠くから見ている親子（一幕の人）。だんだん、身を乗り出す。 */
const WATCH = [[4.7, -1.0], [5.6, 0.1], [5.1, -2.2]];

/** 四幕の列: 組 i が、時刻 t に、列のどこにいるか（m）。2.1 秒に 1 組ずつ進む。負は、受け終わった。 */
const STEP = 2.15, GAP = 1.18, QUEUE = 13;
const STOP = CUT3 + 1.0 + STEP * 5.4; // ここで、列が止まる
const queueAt = (t, i) => { const n = (Math.min(t, STOP) - CUT3 - 1.0) / STEP, k = Math.floor(n), u = clamp01((n - k - 0.62) / 0.38); return (i - Math.max(0, k + sm(u))) * GAP; };

/** 客（羽織の侍）: 庭へ入って来て、南の景色に見とれる → 家を振り返る → 理玄を見る → また、景色を見る。 */
const guest = walker({ at: [-10.5, -7.5], t: CUT3 + 2.2 }, [{ go: [[-7.0, -5.2], [-3.3, -1.6]], speed: 1.15, r: 1.4 }, { face: 184, dur: 0.9 }, { until: VIEW }, { face: 12, dur: 0.8 }, { until: LAUGH + 0.4 }, { face: 28, dur: 0.4 }, { until: MAID + 1.5 }, { face: 186, dur: 0.9 }]);
/** 勝手口から出る下女。 */
const maid = walker({ at: [-5.9, 5.9], yaw: 184, t: MAID - 0.4 }, [{ go: [[-5.9, 3.55]], speed: 1.1 }]);
/** 土居の上の子 4 人の、土居の線に沿った所（m）。 */
const ALONG = [-1.75, -0.5, 0.95, 2.2];

function state(t) {
  const act1 = t < CUT1, act2 = t >= CUT1 && t < CUT2, act3 = t >= CUT2 && t < CUT3, act4 = t >= CUT3;
  // ---- 理玄
  const R = { s: rigen1(t), talk: 0, show: 0, reach: 0, slump: 0, box: 0 };
  if (act1) Object.assign(R, { talk: hold(t, 0.5, 1.0, 2.6, 3.2), show: hold(t, 1.7, 2.3, 3.6, 4.2), reach: hold(t, 4.6, 5.0, 5.9, 6.4), slump: hold(t, 6.0, 6.5, IDEA, IDEA + 0.4), box: hold(t, IDEA + 0.2, IDEA + 0.7, CUT1 + 1, CUT1 + 2) });
  if (act2) {
    const s = rigen2(t);
    Object.assign(R, { s, hide: 1 - rise(t, 14.1, 14.6), lure: hold(t, CUT1 - 1, CUT1, 14.3, 14.8), kneel: hold(t, 14.7, 15.2, FLEE - 0.35, FLEE + 0.05), take: hold(t, 15.15, 15.5, GIVE - 0.1, GIVE + 0.2), prick: hold(t, 15.5, 15.7, 15.9, 16.15), give: hold(t, GIVE - 0.05, GIVE + 0.25, GIVE + 0.6, GIVE + 0.95), pat: hold(t, GIVE + 0.7, GIVE + 1.0, CRY + 0.1, CRY + 0.4), startle: hold(t, CRY + 0.15, CRY + 0.4, FLEE, FLEE + 0.4), flee: rise(t, FLEE, FLEE + 0.3), back: 0.5 - 0.5 * Math.cos(TAU * clamp01((t - FLEE - 1.0) / 2.2)) });
  }
  if (act3 || act4) {
    // 受ける子ごとの時計: w = 植える時からの秒。三幕は turnAt、四幕は STEP おき
    const turn = act3 ? TURNS.reduce((b, _, i) => (Math.abs(t - turnAt(i)) < Math.abs(t - turnAt(b)) ? i : b), 0) : 0;
    const w = act3 ? t - turnAt(turn) : ((((t - CUT3 - 1.0) / STEP + 0.5) % 1 + 1) % 1 - 0.5) * STEP, busy = act3 ? t > turnAt(0) - 0.6 && t < turnAt(TURNS.length - 1) + 0.7 : t < STOP;
    const up = act4 ? rise(t, LAUGH - 0.6, LAUGH + 0.15) : 0, faceTo = act4 ? lerp(lerp(92, 207, rise(t, LAUGH - 0.7, LAUGH)), 286, rise(t, MAID - 0.35, MAID + 0.3)) : 92;
    Object.assign(R, { s: still(SEAT[0] - 0.1 * up, SEAT[1] - 0.55 * up, faceTo), sit: 1 - up, up, turn, laugh: act4 ? hold(t, LAUGH, LAUGH + 0.4, MAID - 0.2, MAID + 0.2) : 0, wave: act4 ? hold(t, LAUGH + 0.35, LAUGH + 0.6, LAUGH + 1.15, LAUGH + 1.45) : 0, thumb: act4 ? hold(t, MAID - 0.1, MAID + 0.35, MAID + 1.7, MAID + 2.1) : 0, take: busy ? 0.25 + 0.75 * hold(w, -0.55, -0.35, 0.45, 0.65) : 0, prick: busy ? hold(w, -0.18, -0.02, 0.3, 0.44) : 0, bowTo: act3 ? hold(t, CUT2 + 1.2, CUT2 + 1.6, FIRST - 0.9, FIRST - 0.5) : 0, joy: act3 ? hold(t, turnAt(6) + 0.8, turnAt(6) + 1.3, CUT3, CUT3 + 1) : 0 });
  }
  // ---- 弘
  const H = act1 ? { s: still(-2.75, 1.15, 96), carry: 1, shrug: hold(t, 6.4, 6.8, 7.3, 7.8), look: hold(t, IDEA, IDEA + 0.4, 20, 21) } : act2 ? { s: hiro2(t), carry: 1, peep: 1 - rise(t, FLEE, FLEE + 0.4) } : { s: still(-2.05, 4.1, 128), carry: 0, help: 1 };
  // ---- 一幕の親子（三幕では、離れて見ている。四幕では、列の先頭）
  const pairs = PAIRS.map((q, i) => {
    if (act1) { const a = leaving[i].parent(t), b = leaving[i].kid(t); return { on: true, parent: { s: a, no: hold(t, q.no, q.no + 0.3, q.go + 0.2, q.go + 0.7), shield: hold(t, q.no + 0.3, q.no + 0.8, 20, 21) }, kid: { s: b, peep: 1 } }; }
    if (act3) {
      const w = WATCH[i], near = 1.5 * rise(t, turnAt(2 + i), turnAt(4 + i)), p = [w[0] - near, w[1] + 0.35 * near];
      return { on: true, parent: { s: { ...still(p[0], p[1], 296), travel: near, stride: 0.5 * Math.min(1, 6 * near * (1.5 - near)) }, doubt: 1 - rise(t, turnAt(3 + i), turnAt(5 + i)), wow: rise(t, turnAt(4 + i), turnAt(5 + i) + 0.4) }, kid: { s: { ...still(p[0] + 0.12, p[1] - 0.52, 296), travel: near, stride: 0.5 * Math.min(1, 6 * near * (1.5 - near)) }, peep: 0.4 } };
    }
    return { on: false, parent: { s: still(0, 0, 0) }, kid: { s: still(0, 0, 0) } };
  });
  // ---- 二幕の男の子と父（四幕では、いちばん先に並ぶ）
  const A = { on: act2, s: act2 ? boyA(t) : null, glad: hold(t, 12.2, 12.7, 14.9, 15.2), arm: hold(t, 15.0, 15.35, GIVE - 0.2, GIVE + 0.1), wheel: t >= GIVE + 0.35, stare: hold(t, GIVE + 0.4, GIVE + 0.7, CRY - 0.1, CRY + 0.1), cry: rise(t, CRY, CRY + 0.45) };
  const D = { on: act2 && t > FATHER, s: act2 ? father(t) : null, swing: Math.sin((t - FLEE) * 7.0), rage: rise(t, FATHER + 0.6, FATHER + 1.2) };
  // ---- 岡谷家
  const okan = act3 ? KIDS.map((_, i) => okanoya(t, i)) : null;
  const O = act3 ? { s: SAMA(t), pat: hold(t, FIRST - 0.9, FIRST - 0.4, FIRST + 0.5, FIRST + 1.0), nod: pulse(t, CUT2 + 1.9, 0.4) + pulse(t, turnAt(6) + 0.65, 0.35), proud: hold(t, FIRST + 1.2, FIRST + 1.8, CUT3, CUT3 + 1) } : null;
  // ---- 四幕の列
  const queue = act4 ? Array.from({ length: QUEUE }, (_, i) => {
    const q = queueAt(t, i), front = Math.max(q, 0), p = lineAt(front), a = lineAt(Math.max(0, front - 0.3)), b = lineAt(front + 0.3), yaw = front > 0.25 ? (Math.atan2(a[0] - b[0], a[1] - b[1]) * 180) / Math.PI : 275;
    const v = q < 0 ? Math.min(1, -q / GAP) : 0; // 受け終わって、手前へ抜ける
    const n = (Math.min(t, STOP) - CUT3 - 1.0) / STEP, moving = t < STOP && q > 0 && n - Math.floor(n) > 0.62, south = rise(t, MAID + 0.95 + 0.07 * i, MAID + 1.65 + 0.07 * i);
    const off = q < 0 ? Math.max(0, t - (CUT3 + 1.0 + STEP * (i + 1))) : 0, side = sm(off / 1.8), out = [ARM[0] + 1.12 * Math.max(0, off - 0.5), ARM[1] - 2.8 * side], away = lerp(lerp(275, 178, sm(off / 0.45)), 95, side), free = sm(off / 1.1);
    const kid = q < 0 ? { ...still(out[0], out[1], away), travel: 1.3 * off, stride: clamp01(off / 0.2) } : { ...still(p[0], p[1], yaw), travel: 8 - q, stride: moving ? 0.8 : 0 };
    const back = [0.42 * Math.sin(((yaw + 90) * Math.PI) / 180) - 0.28 * Math.sin((yaw * Math.PI) / 180), 0.42 * Math.cos(((yaw + 90) * Math.PI) / 180) - 0.28 * Math.cos((yaw * Math.PI) / 180)];
    const parent = q < 0 ? { ...still(out[0] + lerp(back[0], -0.62, free), out[1] + lerp(back[1], -0.3, free), away), travel: 1.3 * off, stride: 1 } : { ...still(p[0] + back[0], p[1] + back[1], yaw), travel: 8 - q, stride: moving ? 0.8 : 0 };
    if (q >= 0) { kid.yaw = lerp(kid.yaw, 200, south); parent.yaw = lerp(parent.yaw, 200, south); }
    return { q, v, kid, parent, south, arm: t < STOP && q >= 0 && q < 0.05 ? 1 : 0, bow: q < 0.1 && q > -0.4 ? pulse(q, -0.12, 0.3) : 0, wheel: q < 0 };
  }) : null;
  // 風車を持って駆け回る子（四幕の終わり）
  const ring = act4 ? [0, 1, 2].map((i) => { const a = -1.7 * (t - CUT3) + (TAU * i) / 3, r = 1.75 + 0.2 * Math.sin(t + i); return { ...still(8.6 + r * Math.cos(a), -5.6 + 1.15 * r * Math.sin(a) * 0.8, 0), yaw: (Math.atan2(Math.sin(a), -Math.cos(a) * 0.92) * 180) / Math.PI, travel: 3.0 * (t - CUT3) + i, stride: 1, run: true }; }) : null;
  // 客・下女・土居の上の子（四幕と結び）
  const G = act4 ? { s: guest(t), wow: hold(t, CUT3 + 7.0, CUT3 + 7.6, VIEW - 0.5, VIEW), point: hold(t, VIEW + 0.7, VIEW + 1.1, VIEW + 2.1, VIEW + 2.5), shake: hold(t, VIEW + 1.7, VIEW + 2.1, LAUGH - 0.1, LAUGH + 0.3), nod: hold(t, MAID + 0.3, MAID + 0.7, MAID + 1.4, MAID + 1.8) } : null;
  const M = act4 ? { on: t > MAID - 0.4, s: maid(t), gaze: rise(t, MAID + 1.6, MAID + 2.1) } : null;
  const over = t >= CUT4; // 土居の上
  return {
    t, act1, act2, act3, act4, over, R, H, A, D, O, G, M, okan, pairs, queue, ring,
    fade: hold(t, 0, 1.0, DUR - 1.3, DUR), veil: Math.max(hold(t, CUT2 - 0.5, CUT2 - 0.06, CUT2 + 0.06, CUT2 + 0.6), hold(t, CUT3 - 0.55, CUT3 - 0.06, CUT3 + 0.25, CUT3 + 0.95)),
    glint: act2 ? pulse(t, PRICK + 0.02, 0.22) : act3 ? TURNS.reduce((m, _, i) => Math.max(m, pulse(t, turnAt(i) + 0.2, 0.2)), 0) : act4 && t < STOP ? pulse(((t - CUT3 - 1.0) % STEP + STEP) % STEP, 0.2, 0.2) : 0,
  };
}

// ---------------------------------------------------------------- カメラ
const runner = (t) => { const s = rigen2(clamp(t, FLEE, CUT2)), d = father(clamp(t, FLEE, CUT2)); return [lerp(s.x, d.x, 0.4), lerp(s.y, d.y, 0.3), 1.0]; };
/** 種痘所の庭・土居の上の点（局所。h は、そこの地面からの高さ）→ 舞台の局所の点。地面は、舞台より、庭が 1.13 m＋盛り土・土居の頂が 3.7 m 高い。 */
const site = (x, y, h) => [x + SITE[0], y + SITE[1], 1.13 + THICK + h], dote = (h) => [DOTE[0] + SITE[0], DOTE[1] + SITE[1], 3.7 + h];
const cam = shots([
  // 一幕: 横から。左に理玄と弘、右に親子（向かいの屋敷の門〔x 0.1〜3.8・y −9.9〜−7.5〕の、左の脇から）
  { t: 0, at: [-0.1, 0.4, 1.05], dist: 8.6, az: 191, el: 8, lens: 1.1 },
  { t: 3.0, at: [-0.2, 0.4, 1.08], dist: 6.6, az: 189, el: 6, lens: 1.3 },
  { t: 5.6, at: [0.1, 0.3, 1.02], dist: 7.0, az: 187, el: 6, lens: 1.2 },
  { t: IDEA + 0.6, at: [-1.0, 0.75, 1.02], dist: 5.0, az: 178, el: 5, lens: 1.5 },
  // 二幕: 門のかげから、風車
  { t: CUT1, at: [0.1, 4.2, 1.02], dist: 6.4, az: 146, el: 7, lens: 1.25, cut: true },
  { t: 12.8, at: [0.0, 4.2, 0.96], dist: 5.2, az: 142, el: 6, lens: 1.45 },
  { t: PRICK, at: [-0.05, 3.75, 0.82], dist: 4.2, az: 172, el: 7, lens: 1.6 },
  { t: CRY + 0.3, at: [0.05, 3.6, 0.85], dist: 4.8, az: 176, el: 6, lens: 1.35 },
  { t: FLEE + 0.2, at: [0.2, 2.9, 0.95], dist: 7.0, az: 180, el: 8, lens: 1.05 },
  { t: FLEE + 1.4, at: runner, dist: 8.6, az: 181, el: 8, lens: 1.1, follow: 0.5 },
  { t: FLEE + 3.0, at: runner, dist: 8.4, az: 180, el: 14, lens: 1.1, follow: 0.5 },
  { t: FLEE + 4.0, at: runner, dist: 8.6, az: 180, el: 31, lens: 1.1, follow: 0.5 }, // 引き返して来る所は、向かいの門の屋根ごしに、上から
  { t: CUT2 - 0.1, at: runner, dist: 8.6, az: 178, el: 31, lens: 1.1, follow: 0.5 },
  // 三幕: 縁台の前。腕を出す岡谷家の子
  { t: CUT2, at: [0.7, 2.9, 0.95], dist: 7.4, az: 160, el: 9, lens: 1.12, cut: true },
  { t: FIRST + 0.3, at: [0.1, 3.0, 0.88], dist: 5.4, az: 166, el: 8, lens: 1.4 },
  { t: turnAt(3), at: [0.4, 2.7, 0.85], dist: 6.2, az: 176, el: 9, lens: 1.25 },
  { t: turnAt(5) + 0.4, at: [0.55, 2.4, 0.78], dist: 6.4, az: 186, el: 10, lens: 1.2 }, // 末の子が、何度も並ぶ
  { t: CUT3 - 0.1, at: [1.2, 1.7, 0.9], dist: 8.4, az: 196, el: 11, lens: 1.08 },
  // 四幕: 種痘所。札と縁台 → 長屋と列の全部 → 客ごしに家 → 理玄が立って笑う → 勝手口の下女
  { t: CUT3, at: site(0.3, 3.3, 0.85), dist: 6.4, az: 164, el: 7, lens: 1.2, cut: true },
  { t: CUT3 + 3.0, at: site(1.4, 2.4, 0.8), dist: 9.4, az: 176, el: 9, lens: 1.1 },
  { t: CUT3 + 6.6, at: site(0.4, 1.6, 0.95), dist: 15.0, az: 192, el: 12, lens: 1.05 },
  { t: VIEW - 1.2, at: site(-2.7, 0.7, 0.85), dist: 8.2, az: 160, el: 7, lens: 1.25 },
  { t: LAUGH - 0.9, at: site(-2.5, 1.0, 0.9), dist: 7.2, az: 154, el: 6, lens: 1.4 },
  { t: MAID + 0.3, at: site(-2.9, 1.6, 0.9), dist: 7.2, az: 158, el: 6, lens: 1.4 },
  { t: MAID + 1.6, at: site(-4.2, 2.4, 0.95), dist: 6.4, az: 166, el: 5, lens: 1.5 },
  { t: CUT4 - 0.1, at: site(-2.4, 1.8, 0.95), dist: 10.5, az: 172, el: 7, lens: 1.15 },
  // 結び: 土居の上の子どもたちの、うしろから。退きながら望遠に: 子どもの大きさはそのまま、富士が大きくなる
  { t: CUT4, at: dote(1.45), dist: 5.0, az: FUJI - 174, el: 7, lens: 1.0, cut: true },
  { t: CUT4 + 2.6, at: dote(1.6), dist: 6.0, az: FUJI - 179, el: 4, lens: 1.2 },
  { t: DUR, at: dote(1.8), dist: 12.0, az: FUJI - 180.5, el: 2.2, lens: 2.3 },
]);
function hero(t) {
  if (t < CUT1) { const s = rigen1(t); return { at: [s.x, s.y, 1.25], pin: t < 5 ? [0.4, 0.4, 1.0] : undefined }; }
  if (t < 14) { const s = boyA(t); return t < 11.2 ? { at: [-0.45, 4.8, 1.0] } : { at: [s.x, s.y, 0.75] }; }
  if (t < FLEE) return { at: [0.0, 3.7, 0.8] };
  if (t < CUT2) { const s = rigen2(t); return { at: [s.x, s.y, 1.0] }; }
  if (t < CUT3) return { at: [ARM[0] - 0.2, ARM[1], 0.9] };
  if (t >= CUT4) return { at: dote(1.0), pin: dote(1.0) };
  if (t > MAID + 0.4) { const s = maid(t); return { at: site(s.x, s.y, 0.95) }; }
  if (t > CUT3 + 6.9 && t < LAUGH) { const s = guest(t); return { at: site(s.x, s.y, 1.05) }; }
  return { at: site(SEAT[0] + 0.2, SEAT[1], 0.85) };
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const v0 = V(0, 0, 0), v1 = V(0, 0, 0);
/** 薬箱（提げ手の付いた、引き出しの箱）。原点は底のまん中・前が +z。 */
const makeKusuribako = () => shape((m) => {
  box(m, 0x4a2c1c, 0, 0.15, 0, 0.3, 0.3, 0.2);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { box(m, 0x6d4328, 0.071 * s, 0.065 + i * 0.09, 0.101, 0.13, 0.078, 0.008); m.oval(0xc9a24a, 0.071 * s, 0.065 + i * 0.09, 0.109, 0.009, 0.009, 0.006, 6); }
  m.line(0x3a2a20, [[-0.13, 0.3, 0], [-0.13, 0.4, 0], [0.13, 0.4, 0], [0.13, 0.3, 0]], 0.009, 5);
});
/** 種をのせた小皿と、小刀。 */
const makeSara = () => shape((m) => {
  m.loft(0xe9e6dc, [[0, 0.025, 0.025], [0.008, 0.05, 0.05], [0.018, 0.058, 0.058]], { count: 14 });
  m.loft(0xd9c9a0, [[0.0165, 0.045, 0.045], [0.0175, 0.02, 0.02]], { count: 12 });
}, { side: THREE.DoubleSide });
const makeKogatana = () => shape((m) => { m.rod(0x5a4630, [0, -0.055, 0], [0, 0.03, 0], 0.0055, 0.0045, 6); m.strip(0xe3e8ea, [[[-0.0045, 0.03, 0.001], [0.0045, 0.03, 0.001]], [[-0.002, 0.075, 0.001], [0.003, 0.07, 0.001]]]); m.strip(0xc3ccd0, [[[0.0045, 0.03, -0.001], [-0.0045, 0.03, -0.001]], [[0.003, 0.07, -0.001], [-0.002, 0.075, -0.001]]]); });
/** 竹箒（父親が振り上げる）。原点は握り・+y が先（穂）。 */
const makeHouki = () => shape((m) => {
  m.rod(0xb59a5c, [0, -0.35, 0], [0, 0.75, 0], 0.013, 0.012, 6);
  for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.05 + 0.07 * hash(i); m.rod(i % 3 ? 0x8a7440 : 0x6e5a32, [0.012 * Math.cos(a), 0.66, 0.012 * Math.sin(a)], [r * Math.cos(a), 1.28 + 0.1 * hash(i + 4), r * Math.sin(a)], 0.006, 0.002, 4); }
  for (const y of [0.7, 0.78]) m.rod(0x4a3a22, [0, y, 0], [0, y + 0.02, 0], 0.028, 0.028, 7);
});

const FOLK_DRESS = [[0x5a5f70, 2], [0x6b5a45, 1], [0x4d6059, 9], [0x7a5a6a, 3], [0x39465c, 4], [0x6a6a55, 2], [0x55708a, 9], [0x5e5448, 5], [0x4f5f7a, 1], [0x6d4d4d, 3], [0x4a5a48, 4], [0x70706a, 9], [0x5f5140, 2]];
const FOLK_ROLE = [['aruji', 'otoko'], ['okusama', 'onna'], ['onna', 'onna'], ['okusama', 'musume'], ['chonin', 'otoko'], ['onna', 'onna'], ['inkyo', 'roba'], ['okusama', 'onna'], ['hyakusho', 'onna'], ['gejo', 'onna'], ['chonin', 'otoko'], ['onna', 'onna'], ['inkyo', 'rojin']];

function build() {
  const g = new THREE.Group();
  const fig = (o, label, more = {}) => { const f = rigFigure(o); Object.assign(f.group.userData, { label, close: true, ...more }); g.add(f.group); return f; };
  const rigen = makeRigen({ id: 215 });
  Object.assign(rigen.group.userData, { touch: true, sidestep: true, close: true, indoor: true }); // 門の屋根の下に立つ
  g.add(rigen.group);
  const hiro = fig({ role: 'wakato', id: 224, seed: 3, dress: dress(0x59694f, 2), look: { h: 0.95, hakama: [0x4a4f5c] } }, '弟の弘', { indoor: true });
  const pairs = PAIRS.map((q, i) => ({
    parent: fig({ role: q.role, body: q.body, id: 300 + i * 11, seed: (i * 2 + 1) % 6, dress: dress(...[[0x6d5a72, 9, 0x3a4a7a], [0x4a4436, 1, 0x24262b], [0x5a5650, 0, 0x393940]][i]), look: { cane: false } }, `親${i + 1}`),
    kid: fig({ role: 'kodomo', body: q.kid, id: 305 + i * 11, seed: (i * 2) % 6 }, `子${i + 1}`),
  }));
  const boy = fig({ role: 'kodomo', body: 'otokonoko', id: 341, seed: 1, dress: dress(0xc46a3a, 4, 0x2a2f3a), look: { h: 0.7 } }, '男の子');
  const dad = fig({ role: 'aruji', body: 'otoko', id: 347, seed: 4, dress: dress(0x2f3f3a, 1, 0x1d1f24), look: { tasuki: true } }, '父親');
  const sama = fig({ role: 'wakato', id: 352, seed: 0, dress: dress(0x2b3040, 0), look: { hakama: [0x3d4648] } }, '岡谷瑳磨介', { indoor: true });
  const kids = KIDS.map(([role, body, h], i) => fig({ role, body, id: 360 + i * 5, seed: (i * 5 + 1) % 6, look: { h } }, `岡谷家の子${i + 1}`));
  const folk = Array.from({ length: QUEUE }, (_, i) => ({
    parent: i ? fig({ role: FOLK_ROLE[i][0], body: FOLK_ROLE[i][1], id: 380 + i * 9, seed: (i * 3 + 2) % 6, detail: i < 5, dress: dress(...FOLK_DRESS[i]), look: { cane: false, kasa: false, pole: false } }, `列の親${i + 1}`) : null,
    kid: i ? fig({ role: 'kodomo', body: i % 3 ? 'otokonoko' : 'onnanoko', id: 384 + i * 9, seed: (i * 2 + 1) % 6, detail: i < 5, look: { h: 0.58 + 0.14 * hash(i) } }, `列の子${i + 1}`) : null,
  }));
  folk[0] = { parent: dad, kid: boy }; // いちばん先に並ぶのは、二幕の親子
  const ring = [0, 1, 2].map((i) => fig({ role: 'kodomo', body: i === 1 ? 'onnanoko' : 'otokonoko', id: 521 + i * 7, seed: (i * 2 + 1) % 6 }, `風車の子${i + 1}`));

  ring.push(fig({ role: 'kodomo', body: 'onnanoko', id: 549, seed: 2, look: { h: 0.6 } }, '風車の子4')); // 土居の上にだけ出る子
  // ---- 金山の種痘所
  const kyaku = fig({ role: 'aruji', body: 'otoko', id: 560, seed: 5, dress: dress(0x5b6470, 0), look: { hakama: [0x4c4a44], haori: [0x2d3a35] } }, '景色に見とれる客');
  const gejo = fig({ role: 'gejo', body: 'musume', id: 566, seed: 1, dress: dress(0x6f7f94, 9, 0x8a3b32), look: { tasuki: true, maekake: true } }, '勝手口の下女');
  const zaru = shape((m) => {
    m.loft(0xb99a5e, [[0, 0.13, 0.13], [0.05, 0.19, 0.19], [0.1, 0.215, 0.215]], { count: 16 });
    m.loft(0xf0eee6, [[0.055, 0.18, 0.18], [0.085, 0.12, 0.12], [0.1, 0.02, 0.02]], { count: 12 }); // 研いだ米
  }, { side: THREE.DoubleSide });
  zaru.userData.ghost = true;
  const jo = new THREE.Group(), ie = makeNagaya(), ie2 = makeNagaya({ from: -3.4, to: 3.4, depth: 5, door: null, kitchen: null }), niwa = makeNiwa(YARD, THICK), fuji = makeFuji(), momo = makeMomo({ x: DOTE[0], y: DOTE[1], yaw: FUJI });
  Object.assign(ie.userData, { label: '種痘所の長屋', touch: true });
  ie2.userData.label = '種痘所の別棟';
  jo.add(ie, ie2, niwa.mesh, fuji, momo.group);
  g.add(jo, zaru);
  let bed = null;
  /** 種痘所の局所の座標で置く ctx。地面は、庭に敷いた土の上・土居の上。 */
  const there = (c) => {
    const at = (x, y) => c.at(x + SITE[0], y + SITE[1]), [ox, oy] = at(0, 0), base = c.world.groundZ(ox, oy, c.baseZ + 4) ?? c.baseZ;
    const groundAt = (wx, wy) => c.world.groundZ(wx, wy, base + 3.6) ?? base;
    return {
      ...c, at, groundAt, baseZ: base + THICK,
      put(o, x, y, z = 0, yaw = 0, follow = false) {
        const [wx, wy] = at(x, y);
        const top = follow ? niwa.top(x, y) : null;
        o.position.set(wx, (!follow ? base + THICK : top === null ? groundAt(wx, wy) : base + THICK + top) + z, -wy);
        o.rotation.y = Math.PI - toHeading(c.stage, yaw) * RAD;
        o.userData.floor = top === null ? 0 : niwa.lift(x, y); // 点検用: 盛り土の上に立つ
      },
    };
  };

  const endai = makeEndai({ seed: 1 }).group, hako = makeKusuribako(), sara = makeSara(), kogatana = makeKogatana(), houki = makeHouki();
  Object.assign(endai.userData, { label: '縁台', touch: true });
  hako.userData.label = '薬箱';
  Object.assign(houki.userData, { label: '箒', touch: true });
  const glint = glowSprite(0xfff4d0, 0.22, 0);
  glint.userData.ghost = true;
  // 風車は赤。疱瘡の子に持たせた、疱瘡よけの赤い玩具（『疱瘡心得草』〔1798 年〕の挿絵、疱瘡絵「達磨と風車」）
  const RED = [[0xc23a2f, 0xe9e4d8], [0xb5322a, 0xe8b9a6], [0xcf4a38, 0xf0ddd0]];
  const wheels = [0, 1, 2, 0, 1, 2].map((i) => makeKazaguruma(...RED[i]));
  wheels.forEach((w, i) => { w.group.userData.label = `風車${i + 1}`; w.group.userData.ghost = true; w.group.scale.setScalar(1.25); });
  const ringWheels = [1, 0, 2, 0].map((i) => makeKazaguruma(...RED[i])); // 駆け回る子の風車
  ringWheels.forEach((w) => { w.group.userData.ghost = true; w.group.scale.setScalar(1.25); });
  g.add(endai, hako, sara, houki, glint, ...wheels.map((w) => w.group));
  rigen.group.add(kogatana);

  const KG = { p: V(0, -0.02, 0), axis: V(0, 1, 0) }; // 小刀・風車の握り
  /** 子の、差し出した左腕（袖をまくって、横へ）。 */
  const armOut = (f, w) => ({ L: { p: [0.36 * f.spec.h, 1.12 * f.spec.h, 0.24 * f.spec.h], axis: [0, 0.4, 0.9], hold: 'fist', w } });
  /** 泣く: 両の拳を、目に当てる。 */
  const weep = (f, w, c) => ({ R: { p: [-0.045 * f.spec.h, (1.44 + 0.012 * c) * f.spec.h, 0.135 * f.spec.h], axis: [0.6, 0.8, 0], hold: 'fist', w, chest: true }, L: { p: [0.045 * f.spec.h, (1.44 - 0.012 * c) * f.spec.h, 0.135 * f.spec.h], axis: [-0.6, 0.8, 0], hold: 'fist', w, chest: true } });
  /** 腕の内側を指して、見せる（ここに植える）。 */
  const showArm = (f, w) => ({ L: hand(f, 1, [0.14, 1.12, 0.36], [-0.75, 0.55, 0.3], [0, 0, 1], w), R: hand(f, -1, [0.085, 1.14, 0.33], [1, 0.1, 0.1], [0.2, -0.5, -0.9], w) });

  return {
    group: g,
    look: (name) => (name === 'boy' ? boy.group : name === 'dad' ? dad.group : name === 'kid' ? kids[4].group : rigen.R).getWorldPosition(new THREE.Vector3()),
    update(st, c0) {
      const { t, R, H, A, D } = st, c = st.act4 ? there(c0) : c0;
      jo.visible = st.act4;
      if (st.act4) {
        bed = groundPatch(c, bed, YARD, 1);
        niwa.lay(bed);
        c.put(niwa.mesh, 0, 0);
        c.put(ie, 0, 5, 0, 180);
        c.put(ie2, 15.6, 6.2, 0, 180);
        c.put(fuji, DOTE[0] + 1400 * Math.sin(FUJI * RAD), DOTE[1] + 1400 * Math.cos(FUJI * RAD), -4, FUJI - 180);
        fuji.scale.setScalar(98);
        momo.lay(c, c.baseZ - 3.6);
      }
      const spinW = t * 9;
      wheels.forEach((w) => { w.group.visible = false; });
      /** 風車を、人の手に持たせる。 */
      const wheelIn = (w, f, key = 'R', turn = 1) => { w.group.visible = true; f.carry(w.group, key, KG); w.group.rotation.set(0.1, 0, 0); w.wheel.rotation.z = spinW * turn; };
      const seated = st.act3 || st.act4;
      endai.visible = sara.visible = seated;
      c.put(endai, BENCH[0], BENCH[1], 0, 180, true);
      c.put(sara, BENCH[0] + 0.12, BENCH[1] - 0.12, 0.415, 0, true);

      // ---- 理玄
      place(rigen, R.s, c);
      kogatana.visible = false;
      let kp = null;
      if (st.act1) {
        const w = R.talk, hands = {};
        if (R.show > 0.01) Object.assign(hands, showArm(rigen, R.show));
        else if (w > 0.01) hands.R = hand(rigen, -1, [-0.2, 1.08 + 0.05 * Math.sin(t * 5), 0.42], [0.2, 0.2, 1], [0, 1, 0], w);
        if (R.reach > 0.01) hands.R = hand(rigen, -1, [-0.18, 1.2, 0.5], [0, 0.35, 1], [0.6, -0.3, 0], R.reach);
        if (R.slump > 0.01) hands.R = hand(rigen, -1, [-0.055, 1.56, 0.02], [0.5, 0.6, -0.6], [0, -1, 0], R.slump); // 頭をかく
        if (R.box > 0.01) hands.R = { p: [-0.16, 1.1, 0.42], axis: [0.1, 1, 0.1], w: R.box };
        rigen.set({ travel: R.s.travel, stride: R.s.stride, hands, stoop: 0.05 * w + 0.12 * R.reach + 0.12 * R.slump, nod: 0.14 * w * Math.sin(t * 4.2) + 0.55 * R.slump + 0.05, look: R.box > 0.3 ? 0.1 : -0.25 * R.reach });
        if (R.box > 0.35) wheelIn(wheels[0], rigen, 'R', 0.4 + 0.6 * R.box);
      } else if (st.act2) {
        const hands = {}, B = A.s;
        if (R.lure > 0.01) hands.R = { p: [-0.34, 1.0 + 0.03 * Math.sin(t * 2.2), 0.5], axis: [-0.15, 1, 0.35], w: R.lure };
        if (R.take > 0.01 || R.prick > 0.01) { // 子の左腕を、左の手で支え、右の手の小刀で、ちょんと植える
          boy.group.updateWorldMatrix(true, false);
          v0.set(0.27 * boy.spec.h, 1.1 * boy.spec.h, 0.12).applyMatrix4(boy.group.matrixWorld);
          rigen.group.updateWorldMatrix(true, false);
          rigen.group.worldToLocal(v0);
          kp = v0.clone();
          hands.L = { p: v0.clone().add(v1.set(0.05, -0.05, 0)), hold: 'flat', axis: [0.2, 0.3, 1], n: [0, -1, 0], w: R.take };
          hands.R = { p: v0.clone().add(v1.set(-0.1 + 0.03 * R.prick, 0.09 - 0.04 * R.prick, -0.06 + 0.02 * R.prick)), axis: [0.75, -0.5, 0.45], hold: 'pinch', w: R.take };
        }
        if (R.give > 0.01) hands.R = { p: [-0.02, 0.92, 0.5], axis: [0, 1, 0.1], w: R.give };
        if (R.pat > 0.01 && B) { boy.group.updateWorldMatrix(true, false); v0.set(0, 1.47 * boy.spec.h, 0.17).applyMatrix4(boy.group.matrixWorld); rigen.group.updateWorldMatrix(true, false); rigen.group.worldToLocal(v0); hands.R = { p: v0.clone().add(v1.set(0, 0.012 * Math.sin(t * 9), 0)), hold: 'flat', axis: [1, 0, 0.2], n: [0, 1, 0], w: R.pat }; }
        if (R.startle > 0.01) Object.assign(hands, { R: hand(rigen, -1, [-0.26, 1.28, 0.26], [0, 1, 0.2], [0, 0, 1], R.startle), L: hand(rigen, 1, [0.26, 1.28, 0.26], [0, 1, 0.2], [0, 0, 1], R.startle) });
        if (R.flee > 0.5) { hands.L = { p: [0.17, 0.95, 0.2], axis: [0, 0.3, 1], w: 0.9 }; } // 刀の柄を押さえて走る
        const eyes = B ? gaze(R.s, [B.x, B.y, 0.95], 1.5 - 0.62 * R.kneel) : { look: 0, nod: 0 }, away = D.s ? gaze(R.s, [D.s.x, D.s.y, 1.4], 1.5, 1.35) : eyes;
        rigen.set({ travel: R.s.travel, stride: R.s.stride, run: R.s.run, stance: R.kneel > 0.01 ? 'crouch' : R.hide > 0.02 ? 'crouch' : undefined, depth: Math.max(R.kneel, 0.45 * R.hide), stoop: 0.24 * R.take + 0.5 * (R.pat || 0) + 0.1 * R.hide - 0.16 * R.startle, nod: R.startle > 0.2 || R.flee > 0.2 ? -0.1 : eyes.nod, look: R.flee > 0.5 ? away.look * R.back : R.startle > 0.2 ? away.look : eyes.look, hands });
        if (R.lure > 0.3 || (R.give > 0.02 && t < GIVE + 0.35)) wheelIn(wheels[0], rigen, 'R');
        if (R.take > 0.3 && t < GIVE - 0.1) { kogatana.visible = true; rigen.carry(kogatana, 'R', KG); }
      } else {
        const hands = {}, f = st.act3 ? kids[TURNS[R.turn]] : null;
        // 受ける子の腕の所（体の局所）
        const kidH = f ? f.spec.h : 0.68;
        rigen.group.updateWorldMatrix(true, false);
        const [wx, wy] = c.at(ARM[0] - 0.12, ARM[1] + 0.05);
        v0.set(wx, c.baseZ + 1.1 * kidH, -wy);
        rigen.group.worldToLocal(v0);
        kp = v0.clone();
        if (R.take > 0.01) {
          hands.L = { p: v0.clone().add(v1.set(0.05, -0.05, 0)), hold: 'flat', axis: [0.2, 0.3, 1], n: [0, -1, 0], w: R.take };
          hands.R = { p: v0.clone().add(v1.set(-0.1 + 0.03 * R.prick, 0.1 - 0.05 * R.prick, -0.07 + 0.03 * R.prick)), axis: [0.75, -0.5, 0.45], hold: 'pinch', w: R.take };
          kogatana.visible = R.take > 0.3;
        }
        if (R.laugh > 0.01) Object.assign(hands, belly(rigen, R.laugh, Math.sin(t * 11)));
        if (R.wave > 0.01) Object.assign(hands, refuse(rigen, R.wave, 1.6 * Math.sin(t * 13))); // 手を振って、関わりのないこと、と
        if (R.thumb > 0.01) Object.assign(hands, pointAt(rigen, R.thumb));
        const g0 = st.act3 && R.bowTo > 0.3 ? gaze(R.s, [0.55, 4.05, 1.4], 1.2) : { look: 0, nod: 0.45 };
        rigen.set({ travel: 0, stride: 0, stance: R.sit > 0.01 ? 'sit' : undefined, seat: 0.42, depth: R.sit, stoop: 0.12 * R.take + 0.35 * R.bowTo + (R.laugh || 0) * (-0.1 + 0.05 * Math.sin(t * 11)), nod: lerp(g0.nod * (0.4 + 0.6 * R.take) + 0.2 * R.joy * Math.sin(t * 9), -0.06 - 0.16 * (R.laugh || 0) + 0.06 * (R.laugh || 0) * Math.sin(t * 11), R.up), look: lerp(g0.look, 0, R.up), hands });
        if (kogatana.visible) rigen.carry(kogatana, 'R', KG);
      }
      glint.visible = st.glint > 0.02 && !!kp;
      if (glint.visible) { rigen.group.updateWorldMatrix(true, false); glint.position.copy(kp).add(v1.set(0, 0.02, 0.02)).applyMatrix4(rigen.group.matrixWorld); glint.material.opacity = 0.9 * st.glint; glint.scale.setScalar(0.1 + 0.2 * st.glint); }

      // ---- 弘と薬箱
      place(hiro, H.s, c);
      {
        const hands = {};
        if (H.carry) { hands.R = { p: [-0.12, 0.86, 0.3], axis: [1, 0, 0], w: 1 }; hands.L = { p: [0.12, 0.86, 0.3], axis: [1, 0, 0], w: 1 }; }
        const e = st.act1 ? gaze(H.s, [R.s.x, R.s.y, 1.45]) : st.act2 ? gaze(H.s, [0.2, 3.7, 0.9]) : gaze(H.s, [ARM[0], ARM[1], 0.9]);
        if (H.help) hands.R = { p: [-0.1, 1.02, 0.34], axis: [0.2, 1, 0.2], w: 1 };
        hiro.set({ travel: H.s.travel, stride: H.s.stride, run: H.s.run, hands, look: H.s.run ? 0 : e.look, nod: H.s.run ? 0 : e.nod * 0.7 + 0.25 * (H.shrug || 0), stoop: H.help ? 0.12 : -0.04 * (H.shrug || 0) });
        if (H.carry) {
          hiro.group.updateWorldMatrix(true, false);
          hako.position.set(0, 0.46, 0.3).applyMatrix4(hiro.group.matrixWorld);
          hako.rotation.y = hiro.group.rotation.y;
        } else { c.put(hako, BENCH[0] - 0.5, BENCH[1] + 0.05, 0.41, 180, true); wheelIn(wheels[5], hiro, 'R', 0.6); }
      }

      // ---- 一幕・三幕の親子
      pairs.forEach((p, i) => {
        const q = st.pairs[i];
        p.parent.group.visible = p.kid.group.visible = q.on;
        if (!q.on) return;
        const a = q.parent, b = q.kid;
        place(p.parent, a.s, c);
        place(p.kid, b.s, c);
        const eye = st.act1 ? [R.s.x, R.s.y, 1.45] : [ARM[0], ARM[1], 0.95], ga = gaze(a.s, eye), gb = gaze(b.s, eye, 1.0);
        const far = a.s.stride > 0.3 && st.act1;
        let hands;
        if (st.act1) {
          const n = a.no, sh = a.shield * (far ? 0.5 : 1);
          hands = { ...refuse(p.parent, n, Math.sin(t * 9 + i)), ...(sh > 0.02 ? { L: hand(p.parent, 1, [0.3, 0.82, 0.12], [0.4, -0.8, 0.3], [0, 0, -1], sh) } : {}) };
        } else hands = a.doubt > 0.3 ? mouth(p.parent, a.doubt) : a.wow > 0.2 ? { R: hand(p.parent, -1, [-0.1, 1.24, 0.24], [0.6, 0.7, 0.1], [0, 0, -1], a.wow) } : undefined;
        p.parent.set({ travel: a.s.travel, stride: a.s.stride, hands, look: far ? 0 : ga.look + (st.act1 ? 0.32 * a.no * Math.sin(t * 7.5 + i) : 0.12 * (a.doubt || 0) * Math.sin(t * 2 + i)), nod: far ? 0.1 : ga.nod, stoop: st.act1 ? -0.05 * a.no : 0.1 * (a.wow || 0) });
        p.kid.set({ travel: b.s.travel, stride: b.s.stride, look: b.s.stride > 0.3 && st.act1 ? 0 : gb.look, nod: gb.nod * 0.8, stoop: 0.12 * b.peep });
      });

      // ---- 男の子
      const inQueue = st.act4;
      boy.group.visible = A.on || inQueue;
      dad.group.visible = D.on || inQueue;
      houki.visible = D.on;
      if (A.on) {
        place(boy, A.s, c);
        let hands;
        const toW = gaze(A.s, [CATCH[0] - 0.1, CATCH[1] + 0.55, 1.2], 1.0);
        if (A.cry > 0.02) hands = weep(boy, A.cry, Math.sin(t * 12));
        else if (A.arm > 0.02) hands = armOut(boy, A.arm);
        else if (A.glad > 0.02) hands = { R: { p: [-0.12 * boy.spec.h, 1.22 * boy.spec.h, 0.42 * boy.spec.h], axis: [0, 1, 0.2], hold: 'flat', n: [0, 0, -1], w: A.glad } };
        else if (A.wheel) hands = { R: { p: [-0.12 * boy.spec.h, 0.98 * boy.spec.h, 0.36 * boy.spec.h], axis: [0, 1, 0.1], w: 1 } };
        const jump = A.glad * Math.abs(Math.sin(t * 7));
        if (jump > 0.01) boy.group.position.y += 0.05 * jump;
        boy.set({ travel: A.s.travel, stride: A.s.stride, run: A.s.v > 1.5, hands, look: A.stare > 0.1 ? 0 : toW.look * (1 - A.cry), nod: lerp(A.stare > 0.1 ? 0.5 : toW.nod, -0.95 + 0.14 * Math.sin(t * 12), A.cry), stoop: -0.12 * A.cry + 0.02 * A.cry * Math.sin(t * 12) });
        if (A.wheel) { if (A.cry < 0.3) wheelIn(wheels[0], boy, 'R'); else { wheels[0].group.visible = true; if (wheels[0].group.parent !== g) g.add(wheels[0].group); const u = clamp01((t - CRY - 0.1) / 0.45); c.put(wheels[0].group, BOY[0] + 0.32, BOY[1] - 0.3, lerp(0.7, 0.03, u * u), 40, true); wheels[0].group.rotation.x = 1.45 * u; wheels[0].wheel.rotation.z = 7 * Math.min(u, 1); } }
      }
      if (D.on) {
        const s = D.s;
        place(dad, s, c);
        const a = 0.55 + 0.6 * D.swing * D.rage;
        const hands = { R: { p: [-0.19, 1.34 + 0.16 * Math.sin(a), 0.12 + 0.24 * (1 - Math.sin(a))], axis: [0.12, Math.sin(a), Math.cos(a)], w: 1 }, L: { p: [-0.05, 1.18 + 0.12 * Math.sin(a), 0.14 + 0.2 * (1 - Math.sin(a))], axis: [0.12, Math.sin(a), Math.cos(a)], w: 1 } };
        dad.set({ travel: s.travel, stride: s.stride, run: s.run, hands, nod: -0.1, stoop: 0.12 });
        dad.carry(houki, 'R', { p: V(0, 0, 0), axis: V(0, 1, 0) });
      }

      // ---- 岡谷家
      sama.group.visible = st.act3;
      kids.forEach((f) => { f.group.visible = st.act3; });
      if (st.act3) {
        const O = st.O, e = gaze(O.s, [ARM[0], ARM[1], 0.9]);
        place(sama, O.s, c);
        const hands = O.s.moving ? undefined : O.proud > 0.02 ? { R: { p: [0.1, 1.06, 0.2], axis: [0.9, 0.3, 0.2], pole: [-0.7, -0.6, 0.2], w: O.proud }, L: { p: [-0.1, 1.02, 0.215], axis: [-0.9, 0.3, 0.2], pole: [0.7, -0.6, 0.2], w: O.proud } } : O.pat > 0.02 ? { R: hand(sama, -1, [-0.14, 1.02, 0.44], [0, -0.1, 1], [0, 1, 0], O.pat) } : undefined;
        sama.set({ travel: O.s.travel, stride: O.s.stride, hands, look: O.s.moving ? 0 : e.look, nod: O.s.moving ? 0 : e.nod * 0.8 + 0.5 * O.nod });
        kids.forEach((f, i) => {
          const k = st.okan[i];
          place(f, k.s, c);
          const q = gaze(k.s, [SEAT[0], SEAT[1], 1.1], 1.45 * f.spec.h), pr = k.proud;
          const hands2 = k.arm > 0.02 ? armOut(f, k.arm) : pr > 0.02 ? (i === 4 ? banzai(f, pr) : { L: { p: [0.27 * f.spec.h, 1.3 * f.spec.h, 0.12 * f.spec.h], axis: [-0.3, 0.9, 0.2], hold: 'fist', w: pr }, R: hand(f, -1, [0.12, 1.16, 0.2], [1, 0.3, 0.1], [0, -0.2, -1], pr) }) : undefined;
          f.set({ travel: k.s.travel, stride: k.s.stride, run: k.s.run, hands: hands2, look: k.s.stride > 0.3 || pr > 0.3 ? 0 : q.look, nod: pr > 0.3 ? 0.35 : k.s.stride > 0.3 ? 0 : q.nod * 0.8 });
        });
      }

      // ---- 四幕の列
      folk.forEach((p, i) => {
        if (i) p.parent.group.visible = p.kid.group.visible = st.act4;
        if (!st.act4) return;
        const q = st.queue[i], e = gaze(q.kid, [SEAT[0], SEAT[1], 1.1], 1.0), a = gaze(q.parent, [SEAT[0], SEAT[1], 1.2], 1.4);
        place(p.parent, q.parent, c);
        place(p.kid, q.kid, c);
        const on = q.arm, near = q.q < 3.2;
        p.kid.set({ travel: q.kid.travel, stride: q.kid.stride, hands: on ? armOut(p.kid, 1) : q.wheel ? { R: { p: [-0.12 * p.kid.spec.h, 1.12 * p.kid.spec.h, 0.36 * p.kid.spec.h], axis: [0, 1, 0.1], w: 1 } } : undefined, look: lerp(near && q.q >= 0 ? e.look : 0.3 * Math.sin(t * 0.9 + i * 2), q.q >= 0 ? gaze(q.kid, FAR, 1.0, 1.2).look : 0, q.south), nod: lerp(q.wheel ? -0.1 : 0.05, -0.12, q.south) });
        if (q.wheel && i < 4) wheelIn(wheels[i], p.kid, 'R');
        p.parent.set({ travel: q.parent.travel, stride: q.parent.stride, look: lerp(near && q.q >= 0 ? a.look : 0.25 * Math.sin(t * 0.7 + i * 1.3), q.q >= 0 ? gaze(q.parent, FAR, 1.4, 1.2).look : 0, q.south), nod: lerp(0.1, -0.08, q.south), bow: 1.7 * q.bow, stoop: 0.32 * q.bow });
      });
      ring.forEach((f, i) => {
        f.group.visible = st.act4 && (i < 3 || st.over);
        if (!f.group.visible) return;
        if (st.over) { // 土居の上に並んで、富士のほうへ風車をかざす
          const u = t - CUT4, d = ALONG[i], hop = i === 2 ? Math.max(0, Math.sin(u * 5.2)) ** 2 : 0;
          c.put(f.group, DOTE[0] + 0.9085 * d, DOTE[1] + 0.4179 * d - 0.12 * (i % 2), 0.09 * hop, FUJI + 9 * (i - 1.5) + 5 * Math.sin(u * 0.8 + i), true);
          const p = i === 1 ? rise(u, 1.2, 1.8) : 0, hi = 1.5 + 0.05 * Math.sin(u * 2.1 + i);
          f.set({ travel: 0, stride: 0, hands: { R: { p: [-0.17 * f.spec.h, hi * f.spec.h, 0.3 * f.spec.h], axis: [-0.05, 0.95, 0.3], w: 1 }, ...(p > 0.01 ? { L: hand(f, 1, [0.16, 1.32, 0.46], [0, 0.2, 1], [-1, 0, 0], p) } : {}) }, look: 0.18 * Math.sin(u * 0.9 + i * 2), nod: -0.12 });
        } else {
          const q = st.ring[i];
          place(f, q, c);
          f.set({ travel: q.travel, stride: 1, run: true, hands: { R: { p: [-0.2 * f.spec.h, 1.42 * f.spec.h, 0.3 * f.spec.h], axis: [-0.1, 0.9, 0.35], w: 1 } }, nod: -0.15 });
        }
        const w = ringWheels[i];
        f.carry(w.group, 'R', KG);
        w.wheel.rotation.z = spinW * (st.over ? 1.0 + 0.25 * i : 1.3);
      });
      ringWheels.forEach((w, i) => { w.group.visible = ring[i].group.visible; });

      // ---- 客と下女
      kyaku.group.visible = !!st.G;
      gejo.group.visible = zaru.visible = !!(st.M && st.M.on);
      if (st.G) {
        const G = st.G, q = G.s;
        place(kyaku, q, c);
        const hands = {};
        if (G.wow > 0.01) { hands.R = hand(kyaku, -1, [-0.1, 1.54, 0.16], [0.75, 0.25, 0.4], [0.1, -1, 0.1], rise(G.wow, 0.4, 1)); } // 額に手をかざす
        if (G.point > 0.01) Object.assign(hands, pointAt(kyaku, G.point, 0.25)); // 家を指す
        if (G.shake > 0.3) hands.L = { p: [0.1, 1.02, 0.215], axis: [-0.9, 0.3, 0.2], pole: [0.7, -0.6, 0.2], w: G.shake };
        kyaku.set({ travel: q.travel, stride: q.stride, hands, look: 0.34 * G.shake * Math.sin(t * 6.5) + 0.3 * G.wow * Math.sin((t - CUT3 - 7.4) * 1.1), nod: -0.1 * G.wow + 0.3 * G.nod * Math.abs(Math.sin(t * 5)), stoop: 0.05 * G.nod });
      }
      if (gejo.group.visible) {
        const q = st.M.s, k = st.M.gaze;
        place(gejo, q, c);
        const y = lerp(1.0, 0.86, k);
        gejo.set({ travel: q.travel, stride: q.stride, hands: { R: { p: [-0.17, y, 0.27], axis: [0, 0, 1], w: 1 }, L: { p: [0.17, y, 0.27], axis: [0, 0, 1], w: 1 } }, look: 0.12 * k * Math.sin(t * 0.8), nod: lerp(0.18, -0.12, k) });
        gejo.group.updateWorldMatrix(true, false);
        zaru.position.set(0, y - 0.04, 0.33).applyMatrix4(gejo.group.matrixWorld);
        zaru.rotation.y = gejo.group.rotation.y;
      }
    },
  };
}

export default {
  act: 'shuto',
  info: {
    dur: DUR, season: 'haru', stands: true, stage: [58.47, -19.78, 13.8], ref: { a: [63.89, 0.62], yaw: null }, reach: 1.0,
    clear: [[58.5, -19.8, 15], [70, -23.5, 10], [48, -17.5, 9], [-212, -304, 16], [-196, -308, 16], [-187, -354, 8]], zones: [[-206, -318, 75]],
  },
  state, cam, hero, build,
  times: { IDEA, CUT1, COME, PRICK, GIVE, CRY, FATHER, FLEE, CUT2, FIRST, EACH, CUT3, VIEW, LAUGH, MAID, CUT4, DUR },
};
