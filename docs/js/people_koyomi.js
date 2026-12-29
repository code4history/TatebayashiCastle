// 暦の行事の動き（演出。館林の資料の裏づけは無い）: 年の暮れの煤払い・餅つき・門松を立てる鳶の者・暮市と、正月の挨拶・初参り・若水汲み。three.js に頼らない。
// どこにいるかと姿は、時刻だけで決まる（同じ組の人は、同じ時計で動く）。組の持ち方は、子どもの遊び（people_games.js の path.game）と同じ。
//
// path.game = { kind, id, c: [東, 北], turn: 局所の +z（前）の向き（度）, order: 順, … }（model3d/people_koyomi.py）。局所の +x は左。
// 道具の寸法は street_props_season.js の makeMochitsuki・makeSusudake と street_props_winter.js の makeTakeboki に合わせる（試験で突き合わせる）。
import { within, seasonIn } from './calendar.js';

const RAD = Math.PI / 180;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const mod = (x, n) => ((x % n) + n) % n;
const pulse = (u, a, b, edge = 0.4) => smooth((u - a) / edge) * smooth((b - u) / edge);

// ---- 暦 ----
/** 行事を選ぶ日付（'12-28' の形）。冬か雪を自分で選んだときは、元日にする。冬でない季節は null。 */
export function dayOf(st, date = new Date()) {
  const s = seasonIn(st, date);
  if (s !== 'fuyu' && s !== 'yuki') return null;
  if (st?.season === s) return '01-01';
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
/** その日が、days（['12-26', '12-30']。年をまたいでよい）に入るか。 */
export const onDay = (day, days) => !!day && within(new Date(2001, Number(day.slice(0, 2)) - 1, Number(day.slice(3))), ...days);
/** 晴れ着で歩く日（正月の三が日から七日まで）。 */
export const HARE = ['01-01', '01-07'];
/** 試しの日付。'12-28' か '2026-12-28' → Date（正午）。読めなければ null。 */
export function dateFrom(text) {
  const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(text || '');
  return m ? new Date(Number(m[1]) || new Date().getFullYear(), Number(m[2]) - 1, Number(m[3]), 12) : null;
}

// ---- 組の座標 ----
/** 組の局所の点 [左, 前] → 現地の [東, 北]。 */
export function out(g, x, z) {
  const a = g.turn * RAD,
    s = Math.sin(a),
    c = Math.cos(a);
  return [g.c[0] - c * x + s * z, g.c[1] + s * x + c * z];
}
/** 局所の向き（0 = 前。左回りが正）→ 現地の向き（北から時計回り）。 */
export const facing = (g, a) => g.turn * RAD - a;
export const stand = (g, x, z, a) => {
  const [px, py] = out(g, x, z);
  return { x: px, y: py, yaw: facing(g, a), travel: 0, speed: 0, stride: 0, chat: 0, look: 0, nod: 0, bow: 0, gesture: 0 };
};
/** 局所の点の並びを、0〜1 の割合 w で歩く。始めと終わりはなだらか。len は道のり。 */
export function walk(g, pts, w, seconds) {
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = lens.at(-1),
    e = 0.12, // 始めと終わりで、速くなる・遅くなる割合
    v = 1 / (1 - e),
    s = w <= 0 ? 0 : w >= 1 ? 1 : w < e ? (v * w * w) / (2 * e) : w > 1 - e ? 1 - (v * (1 - w) ** 2) / (2 * e) : v * (w - e / 2),
    rate = w <= 0 || w >= 1 ? 0 : v * Math.min(1, w / e, (1 - w) / e);
  const d = s * L;
  let i = 1;
  while (i < pts.length - 1 && d > lens[i]) i++;
  const k = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1),
    p = blend(pts[i - 1], pts[i], k);
  // 角では、前後の線の向きを混ぜて、なだらかに向きを変える
  const dir = (n) => Math.atan2(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]);
  let a = dir(i);
  const near = 0.35;
  if (i < pts.length - 1 && lens[i] - d < near) a += 0.5 * (1 - (lens[i] - d) / near) * wrap(dir(i + 1) - a);
  else if (i > 1 && d - lens[i - 1] < near) a -= 0.5 * (1 - (d - lens[i - 1]) / near) * wrap(a - dir(i - 1));
  const m = stand(g, p[0], p[1], a);
  return Object.assign(m, { travel: d, speed: (rate * L) / seconds, stride: smooth(((rate * L) / seconds) / 0.5) });
}
export const wrap = (a) => mod(a + Math.PI, 2 * Math.PI) - Math.PI;
/** 向き a から b へ、近い回りで k だけ回した向き。 */
export const turnTo = (a, b, k) => a + wrap(b - a) * k;

