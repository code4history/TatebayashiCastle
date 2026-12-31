// 二の丸の玄関（昼）: 主人の上がり下り・草履取り・供の控え・主人を待つ間の供・取次の侍。three.js に頼らない。
//
// もとにした記録: 玄関・広間・白洲・腰掛は、二の丸の間取図の字。だれが・どこで待ったか、刀と草履の扱いは、江戸後期の武家の、ふつうの作法から置いた演出（館林のことを書いた物は見つかっていない）。
//   - 主人は、式台の前で大刀を帯から抜いて右の手に提げ、草履を脱いで上がる。取次が迎えて礼をする
//   - 草履は、草履取りが拾い、砂を払って懐へ入れる。1 人で来た侍は、式台の端に脱ぎ、向きを直してそろえる
//   - 若党は塀ぎわの日陰に、中間は腰掛に（平の侍の中間は、白洲の西の塀ぎわに）控える。呼ばれると、急いで戻って並ぶ
import { HIDARI, Mochi, Nin, SHAGAMU, clamp, furu, kakeru, kaoOf, nigiru, smooth, te, unit } from './people_shiro_goten_kata.js';
import { KEN } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';
import { HAKO_TE, MAE, NUGU, YARI_TE, katsugu, ninau } from './people_shiro_goten_tojo.js';

const PI = Math.PI,
  HIGASHI = PI / 2,
  NISHI = -PI / 2,
  OK = [16, 23.1],
  P = (x, y) => [(x - OK[0]) * KEN, (OK[1] - y) * KEN];

// ---- 大刀を、帯から抜く・帯に差す ----
const muneNo = (y, p, a, b) => (t) => {
  const { chest: c, where: w } = y.muneAt(t);
  return { p: Nin.stage(w, c.point(p)), y: Nin.dirStage(w, c.dir(a)), z: Nin.dirStage(w, c.dir(b)) };
};
const SAYA = unit([0.13, -0.36, -0.92]), // 差した刀の、鞘の先の向き（people_shiro_goten_hito.js の SASU と同じ）
  TSUBA = [0.156, 0.929, 0.142], // 差した刀の鍔
  MAE_D = unit([0.3, -0.52, -0.8]), // 前へ押し出した刀
  MAE_P = [0.085, 1.0, 0.33],
  on = (p, d, s) => p.map((v, i) => v + s * d[i]),
  /** 右の手に提げた刀（柄が前・鞘の先が後ろの下）。 */
  SAGE = { p: [-0.225, 0.762, 0.07], f: [0.04, -0.93, 0.36], n: [1, 0, 0.05], pole: [-0.42, -0.05, -1] },
  OSU = { ...nigiru('L', on(MAE_P, MAE_D, 0.17), MAE_D.map((v) => -v), [-0.75, -0.1, -0.5], [1, -0.3, -0.6]), stage: false },
  UKE = { ...nigiru('R', on(MAE_P, MAE_D, 0.09), MAE_D.map((v) => -v), [0.5, -0.5, -0.6], [-0.9, -0.6, 0]), stage: false };
/** 大刀を帯から抜いて、右の手に提げる。返り値は終わる時刻。 */
export function katanaToru(y, m, t) {
  y.te('L', t, 0.4, 'koiguchi');
  y.look(t + 0.1, 0.4, [0.18, 0.42, 0]);
  y.nugu(t + 0.44, 'katana', true);
  m.put(t + 0.44, { on: muneNo(y, TSUBA, SAYA, [0, 0.93, -0.36]) });
  m.put(t + 0.46, { on: muneNo(y, MAE_P, MAE_D, [0.1, 0.83, -0.5]) }, 0.5);
  y.hand('L', t + 0.46, 0.5, OSU);
  y.hand('R', t + 0.4, 0.55, UKE);
  m.put(t + 1.02, { on: 'R', who: y, flip: true, slide: -0.1 }, 0.7);
  y.hand('R', t + 1.02, 0.75, SAGE);
  y.te('L', t + 1.1, 0.55, 'momo');
  y.look(t + 1.1, 0.5, [0, 0.03, 0]);
  return t + 1.8;
}
/** 右の手の大刀を、帯に差す。 */
export function katanaSasu(y, m, t) {
  y.look(t, 0.4, [0.15, 0.42, 0]);
  y.hand('R', t, 0.6, UKE);
  y.hand('L', t + 0.1, 0.5, OSU);
  m.put(t, { on: muneNo(y, MAE_P, MAE_D, [0.1, 0.83, -0.5]) }, 0.6);
  m.put(t + 0.66, { on: muneNo(y, TSUBA, SAYA, [0, 0.93, -0.36]) }, 0.55);
  y.hand('L', t + 0.66, 0.55, te('koiguchi', 'L'));
  y.hand('R', t + 0.8, 0.6, te('waki'));
  m.put(t + 1.22, null);
  y.nugu(t + 1.22, 'katana', false);
  y.look(t + 1.1, 0.5, [0, 0.03, 0]);
  return t + 1.5;
}
/** 両手の間（草履などを持つ）。 */
const ryote = (y, up = 0, z = [0, 0, 1]) => (t) => {
  const q = y.core(t), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p);
  return { p: [(a[0] + b[0]) / 2 - 0.128 * Nin.dirStage(q.where, z)[0], (a[1] + b[1]) / 2 + up, (a[2] + b[2]) / 2 - 0.128 * Nin.dirStage(q.where, z)[2]], y: [0, 1, 0], z: Nin.dirStage(q.where, z) };
};
const ashi = (y, side, x, z, a) => {
  const k = side === 'R' ? -1 : 1, w = 0.066 * y.h;
  return { x: x + k * w * Math.cos(a), z: z - k * w * Math.sin(a), a: a + k * 0.05 };
};
/** 草履の置き方。x・z は、脱いだ人の体のまん中、a はつま先の向き。 */
const zoriNo = (y, x, z, a) => (t) => ({ p: [x - 0.076 * Math.sin(a), (y.yuka?.(x, z) ?? 0) + 0.002, z - 0.076 * Math.cos(a)], y: [0, 1, 0], z: [Math.sin(a), 0, Math.cos(a)], t });

