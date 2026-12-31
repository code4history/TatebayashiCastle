// 材料（描き方）。GLB の材料を、軽い陰影の材料に置き換え、次の 4 つをシェーダーに足す。
// 1. 根拠の色分け: 頂点の属性 _EV（[平面の根拠, 立体の根拠, 0, 0]）で、色を凡例の色に替える。
// 2. 選んだ物の強調: 頂点の属性 _OBJECTID が、選んだ番号と同じ面を黄色くする。
// 3. 粗い版とタイルの切り替え: 全域の粗い版（ノードが「タイルの名前/組」に分かれている）は、組と材料ごとに 1 つに束ねて持ち、
//    頂点ごとに「どのタイルの分か」を覚えておく。細かいタイルを読み込んだら、そのタイルの分の頂点を描かない
//    （ノードを 1 つずつ隠すのと同じ結果で、描く回数が少なくて済む）。
// 4. いまの地図: 地面の組（地面・水・道）に、地図の絵を、現地の座標で貼る。
// テクスチャは、GLB に埋め込まず、材料の名前で結ぶ（textures/manifest.json。viewer/README.md の「テクスチャの受け渡し」）。
import * as THREE from 'three';
import { SEASON_ORDER, seasonalLeaves, seasonBody, tracks, snowBody } from './seasons.js';
import { WIND_GLSL } from './wind.js';
import { evidenceGroups } from './describe.js';
import { decodeImage, withRetry } from './imageload.js';

/** 地図を貼る組（地面のように水平に広がるもの）。 */
export const GROUND_LAYERS = new Set(['terrain', 'water', 'roads']);

// 地面の踏みむらと木の濃淡を、タイルの境目で切れないよう現地の座標で重ねる。
function noiseMap() {
  const pixels = new Uint8Array(256 * 256);
  let s = 1825;
  for (let i = 0; i < pixels.length; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    pixels[i] = s >>> 24;
  }
  const t = new THREE.DataTexture(pixels, 256, 256, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

// 竹の笹葉・杉の針葉房・広葉の葉群の透過テクスチャを手続き生成して使い回す。
const TAKE_ALPHA = .42;

// 縮小した各段で、葉が透過判定を通る面積を原寸に近づける。
function takeMips(tex, source) {
  const cutoff = Math.ceil(255 * TAKE_ALPHA);
  let coverage = 0;
  for (let n = source.width; n >= 1; n /= 2) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, 0, 0, n, n);
    const pixels = g.getImageData(0, 0, n, n), data = pixels.data;
    const hist = new Uint32Array(256);
    for (let i = 3; i < data.length; i += 4) hist[data[i]]++;
    if (n === source.width) {
      coverage = hist.slice(cutoff).reduce((a, b) => a + b, 0) / (n * n);
    } else {
      let threshold = 255, sum = hist[255];
      while (threshold > 1 && sum < coverage * n * n) sum += hist[--threshold];
      const scale = Math.min(5, cutoff / threshold);
      for (let i = 3; i < data.length; i += 4) data[i] *= scale;
      g.putImageData(pixels, 0, 0);
    }
    tex.mipmaps.push(c);
  }
  tex.generateMipmaps = false;
}

