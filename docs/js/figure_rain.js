// 雨の日・雪の日の装い（蓑・笠・合羽・手拭い・足駄・裸足・藁沓・裾からげ・雪・役柄表）。
// 単位は m。正面 +z、上 +y、左手 +x。江戸の絵を手がかりにした演出で、嘉永の館林の資料で確かめたものではない。
import { incline } from './figure_town.js';

const TAU = 2 * Math.PI;
const sides = [-1, 1];
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

// figure_mesh.js の布見本（textile: 512 x 4096）の各柄バンドの V 座標（上下 6 px の安全マージン付き）。
// band 1 (shima: 1 周に 32 本の細い縦筋) を藁の縦筋・菅の放射筋に、band 8 (yagasuri: 矢羽根) を網代編みに使う。
const TEX_TALL = 4096,
  TEX_HEAD = 18,
  TEX_BAND = 300;
const bandV = (band, t) => (TEX_HEAD + 8 + TEX_BAND * (band - 1) + clamp(t, 0, 1) * (TEX_BAND - 16)) / TEX_TALL;
// u ∈ [0, 1] の折り返し（ClampToEdge でも継ぎ目無く細かい筋を繰り返す）
const triWave = (u) => {
  const f = ((u % 2) + 2) % 2;
  return f <= 1 ? f : 2 - f;
};

