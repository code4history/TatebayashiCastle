// ふつうのスズメ（Passer montanus）。
// 頭から腰までをひとつながりの連続面（SkinnedMesh）で作り、尾羽・左右の翼と合わせて 4 メッシュ・2 材料にまとめる。
// 9 羽でジオメトリと材料を使い回し、乱数や時刻は一切使わない。
//
// 座標は three の局所座標（x = 左右〔+x が左〕、y = 上、z = 前〔顔が +z〕）。原点は足もとの地面。
// size = 1 で実物の大きさ（全長 約 14.5 cm、翼を開いた幅 約 22 cm）。
import * as THREE from 'three';

import { clamp, clamp01, lerp, sm } from '../legend_core.js';

const TAU = Math.PI * 2;
const SIDES = [-1, 1];

// スズメの配色（頂点色）
const COL = {
  crown: 0x6f391f, // 頭の上の栗色
  crownDark: 0x5c2e18, // 頭頂の深み
  cheek: 0xebe3d3, // 白いほお
  spot: 0x1a1513, // ほおの黒い斑・目先・のど
  collar: 0xdad1c0, // 首のうしろの白っぽい輪
  back: 0x8e643a, // 背の茶
  backStripe: 0x2c2017, // 背の黒い縦筋
  rump: 0x85735e, // 腰の灰みの茶
  breast: 0xc9beac, // 胸の灰みがかった薄茶
  belly: 0xded6c6, // 腹の下の白っぽい色
  beak: 0x211d1b, // 黒いくちばし
  eye: 0x100e0d, // 黒い目
  glint: 0xf7f5ef, // 目の白い光
  leg: 0xa68066, // 細い薄茶の足
  tail: 0x473425, // 焦げ茶の尾
  tailEdge: 0x6d5238, // 尾の淡い縁
  flightDark: 0x33251c, // 風切羽の黒褐色
  flightMid: 0x563c27, // 風切羽の茶褐色
  flightEdge: 0xa2794c, // 風切羽の茶の縁
  covert: 0x7b4c2a, // 雨覆いの茶
  covertDark: 0x3b281c, // 雨覆いの暗い芯
  wingBar: 0xebe3d1, // 翼の細い白い帯（2 本）
};

/** 頂点色とスキニング情報（4 ボーンまで）を貯めて BufferGeometry を作る道具。 */
class SkinBuilder {
  constructor() {
    this.pos = [];
    this.col = [];
    this.idx = [];
    this.skinIndex = [];
    this.skinWeight = [];
    this.joins = [];
    this._c = new THREE.Color();
  }

  /** 頂点を 1 つ足す。w は [[boneIndex, weight], …]（未指定ならボーン 0 を 1.0）。 */
  vert(p, hex, light = 1, w = [[0, 1]]) {
    const c = this._c.setHex(hex);
    this.pos.push(p[0], p[1], p[2]);
    this.col.push(c.r * light, c.g * light, c.b * light);
    const bi = [0, 0, 0, 0], bw = [0, 0, 0, 0];
    let sum = 0;
    for (let i = 0; i < Math.min(4, w.length); i++) {
      bi[i] = w[i][0];
      bw[i] = w[i][1];
      sum += w[i][1];
    }
    if (sum > 0) for (let i = 0; i < 4; i++) bw[i] /= sum;
    else bw[0] = 1;
    this.skinIndex.push(...bi);
    this.skinWeight.push(...bw);
    return this.pos.length / 3 - 1;
  }

  tri(a, b, c) {
    this.idx.push(a, b, c);
  }

  /** 細い円柱（足・指用）。a → b へ半径 r0 → r1、分割数 sides。 */
  rod(hex, a, b, r0, r1, sides, w0, w1 = w0, light = 1) {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    if (len < 1e-6) return;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const v = new THREE.Vector3();
    const base = this.pos.length / 3;
    for (let i = 0; i < sides; i++) {
      const ang = (TAU * i) / sides;
      const k = base + i * 2;
      const next = base + ((i + 1) % sides) * 2;
      v.set(Math.sin(ang) * r0, 0, Math.cos(ang) * r0).applyQuaternion(q);
      this.vert([a[0] + v.x, a[1] + v.y, a[2] + v.z], hex, light, w0);
      v.set(Math.sin(ang) * r1, len, Math.cos(ang) * r1).applyQuaternion(q);
      this.vert([a[0] + v.x, a[1] + v.y, a[2] + v.z], hex, light, w1);
      this.tri(k, next, next + 1);
      this.tri(k, next + 1, k + 1);
      if (i > 1) {
        this.tri(base, k, k - 2);
        this.tri(base + 1, k - 1, k + 1);
      }
    }
  }

