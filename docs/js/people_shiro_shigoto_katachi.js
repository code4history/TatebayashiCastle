// 城の仕事の道具の形（three.js）。置くのは people_shiro_shigoto_props.js、寸法は動きの側（people_shiro_shigoto_kome.js など）と同じ数を使う。
//
// どれも、手続きで作った仮の形。館林の蔵で使われた道具の寸法や作りを、資料で確かめた物ではない（一斗枡・斗掻き・四斗俵・背負子の、一般の姿）。
// 単位は m。返すのは { group, set? }。
import * as THREE from 'three';
import { MASU, SHOIKO, TAWARA } from './people_shiro_shigoto_kome.js';
import { Parts, node } from './street_props.js';

const TAU = Math.PI * 2,
  straw = 0xc2a262,
  strawDark = 0x9a7c42,
  rope = 0xa98d55,
  wood = 0x8a6238,
  woodPale = 0xb08a55,
  woodDark = 0x5a4028,
  iron = 0x2e2b2a,
  rice = 0xf1ecdc,
  cloth = [0xb9ad92, 0x8f9aa6, 0xa59a80],
  paper = 0xe9dfc6,
  ink = 0x23272a;

/** 輪（縄・たが）: まん中 c・軸 axis のまわりに、半径 r。 */
function ring(m, color, c, axis, r, thick, n = 12) {
  const y = new THREE.Vector3(...axis).normalize(),
    x = new THREE.Vector3(1, 0, 0);
  if (Math.abs(y.x) > 0.9) x.set(0, 1, 0);
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y),
    at = (i) => {
      const a = (TAU * i) / n;
      return [0, 1, 2].map((e) => c[e] + r * (Math.cos(a) * x.getComponent(e) + Math.sin(a) * z.getComponent(e)));
    };
  for (let i = 0; i < n; i++) m.rod(color, at(i), at(i + 1), thick, thick, 4);
}

