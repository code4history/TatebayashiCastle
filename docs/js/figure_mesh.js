// 人物は足元を原点に、正面を +Z、上を +Y とする。長さは m。
// 衣服の断面、丸い部品、細い紐を同じ頂点色メッシュにまとめる。
import * as THREE from 'three';
import { FABRICS } from './people_roles.js';

const TAU = 2 * Math.PI;
// 布見本（textile）の大きさ。横 1 周が 512 画素、縦は身長 1 の人の 1 m が RISE 画素。柄は 1 段 BAND 画素ずつ、上の白の下に並ぶ。
const WIDE = 512,
  TALL = 4096,
  HEAD = 18,
  BAND = 300,
  RISE = 184;
const white = [0, 5 / TALL];

export class FigureMesh {
  constructor(detail) {
    this.detail = detail;
    this.positions = [];
    this.colors = [];
    this.uv = [];
    this.indices = [];
    this.joins = [];
    this.parts = [];
    this.color = new THREE.Color();
  }

  vertex(p, color, light = 1, uv = white) {
    const c = this.color.setHex(color);
    this.positions.push(...p);
    this.colors.push(c.r * light, c.g * light, c.b * light);
    this.uv.push(...uv);
    return this.positions.length / 3 - 1;
  }

  /** 1 周の角の数。粗い形では半分にする。 */
  around(count) {
    return this.detail ? count : Math.max(6, Math.round(count / 2));
  }

  /** loft の正面の、横 x・高さ y の点の前後の位置。粗い形の平らな面も、そのとおりに追う（面のすぐ前に物を置くため）。 */
  front(rows, count, x, y) {
    const n = this.around(count),
      at = ([, w, d, x0 = 0, z0 = 0]) => {
        const u = Math.min(1, Math.abs(x - x0) / w);
        let i = 0;
        while (i + 2 <= n / 4 && Math.sin((TAU * (i + 1)) / n) < u) i++;
        const [a, b] = [i, i + 1].map((q) => (TAU * q) / n),
          k = Math.min(1, (u - Math.sin(a)) / (Math.sin(b) - Math.sin(a)));
        return z0 + d * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * k);
      };
    let j = 1;
    while (j < rows.length - 1 && rows[j][0] < y) j++;
    const k = Math.max(0, Math.min(1, (y - rows[j - 1][0]) / (rows[j][0] - rows[j - 1][0])));
    return at(rows[j - 1]) * (1 - k) + at(rows[j]) * k;
  }

  // 断面の指定は [高さ, 横半径, 奥行半径, 横ずれ, 前後ずれ, 明るさ]。端は別の法線で閉じる。
  // fabric は柄の段。tint は柄を貼る面だけの頂点の色、gain はその明るさの倍率（people_roles.js の dressOf）。
  loft(color, rows, { count = 12, pleats = 0, fabric = 0, phase = 0, tint = null, gain = 1 } = {}) {
    const n = this.around(count);
    const start = this.positions.length / 3;
    const stride = n + 1;
    for (const [j, [y, w, d, x = 0, z = 0, light = 1]] of rows.entries()) {
      this.joins.push([start + j * stride, start + j * stride + n]);
      for (let i = 0; i <= n; i++) {
        const a = (TAU * i) / n;
        const fold = pleats * Math.cos(a * (count / 2) + phase);
        const uv = fabric ? [i / n, (HEAD + 2.5 + BAND * (fabric - 1) + y * RISE) / TALL] : white;
        const k = this.vertex(
          [x + Math.sin(a) * w * (1 + fold), y, z + Math.cos(a) * d * (1 + fold)],
          fabric ? (tint ?? color) : color,
          light * (1 + fold * 2.5) * (fabric ? gain : 1),
          uv,
        );
        if (i && j) this.indices.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1);
      }
    }
    for (const j of [0, rows.length - 1]) {
      const b = this.positions.length / 3;
      for (let i = 0; i < n; i++) {
        const p = (start + j * stride + i) * 3;
        this.vertex(this.positions.slice(p, p + 3), color, j ? 1 : 0.55);
        if (i >= 2) this.indices.push(b, b + i - (j ? 1 : 0), b + i - (j ? 0 : 1));
      }
    }
  }

  oval(color, x, y, z, rx, ry, rz, count = 8) {
    const rows = [];
    for (const t of this.detail ? [-1.48, -0.86, -0.32, 0.32, 0.86, 1.48] : [-1.36, 0, 1.36]) {
      rows.push([y + ry * Math.sin(t), rx * Math.cos(t), rz * Math.cos(t), x, z, 0.93 + Math.sin(t) * 0.12]);
    }
    this.loft(color, rows, { count });
  }

  rod(color, a, b, r, end = r, sides = 6) {
    const axis = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const len = axis.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    const v = new THREE.Vector3();
    const base = this.positions.length / 3;
    for (let i = 0; i < sides; i++) {
      const t = (TAU * i) / sides;
      const k = base + i * 2,
        next = base + ((i + 1) % sides) * 2;
      for (const [h, s] of [
        [0, r],
        [len, end],
      ]) {
        v.set(Math.sin(t) * s, h, Math.cos(t) * s).applyQuaternion(q);
        this.vertex([a[0] + v.x, a[1] + v.y, a[2] + v.z], color);
      }
      this.indices.push(k, next, next + 1, k, next + 1, k + 1);
      if (i > 1) this.indices.push(base, k, k - 2, base + 1, k - 1, k + 1);
    }
  }

  line(color, points, width, sides = 5) {
    for (let i = 1; i < points.length; i++) this.rod(color, points[i - 1], points[i], width, width, sides);
  }

  // 襟などの帯状の面。各段は正面から見て左、右の順に、下の段から並べる。
  strip(color, pairs) {
    for (const [i, [a, b]] of pairs.entries()) {
      const k = this.vertex(a, color);
      this.vertex(b, color);
      if (i) this.indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }

  transform(from, change) {
    for (let i = from; i < this.positions.length; i += 3) {
      const p = this.positions;
      [p[i], p[i + 1], p[i + 2]] = change(p[i], p[i + 1], p[i + 2]);
    }
  }

  // 一続きの頂点を部位ごとに控える。描画は一体のまま、歩行時だけ曲げる。
  part(name, side = 0, rest = 0) {
    this.parts.push({ name, side, rest, start: this.positions.length });
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    // 布の UV の継ぎ目でも肌や衣服の光は途切れない。
    const normal = g.getAttribute('normal');
    const a = new THREE.Vector3(),
      b = new THREE.Vector3();
    for (const [left, right] of this.joins) {
      a.fromBufferAttribute(normal, left).add(b.fromBufferAttribute(normal, right)).normalize();
      for (const i of [left, right]) normal.setXYZ(i, a.x, a.y, a.z);
    }
    g.userData.parts = this.parts;
    g.computeBoundingSphere();
    return g;
  }
}