function rngOf(seed) {
  let s = ((seed | 0) + 1) >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

// 片面描画の人物メッシュでも表裏が正しく見えるように、法線向きに注意して四辺形を張る補助。
function quad(m, color, a, b, d, e, l0 = 0.92, l1 = 1.0, uvA, uvB, uvD, uvE) {
  const k = m.vertex(a, color, l0, uvA);
  m.vertex(b, color, l0, uvB);
  m.vertex(d, color, l1, uvD);
  m.vertex(e, color, l1, uvE);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

function quadDouble(m, colorOut, colorIn, a, b, d, e, l0 = 0.92, l1 = 1.0, uvA, uvB, uvD, uvE) {
  quad(m, colorOut, a, b, d, e, l0, l1, uvA, uvB, uvD, uvE);
  const k = m.vertex(a, colorIn, l0 * 0.76);
  m.vertex(e, colorIn, l1 * 0.76);
  m.vertex(d, colorIn, l1 * 0.76);
  m.vertex(b, colorIn, l0 * 0.76);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

// 立体的な二重縄リング（門松の縄と同じ手法: 交互に明暗を付け、上斜面に光・下斜面に影）。
// bright === dark のときは笠の縁輪など単色の輪として描く。
function ropeRing(m, y, rx, rz, thick, count, zShift = 0, bright = 0xc8a252, dark = 0x86632a, twistOffset = 0, xShift = 0) {
  const pt = (a, yy, rScale) => [xShift + Math.sin(a) * rx * rScale, yy, zShift + Math.cos(a) * rz * rScale];
  const inS = 1 - (thick / Math.max(rx, rz)) * 0.35;
  const outS = 1 + thick / Math.max(rx, rz);
  const solid = bright === dark;
  for (let i = 0; i < count; i++) {
    const a0 = (TAU * i) / count;
    const a1 = (TAU * (i + 1)) / count;
    const tw = (i + twistOffset) & 1;
    const colTop = solid ? bright : tw ? bright : 0xb28a3f;
    const colBot = solid ? dark : tw ? dark : 0x705121;
    const w0 = solid ? 0 : thick * 0.22 * Math.sin(i * 2.1 + twistOffset);
    const w1 = solid ? 0 : thick * 0.22 * Math.sin((i + 1) * 2.1 + twistOffset);
    quad(m, colBot, pt(a0, y - thick + w0, inS), pt(a1, y - thick + w1, inS), pt(a1, y + w1, outS), pt(a0, y + w0, outS), 0.76, 0.96);
    quad(m, colTop, pt(a0, y + w0, outS), pt(a1, y + w1, outS), pt(a1, y + thick + w1, inS), pt(a0, y + thick + w0, inS), 1.04, 0.88);
  }
}

// ---- 4. 笠（菅笠 'suge'・三度笠 'sando'・竹皮のばっちょう笠 'baccho'・網代笠 'ajiro'）----
const KASA_SPECS = {
  suge: {
    // 浅く広い菅笠（百姓・馬方・船頭）
    rows: [
      [1.524, 0.286],
      [1.552, 0.246],
      [1.592, 0.186],
      [1.632, 0.118],
      [1.662, 0.052],
      [1.676, 0.014],
    ],
    rimCol: 0x866736,
    topCol: 0x6b4f28,
    innerCol: 0xa6894d,
    cordCol: 0xd9cfb6,
    ribs: 8,
    pattern: 'suge',
  },
  sando: {
    // 縁の深い三度笠（旅の人。北斎『程ヶ谷』『駿州江尻』の深いお椀形）
    rows: [
      [1.446, 0.268],
      [1.504, 0.262],
      [1.568, 0.235],
      [1.624, 0.176],
      [1.664, 0.096],
      [1.688, 0.022],
    ],
    rimCol: 0x5c4223,
    topCol: 0x5c4223,
    innerCol: 0x9f8248,
    cordCol: 0xcfc4a8,
    ribs: 12,
    pattern: 'suge',
  },
  baccho: {
    // 先のとがった竹皮のばっちょう笠（職人・荷運び・駕籠かき。広重『庄野 白雨』）
    rows: [
      [1.518, 0.282],
      [1.568, 0.228],
      [1.622, 0.168],
      [1.676, 0.104],
      [1.724, 0.04],
      [1.752, 0.005],
    ],
    rimCol: 0x6a5131,
    topCol: 0x3b2c1d,
    innerCol: 0x8c724b,
    cordCol: 0x7e633b,
    ribs: 8,
    pattern: 'baccho',
  },
  ajiro: {
    // 網代笠（僧・修験。斜め格子の竹ひご編み＋黒塗りの縁と頂）
    rows: [
      [1.484, 0.278],
      [1.536, 0.256],
      [1.592, 0.208],
      [1.644, 0.136],
      [1.68, 0.058],
      [1.698, 0.015],
    ],
    rimCol: 0x261e1a,
    topCol: 0x241c18,
    innerCol: 0x7c5930,
    cordCol: 0x2d323e,
    ribs: 8,
    pattern: 'ajiro',
  },
};

function buildKasaHat(m, kind, seed, tight = false) {
  const cfg = KASA_SPECS[kind];
  if (!cfg) return;
  const d = m.detail;
  const rand = rngOf(seed * 73 + kind.charCodeAt(0) * 19);
  const rows = d && !tight ? cfg.rows : [cfg.rows[0], cfg.rows[2], cfg.rows[4], cfg.rows[5]];
  const n = d ? (tight ? 14 : cfg.pattern === 'baccho' ? 20 : 24) : 10;
  const pt = (r, y, a) => [Math.sin(a) * r, y, Math.cos(a) * r];

  // 1. 表側:
  // - 菅笠・三度笠: ほぼ一様な淡い藁色、頂から縁への細い放射の菅の筋（band 1 shima）と、2〜3 cm おきの細くて薄い同心円の糸の線
  // - 網代笠: 竹ひごの細かい矢羽根編み（band 8 yagasuri）で、色差を抑えた渋い飴色
  // - 竹皮笠（baccho）: 放射状の竹皮パネルと押さえ輪
  const bacchoCols = [0xa88d63, 0x957952, 0xb1976d, 0x866c47, 0x9e8259];
  const sugeBase = kind === 'sando' ? 0xd2ba7a : 0xd6bf80;
  // セクターごとのごくわずかな葉の濃淡（市松にはしない）
  const leafTone = Array.from({ length: n }, () => 0.96 + 0.07 * rand());

  for (let j = 0; j < rows.length - 1; j++) {
    const [y0, r0] = rows[j];
    const [y1, r1] = rows[j + 1];
    const t0 = j / (rows.length - 1);
    const t1 = (j + 1) / (rows.length - 1);
    for (let i = 0; i < n; i++) {
      const a0 = (TAU * i) / n;
      const a1 = (TAU * (i + 1)) / n;
      if (cfg.pattern === 'suge') {
        // 放射の細かい菅の筋（1 周に約 130 本の細い放射筋）
        const u0 = triWave((i / n) * 4.5);
        const u1 = triWave(((i + 1) / n) * 4.5);
        const v0 = bandV(1, 0.1 + 0.8 * t0);
        const v1 = bandV(1, 0.1 + 0.8 * t1);
        const l = leafTone[i] * (0.97 + 0.04 * t1);
        quad(
          m,
          sugeBase,
          pt(r0, y0, a0),
          pt(r0, y0, a1),
          pt(r1, y1, a1),
          pt(r1, y1, a0),
          l * 0.97,
          l * 1.02,
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        );
      } else if (cfg.pattern === 'ajiro') {
        // 細かい矢羽根の網代編み（band 8 yagasuri を高密度に貼り、色差を抑えた渋い飴色に寄せる）
        const u0 = triWave((i / n) * 5.0);
        const u1 = triWave(((i + 1) / n) * 5.0);
        const v0 = bandV(8, 0.05 + 0.85 * t0);
        const v1 = bandV(8, 0.05 + 0.85 * t1);
        // 頂点色はほぼ均一な渋い竹飴色（yagasuri の明暗を穏やかに抑えるため少し明るめ）
        const l = (0.96 + 0.05 * leafTone[i]) * (0.94 + 0.07 * t1);
        quad(
          m,
          0x9e7a48,
          pt(r0, y0, a0),
          pt(r0, y0, a1),
          pt(r1, y1, a1),
          pt(r1, y1, a0),
          l * 0.96,
          l * 1.02,
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        );
      } else {
        // 竹皮笠（baccho）: 放射状の竹皮パネル
        const col = bacchoCols[(i + (seed % 5)) % bacchoCols.length];
        const v = 0.9 + (0.14 * ((i * 7 + j * 3) % 5)) / 4;
        quad(m, col, pt(r0, y0, a0), pt(r0, y0, a1), pt(r1, y1, a1), pt(r1, y1, a0), v * 0.94, v * 1.02);
      }
    }
  }

  // 菅笠・三度笠の「2〜3 cm おきの細くて薄い同心円の縫い糸の線」（近景のみ・笠と同じ分割数 n で途切れず一周させる）
  if (d && cfg.pattern === 'suge') {
    const stitchCount = tight ? 2 : kind === 'sando' ? 6 : 5;
    const sampleProfile = (u) => {
      const f = clamp(u, 0, 1) * (rows.length - 1);
      const idx = Math.min(rows.length - 2, Math.floor(f));
      const w = f - idx;
      return [rows[idx][0] + (rows[idx + 1][0] - rows[idx][0]) * w, rows[idx][1] + (rows[idx + 1][1] - rows[idx][1]) * w];
    };
    const threadCol = kind === 'sando' ? 0xa38c55 : 0xa8925a;
    for (let s = 1; s <= stitchCount; s++) {
      const u = s / (stitchCount + 1);
      const [ya, ra] = sampleProfile(u - 0.006);
      const [yb, rb] = sampleProfile(u + 0.006);
      // 笠の斜面の外法線方向へ +0.0022 m だけ浮かせて、どの面にも潜らず途切れない細い糸にする
      const dr = rb - ra,
        dy = yb - ya,
        dl = Math.hypot(dr, dy) || 1;
      const nr = (dy / dl) * 0.0024,
        ny = (-dr / dl) * 0.0024;
      for (let i = 0; i < n; i++) {
        const a0 = (TAU * i) / n;
        const a1 = (TAU * (i + 1)) / n;
        quad(
          m,
          threadCol,
          pt(ra + nr, ya + ny, a0),
          pt(ra + nr, ya + ny, a1),
          pt(rb + nr, yb + ny, a1),
          pt(rb + nr, yb + ny, a0),
          0.95,
          0.98,
        );
      }
    }
  }

  // 頂点の蓋と留め具
  const [yTop, rTop] = rows[rows.length - 1];
  m.rod(cfg.topCol, [0, yTop - 0.004, 0], [0, yTop + (kind === 'baccho' ? 0.012 : 0.008), 0], rTop * 1.25 + 0.008, rTop * 0.6 + 0.004, d ? 8 : 5);

  // 外周の竹縁（笠本体と同じ分割数 n で角のずれを完全に無くす）と、ばっちょう笠の押さえ輪（たが）
  const [yRim, rRim] = rows[0];
  ropeRing(m, yRim, rRim + 0.003, rRim + 0.003, d ? 0.0065 : 0.006, n, 0, cfg.rimCol, cfg.rimCol, 0);
  if (d && kind === 'baccho') {
    for (const idx of tight ? [2] : [1, 3]) {
      const [yy, rr] = rows[idx];
      ropeRing(m, yy, rr + 0.0035, rr + 0.0035, 0.004, n, 0, 0x5c4628, 0x45331c, idx);
    }
  }

  // 2. 裏面（下から見上げたとき透けず、竹骨と頭当て・顎紐が見える）
  const inRows = [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]];
  const nIn = d ? (tight ? 8 : 12) : 8;
  for (let j = 0; j < inRows.length - 1; j++) {
    const [y0, r0] = inRows[j];
    const [y1, r1] = inRows[j + 1];
    for (let i = 0; i < nIn; i++) {
      const a0 = (TAU * i) / nIn;
      const a1 = (TAU * (i + 1)) / nIn;
      quad(
        m,
        cfg.innerCol,
        pt(r0 - 0.003, y0 - 0.006, a1),
        pt(r0 - 0.003, y0 - 0.006, a0),
        pt(r1 * 0.96, y1 - 0.008, a0),
        pt(r1 * 0.96, y1 - 0.008, a1),
        0.72,
        0.64,
      );
    }
  }

  if (d) {
    // 笠の裏の放射竹骨
    const rBone = tight ? Math.min(6, cfg.ribs) : cfg.ribs;
    for (let i = 0; i < rBone; i++) {
      const a = (TAU * i) / rBone;
      m.rod(0x7c5e31, pt(rRim * 0.95, yRim - 0.007, a), pt(0.025, yTop - 0.012, a), 0.0032, 0.0028, 3);
    }
    // 頭当て（五徳の輪: 頭のてっぺんに載る丸い縄輪）と支え紐 4 本
    const padY = kind === 'sando' ? 1.565 : 1.575;
    ropeRing(m, padY, 0.094, 0.104, 0.008, tight ? 5 : 10, -0.004, 0x9b7c46, 0x6d542d, 1);
    for (let i = 0; i < (tight ? 2 : 4); i++) {
      const a = (TAU * i) / (tight ? 2 : 4) + Math.PI / 4;
      const [ym, rm] = rows[Math.min(2, rows.length - 2)];
      m.rod(0x8a6d3c, [Math.sin(a) * 0.094, padY + 0.005, -0.004 + Math.cos(a) * 0.104], pt(rm * 0.88, ym - 0.008, a), 0.0035, 0.003, 3);
    }
    // 顎紐（左右の当てから頬に沿って下り、顎下で結んで 2 本垂れる）
    const anchorY = kind === 'sando' ? 1.515 : 1.545;
    for (const s of sides) {
      m.line(
        cfg.cordCol,
        [
          [s * 0.108, anchorY, 0.0],
          [s * 0.094, 1.448, 0.024],
          [s * 0.056, 1.384, 0.048],
          [0, 1.356, 0.064],
        ],
        0.0045,
        tight ? 3 : 4,
      );
      if (!tight) m.rod(cfg.cordCol, [0, 1.356, 0.064], [s * 0.024, 1.305, 0.072], 0.0042, 0.0026, 3);
    }
    if (!tight) m.oval(cfg.cordCol, 0, 1.355, 0.066, 0.011, 0.009, 0.009, 4);
  }
}

// ---- 3. 蓑（細い藁の筋が無数に縦に流れ、段の重なり目に影が付き、先は 1 本ずつばらばらに毛羽立つ）----
function buildMino(m, spec, seed) {
  const d = m.detail;
  const tight = !!(spec.horse || spec.baby);
  const rand = rngOf(seed * 131 + 17);
  // ほぼ一様な濡れ藁色（束どうしの色差はごく小さく、細い縦の筋と段の重なり目の影で質感を見せる）
  const baseStraw = [0xa88b4c, 0x9f8245, 0xa48748, 0x9a7d41][seed % 4];
  const innerCol = 0x5c4723;

  // 1 段の蓑（連続する細かい縦筋スカート + 先が 1 本ずつばらばらに毛羽立つ極細の藁穂）
  const emitMinoLayer = (layer, idxOffset) => {
    const span = TAU - 2 * layer.open;
    const segs = d ? Math.max(8, Math.round(layer.segs * (tight ? 0.55 : 1))) : Math.max(8, Math.round(layer.segs * 0.45));
    const da = span / segs;

    // 腕の通り道（脇の横〜やや前）では中段・下段を胴体寄りに寄せて腕の突き抜けを防ぐ
    const shapeAt = (a, isBot, extraOut = 0) => {
      const sx = Math.sin(a),
        cz = Math.cos(a);
      const armZone = layer.armCut ? clamp((Math.abs(sx) - 0.58) / 0.34) * clamp((cz + 0.28) / 0.55) : 0;
      const pull = 1 - 0.14 * armZone;
      const rx = (isBot ? layer.rxBot : layer.rxTop) * pull + extraOut * (1 - armZone);
      const rz = (cz >= 0 ? (isBot ? layer.rzFBot : layer.rzFTop) : isBot ? layer.rzBBot : layer.rzBTop) * pull + extraOut * (1 - armZone);
      return [sx * rx, cz * rz, armZone];
    };

    // (a) 連続した段の面: band 1 (shima) を高密度に巻いて 1 周 160〜200 本の極細の縦藁筋を流す。
    // 肩の丸みが必要な段（layer.mid）は 2 段に曲げて肩〜袖を丸く包み、突き抜けを防ぐ。
    const botY = Array.from({ length: segs + 1 }, (_, i) => {
      const a = layer.open + i * da;
      return layer.yBot + 0.01 * Math.sin(a * 7 + idxOffset) + (rand() - 0.5) * 0.016;
    });
    const botOut = Array.from({ length: segs + 1 }, () => 0.004 + 0.008 * rand());
    const shadeCol = Array.from({ length: segs + 1 }, () => 0.96 + 0.06 * rand());
    const midAt = (a) => {
      const sx = Math.sin(a),
        cz = Math.cos(a);
      const rz = cz >= 0 ? layer.mid.rzF : layer.mid.rzB;
      return [sx * layer.mid.rx, layer.mid.y, cz * rz];
    };

    for (let i = 0; i < segs; i++) {
      const a0 = layer.open + i * da;
      const a1 = layer.open + (i + 1) * da;
      const [tx0, tz0] = shapeAt(a0, false, 0);
      const [tx1, tz1] = shapeAt(a1, false, 0);
      const [bx0, bz0] = shapeAt(a0, true, botOut[i]);
      const [bx1, bz1] = shapeAt(a1, true, botOut[i + 1]);
      const u0 = triWave((i / segs) * layer.uRep);
      const u1 = triWave(((i + 1) / segs) * layer.uRep);
      const vTop = bandV(1, 0.08);
      const vMid = bandV(1, 0.45);
      const vBot = bandV(1, 0.92);
      const lTop = layer.rootShadow * shadeCol[i];
      const lBot = 1.02 * shadeCol[i];
      const pBL = [bx0, botY[i], bz0],
        pBR = [bx1, botY[i + 1], bz1],
        pTR = [tx1, layer.yTop, tz1],
        pTL = [tx0, layer.yTop, tz0];
      if (layer.mid) {
        const pML = midAt(a0),
          pMR = midAt(a1);
        const lMid = (lTop + lBot) * 0.52;
        quad(m, baseStraw, pML, pMR, pTR, pTL, lMid, lTop, [u0, vMid], [u1, vMid], [u1, vTop], [u0, vTop]);
        quad(m, baseStraw, pBL, pBR, pMR, pML, lBot, lMid, [u0, vBot], [u1, vBot], [u1, vMid], [u0, vMid]);
      } else if (layer.back) {
        quadDouble(m, baseStraw, innerCol, pBL, pBR, pTR, pTL, lBot, lTop, [u0, vBot], [u1, vBot], [u1, vTop], [u0, vTop]);
      } else {
        quad(m, baseStraw, pBL, pBR, pTR, pTL, lBot, lTop, [u0, vBot], [u1, vBot], [u1, vTop], [u0, vTop]);
      }
    }

    // (b) 先が 1 本ずつばらばらに垂れて輪郭が毛羽立つ極細の藁の穂（1 本 = 鋭い細長い三角形 1 枚）
    // 幅 0.5〜1.1 cm、長さ・向き・外反りを 1 本ずつ変え、色差は小さく保ちつつ縦筋 UV を貼る。
    const strands = d ? Math.round(layer.strands * (tight ? 0.3 : 1)) : Math.round(layer.strands * 0.35);
    const sda = span / strands;
    for (let i = 0; i < strands; i++) {
      const aMid = layer.open + (i + 0.5) * sda + (rand() - 0.5) * sda * 0.55;
      const halfW = (0.0038 + 0.0034 * rand()) / Math.max(0.18, layer.rxBot); // 実幅約 0.7〜1.4 cm
      const len = layer.fringeLen * (0.55 + 0.85 * rand());
      const yStart = layer.yBot + len * 0.58 + (rand() - 0.5) * 0.015;
      const yTip = layer.yBot - len * 0.62 - 0.015 * rand();
      const flare = 0.008 + 0.026 * rand();
      const sway = (rand() - 0.5) * 0.045;

      const [lx, lz] = shapeAt(aMid - halfW, true, 0.005);
      const [rx, rz] = shapeAt(aMid + halfW, true, 0.005);
      const [tx, tz] = shapeAt(aMid + sway, true, flare);

      // 穂どうしの色差はごく小さく（±5%）、根元は段の影でやや暗く、穂先は明るく抜ける
      const tone = 0.94 + 0.1 * rand();
      const uL = triWave((i * 0.37) % 1);
      const uR = clamp(uL + 0.06, 0, 1);
      const k = m.vertex([lx, yStart, lz], baseStraw, tone * 0.78, [uL, bandV(1, 0.2)]);
      m.vertex([tx, yTip, tz], baseStraw, tone * 1.02, [(uL + uR) * 0.5, bandV(1, 0.85)]);
      m.vertex([rx, yStart, rz], baseStraw, tone * 0.78, [uR, bandV(1, 0.2)]);
      m.indices.push(k, k + 1, k + 2);
      // 縁の穂の一部は裏面も張って、下や斜め横から見たときの輪郭の毛羽立ちを保つ
      if (layer.back && (i & 1) === 0) {
        const kb = m.vertex([lx, yStart, lz], innerCol, 0.75);
        m.vertex([rx, yStart, rz], innerCol, 0.75);
        m.vertex([tx, yTip, tz], innerCol, 0.85);
        m.indices.push(kb, kb + 1, kb + 2);
      }
    }
  };

  // ---- 上の蓑（肩〜腰、背中が丸くふくらむ。body 部位）----
  const startBody = m.positions.length;
  m.part('body');

  // 首元に密着する縄編み襟（二重の縄輪）と胸元の結び紐
  const rn = d ? (tight ? 8 : 12) : 8;
  ropeRing(m, 1.278, 0.082, 0.084, d ? 0.012 : 0.011, rn, -0.004, 0xc3a054, 0x7b5d2b, 0);
  ropeRing(m, 1.258, 0.105, 0.102, d ? 0.012 : 0.011, rn, -0.008, 0xb49048, 0x6f5223, 1);
  for (const s of sides) {
    m.rod(0xa58441, [s * 0.072, 1.256, 0.095], [0, 1.206, 0.15], 0.007, 0.006, d ? 5 : 3);
    m.rod(0x987839, [0, 1.206, 0.153], [s * 0.036, 1.12, 0.162], 0.006, 0.0035, d ? 4 : 3);
  }
  m.oval(0xb08d46, 0, 1.206, 0.154, 0.018, 0.013, 0.013, d ? 5 : 4);

  // 上の蓑 4 段重ね（肩の丸いドームで袖の上半分をすっぽり覆い、肩ケープの下から腕が出る）
  const upperLayers = [
    // 1段目: 襟もと〜肩の丸み（mid で肩山をふっくら丸く膨らませて袖の上部の突き抜けを完全に防ぐ）
    { yTop: 1.272, yBot: 1.115, rxTop: 0.118, rxBot: 0.322, rzFTop: 0.104, rzFBot: 0.21, rzBTop: 0.122, rzBBot: 0.258, mid: { y: 1.225, rx: 0.278, rzF: 0.168, rzB: 0.205 }, open: 0.26, segs: 18, uRep: 5.5, rootShadow: 0.72, strands: 36, fringeLen: 0.072, armCut: false, back: false },
    // 2段目: 肩ケープ（腕の上を広く覆い、この下から肘と前腕が出る）
    { yTop: 1.165, yBot: 0.995, rxTop: 0.298, rxBot: 0.335, rzFTop: 0.198, rzFBot: 0.228, rzBTop: 0.245, rzBBot: 0.302, open: 0.34, segs: 20, uRep: 6.0, rootShadow: 0.56, strands: 40, fringeLen: 0.086, armCut: false, back: true },
    // 3段目: 背中中段（丸く膨らむ背中、脇は腕を通して逃がす）
    { yTop: 1.055, yBot: 0.865, rxTop: 0.225, rxBot: 0.228, rzFTop: 0.152, rzFBot: 0.164, rzBTop: 0.268, rzBBot: 0.302, open: 0.44, segs: 18, uRep: 5.5, rootShadow: 0.54, strands: 36, fringeLen: 0.084, armCut: true, back: false },
    // 4段目: 腰上（腰蓑の付け根と縄帯を上から深く覆う）
    { yTop: 0.92, yBot: 0.725, rxTop: 0.198, rxBot: 0.225, rzFTop: 0.148, rzFBot: 0.17, rzBTop: 0.258, rzBBot: 0.268, open: 0.54, segs: 18, uRep: 5.5, rootShadow: 0.54, strands: 38, fringeLen: 0.09, armCut: true, back: true },
  ];
  upperLayers.forEach((l, i) => emitMinoLayer(l, i * 13));

  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  // ---- 下の蓑（腰蓑: 腰から膝まで。hem 部位に入れて歩いても脚が突き抜けない）----
  const startHem = m.positions.length;
  m.part('hem');
  ropeRing(m, 0.785, 0.194, 0.168, d ? 0.012 : 0.012, rn, -0.01, 0xbf9b4d, 0x765827, 0);

  const skirtLayers = [
    { yTop: 0.79, yBot: 0.625, rxTop: 0.196, rxBot: 0.232, rzFTop: 0.158, rzFBot: 0.184, rzBTop: 0.182, rzBBot: 0.212, open: 0.12, segs: 16, uRep: 5.0, rootShadow: 0.58, strands: 32, fringeLen: 0.075, armCut: false, back: false },
    { yTop: 0.68, yBot: 0.525, rxTop: 0.215, rxBot: 0.254, rzFTop: 0.172, rzFBot: 0.2, rzBTop: 0.196, rzBBot: 0.228, open: 0.14, segs: 16, uRep: 5.5, rootShadow: 0.54, strands: 34, fringeLen: 0.082, armCut: false, back: false },
    { yTop: 0.58, yBot: 0.43, rxTop: 0.232, rxBot: 0.274, rzFTop: 0.184, rzFBot: 0.216, rzBTop: 0.21, rzBBot: 0.244, open: 0.15, segs: 18, uRep: 6.0, rootShadow: 0.54, strands: 38, fringeLen: 0.095, armCut: false, back: true },
  ];
  skirtLayers.forEach((l, i) => emitMinoLayer(l, 53 + i * 17));
  if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  m.part('body');
}

// ---- 5. 合羽（引き回し合羽 'kappa'・桐油紙の合羽 'touyu'・袖あり半合羽 'hangappa'・莚かぶり 'mushiro'）と刀の柄袋 ----

function buildKappa(m, spec, seed) {
  // 丈の長い引き回し合羽（縞の木綿・紺。旅の商人・武士の供。広重『土山』・北斎『程ヶ谷』）
  const d = m.detail;
  const cols = [0x263852, 0x1f2f47, 0x2c4246, 0x344054];
  const clothCol = cols[seed % cols.length];
  const collarCol = 0x1a1c22;
  const liningCol = 0x1a212e;
  const band = seed % 2 === 0 ? 1 : 5; // 縞(1) か 棒縞(5)
  const segs = d ? 22 : 10;

  // 襟と前合わせの境界は y = 0.77 で body と hem を完全に一致させる（歩いても座っても破れない）
  const profile = (y, rx, rzF, rzB, pleatAmp) => ({ y, rx, rzF, rzB, pleatAmp });
  const bodyRows = d
    ? [
        profile(1.278, 0.105, 0.102, 0.106, 0.004),
        profile(1.232, 0.288, 0.185, 0.215, 0.01),
        profile(1.135, 0.352, 0.255, 0.26, 0.016),
        profile(0.955, 0.356, 0.275, 0.27, 0.022),
        profile(0.77, 0.348, 0.278, 0.278, 0.026),
      ]
    : [
        profile(1.278, 0.11, 0.104, 0.108, 0.004),
        profile(1.14, 0.35, 0.255, 0.26, 0.014),
        profile(0.77, 0.348, 0.278, 0.278, 0.022),
      ];
  const hemRows = d
    ? [
        profile(0.77, 0.348, 0.278, 0.278, 0.026),
        profile(0.56, 0.368, 0.292, 0.306, 0.032),
        profile(0.34, 0.39, 0.308, 0.332, 0.038),
      ]
    : [
        profile(0.77, 0.348, 0.278, 0.278, 0.022),
        profile(0.35, 0.388, 0.305, 0.326, 0.032),
      ];

  const openA = 0.07; // 前合わせのわずかな開き（重ね目）
  const ptOf = (row, i) => {
    const u = i / segs;
    const a = openA + u * (TAU - 2 * openA);
    const fold = 1 + row.pleatAmp * Math.cos(a * 7 + seed);
    const sx = Math.sin(a),
      cz = Math.cos(a);
    const rz = cz >= 0 ? row.rzF : row.rzB;
    return [sx * row.rx * fold, row.y, cz * rz * fold];
  };

  const emitShell = (rows, doubleSide) => {
    for (let j = 0; j < rows.length - 1; j++) {
      const r0 = rows[j],
        r1 = rows[j + 1];
      const v0 = bandV(band, clamp((1.3 - r0.y) / 1.0, 0.05, 0.95));
      const v1 = bandV(band, clamp((1.3 - r1.y) / 1.0, 0.05, 0.95));
      for (let i = 0; i < segs; i++) {
        const u0 = triWave((i / segs) * 2.0);
        const u1 = triWave(((i + 1) / segs) * 2.0);
        const foldL = 1 + 0.06 * Math.cos((TAU * (i + 0.5)) / segs * 7 + seed);
        const pBL = ptOf(r1, i),
          pBR = ptOf(r1, i + 1),
          pTR = ptOf(r0, i + 1),
          pTL = ptOf(r0, i);
        if (doubleSide) {
          quadDouble(m, clothCol, liningCol, pBL, pBR, pTR, pTL, foldL * 0.92, foldL * 0.98, [u0, v1], [u1, v1], [u1, v0], [u0, v0]);
        } else {
          quad(m, clothCol, pBL, pBR, pTR, pTL, foldL * 0.92, foldL * 0.98, [u0, v1], [u1, v1], [u1, v0], [u0, v0]);
        }
      }
    }
  };

  const startBody = m.positions.length;
  m.part('body');
  // 黒ビロード風の折り返し襟（首に密着し、肩口へ低く折り返す）と胸の組み紐
  m.loft(
    collarCol,
    [
      [1.264, 0.125, 0.12, 0, -0.004, 0.88],
      [1.298, 0.095, 0.095, 0, -0.004, 1.0],
      [1.318, 0.084, 0.086, 0, -0.004, 0.95],
    ],
    { count: d ? 16 : 8 },
  );
  // 胸の飾り紐・結び玉
  for (const s of sides) {
    m.rod(0x866842, [s * 0.048, 1.235, 0.18], [0, 1.21, 0.205], 0.006, 0.005, d ? 5 : 3);
    m.rod(0x765a37, [0, 1.21, 0.207], [s * 0.026, 1.15, 0.228], 0.005, 0.0035, 3);
  }
  m.oval(0x8c6e46, 0, 1.21, 0.209, 0.015, 0.012, 0.012, d ? 6 : 4);
  // 前合わせの重なり縁（左前がわずかに被さる）
  if (d) {
    m.line(
      collarCol,
      [
        [0.016, 1.268, 0.132],
        [0.018, 1.135, 0.262],
        [0.018, 0.955, 0.282],
        [0.018, 0.77, 0.285],
      ],
      0.008,
      4,
    );
  }
  emitShell(bodyRows, false);
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  const startHem = m.positions.length;
  m.part('hem');
  emitShell(hemRows, true);
  if (d) {
    m.line(
      collarCol,
      [
        [0.018, 0.77, 0.285],
        [0.018, 0.56, 0.3],
        [0.018, 0.34, 0.316],
      ],
      0.008,
      4,
    );
  }
  if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  m.part('body');
}

function buildTouyu(m, spec, seed) {
  // 桐油紙の合羽（渋い赤茶か黄茶・紙の硬い折り目。丈は腰〜膝。広重『土山 春之雨』）
  const d = m.detail;
  const cols = [0x9c452c, 0xa8823c, 0x8b3a24, 0x997334];
  const paperCol = cols[seed % cols.length];
  const darkCol = seed % 2 === 0 ? 0x6b2c1a : 0x6e5122;
  const collarCol = 0x261d19;
  const segs = d ? 14 : 8; // 角張った紙の折り目を立てるため多角形ファセットにする
  const openA = 0.26; // 前合わせは軽く開き、駕籠かき・荷運びが動きやすい丈

  // 紙の硬い折り目: 頂点ごとに内外へ角張って折れる
  const crease = Array.from({ length: segs + 1 }, (_, i) => ((i & 1) ? 0.013 : -0.008) * (i === 0 || i === segs ? 0 : 1));
  const bodyRows = d
    ? [
        { y: 1.275, rx: 0.112, rzF: 0.105, rzB: 0.112, cAmp: 0.2 },
        { y: 1.222, rx: 0.296, rzF: 0.178, rzB: 0.205, cAmp: 0.55 },
        { y: 1.08, rx: 0.326, rzF: 0.208, rzB: 0.24, cAmp: 0.85 },
        { y: 0.92, rx: 0.305, rzF: 0.202, rzB: 0.248, cAmp: 1.0 },
        { y: 0.77, rx: 0.296, rzF: 0.205, rzB: 0.254, cAmp: 1.0 },
      ]
    : [
        { y: 1.275, rx: 0.115, rzF: 0.105, rzB: 0.112, cAmp: 0.2 },
        { y: 1.11, rx: 0.324, rzF: 0.205, rzB: 0.238, cAmp: 0.8 },
        { y: 0.77, rx: 0.296, rzF: 0.205, rzB: 0.254, cAmp: 1.0 },
      ];
  const hemRows = d
    ? [
        { y: 0.77, rx: 0.296, rzF: 0.205, rzB: 0.254, cAmp: 1.0 },
        { y: 0.56, rx: 0.336, rzF: 0.23, rzB: 0.284, cAmp: 1.15 },
      ]
    : [
        { y: 0.77, rx: 0.296, rzF: 0.205, rzB: 0.254, cAmp: 1.0 },
        { y: 0.56, rx: 0.332, rzF: 0.228, rzB: 0.28, cAmp: 1.1 },
      ];

  const ptOf = (row, i) => {
    const u = i / segs;
    const a = openA + u * (TAU - 2 * openA);
    const sx = Math.sin(a),
      cz = Math.cos(a);
    const c = crease[i] * row.cAmp;
    const rz = (cz >= 0 ? row.rzF : row.rzB) + c;
    return [sx * (row.rx + c), row.y, cz * rz];
  };

  const emitCrisp = (rows, doubleSide) => {
    for (let j = 0; j < rows.length - 1; j++) {
      const r0 = rows[j],
        r1 = rows[j + 1];
      for (let i = 0; i < segs; i++) {
        // 紙の折り面の表裏で光沢・陰影の差をはっきり付け、硬い桐油紙の折り目を際立たせる
        const facet = (i & 1) ? 1.06 : 0.86;
        // 濡れた桐油のわずかな光り（肩の上部）
        const sheen = r0.y > 1.05 ? 1.05 : 0.96;
        const pBL = ptOf(r1, i),
          pBR = ptOf(r1, i + 1),
          pTR = ptOf(r0, i + 1),
          pTL = ptOf(r0, i);
        if (doubleSide) {
          quadDouble(m, paperCol, darkCol, pBL, pBR, pTR, pTL, facet * 0.93, facet * sheen);
        } else {
          quad(m, paperCol, pBL, pBR, pTR, pTL, facet * 0.93, facet * sheen);
        }
      }
    }
  };

  const startBody = m.positions.length;
  m.part('body');
  // 黒茶の紙襟縁と胸元の紐
  m.loft(
    collarCol,
    [
      [1.262, 0.122, 0.118, 0, -0.004, 0.9],
      [1.298, 0.094, 0.094, 0, -0.004, 1.0],
    ],
    { count: d ? 14 : 8 },
  );
  for (const s of sides) {
    m.rod(0x8b6e3f, [s * 0.068, 1.245, 0.118], [0, 1.205, 0.155], 0.006, 0.005, 4);
    m.rod(0x7c6036, [0, 1.205, 0.158], [s * 0.028, 1.145, 0.168], 0.005, 0.003, 3);
  }
  m.oval(0x8b6e3f, 0, 1.205, 0.16, 0.014, 0.011, 0.011, 5);
  emitCrisp(bodyRows, false);
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  const startHem = m.positions.length;
  m.part('hem');
  emitCrisp(hemRows, true);
  if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  m.part('body');
}

function buildHangappa(m, spec, seed, ride, hands) {
  // 武士の袖あり半合羽（紺・背は無地・立ち襟・前合わせと組み紐留め・丈は腰〜太もも）
  const d = m.detail;
  const tight = !!(spec.horse || spec.baby);
  const navy = seed % 2 === 0 ? 0x1e2d47 : 0x1a263d;
  const trim = 0x131924;
  const cord = 0x5c4a38;
  const lining = 0x151d2d;
  const segs = d ? (tight ? 12 : 18) : 10;

  // 1. 胴（body: 1.28 → 0.77）と裾（hem: 0.77 → 0.56）。無地の紺、背は無地
  const bodyRows = [
    [1.278, 0.104, 0.102, 0, -0.004, 0.92],
    [1.225, 0.218, 0.142, 0, -0.004, 0.98],
    [1.09, 0.215, 0.155, 0, 0.0, 1.0],
    [0.92, 0.205, 0.154, 0, 0.0, 0.96],
    [0.77, 0.212, 0.158, 0, 0.002, 0.94],
  ];
  const hemRows = [
    [0.77, 0.212, 0.158, 0, 0.002, 0.94],
    [0.56, 0.242, 0.18, 0, 0.006, 0.92],
  ];
  const emitCoat = (rows, doubleSide) => {
    const openA = 0.05;
    const pt = (row, i) => {
      const a = openA + (i / segs) * (TAU - 2 * openA);
      return [row[3] + Math.sin(a) * row[1], row[0], row[4] + Math.cos(a) * row[2]];
    };
    for (let j = 0; j < rows.length - 1; j++) {
      const r0 = rows[j],
        r1 = rows[j + 1];
      for (let i = 0; i < segs; i++) {
        if (doubleSide) {
          quadDouble(m, navy, lining, pt(r1, i), pt(r1, i + 1), pt(r0, i + 1), pt(r0, i), r1[5], r0[5]);
        } else {
          quad(m, navy, pt(r1, i), pt(r1, i + 1), pt(r0, i + 1), pt(r0, i), r1[5], r0[5]);
        }
      }
    }
  };

  const startBody = m.positions.length;
  m.part('body');
  // 立ち襟と前合わせの四角い縁取り・胸の 2 対の組み紐留め
  m.loft(
    trim,
    [
      [1.268, 0.105, 0.104, 0, -0.004, 0.92],
      [1.318, 0.088, 0.09, 0, -0.004, 1.0],
    ],
    { count: d ? (tight ? 9 : 14) : 8 },
  );
  emitCoat(tight ? [bodyRows[0], bodyRows[1], bodyRows[3], bodyRows[4]] : bodyRows, false);
  // 前合わせの重ね線と胸紐 2 対
  if (d) {
    if (!tight) {
      m.line(
        trim,
        [
          [0.035, 1.275, 0.108],
          [0.038, 1.09, 0.16],
          [0.038, 0.77, 0.164],
        ],
        0.009,
        4,
      );
    }
    for (const cy of [1.14, 1.01]) {
      m.rod(cord, [-0.038, cy, 0.16], [0.048, cy, 0.163], 0.006, 0.006, tight ? 3 : 4);
      if (!tight) {
        m.oval(cord, -0.042, cy, 0.162, 0.011, 0.01, 0.01, 4);
        m.oval(cord, 0.052, cy, 0.164, 0.011, 0.01, 0.01, 4);
      }
    }
  }
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  const startHem = m.positions.length;
  m.part('hem');
  emitCoat(hemRows, true);
  if (d && !tight) {
    m.line(
      trim,
      [
        [0.038, 0.77, 0.164],
        [0.038, 0.56, 0.188],
      ],
      0.009,
      4,
    );
  }
  if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));

  // 2. 両袖（元の腕と同じ部位 part に入れて、腕振り・傘差し・腕組みに 100% 追従させる）
  if (!spec.rig && hands?.length === 2) {
    const formal = spec.wideObi || spec.kesa;
    const young = spec.young ?? spec.hair === 'short';
    for (let idx = 0; idx < 2; idx++) {
      const s = sides[idx];
      const set = spec.hands?.[s];
      const grip = !set && s === 1 && (spec.staff || spec.horse || spec.toolbox || spec.pole);
      const folded = !ride && !spec.tasuki && !set && !young && !spec.legs && (formal || seed === 1 || (seed === 3 && s === -1));
      const partName = set ? set.part || 'body' : grip || ride ? 'body' : folded ? 'folded' : 'arm';
      m.part(partName, s);

      const hand = hands[idx];
      const shoulder = spec.tilt ? incline(spec, s * 0.182, 1.21, 0) : [s * 0.182, 1.21, 0];
      const elbow = set?.elbow || [s * 0.232, 0.964, folded ? 0.079 : 0.048];
      const wrist = hand.map((v, k) => v + 0.23 * (elbow[k] - v));

      // 和服袖の袂がある通常の腕では、船底袖のふくらみを上から包んで下の着物袖を隠す
      if (!spec.hanten && !spec.tasuki && !set?.shape) {
        const seam = formal ? 0.57 : spec.legs ? 0.81 : 0.7;
        m.loft(
          navy,
          tight
            ? [
                [seam, 0.06, 0.088, s * 0.232, 0.044, 0.88],
                [0.98, 0.088, 0.124, s * 0.23, 0.03, 0.98],
                [1.24, 0.064, 0.09, s * 0.172, 0, 0.98],
              ]
            : [
                [seam, 0.056, 0.082, s * 0.232, 0.042, 0.86],
                [seam + 0.03, 0.08, 0.118, s * 0.232, 0.048, 0.94],
                [0.944, 0.088, 0.126, s * 0.234, 0.034, 0.98],
                [1.112, 0.084, 0.118, s * 0.212, 0.012, 1.0],
                [1.214, 0.072, 0.102, s * 0.182, 0, 1.0],
                [1.262, 0.05, 0.068, s * 0.158, 0, 0.94],
              ],
          { count: d ? (tight ? 6 : 10) : 6 },
        );
      }
      // 肩〜肘〜手首の合羽袖（元の腕より太めに包む）と袖口縁
      m.oval(navy, ...shoulder, 0.084, 0.07, 0.084, d ? (tight ? 4 : 7) : 5);
      m.rod(navy, shoulder, elbow, 0.086, 0.084, d ? (tight ? 6 : 9) : 6);
      if (!tight) m.oval(navy, ...elbow, 0.082, 0.082, 0.082, d ? 7 : 5);
      if (young && !set) m.part('forearm', s);
      m.rod(navy, elbow, wrist, 0.084, 0.068, d ? (tight ? 6 : 9) : 6);
      if (folded) {
        m.loft(
          navy,
          [
            [0.74, 0.055, 0.072, s * 0.212, 0.082, 0.9],
            [0.858, 0.128, 0.1, s * 0.165, 0.112, 0.96],
            [0.935, 0.128, 0.1, s * 0.162, 0.108, 0.98],
          ],
          { count: d ? 9 : 6 },
        );
      }
      if (d && !tight) {
        const cuffEnd = hand.map((v, k) => v + 0.19 * (elbow[k] - v));
        m.rod(trim, wrist, cuffEnd, 0.071, 0.071, 8);
      }
    }
  }
  m.part('body');
}

