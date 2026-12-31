// 登城と下がりの列（昼）: 屋敷の戸口 → 丸戸張門 → 千貫橋 → 千貫門 → 三の丸の道 → 二郭門 → 二の丸の玄関。帰りは逆。three.js に頼らない。
//
// もとにした記録: 登る人の顔ぶれは弘化 5 年の武鑑（年寄・中老・用人・番頭）、道は秋元図と間取図、千貫門の楼上に「東照宮並に泰朝の甲冑を安置」（『尾曳稲荷神社誌』13 頁）。
// 列の組み方・道のゆずり方・玄関の作法は、江戸後期の武家の、ふつうの作法から置いた演出で、館林のことを書いた物は見つかっていない。
//
// どの組が・いつ・どこにいるかは、置く側（model3d/people_shiro_goten_retsu.py）が決めて渡す（組の値 retsu）。ここは、その控えから、1 人ずつの足の運びと礼を作る。
//   - 列は、先の若党・主人・あとの若党・草履取り・挟箱・槍の順。隔たりを守り、少しずつ遅れて動く
//   - 千貫門の下で足を止め、楼上へ頭を下げてから通る（行きも帰りも）
//   - 上の者が向こうから来たら、道の左の端へ寄って止まり、向き直る。供は膝を突く。主人どうしが並ぶ時に、頭を下げる。上の者は、歩きながら軽くうなずく
//   - 同じ格なら、歩きながら互いに会釈する
// 玄関の上がり下りと、供が主人を待つ間は people_shiro_goten_genkan.js。
import { HIDARI, Mochi, Nin, furu, kaoOf, nigiru, smooth, te, unit } from './people_shiro_goten_kata.js';
import { genkan } from './people_shiro_goten_genkan.js';
import { TORI, toritsugi } from './people_shiro_goten_toritsugi.js';
import { ma, yukaOf } from './people_shiro_goten_ma.js';
import { TOMO, tomomachi } from './people_shiro_goten_tomo.js';
import { Ayumi, Michi, Susumi } from './people_shiro_goten_michi.js';

export const O = [16, 23.1]; // 玄関の式台の、西の端のまん中
export const P = ma(O);
const LANE = 0.7, // 道のまん中から、左へ寄って歩く分（m）
  YORU = 3.4, // 寄りながら歩く長さ（people_shiro_goten_retsu.py と同じ）
  SODE = 1.35, // 道をゆずる時に、さらに寄る分（m）
  GATE = 6.2; // 楼上を見上げる高さ（地面から m）
/** 役ごとの、列のまん中からの横のずれ（左が正）と、歩幅（m）。 */
const YOKO = { nushi: 0, saki: 0.24, ato: -0.42, zori: 0.3, hako: -0.1, yari: 0.12, chugen: -0.28 };
export const mod = (x, n) => ((x % n) + n) % n;

