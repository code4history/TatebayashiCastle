// 五職町（大工町・木挽町・材木町・鍛冶町・鞘町）および問屋・木綿問屋・六斎市の作業場・軒先表現。
// 建築本体と屋根材は館林の史料に従い、敷地の使い方・道具・木屑・炉・拵え棚で職種の差を表す推定表現
// （出典・参考図像は docs/research/storefronts.md）。
import * as THREE from 'three';

const HINOKI = 0xdec69c;
const SUGI = 0xc59660;
const PLANK_TINTS = [0xc9965c, 0xb88349, 0xd4a66e, 0xa8753e];
const BARK = 0x563b27;
const ENDGRAIN = 0xdcc096;
const WOOD = 0x764f33;
const DARK = 0x3b271d;
const SHED_ROOF = 0x6b533e;
const SHAVING = 0xe4d2ae;
const SAWDUST = 0xb9986b;
const IRON = 0x34383d;
const STEEL = 0x5c646d;
const WATER = 0x1c2e3a;
const CHARCOAL = 0x191817;
const STRAW = 0xb99d68;
const SHOJI = 0xe8ddc6;

// 前挽大鋸（幅の広い製材用の大鋸）の刃。ローカル +Y が上、+X が刃幅方向。
export function sawBladeGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.07, -0.46);
  s.lineTo(0.18, -0.43);
  s.quadraticCurveTo(0.31, -0.02, 0.23, 0.36);
  s.lineTo(0.02, 0.44);
  s.lineTo(-0.07, 0.36);
  // 背側をわずかに引き締める
  s.quadraticCurveTo(-0.04, 0.0, -0.07, -0.46);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  g.translate(0, 0, -0.006);
  g.computeVertexNormals();
  return g;
}