function buildMushiro(m, spec, seed) {
  // 莚かぶり（広重『大はしあたけの夕立』右端の人。頭の上から背中へ藁莚を折り曲げてかぶる）
  const d = m.detail;
  const strawCol = seed % 2 === 0 ? 0xc2a15a : 0xb5944f;
  const edgeCol = 0x7e6232;
  const innerCol = 0x7d6538;
  const startBody = m.positions.length;
  m.part('body');

  // 頭頂の上 (y = 1.66) から頭を深く包み、左右の耳・肩を覆って背中〜腰 (y = 0.76) へ垂れる折り曲げ莚
  const rows = d
    ? [
        { y: 1.635, z: 0.155, halfW: 0.155, drop: 0.095 },
        { y: 1.665, z: -0.015, halfW: 0.225, drop: 0.145 },
        { y: 1.48, z: -0.155, halfW: 0.295, drop: 0.165 },
        { y: 1.24, z: -0.225, halfW: 0.325, drop: 0.155 },
        { y: 0.99, z: -0.255, halfW: 0.315, drop: 0.135 },
        { y: 0.76, z: -0.245, halfW: 0.295, drop: 0.105 },
      ]
    : [
        { y: 1.635, z: 0.155, halfW: 0.155, drop: 0.095 },
        { y: 1.48, z: -0.155, halfW: 0.295, drop: 0.165 },
        { y: 1.15, z: -0.235, halfW: 0.32, drop: 0.15 },
        { y: 0.77, z: -0.245, halfW: 0.295, drop: 0.105 },
      ];
  const cols = d ? 10 : 6;
  const ptAt = (row, i) => {
    const u = (i / cols) * 2 - 1; // -1..1（右端〜中央〜左端）
    const x = u * row.halfW;
    // 左右の端を前下へ折り曲げて頭と肩を雨から守る
    const bend = u * u;
    const y = row.y - row.drop * bend;
    const z = row.z + 0.19 * bend * (row.y > 1.3 ? 0.85 : 1.05);
    return [x, y, z];
  };
  for (let j = 0; j < rows.length - 1; j++) {
    const r0 = rows[j],
      r1 = rows[j + 1];
    const v0 = bandV(1, 0.08 + (j / (rows.length - 1)) * 0.84);
    const v1 = bandV(1, 0.08 + ((j + 1) / (rows.length - 1)) * 0.84);
    for (let i = 0; i < cols; i++) {
      const u0 = triWave((i / cols) * 2.5);
      const u1 = triWave(((i + 1) / cols) * 2.5);
      const isEdge = i === 0 || i === cols - 1;
      const col = isEdge ? edgeCol : strawCol;
      quadDouble(m, col, innerCol, ptAt(r1, i), ptAt(r1, i + 1), ptAt(r0, i + 1), ptAt(r0, i), 0.9, 1.0, [u0, v1], [u1, v1], [u1, v0], [u0, v0]);
    }
  }
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));
  m.part('body');
}

