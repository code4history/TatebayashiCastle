// 足軽の鉄炮の稽古（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py の teppo、道具は people_shiro_shigoto_props.js。
//
// もとの記録は『館林実記』の「足軽弓鉄炮稽古場」と、館林城屋敷割図の「鉄炮場」の字と盛り土。だれが・何人で・どんな号令で、は演出。
// 手順は、火縄銃の一般の手順（筒先から玉薬 → 玉 → 槊杖で突く → 火皿に口薬 → 火縄を吹く → 構える → 火ぶたを切る → 放つ）。館林の流派は、資料が無い。
//
// 組の座標は、射る所のまん中が原点・的のほうが前（+z）。的 g.mato = [[左, 高さ, 前], …]（角的 3 枚）。
// 射る人 3 人は、TEPPO.gap 秒ずつずれて、同じ手順（1 巡り TEPPO.round 秒）をくり返す。1 人が放つ間、ほかの 2 人は、支度をしている。
//   ite     射る人          kashira  号令の組頭（采配を上げて「構え」、振り下ろして「放て」）
//   matomi  的を見る人（放つたびに、扇で、当たり・外れを知らせる）      shitaku  射小屋の台で、玉薬の支度をする人
//
// 音の部品へ渡す値（「それからの秒」）: dan（放つ）・katsu（槊杖で突く）
import { BROW, DOWN, at, beat, blend, clamp, dirToLocal, gaze, handOf, hash, hodoku, mix, mod, seen, since, smooth, span, speak, toTeam, toward, track, unit, up, utsusu } from './people_shiro_shigoto_kata.js';

export const TEPPO = { round: 36, gap: 12, fire: 28.5, long: 1.3, grip: 0.33, rod: 0.95, smoke: 6 };
const PI = Math.PI,
  AIM = -0.72; // 構えるとき、体を右へ開く角
/** 銃の姿（人の局所）: 握り（引き金の所）G と、筒先の向き d。u は 1 巡りの中の秒。構えの向きは、体の向き a から求める。 */
export function gunAt(u, k, a) {
  const d0 = unit([-0.06, 1, 0.05]),
    B0 = [0.2 * k, 0.02, 0.3 * k],
    load = [B0[0] + d0[0] * TEPPO.grip, B0[1] + d0[1] * TEPPO.grip, B0[2] + d0[2] * TEPPO.grip, ...d0], // 床尾を地面に着けて、立てる
    prime = [-0.2 * k, 0.98 * k, 0.15 * k, ...unit([0.5, 0.06, 0.86])], // 腰の高さに寝かせる
    blow = [-0.1 * k, 1.27 * k, 0.2 * k, ...unit([0.62, 0.42, 0.66])], // 火縄を吹く
    ready = [-0.18 * k, 1.05 * k, 0.16 * k, ...unit([0.45, 0.45, 0.77])],
    t = dirToLocal([0, 0, 1], a), // 的の向き（人の局所）
    aim = [0.03 * k - 0.1 * t[2], 1.415 * k, 0.1 * k + 0.1 * t[0], t[0], 0.012, t[2]], // 頬に付けて、ねらう
    kick = beat(u, TEPPO.fire + 0.1, 0.16), // 放った反動
    q = track([[0, load], [14.6, load], [16, prime], [19, prime], [20, blow], [21.6, blow], [22.6, ready], [23.8, ready], [25.4, aim], [30.4, aim], [32.2, ready], [34.6, load], [TEPPO.round, load]], u),
    d = unit([q[3], q[4] + 0.13 * kick, q[5]]);
  return { G: [q[0] - d[0] * 0.05 * kick, q[1] + 0.04 * kick, q[2] - d[2] * 0.05 * kick], d };
}
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });
const on = (g, l) => [g.G[0] + g.d[0] * l, g.G[1] + g.d[1] * l, g.G[2] + g.d[2] * l];