// ---- 見かけ ----
const KAKU = { to: 4, ch: 3, yo: 3, hi: 2, hr: 2 },
  NUSHI = {
    to1: { seed: 0, gray: 0.7, cloth: 0x3a3530, kataginu: 0x4c4a55, lower: 0x4c4a55, wide: 1.04, fat: 1.05 },
    to2: { seed: 4, gray: 0.35, cloth: 0x4a4038, kataginu: 0x33484c, lower: 0x33484c, wide: 1.06, fat: 1.1 },
    ch1: { seed: 1, gray: 0.15, cloth: 0x2f3440, kataginu: 0x5a5446, lower: 0x5a5446 },
    ch2: { seed: 2, cloth: 0x3c3a44, kataginu: 0x44566a, lower: 0x4a5560, stripe: 0x3c4650 },
    yo1: { seed: 5, gray: 0.4, cloth: 0x38423c, kataginu: 0x55504e, lower: 0x55504e, h: 0.97 },
    hi1: { seed: 3, cloth: 0x4a4438, haori: 0x2a3038, lower: 0x565a52, stripe: 0x43473f },
    hi2: { seed: 1, cloth: 0x37404c, haori: 0x3a332c, lower: 0x4c515c, stripe: 0x3b404a, h: 1.02 },
    hi3: { seed: 0, gray: 0.5, cloth: 0x4c4640, haori: 0x25302e, lower: 0x5c564a, stripe: 0x48433a, wide: 1.03 },
    hi4: { seed: 2, cloth: 0x3c3440, haori: 0x2c2f3a, lower: 0x4a4e48, h: 0.98 },
    hr1: { seed: 5, cloth: 0x3f4a44, haori: 0x322c28, lower: 0x50545c, stripe: 0x40444c },
    hr2: { seed: 4, cloth: 0x34363e, haori: 0x28323c, lower: 0x5a5246, h: 1.01 },
    hr3: { seed: 3, gray: 0.6, cloth: 0x46403a, haori: 0x2b2b30, lower: 0x4e5250, stripe: 0x3f4341, wide: 1.05, h: 0.96 },
    hr4: { seed: 1, cloth: 0x424c58, haori: 0x30343a, lower: 0x5c584e, stripe: 0x4a473e },
  },
  WAKATO = [{ seed: 5, cloth: 0x3f5248, lower: 0x4a4f5c }, { seed: 3, cloth: 0x4b4250, lower: 0x44504c }, { seed: 1, cloth: 0x3a4658, lower: 0x55504a }, { seed: 2, cloth: 0x54493c, lower: 0x3f4756 }],
  CHUGEN = [{ seed: 2, h: 0.97 }, { seed: 4, h: 0.99, wide: 1.03 }, { seed: 0, h: 0.95, gray: 0.35 }, { seed: 3, h: 0.98 }, { seed: 5, h: 0.96, wide: 0.97 }],
  // 看板（家ごとの紺と印の色）
  KANBAN = { to1: [0x1d2b45, 0xe8e2d2], to2: [0x2a2336, 0xe0d6c0], ch1: [0x23344a, 0xd9cfae], ch2: [0x2c2f3a, 0xe8e2d2], yo1: [0x1f3440, 0xe2dac6] };
const kazu = (s) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
/** 名（'to1/nushi'）→ 見かけ。 */
export function look(name) {
  const [id, yaku] = name.split('/'), n = kazu(name);
  if (id === 'tori') return TORI[yaku];
  if (id === 'tomo') return TOMO[yaku];
  if (yaku === 'nushi') return { ...NUSHI[id], mon: KAKU[id.slice(0, 2)] > 2, dai: true, sho: true, ogi: true, tabi: KAKU[id.slice(0, 2)] > 2 ? 0xe9e5da : 0x3a4a5e };
  if (yaku === 'saki' || yaku === 'ato') return { ...WAKATO[n % 4], dai: true, sho: true, tabi: 0x2f3a4a, hem: 0.66, suneiro: 0x2a3140, sleeve: 0.3 };
  const [iro, happi] = KANBAN[id] ?? [0x26324a, 0xcfc8b4];
  return { ...CHUGEN[n % 5], cloth: iro, happi, hem: 0.34, suneiro: 0x2a3140, momo: null, sleeve: 0.13, sodeguchi: 0.1, bokuto: true, obi: 0x6a5a3a, hakimono: 'waraji' };
}

// ---- 担ぐ物 ----
const mune = (y, t, p, dirY, dirZ) => {
  const { chest: c, where: w } = y.muneAt(t);
  return { p: Nin.stage(w, c.point(p)), y: Nin.dirStage(w, c.dir(dirY)), z: Nin.dirStage(w, c.dir(dirZ)) };
};
const TANA = [0.05, 0.09, 1], // 挟箱の棒の向き（前が少し上がる）
  HO = unit([0.05, 0.6, -0.8]), // 担いだ槍の、穂の向き（後ろの上）
  KATA = [-0.142, 1.322, 0.0]; // 右の肩の、棒の載る所（胸の座標）
/** 挟箱を、右の肩にかつぐ。 */
export const katsugu = (y) => (t) => mune(y, t, KATA, [0, 1, -0.09], TANA);
/** 槍を、右の肩にかつぐ。 */
export const ninau = (y) => (t) => mune(y, t, KATA.map((v, i) => v + (i === 1 ? -0.004 : 0) - 0.12 * HO[i]), HO, [1, 0, 0.06]);
const muneTe = (side, p, d, palm, pole) => ({ ...nigiru(side, p, d, palm, pole), stage: false });
/** かつぐ手。 */
export const HAKO_TE = muneTe('R', KATA.map((v, i) => v + 0.33 * TANA[i] + (i === 1 ? 0.008 : 0)), TANA, [0.5, 0.75, 0], [-0.55, -0.85, 0.05]);
export const YARI_TE = muneTe('R', KATA.map((v, i) => v - 0.5 * HO[i]), HO, [0.75, 0.25, 0.3], [-0.75, -0.65, -0.1]);

