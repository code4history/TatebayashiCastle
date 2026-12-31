// 玄関の見送りと出迎えの動き（演出）。three.js に頼らない。置き場所は model3d/people_niwa.py。
//
// 登城の刻限を待つ主人: 式台の前で妻に声を掛け、門まで歩き、通りと空を見て、まだ早いと戻って来る。妻と下女（か、家の子）は、式台に手をついて送り、迎える。
// 供の中間は、門の脇で挟箱を下ろして待ち、主人が来ると担ぎ直して後ろに付く。だれが・どの家で、は演出で、館林の記録は無い。
//
// 組の原点は、式台の外の縁のまん中。組の前（+z）が庭と門の側、左が +x。g.way は、主人の立つ所から門の内までの折れ線 [[左, 前], …]、g.tomo は供の待つ所 [左, 前, 向き]、g.dai は式台の高さ。
import { DOWN, at, beat, blend, clamp, mix, mod, smooth, span, strolled, up, wrap } from './people_bugei_kata.js';

const PACE = 0.92, // 主人の歩く速さ（m/秒）
  TALK = 8.2, // 式台の前で話す秒
  WAIT = 17, // 門の内で、通りを見ている秒
  HOME = 15; // 戻ってから、式台の前で話す秒
const POLE = { ground: [-0.44, 0.39, 0.16], shoulder: [-0.17, 1.3, 0] }; // 挟箱の棒の、肩に当たる所（人の局所。people_still.js の供と同じ）
const lens = new WeakMap();
/** 時刻の割り付け。go: 向き直って歩き出す・gate: 門に着く・back: 戻り始める・home: 式台の前に着く・T: ひと巡り。 */
export function planOf(g) {
  let p = lens.get(g);
  if (p) return p;
  const w = g.way,
    L = w.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - w[i][0], q[1] - w[i][1]), 0),
    walk = L / PACE + 0.9,
    go = TALK,
    gate = go + walk,
    back = gate + WAIT,
    home = back + walk;
  lens.set(g, (p = { L, walk, go, gate, back, home, T: home + HOME }));
  return p;
}
const last = (w, n = 1) => w[w.length - n];
const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/** 主人（0）。 */
function aruji(g, k, u, p) {
  const w = g.way,
    out = heading(last(w, 2), last(w)); // 門の外への向き
  let m;
  if (u < p.go) m = at(g, ...w[0], Math.PI);
  else if (u < p.gate) m = strolled(g, w, u, p.go, p.walk, Math.PI, out);
  else if (u < p.back) m = at(g, ...last(w), out);
  else if (u < p.home) m = strolled(g, [...w].reverse(), u, p.back, p.walk, out, -Math.PI);
  else m = at(g, ...w[0], Math.PI);
  const v = u - p.gate, // 門に着いてからの秒
    r = u - p.home;
  m.bow = 0.55 * beat(u, 5.6, 0.9) + 0.35 * beat(r, 1.6, 0.9);
  if (u < p.go) {
    m.gesture = 0.8 * span(u, 1.6, 4.4, 0.6);
    m.nod = 0.3 + 0.25 * beat(u, 3.2, 0.4);
  } else if (v > 0 && u < p.back) {
    // 通りの右左を見て、空を仰ぎ、供をふり返って何か言う
    m.look = 0.75 * span(v, 1.4, 4.2, 0.7) - 0.75 * span(v, 4.8, 7.4, 0.7) + (g.tomo[0] > last(w)[0] ? 0.95 : -0.95) * span(v, 11.4, 15, 0.7);
    m.nod = -0.95 * span(v, 7.8, 10.8, 0.7) + 0.35 * (beat(v, 13, 0.35) + beat(v, 13.8, 0.35));
    m.gesture = 0.85 * span(v, 11.8, 14.6, 0.6);
  } else if (r > 0) {
    m.nod = 0.3 + 0.3 * (beat(r, 5.2, 0.35) + beat(r, 9.4, 0.35) + beat(r, 10.1, 0.35));
    m.gesture = 0.8 * span(r, 2.8, 4.8, 0.5) + 0.7 * span(r, 10.8, 12.8, 0.5);
  }
  return m;
}

