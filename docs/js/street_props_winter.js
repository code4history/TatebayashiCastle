// 雪の日の道具・館林の子の遊びの道具・年始の供の持ち物。
// 単位は m。正面 +z、左 +x、上 +y。江戸の絵や一般の民俗資料を手がかりにした演出・見立てで、嘉永の館林の実測値ではない。
import * as T from 'three';
import { Parts, node, wind } from './street_props.js';

const V = (...p) => new T.Vector3(...p),
  tau = 2 * Math.PI,
  sides = [-1, 1],
  clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

const snowBright = 0xf2f6fb,
  snowMid = 0xe4ecf5,
  snowShade = 0xcad6e6,
  charcoal = 0x22201f,
  clay = 0xb98d64,
  wood = 0x875c38,
  paleWood = 0xb99162,
  bamboo = 0xb59958,
  cord = 0x6e4a2e;

// 手で叩いて固めた雪の細かいざらつき・色むらテクスチャ（128x128）
let snowTexCache = null;
function snowTexture() {
  if (snowTexCache) return snowTexCache;
  const N = 128,
    px = new Uint8Array(N * N * 4);
  let s = 314159;
  const rnd = () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
  const G = 16,
    grid = Float32Array.from({ length: G * G }, () => rnd());
  const sample = (u, v) => {
    const fx = u * G,
      fy = v * G;
    const x0 = Math.floor(fx) % G,
      y0 = Math.floor(fy) % G;
    const x1 = (x0 + 1) % G,
      y1 = (y0 + 1) % G;
    const tx = fx - Math.floor(fx),
      ty = fy - Math.floor(fy);
    const sx = tx * tx * (3 - 2 * tx),
      sy = ty * ty * (3 - 2 * ty);
    const a = grid[y0 * G + x0] * (1 - sx) + grid[y0 * G + x1] * sx;
    const b = grid[y1 * G + x0] * (1 - sx) + grid[y1 * G + x1] * sx;
    return a * (1 - sy) + b * sy;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N;
      // 手のひらサイズの淡い押しむら + 細かい雪粒のざらつき
      const patch = sample(u, v) * 0.65 + sample((u * 3) % 1, (v * 3) % 1) * 0.35;
      const grain = (rnd() - 0.5) * 0.11;
      const lum = clamp(0.93 + (patch - 0.5) * 0.12 + grain, 0.78, 1.0);
      const cool = clamp((0.55 - patch) * 0.08, 0, 0.06);
      const o = (y * N + x) * 4;
      px[o] = Math.round(255 * lum * (1 - cool * 0.75));
      px[o + 1] = Math.round(255 * lum * (1 - cool * 0.3));
      px[o + 2] = Math.round(255 * Math.min(1, lum * (1 + cool * 0.25)));
      px[o + 3] = 255;
    }
  }
  const tex = new T.DataTexture(px, N, N);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  snowTexCache = tex;
  return tex;
}

// 雪の塊に滑らかな冷たい雪影と細かいざらつき（テクスチャ＋頂点色）を付けて追加する補助
// UV は立体座標から継ぎ目なしに投影し、背面のシーム筋を一切出さない。
function addSnowMesh(parts, parent, grooveMask = null) {
  const geo = parts.geometry(),
    pos = geo.attributes.position,
    col = geo.attributes.color,
    uv = geo.attributes.uv,
    norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    // トリプラナー風の連続投影（±π の折り返しが無く継ぎ目ゼロ）
    uv.setXY(i, (x * 0.85 + z * 0.52) * 1.45, (y * 0.92 - z * 0.35) * 1.45);
    const ny = norm ? norm.getY(i) : 0.5;
    const g = grooveMask ? grooveMask[i] : 0; // 溝の深さ（0..1）
    const shade = (0.91 + 0.1 * clamp((ny + 0.35) / 1.35)) * (1 - 0.27 * g);
    const cool = clamp((0.35 - ny) * 0.22 + 0.32 * g, 0, 0.36);
    col.setXYZ(
      i,
      clamp(col.getX(i) * shade * (1 - cool * 0.65), 0, 1),
      clamp(col.getY(i) * shade * (1 - cool * 0.28), 0, 1),
      clamp(col.getZ(i) * shade * (1 + cool * 0.24), 0, 1),
    );
  }
  uv.needsUpdate = true;
  col.needsUpdate = true;
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ map: snowTexture(), vertexColors: true, side: T.FrontSide }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