  /** 楕円体（目など小さな丸い部品）。 */
  oval(hex, cx, cy, cz, rx, ry, rz, segU, segV, w, light = 1) {
    const start = this.pos.length / 3;
    const stride = segU + 1;
    for (let j = 0; j <= segV; j++) {
      const phi = -Math.PI * 0.5 + (Math.PI * j) / segV;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      this.joins.push([start + j * stride, start + j * stride + segU]);
      for (let i = 0; i <= segU; i++) {
        const th = (TAU * i) / segU;
        const k = this.vert(
          [cx + rx * cp * Math.sin(th), cy + ry * sp, cz + rz * cp * Math.cos(th)],
          hex,
          light * (0.94 + 0.08 * sp),
          w,
        );
        if (i && j) {
          this.tri(k - stride - 1, k - stride, k);
          this.tri(k - stride - 1, k, k - 1);
        }
      }
    }
  }

  /** 羽 1 枚（先端が丸くすぼむ薄い帯）。根もと p、向き dir、幅軸 side、法線 up、長さ len、幅 wid。 */
  feather(p, dir, side, up, len, wid, colBase, colTip, w, { droop = 0.002, tipRound = 0.35 } = {}) {
    // 根元(0) → 中(0.52) → 先近く(0.85) → 丸い先(1.0) の 4 段（5 三角形）
    const ts = [0, 0.52, 0.85];
    const ws = [0.36, 0.5, tipRound];
    const cols = [colBase, colBase, colTip];
    const rows = [];
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i], hw = wid * ws[i], d = droop * t * t;
      const cx = p[0] + dir[0] * len * t - up[0] * d;
      const cy = p[1] + dir[1] * len * t - up[1] * d;
      const cz = p[2] + dir[2] * len * t - up[2] * d;
      const l = this.vert([cx - side[0] * hw, cy - side[1] * hw, cz - side[2] * hw], cols[i], 0.96, w);
      const r = this.vert([cx + side[0] * hw, cy + side[1] * hw, cz + side[2] * hw], cols[i], 1.04, w);
      rows.push([l, r]);
    }
    const tip = this.vert(
      [
        p[0] + dir[0] * len - up[0] * droop,
        p[1] + dir[1] * len - up[1] * droop,
        p[2] + dir[2] * len - up[2] * droop,
      ],
      colTip,
      1.02,
      w,
    );
    for (let i = 1; i < rows.length; i++) {
      this.tri(rows[i - 1][0], rows[i - 1][1], rows[i][0]);
      this.tri(rows[i][0], rows[i - 1][1], rows[i][1]);
    }
    const last = rows[rows.length - 1];
    this.tri(last[0], last[1], tip);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndex, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeight, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    // 筒の継ぎ目で法線が割れないように平均する
    const normal = g.getAttribute('normal');
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const [l, r] of this.joins) {
      a.fromBufferAttribute(normal, l).add(b.fromBufferAttribute(normal, r)).normalize();
      normal.setXYZ(l, a.x, a.y, a.z);
      normal.setXYZ(r, a.x, a.y, a.z);
    }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.05, 0), 0.2);
    return g;
  }
}

// ---------------------------------------------------------------- 本体（頭〜首〜胴〜腰・くちばし・目・ほお黒斑・足）
// ボーン番号: 0 = 根元(基準), 1 = 胴体(飛ぶとき少し細くする), 2 = 首・頭, 3 = 右足, 4 = 左足
const BODY_TORSO_POS = [0, 0.052, 0.002];
const BODY_NECK_POS = [0, 0.064, 0.022];
const BODY_LEG_POS = (s) => [0.0115 * s, 0.030, 0.001];

/** 本体ロフトの各頂点（リング番号 j, 周方向角度 a〔0=真上, ±π/2=左右, π=真下〕）の色と明るさを決める。 */
function bodyColor(j, a, i) {
  const aa = Math.abs(a); // 0 = 背中/頭頂, π/2 = 側面/ほお, π = 腹/のど
  if (j === 0) {
    // くちばしのすぐ後ろ: 額は栗色、目先とあごは黒
    if (aa < 0.80) return [COL.crown, 0.96];
    return [COL.spot, 0.95];
  }
  if (j === 1) {
    // 目・額・あご（のどの黒は幅をくちばしの約 1.6 倍に絞る: aa > 2.66）
    if (aa < 0.86) return [COL.crown, 1.0];
    if (aa < 1.18) return [COL.spot, 0.95]; // 目のまわり〜目先
    if (aa < 2.66) return [COL.cheek, 1.02]; // 白いほお
    return [COL.spot, 0.95]; // 小さなのどの黒（あご下）
  }
  if (j === 2) {
    // 頭頂・白いほお・のどの黒（小さな前掛けの下端）
    if (aa < 0.94) return [COL.crown, 1.02];
    if (aa < 2.74) return [COL.cheek, 1.02]; // 白いほお（黒斑は表面に丸いパッチで明瞭に描く）
    return [COL.spot, 0.95]; // 小さなのどの前掛け
  }
  if (j === 3) {
    // 後頭・白いほおの後ろ（のど下はもう胸の薄茶へつながる）
    if (aa < 0.98) return [COL.crownDark, 0.98];
    if (aa < 2.55) return [COL.cheek, 1.0]; // 白いほお
    return [COL.breast, 0.98]; // 胸の上へ自然につながる
  }
  if (j === 4) {
    // 短い首: うしろに白っぽい輪、前は胸の薄茶
    if (aa < 1.48) return [COL.collar, 0.98];
    if (aa < 2.35) return [COL.cheek, 0.95];
    return [COL.breast, 0.98];
  }
  if (j === 5) {
    // 胸の上・肩: 背は茶と黒の縦筋、胸は灰みがかった薄茶
    if (aa < 1.15) return [i % 2 === 0 ? COL.backStripe : COL.back, 0.98];
    if (aa < 1.75) return [COL.back, 0.95];
    return [COL.breast, 0.98];
  }
  // 胴体（j = 6..10）: 背は茶に黒い縦筋、脇〜胸腹は灰薄茶、腹の下は白っぽい
  if (j <= 10) {
    if (aa < 1.08) return [i % 2 === 0 ? COL.backStripe : COL.back, 0.98];
    if (aa < 1.50) return [COL.back, 0.95];
    if (aa < 2.45) return [COL.breast, 0.98];
    return [COL.belly, 0.97];
  }
  // 腰・下尾筒（j = 11..13）: 腰は灰みの茶、下は白っぽい
  if (aa < 1.65) return [COL.rump, 0.96];
  return [COL.belly, 0.94];
}