/** 俵の胴を m に足す。まん中 c・軸 axis（長さ 1）。 */
export function bale(m, c = [0, 0, 0], axis = [0, 0, 1], seed = 0) {
  const { r, half } = TAWARA,
    d = m.detail,
    p = (t) => c.map((v, n) => v + axis[n] * t);
  // 胴（わらの筒）。両端は、桟俵（丸い蓋）を当てて、少しすぼめる
  m.rod(straw, p(-half + 0.05), p(half - 0.05), r, r, d ? 12 : 7);
  for (const s of [-1, 1]) {
    m.rod(straw, p(s * (half - 0.05)), p(s * half), r, r * 0.86, d ? 12 : 7);
    m.rod(0xd2b97c, p(s * half), p(s * (half + 0.012)), r * 0.84, r * 0.3, d ? 12 : 7);
  }
  // 横縄 5 本と、縦縄
  if (d) {
    for (const t of [-0.27, -0.135, 0, 0.135, 0.27]) ring(m, rope, p(t), axis, r + 0.006, 0.011, 12);
    const y = new THREE.Vector3(...axis),
      x = new THREE.Vector3(1, 0, 0);
    if (Math.abs(y.x) > 0.9) x.set(0, 1, 0);
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    for (let i = 0; i < 3; i++) {
      const a = (TAU * i) / 3 + seed,
        o = [0, 1, 2].map((e) => (r + 0.008) * (Math.cos(a) * x.getComponent(e) + Math.sin(a) * z.getComponent(e)));
      m.rod(strawDark, p(-half + 0.02).map((v, n) => v + o[n]), p(half - 0.02).map((v, n) => v + o[n]), 0.008, 0.008, 4);
    }
  } else for (const t of [-0.2, 0.2]) ring(m, rope, p(t), axis, r + 0.006, 0.012, 6);
}
/** 俵。原点はまん中、軸が +z。 */
export function makeTawara({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  bale(m, [0, 0, 0], [0, 0, 1], seed);
  m.add(group);
  return { group };
}

/** 口を縛った米の袋を m に足す。底のまん中が c。 */
function sack(m, c, color, lean = 0) {
  const rows = [
    [0, 0.09, 0.08],
    [0.03, 0.15, 0.135],
    [0.13, 0.17, 0.15],
    [0.23, 0.15, 0.135],
    [0.3, 0.09, 0.085],
    [0.335, 0.035, 0.035],
    [0.36, 0.03, 0.03],
    [0.41, 0.06, 0.05],
  ];
  m.loft(color, rows.map(([y, w, d], n) => [c[1] + y, w, d, c[0] + lean * y, c[2], 0.9 + 0.02 * n]), { count: m.detail ? 10 : 6 });
  if (m.detail) ring(m, rope, [c[0] + lean * 0.345, c[1] + 0.345, c[2]], [0, 1, 0], 0.036, 0.007, 8);
}

/**
 * 背負子。原点は、立てたときの足もとのまん中。+y が上、+z が、負う人の向く向き（人の背に当たる側）。俵は、爪の上に立てて載せる（−z の側）。
 * set({ worn: 肩紐を肩に掛けた形, load: 俵, nawa: 掛けた縄の数（0〜2）, fukuro: 俵の上の袋, coil: 上の横木に掛けた縄の束 })
 */
export function makeShoiko({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    { tsume, wide, tall, back } = SHOIKO,
    half = wide / 2,
    n = detail ? 6 : 4;
  for (const s of [-1, 1]) {
    m.rod(wood, [s * (half + 0.02), 0, 0], [s * (half - 0.02), tall, 0.012], 0.021, 0.017, n); // 柱
    m.rod(woodDark, [s * half, tsume, 0.01], [s * (half - 0.01), tsume + 0.02, -back - 0.2], 0.019, 0.015, n); // 爪
    m.rod(wood, [s * half, tsume - 0.11, -0.01], [s * (half - 0.005), tsume, -back - 0.02], 0.014, 0.012, n); // 爪の支え
  }
  for (const y of [tsume + 0.02, 0.4, 0.64, tall - 0.06]) m.rod(woodPale, [-half - 0.015, y, 0.004], [half + 0.015, y, 0.004], 0.015, 0.015, n);
  m.rod(woodDark, [-half + 0.01, tsume + 0.02, -back - 0.17], [half - 0.01, tsume + 0.02, -back - 0.17], 0.013, 0.013, n);
  // 背当て（わらを編んだ当て）
  m.box(straw, 0, 0.54, 0.024, wide - 0.07, 0.34, 0.022);
  if (detail) for (let i = 0; i < 6; i++) m.box(strawDark, 0, 0.4 + 0.056 * i, 0.0365, wide - 0.07, 0.007, 0.004);
  m.add(group);
  // 肩紐: 掛けた形（肩を回る輪）と、垂れた形
  const strapOf = (worn) => {
    const g = node(group),
      q = new Parts(detail, seed);
    for (const s of [-1, 1]) {
      const x = s * 0.115,
        pts = worn
          ? [[x, 0.8, 0.01], [x * 1.25, 0.885, 0.11], [x * 1.4, 0.87, 0.2], [x * 1.45, 0.74, 0.235], [x * 1.5, 0.56, 0.15], [x * 1.4, 0.44, 0.04], [x * 1.3, 0.38, 0.012]]
          : [[x, 0.8, 0.012], [x * 1.1, 0.7, 0.05], [x * 1.25, 0.56, 0.06], [x * 1.3, 0.46, 0.035], [x * 1.3, 0.38, 0.012]];
      q.line(straw, pts, 0.017, detail ? 5 : 3);
    }
    q.add(g);
    return g;
  };
  const worn = strapOf(true),
    free = strapOf(false);
  // 荷: 俵（立てて載せる）・縄 2 本・袋・縄の束
  const part = (make) => {
    const g = node(group),
      q = new Parts(detail, seed);
    make(q);
    q.add(g);
    return g;
  };
  const cy = tsume + 0.02 + TAWARA.half,
    load = part((q) => bale(q, [0, cy, -back], [0, 1, 0], seed)),
    loop = (y) =>
      part((q) => {
        // 俵と柱を、ひと回りする縄
        const r = TAWARA.r + 0.012,
          pts = [];
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI * (1 + i / 8);
          pts.push([r * Math.cos(a), y, -back + r * Math.sin(a) * 1.0]);
        }
        pts.push([half + 0.03, y, 0.02], [-half - 0.03, y, 0.02], pts[0]);
        q.line(rope, pts, 0.011, 4);
      }),
    loops = [loop(cy - 0.17), loop(cy + 0.2)],
    bag = part((q) => sack(q, [0.02, tsume + 0.02 + 2 * TAWARA.half + 0.01, -back], cloth[seed % 3], -0.08)),
    coil = part((q) => {
      for (let i = 0; i < 3; i++) ring(q, rope, [half - 0.02, tall - 0.13 - 0.012 * i, -0.03 - 0.006 * i], [0, 0.25, 1], 0.075 - 0.006 * i, 0.01, 8);
    });
  const set = ({ worn: w = 0, load: l = 0, nawa = 0, fukuro = 0 } = {}) => {
    worn.visible = !!w;
    free.visible = !w;
    load.visible = !!l;
    loops.forEach((o, i) => (o.visible = nawa > i));
    bag.visible = !!fukuro;
    coil.visible = nawa < 1;
  };
  set();
  return { group, set };
}

/** 一斗枡。原点は底のまん中。set({ fill: 米の量（0〜1）, heap: 盛り（0〜1） }) */
export function makeMasu({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    { w, h } = MASU,
    t = 0.018,
    a = w / 2;
  m.box(woodPale, 0, t / 2, 0, w, t, w);
  for (const s of [-1, 1]) {
    m.box(woodPale, s * (a - t / 2), h / 2, 0, t, h, w);
    m.box(woodPale, 0, h / 2, s * (a - t / 2), w - 2 * t, h, t);
    if (detail) {
      // 口の縁と角の、鉄の帯
      m.box(iron, s * (a - t / 2), h - 0.006, 0, t + 0.004, 0.012, w + 0.004);
      m.box(iron, 0, h - 0.006, s * (a - t / 2), w - 2 * t, 0.012, t + 0.004);
      for (const k of [-1, 1]) m.box(iron, s * (a - 0.004), h / 2, k * (a - 0.004), 0.012, h, 0.012);
    }
  }
  m.add(group);
  const inner = w - 2 * t - 0.004,
    kome = node(group),
    q = new Parts(detail, seed + 1);
  q.box(rice, 0, -0.01, 0, inner, 0.02, inner);
  q.add(kome);
  const yama = node(group),
    y = new Parts(detail, seed + 2);
  y.loft(rice, [[0, inner * 0.52, inner * 0.52], [0.03, inner * 0.36, inner * 0.36], [0.05, inner * 0.14, inner * 0.14], [0.056, 0.01, 0.01]], { count: detail ? 10 : 6 });
  y.add(yama);
  const set = ({ fill = 0, heap = 0 } = {}) => {
    kome.visible = fill > 0.03;
    kome.position.y = t + fill * (h - t - 0.004);
    yama.visible = heap > 0.03 && fill > 0.9;
    yama.position.y = h - 0.006;
    yama.scale.set(1, Math.max(0.05, heap), 1);
  };
  set();
  return { group, set };
}

/** 斗掻き（丸い棒）。原点は握る端、先が +z。 */
export function makeTokaki({ detail = true, length = 0.5 } = {}) {
  const group = node(),
    m = new Parts(detail, 1);
  m.rod(woodPale, [0, 0, -0.07], [0, 0, length], 0.017, 0.017, detail ? 8 : 5);
  m.add(group);
  return { group };
}

/** 筆。原点は穂先、軸が +z（穂先から、軸の上の端へ）。 */
export function makeFude({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 2);
  m.rod(ink, [0, 0, 0], [0, 0, 0.034], 0.0015, 0.0062, 5);
  m.rod(0xc9b27a, [0, 0, 0.034], [0, 0, 0.215], 0.0052, 0.0048, 5);
  m.add(group);
  return { group };
}

/** 開いた帳面。原点は、綴じ目の下のまん中。+z が、書く人の向こう（行の頭）。 */
export function makeChomen({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (const s of [-1, 1]) {
    m.box(paper, s * 0.083, 0.008, 0, 0.16, 0.016, 0.23);
    if (detail) {
      // 書いてある行（右の丁は、だいたい埋まっている）
      const rows = s < 0 ? 5 : 2;
      for (let i = 0; i < rows; i++) m.box(ink, s * 0.15 - s * 0.026 * i - s * 0.004, 0.0165, 0.01 - 0.012 * (i % 2), 0.006, 0.001, 0.17 - 0.03 * (i % 3));
    }
  }
  m.box(0x3c4a6a, 0, 0.004, 0, 0.012, 0.012, 0.236);
  m.add(group);
  return { group };
}

/** 札（木の札）を m に足す。c はまん中、turn は水平の回し。 */
function tag(m, c, turn) {
  const cs = Math.cos(turn),
    sn = Math.sin(turn),
    p = (x, z, y = 0) => [c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs],
    w = 0.026,
    l = 0.08,
    t = 0.0035;
  m.face(woodPale, p(-w, -l, t), p(w, -l, t), p(w, l, t), p(-w, l, t));
  m.face(wood, p(-w, -l, -t), p(w, -l, -t), p(w, l, -t), p(-w, l, -t));
  for (const [a, b] of [[[-w, -l], [w, -l]], [[w, -l], [w, l]], [[w, l], [-w, l]], [[-w, l], [-w, -l]]]) m.face(wood, p(...a, -t), p(...b, -t), p(...b, t), p(...a, t));
  if (m.detail) m.face(ink, p(-0.005, -0.055, t + 0.0006), p(0.005, -0.055, t + 0.0006), p(0.005, 0.05, t + 0.0006), p(-0.005, 0.05, t + 0.0006));
}
/** 受けた札を重ねた山。原点は、下のまん中。 */
export function makeFudayama({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < 5; i++) tag(m, [0.012 * Math.sin(i * 2.1), 0.007 * (i + 1), 0.01 * Math.cos(i * 1.7)], 0.25 * Math.sin(i * 3.3));
  m.add(group);
  return { group };
}
/** 札 1 枚。原点はまん中、長いほうが +z。 */
export function makeFuda({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 3);
  tag(m, [0, 0, 0], 0);
  m.add(group);
  return { group };
}

/**
 * 米の袋。mode: 'tatami'（畳んだ空の袋。原点は、握る上の端）・'kuchi'（口を開いて持つ。原点は口のまん中。set({ open, fill })）・
 * 'sage'（口を縛って提げる。原点は、握る口）・'ji'（縛って地面に置く。原点は底）。
 */
export function makeFukuro({ detail = true, seed = 0, mode = 'ji' } = {}) {
  const group = node(),
    color = cloth[seed % 3];
  if (mode === 'tatami') {
    const m = new Parts(detail, seed);
    m.box(color, 0, -0.13, 0, 0.05, 0.26, 0.16);
    m.add(group);
    return { group };
  }
  if (mode === 'sage' || mode === 'ji') {
    const m = new Parts(detail, seed);
    sack(m, [0, mode === 'ji' ? 0 : -0.385, 0], color, mode === 'ji' ? 0.1 : 0);
    m.add(group);
    return { group };
  }
  // 口を開いた袋: 空（細く垂れる）・米の入った形（底がふくらむ）・口をすぼめた形を、同じ頂点の並びで作って混ぜる。口は、ふさがない
  const n = detail ? 10 : 6,
    rowsOf = (full, open) => {
      const r = 0.125 * (0.25 + 0.75 * open);
      return [
        [0, r, 0.105 * (0.3 + 0.7 * open)],
        [-0.07, full ? 0.13 : 0.1, full ? 0.11 : 0.05],
        [-0.2, full ? 0.155 : 0.1, full ? 0.14 : 0.035],
        [-0.33, full ? 0.17 : 0.105, full ? 0.15 : 0.03],
        [-0.43, full ? 0.15 : 0.11, full ? 0.135 : 0.028],
        [-0.48, full ? 0.07 : 0.1, full ? 0.06 : 0.02],
        [-0.485, 0.001, 0.001],
      ];
    },
    make = (full, open) => {
      const m = new Parts(detail, seed);
      rowsOf(full, open).forEach(([y, w, d], j) => {
        for (let i = 0; i <= n; i++) {
          const a = (TAU * i) / n,
            k = m.vertex([Math.sin(a) * w, y, Math.cos(a) * d], color, 0.8 + 0.05 * j + 0.06 * Math.cos(a));
          if (i && j) m.indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
        }
      });
      return m;
    };
  const base = make(false, 1),
    mesh = base.add(group),
    full = make(true, 1).geometry(),
    shut = make(true, 0).geometry();
  mesh.geometry.morphAttributes.position = [full.attributes.position, shut.attributes.position];
  mesh.geometry.morphAttributes.normal = [full.attributes.normal, shut.attributes.normal];
  mesh.geometry.morphTargetsRelative = false;
  mesh.updateMorphTargets();
  // 口から見える米
  const kome = node(group),
    q = new Parts(detail, seed + 1);
  q.loft(rice, [[-0.19, 0.13, 0.115], [-0.17, 0.1, 0.09], [-0.16, 0.01, 0.01]], { count: detail ? 10 : 6 });
  q.add(kome);
  const set = ({ open = 1, fill = 0 } = {}) => {
    const shutK = 1 - open;
    mesh.morphTargetInfluences[0] = fill * (1 - shutK);
    mesh.morphTargetInfluences[1] = shutK;
    kome.visible = fill > 0.5 && open > 0.6;
  };
  set();
  return { group, set };
}

/** 枡から袋へ落ちる米。原点は落ち口、−y へ落ちる。set({ length, k }) */
export function makeNagare({ detail = true } = {}) {
  const group = node(),
    geo = new THREE.CylinderGeometry(0.035, 0.022, 1, detail ? 7 : 4, 1, true);
  geo.translate(0, -0.5, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: rice, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
  group.add(mesh);
  return {
    group,
    set({ length = 0.2, k = 1, t = 0 }) {
      mesh.scale.set(0.6 + 0.4 * k + 0.08 * Math.sin(31 * t), Math.max(0.02, length), 0.6 + 0.4 * k + 0.08 * Math.cos(27 * t));
      mesh.visible = k > 0.03;
    },
  };
}

// ================================================================ 堀ざらい
const mud = 0x4a3f33,
  mudWet = 0x39312a,
  bamboo = 0xb59958;
/** 泥の山を m に足す。底のまん中 c・半径 r・高さ h。 */
function mound(m, c, r, h, color = mud) {
  m.loft(color, [[0, r, r * 0.86], [h * 0.45, r * 0.8, r * 0.7], [h * 0.82, r * 0.48, r * 0.42], [h, r * 0.12, r * 0.1]].map(([y, w, d], n) => [c[1] + y, w, d, c[0], c[2], 0.85 + 0.06 * n]), { count: m.detail ? 10 : 6 });
}
/** 泥の山（土手の上にあけた泥・鍬ですくった泥）。原点は底のまん中。 */
export function makeDoro({ detail = true, seed = 0, r = 0.7, h = 0.22 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  mound(m, [0, 0, 0], r, h, seed % 2 ? mud : mudWet);
  if (r > 0.5) {
    mound(m, [r * 0.6, 0, -r * 0.3], r * 0.55, h * 0.7);
    mound(m, [-r * 0.5, 0, r * 0.45], r * 0.5, h * 0.6, mudWet);
  }
  m.add(group);
  return { group };
}
/** 田舟（平たい底の小舟）。原点は、板の上のまん中。+z が舳先。水面は、板の下 deck。泥を積む（set({ doro })）。 */
export function makeTabune({ detail = true, seed = 0, long = 5.4, wide = 1.1, side = 0.3 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    a = long / 2,
    // [前後, 半幅, 底の上がり]
    cuts = [[-a, wide * 0.3, 0.05], [-a * 0.7, wide * 0.47, 0], [a * 0.55, wide * 0.5, 0], [a * 0.85, wide * 0.36, 0.05], [a, wide * 0.16, 0.16]],
    low = -0.1,
    P = (z, x, y) => [x, y, z];
  for (let i = 1; i < cuts.length; i++) {
    const [z0, w0, l0] = cuts[i - 1],
      [z1, w1, l1] = cuts[i];
    m.face(woodDark, P(z0, -w0, low + l0), P(z0, w0, low + l0), P(z1, w1, low + l1), P(z1, -w1, low + l1)); // 底
    m.face(woodPale, P(z0, -w0 + 0.03, 0.001 + l0), P(z1, -w1 + 0.03, 0.001 + l1), P(z1, w1 - 0.03, 0.001 + l1), P(z0, w0 - 0.03, 0.001 + l0)); // 板
    for (const s of [-1, 1]) {
      m.face(wood, P(z0, s * w0, low + l0), P(z1, s * w1, low + l1), P(z1, s * (w1 + 0.07), side + l1), P(z0, s * (w0 + 0.07), side + l0)); // 舷
      m.face(woodDark, P(z0, s * (w0 + 0.07), side + l0), P(z1, s * (w1 + 0.07), side + l1), P(z1, s * (w1 + 0.03), side + l1), P(z0, s * (w0 + 0.03), side + l0));
    }
  }
  for (const [z, w, l] of [cuts[0], cuts.at(-1)]) m.face(wood, P(z, -w, low + l), P(z, w, low + l), P(z, w + 0.07, side + l), P(z, -w - 0.07, side + l));
  for (const z of [-a * 0.55, 0.2, a * 0.6]) m.box(woodDark, 0, side - 0.05, z, wide * 0.94, 0.04, 0.12); // 梁
  m.add(group);
  const doro = node(group),
    q = new Parts(detail, seed + 3);
  mound(q, [0, 0, -0.75], 0.42, 0.26, mudWet);
  mound(q, [0.1, 0, -0.2], 0.3, 0.17);
  q.add(doro);
  return { group, set: ({ doro: d = 1 } = {}) => ((doro.visible = d > 0.05), doro.scale.set(1, Math.max(0.2, d), 1)) };
}
/** 棹（竹）。原点は下の端、+z が上の端。 */
export function makeSao({ detail = true, length = 4.4 } = {}) {
  const group = node(),
    m = new Parts(detail, 4);
  m.rod(bamboo, [0, 0, 0], [0, 0, length], 0.022, 0.017, detail ? 6 : 4);
  if (detail) for (let i = 1; i < 9; i++) m.rod(0x8f7a44, [0, 0, (length * i) / 9], [0, 0, (length * i) / 9 + 0.012], 0.024, 0.024, 6);
  m.add(group);
  return { group };
}
/** 鋤簾。原点は刃の付け根、+z が柄の上の端。刃は −y へ下がる。set({ load: すくった泥 }) */
export function makeJoren({ detail = true, length = 3.2 } = {}) {
  const group = node(),
    m = new Parts(detail, 5);
  m.rod(woodPale, [0, 0, 0], [0, 0, length], 0.02, 0.017, detail ? 6 : 4);
  // 刃（竹を編んだ箕の形）と、鉄の先
  m.face(bamboo, [-0.17, 0, 0.02], [0.17, 0, 0.02], [0.2, -0.26, -0.1], [-0.2, -0.26, -0.1]);
  m.face(0x8f7a44, [-0.17, 0, 0.02], [-0.2, -0.26, -0.1], [-0.2, -0.22, 0.12], [-0.17, 0, 0.1]);
  m.face(0x8f7a44, [0.17, 0, 0.02], [0.17, 0, 0.1], [0.2, -0.22, 0.12], [0.2, -0.26, -0.1]);
  m.box(iron, 0, -0.265, -0.1, 0.4, 0.012, 0.03);
  m.add(group);
  const load = node(group),
    q = new Parts(detail, 6);
  mound(q, [0, -0.2, 0.02], 0.15, 0.13, mudWet);
  q.add(load);
  return { group, set: ({ load: l = 0 } = {}) => (load.visible = l > 0.5) };
}
/** 畚（もっこ）と、かつぐ棒。pole は棒（原点はまん中、+z が前）、kago は、棒のまん中から吊った籠（原点は吊る所）。set({ load, tip, slack }) */
export function makeMokko({ detail = true, seed = 0, pole: L = 2.3, hang = 0.78, r = 0.36 } = {}) {
  const group = node(),
    pole = node(group),
    kago = node(group),
    m = new Parts(detail, seed);
  m.rod(woodPale, [0, 0, -L / 2], [0, 0, L / 2], 0.024, 0.024, detail ? 6 : 4);
  m.add(pole);
  const cords = node(kago),
    c = new Parts(detail, seed);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (Math.PI / 2) * i;
    c.rod(rope, [0, 0, 0], [r * Math.cos(a), -hang + 0.2, r * Math.sin(a)], 0.008, 0.008, 4);
  }
  c.add(cords);
  const net = node(kago, 0, -hang, 0),
    q = new Parts(detail, seed + 1);
  // 縄を編んだ浅い籠
  q.loft(straw, [[0, r * 0.45, r * 0.45], [0.07, r * 0.85, r * 0.85], [0.2, r, r], [0.215, r * 0.96, r * 0.96]], { count: detail ? 10 : 6 });
  q.add(net);
  const doro = node(net),
    d = new Parts(detail, seed + 2);
  mound(d, [0, 0.1, 0], r * 0.86, 0.3, mudWet);
  d.add(doro);
  const set = ({ load = 0, tip = 0, slack = 0 } = {}) => {
    doro.visible = load > 0.04;
    doro.scale.set(0.6 + 0.4 * load, Math.max(0.15, load), 0.6 + 0.4 * load);
    net.rotation.x = 1.15 * tip;
    cords.visible = slack < 0.5;
  };
  set();
  return { group, pole, kago, set };
}
/** 腰を掛ける丸太。原点は底のまん中。 */
export function makeKoshikake({ detail = true, seed = 0, h = 0.3 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  m.rod(0x6a4a30, [0, 0, 0], [0, h, 0], 0.17, 0.16, detail ? 9 : 6);
  m.rod(0xc9a06a, [0, h, 0], [0, h + 0.004, 0], 0.158, 0.02, detail ? 9 : 6);
  m.add(group);
  return { group };
}

// ================================================================ 鉄炮の稽古
/** 火縄銃。原点は握り（引き金の所）、+z が筒先。set({ fuse: 火縄の火 }) */
export function makeTeppo({ detail = true, seed = 0, long = 1.3, grip = 0.33 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    n = detail ? 8 : 5;
  // 台木（床尾は、頬に当てる短い形）
  m.loft(wood, [[-grip, 0.028, 0.05, 0, -0.035], [-grip + 0.12, 0.026, 0.045, 0, -0.03], [0, 0.022, 0.036, 0, -0.012], [0.5, 0.02, 0.026, 0, -0.012], [long - grip - 0.12, 0.016, 0.018, 0, -0.012]].map(([z, w, h, x, y]) => [z, w, h, x, y]), { count: n });
  m.transform(0, (x, y, z) => [x, z, y]); // loft は y に沿うので、z へ寝かせる
  m.rod(iron, [0, 0.018, -0.02], [0, 0.018, long - grip], 0.016, 0.014, n); // 筒
  m.rod(woodPale, [0, -0.022, 0.2], [0, -0.022, long - grip - 0.03], 0.005, 0.005, 4); // 槊杖
  m.box(0xb08d3a, -0.024, 0.01, 0.08, 0.006, 0.05, 0.16); // 地板（真鍮）
  m.rod(iron, [-0.03, 0.02, 0.02], [-0.03, 0.075, 0.07], 0.005, 0.004, 4); // 火挟み
  m.box(iron, -0.026, 0.03, 0.115, 0.022, 0.008, 0.03); // 火皿
  m.add(group);
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff6a2a }));
  fuse.position.set(-0.03, 0.078, 0.073);
  group.add(fuse);
  return { group, set: ({ fuse: f = 0 } = {}) => (fuse.visible = !!f) };
}
/** 槊杖（さくじょう）。原点は握る上の端、+z が筒へ入る先。 */
export function makeKaruka({ detail = true, length = 0.95 } = {}) {
  const group = node(),
    m = new Parts(detail, 7);
  m.rod(woodPale, [0, 0, -0.04], [0, 0, length], 0.0055, 0.005, 5);
  m.add(group);
  return { group };
}
/** 采配。原点は握り、+z が先（紙の房）。 */
export function makeSaihai({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 8);
  m.rod(0x2a2422, [0, 0, -0.08], [0, 0, 0.3], 0.012, 0.01, 6);
  for (let i = 0; i < (detail ? 9 : 4); i++) {
    const a = (TAU * i) / (detail ? 9 : 4);
    m.face(0xf2ede0, [0, 0, 0.3], [0.03 * Math.cos(a), 0.03 * Math.sin(a), 0.33], [0.1 * Math.cos(a + 0.3), 0.1 * Math.sin(a + 0.3) - 0.05, 0.56], [0.07 * Math.cos(a - 0.2), 0.07 * Math.sin(a - 0.2) - 0.05, 0.57]);
  }
  m.add(group);
  return { group };
}
/** 開いた扇。原点は要（握り）、+y へ開く。 */
export function makeOgi({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    n = detail ? 7 : 3,
    r = 0.27;
  for (let i = 0; i < n; i++) {
    const a = -0.95 + (1.9 * i) / n,
      b = -0.95 + (1.9 * (i + 1)) / n,
      p = (t, k) => [k * Math.sin(t), k * Math.cos(t), 0.004 * (i % 2)];
    m.face(i % 2 ? 0xf0e8d2 : 0xe6dcc0, p(a, 0.1), p(b, 0.1), p(b, r), p(a, r));
    m.rod(0x3a2a20, [0, 0, 0], p(a, r - 0.01), 0.003, 0.002, 3);
  }
  if (detail) m.face(0xc43a2a, [0.05, 0.19, 0.006], [0.0, 0.14, 0.006], [-0.05, 0.19, 0.006], [0, 0.24, 0.006]); // 日の丸
  m.add(group);
  return { group };
}
/** 煙のかたまりの絵: ふちのぼけた丸を、ずらして重ねる。1 枚を使い回す。 */
let kumo = null;
const ran = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
function kumoTexture() {
  if (kumo) return kumo;
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = 128;
  for (let i = 0; i < 34; i++) {
    const r = 34 * Math.sqrt(i / 34),
      x = 64 + r * Math.cos(2.4 * i),
      y = 64 + r * Math.sin(2.4 * i),
      q = 11 + 15 * ran(i, 1),
      v = Math.round(206 + 49 * ran(i, 2) - 0.35 * (y - 64)), // 上の側を明るく
      f = g.createRadialGradient(x, y, 0, x, y, q);
    f.addColorStop(0, `rgba(${v},${v},${v - 5},0.36)`);
    f.addColorStop(0.55, `rgba(${v},${v},${v - 5},0.17)`);
    f.addColorStop(1, `rgba(${v},${v},${v - 5},0)`);
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
  }
  kumo = new THREE.CanvasTexture(c);
  kumo.colorSpace = THREE.SRGBColorSpace;
  return kumo;
}
/**
 * 放ったあとの火と煙（黒色火薬の、濃く白い煙）。原点は筒先。
 * set({ age: 放ってからの秒, d: 筒先の向き, pan: 筒先から火皿まで, drift: 風の速さ, life: 消えるまでの秒 })。向きと位置は、どれも世界の軸 { x, y, z }。
 * 筒先から前へ噴き出し、すぐに勢いを失って、ふくらみながら、風下へ流れて薄れる。火皿からも、小さく上がる。
 */
export function makeKemuri({ detail = true } = {}) {
  const group = node(),
    n = detail ? 20 : 9,
    small = detail ? 4 : 2, // 火皿の分
    puff = (color, blending = THREE.NormalBlending) => {
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: kumoTexture(), color, transparent: true, depthWrite: false, opacity: 0, blending }));
      group.add(o);
      return o;
    },
    puffs = Array.from({ length: n + small }, (_, i) => puff(new THREE.Color().setScalar(0.9 + 0.1 * ran(i, 3)))),
    fire = [puff(0xffa640, THREE.AdditiveBlending), puff(0xffb860, THREE.AdditiveBlending)];
  return {
    group,
    set({ age = 0, d, pan = { x: 0, y: 0, z: 0 }, drift, life = 6 }) {
      const side = [d.z, -d.x]; // 筒先の向きの、水平の横
      puffs.forEach((o, i) => {
        const hizara = i >= n,
          f = hizara ? (i - n + 0.5) / small : (i + 0.5) / n,
          t = Math.max(0, age - 0.16 * (1 - f)),
          a = ran(i, 4) - 0.5,
          b = ran(i, 5) - 0.5,
          reach = hizara ? 0 : (0.2 + 2.1 * f) * (1 - Math.exp(-4.2 * t)),
          wide = hizara ? 0.05 + 0.1 * t : 0.12 + 0.34 * reach,
          blow = t - (1 - Math.exp(-0.9 * t)) / 0.9, // 風に、だんだん乗る
          up = hizara ? 0.34 * t * Math.exp(-0.25 * t) : 0.05 * t + 0.022 * t * t,
          r = (hizara ? 0.4 : 1) * (0.13 + 0.09 * f + (0.3 + 0.26 * ran(i, 6)) * (1 - Math.exp(-1.6 * t)) + 0.1 * t),
          from = hizara ? pan : { x: 0, y: 0, z: 0 };
        o.position.set(
          from.x + d.x * reach + side[0] * a * wide + drift.x * blow * (0.8 + 0.5 * f),
          from.y + d.y * reach + b * wide + up * (0.7 + 0.6 * ran(i, 7)),
          from.z + d.z * reach + side[1] * a * wide + drift.z * blow * (0.8 + 0.5 * f),
        );
        o.scale.setScalar(2.7 * r);
        o.material.rotation = TAU * ran(i, 8) + 0.5 * a * t;
        o.material.opacity = (hizara ? 0.4 : 0.6 - 0.18 * f) * Math.min(1, t / 0.05) * Math.max(0, 1 - age / life) ** 1.7;
        o.visible = o.material.opacity > 0.004;
      });
      fire.forEach((o, i) => {
        if (i) o.position.set(pan.x, pan.y + 0.05, pan.z);
        else o.position.set(d.x * 0.22, d.y * 0.22, d.z * 0.22);
        o.scale.setScalar(i ? 0.34 : 0.85);
        o.material.opacity = Math.max(0, 1 - age / 0.11);
        o.visible = age < 0.11;
      });
      group.visible = age < life;
    },
  };
}

// ================================================================ 塩硝・武具・籾蔵
/** 手杵（まっすぐな杵）。原点は下の端、+z が上。 */
export function makeTegine({ detail = true, length = 1.25 } = {}) {
  const group = node(),
    m = new Parts(detail, 9),
    n = detail ? 8 : 5;
  m.rod(wood, [0, 0, 0], [0, 0, 0.3], 0.05, 0.042, n);
  m.rod(woodPale, [0, 0, 0.3], [0, 0, length - 0.28], 0.026, 0.026, n);
  m.rod(wood, [0, 0, length - 0.28], [0, 0, length], 0.04, 0.046, n);
  m.add(group);
  return { group };
}
/** ふるい（曲げ物の枠に、網）。原点はまん中、+y が上。 */
export function makeFurui({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 10);
  ring(m, woodPale, [0, 0.03, 0], [0, 1, 0], 0.2, 0.012, detail ? 14 : 8);
  ring(m, woodPale, [0, -0.03, 0], [0, 1, 0], 0.2, 0.012, detail ? 14 : 8);
  m.rod(0x3a3430, [0, -0.035, 0], [0, -0.03, 0], 0.195, 0.195, detail ? 14 : 8);
  m.add(group);
  return { group };
}
/** 六尺棒。原点は握る所、+z が上の端。 */
export function makeRokushaku({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 11);
  m.rod(0x6a4a30, [0, 0, -1.05], [0, 0, 0.77], 0.017, 0.016, detail ? 7 : 4);
  m.add(group);
  return { group };
}
/** 煙管。原点は握り、+z が雁首。 */
export function makeKiseruS({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 12);
  m.rod(0xb08d3a, [0, 0, -0.07], [0, 0, 0.02], 0.004, 0.005, 5);
  m.rod(0x5a3a22, [0, 0, 0.02], [0, 0, 0.11], 0.005, 0.005, 5);
  m.rod(0xb08d3a, [0, 0, 0.11], [0, 0.018, 0.135], 0.006, 0.008, 5);
  m.add(group);
  return { group };
}
/** 槍（手入れのために、鞘を払った素槍）。原点は、左の手で押さえる柄の所、+z が穂先。槍掛け 2 つに渡してある。 */
export function makeSuyari({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 13);
  m.rod(0x3a2a22, [0, 0, -1.5], [0, 0, 0.62], 0.014, 0.012, detail ? 7 : 4);
  m.rod(0x23201f, [0, 0, 0.55], [0, 0, 0.64], 0.016, 0.014, detail ? 7 : 4);
  m.rod(0xc4ccd0, [0, 0, 0.64], [0, 0, 0.93], 0.011, 0.001, 4);
  m.add(group);
  return { group };
}
/** 槍掛け（低い、二股の台）。原点は底のまん中。 */
export function makeYarikake({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 14);
  m.box(woodDark, 0, 0.02, 0, 0.3, 0.04, 0.08);
  for (const s of [-1, 1]) m.rod(woodDark, [s * 0.02, 0.04, 0], [s * 0.06, 0.37, 0], 0.014, 0.011, 5);
  m.add(group);
  return { group };
}
/** 具足櫃（原点は底のまん中）。gusoku が真なら、ふたの上に、胴と兜を飾る。 */
export function makeGusokubitsu({ detail = true, seed = 0, gusoku = false } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    black = 0x201c1b,
    gold = 0xb08d3a,
    lace = [0x2f4a7a, 0x8a2f2a, 0x3a5a3a][seed % 3];
  m.box(black, 0, 0.22, 0, 0.46, 0.44, 0.4);
  m.box(0x2c2725, 0, 0.455, 0, 0.5, 0.03, 0.44);
  if (detail) {
    for (const s of [-1, 1]) m.box(gold, s * 0.232, 0.3, 0, 0.006, 0.07, 0.06);
    m.box(gold, 0, 0.3, 0.202, 0.07, 0.07, 0.006);
  }
  if (gusoku) {
    // 胴（黒塗りの板を、色糸でおどした形）・草摺・兜
    m.loft(black, [[0.47, 0.17, 0.12], [0.6, 0.2, 0.14], [0.86, 0.2, 0.14], [0.98, 0.16, 0.12]], { count: detail ? 10 : 6 });
    for (let i = 0; i < 4; i++) m.box(lace, 0, 0.6 + 0.085 * i, 0.142, 0.3, 0.012, 0.004);
    for (let i = -2; i <= 2; i++) m.box(i % 2 ? lace : black, i * 0.085, 0.5, 0.13, 0.078, 0.16, 0.02);
    m.oval(black, 0, 1.2, 0, 0.115, 0.1, 0.13, detail ? 10 : 6);
    m.box(black, 0, 1.12, -0.02, 0.36, 0.02, 0.3); // しころ
    m.box(gold, 0, 1.3, 0.11, 0.2, 0.12, 0.006); // 前立
    m.rod(0x3a2a22, [0, 0.98, 0], [0, 1.12, 0], 0.03, 0.03, 5);
  }
  m.add(group);
  return { group };
}
/** 手に持つ帳面（綴じた横帳）。原点は、左の手のひらの上。 */
export function makeYokocho({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 15);
  m.box(paper, 0, 0.012, 0.02, 0.22, 0.024, 0.15);
  m.box(0x3c4a6a, -0.105, 0.012, 0.02, 0.012, 0.027, 0.152);
  if (detail) for (let i = 0; i < 4; i++) m.box(ink, 0.07 - 0.04 * i, 0.0245, 0.02, 0.005, 0.001, 0.1);
  m.add(group);
  return { group };
}
/** 虫干しの綱: 2 本の杭の間に綱を張り、旗と陣羽織を掛ける。原点は 1 本めの杭の根もと、+z が 2 本めの杭。 */
export function makeMushiboshi({ detail = true, seed = 0, length = 4 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    h = 1.62;
  for (const z of [0, length]) m.rod(0x6a4a30, [0, -0.2, z], [0, h + 0.1, z], 0.035, 0.03, detail ? 6 : 4);
  m.rod(rope, [0, h, 0], [0, h - 0.04, length / 2], 0.008, 0.008, 4);
  m.rod(rope, [0, h - 0.04, length / 2], [0, h, length], 0.008, 0.008, 4);
  const n = Math.max(2, Math.floor(length / 1.05)),
    dye = [0xf0ebe0, 0x2f4a7a, 0xf0ebe0, 0x8a2f2a, 0x3a3a3a];
  for (let i = 0; i < n; i++) {
    const z = (length * (i + 0.5)) / n,
      w = 0.36,
      y = h - 0.03,
      flag = i % 2 === 0,
      long = flag ? 1.25 : 0.82,
      c = dye[(i + seed) % dye.length];
    // 綱に掛けて、両側へ垂らす
    for (const s of [-1, 1]) m.face(c, [s * 0.012, y, z - w], [s * 0.012, y, z + w], [s * 0.03, y - long, z + w * (flag ? 1 : 1.25)], [s * 0.03, y - long, z - w * (flag ? 1 : 1.25)]);
    if (detail && flag) for (const s of [-1, 1]) m.face(0x23201f, [s * 0.034, y - 0.3, z - 0.13], [s * 0.034, y - 0.3, z + 0.13], [s * 0.034, y - 0.55, z + 0.13], [s * 0.034, y - 0.55, z - 0.13]); // 紋
    if (detail && !flag) for (const s of [-1, 1]) m.face(0xb08d3a, [s * 0.036, y - 0.05, z - 0.05], [s * 0.036, y - 0.05, z + 0.05], [s * 0.036, y - long, z + 0.07], [s * 0.036, y - long, z - 0.07]); // 陣羽織の襟
  }
  m.add(group);
  return { group };
}
/** 刺し（俵に差して、中の籾を抜き取る竹の筒）。原点は握り、+z が先。 */
export function makeSashi({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 16);
  m.rod(bamboo, [0, 0, -0.05], [0, 0, 0.3], 0.013, 0.004, 5);
  m.add(group);
  return { group };
}
/** 手のひらの籾。 */
export function makeHitotsukami({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 17);
  m.oval(0xc9b06a, 0, 0.012, 0, 0.035, 0.012, 0.03, 6);
  m.add(group);
  return { group };
}
/** 布（拭う布・手拭い）。原点はまん中。 */
export function makeNuno({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 18);
  m.box(0xeae4d2, 0, 0, 0, 0.1, 0.03, 0.08);
  m.add(group);
  return { group };
}
/** 俵を載せる敷き木（2 本）。原点はまん中。俵の軸は x。 */
export function makeShikigi({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 19);
  for (const s of [-1, 1]) m.box(woodDark, s * 0.22, 0.03, 0, 0.09, 0.06, 1.5);
  m.add(group);
  return { group };
}

// ================================================================ 松と竹・草刈り・塀・水門の舟
const leaf = 0x4f6f3a,
  take = 0x6f8f4a;
/** 梯子。原点は根もとのまん中、+z が上の端。 */
export function makeHashigo({ detail = true, length = 3.8 } = {}) {
  const group = node(),
    m = new Parts(detail, 20);
  for (const s of [-1, 1]) m.rod(woodPale, [s * 0.24, 0, 0], [s * 0.22, 0, length], 0.03, 0.026, detail ? 6 : 4);
  for (let z = 0.32; z < length - 0.1; z += 0.33) m.rod(wood, [-0.25, 0, z], [0.25, 0, z], 0.018, 0.018, 5);
  m.add(group);
  return { group };
}
/** 松の小枝（切って落ちる枝・抱えた枝の束）。原点はまん中。 */
export function makeEda({ detail = true, seed = 0, n = 1 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < n; i++) {
    const y = 0.05 * i,
      a = 0.5 * i;
    m.rod(0x5a4028, [-0.3 * Math.cos(a), y, -0.3 * Math.sin(a)], [0.3 * Math.cos(a), y + 0.03, 0.3 * Math.sin(a)], 0.012, 0.008, 4);
    for (let j = 0; j < 3; j++) m.oval(leaf, (0.1 + 0.1 * j) * Math.cos(a), y + 0.04, (0.1 + 0.1 * j) * Math.sin(a), 0.09, 0.05, 0.09, 5);
  }
  m.add(group);
  return { group };
}
/** 縄で束ねた枝の山。原点は底のまん中。 */
export function makeEdayama({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.34;
    m.rod(0x5a4a30, [-0.55, 0.13 + 0.02 * i, z], [0.55, 0.13, z], 0.13, 0.11, detail ? 7 : 5);
    ring(m, rope, [0, 0.13, z], [1, 0, 0], 0.135, 0.01, 8);
    m.oval(leaf, 0.5, 0.2, z, 0.2, 0.12, 0.16, 6);
  }
  m.add(group);
  return { group };
}
/** 木鋏・鎌・鉈・鋸・鏝（手に持つ小さな道具）。原点は握り、+z が先。 */
export function makeKodogu({ detail = true, kind = 'kama' } = {}) {
  const group = node(),
    m = new Parts(detail, 21);
  if (kind === 'kama') {
    m.rod(woodPale, [0, 0, -0.08], [0, 0, 0.26], 0.013, 0.012, 5);
    m.face(0xb9c0c4, [0, 0, 0.26], [0.2, 0, 0.3], [0.22, 0, 0.26], [0.02, 0, 0.21]); // 刃は、左へ出る
  } else if (kind === 'hasami') {
    for (const s of [-1, 1]) m.rod(0x3a3838, [s * 0.02, 0, -0.06], [s * 0.004, 0, 0.2], 0.006, 0.003, 4);
    ring(m, 0x3a3838, [0, 0, -0.07], [0, 1, 0], 0.03, 0.004, 6);
  } else if (kind === 'nata') {
    m.rod(woodPale, [0, 0, -0.07], [0, 0, 0.1], 0.015, 0.015, 5);
    m.box(0x8a8f93, 0, -0.015, 0.21, 0.005, 0.055, 0.22);
  } else if (kind === 'noko') {
    m.rod(woodPale, [0, 0, -0.1], [0, 0, 0.04], 0.014, 0.014, 5);
    m.box(0xb9c0c4, 0, -0.02, 0.26, 0.002, 0.07, 0.44);
  } else {
    // 鏝
    m.rod(woodPale, [0, 0.03, -0.05], [0, 0.03, 0.07], 0.012, 0.012, 5);
    m.box(0xb9c0c4, 0, 0, 0.06, 0.07, 0.003, 0.2);
  }
  m.add(group);
  return { group };
}
/** 伐った竹 1 本。原点は根もと、+z が梢。 */
export function makeTake({ detail = true, length = 6.6 } = {}) {
  const group = node(),
    m = new Parts(detail, 22);
  m.rod(take, [0, 0, 0], [0, 0, length], 0.035, 0.012, detail ? 6 : 4);
  for (let i = 0; i < (detail ? 7 : 3); i++) {
    const z = length * (0.55 + 0.06 * i),
      a = 2.4 * i;
    m.rod(take, [0, 0, z], [0.5 * Math.cos(a), 0.5 * Math.sin(a), z + 0.5], 0.008, 0.003, 3);
    m.oval(leaf, 0.45 * Math.cos(a), 0.45 * Math.sin(a), z + 0.5, 0.28, 0.2, 0.3, 5);
  }
  m.add(group);
  return { group };
}
/** 伐った竹を積んだ山。原点は底のまん中、竹は z に沿う。 */
export function makeTakeyama({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 23);
  for (let i = 0; i < 5; i++) m.rod(take, [(i - 2) * 0.08, 0.04 + 0.05 * (i % 2), -2.6], [(i - 2) * 0.09, 0.04 + 0.05 * (i % 2), 2.8], 0.034, 0.016, detail ? 6 : 4);
  m.add(group);
  return { group };
}
/** 熊手（冬の枯れ草を掻く）。原点は握り、+z が先。 */
export function makeKumadeS({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 24);
  m.rod(bamboo, [0, 0, -0.3], [0, 0, 1.0], 0.014, 0.013, 5);
  for (let i = 0; i < (detail ? 9 : 5); i++) {
    const x = 0.42 * (i / (detail ? 8 : 4) - 0.5);
    m.line(bamboo, [[0, 0, 0.95], [x, 0, 1.2], [x * 1.05, -0.06, 1.27]], 0.005, 3);
  }
  m.add(group);
  return { group };
}
/** 刈った草の束（背に負う大きな束・地面の束・積んだ山）。原点は底のまん中。 */
export function makeKusa({ detail = true, seed = 0, kind = 'taba' } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    g = [0x7f9a4a, 0x8aa152, 0x9a9a52][seed % 3];
  if (kind === 'yama') {
    for (let i = 0; i < 4; i++) m.oval(i % 2 ? g : 0x8f9a4a, 0.3 * Math.cos(2 * i), 0.22 + 0.1 * (i % 2), 0.3 * Math.sin(2 * i), 0.45, 0.26, 0.4, detail ? 8 : 5);
  } else {
    m.oval(g, 0, 0.26, 0, 0.3, 0.26, 0.24, detail ? 8 : 5);
    ring(m, rope, [0, 0.26, 0], [1, 0, 0], 0.26, 0.01, 8);
  }
  m.add(group);
  return { group };
}
/** 小さな足場（丸太を縄で組み、板を渡す）。原点は地面のまん中、+z が塀。板の上は高さ h。 */
export function makeAshiba({ detail = true, h = 0.9, wide = 2.6 } = {}) {
  const group = node(),
    m = new Parts(detail, 25);
  for (const x of [-wide / 2, wide / 2])
    for (const z of [-0.05, 0.8]) m.rod(0x7a5f42, [x, -0.1, z], [x, h + 0.9, z], 0.04, 0.034, detail ? 6 : 4);
  for (const z of [-0.05, 0.8]) for (const y of [h - 0.04, h + 0.8]) m.rod(0x86694a, [-wide / 2 - 0.15, y, z], [wide / 2 + 0.15, y, z], 0.032, 0.03, 5);
  for (const x of [-wide / 2, wide / 2]) m.rod(0x86694a, [x, h - 0.04, -0.15], [x, h - 0.04, 0.9], 0.03, 0.03, 5);
  for (let i = 0; i < 3; i++) m.box(woodPale, 0, h - 0.012, 0.12 + 0.27 * i, wide + 0.2, 0.03, 0.25);
  m.add(group);
  return { group };
}
/** 瓦（n 枚を重ねた束）。原点は底のまん中。 */
export function makeKawara({ detail = true, n = 1 } = {}) {
  const group = node(),
    m = new Parts(detail, 26);
  for (let i = 0; i < n; i++) m.box(0x4a4d52, 0, 0.012 + 0.026 * i, 0, 0.26, 0.022, 0.28);
  m.add(group);
  return { group };
}
/** 漆喰をこねる舟（浅い木の箱）と、漆喰。原点は底のまん中。 */
export function makeKonebune({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 27);
  m.box(woodDark, 0, 0.02, 0, 0.9, 0.04, 0.6);
  for (const s of [-1, 1]) {
    m.box(wood, s * 0.44, 0.1, 0, 0.03, 0.2, 0.6);
    m.box(wood, 0, 0.1, s * 0.29, 0.9, 0.2, 0.03);
  }
  m.box(0xe8e4da, 0, 0.1, 0, 0.82, 0.1, 0.52);
  m.add(group);
  return { group };
}
/** 鏝板（漆喰を盛った板）。原点は板のまん中。 */
export function makeKoteita({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 28);
  m.box(woodPale, 0, 0, 0, 0.26, 0.012, 0.26);
  m.oval(0xe8e4da, 0, 0.03, 0, 0.09, 0.03, 0.09, 6);
  m.add(group);
  return { group };
}