/** 道を歩く時の、上体と手。 */
export function sugata(y, yaku, t, long = 0.5, o = {}) {
  const heavy = yaku === 'hako' ? 0.075 : yaku === 'yari' ? 0.055 : 0;
  y.trunk(t, long, y.todoku({ lean: (yaku === 'nushi' ? 0.035 : 0.06) + heavy + (o.lean ?? 0), curl: 0.04 }));
  if (yaku === 'hako') y.hand('R', t, long, HAKO_TE);
  else if (yaku === 'yari') y.hand('R', t, long, YARI_TE);
  else y.hand('R', t, long, furu('R', yaku === 'nushi' ? 0.55 : 0.85));
  if (yaku === 'saki' || yaku === 'ato' || (yaku === 'nushi' && o.koi)) y.hand('L', t, long, te('koiguchi', 'L'));
  else y.hand('L', t, long, furu('L', yaku === 'nushi' ? 0.5 : 0.85));
}
/** 歩きながらの会釈。muki は顔を向ける側（右が負）。 */
function eshaku(y, yaku, t, k, muki, mite) {
  y.look(t - 0.9, 0.6, mite ?? [muki, 0.04, 0]);
  y.trunk(t - 0.35, 0.5, y.todoku({ lean: 0.04 + k, curl: 0.05 }));
  y.trunk(t + 0.5, 0.7, y.todoku({ lean: 0.04, curl: 0.04 }));
  y.look(t + 0.9, 0.7, [0, 0.03, 0]);

}

const memo = new WeakMap();
export function cast(g) {
  let C = memo.get(g.retsu);
  if (!C) memo.set(g.retsu, (C = make(g.retsu)));
  return C;
}
/** ほかの組の人の顔（組ごとの時計の違いを合わせる）。 */
export const kaoTo = (y, dy = 0) => (t) => { const k = kaoOf(y, y.jikan ? y.jikan(t) : t); return { to: dy ? [k[0], k[1], k[2] + dy] : k }; };

/**
 * 場を作る。C.who には、はじめは骨組み（名と、組の時計）だけがある。動きの帳面は、組 1 つずつ、要る時に書く（C.tsukuru）。
 * 画面からは C.hito(名, こまの時刻) で引く: 1 こまに 1 組しか作らないので、作っている間も画面が止まらない（まだの人は null）。
 */
