// 御殿と登城の人の形（three.js）。名の知られた人の家の役者（people_yukari_yakusha.js）と同じ骨・同じ布の張り方で、大勢を出せるように軽くした物。
//
// - 1 人を 1 つの面の集まりにまとめる（描く回数は 1 人 1 回）。毎こまの計算は、数の並びを使い回して、作り捨てない。
// - 裃の肩衣・羽織・法被（看板）と短い裾・股引と脚絆・差した大小・陣笠と手拭いを足した。
// 姿の値 q（set に渡す物）の約束は、people_yukari_yakusha.js の冒頭と同じ。足した値:
//   nugu   { katana, wakizashi, ogi, kasa } 真なら、その物を身に着けていない（刀を手に持ち替えた・笠を取った）
//   sori   差した大小の、鞘の先を上げる角（腰掛けた時など）
// 体の局所: 足もとが原点・前が +z・上が +y・左手が +x（右手は −x）。長さは m（身長の係数 1 の人）。
import * as THREE from 'three';
import { BUILDS, SKINS, figureGeometry } from './figure.js';
import { FigureMesh } from './figure_mesh.js';
import { lookOf } from './people_roles.js';
import { ANKLE, FORE, HIP, HIPS, NECK, SHANK, SHOULDER, SPINE, TAU, THIGH, UPPER, WRIST, add, bendAt, clamp, cross, dot, flat, mix, rot, smooth, sub, turnOf, unit } from './people_yukari_hone.js';
import { KAMI, SUNK, hakimono, headOf, kaburu, partOf, rgb, rim, tabi, te } from './people_yukari_yakusha.js';

const KEYS = ['R', 'L'],
  SIDE = { R: -1, L: 1 },
  HOLDS = ['kobushi', 'hira', 'yubi', 'tsumami', 'myaku'],
  URUSHI = 0x1a1614,
  KIN = 0xc49850;

// ---- 形の控え（頂点・法線・色・面の並び）----
const shelf = new Map();
const keep = (key, make) => {
  let v = shelf.get(key);
  if (!v) shelf.set(key, (v = make()));
  return v;
};
const flatOf = (g) => ({ P: Float32Array.from(g.attributes.position.array), N: Float32Array.from(g.attributes.normal.array), C: Float32Array.from(g.attributes.color.array), I: Uint32Array.from(g.index.array), n: g.attributes.position.count });
const mold = (detail, build) => {
  const m = new FigureMesh(detail);
  build(m);
  return flatOf(m.geometry());
};
/** 四角の面を 1 枚。裏からも見える（材料が両面）。 */
const quad = (m, c, a, b, d, e, l0 = 1, l1 = 1) => {
  const k = m.vertex(a, c, l0);
  m.vertex(b, c, l0);
  m.vertex(d, c, l1);
  m.vertex(e, c, l1);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
};
/** 紋（白い丸）。dir は、面の向き（前が 1・後ろが −1）。 */
const mon = (m, x, y, z, r, dir, c = 0xe9e4d6, bend = 0.3) => {
  const n = m.detail ? 10 : 6,
    k = m.vertex([x, y, z], c, 1);
  for (let i = 0; i < n; i++) m.vertex([x + Math.cos((TAU * i) / n) * r, y + Math.sin((TAU * i) / n) * r, z - dir * bend * (Math.abs(x + Math.cos((TAU * i) / n) * r) - Math.abs(x))], c, i % 2 ? 1 : 0.82);
  for (let i = 0; i < n; i++) m.indices.push(k, ...(dir > 0 ? [k + 1 + i, k + 1 + ((i + 1) % n)] : [k + 1 + ((i + 1) % n), k + 1 + i]));
};

// ---- 着る物（どれも「まっすぐ立ったときの胸」の座標）----
/** 肩衣。前は帯から肩先へ開き、背は腰板の上から肩へ開く。 */
function kataginu(m, color, fat) {
  const edge = new THREE.Color(color).multiplyScalar(0.72).getHex();
  for (const s of [-1, 1]) {
    // [高さ, 内の端, まん中, 外の端, 内の前後, まん中の前後, 外の前後]
    const rows = [
      [0.895, 0.012, 0.075, 0.142 * fat, 0.152 * fat, 0.149 * fat, 0.11 * fat],
      [0.99, 0.018, 0.09, 0.168, 0.158 * fat, 0.154 * fat, 0.112],
      [1.09, 0.03, 0.118, 0.212, 0.157, 0.155, 0.112],
      [1.2, 0.052, 0.152, 0.27, 0.142, 0.139, 0.086],
      [1.268, 0.069, 0.178, 0.3, 0.114, 0.104, 0.052],
      [1.303, 0.08, 0.195, 0.316, 0.084, 0.058, 0.024],
    ];
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1], b = rows[j];
      for (let i = 0; i < 2; i++) quad(m, color, [s * a[1 + i], a[0], a[4 + i]], [s * a[2 + i], a[0], a[5 + i]], [s * b[2 + i], b[0], b[5 + i]], [s * b[1 + i], b[0], b[4 + i]], 0.9 + 0.02 * j, 0.92 + 0.02 * j);
    }
    // 肩の上の面（前から後ろへ渡る。先は、ぴんと張る）
    quad(m, color, [s * 0.08, 1.303, 0.084], [s * 0.316, 1.303, 0.024], [s * 0.318, 1.306, -0.052], [s * 0.078, 1.312, -0.074], 1.04, 1.0);
    if (!m.detail) continue;
    m.line(edge, [[s * 0.316, 1.304, 0.026], [s * 0.319, 1.306, -0.052]], 0.0045, 4);
    m.line(edge, rows.map((r) => [s * r[1], r[0], r[4] + 0.002]), 0.0052, 4);
    m.line(edge, rows.slice(1).map((r) => [s * r[3], r[0], r[6]]), 0.0035, 4);
    // 前のひだ 2 本
    for (const u of [0.38, 0.72]) m.line(edge, rows.slice(0, 5).map((r) => [s * (r[1] + (r[3] - r[1]) * u), r[0], (u < 0.5 ? r[4] + (r[5] - r[4]) * u * 2 : r[5] + (r[6] - r[5]) * (u * 2 - 1)) + 0.0025]), 0.0022, 3);
    mon(m, s * 0.118, 1.155, 0.153, 0.0165, 1);
  }
  const back = [[1.306, 0.317, -0.054, -0.09], [1.21, 0.268, -0.106, -0.142], [1.075, 0.192, -0.134, -0.16], [0.93, 0.128, -0.146, -0.162]],
    cols = m.detail ? 6 : 2,
    at = ([y, w, ze, zc], i) => {
      const u = (i / cols) * 2 - 1;
      return [u * w, y, zc + (ze - zc) * u * u];
    };
  for (let j = 1; j < back.length; j++) for (let i = 0; i < cols; i++) quad(m, color, at(back[j], i + 1), at(back[j], i), at(back[j - 1], i), at(back[j - 1], i + 1), 0.93, 1);
  m.line(color, [[-0.079, 1.306, -0.07], [0, 1.32, -0.086], [0.079, 1.306, -0.07]], 0.0125, m.detail ? 6 : 4);
  if (m.detail) {
    mon(m, 0, 1.19, -0.1535, 0.019, -1);
    m.line(edge, [[0, 1.305, -0.093], [0, 1.21, -0.1445], [0, 1.075, -0.1625], [0, 0.93, -0.1645]], 0.0022, 3);
  }
}
/** 羽織の、胸と背。裾は、布の網（haoriOf）が受け持つ。 */
const HAORI = [[0.875, 0.204, 0.172], [0.96, 0.2, 0.163], [1.07, 0.203, 0.153], [1.17, 0.215, 0.145], [1.225, 0.217, 0.132], [1.272, 0.182, 0.104], [1.31, 0.093, 0.092]],
  AKI = 0.062; // 前の明き（まん中から、襟の端まで）
