// 犬狩の箱わなを運ぶ若侍 2 人の動き（演出）。three.js に頼らない。置き場所は model3d/people_bugei.py。
//
// もとの記録: 秋元家は狐を守るために犬を飼うのを許さず、年少の藩士は「犬狩」と称して、縦 5〜6 尺・横と高さ 3〜4 尺の箱わなで、よそから来た野犬を捕った（『尾曳之跡』23 頁）。
// 担ぎ方・据え方と、所を決めかねて据え直すところは演出。
//
// ひと巡り（WANA 秒）: 担いで A から B へ → 据える → 棒を外して脇へ置く → 落とし戸を上げて、落ち具合を試す → 所を決めかねて、また担ぐ → A へ戻って据え、ひと休み。
// わなの向きは変えない（戸は、いつも組の後ろ −z の側）。帰りは、2 人がその場で向き直り、前後が入れ替わる。
import { BROW, DOWN, at, beat, blend, clamp, mix, mod, since, smooth, span, stepped, strolled, toLocal, turned, up } from './people_bugei_kata.js';
import { walk } from './people_koyomi.js';

export const WANA = 72;
/** 造形の makeHakowana の寸法: 棒の高さ・棒のまん中から担ぎ手の肩まで・戸の取っ手の所。kata は、棒を載せる肩の所 [体のまん中から, 高さ]（棒の芯）。 */
export const HAKO = { pole: 1.106, reach: 1.405, grip: [0, 0.87, -0.85], rise: 0.878, rest: 0.088, kata: [0.155, 1.345] };
const FAR = 4, // A と B は、組のまん中から前後に 4 m
  SIDE = HAKO.kata[0], // 担ぐとき、体のまん中は棒から左へ
  CLEAR = 0.48, // 棒の下から出て立つ所
  SINK = HAKO.kata[1] - HAKO.pole, // 据えたわなの棒の下へ、肩を入れるための沈み
  ASIDE = -0.9, // 棒を寝かせておく所（左右）
  OPEN = 0.8, // 戸を上げておく高さ（全部上げたときを 1 として）
  GO = [0, 10], // 担いで行く
  BACK = [43.4, 53.4], // 担いで戻る
  TRIP = 25.8, // 戸の止めを外す
  FALL = Math.sqrt((2 * OPEN * HAKO.rise) / 9.8); // 落ちるまでの秒
const ease = (x) => (x < 0.12 ? (x * x) / (2 * 0.12 * 0.88) : x > 0.88 ? 1 - (1 - x) ** 2 / (2 * 0.12 * 0.88) : (x - 0.06) / 0.88); // walk と同じ緩急
/** わな: まん中の前後 z・戸の開き・棒の所 [左右, 高さ]・担いでいるか。 */
export function wanaAt(u) {
  const z = u < GO[1] ? mix(-FAR, FAR, ease(clamp(u / GO[1]))) : u < BACK[0] ? FAR : mix(FAR, -FAR, ease(clamp((u - BACK[0]) / (BACK[1] - BACK[0])))),
    lifted = u < 11.6 || (u >= 42 && u < 55) || u >= 70.2;
  let open = OPEN * smooth((u - 20.9) / 1.7);
  if (u > TRIP) open = Math.max(0, OPEN - (0.5 * 9.8 * (u - TRIP) ** 2) / HAKO.rise);
  if (u > TRIP + FALL) open = 0.018 * beat(u, TRIP + FALL + 0.07, 0.07); // 落ちて、小さくはねる
  // 棒: 担いでいる・わなの上に載っている間は、わなの上。外すと、2 人で脇へ下ろす
  const off = smooth((u - 14.5) / 1.6) * (1 - smooth((u - 38.1) / 1.6)),
    down = smooth((u - 16.1) / 1.5) * (1 - smooth((u - 36.7) / 1.4)),
    lift = smooth((u - 14.1) / 0.4) * (1 - smooth((u - 39.7) / 0.4));
  return { z, open, lifted, x: ASIDE * off, y: mix(HAKO.pole + 0.07 * lift, HAKO.rest, down), jolt: u > TRIP + FALL ? Math.exp(-9 * (u - TRIP - FALL)) * Math.sin(38 * (u - TRIP - FALL)) : 0 };
}