function make(R) {
  const T = R.meguri, who = {}, things = [], yuka = yukaOf(O, koshikakeNo), mada = new Set(),
    C = { who, things, len: T, marks: {}, R, kumi: {}, yuka };
  R.kumi.forEach((k, n) => {
    const h0 = k.iki[0][0] - 8, G = (C.kumi[k.id] = { k, n, h0, all: ['nushi', ...k.tomo], who: {} });
    for (const yaku of G.all) {
      const y = (who[`${k.id}/${yaku}`] = G.who[yaku] = new Nin({ shisei: 'sugu', h: look(`${k.id}/${yaku}`).h ?? 1, yuka, haku: true, karada: { lean: 0.05, curl: 0.04 }, kao: [0, 0.03, 0] }));
      y.jikan = (u) => h0 + mod(u - h0, T);
    }
    mada.add(k.id);
  });
  for (const [name, y] of Object.entries(toritsugi(C))) who[`tori/${name}`] = y;
  for (const [name, y] of Object.entries(tomomachi(C))) who[`tomo/${name}`] = y;
  C.tsukuru = (id) => {
    if (!mada.delete(id)) return;
    const G = C.kumi[id], from = things.length;
    honegumi(C, G);
    for (const yaku of G.all) dochu(C, G, G[yaku], G[yaku].I); // 行きの道
    genkan(C, G); // 玄関と、待つ間
    for (const yaku of G.all) {
      const q = G[yaku];
      dochu(C, G, q, q.K); // 帰りの道
      q.y.kakure(q.te, G.h0 + T + 20);
      narabu(q.y);
    }
    for (const m of things.slice(from)) m.keys.sort((a, b) => a.t - b.t);
  };
  C.zenbu = () => [...mada].forEach(C.tsukuru);
  C.hito = (name, koma) => {
    const id = name.slice(0, name.indexOf('/'));
    if (mada.has(id)) {
      if (C.koma === koma) return null;
      C.koma = koma;
      C.tsukuru(id);
    }
    return who[name];
  };
  return C;
}
/** 腰掛の床（石の台の上）の高さ。 */
const koshikakeNo = (px, py, x, z) => (px > 0.2 && px < 1.31 && py > 32.42 && py < 36.57 ? 0.12 + yukaOf(O)(x, z) : null);
/** 帳面の行を、時刻の順に並べる。 */
const narabu = (y) => Object.values(y.keys).forEach((m) => m.sort((a, b) => a.t0 - b.t0));
/** 組の、道と、1 人ずつの歩みの控え。 */
function honegumi(C, G) {
  const { R } = C, T = R.meguri, v = R.v, { k, h0 } = G, road = new Michi([...R.kyodo, ...R.eda[G.n]]), L = road.L, ma = k.kaku === 3 ? R.ma3 : R.ma;
  Object.assign(G, { road, L });
  for (const yaku of G.all) {
    const y = G.who[yaku], aida = ma[yaku], okure = 0.09 * aida, w = YOKO[yaku], nushi = yaku === 'nushi',
      leg = (iki) => {
        const S = new Susumi(iki ? k.iki : k.kaeri, { iki, L, v, owari: nushi }), D = (s) => (iki ? L - s : s) - aida,
          stops = k.tomaru.filter((q) => !!q[5] === iki).map(([t0, t1, s, naze, aite]) => ({ t0: t0 + okure + 0.5, t1: t1 + okure - 0.5, d: D(s), naze, aite })),
          yuzuru = stops.filter((q) => q.naze === 'yuzuru').map((q) => q.d),
          hashi = { at: null, yoko: 0 }, // 玄関の側の、止まる所の寄り
          yoko = (d) => {
            const s = iki ? L - d : d, ie = 1 - smooth((s - (L - k.kado - 9)) / 7);
            let m = LANE * ie * smooth((s - 4) / 7) + w * (0.35 + 0.65 * ie);
            for (const q of yuzuru) m += SODE * (d < q ? smooth((d - q + YORU) / (YORU - 0.3)) : smooth((q + 3 - d) / 2.8));
            if (hashi.at !== null) m += (hashi.yoko - m) * (1 - smooth((Math.abs(d - hashi.at) - 0.15) / 3.2));
            return m;
          };
        return { A: new Ayumi(road, S, { iki, aida, okure, yoko, step: 0.52 * y.h }), stops, hashi, D, iki };
      },
      I = leg(true), K = leg(false), d0 = 0.35, ts = I.A.toki(d0, h0 - 20, h0 + 60), [x, z] = I.A.at(d0);
    y.okinaoru(x, z, I.A.muki(d0));
    y.kakure(h0 - 1, ts);
    G[yaku] = { y, I, K, ts, d0, yaku, aida };
  }

}