function buildTsukabukuro(m, spec, seed) {
  // 武士の刀の柄袋（革／漆布で鍔から柄頭まで包み、鍔元を紐で締める）
  const d = m.detail;
  const tight = !!(spec.horse || spec.baby);
  const bagCol = seed % 2 === 0 ? 0x4b291f : 0x2a2320;
  const cordCol = 0x8d6f40;
  for (const j of [0, 1]) {
    const x = 0.187 + j * 0.029;
    const y = 0.881 - j * 0.061;
    const zEnd = 0.375 - j * 0.064;
    const yEnd = y + (zEnd - 0.15) * 0.28;
    // 鍔元の絞りから柄頭にかけてふっくら包む袋
    m.rod(bagCol, [x, y - 0.002, 0.132], [x, y + 0.006, 0.165], 0.024, 0.032, d ? (tight ? 5 : 8) : 5);
    m.rod(bagCol, [x, y + 0.006, 0.165], [x, yEnd, zEnd], 0.032, 0.029, d ? (tight ? 5 : 8) : 5);
    m.oval(bagCol, x, yEnd + 0.004, zEnd + 0.005, 0.028, 0.028, 0.018, d ? (tight ? 4 : 6) : 4);
    if (d && !tight) {
      // 鍔元の締め紐と小さな結び垂れ
      m.rod(cordCol, [x, y - 0.001, 0.138], [x, y + 0.002, 0.152], 0.028, 0.028, 7);
      m.rod(cordCol, [x, y - 0.002, 0.145], [x + 0.018, y - 0.048, 0.152], 0.005, 0.003, 3);
    }
  }
}