/** 組 1 つの、玄関から玄関まで。 */
export function genkan(C, G) {
  const { k } = G, { things } = C, N = G.nushi, y = N.y, kr = G.zori ?? G.chugen ?? null, tc = N.tc, td = k.deru, z0 = k.tomo.length ? 0 : NUGU[k.id], kaku = k.kaku,
    katana = new Mochi('daito', null, { seed: k.kaku }, y), zori = new Mochi('zori', null, { iro: kaku > 2 ? 0xd2c39a : 0xb79a5e, hanao: kaku > 2 ? 0xe6e0d0 : 0x2b2a30 }, kr?.y ?? null);
  things.push(katana, zori);
  G.zoriMono = zori;
  // ================================================================ 主人: 上がる
  y.look(tc - 1.6, 0.7, { to: [4.9, 0, 1.2] });
  y.trunk(tc + 0.1, 0.55, { lean: 0.2, curl: 0.05 }); // 迎えの取次へ、軽くうなずく
  y.trunk(tc + 0.95, 0.6, { lean: 0.05, curl: 0.03 });
  let t = katanaToru(y, katana, tc + 1.25);
  const n0 = { R: y.ashi.R.length, L: y.ashi.L.length };
  y.trunk(t + 0.05, 0.5, { lean: 0.2, curl: 0.05 });
  zori.put(t + 0.12, { on: zoriNo(y, MAE, z0, HIGASHI) });
  t = y.yuku(t + 0.1, [...(kr ? [[3.4, 0]] : [[1.2, z0], [3.6, 0.9]]), [7.4, -0.2], [8.8, -2.2], [8.8, -4.5]], { how: 'suri', te: null, v: 0.84, step: 0.46 / y.h });
  for (const s of 'RL') y.haku(y.ashi[s][n0[s]].t0 + 0.03, s, false);
  N.agaru = y.ashi.R[n0.R].t0; // 式台へ上がる時刻
  N.itanoma = N.agaru + 4.6; // 板の間へ上がる時刻
  N.oku = t;
  // ---- 奥にいる間 ----
  y.kakure(t, td);
  y.shift(td - 0.3, 0.1, [8.8, 4.9], { yaw: PI - 0.25 });
  y.pose(td - 0.3, 0.1, 'sugu');
  // ================================================================ 主人: 下がる
  katana.put(td - 0.4, { on: 'R', who: y, flip: true, slide: -0.1 });
  const xs = MAE + 0.62, muki = kr ? NISHI : HIGASHI; // 供のいない侍は、奥を向いたまま下りる（脱いだ草履は、奥を向いている）
  t = y.yuku(td, [[8.5, 1.3], [7.3, 0.15 + 0.4 * z0], ...(z0 ? [[3.6, z0 * 0.75]] : []), [xs, z0]], { how: 'suri', te: null, v: kr ? 0.98 : 1.1, step: (kr ? 0.4 : 0.43) / y.h, end: NISHI }); // 供のいない侍は、向き直る手間のぶん、少し急ぐ（歩き出しの時刻に間に合うように）
  if (!kr) {
    t = y.turn(t, HIGASHI, 0.95);
    y.trunk(t, 0.45, { lean: 0.3, curl: 0.05 }); // 取次へ会釈
    y.trunk(t + 0.6, 0.5, { lean: 0.1, curl: 0.04 });
    t += 0.7;
  }
  // 沓脱ぎの草履へ、右の足から下りる
  y.look(t - (kr ? 1.4 : 0.3), 0.5, [0, 0.5, 0]);
  y.trunk(t - 0.03, 0.4, y.todoku({ lean: 0.12, curl: 0.05 }));
  const a = ashi(y, 'R', MAE, z0, muki), b = ashi(y, 'L', MAE, z0, muki);
  y.place(t, 0.6, 'R', a, { toe: 0.1 });
  y.haku(t + 0.58, 'R', true);
  y.place(t + 0.62, 0.58, 'L', b, { toe: 0.2, lift: 0.02 });
  y.haku(t + 1.18, 'L', true);
  y.shift(t + 0.12, 1.1, [MAE, z0], { feet: false, yaw: muki });
  zori.put(t + 1.21, null);
  y.trunk(t + 1.25, 0.5, { lean: 0.05, curl: 0.04 });
  y.look(t + 1.0, 0.6, [0, 0.05, 0]);
  N.oriru = t;
  t = katanaSasu(y, katana, t + 1.15);
  if (!kr) t = y.turn(t - 0.2, NISHI, 0.9);
  N.sasu = t;
  Object.assign(N.K.hashi, { at: 0, yoko: z0 });
  N.K.A0 = { d: 0, t: Math.max(t, k.kaeri[0][0] - 0.5) };
  // ================================================================ 供
  for (const yaku of k.tomo) tomo(C, G, G[yaku], { tc, td, zori });
  if (!kr) Object.assign(zori, { owner: C.who['tori/kita'], jikan: y.jikan }); // 主人が奥にいる間も見えるように、取次が描く
}

/** 帰りに並ぶ所。 */
const NARABU = { saki: [-3.2, 1.8], ato: [-1.5, 1.9], hako: [-4.7, 1.95], yari: [-5.9, 2.0], zori: [-1.75, -1.15], chugen: [-1.75, -1.15] };
const HITO_L = { p: [0.12, 0.4, 0.2], f: [0, -0.8, 0.5], n: [0, -0.5, -0.9], hold: 'hira', free: true, pole: [1, 0.1, -0.35] }, // 左の膝を突いた時の、左の手
  HITO_R = { p: [-0.13, 0.565, 0.27], f: [0.3, -0.4, 1], n: [0, -1, -0.25], hold: 'hira', free: true, pole: [-1, 0.1, -0.35] };
