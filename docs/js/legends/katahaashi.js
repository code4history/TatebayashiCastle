// 片葉の葦（『館林の伝説』92〜93 頁）。天正 18 年、石田三成らの寄せ手が土塁へ迫ると、城内から抜刀隊が現れ、堀に飛び込んで斬り合い、夕方には全滅した。
// 翌朝、城兵の死体は 1 つも無く、堀の葦がすべて片葉になっていた。寄せ手は「昨日戦ったのは葦だったのか」と語り合った。
// 舞台は、外加法師の堀（天王の社の南東）。原点 = 堀のまん中の水面、x = 城の側（南西）、y = 堀にそって南東。水は x −6.9〜5.5、城の土居の頂は x 10〜11（水面から 5.4 m）、寄せ手の岸は x −9 より外（1.8 m）。
//
// 筋（秒）: 0〜5 夕暮れ。寄せ手が堀へ入る ／ 4〜7 土居の頂に、抜刀隊が夕空を背に立つ ／ 7〜10 駆け下りて、堀へ飛び込む ／ 10〜23 斬り合い（1 組ずつ、刀が当たる所で火花）／
//   17〜28 城兵は、刀を立てたまま、1 人ずつ水に沈む。最後に切っ先が消える。夜になり、寄せ手は引き揚げる ／ 28〜36 切っ先の消えた所から葦の先が出て、堀いっぱいに広がる。葉は、どれも片側だけ ／
//   33〜45 夜が明ける。岸を来た寄せ手が足を止め、1 人がしゃがんで葦に触れ、2 人で顔を見合わせて、手を合わせる
import * as THREE from 'three';

import { angDiff, clamp01, easeIn, hash, hold, lerp, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { add, glowSprite, glowTexture } from '../legend_kit.js';
import { makeGusoku, makeKatana, makeReeds, makeSplash, makeYari } from '../legend_props.js';
import { pray, rigFigure } from '../legend_rig.js';
import { wearSashimono } from '../legend_tools.js';
import { CYCLE, POSES, between, duel, ember } from './swordplay.js';

const DUR = 45, HZ = 60;
const EDGE = 8.4, LAND = 4.6; // 飛び出す所・水に落ちる所
const crest = (y) => 10.1 + 0.13 * Math.max(0, -5 - y); // 土居の頂の、堀の側の肩
const KNEE = 0.36; // 水につかる深さ（m）
/**
 * 5 組。c = 斬り合うまん中・dir = 始めの、攻め手 → 城兵の向き（度。90 = 城の側）・spin = 打ち合いの一回りごとに向きが変わる割合・
 * join = 打ち合いの始まり・fall = 城兵が斬られる時刻・out = 引き揚げる所。0 が主役の組
 */
const PAIRS = [
  { c: [-0.4, 0.6], dir: 66, spin: 0.24, join: 10.7, fall: 22.7, leave: 27.6, out: [-9.2, -3.2] },
  { c: [1.7, -4.8], dir: 118, spin: -0.3, join: 10.4, fall: 18.2, leave: 23.2, out: [-9.4, -7.5] },
  { c: [2.4, 4.8], dir: 70, spin: 0.3, join: 10.5, fall: 19.8, leave: 23.6, out: [-2.6, 11.5] },
  { c: [0.2, -9.6], dir: 100, spin: 0.35, join: 10.9, fall: 16.8, leave: 22.0, out: [-9.8, -12] },
  { c: [1.6, -14.2], dir: 76, spin: -0.3, join: 11.0, fall: 21.0, leave: 24.6, out: [-9.8, -16] },
];
/** 新手（槍）。at = 突きかかる所・mate = どの組の城兵へ。カメラは +y の側にいるので、そちらからは来ない。 */
const FRESH = [{ from: [-13, -3], at: [-0.9, -6.7], mate: 1, out: [-9.4, -10] }, { from: [-13.5, -7], at: [-2.0, -11.0], mate: 3, out: [-9.6, -14] }, { from: [-12.5, -11], at: [-0.9, -15.4], mate: 4, out: [-9.8, -18] }];

const unit = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];

