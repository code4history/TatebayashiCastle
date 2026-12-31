// 名のある人の家の、手もとと足の運びまで見せる人の形（three.js）。狂言の稽古（people_yukari_kyogen.js）と、診察・薬づくりの人が使う。
//
// 町の人（figure.js）と同じ頭と胴に、専用の腕・手・袖・袴・足袋を付ける。町の人の形は、腕が筒の袖ごと曲がり、腰を落とすと足が裾に隠れるので、
// 型（構え・すり足・大きくひとつずつの手）を見せる芝居には足りない。ここでは骨（腰・背・首・肩・肘・手首・膝・足首）を先に決め、
// 布（袖と袴）は、骨と重さから毎こま張り直す。姿は渡された値だけで決まる（前のこまを覚えない）。
//
// 体の局所: 足もとが原点・前が +z・上が +y・**左手が +x**（右手は −x）。長さは m（身長の係数 1 の人）。角は左を向くのが正（ラジアン）。
//
// set(q) の q（どれも無ければ、まっすぐ立った姿）:
//   hip    腰のまん中 [左, 上, 前]。立つと高さ 0.82                yaw 腰の向き   pelvis 腰の前への傾き
//   lean   上体を前へ倒す角   curl 背を丸める角（上へ行くほど深くなる）   roll 上体を横へ倒す角（左が正）   twist 上体のひねり（左が正）
//   face   顔の向き [左右, 上下（下が正）, かしげ]（体の局所。上体が傾いても、この向きのまま）
//   R・L   手 { p: 手のまん中, f: 指（拳の先）の向き, n: 手のひらの向き, hold: 'kobushi' 握る・'hira' ひらく・'yubi' 人さし指・'tsumami' つまむ・'myaku' 三本の指で脈をみる, pole: 肘を張る向き, free }
//          sode 袖口を手にかぶせて持つ度合い（0〜1）。free が真なら p・f・n は体の局所のまま。無ければ「まっすぐ立ったときの胸」の座標で、上体と一緒に動く
//   foot   { R, L } 足首 { a: [左, 上, 前], yaw: つま先の向き, pitch: つま先を上げる角, knee: 膝を張る向き }。床に立つ足首の高さは ANKLE
//   mouth  口の開き（0〜1）   bero 舌を出す（0〜1）   brow 眉を上げる（0〜1）   lids 目を閉じる（0〜1）   flow 袖の遅れ { R, L }（[左, 上, 前] m）
//   haki   { R, L } その足に履物を履いているか（履物の形は look の hakimono）
import * as THREE from 'three';

import { figureGeometry, BUILDS, SKINS } from './figure.js';
import { FigureMesh } from './figure_mesh.js';
import { hachimaki, sohatsu } from './legends/rigen.js';
import { lookOf } from './people_roles.js';
import { ANKLE, FORE, HIP, HIPS, NECK, SHANK, SHOULDER, TAU, THIGH, UPPER, WRIST, add, bendAt, chestOf, clamp, cross, dot, flat, len, mix, rot, smooth, sub, turnOf, unit } from './people_yukari_hone.js';

const KEYS = ['R', 'L'],
  sideOf = { R: -1, L: 1 };

// ---- 手（legend_hands.js と同じ座標: 原点 = 手のまん中・+z = 指の先・+y = 親指の側・手のひらは −side の x へ向く）----
function te(m, side, skin, kind) {
  const s = side,
    rod = (a, b, r, t = r, n = m.detail ? 6 : 4) => m.rod(skin, a, b, r, t, n),
    from = m.positions.length;
  // 手首から甲。厚みを薄くつぶす
  rod([0, 0, -WRIST - 0.012], [0, 0, -0.03], 0.027, 0.037, m.detail ? 8 : 5);
  rod([0, 0, -0.03], [0, 0, 0.028], 0.037, 0.039, m.detail ? 8 : 5);
  m.transform(from, (x, y, z) => [x * 0.44 + s * 0.011, y, z]);
  if (!m.detail) {
    if (kind === 'hira') rod([s * 0.008, 0, 0.02], [s * 0.004, 0, 0.105], 0.03, 0.02, 4);
    else rod([s * 0.006, 0, 0.03], [-s * 0.024, 0, 0.012], 0.03, 0.026, 4);
    return;
  }
  const long = [0.076, 0.084, 0.078, 0.062];
  for (let i = 0; i < 4; i++) {
    const y = 0.0285 - i * 0.0185,
      r = i === 3 ? 0.0082 : 0.0094,
      root = [s * 0.01, y, 0.022],
      open = kind === 'hira' || (kind === 'yubi' && i === 0);
    if (kind === 'myaku' && i < 3) {
      // 三本の指をそろえて伸ばし、先だけを手のひらの側へ折る
      const mid = [s * 0.006, y * 0.94, 0.022 + long[i] * 0.55];
      rod(root, mid, r, r * 0.96);
      rod(mid, [-s * 0.018, y * 0.94, 0.022 + long[i] * 0.88], r * 0.96, r * 0.74);
    } else if (open) {
      const y1 = y * 1.02, mid = [s * 0.009, y1, 0.022 + long[i] * 0.52];
      rod(root, mid, r, r * 0.96);
      rod(mid, [s * (kind === 'yubi' ? 0.007 : 0.002), y1, 0.022 + long[i]], r * 0.96, r * 0.74);
    } else if (kind === 'tsumami' && i === 0) {
      const mid = [s * 0.004, y, 0.022 + 0.037];
      rod(root, mid, r, r * 0.95);
      rod(mid, [-s * 0.026, y + 0.003, 0.022 + 0.052], r * 0.95, r * 0.74);
    } else {
      // 軽く握る。指の節が 2 つ曲がって、手のひらへ巻く
      const a = [s * 0.007, y, 0.022 + 0.03], b = [-s * 0.021, y, 0.022 + 0.028], c = [-s * 0.026, y, 0.012];
      rod(root, a, r * 1.08, r);
      rod(a, b, r, r * 0.96);
      rod(b, c, r * 0.96, r * 0.8);
    }
  }
  if (kind === 'hira') {
    rod([s * 0.004, 0.022, -0.032], [-s * 0.004, 0.047, 0.004], 0.0135, 0.011);
    rod([-s * 0.004, 0.047, 0.004], [-s * 0.002, 0.05, 0.036], 0.0108, 0.008);
  } else if (kind === 'tsumami') {
    rod([s * 0.002, 0.022, -0.03], [-s * 0.026, 0.04, 0.02], 0.0135, 0.011);
    rod([-s * 0.026, 0.04, 0.02], [-s * 0.03, 0.032, 0.066], 0.0105, 0.0078);
  } else {
    rod([s * 0.004, 0.024, -0.03], [-s * 0.012, 0.043, 0.008], 0.0135, 0.0112);
    rod([-s * 0.012, 0.043, 0.008], [-s * 0.031, 0.034, 0.034], 0.0108, 0.0085);
  }
}
/** 足袋。原点 = 足首・+z = つま先。甲から親指のまたまで 1 続きで、親指だけ割れる。 */
function tabi(m, side, color) {
  const n = m.detail ? 12 : 7,
    row = (z, y0, y1, w, x = 0) => [z, y0, y1, w, x],
    // [前後, 底, 上, 半幅, 横のずれ]
    rows = [row(-0.066, -0.06, -0.012, 0.018), row(-0.056, -ANKLE, 0.018, 0.031), row(-0.02, -ANKLE, 0.03, 0.036), row(0.03, -ANKLE, 0.008, 0.039), row(0.075, -ANKLE, -0.018, 0.044, side * 0.002), row(0.112, -ANKLE, -0.034, 0.046, side * 0.004)],
    ring = (rs, cx = 0) => {
      const base = m.positions.length / 3;
      rs.forEach(([z, y0, y1, w, x], j) => {
        for (let i = 0; i < n; i++) {
          const a = (TAU * i) / n, c = Math.cos(a), q = c < 0 ? -Math.pow(-c, 0.55) : Math.pow(c, 0.9);
          m.vertex([x + cx + Math.sin(a) * w, (y0 + y1) / 2 + (q * (y1 - y0)) / 2, z], color, c < -0.6 ? 0.72 : 0.94 + 0.08 * c);
          if (j) {
            const k = base + j * n + i, p = base + j * n + ((i + 1) % n);
            m.indices.push(k - n, k, p, k - n, p, p - n);
          }
        }
      });
      const end = base + (rs.length - 1) * n;
      for (let i = 1; i < n - 1; i++) m.indices.push(end, end + i + 1, end + i, base, base + i, base + i + 1);
    };
  ring(rows);
  // 親指（内側）と、残りの指
  const toe = -side; // 内側
  ring([row(0.108, -ANKLE, -0.035, 0.0185, toe * 0.0235), row(0.14, -ANKLE, -0.041, 0.0185, toe * 0.024), row(0.166, -ANKLE + 0.002, -0.046, 0.0145, toe * 0.022), row(0.175, -ANKLE + 0.008, -0.053, 0.006, toe * 0.021)]);
  ring([row(0.108, -ANKLE, -0.036, 0.0265, side * 0.0195), row(0.138, -ANKLE, -0.043, 0.026, side * 0.018), row(0.158, -ANKLE + 0.002, -0.049, 0.02, side * 0.0165), row(0.167, -ANKLE + 0.008, -0.055, 0.009, side * 0.016)]);
  m.rod(color, [0, 0.012, -0.016], [0, 0.075, -0.012], 0.036, 0.04, n);
}

