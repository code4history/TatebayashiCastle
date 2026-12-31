// 御厩の動き（演出）: 藁の束で馬の体をこする・脚を洗う・飼葉を食べさせる。three.js に頼らない。置き場所は model3d/people_bugei.py。
//
// 馬は、組の原点に、組の前（+z）を向いてつながれている（乗り手の無い、鞍を外した馬。形は people_bugei_props.js の makeUma が、造形の担当の馬から鞍を除いて作る）。
// 首・尾・脚の動きは people_uma.js の restless。手の行き先は、動いたあとの馬の体の上に取るので、手は馬の体から離れない。
import { DOWN, TAU, at, blend, clamp, mix, mod, smooth, span, toLocal, up } from './people_bugei_kata.js';
import { turnTo, walk } from './people_koyomi.js';
import { restless, stampOf, steedPoint } from './people_uma.js';

/** 馬の体の点が、いまの首と尾の動きで移った所（組の局所）。 */
const on = (steed, p) => steedPoint(steed, true, p);
const facing = -Math.PI / 2, // 馬の左の脇に立って、馬のほうを向く
  SIDE = 0.66;

/** 馬 1 頭の、いまの姿。食べている間は、首を下げる（eat は 0〜1）。 */
function horseAt(g, seconds, eat = 0) {
  const s = restless(seconds, g.id * 1.7, g.scene === 'kaiba' ? 0.8 : 0.7);
  s.nod = mix(s.nod + 0.05, 0.72 + 0.035 * Math.sin(TAU * 1.6 * seconds), eat);
  s.turn *= 1 - eat;
  s.shake *= 1 - eat;
  return s;
}

/** 藁の束で、体をこする（0）。首すじから、胴、尻へ移りながら、前後にこすり、左の手は背に置く。 */
function kosuru(path, t, seconds) {
  const g = path.game,
    k = path.k,
    T = 34,
    u = mod(t, T),
    // こする所 [前後, 高さ, 体の横の張り出し]。5 か所を順に
    SPOT = [[0.36, 1.12, 0.262], [0.08, 1.1, 0.288], [-0.22, 1.12, 0.288], [-0.52, 1.14, 0.28], [-0.1, 0.98, 0.284]],
    seg = T / SPOT.length,
    i = Math.floor(u / seg),
    w = smooth((u - i * seg) / 1.3),
    spot = blend(SPOT[(i + 4) % 5], SPOT[i], w),
    steed = horseAt(g, seconds),
    press = 1 - 0.7 * Math.sin(Math.PI * clamp((u - i * seg) / 1.3)) * (u - i * seg < 1.3 ? 1 : 0),
    z = spot[0] - 0.12,
    m = at(g, SIDE, z, facing),
    rub = TAU * 1.05 * u,
    hand = [spot[2] + 0.035 + 0.07 * (1 - press), spot[1] + 0.07 * Math.sin(rub) * press, spot[0] + 0.14 * Math.cos(rub) * press],
    back = on(steed, [0.215, 1.245, z - 0.17]);
  m.travel = z;
  m.stride = 0.4 * (1 - press) * 1.4;
  m.uma_ = steed;
  const R = toLocal(hand, [SIDE, z], facing);
  m.hake = { p: R };
  m.arms = { [-1]: { to: R }, 1: { to: toLocal([back[0] + 0.03, back[1], back[2]], [SIDE, z], facing) } };
  m.stoop = 0.14 + 0.03 * Math.sin(rub);
  m.nod = 0.3;
  m.look = 0.25 * Math.sin((TAU * u) / T); // ひと巡りで、もとに戻る
  m.hold = 1;
  m.fumi = stampOf(steed, seconds);
  m.kosuru = press > 0.9 ? mod(u, 1 / 1.05) : null; // こする往復の始まりからの秒
  return m;
}
/** 脚を洗う手桶の所（組の局所）。 */
export const TUB = [0.4, 0.86];
/** 脚を洗う（0）: しゃがんで、前脚に水を掛けながら、両手で上から下へこする。 */
function arau(path, t, seconds) {
  const g = path.game,
    T = 26,
    u = mod(t, T),
    steed = horseAt(g, seconds),
    rinse = span(u, 13, 17.5, 0.7), // 桶の水ですすぐ
    P = [0.6, 0.5],
    A = facing + 0.1,
    m = at(g, ...P, A),
    rub = TAU * 0.8 * u,
    y = 0.42 + 0.13 * Math.sin(rub);
  steed.hooves[1] = 0; // 洗っている左の前脚は、動かさない
  m.uma_ = steed;
  Object.assign(m, { stance: 'crouch', depth: 1 });
  // 桶は、左の手の先。両手ですすぐ
  const leg = (dy, dz) => toLocal([0.215, y + dy, 0.46 + dz], P, A),
    tub = (s) => toLocal([TUB[0] - 0.05 * s, 0.4, TUB[1] - 0.05 * s], P, A);
  m.arms = { [-1]: { to: blend(leg(0.03, -0.06), tub(1), rinse) }, 1: { to: blend(leg(-0.02, 0.07), tub(-1), rinse) } };
  m.nod = 0.35;
  m.look = 0.7 * rinse;
  m.hold = 1;
  m.oke = 1;
  m.mizu = rinse > 0.9 ? u - 13.7 : null; // 水に手を入れてからの秒
  m.fumi = stampOf(steed, seconds);
  return m;
}
/** 飼葉（0）: 藁の山のそばで桶を抱え、馬の前へ運び、持ったまま食べさせ、空の桶を戻す。 */
const HAY = [-2.0, 1.1],
  FRONT = [0, 1.63];