/** 式台に手をついて、送り迎えする人（1 = 妻・2 = 下女）。座る所は [左, 前]。 */
const SEAT = [[0.46, -0.44], [-0.46, -0.5]];
function okuru(g, k, u, p, me) {
  const [x, z] = g.seats?.[me] ?? SEAT[me],
    m = at(g, x, z, 0),
    r = u - p.home,
    late = 0.35 * me,
    // 手をつく: 送るとき（主人が背を向けて歩き出すまで）と、迎えるとき
    send = span(u - late, 4.4, p.go + 4.6, 0.9),
    meet = span(u - late, p.home - 3.2, p.home + 2.8, 0.9),
    deep = clamp(send * (0.55 + 0.45 * span(u - late, 5.6, p.go + 3.2, 0.7)) + meet * (0.5 + 0.5 * span(u - late, p.home - 1.4, p.home + 1.8, 0.7))),
    alone = span(u, p.go + 6.4, p.home - 4.4, 1);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  m.stoop = 0.05 + 0.78 * deep;
  m.nod = 0.75 * deep + 0.1;
  // 手: 膝の上 ↔ 前の床
  const lap = (s) => [s * 0.085, 0.27 * k, 0.29 * k],
    floor = (s) => [s * 0.105, 0.045, 0.5 * k],
    down = smooth(Math.max(send, meet) * 1.15);
  let hands = { [-1]: { to: blend(lap(-1), floor(-1), down) }, 1: { to: blend(lap(1), floor(1), down) } };
  // 主人のいない間: 門のほうを見送り、2 人で話す。下女は、式台をふく
  const other = me ? 1 : -1; // 隣の人のいる側（左が正）
  if (alone > 0) {
    const w = u - (p.go + 6.4),
      long = p.home - 4.4 - (p.go + 6.4),
      fuku = me && !g.ko ? span(w, 0.42 * long, 0.92 * long, 0.8) : 0,
      talk = span(w, 0.18 * long, 0.4 * long, 0.7);
    m.look = 1.0 * other * talk * alone;
    m.nod = mix(m.nod, 0.25 * talk * Math.max(0, Math.sin(u * 3.1 + 2 * me)), alone);
    if (!me) m.gesture = 0.7 * talk * alone;
    if (fuku > 0) {
      // 雑巾を、右から左へ大きく往復させる
      const c = Math.sin(u * 2.5);
      hands = { [-1]: { to: blend(lap(-1), [-0.06 - 0.19 * c, 0.04, 0.47 * k + 0.05 * Math.cos(u * 2.5)], fuku) }, 1: { to: blend(lap(1), [0.19, 0.05, 0.36 * k], fuku) } };
      m.stoop = 0.05 + 0.62 * fuku;
      m.nod = 0.65 * fuku;
      m.fuku = fuku > 0.95 ? c : null;
    }
  } else if (r > 3) {
    // 戻った主人を見上げて、話を聞く
    m.nod = -0.25 + 0.35 * (beat(r, 6.2 + me, 0.35) + beat(r, 11.6 + 0.3 * me, 0.35));
    if (!me) m.gesture = 0.6 * span(r, 6.8, 8.8, 0.5);
  } else if (u < 4.4) m.nod = -0.25;
  m.arms = hands;
  m.free = 0;
  m.hold = 1;
  return m;
}
/** 式台の脇に立って、父を送り迎えする子（2。g.ko が真のとき）。 */
function ko(g, k, u, p) {
  const [x, z, a] = g.ko,
    m = at(g, x, z, a),
    r = u - p.home;
  m.bow = 1.5 * span(u, 6.0, p.go + 3.0, 0.8) + 1.2 * span(r, -2.2, 1.4, 0.7);
  const far = span(u, p.go + 3.6, p.home - 2.6, 1);
  // 門のほうを、伸び上がって見る
  const w = last(g.way),
    see = clamp(wrap(heading([x, z], w) - a), -1.1, 1.1);
  m.look = see * far * (0.8 + 0.2 * Math.sin(u * 0.5));
  m.stoop = -0.04 * far;
  m.nod = far * -0.1 + 0.3 * beat(r, 8, 0.4);
  return m;
}
/** 挟箱の供（3）。門の脇でしゃがんで待ち、主人が来ると担ぎ、後ろに付いて立つ。主人が戻ると、また下ろす。 */
function tomo(g, k, u, p) {
  const [x, z, a] = g.tomo,
    a0 = p.gate - 5.2, // 立ち上がって担ぐ
    a1 = p.back + 2.6, // 下ろす
    lift = smooth((u - a0 - 1.0) / 1.5) * (1 - smooth((u - a1) / 1.6)),
    grab = smooth((u - a0) / 0.9) * (1 - smooth((u - a1 - 1.8) / 0.8)),
    bend = span(u, a0 - 0.4, a0 + 2.6, 1.0) + span(u, a1 - 0.3, a1 + 2.8, 1.0),
    m = at(g, x, z, a),
    rest = 1 - clamp(span(u, a0 - 1.6, a1 + 4.4, 1.2)); // しゃがんで待っている割合
  const P = blend(POLE.ground, [POLE.shoulder[0], POLE.shoulder[1] * k, POLE.shoulder[2]], lift);
  P[0] -= 0.12 * Math.sin(Math.PI * lift);
  m.hasamibako = { p: P, tilt: 0.22 * Math.sin(Math.PI * lift) };
  m.hold = 1;
  if (rest > 0.01) Object.assign(m, { stance: 'crouch', depth: rest });
  else m.dip = 0.16 * bend || undefined;
  m.stoop = 0.12 * rest + 0.85 * bend * (1 - rest);
  // 主人が門に着くと、軽く頭を下げる
  const v = u - p.gate;
  m.bow = 0.7 * beat(v, 0.6, 0.9) + 0.6 * beat(v, 14.2, 0.8) + 0.7 * beat(u, p.back + 0.8, 0.8);
  m.nod = 0.4 * bend + 0.2 * rest;
  m.look = rest * 0.6 * Math.sin((2 * Math.PI * Math.round(p.T / 14) * u) / p.T); // ひと巡りの継ぎ目で、もとに戻る
  m.arms = {
    [-1]: { p: up(DOWN[-1], k), to: rest > 0.5 ? up([-0.16, 0.42, 0.36], k) : [P[0], P[1] + 0.26 * Math.sin(m.hasamibako.tilt), P[2] + 0.26], k: rest > 0.5 ? smooth((rest - 0.5) * 2) : grab },
    1: { p: up(DOWN[1], k), to: rest > 0.5 ? up([0.16, 0.42, 0.36], k) : up([0.13, 0.57, 0.2], k), k: rest > 0.5 ? smooth((rest - 0.5) * 2) : bend },
  };
  m.free = 0;
  return m;
}
export function genkan(path, t) {
  const g = path.game,
    k = path.k,
    p = planOf(g),
    u = mod(t, p.T);
  if (g.order === 0) return Object.assign(aruji(g, k, u, p), { free: 0 });
  if (g.order === 3) return tomo(g, k, u, p);
  if (g.order === 2 && g.ko) return ko(g, k, u, p);
  return okuru(g, k, u, p, g.order - 1);
}
export const GENKAN_KINDS = { genkan };