function buildBodyGeometry() {
  const m = new SkinBuilder();
  // 頭先から尾の付け根まで 14 断面（[y, z, rx, ryTop, ryBot, neckWeight]）
  // 頭を体へ 3.5 mm 沈め、胸と腹を前と下へふくらませて、とまった姿が丸い玉に頭と尾が付いた形になるようにする
  const rings = [
    [0.0752, 0.0492, 0.0074, 0.0064, 0.0064, 1.0], // 0: くちばし付け根
    [0.0768, 0.0422, 0.0146, 0.0112, 0.0118, 1.0], // 1: 目・額
    [0.0770, 0.0332, 0.0176, 0.0130, 0.0146, 1.0], // 2: 頭頂・ほお中央
    [0.0738, 0.0252, 0.0188, 0.0146, 0.0160, 0.95], // 3: 後頭・白いほお
    [0.0672, 0.0222, 0.0205, 0.0168, 0.0185, 0.50], // 4: 短い首（体に埋まりぎみ・白い輪）
    [0.0600, 0.0195, 0.0246, 0.0205, 0.0235, 0.12], // 5: 前に張り出す胸の上
    [0.0550, 0.0115, 0.0278, 0.0228, 0.0272, 0.0], // 6: ふっくらした胸
    [0.0520, 0.0010, 0.0282, 0.0232, 0.0282, 0.0], // 7: 丸い胴の中央（腹が下にふくらむ）
    [0.0505, -0.0098, 0.0262, 0.0218, 0.0255, 0.0], // 8: 腹
    [0.0495, -0.0198, 0.0222, 0.0188, 0.0210, 0.0], // 9: 腹の後ろ
    [0.0485, -0.0288, 0.0168, 0.0148, 0.0155, 0.0], // 10: 腰の前
    [0.0472, -0.0362, 0.0120, 0.0104, 0.0106, 0.0], // 11: 腰
    [0.0460, -0.0416, 0.0078, 0.0068, 0.0068, 0.0], // 12: 尾の付け根
    [0.0452, -0.0445, 0.0036, 0.0032, 0.0032, 0.0], // 13: 尾端の閉じ
  ];

  const segU = 16;
  const stride = segU + 1;
  const start = m.pos.length / 3;
  for (let j = 0; j < rings.length; j++) {
    const [cy, cz, rx, ryT, ryB, nw] = rings[j];
    // 胴体はボーン 1（飛ぶとき少し細くする）、頭部はボーン 2（首・頭）
    const w = nw >= 0.99 ? [[2, 1]] : nw <= 0.01 ? [[1, 1]] : [[2, nw], [1, 1 - nw]];
    m.joins.push([start + j * stride, start + j * stride + segU]);
    for (let i = 0; i <= segU; i++) {
      // a = 0 が真上 (+y)、+π/2 が左 (+x)、±π が真下 (-y)、-π/2 が右 (-x)
      const a = (TAU * i) / segU;
      const sa = Math.sin(a), ca = Math.cos(a);
      const ry = ca >= 0 ? ryT : ryB;
      // 頭頂をわずかに平たく丸くする
      const flat = j <= 3 && ca > 0.35 ? 1 - 0.07 * (ca - 0.35) : 1;
      const x = rx * sa;
      const y = cy + ry * ca * flat;
      // 胸の前へのふくらみを下側（ca < 0）に少し足す
      const chestBulge = j >= 5 && j <= 7 && ca < 0 ? 0.003 * (-ca) : 0;
      const z = cz + (j <= 2 ? 0.0016 * ca : 0) + chestBulge;
      const aNorm = a > Math.PI ? a - TAU : a;
      const [hex, light] = bodyColor(j, aNorm, i);
      const k = m.vert([x, y, z], hex, light, w);
      if (i && j) {
        // 進行方向が +z → -z、周方向が +y → +x → -y → -x なので外側法線の巻き順で張る
        m.tri(k - stride - 1, k - stride, k);
        m.tri(k - stride - 1, k, k - 1);
      }
    }
  }
  // 前端（くちばし裏、+z 法線）と後端（尾の付け根、-z 法線）を外側法線で閉じる
  const capFront = m.vert([0, 0.0752, 0.0510], COL.spot, 0.95, [[2, 1]]);
  for (let i = 0; i < segU; i++) m.tri(capFront, start + i + 1, start + i);
  const lastRow = start + (rings.length - 1) * stride;
  const capBack = m.vert([0, 0.0450, -0.0456], COL.rump, 0.92, [[1, 1]]);
  for (let i = 0; i < segU; i++) m.tri(capBack, lastRow + i, lastRow + i + 1);

  // くちばし: いまの 6 割の長さ（約 8 mm）で付け根を太くした、スズメらしい短く太い円錐
  const headW = [[2, 1]];
  const bSeg = 6;
  const bRings = [
    [0.0754, 0.0480, 0.0053, 0.0056],
    [0.0750, 0.0522, 0.0036, 0.0038],
    [0.0742, 0.0554, 0.0017, 0.0018],
  ];
  const bStart = m.pos.length / 3;
  const bStride = bSeg + 1;
  for (let j = 0; j < bRings.length; j++) {
    const [by, bz, brx, bry] = bRings[j];
    m.joins.push([bStart + j * bStride, bStart + j * bStride + bSeg]);
    for (let i = 0; i <= bSeg; i++) {
      const a = (TAU * i) / bSeg;
      const k = m.vert([brx * Math.sin(a), by + bry * Math.cos(a), bz], COL.beak, 0.96 + 0.06 * Math.cos(a), headW);
      if (i && j) {
        m.tri(k - bStride - 1, k, k - bStride);
        m.tri(k - bStride - 1, k - 1, k);
      }
    }
  }
  const bTip = m.vert([0, 0.0736, 0.0574], COL.beak, 0.94, headW);
  const bLast = bStart + (bRings.length - 1) * bStride;
  for (let i = 0; i < bSeg; i++) m.tri(bLast + i, bTip, bLast + i + 1);

  // 目: 黒い丸い目 + 小さな白い光の点
  for (const s of SIDES) {
    const ex = 0.0138 * s, ey = 0.0792, ez = 0.0422;
    m.oval(COL.eye, ex, ey, ez, 0.0025, 0.0025, 0.0025, 6, 3, headW, 1.0);
    // 白い光の点（目の前上方にそっと置く）
    const gx = ex + 0.0022 * s, gy = ey + 0.0009, gz = ez + 0.0012;
    const g0 = m.vert([gx, gy - 0.0005, gz - 0.0005], COL.glint, 1.08, headW);
    const g1 = m.vert([gx + 0.0003 * s, gy - 0.0005, gz + 0.0006], COL.glint, 1.08, headW);
    const g2 = m.vert([gx + 0.0003 * s, gy + 0.0006, gz + 0.0006], COL.glint, 1.08, headW);
    const g3 = m.vert([gx, gy + 0.0006, gz - 0.0005], COL.glint, 1.08, headW);
    if (s > 0) {
      m.tri(g0, g1, g2);
      m.tri(g0, g2, g3);
    } else {
      m.tri(g0, g2, g1);
      m.tri(g0, g3, g2);
    }

    // ほおの黒い斑: 白いほおの真ん中に、目の約 1.5 倍（半径 3.8 mm）の丸い黒を表面に沿わせてはっきり描く
    const sx = 0.0176 * s, sy = 0.0748, sz = 0.0346;
    const srY = 0.0036, srZ = 0.0038;
    const sc = m.vert([sx + 0.0006 * s, sy, sz], COL.spot, 0.96, headW);
    const rim = [];
    for (let k = 0; k < 6; k++) {
      const a = (TAU * k) / 6;
      // ほおの丸みに沿って外周をわずかに内側へ曲げる
      rim.push(m.vert([sx + 0.0001 * s, sy + srY * Math.sin(a), sz + srZ * Math.cos(a)], COL.spot, 0.96, headW));
    }
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      if (s > 0) m.tri(sc, rim[n], rim[k]);
      else m.tri(sc, rim[k], rim[n]);
    }
  }

  // 足: 細い薄茶。脛 → かかと（逆関節）→ 跗蹠 → 地面に前 3 本・後ろ 1 本の指
  for (let si = 0; si < 2; si++) {
    const s = SIDES[si];
    const legBone = si === 0 ? 3 : 4; // 3 = 右足(-1), 4 = 左足(+1)
    const lw = [[legBone, 1]];
    const hip = [0.0115 * s, 0.030, 0.001];
    const ankle = [0.0122 * s, 0.018, -0.0075]; // 鳥のかかと（後ろ向きに折れる関節）
    const foot = [0.0118 * s, 0.0014, 0.0045]; // 足裏（指の付け根）
    m.rod(COL.leg, hip, ankle, 0.0022, 0.0016, 4, lw, lw, 0.92);
    m.rod(COL.leg, ankle, foot, 0.0015, 0.0013, 4, lw, lw, 1.0);
    const toes = [
      [0, 0.0135], // 中指
      [0.0048 * s, 0.0092], // 外指
      [-0.0042 * s, 0.0092], // 内指
      [0, -0.0090], // 後指
    ];
    for (const [dx, dz] of toes) {
      m.rod(COL.leg, foot, [foot[0] + dx, 0.0008, foot[2] + dz], 0.0010, 0.0005, 4, lw, lw, 0.96);
    }
  }

  return m.geometry();
}

