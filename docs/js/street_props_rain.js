// 雨の日・雪の日の道具と覆い（傘・駕籠と荷車と店先の雨覆い）。
// 単位は m。進行方向 +z、左 +x、上 +y。江戸の絵を手がかりにした演出で、嘉永の館林の資料で確かめたものではない。
import * as T from 'three';
import { Parts, node, wind } from './street_props.js';

const tau = 2 * Math.PI;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

// ---- 共通の色・乱数・テクスチャ補助 ----
const lin = (hex) =>
  [16, 8, 0].map((sh) => {
    const c = ((hex >> sh) & 255) / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255;
  });
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rngOf = (seed) => {
  let s = (seed + 1) >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
};

// 和紙の油紙テクスチャ（u = 周方向 0..1、v = 頭 0 〜 縁 1）。Node でも同じ画素を作る。
const paperCache = new Map();
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
function kasaPaperMap(kind, variant, snowBucket = 0) {
  const key = `${kind}:${variant}:${snowBucket}`;
  if (paperCache.has(key)) return paperCache.get(key);
  const W = 512,
    H = 256;
  const data = new Uint8Array(W * H * 4);

  // 油紙の大きくゆるい色むら（低周波のみ。編み目に見える細かい波や粒ノイズは入れない）
  const lowU1 = Array.from({ length: W }, (_, x) => Math.sin((tau * x) / W + variant * 1.3));
  const lowU2 = Array.from({ length: W }, (_, x) => Math.cos((tau * 2 * x) / W - variant * 0.8));
  const lowU3 = Array.from({ length: W }, (_, x) => Math.sin((tau * 3 * x) / W + variant * 2.1));

  // 配色（番傘: 油紙の白茶〜黄茶＋縁の使い古し・印。蛇の目: 藍/紺/赤茶/深緑の地に白い輪）
  const janomeGrounds = [0x21324e, 0x7b2c27, 0x1e2940, 0x244139, 0x5c2734];
  const banGrounds = [0xdcc692, 0xd4ba80, 0xd8be88, 0xcfb277];
  const banMarks = [0x2a2420, 0x262932, 0x6e3226];
  const groundHex = kind === 'janome' ? janomeGrounds[variant % janomeGrounds.length] : banGrounds[variant % banGrounds.length];
  const cGround = lin(groundHex);
  const cWhite = lin(0xf1e8d4);
  const cSnow = lin(0xf1f5fa);
  const cEdge = lin(kind === 'janome' ? 0x161920 : 0x9b7c4a);
  const cMark = lin(banMarks[variant % banMarks.length]);
  const cCenter = lin(kind === 'janome' ? 0x231d1b : 0x6a4e2f);
  const ribs = kind === 'janome' ? 28 : 24;
  const sn = snowBucket / 5;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    // 油紙の継ぎ目（放射方向 2 か所の薄い重なり段。滑らかで細い線）
    const seam1 = 1 - 0.065 * Math.exp(-(((v - 0.36) / 0.0045) ** 2));
    const seam2 = 1 - 0.065 * Math.exp(-(((v - 0.74) / 0.0045) ** 2));
    const seam = seam1 * seam2;
    // 濡れた薄いつや（肩のあたりの穏やかな光り）
    const sheen = 1 + 0.07 * Math.exp(-(((v - 0.42) / 0.24) ** 2));
    const sv1 = Math.sin(v * Math.PI * 1.4 + variant * 0.7);
    const sv2 = Math.cos(v * Math.PI * 2.1 - variant * 1.1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // 大きくゆるい油の色むら（斑状の柔らかな濃淡だけ）
      const oilTone = 0.032 * lowU1[x] * sv1 + 0.024 * lowU2[x] * sv2 + 0.015 * lowU3[x] * v;
      // 放射の骨の筋: 骨の上（0 と 1 の境界）だけわずかに盛り上がって明るく、そのすぐ際にごく薄い影
      const frac = (u * ribs) % 1;
      const distToRib = Math.min(frac, 1 - frac); // 0 = 骨の真上、0.5 = 骨と骨の中間
      const ribRidge = Math.exp(-((distToRib / 0.042) ** 2));
      const ribEdge = Math.exp(-(((distToRib - 0.075) / 0.035) ** 2));
      const ribShade = 1 + (kind === 'janome' ? 0.06 : 0.055) * ribRidge - 0.025 * ribEdge;

      let col = cGround;
      if (kind === 'janome') {
        // 蛇の目: 中心（頭紙周り）は濃い地色、中ほどに太くくっきりした白い輪が 1 本、外側は広い地色
        if (v < 0.13) {
          col = mix3(cCenter, cGround, smoothstep(0.11, 0.13, v));
        } else if (v > 0.255 && v < 0.525) {
          const edgeFade = smoothstep(0.26, 0.276, v) * (1 - smoothstep(0.504, 0.52, v));
          col = mix3(cGround, cWhite, edgeFade);
        } else if (v > 0.94) {
          // 縁の切り返し（細い締まり）
          col = mix3(cGround, cEdge, smoothstep(0.94, 1.0, v) * 0.55);
        }
      } else {
        // 番傘: 頭紙の際が濃い茶、大きくゆるい油のむら、縁に使い古しの色むら、そして丸・山形・太い線だけの印
        if (v < 0.14) {
          col = mix3(cCenter, cGround, smoothstep(0.07, 0.14, v));
        } else {
          // 縁に向かって使い古しの濃淡・色むら（ゆるい変化）
          const wear = smoothstep(0.7, 1.0, v) * (0.32 + 0.14 * lowU1[x] + 0.08 * lowU2[x]);
          col = mix3(cGround, cEdge, clamp(wear, 0, 0.55));
          // 番傘の印（読める文字・家紋は一切入れない。対向する 2 か所に丸・山形・太い線のいずれか。滑らかな縁）
          const mKind = variant % 3;
          const uMod = ((u * 2) % 1) - 0.5;
          let ink = 0;
          if (mKind === 0) {
            ink = Math.max(
              (1 - smoothstep(0.016, 0.028, Math.abs(v - 0.8))) * 0.78,
              (1 - smoothstep(0.006, 0.014, Math.abs(v - 0.86))) * 0.72,
            );
          } else if (mKind === 1) {
            // 山形（＾）の下に太い横線（記号のみ）
            const ax = Math.abs(uMod) * 3.1;
            const ay = v - 0.51;
            const yama = (1 - smoothstep(0.015, 0.028, Math.abs(ay - ax * 0.56))) * (1 - smoothstep(0.22, 0.26, ax));
            const bar = (1 - smoothstep(0.013, 0.025, Math.abs(v - 0.72))) * (1 - smoothstep(0.21, 0.25, ax));
            const rim = (1 - smoothstep(0.008, 0.016, Math.abs(v - 0.87))) * 0.65;
            ink = Math.max(yama * 0.78, bar * 0.78, rim);
          } else {
            // 二重丸（◎）の印と縁の太い線
            const d = Math.hypot(uMod * 2.5, (v - 0.58) * 1.15);
            const r1 = 1 - smoothstep(0.015, 0.026, Math.abs(d - 0.145));
            const r2 = 1 - smoothstep(0.012, 0.022, Math.abs(d - 0.072));
            const rim = (1 - smoothstep(0.01, 0.02, Math.abs(v - 0.85))) * 0.62;
            ink = Math.max(r1 * 0.78, r2 * 0.78, rim);
          }
          if (ink > 0) col = mix3(col, cMark, ink);
        }
      }

      // ゆるい油の色むら・継ぎ目・つや・骨の盛り上がりの明るさを掛ける（細かいノイズは無し）
      const f = clamp((1 + oilTone) * seam * sheen * ribShade, 0.6, 1.2);
      let shaded = [col[0] * f, col[1] * f, col[2] * f];

      // 雪の日: 頭から肩にかけて、ゆるい濃淡で薄く積もる（縁は雪が滑り落ちて地の色が覗く）
      if (sn > 0) {
        const patch = 0.9 + 0.09 * lowU1[x] + 0.06 * lowU2[x] * sv1;
        const snowCov = clamp(sn * (1 - smoothstep(0.54, 0.96, v) * 0.78) * patch, 0, 0.94);
        shaded = mix3(shaded, cSnow, snowCov);
      }

      const p = (y * W + x) * 4;
      data[p] = clamp(Math.round(shaded[0]), 0, 255);
      data[p + 1] = clamp(Math.round(shaded[1]), 0, 255);
      data[p + 2] = clamp(Math.round(shaded[2]), 0, 255);
      data[p + 3] = 255;
    }
  }

  const tex = new T.DataTexture(data, W, H);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  paperCache.set(key, tex);
  return tex;
}