const _foliageCache = new Map();
function foliageTexture(kind) {
  if (_foliageCache.has(kind)) return _foliageCache.get(kind);
  // 画面の無い所（Node での形の試験）では絵を作らない
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = kind === 'take_leaf' ? 512 : 256;
  const ctx = c.getContext('2d');
  let seed = kind === 'cedar_leaf' ? 4817 : 9133;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (kind === 'take_leaf') {
    // 一辺 1.2 m。上端中央から弓なりに下がる小枝に、細い葉を互い違いに付ける。
    const palette = ['#506c35', '#638337', '#789341', '#8ea849', '#a0b853', '#b3c769'];
    ctx.lineCap = 'round';
    // 小枝からさらに短い枝を分ける。左右の葉を一点に集めず、枝に沿ってずらす。
    function spray(x0, y0, cx, cy, x1, y1, n) {
      ctx.strokeStyle = '#738544';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      for (let k = 0; k < n; k++) {
        const t = .08 + .92 * (k + rand()) / n, q = 2 * t * (1 - t), s = (1 - t) ** 2;
        const x = s * x0 + cx * q + x1 * t * t, y = s * y0 + cy * q + y1 * t * t;
        const side = k % 2 ? 1 : -1;
        const len = 43 + rand() * 10, width = 5.4 + rand() * 1.2;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side * (.12 + .48 * rand()));
        ctx.fillStyle = palette[Math.floor(rand() * 3 + 3 * (1 - y / 512))];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(width * (1 + .44 * side), len * .38, 0, len);
        ctx.quadraticCurveTo(width * (-1 + .44 * side), len * .38, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    for (let j = 0; j < 9; j++) {
      const dx = (j - 4) * 52 + 14 * (rand() - .5);
      const dy = [128, 255, 382, 284, 401, 335, 270, 354, 188][j];
      const cx = dx * .88 + 70 * (rand() - .5), cy = 8 + rand() * 116;
      spray(256, 22, 256 + cx, cy, 256 + dx, dy, 20);
      for (let k = 0; k < 3; k++) {
        const t = .15 + .28 * k + .15 * rand(), q = 2 * t * (1 - t);
        const x = 256 + cx * q + dx * t * t, y = 22 * (1 - t) ** 2 + cy * q + dy * t * t;
        const end = Math.max(39, Math.min(473, x + (k % 2 ? -1 : 1) * (47 + rand() * 70)));
        spray(x, y, end, y + 22, end, Math.min(450, y + 80 + rand() * 114), 14);
      }
    }
  } else if (kind === 'cedar_leaf') {
    // 杉の枝葉: 下端 (y=252) が幹側、上端 (y=12) が枝先。細い針葉の房を幾重にも重ねる。
    ctx.lineCap = 'round';
    // 中央の枝軸と側枝
    ctx.strokeStyle = '#3b2b1d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 252);
    ctx.quadraticCurveTo(124, 140, 128, 28);
    ctx.stroke();
    const tones = ['#192d1b', '#223b23', '#2d4b29', '#3b5c31', '#4c6d39'];
    const drawTuft = (x, y, ang, len, tone) => {
      // 杉特有のふっくらとした針葉の房（中心の小塊＋周囲の細い針葉）
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.56, len * 0.44, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tone;
      for (let k = -3; k <= 3; k++) {
        const a = ang + k * 0.28 + (rand() - 0.5) * 0.16;
        const l = len * (0.70 + 0.42 * (1 - Math.abs(k) / 4)) * (0.85 + 0.3 * rand());
        ctx.lineWidth = 2.6 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        ctx.stroke();
      }
    };
    // 14 段の側枝に沿って針葉の房を密に配置（根元ほど広く、先端ほど細く尖る）
    for (let row = 0; row < 16; row++) {
      const f = row / 15; // 0=根元, 1=先端
      const cy = 244 - f * 224;
      const halfSpan = (1 - Math.pow(f, 1.15)) * 96 + 14;
      for (const side of [-1, 1]) {
        const bx = 128 + side * halfSpan * (0.72 + 0.28 * rand());
        const by = cy - (12 + 18 * (1 - f));
        if (row < 13) {
          ctx.strokeStyle = '#36281c';
          ctx.lineWidth = 2.6 * (1 - 0.5 * f);
          ctx.beginPath();
          ctx.moveTo(128, cy + 4);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
        const steps = Math.max(3, Math.round(halfSpan / 13));
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const px = 128 + (bx - 128) * u + (rand() - 0.5) * 8;
          const py = cy + (by - cy) * u + (rand() - 0.5) * 8;
          const baseAng = Math.atan2(by - cy, bx - 128);
          const toneIdx = Math.min(tones.length - 1, Math.floor((0.25 * u + 0.45 * f + 0.45 * rand()) * tones.length));
          drawTuft(px, py, baseAng + (rand() - 0.5) * 0.4, 15 + 11 * (1 - 0.4 * f), tones[toneIdx]);
        }
      }
      // 幹軸まわりの中央の房
      const cTone = tones[Math.min(tones.length - 1, Math.floor((0.35 * f + 0.5 * rand()) * tones.length))];
      drawTuft(128 + (rand() - 0.5) * 10, cy, -Math.PI / 2 + (rand() - 0.5) * 0.5, 18 + 8 * (1 - f), cTone);
    }
    // 枝先の細い針葉の穂
    for (let i = 0; i < 6; i++) {
      drawTuft(128 + (rand() - 0.5) * 12, 24 - i * 2.5, -Math.PI / 2 + (rand() - 0.5) * 0.35, 13, tones[3 + (i % 2)]);
    }
  } else {
    // 広葉樹の葉群: 小枝の骨組みの上に濃淡の違う丸みのある葉を約 230 枚重ねる。
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3d2e20';
    for (let b = 0; b < 7; b++) {
      const ang = -Math.PI * 0.85 + (b / 6) * Math.PI * 0.7;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(128, 175);
      ctx.lineTo(128 + Math.cos(ang) * 72, 145 + Math.sin(ang) * 72);
      ctx.stroke();
    }
    const palette = ['#213a1f', '#2c4c26', '#3a602e', '#4c7336', '#61883d', '#779b49'];
    // 奥の暗い葉 → 中間 → 上部の明るい葉の順に描画
    for (let i = 0; i < 235; i++) {
      const layer = i / 235;
      const a = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.62) * (102 + 12 * Math.sin(a * 3));
      const x = 128 + Math.cos(a) * dist * 1.04;
      const y = 132 + Math.sin(a) * dist * 0.96 - layer * 10;
      const rx = 7.5 + rand() * 8.5;
      const ry = rx * (0.48 + rand() * 0.32);
      const rot = a + (rand() - 0.5) * 1.2;
      const light = Math.max(0, Math.min(0.999, layer * 0.65 + (1 - y / 256) * 0.35 + (rand() - 0.5) * 0.22));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = palette[Math.floor(light * palette.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  if (kind === 'broad_leaf') tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  if (kind === 'take_leaf') {
    tex.flipY = false;
    takeMips(tex, c);
  }
  _foliageCache.set(kind, tex);
  return tex;
}

// 薬師堂の小絵馬（ema_me）。観性寺の薬師堂に残る絵馬にならい、「め」の字と目の絵を板に描く。
// 4 つの絵柄を 2 × 2 に並べた 1 枚（1 コマは 4:3）。字は筆の線で描き、書体のファイルは使わない。
let _emaTexture = null;
function drawMe(ctx, x, y, s, color, lw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw / s;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0.30, 0.20);
  ctx.quadraticCurveTo(0.34, 0.48, 0.44, 0.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.64, 0.12);
  ctx.bezierCurveTo(0.60, 0.42, 0.42, 0.76, 0.24, 0.76);
  ctx.bezierCurveTo(0.08, 0.76, 0.08, 0.46, 0.30, 0.36);
  ctx.bezierCurveTo(0.56, 0.24, 0.90, 0.34, 0.88, 0.60);
  ctx.bezierCurveTo(0.87, 0.78, 0.72, 0.88, 0.56, 0.88);
  ctx.stroke();
  ctx.restore();
}
function drawEye(ctx, x, y, w, ink, white) {
  const h = w * 0.5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x, y - h, x + w / 2, y);
  ctx.quadraticCurveTo(x, y + h, x - w / 2, y);
  ctx.closePath();
  ctx.fillStyle = white;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.07);
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, h * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = ink;
  ctx.fill();
}
function emaTexture() {
  if (_emaTexture) return _emaTexture;
  if (typeof document === 'undefined') return null;
  const W = 256, H = 192;
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * 2;
  const ctx = c.getContext('2d');
  let seed = 7351;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const ink = '#17130f', white = '#ddd6c6';
  const woods = ['#75604a', '#5d4a3a', '#927c62', '#84786a'];
  for (let k = 0; k < 4; k++) {
    // 板の絵柄 k は、UV の左下から (k % 2, k >> 1)。画面の絵は上が 0 なので、行を入れ替える
    const ox = (k % 2) * W, oy = (1 - (k >> 1)) * H;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.fillStyle = woods[k];
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { // 木目
      ctx.strokeStyle = `rgba(${rand() < 0.5 ? '30,22,16' : '210,196,170'},${0.05 + rand() * 0.10})`;
      ctx.lineWidth = 0.6 + rand() * 1.4;
      const y = rand() * H;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 6, W * 0.7, y + (rand() - 0.5) * 6, W, y + (rand() - 0.5) * 4);
      ctx.stroke();
    }
    if (k === 0) {
      // 黒い「め」3 つと、向かい合う目 4 段。上に、あせた朱の帯
      ctx.fillStyle = 'rgba(196,96,72,0.55)';
      ctx.fillRect(W * 0.22, H * 0.06, W * 0.56, H * 0.14);
      for (let r = 0; r < 4; r++) for (const fx of [0.37, 0.66]) drawEye(ctx, W * fx, H * (0.30 + r * 0.185), W * 0.13, ink, white);
      for (const fx of [0.04, 0.42, 0.73]) drawMe(ctx, W * fx, H * 0.40, H * 0.34, ink, 7);
    } else if (k === 1) {
      // 上を白く塗り残した山形と、白い「め」3 つ。目はうすい墨と朱
      ctx.fillStyle = 'rgba(226,220,206,0.9)';
      ctx.fillRect(0, 0, W, H * 0.34);
      ctx.fillStyle = woods[k];
      ctx.beginPath();
      ctx.moveTo(0, H * 0.36);
      ctx.quadraticCurveTo(W * 0.34, H * 0.30, W * 0.5, H * 0.10);
      ctx.quadraticCurveTo(W * 0.66, H * 0.30, W, H * 0.36);
      ctx.closePath();
      ctx.fill();
      for (let r = 0; r < 3; r++) for (const fx of [0.32, 0.72]) {
        drawEye(ctx, W * fx, H * (0.50 + r * 0.17), W * 0.15, 'rgba(23,19,15,0.55)', 'rgba(150,128,104,0.5)');
        ctx.strokeStyle = 'rgba(190,70,54,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W * (fx - 0.09), H * (0.55 + r * 0.17));
        ctx.lineTo(W * (fx + 0.09), H * (0.55 + r * 0.17));
        ctx.stroke();
      }
      for (const fx of [0.02, 0.38, 0.72]) drawMe(ctx, W * fx, H * 0.42, H * 0.36, 'rgba(240,236,226,0.95)', 8);
    } else if (k === 2) {
      // 大きな向かい目
      for (const fx of [0.28, 0.72]) {
        drawEye(ctx, W * fx, H * 0.52, W * 0.36, ink, white);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(W * (fx - 0.19), H * 0.30);
        ctx.quadraticCurveTo(W * fx, H * 0.14, W * (fx + 0.19), H * 0.30);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(23,19,15,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeRect(7, 7, W - 14, H - 14);
    } else {
      // 大きな「め」ひと文字
      drawMe(ctx, W * 0.5 - H * 0.42, H * 0.06, H * 0.86, ink, 15);
      ctx.fillStyle = 'rgba(190,70,54,0.75)';
      ctx.fillRect(W * 0.84, H * 0.72, W * 0.08, H * 0.14);
    }
    // 吊り穴と、板の縁の汚れ
    ctx.fillStyle = 'rgba(20,14,10,0.9)';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.055, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28,20,14,0.45)';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, W, H);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _emaTexture = tex;
  return tex;
}

const VS_HEAD = /* glsl */ `
attribute vec4 tbEv;
attribute float tbOid;
uniform int uEvMode;
uniform vec3 uEvPalette[16];
varying float vTint;
#ifdef TB_FOLIAGE
varying float vCrownUp;
#endif
#ifdef TB_CULM
varying vec2 vKan;
#endif
#ifdef TB_GROUND_UP
varying float vGroundUp;
#endif
uniform float uSelId;
varying vec3 vTbEv;
varying float vTbSel;
varying vec3 vTbWorld;
uniform bool uCut;
uniform mat4 uCutBox;
#ifdef TB_OVERVIEW
attribute vec2 tbOwn;
uniform sampler2D uTileMask;
#endif
`;

// 風になびく葉: 板ごとに東へしなり、細かくふるえる（wind.js の突風が、西から東へ渡る）。凪のときは動かない
const VS_WIND = /* glsl */ `
#ifdef TB_FOLIAGE
if (uWind.w > 0.) {
  vec3 tbW = (modelMatrix * vec4(position, 1.)).xyz;
  float tbG = tbWind(vec2(tbW.x, -tbW.z)), tbP = dot(tbW, vec3(1.7, 2.3, 1.1));
  vec3 tbD = vec3(.05 * tbG + .19 * tbG * tbG + .05 * tbG * sin(uWind.z * (3.1 + 2. * fract(tbP * .17)) + tbP),
                  .035 * tbG * sin(uWind.z * 4.3 + tbP * 1.3), .04 * tbG * sin(uWind.z * 2.7 + tbP * .7));
  #ifdef TB_TAKE
    tbD *= 2.35 * uv.y; // 稈に接する枝元を固定し、垂れた葉先を大きく振る。
  #endif
  transformed += tbD * mat3(modelMatrix);
}
#endif
`;

const VS_BODY = /* glsl */ `
vTbWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
{
  #ifdef TB_FOLIAGE
  vCrownUp = (mat3(modelMatrix) * normal).y;
  #endif
  #ifdef TB_GROUND_UP
  vGroundUp = normalize(mat3(modelMatrix) * normal).y;
  #endif
  #ifdef TB_CULM
  vKan = uv;
  #endif
  vTint = fract(tbOid * .618034);
  float tbCode = uEvMode == 2 ? tbEv.y : tbEv.x;
  vTbEv = uEvPalette[int(clamp(tbCode, 0.0, 15.0) + 0.5)];
  vTbSel = (uSelId > 0.5 && abs(tbOid - uSelId) < 0.5) ? 1.0 : 0.0;
}
// 伝説の景が、動く物に差し替える所（撞木と鐘・開く戸など。world.cut）。箱の中に丸ごと入る物の頂点を、画面の外へ飛ばす
// 地面（地形・道・広場の面）は、飛ばさない（地面に立つ物を、地面の下の根もとごと箱に入れられるように。清竜様の井戸）
#ifndef TB_GROUND
if (uCut) {
  vec3 tbC = abs((uCutBox * vec4(vTbWorld, 1.0)).xyz);
  if (max(tbC.x, max(tbC.y, tbC.z)) < 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
#endif
#ifdef TB_OVERVIEW
// 細かいタイルを読み込んである所は、粗い版を描かない（画面の外へ飛ばす）
if (tbOwn.x >= 0.0 && texture2D(uTileMask, tbOwn).r > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
`;

const FS_HEAD = /* glsl */ `
uniform int uEvMode;
uniform bool uScenic;
uniform int uSeason, uPlant, uSnow;
uniform vec3 uSaien; // 菜園の株を 1 つずつ描いている所 [東, 南, 半径 m]。その中では、町の模型の、低く寝た葉を描かない（saien.js）
uniform sampler2D uTracks;
uniform float uWet;
uniform sampler2D uGrain;
varying float vTint;
#ifdef TB_FOLIAGE
varying float vCrownUp;
#endif
#ifdef TB_CULM
varying vec2 vKan;
#endif
#ifdef TB_GROUND_UP
varying float vGroundUp;
#endif
varying vec3 vTbEv;
varying float vTbSel;
varying vec3 vTbWorld;
#ifdef TB_GROUND
uniform sampler2D uBase;
uniform vec4 uBaseRect;
uniform float uBaseOpacity;
uniform vec4 uEdge;
uniform float uEdgeWidth;
#endif
`;

const FS_BODY = /* glsl */ `
#if defined(TB_SIDE) && defined(USE_MAP)
{ // 急な法（土居の端の、立った面）: 真上から貼った草は縦に伸びるので、横から貼った草に替える
  vec3 tbF = normalize(cross(dFdx(vTbWorld), dFdy(vTbWorld)));
  vec4 tbT = texture2D(map, (abs(tbF.x) > abs(tbF.z) ? vTbWorld.zy : vTbWorld.xy) * TB_SIDE);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * tbT.rgb, smoothstep(.66, .42, abs(tbF.y)));
}
#endif
#ifdef TB_TAKE
// 真横からは圧縮された葉が線になりやすいので、交差するもう一方の房に譲る。
vec3 leafFace = normalize(cross(dFdx(vTbWorld), dFdy(vTbWorld)));
float facing = abs(dot(leafFace, normalize(cameraPosition - vTbWorld)));
diffuseColor.a *= smoothstep(.085, .23, facing);
#endif
if (uPlant == 5 && distance(vTbWorld.xz, uSaien.xy) < uSaien.z) discard;
#ifdef TB_DIRT
if (uScenic) {
  vec2 p = vTbWorld.xz / 256.;
  float broad = texture2D(uGrain,p*.67).r;
  float grit = texture2D(uGrain,p*48.).r;
  float dust = .45*broad + .29*texture2D(uGrain,p*2.6).r
             + .16*texture2D(uGrain,p*8.4).r + .10*grit;
  vec3 clay = mix(vec3(.41,.44,.46), vec3(.91,.98,1.08), smoothstep(.18,.76,dust));
  clay *= 1. + .40*(grit-.5);
  diffuseColor.rgb *= clay;
}
#endif
#ifdef TB_WOOD
if (uScenic) {
  vec2 uv = vec2(vTbWorld.x + vTbWorld.z * 1.31, vTbWorld.y) / 256.;
  float band = texture2D(uGrain,uv*vec2(6.5,.8)).r;
  float fibre = texture2D(uGrain,uv*vec2(85.,3.)).r;
  diffuseColor.rgb *= (.73+.46*vTint)*(.76+.28*band+.21*fibre);
}
#endif
#ifdef TB_CULM
if (uScenic && vKan.x > 1.) {
  // 横の整数部は年齢と節数。節間を伸縮する式は samurai_yard._take_node と共通。
  float age = floor(vKan.x / 100.);
  float count = mod(floor(vKan.x), 100.);
  float a = 6.283185 * vKan.y / count;
  float joint = vKan.y + .078 * count * sin(a);
  float t = fract(joint);
  float pitch = .19 / (1. + .49009 * cos(a));
  float d = (fract(joint + .5) - .5) * pitch;
  float aa = clamp(fwidth(joint) * pitch * .5, .0005, .008);
  // 薄緑から青竹色へ。稈の浅い溝は節をまたぐたびに反対側に移る。
  float x = fract(vKan.x);
  float groove = 1. - smoothstep(.03, .15, abs(x - mix(.32,.68,mod(floor(joint),2.))));
  vec3 col = mix(vec3(.296,.418,.122), vec3(.159,.283,.080), smoothstep(.04,.93,t));
  if (age == 0.) col = mix(vec3(.266,.497,.195), vec3(.209,.515,.407), smoothstep(.66,.93,t));
  if (age == 2.) {
    float spot = texture2D(uGrain, vec2(x * .014, vKan.y * .03)).r;
    col = mix(col * vec3(1.39,1.06,.86), vec3(.24,.26,.18), smoothstep(.58,.76,spot));
  }
  float fibre = .04 * sin(154. * x) * (1. - smoothstep(.01,.04,fwidth(x)));
  col *= 1. + fibre;
  col = mix(col, vec3(.56,.77,.39), .37 * groove);
  // 皮の跡の直下に蝋粉、8 mm 上の輪には下側の影と上側の照りを付ける。
  float wax = smoothstep(-.03,-.012,d) * (1. - smoothstep(-.005,0.,d));
  col = mix(col, vec3(.69,.80,.62), wax * (age == 0. ? .84 : .47));
  col *= 1. - .44 * (1. - smoothstep(.001,.004 + aa,abs(d - .005)));
  col = mix(col, vec3(.61,.71,.41), 1. - smoothstep(.001,.003 + aa,abs(d - .009)));
  col = mix(col, vec3(.135,.107,.077), 1. - smoothstep(.001,.003 + aa,abs(d)));
  diffuseColor.rgb = mix(col, diffuseColor.rgb, smoothstep(.12,.48,fwidth(joint)));
}
#endif
#ifdef TB_BARK
if (uScenic) {
  vec2 uv = vec2(vTbWorld.x * 1.13 + vTbWorld.z * 1.27, vTbWorld.y) / 32.;
  float furrow = texture2D(uGrain, uv * vec2(18., 1.8)).r;
  float fine = texture2D(uGrain, uv * vec2(54., 6.5)).r;
  vec3 tint = mix(vec3(.84, .76, .70), vec3(1.12, 1.02, .94), vTint);
  diffuseColor.rgb *= tint * (.66 + .44 * furrow + .18 * fine);
}
#endif
#ifdef TB_FOLIAGE
if (uScenic) {
  float dapple = texture2D(uGrain, (vTbWorld.xz + vTbWorld.y * 0.45) / 22.).r;
  vec3 tint = mix(vec3(.86, .92, .88), vec3(1.12, 1.08, .92), vTint);
  diffuseColor.rgb *= tint * (.86 + .28 * dapple);
  #ifdef TB_TAKE
    diffuseColor.rgb *= mix(.49, 1.06, smoothstep(-.28,.76,vCrownUp));
  #endif
}
#endif
${seasonBody}
${snowBody}
// 夕立に濡れた面（上を向いた面ほど）。土の道は色が濃くなり、くぼみに水がたまって空を映す
if (uWet > 0. && uEvMode == 0) {
  vec3 tbN = normalize(cross(dFdx(vTbWorld), dFdy(vTbWorld)));
  float wet = uWet * smoothstep(.12, .7, abs(tbN.y));
  #ifdef TB_DIRT
    vec2 tbQ = vTbWorld.xz / 256.;
    // 水たまりは、くぼみ（2〜3 m のむら）にだけ。縁は細かいむらで崩す
    float low = .74 * texture2D(uGrain, tbQ * .37).r + .20 * texture2D(uGrain, tbQ * 1.21 + .3).r + .06 * texture2D(uGrain, tbQ * 7.3).r;
    float full = smoothstep(.35, 1., uWet) * step(.9, abs(tbN.y)), depth = low + .05 * uWet;
    float pool = smoothstep(.700, .775, depth) * full, mud = smoothstep(.645, .715, depth) * full; // 水と、まわりのぬかるみ
    // 足もとの水は底の土が見え、遠くの水ほど空を映す
    float graze = pow(1. - abs(normalize(cameraPosition - vTbWorld).y), 3.);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .53, .52), wet) * (1. - .30 * mud);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * .72, vec3(.40, .46, .52), graze), pool * .92);
  #else
    diffuseColor.rgb *= mix(1., .68, wet);
  #endif
}
#ifdef TB_GROUND
// 地面は淡く塗る（広い面が濃い色だと、上に建つ物の色が読めない）
if (uEvMode > 0) diffuseColor.rgb = mix(vec3(0.66), vTbEv, 0.42);
#else
if (uEvMode > 0) diffuseColor.rgb = vTbEv;
#endif
#ifdef TB_GROUND
{
  vec2 tbB = (vec2(vTbWorld.x, -vTbWorld.z) - uBaseRect.xy) * uBaseRect.zw;
  vec4 tbC = texture2D(uBase, tbB);
  if (uBaseOpacity > 0.0 && tbB.x > 0.0 && tbB.x < 1.0 && tbB.y > 0.0 && tbB.y < 1.0) {
    diffuseColor.rgb = mix(diffuseColor.rgb, tbC.rgb, uBaseOpacity * tbC.a);
  }
}
#endif
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.05), 0.7 * vTbSel);
`;

// 作った範囲の端は、空の色へ溶かす（四角い板が宙に浮いて見えないように。その先は作っていない、という印にもなる）
const FS_END = /* glsl */ `
#if defined(TB_GROUND) && defined(USE_FOG)
if (uEdgeWidth > 0.0) {
  vec2 tbE = min(vTbWorld.xz - uEdge.xy, uEdge.zw - vTbWorld.xz);
  gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, smoothstep(0.0, uEdgeWidth, min(tbE.x, tbE.y)));
}
#endif
`;

export class Materials {
  /**
   * @param {Array<{code: number, color: number[]}>} legend manifest.json の evidence_legend
   */
  constructor(legend) {
    const palette = [];
    for (let i = 0; i < 16; i++) palette.push(new THREE.Color().setRGB(0.5, 0.5, 0.5, THREE.SRGBColorSpace));
    for (const row of legend || []) {
      if (row.code >= 0 && row.code < 16) {
        palette[row.code].setRGB(row.color[0] / 255, row.color[1] / 255, row.color[2] / 255, THREE.SRGBColorSpace);
      }
    }
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    blank.needsUpdate = true;
    const mask = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
    mask.needsUpdate = true;
    /** どの材料も、同じ uniform を見る（値を替えると、全部に効く）。 */
    this.uniforms = {
      uSeason: { value: 0 },
      uSaien: { value: new THREE.Vector3() },
      uWind: { value: new THREE.Vector4(0, 0, 0, 0) }, // [ふだんの強さ, 突風, 秒, 効かせるか]（weather.js）
      uWet: { value: 0 }, // 夕立の濡れ（0〜1）
      uTracks: { value: blank },
      uScenic: { value: false },
      uGrain: { value: noiseMap() },
      uEvMode: { value: 0 },
      uEvPalette: { value: palette },
      uSelId: { value: 0 },
      uTileMask: { value: mask },
      uBase: { value: blank },
      uBaseRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uBaseOpacity: { value: 0 },
      uEdge: { value: new THREE.Vector4(0, 0, 0, 0) },
      uCut: { value: false },
      uCutBox: { value: new THREE.Matrix4() }, // 世界の座標 → 箱の中が −1〜1
      uEdgeWidth: { value: 0 }, // 0 なら、端を溶かさない（AR の画面はこのまま）
    };
    this._cache = new Map();
  }

  setSeason(key, bounds, paths, objects, meshes) {
    const season = SEASON_ORDER.indexOf(key);
    if (season < 0) return false;
    const tkey = (paths ? 1 : 0) | (meshes?.length ? 2 : 0);
    if (key === 'yuki' && bounds && (!this._tracks || tkey > (this._tracksKey || 0))) {
      this._tracks?.dispose();
      this._tracks = tracks(bounds, paths, objects, meshes);
      this._tracksKey = tkey;
      this.uniforms.uTracks.value = this._tracks;
    }
    this.uniforms.uSeason.value = season;
    for (const m of this._cache.values()) {
      if (m.name === 'broad_leaf') m.map = seasonalLeaves(foliageTexture(m.name), season);
    }
    return true;
  }

  /**
   * テクスチャの台帳を渡す（無ければ、色だけで描く）。
   * @param {object|null} registry textures/manifest.json（materials/gen が書く）。materials[名前] = {texture, uv_m, tint_linear}、textures[名前] = {file}
   * @param {object|null} glbMaterials materials.json（まとめの段が書く）。名前 → {uv_m}。GLB の UV は、m を、この uv_m で割ってある
   * @param {(path: string) => Promise<ArrayBuffer>} read ファイルを読む口
   * @param {() => void} onChange テクスチャが届いた（描き直す）
   */
  setTextures(registry, glbMaterials, read, onChange) {
    this._registry = registry;
    this._glbMaterials = glbMaterials || {};
    this._read = read;
    this._onTexture = onChange;
    this._images = new Map(); // 絵のファイル → 読み込みの約束
    this._textures = new Map(); // 絵のファイル|倍率 → テクスチャ
  }

  /** 材料の名前に結んであるテクスチャ（無ければ null）。同じ絵は 1 度だけ読み、全部のタイルで使い回す。 */
  _textureFor(name) {
    const reg = this._registry;
    const spec = reg && reg.materials && reg.materials[name];
    const tex = spec && reg.textures && reg.textures[spec.texture];
    if (!tex) return null;
    // GLB の UV は「m ÷ GLB を書いたときの uv_m」。絵 1 枚は spec.uv_m（m）なので、その比だけ繰り返す
    const glbUv = (this._glbMaterials[name] && this._glbMaterials[name].uv_m) || spec.uv_m || 1;
    const repeat = Math.round((glbUv / (spec.uv_m || 1)) * 1e4) / 1e4;
    const key = `${tex.file}|${repeat}`;
    if (!this._textures.has(key)) {
      if (!this._images.has(tex.file)) {
        const type = tex.file.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
        this._images.set(tex.file, withRetry(async () => decodeImage(await this._read(`textures/${tex.file}`), type)));
      }
      const t = new THREE.Texture();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.repeat.set(repeat, repeat);
      const ready = this._images.get(tex.file).then(({ image, flipY }) => {
        t.image = image;
        t.flipY = flipY;
        t.needsUpdate = true;
        return t;
      });
      this._textures.set(key, ready);
    }
    // 色合い（tint）は材料ごと。絵を使い回す材料どうし（土の道と土の地面など）で、混ざらないように、絵とは別に返す
    return { ready: this._textures.get(key), tint: spec.tint_linear || null, uvM: spec.uv_m || 1 };
  }

  /**
   * GLB の材料から、この画面の材料を作る。同じ中身の材料は、使い回す。
   * @param {THREE.Material} src GLTFLoader が作った材料
   * @param {{flat: boolean, layer: string, overview: boolean, hasUv: boolean}} o
   */
  convert(src, o) {
    const ground = GROUND_LAYERS.has(o.layer);
    const groundUp = ground && !o.flat;
    const take = src.name === 'take_leaf';
    const foliage = take || src.name === 'cedar_leaf' || src.name === 'broad_leaf';
    const ema = src.name === 'ema_me';
    const bark = src.name === 'tree_trunk';
    const double = src.side === THREE.DoubleSide || foliage || ema;
    const opacity = src.opacity ?? 1;
    const key = src.map
      ? null
      : [src.name, src.color.getHexString(), opacity, foliage ? false : o.flat, double, ground, o.overview, o.layer === 'roads', o.hasUv].join('|');
    if (key && this._cache.has(key)) return this._cache.get(key);
    const m = new THREE.MeshLambertMaterial({
      name: src.name,
      color: foliage || ema ? new THREE.Color(1, 1, 1) : src.color.clone(),
      map: foliage ? foliageTexture(src.name) : ema ? emaTexture() : (src.map || null),
      alphaTest: take ? TAKE_ALPHA : foliage ? 0.40 : 0,
      flatShading: foliage || ema ? false : o.flat,
      side: double ? THREE.DoubleSide : THREE.FrontSide,
      transparent: opacity < 1,
      opacity,
    });
    if (src.name === 'broad_leaf') m.map = seasonalLeaves(m.map, this.uniforms.uSeason.value);
    const tex = !foliage && !ema && !src.map && o.hasUv && this._registry ? this._textureFor(src.name) : null;
    if (tex) {
      tex.ready.then((t) => {
        m.map = t;
        // 絵が色を持つので、材料の色は白（色だけ変えて使い回す材料は、倍率を掛ける）
        if (tex.tint) m.color.setRGB(tex.tint[0], tex.tint[1], tex.tint[2]);
        else m.color.setRGB(1, 1, 1);
        m.needsUpdate = true;
        if (this._onTexture) this._onTexture();
      }).catch((e) => console.warn(`テクスチャを読めない: ${src.name}`, e));
    }
    if (o.layer === 'roads') {
      // 道の面は、地面のすぐ上に浮かせてある。遠くでちらつかないように、少し手前に寄せて描く
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -2;
    }
    m.defines = {};
    if (o.overview) m.defines.TB_OVERVIEW = '';
    if (ground) m.defines.TB_GROUND = '';
    if (groundUp) m.defines.TB_GROUND_UP = '';
    if (take) m.defines.TB_TAKE = '';
    if (src.name === 'take_kan' && o.hasUv) m.defines.TB_CULM = '';
    if (foliage) m.defines.TB_FOLIAGE = '';
    if (bark) m.defines.TB_BARK = '';
    if (tex && ['rampart_grass', 'ground_grass'].includes(src.name)) m.defines.TB_SIDE = (1 / tex.uvM).toFixed(6);
    if (['road_soil', 'plaza_soil', 'block_town', 'ground_soil'].includes(src.name)) m.defines.TB_DIRT = '';
    if (/^(wood|machiya_wall|fence_board|roof_board|wall_board)/.test(src.name)) m.defines.TB_WOOD = '';
    const uniforms = this.uniforms;
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      const plants = { take_leaf: 6, hedge: 1, ground_grass: 2, rampart_grass: 2, crop_leaf: 2, paddy_soil: 3, paddy_stubble: 4, saien_leaf: 5 };
      const snow = { water: 0, moat_bed: 0, ema_me: 0, opening_dark: 0, tatami: 0, tatami_heri: 0, fusuma: 0, wood_floor: 0, hedge: 2, tree_trunk: 2,
        tree_leaf: 2, take_leaf: 2, bamboo_leaf: 2, saien_leaf: 2, road_soil: 3, plaza_soil: 3, ground_soil: 4, block_town: 4, block_jisha: 4 };
      shader.uniforms.uSnow = { value: snow[src.name] ?? 1 };
      shader.uniforms.uPlant = { value: plants[src.name] || 0 };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `${VS_HEAD}\n${WIND_GLSL}\n#include <common>`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VS_WIND}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${VS_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `${FS_HEAD}\n#include <common>`)
        .replace('#include <map_fragment>', `#include <map_fragment>\n${FS_BODY}`)
        // 葉と花は、裏にも光が透ける。板の裏表で、樹冠の法線を反転させない（反転させると、裏から見た板だけが、地面の照り返しの茶色になり、桜が、紙の箱を重ねたように見える）
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef TB_FOLIAGE\nnormal *= faceDirection;\n#endif')
        .replace('#include <fog_fragment>', `#include <fog_fragment>\n${FS_END}`);
    };
    m.customProgramCacheKey = () => `tb|${o.overview ? 1 : 0}|${ground ? 1 : 0}|${groundUp ? 1 : 0}|${foliage ? 1 : 0}|${bark ? 1 : 0}`;
    m.userData.shared = !!key;
    if (key) this._cache.set(key, m);
    return m;
  }

  /** 作った範囲（[x0, y0, x1, y1]。現地の座標）の端から width（m）を、空の色へ溶かす。0 でやめる。 */
  setEdgeFade(bounds, width) {
    this.uniforms.uEdge.value.set(bounds[0], -bounds[3], bounds[2], -bounds[1]);
    this.uniforms.uEdgeWidth.value = width;
  }

  /**
   * 色分けの色を決め直す。grouped が真なら、9 階級を 3 段＋いまの測量にまとめた色（まとめの代表の色）にする。
   * @returns {Array<{key: string, name: string, color: number[], codes: number[]}>} まとめの凡例（grouped のとき）
   */
  setPalette(legend, grouped) {
    const pal = this.uniforms.uEvPalette.value;
    const groups = evidenceGroups(legend);
    for (const row of legend || []) {
      if (!(row.code >= 0 && row.code < 16)) continue;
      const g = grouped ? groups.find((x) => x.codes.includes(row.code)) : null;
      const c = g ? g.color : row.color;
      pal[row.code].setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
    }
    return groups;
  }

  /** 色分け: 0 = ふつうの色・1 = 平面の根拠・2 = 立体の根拠。 */
  setEvidenceMode(mode) {
    this.uniforms.uEvMode.value = mode === 'plan' ? 1 : mode === 'form' ? 2 : 0;
  }

  setSelected(n) {
    this.uniforms.uSelId.value = n || 0;
  }
}