// 1. 雪だるま（江戸時代の座った達磨の像）。高さ 1.35〜1.56 m、高さ:幅 ≈ 1.15:1、最太部は下から 1/3。
// stage: 0〜1 で、転がした玉（<0.34）→ 重ねた塊（0.34〜0.66）→ 彫った達磨（>=0.67）と育つ。
export function makeYukidaruma({ stage = 1, seed = 0, detail = true } = {}) {
  const group = node();
  const sIdx = ((seed | 0) % 5 + 5) % 5;
  const hScale = 0.94 + sIdx * 0.036; // 完成高さ 1.35 〜 1.56 m
  const fullH = 1.44 * hScale;
  const rxMax = fullH / 2.3; // 高さ:幅 = 1.15:1（全幅 = 2 * rxMax）
  const rzMax = rxMax * 0.9;

  // 手で叩いて固めた雪のゆるいでこぼこ（1〜3 cm）を作る決定論関数
  const handBump = (x, y, z, ph) =>
    0.015 * Math.sin(x * 7.2 + y * 5.8 + ph) * Math.cos(z * 6.4 - y * 4.5 + ph * 0.7) +
    0.009 * Math.sin(x * 13.5 - z * 11.2 + ph * 1.3) * Math.sin(y * 12.0 + x * 8.1) +
    0.005 * Math.cos(y * 19.0 + z * 16.5 + ph * 2.1);

  // --- 段階 1: 転がした雪玉（stage < 0.34）---
  const gBall = node(group);
  {
    const m = new Parts(detail, seed + 11);
    const r = 0.38;
    const rows = detail
      ? [
          [0.0, r * 0.72, r * 0.7, 0, 0, 0.86],
          [r * 0.28, r * 0.96, r * 0.94, 0, 0, 0.95],
          [r * 0.72, r * 1.04, r * 1.01, 0.01, 0, 1.0],
          [r * 1.18, r * 0.96, r * 0.95, 0, 0.01, 1.02],
          [r * 1.54, r * 0.68, r * 0.66, 0, 0, 1.03],
          [r * 1.74, r * 0.28, r * 0.27, 0, 0, 1.03],
        ]
      : [
          [0.0, r * 0.74, r * 0.72, 0, 0, 0.86],
          [r * 0.85, r * 1.02, r * 0.98, 0, 0, 1.0],
          [r * 1.72, r * 0.3, r * 0.28, 0, 0, 1.02],
        ];
    const s0 = m.positions.length;
    m.loft(snowBright, rows, { count: detail ? 14 : 7 });
    if (detail) {
      m.transform(s0, (x, y, z) => {
        if (y < 0.02) return [x, y, z];
        const b = handBump(x, y, z, seed * 1.7);
        const d = Math.hypot(x, z) || 1;
        return [x + (x / d) * b, y, z + (z / d) * b];
      });
    }
    m.loft(
      snowMid,
      [
        [0.0, r * 1.12, r * 1.06, 0, 0, 0.88],
        [0.055, r * 0.82, r * 0.8, 0, 0, 0.95],
      ],
      { count: detail ? 12 : 6 },
    );
    addSnowMesh(m, gBall);
  }

  // --- 段階 2: 重ねて叩き固めたずんぐり卵形の粗塊（0.34 <= stage < 0.67）---
  const gMound = node(group);
  {
    const m = new Parts(detail, seed + 29);
    const H = fullH * 0.88,
      rx = rxMax * 0.9,
      rz = rzMax * 0.9;
    const rows = detail
      ? [
          [0.0, rx * 0.78, rz * 0.78, 0, 0, 0.85],
          [H * 0.14, rx * 0.94, rz * 0.93, 0, 0.01, 0.95],
          [H * 0.34, rx * 1.0, rz * 1.0, 0, 0.01, 1.0],
          [H * 0.56, rx * 0.92, rz * 0.9, 0, 0, 1.0],
          [H * 0.76, rx * 0.76, rz * 0.75, 0, 0.01, 1.02],
          [H * 0.9, rx * 0.52, rz * 0.51, 0, 0, 1.03],
          [H * 0.97, rx * 0.26, rz * 0.25, 0, 0, 1.04],
          [H, rx * 0.08, rz * 0.08, 0, 0, 1.04],
        ]
      : [
          [0.0, rx * 0.8, rz * 0.8, 0, 0, 0.86],
          [H * 0.34, rx * 1.0, rz * 1.0, 0, 0, 0.99],
          [H * 0.75, rx * 0.76, rz * 0.75, 0, 0, 1.02],
          [H, rx * 0.1, rz * 0.1, 0, 0, 1.04],
        ];
    const s0 = m.positions.length;
    m.loft(snowBright, rows, { count: detail ? 16 : 8 });
    if (detail) {
      m.transform(s0, (x, y, z) => {
        if (y < 0.02) return [x, y, z];
        const b = handBump(x, y, z, seed * 2.3 + 1.1);
        const d = Math.hypot(x, z) || 1;
        return [x + (x / d) * b, y, z + (z / d) * b];
      });
    }
    addSnowMesh(m, gMound);
  }

  // --- 段階 3: 座った達磨の像 + 頭巾の縁・衣の溝・背中のひだ + 炭の顔 + 供え物の皿（stage >= 0.67）---
  const gDaruma = node(group);
  {
    const sm = new Parts(detail, seed + 53);
    const H = fullH;
    // ずんぐりした卵形（高さ:幅 = 1.15:1、最太部は下から 1/3、裾は広がらず丸く地面に座る）
    const profile = detail
      ? [
          [0.0, 0.76],
          [0.05, 0.88],
          [0.12, 0.95],
          [0.21, 0.99],
          [0.33, 1.0],
          [0.44, 0.97],
          [0.54, 0.92],
          [0.64, 0.85],
          [0.73, 0.77],
          [0.81, 0.67],
          [0.88, 0.54],
          [0.935, 0.38],
          [0.975, 0.22],
          [1.0, 0.08],
        ]
      : [
          [0.0, 0.78],
          [0.16, 0.96],
          [0.34, 1.0],
          [0.58, 0.9],
          [0.78, 0.72],
          [0.93, 0.38],
          [1.0, 0.08],
        ];
    const bodyRows = profile.map(([t, k]) => [
      H * t,
      rxMax * k,
      rzMax * k,
      0,
      0,
      0.88 + 0.16 * Math.min(1, t * 1.4),
    ]);
    const start = sm.positions.length;
    sm.loft(snowBright, bodyRows, { count: detail ? 30 : 12 });
    const endBody = sm.positions.length;

    // 彫り込み（頭巾の縁・前面の衣の合わせと袖の溝・背中の衣のひだ 2 本）＋手叩きのゆるいでこぼこ（1〜3 cm）
    const faceY = H * 0.685,
      faceRx = rxMax * 0.46,
      faceRy = H * 0.175;
    const grooveMask = new Float32Array(endBody / 3);
    for (let vi = start / 3; vi < endBody / 3; vi++) {
      let x = sm.positions[vi * 3],
        y = sm.positions[vi * 3 + 1],
        z = sm.positions[vi * 3 + 2];
      const t = y / H;
      const rad = Math.hypot(x, z) || 1;
      const nx = x / rad,
        nz = z / rad;
      let disp = 0; // 法線方向の凹凸（+が盛り上がり、-が溝）
      let groove = 0; // 溝の陰影強調（0..1）

      // 1) 顔のまわりの頭巾の縁（1 周ぐるりと盛り上がる帯＋内側のくっきりした浅い溝。顔はその中にくぼんで収まる）
      let inFace = false;
      if (z > 0.04) {
        const fx = x / faceRx,
          fy = (y - faceY) / faceRy,
          fd = Math.hypot(fx, fy);
        if (fd < 0.85) {
          inFace = true;
          disp -= (1 - (fd / 0.85) ** 2) * 0.042;
        } else if (fd < 1.04) {
          const g = Math.sin(((fd - 0.85) / 0.19) * Math.PI);
          disp -= 0.036 * g;
          groove = Math.max(groove, g);
        } else if (fd < 1.32) {
          const r = Math.sin(((fd - 1.04) / 0.28) * Math.PI);
          disp += 0.042 * r;
        } else if (fd < 1.48) {
          const g = Math.sin(((fd - 1.32) / 0.16) * Math.PI);
          disp -= 0.022 * g;
          groove = Math.max(groove, g * 0.68);
        }
      }

      // 2) 肩から前へ、衣の合わせと袖の線（浅い溝 3 本: 中央の衣合わせ V 字＋左右の袖の線）
      if (z > 0.02 && t > 0.1 && t < 0.58) {
        const fade = Math.sin(((t - 0.1) / 0.48) * Math.PI);
        // 衣の合わせ（左前が上へ重なる斜めの V 字溝: 肩付近から腹中央へ）
        const dRight = Math.abs(x - (t - 0.2) * rxMax * 1.15);
        const dLeft = Math.abs(x + (t - 0.26) * rxMax * 1.15);
        const gCollar =
          (t > 0.2 ? Math.exp(-((dRight / 0.048) ** 2)) : 0) +
          (t > 0.26 ? Math.exp(-((dLeft / 0.048) ** 2)) * (x < 0.05 ? 1 : 0.3) : 0);
        if (gCollar > 0.05) {
          const v = Math.min(1, gCollar) * fade;
          disp -= 0.035 * v;
          groove = Math.max(groove, v);
        }
        // 左右の袖の丸みを分ける浅い溝（肩脇から膝前へ緩やかにカーブ）
        const sleeveX = rxMax * (0.54 + 0.15 * Math.sin(((t - 0.12) / 0.44) * Math.PI));
        const dSleeve = Math.abs(Math.abs(x) - sleeveX);
        if (dSleeve < 0.095 && t > 0.14 && t < 0.55) {
          const v = Math.cos((dSleeve / 0.095) * (Math.PI / 2)) ** 2 * fade;
          disp -= 0.032 * v;
          groove = Math.max(groove, v * 0.9);
        }
      }

      // 3) 背中にも衣のひだを 2 本（背面 z < -0.05 の縦斜めの浅い溝 2 本）
      if (z < -0.05 && t > 0.12 && t < 0.82) {
        const fadeB = Math.sin(((t - 0.12) / 0.7) * Math.PI);
        for (const s of sides) {
          const foldX = s * rxMax * (0.28 + 0.14 * (1 - t));
          const df = Math.abs(x - foldX);
          if (df < 0.1) {
            const v = Math.cos((df / 0.1) * (Math.PI / 2)) ** 2 * fadeB;
            disp -= 0.034 * v;
            groove = Math.max(groove, v * 0.92);
          }
        }
      }

      // 4) 手で叩いて固めた雪のゆるいでこぼこ（1〜3 cm。底面と顔面中心は控えめ）
      if (detail && t > 0.02 && t < 0.98) {
        const bAmp = inFace ? 0.25 : 1.0;
        disp += handBump(x, y, z, seed * 3.1) * bAmp;
      }

      if (t > 0.01) {
        x += nx * disp;
        z += nz * disp;
      }
      sm.positions[vi * 3] = x;
      sm.positions[vi * 3 + 1] = y;
      sm.positions[vi * 3 + 2] = z;
      grooveMask[vi] = groove;
    }

    // 根もとの低い雪の盛り上がり（まわりの雪となじむふんわり厚めの雪だまり裾野）
    const baseStart = sm.positions.length;
    sm.loft(
      snowMid,
      [
        [0.0, rxMax * 1.02, rzMax * 1.0, 0, 0, 0.88],
        [0.055, rxMax * 0.96, rzMax * 0.95, 0, 0, 0.94],
        [0.12, rxMax * 0.86, rzMax * 0.85, 0, 0, 0.97],
        [0.16, rxMax * 0.76, rzMax * 0.75, 0, 0, 0.98],
      ],
      { count: detail ? 22 : 10 },
    );
    if (detail) {
      sm.transform(baseStart, (x, y, z) => {
        const a = Math.atan2(x, z);
        const w = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.cos(a * 5 - seed * 2);
        return [x * w, y * (y > 0.01 ? 0.8 + 0.35 * Math.sin(a * 3 + seed + 0.5) ** 2 : 1), z * w];
      });
      // 丸い雪の鼻（顔のくぼみの中心）
      const noseZ = rzMax * 0.78 - 0.012;
      sm.oval(snowBright, 0, faceY - H * 0.008, noseZ, 0.038, 0.036, 0.032, 7);
    }
    const fullMask = new Float32Array(sm.positions.length / 3);
    fullMask.set(grooveMask);
    addSnowMesh(sm, gDaruma, fullMask);

    // 2) 炭の顔（太い眉・大きな丸い炭のにらみ目・口ひげ・頬ひげ・あごひげ）と、前の供え物の皿
    const dm = new Parts(detail, seed + 71);
    // 顔面の球面カーブに合わせた Z 座標を返す補助（頬ひげやあごひげが雪に埋もれない）
    const faceZ = (px, py) => {
      const ty = py / H;
      const profK = ty < 0.54 ? 0.92 : ty < 0.73 ? 0.92 - ((ty - 0.54) / 0.19) * 0.15 : 0.77 - ((ty - 0.73) / 0.15) * 0.23;
      const rx = rxMax * profK,
        rz = rzMax * profK;
      const zEll = rz * Math.sqrt(Math.max(0.05, 1 - (px / rx) ** 2));
      const fd = Math.hypot(px / faceRx, (py - faceY) / faceRy);
      const dent = fd < 0.85 ? (1 - (fd / 0.85) ** 2) * 0.042 : 0;
      return zEll - dent + 0.012;
    };
    const ptF = (px, py, dz = 0) => [px, py, faceZ(px, py) + dz];
    for (const s of sides) {
      // 極太の達磨の炭眉
      dm.line(
        charcoal,
        [
          ptF(s * 0.028, faceY + H * 0.062, 0.006),
          ptF(s * 0.118, faceY + H * 0.088, 0.006),
          ptF(s * 0.205, faceY + H * 0.056, 0.004),
        ],
        detail ? 0.034 : 0.036,
        detail ? 6 : 4,
      );
      // 大きく丸い炭の目玉（にらむ目）
      const ey = faceY + H * 0.012,
        ex = s * 0.106;
      dm.oval(charcoal, ex, ey, faceZ(ex, ey) + 0.004, 0.054, 0.05, 0.028, detail ? 8 : 5);
      // 頬ひげ・もみあげの炭片（顔面に沿ってくっきり出る）
      if (detail) {
        dm.line(
          charcoal,
          [
            ptF(s * 0.188, faceY - H * 0.025, 0.008),
            ptF(s * 0.16, faceY - H * 0.078, 0.008),
            ptF(s * 0.095, faceY - H * 0.11, 0.008),
          ],
          0.017,
          4,
        );
      }
    }
    // への字に結んだ太い口ひげとあごひげ
    dm.line(
      charcoal,
      [
        ptF(-0.11, faceY - H * 0.072, 0.008),
        ptF(0, faceY - H * 0.048, 0.01),
        ptF(0.11, faceY - H * 0.072, 0.008),
      ],
      detail ? 0.022 : 0.024,
      detail ? 5 : 4,
    );
    if (detail) {
      const cy = faceY - H * 0.112;
      dm.oval(charcoal, 0, cy, faceZ(0, cy) + 0.008, 0.056, 0.02, 0.018, 6);
    }

    // 前の地面に置いた供え物の素焼き皿（かわらけ）とみかん・餅・葉
    const dz = rzMax + 0.22;
    dm.loft(
      clay,
      [
        [0.0, 0.08, 0.08, 0, dz, 0.82],
        [0.014, 0.122, 0.122, 0, dz, 0.96],
        [0.028, 0.132, 0.132, 0, dz, 1.02],
        [0.024, 0.112, 0.112, 0, dz, 0.88],
        [0.014, 0.068, 0.068, 0, dz, 0.82],
      ],
      { count: detail ? 12 : 6 },
    );
    dm.oval(0xdf721a, -0.036, 0.052, dz + 0.008, 0.044, 0.035, 0.044, detail ? 8 : 5);
    if (detail) dm.rod(0x3a5d2c, [-0.036, 0.085, dz + 0.008], [-0.036, 0.094, dz + 0.008], 0.007, 0.004, 4);
    dm.oval(0xf4efe2, 0.048, 0.036, dz - 0.008, 0.038, 0.022, 0.038, detail ? 7 : 5);
    dm.oval(0xf4efe2, 0.048, 0.062, dz - 0.008, 0.028, 0.017, 0.028, detail ? 7 : 5);
    if (detail) {
      dm.face(0x3a5d2c, [0.01, 0.026, dz + 0.03], [0.06, 0.036, dz + 0.08], [0.02, 0.034, dz + 0.11], [-0.01, 0.028, dz + 0.07]);
    }
    dm.add(gDaruma);
  }

  function set(arg = {}) {
    const st = clamp(typeof arg === 'number' ? arg : (arg.stage ?? 1), 0, 1);
    gBall.visible = st < 0.34;
    gMound.visible = st >= 0.34 && st < 0.67;
    gDaruma.visible = st >= 0.67;
    if (gBall.visible) {
      const s = 0.72 + 0.56 * (st / 0.34);
      gBall.scale.setScalar(s);
    } else if (gMound.visible) {
      const s = 0.84 + 0.2 * ((st - 0.34) / 0.33);
      gMound.scale.setScalar(s);
    } else {
      const s = 0.92 + 0.08 * ((st - 0.67) / 0.33);
      gDaruma.scale.setScalar(s);
    }
  }
  set({ stage });
  return { group, set, height: fullH };
}