// 3 点の三角柱側面 1 区間を、頂点配列に直接書き込む（set() で毎回 alloc しないための低コスト関数）。
function writeTriPrism(pos, vOffset, ax, ay, az, bx, by, bz, rA, rB) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  const len = Math.hypot(dx, dy, dz) || 1e-6;
  const ux = dx / len,
    uy = dy / len,
    uz = dz / len;
  // 直交基底 (tx,ty,tz), (nx,ny,nz)
  let tx, ty, tz;
  if (Math.abs(uy) < 0.9) {
    const l = Math.hypot(uz, ux) || 1;
    tx = -uz / l;
    ty = 0;
    tz = ux / l;
  } else {
    const l = Math.hypot(uy, uz) || 1;
    tx = 0;
    ty = uz / l;
    tz = -uy / l;
  }
  const nx = uy * tz - uz * ty,
    ny = uz * tx - ux * tz,
    nz = ux * ty - uy * tx;
  // 3 隅の sin/cos（0, 120, 240度）
  const c0 = 1,
    s0 = 0,
    c1 = -0.5,
    s1 = 0.8660254,
    c2 = -0.5,
    s2 = -0.8660254;
  let o = vOffset * 3;
  // 下端 3 点
  pos[o++] = ax + rA * (c0 * tx + s0 * nx);
  pos[o++] = ay + rA * (c0 * ty + s0 * ny);
  pos[o++] = az + rA * (c0 * tz + s0 * nz);
  pos[o++] = ax + rA * (c1 * tx + s1 * nx);
  pos[o++] = ay + rA * (c1 * ty + s1 * ny);
  pos[o++] = az + rA * (c1 * tz + s1 * nz);
  pos[o++] = ax + rA * (c2 * tx + s2 * nx);
  pos[o++] = ay + rA * (c2 * ty + s2 * ny);
  pos[o++] = az + rA * (c2 * tz + s2 * nz);
  // 上端 3 点
  pos[o++] = bx + rB * (c0 * tx + s0 * nx);
  pos[o++] = by + rB * (c0 * ty + s0 * ny);
  pos[o++] = bz + rB * (c0 * tz + s0 * nz);
  pos[o++] = bx + rB * (c1 * tx + s1 * nx);
  pos[o++] = by + rB * (c1 * ty + s1 * ny);
  pos[o++] = bz + rB * (c1 * tz + s1 * nz);
  pos[o++] = bx + rB * (c2 * tx + s2 * nx);
  pos[o++] = by + rB * (c2 * ty + s2 * ny);
  pos[o++] = bz + rB * (c2 * tz + s2 * nz);
}

// 薄い帯（糸かがり・遠景の骨）を頂点配列に直接書き込む（4 頂点・2 三角形）。
function writeRibbon(pos, vOffset, ax, ay, az, bx, by, bz, halfW) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  // 傘軸 (0,1,0) と平行でないなら、半径方向と直交させるため Y 方向に幅を取る
  const len = Math.hypot(dx, dz);
  let wx, wy, wz;
  if (len > 1e-4) {
    // 横幅を上下(Y)と少し接線方向に取る
    wx = 0;
    wy = halfW;
    wz = 0;
  } else {
    wx = halfW;
    wy = 0;
    wz = 0;
  }
  let o = vOffset * 3;
  pos[o++] = ax - wx;
  pos[o++] = ay - wy;
  pos[o++] = az - wz;
  pos[o++] = ax + wx;
  pos[o++] = ay + wy;
  pos[o++] = az + wz;
  pos[o++] = bx + wx;
  pos[o++] = by + wy;
  pos[o++] = bz + wz;
  pos[o++] = bx - wx;
  pos[o++] = by - wy;
  pos[o++] = bz - wz;
}

/**
 * 和傘（番傘 'ban'・蛇の目傘 'janome'）。
 * 原点は握る所（柄の下端から 0.12 m 上）、軸は +y（上が傘）。
 * set({ open, snow }) は形を作り直さず、親骨・受け骨・糸・下ろくろ・紙の頂点だけを動かす。
 */