/** 膝を突いて控える。 */
function hikaeru(y, t, { load = false, bushi = false } = {}) {
  y.pose(t, 0.8, HIDARI);
  y.trunk(t, 0.8, { lean: 0.14, curl: 0.05 });
  if (!load) y.hand('R', t + 0.1, 0.7, HITO_R);
  if (bushi) y.te('L', t, 0.5, 'koiguchi');
  else y.hand('L', t + 0.1, 0.7, HITO_L);
  return t + 0.8;
}
function tatsu(y, t, { load = false } = {}) {
  y.pose(t, 0.85, 'sugu');
  y.trunk(t, 0.85, { lean: 0.07, curl: 0.04 });
  if (!load) y.te('R', t + 0.2, 0.6, 'waki');
  y.te('L', t + 0.2, 0.6, 'waki');
  return t + 0.85;
}
const fusu = (y, t, k = 0.62) => {
    y.trunk(t, 0.9, { lean: k, curl: 0.1 }, { ease: smooth });
    y.look(t, 0.85, [0, 0.62, 0]);
  },
  okosu = (y, t, lean = 0.14) => {
    y.trunk(t, 0.9, { lean, curl: 0.05 }, { ease: smooth });
    y.look(t + 0.1, 0.8, [0, 0.05, 0]);
  };

/**
 * 挟箱の、肩からの上げ下ろし。右のわきの地面へ、棒を体の向きにそろえて置く。箱は、棒の、肩に当たる所より 0.58 m 後ろに下がっている（street_props_winter.js の makeHasamibako）ので、
 * 肩に当たる所は、置いたとき、体の 0.58 m 前へ来る。手は、棒の前から、箱の口のそばへ滑らせる。
 */
const HAKO = { yoko: 0.42, mae: 0.6, taka: 0.385 },
  KAGAMU = { hip: [0, 0.47, -0.13], pelvis: 0.3 },
  HIZA_L = { p: [0.17, 0.52, 0.27], f: [-0.4, -0.35, 0.85], n: [0, -0.95, -0.3], hold: 'hira', free: true, pole: [1, 0.1, -0.35] }, // かがんだ時の、左の手（膝の上）
  hakoTe = (m, k) => (s) => { const f = m.frame(s); return nigiru('R', on(f.p, f.z, 0.33 - 0.56 * k(s)), f.z, [0.2, 0.9, 0]); };
/** いま居る所と向きでの、地面の置き場所。 */
function hakoBa(y) {
  const [f, r] = [[Math.sin(y.a), Math.cos(y.a)], [-Math.cos(y.a), Math.sin(y.a)]], [x, z] = [0, 1].map((i) => [y.x, y.z][i] + HAKO.mae * f[i] + HAKO.yoko * r[i]);
  return { on: () => ({ p: [x, HAKO.taka + (y.yuka?.(x, z) ?? 0), z], y: [0, 1, 0], z: [f[0], 0, f[1]] }) };
}
function hakoOku(y, m, t) {
  const T0 = t + 0.15, T1 = t + 1.1;
  y.pose(t, 1.0, KAGAMU);
  y.trunk(t, 1.0, { lean: 0.74, curl: 0.12, twist: -0.3 });
  y.look(t, 0.5, [-0.4, 0.5, 0]);
  y.hand('L', t + 0.3, 0.75, HIZA_L);
  m.put(T0, { ...hakoBa(y), arc: 0.04 }, T1 - T0);
  y.hand('R', t, 0.3, hakoTe(m, (s) => smooth((s - T0) / (T1 - T0))));
  return T1;
}
function hakoAge(y, m, t) {
  // 腰を落として棒を取り、立ちながら肩へ
  const T1 = t + 0.9;
  y.pose(t - 0.6, 0.55, KAGAMU);
  y.trunk(t - 0.6, 0.55, { lean: 0.74, curl: 0.12, twist: -0.3 });
  y.look(t - 0.6, 0.4, [-0.4, 0.5, 0]);
  y.hand('L', t - 0.6, 0.5, HIZA_L);
  y.te('L', t + 0.2, 0.6, 'waki');
  y.hand('R', t - 0.55, 0.5, hakoTe(m, (s) => 1 - smooth((s - t) / (T1 - t))));
  m.put(t, { on: katsugu(y), arc: 0.04 }, T1 - t);
  y.pose(t + 0.05, 0.85, 'sugu');
  y.trunk(t + 0.1, 0.85, { lean: 0.12, curl: 0.04, twist: 0 });
  y.look(t + 0.45, 0.5, [0, 0.03, 0]);
  y.hand('R', T1 - 0.05, 0.3, HAKO_TE);
  return T1 + 0.1;
}
/** 槍を、右の前に立てる（石突を地面に）。 */
const yariTate = (y, x, z) => () => ({ p: [x, 1.1 + (y.yuka?.(x, z) ?? 0), z], y: [0, 1, 0], z: [0, 0, 1] });
const yariTe = (m, high) => (s) => { const f = m.frame(s), h = typeof high === 'function' ? high(s) : high, p = on(f.p, f.y, h - f.p[1]); return nigiru('R', p, f.y, [0.4, 0, 0.6]); };