// 2. 雪かきの木の鋤（こすき・一枚板の幅広へら）。原点: 下の握り、軸 +y（上が柄頭、下がへら先、掬い面 +z）。
// 全長 1.34 m（y = -0.76 .. +0.58）。握る所 2 つ（grips.upper / grips.lower）。set({ load: 0〜1 }) で雪を載せる。
export function makeYukikaki({ load = 0, seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 101);
  const bodyWood = [0xba9260, 0xae8555, 0xc19a6a][((seed | 0) % 3 + 3) % 3];
  const edgeWood = 0x86613a;
  // 丸く握りやすい木の柄（y = -0.34 .. +0.58）と柄頭の丸み
  m.rod(bodyWood, [0, -0.34, 0], [0, 0.56, 0], 0.017, 0.019, detail ? 8 : 5);
  m.oval(bodyWood, 0, 0.565, 0, 0.021, 0.018, 0.021, detail ? 7 : 5);
  // 一枚板のへら（肩 y = -0.34 から先端 y = -0.76、幅 24 cm、わずかに +z 側へ匙のように反る）
  const bladeRows = detail
    ? [
        [-0.34, 0.022, 0.016, 0.0],
        [-0.38, 0.072, 0.014, 0.004],
        [-0.44, 0.114, 0.012, 0.01],
        [-0.54, 0.12, 0.01, 0.022],
        [-0.65, 0.12, 0.008, 0.036],
        [-0.73, 0.116, 0.006, 0.05],
        [-0.76, 0.106, 0.004, 0.056],
      ]
    : [
        [-0.34, 0.024, 0.016, 0.0],
        [-0.44, 0.116, 0.012, 0.01],
        [-0.62, 0.12, 0.009, 0.032],
        [-0.76, 0.106, 0.004, 0.056],
      ];
  const cols = detail ? 6 : 2;
  const pt = (row, k, sideZ) => {
    const u = (k / cols) * 2 - 1; // -1..1
    const [y, hw, ht, zOff] = row;
    // 両脇をわずかに前 (+z) へそり上げて雪がこぼれにくい浅い皿断面にする
    const cup = 0.014 * u * u * (hw / 0.12);
    const thick = ht * (1 - 0.35 * u * u);
    return [u * hw, y, zOff + cup + sideZ * thick];
  };
  for (let j = 0; j < bladeRows.length - 1; j++) {
    const r0 = bladeRows[j],
      r1 = bladeRows[j + 1];
    const col = j >= bladeRows.length - 2 ? edgeWood : bodyWood;
    for (let k = 0; k < cols; k++) {
      // 表（+z 掬い面）・裏（-z）
      m.face(col, pt(r0, k, 1), pt(r0, k + 1, 1), pt(r1, k + 1, 1), pt(r1, k, 1), 1.02 - 0.04 * (k % 2));
      m.face(col, pt(r0, k + 1, -1), pt(r0, k, -1), pt(r1, k, -1), pt(r1, k + 1, -1), 0.88);
    }
    // 左右の木口側面
    m.face(edgeWood, pt(r0, 0, -1), pt(r0, 0, 1), pt(r1, 0, 1), pt(r1, 0, -1), 0.86);
    m.face(edgeWood, pt(r0, cols, 1), pt(r0, cols, -1), pt(r1, cols, -1), pt(r1, cols, 1), 0.86);
  }
  // 刃先の木口
  const lastR = bladeRows[bladeRows.length - 1];
  for (let k = 0; k < cols; k++) {
    m.face(edgeWood, pt(lastR, k, 1), pt(lastR, k + 1, 1), pt(lastR, k + 1, -1), pt(lastR, k, -1), 0.78);
  }
  // へらの中央背筋（一枚板から削り出した補強のリブ）
  if (detail) m.rod(bodyWood, [0, -0.34, -0.008], [0, -0.58, 0.014], 0.015, 0.006, 5);
  m.add(group);

  // へらの上に載る雪の盛り塊（load: 0〜1。へらの裏へ抜けないよう掬い面側へオフセット）
  const snowNode = node(group, 0, -0.57, 0.056);
  {
    const sm = new Parts(detail, seed + 137);
    const sRows = detail
      ? [
          [-0.14, 0.06, 0.02, 0, 0.02, 0.9],
          [-0.08, 0.105, 0.052, 0, 0.04, 0.98],
          [0.0, 0.112, 0.068, 0, 0.052, 1.03],
          [0.09, 0.092, 0.055, 0, 0.036, 1.02],
          [0.15, 0.048, 0.024, 0, 0.012, 0.96],
        ]
      : [
          [-0.13, 0.065, 0.025, 0, 0.02, 0.92],
          [0.0, 0.11, 0.064, 0, 0.048, 1.02],
          [0.14, 0.05, 0.022, 0, 0.014, 0.95],
        ];
    sm.loft(snowBright, sRows, { count: detail ? 10 : 6 });
    addSnowMesh(sm, snowNode);
  }

  function set(arg = {}) {
    const l = clamp(typeof arg === 'number' ? arg : (arg.load ?? 0), 0, 1);
    snowNode.visible = l > 0.01;
    if (snowNode.visible) {
      snowNode.scale.set(0.65 + 0.35 * l, 0.65 + 0.35 * l, 0.25 + 0.75 * l);
    }
  }
  set({ load });
  return { group, set, grips: { upper: V(0, 0.42, 0), lower: V(0, 0, 0) } };
}