/** 行き（I）か帰り（K）の道中。始め・終わりは、leg.A0 = { d, t }・leg.B0 = { d, t, end }（無ければ、屋敷の戸口）。 */
function dochu(C, G, q, leg) {
  const { R } = C, { k, L } = G, { y, yaku } = q, { A, stops, iki } = leg, nushi = yaku === 'nushi';
  let d, t;
  if (iki) {
    d = q.d0;
    t = q.ts;
  } else ({ d, t } = leg.A0);
  const last = iki ? leg.B0 ?? shimeru(G, q, leg) : { d: L - 0.35, t: A.toki(L - 0.35, k.kaeri.at(-1)[0] - 30, k.kaeri.at(-1)[0] + 30) };
  sugata(y, yaku, t - (iki ? 1 : 0), 0.5, { koi: G.k.kaku === 4 });
  const go = (B, t1, o = {}) => {
    A.aruku(y, d, B, t, t1, { hajime: !iki && d === leg.A0.d && !nushi ? 0.8 : 0, ...o });
    y.pose(t - 0.05, 0.4, 'sugu');
    d = B;
    t = t1;
  };
  // すれ違い（ゆずらなかった相手）には、歩きながら会釈する
  const yuzutta = new Set(stops.filter((s) => s.aite).map((s) => s.aite));
  if (nushi)
    for (const [a, b, tc] of R.chigau) {
      const me = iki ? a === k.id : b === k.id, aite = iki ? b : a;
      if (!me || yuzutta.has(aite)) continue;
      const u = y.jikan(tc), up = kakuOf(C, aite) - k.kaku; // 相手が上なら正
      if (stops.some((s) => u > s.t0 - 2.5 && u < s.t1 + 2.5) || u < q.ts + 3 || (iki && u > last.t - 4) || (!iki && u < leg.A0.t + 4)) continue;
      eshaku(y, yaku, u - 0.4, up > 0 ? 0.3 : up < 0 ? 0.1 : 0.17, -0.7);
    }
  for (const s of stops) {
    if (s.d <= d + 0.05) continue;
    if (s.d >= last.d - 0.05) break;
    go(s.d, s.t0);
    if (s.naze === 'mon') mon(C, G, q, s, iki);
    else if (s.naze === 'yuzuru') yuzuru(C, G, q, s, iki);
    else machi(C, G, q, s, iki);
    t = s.t1;
    sugata(y, yaku, t - 0.1, 0.5, { koi: k.kaku === 4 });
  }
  go(last.d, last.t, last.o);
  if (iki) q.tc = last.t;
  else q.te = last.t;
}
const kakuOf = (C, id) => C.kumi[id].k.kaku;
/** 玄関の前の、止まる所。主人はまん中、供は、めいめいの控える所。 */
export const HIKAE = { saki: [-0.95, 1.8], ato: [-1.85, 1.95], hako: [-3.2, 1.95], yari: [-4.35, 1.95], zori: [-1.75, -1.15], chugen: [-1.75, -1.15] };
export const MAE = -0.42; // 主人が草履を脱ぐ所
function shimeru(G, q, leg) {
  const { k, L } = G, nushi = q.yaku === 'nushi', [x, z] = nushi ? [MAE, k.tomo.length ? 0 : NUGU[k.id]] : HIKAE[q.yaku], d = L - (MAE - x);
  Object.assign(leg.hashi, { at: d, yoko: -z });
  if (nushi) return { d, t: k.chaku + 0.5, o: { end: Math.PI / 2 } };
  const w = 0.9, t = leg.A.toki(d - w, k.chaku - 40, k.chaku + 40) + (2 * w) / 1.05;
  return { d, t, o: { owari: w } };
}
/** 1 人で来る侍の、草履を脱ぐ所（式台の南の端寄り）。 */
export const NUGU = { hr1: 2.35, hr2: 1.75, hr3: 2.35, hr4: 1.75 };

// ---- 千貫門の下で ----
/** 足を止め、楼上を見上げ、頭を下げる。 */
function mon(C, G, q, s, iki) {
  const { y, yaku } = q, [x, z] = G.road.at(C.R.mon.senkan), nushi = yaku === 'nushi', load = yaku === 'hako' || yaku === 'yari', t = s.t0;
  y.look(t - 0.7, 0.6, { to: [x, z, GATE] });
  const k = nushi ? 0.42 : load ? 0.3 : 0.55, a = t + 0.35, down = 0.75, hold = nushi ? 0.75 : 0.95, up = 0.85;
  if (load) {
    y.trunk(a, down, { lean: k, curl: 0.06 }, { ease: smooth });
    y.te('L', a, down, 'momo');
  } else y.te('RL', a - 0.1, down, { p: [-0.15, 0.72, 0.16], f: [0.18, -0.98, 0.14], n: [0.15, -0.1, -1], hold: 'hira', pole: [-0.9, -0.15, -0.5] });
  if (!load) y.trunk(a, down, { lean: k, curl: 0.05 }, { ease: smooth });
  y.look(a, down, [0, k * 0.8, 0]);
  y.trunk(a + down + hold, up, { lean: 0.05, curl: 0.04 }, { ease: smooth });
  y.look(a + down + hold + 0.1, up, [0, 0.03, 0]);
  if (nushi && iki && s.t1 - s.t0 > 7) fudaDasu(C, G, y, t);
}
/** 平の侍は、番人に通り札を見せる（番人の側は people_shiro_goten_mon.js の fuda。同じ段取りの時刻で動く）。番人は、左の前から歩み寄る。 */
function fudaDasu(C, G, y, t) {
  const fuda = new Mochi('fuda', null, {}, y), FUTOKORO = { p: [0.0, 1.14, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] },
    MISERU = { p: [0.06, 1.13, 0.42], f: [0.3, 0.12, 0.95], n: [0.75, 0.5, -0.2], hold: 'tsumami', pole: [-0.85, -0.7, 0] };
  C.things.push(fuda);
  y.look(t + 2.7, 0.6, [0.65, 0.05, 0]);
  y.hand('R', t + 2.7, 0.55, FUTOKORO);
  fuda.put(t + 3.35, { on: 'R', who: y, off: [0, 0, 0.05] });
  y.hand('R', t + 3.45, 0.65, MISERU);
  y.look(t + 5.9, 0.4, [0.62, -0.02, 0]);
  y.trunk(t + 6.15, 0.45, { lean: 0.2, curl: 0.04 });
  y.trunk(t + 6.8, 0.6, { lean: 0.05, curl: 0.04 });
  y.hand('R', t + 6.5, 0.6, FUTOKORO);
  fuda.put(t + 7.1, null);
  y.te('R', t + 7.35, 0.6, 'waki');
  y.look(t + 7.5, 0.7, [0, 0.03, 0]);
}