/** 供 1 人の、玄関の前から、待つ所へ、また玄関の前まで。 */
function tomo(C, G, q, { tc, td, zori }) {
  const { y, yaku, K } = q, { k } = G, N = G.nushi, bushi = yaku === 'saki' || yaku === 'ato', mono = { hako: 'hasamibako', yari: 'yari' }[yaku], a0 = (NARABU[yaku] || [0, 0]),
    muki = yaku === 'zori' || yaku === 'chugen' ? HIGASHI - 0.5 : PI - 0.35, load = !!mono;
  let m = null, t = q.tc;
  if (mono) {
    m = new Mochi(mono, { on: mono === 'yari' ? ninau(y) : katsugu(y) }, { seed: k.kaku + (k.id.length ? k.id.charCodeAt(2) : 0) }, y);
    C.things.push(m);
  }
  // ---- 着いて、主人のほうを向いて控える ----
  y.look(t - 0.5, 0.6, (s) => ({ to: kaoOf(N.y, s) }));
  t = y.turn(t, muki, 0.8);
  const here = [y.x, y.z];
  if (yaku === 'hako') t = hakoOku(y, m, t - 0.1);
  if (yaku === 'yari') {
    const at = [here[0] + 0.36, here[1] - 0.24];
    m.put(t - 0.2, { on: yariTate(y, ...at) }, 0.8);
    y.hand('R', t - 0.2, 0.5, yariTe(m, 1.22));
    t += 0.5;
    y.hand('R', t, 0.8, yariTe(m, 0.82));
  }
  hikaeru(y, t, { load, bushi });
  if (yaku === 'hako') y.hand('R', t + 0.1, 0.7, hakoTe(m, () => 1.36));
  // 主人が上がる時に、頭を下げる
  const f0 = Math.max(t + 0.9, N.agaru - 0.7), toru0 = N.agaru + 2.1;
  fusu(y, f0, load ? 0.5 : 0.6);
  let owaru;
  if (yaku === 'zori' || yaku === 'chugen') owaru = zoriToru(y, zori, toru0);
  else {
    owaru = Math.max(N.agaru + 7.5, f0 + 3) + 0.2 * (yaku === 'ato') + 0.4 * (yaku === 'yari');
    okosu(y, owaru);
    owaru += 1.0;
  }
  // ---- 待つ所へ ----
  if (bushi) heigiwa(C, G, q, owaru, { kaeru: td - 11 - (yaku === 'saki' ? 0.6 : -0.6) });
  else if (yaku === 'chugen') nishihei(C, G, q, owaru, { yobu: td - 21 });
  else koshikake(C, G, q, owaru, { yobu: td - 78, m });
  // ---- 帰りに並ぶ ----
  const [x, z] = NARABU[yaku], d = MAE - x;
  Object.assign(K.hashi, { at: d, yoko: z });
  const [px, pz] = K.A.at(d);
  t = q.modoru;
  const ima = [y.x, y.z], saigo = Math.hypot(ima[0] - px, ima[1] - pz) > 0.1 ? aruki(y, t, [[px, pz]], { v: 1.35, load, bushi }) : t;
  t = y.turn(saigo, muki, 0.7);
  y.look(t, 0.6, { to: [4.5, 0, 1.4] });
  if (yaku === 'yari') {
    const at = [y.x + 0.36, y.z - 0.24];
    m.put(t - 0.2, { on: yariTate(y, ...at) }, 0.8);
    y.hand('R', t - 0.2, 0.5, yariTe(m, 1.22));
    y.hand('R', t + 0.5, 0.8, yariTe(m, 0.82));
  }
  if (yaku === 'zori' || yaku === 'chugen') t = zoriDasu(y, zori, t, d, K);
  else t = hikaeru(y, t + 0.1, { load, bushi });
  // 主人が板の間へ見えたら、頭を下げ、履き終わるまで伏せる
  fusu(y, Math.max(t + 0.1, td + 6.2), load ? 0.42 : 0.6);
  const v = 1.05, w = 0.8, ts = K.A.toki(d + w, td, td + 80) - (2 * w) / v, oki = Math.min(ts - 1.5, N.sasu + 0.2 + 0.35 * Math.max(0, q.aida));
  okosu(y, oki);
  y.look(oki + 0.2, 0.7, (s) => ({ to: kaoOf(N.y, s) }));
  const up = ts - 1.35;
  if (yaku === 'yari') {
    y.hand('R', up, 0.8, yariTe(m, 1.22));
    m.put(up + 0.7, { on: ninau(y) }, 0.75);
    y.hand('R', up + 1.0, 0.5, YARI_TE);
  }
  tatsu(y, up, { load });
  y.turn(up + 0.5, K.A.muki(d + 0.3), 0.8);
  K.A0 = { d, t: ts };
}