// 滑らかなガウス山形の鋸屑（のこくず）堆。底面 y=0、頂点 y=1、半径 0.5。
export function moundGeometry() {
  const rings = 7, segs = 18;
  const pos = [0, 1, 0];
  const idx = [];
  for (let r = 1; r <= rings; r++) {
    const t = r / rings;
    const rad = 0.5 * t;
    const h = r === rings ? 0 : Math.exp(-3.4 * t * t);
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const wobble = 1 + 0.08 * Math.sin(a * 3 + r * 0.7) * t;
      pos.push(rad * wobble * Math.cos(a), h, rad * wobble * Math.sin(a));
    }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
  for (let r = 1; r < rings; r++) {
    const row0 = 1 + (r - 1) * segs;
    const row1 = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      idx.push(row0 + s, row0 + sn, row1 + s, row1 + s, row0 + sn, row1 + sn);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 紙のように薄い、ゆるやかに巻いた鉋屑（かんな屑）の細片リボン。
export function shavingGeometry() {
  const segs = 14;
  const pos = [], idx = [];
  const w = 0.16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = t * Math.PI * 2.1;
    const rad = 0.12 + 0.28 * (1 - t * 0.55);
    const x = rad * Math.cos(a);
    const z = rad * Math.sin(a);
    const y0 = 0.01 + t * 0.14;
    pos.push(x, y0, z - w * 0.5);
    pos.push(x, y0 + 0.03, z + w * 0.5);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 反り（そり）と鍔・柄巻を備えた打刀・脇差の拵え（頂点色付き）。
// 全長 1.0（x: -0.50 が柄頭、-0.22 が鍔、+0.50 が鞘尻）。刃を上にした山なり（∩）・柄は向かって左。
export function katanaGeometry() {
  const pos = [], col = [], idx = [];
  const pushQuad = (a, b, c, d, rgb) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) col.push(...rgb);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  // 中心曲線: 打刀・脇差の正式な掛け方（中央が盛り上がる山なり ∩、刃を上）
  const yOf = (x) => -0.055 * (4 * x * x - 0.55);
  const segs = 16;
  const ringPts = (x, rx, ry) => {
    const yc = yOf(x);
    return [
      [x, yc + ry, 0],
      [x, yc, rx],
      [x, yc - ry, 0],
      [x, yc, -rx],
    ];
  };
  const xs = [];
  for (let i = 0; i <= segs; i++) xs.push(-0.50 + i / segs);
  for (let i = 0; i < segs; i++) {
    const x0 = xs[i], x1 = xs[i + 1];
    const xm = (x0 + x1) / 2;
    let ry0, rx0, ry1, rx1, rgb;
    if (xm < -0.25) {
      // 柄（つか・向かって左）：白鮫皮＋組紐柄巻の落ち着いた濃色
      ry0 = 0.019; rx0 = 0.011;
      ry1 = 0.020; rx1 = 0.012;
      rgb = i % 2 === 0 ? [0.74, 0.72, 0.66] : [0.32, 0.30, 0.28];
    } else if (xm < -0.21) {
      // 鍔（つば）と切羽（金・鉄のアクセント）
      ry0 = 0.052; rx0 = 0.036;
      ry1 = 0.052; rx1 = 0.036;
      rgb = [0.58, 0.46, 0.24];
    } else {
      // 鞘（さや・右へ延びる）：インスタンス色を活かしつつ鞘尻へわずかに絞る
      const taper = 1.0 - 0.20 * ((x0 + 0.21) / 0.71);
      ry0 = 0.022 * taper; rx0 = 0.011 * taper;
      const taper1 = 1.0 - 0.20 * ((x1 + 0.21) / 0.71);
      ry1 = 0.022 * taper1; rx1 = 0.011 * taper1;
      rgb = [0.96, 0.96, 0.96];
    }
    const r0 = ringPts(x0, rx0, ry0);
    const r1 = ringPts(x1, rx1, ry1);
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      pushQuad(r0[k], r1[k], r1[kn], r0[kn], rgb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 鍛冶屋の鎌（かま）の湾曲した鉄刃。
export function sickleGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.18, 0.08, 0.28, -0.06);
  s.quadraticCurveTo(0.16, 0.01, 0, -0.045);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  g.translate(0, 0, -0.004);
  g.computeVertexNormals();
  return g;
}

// ---- 共通小物 ----

// 皮付き丸太（横倒し・X軸またはZ軸向き）。
function logHorizontal(put, x, y, d, len, diam, alongX = true) {
  if (alongX) {
    put('drum', x, y, d, diam, len, diam, BARK, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      put('drum', x + s * (len / 2 + 0.004), y, d, diam * 0.86, 0.012, diam * 0.86, ENDGRAIN, 0, Math.PI / 2);
    }
  } else {
    put('drum', x, y, d, diam, len, diam, BARK, Math.PI / 2, 0);
    for (const s of [-1, 1]) {
      put('drum', x, y, d + s * (len / 2 + 0.004), diam * 0.86, 0.012, diam * 0.86, ENDGRAIN, Math.PI / 2, 0);
    }
  }
}

// 縄掛けの菰包み・俵荷（問屋・炭俵用。角張った段ボールに見せない円筒＋縄バンド）。
function strawBale(put, x, y, d, diam, len, color = STRAW, alongZ = true) {
  if (alongZ) {
    put('round', x, y, d, diam, diam * 0.96, len, color);
    for (const dz of [-len * 0.26, 0, len * 0.26]) {
      const r = dz ? diam * 0.94 : diam * 1.02;
      put('drum', x, y, d + dz, r, 0.032, r, 0x6b4b2a, Math.PI / 2);
    }
  } else {
    put('round', x, y, d, len, diam * 0.96, diam, color);
    for (const dx of [-len * 0.26, 0, len * 0.26]) {
      const r = dx ? diam * 0.94 : diam * 1.02;
      put('drum', x + dx, y, d, r, 0.032, r, 0x6b4b2a, 0, Math.PI / 2);
    }
  }
}

// 桟木（さんぎ）を挟んだ水平の板材・角材積み（材木屋・木挽の挽き板用）。
function lumberStack(put, cx, d, width, depth, tiers, seed, alongX = true) {
  const tierH = 0.085;
  const stickH = 0.032;
  for (const s of [-0.36, 0.36]) {
    if (alongX) put('box', cx + s * width, 0.045, d, 0.10, 0.09, depth * 0.94, DARK);
    else put('box', cx, 0.045, d + s * depth, width * 0.94, 0.09, 0.10, DARK);
  }
  for (let t = 0; t < tiers; t++) {
    const y = 0.09 + t * (tierH + stickH) + tierH / 2;
    const wShrink = 1 - (t > tiers - 2 ? 0.06 : 0);
    const col = PLANK_TINTS[(seed + t) % PLANK_TINTS.length];
    if (alongX) {
      put('box', cx, y, d, width * wShrink, tierH, depth, col);
      if (t + 1 < tiers) {
        for (const s of [-0.34, 0, 0.34]) {
          put('box', cx + s * width * 0.9, y + tierH / 2 + stickH / 2, d, 0.055, stickH, depth * 0.96, DARK);
        }
      }
    } else {
      put('box', cx, y, d, width, tierH, depth * wShrink, col);
      if (t + 1 < tiers) {
        for (const s of [-0.34, 0, 0.34]) {
          put('box', cx, y + tierH / 2 + stickH / 2, d + s * depth * 0.9, width * 0.96, stickH, 0.055, DARK);
        }
      }
    }
  }
}

// ---- 1. 大工町（大工） ----

// manned は、職人（通行人の演出）が鉋を持って立つ店。台の上の鉋と曲尺は描かない。
function planingHorse(put, cx, d, span, near, seed, manned) {
  const beamL = Math.min(2.1, Math.max(1.35, span * 0.85));
  const horseH = 0.58;
  for (const s of [-0.34, 0.34]) {
    const lx = cx + s * beamL;
    put('box', lx, horseH, d, 0.08, 0.075, 0.44, WOOD);
    put('box', lx, horseH / 2, d - 0.16, 0.06, horseH, 0.06, WOOD, -0.14);
    put('box', lx, horseH / 2, d + 0.16, 0.06, horseH, 0.06, WOOD, 0.14);
  }
  put('box', cx, horseH + 0.09, d, beamL, 0.11, 0.12, HINOKI);
  if (near && !manned) {
    // 鉋（かんな）
    const px = cx + 0.14;
    put('box', px, horseH + 0.175, d, 0.25, 0.065, 0.082, 0x9b683b);
    put('box', px - 0.03, horseH + 0.22, d, 0.018, 0.085, 0.062, IRON, 0, -0.45);
    // 曲尺（さしがね）
    put('box', cx - beamL * 0.32, horseH + 0.15, d + 0.02, 0.32, 0.008, 0.022, STEEL);
    put('box', cx - beamL * 0.32 - 0.15, horseH + 0.15, d + 0.10, 0.022, 0.008, 0.18, STEEL);
  }
  if (near) {
    // 足元に繊細にまとまった白木の薄い鉋屑（小さく薄く、自然な密度で）
    for (let i = 0; i < 12; i++) {
      const a = seed * 5 + i * 2.1;
      const sx = cx + ((i % 6) / 5 - 0.5) * (beamL * 0.55) + Math.sin(a) * 0.06;
      const sd = d + 0.11 * Math.cos(a) + (i < 6 ? 0.02 : -0.05);
      const sz = 0.07 + (i % 3) * 0.02;
      put('shaving', sx, 0.008 + (i % 2) * 0.012, sd, sz, sz * 0.9, sz, i % 2 ? SHAVING : 0xdcc398, 0.12 * Math.sin(a), a);
    }
  }
}

function leaningJoinery(put, x, d, height, width, isShoji) {
  const tilt = -0.10;
  const cy = height / 2;
  put('box', x - width / 2 + 0.028, cy, d, 0.055, height, 0.038, HINOKI, tilt);
  put('box', x + width / 2 - 0.028, cy, d, 0.055, height, 0.038, HINOKI, tilt);
  put('box', x, 0.05, d + height * 0.05, width, 0.08, 0.038, HINOKI, tilt);
  put('box', x, height - 0.04, d - height * 0.045, width, 0.07, 0.038, HINOKI, tilt);
  const cols = isShoji ? 3 : 5;
  for (let c = 1; c < cols; c++) {
    const rx = x + (c / cols - 0.5) * (width - 0.1);
    put('box', rx, cy, d, 0.018, height - 0.14, 0.022, isShoji ? 0xe7d6b6 : 0xc8a272, tilt);
  }
  const rows = isShoji ? 6 : 4;
  for (let r = 1; r < rows; r++) {
    const ry = (r / rows) * (height - 0.16) + 0.08;
    const rd = d + (cy - ry) * Math.sin(-tilt);
    put('box', x, ry, rd, width - 0.1, 0.018, 0.022, isShoji ? 0xe7d6b6 : 0xc8a272, tilt);
  }
}

function carpenterLadder(put, x, d) {
  const h = 2.05, w = 0.42, tilt = -0.14;
  for (const s of [-0.5, 0.5]) put('box', x + s * w, h / 2, d, 0.045, h, 0.055, SUGI, tilt);
  for (let r = 0; r < 6; r++) {
    const ry = 0.28 + r * 0.30;
    const rd = d + (h / 2 - ry) * Math.sin(-tilt);
    put('box', x, ry, rd, w - 0.02, 0.032, 0.035, HINOKI, tilt);
  }
}

function toolbox(put, x, d) {
  put('box', x, 0.13, d, 0.58, 0.24, 0.26, 0x8b623c);
  put('box', x, 0.26, d, 0.60, 0.028, 0.28, DARK);
  put('box', x, 0.30, d, 0.14, 0.03, 0.04, WOOD);
}

function daikuFront(f, put, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, span = b - a;
  if (span < 1.3) return;
  const disp = f.display || '';

  const bundleX = a + Math.min(0.62, span * 0.22);
  for (let i = 0; i < 3; i++) {
    put('box', bundleX, 0.055 + i * 0.068, 0.30, Math.min(1.15, span * 0.36), 0.058, 0.20, i % 2 ? HINOKI : SUGI);
  }

  if (f.sideYard) {
    const [l0, l1] = f.sideYard;
    const sx = (l0 + l1) / 2;
    const sw = Math.min(2.6, l1 - l0 - 0.8);
    if (sw > 1.2) {
      for (const zd of [-2.4, -4.0]) {
        put('box', sx, 0.56, zd, sw * 0.82, 0.08, 0.12, WOOD);
        for (const s of [-0.36, 0.36]) put('box', sx + s * sw * 0.82, 0.28, zd, 0.07, 0.56, 0.07, DARK);
      }
      if (!night) {
        for (const s of [-0.26, 0.26]) put('box', sx + s * sw * 0.7, 0.66, -3.2, 0.12, 0.12, 2.5, HINOKI);
        put('box', sx, 0.66, -3.2, sw * 0.58, 0.09, 0.09, SUGI);
      }
    }
  }

  if (night) return;

  if (disp === '軒先の建具と仕上げ材') {
    if (near) {
      leaningJoinery(put, cx - 0.35, 0.18, 1.68, 0.84, false);
      toolbox(put, cx + 0.55, 0.46);
    }
  } else {
    planingHorse(put, cx - 0.1, 0.78, Math.min(2.2, span - 0.5), near, f.seed, f.manned);
    if (near) {
      const isShoji = disp.includes('障子');
      leaningJoinery(put, Math.min(b - 0.52, cx + span * 0.28), 0.18, 1.68, 0.82, isShoji);
      if (disp.includes('組子')) carpenterLadder(put, Math.max(a + 0.30, cx - span * 0.34), 0.22);
      toolbox(put, Math.min(b - 0.40, cx + span * 0.32), 0.56);
    }
  }
}

// ---- 2. 木挽町（木挽） ----

function sawyerRig(put, cx, d, near, night, large = false) {
  const sc = large ? 1.25 : 0.88;
  const trestleH = 1.08 * sc;
  const beamL = 2.65 * sc;
  const beamW = 0.28 * sc;
  const angle = 0.52;

  const hiX = cx + 0.52 * sc;
  put('box', hiX, trestleH, d, 0.11 * sc, 0.11 * sc, 0.92 * sc, WOOD);
  for (const sz of [-0.38, 0.38]) {
    put('drum', hiX, trestleH / 2, d + sz * sc, 0.095 * sc, trestleH * 1.06, 0.095 * sc, BARK, sz * 0.22);
  }
  const loX = cx - 0.82 * sc;
  logHorizontal(put, loX, 0.14 * sc, d, 0.95 * sc, 0.26 * sc, false);

  const midX = (hiX + loX) / 2;
  const midY = (trestleH + 0.24 * sc) / 2 + 0.10 * sc;
  put('box', midX, midY, d, beamL, beamW, beamW * 1.05, SUGI, 0, angle);
  if (near) {
    put('box', midX + 0.22 * sc, midY + 0.13 * sc, d, beamL * 0.45, 0.014, beamW * 1.07, DARK, 0, angle);
  }

  // なだらかで低い淡茶色の鋸屑（のこくず）堆（三角錐に見せない柔らかな盛り上がり）
  put('mound', cx + 0.10 * sc, 0, d, 0.86 * sc, 0.14 * sc, 0.72 * sc, SAWDUST);
  if (near) {
    put('mound', cx - 0.24 * sc, 0, d + 0.16 * sc, 0.52 * sc, 0.06 * sc, 0.48 * sc, 0xa8885e);
    put('mound', cx + 0.34 * sc, 0, d - 0.12 * sc, 0.44 * sc, 0.05 * sc, 0.42 * sc, 0xa8885e);
  }

  if (night) return;

  const sawX = cx + 0.06 * sc;
  const sawY = midY + 0.02 * sc;
  put('saw', sawX, sawY, d, 0.92 * sc, 0.96 * sc, 1.0, IRON, 0, -0.18);
  put('drum', sawX + 0.14 * sc, sawY + 0.56 * sc, d, 0.042 * sc, 0.52 * sc, 0.042 * sc, WOOD, 0, -0.58);
}

function sawyerShed(put, cx, d, width, depth, near, night) {
  const hFront = 2.65, hBack = 2.25;
  const hw = width / 2, hd = depth / 2;
  for (const sx of [-1, 1]) {
    put('drum', cx + sx * (hw - 0.12), hFront / 2, d + hd - 0.12, 0.14, hFront, 0.14, BARK);
    put('drum', cx + sx * (hw - 0.12), hBack / 2, d - hd + 0.12, 0.14, hBack, 0.14, BARK);
  }
  put('box', cx, hFront - 0.08, d + hd - 0.12, width + 0.2, 0.11, 0.11, WOOD);
  put('box', cx, hBack - 0.08, d - hd + 0.12, width + 0.2, 0.11, 0.11, WOOD);
  for (const sx of [-1, 1]) {
    put('box', cx + sx * (hw - 0.12), (hFront + hBack) / 2 - 0.04, d, 0.10, 0.10, depth + 0.2, WOOD, -Math.atan2(hFront - hBack, depth));
  }
  const pitch = Math.atan2(hFront - hBack, depth);
  const slopeLen = Math.hypot(depth + 0.6, hFront - hBack);
  put('box', cx, (hFront + hBack) / 2 + 0.09, d, width + 0.55, 0.08, slopeLen, SHED_ROOF, -pitch);
  if (near) {
    for (const s of [-0.32, 0, 0.32]) {
      const rz = d + s * depth;
      const ry = (hFront + hBack) / 2 + 0.14 + s * (hFront - hBack);
      put('box', cx, ry, rz, width + 0.5, 0.045, 0.06, DARK, -pitch);
    }
  }
  sawyerRig(put, cx, d, near, night, width >= 3.2);
}

// 立て返しの架台。斜めに据えた大きな材に木挽が乗り、高い側を向いて、高い側の木口から低い側へ挽く。
// 北斎『冨嶽三十六景 遠江山中』（一対の支柱に据えた材の上と下で、大鋸を挽く 2 人）を参考にした推定。材と支柱の寸法は仮。
// angle は材の傾き、low は低い側の端の軸の高さ、stand は人の立つ所（材のまん中から軸に沿って。負は低い側）、d は正面の壁から材の軸まで。
// 人の立つ所は model3d/people_scenes.py の RIG が同じ値で出す（試験で突き合わせる）。
export const TATEGAESHI = { angle: 0.56, length: 3.9, thick: 0.34, width: 0.4, low: 0.3, stand: -0.75, cut: 0.5, d: 1.45, span: 3.4 };

function tategaeshiRig(put, cx, near, night, manned) {
  const { angle, length: L, thick: T, width: W, low, stand, cut, d } = TATEGAESHI;
  const c = Math.cos(angle), s = Math.sin(angle);
  const my = low + (L / 2) * s;
  // 材の軸に沿って t、上の面から外へ up の点
  const at = (t, up = 0) => [cx + t * c - (T / 2 + up) * s, my + t * s + (T / 2 + up) * c];
  put('box', cx, my, d, L, T, W, SUGI, 0, angle);
  for (const e of [-1, 1]) put('box', cx + e * (L / 2 + 0.003) * c, my + e * (L / 2 + 0.003) * s, d, 0.008, T * 0.96, W * 0.96, ENDGRAIN, 0, angle);
  // 低い側の枕の丸太と、高い側の支柱（2 本の丸太を交差させて縄で縛り、その上に材を載せる）
  logHorizontal(put, cx - (L / 2 - 0.32) * c, 0.13, d, 1.05, 0.26, false);
  const px = cx + 0.85 * c, lean = Math.atan2(0.68, 1.72);
  for (const e of [-1, 1]) put('drum', px, 0.86, d + e * 0.28, 0.1, 1.85, 0.1, BARK, -e * lean);
  put('drum', px, 1.5, d, 0.17, 0.09, 0.17, STRAW, Math.PI / 2);
  // 挽き目: 高い側の木口から、人の前（挽いている所）まで。その下に鋸屑
  const [sx] = at(stand);
  const from = stand + cut / c, len = L / 2 - from;
  const [kx, ky] = at(from + len / 2, 0.004);
  put('box', kx, ky, d, len, 0.01, 0.016, DARK, 0, angle);
  put('mound', sx + cut + 0.12, 0, d, 0.95, 0.13, 0.72, SAWDUST);
  if (near) {
    // 墨を打った線（次に挽く所）と、挽き目に打った楔
    for (const e of [-1, 1]) {
      const [lx, ly] = at(0, 0.002);
      put('box', lx, ly, d + e * 0.11, L - 0.06, 0.004, 0.006, 0x2b2420, 0, angle);
    }
    const [wx, wy] = at(L / 2 - 0.5, 0.03);
    put('box', wx, wy, d, 0.05, 0.11, 0.03, HINOKI, 0, angle);
    put('mound', sx + cut - 0.3, 0, d + 0.2, 0.5, 0.06, 0.46, 0xa8885e);
  }
  if (night || manned) return;
  // 人のいない昼は、大鋸を挽き目に残す
  const [bx, by] = at(from, 0);
  put('saw', bx + 0.02, by - 0.12, d, 0.92, 0.96, 1.0, IRON, 0, -0.1);
  put('drum', bx - 0.08, by + 0.4, d, 0.042, 0.3, 0.042, WOOD, 0, 0.9);
}

function kobikiFront(f, put, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, span = b - a;
  const disp = f.display || '';
  // 木挽が働くのは、軒先の立て返しの架台（間口が足りる店）。小屋の中の架台は、道具を置いたまま。
  const big = span >= TATEGAESHI.span;

  if (f.sideYard) {
    const [l0, l1] = f.sideYard;
    const sw = Math.min(3.1, l1 - l0 - 0.35);
    const sx = (l0 + l1) / 2;
    if (sw >= 2.0) {
      sawyerShed(put, sx, -4.6, sw, 3.4, near, night);
      for (let i = 0; i < 3; i++) logHorizontal(put, sx + (i - 1) * 0.42, 0.19, -1.9, 2.2, 0.34, false);
      logHorizontal(put, sx, 0.48, -1.9, 2.1, 0.30, false);
    }
  }

  if (Number.isFinite(f.yardBack) && f.yardBack >= 6) {
    const bd = -(f.yardBack + 1.6);
    sawyerShed(put, 0, bd, Math.min(4.0, Math.max(3.0, f.w * 0.58)), 3.5, near, night);
    for (let i = 0; i < 3; i++) logHorizontal(put, -1.2 + i * 0.42, 0.19, bd + 2.8, 2.4, 0.34, false);
    lumberStack(put, 1.15, bd + 2.7, 1.5, 0.9, 4, f.seed, true);
  }

  if (big) tategaeshiRig(put, cx, near, night, f.manned);
  if (span >= 1.5) {
    if (disp.includes('軒先の製材架台')) {
      if (!big) sawyerRig(put, cx - 0.15, 0.92, near, night, false);
      if (near && span > 2.6) logHorizontal(put, b - 0.55, 0.16, 0.44, 1.1, 0.28, true);
    } else {
      const lx = cx - span * 0.16;
      const logLen = Math.min(1.85, span * 0.48);
      logHorizontal(put, lx, 0.16, 0.46, logLen, 0.28, true);
      logHorizontal(put, lx, 0.16, 0.78, logLen, 0.26, true);
      logHorizontal(put, lx, 0.39, 0.62, logLen * 0.95, 0.24, true);
      lumberStack(put, cx + span * 0.26, 0.56, Math.min(1.35, span * 0.36), 0.52, 4, f.seed, true);
      if (near) put('mound', cx + span * 0.06, 0, 0.78, 0.46, 0.07, 0.42, SAWDUST);
    }
  }
}

// ---- 3. 材木町（材木屋） ----

function standingPlanks(put, startX, d, count, stepX, seed) {
  const tilt = -0.11;
  for (let i = 0; i < count; i++) {
    const h = 1.18 + i * 0.115;
    const x = startX + i * stepX;
    const col = PLANK_TINTS[(seed + i) % PLANK_TINTS.length];
    put('box', x, h / 2, d + h * 0.04, stepX * 0.86, h, 0.045, col, tilt);
  }
}

function tallTimberRack(put, cx, d, width, seed) {
  put('drum', cx - width / 2, 1.15, d, 0.10, 2.3, 0.10, BARK);
  put('drum', cx + width / 2, 1.15, d, 0.10, 2.3, 0.10, BARK);
  put('box', cx, 1.95, d, width + 0.25, 0.09, 0.09, WOOD);
  const n = Math.max(5, Math.floor(width / 0.24));
  for (let i = 0; i < n; i++) {
    const h = 2.45 + ((seed + i * 3) % 4) * 0.18;
    const x = cx + ((i + 0.5) / n - 0.5) * (width - 0.18);
    const col = PLANK_TINTS[(seed + i) % PLANK_TINTS.length];
    put('box', x, h / 2, d + 0.26, 0.13, h, 0.09, col, -0.15);
  }
}

function zaimokuFront(f, put, near, _night) {
  const [a, b] = f.lattice;
  const span = b - a;

  if (span >= 1.5) {
    const count = Math.max(5, Math.min(8, Math.floor((span * 0.48) / 0.18)));
    const step = 0.175;
    standingPlanks(put, a + 0.22, 0.18, count, step, f.seed);

    const stackW = Math.min(1.65, span - count * step - 0.45);
    if (stackW >= 0.75) {
      lumberStack(put, b - stackW / 2 - 0.14, 0.56, stackW, 0.56, 5, f.seed + 2, true);
    }
  }

  if (f.sideYard) {
    const [l0, l1] = f.sideYard;
    const sx = (l0 + l1) / 2;
    const sw = Math.min(3.2, l1 - l0 - 0.35);
    if (sw >= 1.6) {
      lumberStack(put, sx, -2.6, Math.min(sw, 2.2), 2.3, 13, f.seed, false);
      tallTimberRack(put, sx, -5.6, Math.min(sw, 2.2), f.seed + 1);
    }
  }

  if (Number.isFinite(f.yardBack) && f.yardBack >= 6) {
    const bd = -(f.yardBack + 1.4);
    lumberStack(put, -1.25, bd, 1.9, 2.5, 11, f.seed, false);
    lumberStack(put, 1.25, bd, 1.9, 2.5, 9, f.seed + 3, false);
    if (near) {
      for (let i = 0; i < 3; i++) logHorizontal(put, -0.6 + i * 0.42, 0.18, bd - 2.6, 2.4, 0.32, false);
    }
    tallTimberRack(put, 0, bd + 2.2, 2.6, f.seed + 2);
  }
}

// ---- 4. 鍛冶町（野鍛冶：房総のむら「夷隅屋」・『職人尽屏風』参考） ----

function kajiFront(f, put, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, w = b - a;
  if (w < 1.8) return;
  const span = Math.min(w - 0.14, 3.6);
  const left = cx - span / 2, right = cx + span / 2;

  // 昼夜とも軒先脇に残る砥石桶と丸い炭俵（縄掛け）
  if (near) {
    const wx = right - 0.30;
    put('box', wx, 0.17, 0.56, 0.44, 0.32, 0.34, WOOD);
    put('box', wx, 0.35, 0.56, 0.28, 0.08, 0.12, 0x9b9282);
    strawBale(put, left + 0.26, 0.22, 0.54, 0.36, 0.56, 0x9e8455, false);
  }

  if (night) return;

  // 昼：薄暗い土間の開口（火色を見るため暗く煤けた仕事場。煙突は設けない）
  put('box', cx, f.head / 2, 0.078, span, f.head, 0.032, 0x141110);
  for (const x of [left, right]) put('box', x, f.head / 2, 0.13, 0.13, f.head, 0.14, DARK);
  put('box', cx, f.head - 0.07, 0.13, span + 0.12, 0.14, 0.14, WOOD);
  put('box', right - 0.18, f.head / 2, 0.14, 0.32, f.head - 0.12, 0.05, 0x3b281c);

  // 奥の火床（ほど）：土壁の低い炉床＋室内側の土塗り火袋覆い＋熾きる赤橙の炭火
  const forgeX = left + span * 0.27;
  put('box', forgeX, 0.28, 0.24, 0.88, 0.54, 0.44, 0x3a3431);
  // 炉床上の炭の山と赤く熾きる火床（unlit ember + 温かい glow）
  put('mound', forgeX, 0.54, 0.25, 0.62, 0.14, 0.34, CHARCOAL);
  put('ember', forgeX, 0.60, 0.27, 0.40, 0.12, 0.20, 0xd93814);
  put('ember', forgeX + 0.03, 0.66, 0.28, 0.22, 0.12, 0.13, 0xff7e1f);
  put('ember', forgeX + 0.02, 0.70, 0.29, 0.10, 0.08, 0.08, 0xffd05a);
  put('glow', forgeX + 0.02, 0.74, 0.34, 1.05, 0.95, 1, 0xff7426);
  // 室内側の煤けた煙覆い（火袋：西洋煙突ではなく江戸の野鍛冶の屋内土壁フード）
  put('box', forgeX, 1.48, 0.26, 0.96, 0.58, 0.42, 0x2a2420, 0.18);

  if (!near) return;

  // 奥の煤けた板壁と神棚・注連縄
  const boards = Math.max(6, Math.ceil(span / 0.30));
  for (let i = 0; i < boards; i++) {
    put('box', left + span * (i + 0.5) / boards, f.head / 2, 0.102, span / boards - 0.014, f.head - 0.14, 0.014,
      i % 2 ? 0x201a16 : 0x1a1512);
  }
  put('box', cx + 0.15, 1.72, 0.15, 0.68, 0.04, 0.16, WOOD);
  put('drum', cx + 0.15, 1.66, 0.21, 0.045, 0.68, 0.045, STRAW, 0, Math.PI / 2);

  // 箱鞴（ふいご：火床の右脇に置く木製送風箱＋鉄帯＋押し棒＋羽口）
  const belX = forgeX + 0.78;
  if (belX < right - 0.60) {
    put('box', belX, 0.34, 0.26, 0.60, 0.38, 0.34, 0x6f4c30);
    for (const s of [-0.26, 0.26]) put('box', belX + s, 0.34, 0.27, 0.04, 0.40, 0.36, IRON);
    put('drum', belX + 0.40, 0.34, 0.28, 0.04, 0.36, 0.04, WOOD, 0, Math.PI / 2);
    put('drum', belX + 0.58, 0.34, 0.28, 0.08, 0.06, 0.08, DARK, 0, Math.PI / 2); // 把手
    put('drum', forgeX + 0.44, 0.42, 0.26, 0.07, 0.24, 0.07, 0x4b433e, 0, Math.PI / 2); // 羽口
  }

  // 金床（かなどこ：樹皮付きの太い丸太台＋鉄の金床＋赤熱した鉄棒＋火箸・向鎚）
  const anvilX = forgeX + 0.18;
  put('drum', anvilX, 0.24, 0.64, 0.42, 0.48, 0.42, BARK);
  put('drum', anvilX, 0.485, 0.64, 0.38, 0.015, 0.38, ENDGRAIN);
  put('box', anvilX, 0.56, 0.64, 0.34, 0.16, 0.18, IRON);
  put('box', anvilX + 0.19, 0.58, 0.64, 0.14, 0.09, 0.12, IRON); // 嘴
  // 赤く熱した鉄棒と鉄鎚（鍛冶の人が槌を持つ店では、置いた鉄鎚は描かない）
  put('ember', anvilX - 0.04, 0.65, 0.64, 0.22, 0.026, 0.032, 0xff6e1a);
  if (!f.manned) {
    put('box', anvilX + 0.14, 0.66, 0.66, 0.24, 0.026, 0.026, WOOD, 0, 0.12);
    put('box', anvilX + 0.24, 0.67, 0.66, 0.07, 0.065, 0.10, IRON);
  }

  // 焼き入れ水槽（金床の左脇）
  const tankX = Math.max(left + 0.26, anvilX - 0.52);
  put('box', tankX, 0.21, 0.64, 0.42, 0.40, 0.52, 0x5c402a);
  put('box', tankX, 0.40, 0.64, 0.35, 0.02, 0.45, WATER);

  // 右手前の農具掛け枠＆商品台（湾曲した鎌・鍬・包丁を分かりやすく陳列！）
  if (span > 2.2) {
    const shelfX = right - 0.72;
    // 掛け枠の柱と横桟
    for (const s of [-0.42, 0.42]) put('box', shelfX + s, 0.72, 0.32, 0.05, 1.44, 0.05, DARK);
    for (const hy of [0.46, 0.92, 1.32]) put('box', shelfX, hy, 0.32, 0.92, 0.045, 0.05, WOOD);
    // 湾曲した鎌（かま）3 丁を上段に並べて掛ける
    for (let i = 0; i < 3; i++) {
      const kx = shelfX - 0.30 + i * 0.26;
      put('drum', kx, 1.08, 0.35, 0.032, 0.44, 0.032, SUGI);
      put('sickle', kx, 1.29, 0.35, 0.85, 0.85, 1.0, STEEL);
    }
    // 下段の板台に平鍬（くわ）と包丁
    put('box', shelfX, 0.45, 0.46, 0.90, 0.045, 0.34, WOOD);
    for (let i = 0; i < 3; i++) {
      const ix = shelfX - 0.28 + i * 0.28;
      put('box', ix, 0.49, 0.50, 0.09, 0.014, 0.22, STEEL); // 包丁の広い刃
      put('drum', ix, 0.49, 0.34, 0.028, 0.14, 0.028, SUGI, Math.PI / 2);
    }
    // 脇に立て掛けた鍬（くわ）
    const hoeX = right - 0.18;
    put('drum', hoeX, 0.66, 0.56, 0.038, 1.28, 0.038, WOOD, -0.16);
    put('box', hoeX, 0.12, 0.64, 0.18, 0.24, 0.022, IRON, 0.42);
  }
}

// ---- 5. 鞘町（鞘師・研屋・柄巻屋・金具屋：歴博『職人風俗絵巻』参考） ----

function sayaFront(f, put, near, night) {
  if (night) return;
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, w = b - a;
  if (w < 1.6) return;
  const span = Math.min(w - 0.14, 3.2);
  const left = cx - span / 2, right = cx + span / 2;
  const disp = f.display || '';

  // 端正で明るい室内細工空間（奥に障子と白木柱・手前に畳縁風の小上がり）
  put('box', cx, f.head / 2, 0.076, span, f.head, 0.028, 0x3d2e22);
  for (const x of [left, right]) put('box', x, f.head / 2, 0.125, 0.12, f.head, 0.13, DARK);
  put('box', cx, f.head - 0.06, 0.125, span + 0.10, 0.12, 0.13, WOOD);
  // 奥の障子パネル（暗い穴ではなく、明るく清らかな細工職の店内に見せる！）
  put('box', cx, 0.42 + (f.head - 0.54) / 2, 0.096, span - 0.26, f.head - 0.58, 0.014, SHOJI);
  if (near) {
    const cols = Math.max(4, Math.round(span / 0.52));
    for (let i = 1; i < cols; i++) {
      put('box', left + (i / cols) * span, 0.42 + (f.head - 0.54) / 2, 0.108, 0.022, f.head - 0.58, 0.016, WOOD);
    }
    for (const ry of [0.85, 1.32]) {
      put('box', cx, ry, 0.108, span - 0.26, 0.022, 0.016, WOOD);
    }
  }
  // 小上がりの板縁と畳敷き
  put('box', cx, 0.19, 0.26, span - 0.08, 0.36, 0.38, 0x9c764c);
  put('box', cx, 0.38, 0.26, span - 0.14, 0.032, 0.34, 0x9a9c6d); // 畳表
  put('box', cx, 0.382, 0.425, span - 0.14, 0.034, 0.025, 0x26323e); // 紺の畳縁

  if (!near) return;

  if (disp.includes('研屋')) {
    // 研屋：軒先寄りの研ぎ桶（水桶）＋傾斜した砥石台＋複数砥石＋白鞘刀掛け
    const tx = cx - span * 0.18;
    put('box', tx, 0.22, 0.68, 0.72, 0.42, 0.56, WOOD);
    put('box', tx, 0.42, 0.68, 0.64, 0.02, 0.48, WATER);
    put('box', tx, 0.46, 0.68, 0.18, 0.03, 0.78, HINOKI, 0.16);
    put('box', tx, 0.51, 0.68, 0.11, 0.065, 0.26, 0xb8a88a, 0.16);
    put('box', tx + 0.48, 0.42, 0.42, 0.22, 0.055, 0.12, 0x948d80);
    // 脇の黒塗り刀掛けに反りのある白鞘 2 振り
    const rx = right - 0.66;
    put('box', rx, 0.42, 0.32, 0.68, 0.04, 0.18, 0x1c1919);
    for (const s of [-0.26, 0.26]) put('box', rx + s, 0.70, 0.32, 0.035, 0.56, 0.04, 0x1c1919);
    put('katana', rx, 0.64, 0.34, 0.96, 1.0, 1.0, HINOKI);
    put('katana', rx, 0.86, 0.34, 0.86, 1.0, 1.0, 0x201d1e);
    return;
  }

  const rackX = left + span * 0.28;
  const rackW = Math.min(1.16, span * 0.45);
  const deskX = right - span * 0.26;

  // 右側の端正な細工作業台
  put('box', deskX, 0.47, 0.38, Math.min(0.92, span * 0.36), 0.15, 0.40, 0x7c5636);

  if (disp.includes('柄巻屋')) {
    // 柄巻屋：黒塗り陳列棚に組紐の束・白い鮫皮・拵え柄
    put('box', rackX, 0.86, 0.28, rackW, 0.88, 0.16, 0x261e1a);
    const cordColors = [0x1f3954, 0x7c2924, 0x455339, 0x966e2e];
    for (let i = 0; i < 4; i++) {
      const y = 0.56 + i * 0.19;
      put('box', rackX, y, 0.33, rackW - 0.10, 0.022, 0.14, WOOD);
      put('drum', rackX - 0.22, y + 0.042, 0.34, 0.068, 0.26, 0.068, cordColors[i], 0, Math.PI / 2);
      put('drum', rackX + 0.18, y + 0.042, 0.34, 0.062, 0.22, 0.062, 0xe8e2d0, 0, Math.PI / 2);
    }
    // 作業台上の拵えは物理的に自然に横倒し（90°寝かせ）で置く
    put('katana', deskX, 0.56, 0.42, 0.78, 1.0, 1.0, 0x1f3954, Math.PI / 2);
  } else if (disp.includes('金具屋')) {
    // 金具屋：黒塗り展示箱に丸い鐔（鉄・赤銅・金覆輪）と金色小金具＋小金床
    put('box', rackX, 0.50, 0.42, rackW, 0.18, 0.38, 0x1d1a19);
    put('box', rackX, 0.66, 0.33, rackW - 0.06, 0.24, 0.05, 0x2c2420, -0.25);
    for (let i = 0; i < 5; i++) {
      const tx = rackX + ((i + 0.5) / 5 - 0.5) * (rackW - 0.16);
      put('drum', tx, 0.67, 0.38, 0.11, 0.018, 0.11, i % 2 ? IRON : 0x3b2c26, Math.PI / 2 - 0.25);
      put('drum', tx, 0.67, 0.385, 0.075, 0.020, 0.075, 0xcba14a, Math.PI / 2 - 0.25);
      put('box', tx, 0.61, 0.50, 0.045, 0.022, 0.06, 0xd4aa4f);
    }
    put('box', deskX, 0.58, 0.40, 0.12, 0.08, 0.10, IRON);
    put('box', deskX + 0.18, 0.57, 0.42, 0.16, 0.024, 0.024, WOOD);
  } else {
    // 鞘師：優美な黒漆塗りの刀掛け（4段）に、反りと鍔・柄巻を備えた白鞘・黒漆・朱溜塗の拵え！
    put('box', rackX, 0.42, 0.34, rackW * 0.92, 0.045, 0.22, 0x1c1919);
    for (const s of [-0.36, 0.36]) {
      put('box', rackX + s * rackW, 0.90, 0.34, 0.042, 0.96, 0.045, 0x1c1919);
      put('box', rackX + s * rackW, 0.46, 0.34, 0.075, 0.06, 0.18, 0x28211f);
    }
    put('box', rackX, 0.52, 0.34, rackW * 0.72, 0.032, 0.028, 0x9c7a36); // 金蒔絵風の横貫
    const sayaColors = [0x1c1a1c, 0x742419, 0x213144, HINOKI];
    for (let i = 0; i < 4; i++) {
      const y = 0.60 + i * 0.20;
      const len = i === 3 ? 0.92 : 1.02 - i * 0.04;
      put('katana', rackX, y, 0.36, len, 1.15, 1.15, sayaColors[i]);
    }
    // 右側の細工作業台上の加工中の白鞘（朴材・横倒しに寝かせる）と小鉋
    put('katana', deskX - 0.04, 0.56, 0.42, 0.88, 1.05, 1.05, HINOKI, Math.PI / 2);
    put('box', deskX + 0.22, 0.57, 0.48, 0.14, 0.04, 0.055, 0x9b683b);
  }
}

// ---- 6. 問屋・木綿問屋兼酒造・六斎市 ----

// 大八車（だいはちぐるま）のスポーク付き木製車輪。
function cartWheel(put, x, y, d, r) {
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ax = x + r * Math.cos(a);
    const ay = y + r * Math.sin(a);
    put('box', ax, ay, d, 0.065, 2 * Math.PI * r / segs + 0.02, 0.055, DARK, 0, a);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    put('box', x, y, d, r * 1.9, 0.036, 0.032, WOOD, 0, a);
  }
  put('drum', x, y, d, 0.16, 0.12, 0.16, IRON, Math.PI / 2);
}

function tonyaFront(f, put, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, span = b - a;
  if (span < 1.4) return;
  // 軒先脇の馬繋ぎ杭（昼夜残る）
  const postX = b - 0.24;
  put('drum', postX, 0.54, 0.96, 0.13, 1.08, 0.13, DARK);
  put('box', postX - 0.22, 0.88, 0.96, 0.48, 0.06, 0.06, WOOD);
  // 大八車の木製車輪を軒脇に立て掛け（昼夜残る）
  if (near) cartWheel(put, a + 0.52, 0.48, 0.24, 0.44);
  if (night) return;
  // 縄掛けした円筒形の菰包み・俵荷（段ボール箱に見せない！）
  const bx = cx - 0.10;
  for (let i = 0; i < 3; i++) {
    strawBale(put, bx + (i - 1) * 0.52, 0.25, 0.58, 0.48, 0.78, i % 2 ? STRAW : 0xa98d59, true);
  }
  for (let i = 0; i < 2; i++) {
    strawBale(put, bx + (i - 0.5) * 0.52, 0.64, 0.58, 0.46, 0.76, 0xbca069, true);
  }
  // 脇に黒漆・鉄金具の長持（ながもち）と担い棒
  if (near && span > 2.4) {
    const nx = cx + 1.05;
    put('box', nx, 0.28, 0.52, 0.88, 0.48, 0.46, 0x2c2019);
    for (const sx of [-0.42, 0.42]) put('box', nx + sx, 0.28, 0.52, 0.05, 0.50, 0.48, IRON);
    put('box', nx, 0.53, 0.52, 0.92, 0.04, 0.50, 0x221914);
    put('drum', nx, 0.58, 0.52, 0.055, 1.48, 0.055, WOOD, 0, Math.PI / 2); // 担い棒
  }
}

function cottonBrewFront(f, put, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, span = Math.min(2.8, b - a - 0.15);
  if (span < 1.4) return;
  const ballX = cx - span * 0.22;
  put('box', ballX, 2.48, 0.52, 0.025, 0.62, 0.025, WOOD);
  put('round', ballX, 2.06, 0.52, 0.52, 0.52, 0.52, 0x49522a);
  if (night) return;
  put('box', cx, 0.36, 0.50, span, 0.08, 0.68, WOOD);
  for (const s of [-1, 1]) put('box', cx + s * (span / 2 - 0.1), 0.17, 0.50, 0.08, 0.38, 0.52, DARK);
  for (let i = 0; i < 2; i++) {
    const x = cx - span * 0.34 + i * 0.56;
    put('drum', x, 0.74, 0.50, 0.52, 0.68, 0.52, 0xb28152);
    for (const h of [0.48, 0.58, 1.00]) put('drum', x, h, 0.50, 0.54, 0.036, 0.54, DARK);
    put('drum', x, 1.09, 0.50, 0.54, 0.035, 0.54, 0xceaa7c);
  }
  if (near) {
    const mx = cx + span * 0.26;
    const cols = [0xeae4d5, 0x2a4563, 0xd8cfb8, 0x3b5875];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        put('drum', mx + (c - 1) * 0.26, 0.52 + r * 0.21, 0.50, 0.21, 0.56, 0.21, cols[(r * 3 + c) % cols.length], Math.PI / 2);
      }
    }
  }
}