function ite(path, t) {
  const g = path.game,
    k = path.k,
    i = path.ban,
    u = mod(t - i * TEPPO.gap, TEPPO.round),
    // 構える間は、体を右へ開いて、左の肩を的へ向ける
    open = smooth((u - 23.6) / 1.6) * (1 - smooth((u - 30.6) / 1.6)),
    m = at(g, g.ite[i], 0.3, AIM * open),
    gun = gunAt(u, k, AIM * open),
    A = hands(k),
    muzzle = on(gun, TEPPO.long - TEPPO.grip),
    waist = [-0.2 * k, 0.95 * k, 0.12 * k],
    pan = on(gun, 0.1);
  if (open > 0.02 && open < 0.98) Object.assign(m, { stride: 0.35 * Math.sin(PI * open), travel: 0.5 * open, speed: 0.1 });
  // 左の手: 立てた筒の中ほど → 寝かせた筒の下 → ねらう筒の下
  const hold = track([[0, 0.68], [14.6, 0.68], [16, 0.4], [24, 0.42], [31, 0.42], [34.6, 0.68], [TEPPO.round, 0.68]], u);
  A[1] = { to: on(gun, hold) };
  // 右の手: 玉薬 → 玉 → 槊杖 → 口薬 → 握り
  const above = (h) => [muzzle[0], muzzle[1] + h, muzzle[2]],
    pump = u > 10.2 && u < 13.4 ? 0.34 + 0.22 * Math.cos((2 * PI * (u - 10.2)) / 1.05) : 0.5, // 槊杖を 3 度突く
    R = track(
      [
        [0, gun.G], [1.6, gun.G], [2.6, waist], [3.1, waist], [4, above(0.08)], [5.6, above(0.07)], // 玉薬を注ぐ
        [6.4, waist], [6.9, waist], [7.7, above(0.06)], [8.5, above(0.05)], // 玉を落とす
        [9.2, on(gun, 0.72)], [9.8, above(0.5)], [10.2, above(0.56)], [13.4, above(pump)], [14, above(0.5)], [14.6, on(gun, 0.72)], // 槊杖を抜いて、突いて、戻す
        [15.6, waist], [16.2, waist], [17, [pan[0] - 0.02, pan[1] + 0.07, pan[2]]], [18.6, [pan[0] - 0.02, pan[1] + 0.06, pan[2]]], // 口薬
        [19.6, gun.G], [33, gun.G], [34.8, [-0.24 * k, 0.8 * k, 0.1 * k]], [TEPPO.round, gun.G],
      ],
      u,
    );
  A[-1] = { to: u > 10.2 && u < 13.4 ? above(pump) : R };
  m.karuka = u > 9.7 && u < 14.2 ? { p: A[-1].to, d: gun.d.map((v) => -v) } : null;
  m.teppo = { p: gun.G, d: gun.d, fuse: u > 19.2 && u < 22 ? 1 : 0 };
  // 体と首
  m.stoop = 0.06 * span(u, 2, 14.6, 1) + 0.1 * span(u, 16, 19.4, 0.7) - 0.03 * open;
  m.nod = 0.3 * span(u, 2.4, 14.4, 0.8) + 0.4 * span(u, 16.2, 19.2, 0.6) + 0.22 * span(u, 19.8, 21.8, 0.4) + 0.08 * open;
  m.look = 0.6 * open * (u > 20 ? 1 : 1) + 0.12 * span(u, 2, 14, 1);
  m.dip = 0.03 * open;
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  // 煙: 筒先と火皿から。放った所に残って、風下へ流れる
  const age = mod(u - TEPPO.fire, TEPPO.round);
  if (age < TEPPO.smoke) {
    const fired = gunAt(TEPPO.fire - 0.02, k, AIM);
    m.kemuri = { age, at: toTeam(on(fired, TEPPO.long - TEPPO.grip + 0.1), [g.ite[i], 0.3], AIM), pan: toTeam(on(fired, 0.1), [g.ite[i], 0.3], AIM) }; // 組の局所（放った所に残る）
  }
  m.dan = since(u, [TEPPO.fire], 1.5);
  m.katsu = u > 10.2 && u < 13.4 ? mod(u - 10.2 + 0.52, 1.05) : null;
  return m;
}
/** いま構えている人（組頭・的見・支度の人が見る相手）と、その人の 1 巡りの中の秒。 */
function turnOf(t) {
  const n = mod(Math.floor((t - TEPPO.fire + TEPPO.gap * 0.72) / TEPPO.gap), 3),
    u = mod(t - n * TEPPO.gap, TEPPO.round);
  return { n, u, shot: Math.floor((t - n * TEPPO.gap - TEPPO.fire) / TEPPO.round) * 3 + n };
}
function kashira(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.kashira,
    { n, u } = turnOf(t),
    a0 = toward([x, z], [g.ite[1], 0.3]),
    m = at(g, x, z, a0),
    { P, a } = seen(g, m),
    A = hands(k),
    // 采配: 「構え」で上げ、「放て」で振り下ろす
    up_ = smooth((u - 23.4) / 1.0) * (1 - smooth((u - TEPPO.fire + 0.35) / 0.28)),
    down = beat(u, TEPPO.fire + 0.1, 0.5),
    rest = [-0.26 * k, 0.86 * k, 0.16 * k],
    high = [-0.26 * k, 1.66 * k, 0.2 * k],
    low = [-0.2 * k, 0.9 * k, 0.5 * k],
    p = blend(blend(rest, high, up_), low, down);
  A[-1] = { to: p };
  A[1] = { p: up([0.2, 0.95, -0.04], k) }; // 左の手は腰
  gaze(m, P, a, [g.ite[n], 0.3], span(u, 20, TEPPO.fire, 1.2), 0.3);
  gaze(m, P, a, [g.mato[n][0], g.mato[0][2]], span(u, TEPPO.fire + 0.4, TEPPO.fire + 3.3, 0.7), 0.3); // 次の人の番（turnOf）になる前に、顔を戻し終える
  m.nod = speak(u, 23.4, 24.6, 4) + 0.3 * beat(u, TEPPO.fire, 0.3) + 0.2 * beat(u, TEPPO.fire + 3, 0.5);
  Object.assign(m, { arms: A, hold: 1, free: 0.2 });
  m.saihai = { p, d: unit([0.05 + 0.3 * down, 1 - 1.1 * down, 0.25 + 0.7 * down]) };
  return m;
}
function matomi(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.matomi,
    { n } = turnOf(t - 4),
    v = mod(t - n * TEPPO.gap - TEPPO.fire, TEPPO.round), // その人が放ってからの秒
    a0 = toward([x, z], [g.mato[1][0], g.mato[1][2]]),
    m = at(g, x, z, a0),
    { P, a } = seen(g, m),
    A = hands(k),
    hit = hash((Math.floor((t - n * TEPPO.gap - TEPPO.fire) / TEPPO.round) * 3 + n) * 3 + g.id) > 0.42, // その 1 発ごとに決まる
    show = span(v, 1.3, 4.6, 0.5),
    since_ = mod(t - 4 - TEPPO.fire + TEPPO.gap * 0.72, TEPPO.gap), // 次の人の番になってからの秒
    aite = blend(g.mato[mod(n - 1, 3)], g.mato[n], smooth(since_ / 0.7)); // 見る的を、なだらかに移す
  // 当たりは、扇を高く上げて回す。外れは、低く横に振る
  const p = hit ? [(-0.28 + 0.1 * Math.cos(5 * v)) * k, (1.78 + 0.08 * Math.sin(5 * v)) * k, 0.12 * k] : [(-0.3 + 0.2 * Math.sin(6 * v)) * k, 1.05 * k, 0.36 * k];
  A[-1] = { p: up([-0.26, 0.82, 0.1], k), to: p, k: show };
  gaze(m, P, a, [aite[0], aite[2]], 1 - smooth((v - 1.2) / 0.6) * (1 - smooth((v - 5) / 1)), 0.2);
  gaze(m, P, a, [g.ite[1], 0], show, 0.5);
  m.nod = 0.1;
  Object.assign(m, { arms: A, free: 0.2 });
  m.ogi = { open: 1 };
  return m;
}
/** 射小屋の台で、早合（1 発分の玉薬を入れた筒）に玉薬を詰める人。放つ音に、顔を上げる。 */
function shitaku(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.shitaku,
    m = at(g, x, z, 0),
    u = mod(t, 9),
    A = hands(k),
    top = g.dai, // 台の上の高さ（足もとから）
    { u: turn } = turnOf(t),
    bang = beat(turn, TEPPO.fire + 0.5, 1.2);
  // 左の手で筒を立てて持ち、右の手で、箱から匙ですくって注ぎ、栓をして、右へ並べる
  const L = [0.07 * k, top + 0.1, 0.42 * k],
    R = track([[0, [-0.25, top + 0.12, 0.45]], [1.2, [-0.33, top + 0.06, 0.5]], [2, [-0.33, top + 0.05, 0.5]], [3.2, [0.05, top + 0.22, 0.42]], [4.6, [0.05, top + 0.2, 0.42]], [5.4, [0.07, top + 0.17, 0.42]], [6.4, [0.07, top + 0.16, 0.42]], [9, [-0.25, top + 0.12, 0.45]]], u);
  A[1] = { to: [L[0] + 0.3 * span(u, 6.6, 8.6, 0.6), L[1], L[2]] };
  A[-1] = { to: R };
  m.stoop = 0.16 - 0.1 * bang;
  m.nod = 0.4 - 0.5 * bang;
  m.look = 0.2 * bang;
  Object.assign(m, { arms: A, hold: 1, free: 0 });
  return m;
}