// ---- 6. 手拭いをかぶる（rain.head: 'tenugui'。顎で結ぶ姿／片手で頭上に押さえる姿）----
function buildTenugui(m, spec, seed) {
  const d = m.detail;
  const female = !!spec.wideObi;
  // 白〜生成り木綿に、小紋（豆絞り風）・絣の藍柄（band 9 / band 2）
  const clothCol = seed % 2 === 0 ? 0xe8e2d4 : 0xdfd8c6;
  const trimCol = 0x2c4264;
  const band = seed % 3 === 0 ? 9 : 2;
  const held = !!spec.nureru; // 片手で押さえる小走り姿は頭上にふわっと載せて垂らす

  // 頭頂〜額〜後頭部を覆う 1 枚の手拭い布（女の前髪・後ろ髪、男の髷が突き抜けない余裕を確保）
  const rx = female ? 0.122 : 0.112;
  const rz = female ? 0.168 : 0.146;
  const zOff = female ? -0.024 : -0.016;
  const topY = female ? 1.662 : 1.652;
  const top = m.positions.length;
  m.loft(
    clothCol,
    [
      [1.515, rx * 1.02, rz * 0.98, 0, zOff, 0.92],
      [1.585, rx * 1.04, rz * 1.01, 0, zOff, 0.98],
      [topY - 0.018, rx * 0.86, rz * 0.85, 0, zOff, 1.02],
      [topY, rx * 0.44, rz * 0.46, 0, zOff, 1.0],
    ],
    { count: d ? 16 : 8, pleats: 0.025, fabric: band },
  );
  // 額の縁をわずかに後ろ上がりに傾け、手拭いの端の折り目を出す
  m.transform(top, (x, y, z) => [x, y + 0.08 * z, z]);
  // 額の縁の細い藍の染め線（手拭いらしさを際立たせる）
  if (d) {
    m.line(
      trimCol,
      [
        [-rx * 0.86, 1.525, zOff + rz * 0.52],
        [-rx * 0.5, 1.532, zOff + rz * 0.9],
        [0, 1.535, zOff + rz * 1.0],
        [rx * 0.5, 1.532, zOff + rz * 0.9],
        [rx * 0.86, 1.525, zOff + rz * 0.52],
      ],
      0.0055,
      4,
    );
  }

  // うなじ（後ろ側）へ垂れる手拭いの後ろ端（後頭部の髪も完全に覆う位置から垂らす）
  const backZ = zOff - rz * 0.96;
  const backRows = [
    [1.535, rx * 0.92, backZ + 0.01],
    [1.45, rx * 0.98, backZ - 0.015],
    [1.365, rx * 0.92, backZ - 0.032],
  ];
  const bn = d ? 6 : 4;
  for (let j = 0; j < backRows.length - 1; j++) {
    const [y0, w0, z0] = backRows[j],
      [y1, w1, z1] = backRows[j + 1];
    const v0 = bandV(band, 0.2 + j * 0.3);
    const v1 = bandV(band, 0.2 + (j + 1) * 0.3);
    for (let i = 0; i < bn; i++) {
      const a0 = -1 + (2 * i) / bn,
        a1 = -1 + (2 * (i + 1)) / bn;
      const u0 = 0.2 + (i / bn) * 0.6,
        u1 = 0.2 + ((i + 1) / bn) * 0.6;
      const p00 = [a0 * w0, y0, z0 + 0.045 * a0 * a0];
      const p10 = [a1 * w0, y0, z0 + 0.045 * a1 * a1];
      const p11 = [a1 * w1, y1, z1 + 0.05 * a1 * a1];
      const p01 = [a0 * w1, y1, z1 + 0.05 * a0 * a0];
      quadDouble(m, clothCol, 0xcac3b4, p01, p11, p10, p00, 0.92, 0.98, [u0, v1], [u1, v1], [u1, v0], [u0, v0]);
    }
  }

  if (held) {
    // 片手で押さえる姿: 左右の布端が耳の横から頬下へふわっとひらひら垂れる
    for (const s of sides) {
      const f0 = [s * rx * 0.98, 1.535, zOff + rz * 0.45];
      const b0 = [s * rx * 1.0, 1.525, zOff - rz * 0.45];
      const f1 = [s * (rx + 0.022), 1.4, zOff + rz * 0.32];
      const b1 = [s * (rx + 0.028), 1.39, zOff - rz * 0.62];
      const uA = 0.2,
        uB = 0.7;
      if (s > 0) {
        quadDouble(m, clothCol, 0xcac3b4, b1, f1, f0, b0, 0.93, 0.99, [uA, bandV(band, 0.8)], [uB, bandV(band, 0.8)], [uB, bandV(band, 0.2)], [uA, bandV(band, 0.2)]);
      } else {
        quadDouble(m, clothCol, 0xcac3b4, f1, b1, b0, f0, 0.93, 0.99, [uA, bandV(band, 0.8)], [uB, bandV(band, 0.8)], [uB, bandV(band, 0.2)], [uA, bandV(band, 0.2)]);
      }
    }
  } else {
    // 顎で結ぶ姿: 左右の頬に沿って包み、顎下でふっくら結んで 2 つの端を出す
    for (const s of sides) {
      m.rod(clothCol, [s * (rx - 0.01), 1.545, -0.01], [s * 0.095, 1.435, 0.016], 0.036, 0.028, d ? 7 : 5);
      m.line(
        clothCol,
        [
          [s * 0.095, 1.445, 0.018],
          [s * 0.064, 1.384, 0.05],
          [0, 1.356, 0.075],
        ],
        0.018,
        d ? 6 : 4,
      );
      m.rod(clothCol, [0, 1.355, 0.08], [s * 0.038, 1.326, 0.096], 0.014, 0.008, d ? 5 : 3);
    }
    m.oval(clothCol, 0, 1.355, 0.08, 0.025, 0.017, 0.02, d ? 7 : 5);
  }
}