/** 組 i の、時刻 t の打ち合い（斬られたあとは、そのときの姿で止まる）。 */
function fight(i, t) {
  const p = PAIRS[i], tt = Math.min(t, p.fall), u = Math.max(0, tt - p.join), q = duel(u);
  const end = rise(t, p.fall - 1.0, p.fall - 0.55); // 終わりの一太刀へ
  const gap = lerp(q.gap, 1.42, end), turn = p.dir + p.spin * q.turn, d = unit(turn);
  const w = rise(tt, p.join, p.join + 2);
  const cx = p.c[0] + w * 0.4 * Math.sin(tt * 0.55 + i), cy = p.c[1] + w * 0.35 * Math.cos(tt * 0.43 + i * 2);
  const push = q.push * (1 - end);
  return { q, end, turn, A: [cx - d[0] * (gap / 2 - push), cy - d[1] * (gap / 2 - push)], D: [cx + d[0] * (gap / 2 + push), cy + d[1] * (gap / 2 + push)] };
}

// ---- 道筋（攻め手: 岸 → 堀 → 打ち合い → 岸へ引く ／ 城兵: 土居の内 → 頂 → 斜面 → 飛び込む → 打ち合い）
const attackIn = PAIRS.map((p, i) => {
  const s = fight(i, p.join).A, y0 = p.c[1] * 1.1 + 1.2 * Math.sin(i * 2);
  const run = walker({ at: [-13 - 0.7 * (i % 3), y0], t: 0 }, [{ go: [[-8.4, lerp(y0, s[1], 0.5)], s], speed: 1.12, r: 1.5 }]);
  return walker({ at: [-13 - 0.7 * (i % 3), y0], t: p.join - 0.5 - run.end }, [{ go: [[-8.4, lerp(y0, s[1], 0.5)], s], speed: 1.12, r: 1.5 }, { face: p.dir }]);
});
const attackOut = PAIRS.map((p, i) => walker({ at: fight(i, 99).A, yaw: fight(i, 99).turn, t: p.leave }, [{ go: [p.out, [p.out[0] - 6, p.out[1] - 2]], speed: 1.9 }]));
/** 夜明けに、岸を来る 2 人（攻め手 1・2）。 */
const DAWN = 32.4, TOUCH = [-7.78, -0.96]; // TOUCH = しゃがんで触れる葦
const morning = [
  walker({ at: [-10.3, -8.2], t: DAWN }, [{ go: [[-9.9, -4], [-8.28, -1.0]], speed: 1.5, r: 1.2 }, { face: TOUCH }]),
  walker({ at: [-11.0, -9.6], t: DAWN }, [{ go: [[-10.9, -5], [-9.85, -0.75]], speed: 1.62, r: 1.2 }, { face: [-4, -1.6] }]),
];
const defendIn = PAIRS.map((p, i) => {
  const y = p.c[1] * 0.92;
  return walker({ at: [crest(y) + 3.6, y], t: 1.9 + 0.17 * ((i * 2) % 5) }, [{ go: [[crest(y), y]], speed: 1.7 }, { mark: '頂' }, { until: 6.2 + 0.1 * ((i * 3) % 5) }, { go: [[EDGE, y]], speed: 4.4, run: true }, { mark: '跳ぶ' }]);
});
const LEAP = 0.72;
const defendWade = PAIRS.map((p, i) => {
  const t0 = defendIn[i].marks['跳ぶ'] + LEAP;
  const s = fight(i, p.join).D;
  return walker({ at: [LAND, p.c[1] * 0.92], yaw: 270, t: t0 + 0.2 }, [{ go: [s], speed: 2.1 }, { face: p.dir + 180 }]);
});
const freshIn = FRESH.map((f, i) => walker({ at: f.from, t: 11.5 + i * 0.7 }, [{ go: [[-8, lerp(f.from[1], f.at[1], 0.5)], f.at], speed: 1.35, r: 1.5 }, { face: fight(f.mate, 16).D }, { until: 21.6 + 0.4 * i }, { go: [f.out, [f.out[0] - 6, f.out[1] - 2]], speed: 1.9 }]));