function kaiba(path, t, seconds) {
  const g = path.game,
    k = path.k,
    T = 48,
    u = mod(t, T),
    G = 4.2,
    go = 6,
    back = 34,
    eat = smooth((u - go - G - 0.4) / 1.6) * (1 - smooth((u - back + 1.4) / 1.2)),
    steed = horseAt(g, seconds, eat),
    yaw = (a) => (g.turn * Math.PI) / 180 - a;
  let m;
  if (u >= go && u < go + G) {
    m = Object.assign(walk(g, [HAY, [-1.1, 1.95], FRONT], (u - go) / G, G), { chat: 1 });
    m.yaw = turnTo(turnTo(yaw(-2.2), m.yaw, smooth((u - go) / 0.8)), yaw(Math.PI), smooth((u - go - G + 0.9) / 0.9));
  } else if (u >= back && u < back + G) {
    m = Object.assign(walk(g, [FRONT, [-1.1, 1.95], HAY], (u - back) / G, G), { chat: 1 });
    m.yaw = turnTo(turnTo(yaw(Math.PI), m.yaw, smooth((u - back) / 0.9)), yaw(-2.2), smooth((u - back - G + 0.9) / 0.9));
  } else if (u >= go + G && u < back) m = at(g, ...FRONT, Math.PI);
  else m = at(g, ...HAY, -2.2);
  const low = 1 - smooth((u - 3.6) / 1.4) + smooth((u - back - G - 0.5) / 1.4), // 桶を地面に置いてある割合
    fill = span(u, 0.6, 3.2, 0.5), // 藁の山から、切り藁を入れる
    give = eat;
  // 桶の縁（人の局所）: 抱える → 差し出す → 地面
  const carry = [0, 0.95 * k, 0.4],
    offer = [0, 0.9, 0.45],
    ground = [0, 0.262, 0.5],
    q = blend(blend(carry, offer, give), ground, clamp(low));
  m.oke2 = { p: q, full: u > 3 && u < back - 4 ? 1 : 0 };
  const rim = (s) => [s * 0.235, q[1], q[2]];
  m.arms = { [-1]: { to: rim(-1) }, 1: { to: rim(1) } };
  if (fill > 0) m.arms[-1] = { to: blend(rim(-1), [-0.05 + 0.13 * Math.sin(u * 4), 0.4 + 0.06 * Math.cos(u * 4), 0.52], fill) };
  // 桶を置く・抱え上げる間は、しゃがむ
  if (low > 0.01) Object.assign(m, { stance: 'crouch', depth: clamp(low) });
  m.stoop = 0.3 * give + 0.05 + 0.12 * clamp(low) + 0.3 * Math.sin(Math.PI * clamp(low)); // しゃがみきるまでは、背をかがめて届かせる
  m.nod = 0.25 + 0.2 * give;
  m.look = 0.2 * Math.sin(u * 0.7) * give;
  m.hold = 1;
  m.uma_ = steed;
  m.taberu = eat > 0.95 ? mod(seconds, 0.62) : null; // 噛む音の間合い
  m.fumi = stampOf(steed, seconds);
  return m;
}
/** 馬の鼻づらを押さえて、話しかける口取り（1）。 */
function osaeru(path, t, seconds) {
  const g = path.game,
    k = path.k,
    steed = horseAt(g, seconds),
    P = [-0.5, 1.28],
    a = 1.9,
    m = at(g, ...P, a),
    c = 0.5 - 0.5 * Math.cos((TAU * t) / 2.7),
    bit = toLocal(on(steed, [-0.15, 1.43, 1.06]), P, a),
    neck = toLocal(on(steed, [-0.2, 1.36 + 0.09 * c, 0.74 + 0.1 * c]), P, a),
    pat = span(mod(t, 21), 5, 15, 0.8);
  m.arms = { [-1]: { to: [bit[0], bit[1], bit[2] - 0.03] }, 1: { p: up(DOWN[1], k), to: neck, k: pat } };
  m.stoop = clamp((Math.hypot(bit[0] + 0.174, bit[1] - 1.21, bit[2]) - 0.47) * 2.2, 0, 0.35);
  m.nod = 0.12;
  m.look = 0.2 * Math.sin(t * 0.5);
  m.hold = 1;
  return m;
}
const MEN = { kosuru, arau, kaiba, osaeru };