/** 脱いだ草履を拾い、砂を払って、懐へ。返り値は、立って下がり終える時刻。 */
function zoriToru(y, m, t) {
  okosu(y, t);
  tatsu(y, t + 0.3);
  let s = aruki(y, t + 1.1, [[MAE - 0.43, 0]], { v: 0.95, end: HIGASHI });
  y.pose(s - 0.1, 0.75, SHAGAMU);
  y.trunk(s - 0.1, 0.75, { lean: 1.0, curl: 0.22 });
  y.look(s - 0.2, 0.6, [0, 0.8, 0]);
  const g = (k) => ({ stage: true, p: [MAE + 0.02, 0.055 + (y.yuka?.(MAE, 0) ?? 0), k * 0.115], f: [0.85, -0.5, -k * 0.25], n: [0, -0.2, -k], hold: 'tsumami' });
  y.hand('R', s + 0.05, 0.65, g(1));
  y.hand('L', s + 0.05, 0.65, g(-1));
  s += 0.78;
  m.put(s, { on: ryote(y, 0.0) }, 0.2);
  // 立ちながら、2 度はたいて砂を払う
  y.pose(s + 0.35, 0.85, 'sugu');
  y.trunk(s + 0.35, 0.85, { lean: 0.16, curl: 0.07 });
  const koshi = (side) => (q) => { const k = side === 'R' ? -1 : 1, u = clamp((q - s - 1.2) / 0.9), f = Math.max(0, Math.sin(u * PI * 4)) * (u > 0 && u < 1 ? 1 : 0); return { p: [k * 0.108, 1.0 - 0.055 * f, 0.3 + 0.02 * f], f: [-k * 0.45, 0.05, 0.9], n: [-k, 0.1, 0.1], hold: 'tsumami', pole: [k * 0.85, -0.6, 0] }; };
  for (const side of 'RL') y.hand(side, s + 0.3, 0.85, koshi(side));
  (y.oto.hataku ||= []).push(s + 1.2 + 0.9 / 8, s + 1.2 + (0.9 * 5) / 8); // 音: 2 度はたく
  y.look(s + 0.6, 0.6, [0, 0.5, 0]);
  // 懐へ
  s += 2.2;
  for (const side of 'RL') { const k = side === 'R' ? -1 : 1; y.hand(side, s, 0.55, { p: [k * 0.07, 1.13, 0.2], f: [-k * 0.5, 0.15, 0.4], n: [-k * 0.4, 0, -1], hold: 'tsumami', pole: [k * 0.9, -0.6, 0] }); }
  m.put(s + 0.6, null);
  y.te('L', s + 0.7, 0.6, 'waki');
  y.hand('R', s + 0.7, 0.35, { p: [0.01, 1.1, 0.185], f: [0.75, 0.4, -0.1], n: [0.1, 0, -1], hold: 'hira', pole: [-0.9, -0.6, 0] });
  y.te('R', s + 1.2, 0.6, 'waki');
  y.look(s + 0.6, 0.6, [0, 0.05, 0]);
  // 2 歩下がって、奥へ一礼
  s = y.walk(s + 1.2, [[MAE - 1.5, -0.35]], { v: 0.7, step: 0.36, face: HIGASHI, toe: 0.05, lift: 0.01 });
  return y.ritsurei(s - 0.1, 0.42, { down: 0.6, hold: 0.45, up: 0.7 });
}
/** 懐から草履を出して、主人の足もとへ、つま先を外へ向けてそろえる。 */
function zoriDasu(y, m, t, d, K) {
  let s = aruki(y, t, [[MAE - 0.46, 0]], { v: 1.0, end: HIGASHI });
  y.te('L', s - 0.6, 0.5, 'waki');
  for (const side of 'RL') { const k = side === 'R' ? -1 : 1; y.hand(side, s - 0.35, 0.5, { p: [k * 0.07, 1.13, 0.2], f: [-k * 0.5, 0.15, 0.4], n: [-k * 0.4, 0, -1], hold: 'tsumami', pole: [k * 0.9, -0.6, 0] }); }
  s += 0.2;
  m.put(s, { on: ryote(y, 0, [0, 0, -1]) });
  y.pose(s + 0.2, 0.8, SHAGAMU);
  y.trunk(s + 0.2, 0.8, { lean: 1.0, curl: 0.22 });
  y.look(s + 0.1, 0.6, [0, 0.8, 0]);
  const g = (k) => ({ stage: true, p: [MAE - 0.06, 0.055 + (y.yuka?.(MAE, 0) ?? 0), k * 0.115], f: [0.85, -0.5, -k * 0.25], n: [0, -0.2, -k], hold: 'tsumami' });
  y.hand('R', s + 0.2, 0.85, g(1));
  y.hand('L', s + 0.2, 0.85, g(-1));
  s += 1.1;
  m.put(s, { on: zoriNo(y, MAE, 0, NISHI) }, 0.25);
  // 向きを、指先で直して、下がる
  y.te('RL', s + 0.5, 0.5, { p: [-0.13, 0.4, 0.3], f: [0.2, -0.6, 0.8], n: [0, -0.7, -0.6], hold: 'hira', free: true, pole: [-1, 0.1, -0.3] });
  y.pose(s + 0.6, 0.8, 'sugu');
  y.trunk(s + 0.6, 0.8, { lean: 0.14, curl: 0.05 });
  y.te('RL', s + 0.75, 0.65, 'waki');
  const [px, pz] = K.A.at(d);
  s = y.walk(s + 1.3, [[px, pz]], { v: 0.75, step: 0.36, face: HIGASHI, toe: 0.05, lift: 0.01 });
  s = y.turn(s, HIGASHI - 0.4, 0.4);
  return hikaeru(y, s, {});
}

/** 供の歩き: 上体と腕を歩く形にして、点 pts を通る。load は荷（右の手は、荷に掛けたまま）。返り値は着く時刻。 */
function aruki(y, t, pts, { load = false, bushi = false, lean = 0.06, ude = 0.85, ...o } = {}) {
  y.trunk(t, 0.45, y.todoku({ lean: lean + (load ? 0.06 : 0), curl: 0.045 }));
  y.look(t, 0.5, [0, 0.04, 0]);
  if (!load) y.hand('R', t, 0.45, furu('R', ude));
  if (bushi) y.te('L', t, 0.45, 'koiguchi');
  else y.hand('L', t, 0.45, furu('L', ude));
  const s = toru(y, t, pts, o);
  y.trunk(s - 0.3, 0.5, { lean: 0.06, curl: 0.04 });
  if (!load) y.te('R', s - 0.3, 0.5, 'waki');
  if (!bushi) y.te('L', s - 0.3, 0.5, 'waki');
  return s;
}

// ================================================================ 待つ間
const kazu = (s) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0,
  rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 若党: 式台の南の、長押塀の外側の日陰に、西を向いて控える。 */