/** 履物の底と鼻緒。原点 = 足首（底の厚みは people_yukari_kata.js の SOKO）。 */
export function hakimono(m, side, kind) {
  const n = m.detail ? 14 : 8, thick = 0.02, sole = kind === 'geta' ? 0xa98656 : 0xb79a5e, thong = kind === 'geta' ? 0x2b2622 : 0x6a2f2a, base = m.positions.length / 3,
    y = [-ANKLE - thick, -ANKLE - 0.001];
  for (const [j, v] of y.entries())
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n, w = 0.047 - 0.006 * Math.cos(a);
      m.vertex([side * 0.002 + Math.sin(a) * w, v, 0.052 - Math.cos(a) * 0.128], sole, j ? 1 : 0.7);
    }
  for (let i = 0; i < n; i++) {
    const k = base + i, q = base + ((i + 1) % n);
    m.indices.push(k, k + n, q + n, k, q + n, q);
    if (i > 1) m.indices.push(base + n, base + n + i, base + n + i - 1, base, base + i - 1, base + i);
  }
  const toe = [-side * 0.006, -0.036, 0.122];
  for (const s of [-1, 1]) m.line(thong, [toe, [s * 0.034, -0.022, 0.075], [s * 0.042, -ANKLE, 0.02]], 0.0062, 5);
}

const bakery = new Map();
const baked = (key, detail, build) => {
  if (!bakery.has(key)) {
    const m = new FigureMesh(detail);
    build(m);
    bakery.set(key, m.geometry());
  }
  return bakery.get(key);
};

/** figureGeometry の中の 1 つの部位を、体格の比を外して取り出す。keep(色) が偽の面は捨てる。 */
function partOf(base, name, build, keep = null) {
  const parts = base.userData.parts,
    j = parts.findIndex((q) => q.name === name),
    from = parts[j].start / 3,
    till = (parts[j + 1]?.start ?? base.attributes.position.array.length) / 3,
    pos = base.attributes.position,
    col = base.attributes.color,
    P = [], C = [], I = [], map = new Map(),
    take = (i) => {
      if (!map.has(i)) {
        map.set(i, P.length / 3);
        P.push(pos.getX(i) / build, pos.getY(i), pos.getZ(i));
        C.push(col.getX(i), col.getY(i), col.getZ(i));
      }
      return map.get(i);
    };
  const index = base.index.array;
  for (let i = 0; i < index.length; i += 3) {
    if (index[i] < from || index[i] >= till) continue;
    if (keep && !keep(col.getX(index[i]), col.getY(index[i]), col.getZ(index[i]), pos.getY(index[i]))) continue;
    I.push(take(index[i]), take(index[i + 1]), take(index[i + 2]));
  }
  return { P, C, I, rest: parts[j].rest };
}
const meshOf = ({ P, C, I }) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
const rgb = (hex, k = 1) => {
  const c = new THREE.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
};
const isNear = (r, g, b, hex, eps = 0.012) => {
  const c = rgb(hex);
  return Math.abs(r - c[0]) < eps && Math.abs(g - c[1]) < eps && Math.abs(b - c[2]) < eps;
};

/**
 * 頭。首を振る軸（首の付け根）を原点にする。口・眉・まぶたは、動く頂点だけを毎こま動かす（userData.moves）。
 */