// ---- 公開フック（figure.js から最小限の呼び出しで呼ばれる）----

/** 頭に着ける雨具（4 種の笠・手拭いかぶり）。head() 内で頭回転・子ども拡縮の前に呼ぶ。 */
export function rainHead(m, spec, seed, skin, young) {
  const rain = spec.rain;
  if (!rain) return;
  if (rain.hat) buildKasaHat(m, rain.hat, seed, !!(spec.horse || spec.baby));
  if (rain.head === 'tenugui' && !rain.hat) buildTenugui(m, spec, seed);
}

/** 足駄を履くときの底上げ量（基準身長比 1.0 あたり m）。騎乗者や他の履物では 0。 */
export function rainLift(spec) {
  if (!spec?.rain || spec.rain.foot !== 'ashida' || spec.horse === 'ride') return 0;
  const k = spec.h || 1;
  // 歯の高さは実寸で 7.2〜8.2 cm（委任文 7〜9 cm の範囲）に収める
  return clamp(0.082 * k, 0.072, 0.086) / k;
}

// ---- 7. 足もと（足駄 'ashida'・裸足 'hadashi'・藁沓 'waragutsu'）と裾からげ（rain.tuck）----

// 角のある直方体（下駄の歯・台用）
function blockBox(m, color, cx, cy, cz, sx, sy, sz, lBot = 0.85, lTop = 1.0) {
  const hx = sx / 2,
    hy = sy / 2,
    hz = sz / 2;
  const x0 = cx - hx,
    x1 = cx + hx,
    y0 = cy - hy,
    y1 = cy + hy,
    z0 = cz - hz,
    z1 = cz + hz;
  quad(m, color, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lBot, lTop); // 前
  quad(m, color, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], lBot * 0.9, lTop * 0.92); // 後
  quad(m, color, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], lBot * 0.94, lTop * 0.96); // 左(+x)
  quad(m, color, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lBot * 0.94, lTop * 0.96); // 右(-x)
  quad(m, color, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], lTop, lTop); // 上
  quad(m, color, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lBot * 0.72, lBot * 0.72); // 底
}