// ---------------------------------------------------------------- 尾羽（DoubleSide、左右 2 ボーンで飛翔時に開く）
// ボーン番号: 0 = 尾の付け根, 1 = 右尾羽, 2 = 左尾羽
const TAIL_POS = [0, 0.0452, -0.041];

function buildTailGeometry() {
  const m = new SkinBuilder();
  // 左右 3 枚ずつ（計 6 枚）の尾羽。中央がわずかに短く、先がわずかにくぼむ（凹尾）。
  for (let si = 0; si < 2; si++) {
    const s = SIDES[si];
    const bIdx = si === 0 ? 1 : 2;
    const w = [[bIdx, 1]];
    for (let k = 0; k < 3; k++) {
      const ang = s * (0.045 + k * 0.085);
      const len = 0.040 + k * 0.0034; // くちばしを短くした分と合わせて全長 約 14.5 cm に揃える
      const dir = [Math.sin(ang), -0.14 + k * 0.01, -Math.cos(ang)];
      const side = [Math.cos(ang), 0, Math.sin(ang)];
      const up = [0, 1, -0.14];
      const ox = s * (0.0018 + k * 0.0022);
      const oy = 0.0012 - k * 0.0006;
      m.feather([ox, oy, 0], dir, side, up, len, 0.0072, COL.tail, k === 2 ? COL.tailEdge : COL.tail, w, {
        droop: 0.0018,
        tipRound: 0.36,
      });
    }
  }
  return m.geometry();
}

