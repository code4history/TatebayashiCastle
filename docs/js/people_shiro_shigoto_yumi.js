// 的場の弓の稽古（演出）。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py の yumi、道具は people_shiro_shigoto_props.js。
//
// もとの記録は『館林実記』の「足軽弓鉄炮稽古場」「弓見所 三坪程」と、寺島家の図の射小屋と的。だれが・何人で・どんな順で射たかは演出。
// 射の形は、屋敷の庭の弓（people_bugei_yumi.js。足踏み → 弓構え → 打起し → 引分け → 会 → 離れ → 残心）を、そのまま使う。館林の弓術の流派は、資料で見つかっていない。
//
// 組の座標は、射る所のまん中が原点・的のほうが前（+z）。的 g.mato = [[左, 高さ, 前], …]（3 つ）。射る人は、自分の的の正面に、左の肩を的へ向けて立つ。
// ひと巡り（MATOBA.round 秒）: 射る人 0・1・2 が、順に 2 本ずつ射る（1 人 31 秒）→ 矢取りが手を上げて出て、的の矢を抜き、射る所へ運んで返し、控えへ戻る（62 秒。その間は射ない）。
//   ite     射る人        machi  順を待つ人（弓を立てて、射を見る）
//   shihan  見て直す師範（立って見て、矢取りの出ている間に、まん中の人の肘を直す）   miru  弓見所の座敷に座って見る年寄りの師範
//   tori    矢を取りに行く人
//
// 音の部品へ渡す値（「それからの秒」）: hanare（矢が離れる）・atari（的か安土に刺さる）・nuku（矢を抜く）
import { out } from './people_koyomi.js';
import { BROW, DOWN, at, beat, blend, clamp, gaze, handOf, hash, hodoku, mix, mod, off, seen, since, smooth, span, speak, staged, stay, stroll, toward, track, up } from './people_shiro_shigoto_kata.js';
import { yumi as shoot } from './people_bugei_yumi.js';

const PI = Math.PI,
  SHOT = 15.5,
  LOOSE = 9.6,
  FLY = 0.62; // 矢が的まで飛ぶ秒
export const MATOBA = { each: 2 * SHOT, fetch: 62, round: 3 * 2 * SHOT + 62, pull: 2.0, out: 6, stop: 5.6 }; // stop: 的 1 つに掛ける秒（2 本抜いて、次の的へ移る）
/** 射る人 i の j 本めの矢が、刺さる時刻（巡りの中の秒）。 */
export const landAt = (i, j) => i * MATOBA.each + j * SHOT + LOOSE + FLY;
/** 矢取りが、的 i の j 本めを抜く時刻。 */
export const pullAt = (i, j) => 3 * MATOBA.each + MATOBA.out + (2 - i) * MATOBA.stop + 1.2 + j * MATOBA.pull; // 右の的（2）から
/** 矢の刺さる所（組の局所 [左, 高さ, 前]）。巡りごとに変わる。3 本に 1 本ほどは、的を外して安土に刺さる。 */
export function hitAt(g, round, i, j) {
  const [x, y, z] = g.mato[i],
    h = hash(round * 7 + i * 3 + j + g.id),
    miss = h > 0.64,
    r = miss ? 0.26 + 0.3 * hash(h * 91) : 0.15 * hash(h * 57),
    a = 2 * PI * hash(h * 13 + 1);
  return [x + r * Math.cos(a), Math.max(0.25, y + r * Math.sin(a) * (miss ? 0.7 : 1)), z + (miss ? 0.18 : 0)];
}
const hands = (k) => ({ [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } });

/** 射る人。 */
function ite(path, t) {
  const g = path.game,
    i = path.ban,
    u = mod(t, MATOBA.round),
    round = Math.floor(t / MATOBA.round),
    s = u - i * MATOBA.each,
    mine = s >= 0 && s < MATOBA.each,
    own = { ...g, c: out(g, g.ite[i], 0) }, // 自分の立つ所を原点にした組（弓の動きは、原点に立つ人を返す）
    m = shoot({ ...path, game: own }, mine ? s : 0);
  delete m.makiwara;
  // 飛ぶ矢: 離れた所から、的の刺さる所へ
  const j = s < SHOT ? 0 : 1,
    v = s - j * SHOT - LOOSE;
  if (m.ya?.fly != null) m.ya = null;
  if (mine && v >= 0 && v < FLY) {
    const from = shoot({ ...path, game: own }, j * SHOT + LOOSE - 0.02).ya;
    m.tobu = { k: v / FLY, from: from?.nock ?? [0.5, 1.3, 0.1], to: hitAt(g, round, i, j) };
  }
  // 刺さっている自分の矢（矢取りが抜くまで）
  m.sasaru = [0, 1].filter((n) => u >= landAt(i, n) && u < pullAt(i, n)).map((n) => hitAt(g, round, i, n));
  if (!mine) {
    // 順を待つ・矢取りを待つ: 弓を立てて、射る人と的を見る
    const who = Math.min(2, Math.floor(u / MATOBA.each)),
      { P, a } = seen(g, m);
    if (u < 3 * MATOBA.each) gaze(m, P, a, who === i ? [g.ite[i], 20] : [g.ite[who], 0.3], 0.7 * span(mod(u, MATOBA.each), 6, 13, 1.5), 0);
    else {
      m.look = (m.look ?? 0) + 0.9 * span(u - 3 * MATOBA.each, 2, 30, 3); // 矢取りの行く、的のほうを見る
      m.nod = (m.nod ?? 0) + speak(u - 3 * MATOBA.each, 34 + 4 * i, 38 + 4 * i);
    }
    m.atari = null;
    m.hanare = null;
  }
  m.atari = mine ? since(s, [LOOSE + FLY, SHOT + LOOSE + FLY], 1) : null;
  return m;
}
/** 順を待つ人: 弓を立てて持ち、射を見る。矢取りが返しに来ると、矢を受ける。 */
function machi(path, t) {
  const g = path.game,
    k = path.k,
    n = path.ban,
    [x, z] = g.machi[n],
    u = mod(t, MATOBA.round),
    m = at(g, x, z, x < 0 ? -0.35 : 0.35),
    { P, a } = seen(g, m),
    A = hands(k),
    who = Math.min(2, Math.floor(u / MATOBA.each)),
    v = mod(u, SHOT);
  gaze(m, P, a, [g.ite[who], 0.2], u < 3 * MATOBA.each ? 0.8 * span(v, 2, 9.4, 1) : 0, 0.2);
  gaze(m, P, a, [g.mato[who][0], g.mato[0][2]], u < 3 * MATOBA.each ? span(v, 9.5, 13.5, 0.6) : 0.5 * span(u - 93, 4, 30, 3), 0);
  m.nod = 0.1 + (u < 3 * MATOBA.each ? 0.25 * beat(v, 11.4, 0.5) : 0);
  // 弓は、左の手で立てて持つ（下の端を地面に着ける）
  A[1] = { p: up([0.27, 0.8, 0.2], k) };
  m.tateyumi = { p: up([0.27, 0.8, 0.2], k) };
  Object.assign(m, { arms: A, free: 0.3 });
  return m;
}
/** 矢取りの段取り（巡りの中の秒 u）。返すのは { m の段, have: 手に持つ矢の数 }。 */
function tori(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, MATOBA.round),
    T0 = 3 * MATOBA.each,
    e = u - T0, // 出てからの秒
    home = g.tori,
    far = g.mato[0][2],
    front = g.mato.map((q) => [q[0] + 0.42, far - 0.62]), // 的の脇（矢に手の届く所）
    aHome = toward(home, [g.ite[1], 0]),
    tate = g.tate,
    walk = Math.hypot(tate[0] - front[0][0], tate[1] - front[0][1]),
    tGo = MATOBA.out + 2 * MATOBA.stop + 4.4, // 抜き終わって、歩き出す
    tCarry = walk / 1.3,
    tGive = tGo + tCarry,
    tBack = tGive + 3.4,
    tHome = MATOBA.fetch - tBack,
    aT = -PI / 2 - 0.5, // 的の脇で、的のほうを向く
    stages = [
      [-1e9, stay(g, home, aHome)],
      [1.6, stroll(g, [home, front[2]], aHome, aT, MATOBA.out - 1.6)],
      [MATOBA.out, stay(g, front[2], aT)],
      [MATOBA.out + MATOBA.stop - 1.4, stroll(g, [front[2], front[1]], aT, aT, 1.4)],
      [MATOBA.out + MATOBA.stop, stay(g, front[1], aT)],
      [MATOBA.out + 2 * MATOBA.stop - 1.4, stroll(g, [front[1], front[0]], aT, aT, 1.4)],
      [MATOBA.out + 2 * MATOBA.stop, stay(g, front[0], aT)],
      [tGo, stroll(g, [front[0], [front[0][0] - 1.6, far - 2.2], tate], aT, PI - 0.6, tCarry)],
      [tGive, stay(g, tate, PI - 0.6)],
      [tBack, stroll(g, [tate, [home[0] - 0.6, far - 3], home], PI - 0.6, aHome, tHome)],
    ],
    m = staged(stages, e),
    { here } = seen(g, m),
    A = hands(k);
  // 出る前に、手を上げて声を掛ける
  const hail = span(e, 0, 2, 0.5);
  if (hail > 0) A[-1] = { p: up(DOWN[-1], k), to: [-0.24 * k, 1.62 * k, 0.16 * k], k: hail };
  // 的の順は、右（2）→ 左（0）。1 本ずつ、右の手で抜いて、左の手に束ねる
  let have = 0,
    nuku = null;
  for (let n = 0; n < 6; n++) {
    const i = 2 - Math.floor(n / 2),
      j = n % 2,
      at_ = pullAt(i, j) - T0,
      v = e - at_ + 1.0;
    if (e >= at_) have++;
    if (v > 0 && v < 1.6) {
      const p = hitAt(g, Math.floor(t / MATOBA.round), i, j),
        grip = here([p[0], p[1], p[2] - 0.22 - 0.3 * smooth((v - 1.0) / 0.5)]);
      A[-1] = { p: up(DOWN[-1], k), to: grip, k: span(v, 0, 1.6, 0.4) };
      m.stoop = 0.3 * clamp((1.0 - p[1]) / 0.8) * span(v, 0, 1.6, 0.4);
      m.nod = 0.3 * span(v, 0, 1.6, 0.4);
      if (v > 1.0) nuku = v - 1.0;
    }
  }
  if (e >= tGive + 1.6 || e < 0) have = 0;
  // 束ねた矢は、左の手に。返すときは、両手で差し出す
  const bundle = span(e, MATOBA.out + 2.2, tGive + 1.8, 0.6); // 抜いた矢を、左の手に束ねて持つ
  if (bundle > 0) A[1] = { p: blend(up(DOWN[1], k), up([0.26, 0.86, 0.14], k), bundle) };
  const give = span(e, tGive + 0.3, tGive + 2.6, 0.6);
  if (give > 0) {
    A[1] = { p: blend(up(DOWN[1], k), up([0.26, 0.86, 0.14], k), bundle), to: [0.1 * k, 0.95 * k, 0.45 * k], k: give };
    m.bow = 0.5 * beat(e, tGive + 1.5, 0.8);
  }
  // 控えでは、的の脇にしゃがんで待つ。射の間は、矢の行方を見る
  if (e < 0 || e > MATOBA.fetch - 0.5) {
    const v = mod(u, SHOT);
    m.look = -0.6 * span(v, 9.6, 12.5, 0.5);
    m.nod = 0.1 + 0.2 * beat(v, 11, 0.5);
  }
  Object.assign(m, { arms: A, free: 0 });
  m.ya_ = have;
  m.nuku = nuku;
  return m;
}
/** 立って見て、直す師範。矢取りの出ている間に、まん中の人のそばへ寄って、肘を上げる形を、手でして見せる。 */
function shihan(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, MATOBA.round),
    home = g.shihan,
    T0 = 3 * MATOBA.each,
    near = [g.ite[1] + 0.75, -0.55],
    a0 = toward(home, [g.ite[1], 0.3]),
    a1 = toward(near, [g.ite[1], 0.1]),
    stages = [[-1e9, stay(g, home, a0)], [T0 + 8, stroll(g, [home, near], a0, a1, 3)], [T0 + 11, stay(g, near, a1)], [T0 + 36, stroll(g, [near, home], a1, a0, 3.4)], [T0 + 39.4, stay(g, home, a0)]],
    m = staged(stages, u),
    { P, a } = seen(g, m),
    A = hands(k),
    who = Math.min(2, Math.floor(u / MATOBA.each)),
    v = mod(u, SHOT),
    e = u - T0;
  for (const s of [-1, 1]) A[s] = { p: up([s * 0.09, 0.93, -0.13], k) }; // 後ろ手
  if (u < T0) {
    gaze(m, P, a, [g.ite[who], 0.2], 0.9 * span(v, 1.5, 9.5, 1), 0.3);
    gaze(m, P, a, [g.mato[who][0], g.mato[0][2]], span(v, 9.6, 13.4, 0.5), 0.2);
    m.nod = 0.25 * beat(v, 12, 0.5);
  } else {
    // 引く形を、両手でして見せる（左の手を的へ伸ばし、右の手を耳の後ろへ引く）
    const show = span(e, 14, 24, 1.2),
      talk = span(e, 12, 34, 1);
    if (show > 0) {
      A[1] = { p: up([0.09, 0.93, -0.13], k), to: [0.5 * k, 1.32 * k, 0.24 * k], k: show };
      A[-1] = { p: up([-0.09, 0.93, -0.13], k), to: [-0.3 * k, (1.34 + 0.04 * Math.sin(1.6 * e)) * k, 0.0], k: show };
    }
    m.nod = speak(e, 12.5, 16) + speak(e, 25, 31) + 0.2 * beat(e, 33, 0.6);
    gaze(m, P, a, [g.ite[1], 0], talk, 0.2);
  }
  Object.assign(m, { arms: A, free: 0.4 });
  return m;
}
/** 弓見所の座敷に座って見る、年寄りの師範。扇で膝を打ち、うなずく。 */
function miru(path, t) {
  const g = path.game,
    k = path.k,
    [x, z] = g.miru,
    u = mod(t, MATOBA.round),
    a0 = toward([x, z], [g.ite[1], 0]),
    m = at(g, x, z, a0),
    { P, a } = seen(g, m),
    who = Math.min(2, Math.floor(u / MATOBA.each)),
    v = mod(u, SHOT),
    lap = (s) => [s * 0.11 * k, 0.262 * k, 0.2 * k];
  Object.assign(m, { stance: 'seiza', depth: 1, hold: 1 });
  if (u < 3 * MATOBA.each) {
    gaze(m, P, a, [g.ite[who], 0.2], 0.9 * span(v, 1.5, 9.5, 1), 0.25);
    gaze(m, P, a, [g.mato[who][0], g.mato[0][2]], span(v, 9.6, 13.6, 0.5), 0.25);
  }
  const tap = beat(v, 12.2, 0.35) * (u < 3 * MATOBA.each ? 1 : 0); // 当たりに、扇で膝を打つ
  m.arms = { [-1]: { to: [lap(-1)[0], lap(-1)[1] + 0.07 * (1 - tap) * span(v, 11.6, 12.8, 0.3), lap(-1)[2]] }, 1: { to: lap(1) } };
  m.nod = 0.1 + 0.3 * beat(v, 12.6, 0.5);
  m.stoop = 0.04;
  m.ogi = 1;
  return m;
}

