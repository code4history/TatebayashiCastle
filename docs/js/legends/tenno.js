// 城下町三町の天王祭（記録。『たてばやしの民俗』88〜92 頁ほか。docs/research/tenno-matsuri.md 景 10・tenno-minzoku-book.md）。
// 旧暦 6 月 7 日、竪町・谷越町・足利町の三天王の神輿が、市中を回って片町で落ち合い、行列を整えて、大手門から千貫門を通り、城内で拝礼した。神輿は下城して、町中を練り歩いた。
// 各町は、飾物を作り、演劇を催す山車（屋台）を引き回した。屋台の行列は、屋台を囲んで、若衆・手古舞・子供が並ぶ（目車町の屋台は弘化 2 年、塚場町の屋台は天保 11 年の箱書き）。
// 行列の内訳は明治 2 年の記録。町の中・城の中の道順は、記録に無い（道筋は、legend_routes.js の焼き込み）。
//
// 主役は 2 つ: 屋台（山車）と、神輿。7 つの場面でつなぐ（場面の替わり目は、カメラの切り替え。終わりの夕暮れだけ、暗転）:
//   1 片町・屋台（0〜6.3）    綱を引く若衆と子供、鉄棒を突く手古舞に先立たれて、目車町の屋台が、こちらへ寄って来て、手前を大きく通る。舞台で踊り子が扇を開いて舞い、締太鼓と笛が囃す
//   2 片町・神輿（〜11）      屋台の通ったあとの通りを、先頭の側から見通す。竪町の神輿が待つ所へ、谷越町の神輿が通りを上り、足利町の神輿が横町から出て、落ち合う。3 つを揉み上げ、行列が動き出す。奥から、塚場町の屋台
//   3 追手門（〜18）          門の前に停めた屋台が、囃子と舞を続ける。その向こうを、幟・太鼓・笠鉾・神輿が、門へ入って行く。門番は、脇へ下がって頭を下げる
//   4 内の門（〜22）          城の内から。櫓門の下を、神輿が抜けて来る
//   5 千貫橋（〜27）          堀の水面の近くから。3 つの神輿が、橋を渡って、千貫門へ
//   6 城内（〜35）            千貫門の櫓を背に。神輿を据え、担ぎ手が膝をつき、裃の城代が進み出て、深く礼をする
//   7 夕暮れの片町（〜45）    手前の屋台で、踊り子の扇が開く。回り込みながら引いていくと、2 台の屋台の間で、3 つの神輿を差し上げ、高張提灯を囲んで、見物人が輪になって踊る
import * as THREE from 'three';