// ---------------------------------------------------------------- 翼（片翼 5 ボーンの SkinnedMesh、DoubleSide）
// 局所座標: 原点が肩の付け根（胸の脇の高い所）、+x が翼の先（外）、+y が上、+z が前縁。
// 右翼は親グループの scale.x = -1 で鏡映してジオメトリを共有する。
//
// ボーン構成（b0 を親に、羽の層ごとに扇を閉じる動きができる配置）:
//   0 = 肩・小雨覆（翼の軸。閉じたとき体の軸に沿って尾の方へ寝る）
//   1 = 次列風切 6 枚 + 大雨覆 + 中雨覆（白い 2 本の帯。閉じたとき -Y で尾の方へ寝て、白い帯は肩近くの短い斜めの線になる）
//   2 = 手首・内初列 3 枚 + 初列雨覆 4 枚
//   3 = 中初列 3 枚
//   4 = 外初列 3 枚（閉じたとき腰の上で左右が V の字に寄って尾の付け根に届く）
const WING_ROOT_POS = [0.021, 0.064, 0.015];
const WING_BONES = [
  [0, 0, 0], // 0: 肩
  [0.008, 0.0005, 0.002], // 1: 前腕（次列・雨覆の付け根）
  [0.042, 0.001, 0.003], // 2: 手首（肩から 0.042）
  [0.011, 0, -0.001], // 3: 中初列（手首からの相対位置）
  [0.011, 0, -0.002], // 4: 外初列（中初列からの相対位置）
];