const HEI = { to1: [19.75, 19.15], to2: [19.75, 19.15], ch1: [17.7], ch2: [18.4], yo1: [18.4] };
function heigiwa(C, G, q, t, { kaeru }) {
  const { y, yaku } = q, id = G.k.id, i = yaku === 'saki' ? 0 : 1, at = P(15.88, HEI[id][i]), x0 = y.x;
  let s = tatsu(y, t);
  s = aruki(y, s - 0.1, [[Math.min(x0, -0.7), 3.3], [at[0] - 1.0, at[1] - 1.2], at], { v: 1.0, end: NISHI, bushi: true });
  // しゃがむ・立つを、ときどき替える。2 人の組は、低い声で話す
  let down = false, n = kazu(id + yaku) % 97;
  while (s < kaeru - 16) {
    n++;
    const long = 13 + 11 * rnd(n), e = Math.min(kaeru - 3, s + long);
    if (!down) {
      y.pose(s, 0.9, n % 3 ? HIDARI : SHAGAMU);
      y.trunk(s, 0.9, { lean: 0.1, curl: 0.07 });
      y.hand('R', s + 0.2, 0.7, n % 3 ? HITO_R : { p: [-0.12, 0.42, 0.24], f: [0.4, -0.3, 0.9], n: [0, -0.8, -0.5], hold: 'hira', free: true, pole: [-1, 0, -0.3] });
      y.hand('L', s + 0.2, 0.7, n % 3 ? HITO_L : { p: [0.12, 0.42, 0.24], f: [-0.4, -0.3, 0.9], n: [0, -0.8, -0.5], hold: 'hira', free: true, pole: [1, 0, -0.3] });
    } else tatsu(y, s);
    down = !down;
    for (let u = s + 2; u < e - 3; u += 3.6 + 2.2 * rnd(n + u)) y.look(u, 0.7, [[-0.9, 0.05, 0], [0.4, 0.02, 0], [0, 0.18, 0], [-0.35, 0, 0]][Math.floor(4 * rnd(u * 3.3 + n))]);
    s = e;
  }
  if (down) tatsu(y, Math.max(s, kaeru - 2.4));
  y.look(kaeru - 2.2, 0.5, [-1.0, 0.0, 0]); // 取次の声に、玄関を見る
  const [nx, nz] = NARABU[yaku];
  q.modoru = aruki(y, kaeru, [[at[0] - 1.0, at[1] - 0.9], [Math.min(nx, -1.2) + 0.2, 3.4], [nx, nz + 0.5]], { v: 1.4, bushi: true });
}
/** 平の侍の中間: 白洲の西の、練塀ぎわに、しゃがんで待つ。 */
const NERI = { hi1: 21.0, hi2: 22.0, hi3: 23.0, hi4: 21.5 };
function nishihei(C, G, q, t, { yobu }) {
  const { y } = q, at = P(8.5, NERI[G.k.id]);
  let s = aruki(y, t, [P(13.2, 23.6), P(10.0, NERI[G.k.id] + 0.2), at], { v: 1.05, end: HIGASHI }), n = kazu(G.k.id);
  y.pose(s, 0.9, SHAGAMU);
  y.trunk(s, 0.9, { lean: 0.12, curl: 0.12 });
  const HIZA = { p: [-0.13, 0.45, 0.25], f: [0.75, -0.2, 0.6], n: [0, -0.9, -0.3], hold: 'hira', free: true, pole: [-1, -0.1, -0.3] };
  y.hand('RL', s + 0.1, 0.8, HIZA);
  s += 1.2;
  while (s < yobu - 5) {
    n++;
    const c = Math.floor(5 * rnd(n));
    if (c === 0) y.look(s, 0.8, [0.5, 0.05, 0]);
    else if (c === 1) y.look(s, 0.8, [-0.5, 0.1, 0]);
    else if (c === 2) {
      // うつむいて、砂に指で字を書く
      y.look(s, 0.7, [0, 0.75, 0]);
      const z0 = s;
      y.hand('R', s, 0.7, (u) => ({ p: [-0.1 + 0.05 * Math.sin((u - z0) * 2.7), 0.04, 0.44 + 0.03 * Math.cos((u - z0) * 1.9)], f: [0.1, -0.95, 0.3], n: [0.2, -0.2, -1], hold: 'yubi', free: true, pole: [-0.9, 0.2, -0.3] }));
      y.trunk(s, 0.7, { lean: 0.74, curl: 0.2 });
      y.hand('R', s + 4.2, 0.7, HIZA);
      y.trunk(s + 4.2, 0.7, { lean: 0.12, curl: 0.12 });
      y.look(s + 4.2, 0.6, [0, 0.05, 0]);
      s += 2.6;
    } else if (c === 3) {
      y.hand('R', s, 0.6, { p: [-0.1, 1.41, -0.06], f: [0.5, 0.1, -0.8], n: [0.6, 0, 0.6], hold: 'hira', pole: [-0.9, 0.3, 0] }); // 首の後ろをさする
      y.hand('R', s + 1.6, 0.6, HIZA);
    } else y.look(s, 0.8, [0, 0.12, 0]);
    s += 3.4 + 3.2 * rnd(n + 0.5);
  }
  y.look(yobu, 0.4, { to: [0.5, 0, 1.7] });
  s = tatsu(y, yobu + 0.7);
  // 裾の砂を払って、小走りに玄関へ
  y.hand('R', s - 0.3, 0.35, { p: [-0.2, 0.62, 0.02], f: [0.2, -0.95, 0.1], n: [0.9, 0, 0.3], hold: 'hira' });
  y.te('R', s + 0.2, 0.4, 'waki');
  q.modoru = aruki(y, s + 0.1, [P(10.6, NERI[G.k.id] + 0.4), P(13.6, 23.7), [-1.9, -1.0]], { v: 1.7, step: 0.62, lean: 0.12 });
}

// ---------------------------------------------------------------- 腰掛
/** 腰掛の座（間取図の y）。柱と柱の間に 2 人ずつ。 */
export const ZA = [32.7, 33.09, 33.5, 33.89, 34.3, 34.69, 35.1, 35.5, 35.9, 36.3];
const SEKI = { zori: { 4: 2, 3: 6 }, hako: { 4: 1, 3: 7 }, yari: { 4: 0, 3: 7 } };
/** 玄関の前 → 腰掛の前（築地塀の口から出て、塀の外を回る）。 */
const TOMOMICHI = [[12.2, 22.5], [10.75, 20.0], [10.6, 13.4], [10.45, 10.6], [7.2, 9.0], [4.4, 10.6], [3.0, 15.0], [2.4, 22.0], [1.2, 27.6], [1.25, 29.4], [2.7, 31.0]].map((p) => P(...p)),
  /** 戻る道: 白洲の側（西）へ寄って、出て行く列とすれ違えるようにする。 */
  MODORI = [[2.7, 31.0], [1.25, 29.4], [1.2, 27.6], [2.4, 22.0], [3.0, 15.0], [4.4, 10.6], [7.2, 9.0], [10.15, 10.3], [10.2, 13.4], [10.15, 20.0], [11.9, 22.7]].map((p) => P(...p));