// ================================================================ 馬房（御厩の棟の中の馬）と、草を配って歩く馬飼い
// 組の原点は棟のまん中、+z が正面（庭）、+x が番人の部屋のほう。数は、棟の形（model3d/shapes/oumaya.py）と同じ。
// g.uma = [[馬房の番号, 毛色], …]（馬のいる馬房）・g.miru = 草をやる馬房の番号の並び。
const KEN_ = 1.818,
  LEFT = -(13 + 1.5) * KEN_ / 2,
  STAND = 1.98, // 馬の立つ所。鼻づらが、横木の上から庭へ出る
  PILE = [11.7, 4.75], // 藁の山（番人の部屋の前）
  HOME = [11.05, 4.3];
export const FLOOR = 0.15; // 馬房の床の高さ
export const bobaAt = (j) => [LEFT + (j + 0.5) * KEN_, STAND];
export const HOSHIKUSA = PILE;
const MAWARU = 1.5; // 藁の山と馬房の間で、向き直る秒
const kubari = new WeakMap();
/** 草を配る段取り: 藁の山で束を取り、馬房を順に回って、戻る。返り値: { rows: [{ j, from, to, t, go, at }], back, T } */
export function kubariOf(g) {
  let p = kubari.get(g);
  if (p) return p;
  const rows = [],
    pace = (a, b) => Math.max(2.4, Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.95);
  let t = 5.4 + MAWARU,
    from = HOME;
  for (const j of g.miru) {
    const to = [bobaAt(j)[0] + 0.42, 3.54],
      go = pace(from, to);
    rows.push({ j, from, to, t, go, at: t + go });
    t += go + 12;
    from = to;
  }
  const go = pace(from, HOME);
  p = { rows, back: { from, to: HOME, t, go }, T: t + go + MAWARU };
  kubari.set(g, p);
  return p;
}
/** 馬房 j の馬の、いまの姿。草をもらう間は、鼻を寄せて食む。u は、配る段取りの中の秒（馬飼いがいないときは null）。 */
export function bobaUma(g, j, seconds, u) {
  const s = restless(seconds, g.id * 1.7 + j * 3.3, 0.65),
    row = u == null ? null : kubariOf(g).rows.find((r) => r.j === j && u > r.at - 1 && u < r.at + 11),
    eat = row ? span(u, row.at + 0.9, row.at + 8.4, 0.9) : 0;
  s.nod = mix(s.nod, 0.3 + 0.035 * Math.sin(TAU * 1.7 * seconds), eat);
  s.turn = mix(s.turn, 0.16, eat);
  s.shake *= 1 - eat;
  return s;
}
function umaban(path, t) {
  const g = path.game,
    k = path.k,
    { rows, back, T } = kubariOf(g),
    u = mod(t, T),
    yaw = (a) => (g.turn * Math.PI) / 180 - a,
    toPile = Math.atan2(PILE[0] - HOME[0], PILE[1] - HOME[1]),
    away = Math.atan2(rows[0].to[0] - HOME[0], rows[0].to[1] - HOME[1]); // 山から、1 つめの馬房へ
  let m,
    held = 1, // 束の大きさ（食べられて、小さくなる）
    nadeK = 0; // 左の手で、鼻づらをなでている割合
  const row = rows.find((r, n) => u >= r.t && u < (rows[n + 1]?.t ?? back.t));
  if (!row && u < rows[0].t) {
    // 藁の山のそばにしゃがんで、束を作り、立って向き直る
    const low = smooth((u - 0.6) / 1.1) * (1 - smooth((u - 3.7) / 1.1)),
      gather = span(u, 1.4, 3.9, 0.4);
    m = at(g, ...HOME, toPile);
    m.yaw = turnTo(m.yaw, yaw(away), smooth((u - 5.2) / MAWARU));
    if (low > 0.01) Object.assign(m, { stance: 'crouch', depth: low });
    const pile = (s) => toLocal([PILE[0] - 0.12 + 0.1 * s + 0.05 * Math.sin(5 * u + s), 0.3 + 0.05 * Math.cos(4 * u + 2 * s), PILE[1] - 0.2], HOME, toPile),
      belly = (s) => [s * 0.11, 0.98 * k, 0.32];
    m.arms = Object.fromEntries([-1, 1].map((s) => [s, { to: blend(belly(s), pile(s), Math.max(low * 0.8, gather)) }]));
    m.nod = 0.15 + 0.25 * low;
    held = smooth((u - 2.2) / 1.6);
  } else if (row) {
    const face = Math.atan2(bobaAt(row.j)[0] - row.to[0], 3.02 - row.to[1]),
      was = row === rows[0] ? away : Math.atan2(bobaAt(rows[rows.indexOf(row) - 1].j)[0] - row.from[0], 3.02 - row.from[1]);
    held = 1 - 0.13 * rows.indexOf(row);
    if (u < row.at) {
      m = Object.assign(walk(g, [row.from, row.to], (u - row.t) / row.go, row.go), { chat: 1 });
      m.yaw = turnTo(turnTo(yaw(was), m.yaw, smooth((u - row.t) / 0.9)), yaw(face), smooth((u - row.at + 1) / 1));
      m.arms = { [-1]: { to: [-0.1, 0.98 * k, 0.32] }, 1: { to: [0.11, 0.98 * k, 0.32] } };
    } else {
      // 横木ごしに束を差し出し、食べ終わるころ、左の手で鼻づらをなでる
      const v = u - row.at,
        give = span(v, 0.4, 8.6, 0.9),
        nade = span(v, 7.6, 11.4, 0.7),
        [hx] = bobaAt(row.j),
        muzzle = [hx + 0.02, 1.13 + 0.02 * Math.sin(TAU * 1.7 * t), 3.24],
        L = (p) => toLocal(p, row.to, face);
      m = at(g, ...row.to, face);
      nadeK = nade;
      const carry = (s) => [s * 0.11, 0.98 * k, 0.32],
        hand = (s) => { const q = L(muzzle); return [q[0] + 0.06 * s, q[1], q[2] - 0.02]; };
      m.arms = { [-1]: { to: blend(carry(-1), hand(-1), give) }, 1: { to: blend(blend(carry(1), hand(1), give), L([hx + 0.09, 1.4 + 0.045 * Math.sin(3.1 * v), 3.09]), nade) } };
      m.stoop = 0.1 * give + 0.22 * nade;
      m.nod = 0.1;
      m.look = 0.12 * Math.sin(v * 0.8);
      held -= 0.13 * smooth((v - 2) / 6);
      m.taberu = give > 0.95 ? mod(t, 0.62) : null; // 食む音の間合い
    }
  } else {
    const last = rows.at(-1),
      face = Math.atan2(bobaAt(last.j)[0] - last.to[0], 3.02 - last.to[1]);
    m = Object.assign(walk(g, [back.from, back.to], (u - back.t) / back.go, back.go), { chat: 1 });
    m.yaw = turnTo(turnTo(yaw(face), m.yaw, smooth((u - back.t) / 0.9)), yaw(toPile), smooth((u - back.t - back.go + 0.5) / MAWARU));
    m.arms = { [-1]: { to: [-0.1, 0.98 * k, 0.32] }, 1: { to: [0.11, 0.98 * k, 0.32] } };
    held = Math.max(0, 1 - 0.13 * rows.length) * (1 - smooth((u - back.t - back.go) / 0.8)); // 残りは、山へ戻す
  }
  m.hold = 1;
  m.kusa_ = held > 0.05 ? { p: blend(blend(m.arms[-1].to, m.arms[1].to, 0.5), m.arms[-1].to, nadeK), k: held } : null; // 左の手がなでる間、束は右の手に
  m.boba = u;
  return m;
}
export const UMAYA = { umaya: (path, t, seconds) => MEN[path.game.order ? 'osaeru' : path.game.scene](path, t, seconds), umaban };