/** 1 人の、時刻 t の [x, y, 向き]。 */
const where = {
  A: (i, t) => {
    const p = PAIRS[i];
    if (t < p.join) { const s = attackIn[i](t); return [s.x, s.y, s.yaw]; }
    if (t < p.leave) { const f = fight(i, t); return [...f.A, f.turn]; }
    const s = morning[i] && t >= DAWN ? morning[i](t) : attackOut[i](t);
    return [s.x, s.y, s.yaw];
  },
  D: (i, t) => {
    const p = PAIRS[i], jump = defendIn[i].marks['跳ぶ'];
    if (t < jump) { const s = defendIn[i](t); return [s.x, s.y, s.yaw]; }
    if (t < jump + LEAP) return [lerp(EDGE, LAND, (t - jump) / LEAP), p.c[1] * 0.92, 270];
    if (t < p.join) { const s = defendWade[i](t); return [s.x, s.y, s.yaw]; }
    const f = fight(i, t);
    return [...f.D, f.turn + 180];
  },
  F: (i, t) => { const s = freshIn[i](t); return [s.x, s.y, s.yaw]; },
};
/** 歩いた長さと速さは、位置を 1/60 秒ごとに足して作る（打ち合いの足運びも、動いた分だけ足が出る）。 */
const tables = new Map();
function track(kind, i, t) {
  const key = kind + i;
  let a = tables.get(key);
  if (!a) {
    a = { travel: [0], v: [0] };
    let p = where[kind](i, 0);
    for (let k = 1; k <= DUR * HZ + 1; k++) {
      const q = where[kind](i, k / HZ), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      a.travel.push(a.travel[k - 1] + d + 0.0022 * Math.abs(angDiff(p[2], q[2])));
      a.v.push(d * HZ);
      p = q;
    }
    tables.set(key, a);
  }
  const x = Math.min(Math.max(0, t) * HZ, DUR * HZ), k = Math.floor(x), u = x - k;
  const [px, py, yaw] = where[kind](i, t);
  let v = 0;
  for (let j = -4; j <= 4; j++) v += a.v[Math.min(Math.max(0, k + j), DUR * HZ)] / 9;
  return { x: px, y: py, yaw, travel: lerp(a.travel[k], a.travel[k + 1], u), v, stride: clamp01(v / 1.0) };
}

/** 城兵が沈んだ所（切っ先が消え、葦の先が出る所）。 */
export const GRAVES = PAIRS.map((p, i) => fight(i, 99).D);

function state(t) {
  const A = PAIRS.map((p, i) => {
    const f = fight(i, t), s = track('A', i, t);
    // 構え: 歩くあいだは下げ、近づくと中段。終わりは、上段から真っ向へ。引き揚げるときは下げる
    let pose = t < p.join ? between('sage', 'seigan', rise(t, p.join - 2.6, p.join - 1.2)) : f.q.A;
    if (f.end > 0) {
      const up = rise(t, p.fall - 1.0, p.fall - 0.25), cut = easeIn((t - p.fall + 0.16) / 0.16);
      pose = blend(pose, cut > 0 ? between('jodan', 'men', clamp01(cut)) : POSES.jodan, up);
      pose = blend(pose, POSES.seigan, rise(t, p.fall + 0.7, p.fall + 1.6));
      pose = blend(pose, POSES.sage, rise(t, p.leave - 1.4, p.leave - 0.2));
    }
    const dawn = i < 2 && t >= DAWN, q = (a, b) => (dawn ? rise(t, a, b) : 0);
    return {
      s, pose, duel: t >= p.join && t < p.leave, away: t > p.leave + 4.6 && !dawn, dawn,
      // 夜明け: 歩きながら葦のほうを見て、立ち止まり、のけぞる。1 人めはしゃがんで葦に触れる。顔を見合わせて、手を合わせる
      gaze: q(33.6, 34.8) * (1 - q(36.8, 37.4)), awe: dawn ? hold(t, 36.9, 37.4, 38.2, 38.9) : 0, kneel: i === 0 ? q(37.6, 38.7) : 0, touch: i === 0 && dawn ? hold(t, 38.3, 39.0, 40.2, 40.8) : 0,
      turn: dawn ? hold(t, 39.3, 39.9, 40.5, 41.0) : 0, pray: q(40.8 + 0.3 * i, 41.7 + 0.3 * i),
    };
  });
  const D = PAIRS.map((p, i) => {
    const f = fight(i, t), s = track('D', i, t), top = defendIn[i].marks['頂'], jump = defendIn[i].marks['跳ぶ'];
    let pose = t < jump + LEAP + 0.2 ? between('sage', 'hasso', rise(t, top + 0.1, top + 0.9)) : t < p.join ? between('hasso', 'seigan', rise(t, p.join - 1.3, p.join - 0.3)) : f.q.D;
    if (t < jump + LEAP + 0.2) pose = blend(pose, POSES.jodan, rise(t, 5.3, 5.8)); // 頂で、いっせいに刀をかざす
    if (f.end > 0) {
      pose = blend(pose, POSES.seigan, f.end);
      pose = blend(pose, { ...POSES.sage, stoop: 0.42, drop: 0.1 }, clamp01((t - p.fall) / 0.14));
      pose = blend(pose, POSES.tate, rise(t, p.fall + 0.9, p.fall + 2.1));
    }
    return { s, pose, leap: t >= jump && t < jump + LEAP ? (t - jump) / LEAP : 0, duel: t >= jump + LEAP, sink: 2.1 * rise(t, p.fall + 2.0, p.fall + 5.6), gone: t > p.fall + 5.7, before: t < 1.8 };
  });
  return {
    fade: hold(t, 0, 1.0, DUR - 1.5, DUR),
    sky: { dusk: 0.92 * (1 - rise(t, 19.5, 25.5)), night: 0.82 * rise(t, 19, 26) * (1 - rise(t, 31, 35.4)), dawn: hold(t, 30, 34, 41.5, 50) },
    A, D,
    F: FRESH.map((f, i) => ({ s: track('F', i, t), thrust: t > freshIn[i].end - 99 && t > 15 && t < PAIRS[f.mate].fall + 0.4 ? Math.max(0, Math.sin((t + i) * 2.6)) ** 6 : 0, aim: rise(t, 14, 15.5) * (1 - rise(t, 21.4, 22.4)), before: t < 10.8 || t > 21.6 + 0.4 * i + 6.4 })),
    clash: PAIRS.map((p, i) => { const f = fight(i, t); return t > p.join && t < p.fall - 0.9 ? { s: f.q.clash, hit: f.q.hit, x: (f.A[0] + f.D[0]) / 2, y: (f.A[1] + f.D[1]) / 2 } : { s: Math.max(0, t - p.fall), hit: 99, x: f.D[0], y: f.D[1], on: t >= p.fall && t < p.fall + 0.4 }; }),
    reeds: t > 28.4 ? t : 0,
  };
}
function blend(a, b, k) {
  if (k <= 0) return a;
  const o = { stoop: lerp(a.stoop || 0, b.stoop || 0, k), drop: lerp(a.drop || 0.02, b.drop || 0.02, k), lunge: lerp(a.lunge || 0.45, b.lunge || 0.45, k) };
  for (const c of ['h', 'b', 's']) o[c] = a[c].map((v, i) => lerp(v, b[c][i], k));
  return o;
}