// 2b. 竹ぼうき（雪払い・道の掃き掃除用）。原点: 下の握り、軸 +y、全長 1.66 m（y = -0.80 .. +0.86）。
export function makeTakeboki({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 211);
  const stalkCol = seed % 2 ? 0x9b8f4d : 0xb39a56;
  const twigA = 0x6f5732,
    twigB = 0x876c40,
    twigC = 0x5c4627,
    shuro = 0x26211e;
  // 竹柄（節 4 箇所＋上端の吊り縄輪）
  m.rod(stalkCol, [0, -0.3, 0], [0, 0.86, 0], 0.014, 0.012, detail ? 7 : 4);
  if (detail) {
    for (const y of [-0.08, 0.22, 0.52, 0.8]) m.rod(0x6e6432, [0, y, 0], [0, y + 0.012, 0], 0.0155, 0.0155, 6);
    m.line(
      cord,
      [
        [0, 0.84, 0],
        [0.025, 0.9, 0],
        [0, 0.93, 0],
        [-0.025, 0.9, 0],
        [0, 0.84, 0],
      ],
      0.004,
      3,
    );
  }
  // 穂元の束と 2 段の黒い棕櫚縄巻き＋竹ひごの押さえ
  m.loft(
    twigA,
    [
      [-0.36, 0.044, 0.032, 0, 0, 0.9],
      [-0.26, 0.032, 0.026, 0, 0, 0.94],
      [-0.18, 0.022, 0.02, 0, 0, 0.96],
    ],
    { count: detail ? 8 : 5 },
  );
  for (const y of [-0.21, -0.29, -0.35]) {
    const r = y < -0.32 ? 0.046 : y < -0.25 ? 0.037 : 0.026;
    m.rod(shuro, [0, y, 0], [0, y + 0.018, 0], r, r * 0.96, detail ? 8 : 5);
  }
  // 扇形に広がる竹の小枝の穂（表裏に重なる枝束 + 飛び出た小枝）
  const layers = detail ? [-0.02, 0, 0.02] : [0];
  const fanN = detail ? 9 : 5;
  for (let l = 0; l < layers.length; l++) {
    const zBase = layers[l];
    for (let i = 0; i < fanN; i++) {
      const u = (i / (fanN - 1)) * 2 - 1; // -1..1
      const xTop = u * 0.036;
      const xMid = u * 0.145 + (m.rand() - 0.5) * 0.016;
      const xBot = u * 0.185 + (m.rand() - 0.5) * 0.022;
      const yBot = -0.8 + Math.abs(u) * 0.055 + (m.rand() - 0.5) * 0.025;
      const zBot = zBase * 1.4 + (m.rand() - 0.5) * 0.025;
      const col = (i + l) % 3 === 0 ? twigA : (i + l) % 3 === 1 ? twigB : twigC;
      m.rod(col, [xTop, -0.31, zBase * 0.6], [xMid, -0.56, zBase], 0.0085, 0.006, 3);
      m.rod(col, [xMid, -0.56, zBase], [xBot, yBot, zBot], 0.006, 0.0025, 3);
    }
  }
  // 横の押さえ竹ひご（中ほどで扇を平たく束ねる）
  if (detail) {
    for (const s of sides) m.rod(bamboo, [-0.11, -0.46, s * 0.028], [0.11, -0.46, s * 0.028], 0.005, 0.005, 4);
    for (const x of [-0.08, 0, 0.08]) m.rod(shuro, [x, -0.46, -0.032], [x, -0.46, 0.032], 0.005, 0.005, 4);
  }
  m.add(group);
  return { group, grips: { upper: V(0, 0.48, 0), lower: V(0, 0, 0) } };
}