function buildWingGeometry() {
  const m = new SkinBuilder();
  const up = [0, 1, 0];

  /** 角度 a（ラジアン。0 = 真後ろ -z、π/2 = 真外 +x）へ伸びる羽を足す。 */
  const addFeather = (p, ang, len, wid, colBase, colTip, boneIdx, { droop = 0.0025, lift = 0, tipRound = 0.32 } = {}) => {
    const dir = [Math.sin(ang), lift, -Math.cos(ang)];
    const side = [Math.cos(ang), 0, Math.sin(ang)];
    m.feather(p, dir, side, up, len, wid, colBase, colTip, [[boneIdx, 1]], { droop, tipRound });
  };

  // ---- 次列風切（6 枚。b1 に所属）
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x = lerp(0.006, 0.040, t);
    const z = lerp(0.002, 0.004, t);
    const ang = lerp(0.08, 0.28, t);
    const len = lerp(0.032, 0.037, Math.sin(t * Math.PI * 0.7 + 0.3));
    addFeather([x, -0.0012 - i * 0.00015, z], ang, len, 0.0078, COL.flightDark, i % 2 ? COL.flightEdge : COL.flightMid, 1, {
      droop: 0.0028,
      tipRound: 0.38,
    });
  }

  // ---- 初列風切（9 枚。内側 3 枚 = b2、中 3 枚 = b3、外側 3 枚 = b4）
  // 先は丸みのある短い翼。開いたとき 1 枚ずつ分かれて見える。
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const boneIdx = i < 3 ? 2 : i < 6 ? 3 : 4;
    const x = lerp(0.042, 0.064, t);
    const z = lerp(0.0035, 0.0005, t);
    const ang = lerp(0.36, 1.34, t);
    const curve = Math.sin((0.25 + 0.68 * t) * Math.PI);
    const len = 0.032 + 0.0115 * curve - (i === 8 ? 0.004 : 0);
    const wid = lerp(0.0066, 0.0048, t);
    addFeather([x, -0.0015 + i * 0.00018, z], ang, len, wid, COL.flightDark, i % 2 ? COL.flightEdge : COL.flightMid, boneIdx, {
      droop: 0.0032,
      tipRound: 0.26,
    });
  }

  // ---- 大雨覆（5 枚、b1）: 先端に 2 本目の細い白い帯
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const x = lerp(0.006, 0.039, t);
    addFeather([x, 0.0008, 0.0055], lerp(0.10, 0.28, t), 0.020, 0.0086, COL.covert, COL.wingBar, 1, {
      droop: 0.0015,
      tipRound: 0.44,
    });
  }

  // ---- 中雨覆（5 枚、b1）: 先端に 1 本目の明瞭な白い帯
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const x = lerp(0.005, 0.038, t);
    addFeather([x, 0.0022, 0.0080], lerp(0.12, 0.28, t), 0.0125, 0.0086, COL.covertDark, COL.wingBar, 1, {
      droop: 0.001,
      tipRound: 0.46,
    });
  }

  // ---- 小雨覆・肩の前縁（4 枚、b1）: 肩の丸みと厚みを作る
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const x = lerp(0.004, 0.034, t);
    addFeather([x, 0.0030, 0.0092], lerp(0.10, 0.26, t), 0.0082, 0.0092, COL.covert, COL.crown, 1, {
      droop: 0.0005,
      tipRound: 0.48,
    });
  }

  // ---- 初列雨覆（4 枚、b2）: 手首の外側前縁を覆う
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const x = lerp(0.042, 0.056, t);
    addFeather([x, 0.0014, 0.0050 - t * 0.002], lerp(0.40, 1.05, t), lerp(0.017, 0.012, t), 0.0070, COL.covertDark, COL.covert, 2, {
      droop: 0.0015,
      tipRound: 0.36,
    });
  }

  return m.geometry();
}

// ---------------------------------------------------------------- 共有アセット（9 羽で使い回す）
let SHARED = null;
function sharedAssets() {
  if (SHARED) return SHARED;
  const matBody = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide });
  const matFeather = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  SHARED = {
    bodyGeo: buildBodyGeometry(),
    tailGeo: buildTailGeometry(),
    wingGeo: buildWingGeometry(),
    matBody,
    matFeather,
  };
  return SHARED;
}

/**
 * 雀を作る。座標原点は足もとの地面、前が +z、上が +y。size = 1 で実寸（全長 約 14.5 cm・翼開長 約 22 cm）。
 * 返り値: { group, wings, set({ open, flap, peck, pitch, roll, look, tilt, tail, crouch, legs }) }
 */