const Q = -Math.PI / 2;
/** 前の人（0。+z の端）と、後ろの人（1。−z の戸の端）。帰りは、前後が入れ替わる。 */
export function wana(path, t) {
  const g = path.game,
    k = path.k,
    u = mod(t, WANA),
    q = g.order,
    sz = q ? -1 : 1,
    w = wanaAt(u),
    end = sz * HAKO.reach,
    B = FAR + end, // B に据えたときの、自分の端
    A = -FAR + end;
  let m,
    a, // 体の向き（手の行き先を、組の座標から直すのに使う）
    P; // 立つ所
  const put = (p, dir, made) => ((P = p), (a = dir), made);
  const gate = q ? [0, FAR - 1.2] : [0.74, FAR - 1.32], // 戸を試すときに立つ所
    look = q ? 0 : -0.97,
    away = [-0.16, FAR - 1.74]; // 戸を上げたあと、下がって見る所（後ろの人）

  // ---- どこに、どちらを向いて立つか ----
  if (u < GO[1]) m = put([SIDE, w.z + end], 0, Object.assign(walk(g, [[SIDE, -FAR + end], [SIDE, B]], u / GO[1], GO[1]), { chat: 1 }));
  else if (u < 12.8) {
    const s = smooth((u - 11.7) / 0.8);
    m = put([mix(SIDE, CLEAR, s), B], 0, stepped(g, k, [[11.7, 0.9, [CLEAR - SIDE, 0]]], u, [SIDE, B], 0));
  } else if (u < 14.4) m = put([CLEAR, B], Q * smooth((u - 12.8) / 0.9), turned(g, CLEAR, B, 0, Q, u, 12.8, 0.9));
  else if (u < 19) m = put(null, Q, stepped(g, k, [[14.5, 0.62, [-0.45, 0]], [15.3, 0.62, [-0.45, 0]]], u, [CLEAR, B], Q));
  else if (u < 23.6 && q) m = put(gate, 0, strolled(g, [[CLEAR - 0.9, B], gate], u, 19, 1.3, Q, 0));
  else if (u < 33.4 && q) m = put(null, 0, stepped(g, k, [[23.7, 0.6, [away[0] / 2, (away[1] - gate[1]) / 2]], [24.5, 0.6, [away[0] / 2, (away[1] - gate[1]) / 2]]], u, gate, 0));
  else if (u < 35.6 && q) m = put([CLEAR - 0.9, B], Q, strolled(g, [away, [CLEAR - 0.9, B]], u, 33.4, 1.4, 0, Q));
  else if (u < 31.3) m = put(gate, look, strolled(g, [[CLEAR - 0.9, B], [0.55, B + 0.02], [1.0, FAR + 0.72], [1.0, FAR - 0.8], gate], u, 19, 5, Q, look));
  else if (u < 35.6) m = put([CLEAR - 0.9, B], Q, strolled(g, [gate, [1.0, FAR - 0.8], [1.0, FAR + 0.72], [0.55, B + 0.02], [CLEAR - 0.9, B]], u, 31.3, 4.3, look, Q));
  else if (u < 40.3) m = put(null, Q, stepped(g, k, [[38.1, 0.62, [0.45, 0]], [38.9, 0.62, [0.45, 0]]], u, [CLEAR - 0.9, B], Q));
  else if (u < 41.3) m = put([CLEAR, B], Q - (Math.PI / 2) * smooth((u - 40.3) / 0.9), turned(g, CLEAR, B, Q, -Math.PI, u, 40.3, 0.9));
  else if (u < BACK[0]) m = put(null, -Math.PI, stepped(g, k, [[41.3, 0.7, [SIDE - CLEAR, 0]]], u, [CLEAR, B], -Math.PI));
  else if (u < BACK[1]) m = put([SIDE, w.z + end], -Math.PI, Object.assign(walk(g, [[SIDE, B], [SIDE, A]], (u - BACK[0]) / (BACK[1] - BACK[0]), BACK[1] - BACK[0]), { chat: 1 }));
  else if (u < 56.4) m = put(null, -Math.PI, stepped(g, k, [[55.1, 0.9, [CLEAR - SIDE, 0]]], u, [SIDE, A], -Math.PI));
  else if (u < 69) {
    // ひと休み: 後ろの人は向き直って、前の人と、わな越しに話す。担ぐ前に、前の人も向き直る
    const [u0, long] = q ? [56.6, 1.5] : [66.6, 1.5];
    m = put([CLEAR, A], -Math.PI + Math.PI * smooth((u - u0) / long), turned(g, CLEAR, A, -Math.PI, 0, u, u0, long));
  } else m = put(null, 0, stepped(g, k, [[69.2, 0.8, [SIDE - CLEAR, 0]]], u, [CLEAR, A], 0));
  m.free = 0;
  if (!P) {
    // 送り足の間の立つ所（okuri と同じ式で求め直す）
    const c = Math.cos((g.turn * Math.PI) / 180),
      s = Math.sin((g.turn * Math.PI) / 180),
      dx = m.x - g.c[0],
      dy = m.y - g.c[1];
    P = [-c * dx + s * dy, s * dx + c * dy];
  }
  const here = (p) => toLocal(p, P, a);

  // ---- 沈みと、肩 ----
  const under = u < 12.2 ? 1 : u >= 41.3 && u < 55.6 ? 1 : u >= 69.2 ? 1 : 0, // 肩が棒の下にある
    low =
      u < 13
        ? smooth((u - 10) / 1.5) * (1 - smooth((u - 12.1) / 0.8))
        : u < 45
          ? smooth((u - 41.1) / 0.6) * (1 - smooth((u - 42) / 1.4))
          : u < 57
            ? smooth((u - 53.4) / 1.5) * (1 - smooth((u - 55.5) / 0.8))
            : smooth((u - 68.9) / 0.6) * (1 - smooth((u - 70.2) / 1.3));
  if (low > 0) {
    if (m.feet) m.drop = SINK * low;
    else m.dip = SINK * low;
  }
  const bearing = w.lifted && under;
  if (m.stride && bearing) Object.assign(m, { beat: q ? 0.5 : 0, bow: 0.12 * m.stride });

  // ---- 手 ----
  const hands = { [-1]: { p: up(DOWN[-1], k) }, 1: { p: up(DOWN[1], k) } },
    near = Math.cos(a) > 0 ? -1 : 1; // 棒のある側（行きは右の肩、帰りは左の肩）
  // 担ぐ: 棒のある側の手で、肩の前の棒を押さえる
  const hold = u < 14 ? 1 - smooth((u - 11.9) / 0.6) : u < 50 ? smooth((u - 41.5) / 0.6) : u < 60 ? 1 - smooth((u - 55.3) / 0.6) : smooth((u - 69.4) / 0.6);
  if (hold > 0) hands[near] = { p: up(DOWN[near], k), to: [near * Math.abs(P[0]), Math.max(HAKO.pole, HAKO.kata[1] - SINK * low), 0.17], k: hold };
  // 棒を、2 人で脇へ下ろす・また載せる
  const pole = span(u, 13.6, 18, 0.5) + span(u, 35.6, 40.3, 0.5);
  if (pole > 0) for (const s of [-1, 1]) hands[s] = { p: up(DOWN[s], k), to: here([w.x, w.y + 0.015, w.z + end + s * 0.19]), k: pole }; // −x を向くと、左が +z
  const crouch = smooth((u - 16) / 1.4) * (1 - smooth((u - 18) / 1)) + smooth((u - 35) / 1.1) * (1 - smooth((u - 36.7) / 1.3));
  if (crouch > 0.01) Object.assign(m, { feet: undefined, footing: undefined, stance: 'crouch', depth: clamp(crouch) });
  m.stoop = 0.62 * crouch + 0.06 * pole + 0.1 * low;
  m.nod = 0.3 * crouch + 0.2 * pole;

  // ---- 落とし戸 ----
  if (q) {
    const lift = span(u, 20.4, 23.5, 0.5),
      grip = [HAKO.grip[0], HAKO.grip[1] + w.open * HAKO.rise, w.z + HAKO.grip[2] - 0.03],
      peg = smooth((u - 22.7) / 0.5); // 右の手で、戸の止めを差す
    if (lift > 0) {
      hands[1] = { p: up(DOWN[1], k), to: here([0.09, grip[1], grip[2]]), k: lift };
      hands[-1] = { p: up(DOWN[-1], k), to: blend(here([-0.09, grip[1], grip[2]]), here([-0.4, 1.38, grip[2]]), peg), k: lift };
      m.nod = Math.max(m.nod, 0.2 * lift * (1 - w.open));
      m.stoop += 0.1 * lift * (1 - w.open / OPEN);
    }
    // 落ちた音に、上体を引く
    m.stoop -= 0.13 * beat(u, TRIP + FALL + 0.16, 0.3);
    m.nod += 0.12 * span(u, 24.6, 25.8, 0.4) + 0.24 * (beat(u, 27.6, 0.35) + beat(u, 28.2, 0.35) + beat(u, 31.0, 0.4));
    m.look += 0.55 * span(u, 28.9, 30.9, 0.5);
  } else {
    // 止めを外す: 戸の柱のわきへ手を伸ばして、引く
    const reach = span(u, 24.7, 26.5, 0.6),
      pull = smooth((u - TRIP + 0.12) / 0.12) * (1 - smooth((u - 26.2) / 0.5));
    if (reach > 0) hands[-1] = { p: up(DOWN[-1], k), to: here([0.54 + 0.05 * pull, 1.05 + 0.02 * pull, FAR - 0.86 - 0.05 * pull]), k: reach };
    m.stoop += 0.16 * reach - 0.12 * beat(u, TRIP + FALL + 0.14, 0.28);
    // 所を決めかねて、向こうを指す
    const show = span(u, 28.7, 30.7, 0.5);
    if (show > 0) {
      hands[1] = { p: up(DOWN[1], k), to: up([0.36, 1.3, 0.34], k), k: show };
      m.look += 0.75 * show;
    }
    m.nod += 0.2 * beat(u, 27.9, 0.4);
  }
  // ---- ひと休み ----
  if (u > 56 && u < 69) {
    if (q) {
      // 腰に手を当てて、背を伸ばす。それから話す
      const hip = span(u, 58.4, 62.4, 0.6);
      if (hip > 0) for (const s of [-1, 1]) hands[s] = { p: up(DOWN[s], k), to: up([s * 0.185, 0.93, -0.07], k), k: hip };
      m.stoop -= 0.13 * span(u, 58.8, 61.8, 0.8);
      m.gesture = 0.9 * span(u, 63, 65.6, 0.5);
      m.nod += 0.22 * beat(u, 62.9, 0.4);
    } else {
      // 額の汗を、手の甲でぬぐう
      const wipe = span(u, 57, 60.4, 0.6),
        go = Math.sin((u - 57) * 4.2);
      if (wipe > 0) hands[-1] = { p: up(DOWN[-1], k), to: up([BROW[0] + 0.05 * go, BROW[1], BROW[2]], k), k: wipe };
      m.nod += 0.12 * wipe + 0.22 * (beat(u, 64.4, 0.4) + beat(u, 65.1, 0.4));
    }
  }
  m.arms = hands;
  m.look = clamp(m.look ?? 0, -1.1, 1.1);
  m.hako = w;
  m.t = u;
  m.kara = (u > 56 && u < 69) || (!q && u > 28.4 && u < 31); // 手が、わなでなく自分の体や空へ向いている（点検用）
  m.ninau = bearing ? 1 : 0;
  m.oku = since(u, [11.5, 54.9], 1); // わなを地面に下ろしてからの秒
  m.otosu = since(u, [TRIP + FALL], 1); // 戸が落ちてからの秒
  return m;
}
export const WANA_KINDS = { wana };