const SUNK = 0.012; // figure.js は、頭を、この分だけ下げて首に重ねる（子どもは、そこから 1.23 倍に大きくする）
function headOf(base, build, detail, { gray = 0, wide = 1, tall = 1, young = false, atama = 1, plain = false }) {
  const grow = young ? 1.23 : 1,
    Y0 = (y) => (y - 1.365 + SUNK) / grow + 1.365, // 部位の高さ → 大人の頭の高さ
    q = partOf(base, 'head', build, (r, g, b, y) => !(detail && Y0(y) > 1.398 && Y0(y) < 1.412 && isNear(r, g, b, 0x83483b))),
    c = Math.cos(q.rest),
    s = Math.sin(q.rest),
    n = q.P.length / 3;
  for (let i = 0; i < n; i++) {
    const x = q.P[3 * i] / grow, z = q.P[3 * i + 2] / grow;
    q.P[3 * i] = (x * c - z * s) * wide;
    q.P[3 * i + 1] = (Y0(q.P[3 * i + 1]) - NECK) * tall;
    q.P[3 * i + 2] = x * s + z * c;
    // 髪に白い物を混ぜる（眉と目は、そのまま）
    if (gray && (q.P[3 * i + 2] < 0.052 || q.P[3 * i + 1] / tall + NECK > 1.51) && q.C[3 * i] < 0.02 && q.C[3 * i + 1] < 0.02 && q.P[3 * i + 1] > 0.05) for (let k = 0; k < 3; k++) q.C[3 * i + k] += gray * (0.16 + 0.1 * Math.sin(i * 1.7));
  }
  const jaw = q.P.slice(), brow = q.P.slice(), lids = q.P.slice(), Y = (y) => (y - NECK) * tall;
  for (let i = 0; i < n; i++) {
    const y = q.P[3 * i + 1] / tall + NECK, z = q.P[3 * i + 2], dark = q.C[3 * i] < 0.03;
    if (z > -0.03 && y < 1.428) {
      const k = smooth((1.428 - y) / 0.035) * smooth((z + 0.03) / 0.06);
      jaw[3 * i + 1] -= 0.03 * k * tall;
      jaw[3 * i + 2] -= 0.01 * k;
    }
    if (dark && z > 0.055 && y > 1.484 && y < 1.504 && Math.abs(q.P[3 * i]) < 0.064) { brow[3 * i] *= 1.03; brow[3 * i + 1] += 0.009; brow[3 * i + 2] += 0.0045; }
    if (z > 0.075 && y > 1.462 && y < 1.4835 && Math.abs(q.P[3 * i]) > 0.01) { lids[3 * i + 1] = Y(1.4692) + (dark ? (y > 1.4735 ? 0.0014 : -0.0014) : 0); if (!dark) lids[3 * i + 2] -= 0.006; }
  }
  if (detail && !plain) {
    // 唇と、口の中。閉じると 1 本の線になる
    const lip = rgb(0x9a5a48), inside = rgb(0x2a0f0d),
      // [横, 上唇の開き, 下唇の開き]
      cols = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1],
      zAt = (u, y) => 0.1045 - 0.0075 * u * u - (y < 1.4 ? 0.004 : 0),
      put = (x, y, z, col) => (q.P.push(x, Y(y), z), q.C.push(...col), q.P.length / 3 - 1),
      open = (x, y, z) => (jaw.push(x, Y(y), z), brow.push(...q.P.slice(-3)), lids.push(...q.P.slice(-3)));
    let prev = null;
    for (const u of cols) {
      const x = 0.0235 * u * wide, e = (1 - u * u) ** 0.7, up = 1.4075 + 0.0012 * e, low = 1.4035 - 0.0014 * e, m = 1.4055, row = [];
      const wideX = x * 0.92;
      row.push(put(x, up + 0.0022, zAt(u, 1.41), lip)); open(wideX, up + 0.0022 + 0.0035 * e, zAt(u, 1.41));
      row.push(put(x, m, zAt(u, 1.41) + 0.0016, lip)); open(wideX, m + 0.004 * e, zAt(u, 1.41) + 0.0005);
      row.push(put(x, m, zAt(u, 1.41) - 0.001, inside)); open(wideX, m + 0.004 * e, zAt(u, 1.41) - 0.003);
      row.push(put(x, m, zAt(u, 1.41) - 0.001, inside)); open(wideX, m - 0.026 * e, zAt(u, 1.39) - 0.0075);
      row.push(put(x, m, zAt(u, 1.41) + 0.0016, lip)); open(wideX, m - 0.026 * e, zAt(u, 1.39) - 0.0045);
      row.push(put(x, low - 0.0022, zAt(u, 1.41), lip)); open(wideX, low - 0.0022 - 0.028 * e, zAt(u, 1.39) - 0.0055);
      if (prev) for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) q.I.push(prev[a], prev[b], row[b], prev[a], row[b], row[a]);
      prev = row;
    }
  }
  const size = (grow === 1 ? 1 : grow * 0.97) * atama;
  if (size !== 1) for (const v of [q.P, jaw, brow, lids]) for (let i = 0; i < v.length; i++) v[i] *= size;
  const g = meshOf(q);
  g.userData.kaburu = { c, s, size, wide, tall };
  if (detail && !plain) {
    // 動く頂点だけの一覧 [頂点の番号, 口, 眉, まぶた の、それぞれの動き]
    const moves = [];
    for (let i = 0; i < q.P.length; i += 3) {
      const d = [jaw, brow, lids].map((v) => [v[i] - q.P[i], v[i + 1] - q.P[i + 1], v[i + 2] - q.P[i + 2]]);
      if (d.some((v) => Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > 1e-6)) moves.push([i, [q.P[i], q.P[i + 1], q.P[i + 2]], d]);
    }
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    g.userData.moves = moves;
  }
  return g;
}

/** 町の人の頭に合わせて作った物（総髪・鉢巻など）を、頭の軸の座標へ移す。 */
function kaburu(geo, { c, s, size, wide, tall }) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setXYZ(i, (x * c - z * s) * wide * size, (p.getY(i) - NECK) * tall * size, (x * s + z * c) * size);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
/** 頭に足す物。f は、町の人の形（頭の振れ角だけを読む）。 */
const KAMI = {
  sohatsu: (f) => sohatsu(f).geometry, // 総髪（理玄）
  hachimaki: (f) => hachimaki(f).geometry,
  zukin: (f, detail) => {
    // 尼の白い頭巾: 頭を包んで、肩へ垂れる
    const { rest } = f.mesh.geometry.userData.parts.find((q) => q.name === 'head'), m = new FigureMesh(detail), c = Math.cos(rest), s = Math.sin(rest);
    m.loft(0xe8e4da, [[1.235, 0.17, 0.115, 0, -0.045], [1.29, 0.15, 0.105, 0, -0.05], [1.345, 0.112, 0.092, 0, -0.045], [1.4, 0.101, 0.093, 0, -0.038], [1.46, 0.1, 0.1, 0, -0.03], [1.52, 0.1, 0.112, 0, -0.024], [1.565, 0.092, 0.11, 0, -0.018], [1.602, 0.066, 0.08, 0, -0.02], [1.618, 0.02, 0.026, 0, -0.022]], { count: detail ? 22 : 10 });
    m.loft(0xcfcabd, [[1.512, 0.1025, 0.115, 0, -0.024], [1.526, 0.1015, 0.114, 0, -0.024]], { count: detail ? 22 : 10 });
    m.transform(0, (x, y, z) => [x * c + z * s, y, z * c - x * s]);
    return m.geometry();
  },
  hige: (f, detail) => {
    // 白い口ひげと、あごひげ
    const { rest } = f.mesh.geometry.userData.parts.find((q) => q.name === 'head'), m = new FigureMesh(detail), c = Math.cos(rest), s = Math.sin(rest), white = 0xd8d4ca;
    for (const q of [-1, 1]) m.line(white, [[0.004 * q, 1.4145, 0.108], [0.018 * q, 1.412, 0.104], [0.029 * q, 1.402, 0.094]], 0.0036, 5);
    for (const [x, w] of [[-0.011, 0.007], [0, 0.0095], [0.011, 0.007]]) m.rod(white, [x, 1.384, 0.093], [x * 0.6, 1.343 - w, 0.1], w, 0.0022, 6);
    m.transform(0, (x, y, z) => [x * c + z * s, y, z * c - x * s]);
    return m.geometry();
  },
};