/**
 * 夕立（people_rain.js が使う）。
 * kiri: 稽古を止める、切りのよい時（ねらっておらず、槊杖も筒に入っていない時）までの秒 [前へ, 次へ]。t は組の時計。
 * moti: 軒へ入って、出て来るまでの、手の物。鉄炮は、両の手で体の前に抱える（火皿を濡らさない）。
 */
export const AME = {
  kiri(t) {
    const v = mod(t - 9, TEPPO.gap);
    return [v, TEPPO.gap - v];
  },
  moti(path, was, w, m) {
    const k = path.k,
      q = hodoku(m, was, k, w, was.teppo ? [] : was.saihai || was.ogi ? [1] : [-1, 1]);
    if (was.teppo) {
      const gun = utsusu(was.teppo, { p: [-0.2 * k, 0.92 * k, 0.2 * k], d: unit([0.42, 0.88, 0.12]) }, w),
        grip = (n) => gun.p.map((v, i) => v + gun.d[i] * n);
      q.teppo = { ...gun, fuse: 0 };
      q.arms = { [-1]: { to: blend(handOf(was.arms[-1]), gun.p, w) }, 1: { to: blend(handOf(was.arms[1]), grip(0.3), w) } };
    } else if (was.saihai) {
      q.saihai = utsusu(was.saihai, { p: [-0.26 * k, 0.84 * k, 0.14 * k], d: unit([0.05, 1, 0.25]) }, w);
      q.arms[-1] = { to: q.saihai.p };
    } else if (was.ogi) {
      q.ogi = was.ogi;
      q.arms[-1] = { p: blend(handOf(was.arms[-1]), up([-0.26, 0.82, 0.1], k), w) };
    }
    return q;
  },
};

const YAKU = { ite, kashira, matomi, shitaku };
export function teppo(path, t) {
  return YAKU[path.yaku](path, t);
}
void BROW;
void clamp;
void mix;