export function makeKasa({ kind = 'ban', seed = 0, detail = true } = {}) {
  const isJanome = kind === 'janome';
  const k = isJanome ? 'janome' : 'ban';
  const group = node();
  const variant = ((seed | 0) % 12 + 12) % 12;

  // 寸法（江戸東京博物館の所蔵法量と和傘の規格に照らした値。単位 m）
  // 番傘: 差し渡し約 1.16 m・全長約 0.86 m。蛇の目: 差し渡し約 1.08 m・全長約 0.83 m。
  const yHandleBot = -0.12;
  const yTop = isJanome ? 0.67 : 0.695;
  const headTip = yTop + (isJanome ? 0.042 : 0.048);
  const ribLen = isJanome ? 0.555 : 0.595; // 親骨長
  const strutAttach = 0.44; // 受け骨が親骨に付く割合
  const strutLen = isJanome ? 0.27 : 0.295; // 受け骨長
  const rTop = isJanome ? 0.015 : 0.019; // 頭ろくろ半径
  const rBot = isJanome ? 0.017 : 0.021; // 下ろくろ半径
  const rShaft = isJanome ? 0.0075 : 0.01; // 竹柄半径
  const ribCount = detail ? (isJanome ? 28 : 24) : isJanome ? 12 : 10;

  // 色
  const shaftCol = isJanome ? 0x30231b : 0xa98d4f;
  const nodeCol = isJanome ? 0x201712 : 0x7a6133;
  const gripWrapCol = isJanome ? 0x221a16 : 0x866939;
  const hubCol = isJanome ? 0x261d19 : 0x61442a;
  const capCol = isJanome ? 0x221b1a : 0x5c3c24;
  const ribCol = isJanome ? 0x7c5f34 : 0x9b7e46;
  const strutCol = isJanome ? 0x6b4e2b : 0x8a6d3c;
  const threadColors = isJanome ? [0xb53c2f, 0xeae0c8, 0x2a3f62] : [0x82673d];

  // ---- 1. 固定部品: 竹の柄・節・手元・はじき・頭ろくろ・頭紙・掛け紐 ----
  const shaft = new Parts(detail, seed);
  // 手元（太め）と竹の柄
  const sSides = detail ? 8 : 4;
  shaft.rod(gripWrapCol, [0, yHandleBot, 0], [0, 0.035, 0], rShaft * 1.28, rShaft * 1.15, sSides);
  shaft.rod(shaftCol, [0, 0.03, 0], [0, yTop, 0], rShaft, rShaft * 0.92, sSides);
  if (detail) {
    // 竹の節（手元付近・中ほど・上）
    for (const ny of [0.02, 0.24, 0.48]) {
      shaft.rod(nodeCol, [0, ny - 0.004, 0], [0, ny + 0.004, 0], rShaft * 1.18, rShaft * 1.18, 6);
    }
    // 手元底の留め具と掛け紐の小さな輪
    shaft.rod(hubCol, [0, yHandleBot - 0.005, 0], [0, yHandleBot + 0.008, 0], rShaft * 1.32, rShaft * 1.32, 6);
    // 上はじき（開いた下ろくろを留める竹片）
    shaft.rod(0x9a7d43, [rShaft * 0.7, yTop - 0.255, 0], [rShaft * 1.7, yTop - 0.24, 0], 0.0025, 0.002, 3);
  }
  // 頭ろくろ（木製ハブ）
  shaft.rod(hubCol, [0, yTop - 0.024, 0], [0, yTop + 0.006, 0], rTop * 1.05, rTop * 0.95, detail ? 10 : 6);
  // 頭（頭紙を巻いて紐で縛った突き出し＋掛け紐）
  shaft.loft(
    capCol,
    [
      [yTop - 0.004, rTop * 1.65, rTop * 1.65, 0, 0, 0.85],
      [yTop + 0.012, rTop * 1.05, rTop * 1.05, 0, 0, 0.95],
      [yTop + 0.028, rTop * 0.72, rTop * 0.72, 0, 0, 1.0],
      [headTip, rTop * 0.45, rTop * 0.45, 0, 0, 0.92],
    ],
    { count: detail ? 10 : 6 },
  );
  if (detail) {
    // 頭紙の縛り紐とてっぺんの小さな輪紐
    shaft.rod(0x2d241e, [0, yTop + 0.015, 0], [0, yTop + 0.022, 0], rTop * 0.9, rTop * 0.9, 8);
    shaft.line(
      0x3a2f26,
      [
        [-0.006, headTip - 0.002, 0],
        [-0.009, headTip + 0.012, 0],
        [0, headTip + 0.018, 0],
        [0.009, headTip + 0.012, 0],
        [0.006, headTip - 0.002, 0],
      ],
      0.0022,
      3,
    );
  }
  const shaftMesh = shaft.add(group);
  shaftMesh.name = '柄と頭';

  // ---- 2. 下ろくろ（上下にスライド） ----
  const runner = new Parts(detail, seed + 7);
  runner.rod(hubCol, [0, -0.026, 0], [0, 0.022, 0], rBot, rBot * 1.06, detail ? 10 : 6);
  if (detail) {
    // 受け骨を受ける溝の縁
    runner.rod(0x3a2a1e, [0, -0.002, 0], [0, 0.008, 0], rBot * 1.15, rBot * 1.15, 8);
  }
  const runnerMesh = runner.add(group);
  runnerMesh.name = '下ろくろ';

  // ---- 3. 紙の屋根（和紙・開閉と折りひだ・雪） ----
  // 周方向列数: 近景は骨の間に谷頂点を 1 列挟む（2 * ribCount）、遠景は骨のみ（ribCount）
  const cols = detail ? ribCount * 2 : ribCount;
  const rings = detail ? 5 : 3;
  // 放射位置 t（0 = 頭ろくろ縁、1 = 傘の外周縁）。蛇の目の白輪の境界に合わせ、輪が真円に出るようにする
  const ringT = detail ? [0.025, 0.268, 0.512, 0.76, 1.0] : [0.03, 0.51, 1.0];
  const vertCount = (cols + 1) * rings;
  const cPos = new Float32Array(vertCount * 3);
  const cCol = new Float32Array(vertCount * 3);
  const cBaseCol = new Float32Array(vertCount * 3);
  const cUv = new Float32Array(vertCount * 2);
  const cIdx = [];
  const cTmp = new T.Color();
  for (let r = 0; r < rings; r++) {
    const t = ringT[r];
    for (let c = 0; c <= cols; c++) {
      const vi = r * (cols + 1) + c;
      cUv[vi * 2] = c / cols;
      cUv[vi * 2 + 1] = t;
      // 骨の上だけわずかに明るく、骨と骨の間は平らでなめらかな油紙にする（格子ムラは入れない）
      const isValley = detail && c % 2 === 1;
      const shade = isValley ? 0.98 : 1.03;
      cBaseCol[vi * 3] = shade;
      cBaseCol[vi * 3 + 1] = shade;
      cBaseCol[vi * 3 + 2] = shade;
      cCol[vi * 3] = shade;
      cCol[vi * 3 + 1] = shade;
      cCol[vi * 3 + 2] = shade;
      if (r > 0 && c > 0) {
        const a = (r - 1) * (cols + 1) + (c - 1);
        const b = a + 1;
        const d = vi;
        const e = vi - 1;
        // 骨を挟んで左右対称に対角線を取り、半開きでも放射の折りひだがねじれないようにする
        if (c % 2 === 1) cIdx.push(a, e, d, a, d, b);
        else cIdx.push(a, e, b, b, e, d);
      }
    }
  }
  const canopyGeo = new T.BufferGeometry();
  const canopyPosAttr = new T.BufferAttribute(cPos, 3);
  const canopyColAttr = new T.BufferAttribute(cCol, 3);
  canopyPosAttr.setUsage(T.DynamicDrawUsage);
  canopyGeo.setAttribute('position', canopyPosAttr);
  canopyGeo.setAttribute('color', canopyColAttr);
  canopyGeo.setAttribute('uv', new T.BufferAttribute(cUv, 2));
  canopyGeo.setIndex(cIdx);
  const canopyMat = new T.MeshLambertMaterial({
    map: kasaPaperMap(k, variant),
    vertexColors: true,
    side: T.DoubleSide,
  });
  const canopyMesh = new T.Mesh(canopyGeo, canopyMat);
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = false; // 薄い両面の傘紙へのセルフシャドウ縞（アクネ）を防ぐ
  canopyMesh.name = '傘紙';
  group.add(canopyMesh);

  // ---- 4. 動的骨組み（親骨・受け骨・飾り糸を 1 つの BufferGeometry にまとめる） ----
  // 近景: 各親骨は 2 段の三角柱 (2 * 6 頂点, 2 * 6 三角形) + 受け骨 1 段の三角柱 (6 頂点, 6 三角形) + 糸かがり帯 (bandCount * 4 頂点, bandCount * 2 三角形)
  // 遠景: 各親骨は 1 段の帯 (4 頂点, 2 三角形) + 受け骨は 1 本おき帯 (4 頂点, 2 三角形)
  const threadBands = detail ? (isJanome ? 3 : 1) : 0;
  const strutStep = detail ? 1 : 2;
  const strutCount = Math.ceil(ribCount / strutStep);
  const vPerRib = detail ? 12 : 4;
  const vPerStrut = detail ? 6 : 4;
  const vThreads = threadBands * ribCount * 4;
  const totalBoneVerts = ribCount * vPerRib + strutCount * vPerStrut + vThreads;
  const bPos = new Float32Array(totalBoneVerts * 3);
  const bCol = new Float32Array(totalBoneVerts * 3);
  const bIdx = [];

  const fillCol = (vStart, count, hex, factor = 1) => {
    cTmp.setHex(hex);
    for (let i = 0; i < count; i++) {
      const o = (vStart + i) * 3;
      bCol[o] = cTmp.r * factor;
      bCol[o + 1] = cTmp.g * factor;
      bCol[o + 2] = cTmp.b * factor;
    }
  };
  const pushTriPrismIdx = (base) => {
    for (let i = 0; i < 3; i++) {
      const n = (i + 1) % 3;
      bIdx.push(base + i, base + n, base + 3 + n, base + i, base + 3 + n, base + 3 + i);
    }
  };
  const pushRibbonIdx = (base) => {
    bIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  let vCursor = 0;
  const ribStartV = vCursor;
  for (let i = 0; i < ribCount; i++) {
    const shade = 0.92 + 0.14 * ((i * 7) % 5) / 4;
    if (detail) {
      pushTriPrismIdx(vCursor);
      fillCol(vCursor, 6, ribCol, shade);
      vCursor += 6;
      pushTriPrismIdx(vCursor);
      fillCol(vCursor, 6, ribCol, shade * 0.95);
      vCursor += 6;
    } else {
      pushRibbonIdx(vCursor);
      fillCol(vCursor, 4, ribCol, shade);
      vCursor += 4;
    }
  }
  const strutStartV = vCursor;
  for (let i = 0; i < strutCount; i++) {
    const shade = 0.9 + 0.14 * ((i * 5) % 4) / 3;
    if (detail) {
      pushTriPrismIdx(vCursor);
      fillCol(vCursor, 6, strutCol, shade);
      vCursor += 6;
    } else {
      pushRibbonIdx(vCursor);
      fillCol(vCursor, 4, strutCol, shade);
      vCursor += 4;
    }
  }
  const threadStartV = vCursor;
  for (let b = 0; b < threadBands; b++) {
    const colHex = threadColors[b % threadColors.length];
    for (let i = 0; i < ribCount; i++) {
      pushRibbonIdx(vCursor);
      fillCol(vCursor, 4, colHex, 1);
      vCursor += 4;
    }
  }

  const boneGeo = new T.BufferGeometry();
  const bonePosAttr = new T.BufferAttribute(bPos, 3);
  bonePosAttr.setUsage(T.DynamicDrawUsage);
  boneGeo.setAttribute('position', bonePosAttr);
  boneGeo.setAttribute('color', new T.BufferAttribute(bCol, 3));
  boneGeo.setIndex(bIdx);
  const boneMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const boneMesh = new T.Mesh(boneGeo, boneMat);
  boneMesh.castShadow = true;
  boneMesh.receiveShadow = false;
  boneMesh.name = '骨と糸';
  group.add(boneMesh);

  // 三角関数キャッシュ（毎フレームの sin/cos を省く）
  const colCos = new Float32Array(cols + 1);
  const colSin = new Float32Array(cols + 1);
  for (let c = 0; c <= cols; c++) {
    const a = (tau * c) / cols;
    colCos[c] = Math.cos(a);
    colSin[c] = Math.sin(a);
  }
  const ribCos = new Float32Array(ribCount);
  const ribSin = new Float32Array(ribCount);
  for (let i = 0; i < ribCount; i++) {
    const a = (tau * i) / ribCount;
    ribCos[i] = Math.cos(a);
    ribSin[i] = Math.sin(a);
  }

  // 親骨の輪郭 (r(t), y(t)) を open に応じて一定長さで求める小テーブル
  const sampleR = new Float32Array(rings);
  const sampleY = new Float32Array(rings);
  const ribThick = isJanome ? 0.0028 : 0.0044;
  const strutThick = isJanome ? 0.0024 : 0.0036;
  let lastOpen = -1;
  let lastSnow = -1;
  let lastSnowBucket = 0;

  // 親骨上の任意位置 t (0..1) での半径・高さを計算（全長が一定になる 2 段折れ＋緩やかなしなり）
  function ribProfile(t, theta, bend) {
    // 0..t を 4 分割して積分することで長さを一定に保つ
    const steps = 4;
    const ds = (ribLen * t) / steps;
    let r = rTop,
      y = yTop;
    for (let s = 0; s < steps; s++) {
      const tm = ((s + 0.5) / steps) * t;
      const ang = theta - bend * tm * tm; // 外側ほど少し下へしなる（theta が小さいほど下向き）
      r += ds * Math.sin(ang);
      y -= ds * Math.cos(ang);
    }
    return [r, y];
  }

  function set({ open = 1, snow = 0 } = {}) {
    const op = clamp(open, 0, 1);
    const sn = clamp(snow, 0, 1);
    const openChanged = op !== lastOpen;
    if (openChanged) {
      lastOpen = op;
      // 開き角: 0 で柄に沿う細い筒 (0.034 rad)、0.5 で半開き (0.72 rad)、1 で全開 (1.27 rad)
      // ※ ribProfile では ang が大きいほど水平に近い。全開時に先端がわずかに下へ反るよう bend > 0
      const theta = 0.034 + op * (isJanome ? 1.258 : 1.248) + 0.12 * op * (1 - op);
      const bend = op * (isJanome ? 0.16 : 0.14);

      for (let r = 0; r < rings; r++) {
        const [rr, yy] = ribProfile(ringT[r], theta, bend);
        sampleR[r] = rr;
        sampleY[r] = yy;
      }
      const [midR, midY] = ribProfile(strutAttach, theta, bend);
      const [tipR, tipY] = [sampleR[rings - 1], sampleY[rings - 1]];

      // 4 節リンク機構で下ろくろの高さを厳密に解く
      const dx = Math.max(0, midR - rBot);
      const dy = Math.sqrt(Math.max(1e-4, strutLen * strutLen - dx * dx));
      const yBot = midY - dy;
      runnerMesh.position.y = yBot;

      // 紙の頂点更新:
      // 全開時は骨と骨の間が完全に平らな油紙（弦の中点、sagY = 0）になり、骨の稜線だけわずかに立って明るく見える。
      // 畳む（open < 1）につれて谷頂点が柄側へ折り込まれ、蛇腹の折りひだになる。
      const fold = (1 - op) ** 1.35;
      const cosHalf = Math.cos(Math.PI / ribCount);
      for (let r = 0; r < rings; r++) {
        const t = ringT[r];
        const baseR = sampleR[r];
        const baseY = sampleY[r];
        // 畳んだときの谷の引き込み（柄の外側には必ず留める）
        const minValleyR = Math.max(rShaft + 0.006, rTop * 0.85);
        const openChordR = baseR * cosHalf;
        const closedValleyR = Math.max(minValleyR, baseR - 0.015 * t - 0.008);
        const valleyR = openChordR * (1 - fold * 0.58) + closedValleyR * (fold * 0.58) - fold * 0.01 * t * (1 - fold);
        const sagY = fold * 0.004 * t;

        for (let c = 0; c <= cols; c++) {
          const vi = r * (cols + 1) + c;
          const isValley = detail && c % 2 === 1;
          const rr = isValley ? Math.max(minValleyR, valleyR) : baseR;
          const yy = isValley ? baseY + 0.003 - sagY : baseY + 0.003;
          const o = vi * 3;
          cPos[o] = rr * colCos[c];
          cPos[o + 1] = yy;
          cPos[o + 2] = rr * colSin[c];
        }
      }
      canopyPosAttr.needsUpdate = true;
      canopyGeo.computeVertexNormals();
      canopyGeo.computeBoundingSphere();

      // 親骨の更新（紙の下側に沿わせる）
      let v = ribStartV;
      for (let i = 0; i < ribCount; i++) {
        const cx = ribCos[i],
          sz = ribSin[i];
        const r0 = rTop,
          y0 = yTop - 0.003;
        const r1 = midR,
          y1 = midY - 0.003;
        const r2 = tipR,
          y2 = tipY - 0.003;
        if (detail) {
          writeTriPrism(bPos, v, r0 * cx, y0, r0 * sz, r1 * cx, y1, r1 * sz, ribThick, ribThick * 0.92);
          v += 6;
          writeTriPrism(bPos, v, r1 * cx, y1, r1 * sz, r2 * cx, y2, r2 * sz, ribThick * 0.92, ribThick * 0.65);
          v += 6;
        } else {
          writeRibbon(bPos, v, r0 * cx, y0, r0 * sz, r2 * cx, y2, r2 * sz, ribThick * 1.4);
          v += 4;
        }
      }

      // 受け骨の更新（下ろくろ → 親骨の中ほど）
      v = strutStartV;
      for (let i = 0; i < ribCount; i += strutStep) {
        const cx = ribCos[i],
          sz = ribSin[i];
        if (detail) {
          writeTriPrism(bPos, v, rBot * cx, yBot, rBot * sz, midR * cx, midY - 0.004, midR * sz, strutThick, strutThick * 0.85);
          v += 6;
        } else {
          writeRibbon(bPos, v, rBot * cx, yBot, rBot * sz, midR * cx, midY - 0.004, midR * sz, strutThick * 1.2);
          v += 4;
        }
      }

      // 糸かがり（受け骨と受け骨の間をつなぐ飾り糸。蛇の目は 3 段の千鳥がけ、番傘は 1 段の留め糸）
      if (threadBands > 0) {
        v = threadStartV;
        const fracs = isJanome ? [0.22, 0.36, 0.5] : [0.34];
        for (let b = 0; b < threadBands; b++) {
          const f0 = fracs[b];
          const f1 = isJanome && b === 1 ? fracs[b] + 0.07 : f0;
          const rA = rBot + (midR - rBot) * f0;
          const yA = yBot + (midY - 0.004 - yBot) * f0;
          const rB = rBot + (midR - rBot) * f1;
          const yB = yBot + (midY - 0.004 - yBot) * f1;
          for (let i = 0; i < ribCount; i++) {
            const j = (i + 1) % ribCount;
            const flip = isJanome && b === 1 && i % 2 === 1;
            const ra = flip ? rB : rA,
              ya = flip ? yB : yA;
            const rb = flip ? rA : rB,
              yb = flip ? yA : yB;
            writeRibbon(bPos, v, ra * ribCos[i], ya, ra * ribSin[i], rb * ribCos[j], yb, rb * ribSin[j], isJanome ? 0.0022 : 0.0018);
            v += 4;
          }
        }
      }

      bonePosAttr.needsUpdate = true;
      boneGeo.computeVertexNormals();
      boneGeo.computeBoundingSphere();
    }

    // 雪の積もり（形を変えず、上向き面の色を白く寄せる）
    if (sn !== lastSnow || openChanged) {
      lastSnow = sn;
      const bucket = Math.round(sn * 5);
      if (bucket !== lastSnowBucket) {
        lastSnowBucket = bucket;
        canopyMat.map = kasaPaperMap(k, variant, bucket);
        canopyMat.needsUpdate = true;
      }
      const norm = canopyGeo.attributes.normal;
      for (let i = 0; i < vertCount; i++) {
        const o = i * 3;
        const ny = norm ? Math.abs(norm.getY(i)) : 0.8;
        const t = cUv[i * 2 + 1];
        const w = sn * clamp((ny - 0.25) / 0.65) * (0.95 - 0.45 * t);
        cCol[o] = cBaseCol[o] * (1 - w) + 0.99 * w;
        cCol[o + 1] = cBaseCol[o + 1] * (1 - w) + 1.0 * w;
        cCol[o + 2] = cBaseCol[o + 2] * (1 - w) + 1.02 * w;
      }
      canopyColAttr.needsUpdate = true;
    }
  }

  set({ open: 1, snow: 0 });
  const radius = rTop + ribLen * Math.sin(isJanome ? 1.24 : 1.23);
  const length = headTip - yHandleBot;
  return { group, set, grip: new T.Vector3(0, 0, 0), radius, length };
}

// ---- 8. 覆い（駕籠・大八車・店先の雨覆い）用の手続きテクスチャ（莚・桐油紙）----
const sheetCache = new Map();

function sheetMap(kind, variant, snowBucket = 0) {
  const key = `${kind}:${variant}:${snowBucket}`;
  if (sheetCache.has(key)) return sheetCache.get(key);
  const W = 256,
    H = 256;
  const data = new Uint8Array(W * H * 4);
  const rand = rngOf((kind === 'mushiro' ? 521 : 809) + variant * 41);
  const sn = snowBucket / 5;
  const cSnow = lin(0xf1f5fa);

  if (kind === 'mushiro') {
    // 藁莚・茣蓙: 横に並ぶ細かい藁の織り目・縦の綴じ縄 5 本・両端の濃い耳縁
    const baseHex = [0xc2a15b, 0xb89650, 0xc7a762, 0xae8d4a][variant % 4];
    const cBase = lin(baseHex);
    const cCord = lin(0x7c5f30);
    const cEdge = lin(0x6e5227);
    const rowTone = Array.from({ length: H }, (_, y) => 0.9 + 0.16 * Math.sin(y * 1.45) + (rand() - 0.5) * 0.08);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      // 横方向の細かい藁の筋（約 64 本）
      const strawRib = 0.92 + 0.14 * Math.sin((y / H) * tau * 42);
      for (let x = 0; x < W; x++) {
        const u = x / W;
        // 縦の綴じ縄（5 本の細い縦筋）
        const cordPos = Math.abs(((u * 5) % 1) - 0.5) * 2;
        const isCord = cordPos > 0.92;
        const isEdge = u < 0.045 || u > 0.955 || v < 0.035 || v > 0.965;
        let col = isEdge ? cEdge : isCord ? cCord : cBase;
        const f = clamp(rowTone[y] * strawRib * (0.96 + 0.08 * Math.sin(u * tau * 6 + v * 4)), 0.65, 1.15);
        let shaded = [col[0] * f, col[1] * f, col[2] * f];
        if (sn > 0) {
          const patch = 0.88 + 0.12 * Math.sin(u * tau * 2 + variant) * Math.cos(v * tau * 2);
          shaded = mix3(shaded, cSnow, clamp(sn * 0.85 * patch, 0, 0.92));
        }
        const p = (y * W + x) * 4;
        data[p] = clamp(Math.round(shaded[0]), 0, 255);
        data[p + 1] = clamp(Math.round(shaded[1]), 0, 255);
        data[p + 2] = clamp(Math.round(shaded[2]), 0, 255);
        data[p + 3] = 255;
      }
    }
  } else {
    // 桐油紙シート: 渋い黄茶／赤茶のなめらかな油紙（大きくゆるい色むら＋貼り継ぎ目＋折れ筋）
    const baseHex = [0xb68d40, 0x9c482e, 0xa87f37, 0x8e3e27][variant % 4];
    const cBase = lin(baseHex);
    const cEdge = lin(variant % 2 === 1 ? 0x5c2617 : 0x765624);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      const seamV = Math.abs(v - 0.33) < 0.008 || Math.abs(v - 0.67) < 0.008 ? 0.91 : 1;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const seamU = Math.abs(u - 0.5) < 0.007 ? 0.92 : 1;
        // 大きくゆるい油の色むら（細かい粒ノイズは入れない）
        const oil = 1 + 0.055 * Math.sin(u * tau + variant) * Math.sin(v * Math.PI * 1.6) + 0.03 * Math.cos(u * tau * 2 - v * tau);
        const rim = u < 0.04 || u > 0.96 || v < 0.04 || v > 0.96 ? 0.45 : 0;
        let col = mix3(cBase, cEdge, rim);
        const f = clamp(oil * seamU * seamV, 0.72, 1.15);
        let shaded = [col[0] * f, col[1] * f, col[2] * f];
        if (sn > 0) {
          const patch = 0.9 + 0.1 * Math.sin(u * tau * 1.5 + variant) * Math.sin(v * Math.PI);
          shaded = mix3(shaded, cSnow, clamp(sn * 0.88 * patch, 0, 0.94));
        }
        const p = (y * W + x) * 4;
        data[p] = clamp(Math.round(shaded[0]), 0, 255);
        data[p + 1] = clamp(Math.round(shaded[1]), 0, 255);
        data[p + 2] = clamp(Math.round(shaded[2]), 0, 255);
        data[p + 3] = 255;
      }
    }
  }

  const tex = new T.DataTexture(data, W, H);
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sheetCache.set(key, tex);
  return tex;
}