function haoriTop(m, color, crest) {
  const n = m.detail ? 20 : 10, base = m.positions.length / 3, trim = new THREE.Color(color).multiplyScalar(1.18).getHex();
  HAORI.forEach(([y, w, d], j) => {
    const a0 = Math.asin(clamp((AKI + 0.02 * smooth((y - 1.1) / 0.2)) / w));
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((TAU - 2 * a0) * i) / n, cz = Math.cos(a);
      m.vertex([Math.sin(a) * w, y, cz * d - (cz < 0 && y > 1.2 ? 0.006 : 0)], color, 0.9 + 0.02 * j + 0.05 * cz);
      if (j && i) {
        const k = base + j * (n + 1) + i;
        m.indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    }
  });
  for (const s of [-1, 1]) m.line(trim, [...HAORI.map(([y, w, d]) => { const a = Math.asin(clamp((AKI + 0.02 * smooth((y - 1.1) / 0.2)) / w)); return [s * Math.sin(a) * w, y, Math.cos(a) * d + 0.004]; }), [s * 0.07, 1.318, -0.045], [0, 1.326, -0.082]], 0.0145, m.detail ? 6 : 4);
  if (!m.detail) return;
  // 羽織の紐
  m.line(0xd9d2c2, [[AKI, 1.085, 0.153], [0.02, 1.066, 0.163], [0, 1.062, 0.166], [-0.02, 1.066, 0.163], [-AKI, 1.085, 0.153]], 0.0048, 5);
  m.oval(0xe6e0d0, 0, 1.062, 0.168, 0.012, 0.012, 0.01);
  for (const s of [-1, 1]) m.line(0xd9d2c2, [[0.004 * s, 1.058, 0.17], [0.012 * s, 1.0, 0.171], [0.013 * s, 0.965, 0.171]], 0.0055, 4);
  if (crest) {
    mon(m, 0.112, 1.165, 0.129, 0.0165, 1);
    mon(m, -0.112, 1.165, 0.129, 0.0165, 1);
    mon(m, 0, 1.2, -0.1475, 0.019, -1);
  }
}
/** 差した刀 1 本。long は大刀か。 */
const SASU = { katana: { o: [0.168, 0.895, 0.055], d: [0.13, -0.36, -0.92] }, wakizashi: { o: [0.142, 0.915, 0.085], d: [0.2, -0.3, -0.93] }, bokuto: { o: [0.15, 0.9, 0.05], d: [0.13, -0.42, -0.9] } };
function katana(m, name) {
  const { o, d } = SASU[name], u = unit(d), long = name === 'katana', n = m.detail ? 8 : 5,
    at = (s, sag = 0) => [o[0] + u[0] * s, o[1] + u[1] * s + sag, o[2] + u[2] * s];
  if (name === 'bokuto') {
    m.rod(0x5a3c28, at(-0.24), at(0.4, 0.012), 0.014, 0.011, n);
    m.rod(KIN, at(-0.235), at(-0.225), 0.0155, 0.0155, n);
    return;
  }
  const S = long ? 0.6 : 0.36, T = long ? 0.27 : 0.17, r = long ? 0.0185 : 0.0165;
  m.line(URUSHI, [at(-0.09), at(S * 0.35, 0.004), at(S * 0.72, 0.014), at(S, 0.034)], r, n);
  m.rod(KIN, at(S - 0.004, 0.034), at(S + 0.014, 0.036), r * 0.9, r * 0.7, n);
  m.rod(0x3a3330, at(-0.098), at(-0.091), r * 2.1, r * 2.1, m.detail ? 12 : 6);
  m.rod(0x25262c, at(-0.1), at(-0.1 - T, 0.004), r * 0.9, r * 0.84, n);
  if (m.detail) for (let i = 0; i < (long ? 9 : 6); i++) m.rod(0xb9ad8c, at(-0.115 - i * 0.026), at(-0.121 - i * 0.026), r * 0.95, r * 0.95, 6);
  m.rod(KIN, at(-0.1 - T, 0.004), at(-0.112 - T, 0.004), r * 0.92, r * 0.8, n);
  if (m.detail && long) m.line(0x3a4a5e, [at(0.03), add(at(0.09), [0.028, -0.03, 0.02]), add(at(0.16), [0.016, -0.05, 0.03]), at(0.2, -0.01)], 0.005, 4); // 下緒
}
/** 帯に差した扇（右の前）。 */
function ogiSasu(m) {
  m.rod(0x2b211c, [-0.052, 1.0, 0.152], [-0.078, 0.8, 0.16], 0.0105, 0.0085, m.detail ? 6 : 4);
  m.rod(0xd8cfba, [-0.0525, 0.995, 0.153], [-0.06, 0.93, 0.156], 0.0112, 0.011, m.detail ? 6 : 4);
}
/** 頭にかぶる物（頭の振れの無い、町の人の頭の座標）。 */
const KABURI = {
  jingasa: (m) => {
    m.loft(URUSHI, [[1.557, 0.205, 0.212, 0, 0.004, 0.6], [1.565, 0.203, 0.21, 0, 0.004], [1.6, 0.15, 0.155, 0, 0.002, 1.15], [1.632, 0.075, 0.078, 0, 0, 1.25], [1.644, 0.012, 0.012, 0, 0, 1.3]], { count: m.detail ? 24 : 12 });
    if (m.detail) mon(m, 0, 1.602, 0.1545, 0.022, 1, KIN);
    for (const s of [-1, 1]) m.line(0xd8d0bc, [[s * 0.1, 1.56, 0], [s * 0.074, 1.42, 0.03], [0, 1.366, 0.066]], 0.0042, 4);
  },
  kasa: (m) => {
    m.loft(0xc2a76a, [[1.535, 0.262, 0.262, 0, 0, 0.6], [1.545, 0.26, 0.26], [1.625, 0.12, 0.12], [1.655, 0.045, 0.045], [1.662, 0.01, 0.01]], { count: m.detail ? 24 : 12 });
    for (const s of [-1, 1]) m.line(0x5a4a3a, [[s * 0.112, 1.545, 0], [s * 0.074, 1.42, 0.03], [0, 1.366, 0.066]], 0.0042, 4);
  },
  /** 烏帽子（社人）。黒い、上のつぶれた丈の高い物。 */
  eboshi: (m) => {
    m.loft(0x1c1a1c, [[1.535, 0.088, 0.1, 0, -0.012], [1.6, 0.084, 0.098, 0, -0.012], [1.7, 0.058, 0.09, 0, -0.02], [1.775, 0.028, 0.075, 0, -0.035], [1.785, 0.01, 0.05, 0, -0.04]], { count: m.detail ? 18 : 9 });
    for (const s of [-1, 1]) m.line(0xe6e0d0, [[s * 0.09, 1.545, 0], [s * 0.074, 1.42, 0.03], [0, 1.366, 0.066]], 0.0036, 4);
  },
  hokkamuri: (m) => {
    // 手拭いの頬かむり: 頭を包み、頬を通って、顎の下で結ぶ
    const c = 0xc9cfd2;
    m.loft(c, [[1.5, 0.098, 0.112, 0, -0.016], [1.545, 0.099, 0.114, 0, -0.012], [1.585, 0.086, 0.1, 0, -0.01], [1.612, 0.055, 0.066, 0, -0.012], [1.622, 0.012, 0.014, 0, -0.012]], { count: m.detail ? 18 : 9 });
    for (const s of [-1, 1]) m.strip(c, [[[s * 0.1, 1.51, 0.04], [s * 0.102, 1.51, -0.055]], [[s * 0.096, 1.45, 0.045], [s * 0.098, 1.45, -0.04]], [[s * 0.07, 1.39, 0.06], [s * 0.074, 1.385, 0.0]], [[s * 0.02, 1.358, 0.075], [s * 0.022, 1.35, 0.03]]]);
    m.oval(c, 0, 1.352, 0.07, 0.02, 0.016, 0.014);
    if (m.detail) m.loft(0x3e5470, [[1.55, 0.1005, 0.1155, 0, -0.012], [1.556, 0.1, 0.115, 0, -0.012]], { count: 18 });
  },
};