/** 袴の輪の点: 前のひだ n 個と、脇、後ろのひだ 2 つ。each は、ひだ 1 つの点の数。 */
function rim(n, each) {
  const out = [], half = (78 * Math.PI) / 180, w = (2 * half) / n,
    // 折り目の山から、次のひだの下へ、なだらかに入る
    row = each > 3 ? [[0, 0, 0.3], [0.055, 0.12, 0.4], [0.12, 1, 1.16], [0.55, 0.7, 1], [0.955, 0.3, 0.84]] : [[0.02, 0.1, 0.62], [0.2, 0.9, 1.04]];
  for (let i = 0; i < n; i++) {
    const mirror = i >= n / 2; // 折り目は、まん中から外を向く
    const q = row.map(([u, f, c]) => [-half + w * (i + (mirror ? 1 - u : u)), f, c]);
    out.push(...(mirror ? q.reverse() : q));
  }
  const side = each > 3 ? [0.22, 0.5, 0.78] : [0.5], end = Math.PI - 0.62;
  for (const u of side) out.push([half + (end - half) * u, 0.55, 0.92]);
  for (const s of [-1, 1]) {
    const q = [[0.6, 0.1, 0.6], [0.5, 0.95, 1.05], [0.26, 0.7, 0.95], [0.02, 0.25, 0.78]].filter((_, i) => each > 3 || i < 2).map(([d, f, c]) => [Math.PI + s * d, f, c]);
    out.push(...(s > 0 ? q.reverse() : q));
  }
  for (const u of [...side].reverse()) out.push([TAU - half - (end - half) * u, 0.55, 0.92]);
  return out;
}

/** 庭から差す光の照り返し（昼の座敷は、灯りの計算だけでは暗く沈む）。値は people_yukari_props.js が、昼と夜で替える。 */
export const TERI = { value: 0 };
/**
 * 夜の座敷の行灯の側から当たる灯。点の灯だけでは部屋の奥まで届かないので、襖と天井から返る分を足す。
 * akari = { at: { value: 紙のまん中（世界） }, power: { value: 強さ（0 で消える） } }。人ごとに持つ（同じ夜に、別の家の行灯と混ざらないように）。
 */
const lit = (mat, akari) => {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTeri = TERI;
    s.uniforms.uAndon = akari.at;
    s.uniforms.uAkari = akari.power;
    s.fragmentShader = `uniform float uTeri;\nuniform vec3 uAndon;\nuniform float uAkari;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * uTeri;
  if (uAkari > 0.0) {
    vec3 toAndon = (viewMatrix * vec4(uAndon, 1.0)).xyz + vViewPosition;
    float far = length(toAndon), side = max(0.0, 0.25 + 0.75 * dot(normal, toAndon / max(far, 0.001)));
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.66, 0.36) * uAkari * side / (1.0 + 0.16 * far * far);
  }`);
  };
  mat.customProgramCacheKey = () => 'yukari-teri';
  return mat;
};

