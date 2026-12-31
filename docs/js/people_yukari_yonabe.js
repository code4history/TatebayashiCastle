// 岡谷瑳磨介の家の夜: 1 つの行灯を、妻と瑳磨介が、代わりばんこに使う。three.js に頼らない。
//
// もとにした記録は docs/research/yukari.md の 4 節: 「夏分行灯を一人で専有することは出来ず、即ち妻が半夜行灯を使へば自分は夜半に起出でゝ、さうして勉強した」。
// 妻の仕事（縫い物）・起こし方・部屋の使い方は、この模型で決めた。
//
// 筋: 妻が行灯のそばで縫い物をしている。瑳磨介は枕屏風のかげで寝ている。縫い終えた妻が、瑳磨介を起こし、行灯を机へ運んで、寝床に入る。
// 瑳磨介は、本を読み、書き、舟をこいで、頬をつねって目を覚まし、また読む。それから行灯をもとの所へ返し、妻を起こして、寝床に戻る。
//
// 座敷の座標: 十畳のまん中が原点・+z が裏の庭・+x は庭を向いた人の左。y は畳の面が 0。
import { add, clamp, smooth, unit } from './people_yukari_hone.js';
import { EASE, TE, Yaku, aruku, mirror, toward } from './people_yukari_kata.js';
import { Mono } from './people_yukari_mono.js';
import { LOOK as IE } from './people_yukari_okanoya.js';

const PI = Math.PI,
  TAU = PI * 2,
  UP = [0, 1, 0];
export const LOOK = { tsuma: IE.tsuma, samanosuke: IE.samanosuke };

// ---- 所 ----
/** 縫い物をする所・机と、その前に座る所・行灯の 2 つの置き場所（縫い物の時・机の時）・寝床・起こすときに座る所。 */
export const NUU = { x: -1.0, z: 0.15, a: 0.95 },
  TSUKUE = { x: -0.42, z: -0.72 },
  YOMU = { x: -0.42, z: -1.31, a: 0 },
  AKARI = [[-0.4, 0.3], [0.23, -0.95]],
  NEDOKO = { x: 1.25, z: -1.19 },
  OKOSU = { x: 0.5, z: -0.42 };
const FUTON_H = 0.085,
  yuka = (x, z) => (Math.abs(x - NEDOKO.x) < 0.45 && Math.abs(z - NEDOKO.z) < 0.9 ? FUTON_H : 0),
  /** 寝たときの腰・布団の上に立つ所。 */
  KOSHI = { x: NEDOKO.x, z: NEDOKO.z + 0.03 },
  TATSU = { x: 1.17, z: -1.42 },
  HARIBAKO = [-0.94, 0, 0.7],
  OKU = [-0.65, 0.004, 0.6], // 縫い物を置く所
  HON = [-0.27, 0.281, -0.785],
  KAMI = [-0.57, 0.281, -0.785],
  SUZURI = [-0.785, 0.28, -0.765],
  TOTTE = 0.692; // 行灯の持ち手の高さ

const IRO = (p, f, n, hold = 'hira', pole = null) => ({ stage: true, p, f, n, hold, ...(pole && { pole }) });
/** 足を前へ伸ばして座る・寝る。 */
const ASHI = (s) => ({ a: [s * 0.085, 0.07, 0.732], yaw: s * 0.22, pitch: -1.2, knee: [s * 0.15, 1, 0.12] }),
  NAGAZA = { hip: [0, 0.112, 0], pelvis: -0.15, feet: { R: ASHI(-1), L: ASHI(1) } },
  NERU = { ...NAGAZA, pelvis: -1.42 },
  NETA = { lean: -1.5, curl: 0.2, roll: 0, twist: 0 },
  /** 夜着の中の手（腹の上）。 */
  NAKA = { p: [-0.175, 0.13, 0.03], f: [0.25, 0, 1], n: [0.2, -1, 0], hold: 'hira', free: true, pole: [-0.5, -0.6, -0.1] };
const HIZA = TE.hiza;

/** 値の移り変わりの帳面。 */
class Suji {
  constructor(v) {
    this.keys = [[-1e9, 0, v]];
  }
  to(t, long, v) {
    this.keys.push([t, long, v]);
    return this;
  }
  at(t) {
    let v = 0;
    for (const [t0, long, q] of this.keys) {
      if (t0 > t) break;
      const w = typeof q === 'function' ? q(t) : q;
      v = long ? v + (w - v) * smooth((t - t0) / long) : w;
    }
    return v;
  }
}