// 格子点配列 grid[j][i] = [x, y, z] から、UV 付きの両面シートメッシュ（セルフシャドウ縞防止）を作る補助。
function buildSheetMesh(grid, kind, variant, snowMeshes) {
  const rows = grid.length,
    cols = grid[0].length;
  const pos = [],
    uv = [],
    col = [],
    idx = [];
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1);
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const p = grid[j][i];
      pos.push(p[0], p[1], p[2]);
      uv.push(u, v);
      col.push(1, 1, 1);
      if (j > 0 && i > 0) {
        const a = (j - 1) * cols + (i - 1);
        const b = a + 1;
        const d = j * cols + i;
        const e = d - 1;
        idx.push(a, e, d, a, d, b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    map: sheetMap(kind, variant, 0),
    vertexColors: true,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  if (snowMeshes) snowMeshes.push({ mesh, kind, variant, lastBucket: 0 });
  return mesh;
}

function makeSnowSetter(snowMeshes) {
  return function set({ snow = 0 } = {}) {
    const bucket = Math.round(clamp(snow, 0, 1) * 5);
    for (const item of snowMeshes) {
      if (item.lastBucket === bucket) continue;
      item.lastBucket = bucket;
      item.mesh.material.map = sheetMap(item.kind, item.variant, bucket);
      item.mesh.material.needsUpdate = true;
    }
  };
}

/**
 * 四手駕籠（makeKago）に掛ける桐油紙と茣蓙の雨覆い。
 * 原点は makeKago と同じ籠中心直下の地面。group を駕籠の group（または揺れる body）の子に付ければ合う位置に作る。
 */
export function makeKagoAmaoi({ seed = 0, detail = true } = {}) {
  const group = node();
  const snowMeshes = [];
  const variant = ((seed | 0) % 4 + 4) % 4;
  // makeKago の屋根: x ∈ [-0.436, 0.436], z ∈ [-0.53, 0.53], roof(x) = 1.263 - 0.135 * (x/0.436)^2（棟 1.263 m・軒 1.128 m）
  const roofY = (x) => 1.276 - 0.135 * (x / 0.456) ** 2;

  // 1. 屋根全体を覆う黄茶の桐油紙（前後と左右へわずかに張り出す）
  const nx = detail ? 12 : 6,
    nz = detail ? 6 : 3;
  const roofGrid = [];
  for (let j = 0; j <= nz; j++) {
    const z = -0.56 + (1.12 * j) / nz;
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const x = -0.456 + (0.912 * i) / nx;
      const crease = detail ? 0.005 * Math.sin(z * 11 + i) : 0;
      row.push([x, roofY(x) + crease, z]);
    }
    roofGrid.push(row);
  }
  const roofMesh = buildSheetMesh(roofGrid, 'touyu', variant & ~1, snowMeshes);
  roofMesh.name = '屋根雨覆い';
  group.add(roofMesh);

  // 屋根の中央に重ね掛けした茣蓙（風雨に強い二重掛け）
  const gozaGrid = [];
  const gx = detail ? 8 : 4;
  for (let j = 0; j <= 2; j++) {
    const z = -0.42 + 0.42 * j;
    const row = [];
    for (let i = 0; i <= gx; i++) {
      const x = -0.34 + (0.68 * i) / gx;
      row.push([x, roofY(x) + 0.01, z]);
    }
    gozaGrid.push(row);
  }
  const gozaMesh = buildSheetMesh(gozaGrid, 'mushiro', variant, snowMeshes);
  gozaMesh.name = '屋根茣蓙';
  group.add(gozaMesh);

  // 2. 左右の長い桐油紙の垂れ幕（軒 x = ±0.456, y = 1.141 から y = 0.316 まで垂れ、前下を少し捲り上げて客の気配を残す）
  const sides = [-1, 1];
  for (const s of sides) {
    const pivot = node(group, s * 0.456, 1.141, 0);
    const cols = detail ? 7 : 3,
      rows = detail ? 5 : 2;
    const grid = [];
    for (let j = 0; j <= rows; j++) {
      const v = j / rows; // 0 = 軒、1 = 下端
      const row = [];
      for (let i = 0; i <= cols; i++) {
        const u = i / cols; // 0 = 後 (-0.54)、1 = 前 (+0.54)
        const z = -0.54 + 1.08 * u;
        // 広重『庄野 白雨』のように前下角だけ少し斜めに上がり、下ほどわずかに外へはらむ
        const cutFront = u > 0.65 ? (u - 0.65) * 0.48 * v : 0;
        const drop = -(0.825 - cutFront) * v;
        const billow = s * (0.028 * v + 0.015 * Math.sin(u * Math.PI * 2 + seed) * v);
        row.push([billow, drop, z]);
      }
      grid.push(row);
    }
    const flap = buildSheetMesh(grid, 'touyu', variant & ~1, null);
    flap.name = s > 0 ? '左雨覆い' : '右雨覆い';
    pivot.add(flap);
    wind(group, pivot);
  }

  // 3. 後ろ側（-z）の垂れ幕と、前側（+z）の雨庇（斜め前へ張り出して雨を弾く）
  {
    const backPivot = node(group, 0, 1.156, -0.555);
    const cols = detail ? 6 : 3,
      rows = detail ? 4 : 2;
    const grid = [];
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const row = [];
      for (let i = 0; i <= cols; i++) {
        const x = -0.43 + (0.86 * i) / cols;
        const y = roofY(x) - 1.156 - 0.805 * v;
        row.push([x, y, -0.025 * v]);
      }
      grid.push(row);
    }
    const backFlap = buildSheetMesh(grid, 'touyu', variant & ~1, null);
    backFlap.name = '後雨覆い';
    backPivot.add(backFlap);
  }
  {
    const frontPivot = node(group, 0, 1.156, 0.555);
    const cols = detail ? 6 : 3;
    const grid = [];
    for (let j = 0; j <= 2; j++) {
      const v = j / 2;
      const row = [];
      for (let i = 0; i <= cols; i++) {
        const x = -0.44 + (0.88 * i) / cols;
        const y = roofY(x) - 1.156 - 0.34 * v;
        row.push([x, y, 0.1 * v]);
      }
      grid.push(row);
    }
    const frontFlap = buildSheetMesh(grid, 'touyu', variant & ~1, snowMeshes);
    frontFlap.name = '前庇';
    frontPivot.add(frontFlap);
    wind(group, frontPivot);
  }

  // 4. 屋根の押さえ竹・麻縄・前軒の巻き茣蓙ロール
  const m = new Parts(detail, seed);
  const bamboo = 0x9e8244,
    cord = 0x6b4a2c,
    straw = 0xc09e58;
  // 屋根の前後に渡す押さえ竹と結び縄
  for (const z of [-0.36, 0.36]) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const x = -0.46 + (0.92 * i) / 6;
      pts.push([x, roofY(x) + 0.018, z]);
    }
    m.line(cord, pts, detail ? 0.008 : 0.009, detail ? 5 : 3);
    // 左右の軒から下端の柱へ留める細縄
    if (detail) {
      for (const s of sides) m.rod(cord, [s * 0.455, 1.14, z], [s * 0.37, 0.42, z], 0.006, 0.006, 3);
    }
  }
  // 屋根の前軒下に括り付けた予備の巻き茣蓙（屋根油紙と交差しない高さに収める）
  m.rod(straw, [-0.35, 1.14, 0.51], [0.35, 1.14, 0.51], 0.028, 0.028, detail ? 10 : 5);
  for (const x of [-0.22, 0.22]) m.rod(cord, [x - 0.011, 1.14, 0.51], [x + 0.011, 1.14, 0.51], 0.031, 0.031, detail ? 8 : 4);
  if (detail) {
    for (const s of sides) m.rod(bamboo, [s * 0.452, 1.145, -0.55], [s * 0.452, 1.145, 0.55], 0.011, 0.011, 5);
  }
  const trim = m.add(group);
  trim.name = '押さえ縄と茣蓙';

  return { group, set: makeSnowSetter(snowMeshes) };
}