// ---- 道をゆずる ----
/** 左の端で止まり、道のほうへ向き直り、供は膝を突く。主人どうしが並ぶ時に、頭を下げる。 */
function yuzuru(C, G, q, s, iki) {
  const { y, yaku } = q, B = C.kumi[s.aite], up = B.who.nushi, nushi = yaku === 'nushi', load = yaku === 'hako' || yaku === 'yari',
    a0 = y.a, pass = au(C, G, B, s, iki), t0 = s.t0, t1 = s.t1, muku = Math.min(1.25, 0.9 + 0.1 * (B.k.kaku - G.k.kaku));
  y.look(t0 - 0.6, 0.6, kaoTo(up));
  let t = y.turn(t0 + (nushi ? 0.1 : 0.3), a0 - muku, 0.95);
  const BACK = t1 - 1.0, back = () => y.turn(BACK, a0, 0.95);
  if (nushi) {
    // 武士は立ったまま。両手を膝のほうへ下ろして、深めの礼
    y.te('RL', t - 0.7, 0.6, 'momo');
    const down = 1.0, a = Math.max(t + 0.2, pass - 2.3), up2 = Math.min(BACK - 1.0, pass + 1.4);
    y.te('RL', a, down, { p: [-0.135, 0.68, 0.17], f: [0.18, -0.98, 0.14], n: [0.15, -0.1, -1], hold: 'hira', pole: [-0.9, -0.15, -0.5] });
    y.trunk(a, down, { lean: 0.42 + 0.14 * (B.k.kaku - G.k.kaku), curl: 0.06 }, { ease: smooth });
    y.look(a, down, [0, 0.5, 0]);
    y.trunk(up2, 1.1, { lean: 0.05, curl: 0.04 }, { ease: smooth });
    y.look(up2 + 0.2, 0.9, [0, 0.05, 0]);
    y.te('RL', up2 + 0.2, 0.9, 'momo');
    y.look(up2 + 1.3, 0.7, kaoTo(up));
    back();
    y.look(BACK, 0.7, [0, 0.03, 0]);
    return;
  }
  // 供は、左の膝を突いて控える。荷は、肩に載せたまま
  const a = t - 0.25, oki = Math.min(BACK - 1.1, pass + 6 + 0.25 * Math.max(0, q.aida)), fuse = Math.max(a + 0.8, pass - 4.2);
  y.pose(a, 0.8, HIDARI);
  y.trunk(a, 0.8, { lean: 0.16, curl: 0.06 });
  if (!load) y.hand('R', a + 0.1, 0.7, { p: [-0.13, 0.565, 0.27], f: [0.3, -0.4, 1], n: [0, -1, -0.25], hold: 'hira', free: true, pole: [-1, 0.1, -0.35] });
  if (yaku !== 'saki' && yaku !== 'ato') y.hand('L', a + 0.1, 0.7, { p: [0.12, 0.4, 0.2], f: [0.0, -0.8, 0.5], n: [0, -0.5, -0.9], hold: 'hira', free: true, pole: [1, 0.1, -0.35] });
  y.look(a, 0.7, kaoTo(up));
  y.trunk(fuse, 1.0, { lean: load ? 0.36 : 0.62, curl: 0.12 }, { ease: smooth });
  y.look(fuse, 0.9, [0, 0.6, 0]);
  y.trunk(oki - 0.8, 0.8, { lean: 0.16, curl: 0.06 });
  y.look(oki - 0.7, 0.7, kaoTo(up));
  y.pose(oki, 0.8, 'sugu');
  y.trunk(oki, 0.8, { lean: 0.06, curl: 0.04 });
  if (!load) y.te('R', oki + 0.05, 0.7, 'waki');
  if (yaku !== 'saki' && yaku !== 'ato') y.te('L', oki + 0.05, 0.7, 'waki');
  back();
  y.look(BACK, 0.7, [0, 0.03, 0]);
}
/** 上の組の主人が、こちらの主人と並ぶ時刻（こちらの時計）。上の主人には、うなずきを書く。 */
function au(C, G, B, s, iki) {
  const { R } = C, me = G.who.nushi, row = R.chigau.find(([a, b, t]) => (iki ? a === G.k.id && b === B.k.id : b === G.k.id && a === B.k.id) && me.jikan(t) > s.t0 - 3 && me.jikan(t) < s.t1 + 3);
  const t = row ? me.jikan(row[2]) : (s.t0 + s.t1) / 2, up = B.who.nushi, u = up.jikan(t), key = `${G.k.id}${iki}${s.t0.toFixed(0)}`;
  // 上の者は、歩きながら軽くうなずく（1 組に 1 度だけ書く）
  if (row && !(C.unazuki ||= new Set()).has(key)) {
    C.unazuki.add(key);
    (B.eshaku ||= []).push(u);
    eshaku(up, 'nushi', u - 0.5, 0.11, -0.8);
    narabu(up);
  }
  return t;
}