/** 足もと（足駄・裸足・藁沓）。garment() 内の履物位置で呼ぶ。 */
export function rainFoot(m, spec, seed, skin, x, h, z, short, tuck) {
  const foot = spec.rain?.foot;
  const d = m.detail;
  const female = !!spec.wideObi;
  const ride = spec.horse === 'ride';
  const ivory = 0xeee3ca;

  if (foot === 'ashida') {
    // 足駄（歯の高い二枚歯下駄 7〜9 cm ＋ 鼻緒 ＋ 爪皮）。
    // figureGeometry 全体が +lift だけ持ち上がるため、歯の底を y = -lift（騎乗時は h）に置くと最終座標でぴったり地面 y = 0 に接地する。
    const lift = ride ? 0 : rainLift(spec);
    const yBot = ride ? h : -lift;
    const deckH = 0.022;
    const yDeckBot = yBot + (lift > 0 ? lift - deckH : 0.06);
    const yDeckTop = yDeckBot + deckH;
    const toothH = yDeckBot - yBot;
    const wood = 0x8d6741;
    const woodDark = 0x6c4c2d;
    const strap = female ? (seed % 2 ? 0x9e3028 : 0x7e2932) : 0x222630;
    const hood = female ? 0x2a1d1c : 0x201d1d; // 爪皮（漆革・黒油紙のつま先覆い）

    // 1. 二枚歯（前歯・後ろ歯。濡れて下が濃い桐・朴の木）
    for (const dz of [-0.018, 0.094]) {
      blockBox(m, woodDark, x, yBot + toothH / 2, z + dz, 0.092, toothH, 0.015, 0.78, 0.94);
    }
    // 2. 下駄の台（甲板）
    blockBox(m, wood, x, yDeckBot + deckH / 2, z + 0.044, 0.104, deckH, 0.228, 0.88, 1.02);

    // 3. 足（台の上に乗る。裾からげや短着の男は素足、それ以外は白足袋）
    const footCol = (short || (tuck && !female)) ? skin : ivory;
    m.oval(footCol, x, yDeckTop + 0.028, z + 0.036, 0.044, 0.028, 0.098, d ? 10 : 6);

    // 4. 鼻緒（V 字に前坪から左右の台縁へ）
    for (const a of sides) {
      m.rod(strap, [x + a * 0.045, yDeckTop + 0.004, z + 0.016], [x, yDeckTop + 0.052, z + 0.102], 0.011, 0.009, d ? 6 : 4);
    }
    if (d) m.rod(strap, [x, yDeckTop, z + 0.108], [x, yDeckTop + 0.052, z + 0.102], 0.008, 0.008, 5);

    // 5. 爪皮（つま先の泥はね覆い: 台の前縁から足の甲を丸く覆う黒漆革／油紙フード）
    const hoodRows = d
      ? [
          { z: z + 0.158, w: 0.05, h: 0.036 },
          { z: z + 0.125, w: 0.054, h: 0.064 },
          { z: z + 0.075, w: 0.053, h: 0.068 },
          { z: z + 0.042, w: 0.052, h: 0.058 },
        ]
      : [
          { z: z + 0.156, w: 0.05, h: 0.038 },
          { z: z + 0.095, w: 0.054, h: 0.068 },
          { z: z + 0.045, w: 0.052, h: 0.058 },
        ];
    const hn = d ? 8 : 5;
    const hPt = (row, i) => {
      const a = (Math.PI * i) / hn; // 0 (右縁) → PI/2 (甲の上) → PI (左縁)
      return [x - Math.cos(a) * row.w, yDeckTop - 0.002 + Math.sin(a) * row.h, row.z];
    };
    for (let j = 0; j < hoodRows.length - 1; j++) {
      const r0 = hoodRows[j],
        r1 = hoodRows[j + 1];
      for (let i = 0; i < hn; i++) {
        quadDouble(m, hood, 0x3b2c25, hPt(r1, i), hPt(r1, i + 1), hPt(r0, i + 1), hPt(r0, i), 0.9, 1.04);
      }
    }
    // 爪皮の先端の閉じ蓋
    const fRow = hoodRows[0];
    const tipC = [x, yDeckTop + 0.004, fRow.z + 0.008];
    for (let i = 0; i < hn; i++) {
      const a = hPt(fRow, i),
        b = hPt(fRow, i + 1);
      const k = m.vertex(tipC, hood, 0.88);
      m.vertex(a, hood, 0.96);
      m.vertex(b, hood, 0.96);
      m.indices.push(k, k + 1, k + 2);
    }
    // 爪皮を台の後ろ側へ留める細い紐
    if (d) {
      for (const a of sides) {
        m.rod(0x4a392d, [x + a * 0.052, yDeckTop + 0.006, z + 0.044], [x + a * 0.052, yDeckTop - 0.006, z - 0.025], 0.004, 0.004, 3);
      }
    }
    return;
  }

  if (foot === 'hadashi') {
    // 草履を脱いで裸足（底がぴったり地面 y = h に接地）
    const y0 = h;
    // 足裏〜甲〜つま先（底を平らに接地させるロフト）
    m.loft(
      skin,
      [
        [y0, 0.04, 0.104, x, z + 0.042, 0.78],
        [y0 + 0.016, 0.046, 0.112, x, z + 0.045, 0.95],
        [y0 + 0.042, 0.043, 0.092, x, z + 0.032, 1.02],
        [y0 + 0.068, 0.038, 0.046, x, z + 0.004, 0.98],
      ],
      { count: d ? 12 : 6 },
    );
    if (d) {
      // 親指側を少し大きくした足指の丸み
      const bigSide = x > 0 ? -1 : 1; // 内側が親指
      m.oval(skin, x + bigSide * 0.024, y0 + 0.015, z + 0.148, 0.014, 0.013, 0.022, 6);
      m.oval(skin, x - bigSide * 0.008, y0 + 0.013, z + 0.142, 0.024, 0.011, 0.019, 6);
    }
    return;
  }

  if (foot === 'waragutsu') {
    // 藁沓（雪の日。くるぶしの上 y = 0.195 まで覆う厚手の藁編み深靴。底は地面 y = h にぴったり接地）
    const y0 = h;
    const straw = seed % 2 === 0 ? 0xbfa05c : 0xb3934f;
    const darkStraw = 0x7b602f;
    // 厚底＋丸いつま先から甲・足首・くるぶしの上まで（band 1 縦藁編み）
    m.loft(
      straw,
      d
        ? [
            [y0, 0.056, 0.122, x, z + 0.046, 0.76],
            [y0 + 0.024, 0.066, 0.136, x, z + 0.048, 0.95],
            [y0 + 0.062, 0.064, 0.126, x, z + 0.038, 1.02],
            [y0 + 0.098, 0.058, 0.072, x, z + 0.008, 0.98],
            [y0 + 0.155, 0.056, 0.064, x, z + 0.002, 0.96],
            [y0 + 0.198, 0.06, 0.068, x, z + 0.002, 1.0],
          ]
        : [
            [y0, 0.058, 0.124, x, z + 0.046, 0.78],
            [y0 + 0.055, 0.064, 0.128, x, z + 0.04, 1.0],
            [y0 + 0.195, 0.058, 0.066, x, z + 0.002, 0.98],
          ],
      { count: d ? 12 : 6, pleats: 0.03, fabric: 1 },
    );
    // 底の縁縄・履き口の太縄・足首の締め縄（x オフセットを左右それぞれの足に合わせる）
    ropeRing(m, y0 + 0.018, 0.066, 0.136, d ? 0.009 : 0.008, d ? 8 : 5, z + 0.048, 0xc9a860, darkStraw, 0, x);
    ropeRing(m, y0 + 0.192, 0.06, 0.068, d ? 0.009 : 0.008, d ? 8 : 5, z + 0.002, 0xc9a860, darkStraw, 1, x);
    if (d) {
      // 足首の締め縄と前の小さな結び
      ropeRing(m, y0 + 0.125, 0.058, 0.066, 0.007, 8, z + 0.005, 0xa88642, 0x6d5224, 0, x);
      m.oval(0xa88642, x, y0 + 0.125, z + 0.074, 0.013, 0.01, 0.01, 4);
    }
    return;
  }

  // 未知の foot 鍵への安全なフォールバック（通常の草履）
  m.oval(0x91714a, x, h + 0.019, z + 0.044, 0.051, 0.019, 0.116, 10);
  m.oval(short ? skin : ivory, x, h + 0.051, z + 0.04, 0.047, 0.032, 0.107, 10);
}

/**
 * 裾からげ（rain.tuck: true）。
 * isLeg === true: leg 部位ですね（素足）を描く。
 * isLeg === false: hem 部位で腰のからげふくらみ（尻端折り）と、女の腰巻／長襦袢の裾を描く。
 */
export function rainHem(m, spec, seed, a4, a5, a6, a7, isLeg) {
  const d = m.detail;
  if (isLeg) {
    // 引数: (m, spec, seed, skin, x, z, hem, true)
    const skin = a4,
      x = a5,
      z = a6,
      hem = a7;
    const topY = Math.max(hem + 0.05, 0.24);
    if (spec.rain?.tuck) {
      // 膝下が見える自然なすね（足首→ふくらはぎ→膝下）
      m.loft(
        skin,
        d
          ? [
              [0.045, 0.036, 0.044, x, z, 0.92],
              [0.18, 0.042, 0.048, x, z * 0.96, 0.97],
              [0.33, 0.056, 0.062, x, z * 0.85, 1.02],
              [Math.min(0.45, topY - 0.02), 0.051, 0.057, x, z * 0.72, 0.98],
              [topY + 0.04, 0.062, 0.068, x * 0.88, z * 0.55, 0.9],
            ]
          : [
              [0.045, 0.036, 0.044, x, z, 0.92],
              [0.33, 0.055, 0.06, x, z * 0.84, 1.0],
              [topY + 0.04, 0.06, 0.066, x * 0.88, z * 0.55, 0.92],
            ],
        { count: d ? 10 : 6 },
      );
    } else {
      // 裾からげ無し・裸足のみのとき: 素足の足首
      m.rod(skin, [x, 0.04, z], [x, hem + 0.025, z * 0.78], 0.039, 0.037, d ? 8 : 6);
    }
    return;
  }

  // isLeg === false: hem 部位。引数: (m, spec, seed, cloth, skin, hem, female, false)
  const cloth = a4,
    hem = a6,
    female = a7;
  // 1. 帯の下にからげて挟んだ着物のふくらみ（尻端折り・おはしょりの折り返し段）
  m.loft(
    cloth,
    [
      [0.64, 0.194, 0.148, 0, -0.006, 0.88],
      [0.72, 0.214, 0.168, 0, -0.014, 1.0],
      [0.785, 0.188, 0.146, 0, -0.008, 0.94],
    ],
    { count: d ? 16 : 8, pleats: 0.045 },
  );

  if (female) {
    // 女は膝下までで、下の襦袢・腰巻の色（緋・朱赤・薄紅）を少し見せる（広重『大はしあたけの夕立』）
    const pettiCols = [0xb9382e, 0xa82f28, 0xc75246, 0x9c2c38];
    const petti = pettiCols[seed % pettiCols.length];
    const lowY = 0.285;
    m.loft(
      petti,
      [
        [lowY, 0.172, 0.128, 0, 0.01, 0.92],
        [lowY + 0.03, 0.174, 0.13, 0, 0.01, 1.0],
        [hem + 0.03, 0.174, 0.132, 0, 0.012, 0.94],
      ],
      { count: d ? 18 : 8, pleats: 0.03 },
    );
    if (d) {
      // 腰巻の合わせ目（斜めの重なり線）
      m.line(
        0x7f221d,
        [
          [0.068, lowY, 0.125],
          [0.056, (lowY + hem) * 0.5, 0.128],
          [0.046, hem + 0.01, 0.128],
        ],
        0.005,
        4,
      );
    }
  } else {
    // 男は膝上のからげた裾の下から、白い下帯・襦袢の端がほんの少し覗く
    m.loft(
      0xe6decb,
      [
        [hem - 0.038, 0.166, 0.118, 0, 0.008, 0.9],
        [hem + 0.02, 0.17, 0.122, 0, 0.01, 0.96],
      ],
      { count: d ? 14 : 7 },
    );
  }
}

/** 体に着ける雨具（蓑・引き回し合羽・桐油合羽・半合羽・莚）。sleeves() の直後に呼ぶ。 */
export function rainWear(m, spec, seed, cloth, skin, ride, hands) {
  const rain = spec.rain;
  if (!rain?.wear) return;
  if (rain.wear === 'mino') buildMino(m, spec, seed);
  else if (rain.wear === 'kappa') buildKappa(m, spec, seed);
  else if (rain.wear === 'touyu') buildTouyu(m, spec, seed);
  else if (rain.wear === 'hangappa') buildHangappa(m, spec, seed, ride, hands);
  else if (rain.wear === 'mushiro') buildMushiro(m, spec, seed);
}

/** 装具の雨具（武士の刀の柄袋など）。gear() の直後に呼ぶ。 */
export function rainGear(m, spec, seed) {
  const rain = spec.rain;
  if (!rain) return;
  if (spec.swords && (rain.wear === 'hangappa' || rain.wear === 'kappa' || rain.wear === 'touyu' || rain.tsukabukuro)) {
    buildTsukabukuro(m, spec, seed);
  }
}