const mid = (i) => (t) => { const f = fight(i, t); return [(f.A[0] + f.D[0]) / 2, (f.A[1] + f.D[1]) / 2, 1.15]; };
const cam = shots([
  { t: 0, at: [-3.5, -1.5, 1.5], dist: 15, az: 292, el: 13, lens: 1.35 },
  { t: 3.9, at: [1.5, -2.0, 2.2], dist: 15.5, az: 286, el: 6, lens: 1.5 },
  { t: 3.95, at: [10.0, -3.6, 6.1], dist: 14, az: 321, el: -7, lens: 1.75, cut: true }, // 土居の頂に、夕日を背にして並ぶ 5 人
  { t: 6.3, at: [9.6, -2.8, 5.8], dist: 12.6, az: 315, el: -5, lens: 1.7 },
  { t: 8.4, at: [4.6, -1.6, 2.2], dist: 12, az: 308, el: 3, lens: 1.6 },
  { t: 10.6, at: mid(0), dist: 9.0, az: 322, el: 3, lens: 1.9 },
  { t: 14.4, at: mid(0), dist: 7.8, az: 338, el: 3, lens: 2.0 },
  { t: 17.2, at: [0.4, -3.6, 1.1], dist: 10.5, az: 334, el: 5, lens: 1.9 },
  { t: 19.6, at: [0.2, -0.6, 1.1], dist: 9.0, az: 332, el: 4, lens: 1.9 },
  { t: 21.8, at: mid(0), dist: 7.4, az: 340, el: 2.5, lens: 2.1 },
  { t: 25.2, at: [GRAVES[0][0] - 0.25, GRAVES[0][1], 0.95], dist: 7.0, az: 346, el: 3.5, lens: 2.0 },
  { t: 28.9, at: [GRAVES[0][0], GRAVES[0][1], 0.7], dist: 5.2, az: 344, el: 4, lens: 1.9 },
  { t: 31.2, at: [GRAVES[0][0] + 0.18, GRAVES[0][1], 1.5], dist: 3.3, az: 342, el: 1, lens: 1.95 }, // 1 本めの葦へ寄る。葉は、どれも片側だけ
  { t: 32.8, at: [GRAVES[0][0] + 0.18, GRAVES[0][1], 1.6], dist: 3.4, az: 341, el: 1, lens: 1.95 },
  { t: 35.6, at: [-3.0, -2.0, 1.5], dist: 11.5, az: 350, el: 10, lens: 1.4 },
  { t: 38.0, at: [-8.95, -1.1, 2.3], dist: 7.0, az: 22, el: 5, lens: 1.65 }, // 水の側から、並んだ 2 人の顔
  { t: 41.0, at: [-8.9, -1.0, 2.2], dist: 6.0, az: 28, el: 5, lens: 1.8 },
  { t: 45, at: [-7.2, -1.9, 2.2], dist: 11, az: 17, el: 12, lens: 1.4 },
]);
function hero(t) {
  if (t < 3.95) return { at: [attackIn[0](t).x, attackIn[0](t).y, 1.0 + 1.6 * clamp01((-7 - attackIn[0](t).x) / 2)] };
  if (t < 6.4) return { at: [10.1, PAIRS[1].c[1] * 0.92, 6.4] };
  if (t < 9.6) { const p = where.D(0, t); return { at: [p[0], p[1], p[0] > EDGE ? 4.4 : 1.6] }; }
  if (t < 16 || (t > 21 && t < 23.6)) return { at: mid(0)(t) };
  if (t < 21) return null;
  if (t < 33) return { at: [GRAVES[0][0], GRAVES[0][1], t < 29.5 ? 0.8 : 1.4] };
  if (t < 36.4) return null;
  return { at: [-9.0, -1.0, 2.2] };
}