// 3a. 雪玉（雪合戦・子どもの手持ち用）。原点: 玉の中心、直径約 9 cm（半径 0.045 m）。
export function makeYukidama({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 307);
  const r = 0.045;
  const rows = detail
    ? [
        [-r, r * 0.24, r * 0.24, 0, 0, 0.85],
        [-r * 0.72, r * 0.72, r * 0.7, 0, 0, 0.92],
        [-r * 0.2, r * 1.0, r * 0.96, 0.002, 0, 0.99],
        [r * 0.3, r * 0.95, r * 0.98, 0, 0.002, 1.02],
        [r * 0.76, r * 0.66, r * 0.64, 0, 0, 1.03],
        [r, r * 0.22, r * 0.22, 0, 0, 1.04],
      ]
    : [
        [-r, r * 0.28, r * 0.28, 0, 0, 0.86],
        [0, r, r * 0.96, 0, 0, 1.0],
        [r, r * 0.26, r * 0.26, 0, 0, 1.03],
      ];
  const s0 = m.positions.length;
  m.loft(snowBright, rows, { count: detail ? 10 : 6 });
  if (detail) {
    m.transform(s0, (x, y, z) => {
      const k = 1 + 0.06 * Math.sin(x * 80 + seed) * Math.cos(y * 75 - z * 65);
      return [x * k, y * k, z * k];
    });
  }
  addSnowMesh(m, group);
  return { group };
}

// 3b. 雪の山（戸口の脇に雪かきで寄せた雪山）。原点: 底面中央の地面。size=1 で幅約 1.45 m × 奥行 1.08 m × 高 0.58 m。
export function makeYukiyama({ size = 1.0, seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 349);
  const s = Math.max(0.25, size);
  const rx = 0.72 * s,
    rz = 0.54 * s,
    h = 0.58 * s;
  const rows = detail
    ? [
        [0.0, rx * 1.04, rz * 1.04, 0, 0, 0.84],
        [h * 0.16, rx * 0.96, rz * 0.95, 0, 0, 0.92],
        [h * 0.38, rx * 0.82, rz * 0.81, 0.04 * s, 0.02 * s, 0.97],
        [h * 0.62, rx * 0.62, rz * 0.61, 0.06 * s, 0.01 * s, 1.0],
        [h * 0.84, rx * 0.36, rz * 0.35, 0.04 * s, -0.02 * s, 1.03],
        [h * 0.96, rx * 0.16, rz * 0.15, 0.02 * s, -0.02 * s, 1.04],
        [h, rx * 0.05, rz * 0.05, 0.02 * s, -0.02 * s, 1.05],
      ]
    : [
        [0.0, rx * 1.04, rz * 1.04, 0, 0, 0.85],
        [h * 0.42, rx * 0.8, rz * 0.78, 0.04 * s, 0, 0.98],
        [h * 0.85, rx * 0.34, rz * 0.32, 0.03 * s, 0, 1.03],
        [h, rx * 0.06, rz * 0.06, 0.02 * s, 0, 1.05],
      ];
  const s0 = m.positions.length;
  m.loft(snowBright, rows, { count: detail ? 22 : 9 });
  if (detail) {
    // 鋤で放り上げて寄せた自然な 2 山の起伏（y に比例させるので底面は折れず綺麗に接地）
    const ph = seed * 1.9;
    m.transform(s0, (x, y, z) => {
      const a = Math.atan2(z, x);
      const t = y / h;
      const lobe = 1 + 0.09 * Math.sin(a * 2 + ph) + 0.05 * Math.cos(a * 3 - ph * 0.7) + 0.03 * Math.sin(a * 5 + ph);
      const bump = 1 + 0.06 * Math.sin((x * 4.8) / s + ph) * Math.cos((z * 5.2) / s) * Math.sin(t * Math.PI);
      const shoulder = 1 + 0.16 * Math.exp(-(((x + 0.3 * s) / (0.38 * s)) ** 2 + (z / (0.4 * s)) ** 2)) * (1 - t * 0.45);
      return [x * lobe, y * bump * shoulder, z * lobe];
    });
  }
  addSnowMesh(m, group);
  return { group };
}