function marketFront(f, put, near, night) {
  if (night) return;
  const [a, b] = f.lattice;
  const cx = (a + b) / 2, span = Math.min(2.8, b - a - 0.14);
  if (span < 1.3) return;
  const disp = f.display || '';

  put('box', cx, 0.018, 0.72, span, 0.025, 0.92, STRAW);

  if (disp.includes('古着')) {
    const poleH = 2.08;
    for (const s of [-0.5, 0.5]) put('drum', cx + s * span, poleH / 2, 0.64, 0.05, poleH, 0.05, WOOD);
    put('drum', cx, poleH - 0.06, 0.64, 0.04, span + 0.3, 0.04, 0xa8925a, 0, Math.PI / 2);
    const robes = [0x263f57, 0x7a4236, 0x525d45, 0x624d66, 0x384d5e];
    const n = Math.max(3, Math.min(5, Math.floor(span / 0.52)));
    for (let i = 0; i < n; i++) {
      const x = cx + ((i + 0.5) / n - 0.5) * (span - 0.22);
      put('bolt', x, poleH - 0.58, 0.65, 0.42, 0.96, 1.0, robes[(f.seed + i) % robes.length]);
    }
  } else if (disp.includes('笠')) {
    const n = Math.max(3, Math.min(5, Math.floor(span / 0.54)));
    for (let i = 0; i < n; i++) {
      const x = cx + ((i + 0.5) / n - 0.5) * (span - 0.24);
      const stacks = 3 + ((f.seed + i) % 3);
      for (let k = 0; k < stacks; k++) {
        put('mound', x, 0.03 + k * 0.10, 0.68, 0.52, 0.16, 0.52, k % 2 ? 0xd9c28a : 0xcab076);
      }
    }
  } else if (disp.includes('そうめん')) {
    put('box', cx, 0.36, 0.68, span * 0.92, 0.06, 0.66, WOOD);
    for (const s of [-0.4, 0.4]) put('box', cx + s * span * 0.92, 0.18, 0.68, 0.06, 0.36, 0.54, DARK);
    const boxes = Math.max(2, Math.min(4, Math.floor(span / 0.62)));
    for (let i = 0; i < boxes; i++) {
      const x = cx + ((i + 0.5) / boxes - 0.5) * (span * 0.85);
      put('box', x, 0.44, 0.68, 0.50, 0.09, 0.44, HINOKI);
      if (near) {
        for (let j = -2; j <= 2; j++) {
          put('drum', x + j * 0.08, 0.50, 0.68, 0.055, 0.34, 0.055, 0xf4f0e4, Math.PI / 2);
        }
      }
    }
  } else {
    const baskets = Math.max(3, Math.min(5, Math.floor(span / 0.54)));
    const veg = [0x4c7a38, 0x678f40, 0xebeadf, 0x5c843c, 0xc97b38];
    for (let i = 0; i < baskets; i++) {
      const x = cx + ((i + 0.5) / baskets - 0.5) * (span - 0.24);
      put('drum', x, 0.11, 0.72, 0.44, 0.18, 0.44, 0x9b7949);
      put('round', x, 0.22, 0.72, 0.38, 0.18, 0.38, veg[(f.seed + i) % veg.length]);
    }
    if (disp.includes('連尺') && near) {
      const rx = b - 0.28;
      for (const s of [-0.14, 0.14]) put('box', rx + s, 0.56, 0.22, 0.04, 1.05, 0.04, WOOD, -0.14);
      for (const h of [0.22, 0.56, 0.88]) put('box', rx, h, 0.24, 0.36, 0.04, 0.04, WOOD, -0.14);
      put('box', rx, 0.18, 0.38, 0.36, 0.04, 0.30, WOOD);
    }
  }
}

export function isCraftTrade(trade) {
  return (
    trade === '大工' || trade === '木挽' || trade === '材木' || trade === '鍛冶' || trade === '鞘・刀装具' ||
    trade === '問屋' || trade === '木綿問屋・酒造' || trade === '六斎市'
  );
}

export function craftFront(f, put, near, night) {
  if (!f.lattice) return;
  if (f.trade === '大工') daikuFront(f, put, near, night);
  else if (f.trade === '木挽') kobikiFront(f, put, near, night);
  else if (f.trade === '材木') zaimokuFront(f, put, near, night);
  else if (f.trade === '鍛冶') kajiFront(f, put, near, night);
  else if (f.trade === '鞘・刀装具') sayaFront(f, put, near, night);
  else if (f.trade === '問屋') tonyaFront(f, put, near, night);
  else if (f.trade === '木綿問屋・酒造') cottonBrewFront(f, put, near, night);
  else if (f.trade === '六斎市') marketFront(f, put, near, night);
}