/** カメラから主役までの間（葦を生やさない所）: 1 本めの葦への寄り・夜明けの 2 人。 */
const G0 = GRAVES[0], VIEWS = [[[G0[0] - 0.3, G0[1] + 0.9], [G0[0] - 1.5, G0[1] + 4.6]], [[-7.6, 0.6], [-5.4, 5.2]], [[-5.4, 5.2], [-4.4, 9.5]]];
/** 点 p から、線分 a–b までの距離。 */
const away = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], u = clamp01(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)); return Math.hypot(p[0] - a[0] - u * d[0], p[1] - a[1] - u * d[1]); };

// ---------------------------------------------------------------- 形
/** 水の出来事: 飛び込み・飛び離れ・斬られて膝をつく。 */
const EVENTS = [
  ...PAIRS.map((p, i) => ({ t: defendIn[i].marks['跳ぶ'] + LEAP, x: LAND, y: p.c[1] * 0.92, size: 1.15 })),
  ...PAIRS.flatMap((p, i) => { const out = []; for (let n = 0; p.join + n * CYCLE + 3.55 < p.fall - 1; n++) { const t = p.join + n * CYCLE + 3.55, f = fight(i, t); out.push({ t, x: f.A[0], y: f.A[1], size: 0.55 }, { t: t + 0.03, x: f.D[0], y: f.D[1], size: 0.55 }); } return out; }),
  ...PAIRS.map((p, i) => ({ t: p.fall + 0.05, x: GRAVES[i][0], y: GRAVES[i][1], size: 0.8 })),
].sort((a, b) => a.t - b.t);