/** 雪の日（rain.snow: 0〜1）: 形は変えず、上向き面の色を白く寄せる。 */
export function rainSnow(geo, spec) {
  const sn = clamp(spec?.rain?.snow ?? 0, 0, 1);
  if (sn <= 0) return;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const col = geo.attributes.color;
  if (!pos || !norm || !col) return;
  const k = spec.h || 1;
  const rideLift = spec.horse === 'ride' ? 0.566 : 0;
  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    if (ny < 0.28) continue;
    const h = (pos.getY(i) - rideLift) / k;
    // 頭頂・笠（h > 1.46）と肩・蓑の上面（h > 1.05）に薄く積もる雪。肩の境目がくっきりしすぎないよう滑らかに減衰させる。
    let weight = 0;
    if (h > 1.46) weight = clamp((ny - 0.28) / 0.62) ** 1.25 * 0.78;
    else if (h > 1.05) weight = clamp((ny - 0.35) / 0.6) ** 1.5 * 0.62;
    else if (h > 0.68 && ny > 0.58) weight = clamp((ny - 0.58) / 0.4) ** 1.5 * 0.42;
    if (weight <= 0) continue;
    const t = sn * weight;
    col.setXYZ(
      i,
      col.getX(i) * (1 - t) + 0.93 * t,
      col.getY(i) * (1 - t) + 0.95 * t,
      col.getZ(i) * (1 - t) + 0.98 * t,
    );
  }
  col.needsUpdate = true;
}

// ---- 10. 誰が何を着るかの表（RAINWEAR）と、人の番号から決定論的に選ぶ rainOf ----
// 役柄ごとの装い候補（重み w）。幕末の館林の風俗を資料で確かめたものではなく、江戸の絵と見立てに基づく演出用の配分。
// 両手がふさがる役（天秤棒・駕籠かき・車引き・水まき・馬方・騎乗・夜回り・道具箱持ち職人・棒持ち番人）は傘を持たない（hand: null）。
export const RAINWEAR = {
  hyakusho: [
    { w: 5, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mushiro' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mino', hat: 'baccho' }, hand: null, act: null },
    { w: 1, rain: { wear: 'touyu', hat: 'suge' }, hand: null, act: null },
  ],
  mago: [
    { w: 5, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mushiro' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu', hat: 'suge' }, hand: null, act: null },
    { w: 1, rain: { wear: 'mino', hat: 'baccho' }, hand: null, act: null },
  ],
  shokunin: [
    { w: 5, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: 'nureru' },
  ],
  hanten: [
    { w: 4, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: 'nureru' },
    { w: 1, rain: { foot: 'ashida' }, hand: 'ban', act: 'kasasu' },
  ],
  kagokaki: [
    { w: 5, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu', hat: 'baccho', foot: 'hadashi' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
  ],
  kurumahiki: [
    { w: 5, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
  ],
  botefuri: [
    { w: 5, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
  ],
  mizumaki: [
    { w: 4, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 4, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
  ],
  yomawari: [
    { w: 5, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu' }, hand: null, act: null },
  ],
  chugen: [
    { w: 4, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 2, rain: { wear: 'kappa', hat: 'baccho' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: null },
    { w: 2, rain: { foot: 'ashida' }, hand: 'ban', act: 'kasasu' },
  ],
  bannin: [
    { w: 4, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 3, rain: { wear: 'hangappa', hat: 'suge' }, hand: null, act: null },
    { w: 3, rain: { head: 'tenugui' }, hand: null, act: null },
  ],
  chonin: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { wear: 'kappa', hat: 'suge', foot: 'ashida' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  shonin: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { wear: 'kappa', hat: 'sando' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  tedai: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  uoya: [
    { w: 3, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { wear: 'touyu', hat: 'baccho', foot: 'hadashi' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi' }, hand: null, act: 'nureru' },
  ],
  onna: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu2' },
    { w: 1, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  musume: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu2' },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  komori: [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 2, rain: { hat: 'suge', foot: 'ashida' }, hand: null, act: null },
    { w: 1, rain: { head: 'tenugui', foot: 'ashida' }, hand: null, act: null },
  ],
  kodomo: [
    { w: 3, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'hadashi', tuck: true }, hand: 'ban', act: 'kasasu2' },
    { w: 3, rain: { foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  bushi: [
    { w: 3, rain: { wear: 'hangappa', hat: 'suge', foot: 'ashida' }, hand: null, act: null },
    { w: 2, rain: { wear: 'hangappa', hat: 'ajiro', foot: 'ashida' }, hand: null, act: null },
    { w: 2, rain: { foot: 'ashida', tsukabukuro: true }, hand: 'janome', act: 'kasasu' },
    { w: 1, rain: { foot: 'ashida', tsukabukuro: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'ashida', tsukabukuro: true }, hand: null, act: null },
  ],
  kiba: [
    { w: 5, rain: { wear: 'hangappa', hat: 'suge' }, hand: null, act: null },
    { w: 5, rain: { wear: 'hangappa', hat: 'ajiro' }, hand: null, act: null },
  ],
  hayauma: [
    { w: 5, rain: { wear: 'hangappa', hat: 'suge' }, hand: null, act: null },
    { w: 3, rain: { wear: 'hangappa', hat: 'ajiro' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu', hat: 'baccho' }, hand: null, act: null },
  ],
  tabibito: [
    { w: 6, rain: { wear: 'kappa', hat: 'sando' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mino', hat: 'sando' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu', hat: 'sando' }, hand: null, act: null },
  ],
  bozu: [
    { w: 4, rain: { hat: 'ajiro', foot: 'ashida' }, hand: null, act: null },
    { w: 2, rain: { wear: 'kappa', hat: 'ajiro', foot: 'ashida' }, hand: null, act: null },
    { w: 4, rain: { foot: 'ashida' }, hand: 'ban', act: 'kasasu' },
  ],
  yamabushi: [
    { w: 4, rain: { hat: 'ajiro' }, hand: null, act: null },
    { w: 3, rain: { wear: 'mino', hat: 'ajiro' }, hand: null, act: null },
    { w: 3, rain: {}, hand: 'ban', act: 'kasasu' },
  ],
  inkyo: [
    { w: 5, rain: { foot: 'ashida' }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida' }, hand: null, act: null },
  ],
};

// 武家の屋敷と馬場の人（庭の人は、降り出すと家へ入る。外を歩くときの装いは、近い役柄と同じ）
Object.assign(RAINWEAR, {
  okusama: RAINWEAR.onna,
  gejo: RAINWEAR.onna,
  genan: RAINWEAR.chugen,
  hiyotori: RAINWEAR.hyakusho,
  aruji: RAINWEAR.inkyo,
  wakato: RAINWEAR.inkyo,
  kijo: RAINWEAR.kiba,
  kitsune: [{ w: 1, rain: {}, hand: null, act: null }],
});

// 城の仕事の人（外を歩くときの装いは、近い役柄と同じ。俵・枡・棹・鍬で両手がふさがる役は、傘を持たない）
Object.assign(RAINWEAR, {
  ashigaru: RAINWEAR.chugen.filter((q) => !q.hand),
  masutori: RAINWEAR.hanten.filter((q) => !q.hand),
  koage: RAINWEAR.kurumahiki,
  ninsoku: RAINWEAR.hyakusho,
  sendo: RAINWEAR.hyakusho,
});

// 同じ役柄でも体（as）によって背負い籠・帯・年齢が違う場合の専用配分
const RAINWEAR_BODY = {
  'hyakusho/onna': [
    { w: 5, rain: { hat: 'suge' }, hand: null, act: null },
    { w: 3, rain: { wear: 'mushiro' }, hand: null, act: null },
    { w: 2, rain: { head: 'tenugui' }, hand: null, act: null },
  ],
  'hyakusho/rojin': [
    { w: 5, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mushiro' }, hand: null, act: null },
    { w: 2, rain: { hat: 'suge' }, hand: null, act: null },
    { w: 1, rain: { wear: 'mino', hat: 'baccho' }, hand: null, act: null },
  ],
  'hyakusho/roba': [
    { w: 5, rain: { wear: 'mino', hat: 'suge' }, hand: null, act: null },
    { w: 2, rain: { wear: 'mushiro' }, hand: null, act: null },
    { w: 3, rain: { hat: 'suge' }, hand: null, act: null },
  ],
  'shonin/onna': [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 1, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu2' },
    { w: 2, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  'tedai/onna': [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 3, rain: { head: 'tenugui', foot: 'hadashi', tuck: true }, hand: null, act: 'nureru' },
  ],
  'onna/roba': [
    { w: 5, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 2, rain: { head: 'tenugui', foot: 'ashida' }, hand: null, act: null },
  ],
  'inkyo/roba': [
    { w: 4, rain: { foot: 'ashida' }, hand: 'ban', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida' }, hand: 'janome', act: 'kasasu' },
    { w: 3, rain: { foot: 'ashida' }, hand: null, act: null },
  ],
  'tabibito/onna': [
    { w: 6, rain: { wear: 'kappa', hat: 'sando' }, hand: null, act: null },
    { w: 2, rain: { wear: 'touyu', hat: 'sando' }, hand: null, act: null },
    { w: 2, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
  ],
  'komori/onna': [
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'janome', act: 'kasasu' },
    { w: 4, rain: { foot: 'ashida', tuck: true }, hand: 'ban', act: 'kasasu' },
    { w: 2, rain: { hat: 'suge', foot: 'ashida' }, hand: null, act: null },
  ],
};

function mixInt(n) {
  let x = Math.imul((n | 0) + 1, 2654435761);
  x = Math.imul(x ^ (x >>> 15), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * 役柄・体・人の番号から、その人の雨の日（または雪の日）の装いを決定論的に返す。
 * 乱数は使わず、同じ (role, body, i) ではいつも同じ装いになる。
 * 返り値: { rain: { wear?, hat?, head?, foot?, tuck?, snow?, tsukabukuro? }, hand: 'ban'|'janome'|null, act: 'kasasu'|'kasasu2'|'nureru'|null }
 */
export function rainOf(role, body, i = 0, opt = null) {
  const table = (body && RAINWEAR_BODY[`${role}/${body}`]) || RAINWEAR[role] || RAINWEAR.chonin;
  let total = 0;
  for (const row of table) total += row.w;
  let pick = mixInt(i) % total;
  let chosen = table[0];
  for (const row of table) {
    if (pick < row.w) {
      chosen = row;
      break;
    }
    pick -= row.w;
  }
  const rain = { ...chosen.rain };
  const sn = clamp(opt?.snow ?? 0, 0, 1);
  if (sn > 0) {
    rain.snow = sn;
    // 雪の日は騎乗者を除き、裸足や草履（未指定）を藁沓へ切り替える（足駄は雪の日もそのまま履く）
    const mounted = role === 'kiba' || role === 'hayauma' || role === 'kijo';
    if (!mounted && rain.foot !== 'ashida') rain.foot = 'waragutsu';
  }
  return { rain, hand: chosen.hand, act: chosen.act };
}