function make() {
  const T = new Yaku({ ...NUU, shisei: 'seiza', h: LOOK.tsuma.h, yuka, karada: { lean: 0.14, curl: 0.2 }, kao: [0.05, 0.52, 0] }),
    S = new Yaku({ ...KOSHI, a: 0, shisei: NERU, h: LOOK.samanosuke.h, yuka, karada: NETA, R: NAKA, L: mirror(NAKA), kao: [0, -1.38, 0] }),
    andon = new Mono('andon', { on: 'yuka', p: [AKARI[0][0], 0, AKARI[0][1]], y: UP, z: [-1, 0, 0] }),
    nuno = new Mono('nuno', null),
    fude = new Mono('fude', { on: 'yuka', p: [SUZURI[0] - 0.049, SUZURI[1] + 0.035, SUZURI[2] + 0.02], y: [0, 0, 1], z: [1, 0, 0] }),
    mi = new Suji(1), // 夜着の中の、上体のふくらみ
    ashi = new Suji(1), // 足のふくらみ
    mekuri = new Suji(0), // めくり返した割合
    ito = new Suji(1), // 糸が付いているか
    hari = new Suji(1), // 針が見えるか
    tatami = new Suji(0),
    page = new Suji(0),
    ji = new Suji(0), // 書いた分
    toko = new Suji(1), // 夜着のかげ（寝ている人に、灯が届かない）: 瑳磨介
    tokoT = new Suji(0),
    w = {};
  S.lids(-1, 0.1, 1);

  // ================================================================ 縫い物
  /** 布は、膝の上の、両の手の間に張る。縫い目が、妻から見て左右に通る。 */
  const HIZANUNO = (s) => {
      const q = T.whereAt(s);
      return { p: Yaku.stage(q, [0.01, 0.43, 0.3]), y: unit(Yaku.dirStage(q, [0, 0.88, -0.47])), z: unit(Yaku.dirStage(q, [0, 0.47, 0.88])) };
    },
    nunoTen = (f, [x, y, z]) => {
      const X = [f.y[1] * f.z[2] - f.y[2] * f.z[1], f.y[2] * f.z[0] - f.y[0] * f.z[2], f.y[0] * f.z[1] - f.y[1] * f.z[0]];
      return add(add(add(f.p, X, x), f.y, y), f.z, z);
    },
    nunoNi = (f, p) => {
      const X = [f.y[1] * f.z[2] - f.y[2] * f.z[1], f.y[2] * f.z[0] - f.y[0] * f.z[2], f.y[0] * f.z[1] - f.y[1] * f.z[0]], d = add(p, f.p, -1), dot = (a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2];
      return [dot(X), dot(f.y), dot(f.z)];
    },
    /** 右の手の、つまむ指の先（舞台の座標）。 */
    yubi = (y, s) => { const q = y.core(s), h = q.R; return Yaku.stage(q.where, add(add(h.p, h.f, 0.062), h.n, 0.02)); },
    HITO = 2.5; // 一針の秒
  /** 針を持つ右の手: 布に刺して、糸を引き上げ、戻る。 */
  const nuuR = (t0) => (s) => {
      const u = (((s - t0) % HITO) + HITO) % HITO / HITO, up = u < 0.3 ? 0 : u < 0.62 ? smooth((u - 0.3) / 0.32) : u < 0.72 ? 1 : 1 - smooth((u - 0.72) / 0.28), poke = u < 0.3 ? 0.012 * Math.sin((u / 0.3) * PI) : 0,
        q = T.whereAt(s), a = nunoTen(HIZANUNO(s), [-0.012 - 0.17 * up, 0.012 + 0.25 * up - poke, 0.02 * up]),
        f = unit(Yaku.dirStage(q, [0.62 + 0.1 * up, -0.55 + 0.75 * up, 0.42])), n = unit(Yaku.dirStage(q, [0.35, -0.55, -0.75]));
      return IRO(add(add(a, f, -0.062), n, -0.02), f, n, 'tsumami', Yaku.dirStage(q, [-0.9, -0.35, -0.1]));
    },
    nuuL = (s) => {
      const q = T.whereAt(s), a = nunoTen(HIZANUNO(s), [0.115, -0.006, 0.0]), f = unit(Yaku.dirStage(q, [-0.75, 0.1, 0.55]));
      return IRO(add(a, f, -0.05), f, unit(Yaku.dirStage(q, [-0.2, 0.9, -0.3])), 'tsumami', Yaku.dirStage(q, [0.9, -0.35, -0.1]));
    };
  nuno.keys[0].at = { on: HIZANUNO };
  T.keys.R[0].v = nuuR(0);
  T.keys.L[0].v = nuuL;
  // 針を、髪の油に通す
  const KAMI1 = 4 * HITO - 0.45;
  T.hand('R', KAMI1, 0.6, { p: [-0.118, 1.5, 0.03], f: [0.5, 0.75, 0.25], n: [0.75, -0.3, -0.3], hold: 'tsumami', pole: [-0.95, -0.2, 0] });
  T.look(KAMI1, 0.5, [0.18, 0.25, 0.1]);
  for (const k of [0, 1]) {
    T.hand('R', KAMI1 + 0.65 + 0.9 * k, 0.45, { p: [-0.125, 1.53, -0.055], f: [0.5, 0.8, -0.1], n: [0.8, -0.2, -0.2], hold: 'tsumami', pole: [-0.95, -0.1, 0] });
    if (!k) T.hand('R', KAMI1 + 1.12, 0.4, { p: [-0.118, 1.5, 0.03], f: [0.5, 0.75, 0.25], n: [0.75, -0.3, -0.3], hold: 'tsumami', pole: [-0.95, -0.2, 0] });
  }
  ito.to(KAMI1 - 0.05, 0, 1);
  const N2 = KAMI1 + 2.1;
  T.hand('R', N2, 0.65, nuuR(N2 + 0.65));
  T.look(N2, 0.5, [0.05, 0.52, 0]);
  // 縫い終わり: 糸をかみ切り、針を針山へ
  const OWARI = N2 + 0.65 + 5 * HITO;
  w.owari = OWARI;
  const KUCHI = (s) => { const q = T.core(s); return { p: Yaku.stage(q.where, q.chest.point([0.035, 1.3, 0.25])), y: unit(Yaku.dirStage(q.where, [0, -0.2, -0.97])), z: unit(Yaku.dirStage(q.where, [0, 0.97, -0.2])) }; };
  nuno.put(OWARI, { on: KUCHI }, 0.7);
  T.hand('L', OWARI, 0.7, { p: [0.15, 1.27, 0.23], f: [-0.75, 0.4, 0.35], n: [-0.4, -0.2, -0.85], hold: 'tsumami', pole: [0.8, -0.7, 0] });
  T.hand('R', OWARI, 0.7, { p: [-0.09, 1.3, 0.24], f: [0.75, 0.4, 0.2], n: [0.4, -0.2, -0.85], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
  T.trunk(OWARI, 0.7, { lean: 0.12, curl: 0.26 });
  T.look(OWARI, 0.6, [0.1, 0.42, 0.16]);
  T.aku(OWARI + 0.6, OWARI + 1.05, 0.4);
  T.hand('R', OWARI + 1.1, 0.35, { p: [-0.2, 1.26, 0.3], f: [0.6, 0.35, 0.6], n: [0.5, -0.3, -0.8], hold: 'tsumami', pole: [-0.9, -0.6, 0] }, { ease: EASE.hayai });
  T.look(OWARI + 1.1, 0.35, [0.02, 0.4, -0.04]);
  ito.to(OWARI + 1.12, 0, 0);
  const H1 = OWARI + 1.6, HARIYAMA = add(HARIBAKO, [0.03, 0.235, 0]);
  T.look(H1, 0.4, { to: [HARIBAKO[0], HARIBAKO[2], 0.2], max: 1.3 });
  T.trunk(H1, 0.5, { lean: 0.32, curl: 0.12, twist: -0.3 });
  T.hand('R', H1, 0.6, IRO(add(HARIYAMA, [-0.02, 0.062, -0.012]), [0.15, -0.95, 0.2], [0.8, 0, -0.5], 'tsumami', [-0.8, 0.1, -0.4]));
  hari.to(H1 + 0.62, 0, 0);
  // 縫い物をたたんで、わきへ
  const O1 = H1 + 0.85;
  T.hand('R', O1, 0.5, { p: [-0.13, 1.2, 0.27], f: [0.6, 0.3, 0.7], n: [0.5, 0.4, -0.7], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
  T.trunk(O1, 0.5, { lean: 0.12, curl: 0.12 });
  T.look(O1, 0.4, [0, 0.5, 0]);
  tatami.to(O1 + 0.45, 0.6, 1);
  T.hand('L', O1 + 0.45, 0.6, { p: [-0.06, 1.13, 0.29], f: [-0.6, 0.2, 0.75], n: [-0.4, 0.4, -0.8], hold: 'tsumami', pole: [0.8, -0.7, 0] });
  T.trunk(O1 + 1.15, 0.55, { lean: 0.6, curl: 0.12, twist: -0.12 });
  T.look(O1 + 1.15, 0.4, { to: [OKU[0], OKU[2], 0] });
  nuno.put(O1 + 1.15, { on: 'yuka', p: OKU, y: [0, -1, 0], z: [0.4, 0, 0.9] }, 0.6); // たたんだ半分が、上に来る
  T.hand('R', O1 + 1.15, 0.6, IRO(add(OKU, [-0.17, 0.045, -0.05]), [0.6, -0.45, 0.65], [0.3, -0.9, -0.3], 'hira', [-0.8, 0.2, -0.3]));
  T.hand('L', O1 + 1.15, 0.6, IRO(add(OKU, [0.03, 0.05, -0.12]), [0.1, -0.45, 0.9], [-0.1, -0.9, -0.4], 'hira', [0.8, 0.2, -0.3]));
  T.trunk(O1 + 1.9, 0.5, { lean: 0.08, curl: 0.05 });
  T.hand('RL', O1 + 1.9, 0.5, HIZA);

  // ---- 起こす・寝床から出る・入る（二人とも同じ） ----
  /** 寝床のそばに座って、腰のあたりをたたく。返り値は、たたき終わり。 */
  const okosu = (y, t0) => {
    const p = [KOSHI.x - 0.17, 0.42, KOSHI.z + 0.2], up = (s) => { const u = (s - t0) / 0.42; return u < 0 || u > 4 ? 0.05 : 0.075 * Math.abs(Math.sin(PI * u)); };
    y.trunk(t0 - 0.55, 0.5, { lean: 0.56, curl: 0.1, twist: 0.14 });
    y.look(t0 - 0.5, 0.4, { to: [NEDOKO.x, NEDOKO.z - 0.6, 0.3] });
    y.hand('R', t0 - 0.5, 0.45, (s) => IRO(add(p, [0, up(s), 0]), [0.75, -0.25, -0.6], [0.1, -1, 0.1], 'hira', [-0.3, 0.3, 0.9]));
    y.say(t0 + 0.5, t0 + 1.7, { big: 0.4 });
    y.trunk(t0 + 1.9, 0.5, { lean: 0.12, curl: 0.05 });
    y.hand('R', t0 + 1.85, 0.5, HIZA);
    return t0 + 1.7;
  };
  /** 目を覚まして、起き上がる。返り値は、起きた時刻。 */
  const okiru = (y, t0, kage) => {
    y.lids(t0, 0.3, 0.3);
    y.look(t0 + 0.05, 0.5, [-0.35, -1.1, 0]);
    const E = { stage: true, p: [KOSHI.x + 0.3, FUTON_H + 0.06, KOSHI.z - 0.3], f: [0.2, -0.3, -0.9], n: [0, -1, 0.2], hold: 'hira', pole: [0.7, 0.4, -0.6] };
    y.hand('L', t0 + 0.4, 0.45, E);
    y.hand('R', t0 + 0.4, 0.5, { p: [-0.14, 0.42, -0.1], f: [0.4, 0.3, 0.85], n: [0.2, -0.9, 0.3], hold: 'hira', free: true, pole: [-1, 0.1, 0] });
    y.trunk(t0 + 0.55, 1.25, { lean: 0.16, curl: 0.24 });
    y.pose(t0 + 0.55, 1.25, NAGAZA);
    y.look(t0 + 0.6, 1.1, [-0.2, 0.25, 0]);
    y.hand('R', t0 + 1.0, 0.7, { p: [-0.13, 0.36, 0.3], f: [0.25, -0.1, 1], n: [0.1, -1, 0], hold: 'hira', free: true, pole: [-1, 0.1, 0] });
    mekuri.to(t0 + 0.55, 1.15, 0.62);
    mi.to(t0 + 0.55, 0.8, 0);
    kage.to(t0 + 0.7, 0.8, 0.25);
    y.lids(t0 + 0.9, 0.4, 0.15);
    y.hand('L', t0 + 1.5, 0.5, { p: [0.17, 0.3, 0.26], f: [-0.3, -0.2, 0.95], n: [0, -1, 0], hold: 'hira', free: true, pole: [1, 0.1, 0] });
    return t0 + 1.9;
  };
  /** 目をこする。 */
  const kosuru = (y, t0, side = 'R') => {
    const k = side === 'R' ? 1 : -1, te = (s) => { const g = 0.016 * Math.sin((s - t0) * TAU * 1.7), v = { p: [-0.055 + g, 1.45, 0.165], f: [0.45, 0.85, -0.15], n: [0.25, 0.05, -0.97], hold: 'kobushi', pole: [-0.75, -0.7, 0.1] }; return k > 0 ? v : mirror(v); };
    y.hand(side, t0, 0.45, te);
    y.look(t0 + 0.05, 0.45, [0.02, 0.22, 0.06]);
    y.lids(t0 + 0.2, 0.25, 1);
    y.lids(t0 + 1.35, 0.3, 0);
    return t0 + 1.5;
  };
  /** 夜着をのけて、寝床から出て、立つ。返り値は、立った時刻。 */
  const deru = (y, t0, kage) => {
    mekuri.to(t0, 0.7, 1);
    ashi.to(t0 + 0.1, 0.7, 0);
    kage.to(t0 + 0.3, 0.8, 0);
    y.trunk(t0, 0.5, { lean: 0.42, curl: 0.12 });
    y.pose(t0 + 0.1, 0.75, 'hizadachi');
    y.shift(t0 + 0.1, 0.75, [TATSU.x - 0.04, KOSHI.z + 0.1], { yaw: -0.35, feet: true });
    y.hand('RL', t0 + 0.5, 0.5, 'sageru');
    y.pose(t0 + 0.85, 0.35, 'katahiza');
    y.pose(t0 + 1.2, 0.55, 'sugu');
    y.trunk(t0 + 1.2, 0.55, { lean: 0.06, curl: 0.05 });
    y.look(t0 + 0.9, 0.5, [0, 0.05, 0]);
    return t0 + 1.75;
  };
  /** 寝床に入る: 布団の上に立ち、座って足を入れ、夜着を引き寄せて、横になる。返り値は、寝た時刻。 */
  const neru = (y, t0, kage) => {
    y.trunk(t0, 0.45, { lean: 0.4, curl: 0.1 });
    y.pose(t0, 0.55, 'katahiza');
    y.pose(t0 + 0.5, 0.45, 'hizadachi');
    y.look(t0, 0.5, [0, 0.4, 0]);
    y.pose(t0 + 0.95, 0.85, NAGAZA);
    y.shift(t0 + 0.95, 0.85, [KOSHI.x, KOSHI.z], { yaw: 0, feet: false });
    y.trunk(t0 + 0.95, 0.6, { lean: 0.3, curl: 0.2 });
    ashi.to(t0 + 1.05, 0.75, 1);
    mekuri.to(t0 + 1.0, 0.8, 0.62);
    kage.to(t0 + 1.0, 0.8, 0.25);
    const eri = (s) => { const m = 0.86 * mekuri.at(s), e = m < 0.055 ? 0 : 2 * m - 0.11; return NEDOKO.z - 0.545 + e; }, // 襟の所（z）
      te = (k) => (s) => ({ stage: true, p: [KOSHI.x + k * 0.2, 0.33 + 0.1 * smooth((eri(s) - NEDOKO.z) / 0.5), Math.min(eri(s) + 0.03, KOSHI.z + 0.62)], f: [-0.3 * k, -0.35, 0.9], n: [0, -0.95, -0.35], hold: 'tsumami', pole: [k, 0.15, -0.1] });
    y.hand('R', t0 + 1.35, 0.55, te(-1));
    y.hand('L', t0 + 1.35, 0.55, te(1));
    const B = t0 + 2.05;
    y.trunk(B, 1.45, NETA);
    y.pose(B, 1.45, NERU);
    y.look(B, 1.3, [0, -1.38, 0]);
    mekuri.to(B + 0.25, 1.25, 0);
    mi.to(B + 0.7, 0.75, 1);
    kage.to(B + 0.8, 0.7, 1);
    y.hand('R', B + 1.7, 0.6, NAKA);
    y.hand('L', B + 1.7, 0.6, mirror(NAKA));
    y.lids(B + 1.6, 0.6, 1);
    return B + 2.3;
  };
  /** 行灯を持ち上げる・運ぶ・置く。a は持つ所に立った向き。 */
  const te = { p: [-0.17, 0.915, 0.42], f: [0.08, -0.85, 0.52], n: [0.1, -0.5, -0.86], hold: 'kobushi', pole: [-1, -0.25, -0.35] },
    sage = (y) => ({ on: (s) => { const q = y.core(s), a = q.where.a, p = Yaku.stage(q.where, add(add(q.R.p, q.R.f, 0.03), q.R.n, 0.012)); return { p: [p[0], Math.max(0.004, p[1] - TOTTE), p[2]], y: UP, z: [Math.sin(a), 0, Math.cos(a)] }; } }),
    /** 持ち手をつかむ手（舞台）。 */
    tsukamu = ([x, z], a, h) => { const F = [Math.sin(a), 0, Math.cos(a)], f = unit(add([0, -0.85, 0], F, 0.52)), n = unit(add([0, -0.5, 0], F, -0.86)); void h; return IRO(add(add([x, TOTTE, z], f, -0.03), n, -0.012), f, n, 'kobushi', add([-Math.cos(a), 0.15, Math.sin(a)], F, -0.3)); },
    motsu = (y, t0, at) => {
      y.look(t0, 0.35, { to: [at[0], at[1], 0.6] });
      y.trunk(t0, 0.5, { lean: 0.5, curl: 0.1 });
      y.hand('R', t0 + 0.05, 0.5, tsukamu(at, y.a, y.h));
      andon.put(t0 + 0.6, sage(y));
      y.trunk(t0 + 0.65, 0.55, { lean: 0.1, curl: 0.06 });
      y.hand('R', t0 + 0.65, 0.55, te);
      y.look(t0 + 0.8, 0.45, [0, 0.12, 0]);
      return t0 + 1.2;
    },
    oku = (y, t0, at) => {
      y.look(t0, 0.35, { to: [at[0], at[1], 0.4] });
      y.trunk(t0, 0.55, { lean: 0.5, curl: 0.1 });
      y.hand('R', t0, 0.6, tsukamu(at, y.a, y.h));
      andon.put(t0 + 0.6, { on: 'yuka', p: [at[0], 0, at[1]], y: UP, z: [Math.sin(y.a), 0, Math.cos(y.a)] }, 0.05);
      y.trunk(t0 + 0.75, 0.5, { lean: 0.06, curl: 0.05 });
      y.hand('R', t0 + 0.7, 0.5, 'sageru');
      y.look(t0 + 0.85, 0.4, [0, 0.03, 0]);
      return t0 + 1.2;
    };
  const AYUMI = { v: 0.72, step: 0.34 },
    iku = (y, t0, pts, end, more) => { const q = y.turn(t0, toward([y.x, y.z], pts[0])); return aruku(y, q, pts, { ...AYUMI, end, ...more }); },
    /** 座る・立つ（ふつうの着流しの人）。 */
    suwaru = (y, t0) => {
      y.pose(t0, 0.6, 'katahiza');
      y.pose(t0 + 0.55, 0.6, 'seiza');
      y.trunk(t0, 0.5, { lean: 0.28, curl: 0.06 });
      y.trunk(t0 + 0.6, 0.5, { lean: 0.08, curl: 0.06 });
      y.hand('RL', t0 + 0.45, 0.6, HIZA);
      return t0 + 1.15;
    },
    tatsu = (y, t0) => {
      y.pose(t0, 0.55, 'katahiza');
      y.pose(t0 + 0.5, 0.6, 'sugu');
      y.trunk(t0, 0.45, { lean: 0.34, curl: 0.06 });
      y.trunk(t0 + 0.55, 0.5, { lean: 0.05, curl: 0.05 });
      y.hand('RL', t0 + 0.15, 0.7, 'sageru');
      return t0 + 1.1;
    };

  // ================================================================ 妻が、瑳磨介を起こす
  let t = tatsu(T, O1 + 2.4);
  w.tatsu = t;
  T.look(t - 0.6, 0.5, { to: [NEDOKO.x, NEDOKO.z, 0.3] });
  t = iku(T, t, [[-0.62, -0.17], [0.1, -0.19], [OKOSU.x, OKOSU.z]], toward([OKOSU.x, OKOSU.z], [KOSHI.x, KOSHI.z]));
  t = okosu(T, suwaru(T, t) + 0.6);
  w.okosu = t;
  let s = okiru(S, t - 0.35, toko);
  s = kosuru(S, s + 0.1);
  S.look(s - 0.1, 0.4, { to: [OKOSU.x, OKOSU.z, 0.6] });
  S.hand('R', s, 0.5, { p: [-0.13, 0.36, 0.3], f: [0.25, -0.1, 1], n: [0.1, -1, 0], hold: 'hira', free: true, pole: [-1, 0.1, 0] });
  T.look(t + 0.6, 0.5, (q) => ({ to: [KOSHI.x, S.at(q).lean < -0.8 ? KOSHI.z - 0.4 : KOSHI.z, 0.7] }));
  T.say(s + 0.1, s + 1.0, { big: 0.4 });
  S.look(s + 0.9, 0.25, { to: [OKOSU.x, OKOSU.z, 0.25] }); // うなずく
  S.look(s + 1.2, 0.3, { to: [OKOSU.x, OKOSU.z, 0.65] });
  // 妻は、行灯を取りに。瑳磨介は、寝床を出て、机へ
  t = tatsu(T, s + 1.3);
  t = iku(T, t, [[0.22, -0.12], [0.02, AKARI[0][1]]], -PI / 2);
  t = motsu(T, t, AKARI[0]);
  w.motsu = t;
  s = deru(S, s + 1.9, toko);
  s = iku(S, s, [[0.64, -0.88], [0.3, -1.2], [YOMU.x, YOMU.z]], 0, { v: 0.6, step: 0.28 });
  s = suwaru(S, s);
  w.suwaru = s;
  t = iku(T, Math.max(t, s - 2.2), [[0.12, -0.02], [AKARI[1][0], AKARI[1][1] + 0.44]], PI, { hands: 'L' });
  t = oku(T, t, AKARI[1]);
  w.oku = t;
  // 頭を下げて、机に向かう
  S.look(t - 0.5, 0.4, (q) => ({ to: [T.whereAt(q).x, T.whereAt(q).z, 1.1], max: 1.2 }));
  S.trunk(t + 0.1, 0.45, { lean: 0.3, curl: 0.12 });
  S.trunk(t + 0.8, 0.5, { lean: 0.12, curl: 0.12 });
  T.look(t - 0.2, 0.35, { to: [YOMU.x, YOMU.z, 0.7] });
  T.trunk(t + 0.15, 0.4, { lean: 0.22, curl: 0.08 });
  T.trunk(t + 0.6, 0.45, { lean: 0.05, curl: 0.05 });
  // 妻は、寝床へ
  t = T.turn(iku(T, t + 0.9, [[0.64, -0.42], [0.68, -0.8], [1.02, -1.14], [TATSU.x, TATSU.z]], null, { v: 0.62, step: 0.28 }), 0);
  t = neru(T, t + 0.1, tokoT);
  w.tsumaNeru = t;

  // ================================================================ 瑳磨介の勉強
  const Y = w.oku + 1.4;
  w.yomu = Y;
  const HONL = IRO(add(HON, [0.125, 0.035, -0.06]), [-0.55, -0.25, 0.8], [-0.1, -0.95, -0.25], 'hira', [0.9, -0.1, -0.4]),
    /** 行を、上から下へなぞる右の指。行は右（-x）から左へ。 */
    nazoru = (t0, from, k) => (q) => { const u = clamp((q - t0) / k) * 5, i = Math.min(4, Math.floor(u)), v = smooth((u - i) / 0.86), x = HON[0] - 0.03 - from - 0.018 * i; return IRO([x - 0.03, HON[1] + 0.05, HON[2] + 0.0 - 0.13 * v], [0.42, -0.42, 0.8], [0.3, -0.85, -0.4], 'yubi', [-0.9, -0.1, -0.4]); },
    MESEN = (u = 0) => ({ to: [HON[0] - 0.02 + u, HON[2] - 0.02, HON[1]], max: 0.9 });
  S.look(Y - 0.2, 0.5, MESEN());
  S.trunk(Y - 0.2, 0.6, { lean: 0.2, curl: 0.2 });
  S.hand('L', Y - 0.2, 0.6, HONL);
  S.hand('R', Y - 0.1, 0.6, nazoru(Y + 0.6, 0.0, 6.2));
  S.say(Y + 0.8, Y + 6.4, { big: 0.22, rate: 4 });
  /** 丁をめくる: 左の丁の角をつまんで、右へ返す。 */
  const mekuru = (t0) => {
    S.hand('R', t0, 0.45, IRO(add(HON, [0.07, 0.045, -0.1]), [0.75, -0.4, 0.45], [0.3, -0.85, -0.4], 'tsumami', [-0.8, -0.1, -0.5]));
    const arc = (q) => { const u = smooth((q - t0 - 0.5) / 0.8), a = PI * u; return IRO(add(HON, [0.12 * Math.cos(a) - 0.05, 0.045 + 0.12 * Math.sin(a), -0.09]), unit([0.75 - 0.25 * u, -0.4, 0.45]), [0.3, -0.85, -0.4], 'tsumami', [-0.8, -0.1, -0.5]); };
    S.hand('R', t0 + 0.45, 0.06, arc);
    page.to(t0 + 0.5, 0.8, 1).to(t0 + 1.31, 0, 0);
    S.look(t0 + 0.1, 0.4, MESEN(0.1));
    S.look(t0 + 1.2, 0.4, MESEN(-0.06));
    return t0 + 1.35;
  };
  let y = mekuru(Y + 7.0);
  S.hand('R', y, 0.45, nazoru(y + 0.4, 0.0, 4.6));
  S.say(y + 0.4, y + 5.0, { big: 0.22, rate: 4 });
  // うなずいて、書き留める
  S.look(y + 5.2, 0.25, [0.1, 0.62, 0]);
  S.look(y + 5.5, 0.3, [0.1, 0.42, 0]);
  const K = y + 6.0, FUDE = { p: [-0.05, 0, 0] };
  w.kaku = K;
  void FUDE;
  const FF = unit([0.3, -0.42, 0.85]), FN = unit([0.72, -0.35, -0.6]),
    /** 筆の軸を持つ右の手: 穂先を tip に置く。 */
    fudeTe = (tip, tilt = [-0.12, 1, -0.22]) => { const ax = unit(tilt), g = add(tip, ax, 0.1); return IRO(add(add(g, FF, -0.062), FN, -0.02), FF, FN, 'tsumami', [-0.9, -0.15, -0.35]); },
    moteru = (q) => { const c = S.core(q), g = add(add(c.R.p, c.R.f, 0.062), c.R.n, 0.02); return { p: Yaku.stage(c.where, g), y: unit([-0.12, 1, -0.22]), z: [0, 0, 1] }; };
  S.look(K, 0.4, { to: [SUZURI[0], SUZURI[2], 0.3] });
  S.trunk(K, 0.5, { lean: 0.24, curl: 0.14, twist: -0.22 });
  S.hand('R', K, 0.55, IRO([SUZURI[0] - 0.02, SUZURI[1] + 0.075, SUZURI[2] - 0.03], [-0.35, -0.75, 0.5], [0.3, -0.5, -0.8], 'tsumami', [-0.9, 0.1, -0.35]));
  fude.put(K + 0.6, { on: moteru }, 0.3);
  const SUMI = [SUZURI[0] + 0.02, SUZURI[1] + 0.05, SUZURI[2] + 0.04];
  S.hand('R', K + 0.65, 0.4, fudeTe(add(SUMI, [0, 0.03, 0])));
  for (const k of [0, 1]) S.hand('R', K + 1.1 + 0.42 * k, 0.4, fudeTe(add(SUMI, [0.01 * k, 0, -0.05 * k])));
  /** 書く: 行 i0 から n 行。 */
  const kaku = (t0, i0, n, per = 2.0) => {
    const at = (q) => clamp((q - t0) / per, 0, n);
    S.hand('R', t0 - 0.55, 0.5, (q) => {
      const u = at(q), i = Math.min(n - 1, Math.floor(u)), v = clamp((u - i) / 0.84), back = clamp((u - i - 0.84) / 0.16), up = back > 0 && i < n - 1 ? Math.sin(PI * back) * 0.03 : 0.004 + 0.007 * Math.abs(Math.sin(v * PI * 9)), x = KAMI[0] - 0.088 + 0.044 * (i0 + i) + (i < n - 1 ? 0.044 * smooth(back) : 0);
      return fudeTe([x + 0.004 * Math.sin(v * PI * 18), KAMI[1] + up, KAMI[2] + 0.118 - 0.225 * (back > 0 && i < n - 1 ? 1 - smooth(back) : v)]);
    });
    ji.to(t0, 0, (q) => { const u = at(q), i = Math.min(n - 1, Math.floor(u)); return (i0 + i + clamp((u - i) / 0.84)) / 5; });
    return t0 + n * per;
  };
  S.hand('L', K + 0.6, 0.5, IRO(add(KAMI, [0.115, 0.03, -0.11]), [-0.5, -0.25, 0.8], [-0.1, -0.95, -0.25], 'hira', [0.9, -0.1, -0.4]));
  S.look(K + 1.7, 0.45, { to: [KAMI[0], KAMI[2], 0.28] });
  S.trunk(K + 1.7, 0.5, { lean: 0.26, curl: 0.2, twist: -0.1 });
  y = kaku(K + 2.6, 0, 2);
  // 筆を止めて、考える
  S.hand('R', y + 0.05, 0.6, fudeTe([KAMI[0] - 0.02, KAMI[1] + 0.16, KAMI[2] - 0.03], [-0.25, 1, -0.1]));
  S.trunk(y + 0.1, 0.6, { lean: 0.08, curl: 0.12 });
  S.look(y + 0.1, 0.6, [0.35, -0.22, 0.1]);
  S.look(y + 1.9, 0.5, { to: [KAMI[0], KAMI[2], 0.28] });
  S.trunk(y + 1.9, 0.5, { lean: 0.26, curl: 0.2, twist: -0.1 });
  y = kaku(y + 2.7, 2, 2);
  // 筆を置く
  S.look(y + 0.1, 0.4, { to: [SUZURI[0], SUZURI[2], 0.3] });
  S.hand('R', y + 0.1, 0.5, IRO([SUZURI[0] - 0.02, SUZURI[1] + 0.075, SUZURI[2] - 0.03], [-0.35, -0.75, 0.5], [0.3, -0.5, -0.8], 'tsumami', [-0.9, 0.1, -0.35]));
  fude.put(y + 0.4, { on: 'yuka', p: [SUZURI[0] - 0.049, SUZURI[1] + 0.035, SUZURI[2] + 0.02], y: [0, 0, 1], z: [1, 0, 0] }, 0.25);
  // ---- 舟をこぐ ----
  const Q = y + 0.9;
  w.fune = Q;
  S.trunk(Q, 0.6, { lean: 0.2, curl: 0.2 });
  S.look(Q, 0.5, MESEN());
  S.hand('L', Q, 0.5, HONL);
  S.hand('R', Q, 0.6, IRO(add(HON, [-0.17, 0.035, -0.06]), [0.55, -0.25, 0.8], [0.1, -0.95, -0.25], 'hira', [-0.9, -0.1, -0.4]));
  S.lids(Q + 1.8, 1.0, 0.55);
  S.lids(Q + 3.0, 0.6, 1);
  const kokkuri = (t0, k, long = 1.25) => {
    S.trunk(t0, long, { lean: 0.2 + 0.2 * k, curl: 0.2 + 0.24 * k, roll: 0.05 * k }, { ease: (x) => x * x });
    S.look(t0, long, [0.05, 0.5 + 0.38 * k, 0.1 * k], { ease: (x) => x * x });
    S.trunk(t0 + long, 0.4, { lean: 0.2 + 0.05 * k, curl: 0.2 }, { ease: EASE.hayai });
    S.look(t0 + long, 0.4, [0.05, 0.48, 0], { ease: EASE.hayai });
    return t0 + long + 0.4;
  };
  y = kokkuri(Q + 3.0, 0.5);
  y = kokkuri(y + 0.45, 0.9);
  // がくんと落ちて、はっと起きる
  S.trunk(y + 0.35, 1.25, { lean: 0.52, curl: 0.52, roll: 0.06 }, { ease: (x) => x ** 2.4 });
  S.look(y + 0.35, 1.25, [0.05, 1.0, 0.1], { ease: (x) => x ** 2.4 });
  y += 1.62;
  w.hatto = y;
  S.trunk(y, 0.26, { lean: -0.06, curl: 0.0 }, { ease: EASE.hayai });
  S.look(y, 0.24, [0, -0.08, 0], { ease: EASE.hayai });
  S.lids(y, 0.12, 0);
  S.brow(y, 0.15, 1);
  S.look(y + 0.7, 0.35, { to: [NEDOKO.x, NEDOKO.z, 0.4], max: 1.0 });
  S.look(y + 1.5, 0.35, [0, 0.1, 0]);
  S.brow(y + 1.5, 0.4, 0);
  // 頬をつねる
  const TSUNE = y + 1.9, hoo = (k) => ({ p: [-0.098 - 0.034 * k, 1.362 - 0.006 * k, 0.152 + 0.012 * k], f: [0.72, 0.55, -0.35], n: [0.45, -0.1, -0.85], hold: 'tsumami', pole: [-0.85, -0.6, 0.1] });
  S.hand('R', TSUNE, 0.5, hoo(0));
  S.hand('R', TSUNE + 0.55, 0.3, hoo(1));
  S.look(TSUNE + 0.55, 0.3, [-0.12, 0.08, -0.16]);
  S.lids(TSUNE + 0.55, 0.2, 0.7);
  S.brow(TSUNE + 0.55, 0.2, -1);
  S.hand('R', TSUNE + 1.5, 0.3, hoo(0));
  S.lids(TSUNE + 1.5, 0.2, 0);
  S.brow(TSUNE + 1.5, 0.3, 0);
  S.look(TSUNE + 1.5, 0.3, [0, 0.08, 0]);
  // 両の頬を、ぴしゃぴしゃ
  const PISHA = TSUNE + 1.95, tataku = (q) => { const o = 0.075 * Math.abs(Math.cos(((q - PISHA) / 0.32) * PI)) * (q < PISHA + 1.0 ? 1 : 0); return { p: [-0.092 - o, 1.378, 0.118], f: [0.1, 0.95, -0.1], n: [1, 0, -0.1], hold: 'hira', pole: [-0.9, -0.6, 0.1] }; };
  S.hand('RL', PISHA - 0.05, 0.35, tataku);
  y = PISHA + 1.05;
  S.hand('L', y, 0.5, HONL);
  S.trunk(y, 0.5, { lean: 0.2, curl: 0.18 });
  S.look(y, 0.45, MESEN());
  S.hand('R', y, 0.5, nazoru(y + 0.5, 0.0, 5.4));
  S.say(y + 0.6, y + 6.0, { big: 0.3, rate: 4.4 });
  y = mekuru(y + 6.2);
  S.hand('R', y, 0.45, nazoru(y + 0.4, 0.0, 3.6));
  S.say(y + 0.4, y + 4.0, { big: 0.22, rate: 4 });

  // ================================================================ 行灯を返して、妻を起こす
  y += 4.4;
  w.owaru = y;
  S.hand('RL', y, 0.5, HIZA);
  S.trunk(y, 0.5, { lean: 0.06, curl: 0.05 });
  S.look(y + 0.1, 0.5, { to: [NEDOKO.x, NEDOKO.z, 0.4], max: 1.2 });
  s = tatsu(S, y + 1.2);
  s = iku(S, s, [[0.0, -1.24], [AKARI[1][0], AKARI[1][1] - 0.46]], 0, { v: 0.6, step: 0.28 });
  s = motsu(S, s, AKARI[1]);
  s = iku(S, s, [[0.46, -0.62], [0.38, -0.05], [0.04, AKARI[0][1]]], -PI / 2, { hands: 'L' });
  s = oku(S, s, AKARI[0]);
  w.modosu = s;
  s = iku(S, s, [[0.24, 0.0], [OKOSU.x, OKOSU.z]], toward([OKOSU.x, OKOSU.z], [KOSHI.x, KOSHI.z]));
  s = okosu(S, suwaru(S, s) + 0.6);
  t = okiru(T, s - 0.3, tokoT);
  t = kosuru(T, t + 0.1, 'L');
  S.look(s + 0.6, 0.5, { to: [KOSHI.x, KOSHI.z, 0.7] });
  T.look(t - 0.1, 0.4, { to: [OKOSU.x, OKOSU.z, 0.75] });
  T.hand('L', t, 0.5, { p: [0.16, 0.33, 0.28], f: [-0.25, -0.1, 1], n: [-0.1, -1, 0], hold: 'hira', free: true, pole: [1, 0.1, 0] });
  S.say(t + 0.1, t + 1.0, { big: 0.4 });
  T.look(t + 0.8, 0.25, { to: [OKOSU.x, OKOSU.z, 0.3] });
  T.look(t + 1.1, 0.3, { to: [OKOSU.x, OKOSU.z, 0.75] });
  // 瑳磨介は、通り道をあけて、寝床の足もとへ
  s = tatsu(S, t + 0.9);
  s = S.turn(iku(S, s, [[0.86, 0.12]], null), -2.2);
  S.look(s - 0.2, 0.5, (q) => ({ to: [T.whereAt(q).x, T.whereAt(q).z, 1.1], max: 1.1 }));
  t = deru(T, t + 1.6, tokoT);
  t = iku(T, t, [[0.66, -0.84], [0.46, -0.3], [0.02, -0.18], [-0.66, -0.17], [NUU.x, NUU.z]], NUU.a);
  // 瑳磨介は、寝床へ
  s = S.turn(iku(S, Math.max(s + 0.4, t - 3.0), [[0.64, -0.42], [0.68, -0.8], [1.02, -1.14], [TATSU.x, TATSU.z]], null, { v: 0.62, step: 0.28 }), 0);
  s = neru(S, s + 0.1, toko);
  // 妻は、座って、縫い物を取り上げ、針に糸を通す
  t = suwaru(T, t);
  T.look(t - 0.3, 0.4, { to: [OKU[0], OKU[2], 0] });
  T.trunk(t, 0.5, { lean: 0.6, curl: 0.12, twist: -0.12 });
  T.hand('R', t, 0.55, IRO(add(OKU, [-0.17, 0.045, -0.05]), [0.6, -0.45, 0.65], [0.3, -0.9, -0.3], 'tsumami', [-0.8, 0.2, -0.3]));
  T.hand('L', t, 0.55, IRO(add(OKU, [0.03, 0.05, -0.12]), [0.1, -0.45, 0.9], [-0.1, -0.9, -0.4], 'tsumami', [0.8, 0.2, -0.3]));
  nuno.put(t + 0.65, { on: HIZANUNO }, 0.7);
  tatami.to(t + 0.9, 0.55, 0);
  T.trunk(t + 0.65, 0.6, { lean: 0.14, curl: 0.2 });
  T.hand('L', t + 0.65, 0.7, nuuL);
  T.hand('R', t + 0.65, 0.6, { p: [-0.16, 1.02, 0.28], f: [0.5, -0.2, 0.8], n: [0.4, -0.3, -0.8], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
  T.look(t + 0.7, 0.5, [0.05, 0.5, 0]);
  const H2 = t + 1.5;
  T.look(H2, 0.4, { to: [HARIBAKO[0], HARIBAKO[2], 0.2], max: 1.3 });
  T.trunk(H2, 0.5, { lean: 0.32, curl: 0.12, twist: -0.3 });
  T.hand('R', H2, 0.55, IRO(add(HARIYAMA, [-0.02, 0.062, -0.012]), [0.15, -0.95, 0.2], [0.8, 0, -0.5], 'tsumami', [-0.8, 0.1, -0.4]));
  hari.to(H2 + 0.6, 0, 1);
  T.trunk(H2 + 0.7, 0.55, { lean: 0.14, curl: 0.2 });
  // 針の目を灯にかざして、糸を通す
  T.look(H2 + 0.8, 0.5, [0.15, 0.22, -0.08]);
  T.hand('R', H2 + 0.7, 0.6, { p: [-0.07, 1.3, 0.3], f: [0.55, 0.5, 0.45], n: [0.45, -0.1, -0.85], hold: 'tsumami', pole: [-0.8, -0.7, 0] });
  T.hand('L', H2 + 0.75, 0.6, { p: [0.09, 1.3, 0.31], f: [-0.6, 0.45, 0.45], n: [-0.45, -0.1, -0.85], hold: 'tsumami', pole: [0.8, -0.7, 0] });
  T.hand('L', H2 + 1.5, 0.4, { p: [0.06, 1.3, 0.305], f: [-0.6, 0.45, 0.45], n: [-0.45, -0.1, -0.85], hold: 'tsumami', pole: [0.8, -0.7, 0] });
  T.hand('L', H2 + 2.2, 0.6, nuuL);
  ito.to(H2 + 2.5, 0, 1);
  const L0 = Math.max(H2 + 3.3, s + 0.2), L = Math.ceil(L0 / HITO) * HITO; // 針の運びの、切りのよい所で始めに戻る
  T.hand('R', H2 + 2.4, 0.6, nuuR(L));
  T.look(H2 + 2.3, 0.5, [0.05, 0.52, 0]);
  w.len = L;

  // ================================================================ 道具
  const iki = (q) => 0.011 * Math.sin((q * TAU) / 3.6),
    on = (kind, p, z = [0, 0, 1], value = () => undefined, opt = {}) => ({ kind, opt, frame: () => ({ p, y: UP, z }), value }),
    tsumaIn = (q) => q > w.oku && q < w.modosu + 14;
  nuno.shape = (q) => {
    const f = nuno.frame(q), has = hari.at(q) > 0.5;
    return { tatami: tatami.at(q), ito: ito.at(q) > 0.5, hari: has ? nunoNi(f, yubi(T, q)) : null };
  };
  fude.shape = () => undefined;
  andon.shape = (q) => ({ glow: 0.94 + 0.04 * Math.sin(q * 3.1) * Math.sin(q * 1.7) });
  const things = [
    andon, nuno, fude,
    on('haribako', HARIBAKO, [Math.sin(NUU.a - 0.6), 0, Math.cos(NUU.a - 0.6)]),
    on('fuzukue', [TSUKUE.x, 0, TSUKUE.z]),
    on('suzuri', SUZURI),
    on('hon', HON, [0, 0, 1], (q) => ({ page: page.at(q) })),
    on('kakimono', KAMI, [0, 0, 1], (q) => ({ n: ji.at(q) * (1 - smooth((q - w.modosu) / 0.1)) })),
    on('shikibuton', [NEDOKO.x, 0, NEDOKO.z]),
    on('yogi', [NEDOKO.x, 0, NEDOKO.z], [0, 0, 1], (q) => ({ mi: mi.at(q), ashi: ashi.at(q), mekuri: mekuri.at(q), iki: mi.at(q) > 0.98 ? iki(q) : 0 }), { tall: 1 }),
    on('makurabyobu', [0.65, 0, -1.74]),
  ];
  return { who: { tsuma: T, samanosuke: S }, things, len: L, marks: w, kage: { tsuma: tokoT, samanosuke: toko }, tsumaIn };
}

let made = null;
export const cast = () => (made ||= make());
export const ORDER = ['tsuma', 'samanosuke'];
const mod = (x, n) => ((x % n) + n) % n;
/** 時刻 t の、人 who の所（座敷の座標）。 */
export const whereOf = (who, t) => cast().who[who].whereAt(mod(t, cast().len));
/** 時刻 t の舞台: いる人の姿と、道具の置き方（people_yukari_props.js が置く）。kage は、灯の届かない度合い。 */
export function stageAt(t) {
  const C = cast(), u = mod(t, C.len);
  return {
    men: Object.fromEntries(Object.entries(C.who).map(([k, y]) => [k, { ...y.at(u), kage: 0.8 * C.kage[k].at(u) }])),
    things: C.things.map((m) => ({ kind: m.kind, opt: m.opt, f: m.frame(u), value: (m.shape ?? m.value).call(m, u) })),
  };
}