// ---- 玄関が空くのを、築地塀の口の外で待つ ----
function machi(C, G, q, s) {
  const { y, yaku } = q, long = s.t1 - s.t0, n = kazu(yaku) % 3, [x, z] = G.road.at(0), kuchi = { to: [x, z, 1.4], max: 0.9 };
  if (yaku !== 'hako' && yaku !== 'yari') y.te('RL', s.t0 - 0.1, 0.6, 'momo');
  if (long < 3) return;
  let t = s.t0 + 0.8 + 0.5 * n;
  for (let i = 0; t < s.t1 - 2.2; i++) {
    const m = (i + n) % 4;
    if (m === 0) y.look(t, 0.6, kuchi);
    else if (m === 1) y.look(t, 0.7, [0.35 - 0.3 * n, 0.12, 0]);
    else if (m === 2) {
      y.look(t, 0.6, [-0.4 + 0.3 * n, 0.05, 0]);
      if (yaku === 'nushi') {
        // 襟もとを直す
        y.hand('R', t, 0.6, { p: [-0.02, 1.16, 0.19], f: [0.7, 0.55, -0.2], n: [0.3, -0.2, -1], hold: 'tsumami', pole: [-0.9, -0.5, 0] });
        y.te('R', t + 1.2, 0.6, 'momo');
      }
    } else y.trunk(t, 0.9, { lean: 0.02, curl: 0.05, side: 0.015 * (n - 1) });
    t += 2.3 + 0.6 * ((i * 7 + n) % 3);
  }
  y.look(s.t1 - 1.0, 0.6, [0, 0.03, 0]);
}
/** 夕立のとき（people_shiro_goten_ame.js）: 列は止まらず、笠をかぶって歩く。玄関・台所の土間・腰掛の、屋根の下では脱ぐ。 */
const YANE = (w) => {
  const genkan = Math.abs(w.z) < 4.2 ? smooth((-w.x - 1.0) / 1.0) : 1, doma = w.z < -17 && w.x > -14 ? smooth((-8.6 - w.x) / 1.0) : 1, koshi = w.z > -25 && w.z < -16.4 ? smooth((w.x + 26.4) / 0.8) : 1;
  return Math.min(genkan, doma, koshi);
};
export const ame = { kasa: (C, g, name) => (/^(tori|tomo\/[a-d])/.test(name) ? null : YANE) };