/** 布の網。rows × cols の輪（横はひと回りして閉じる）を、1 つの形に何枚もためる。 */
class Cloth {
  constructor() {
    this.sheets = [];
    this.n = 0;
    this.C = [];
    this.I = [];
  }
  /** 輪を縦に並べた面。color(縦, 横) → [r, g, b]。 */
  sheet(rows, cols, color, flip = false) {
    const at = this.n;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        this.C.push(...color(j, i));
        if (!j) continue;
        const k = at + j * cols + i, r = at + j * cols + ((i + 1) % cols);
        if (flip) this.I.push(k - cols, r, k, k - cols, r - cols, r);
        else this.I.push(k - cols, k, r, k - cols, r, r - cols);
      }
    this.n += rows * cols;
    const s = { at, rows, cols };
    this.sheets.push(s);
    return s;
  }
  build() {
    this.geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.pos);
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    this.geo.setIndex(this.I);
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6);
    return this.geo;
  }
  put(s, j, i, p) {
    const k = 3 * (s.at + j * s.cols + i), a = this.pos.array;
    a[k] = p[0];
    a[k + 1] = p[1];
    a[k + 2] = p[2];
  }
  done() {
    this.pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

/**
 * 人 1 人。look:
 *   seed 顔と肌（0〜5）・gray 髪の白さ（0〜1）・wide・tall 顔の幅と長さ・hair 髪（figure.js の hair）・cloth 着物・mon 紋を付けるか・lower 袴の色（無ければ着流し）・stripe 袴の縞の色
 *   young 子どもの頭（大きめ）・atama 頭の大きさの比・kami 頭に足す物（KAMI の名の並び）・obi 帯・tabi 足袋の色（null は素足）・hakimono 'zori'・'geta'（履くのは set の haki）
 *   h 身長の係数・sleeve 袖の深さ（m）・hem 裾の丈（すねにそった割合。1 = 足首）・sune 素のすねを付ける（set の hem で、裾を上げることのある人）・fat 胴の太さの比
 */
export function makeYakusha({ seed = 4, gray = 0, wide = 1, tall = 1, hair = 'mage', cloth = 0x1d1c22, mon = true, lower = 0x5b5449, stripe = 0x3d3931, obi = 0x26282c, tabi: tabiColor = 0xd8b55c, h = 1, sleeve = 0.43, fat = 1, role = 'wakato', young = false, atama = 1, kami = [], hakimono: soleKind = 'zori', hem: long = null, sune = false, detail = true, extra = null } = {}) {
  const spec = { ...lookOf(role), hair, hakama: [lower ?? cloth], h: 1, rig: true, young, staff: false, pole: false, toolbox: false, pack: 0, pack2: 0, ...extra },
    dress = { key: 'yakusha', cloth, fabric: 0, tint: null, gain: 1, obi },
    base = figureGeometry(spec, seed, detail, dress),
    build = BUILDS[seed],
    skin = SKINS[seed],
    akari = { at: { value: new THREE.Vector3() }, power: { value: 0 } },
    mat = lit(new THREE.MeshLambertMaterial({ vertexColors: true }), akari),
    soft = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), akari),
    KUBI = Math.max(0, atama - 1) * 0.1, // 幼い子の短い首: 大きな頭を、その分だけ下げる
    group = new THREE.Group(),
    body = new THREE.Group();
  group.add(body);
  body.scale.setScalar(h);
  const piece = (g, m = mat) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    body.add(o);
    return o;
  };
  // 胴: 背を丸めるために、毎こま曲げる。帯と、その下は袴が隠す
  const T = partOf(base, 'body', build);
  for (let i = 0; i < T.P.length; i += 3) {
    const k = smooth((T.P[i + 1] - 1.36) / 0.05);
    if (k > 0) (T.P[i] *= 1 - 0.22 * k), (T.P[i + 2] = T.P[i + 2] * (1 - 0.34 * k) - 0.012 * k);
  }
  if (fat !== 1) for (let i = 0; i < T.P.length; i += 3) if (T.P[i + 1] < 1.2) { T.P[i] *= fat; T.P[i + 2] *= fat; }
  if (lower) {
    // 袴の前紐（十文字の結び）と、後ろの腰板
    const m = new FigureMesh(detail), band = lower;
    m.loft(band, [[0.872, 0.176 * fat, 0.137 * fat], [0.914, 0.174 * fat, 0.136 * fat]], { count: 20 });
    m.loft(band, [[0.888, 0.1815 * fat, 0.1425 * fat], [0.911, 0.181 * fat, 0.142 * fat]], { count: 24 });
    const z = 0.141 * fat;
    m.rod(0xd9d2c2, [0, 0.904, z], [0, 0.904, z + 0.016], 0.019, 0.015, 6);
    m.rod(0xd9d2c2, [-0.046, 0.905, z + 0.002], [0.046, 0.903, z + 0.002], 0.0105, 0.0105, 5);
    for (const x of [-1, 1]) m.line(0xd9d2c2, [[0.008 * x, 0.9, z + 0.006], [0.016 * x, 0.86, z + 0.012], [0.018 * x, 0.8, z + 0.02]], 0.0085, 4);
    m.strip(band, [[[0.106, 0.886, -0.139 * fat], [-0.106, 0.886, -0.139 * fat]], [[0.085, 0.95, -0.136 * fat], [-0.085, 0.95, -0.136 * fat]], [[0.062, 0.985, -0.134 * fat], [-0.062, 0.985, -0.134 * fat]]]);
    const g = m.geometry(), at = T.P.length / 3;
    T.P.push(...g.attributes.position.array);
    T.C.push(...g.attributes.color.array);
    T.I.push(...Array.from(g.index.array, (i) => i + at));
  }
  if (mon) {
    // 五つ紋のうち、胸の 2 つと背の 1 つ（袖の 2 つは袖の布に描く）
    const at = (x, y, z, back) => {
      const k = T.P.length / 3, r = 0.0165, n = detail ? 10 : 6;
      T.P.push(x, y, z);
      T.C.push(...rgb(0xe9e4d6));
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
        T.P.push(x + dx, y + dy, z + (back ? 1 : -1) * (0.35 * Math.abs(x + dx) - 0.35 * Math.abs(x)));
        T.C.push(...rgb(i % 2 ? 0xe9e4d6 : 0xb9b4a8));
        T.I.push(k, ...(back ? [k + 1 + ((i + 1) % n), k + 1 + i] : [k + 1 + i, k + 1 + ((i + 1) % n)]));
      }
    };
    at(-0.104, 1.163, 0.121, false);
    at(0.104, 1.163, 0.121, false);
    at(0, 1.204, -0.1215, true);
  }
  const torso = piece(meshOf(T), soft),
    rest = Float32Array.from(T.P),
    tPos = torso.geometry.attributes.position,
    tNor = torso.geometry.attributes.normal,
    rest2 = Float32Array.from(tNor.array);
  tPos.setUsage(THREE.DynamicDrawUsage);
  const head = piece(headOf(base, build, detail, { gray, wide, tall, young, atama }), mat),
    worn = kami.map((name) => piece(kaburu(KAMI[name]({ mesh: { geometry: base } }, detail), head.geometry.userData.kaburu), soft)),
    size = head.geometry.userData.kaburu.size,
    tongue = piece(baked(`bero/${detail}`, detail, (m) => {
      m.oval(0xb8605a, 0, 0, 0.012, 0.0125, 0.0042, 0.026, m.detail ? 10 : 6);
      m.transform(0, (x, y, z) => [x, y - 9 * z * z, z]); // 先は、下へ垂れる
    }));
  tongue.visible = false;
  base.dispose();
  // 手・前腕・足
  const hands = {}, fores = {}, feet = {}, shins = {},
    footOf = (key, on) => baked(`tabi/${sideOf[key]}/${tabiColor ?? skin}/${on ? soleKind : ''}/${detail}`, detail, (m) => {
      tabi(m, sideOf[key], tabiColor ?? skin);
      if (on) hakimono(m, sideOf[key], soleKind);
    });
  for (const key of KEYS) {
    const s = sideOf[key];
    hands[key] = piece(baked(`te/kobushi/${s}/${skin}/${detail}`, detail, (m) => te(m, s, skin, 'kobushi')));
    fores[key] = piece(baked(`ude/${skin}/${detail}`, detail, (m) => m.rod(skin, [0, 0, -FORE * 0.9], [0, 0, 0.004], 0.037, 0.0265, detail ? 8 : 5)));
    feet[key] = piece(footOf(key, false));
    if (sune || (long && long < 0.85)) shins[key] = piece(baked(`sune/${skin}/${detail}`, detail, (m) => m.loft(skin, [[0, 0.0335, 0.036], [0.1, 0.037, 0.04], [0.24, 0.048, 0.054, 0, -0.012], [SHANK - 0.02, 0.05, 0.054]], { count: detail ? 9 : 6 }))); // 裾の短い人の、素のすね（+y が膝）
  }
  // 布: 袴（着流し）と、両の袖
  const net = new Cloth(),
    HR = detail ? 15 : 8, SR = detail ? 12 : 7, SC = detail ? 16 : 10,
    base3 = rgb(lower ?? cloth), line3 = rgb(stripe ?? lower ?? cloth), cloth3 = rgb(cloth), pleats = lower ? 1 : 0;
  // 袴のひだ: 前は 5 つ・後ろは 2 つ。折り目の所だけ点を寄せる。[角, 出入り（0 = 折り込んだ奥〜1 = 折り目の山）, 明るさ]
  const RIM = lower && detail ? rim(5, 4) : lower ? rim(5, 2) : Array.from({ length: detail ? 28 : 14 }, (_, i, l) => [(i / (detail ? 28 : 14)) * TAU, 0.5, 0.97]),
    HC = RIM.length;
  const skirt = net.sheet(HR, HC, (j, i) => {
      const c = stripe != null && lower && i % 2 ? line3 : base3;
      return c.map((q) => q * RIM[i][2]);
    }),
    bags = Object.fromEntries(KEYS.map((key) => [key, net.sheet(SR, SC, (j, i) => {
      // 袖の後ろの、肘の少し上に、袖の紋
      const shade = 0.9 + 0.12 * Math.cos((i / SC) * TAU);
      return cloth3.map((q) => q * shade);
    })]));
  const veil = piece(net.build(), soft);
  veil.matrixAutoUpdate = false;
  veil.frustumCulled = false;
  const crests = {};
  if (mon) for (const key of KEYS) {
    crests[key] = piece(baked(`mon/${detail}`, detail, (m) => {
      const n = detail ? 10 : 6, c = m.vertex([0, 0, 0], 0xe9e4d6);
      for (let i = 0; i < n; i++) m.vertex([Math.cos((TAU * i) / n) * 0.0165, Math.sin((TAU * i) / n) * 0.0165, 0], i % 2 ? 0xe9e4d6 : 0xb9b4a8);
      for (let i = 0; i < n; i++) m.indices.push(c, c + 1 + i, c + 1 + ((i + 1) % n));
    }), soft);
  }

  const M = new THREE.Matrix4();
  /** 回し方 R（3×3）と位置 p を、物に付ける。 */
  const lay = (o, r, p) => {
    M.set(r[0], r[1], r[2], p[0], r[3], r[4], r[5], p[1], r[6], r[7], r[8], p[2], 0, 0, 0, 1);
    o.matrix.copy(M);
    o.matrixWorldNeedsUpdate = true;
  };
  /** 指の向き f・手のひらの向き n → 手の回し方。 */
  const handTurn = (f, n, side) => {
    const z = unit(f), x = unit(flat(n, z).map((q) => -q * side)), y = cross(z, x);
    return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  };
  const joints = { R: {}, L: {} },
    gap = { R: 0, L: 0, foot: { R: 0, L: 0 } };
  let shape = { R: 'kobushi', L: 'kobushi' }, shown = '', shod = { R: false, L: false };

  function set(q = {}) {
    const hip = q.hip ?? [0, HIP, 0],
      { yaw = 0, pelvis = 0, lean = 0, roll = 0, twist = 0, curl = 0, face = null, mouth = 0, bero = 0, brow = 0, lids = 0, flow = null } = q,
      P = turnOf(yaw, pelvis, 0),
      { B, point: chest, dir: chestDir } = chestOf({ hip, yaw, lean, roll, twist, curl });
    // ---- 頭の向き ----
    const look = face ?? [0, 0, 0],
      Hd = turnOf(look[0], look[1], look[2] ?? 0),
      neck = chest([0, NECK - SUNK - KUBI, 0]);
    // ---- 胴 ----
    const tp = tPos.array, tn = tNor.array;
    for (let i = 0; i < rest.length; i += 3) {
      const y = rest[i + 1], low = smooth((0.98 - y) / 0.16), // 帯から下は腰と一緒に
        p = chest([rest[i], y, rest[i + 2]]);
      let o = p;
      if (low > 0) o = mix(p, add(hip, rot(P, [rest[i], y - HIP, rest[i + 2]])), low * 0.75);
      // 首の上の端は、頭の中に入ったまま、頭と一緒に回る
      if (y > 1.325 && Math.abs(rest[i]) < 0.066) o = mix(p, add(neck, rot(Hd, [rest[i], y - NECK + SUNK + KUBI, rest[i + 2]])), smooth((y - 1.325) / 0.055));
      tp[i] = o[0]; tp[i + 1] = o[1]; tp[i + 2] = o[2];
      const v = chestDir([rest2[i], rest2[i + 1], rest2[i + 2]], y);
      tn[i] = v[0]; tn[i + 1] = v[1]; tn[i + 2] = v[2];
    }
    tPos.needsUpdate = tNor.needsUpdate = true;
    // ---- 頭 ----
    lay(head, Hd, neck);
    for (const o of worn) lay(o, Hd, neck);
    tongue.visible = bero > 0.02;
    if (tongue.visible) {
      const k = size * (0.4 + 0.6 * bero);
      lay(tongue, Hd.map((v) => v * k), add(neck, rot(Hd, [0, (1.3985 - NECK) * tall * size, (0.0845 + 0.016 * bero) * size])));
    }
    const moves = head.geometry.userData.moves, mien = `${mouth.toFixed(3)}/${brow.toFixed(3)}/${lids.toFixed(3)}`;
    if (moves && mien !== shown) {
      shown = mien;
      const at = head.geometry.attributes.position;
      for (const [i, b, [j, k, l]] of moves) for (let c = 0; c < 3; c++) at.array[i + c] = b[c] + mouth * j[c] + brow * k[c] + lids * l[c];
      at.needsUpdate = true;
    }
    // ---- 足 ----
    const legs = {};
    for (const key of KEYS) {
      const s = sideOf[key],
        f = q.foot?.[key] ?? { a: [s * 0.07, ANKLE, 0] },
        root = add(hip, rot(P, [s * HIPS, -0.02, 0])),
        fy = f.yaw ?? s * 0.06,
        F = turnOf(fy, -(f.pitch ?? 0), 0),
        pole = f.knee ?? [Math.sin(fy) + s * 0.22, 0.05, Math.cos(fy)],
        k = bendAt(root, f.a, THIGH, SHANK, pole);
      gap.foot[key] = k.gap;
      const on = !!q.haki?.[key];
      if (shod[key] !== on) (shod[key] = on), (feet[key].geometry = footOf(key, on));
      legs[key] = { root, knee: k.mid, ankle: k.end };
      lay(feet[key], F, k.end);
      if (shins[key]) shins[key].visible = (q.hem ?? long ?? 1) < 0.85;
      if (shins[key]?.visible) {
        const y = unit(sub(k.mid, k.end)), x = unit(flat([Math.cos(fy), 0, -Math.sin(fy)], y)), z = cross(x, y);
        lay(shins[key], [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], k.end);
      }
    }
    // ---- 袴・着流しの裾 ----
    hem(hip, P, B, chest, legs, q);
    // ---- 腕・手・袖 ----
    for (const key of KEYS) {
      const s = sideOf[key], g = q[key] ?? { p: [s * 0.225, 0.735, 0.06], f: [0, -1, 0.18], n: [-s, 0, 0] },
        J = joints[key];
      let S = chest([s * SHOULDER[0], SHOULDER[1], SHOULDER[2]]);
      const H = g.free ? g.p : chest(g.p),
        fDir = unit(g.free ? g.f : chestDir(g.f)),
        nDir = g.free ? g.n : chestDir(g.n),
        W = add(H, fDir, -WRIST);
      // 肩は、手を高く・前へ伸ばすと、少し付いて行く
      const reach = sub(W, S), far = len(reach), high = clamp(reach[1] / 0.45), long = clamp((far - 0.36) / 0.14);
      S = add(add(S, rot(B, [-s * 0.012 * high, 0.036 * high, 0])), unit(reach), 0.03 * long);
      const up = smooth((W[1] - S[1] + 0.05) / 0.35),
        auto = rot(B, [s * (0.75 + 0.2 * up), -0.62 + 0.5 * up, -0.3 + 0.25 * up]),
        pole = g.pole ? (g.free ? g.pole : chestDir(g.pole)) : auto,
        k = bendAt(S, W, UPPER, FORE, pole);
      gap[key] = k.gap;
      const E = k.mid, Wr = k.end, dF = unit(sub(Wr, E)), hand = add(Wr, fDir, WRIST), hold = g.hold ?? 'kobushi';
      Object.assign(J, { S, E, W: Wr, H: hand, f: fDir, n: nDir });
      if (shape[key] !== hold) {
        shape[key] = hold;
        hands[key].geometry = baked(`te/${hold}/${s}/${skin}/${detail}`, detail, (m) => te(m, s, skin, hold));
      }
      lay(hands[key], handTurn(fDir, nDir, s), hand);
      const x = unit(flat([1, 0, 0.001], dF));
      lay(fores[key], [x[0], cross(dF, x)[0], dF[0], x[1], cross(dF, x)[1], dF[1], x[2], cross(dF, x)[2], dF[2]], Wr);
      const mochi = g.sode ?? 0;
      hands[key].visible = mochi < 0.8; // 袖の中
      sleeveOf(key, s, S, E, Wr, dF, B, flow?.[key], mochi, add(hand, fDir, 0.035));
    }
    net.done();
  }

  /**
   * 袴。2 本の脚の骨にそって輪を並べ、両脚を 1 枚の布で包む。
   * 立っている間は、前は膝から、後ろは尻から、布がまっすぐ下がる（脚の曲がりには沿わない）。座れば、腿とすねに沿って床に広がる。
   */
  function hem(hip, P, B, chest, legs, q) {
    const X = rot(P, [1, 0, 0]), ahead = unit([P[2], 0, P[8]]), n = HR,
      show = q.hem ?? long ?? (lower ? 0.955 : 0.93), // 裾の、すねにそった所（1 = 足首）
      paths = {};
    for (const key of KEYS) {
      const { root, knee, ankle } = legs[key],
        dT = unit(sub(knee, root)), dS = unit(sub(ankle, knee)), chord = unit(sub(ankle, root)),
        // 膝が深く曲がるほど、膝の角を丸める
        flex = clamp((1 - dot(dT, dS)) / 1.2);
      paths[key] = {
        stand: smooth((-dT[1] - 0.45) / 0.35) * smooth((-dS[1] - 0.3) / 0.35), // 布がまっすぐ下がる度合い
        kneeF: dot(knee, ahead), ankleF: dot(ankle, ahead), rootF: dot(root, ahead),
        at(v) {
          // v: 0 = 股・0.5 = 膝・1 = 足首
          const p = v < 0.5 ? mix(root, knee, v * 2) : mix(knee, ankle, v * 2 - 1),
            w = smooth((v - 0.5) / (0.2 + 0.24 * flex) + 0.5),
            side = 1 - Math.abs(2 * w - 1);
          return { p, t: unit(add(add(dT.map((c) => c * (1 - w)), dS, w), chord, 0.9 * side * flex)) };
        },
      };
    }
    for (let j = 0; j < n; j++) {
      if (j < 3) {
        // 腰の輪: 帯の所は胴と、その下は腰と一緒に
        const y = [0.925, 0.875, 0.805][j], rx = [0.172, 0.182, 0.2][j] * (j < 2 ? fat : 1), rz = [0.134, 0.145, 0.16][j] * (j < 2 ? fat : 1);
        for (let i = 0; i < HC; i++) {
          const [a, fold] = RIM[i], sx = Math.sin(a), cz = Math.cos(a), k = 1 + (pleats ? 0.022 * fold * j : 0),
            o = [sx * rx * k, y - HIP, cz * rz * k - (cz < 0 ? 0.009 * j : 0)],
            lowP = add(hip, rot(P, o)), hi = chest([o[0], y, o[2]]);
          net.put(skirt, j, i, mix(hi, lowP, [0.55, 0.85, 1][j]));
        }
        continue;
      }
      const u = 0.12 + (show - 0.12) * ((j - 2) / (n - 3)) ** 0.92, // 脚にそった所
        d = smooth(u),
        rs = {};
      for (const key of KEYS) {
        const { p, t } = paths[key].at(u), x = unit(flat(X, t));
        rs[key] = { p, x, b: cross(t, x), side: sideOf[key], own: paths[key] };
      }
      const w = lower ? 1 : 0.5,
        apart = lower ? 0.15 * clamp((Math.abs(rs.L.p[0] - rs.R.p[0]) - 0.24) / 0.2) * smooth((u - 0.1) / 0.3) : 0,
        rx = lower ? 0.112 + 0.098 * d : 0.1 + 0.012 * d,
        rf = lower ? 0.13 + 0.002 * d : 0.118 - 0.008 * d,
        rb = lower ? 0.145 + 0.03 * d : 0.128 + 0.004 * d;
      for (let i = 0; i < HC; i++) {
        const [a, fold] = RIM[i], sx = Math.sin(a), cz = Math.cos(a),
          wL = smooth(sx * 1.35 + 0.5),
          amp = pleats ? 0.05 + 0.1 * d : 0,
          k = 1 + amp * (fold - 0.5),
          at = (r) => {
            const own = r.side * sx > 0 ? sx : 0.35 * sx, // 内側は、相手の脚との間に張る
              o = add(add(r.p, r.x, own * rx * k), r.b, cz * (cz > 0 ? rf : rb) * k),
              s = r.own;
            if (s.stand > 0) {
              const f = dot(o, ahead);
              let want = f;
              if (cz > 0 && u > 0.42) {
                // 前: 膝の前から下げた線（甲に当たるので、少しだけ引っ込む）
                const top = s.kneeF + rf * cz, low = Math.max(s.ankleF + 0.118 * cz, top - 0.55 * Math.max(0, s.kneeF - s.ankleF));
                want = top + (low - top) * smooth((u - 0.42) / 0.6);
                want = Math.max(f, want);
              } else if (cz < 0) {
                // 後ろ: 尻から裾まで
                const top = s.rootF + 0.15 * cz, low = Math.min(s.ankleF, s.rootF + 0.1) + (rb + 0.01) * cz;
                want = Math.min(f, top + (low - top) * u);
              }
              return add(o, ahead, (want - f) * s.stand);
            }
            return o;
          };
        const o = mix(at(rs.R), at(rs.L), wL);
        // 膝を開いて座ると、両膝の間の布は、内へ落ち込む
        if (cz > 0 && apart > 0) {
          const v = 4 * wL * (1 - wL) * apart * cz, b = rs.R.b;
          for (let c = 0; c < 3; c++) o[c] -= 0.5 * (b[c] + rs.L.b[c]) * v;
        }
        // 床より下へは行かず、床の上に広がる
        const lie = 0.012 + 0.004 * fold;
        if (o[1] < lie) {
          const over = Math.min(0.12, lie - o[1]);
          o[0] += Math.sign(sx) * over * 0.35 * Math.abs(sx) * w;
          o[1] = lie;
        }
        net.put(skirt, j, i, o);
      }
    }
  }

  /**
   * 袖。腕の骨から、布の袋（袂）が重さで垂れる。腕を下げている間は、肘から上の布は腕の後ろへ回り、前腕を出すと、その下に四角く下がる。
   * flow は、手の動きに遅れてなびく分。
   */
  function sleeveOf(key, s, S, E, W, dF, B, lag, mochi, tip) {
    const sheet = bags[key], n = SR, up = smooth((dF[1] - 0.05) / 0.75),
      cuff = mix(add(W, dF, -(0.02 + 0.115 * up)), tip, mochi), // 腕を上げると、袖口がずり下がる。袖を持つと、手の先までかぶさる
      back = unit([-B[2], 0, -B[8]]), sideX = rot(B, [1, 0, 0]), half = Math.round((n - 1) * 0.46),
      root = add(S, rot(B, [-s * 0.06, -0.004, 0])), C = [];
    for (let j = 0; j < n; j++) C.push(j === 0 ? root : j <= half ? mix(S, E, (j - 1) / (half - 1)) : mix(E, cuff, (j - half) / (n - 1 - half)));
    // 肘の角を丸める
    const c2 = C.map((p, j) => (j > 1 && j < n - 1 ? mix(p, mix(C[j - 1], C[j + 1], 0.5), 0.5) : p)),
      A = c2.map((_, j) => unit(sub(c2[Math.min(n - 1, j + 1)], c2[Math.max(0, j - 1)]))),
      G = [0, -1, 0],
      qs = detail ? [1, 0.72, 0.44, 0.18] : [1, 0.6, 0.3], nq = qs.length, mid = SC - 2 * nq;
    for (let j = 0; j < n; j++) {
      const v = j / (n - 1), c = c2[j], a = A[j],
        m = len(flat(G, a)), // 腕が横になっている度合い
        x0 = add(cross(a, G), sideX, 0.75 * (1 - m)), x = unit(flat(x0, a)),
        // 袂の下がる向き: まっすぐ下。腕が立っている所は、肘からの長さの分だけ後ろへ回す
        rest = j <= half ? len(sub(c, c2[half])) : 0,
        hang = unit(add(G, back, 0.16 + 0.1 * (1 - m))),
        yy = unit(cross(x, a)), y = dot(yy, add(G, back, 0.6)) > 0 ? yy : yy.map((q) => -q), // 腕のまわりの、下（後ろ）の側
        r = j === 0 ? 0.034 : j === 1 ? 0.057 : j <= half ? 0.067 : 0.067 - 0.012 * ((j - half) / (n - 1 - half)),
        deep = sleeve * smooth((v - 0.1) / 0.13) * (0.9 + 0.1 * v),
        sew = smooth((v - 0.86) / 0.14); // 袖口の下は縫い合わせてある
      const fall = deep + 0.5 * Math.max(0, c[1] - c2[n - 1][1]) * smooth((v - 0.1) / 0.13), // 袖の下の縁は、なるべく水平に
        bag = (t, front) => {
        const thick = (r * 0.92 * (1 - t) ** 1.2 + 0.011) * (1 - 0.75 * sew * smooth((t - 0.2) / 0.3)),
          wave = 0.013 * t * Math.sin(v * 9.5 + 1.1 * s) + 0.006 * t * Math.sin(v * 21);
        let o = add(add(add(c, y, r * 0.5 * (1 - t)), hang, Math.max(0, fall * t)), back, 0.62 * rest * t * (deep > 0.05 ? 1 : 0));
        o = add(o, x, front * thick + wave);
        if (lag) o = add(o, lag, (t * t * 0.9 + 0.1 * t) * smooth((v - 0.14) / 0.4)); // 肩の付け根の布は動かない
        if (o[1] < 0.014) o[1] = 0.014 + 0.004 * t;
        return o;
      };
      const sign = dot(cross(x, y), a) < 0 ? 1 : -1;
      for (let i = 0; i < SC; i++) {
        let o;
        if (i < nq) o = bag(qs[i], sign);
        else if (i >= SC - nq) o = bag(qs[SC - 1 - i], -sign);
        else {
          const w = (i - nq) / (mid - 1), ang = -0.1 + (Math.PI + 0.2) * w; // 前から上を回って後ろへ
          o = add(add(c, x, sign * Math.cos(ang) * r), y, -Math.sin(ang) * r);
        }
        net.put(sheet, j, i, o);
      }
    }
    if (crests[key]) {
      // 袖の紋: 肘の少し上の、外の後ろ
      const j = Math.max(1, half - 1), c = c2[j], a = A[j],
        out = unit(flat(rot(B, [s, 0, -0.55]), a)), y = unit(flat([0, 1, 0], out)), xx = cross(y, out), p = add(c, out, 0.0725);
      lay(crests[key], [xx[0], y[0], out[0], xx[1], y[1], out[1], xx[2], y[2], out[2]], p);
    }
  }

  set({});
  return { group, body, set, akari, joints, gap, hands, head, h, torso, skirt: 6 * (HR - 1) * HC }; // skirt = 布の網の、先頭の袴の分の頂点の並びの数（点検の道具が使う）
}
// 御殿と登城の人の形（people_shiro_goten_hito.js）が、同じ頭・手・足袋を使う
export { KAMI, SUNK, headOf, kaburu, partOf, rgb, rim, tabi, te };