// 3c. 雪うさぎ（漆塗りの盆に載せた、南天の実の赤い目と緑の葉の耳の雪うさぎ）。原点: 盆の底面中央。
export function makeYukiusagi({ seed = 0, detail = true } = {}) {
  const group = node(),
    tray = new Parts(detail, seed + 401),
    snow = new Parts(detail, seed + 419);
  const lacquer = seed % 2 ? 0x261d1b : 0x7b271d,
    gold = 0xc59a4a,
    berry = 0xc9221a,
    leaf = 0x2c5c26,
    leafHi = 0x457b37;

  // 1) 漆塗りの丸盆（径 0.28 m、高さ 2.4 cm。上端を縁に沿って一周する細い金縁付き）
  tray.loft(
    lacquer,
    [
      [0.0, 0.118, 0.118, 0, 0, 0.8],
      [0.006, 0.132, 0.132, 0, 0, 0.9],
      [0.024, 0.142, 0.142, 0, 0, 1.0],
      [0.024, 0.132, 0.132, 0, 0, 0.94],
      [0.011, 0.124, 0.124, 0, 0, 0.88],
      [0.011, 0.01, 0.01, 0, 0, 0.9],
    ],
    { count: detail ? 14 : 8 },
  );
  if (detail) {
    // 縁の上だけに細い金縁リングを張る（内底を塞がない）
    const rn = 14;
    for (let i = 0; i < rn; i++) {
      const a0 = (tau * i) / rn,
        a1 = (tau * (i + 1)) / rn;
      const p = (r, a) => [r * Math.sin(a), 0.0246, r * Math.cos(a)];
      tray.face(gold, p(0.133, a0), p(0.142, a0), p(0.142, a1), p(0.133, a1), 1.02);
    }
  }

  // 2) ふっくら座った白い雪うさぎ本体（お尻を丸く、顔先をわずかに前 +z へ絞った卵形＋しっぽ玉）
  const rRows = detail
    ? [
        [0.011, 0.056, 0.072, 0, -0.004, 0.88],
        [0.028, 0.066, 0.086, 0, -0.002, 0.96],
        [0.054, 0.067, 0.088, 0, 0.0, 1.0],
        [0.08, 0.058, 0.076, 0, 0.004, 1.03],
        [0.102, 0.04, 0.054, 0, 0.008, 1.04],
        [0.114, 0.018, 0.025, 0, 0.01, 1.05],
      ]
    : [
        [0.011, 0.058, 0.074, 0, 0, 0.88],
        [0.056, 0.067, 0.088, 0, 0, 1.0],
        [0.112, 0.02, 0.028, 0, 0.008, 1.04],
      ];
  snow.loft(snowBright, rRows, { count: detail ? 14 : 7 });
  // 丸い雪のしっぽ
  snow.oval(snowBright, 0, 0.036, -0.086, 0.02, 0.02, 0.02, detail ? 6 : 4);
  addSnowMesh(snow, group);

  // 3) 南天の赤い実の目（左右）と、頭の上から斜め後ろへ伸びる緑の葉の耳 2 枚
  for (const s of sides) {
    tray.oval(berry, s * 0.036, 0.073, 0.068, 0.009, 0.009, 0.008, detail ? 6 : 4);
    // 緑の照り葉の耳（少し外へ開いて後ろ斜め上に反る）
    const p0 = [s * 0.018, 0.104, 0.012],
      p1 = [s * 0.044, 0.128, -0.028],
      p2 = [s * 0.064, 0.135, -0.082],
      p3 = [s * 0.072, 0.125, -0.118];
    const w1 = 0.016,
      w2 = 0.015;
    tray.face(
      leaf,
      p0,
      [p1[0] + s * w1, p1[1] - 0.005, p1[2] + 0.004],
      [p2[0] + s * w2, p2[1] - 0.006, p2[2] + 0.004],
      p2,
      1.02,
    );
    tray.face(
      leafHi,
      p0,
      p2,
      [p2[0] - s * w2 * 0.8, p2[1] + 0.006, p2[2] - 0.004],
      [p1[0] - s * w1 * 0.8, p1[1] + 0.005, p1[2] - 0.004],
      0.96,
    );
    tray.face(leaf, [p2[0] + s * w2, p2[1] - 0.006, p2[2] + 0.004], p3, [p2[0] - s * w2 * 0.8, p2[1] + 0.006, p2[2] - 0.004], null, 1.0);
    if (detail) tray.rod(0x528842, p0, p2, 0.0022, 0.0014, 3);
  }
  // 盆の前脇に添えた南天の実 3 粒と小葉
  if (detail) {
    for (const [bx, bz] of [
      [-0.082, 0.056],
      [-0.068, 0.072],
      [-0.092, 0.074],
    ])
      tray.oval(berry, bx, 0.02, bz, 0.007, 0.007, 0.007, 5);
    tray.face(leaf, [-0.078, 0.015, 0.06], [-0.045, 0.022, 0.095], [-0.085, 0.02, 0.11], [-0.105, 0.018, 0.082]);
  }
  tray.add(group);
  return { group };
}

// 4a. ネツキの棒（館林の民俗書に名のみ。一般の「根っ木」をもとにした見立て）。
// 原点: 握る所（上寄り）、軸 +y、刺す先端は -y（tip: y = -0.30）、全長 42 cm。
export function makeNetsuki({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 503);
  const bark = [0x6e4b30, 0x5d4029, 0x7c5738][((seed | 0) % 3 + 3) % 3],
    shaved = 0xdbc59a,
    bend = ((seed % 3) - 1) * 0.008;
  // 樹皮の付いた自然木の棒（上端 +0.12 〜 削り始め -0.20）
  const rows = detail
    ? [
        [-0.2, 0.0125, 0.012, 0, 0, 0.92],
        [-0.1, 0.0132, 0.0128, bend * 0.4, 0.003, 0.96],
        [0.0, 0.014, 0.0135, bend, 0.004, 1.0],
        [0.08, 0.0148, 0.0142, bend * 0.6, 0.002, 1.02],
        [0.12, 0.0138, 0.0132, bend * 0.3, 0, 0.96],
      ]
    : [
        [-0.2, 0.0125, 0.012, 0, 0, 0.92],
        [0.0, 0.014, 0.0135, bend, 0, 1.0],
        [0.12, 0.0138, 0.0132, 0, 0, 0.96],
      ];
  m.loft(bark, rows, { count: detail ? 8 : 5 });
  // 上端の切り口（白木）と枝こぶ（根っ木らしい自然木の節）
  m.rod(shaved, [bend * 0.3, 0.118, 0], [bend * 0.3, 0.124, 0], 0.012, 0.011, detail ? 7 : 5);
  if (detail) {
    m.oval(bark, bend + 0.012, 0.055, 0.005, 0.009, 0.014, 0.008, 5);
    m.oval(0x4f3521, bend - 0.01, -0.065, -0.006, 0.006, 0.009, 0.006, 5);
  }
  // 下端 10 cm は小刀で斜めに削ぎ尖らせた白木の先（地面に刺さる）
  m.loft(
    shaved,
    detail
      ? [
          [-0.3, 0.0022, 0.0022, 0, 0, 0.92],
          [-0.26, 0.0072, 0.0068, 0, 0, 0.98],
          [-0.22, 0.0115, 0.011, 0, 0, 1.02],
          [-0.195, 0.0124, 0.0118, 0, 0, 0.96],
        ]
      : [
          [-0.3, 0.0025, 0.0025, 0, 0, 0.92],
          [-0.2, 0.0124, 0.0118, 0, 0, 1.0],
        ],
    { count: detail ? 7 : 5 },
  );
  m.add(group);
  return { group, grip: V(0, 0, 0), tip: V(0, -0.3, 0) };
}