// ---- 餅つき ----
export const BEAT = 1.6, // 1 打ちの秒
  STROKES = 22,
  START = 9, // 臼の始まりから、つき始めるまで
  MOCHI = 72; // 1 臼の秒
const END = START + BEAT * STROKES;
/** 1 臼の筋書き: n = 何臼め・u = 臼の始まりからの秒・on = ついている・hit = 何打ちめ・p = 1 打ちの中の割合（0 = 打った瞬間）。 */
export function pounding(t) {
  const n = Math.floor(t / MOCHI),
    u = t - n * MOCHI,
    s = (u - START) / BEAT,
    on = s >= -0.5 && s < STROKES;
  return { n, u, on, hit: Math.floor(s), p: mod(s, 1) };
}
/** 杵の上がり具合（0 = 臼の中 〜 1 = 肩の上）。p は 1 打ちの中の割合。 */
export const raiseAt = (p) => (p < 0.5 ? smooth(p / 0.5) : p < 0.74 ? 1 : 1 - ((p - 0.74) / 0.26) ** 2);
/** 杵の握りの所（つき手の局所 [左, 上, 前]）と、柄の向き。r は上がり具合。x は右の肩の上へ寄せる。 */
export function kineAt(r) {
  const a = 1.84 * r,
    x = -0.21 * smooth(r * 1.15);
  return { p: [x, 0.82 + 0.4 * r, 0.341 - 0.11 * r + 0.13 * Math.sin(Math.PI * r)], d: [0, Math.sin(a), Math.cos(a)] };
}
/** 杵の構え: つく間（r は上がり具合）と、頭を地面に突いて休む間（planted = 1）。a は、柄の仰ぎ角。 */
export function kinePose({ r, planted }) {
  const q = kineAt(r),
    a = mix(1.84 * r, -1.43, planted);
  const p = blend(q.p, [-0.04, 0.755, 0.45], planted),
    d = [0, Math.sin(a), Math.cos(a)],
    apart = mix(GRIP, -0.14, planted); // 突いて休む間は、柄の端のほうを両手で押さえる
  return { p, d, y: [0, Math.cos(a), -Math.sin(a)], q: p.map((v, i) => v + apart * d[i]) };
}
export const GRIP = 0.224; // 柄を握る両手の間（m）
/** 返し手の両手が臼の中にある割合。杵が上がりきる前後の間だけ、手を入れる。 */
export const foldAt = (p) => smooth((p - 0.22) / 0.13) * (1 - smooth((p - 0.52) / 0.12));