/**
 * 大八車（makeDaihachi）の荷に掛ける莚・桐油紙の雨覆いと縄掛け。
 * load: 'tawara' | 'taru' | 'zaimoku' | 'nimotsu' | 'none'。
 * 原点は makeDaihachi と同じ車軸直下の地面（水平時）。bed の子に付けるときは y = -0.63 ずらす（bedOffsetY）。
 */
export function makeNiAmaoi({ load = 'tawara', seed = 0, detail = true } = {}) {
  const group = node();
  const snowMeshes = [];
  const variant = ((seed | 0) % 4 + 4) % 4;
  const cord = 0x6c4c2d;
  const m = new Parts(detail, seed);
  const bedY = 0.795;

  if (load === 'none') {
    // 荷がないときは荷台に畳んだ莚と巻いた縄を載せる
    const grid = [];
    for (let j = 0; j <= 3; j++) {
      const z = -0.45 + 0.3 * j;
      const row = [];
      for (let i = 0; i <= 4; i++) {
        const x = -0.31 + 0.155 * i;
        row.push([x, bedY + 0.036 + 0.008 * Math.sin(i * 1.5), z]);
      }
      grid.push(row);
    }
    group.add(buildSheetMesh(grid, 'mushiro', variant, snowMeshes));
    m.box(0xb59450, 0, bedY + 0.018, 0, 0.62, 0.032, 0.9);
    m.rod(cord, [-0.15, bedY + 0.045, 0.25], [0.15, bedY + 0.045, 0.25], 0.022, 0.022, detail ? 8 : 5);
    m.add(group).name = '畳み莚と縄';
    return { group, set: makeSnowSetter(snowMeshes), bedOffsetY: -0.63 };
  }

  // 荷ごとの頂上高さプロファイル topY(z) と覆いの種類・前後幅・縄位置
  let sheetKind, zMin, zMax, halfW, dropY, ropeZs, topOf;
  if (load === 'tawara') {
    // 米俵 3 本横積み（z = -0.44, 0, +0.44、半径 0.202、頂上 1.21）→ 3 山に沿う莚
    sheetKind = 'mushiro';
    zMin = -0.69;
    zMax = 0.69;
    halfW = 0.38;
    dropY = 0.85;
    ropeZs = [-0.44, 0, 0.44];
    topOf = (z) => {
      let h = bedY + 0.28;
      for (const cz of [-0.44, 0, 0.44]) {
        const d = Math.abs(z - cz);
        if (d < 0.24) h = Math.max(h, bedY + 0.21 + Math.sqrt(Math.max(0, 0.225 ** 2 - d * d)));
      }
      return h;
    };
  } else if (load === 'taru') {
    // 酒樽 2 本縦積み（z = -0.31, +0.31、高さ 0.586、頂上 1.38）→ 桐油紙で 2 つの樽を跨ぐ
    sheetKind = 'touyu';
    zMin = -0.64;
    zMax = 0.64;
    halfW = 0.34;
    dropY = 0.86;
    ropeZs = [-0.31, 0.31];
    topOf = (z) => {
      const d = Math.min(Math.abs(z - 0.31), Math.abs(z + 0.31));
      return bedY + 0.605 - 0.08 * clamp((d - 0.22) / 0.14) ** 2;
    };
  } else if (load === 'zaimoku') {
    // 長尺材木（z = -1.4..+0.94、頂上 1.135）→ 長い莚掛け＋前後 3 本の縄
    sheetKind = 'mushiro';
    zMin = -1.16;
    zMax = 0.86;
    halfW = 0.36;
    dropY = 0.83;
    ropeZs = [-0.62, 0, 0.58];
    topOf = () => bedY + 0.365;
  } else {
    // nimotsu（後ろの高い風呂敷包み y = 1.41, z = -0.20 と前の行李 y = 1.16, z = +0.42）
    sheetKind = seed % 2 === 0 ? 'touyu' : 'mushiro';
    zMin = -0.7;
    zMax = 0.68;
    halfW = 0.37;
    dropY = 0.84;
    ropeZs = [-0.32, 0.34];
    topOf = (z) => {
      // 後ろ（z < 0.15）が高く、前（z > 0.2）が一段低い段差プロファイル（風呂敷包みの頂点 1.41 を余裕で覆う）
      const mound = 0.275 * Math.exp(-(((z + 0.2) / 0.36) ** 2));
      return bedY + 0.415 + mound;
    };
  }

  // 荷の断面（左の垂れ → 左肩 → 頂上 → 右肩 → 右の垂れ）を前後 z に並べて 1 枚の覆いにする
  const nz = detail ? 12 : 5;
  const nx = detail ? 8 : 4;
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    const v = j / nz;
    const z = zMin + (zMax - zMin) * v;
    // 前後の端ではわずかに下へ折り返す
    const endDrop = v < 0.08 || v > 0.92 ? 0.09 : 0;
    const topY = topOf(z) - endDrop;
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const s = (i / nx) * 2 - 1; // -1..1（右裾〜頂上〜左裾）
      const a = Math.abs(s);
      let x, y;
      if (a <= 0.62) {
        // 上面〜肩の丸み
        const f = a / 0.62;
        x = Math.sign(s) * halfW * (0.94 * f);
        y = topY - (topY - (dropY + 0.12)) * 0.16 * f * f;
      } else {
        // 左右側面の垂れ下がり（下ほど少し外へ広がる）
        const f = (a - 0.62) / 0.38;
        x = Math.sign(s) * halfW * (0.94 + 0.12 * f);
        y = topY - (topY - dropY) * (0.16 + 0.84 * f);
      }
      row.push([x, y, z]);
    }
    grid.push(row);
  }
  const cover = buildSheetMesh(grid, sheetKind, variant, snowMeshes);
  cover.name = '荷の雨覆い';
  group.add(cover);

  // 前後の垂れ蓋（tawara・taru・nimotsu は前後にも覆いを折り返す）
  if (load !== 'zaimoku') {
    for (const s of [-1, 1]) {
      const zEdge = s > 0 ? zMax : zMin;
      const topY = topOf(zEdge * 0.85) - 0.04;
      const flapGrid = [
        [
          [-halfW * 0.88, topY, zEdge],
          [0, topY + 0.02, zEdge],
          [halfW * 0.88, topY, zEdge],
        ],
        [
          [-halfW * 0.94, dropY + 0.06, zEdge + s * 0.03],
          [0, dropY + 0.04, zEdge + s * 0.04],
          [halfW * 0.94, dropY + 0.06, zEdge + s * 0.03],
        ],
      ];
      group.add(buildSheetMesh(flapGrid, sheetKind, variant, null));
    }
  }

  // 荷の上から荷台の横木（x = ±0.355, y = 0.70）へ掛ける太麻縄と結び目
  for (const rz of ropeZs) {
    const ty = topOf(rz) + 0.014;
    m.line(
      cord,
      [
        [-0.355, 0.695, rz],
        [-halfW * 1.03, dropY + 0.08, rz],
        [-halfW * 0.9, ty - 0.04, rz],
        [0, ty, rz],
        [halfW * 0.9, ty - 0.04, rz],
        [halfW * 1.03, dropY + 0.08, rz],
        [0.355, 0.695, rz],
      ],
      detail ? 0.013 : 0.014,
      detail ? 5 : 3,
    );
    if (detail) {
      for (const s of [-1, 1]) m.oval(cord, s * 0.36, 0.71, rz, 0.02, 0.018, 0.02, 5);
    }
  }
  // 前後に渡す縦の押さえ縄 1 本
  if (detail) {
    const zPts = [];
    for (let i = 0; i <= 6; i++) {
      const z = zMin + ((zMax - zMin) * i) / 6;
      zPts.push([0, topOf(z) + 0.018, z]);
    }
    m.line(cord, zPts, 0.01, 4);
  }
  m.add(group).name = '締め縄';

  return { group, set: makeSnowSetter(snowMeshes), bedOffsetY: -0.63 };
}