export const KAKERU = kakeru(0.41, 0.34, 0.13),
  KOSHI_X = P(0.47, 0)[0], // 腰掛けた時の、体のまん中
  HIZA_K = { p: [-0.19, 0.56, 0.23], f: [0.4, -0.35, 0.85], n: [0.25, -0.9, -0.3], free: true, pole: [-1, 0.1, -0.25] }; // 腰掛けて、腿の上に置いた手（こぶしを軽く握る）
/** 腰掛に掛ける（板の前に、外を向いて立った所から）。 */
export function kakaru(y, t, { long = 0.95 } = {}) {
  y.pose(t, long, KAKERU);
  y.shift(t, long, [y.x - 0.34, y.z], { feet: false, ease: smooth });
  y.trunk(t, long * 0.55, { lean: 0.42, curl: 0.08 });
  y.trunk(t + long * 0.6, 0.6, { lean: 0.1, curl: 0.09 });
  y.hand('RL', t + 0.2, 0.75, HIZA_K);
  y.sori(t, 0.6, 0.5);
  return t + long + 0.1;
}
export function tatsuKoshi(y, t, { long = 0.8, hands = 'waki' } = {}) {
  y.trunk(t, long * 0.5, { lean: 0.46, curl: 0.07 });
  y.pose(t + 0.1, long, 'sugu');
  y.shift(t + 0.1, long, [y.x + 0.34, y.z], { feet: false, ease: smooth });
  y.trunk(t + long * 0.6, 0.6, { lean: 0.07, curl: 0.04 });
  if (hands) y.te('RL', t + 0.4, 0.6, hands);
  y.sori(t, 0.6, 0);
  return t + long + 0.12;
}
/** 供どうしが重ならないように、同じ所を通る時刻を、ほかの人から ma 秒あける。t は、そのまま進んだときに通る時刻。返り値は、待つ秒。 */
function aku(G, tokoro, t, ma) {
  const l = ((G.toori ??= {})[tokoro] ??= []);
  let u = t;
  for (const q of [...l].sort((a, b) => a - b)) if (Math.abs(q - u) < ma) u = q + ma;
  l.push(u);
  return u - t;
}
const made = (y, [x, z]) => Math.hypot(y.x - x, y.z - z);
/** 腰掛へ行って待ち、呼ばれて戻る。 */
function koshikake(C, G, q, t, { yobu, m }) {
  const { y, yaku } = q, i = SEKI[yaku][G.k.kaku], za = ZA[i], bay = Math.floor(i / 2), naka = 32.89 + 0.803 * bay, SUKIMA = P(1.35, naka); // SUKIMA は、柱と柱の間
  let s = t + (yaku === 'hako' ? 1.5 : 0); // いちばん外にいる槍持ちから、先に出る
  if (yaku === 'hako') s = hakoAge(y, m, s + 0.4);
  if (yaku === 'yari') {
    y.hand('R', s, 0.7, yariTe(m, 1.22));
    m.put(s + 0.7, { on: ninau(y) }, 0.75);
    y.hand('R', s + 1.0, 0.5, YARI_TE);
    s += 0.9;
  }
  tatsu(y, yaku === 'hako' ? s - 0.85 : s, { load: !!m });
  const load = !!m, YOKE = 32.2 - 0.12 * (G.k.kaku === 3 ? 4 : 0), oku = yaku === 'hako' ? P(1.68, za + 0.36) : load ? P(2.15, YOKE + 0.05) : null; // 荷を下ろす所（YOKE は、槍を立てかける所の y）
  s += 0.6 + aku(G, 'iki', s + 0.6 + made(y, TOMOMICHI[0]) / 1.12, 1.3);
  s = aruki(y, s, [...TOMOMICHI, ...(yaku === 'yari' ? [oku] : [P(2.95, 32.3), ...(oku ? [P(2.4, za + 0.3), oku] : [P(2.6, naka)])])], { v: 1.12, yoko: 0.75, load });
  // 荷を下ろす: 挟箱は腰掛の前へ（南へ向き直って、右のわき＝腰掛の側へ）、槍は供部屋の軒へ立てかける
  if (yaku === 'hako') {
    s = y.turn(s, 0, 1.0);
    s = hakoOku(y, m, s);
    y.pose(s, 0.7, 'sugu');
    y.trunk(s, 0.7, { lean: 0.06, curl: 0.04, twist: 0 });
    y.te('RL', s, 0.6, 'waki');
  }
  if (yaku === 'yari') {
    const w = P(1.73, YOKE), at = [w[0] + 0.98, w[1]];
    s = y.turn(s, Math.atan2(at[0] - y.x, at[1] - y.z), 0.6);
    const d = unit([-0.2, 0.98, 0]);
    m.put(s, { on: () => ({ p: [at[0] + 1.1 * d[0], 1.1 * d[1] + (y.yuka?.(at[0], at[1]) ?? 0), at[1]], y: d, z: [0, 0, 1] }) }, 1.1);
    y.hand('R', s, 0.5, (u) => { const f = m.frame(u), p = on(f.p, f.y, 0.1); return nigiru('R', p, f.y, [0.3, 0, 0.7]); });
    y.trunk(s, 0.6, { lean: 0.16, curl: 0.05 });
    y.te('R', s + 1.25, 0.6, 'waki');
    s += 1.5;
  }
  s += (yaku === 'hako' ? 0.5 : 0) + aku(G, 'ma' + bay, s + made(y, SUKIMA) / 0.9, 1.7);
  s = aruki(y, s, [...(Math.abs(P(0, naka)[1] - y.z) > 1.2 ? [P(2.1, naka)] : []), SUKIMA, P(0.97, naka + (za - naka) * 0.5), [KOSHI_X + 0.34, P(0, za)[1]]], { v: 0.9, r: 0.3 });
  s = y.turn(s, HIGASHI, 1.0);
  s = kakaru(y, s);
  q.suwatta = s;
  machibouke(C, G, q, s, yobu);
  // ---- 「お下がり」の声: はっと顔を上げ、あわてて立つ ----
  const h = yobu + 0.35 + 0.2 * (kazu(yaku) % 3);
  y.look(h, 0.25, { to: [P(9, 0)[0], P(0, 31.8)[1], 1.5] });
  y.brow(h, 0.2, 0.9);
  y.trunk(h, 0.3, { lean: -0.02, curl: 0.02 });
  s = tatsuKoshi(y, h + 0.9);
  y.brow(h + 1.6, 0.5, 0);
  s += aku(G, 'dema' + bay, s + made(y, SUKIMA) / 1.1, 1.4);
  if (yaku === 'hako') {
    s = aruki(y, s, [SUKIMA, P(1.72, naka + 0.1), oku], { v: 1.1, r: 0.25 });
    s = y.turn(s, 0, 0.8);
    s = hakoAge(y, m, s + 0.5);
  } else if (yaku === 'yari') {
    const w = P(1.73, YOKE);
    s = aruki(y, s, [SUKIMA, ...(Math.abs(P(0, naka)[1] - oku[1]) > 1.2 ? [P(2.1, naka)] : []), oku], { v: G.k.kaku === 3 ? 1.5 : 1.1, r: 0.3 });
    s = y.turn(s, Math.atan2(w[0] + 0.98 - y.x, w[1] - y.z), 0.45);
    y.hand('R', s - 0.2, 0.5, (u) => { const f = m.frame(u), p = on(f.p, f.y, 0.1); return nigiru('R', p, f.y, [0.3, 0, 0.7]); });
    m.put(s + 0.35, { on: ninau(y) }, 0.8);
    y.hand('R', s + 0.7, 0.5, YARI_TE);
    s += 1.1;
  } else {
    // 懐の草履をあらためて、駈け出す
    y.hand('R', s - 0.2, 0.4, { p: [0.0, 1.12, 0.19], f: [0.7, 0.4, -0.1], n: [0.1, 0, -1], hold: 'hira', pole: [-0.9, -0.6, 0] });
    y.look(s - 0.3, 0.3, [0, 0.5, 0]);
    y.te('R', s + 0.4, 0.4, 'waki');
    s = aruki(y, s + 0.2, [SUKIMA, P(2.8, naka - 0.4)], { v: 1.2, r: 0.3 });
  }
  const v = 1.62;
  const [nx, nz] = NARABU[yaku];
  s += aku(G, 'kaeri', s + made(y, TOMOMICHI.at(-1)) / v, 1.2);
  q.modoru = aruki(y, s, [...MODORI, [nx - (yaku === 'zori' ? 1 : 0.3), nz * 0.9]], { v, step: 0.62, yoko: 0.75, load, lean: 0.11 });
}
/** 腰掛で待つ間の、小さなしぐさ。 */
function machibouke(C, G, q, t, te_) {
  const { y, yaku } = q;
  let n = kazu(G.k.id + yaku) % 1000, s = t + 1;
  while (s < te_ - 6) {
    n++;
    const c = Math.floor(7 * rnd(n));
    if (c === 0) y.look(s, 0.8, [0.75, 0.03, 0]);
    else if (c === 1) y.look(s, 0.8, [-0.75, 0.03, 0]);
    else if (c === 2) {
      // あくび
      y.look(s, 0.8, [0, -0.18, 0]);
      y.aku(s + 0.3, s + 2.2, 0.9);
      y.hand('R', s + 0.2, 0.6, { p: [-0.045, 1.4, 0.17], f: [0.85, 0.45, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
      y.hand('R', s + 2.3, 0.6, HIZA_K);
      y.look(s + 2.3, 0.7, [0, 0.08, 0]);
      s += 1.5;
    } else if (c === 3) {
      // 肩をたたく
      const a = s;
      y.hand('R', s, 0.5, (u) => ({ p: [0.13, 1.335 + 0.05 * Math.max(0, Math.sin((u - a) * 9)), 0.07], f: [0.85, 0.1, -0.5], n: [0.2, -0.9, 0.2], hold: 'kobushi', pole: [-0.5, -0.8, 0.4] }));
      y.look(s, 0.5, [0.2, 0.1, 0.12]);
      y.hand('R', s + 2.4, 0.6, HIZA_K);
      y.look(s + 2.4, 0.6, [0, 0.05, 0]);
      s += 1.4;
    } else if (c === 4) {
      y.say(s + 0.4, s + 2.4, { big: 0.4 });
      y.look(s, 0.6, [yaku === 'hako' ? -0.7 : 0.7, 0.05, 0.05]);
    } else if (c === 5) {
      y.trunk(s, 1.0, { lean: 0.02, curl: 0.03 });
      y.look(s, 0.8, [0.1, -0.08, 0]);
      y.trunk(s + 2.6, 1.0, { lean: 0.12, curl: 0.1 });
    } else {
      // うつむいて、うとうと
      y.look(s, 1.4, [0.05, 0.5, 0.08]);
      y.lids(s, 1.2, 0.85);
      y.trunk(s, 1.6, { lean: 0.16, curl: 0.16 });
      const w = 3.5 + 4 * rnd(n + 0.3);
      y.look(s + w, 0.35, [0, 0.02, 0]);
      y.lids(s + w, 0.2, 0);
      y.trunk(s + w, 0.4, { lean: 0.08, curl: 0.07 });
      s += w - 2;
    }
    s += 3.6 + 4.2 * rnd(n + 0.7);
  }

}