export const DUTY = [0, -1.011]; // つく所（杵の形の決めた所より 7 cm 離れる。打つ瞬間に、柄の尻が腹に当たらないように）
const REST = [0.95, -1.95]; // 休む所
function kine(path, t) {
  const g = path.game,
    { n, u, on, p } = pounding(t),
    mine = mod(n + g.order, 2) === 0; // この臼をつく番
  // 臼の始まりに、つき手が替わる。前の番の人は外を回って休む所へ、次の人は内からつく所へ
  // （担いだ杵どうしが当たらないように、前の人が離れてから、次の人が出る）
  const s0 = mine ? 1.5 : 0,
    w = clamp((u - s0) / 3.7);
  let m;
  if (u < 5.2) m = mine ? walk(g, [REST, [0.45, -1.5], DUTY], w, 3.7) : walk(g, [DUTY, [-0.85, -1.3], [-0.55, -2.45], [0.35, -2.6], REST], w, 3.7);
  else m = stand(g, ...(mine ? DUTY : REST), 0);
  // 替わる前と後は、臼のほう（休む人は、斜めに臼のほう）を向く
  const rest = Math.atan2(-REST[0], -REST[1]),
    home = facing(g, mine ? 0 : -wrap(-rest)),
    from = facing(g, mine ? -wrap(-rest) : 0);
  if (u < 5.2) m.yaw = turnTo(turnTo(from, m.yaw, smooth((u - s0) / 0.7)), home, smooth((u - s0 - 3) / 0.7));
  else m.yaw = home;
  const r = mine && on ? raiseAt(u < START ? mix(0.74, 1, clamp((u - START + 0.26 * BEAT) / (0.26 * BEAT))) : p) : 1;
  const work = mine && u > 5.2 && u < END + 2 ? smooth((u - 5.2) / 1) * smooth((END + 2 - u) / 1) : 0;
  m.kine = kinePose({ r, planted: mine ? 0 : smooth((u - 5) / 0.9) * smooth((MOCHI - u) / 0.7) });
  // 左の手は柄の端、右の手は頭に近いほう
  m.arms = { [-1]: { to: m.kine.q }, 1: { to: m.kine.p } };
  m.stoop = work * (0.36 * (1 - r) - 0.04 * r);
  m.dip = work * 0.055 * (1 - r) || undefined;
  m.nod = work * (0.5 * (1 - r) + 0.15);
  if (!mine) Object.assign(m, { chat: 1, look: 0.25 * Math.sin(t * 0.5), nod: 0.25, stoop: 0.2 * smooth((u - 5) / 0.9) * smooth((MOCHI - u) / 0.7) });
  return m;
}
function kaeshi(path, t) {
  const g = path.game,
    { u, on, p, hit } = pounding(t);
  // 1〜7 秒: 釜から臼へ。つき終わったら、臼から、のし板へ
  const go = (v) => [pulse(v, 0.3, 4.4, 1.4), pulse(v, END + 3.4, END + 8.6, 1.7)]; // 釜へ・のし板へ
  const [fetch, lay] = go(u),
    drop = pulse(u, 4.0, 7.2, 0.7),
    take = pulse(u, END + 0.8, END + 3.8, 0.7);
  const at = ([f, l]) => [mix(mix(0, -0.62, f), 0.95, l), mix(0.74, 0.5, smooth((l - 0.6) / 0.4))]; // のし板へは、臼の脇を抜けてから寄る
  const [x, z] = at([fetch, lay]),
    [x1, z1] = at(go(u + 0.05)),
    low = 1 - 0.92 * Math.max(fetch, 0.55 * drop, 4 * lay * (1 - lay));
  const m = stand(g, x, z, Math.PI + 0.43 * fetch);
  Object.assign(m, { stance: 'crouch', depth: low, travel: 0.8 * Math.abs(x), speed: Math.hypot(x1 - x, z1 - z) / 0.05, stride: 0.3 * (Math.sin(Math.PI * fetch) + Math.sin(Math.PI * lay)) });
  const fold = on && u > START ? foldAt(p) : 0;
  // 手の行き先は、組の局所の [左, 上, 前]
  const wait = 0.55 + 0.02 * Math.sin(t * 2);
  let hands = [-1, 1].map((s) => [0.15 * s, wait, 0.4]);
  hands = hands.map((q, i) => blend(q, [(i ? 0.1 : -0.1) + 0.03 * Math.sin(p * 9 + i), 0.5 - 0.03 * Math.sin(Math.PI * fold), 0.06], fold));
  hands = hands.map((q, i) => blend(q, [-0.87 + (i ? 0.12 : -0.12), 0.7, 0.24], fetch));
  hands = hands.map((q, i) => blend(q, [i ? 0.11 : -0.11, 0.62, 0.12], drop));
  hands = hands.map((q, i) => blend(q, [i ? 0.11 : -0.11, 0.5, 0.05], take));
  hands = hands.map((q, i) => blend(q, [0.86 + (i ? 0.11 : -0.11), 0.24, -0.05], lay));
  // この人の局所へ（向きの分だけ回す）
  const a = m.yaw - g.turn * RAD,
    c = Math.cos(a),
    s = Math.sin(a);
  const mineOf = ([hx, hy, hz]) => {
    const dx = hx - x,
      dz = hz - z;
    return [c * dx + s * dz, hy, -s * dx + c * dz];
  };
  const q = hands.map(mineOf);
  // 組の左（+x）にある手は、向かい合うこの人の右の手
  const right = q[0][0] < q[1][0] ? q[0] : q[1],
    left = right === q[0] ? q[1] : q[0];
  m.arms = { [-1]: { to: right }, 1: { to: left } };
  m.stoop = 0.12 * fold + 0.18 * take + 0.3 * lay + 0.1 * drop + 0.36 * fetch;
  m.nod = 0.35 + 0.35 * fold;
  m.lump = (u > 2.6 && u < 5.6) || (u > END + 2.2 && u < END + 6.8) ? 1 : 0;
  m.hit = hit;
  return m;
}
/** 臼の中の餅: 見えるか・ふくらみ（0 = 打たれてへこむ 〜 1 = 返されて丸い）。 */
export function doughAt(t) {
  const { u, on, p } = pounding(t);
  return { shown: u > 5.6 && u < END + 2.2, k: on && u > START ? smooth((p - 0.3) / 0.25) : 1, steam: smooth((u - 2) / 2) * (1 - smooth((u - 16) / 8)) };
}
function hakobi(path, t) {
  const g = path.game,
    { u } = pounding(t),
    side = [1.56, -0.55]; // のし板の脇（足が板に当たらない所）
  const a = END + 6.5,
    walkIn = 4.6,
    pts = [g.inn, g.door, [1.62, g.door[1] > 0 ? 0.55 : -1.35], side];
  let m;
  if (u < a) m = Object.assign(stand(g, ...g.inn, 0), { hidden: true });
  else if (u < a + walkIn) m = walk(g, pts, (u - a) / walkIn, walkIn);
  else if (u < a + walkIn + 4) m = stand(g, ...side, 0);
  else if (u < a + 2 * walkIn + 4) m = walk(g, [...pts].reverse(), (u - a - walkIn - 4) / walkIn, walkIn);
  else m = Object.assign(stand(g, ...g.inn, 0), { hidden: true });
  const v = u - a - walkIn, // 着いてからの秒
    at = facing(g, Math.atan2(0.92 - side[0], -0.2 - side[1]));
  if (v >= 0 && v < 4) m.yaw = at;
  else if (v > -0.7 && v < 0) m.yaw = turnTo(m.yaw, at, smooth((v + 0.7) / 0.7));
  else if (v >= 4 && v < 4.8) m.yaw = turnTo(at, m.yaw, smooth((v - 4) / 0.8));
  const down = pulse(v, 0.2, 3.6, 0.8);
  m.stoop = 0.5 * down;
  m.dip = 0.06 * down || undefined;
  m.nod = 0.4 * down;
  m.tray = v > 1.9 ? 1 : 0; // 餅の載った盆
  const edge = Math.min(u - a, a + 2 * walkIn + 4 - u);
  m.edge = Math.max(0, edge * 0.8);
  if (edge < 0.8) m.hidden = true;
  return m;
}
/** 見ている子。打つ拍子に、うなずいて、はねる。 */
function miruko(path, t) {
  const g = path.game,
    [x, y, yaw] = path.home,
    m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0.25 * Math.sin(t * 0.6 + g.order), nod: 0.1, bow: 0, gesture: 0 };
  if (g.kind === 'mochitsuki') {
    const { on, p, hit, u } = pounding(t);
    if (on && u > START) {
      m.nod += 0.55 * Math.exp(-((p - 0.08) ** 2) / 0.006);
      if ((hit + g.order) % 4 === 0) m.hop = 0.09 * 4 * clamp(p / 0.28) * (1 - clamp(p / 0.28));
      m.gesture = 0.5 * pulse(mod(t + 3 * g.order, 14), 8, 10.4, 0.5);
    }
  }
  return m;
}