// ---- 材料 ----
/** 庭からの照り返し（昼の座敷は、灯りの計算だけでは暗く沈む）。 */
const lit = (teri) => {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTeri = { value: teri };
    s.fragmentShader = `uniform float uTeri;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uTeri;');
  };
  mat.customProgramCacheKey = () => 'goten-hito';
  return mat;
};
export const MATERIAL = { soto: lit(0.05), uchi: lit(0.2) };

// ---- 使い回す数の並び ----
const NODES = 9,
  cyT = new Float64Array(NODES + 1), czT = new Float64Array(NODES + 1), snT = new Float64Array(NODES + 1), csT = new Float64Array(NODES + 1);
/** 背骨（people_yukari_hone.js の chestOf と同じ式）を、節ごとの表にする。 */
function spineOf(curl) {
  let y = 0, z = 0;
  const steps = NODES - 1;
  for (let i = 0; i <= steps; i++) {
    const a = curl * (i / steps) ** 2;
    cyT[i] = y;
    czT[i] = z;
    snT[i] = Math.sin(a);
    csT[i] = Math.cos(a);
    const m = curl * ((i + 0.5) / steps) ** 2;
    y += (Math.cos(m) * SPINE) / steps;
    z += (Math.sin(m) * SPINE) / steps;
  }
}
/** 高さ y（まっすぐ立ったとき）の、背骨の上の点と曲がり。返り値は out に [上, 前, sin, cos]。 */
const Q4 = new Float64Array(4);
function along(y) {
  const steps = NODES - 1, s = ((y - HIP) / SPINE) * steps;
  if (s <= 0) return (Q4[0] = y - HIP), (Q4[1] = 0), (Q4[2] = 0), (Q4[3] = 1), Q4;
  if (s >= steps) {
    const d = y - NECK, i = steps;
    return (Q4[0] = cyT[i] + csT[i] * d), (Q4[1] = czT[i] + snT[i] * d), (Q4[2] = snT[i]), (Q4[3] = csT[i]), Q4;
  }
  const i = Math.floor(s), k = s - i;
  Q4[0] = cyT[i] + (cyT[i + 1] - cyT[i]) * k;
  Q4[1] = czT[i] + (czT[i + 1] - czT[i]) * k;
  Q4[2] = snT[i] + (snT[i + 1] - snT[i]) * k;
  Q4[3] = csT[i] + (csT[i + 1] - csT[i]) * k;
  return Q4;
}

/**
 * 人 1 人。look は people_yukari_yakusha.js の makeYakusha と同じ値に、次を足した物:
 *   kataginu 肩衣の色・haori 羽織の色・happi 看板（背に大きな印）の印の色・momo ももの色（股引。無ければ素肌）・suneiro すねの色（脚絆・股引）
 *   ame 雨のときに笠をかぶる人か（姿の値の kasa が 0〜1 で、背から頭へ移る）
 *   dai 大刀を差すか・sho 脇差を差すか・bokuto 木刀・ogi 扇・kaburi 頭にかぶる物（KABURI の名: jingasa・kasa・eboshi・hokkamuri）・sodeguchi 袖口を手首から引っ込める長さ（m）・uchi 座敷の中の人か
 */
export function makeHito({ seed = 4, gray = 0, wide = 1, tall = 1, hair = 'mage', cloth = 0x2c2f38, mon: crest = false, lower = null, stripe = null, obi = 0x26282c, tabi: tabiColor = null, h = 1, sleeve = 0.4, fat = 1, role = 'wakato', young = false, atama = 1, kami = [], hakimono: soleKind = 'zori', hem: long = null, detail = true, extra = null,
  kataginu: kataColor = null, haori: haoriColor = null, happi = null, momo = null, suneiro = null, dai = false, sho = false, bokuto = false, ogi = false, kaburi = null, sodeguchi = 0, uchi = false, ame = false } = {}) {
  const spec = { ...lookOf(role), hair, hakama: [lower ?? cloth], h: 1, rig: true, young, staff: false, pole: false, toolbox: false, pack: 0, pack2: 0, cane: false, basket: false, apron: 0, tasuki: false, towel: false, hachimaki: false, kasa: false, swords: false, baby: false, ...extra },
    build = BUILDS[seed], skin = SKINS[seed], KUBI = Math.max(0, atama - 1) * 0.1, D = detail ? 1 : 0,
    who = [role, hair, seed, young ? 1 : 0, JSON.stringify(extra ?? 0)].join('/');
  let baseGeo = null;
  const base = () => (baseGeo ??= figureGeometry(spec, seed, detail, { key: 'goten', cloth, fabric: 0, tint: null, gain: 1, obi }));

  // ---- 部品を集める ----
  const slots = [];
  let nv = 0, ni = 0;
  /** f = 形・how = 動かし方・cap = 差し替えるときの、いちばん大きい形。 */
  const slot = (f, how, more = {}, caps = [f]) => {
    const s = { f, how, at: nv, it: ni, cap: Math.max(...caps.map((q) => q.n)), icap: Math.max(...caps.map((q) => q.I.length)), ...more };
    nv += s.cap;
    ni += s.icap;
    slots.push(s);
    return s;
  };
  // 胴
  const torsoF = keep(['do', who, cloth, obi, fat, lower, crest ? 1 : 0, happi, D].join(), () => {
    const T = partOf(base(), 'body', build);
    for (let i = 0; i < T.P.length; i += 3) {
      const k = smooth((T.P[i + 1] - 1.36) / 0.05);
      if (k > 0) (T.P[i] *= 1 - 0.22 * k), (T.P[i + 2] = T.P[i + 2] * (1 - 0.34 * k) - 0.012 * k);
      if (fat !== 1 && T.P[i + 1] < 1.2) (T.P[i] *= fat), (T.P[i + 2] *= fat);
    }
    const m = new FigureMesh(detail);
    if (lower) {
      // 袴の前紐（十文字の結び）と、後ろの腰板
      const z = 0.141 * fat;
      m.loft(lower, [[0.872, 0.176 * fat, 0.137 * fat], [0.914, 0.174 * fat, 0.136 * fat]], { count: 20 });
      m.loft(lower, [[0.888, 0.1815 * fat, 0.1425 * fat], [0.911, 0.181 * fat, 0.142 * fat]], { count: 24 });
      m.rod(0xd9d2c2, [0, 0.904, z], [0, 0.904, z + 0.016], 0.019, 0.015, 6);
      m.rod(0xd9d2c2, [-0.046, 0.905, z + 0.002], [0.046, 0.903, z + 0.002], 0.0105, 0.0105, 5);
      m.strip(lower, [[[0.106, 0.886, -0.139 * fat], [-0.106, 0.886, -0.139 * fat]], [[0.085, 0.95, -0.136 * fat], [-0.085, 0.95, -0.136 * fat]], [[0.062, 0.985, -0.134 * fat], [-0.062, 0.985, -0.134 * fat]]]);
    }
    if (crest) {
      mon(m, -0.104, 1.163, 0.1225, 0.0165, 1);
      mon(m, 0.104, 1.163, 0.1225, 0.0165, 1);
      mon(m, 0, 1.204, -0.1225, 0.0165, -1);
    }
    if (happi != null) {
      // 看板: 背の大きな印と、襟の筋
      mon(m, 0, 1.13, -0.139, 0.058, -1, happi, 0.13);
      for (const s of [-1, 1]) m.line(happi, [[s * 0.006, 0.93, 0.127], [s * 0.028, 1.09, 0.143], [s * 0.066, 1.225, 0.112], [s * 0.077, 1.29, 0.05]], 0.0055, 4);
    }
    if (m.positions.length) {
      const g = flatOf(m.geometry()), at = T.P.length / 3;
      T.P.push(...g.P);
      T.C.push(...g.C);
      T.I.push(...Array.from(g.I, (i) => i + at));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(T.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(T.C, 3));
    g.setIndex(T.I);
    g.computeVertexNormals();
    return flatOf(g);
  });
  const torso = slot(torsoF, 'mune', { neck: true });
  // 頭
  const headF = keep(['atama', who, gray, wide, tall, atama, D].join(), () => {
    const g = headOf(base(), build, detail, { gray, wide, tall, young, atama });
    return { ...flatOf(g), kaburu: g.userData.kaburu, moves: g.userData.moves ?? null };
  });
  const head = slot(headF.moves ? { ...headF, P: Float32Array.from(headF.P) } : headF, 'rigid'),
    size = headF.kaburu.size;
  const worn = kami.map((name) => slot(keep(['kami', name, who, atama, wide, tall, D].join(), () => flatOf(kaburu(KAMI[name]({ mesh: { geometry: base() } }, detail), headF.kaburu))), 'rigid'));
  const noseru = kaburi ?? (ame ? 'kasa' : null), kasaS = noseru ? slot(keep(['kaburi', noseru, wide, tall, atama, D].join(), () => {
    const m = new FigureMesh(detail);
    KABURI[noseru](m);
    return flatOf(kaburu(m.geometry(), { ...headF.kaburu, c: 1, s: 0 }));
  }), 'rigid') : null;
  // 着る物と差す物
  if (kataColor != null) slot(keep(['kataginu', kataColor, fat, D].join(), () => mold(detail, (m) => kataginu(m, kataColor, fat))), 'mune');
  if (haoriColor != null) slot(keep(['haori', haoriColor, crest ? 1 : 0, D].join(), () => mold(detail, (m) => haoriTop(m, haoriColor, crest))), 'mune');
  const sasu = {};
  for (const [name, on] of Object.entries({ katana: dai, wakizashi: sho, bokuto })) if (on) sasu[name] = slot(keep(['sasu', name, D].join(), () => mold(detail, (m) => katana(m, name))), 'rigid');
  if (ogi) sasu.ogi = slot(keep(['ogi', D].join(), () => mold(detail, ogiSasu)), 'rigid');
  // 手・前腕・足・すね・もも
  const hands = {}, fores = {}, feet = {}, shins = {}, thighs = {},
    footColor = tabiColor ?? skin,
    bare = long != null || suneiro != null;
  for (const key of KEYS) {
    const s = SIDE[key];
    const forms = Object.fromEntries(HOLDS.map((kind) => [kind, keep(['te', kind, s, skin, D].join(), () => mold(detail, (m) => te(m, s, skin, kind)))])),
      soles = [false, true].map((on) => keep(['ashi', s, footColor, on ? soleKind : '', D].join(), () => mold(detail, (m) => {
        tabi(m, s, footColor);
        if (on) hakimono(m, s, soleKind);
      })));
    hands[key] = slot(forms.kobushi, 'rigid', { forms, shape: 'kobushi' }, Object.values(forms));
    fores[key] = slot(keep(['ude', skin, D].join(), () => mold(detail, (m) => m.rod(skin, [0, 0, -FORE * 0.9], [0, 0, 0.004], 0.037, 0.0265, detail ? 8 : 5))), 'rigid');
    feet[key] = slot(soles[0], 'rigid', { soles, on: false }, soles);
    if (!bare) continue;
    const c = suneiro ?? skin, c2 = momo ?? (suneiro != null && momo === undefined ? suneiro : skin);
    shins[key] = slot(keep(['sune', c, D].join(), () => mold(detail, (m) => {
      m.loft(c, [[0, 0.0345, 0.037], [0.1, 0.039, 0.042], [0.24, 0.051, 0.057, 0, -0.012], [SHANK - 0.05, 0.05, 0.053], [SHANK + 0.012, 0.047, 0.05]], { count: detail ? 10 : 6 });
      if (suneiro != null && detail) for (const y of [0.05, 0.28]) m.loft(0xb8ad94, [[y, 0.046 + 0.03 * y, 0.05 + 0.03 * y, 0, -0.03 * y], [y + 0.012, 0.0465 + 0.03 * y, 0.0505 + 0.03 * y, 0, -0.03 * y]], { count: 10 });
    })), 'rigid');
    thighs[key] = slot(keep(['momo', c2, D].join(), () => mold(detail, (m) => m.loft(c2, [[-0.02, 0.04, 0.043], [0.03, 0.053, 0.056], [0.16, 0.068, 0.072], [THIGH, 0.082, 0.088]], { count: detail ? 10 : 6 }))), 'rigid');
  }

  // ---- 布 ----
  const HR = detail ? 15 : 8, SR = detail ? 12 : 7, SC = detail ? 16 : 10, WR = detail ? 8 : 5, WC = detail ? 21 : 11,
    base3 = rgb(lower ?? cloth), line3 = rgb(stripe ?? lower ?? cloth), sleeve3 = rgb(haoriColor ?? cloth), pleats = lower ? 1 : 0,
    RIM = lower && detail ? rim(5, 4) : lower ? rim(5, 2) : Array.from({ length: detail ? 28 : 14 }, (_, i) => [(i / (detail ? 28 : 14)) * TAU, 0.5, 0.97]),
    HC = RIM.length, clothAt = nv, cC = [], cI = [];
  let cn = 0;
  const sheet = (rows, cols, color, open = false) => {
    const at = cn;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        cC.push(...color(j, i));
        if (!j || (open && i === cols - 1)) continue;
        const k = at + j * cols + i, r = at + j * cols + ((i + 1) % cols);
        cI.push(k - cols, k, r, k - cols, r, r - cols);
      }
    cn += rows * cols;
    return clothAt + at;
  };
  const skirtAt = sheet(HR, HC, (j, i) => (stripe != null && lower && i % 2 ? line3 : base3).map((q) => q * RIM[i][2])),
    bagAt = Object.fromEntries(KEYS.map((key) => [key, sheet(SR, SC, (j, i) => sleeve3.map((q) => q * (0.9 + 0.12 * Math.cos((i / SC) * TAU))))])),
    haoriAt = haoriColor != null ? sheet(WR, WC, (j, i) => sleeve3.map((q) => q * (0.94 + 0.08 * Math.cos(((i / (WC - 1)) * 2 - 1) * Math.PI))), true) : null;
  const total = nv + cn, pos = new Float32Array(3 * total), nor = new Float32Array(3 * total), col = new Float32Array(3 * total), index = new (total > 65535 ? Uint32Array : Uint16Array)(ni + cI.length);
  /** 差し替えられる部品の、色と面の並び。 */
  const dress = (s) => {
    col.set(s.f.C, 3 * s.at);
    for (let i = 0; i < s.icap; i++) index[s.it + i] = s.at + (i < s.f.I.length ? s.f.I[i] : 0);
  };
  slots.forEach(dress);
  col.set(cC, 3 * clothAt);
  cI.forEach((v, i) => (index[ni + i] = clothAt + v));
  baseGeo?.dispose();
  baseGeo = null;

  // 胸に付く頂点の、首と帯の混ぜ具合
  for (const s of slots) {
    if (s.how !== 'mune') continue;
    const { P, n } = s.f, w = new Float32Array(2 * n);
    if (s.neck)
      for (let i = 0; i < n; i++) {
        const y = P[3 * i + 1];
        w[2 * i] = 0.75 * smooth((0.98 - y) / 0.16);
        w[2 * i + 1] = y > 1.325 && Math.abs(P[3 * i]) < 0.066 ? smooth((y - 1.325) / 0.055) : 0;
      }
    s.w = w;
  }

  const geo = new THREE.BufferGeometry(),
    attr = (a) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage),
    aPos = attr(pos), aNor = attr(nor), aCol = new THREE.BufferAttribute(col, 3), aIdx = new THREE.BufferAttribute(index, 1);
  geo.setAttribute('position', aPos);
  geo.setAttribute('normal', aNor);
  geo.setAttribute('color', aCol);
  geo.setIndex(aIdx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.7);
  const mesh = new THREE.Mesh(geo, uchi ? MATERIAL.uchi : MATERIAL.soto),
    group = new THREE.Group();
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.scale.setScalar(h);
  group.add(mesh);

  const lay = (s, r, px, py, pz) => {
    const { P, N, n } = s.f, r0 = r[0], r1 = r[1], r2 = r[2], r3 = r[3], r4 = r[4], r5 = r[5], r6 = r[6], r7 = r[7], r8 = r[8];
    for (let i = 0, k = 3 * s.at; i < 3 * n; i += 3, k += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], u = N[i], v = N[i + 1], w = N[i + 2];
      pos[k] = r0 * x + r1 * y + r2 * z + px;
      pos[k + 1] = r3 * x + r4 * y + r5 * z + py;
      pos[k + 2] = r6 * x + r7 * y + r8 * z + pz;
      nor[k] = r0 * u + r1 * v + r2 * w;
      nor[k + 1] = r3 * u + r4 * v + r5 * w;
      nor[k + 2] = r6 * u + r7 * v + r8 * w;
    }
  };
  /** 出さない部品は、1 点につぶす。 */
  const hide = (s) => {
    for (let k = 3 * s.at; k < 3 * (s.at + s.f.n); k += 3) (pos[k] = 0), (pos[k + 1] = 0.3), (pos[k + 2] = 0);
  };
  const cols9 = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  const joints = { R: {}, L: {} }, gap = { R: 0, L: 0, foot: { R: 0, L: 0 } };
  let shown = '', stale = true;

  function set(q = {}) {
    const hip = q.hip ?? [0, HIP, 0], { yaw = 0, pelvis = 0, lean = 0, roll = 0, twist = 0, curl = 0, mouth = 0, brow = 0, lids = 0, flow = null, nugu = null } = q,
      B = turnOf(yaw + twist, lean, roll), P = turnOf(yaw, pelvis, 0), look = q.face ?? [0, 0, 0], Hd = turnOf(look[0], look[1], look[2] ?? 0);
    spineOf(curl);
    const chest = (x, y, z) => {
        const c = along(y), v = c[0] - z * c[2], w = c[1] + z * c[3];
        return [hip[0] + B[0] * x + B[1] * v + B[2] * w, hip[1] + B[3] * x + B[4] * v + B[5] * w, hip[2] + B[6] * x + B[7] * v + B[8] * w];
      },
      dirAt = (d, y = 1.1) => {
        const c = along(y);
        return rot(B, [d[0], d[1] * c[3] - d[2] * c[2], d[1] * c[2] + d[2] * c[3]]);
      },
      neck = chest(0, NECK - SUNK - KUBI, 0);
    // ---- 胸と背に付く物 ----
    for (const s of slots) {
      if (s.how !== 'mune') continue;
      const { P: R, N, n } = s.f, W = s.w;
      for (let i = 0; i < n; i++) {
        const a = 3 * i, k = 3 * (s.at + i), x = R[a], y = R[a + 1], z = R[a + 2], c = along(y), sn = c[2], cs = c[3],
          v = c[0] - z * sn, w = c[1] + z * cs;
        let ox = hip[0] + B[0] * x + B[1] * v + B[2] * w, oy = hip[1] + B[3] * x + B[4] * v + B[5] * w, oz = hip[2] + B[6] * x + B[7] * v + B[8] * w;
        const lo = W[2 * i], nk = W[2 * i + 1];
        if (lo > 0) {
          const e = y - HIP;
          ox += (hip[0] + P[0] * x + P[1] * e + P[2] * z - ox) * lo;
          oy += (hip[1] + P[3] * x + P[4] * e + P[5] * z - oy) * lo;
          oz += (hip[2] + P[6] * x + P[7] * e + P[8] * z - oz) * lo;
        } else if (nk > 0) {
          const e = y - NECK + SUNK + KUBI;
          ox += (neck[0] + Hd[0] * x + Hd[1] * e + Hd[2] * z - ox) * nk;
          oy += (neck[1] + Hd[3] * x + Hd[4] * e + Hd[5] * z - oy) * nk;
          oz += (neck[2] + Hd[6] * x + Hd[7] * e + Hd[8] * z - oz) * nk;
        }
        pos[k] = ox;
        pos[k + 1] = oy;
        pos[k + 2] = oz;
        const nx = N[a], ny = N[a + 1] * cs - N[a + 2] * sn, nz = N[a + 1] * sn + N[a + 2] * cs;
        nor[k] = B[0] * nx + B[1] * ny + B[2] * nz;
        nor[k + 1] = B[3] * nx + B[4] * ny + B[5] * nz;
        nor[k + 2] = B[6] * nx + B[7] * ny + B[8] * nz;
      }
    }
    // ---- 頭 ----
    if (headF.moves) {
      const mien = `${mouth.toFixed(3)}/${brow.toFixed(3)}/${lids.toFixed(3)}`;
      if (mien !== shown) {
        shown = mien;
        const T = head.f.P;
        for (const [i, b, [j, k, l]] of headF.moves) for (let c = 0; c < 3; c++) T[i + c] = b[c] + mouth * j[c] + brow * k[c] + lids * l[c];
      }
    }
    lay(head, Hd, neck[0], neck[1], neck[2]);
    for (const s of worn) lay(s, Hd, neck[0], neck[1], neck[2]);
    if (kasaS) {
      const k = kaburi ? 1 : (q.kasa ?? 0), up = 0.16 * (1 - k), back = -0.24 * (1 - k);
      nugu?.kasa || k < 0.03 ? hide(kasaS) : lay(kasaS, Hd, neck[0] + Hd[1] * up + Hd[2] * back, neck[1] + Hd[4] * up + Hd[5] * back, neck[2] + Hd[7] * up + Hd[8] * back);
    }
    // ---- 差した物 ----
    for (const name in sasu) {
      if (nugu?.[name]) {
        hide(sasu[name]);
        continue;
      }
      const o = SASU[name]?.o ?? [-0.055, 0.95, 0.15], R = turnOf(yaw + 0.7 * twist, (name === 'ogi' ? 0.8 : 0.42) * lean + 0.25 * pelvis - (name === 'ogi' ? 0 : (q.sori ?? 0)), 0.7 * roll), at = chest(o[0], o[1], o[2]), e = rot(R, o);
      lay(sasu[name], R, at[0] - e[0], at[1] - e[1], at[2] - e[2]);
    }
    // ---- 足 ----
    const legs = {}, show = q.hem ?? long ?? (lower ? 0.955 : 0.93);
    for (const key of KEYS) {
      const s = SIDE[key], f = q.foot?.[key] ?? { a: [s * 0.07, ANKLE, 0] }, root = add(hip, rot(P, [s * HIPS, -0.02, 0])), fy = f.yaw ?? s * 0.06,
        k = bendAt(root, f.a, THIGH, SHANK, f.knee ?? [Math.sin(fy) + s * 0.22, 0.05, Math.cos(fy)]), on = !!q.haki?.[key], foot = feet[key];
      gap.foot[key] = k.gap;
      if (foot.on !== on) {
        foot.on = on;
        foot.f = foot.soles[on ? 1 : 0];
        dress(foot);
        stale = true;
      }
      legs[key] = { root, knee: k.mid, ankle: k.end };
      lay(foot, turnOf(fy, -(f.pitch ?? 0), 0), k.end[0], k.end[1], k.end[2]);
      if (!shins[key]) continue;
      if (show > 0.85) {
        hide(shins[key]);
        hide(thighs[key]);
        continue;
      }
      const side = [Math.cos(fy), 0, -Math.sin(fy)], y = unit(sub(k.mid, k.end)), x = unit(flat(side, y));
      lay(shins[key], cols9(x, y, cross(x, y)), k.end[0], k.end[1], k.end[2]);
      const y2 = unit(sub(root, k.mid)), x2 = unit(flat(side, y2));
      lay(thighs[key], cols9(x2, y2, cross(x2, y2)), k.mid[0], k.mid[1], k.mid[2]);
    }
    const path = legPath(hip, P, legs);
    skirt(hip, P, chest, path, show);
    if (haoriAt != null) haoriOf(hip, P, B, path);
    // ---- 腕・手・袖 ----
    for (const key of KEYS) {
      const s = SIDE[key], g = q[key] ?? { p: [s * 0.225, 0.735, 0.06], f: [0, -1, 0.18], n: [-s, 0, 0] }, J = joints[key], hand = hands[key];
      let S = chest(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
      const H = g.free ? g.p : chest(g.p[0], g.p[1], g.p[2]), fDir = unit(g.free ? g.f : dirAt(g.f)), nDir = g.free ? g.n : dirAt(g.n), W = add(H, fDir, -WRIST),
        reach = sub(W, S), far = Math.hypot(reach[0], reach[1], reach[2]) || 1e-6, high = clamp(reach[1] / 0.45), ext = clamp((far - 0.36) / 0.14);
      S = add(add(S, rot(B, [-s * 0.012 * high, 0.036 * high, 0])), reach, (0.03 * ext) / far);
      const up = smooth((W[1] - S[1] + 0.05) / 0.35),
        pole = g.pole ? (g.free ? g.pole : dirAt(g.pole)) : rot(B, [s * (0.75 + 0.2 * up), -0.62 + 0.5 * up, -0.3 + 0.25 * up]),
        k = bendAt(S, W, UPPER, FORE, pole), E = k.mid, Wr = k.end, dF = unit(sub(Wr, E)), at = add(Wr, fDir, WRIST), hold = g.hold ?? 'kobushi', mochi = g.sode ?? 0;
      gap[key] = k.gap;
      J.S = S;
      J.E = E;
      J.W = Wr;
      J.H = at;
      J.f = fDir;
      J.n = nDir;
      if (hand.shape !== hold) {
        hand.shape = hold;
        hand.f = hand.forms[hold] ?? hand.forms.kobushi;
        dress(hand);
        stale = true;
      }
      if (mochi < 0.8) {
        const z = fDir, x = unit(flat(nDir, z).map((v) => -v * s));
        lay(hand, cols9(x, cross(z, x), z), at[0], at[1], at[2]);
      } else hide(hand); // 袖の中
      const x = unit(flat([1, 0, 0.001], dF));
      lay(fores[key], cols9(x, cross(dF, x), dF), Wr[0], Wr[1], Wr[2]);
      sleeveOf(key, s, S, E, Wr, dF, B, flow?.[key], mochi, add(at, fDir, 0.035));
    }
    normals();
    aPos.needsUpdate = aNor.needsUpdate = true;
    if (stale) (aCol.needsUpdate = aIdx.needsUpdate = true), (stale = false);
  }

  /** 布の法線。 */
  function normals() {
    nor.fill(0, 3 * clothAt);
    for (let i = ni; i < index.length; i += 3) {
      const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2],
        ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2],
        x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      nor[a] += x; nor[a + 1] += y; nor[a + 2] += z;
      nor[b] += x; nor[b + 1] += y; nor[b + 2] += z;
      nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
    }
    for (let k = 3 * clothAt; k < nor.length; k += 3) {
      const l = 1 / (Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1);
      nor[k] *= l; nor[k + 1] *= l; nor[k + 2] *= l;
    }
  }

  /** 両脚にそった道。at(u) → { p, x, b }（u: 0 = 股・0.5 = 膝・1 = 足首）。 */
  function legPath(hip, P, legs) {
    const X = rot(P, [1, 0, 0]), ahead = unit([P[2], 0, P[8]]), own = {};
    for (const key of KEYS) {
      const { root, knee, ankle } = legs[key], dT = unit(sub(knee, root)), dS = unit(sub(ankle, knee)), chord = unit(sub(ankle, root)), flex = clamp((1 - dot(dT, dS)) / 1.2);
      own[key] = {
        root, dT, stand: smooth((-dT[1] - 0.45) / 0.35) * smooth((-dS[1] - 0.3) / 0.35), kneeF: dot(knee, ahead), ankleF: dot(ankle, ahead), rootF: dot(root, ahead), p: null, x: null, b: null, side: SIDE[key],
        go(v) {
          this.p = v < 0.5 ? mix(root, knee, v * 2) : mix(knee, ankle, v * 2 - 1);
          const w = smooth((v - 0.5) / (0.2 + 0.24 * flex) + 0.5), s = 0.9 * (1 - Math.abs(2 * w - 1)) * flex, k = 1 - w,
            t = unit([dT[0] * k + dS[0] * w + chord[0] * s, dT[1] * k + dS[1] * w + chord[1] * s, dT[2] * k + dS[2] * w + chord[2] * s]);
          this.x = unit(flat(X, t));
          this.b = cross(t, this.x);
        },
      };
    }
    return { R: own.R, L: own.L, ahead };
  }
  const OUT = new Float64Array(6);
  /** 脚 leg のまわりの、角（sx, cz）の布の点。OUT の at 番めから 3 つに書く。 */
  function wrapAt(leg, ahead, sx, cz, rx, r, k, u, rf, rb, at) {
    const o = leg.side * sx > 0 ? sx : 0.35 * sx, a = o * rx * k, b = cz * r * k, { p, x, b: n } = leg;
    let px = p[0] + x[0] * a + n[0] * b, py = p[1] + x[1] * a + n[1] * b, pz = p[2] + x[2] * a + n[2] * b;
    if (leg.stand > 0) {
      const f = px * ahead[0] + py * ahead[1] + pz * ahead[2];
      let want = f;
      if (cz > 0) {
        if (u > 0.42) {
          const top = leg.kneeF + rf * cz, low = Math.max(leg.ankleF + 0.118 * cz, top - 0.55 * Math.max(0, leg.kneeF - leg.ankleF));
          want = Math.max(f, top + (low - top) * smooth((u - 0.42) / 0.6));
        }
      } else if (cz < 0) {
        const top = leg.rootF + 0.15 * cz, low = Math.min(leg.ankleF, leg.rootF + 0.1) + (rb + 0.01) * cz;
        want = Math.min(f, top + (low - top) * u);
      }
      const d = (want - f) * leg.stand;
      px += ahead[0] * d;
      py += ahead[1] * d;
      pz += ahead[2] * d;
    }
    OUT[at] = px;
    OUT[at + 1] = py;
    OUT[at + 2] = pz;
  }
  /** 袴・着流し・短い裾。people_yukari_yakusha.js の hem と同じ張り方。 */
  function skirt(hip, P, chest, path, show) {
    const { R: rR, L: rL, ahead } = path;
    for (let j = 0; j < HR; j++) {
      if (j < 3) {
        const y = [0.925, 0.875, 0.805][j], f = j < 2 ? fat : 1, rx = [0.172, 0.182, 0.2][j] * f, rz = [0.134, 0.145, 0.16][j] * f, w = [0.55, 0.85, 1][j];
        for (let i = 0; i < HC; i++) {
          const a = RIM[i][0], sx = Math.sin(a), cz = Math.cos(a), k = 1 + (pleats ? 0.022 * RIM[i][1] * j : 0), x = sx * rx * k, z = cz * rz * k - (cz < 0 ? 0.009 * j : 0), e = y - HIP, hi = chest(x, y, z), n = 3 * (skirtAt + j * HC + i);
          pos[n] = hi[0] + (hip[0] + P[0] * x + P[1] * e + P[2] * z - hi[0]) * w;
          pos[n + 1] = hi[1] + (hip[1] + P[3] * x + P[4] * e + P[5] * z - hi[1]) * w;
          pos[n + 2] = hi[2] + (hip[2] + P[6] * x + P[7] * e + P[8] * z - hi[2]) * w;
        }
        continue;
      }
      const u = 0.12 + (show - 0.12) * ((j - 2) / (HR - 3)) ** 0.92, d = smooth(u);
      rR.go(u);
      rL.go(u);
      const w = lower ? 1 : 0.5, apart = lower ? 0.15 * clamp((Math.abs(rL.p[0] - rR.p[0]) - 0.24) / 0.2) * smooth((u - 0.1) / 0.3) : 0,
        rx = lower ? 0.112 + 0.098 * d : 0.1 + 0.012 * d, rf = lower ? 0.13 + 0.002 * d : 0.118 - 0.008 * d, rb = lower ? 0.145 + 0.03 * d : 0.128 + 0.004 * d, amp = pleats ? 0.05 + 0.1 * d : 0;
      for (let i = 0; i < HC; i++) {
        const [a, fold] = RIM[i], sx = Math.sin(a), cz = Math.cos(a), wL = smooth(sx * 1.35 + 0.5), k = 1 + amp * (fold - 0.5), n = 3 * (skirtAt + j * HC + i), r = cz > 0 ? rf : rb;
        wrapAt(rR, ahead, sx, cz, rx, r, k, u, rf, rb, 0);
        wrapAt(rL, ahead, sx, cz, rx, r, k, u, rf, rb, 3);
        let x = OUT[0] + (OUT[3] - OUT[0]) * wL, y = OUT[1] + (OUT[4] - OUT[1]) * wL, z = OUT[2] + (OUT[5] - OUT[2]) * wL;
        if (cz > 0 && apart > 0) {
          const v = 2 * wL * (1 - wL) * apart * cz;
          x -= (rR.b[0] + rL.b[0]) * v;
          y -= (rR.b[1] + rL.b[1]) * v;
          z -= (rR.b[2] + rL.b[2]) * v;
        }
        const lie = 0.012 + 0.004 * fold;
        if (y < lie) {
          x += Math.sign(sx) * Math.min(0.12, lie - y) * 0.35 * Math.abs(sx) * w;
          y = lie;
        }
        pos[n] = x;
        pos[n + 1] = y;
        pos[n + 2] = z;
      }
    }
  }
  /** 羽織の裾: 前と脇は、袴の上に沿って開き、背は、腰からまっすぐ下がる（座ると、うしろの床に落ちる）。 */
  function haoriOf(hip, P, B, path) {
    const { R: rR, L: rL, ahead } = path, stand = Math.min(rR.stand, rL.stand), [, w0, d0] = HAORI[0];
    for (let j = 0; j < WR; j++) {
      const v = j / (WR - 1), u = 0.1 + 0.36 * v, long1 = 0.44 * v;
      rR.go(u);
      rL.go(u);
      const rx = 0.142 + 0.055 * v, rf = 0.157 + 0.012 * v, rb = 0.195 + 0.022 * v;
      for (let i = 0; i < WC; i++) {
        const a0 = Math.asin(AKI / w0) + 0.16 * v, a = a0 + ((TAU - 2 * a0) * i) / (WC - 1), sx = Math.sin(a), cz = Math.cos(a), n = 3 * (haoriAt + j * WC + i),
          x0 = sx * w0, z0 = cz * d0, e = HAORI[0][0] - HIP, fold = 1 + 0.03 * v * Math.cos(a * 9),
          wx = hip[0] + B[0] * x0 + B[1] * e + B[2] * z0, wy = hip[1] + B[3] * x0 + B[4] * e + B[5] * z0, wz = hip[2] + B[6] * x0 + B[7] * e + B[8] * z0;
        if (!j) {
          pos[n] = wx;
          pos[n + 1] = wy;
          pos[n + 2] = wz;
          continue;
        }
        const wL = smooth(sx * 1.35 + 0.5);
        wrapAt(rR, ahead, sx, cz, rx, cz > 0 ? rf : rb, fold, u, rf, rb, 0);
        wrapAt(rL, ahead, sx, cz, rx, cz > 0 ? rf : rb, fold, u, rf, rb, 3);
        let x = OUT[0] + (OUT[3] - OUT[0]) * wL, y = OUT[1] + (OUT[4] - OUT[1]) * wL, z = OUT[2] + (OUT[5] - OUT[2]) * wL;
        // 背: 腰から下へ。床に着いたら、うしろへ流れる
        const hang = smooth((0.12 - cz) / 0.5) * (1 - stand);
        if (hang > 0) {
          const drop = wy - long1, over = Math.max(0, 0.016 - drop), bx = wx - ahead[0] * (0.05 * v + over) + sx * 0.05 * v, by = Math.max(0.016, drop), bz = wz - ahead[2] * (0.05 * v + over);
          x += (bx - x) * hang;
          y += (by - y) * hang;
          z += (bz - z) * hang;
        }
        // 腰の輪から、なだらかに離れる
        const s = smooth(v / (cz < 0 ? 0.2 : 0.35));
        x = wx + (x - wx) * s + (1 - s) * sx * 0.02 * v;
        y = Math.max(0.016, wy + (y - wy) * s);
        z = wz + (z - wz) * s;
        pos[n] = x;
        pos[n + 1] = y;
        pos[n + 2] = z;
      }
    }
  }
  /** 袖。people_yukari_yakusha.js の sleeveOf と同じ張り方。 */
  function sleeveOf(key, s, S, E, W, dF, B, lag, mochi, tip) {
    const at0 = bagAt[key], n = SR, up = smooth((dF[1] - 0.05) / 0.75), back = unit([-B[2], 0, -B[8]]), sideX = [B[0], B[3], B[6]], half = Math.round((n - 1) * 0.46),
      cuff = mix(add(W, dF, -(0.02 + sodeguchi + 0.115 * up)), tip, mochi), root = add(S, rot(B, [-s * 0.06, -0.004, 0])), C = [], c2 = [],
      qs = detail ? [1, 0.72, 0.44, 0.18] : [1, 0.6, 0.3], nq = qs.length, mid = SC - 2 * nq;
    for (let j = 0; j < n; j++) C.push(j === 0 ? root : j <= half ? mix(S, E, (j - 1) / (half - 1)) : mix(E, cuff, (j - half) / (n - 1 - half)));
    for (let j = 0; j < n; j++) c2.push(j > 1 && j < n - 1 ? mix(C[j], mix(C[j - 1], C[j + 1], 0.5), 0.5) : C[j]);
    for (let j = 0; j < n; j++) {
      const v = j / (n - 1), c = c2[j], a = unit(sub(c2[Math.min(n - 1, j + 1)], c2[Math.max(0, j - 1)])), m = Math.sqrt(Math.max(0, 1 - a[1] * a[1])),
        x = unit(flat(add([a[2], 0, -a[0]], sideX, 0.75 * (1 - m)), a)), rest = j <= half ? Math.hypot(c[0] - c2[half][0], c[1] - c2[half][1], c[2] - c2[half][2]) : 0,
        hang = unit([back[0] * (0.16 + 0.1 * (1 - m)), -1, back[2] * (0.16 + 0.1 * (1 - m))]);
      let y = unit(cross(x, a));
      if (-y[1] + 0.6 * (y[0] * back[0] + y[2] * back[2]) <= 0) y = [-y[0], -y[1], -y[2]];
      const r = j === 0 ? 0.034 : j === 1 ? 0.057 : j <= half ? 0.067 : 0.067 - 0.012 * ((j - half) / (n - 1 - half)),
        deep = sleeve * smooth((v - 0.1) / 0.13) * (0.9 + 0.1 * v), sew = smooth((v - 0.86) / 0.14), fall = deep + 0.5 * Math.max(0, c[1] - c2[n - 1][1]) * smooth((v - 0.1) / 0.13),
        sign = dot(cross(x, y), a) < 0 ? 1 : -1, far = deep > 0.05 ? 0.62 * rest : 0, late = smooth((v - 0.14) / 0.4);
      for (let i = 0; i < SC; i++) {
        const k = 3 * (at0 + j * SC + i);
        let ox, oy, oz;
        if (i >= nq && i < SC - nq) {
          const w = (i - nq) / (mid - 1), ang = -0.1 + (Math.PI + 0.2) * w, p = sign * Math.cos(ang) * r, q = -Math.sin(ang) * r; // 前から上を回って後ろへ
          ox = c[0] + x[0] * p + y[0] * q;
          oy = c[1] + x[1] * p + y[1] * q;
          oz = c[2] + x[2] * p + y[2] * q;
        } else {
          const t = i < nq ? qs[i] : qs[SC - 1 - i], front = i < nq ? sign : -sign, thick = (r * 0.92 * (1 - t) ** 1.2 + 0.011) * (1 - 0.75 * sew * smooth((t - 0.2) / 0.3)),
            wave = 0.013 * t * Math.sin(v * 9.5 + 1.1 * s) + 0.006 * t * Math.sin(v * 21), p = front * thick + wave, q = r * 0.5 * (1 - t), f = Math.max(0, fall * t), g = far * t, l = lag ? (t * t * 0.9 + 0.1 * t) * late : 0;
          ox = c[0] + y[0] * q + hang[0] * f + back[0] * g + x[0] * p + (lag ? lag[0] * l : 0);
          oy = c[1] + y[1] * q + hang[1] * f + back[1] * g + x[1] * p + (lag ? lag[1] * l : 0);
          oz = c[2] + y[2] * q + hang[2] * f + back[2] * g + x[2] * p + (lag ? lag[2] * l : 0);
          if (oy < 0.014) oy = 0.014 + 0.004 * t;
        }
        pos[k] = ox;
        pos[k + 1] = oy;
        pos[k + 2] = oz;
      }
    }
  }

  set({});
  return { group, mesh, set, joints, gap, h, size: { v: total, t: index.length / 3 } };
}