/**
 * 夕立（people_rain.js が使う）。
 * kiri: 稽古を止める、切りのよい時（弓を下ろしていて、矢も飛んでいない時）までの秒 [前へ, 次へ]。t は組の時計。
 * moti: 軒へ入って、出て来るまでの、手の物。弓は左の手に提げたまま、抜いた矢の束も持ったまま。的に刺さった矢は、そのまま残る。
 */
export const AME = {
  kiri(t) {
    const u = mod(t, MATOBA.round),
      v = u < 3 * MATOBA.each ? mod(u, SHOT) : 0;
    return [v, SHOT - v];
  },
  moti(path, was, w, m) {
    const own = !!(was.yumi || was.tateyumi || was.ya_),
      q = hodoku(m, was, path.k, w, own ? [-1] : [-1, 1]);
    if (own) q.arms[1] = { p: was.ya_ ? blend(handOf(was.arms[1]), up([0.26, 0.86, 0.14], path.k), w) : handOf(was.arms[1]) };
    return Object.assign(q, { yumi: was.yumi && { ...was.yumi, draw: 0, buzz: 0 }, tateyumi: was.tateyumi, ya_: was.ya_, sasaru: was.sasaru });
  },
};

const YAKU = { ite, machi, tori, shihan, miru };
export function matoba(path, t) {
  return YAKU[path.yaku](path, t);
}
void blend;
void mix;
void off;
void track;
void BROW;