// ---- 煤払い ----
/** 煤竹の軸の向き（その人の局所 [左, 上, 前]）と、横への振り。tip = [穂先の高さ, 穂先までの水平の道のり]。 */
export function sweepAt(tip, t, reach = 2.55) {
  const lift = Math.atan2(tip[0] - 0.98, tip[1]),
    a = 0.36 * Math.sin(t * 2.3),
    e = lift + 0.05 * Math.sin(t * 4.6);
  return { d: [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], a, reach };
}
const OPEN = 0.62; // 煤竹を持つ人が、軒に対して体を右へ開く角。竹の手元の端が、右の腰の脇を通って後ろへ抜ける
function susudake(path, t) {
  const g = path.game,
    x = -0.8 + 0.65 * Math.sin(t * 0.21 + g.id);
  const m = stand(g, x, 0.27 + 0.1 * Math.sin(t * 0.33), -OPEN);
  const v = 0.65 * 0.21 * Math.cos(t * 0.21 + g.id);
  Object.assign(m, { travel: Math.abs(x) * 0.8, speed: Math.abs(v), stride: 0.4 * smooth(Math.abs(v) / 0.12) });
  const q = sweepAt(g.tip, t),
    flat = Math.hypot(q.d[0], q.d[2]),
    d = [Math.sin(q.a + OPEN) * flat, q.d[1], Math.cos(q.a + OPEN) * flat]; // 開いた体から見た、竹の向き
  const low = [-0.26, 0.96, 0.1],
    high = low.map((c, n) => c + 0.42 * d[n]);
  m.arms = { [-1]: { to: low }, 1: { to: high } };
  m.pole = { p: low, d };
  m.nod = -1.0 - 0.3 * Math.sin(t * 1.15);
  m.look = 0.75 * OPEN + 0.45 * q.a;
  m.sway = 0.12 * q.a;
  return m;
}
/** 竹ぼうきの軸の向き（その人の局所）。下の握りから、柄の先（上）へ。柄の先は、顔に当たらないように、左の肩の前へ出る。 */
export function broomAt(t) {
  const a = 0.28 * Math.sin(t * 2.6),
    d = [0.5 - a, 0.93, -0.06 - 0.05 * Math.cos(t * 2.6)],
    l = Math.hypot(...d);
  return d.map((v) => v / l);
}
function haku(path, t) {
  const g = path.game,
    x = 1.3 - 0.8 * Math.sin(t * 0.17 + g.id),
    m = stand(g, x, 0.55, 0.35 * Math.cos(t * 0.17 + g.id));
  const v = 0.8 * 0.17 * Math.cos(t * 0.17 + g.id);
  Object.assign(m, { travel: Math.abs(x) * 0.7, speed: Math.abs(v), stride: 0.35 * smooth(Math.abs(v) / 0.1) });
  const d = broomAt(t),
    low = [-0.13, 0.8, 0.36];
  m.arms = { [-1]: { to: low }, 1: { to: low.map((c, n) => c + 0.44 * d[n]) } };
  m.broom = { p: low, d };
  m.stoop = 0.12;
  m.nod = 0.75;
  m.sway = 0.1 * Math.sin(t * 2.6);
  return m;
}