function build() {
  const g = new THREE.Group();
  const armed = (id, seed, side, detail, label) => {
    const f = rigFigure({ role: 'chugen', id, seed, detail });
    makeGusoku(f, { side, seed });
    Object.assign(f.group.userData, { label, water: true });
    g.add(f.group);
    return f;
  };
  const withKatana = (f) => { const k = makeKatana(); k.userData.touch = true; f.group.add(k); return k; };
  const A = PAIRS.map((_, i) => armed(51 + i * 3, [2, 0, 3, 5, 1][i], 'attacker', i < 2, `攻め手${i + 1}`));
  const D = PAIRS.map((_, i) => armed(41 + i, [0, 3, 2, 5, 1][i], 'defender', i === 0, `城兵${i + 1}`));
  const F = FRESH.map((_, i) => armed(71 + i, [4, 1, 3][i], 'attacker', false, `新手${i + 1}`));
  const flags = [...A, ...F].map((f, i) => wearSashimono(f, { color: i % 2 ? 0x7d2a1e : 0x8c3423, mark: '' }));
  const swordA = A.map(withKatana), swordD = D.map(withKatana);
  const [yr, yl] = makeYari().userData.grips, SPEAR = { R: { ...yr, slide: [-0.1, 0.2] }, L: { ...yl, slide: [-0.45, 0.1] } };
  const spears = F.map((f) => { const y = makeYari(); y.userData.touch = true; f.group.add(y); return y; });
  // 水
  const splash = Array.from({ length: 8 }, (_, i) => { const s = makeSplash({ size: 1, seed: i }); s.group.userData.ghost = true; g.add(s.group); return s; });
  const ringGeo = new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(ringGeo, add(0xbfd6e4, 0.4)); m.userData.ghost = true; g.add(m); return m; });
  // 火花
  const N = 12, sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PAIRS.length * N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PAIRS.length * N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.09, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false;
  const flash = PAIRS.map(() => { const s = glowSprite(0xffdf9a, 1, 0); g.add(s); return s; });
  // 沈んだ所から立つ光の粒
  const M = 16, moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PAIRS.length * M * 3), 3).setUsage(THREE.DynamicDrawUsage));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PAIRS.length * M * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ size: 0.16, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  g.add(sparks, motes);
  // 葦（葉は、どれも城の側〔+x〕だけに付く）
  const { stems, leaves, N: NR, LEAVES } = makeReeds(150, 4);
  for (const m of [stems, leaves]) { m.userData.touch = true; m.userData.stay = true; m.castShadow = true; g.add(m); }
  const reeds = Array.from({ length: NR }, (_, i) => {
    if (i < 5) return { x: GRAVES[i][0], y: GRAVES[i][1], h: 2.75, t: 28.6 + 0.22 * i, T: 3.6 };
    if (i === 5) return { x: TOUCH[0], y: TOUCH[1], h: 1.75, t: 32, T: 2.4 };
    let x = -6.7 + 12 * hash(i * 2.3), y = -17 + 27 * hash(i * 3.7 + 9);
    for (const [p, q] of VIEWS) if (away([x, y], p, q) < 0.95) { x = 5.2 - 3 * hash(i * 8.1); y = -16 + 9 * hash(i * 4.9); } // カメラの前には生えない
    const d = Math.min(...GRAVES.map((q) => Math.hypot(q[0] - x, q[1] - y)));
    return { x, y, h: 1.9 + 1.0 * hash(i * 5.1), t: 30.4 + 0.4 * d + 0.5 * hash(i), T: 2.4 };
  });
  const O = new THREE.Object3D(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0), Zv = new THREE.Vector3(0, 0, 1);

  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function stance(f, k, s, p, c, { lz = 0, extra = {}, grip } = {}) {
    const [wx, wy] = c.at(s.x, s.y), gz = c.groundAt(wx, wy);
    const wet = 1 - THREE.MathUtils.smoothstep(gz - c.baseZ, 0.02, 0.5); // 水の中では、膝までつかる
    c.put(f.group, s.x, s.y, 0, s.yaw);
    f.group.position.y = gz - KNEE * wet + lz;
    Z.set(...p.b).normalize(); Y.set(...p.s); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z);
    k.quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
    k.position.set(...p.h);
    const still = 1 - s.stride;
    f.set({
      travel: s.travel, stride: s.stride * 0.8, stoop: p.stoop || 0, drop: (p.drop || 0) * still, feet: still > 0.4 && p.lunge ? [[0.3 * p.lunge * still, 0], [-0.3 * p.lunge * still, 0]] : undefined,
      hands: f.grab(k, grip), ...extra,
    });
    return wet;
  }

  return {
    group: g,
    look: (name) => (name === 'main' ? swordA[0].getWorldPosition(new THREE.Vector3()) : null),
    update(st, c) {
      const ms0 = c.ms - c.t * 1000, t = c.t;
      st.A.forEach((a, i) => {
        const f = A[i];
        f.group.visible = !a.away;
        if (a.away) return;
        f.group.userData.sidestep = a.duel;
        swordA[i].visible = !a.dawn; // 朝は、刀を納めている
        if (a.dawn) {
          const look = (i ? 0.55 : -0.75) * a.turn + 0.9 * a.gaze;
          c.put(f.group, a.s.x, a.s.y, 0, a.s.yaw, true);
          f.group.updateMatrixWorld();
          const [tx, ty] = c.at(...TOUCH), touch = f.group.worldToLocal(new THREE.Vector3(tx, f.group.position.y + 0.8, -ty));
          f.set({
            travel: a.s.travel, stride: a.s.stride, look, nod: 0.25 * a.gaze - 0.12 * a.awe + 0.35 * a.kneel * (1 - a.turn) - (i ? 0 : 0.3) * a.turn, bow: -0.7 * a.awe + (i ? 0.9 : 0.4) * a.pray,
            stance: a.kneel ? 'crouch' : undefined, depth: 0.85 * a.kneel,
            hands: a.pray > 0.01 ? pray(a.pray) : a.touch > 0.01 ? { R: { p: touch, axis: [0, 1, 0.2], hold: 'pinch', w: a.touch } } : undefined,
          });
          return;
        }
        stance(f, swordA[i], a.s, a.pose, c);
      });
      st.D.forEach((d, i) => {
        const f = D[i];
        f.group.visible = !d.gone && !d.before;
        if (!f.group.visible) return;
        f.group.userData.sidestep = d.duel;
        f.group.userData.air = d.leap > 0 || d.sink > 0;
        stance(f, swordD[i], d.s, d.pose, c, { lz: -d.sink });
        if (d.leap > 0) { // 斜面の縁から、弧を描いて水へ
          const [ex, ey] = c.at(EDGE, d.s.y);
          const z0 = c.groundAt(ex, ey), u = d.leap;
          f.group.position.y = lerp(z0, c.baseZ - KNEE, u) + 4 * 0.75 * u * (1 - u);
          f.set({ stoop: 0.1, drop: 0.1, feet: [[0.42, 0.18], [-0.38, 0.1]], hands: f.grab(swordD[i]) });
        }
      });
      st.F.forEach((q, i) => {
        const f = F[i];
        f.group.visible = !q.before;
        if (!f.group.visible) return;
        const z = 0.06 + 0.42 * q.thrust;
        stance(f, spears[i], q.s, { h: [-0.06, lerp(1.0, 1.08, q.aim), lerp(0.18, z, q.aim)], b: [0.05, lerp(0.75, 0.02, q.aim), lerp(0.66, 1, q.aim)], s: [0, 1, 0], stoop: 0.12 * q.aim + 0.12 * q.thrust, lunge: 0.6 + 0.5 * q.thrust, drop: 0.05 }, c, { grip: SPEAR });
      });
      flags.forEach((fl) => fl.set(c.ms, 0.8));
      // 水しぶきと輪
      splash.forEach((s, k) => {
        let ev = null;
        for (let j = k; j < EVENTS.length; j += splash.length) if (EVENTS[j].t <= t && t - EVENTS[j].t < 1.4) ev = EVENTS[j];
        s.group.visible = !!ev;
        if (!ev) return;
        c.put(s.group, ev.x, ev.y, 0.02, 0);
        s.group.scale.setScalar(ev.size);
        s.burst(ms0 + ev.t * 1000);
        s.set(c.ms);
      });
      const movers = [...PAIRS.map((_, i) => ['A', i]), ...PAIRS.map((_, i) => ['D', i])];
      rings.forEach((m, j) => {
        let x, y, u, r;
        if (j < 20) { // 1 人に 2 つずつ、足もとから広がる
          const [kind, i] = movers[Math.floor(j / 2)], T = 1.7, ph = t / T + (j % 2) * 0.5 + i * 0.21, born = (Math.floor(ph) - (j % 2) * 0.5 - i * 0.21) * T;
          u = ph - Math.floor(ph);
          [x, y] = where[kind](i, Math.max(0, born));
          r = 0.35 + 0.9 * u;
          if (Math.abs(x) > 5.6 || (kind === 'D' && (born < defendIn[i].marks['跳ぶ'] + LEAP || born > PAIRS[i].fall + 5.2))) u = 1;
        } else { // 出来事の輪
          let ev = null;
          for (let q = j - 20; q < EVENTS.length; q += 10) if (EVENTS[q].t <= t && t - EVENTS[q].t < 2.4) ev = EVENTS[q];
          if (!ev) u = 1; else { u = (t - ev.t) / 2.4; x = ev.x; y = ev.y; r = 0.3 + 2.6 * ev.size * Math.sqrt(u); }
        }
        m.visible = u < 0.99;
        if (!m.visible) return;
        c.put(m, x, y, 0.03, 0);
        m.scale.setScalar(r);
        m.material.opacity = 0.42 * (1 - u) ** 1.5;
      });
      // 火花と、当たった瞬間の光
      const sp = sparkGeo.attributes.position, sc = sparkGeo.attributes.color;
      let glow = 0;
      st.clash.forEach((q, i) => {
        const near = q.hit === 99 ? q.on : q.s < 0.6;
        const z = q.hit === 99 ? 1.3 : [1.5, 1.35, 1.55, 1.15, 1.5][((q.hit % 5) + 5) % 5];
        const [wx, wy] = c.at(q.x, q.y);
        for (let k = 0; k < N; k++) {
          const e = near ? ember(k, q.hit * 7 + i, q.s) : { x: 0, y: 0, z: -50, a: 0 }, o = i * N + k;
          sp.setXYZ(o, wx + e.x, c.baseZ - KNEE + z + e.z, -wy + e.y);
          sc.setXYZ(o, e.a, 0.72 * e.a, 0.3 * e.a);
        }
        const a = near ? Math.exp(-q.s * 16) : 0;
        c.put(flash[i], q.x, q.y, z - KNEE, 0);
        flash[i].material.opacity = Math.min(1, 1.2 * a);
        flash[i].scale.setScalar(0.4 + 1.5 * a);
        const w = a * (i === 0 ? 1 : 0.45);
        if (w > glow && w > 0.05) { glow = w; c.lamp(q.x - 0.3, q.y + 0.5, z - KNEE + 0.25, 20 * w, { color: 0xffc27a, reach: 8 }); }
      });
      sp.needsUpdate = sc.needsUpdate = true;
      // 光の粒: 沈む体から立ちのぼり、葦の先が出るまで、水の上に残る
      const mp = moteGeo.attributes.position, mc = moteGeo.attributes.color;
      let shine = 0;
      PAIRS.forEach((p, i) => {
        const [wx, wy] = c.at(...GRAVES[i]);
        for (let k = 0; k < M; k++) {
          const o = i * M + k, born = p.fall + 2.2 + 3.4 * hash(k + i * 31), life = lerp(5.5, 9.5, hash(k * 3 + i)), u = (t - born) / life;
          const a = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.7 : 0, ang = hash(k * 7 + i) * 6.283 + t * 0.35, r = 0.16 + 0.5 * hash(k * 5 + i) * (0.4 + u);
          mp.setXYZ(o, wx + Math.cos(ang) * r, c.baseZ + (a ? 0.08 + 1.9 * u * hash(k * 11 + i) : -50), -wy + Math.sin(ang) * r);
          const w = a * (0.6 + 0.4 * Math.sin(t * 3 + k));
          mc.setXYZ(o, 0.75 * w, 0.92 * w, 0.85 * w);
          if (i === 0) shine += a / M;
        }
      });
      mp.needsUpdate = mc.needsUpdate = true;
      if (glow < 0.05 && shine > 0.02) c.lamp(GRAVES[0][0], GRAVES[0][1], 0.7, 9 * shine, { color: 0xbfe6dc, reach: 6 });
      // 葦
      stems.visible = leaves.visible = st.reeds > 0;
      if (stems.visible) {
        const th = Math.PI / 2 - ((c.stage[2] + 90) * Math.PI) / 180; // 葉の向き: 城の側（+x）
        qa.setFromAxisAngle(UPV, th);
        reeds.forEach((r, i) => {
          const k = sm((t - r.t) / r.T), [wx, wy] = c.at(r.x, r.y);
          const gz = Math.min(c.groundAt(wx, wy), c.baseZ + 0.3) - 0.3;
          const h = Math.max(0.001, (r.h + 0.3) * k), sway = 0.035 * Math.sin(t * 1.1 + r.x * 0.6 + r.y * 0.35) * k;
          qb.setFromAxisAngle(Zv, -0.05 - sway);
          O.position.set(wx, gz, -wy);
          O.quaternion.copy(qa).multiply(qb);
          O.scale.set(i < 5 ? 1.35 : 1.1, h, i < 5 ? 1.35 : 1.1);
          O.updateMatrix();
          stems.setMatrixAt(i, O.matrix);
          for (let l = 0; l < LEAVES; l++) {
            const lk = sm((t - r.t - 0.5 - 0.3 * l) / (r.T * 0.8)), at = 0.36 + 0.15 * l;
            // 茎の上の、葉の付け根（傾きの分だけ横へ）
            Z.set(0, h * at, 0).applyQuaternion(O.quaternion);
            const save = O.position.clone(), q = O.quaternion.clone();
            O.position.add(Z);
            qb.setFromAxisAngle(Zv, -(0.62 + 0.12 * l) - sway * 2);
            O.quaternion.copy(qa).multiply(qb);
            O.scale.set(i < 5 ? 0.85 : 0.62, Math.max(0.001, lk * (0.78 - 0.09 * l) * (r.h / 2.4)), 0.8);
            O.updateMatrix();
            leaves.setMatrixAt(i * LEAVES + l, O.matrix);
            O.position.copy(save); O.quaternion.copy(q);
          }
        });
        stems.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export default {
  act: 'katahaashi',
  info: { dur: DUR, season: 'natsu', stage: [597.7, -118.5, 124], reach: 7, clear: [[597.7, -118.5, 22]] },
  state, cam, hero, build,
};