// 4b. タケナンゴの竹べら 4 本 1 組（館林の民俗書に名のみ。一般の「竹返し」をもとにした見立て）。
// 原点: 4 本中央の底面。各竹べらは長さ 18 cm × 幅 1.8 cm × 厚さ 4 mm。表（青竹皮）と裏（白竹削り面）の色差をはっきり作る。
export function makeTakenango({ spread = 1, seed = 0, detail = true } = {}) {
  const group = node(),
    sticks = [];
  const skinCol = seed % 2 ? 0x6f8e44 : 0x8e8d44,
    nodeCol = 0x4e662e,
    backCol = 0xe8d9b2,
    edgeCol = 0xc5b182;
  const sp = clamp(spread, 0, 1);

  for (let i = 0; i < 4; i++) {
    const stick = node(group),
      m = new Parts(detail, seed + 557 + i * 17);
    const L = 0.09, // 半長 9 cm（全長 18 cm）
      W = 0.009, // 半幅 9 mm（全幅 1.8 cm）
      T = 0.004; // 厚さ 4 mm
    // 両端をわずかに丸めた竹べらの表（+y 青竹皮）・裏（y=0 白竹）・側面
    const xs = detail ? [-L, -L * 0.86, 0, L * 0.86, L] : [-L, L];
    const ws = detail ? [W * 0.62, W, W, W, W * 0.62] : [W, W];
    for (let j = 0; j < xs.length - 1; j++) {
      const x0 = xs[j],
        x1 = xs[j + 1],
        w0 = ws[j],
        w1 = ws[j + 1];
      // 表（青竹皮: やや丸みを帯びた上面）
      m.face(skinCol, [x0, T, -w0], [x1, T, -w1], [x1, T, w1], [x0, T, w0], 1.02);
      // 裏（白竹削り面）
      m.face(backCol, [x0, 0, w0], [x1, 0, w1], [x1, 0, -w1], [x0, 0, -w0], 0.96);
      // 両側面
      m.face(edgeCol, [x0, 0, -w0], [x1, 0, -w1], [x1, T, -w1], [x0, T, -w0], 0.9);
      m.face(edgeCol, [x1, 0, w1], [x0, 0, w0], [x0, T, w0], [x1, T, w1], 0.9);
    }
    // 両端の木口
    m.face(edgeCol, [-L, 0, -ws[0]], [-L, T, -ws[0]], [-L, T, ws[0]], [-L, 0, ws[0]], 0.85);
    m.face(edgeCol, [L, 0, ws[ws.length - 1]], [L, T, ws[ws.length - 1]], [L, T, -ws[ws.length - 1]], [L, 0, -ws[ws.length - 1]], 0.85);
    if (detail) {
      // 表の中央寄りに竹の節の細い筋（表裏を見分ける目印）
      const nx = (i % 2 ? 0.018 : -0.015);
      m.box(nodeCol, nx, T + 0.0008, 0, 0.0045, 0.0014, W * 2.02);
    }
    m.add(stick);
    // spread=1 で扇状・不規則に広げ（表裏混ぜる）、spread=0 で 4 本重ねて束ねる
    const flip = sp > 0.3 && (i + seed) % 2 === 1;
    const zPos = sp > 0 ? (i - 1.5) * (0.011 + 0.03 * sp) : 0;
    const xPos = sp > 0 ? ((i % 2) - 0.5) * 0.024 * sp : 0;
    const yPos = sp > 0 ? (flip ? T + (detail ? 0.0015 : 0) : 0) : i * (T + 0.0005);
    stick.position.set(xPos, yPos, zPos);
    stick.rotation.set(flip ? Math.PI : 0, sp * ((i - 1.5) * 0.16 + ((seed + i) % 3 - 1) * 0.08), 0);
    sticks.push(stick);
  }
  return { group, sticks };
}

// ---- 年始の供の持ち物（挟箱・年玉の扇箱盆・鞘つき長柄槍）----

// 5a. 挟箱（はさみばこ: 棒で肩に担ぐ黒漆塗りの箱。武士の供）。
// 原点: 肩に載る棒の位置 (0, 0, 0)。棒は z 軸（前 +z に握り grip: z=+0.26、後ろ -z に箱）。実在の家紋は入れず金丸のみ。
export function makeHasamibako({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 601);
  const lacquer = 0x1e1919,
    gold = 0xc9a046,
    cordCol = seed % 2 ? 0x4b2a4a : 0x263552,
    poleCol = 0x2a201c;
  // かつぎ棒（全長 1.64 m: z = -1.04 .. +0.60、肩に載る位置 z = 0 に当て布）
  m.rod(poleCol, [0, 0, -1.04], [0, 0, 0.6], 0.02, 0.02, detail ? 8 : 5);
  m.rod(0x3a4354, [0, 0, -0.07], [0, 0, 0.07], 0.023, 0.023, detail ? 8 : 5);
  for (const z of [-1.02, 0.57]) m.rod(gold, [0, 0, z], [0, 0, z + 0.032], 0.0225, 0.0225, detail ? 7 : 5);

  // 箱本体（棒の下後ろ側、中心 z = -0.58, y = -0.21、幅 0.38 × 奥行 0.56 × 高さ 0.34 m）
  const cz = -0.58,
    cy = -0.21,
    bw = 0.38,
    bl = 0.56,
    bh = 0.34;
  // 身（本体）と浅く被さる印籠蓋（上段 9 cm）
  m.box(lacquer, 0, cy - 0.035, cz, bw, bh - 0.07, bl);
  m.box(lacquer, 0, cy + bh * 0.5 - 0.045, cz, bw + 0.012, 0.09, bl + 0.012);
  // 棒を通す前後の金環（鐶）と棒受け金具
  for (const s of sides) {
    const zE = cz + s * (bl * 0.5 + 0.02);
    m.rod(gold, [0, cy + bh * 0.5 - 0.02, zE], [0, 0.015, zE], 0.014, 0.012, detail ? 6 : 4);
    m.rod(gold, [0, 0, zE - 0.016], [0, 0, zE + 0.016], 0.026, 0.026, detail ? 7 : 4);
  }
  // 四隅の鍍金角金具・縁金具・蓋の合わせ金筋
  if (detail) {
    for (const sx of sides) {
      for (const sz of sides) {
        for (const sy of sides) {
          m.box(gold, sx * (bw * 0.5 + 0.002), cy + sy * (bh * 0.5 - 0.028), cz + sz * (bl * 0.5 + 0.002), 0.042, 0.042, 0.042);
        }
      }
    }
    // 左右側面に無地の金丸（実在の家紋なし）
    for (const sx of sides) {
      const xFace = sx * (bw * 0.5 + 0.004);
      const r = 0.046,
        seg = 10;
      for (let i = 0; i < seg; i++) {
        const a0 = (tau * i) / seg,
          a1 = (tau * (i + 1)) / seg;
        m.face(
          gold,
          [xFace, cy - 0.02, cz],
          [xFace, cy - 0.02 + r * Math.sin(a0), cz + r * Math.cos(a0)],
          [xFace, cy - 0.02 + r * Math.sin(a1), cz + r * Math.cos(a1)],
          null,
          1.02,
        );
      }
    }
    // 蓋を押さえる太い掛け紐と結び房
    for (const sz of [-0.14, 0.14]) {
      m.box(cordCol, 0, cy, cz + sz, bw + 0.024, bh + 0.016, 0.016);
    }
  }
  m.add(group);
  return { group, grip: V(0, 0, 0.26), shoulder: V(0, 0, 0) };
}