// ---- 門松を立てる ----
function shibaru(path, t) {
  // 縄を、柱のまわりへ回しては締める
  const g = path.game,
    a = t * 2.1,
    pull = pulse(mod(t, 9), 6, 8.2, 0.4),
    m = stand(g, 0.05, 1.12 - 0.02 * pull, Math.PI);
  const c = [0, g.height, 0.82];
  const hands = [-1, 1].map((s) => [s * mix(0.13 + 0.05 * Math.cos(a), 0.24, pull), g.height + s * 0.05 + 0.06 * Math.sin(a + s), c[2] - 0.02 - 0.12 * pull + 0.05 * Math.sin(a) * s]);
  m.arms = { [-1]: { to: [hands[0][0], hands[0][1], hands[0][2] - 0.36] }, 1: { to: [hands[1][0], hands[1][1], hands[1][2] - 0.36] } };
  m.nod = -0.5;
  m.stoop = -0.03 - 0.07 * pull;
  m.dip = 0.03 * pull || undefined;
  return m;
}
function hiku2(path, t) {
  // 縄の端を引いて、柱を起こしておく人
  const g = path.game,
    [x, y, yaw] = path.home,
    pull = 0.5 + 0.5 * Math.sin(t * 0.7),
    m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: -0.3, bow: 0, gesture: 0 };
  m.stoop = -0.1 - 0.07 * pull;
  m.dip = 0.05 + 0.02 * pull;
  m.arms = { [-1]: { to: [-0.06, 1.06, 0.4 - 0.06 * pull] }, 1: { to: [0.07, 1.14, 0.5 - 0.06 * pull] } };
  m.rope = g.height;
  m.slack = 0.24 - 0.13 * pull; // 引くと、たるみが減る
  return m;
}

// ---- 暮市の売り手 ----
function urite(path, t) {
  const g = path.game,
    u = mod(t + 5.3 * g.id, 17),
    m = stand(g, 0, -0.42, 0);
  const call = pulse(u, 1, 4.6, 0.6),
    show = pulse(u, 7, 11.5, 0.7),
    thanks = pulse(u, 13.2, 14.8, 0.6);
  Object.assign(m, { stance: 'seiza', depth: 1, look: 0.55 * Math.sin(t * 0.37 + g.id) * (1 - show), nod: 0.15 + 0.4 * show, bow: 1.2 * thanks });
  // 呼び込みで手を上げ、品を取って見せる
  let right = [-0.11, 0.86, 0.36],
    left = [0.11, 0.86, 0.36];
  right = blend(right, [-0.24, 1.36 + 0.05 * Math.sin(t * 7), 0.36], call);
  right = blend(right, [-0.08, 1.06, 0.5], show);
  left = blend(left, [0.1, 1.04, 0.5], show);
  m.arms = { [-1]: { p: right }, 1: { p: left } };
  return m;
}