import { advance, face, hold, lerp, pulse, rise, track, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { FigureMesh } from '../figure_mesh.js';
import { armorMount, dashi, kasaboko, mikoshi } from '../legend_props.js';
import { bySteps } from '../legend_kit.js';
import { ROUTES } from '../legend_routes.js';
import { act, place, rigFigure } from '../legend_rig.js';
import { makeBachi, makeNobori, makeTaiko, makeTakahari, makeTsuna, wearHachimaki, wearHanten } from '../legend_tools.js';
import { makeFue, makeKanabo, makeOgi, makeShimedaiko, wearOdoriko, wearTekomai, wearWakashu } from '../legend_matsuri.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;

// ---------------------------------------------------------------- 道筋と、並び
const O = [-190, -80]; // 舞台の原点（追手の外の門の前）。局所は x = 東・y = 北
const W = (x, y) => [x - O[0], y - O[1]]; // 町の座標（東・北）→ 局所
const TR = track(ROUTES.tenno.pts.map((p) => W(p[0], p[1])), { r: 0 }); // 神輿と人
const YT = track(ROUTES.tenno_yatai.pts.map((p) => W(p[0], p[1])), { r: 0 }); // 屋台（町の中。行列の道筋の、始めの 154 m と同じ線）
const GATE = ROUTES.tenno.marks; // 目印に着くまでの長さ: 外の門・内の門・丸戸張門・千貫橋・千貫門
// 先頭（幟）からの、後ろへの長さと、右へのずれ。道の上（ROAD）と、城内で止まるとき（HALL: 幟・笠鉾・太鼓が左右へ開き、神輿 3 つが、まん中に並ぶ）
const ROAD = { nobori: [0, 0], taiko: [2.6, 0], kasa: [5.4, 0], unit: [9.2, 15.2, 21.2] };
const HALL = { nobori: [0.6, -3.4], taiko: [6.0, 3.2], kasa: [4.4, -3.4], unit: [2.4, 8.4, 14.4] };
const TOWNS = [{ name: '竪', color: 0x233954 }, { name: '谷', color: 0x6a3226 }, { name: '足', color: 0x2f4a3a }]; // 竪町・谷越町・足利町（神輿）
const FLOATS = [{ name: '目車町', wear: {} }, { name: '塚場町', wear: { color: 0x98462e, line: 0xefe3c5, crest: '塚' } }]; // 屋台と、そろいの半纏
const pt = (s) => { const p = TR.at(s); return [p.x, p.y]; };
/** 道筋の上、先頭が L のとき、off だけ後ろ・右へ side の所。 */
const col = (L, off, side = 0) => { const p = TR.at(L - off); return { x: p.x + p.nx * side, y: p.y + p.ny * side, yaw: p.yaw }; };
/** 台（屋台・神輿の列）の向きに合わせて、前へ f・右へ r の所（向きは dyaw だけ回す）。 */
const rel = (b, f, r, dyaw = 0) => { const a = b.yaw * RAD; return { x: b.x + Math.sin(a) * f + Math.cos(a) * r, y: b.y + Math.cos(a) * f - Math.sin(a) * r, yaw: b.yaw + dyaw }; };
const idle = (p, o = {}) => ({ x: p.x, y: p.y, yaw: p.yaw, travel: 0, stride: 0, run: false, moving: false, ...o });

// ---------------------------------------------------------------- 場面の割り
const T = [0, 6.3, 11, 18, 22, 27, 35], DUR = 45; // 場面の始まりの時刻
const shotOf = (t) => { let k = 0; while (k < 6 && t >= T[k + 1]) k++; return k; };

// 屋台 2 台。目車町の 1 台めは、行列の前を行く: 片町の曲がり角を、綱で引かれて通り（場面 1）、追手門の前の広場に停まる（場面 3）。
// 塚場町の 2 台めは、行列のあとから、片町を上って来る（場面 2）。夕暮れの片町に、2 台がそろう（場面 7）
const V_YATAI = 1.3, Y0 = [132.5, 74 - 1.3 * T[1]]; // 引く速さ（m/s）・0 秒の位置（道筋の長さ）
const ROWS = [5, 3], ROW0 = 3.7, ROW_D = 1.2, SIDE = 0.4, SIDE_KID = 0.3; // 綱を引く列（2 人ずつ）: 列の数・屋台のまん中から 1 列めまで・列の間・綱からの左右（若衆・子供）
const CREW = ROWS.map((n, j) => Array.from({ length: n * 2 }, (_, i) => ({ row: i >> 1, side: i & 1 ? 1 : -1, kid: (i >> 1) >= n - (j ? 1 : 2) }))); // 綱の先のほうは、子供
const PARK = (() => { const p = TR.at(150); return { x: p.x + p.nx * 5.5, y: p.y + p.ny * 5.5, yaw: p.yaw - 8 }; })(); // 門前で停める所（道筋の右へ 5.5 m。堀端の柵との間の空き地）
// 夕暮れの片町（西の横町の口の前の、広い通り）。カメラの終わりの位置から見て、左の手前に目車町の屋台、まん中に神輿 3 つ（横に並んで、こちらを向く）、右の奥に塚場町の屋台。
// 手前の右で、見物人が、高張提灯を囲んで、輪になって踊る
const at = (x, y, yaw) => { const q = W(x, y); return { x: q[0], y: q[1], yaw }; };
const DUSK = {
  yatai: [at(-244.3, -135.5, 185), at(-230.7, -136.5, 248)],
  unit: [at(-238.2, -134.0, 225), at(-240.5, -131.7, 225), at(-235.9, -136.3, 225)], // 神輿（竪町・谷越町・足利町）
  odori: { c: W(-241.5, -140.6), r: 2.0, w: 0.21, who: [0, 2, 3, 4, 5, 7, 8] }, // 踊りの輪: まん中・半径・回る速さ（rad/s。反時計回り）・見物人の番号
  carry: W(-241.9, -136.6), kid: W(-240.9, -137.7), clap: W(-234.3, -138.6), // 子を肩車する人・跳ねる子・手を打つ人
  lanterns: [[-246.04, -135.35], [-241.5, -140.6], [-233.57, -135.94], [-232.37, -138.9], [-237.0, -130.5]].map(([x, y]) => W(x, y)), // 高張提灯: 手前の屋台の脇・踊りの輪のまん中・奥の屋台の前の両脇・神輿の後ろ
};
// 門前で、綱を置いて休む若衆と、神輿に手を打つ子供（屋台の向きで、前へ・右へ・向きのずれ・しぐさ）。CREW[0] の順（若衆 6・子供 4）。null は、出さない（三角形の数を抑える）
const REST = [[3.5, -0.8, -80, 'rest'], [4.7, 0.85, -95, 'rest'], [5.9, -0.8, -85, 'clap'], null, [7.4, -0.5, -75, 'wave'], null, [5.0, -2.3, -85, 'jump'], null, [7.1, -2.4, -80, 'clap'], null];
// 手古舞 2 人: 屋台の綱の先を、鉄棒を突いて行く。門前では、1 人が、屋台の脇に立つ
const TEKO_REST = [3.0, 2.1, -60];

// 神輿の行列
const L0 = 112; // 片町の辻で、行列が整う所（目車町の屋台は、先に通り過ぎている）
// 片町: 谷越町の神輿は、通りを南から上る。足利町の神輿は、西の横町から出て、列の後ろに付く
const join1 = walker({ at: pt(L0 - ROAD.unit[1] - 7.5), t: T[1] - 2.2 }, [{ go: [pt(L0 - ROAD.unit[1] - 4), pt(L0 - ROAD.unit[1])], speed: 2.0, r: 0 }, { mark: 'in' }]);
const join2 = walker({ at: W(-240.2, -140.7), t: T[1] - 4.6 }, [{ go: [pt(L0 - ROAD.unit[2] - 6), pt(L0 - ROAD.unit[2])], speed: 2.4, r: 2.7 }, { mark: 'in' }]);
const MEET = Math.max(join1.marks.in, join2.marks.in); // 3 つが落ち合う
const RAISE = MEET + 0.2, GO = RAISE + 0.95; // 揉み上げる・動き出す
const HALT = GATE['千貫門'] + 23.3; // 城内で、先頭が止まる所（千貫門の櫓が、うしろに見える所）
const V = [0, 1.55, 1.75, 1.75, 1.55, 1.55, 0]; // 場面ごとの、行列の速さ（m/s）
// 場面ごとの、始まりの先頭の位置。5 番め = 千貫橋は、先頭の神輿が橋のまん中にいる所から
const EXIT = GATE['内の門'] + 8.5; // 内の門（櫓門）の通り抜けの、城の内の側の口
const START = [L0, L0, 158.5, EXIT + 6.6, GATE['千貫橋'] + ROAD.unit[0], HALT - 3.2, HALT];
const ARRIVE = T[5] - 1 + 3.2 / V[5] + 0.45, SET = ARRIVE + 0.2; // 着く・神輿を据える
const LORD_GO = SET + 0.6; // 城代が進み出る
const lordWalk = walker({ at: pt(HALT + 3.0), yaw: TR.at(HALT).yaw + 180, t: T[5] }, [{ until: LORD_GO }, { go: [pt(HALT + 1.3)], speed: 0.9, r: 0 }, { mark: 'front' }]);
const BOW = lordWalk.marks.front + 0.2;
/** 場面 k の、先頭の位置（場面の外の時刻でも、その場面の進み方で延ばす）。 */
const leadOf = (k, t) => (k <= 1 ? L0 + advance(t, GO, V[1]) : k === 5 ? START[5] + advance(t, T[5] - 1, V[5], HALT - START[5]) : k === 6 ? HALT : START[k] + V[k] * (t - T[k]));
/** 門をくぐるときの、竿（幟・笠鉾）の傾き（0〜1）: 冠木の手前で前へ倒し、抜けたら立てる。 */
const dip = (s) => Math.max(...[GATE['外の門'], GATE['内の門'], GATE['千貫門']].map((g) => hold(s, g - 6, g - 2.2, g + 2.2, g + 5.5)));
/** 夕暮れの差し上げ（0〜1）: 2 度、差し上げては下ろし、3 度めは、差し上げたまま終わる。 */
const UPS = [3.0, 5.3, 7.5].map((d) => T[6] + d);
const up7 = (t) => Math.max(hold(t, UPS[0], UPS[0] + 0.3, UPS[0] + 1.1, UPS[0] + 1.5), hold(t, UPS[1], UPS[1] + 0.3, UPS[1] + 1.1, UPS[1] + 1.5), rise(t, UPS[2], UPS[2] + 0.35));
/** 差し上げる前に、膝を落として、沈み込む（0〜1）。 */
const sink = (t, starts) => Math.max(...starts.map((r) => hold(t, r - 0.45, r - 0.18, r - 0.02, r + 0.12)));

// 門番（2 人）: 行列が近づくと、棒を引いて、脇へ下がり、頭を下げる。場面 3 は外の門の外、場面 4 は内の門の内
const guardAt = (inner, sgn, aside) => { const p = TR.at(inner ? GATE['内の門'] + 9.5 : GATE['外の門'] - 5.5), d = aside ? 2.6 : 1.15; return [p.x + p.nx * sgn * d, p.y + p.ny * sgn * d, p.yaw]; };
const guardWalk = [-1, 1].map((sgn) => [2, 3].map((k) => {
  const inner = k === 3, a = guardAt(inner, sgn, false), b = guardAt(inner, sgn, true);
  const t0 = T[k] - (inner ? 4.4 : 1.9); // 外の門は、場面の始めに、脇へ歩いている。内の門は、場面の始まりには、もう頭を下げている
  return walker({ at: [a[0], a[1]], yaw: a[2] + 180, t: t0 }, [{ until: t0 + 0.35 + 0.2 * (sgn > 0) }, { go: [[b[0], b[1]]], speed: 1.4, r: 0.1 }, { face: [2 * a[0] - b[0], 2 * a[1] - b[1]] }, { mark: 'aside' }]);
}));

// 見物人（11 人と、肩車の子）の立つ所と、しぐさ。場面 1（屋台の通る曲がり角: 道筋の長さ・右へのずれ）・場面 2（片町の辻）。夕暮れは、DUSK の輪。null は、出さない
// 役の順: 女・町人（肩車）・手代・娘・町人・女・子供（跳ねる）・町人・女・手代・娘
const CROWD_ROLES = ['onna', 'chonin', 'tedai', 'musume', 'chonin', 'onna', 'kodomo', 'chonin', 'onna', 'tedai', 'musume'];
const SPOTS = [
  [[134.0, -4.6, 'clap'], [139.4, -4.4, 'carry'], [145.4, -4.4, 'point'], [142.2, -4.8, 'clap'], [136.6, -5.0, 'wave'], [148.4, -4.9, 'clap'], [151.4, -4.5, 'jump'], [135.2, 4.2, 'clap'], [138.2, 3.9, 'wave'], [131.2, -4.7, 'clap'], [128.4, -4.9, 'wave']]
    .map((m) => { const p = TR.at(m[0]); return { at: [p.x + p.nx * m[1], p.y + p.ny * m[1]], does: m[2] }; }),
  [[-234.3, -126.4, 'clap'], [-234.8, -128.4, 'carry'], [-235.2, -131.3, 'point'], [-234.0, -123.9, 'clap'], [-220.9, -122.6, 'wave'], [-222.6, -137.4, 'clap'], [-222.0, -139.2, 'jump'], [-234.9, -120.9, 'wave'], [-236.0, -134.2, 'clap'], null, null]
    .map((m) => m && { at: W(m[0], m[1]), does: m[2] }),
];
/** 夕暮れの見物人: 輪になって、踊りながら回る人・子を肩車する人・跳ねる子。 */
const duskCrowd = (t) => CROWD_ROLES.map((_, i) => {
  const o = DUSK.odori, n = o.who.indexOf(i), u = t - T[6];
  if (n >= 0) { const th = n * TAU / o.who.length - o.w * u; return { at: [o.c[0] + o.r * Math.sin(th), o.c[1] + o.r * Math.cos(th)], yaw: th / RAD - 90, does: 'ring', travel: o.r * o.w * u + 0.4 * n }; }
  return i === 1 ? { at: DUSK.carry, does: 'carry' } : i === 6 ? { at: DUSK.kid, does: 'jump' } : i === 9 ? { at: DUSK.clap, does: 'clap' } : null;
});

function state(t) {
  const k = shotOf(t), L = leadOf(k, t), dusk = k === 6;
  const waiting = k === 1 && t < GO, moving = k === 1 ? t > GO : k === 5 ? t < ARRIVE : k >= 2 && k <= 4;
  const jog = waiting || dusk; // その場で、足踏み
  const F = k === 5 ? HALL : ROAD; // 並び
  const beat = t * 2.2; // 太鼓と、神輿を揉む拍子（毎秒 2.2 打）
  const walk = (p, off) => ({ x: p.x, y: p.y, yaw: p.yaw, travel: jog ? 0.95 * t + off : L - off, stride: jog ? 0.45 : moving ? 1 : 0, run: false, moving: moving && !waiting });
  // 神輿 3 つ
  const raise = hold(t, RAISE, RAISE + 0.3, RAISE + 0.75, RAISE + 1.1); // 片町で、揉み上げる
  const down = rise(t, SET, SET + 1.0) * (k === 5 ? 1 : 0); // 城内で、据える
  const bowed = k === 5 ? rise(t, BOW, BOW + 0.9) : 0;
  const units = [0, 1, 2].map((i) => {
    if (dusk) { const d = 0.15 * [1, 0, 2][i]; return { c: DUSK.unit[i], travel: 0.95 * t + i, stride: 0.45, lift: up7(t - d), sink: sink(t - d, UPS), top: 0.22, down: 0, shake: 1.4 }; } // その場で揉み、左から順に、沈んでから差し上げる
    let c, tv, st;
    const j = i === 1 ? join1 : i === 2 ? join2 : null;
    if (k <= 1 && j && t < j.marks.in) { const s = j(t); c = { x: s.x, y: s.y, yaw: s.yaw }; tv = s.travel; st = s.stride; } else { c = col(L, F.unit[i]); const w = walk(c, F.unit[i]); tv = w.travel; st = w.stride; }
    const mill = waiting && !(j && t < j.marks.in) ? 1 : 0; // 待つあいだは、足踏みで揉む
    return { c, travel: tv, stride: st, lift: raise, sink: k === 1 ? sink(t, [RAISE]) : 0, top: 0.2, down, shake: (mill ? 1.25 : 0.7) * (1 - down) };
  });
  const slot = (key) => col(L, F[key][0], F[key][1]);
  // 屋台 2 台と、綱を引く人・手古舞
  const yatai = [0, 1].map((j) => {
    const on = dusk || (j ? k === 1 : k === 0 || k === 2);
    if (on && (j ? k === 1 : k === 0)) { // 綱で引かれて、道筋を行く
      const s = Y0[j] + V_YATAI * t, p = YT.at(s);
      const crew = CREW[j].map((m, i) => { const q = TR.at(s + ROW0 + ROW_D * m.row), sd = (m.kid ? SIDE_KID : SIDE) * m.side; return { on: true, does: 'pull', x: q.x + q.nx * sd, y: q.y + q.ny * sd, yaw: q.yaw, travel: s + 0.37 * m.row + 0.45 * (i & 1), stride: 0.85, run: false, moving: true }; });
      return { on, x: p.x, y: p.y, yaw: p.yaw, s, roll: s, crew };
    }
    const b = dusk ? DUSK.yatai[j] : PARK;
    const crew = CREW[j].map((m, i) => {
      const q = !dusk && on ? REST[i] : null;
      return q ? { on: true, does: q[3], ...idle(rel(b, q[0], q[1], q[2])) } : { on: false, does: 'rest', ...idle(b) };
    });
    return { on, x: b.x, y: b.y, yaw: b.yaw, s: null, roll: 0, crew };
  });
  const y0 = yatai[0];
  const teko = [0, 1].map((i) => {
    if (k === 0) { const s = y0.s + ROW0 + ROW_D * (ROWS[0] - 1) + 2.3 + 0.5 * i, q = TR.at(s), sd = i ? 1.25 : -1.25; return { on: true, x: q.x + q.nx * sd, y: q.y + q.ny * sd, yaw: q.yaw, travel: s, stride: 0.8, run: false, moving: true }; }
    if (k === 2) return { on: !i, ...idle(rel(PARK, ...TEKO_REST)) };
    return { on: false, ...idle(PARK) };
  });
  // 門番
  const gk = k >= 3 ? 1 : 0;
  const guards = [0, 1].map((i) => { const w = guardWalk[i][gk]; return { s: w(t), bow: rise(t, w.marks.aside, w.marks.aside + 0.6), draw: rise(t, w.marks.aside - 1.2, w.marks.aside - 0.7) }; });
  return {
    fade: hold(t, 0, 1.0, DUR - 1.3, DUR), veil: hold(t, T[6] - 0.7, T[6] - 0.12, T[6] + 0.12, T[6] + 0.75), // 城内から、夕暮れの町へは、暗転
    sky: { dusk: 0.9 * rise(t, T[6] - 0.1, T[6] + 0.1) },
    t, k, L, moving, waiting, beat, bowed, dusk,
    march: k >= 1, flags: k >= 1 && !dusk, // 神輿が、出ている・幟と太鼓と笠鉾が、出ている（夕暮れは、神輿だけ）
    nobori: { s: walk(slot('nobori'), 0), tilt: dip(L - F.nobori[0]) },
    taiko: { c: slot('taiko'), men: [-0.97, 0.97].map((z, i) => walk(col(L, F.taiko[0] + z, F.taiko[1] - 0.18), F.taiko[0] + z + 0.4 * i)), drummer: walk(col(L, F.taiko[0] + 0.05, F.taiko[1] - 0.86), F.taiko[0] + 0.7),
      hit: pulse((beat % 1 + 1) % 1, 0.5, 0.42) * (k === 5 && t > ARRIVE ? 0 : 1) },
    kasa: { s: walk(slot('kasa'), F.kasa[0] + 0.2), tilt: dip(L - F.kasa[0]) },
    units, yatai, teko,
    guards, guardOn: k === 2 || k === 3,
    // 城代: 待つ → 神輿が据えられると、進み出て、深く礼。供の侍も、礼
    lords: { on: k === 5, s: lordWalk(Math.max(t, T[5])), bow: bowed },
    crowd: { on: k <= 1 || dusk, spots: dusk ? duskCrowd(t) : SPOTS[k] || SPOTS[1], cheer: dusk ? 0.5 + 0.5 * up7(t) : k === 1 ? 0.5 + 0.5 * raise : 0.7 },
    lamp: dusk ? rise(t, T[6] - 0.1, T[6] + 0.1) : 0, // 夕暮れの灯り（高張提灯と、屋台の前）
  };
}

// ---------------------------------------------------------------- カメラ
/** 場面 k の行列の、先頭から off 後ろの点を追う。 */
const follow = (k, off, h) => (t) => { const p = TR.at(leadOf(k, t) - off); return [p.x, p.y, h]; };
const exit = TR.at(EXIT + 0.5), hall = TR.at(HALT + 0.3), front = TR.at(HALT - 0.6);
const turnA = W(-207.5, -96.6), turnB = W(-205.5, -95.9), gateA = W(-191.75, -91.7), gateB = W(-190.8, -90.5);
const lineA = pt(L0 - 11), stage7 = rel(DUSK.yatai[0], 1.3, 0), wide7 = W(-240.2, -135.2);
const cam = shots([
  // 1 片町・屋台: 曲がり角の外から。屋台が、こちらへ寄って来て、手前を大きく通る。綱を引く人は、右へ抜ける
  { t: 0, at: [turnA[0], turnA[1], 1.7], dist: 10.5, az: 88, el: 2, lens: 1.2 },
  { t: T[1] - 0.05, at: [turnB[0], turnB[1], 1.9], dist: 8.7, az: 91, el: 0, lens: 1.5 },
  // 2 片町・神輿: 行列の先頭の側、堀端の少し高い所から、通りを見通す。手前から、幟・太鼓・笠鉾・神輿 3 つ。奥から、2 台めの屋台
  { t: T[1], cut: true, at: [lineA[0] - 1.6, lineA[1] - 0.4, 1.7], dist: 21, az: 41, el: 7, lens: 1.75 },
  { t: GO, at: [lineA[0] - 1.4, lineA[1], 1.7], dist: 20, az: 40, el: 6.5, lens: 1.85 },
  { t: T[2] - 0.05, at: [lineA[0] - 1.2, lineA[1] + 0.6, 1.7], dist: 19.5, az: 39, el: 6, lens: 1.9 },
  // 3 追手門: 停めた屋台の舞台を手前に、その向こうを、行列が門へ
  { t: T[2], cut: true, at: [gateA[0], gateA[1], 2.0], dist: 10, az: 158, el: 3, lens: 1.4 },
  { t: T[3] - 0.05, at: [gateB[0], gateB[1], 2.0], dist: 10, az: 163, el: 3, lens: 1.45 },
  // 4 内の門: 城の内から。櫓門の口を、神輿が抜けて来る
  { t: T[3], cut: true, at: [exit.x, exit.y, 1.7], dist: 12, az: 126, el: 3, lens: 1.3 },
  { t: T[4] - 0.05, at: [exit.x + 1.2, exit.y - 0.2, 1.6], dist: 11, az: 132, el: 3, lens: 1.4 },
  // 5 千貫橋: 堀の水面の近くから、見上げる。まん中の神輿を追う
  { t: T[4], cut: true, at: follow(4, ROAD.unit[1] - 3, 1.2), dist: 19, az: 116, el: -13, lens: 1.6 },
  { t: T[5] - 0.05, at: follow(4, ROAD.unit[1] - 1, 1.2), dist: 18, az: 122, el: -13, lens: 1.7 },
  // 6 城内: 千貫門の櫓を背に、神輿と、迎える城代
  { t: T[5], cut: true, at: [hall.x, hall.y, 1.25], dist: 7.4, az: 207, el: 4, lens: 1.6 },
  { t: SET + 0.8, at: [front.x, front.y, 1.1], dist: 6.6, az: 207, el: 4, lens: 1.7 },
  { t: T[6] - 0.05, at: [front.x, front.y, 1.05], dist: 6.2, az: 203, el: 5, lens: 1.8 },
  // 7 夕暮れの片町: 手前の屋台の、踊り子の扇から。ゆっくり回り込みながら引いて、練る神輿・奥の屋台・踊りの輪まで
  { t: T[6], cut: true, at: [stage7.x, stage7.y, 2.5], dist: 6.8, az: 232, el: 2, lens: 1.7 },
  { t: T[6] + 2.6, at: [stage7.x, stage7.y, 2.5], dist: 7.1, az: 229, el: 2.5, lens: 1.62 },
  { t: DUR - 1.0, at: [wide7[0], wide7[1], 2.0], dist: 10.8, az: 223, el: 4, lens: 1.25 },
  { t: DUR, at: [wide7[0], wide7[1], 2.0], dist: 11.1, az: 222, el: 4, lens: 1.23 },
]);

function hero(t) {
  const k = shotOf(t), L = leadOf(k, t);
  if (k === 0 || k === 2) { const y = state(t).yatai[0], p = rel(y, 1.2, 0); return { at: [p.x, p.y, 2.3] }; }
  if (k === 1 && t < GO) { const p = TR.at(L0 - ROAD.unit[0]); return { at: [p.x, p.y, 1.6] }; }
  if (k === 5) { const p = TR.at(HALT - 1.4 + 1.6 * rise(t, LORD_GO, BOW)); return { at: [p.x, p.y, 1.2] }; } // 据えるまでは神輿・礼のときは、神輿と城代の間
  if (k === 6) { const u = rise(t, T[6] + 2.6, DUR - 1); return { at: [lerp(stage7.x, wide7[0], u), lerp(stage7.y, wide7[1], u), 2.2] }; }
  const p = TR.at(L - (k === 4 ? ROAD.unit[1] : ROAD.unit[0]));
  return { at: [p.x, p.y, 1.5] };
}

// ---------------------------------------------------------------- 形
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CARRY_Y = 1.52, REST_Y = 0.22; // 神輿の高さ: 肩に担ぐ・据えたとき
const BEARERS = [-1, 1].flatMap((sx) => [1.4, -1.4].map((fz) => ({ sx, fz }))); // 担ぎ手 4 人（棒の前後の端・左右）

/** 六尺棒（門番）。足もとが原点。 */
function makeStaff() {
  const m = new FigureMesh(true);
  m.rod(0x6b4a2c, [0, 0, 0], [0, 1.82, 0], 0.017, 0.015, 6);
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  g.userData.grips = [{ name: 'right', p: V3(0, 1.05, 0), axis: V3(0, 1, 0), hold: 'fist' }];
  return g;
}
/** 裃の肩衣（体に付いて動く）。 */
function wearKataginu(f, color = 0x6f8194) {
  const m = new FigureMesh(true);
  for (const s of [-1, 1]) {
    m.strip(color, [[[s * 0.05, 1.36, 0.1], [s * 0.05, 1.37, -0.1]], [[s * 0.33, 1.3, 0.09], [s * 0.34, 1.31, -0.12]]]);
    m.strip(color, [[[s * 0.05, 1.36, 0.1], [s * 0.33, 1.3, 0.09]], [[s * 0.045, 0.96, 0.145], [s * 0.12, 0.96, 0.15]]]);
    m.strip(color, [[[s * 0.05, 1.37, -0.1], [s * 0.34, 1.31, -0.12]], [[s * 0.03, 0.98, -0.14], [s * 0.2, 0.98, -0.15]]]);
  }
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.scale.setScalar(f.spec.h);
  const mount = new THREE.Group();
  mount.add(mesh);
  const follow2 = armorMount(f.mesh.geometry, 'body', 0, mount);
  const set = f.set;
  f.set = (motion) => { set(motion); follow2?.(); };
  f.group.add(mount);
}
/** 頭に付いて動く台（笛を、口もとに付ける）。 */
function headMount(f) {
  const mount = new THREE.Group();
  const follow2 = armorMount(f.mesh.geometry, 'head', 0, mount);
  const set = f.set;
  f.set = (motion) => { set(motion); follow2?.(); };
  f.group.add(mount);
  return mount;
}

/** 形を組み立てる。人が 80 人いるので、yield の所で区切って、何こまかに分けて作れるようにする（legend.js の prepare）。 */
const build = bySteps(function* () {
  const g = new THREE.Group();
  const fig = (role, id, seed, label, o = {}) => { const f = rigFigure({ role, id, seed: seed % 6, detail: false, ...o }); f.group.userData.label = label; g.add(f.group); return f; };
  const dress = (cloth, fabric = 0, obi = 0x26282c) => ({ key: `tenno${cloth}/${fabric}`, cloth, fabric, tint: null, gain: 1, obi });
  // ---- 神輿の行列
  // 幟（先頭）
  const noboriMan = fig('chonin', 201, 1, '幟持', { dress: dress(0x2a3550) });
  wearHachimaki(noboriMan);
  const nobori = makeNobori({ text: '天王', color: 0x243859 });
  nobori.group.userData.touch = true; // 布が、門の柱をかすめる
  noboriMan.group.add(nobori.group);
  // 吊り太鼓（2 人で担ぎ、1 人が脇から打つ）
  const taiko = makeTaiko();
  taiko.userData.label = '太鼓';
  g.add(taiko);
  const tmen = [0, 1].map((i) => fig('chugen', 211 + i, i + 3, `太鼓持${i + 1}`));
  const drummer = fig('chonin', 214, 5, '太鼓打ち', { dress: dress(0x3d4b52) });
  wearHachimaki(drummer);
  const bachi = makeBachi();
  // 笠鉾
  const kasaMan = fig('chonin', 221, 2, '笠鉾持', { dress: dress(0x2a3550) });
  const kasa = kasaboko(0x8f2a2a);
  kasa.userData.touch = true;
  kasaMan.group.add(kasa);
  // 神輿 3 つと、担ぎ手（町ごとに、揃いの半纏）
  const units = [];
  for (const [i, town] of TOWNS.entries()) {
    yield;
    const mk = mikoshi();
    mk.userData.label = `${town.name}町の神輿`;
    mk.userData.touch = true;
    g.add(mk);
    const men = BEARERS.map((b, j) => {
      const f = fig('chonin', 230 + i * 10 + j, i * 2 + j, `${town.name}町の担ぎ手${j + 1}`, { dress: dress(0x2a3550) });
      wearHanten(f, { color: town.color, crest: town.name });
      wearHachimaki(f);
      f.group.userData.sidestep = true; // 差し上げるとき、棒の真下へ、横に 1 歩入る
      return f;
    });
    units.push({ mk, men });
  }
  // ---- 屋台 2 台: 綱・綱を引く若衆と子供・舞台の踊り子と囃子方（1 台めは締太鼓と笛、2 台めは締太鼓）
  const floats = [];
  for (const [j, town] of FLOATS.entries()) {
    yield;
    const cart = dashi({ variant: j });
    yield;
    cart.userData.label = `${town.name}の屋台`;
    cart.userData.touch = true;
    const rope = makeTsuna({ n: j ? 26 : 34 });
    rope.mesh.userData.label = '綱';
    rope.mesh.userData.touch = true;
    g.add(cart, rope.mesh);
    const crew = [];
    for (const [i, m] of CREW[j].entries()) {
      const f = fig(m.kid ? 'kodomo' : 'chugen', 400 + j * 20 + i, i + j, `${town.name}の${m.kid ? '子供' : '若衆'}${i + 1}`, { detail: !j && (i === 3 || i === 5) }); // 1 台めの綱を引く人のうち、カメラのすぐ前を通る 2 人だけを、細かい形にする（全員にすると、三角形が 9 万を超える）
      wearWakashu(f, town.wear);
      crew.push(f);
      yield;
    }
    const dancer = fig('musume', 440 + j, 1 + j * 2, `${town.name}の踊り子`, { detail: !j, dress: dress(j ? 0xd9c9a0 : 0x7fb3b8, 10, 0xc48c3f) });
    wearOdoriko(dancer);
    dancer.group.userData.air = true; // 屋台の舞台の上
    const fan = makeOgi({ open: 0 });
    dancer.group.add(fan.group);
    let beater = null, sticks = null, piper = null, fue = null; // 囃子方は、手前に来る 1 台めだけ
    if (!j) {
      beater = fig('chonin', 450, 4, `${town.name}の締太鼓`);
      wearWakashu(beater, town.wear);
      beater.group.userData.air = true;
      const drum = makeShimedaiko();
      drum.position.set(0, 0, 0.44);
      beater.group.add(drum);
      sticks = [makeBachi(), makeBachi()];
      piper = fig('chonin', 460, 3, `${town.name}の笛`);
      wearWakashu(piper, town.wear);
      piper.group.userData.air = true;
      fue = makeFue();
      fue.position.set(0, 1.44 * piper.spec.h, 0.125 * piper.spec.h + 0.014);
      headMount(piper).add(fue);
    }
    floats.push({ cart, rope, crew, dancer, fan, beater, sticks, piper, fue });
  }
  yield;
  // 手古舞 2 人（鉄棒と扇）
  const tekos = [0, 1].map((i) => {
    const f = fig('chugen', 470 + i, 2 + i, `手古舞${i + 1}`, { look: { hair: 'chigo', h: 0.92 }, detail: true });
    wearTekomai(f);
    const kanabo = makeKanabo(), fan = makeOgi({ open: 1 });
    f.group.add(kanabo, fan.group);
    return { f, kanabo, fan };
  });
  // 夕暮れの高張提灯
  yield;
  const lanterns = DUSK.lanterns.map((_, i) => { const o = makeTakahari({ text: '天王' }); o.userData.label = `高張提灯${i + 1}`; g.add(o); return o; });
  // 門番 2 人（六尺棒）
  const guards = [0, 1].map((i) => { const f = fig('bannin', 281 + i, i + 1, `門番${i + 1}`); const staff = makeStaff(); f.group.add(staff); return { f, staff }; });
  // 城代（裃）と、供の侍
  const lords = [0, 1, 2].map((i) => { const f = fig('bushi', 291 + i, i + 2, i ? `供の侍${i}` : '城代', { detail: true }); if (!i) wearKataginu(f); return f; });
  // 見物人。肩車の子
  const crowd = [];
  for (const [i, role] of CROWD_ROLES.entries()) {
    crowd.push(fig(role, 301 + i * 3, i + 1, `見物人${i + 1}`));
    if (i % 3 === 2) yield;
  }
  const child = fig('kodomo', 340, 3, '肩車の子');
  child.group.userData.air = child.group.userData.close = true;
  crowd[6].group.userData.air = true; // 跳ねる子

  const pts = Array.from({ length: 8 }, () => new THREE.Vector3()), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
  const show = (f, on) => { f.group.visible = on; return on; };
  const palm = (side, x, y, z, w = 1) => ({ p: [side * x, y, z], hold: 'flat', axis: [0, 1, 0], n: [0, 0, -1], w });
  /** 見物人・休む若衆のしぐさ（手を打つ・指さす・手を振る・跳ねる・踊る・しゃがんで休む）。 */
  const gesture = (f, does, ph, cheer) => {
    const h = f.spec.h, open = 0.5 + 0.5 * Math.sin(ph), sw = Math.sin(ph * 0.5);
    if (does === 'clap') return { hands: { R: { p: [(-0.02 - 0.1 * open) * h, 1.16 * h, 0.3 * h], hold: 'flat', axis: [0, 0.6, 1], n: [-1, 0, 0] }, L: { p: [(0.02 + 0.1 * open) * h, 1.16 * h, 0.3 * h], hold: 'flat', axis: [0, 0.6, 1], n: [1, 0, 0] } }, stoop: -0.04 * cheer };
    if (does === 'point') return { hands: { R: { p: [-0.2 * h, 1.3 * h, 0.52 * h], hold: 'flat', axis: [0, 1, 0], n: [-1, 0, 0] } } };
    if (does === 'wave') return { hands: { R: palm(-1, (0.26 + 0.1 * Math.sin(ph)) * h, 1.62 * h, 0.14 * h) } };
    if (does === 'carry') return { hands: { R: { p: [-0.15, 1.3, 0.13], axis: [0, 0.2, 1] }, L: { p: [0.15, 1.3, 0.13], axis: [0, 0.2, 1] } } }; // 肩の子の、両足を持つ
    if (does === 'jump') return { hands: { R: palm(-1, 0.2 * h, (1.2 + 0.2 * cheer) * h, 0.16 * h), L: palm(1, 0.2 * h, (1.2 + 0.2 * cheer) * h, 0.16 * h) } };
    if (does === 'dance') return { hands: { R: palm(-1, (0.3 + 0.1 * sw) * h, (1.5 + 0.16 * sw) * h, 0.2 * h), L: palm(1, (0.3 - 0.1 * sw) * h, (1.5 - 0.16 * sw) * h, 0.2 * h) }, look: 0.25 * sw, stoop: -0.03 };
    return { stance: 'crouch', depth: 0.75, stoop: 0.12 }; // rest
  };
  /** 立つ人を置いて、しぐさをさせる。踊る・跳ねる人は、その場で足を踏み、向きを振る。 */
  const stand = (f, s, does, c, i, cheer, fresh = true) => {
    const ph = c.t * 4.4 + i * 1.7, dance = does === 'dance';
    const hop = does === 'jump' ? 0.1 * cheer * Math.abs(Math.sin(c.t * 5.2 + i)) : 0;
    c.put(f.group, s.x, s.y, hop, s.yaw + (dance ? 16 * Math.sin(ph * 0.5) : 0), true);
    if (fresh) f.set({ travel: dance ? c.t * 0.9 + i : 0, stride: dance ? 0.4 : 0, run: false, ...gesture(f, does, ph, cheer) });
  };

  return {
    group: g,
    look: (name) => (name === 'yatai' ? floats[0].cart : name === 'yatai2' ? floats[1].cart : name === 'dancer' ? floats[0].dancer.group : name === 'teko' ? tekos[0].f.group : name === 'taiko' ? taiko : name === 'guard' ? guards[0].f.group : name === 'lord' ? lords[0].group : name === 'crowd' ? crowd[1].group : units[name === 'mk2' ? 1 : 0].mk).getWorldPosition(new THREE.Vector3()),
    update(st, c) {
      const ms = c.ms, wob = (ph) => Math.sin(st.beat * TAU + ph), still = !st.moving && !st.waiting && !st.dusk, b = st.bowed, on = st.march, flags = st.flags, k = st.k;
      // 遠くの人・動きの小さい人は、姿勢の計算を間引く（毎秒 hz 回。置く所と向きは、毎こま）。計算は時刻だけで決まるので、どのこまから見ても、同じ姿になる
      const due = (f, hz) => {
        const u = f.group.userData;
        if (!hz) { u.tick = -1; return true; }
        const q = k * 65536 + Math.floor(c.t * hz + 1e-4);
        if (u.tick === q) return false;
        u.tick = q;
        return true;
      };
      const calm = k === 5 && st.t > SET + 1.3 && !(st.t > BOW - 0.15 && st.t < BOW + 1.1); // 城内で、据えたあと、礼の前後のほかは、じっとしている
      // 音の出るしぐさ（手を打つ・鉄棒を突く）は、間引くと、絵が音より遅れて見えるので、30 分の 1 秒より粗くしない
      const HZ = { bearer: calm ? 6 : [0, 15, 20, 0, 0, 0, 15][k], crew: [0, 15, 12, 0, 0, 0, 0][k], dancer2: 15, piper: 10, crowd: [20, 12, 0, 0, 0, 0, 0][k], child: 12, clap: 30 };
      // ---- 幟: 握る所（竿の 1 m）を軸に、門では前へ倒す
      if (show(noboriMan, flags)) {
        const d = st.nobori, th = 0.07 + 0.85 * d.tilt;
        place(noboriMan, d.s, c);
        nobori.group.position.set(-0.03, 0.14 + 1.0 * (1 - Math.cos(th)), 0.27 - 1.0 * Math.sin(th));
        nobori.group.rotation.set(th, 0, 0);
        nobori.set(ms, 0.8);
        act(noboriMan, d.s, { hands: noboriMan.grab(nobori.group, { R: 'right', L: 'left' }), stoop: 0.12 * d.tilt, nod: 0.7 * b, bow: 0.6 * b });
      }
      // ---- 太鼓
      {
        const d = st.taiko;
        taiko.visible = flags;
        tmen.forEach((f) => show(f, flags));
        if (show(drummer, flags)) {
          c.put(taiko, d.c.x, d.c.y, 1.4 + (still ? 0 : 0.02 * wob(0)), d.c.yaw, true);
          d.men.forEach((s, i) => { place(tmen[i], s, c); act(tmen[i], s, { hands: tmen[i].grab(taiko, i ? { R: 'b.left' } : { R: 'a.left' }), nod: 0.7 * b }); });
          place(drummer, d.drummer, c);
          // 右手の撥を、横の皮へ振る
          act(drummer, d.drummer, { hands: { R: { p: [-0.32 - 0.2 * d.hit, 0.98 + 0.1 * (1 - d.hit), 0.16], axis: [-0.9, 0.35, 0.1], w: 1 } }, look: -0.5 * (1 - b), nod: 0.7 * b, bow: 0.6 * b });
          drummer.carry(bachi, 'R');
        }
      }
      // ---- 笠鉾
      if (show(kasaMan, flags)) {
        const d = st.kasa, th = 0.05 + 0.82 * d.tilt;
        place(kasaMan, d.s, c);
        kasa.position.set(0, 0.16 + 1.04 * (1 - Math.cos(th)), 0.26 - 1.04 * Math.sin(th));
        kasa.rotation.set(th, 0, still ? 0 : 0.03 * wob(1));
        if (kasa.userData.fringe) kasa.userData.fringe.rotation.z = 0.05 * wob(0.5);
        act(kasaMan, d.s, { hands: kasaMan.grab(kasa, { R: 'right', L: 'left' }), stoop: 0.14 * d.tilt, nod: 0.7 * b });
      }
      // ---- 神輿: 拍子に合わせて、上下に揉み、左右に揺する。担ぎ手は、膝で拍子を取る
      st.units.forEach((u, i) => {
        const { mk, men } = units[i];
        mk.visible = on;
        men.forEach((f) => show(f, on));
        if (!on) return;
        const a = u.c.yaw * RAD, fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
        const bob = u.shake * (0.06 * Math.abs(wob(i)) + 0.02) * (1 - 0.6 * u.lift), h = lerp(CARRY_Y + bob + u.top * u.lift - 0.11 * u.sink, REST_Y, u.down);
        c.put(mk, u.c.x, u.c.y, h, u.c.yaw, true);
        mk.rotation.z = u.shake * 0.06 * wob(i + 0.4);
        mk.rotation.x = u.shake * 0.03 * wob(i + 1.3);
        if (mk.userData.hoju) mk.userData.hoju.rotation.z = 0.2 * u.shake * wob(i + 2);
        BEARERS.forEach((q, j) => {
          const f = men[j], side = -q.sx * (0.74 - 0.19 * u.lift); // 棒の外に立つ（神輿の +x は左）。差し上げるときは、棒の真下へ入る
          const s = { x: u.c.x + fx * q.fz + rx * side, y: u.c.y + fy * q.fz + ry * side, yaw: u.c.yaw, travel: u.travel + j * 0.31, stride: u.stride, run: false, moving: u.stride > 0.5 };
          place(f, s, c);
          if (!due(f, HZ.bearer)) return;
          // 棒に近いほうの手を、肩の前で棒に添える。揉み上げるときと、据えるときは、両手。据えたら、手を放して、膝をつく
          const near = q.sx < 0 ? 'L' : 'R', far = q.sx < 0 ? 'R' : 'L', both = Math.max(u.lift, u.down), keep = 1 - rise(u.down, 0.55, 0.8);
          const grip = (dz) => ({ p: V3(q.sx * 0.55, -0.15, q.fz + dz), axis: V3(0, 0, 1) });
          const hands = f.grab(mk, { [near]: grip(lerp(0.26, 0.13, u.lift)), [far]: grip(lerp(0.1, -0.13, u.lift)) }, { [near]: keep, [far]: both * keep });
          act(f, s, { hands, drop: 0.045 * u.shake * (1 + wob(i)) * (1 - u.lift) * (1 - u.sink) + 0.11 * u.sink, stance: u.down > 0.01 ? 'crouch' : undefined, depth: 0.85 * u.down, stoop: 0.2 * u.down + 0.25 * b - 0.05 * u.lift, nod: 0.3 * u.down + 0.6 * b - 0.3 * u.lift });
        });
      });
      // ---- 屋台: 綱で引かれて進む・停まって囃す。舞台では、踊り子が扇を開いて舞い、締太鼓と笛が囃す
      st.yatai.forEach((y, j) => {
        const F = floats[j], { cart, rope, dancer, fan, beater, sticks, piper } = F;
        cart.visible = y.on;
        show(dancer, y.on);
        if (beater) { show(beater, y.on); show(piper, y.on); }
        F.crew.forEach((f, i) => show(f, y.on && y.crew[i].on));
        if (!y.on) { rope.mesh.visible = false; return; }
        c.put(cart, y.x, y.y, 0, y.yaw, true);
        for (const w of cart.userData.wheels) w.rotation.x = (y.roll / 0.5) % TAU;
        const deck = cart.userData.deckY, tt = (st.dusk ? c.t - T[6] - 0.55 - 2.9 / 4 : c.t) + 1.3 * j; // 夕暮れは、幕が開くと、低い所から扇を上げ始める
        // 踊り子: 扇を、低い所から頭の上へ、開きながら上げ、体を返して、下ろす。花笠が揺れる
        {
          const ph = tt * TAU / 2.9, up = 0.5 + 0.5 * Math.sin(ph), sway = Math.sin(ph), p = rel(y, 1.3 + 0.22 * Math.sin(ph * 0.5), 0.15 + 0.3 * Math.sin(ph * 0.5 + 0.8));
          c.put(dancer.group, p.x, p.y, deck, y.yaw + 32 * sway, true);
          const hh = dancer.spec.h;
          if (due(dancer, j ? HZ.dancer2 : 0)) dancer.set({ travel: tt * 0.4, stride: 0.3, look: 0.35 * sway, nod: 0.12 * Math.sin(ph * 2), stoop: 0.05,
            hands: { R: { p: [(-0.2 - 0.24 * up) * hh, (0.98 + 0.66 * up) * hh, (0.3 - 0.06 * up) * hh], axis: [-0.25 * up, 1, 0.15], w: 1 }, L: { p: [(0.2 + 0.1 * up) * hh, (1.06 - 0.12 * up) * hh, 0.24 * hh], hold: 'flat', axis: [0, 0.4, 1], n: [1, 0, 0] } } });
          fan.set(rise(up, 0.15, 0.7));
          dancer.carry(fan.group, 'R');
        }
        // 締太鼓: 舞台の奥の左で、座って、2 本の撥で打つ
        if (beater) {
          const p = rel(y, 0.5, -0.78), hit = [0, 0.5].map((o) => pulse(((st.beat * 2 + o) % 1 + 1) % 1, 0.5, 0.4));
          c.put(beater.group, p.x, p.y, deck, y.yaw + 18, true);
          // 撥は、胸の前から、太鼓の皮へ振り下ろす（座っているので、手の高さは、立ったときの体で言う）
          const stick = (side, k) => ({ p: [side * 0.12, 1.32 - 0.16 * k, 0.2], axis: [0, 0.35 - 0.75 * k, 1], chest: true });
          beater.set({ stance: 'seiza', stoop: 0.1, nod: 0.1 * hit[0], hands: { R: stick(-1, hit[0]), L: stick(1, hit[1]) } });
          beater.carry(sticks[0], 'R');
          beater.carry(sticks[1], 'L');
        }
        // 笛: 舞台の奥の右で、座って吹く
        if (piper) {
          const p = rel(y, -0.05, 0.8);
          c.put(piper.group, p.x, p.y, deck, y.yaw - 12, true);
          if (due(piper, HZ.piper)) piper.set({ stance: 'seiza', look: -0.25, nod: 0.06 * Math.sin(tt * 3.1), hands: piper.grab(F.fue, { R: 'right', L: 'left' }) });
        }
        // 綱を引く人・休む人・踊る人
        y.crew.forEach((m, i) => {
          const f = F.crew[i];
          if (!m.on) return;
          if (m.does !== 'pull') { stand(f, m, m.does, c, i + 3 * j, 0.8, due(f, m.does === 'clap' ? HZ.clap : HZ.crew)); return; }
          // 綱は、2 人の間。前かがみに、両手で引く
          const me = CREW[j][i], h = f.spec.h, sd = me.side, x = sd * ((me.kid ? SIDE_KID : SIDE) - 0.04); // 綱の右の人は、左（+x）へ手を出す
          const near = { p: [x, 0.96 * h, 0.2 * h], axis: [0, 0.1, 1] }, far = { p: [x - sd * 0.08, 0.95 * h, -0.04 * h], axis: [0, 0.1, 1], w: me.kid ? 0 : 1 }; // 子供は、綱の側の片手で引く
          place(f, m, c);
          if (due(f, HZ.crew)) act(f, m, { hands: sd > 0 ? { L: near, R: far } : { R: near, L: far }, stoop: 0.3 + 0.05 * Math.sin(c.t * 2.2 + i) });
        });
        // 綱: 屋台の前から、列ごとに、2 人の手の間を通って、先へ。停めたときは、地面に置く
        cart.updateWorldMatrix(true, false);
        pts[0].copy(cart.userData.towPoint).applyMatrix4(cart.matrixWorld);
        let n = 1;
        if (y.s !== null) {
          for (let r = 0; r < ROWS[j]; r++) { F.crew[2 * r].R.getWorldPosition(v0); F.crew[2 * r + 1].L.getWorldPosition(v1); pts[n++].addVectors(v0, v1).multiplyScalar(0.5); } // 左の人の右手と、右の人の左手の間
          pts[n].copy(pts[n - 1]).add(v0.subVectors(pts[n - 1], pts[n - 2]).normalize().multiplyScalar(0.9)).setY(pts[n - 1].y - 0.22);
          n++;
        } else {
          for (const [fw, rt] of st.dusk ? [[2.9, 0.02], [3.5, j ? 0.4 : -0.4], [3.6, j ? 1.2 : -1.2]] : [[3.2, 0.02], [4.6, -0.1], [6.2, 0.12], [8.0, 0]]) { const q = rel(y, fw, rt), [wx, wy] = c.at(q.x, q.y); pts[n++].set(wx, c.groundAt(wx, wy) + 0.035, -wy); }
        }
        rope.set(pts.slice(0, n));
      });
      // ---- 手古舞: 左手の鉄棒を、歩みに合わせて突く。右手に、開いた扇
      st.teko.forEach((s, i) => {
        const { f, kanabo, fan } = tekos[i];
        if (!show(f, s.on)) return;
        place(f, s, c);
        const strike = s.moving ? Math.max(0, Math.sin(s.travel * TAU / 1.5)) : Math.max(0, Math.sin(st.beat * Math.PI + i)); // 突いては、上げる
        kanabo.position.set(0.3, 0.02 + 0.16 * strike, 0.24);
        kanabo.rotation.set(0.05, 0, -0.04);
        kanabo.userData.rings.forEach((r, n2) => { r.rotation.z = 0.5 * (1 - strike) * Math.sin(c.t * 23 + n2); });
        const lift = 0.5 + 0.5 * Math.sin(c.t * 1.7 + i * 2);
        act(f, s, { hands: { L: f.grab(kanabo, { L: 'right' }).L, R: { p: [-0.24 - 0.06 * lift, 1.0 + 0.3 * lift, 0.26], axis: [-0.2, 1, 0.2], w: 1 } }, look: 0.3 * Math.sin(c.t * 0.9 + i) });
        f.carry(fan.group, 'R');
      });
      // ---- 門番
      st.guards.forEach((d, i) => {
        const { f, staff } = guards[i];
        if (!show(f, st.guardOn)) return;
        place(f, d.s, c);
        staff.position.set(-0.3 + 0.07 * d.draw, 0, 0.14 - 0.1 * d.draw);
        act(f, d.s, { hands: { R: f.grab(staff, { R: 'right' }).R }, bow: 1.25 * d.bow, stoop: 0.32 * d.bow, nod: 0.5 * d.bow });
      });
      // ---- 城代と、供の侍（城代の後ろの左右）
      lords.forEach((f, i) => {
        if (!show(f, st.lords.on)) return;
        const L = st.lords.s, a = L.yaw * RAD, back = i ? 2.2 : 0, sd = i === 1 ? -1.6 : i === 2 ? 1.6 : 0;
        const home = lordWalk(0), s = i ? idle({ x: home.x - Math.sin(a) * back + Math.cos(a) * sd, y: home.y - Math.cos(a) * back - Math.sin(a) * sd, yaw: L.yaw }) : L;
        place(f, s, c);
        const k = st.lords.bow * (i ? 0.75 : 1);
        act(f, s, { bow: 1.3 * k, stoop: 0.5 * k, nod: 0.4 * k, hands: i ? undefined : { R: { p: [-0.17, 0.82, 0.2], hold: 'flat', n: [0, 1, 0.3], axis: [0, 0.3, 1], w: k, chest: true }, L: { p: [0.17, 0.82, 0.2], hold: 'flat', n: [0, 1, 0.3], axis: [0, 0.3, 1], w: k, chest: true } } });
      });
      // ---- 見物人: 屋台・神輿のほうを向いて、手を打つ・指さす・手を振る・跳ねる・子を肩車する。夕暮れは、輪になって、踊りながら回る
      let riding = false;
      crowd.forEach((f, i) => {
        const m = st.crowd.spots[i];
        if (!show(f, st.crowd.on && !!m)) return;
        if (m.does === 'ring') { // 輪踊り: 輪に沿って歩きながら、手を上げて、体を振る
          const ph = c.t * 4.4 + i * 1.7;
          c.put(f.group, m.at[0], m.at[1], 0, m.yaw + 14 * Math.sin(ph * 0.5), true);
          if (due(f, HZ.crowd)) f.set({ travel: m.travel, stride: 0.55, run: false, ...gesture(f, 'dance', ph, st.crowd.cheer) });
          return;
        }
        const to = st.k === 0 ? st.yatai[0] : st.dusk ? DUSK.unit[0] : st.units[i % 3].c;
        const s = idle({ x: m.at[0], y: m.at[1], yaw: face(to.x - m.at[0], to.y - m.at[1]) });
        stand(f, s, m.does, c, i, st.crowd.cheer, due(f, m.does === 'clap' && HZ.crowd ? HZ.clap : HZ.crowd));
        if (m.does === 'carry') {
          riding = true;
          const a = s.yaw * RAD, ph = c.t * 4.4 + i * 1.7;
          c.put(child.group, s.x - 0.1 * Math.sin(a), s.y - 0.1 * Math.cos(a), 1.3, s.yaw, true);
          if (due(child, HZ.child)) child.set({ stance: 'sit', seat: 0.02, hands: { R: palm(-1, (0.2 + 0.07 * Math.sin(ph)) * child.spec.h, 1.18 * child.spec.h, 0.1) } });
        }
      });
      show(child, riding);
      // ---- 夕暮れの高張提灯と、屋台の前の灯り
      lanterns.forEach((o, i) => {
        o.visible = st.dusk;
        if (!st.dusk) return;
        c.put(o, DUSK.lanterns[i][0], DUSK.lanterns[i][1], 0, 225, true); // 提灯の字を、カメラの側へ
        o.userData.swing.rotation.z = 0.05 * Math.sin(c.t * 1.3 + i * 2.1);
      });
      if (st.lamp > 0.01) { const p = rel(DUSK.yatai[0], 2.6, 0.3); c.lamp(p.x, p.y, 2.3, 30 * st.lamp * (0.94 + 0.06 * Math.sin(c.t * 9)), { color: 0xffb060, reach: 13, follow: true }); }
    },
  };
});

export default {
  act: 'tenno',
  info: {
    dur: DUR, season: 'natsu', stands: true, stage: [O[0], O[1], 0], ref: { a: [-188.5, -79.5], yaw: 0 }, reach: 1.5, gates: [[-188.5, -79.5], [-161.5, -80.5]],
    clear: [[-232, -130, 42], [-200, -95, 34], [-158, -78, 24], [272, -346, 42], [248, -384, 32]],
    zones: [[-235, -135, 70], [-170, -78, 60], [272, -345, 80], [248, -388, 50]],
  },
  state, cam, hero, build,
  times: { T, MEET, RAISE, GO, ARRIVE, SET, LORD_GO, BOW, DUR, HALT, L0, START, V, Y0, V_YATAI, EXIT },
};