// 5b. 年玉の扇の箱を載せた盆（商家の小僧が両手で持つ）。
// 原点: 盆の底面中央 (0, 0, 0)。grips: { right: (-0.155, 0.016, 0), left: (+0.155, 0.016, 0) }。
export function makeToshidama({ count = 3, seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 641);
  const lacquer = seed % 2 ? 0x261d1c : 0x5c201a,
    gold = 0xc9a046,
    paulownia = 0xe3d2ad,
    paperW = 0xf6f1e4,
    redMiz = 0xc93026;
  const tw = 0.32,
    td = 0.23,
    th = 0.026;
  // 漆塗りの角盆（底板＋立ち上がり縁 4 辺＋細い金縁）
  m.box(lacquer, 0, 0.006, 0, tw, 0.012, td);
  for (const s of sides) {
    m.box(lacquer, 0, th * 0.5, s * (td * 0.5 - 0.006), tw, th, 0.012);
    m.box(lacquer, s * (tw * 0.5 - 0.006), th * 0.5, 0, 0.012, th, td);
    if (detail) {
      m.box(gold, 0, th + 0.001, s * (td * 0.5 - 0.006), tw + 0.002, 0.003, 0.008);
      m.box(gold, s * (tw * 0.5 - 0.006), th + 0.001, 0, 0.008, 0.003, td + 0.002);
    }
  }
  // 白桐の扇子箱（長さ 23.5 cm × 幅 5.2 cm × 高さ 2.6 cm）を熨斗紙と紅白水引付きで積む
  const n = Math.max(1, Math.min(5, Math.round(count)));
  const slots = [
    [0, 0.012, -0.032],
    [0, 0.012, 0.032],
    [0, 0.039, 0.0],
    [0, 0.066, -0.028],
    [0, 0.066, 0.028],
  ];
  const bw = 0.235,
    bd = 0.052,
    bh = 0.026;
  for (let i = 0; i < n; i++) {
    const [bx, by, bz] = slots[i];
    const yc = by + bh * 0.5;
    m.box(paulownia, bx, yc, bz, bw, bh, bd);
    // 奉書紙の熨斗掛け（中央 13 cm 幅の白い掛け紙）
    m.box(paperW, bx, yc + 0.0008, bz, 0.125, bh + 0.002, bd + 0.0025);
    // 紅白の水引（赤と白の細い帯）と右肩の赤い折り熨斗
    m.box(redMiz, bx - 0.005, yc + 0.0016, bz, 0.007, bh + 0.004, bd + 0.0045);
    m.box(paperW, bx + 0.005, yc + 0.0016, bz, 0.007, bh + 0.004, bd + 0.0045);
    if (detail) {
      // 水引の結び目と赤い折り熨斗飾り
      m.oval(redMiz, bx, by + bh + 0.004, bz, 0.012, 0.005, 0.009, 5);
      m.box(redMiz, bx + 0.042, by + bh + 0.0025, bz - 0.01, 0.018, 0.003, 0.016);
      m.box(gold, bx + 0.042, by + bh + 0.004, bz - 0.01, 0.006, 0.002, 0.012);
    }
  }
  m.add(group);
  return { group, grips: { right: V(-0.155, 0.016, 0), left: V(0.155, 0.016, 0) } };
}

// 5c. 鞘つき長柄の槍（大身の武士の供）。原点: 右手の握り (0, 0, 0)、軸 +y、全長 2.75 m（y = -1.10 .. +1.65）。
// seed 偶数は黒熊毛の毛槍鞘、奇数は漆塗りの平三角槍鞘。
export function makeYari({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed + 701);
  const shaft = 0x221d1c,
    gold = 0xc9a046,
    redLac = 0x9b2d22,
    iron = 0x3a3838,
    fur = 0x1c1a1b;
  const furType = ((seed | 0) % 2 + 2) % 2 === 0;
  // 黒漆の長柄（y = -1.10 .. +1.18）と下端の鉄石突・千段巻きの段飾り
  m.rod(shaft, [0, -1.04, 0], [0, 1.18, 0], 0.0145, 0.016, detail ? 8 : 5);
  m.rod(iron, [0, -1.1, 0], [0, -1.03, 0], 0.013, 0.0165, detail ? 7 : 5);
  for (const y of [-0.95, 0.25, 0.88, 1.12]) {
    m.rod(gold, [0, y, 0], [0, y + 0.024, 0], 0.0175, 0.0175, detail ? 6 : 4);
  }
  if (detail) {
    for (const y of [0.92, 0.98, 1.04]) m.rod(redLac, [0, y, 0], [0, y + 0.025, 0], 0.017, 0.017, 6);
  }

  // 槍の鞘（上端 y = 1.18 .. +1.65）
  if (furType) {
    // 黒熊毛の毛槍鞘（ふっくら長い黒毛の房＋下の金輪と朱の結び紐）
    m.rod(gold, [0, 1.16, 0], [0, 1.2, 0], 0.024, 0.032, detail ? 8 : 5);
    m.loft(
      fur,
      detail
        ? [
            [1.19, 0.068, 0.068, 0, 0, 0.86],
            [1.27, 0.095, 0.095, 0, 0, 0.94],
            [1.38, 0.092, 0.092, 0, 0, 1.0],
            [1.51, 0.072, 0.072, 0, 0, 1.02],
            [1.61, 0.038, 0.038, 0, 0, 1.02],
            [1.65, 0.012, 0.012, 0, 0, 1.0],
          ]
        : [
            [1.19, 0.07, 0.07, 0, 0, 0.88],
            [1.38, 0.092, 0.092, 0, 0, 1.0],
            [1.65, 0.014, 0.014, 0, 0, 1.0],
          ],
      { count: detail ? 10 : 6, pleats: detail ? 0.1 : 0 },
    );
  } else {
    // 黒漆／朱漆の平三角槍鞘（細長く端正な槍鞘＋金縁）
    const sayaCol = seed % 4 === 1 ? shaft : redLac;
    m.rod(gold, [0, 1.16, 0], [0, 1.195, 0], 0.02, 0.024, detail ? 8 : 5);
    m.loft(
      sayaCol,
      detail
        ? [
            [1.19, 0.022, 0.018, 0, 0, 0.9],
            [1.3, 0.042, 0.024, 0, 0, 0.98],
            [1.46, 0.036, 0.02, 0, 0, 1.02],
            [1.59, 0.022, 0.014, 0, 0, 1.04],
            [1.65, 0.008, 0.006, 0, 0, 1.04],
          ]
        : [
            [1.19, 0.022, 0.018, 0, 0, 0.92],
            [1.38, 0.04, 0.022, 0, 0, 1.0],
            [1.65, 0.009, 0.007, 0, 0, 1.04],
          ],
      { count: detail ? 8 : 5 },
    );
    if (detail) {
      for (const s of sides) m.rod(gold, [s * 0.039, 1.32, 0], [s * 0.02, 1.59, 0], 0.0035, 0.003, 4);
    }
  }
  m.add(group);

  // 鞘元に結んだ朱色の下げ緒・垂れ房（風で揺れる userData.wind 支点）
  const tassel = node(group, 0, 1.175, 0.022);
  const tm = new Parts(detail, seed + 733);
  for (const s of sides) {
    tm.rod(redLac, [s * 0.008, 0, 0], [s * 0.024, -0.18, 0.01], 0.005, 0.007, detail ? 5 : 3);
    if (detail) tm.oval(redLac, s * 0.024, -0.195, 0.01, 0.01, 0.022, 0.01, 5);
  }
  tm.add(tassel);
  wind(group, tassel);

  return { group, grip: V(0, 0, 0), length: 2.75 };
}