// ---- 正月の挨拶・初参り・若水 ----
function aisatsu(path, t) {
  const g = path.game,
    [x, y, yaw] = path.home,
    u = mod(t + 3.1 * g.id, 23) - 0.35 * g.order;
  const m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0, bow: 0, gesture: 0 };
  const deep = pulse(u, 1, 3.6, 0.8) + pulse(u, 17.6, 19.8, 0.8),
    talk = pulse(u, g.order ? 9.5 : 5, g.order ? 14.5 : 10, 0.6);
  m.bow = 2.1 * deep;
  m.stoop = 0.16 * deep;
  m.nod = 0.5 * deep + 0.4 * talk * Math.max(0, Math.sin(t * 2.4)) + 0.25 * (1 - talk) * Math.max(0, Math.sin(t * 1.3 + g.order));
  if (path.gear !== 'toshidama') m.gesture = 0.5 * talk * Math.max(0, Math.sin(t * 1.7));
  return m;
}
/** 拝む: 二つお辞儀をし、二つ手を打ち、手を合わせて、一つお辞儀をする。 */
export function omairiAt(u) {
  const bow = pulse(u, 0.6, 2.4, 0.6) + pulse(u, 2.9, 4.7, 0.6) + pulse(u, 11.4, 13.6, 0.7),
    up = smooth((u - 4.9) / 0.6) * (1 - smooth((u - 10.7) / 0.6)),
    clap = (at) => pulse(u, at - 0.34, at + 0.02, 0.17);
  return { bow, up, open: clap(6.0) + clap(6.8) };
}
function omairi(path, t) {
  const g = path.game,
    k = path.k,
    [x, y, yaw] = path.home,
    u = mod(t + 4.7 * g.id - 0.22 * g.order, 26); // 拝み終わると、しばらく話す
  const q = omairiAt(u),
    talk = smooth((u - 14.5) / 1) * smooth((25.5 - u) / 0.8);
  const m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: talk * (g.order % 2 ? -0.7 : 0.7) * (0.6 + 0.4 * Math.sin(t * 0.8)), nod: 0.55 * q.up + 0.4 * talk * Math.max(0, Math.sin(t * 2.2 + g.order)), bow: 1.9 * q.bow, gesture: 0 };
  m.stoop = 0.12 * q.bow;
  const hand = (s) => blend([s * 0.235, 0.8, 0.06], [s * (0.022 + 0.13 * q.open), 1.13, 0.31], q.up).map((v) => v * k);
  m.arms = { [-1]: { p: hand(-1) }, 1: { p: hand(1) } };
  return m;
}
function kumu(path, t) {
  // つるべの縄を、左右の手でたぐり上げ、手桶へ移して、井戸へ頭を下げる
  const u = mod(t, 31),
    [x, y, yaw] = path.home,
    m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 0, look: 0, nod: 0.6, bow: 0, gesture: 0 };
  const haul = pulse(u, 2, 13, 0.8),
    pour = pulse(u, 13.6, 18, 0.9),
    pray = pulse(u, 20.4, 28, 0.7),
    bow = pulse(u, 21, 23.4, 0.7) + pulse(u, 25.4, 27.6, 0.7);
  const swing = Math.sin(t * 3.4);
  const hand = (s) => {
    let q = [s * 0.16, 0.92, 0.3];
    q = blend(q, [s * 0.05, 1.12 + 0.2 * s * swing, 0.42], haul);
    q = blend(q, [s * 0.13 - 0.1, 0.78, 0.42], pour);
    return blend(q, [s * 0.022, 1.13, 0.31], pray);
  };
  m.arms = { [-1]: { p: hand(-1) }, 1: { p: hand(1) } };
  m.stoop = 0.12 * haul + 0.34 * pour;
  m.dip = 0.05 * pour || undefined;
  m.bow = 1.7 * bow;
  m.water = u > 16.5 ? 1 : 0;
  return m;
}

const MOVES = { kine, kaeshi, hakobi, miruko, susudake, haku, shibaru, hiku2, urite, aisatsu, omairi, kumu, toshidama: aisatsu };
/** 組の種類（people_games.js の gameAt から呼ぶ）。動きは、人ごとの役（gear）で決まる。 */
export const KOTO = new Set(['mochitsuki', 'kureichi', 'susuharai', 'tatematsu', 'aisatsu', 'omairi', 'wakamizu']);
export const kotoAt = (path, t) => MOVES[path.gear](path, t);