// 色の番号（sRGB）を、布見本に入れる値（光の量。頂点の色と同じ扱い）にする。
const linear = (hex) =>
  [16, 8, 0].map((sh) => {
    const c = ((hex >> sh) & 255) / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255;
  });
const gray = (v) => [v, v, v];
const wrap = (v, period) => v - Math.floor(v / period) * period;
const near = (v, period) => Math.abs(wrap(v + period / 2, period) - period / 2); // いちばん近い線までの距離

// 麻の葉。正三角形の網（1 辺 a）の辺と、三角形の重心から 3 つの頂点への線。x, y は cm。
function asanoha(x, y, a, w) {
  const h = (a * Math.sqrt(3)) / 2;
  for (const t of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const c = Math.cos(t),
      s = Math.sin(t),
      u = x * c + y * s,
      v = y * c - x * s;
    if (near(v, h) < w / 2) return 1; // 三角形の辺
    // 頂点を通って辺に直交する線。頂点から重心まで（a/√3）だけ引く。
    const m = Math.round(u / (a / 2));
    if (Math.abs(u - (m * a) / 2) < w / 2 && near(v - (m & 1) * h, 2 * h) < a / Math.sqrt(3)) return 1;
  }
  return 0;
}

const cross = (x, y, long, thick) => (Math.abs(x) < thick && Math.abs(y) < long) || (Math.abs(y) < thick && Math.abs(x) < long);