/**
 * 店先の品の上に軒から斜めに張り出す莚か油紙の日よけ兼雨よけ（竹の突っ張り 2 本付き）。
 * 原点は店の正面壁際（軒下）の中央の地面。張り出し方向は +z（通り側）。
 */
export function makeMiseAmaoi({ width = 2.4, seed = 0, detail = true } = {}) {
  const group = node();
  const snowMeshes = [];
  const w = clamp(width, 1.0, 4.5);
  const variant = ((seed | 0) % 4 + 4) % 4;
  const sheetKind = seed % 2 === 0 ? 'mushiro' : 'touyu';

  // 軒の高さと張り出し寸法（street.js の売り台 z = 0.24..0.85・軒 edge = 2.25..2.55 に合わせた値）
  const yBack = 2.18;
  const zBack = 0.06;
  const yFront = 1.76;
  const zFront = 1.18;
  const poleX = w * 0.43;

  // 1. 斜めに張り出す莚または油紙の覆い（わずかに中央がたわみ、雨水が前へ流れる）
  const nx = detail ? Math.max(8, Math.round(w * 4)) : 4;
  const nz = detail ? 6 : 2;
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    const v = j / nz; // 0 = 軒側、1 = 通り側前端
    const z = zBack + (zFront - zBack) * v;
    const baseY = yBack + (yFront - yBack) * v;
    const sag = 0.024 * Math.sin(Math.PI * v); // 自然なわずかなたわみ
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      const x = (u - 0.5) * w;
      const wave = detail ? 0.008 * Math.sin(u * Math.PI * 4 + seed) * Math.sin(Math.PI * v) : 0;
      row.push([x, baseY - sag + wave + 0.016, z]);
    }
    grid.push(row);
  }
  const canopy = buildSheetMesh(grid, sheetKind, variant, snowMeshes);
  canopy.name = '店先雨覆い';
  group.add(canopy);

  // 2. 竹の枠（軒の横竹・前端の横竹・斜めの骨桟・2 本の突っ張り竹・縄結び・根元の押さえ石）
  const m = new Parts(detail, seed);
  const bamboo = 0x9b8348,
    bambooNode = 0x6f5b2e,
    cord = 0x69492b,
    stone = 0x6f6a60;
  const overhang = 0.09;
  // 軒側と前端の横竹
  m.rod(bamboo, [-w / 2 - overhang, yBack, zBack], [w / 2 + overhang, yBack, zBack], 0.02, 0.019, detail ? 7 : 4);
  m.rod(bamboo, [-w / 2 - overhang, yFront, zFront], [w / 2 + overhang, yFront, zFront], 0.02, 0.019, detail ? 7 : 4);
  // 中間の横押さえ竹（覆いの上から風ばたつきを抑える）
  if (detail) {
    const ym = (yBack + yFront) * 0.5 - 0.015,
      zm = (zBack + zFront) * 0.5;
    m.rod(bamboo, [-w / 2 - 0.04, ym + 0.025, zm], [w / 2 + 0.04, ym + 0.025, zm], 0.012, 0.012, 5);
  }
  // 斜めの垂木竹（骨桟）
  const ribs = detail ? Math.max(3, Math.round(w / 0.65) + 1) : 3;
  for (let i = 0; i < ribs; i++) {
    const x = -poleX + (2 * poleX * i) / (ribs - 1);
    m.rod(bamboo, [x, yBack - 0.01, zBack - 0.02], [x, yFront - 0.01, zFront + 0.04], 0.015, 0.014, detail ? 6 : 4);
    if (detail) {
      // 前後の結び縄
      m.rod(cord, [x - 0.018, yBack, zBack], [x + 0.018, yBack, zBack], 0.024, 0.024, 5);
      m.rod(cord, [x - 0.018, yFront, zFront], [x + 0.018, yFront, zFront], 0.024, 0.024, 5);
    }
  }
  // 竹の突っ張り 2 本（前端の横竹から地面 y = 0 へわずかに踏ん張って支える）
  for (const s of [-1, 1]) {
    const x = s * poleX;
    const bot = [x + s * 0.03, 0, zFront + 0.05];
    const top = [x, yFront + 0.04, zFront];
    m.rod(bamboo, bot, top, 0.024, 0.02, detail ? 8 : 4);
    if (detail) {
      // 竹の節（4 か所）
      for (const f of [0.22, 0.46, 0.7, 0.9]) {
        const px = bot[0] + (top[0] - bot[0]) * f;
        const py = bot[1] + (top[1] - bot[1]) * f;
        const pz = bot[2] + (top[2] - bot[2]) * f;
        m.rod(bambooNode, [px, py - 0.005, pz], [px, py + 0.005, pz], 0.026 - 0.003 * f, 0.026 - 0.003 * f, 6);
      }
      // 横竹との交差点の十文字縄縛りと、根元の小さな押さえ石
      m.oval(cord, x, yFront, zFront, 0.032, 0.032, 0.032, 6);
      m.oval(stone, bot[0], 0.026, bot[2], 0.068, 0.026, 0.062, 6);
    }
  }
  m.add(group).name = '竹組と突っ張り';

  return { group, set: makeSnowSetter(snowMeshes), width: w, height: yBack, depth: zFront };
}