export function makeSuzume(size = 1.35) {
  const { bodyGeo, tailGeo, wingGeo, matBody, matFeather } = sharedAssets();
  const group = new THREE.Group();
  const pivot = new THREE.Group(); // 全体の傾き（peck / pitch / roll / crouch の沈み）
  group.add(pivot);

  // ---- 本体（SkinnedMesh: 0=基準, 1=胴体, 2=首・頭, 3=右足, 4=左足）
  const bodyRoot = new THREE.Bone();
  const torsoBone = new THREE.Bone();
  torsoBone.position.set(...BODY_TORSO_POS);
  const neckBone = new THREE.Bone();
  neckBone.position.set(...BODY_NECK_POS);
  const legR = new THREE.Bone();
  legR.position.set(...BODY_LEG_POS(-1));
  const legL = new THREE.Bone();
  legL.position.set(...BODY_LEG_POS(1));
  bodyRoot.add(torsoBone, neckBone, legR, legL);

  const bodyMesh = new THREE.SkinnedMesh(bodyGeo, matBody);
  bodyMesh.castShadow = true;
  bodyMesh.frustumCulled = false;
  bodyMesh.add(bodyRoot);
  bodyMesh.bind(new THREE.Skeleton([bodyRoot, torsoBone, neckBone, legR, legL]));
  pivot.add(bodyMesh);

  // ---- 尾羽（SkinnedMesh: 0=付け根, 1=右尾, 2=左尾）
  const tailMount = new THREE.Group();
  tailMount.position.set(...TAIL_POS);
  const tailRoot = new THREE.Bone();
  const tailR = new THREE.Bone();
  const tailL = new THREE.Bone();
  tailRoot.add(tailR, tailL);
  const tailMesh = new THREE.SkinnedMesh(tailGeo, matFeather);
  tailMesh.castShadow = true;
  tailMesh.frustumCulled = false;
  tailMesh.add(tailRoot);
  tailMesh.bind(new THREE.Skeleton([tailRoot, tailR, tailL]));
  tailMount.add(tailMesh);
  pivot.add(tailMount);

  // ---- 左右の翼（各 5 ボーンの SkinnedMesh）
  // wings は [右翼(-1), 左翼(+1)] の順（既存の rigen.js と同じ）
  const wingRigs = SIDES.map((s) => {
    const mount = new THREE.Group();
    mount.position.set(WING_ROOT_POS[0] * s, WING_ROOT_POS[1], WING_ROOT_POS[2]);
    const mirror = new THREE.Group();
    mirror.scale.x = s;
    mount.add(mirror);

    const bones = WING_BONES.map(([x, y, z]) => {
      const b = new THREE.Bone();
      b.position.set(x, y, z);
      return b;
    });
    // b0 の下に b1（次列・雨覆）と b2（手首・内初列）を独立にぶら下げ、b2 → b3 → b4 と継ぐ
    bones[0].add(bones[1], bones[2]);
    bones[2].add(bones[3]);
    bones[3].add(bones[4]);

    const mesh = new THREE.SkinnedMesh(wingGeo, matFeather);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones));
    mirror.add(mesh);
    pivot.add(mount);
    return { mount, bones, s };
  });

  group.scale.setScalar(size);

  function set({
    open = 0,
    flap = 0,
    peck = 0,
    pitch = 0,
    roll = 0,
    look = 0,
    tilt = 0,
    tail = 0,
    crouch = 0,
    legs,
  } = {}) {
    const op = clamp01(open);
    const opS = sm(op);
    const fold = 1 - opS;
    const pk = clamp01(peck);
    const cr = clamp01(crouch);
    const lg = legs === undefined ? sm((op - 0.15) / 0.45) : clamp01(legs);
    const fl = clamp(flap, -1.2, 1.2);

    // ---- 胴体の丸み: とまっているときはふっくら丸く、飛ぶときは少し引き締めて細くする
    torsoBone.scale.set(lerp(1.0, 0.88, opS), lerp(1.0, 0.87, opS), lerp(1.0, 1.05, opS));

    // ---- 全体の傾きと位置（足もと y = 0 を基準に、ついばみとかがみで体を沈める）
    // ついばみ (peck = 1): 足が地面に立ったまま体を前へ倒し、首を前下へ伸ばしてくちばしの先端が地面 (y ≈ 0.004) に届く
    const bodyPitch = 0.70 * pk + 0.16 * cr - pitch;
    pivot.rotation.set(bodyPitch, 0, roll, 'YXZ');
    pivot.position.set(0, -0.006 * cr - 0.008 * pk, 0.004 * pk);

    // ---- 首と頭（look: 左右, tilt: かしげ, peck: 前下へ伸ばす, open: 飛翔時は少し前へ伸ばす）
    neckBone.rotation.set(0.38 * pk - 0.10 * cr, look, tilt, 'YXZ');
    neckBone.position.set(
      BODY_NECK_POS[0],
      BODY_NECK_POS[1] - 0.002 * pk + 0.0015 * opS,
      BODY_NECK_POS[2] + 0.004 * pk + 0.003 * opS,
    );

    // ---- 足（飛ぶときは後ろ上へたたんで腹の下に収める。ついばみ時は体を倒す分を逆回転で打ち消して接地を保つ）
    const legFold = 1.48 * lg;
    const legCounter = -bodyPitch * (1 - lg);
    for (const [b, s] of [[legR, -1], [legL, 1]]) {
      b.rotation.set(legFold + legCounter, 0, -0.08 * s * lg, 'XYZ');
      b.position.set(
        BODY_LEG_POS(s)[0] * (1 - 0.25 * lg),
        BODY_LEG_POS(s)[1] + 0.009 * lg + 0.004 * pk * (1 - lg),
        BODY_LEG_POS(s)[2] - 0.006 * lg - 0.002 * pk * (1 - lg),
      );
    }

    // ---- 尾羽（振る + 飛ぶときに少し扇状に開く + ついばみ時はバランスで少し上げる）
    const spread = 0.24 * opS;
    tailRoot.rotation.set(tail + 0.16 * pk - 0.08 * op, 0, 0, 'XYZ');
    tailR.rotation.set(0, -spread, 0);
    tailL.rotation.set(0, spread, 0);

    // ---- 左右の翼
    // 閉じた状態 (op = 0):
    //   体の外側の表面（脇腹の上半分 y ≈ 0.047..0.068）に沿うように、
    //   b0 (YZX 順) で翼軸 (+x) を肩（胸の脇の高い所）から腰の上・尾の付け根へ斜め後ろ下がりに寝かせる。
    //   b1（雨覆い・次列）は肩の近くで短い斜めの白い 2 本帯を作りつつ後ろへ流し、
    //   b2..b4（初列）は腰の上で左右が V の字に寄って尾の付け根（z ≈ -0.044）に届く細長い木の葉型にする。
    // open 0 → 1: 寝た形から手首が前・横へ張り出し、羽の先が横へ回りながら扇に開く（半開きも垂れ下がらない）。
    const upstroke = Math.max(0, fl); // 打ち上げ（> 0）: 羽の間を少し開き、手首を少し折る
    const downstroke = Math.max(0, -fl); // 打ち下ろし（< 0）: 羽が閉じて上向きにしなる

    for (const { mount, bones, s } of wingRigs) {
      // 閉じたときは胸の脇の高い所（胴体表面の外側 x ≈ 0.025, y ≈ 0.065, z ≈ +0.013）にすっと寄せる
      mount.position.set(
        WING_ROOT_POS[0] * s * lerp(1.18, 0.90, opS),
        WING_ROOT_POS[1] + 0.001 * fold,
        WING_ROOT_POS[2] - 0.002 * fold,
      );

      // b0: 翼の軸（YZX 順: X で上面の傾き → Z で上下角 → Y で後ろへの寝かせ）
      // 閉じたとき: Y=+1.62（肩から胴体中央の外側を沿って後ろへ寝る）, Z=-0.26（尾の付け根へなだらかに下がる）, X=+1.16（上面が外側やや上）
      // 半開き (0.5): 垂れ下がらず横へ張り出す
      const shoulderY = lerp(1.62, -0.04, opS) + 0.14 * upstroke * opS;
      const shoulderZ = lerp(-0.26, fl * 0.85, opS);
      const shoulderX = lerp(1.16, -0.08 + 0.20 * downstroke - 0.16 * upstroke, opS);
      bones[0].rotation.set(shoulderX, shoulderY, shoulderZ, 'YZX');

      // b1: 次列風切 + 雨覆い
      // 閉じたときは -0.44 だけ寝かせて、白い 2 本の帯を肩近くの短い斜めの線にし、羽先を尾へ流す
      bones[1].position.set(
        WING_BONES[1][0] * lerp(0.55, 1.0, opS),
        WING_BONES[1][1] + 0.003 * fold,
        WING_BONES[1][2] - 0.004 * fold,
      );
      bones[1].rotation.set(
        lerp(0.16, 0.0, opS),
        lerp(-0.44, 0.0, opS),
        lerp(-0.14, -0.14 * upstroke + 0.12 * downstroke, opS),
        'YXZ',
      );
      // 閉じたときは雨覆い・次列の幅（z 方向）を薄く締めて脇腹の上半分だけをおおう木の葉型にする
      bones[1].scale.set(lerp(0.72, 1.0, opS), 1, lerp(0.46, 1.0, opS));

      // b2: 手首・内初列（胴体の丸みに沿って腰の上へ V の字に絞り、尾の付け根へ届かせる）
      bones[2].position.set(
        WING_BONES[2][0] * lerp(0.60, 1.0, opS),
        WING_BONES[2][1] + 0.001 * fold,
        WING_BONES[2][2] - 0.004 * fold,
      );
      bones[2].rotation.set(
        lerp(0.10, 0.16 * upstroke - 0.06 * downstroke, opS),
        lerp(-0.32, 0.0, opS) + 0.22 * upstroke * opS,
        lerp(-0.36, -0.22 * upstroke + 0.18 * downstroke, opS),
        'YXZ',
      );
      bones[2].scale.set(lerp(0.96, 1.0, opS), 1, lerp(0.46, 1.0, opS));

      // b3: 中初列（腰の上で細く絞って尾の付け根へ揃える）
      bones[3].position.set(
        WING_BONES[3][0] * lerp(0.72, 1.0, opS),
        WING_BONES[3][1],
        WING_BONES[3][2],
      );
      bones[3].rotation.set(
        lerp(0.06, 0.20 * upstroke - 0.04 * downstroke, opS),
        lerp(0.28, 0.0, opS),
        lerp(-0.14, -0.16 * upstroke + 0.16 * downstroke, opS),
        'YXZ',
      );

      // b4: 外初列（翼端が腰の上で左右 V の字に寄って尾の付け根に届く）
      bones[4].position.set(
        WING_BONES[4][0] * lerp(0.72, 1.0, opS),
        WING_BONES[4][1],
        WING_BONES[4][2],
      );
      bones[4].rotation.set(
        lerp(0.06, 0.22 * upstroke - 0.04 * downstroke, opS),
        lerp(0.32, 0.0, opS),
        lerp(-0.10, -0.14 * upstroke + 0.20 * downstroke, opS),
        'YXZ',
      );
    }
  }

  set();
  return { group, wings: wingRigs.map((r) => r.mount), set };
}