// 柄の段。period は横の繰り返し（画素。512 の約数）、ground と motif は地と柄の色（頂点の色に掛ける。0〜255）、
// cover(i, j, x, y) は柄の濃さ 0〜1（i は横の画素、j は縦の画素を前の作りの 1 m = 92 画素で数えた値、x, y は cm）。
const PATTERNS = {
  shima: { period: 16, ground: gray(248), motif: gray(158), cover: (i) => (i % 16 < 2 ? 1 : i % 16 === 4 ? 0.69 : 0) },
  kasuri: {
    period: 32,
    ground: gray(236),
    motif: gray(120),
    cover: (i, j) => {
      const x = wrap(i + (Math.floor(j / 15) % 2) * 16, 32) - 16,
        y = (wrap(j, 15) - 7) * 2.6;
      return cross(x, y, 7, 2) ? 1 : 0;
    },
  },
  kobana: {
    period: 32,
    ground: gray(236),
    motif: gray(125),
    cover: (i, j) => {
      const x = wrap(i + (Math.floor(j / 15) % 2) * 16, 32) - 16,
        y = (wrap(j, 15) - 7) * 2.6;
      return Math.hypot(x, y) < 6 + 2 * Math.cos(5 * Math.atan2(y, x)) ? 1 : 0;
    },
  },
  // 格子: 6.25 cm おきの縦横の筋
  koshi: {
    period: 32,
    ground: gray(246),
    motif: gray(128),
    cover: (i, j, x, y) => (near(x, 6.25) < 0.42 || near(y, 6.25) < 0.42 ? 1 : 0),
  },
  // 棒縞: 太い縦の縞
  bojima: { period: 32, ground: gray(248), motif: gray(138), cover: (i, j, x) => (wrap(x, 6.25) < 2.7 ? 1 : 0) },
  // 市松: 6.25 cm の石畳
  ichimatsu: {
    period: 64,
    ground: gray(250),
    motif: gray(140),
    cover: (i, j, x, y) => (Math.floor(x / 6.25) + Math.floor(y / 6.25)) & 1,
  },
  // 弁慶格子: 太い縦の帯と横の帯。重なった所が濃い
  benkei: {
    period: 64,
    ground: gray(250),
    motif: gray(96),
    cover: (i, j, x, y) => (wrap(x, 12.5) < 5 ? 0.5 : 0) + (wrap(y, 12.5) < 5 ? 0.5 : 0),
  },
  // 矢絣: 6.25 cm 幅の列ごとに、斜めの羽を互い違いに
  yagasuri: {
    period: 64,
    ground: gray(250),
    motif: gray(132),
    cover: (i, j, x, y) => {
      const col = Math.floor(x / 6.25),
        dx = Math.abs(wrap(x, 6.25) - 3.125);
      if (dx < 0.22) return 1;
      return wrap(y + (col & 1 ? 3.6 : 0) + dx * 1.15, 7.2) < 3.6 ? 1 : 0;
    },
  },
  // 小紋: 細かい点（霰）
  komon: {
    period: 8,
    ground: gray(244),
    motif: gray(150),
    cover: (i, j, x, y) => {
      const row = Math.floor(y / 1.5625);
      return Math.hypot(wrap(x + (row & 1) * 0.78, 1.5625) - 0.78, wrap(y, 1.5625) - 0.78) < 0.4 ? 1 : 0;
    },
  },
  // 麻の葉: 地を暗く、線を明るく（頂点の色を gain 倍して、地がもとの色になる）
  asanoha: { period: 64, ground: gray(102), motif: gray(255), cover: (i, j, x, y) => asanoha(x, y, 12.5, 1.0) },
  // 鹿の子: 斜めに並ぶ小さな四角の粒。まん中に地の色が残る
  kanoko: {
    period: 16,
    ground: gray(102),
    motif: gray(255),
    cover: (i, j, x, y) => {
      const row = Math.floor(y / 1.5625),
        u = Math.abs(wrap(x + (row & 1) * 1.5625, 3.125) - 1.5625),
        v = Math.abs(wrap(y, 1.5625) - 0.78);
      return u + v < 0.95 && u + v > 0.3 ? 1 : 0;
    },
  },
  // 紺絣: 紺の地に、白い十字の絣
  konkasuri: {
    period: 64,
    ground: linear(FABRICS.konkasuri.dyed),
    motif: linear(0xe6dfcc),
    cover: (i, j, x, y) => {
      const row = Math.floor(y / 4.6875);
      return cross(wrap(x + (row & 1) * 3.125, 6.25) - 3.125, wrap(y, 4.6875) - 2.34, 1.35, 0.38) ? 1 : 0;
    },
  },
  // 紅の麻の葉: 紅の地に、白い麻の葉
  beniasanoha: {
    period: 64,
    ground: linear(FABRICS.beniasanoha.dyed),
    motif: linear(0xf0e6d2),
    cover: (i, j, x, y) => asanoha(x, y, 12.5, 1.1),
  },
};

// 同じ布見本を全員で使う。柄は people_roles.js の FABRICS の段に並ぶ。無地の部品は端の白を参照する。
// 作るのに時間が掛かり（8 MB の絵）、町の人・伝説の人・的の皮が別々に作っていたので、1 枚を使い回す。
let swatch = null;
export function textile() {
  if (swatch) return swatch;
  const pixels = new Uint8Array(WIDE * TALL * 4).fill(255);
  for (const [name, { band }] of Object.entries(FABRICS)) {
    const p = PATTERNS[name];
    if (!p) continue;
    const top = HEAD + BAND * (band - 1);
    for (let j = 0; j < BAND; j++)
      for (let i = 0; i < p.period; i++) {
        // 縦横 2 つずつの点で濃さを取って、柄の縁をなだらかにする。
        let c = 0;
        for (const a of [0.25, 0.75])
          for (const b of [0.25, 0.75]) c += p.cover(i, (j + b) / 2, ((i + a) * 100) / WIDE, ((j + b) * 100) / RISE) / 4;
        for (let u = i; u < WIDE; u += p.period) {
          const k = ((top + j) * WIDE + u) * 4;
          for (let n = 0; n < 3; n++) pixels[k + n] = Math.round(p.ground[n] + (p.motif[n] - p.ground[n]) * c);
        }
      }
  }
  const tex = new THREE.DataTexture(pixels, WIDE, TALL);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  // 横は 1 周 512 画素と細かいので、離れても縦の柄がつぶれないように、ななめの見え方に合わせて拾う。
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return (swatch = tex);
}
