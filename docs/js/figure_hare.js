// 年始の装い（裃 'kamishimo'・羽織袴 'haori'・女と子どもの晴れ着 'haregi'）と配分表。
// 単位は m。正面 +z、上 +y、左手 +x。江戸の浮世絵・服飾資料を手がかりにした演出で、嘉永の館林の資料で確かめたものではない。
// 実在の家の紋は入れず、紋の位置は単純な白い丸だけとする。
import { incline } from './figure_town.js';

const TAU = 2 * Math.PI;
const sides = [-1, 1];
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

// figure_mesh.js の布見本（textile: 512 x 4096）の柄バンド（band 1: shima, 3: kobana, 5: bojima, 8: yagasuri, 9: komon, 10: asanoha, 11: kanoko）
const TEX_TALL = 4096,
  TEX_HEAD = 18,
  TEX_BAND = 300;
const bandV = (band, t) => (TEX_HEAD + 8 + TEX_BAND * (band - 1) + clamp(t, 0, 1) * (TEX_BAND - 16)) / TEX_TALL;
const triWave = (u) => {
  const f = ((u % 2) + 2) % 2;
  return f <= 1 ? f : 2 - f;
};

function hareKind(spec) {
  const h = spec?.hare;
  if (!h) return null;
  if (typeof h === 'string') return h;
  return h.wear || null;
}

// 表裏両面の四辺形を張る補助（片面描画の人物メッシュでも肩衣・羽織の襟や裏が欠けない）
function quad(m, color, a, b, d, e, l0 = 0.94, l1 = 1.0, uvA, uvB, uvD, uvE) {
  const k = m.vertex(a, color, l0, uvA);
  m.vertex(b, color, l0, uvB);
  m.vertex(d, color, l1, uvD);
  m.vertex(e, color, l1, uvE);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

function quadDouble(m, colOut, colIn, a, b, d, e, l0 = 0.94, l1 = 1.0, uvA, uvB, uvD, uvE) {
  quad(m, colOut, a, b, d, e, l0, l1, uvA, uvB, uvD, uvE);
  const k = m.vertex(a, colIn, l0 * 0.78);
  m.vertex(e, colIn, l1 * 0.78);
  m.vertex(d, colIn, l1 * 0.78);
  m.vertex(b, colIn, l0 * 0.78);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

// 単純な白い丸（無地の丸紋。実在の家紋は一切入れない）を面の法線方向へ張り付ける補助
function whiteCircle(m, cx, cy, cz, r, dirZ = 1, segs = 10, col = 0xf4f1e8) {
  const cIdx = m.vertex([cx, cy, cz], col, 1.04);
  const base = m.positions.length / 3;
  for (let i = 0; i < segs; i++) {
    const a = (TAU * i) / segs;
    m.vertex([cx + r * Math.cos(a), cy + r * Math.sin(a), cz], col, 1.02);
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    if (dirZ > 0) m.indices.push(cIdx, base + i, base + j);
    else m.indices.push(cIdx, base + j, base + i);
  }
}

// 袴（裃と羽織袴の共通部品: 深い 5 本ひだの袴＋腰板＋前の十文字紐）
// withKoshiita=false（羽織の下）のときは背の腰板を省いて羽織の背中からの突き抜けを防ぐ。
function buildHakama(m, spec, color, fabric, withMon, tight, withKoshiita = true) {
  const d = m.detail,
    ride = spec.horse === 'ride',
    short = spec.legs != null;
  const startHem = m.positions.length;
  if (!ride) {
    m.part('hem');
    const hemY = short ? 0.12 : 0.088;
    const w = 0.264,
      dep = 0.186;
    const cnt = d ? (tight ? 14 : 22) : 10;
    m.loft(
      color,
      [
        [hemY, w, dep, 0, 0.014, 0.74],
        [hemY + 0.04, w, dep, 0, 0.014, 0.94],
        [0.48, w * 0.92, dep * 0.92, 0, 0.015, 0.99],
        [0.74, 0.205, 0.162, 0, 0.008, 1.0],
        [0.865, 0.194, 0.154, 0, 0.004, 0.88],
      ],
      { count: cnt, pleats: 0.082, fabric },
    );
    // 袴の前ひだを際立たせる縦の折り筋（近景）
    if (d && !tight) {
      for (const s of sides) {
        m.line(
          color,
          [
            [s * 0.072, hemY + 0.02, dep * 0.99 + 0.012],
            [s * 0.068, 0.48, dep * 0.93 + 0.012],
            [s * 0.062, 0.81, 0.166],
          ],
          0.009,
          4,
        );
      }
    }
    if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  }

  // 腰板（背の細い硬い台形板）と袴の前紐・十文字結び（body 部位）
  const startBody = m.positions.length;
  m.part('body');
  // 帯の上から重ねる袴の前帯と十文字の結び
  m.loft(
    color,
    [
      [0.795, 0.196, 0.156, 0, 0.004, 0.92],
      [0.888, 0.193, 0.153, 0, 0.004, 0.98],
    ],
    { count: d ? (tight ? 10 : 16) : 8, fabric },
  );
  // 前の腰紐（横帯＋十文字結び目＋短い垂れ）
  m.loft(
    color,
    [
      [0.836, 0.201, 0.161, 0, 0.006, 1.0],
      [0.862, 0.201, 0.161, 0, 0.006, 1.02],
    ],
    { count: d ? (tight ? 10 : 14) : 8 },
  );
  m.oval(color, 0, 0.85, 0.168, 0.036, 0.024, 0.022, d ? 6 : 4);
  if (d && !tight) {
    m.rod(color, [0, 0.875, 0.172], [0, 0.822, 0.172], 0.012, 0.012, 5);
  }
  if (withKoshiita) {
    // 背の細い腰板（台形の硬い板: 上端 y = 1.015、下端 y = 0.865、背面 z ≈ -0.164）
    const kTopY = 1.018,
      kBotY = 0.862,
      kTopW = 0.095,
      kBotW = 0.114,
      kZ = -0.166,
      kTh = 0.014;
    quad(m, color, [-kBotW, kBotY, kZ - kTh], [kBotW, kBotY, kZ - kTh], [kTopW, kTopY, kZ - kTh], [-kTopW, kTopY, kZ - kTh], 0.94, 1.02);
    quad(m, color, [kBotW, kBotY, kZ], [-kBotW, kBotY, kZ], [-kTopW, kTopY, kZ], [kTopW, kTopY, kZ], 0.82, 0.86);
    quad(m, color, [-kTopW, kTopY, kZ - kTh], [kTopW, kTopY, kZ - kTh], [kTopW, kTopY, kZ], [-kTopW, kTopY, kZ], 1.02, 1.02);
    for (const s of sides) {
      const a = [s * kBotW, kBotY, kZ - kTh],
        b = [s * kBotW, kBotY, kZ],
        c = [s * kTopW, kTopY, kZ],
        e = [s * kTopW, kTopY, kZ - kTh];
      if (s > 0) quad(m, color, a, b, c, e, 0.88, 0.94);
      else quad(m, color, b, a, e, c, 0.88, 0.94);
      // 腰板の上角から脇を通って前へ回る後ろ紐
      m.line(
        color,
        [
          [s * kTopW * 0.88, kTopY - 0.015, kZ - 0.006],
          [s * 0.195, 0.92, -0.05],
          [s * 0.198, 0.865, 0.07],
        ],
        0.011,
        d ? 4 : 3,
      );
    }
    if (withMon && d && !tight) {
      whiteCircle(m, 0, 0.948, kZ - kTh - 0.0025, 0.016, -1, 8);
    }
  }
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));
}

// ---- 1. 裃（'kamishimo': 肩衣と袴。武士・町の役人）----
function buildKamishimo(m, spec, seed) {
  const d = m.detail,
    tight = !!(spec.horse || spec.baby),
    opt = typeof spec.hare === 'object' ? spec.hare : {};
  // 藍・茶・鼠・藍鼠の無地か細かい小紋（band 9）
  const palette = [0x2e4a6c, 0x624936, 0x677077, 0x455a6f];
  const color = opt.color ?? palette[((seed | 0) % palette.length + palette.length) % palette.length];
  const fabric = opt.pattern === 'muji' ? 0 : opt.pattern === 'komon' ? 9 : seed % 2 === 0 ? 9 : 0;
  const innerCol = 0x243344;

  // 1) 共布の袴と腰板（腰板に白い丸紋）
  buildHakama(m, spec, color, fabric, true, tight);

  // 2) 肩衣（かたぎぬ）: 左右へピンと張り出した鯨髭入りの肩・前の合わせ（V 字）・背板・白い丸紋
  const start = m.positions.length;
  m.part('body');
  const uvAt = (u, v) => (fabric ? [triWave(u * 2.2), bandV(fabric, v)] : undefined);

  // 前身頃（左右それぞれ: 首元〜張った肩先〜腰の袴内へすぼまる逆台形＋縦ひだ）
  for (const s of sides) {
    // 4 段 × 横 3 点で肩の張りと胸のふくらみ・前合わせの V 字を立体的に作る
    const rows = [
      // [y, innerX, midX, outerX, innerZ, midZ, outerZ]
      [1.298, s * 0.078, s * 0.195, s * 0.312, 0.088, 0.055, 0.025], // 張った肩山（前端）
      [1.215, s * 0.052, s * 0.162, s * 0.278, 0.142, 0.135, 0.085], // 胸上部
      [1.085, s * 0.024, s * 0.125, s * 0.214, 0.158, 0.155, 0.115], // 胸下部
      [0.875, s * 0.008, s * 0.082, s * 0.156, 0.158, 0.154, 0.122], // 帯上・袴へ収まる裾
    ];
    for (let j = 0; j < rows.length - 1; j++) {
      const r0 = rows[j],
        r1 = rows[j + 1];
      const v0 = 1 - j / (rows.length - 1),
        v1 = 1 - (j + 1) / (rows.length - 1);
      const pts0 = [
        [r0[1], r0[0], r0[4]],
        [r0[2], r0[0], r0[5]],
        [r0[3], r0[0], r0[6]],
      ];
      const pts1 = [
        [r1[1], r1[0], r1[4]],
        [r1[2], r1[0], r1[5]],
        [r1[3], r1[0], r1[6]],
      ];
      for (let i = 0; i < 2; i++) {
        const u0 = i * 0.45,
          u1 = (i + 1) * 0.45;
        if (s > 0) {
          quadDouble(m, color, innerCol, pts1[i], pts1[i + 1], pts0[i + 1], pts0[i], 0.94, 1.02, uvAt(u0, v1), uvAt(u1, v1), uvAt(u1, v0), uvAt(u0, v0));
        } else {
          quadDouble(m, color, innerCol, pts1[i + 1], pts1[i], pts0[i], pts0[i + 1], 0.94, 1.02, uvAt(u1, v1), uvAt(u0, v1), uvAt(u0, v0), uvAt(u1, v0));
        }
      }
    }
    // 肩の頂面（前後を結ぶピンと張った肩の峰: 幅約 7 cm、肩先でわずかに上へ反る）
    const shF0 = [s * 0.078, 1.298, 0.088],
      shF1 = [s * 0.312, 1.298, 0.025];
    const shB0 = [s * 0.076, 1.306, -0.075],
      shB1 = [s * 0.312, 1.302, -0.058];
    if (s > 0) {
      quadDouble(m, color, innerCol, shF0, shF1, shB1, shB0, 1.0, 1.04, uvAt(0, 0.9), uvAt(0.8, 0.9), uvAt(0.8, 1), uvAt(0, 1));
    } else {
      quadDouble(m, color, innerCol, shF1, shF0, shB0, shB1, 1.0, 1.04, uvAt(0.8, 0.9), uvAt(0, 0.9), uvAt(0, 1), uvAt(0.8, 1));
    }
    // 胸の前合わせのくっきりした折り返し縁（V 字の輪郭を引き締める）
    if (d) {
      m.line(
        color,
        [
          [s * 0.078, 1.298, 0.09],
          [s * 0.052, 1.215, 0.145],
          [s * 0.024, 1.085, 0.161],
          [s * 0.008, 0.875, 0.161],
        ],
        0.008,
        4,
      );
      // 肩先のピンと張った鯨髭の縁筋
      m.rod(color, shF1, shB1, 0.007, 0.007, 4);
      // 胸の左右の白い丸（無地の丸紋・実在の家紋なし）
      if (!tight) whiteCircle(m, s * 0.112, 1.145, 0.157, 0.017, 1, 8);
    }
  }

  // 背板（首の後ろ〜左右の張った肩先〜腰板の上へすぼまる逆台形）
  const bRows = [
    [1.306, 0.312, -0.058, -0.088], // 肩山（後端）
    [1.21, 0.272, -0.102, -0.138], // 肩甲骨
    [1.075, 0.195, -0.128, -0.155], // 背中下部
    [0.9, 0.135, -0.14, -0.158], // 腰板の内側へ収まる
  ];
  for (let j = 0; j < bRows.length - 1; j++) {
    const [y0, w0, ze0, zc0] = bRows[j],
      [y1, w1, ze1, zc1] = bRows[j + 1];
    const v0 = 1 - j / (bRows.length - 1),
      v1 = 1 - (j + 1) / (bRows.length - 1);
    const cols = d ? 4 : 2;
    const bp = (y, w, ze, zc, i) => {
      const u = (i / cols) * 2 - 1;
      return [u * w, y, zc + (ze - zc) * u * u];
    };
    for (let i = 0; i < cols; i++) {
      const u0 = i / cols,
        u1 = (i + 1) / cols;
      quadDouble(
        m,
        color,
        innerCol,
        bp(y1, w1, ze1, zc1, i + 1),
        bp(y1, w1, ze1, zc1, i),
        bp(y0, w0, ze0, zc0, i),
        bp(y0, w0, ze0, zc0, i + 1),
        0.92,
        1.0,
        uvAt(u1, v1),
        uvAt(u0, v1),
        uvAt(u0, v0),
        uvAt(u1, v0),
      );
    }
  }
  // 首後ろの襟縁と、背中中央の白い丸（無地の丸紋）
  m.line(
    color,
    [
      [-0.078, 1.304, -0.075],
      [0, 1.318, -0.088],
      [0.078, 1.304, -0.075],
    ],
    0.013,
    4,
  );
  if (d && !tight) whiteCircle(m, 0, 1.185, -0.147, 0.019, -1, 8);

  if (spec.tilt) m.transform(start, (x, y, z) => incline(spec, x, y, z));
  m.part('body');
}

// 腕と同じ part に袖を重ねる共通補助（羽織の袖・晴れ着の長い袖で使用。歩行・お辞儀・しぐさに 100% 追従）
function addOverlaySleeves(m, spec, seed, hands, { color, cuffCol = null, fabric = 0, tint = null, gain = 1, longDrop = 0, motif = null }) {
  if (spec.rig || !hands || hands.length !== 2) return;
  const d = m.detail,
    ride = spec.horse === 'ride',
    formal = spec.wideObi || spec.kesa,
    young = spec.young ?? spec.hair === 'short',
    tight = !!(spec.horse || spec.baby);

  for (let idx = 0; idx < 2; idx++) {
    const s = sides[idx];
    const set = spec.hands?.[s];
    const grip = !set && s === 1 && (spec.staff || spec.horse || spec.toolbox || spec.pole);
    const folded = !ride && !spec.tasuki && !set && !young && !spec.legs && (formal || seed === 1 || (seed === 3 && s === -1));
    const partName = set ? set.part || 'body' : grip || ride ? 'body' : folded ? 'folded' : 'arm';
    m.part(partName, s);

    const hand = hands[idx];
    const shoulder = spec.tilt ? incline(spec, s * 0.184, 1.215, 0) : [s * 0.184, 1.215, 0];
    const elbow = set?.elbow || [s * 0.232, 0.964, folded ? 0.079 : 0.048];
    const wrist = hand.map((v, k) => v + 0.22 * (elbow[k] - v));

    const baseSeam = formal ? 0.575 : spec.legs ? 0.815 : 0.705;
    const seam = Math.max(0.36, baseSeam - longDrop);
    const look = { count: d ? (tight ? 6 : 10) : 6, pleats: 0.025, fabric, tint, gain };

    // 和服の袂（羽織袖・晴れ着の長い振袖）
    if (!spec.hanten && !spec.tasuki && !set?.shape) {
      const zBag = longDrop > 0.05 ? 0.045 : 0.042;
      const wBag = longDrop > 0.05 ? 0.078 : 0.068;
      const dBag = longDrop > 0.05 ? 0.132 : 0.118;
      m.loft(
        color,
        tight
          ? [
              [seam, wBag * 0.72, dBag * 0.76, s * 0.234, zBag, 0.86],
              [0.96, 0.088, 0.126, s * 0.232, 0.032, 0.98],
              [1.24, 0.064, 0.092, s * 0.175, 0, 0.98],
            ]
          : [
              [seam, wBag * 0.62, dBag * 0.72, s * 0.234, zBag, 0.84],
              [seam + 0.04, wBag, dBag, s * 0.236, zBag + 0.005, 0.94],
              [0.944, 0.088, 0.128, s * 0.235, 0.034, 0.99],
              [1.112, 0.084, 0.12, s * 0.214, 0.012, 1.0],
              [1.214, 0.072, 0.104, s * 0.184, 0, 1.0],
              [1.262, 0.05, 0.07, s * 0.158, 0, 0.94],
            ],
        look,
      );
      // 晴れ着の長い袖の底と内振りから鮮やかな紅絹（裏地）を少し見せる
      if (cuffCol && d && !tight && longDrop > 0.05) {
        m.loft(
          cuffCol,
          [
            [seam - 0.008, wBag * 0.56, dBag * 0.65, s * 0.234, zBag, 0.96],
            [seam + 0.025, wBag * 0.64, dBag * 0.74, s * 0.234, zBag, 1.0],
          ],
          { count: 8 },
        );
      }
      // 晴れ着の袖の表側に大きめの吉祥柄を描く
      if (motif && d && !tight) {
        motif(s, seam + 0.14);
      }
    }
    // 肩〜肘〜手首を包む袖筒
    m.oval(color, ...shoulder, 0.084, 0.07, 0.084, d ? (tight ? 4 : 7) : 5);
    m.rod(color, shoulder, elbow, 0.086, 0.084, d ? (tight ? 6 : 8) : 5);
    if (!tight) m.oval(color, ...elbow, 0.082, 0.082, 0.082, d ? 6 : 4);
    if (young && !set) m.part('forearm', s);
    m.rod(color, elbow, wrist, 0.083, 0.068, d ? (tight ? 6 : 8) : 5);
    if (folded) {
      m.loft(
        color,
        [
          [0.73, 0.055, 0.074, s * 0.214, 0.082, 0.9],
          [0.858, 0.128, 0.102, s * 0.166, 0.114, 0.96],
          [0.935, 0.128, 0.102, s * 0.163, 0.11, 0.98],
        ],
        { count: d ? 8 : 5, fabric, tint, gain },
      );
    }
    if (cuffCol && d && !tight) {
      const cuffEnd = hand.map((v, k) => v + 0.17 * (elbow[k] - v));
      m.rod(cuffCol, wrist, cuffEnd, 0.062, 0.056, 7);
    }
  }
  m.part('body');
}

// ---- 2. 羽織袴（'haori': 黒か濃い藍の羽織・前の紐・縞の袴。大店の主人・町名主）----
function buildHaori(m, spec, seed, hands) {
  const d = m.detail,
    ride = spec.horse === 'ride',
    tight = !!(spec.horse || spec.baby),
    opt = typeof spec.hare === 'object' ? spec.hare : {};
  const coatCol = opt.color ?? (seed % 2 === 0 ? 0x1d1d22 : 0x1d2b44);
  const innerCol = 0x303038;
  const cordCol = seed % 2 === 0 ? 0xede6d4 : 0xcfb274;
  // 縞の袴（仙台平風の茶鼠・藍鼠・焦げ茶縞）
  const hakamaCols = [0x6a6052, 0x525d6d, 0x5b4e40];
  const hakamaCol = hakamaCols[((seed | 0) % hakamaCols.length + hakamaCols.length) % hakamaCols.length];
  const hakamaBand = seed % 3 === 2 ? 5 : 1; // 縞・棒縞

  // 1) 縞の袴（羽織の下になる背の腰板は省き、羽織の背からの突き抜けを防ぐ）
  buildHakama(m, spec, hakamaCol, hakamaBand, false, tight, false);

  // 2) 前開きの羽織本体（上半分は body、膝丈の裾は hem に入れて歩行・お辞儀に追従）
  const cols = d ? (tight ? 8 : 12) : 6;
  const edgePt = (row, side) => {
    const [y, rx, rz, gap] = row;
    return [side * Math.sin(gap) * rx, y, Math.cos(gap) * rz];
  };
  // 角度 θ は +z（前中央）の開き（gapRad）を除いて一周する: θ ∈ [gapRad, TAU - gapRad]
  const emitHaoriStrip = (rows) => {
    const pt = (row, i) => {
      const [y, rx, rz, gap] = row;
      const a = gap + ((TAU - 2 * gap) * i) / cols;
      return [Math.sin(a) * rx, y, Math.cos(a) * rz];
    };
    for (let j = 0; j < rows.length - 1; j++) {
      const r0 = rows[j],
        r1 = rows[j + 1];
      for (let i = 0; i < cols; i++) {
        quadDouble(m, coatCol, innerCol, pt(r0, i), pt(r0, i + 1), pt(r1, i + 1), pt(r1, i), 0.92, 1.0);
      }
    }
  };

  const startBody = m.positions.length;
  m.part('body');
  const bodyRows = [
    [0.77, 0.214, 0.172, 0.36],
    [0.95, 0.212, 0.168, 0.34],
    [1.12, 0.218, 0.16, 0.32],
    [1.24, 0.205, 0.132, 0.34],
    [1.308, 0.105, 0.102, 0.56],
  ];
  emitHaoriStrip(bodyRows);
  // 羽織の折り返し襟（emitHaoriStrip の前開き縁にぴったり沿わせる）
  for (const s of sides) {
    m.line(
      coatCol,
      bodyRows.slice().reverse().map((r) => edgePt(r, s)),
      0.011,
      d ? 5 : 4,
    );
    if (d && !tight) whiteCircle(m, s * 0.125, 1.155, 0.156, 0.015, 1, 8);
  }
  if (d && !tight) whiteCircle(m, 0, 1.175, -0.156, 0.018, -1, 8);

  // 前の羽織紐（太めの白／金茶の組紐＋中央の結び玉＋短い垂れ房 2 本）
  const ny = 1.075,
    nz = 0.166;
  m.line(
    cordCol,
    [
      [-0.072, ny + 0.008, nz - 0.008],
      [-0.032, ny, nz + 0.004],
      [0.032, ny, nz + 0.004],
      [0.072, ny + 0.008, nz - 0.008],
    ],
    0.009,
    d ? 5 : 4,
  );
  m.oval(cordCol, 0, ny, nz + 0.008, 0.02, 0.015, 0.014, d ? 6 : 4);
  if (d) {
    for (const s of sides) m.rod(cordCol, [s * 0.01, ny - 0.008, nz + 0.008], [s * 0.026, ny - 0.056, nz + 0.01], 0.007, 0.009, 4);
  }
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  // 羽織の裾（膝丈 y = 0.44 まで真っ直ぐ垂れる。縁の線も正確に前開きに合わせる）
  if (!ride) {
    const startHem = m.positions.length;
    m.part('hem');
    const hemRows = [
      [0.44, 0.254, 0.196, 0.42],
      [0.61, 0.233, 0.185, 0.39],
      [0.78, 0.214, 0.172, 0.36],
    ];
    emitHaoriStrip(hemRows);
    for (const s of sides) {
      m.line(
        coatCol,
        hemRows.slice().reverse().map((r) => edgePt(r, s)),
        0.01,
        4,
      );
    }
    if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  }

  // 3) 羽織の両袖（腕の part に完全追従）
  addOverlaySleeves(m, spec, seed, hands, { color: coatCol, cuffCol: null, fabric: 0, longDrop: 0 });
}

// ---- 3. 女と子どもの晴れ着（'haregi': 娘と子どもは、長い袖・江戸染めの華色と大きめの柄・大きな結び帯。女房と老女は、地味な地色の裾模様。子どもは肩揚げ）----
// 江戸の染めの少し沈んだ 6 色（紅花の紅・紅梅・浅葱・萌黄・黄蘗・紫）。gain はすべて 1.0 にして発光を抑える。
const HAREGI_PALETTES = [
  // 0: 紅花の紅 (#9e3c39) + 飛鶴 + 金茶の帯
  { motif: 'tsuru', cloth: 0x9e3c39, lining: 0x842a27, band: 0, gain: 1.0, obi: 0xb08b3e, obijime: 0x9c3630, obiage: 0xe8dfd0 },
  // 1: 紅梅 (#c07a80) + 紅白梅 + 渋紫の帯
  { motif: 'ume', cloth: 0xc07a80, lining: 0xa43432, band: 9, gain: 1.0, obi: 0x52365c, obijime: 0xc29e4a, obiage: 0xb84846 },
  // 2: 浅葱 (#5f97a3) + 松竹梅 + 紅花赤の帯
  { motif: 'shochikubai', cloth: 0x5f97a3, lining: 0x9c302c, band: 3, gain: 1.0, obi: 0x9c3834, obijime: 0xc29e4a, obiage: 0xe8dfd0 },
  // 3: 萌黄 (#7f9a52) + 亀甲 + 濃藍の帯
  { motif: 'kikko', cloth: 0x7f9a52, lining: 0x9c302c, band: 8, gain: 1.0, obi: 0x2a3b58, obijime: 0xa63c34, obiage: 0xc29e4a },
  // 4: 黄蘗 (#bd9a50) + 紅白梅 + 紅花赤の帯
  { motif: 'ume', cloth: 0xbd9a50, lining: 0x9c302c, band: 9, gain: 1.0, obi: 0x9c3834, obijime: 0x344a62, obiage: 0xe8dfd0 },
  // 5: 紫 (#6b4a78) + 飛鶴 + 黄蘗の帯
  { motif: 'tsuru', cloth: 0x6b4a78, lining: 0x9c302c, band: 0, gain: 1.0, obi: 0xc29e4a, obijime: 0xa63c34, obiage: 0xe8dfd0 },
];

// 女房と老女の晴れ着。江戸の終わりの町人の女房の礼装は、黒・鼠・茶・藍の地に、柄は裾だけ・袖は短い（裾模様）。明るい地色と長い袖は、娘と子ども。
const NYOBO_PALETTES = [
  // 0: 黒 + 飛鶴 + 金茶の帯
  { motif: 'tsuru', cloth: 0x2d2b31, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x7a6237, obijime: 0x8f8a7c, obiage: 0xcfc6b2 },
  // 1: 藍鼠 + 松竹梅 + 黒繻子の帯
  { motif: 'shochikubai', cloth: 0x5a656e, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x2b2930, obijime: 0x9c8751, obiage: 0xcfc6b2 },
  // 2: 焦茶 + 紅白梅 + 納戸の帯
  { motif: 'ume', cloth: 0x5e463a, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x34454f, obijime: 0x9c8751, obiage: 0xcfc6b2 },
  // 3: 濃藍 + 飛鶴 + 葡萄茶の帯
  { motif: 'tsuru', cloth: 0x2f3d55, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x5b3236, obijime: 0x8f8a7c, obiage: 0xcfc6b2 },
  // 4: 利休鼠 + 松竹梅 + 黒繻子の帯
  { motif: 'shochikubai', cloth: 0x6c6e5f, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x2b2930, obijime: 0x7d3a34, obiage: 0xcfc6b2 },
  // 5: 滅紫 + 紅白梅 + 金茶の帯
  { motif: 'ume', cloth: 0x53465b, lining: 0x7d3029, band: 0, gain: 1.0, obi: 0x7a6237, obijime: 0x8f8a7c, obiage: 0xcfc6b2 },
];

// 裾の楕円筒の曲面（ひだを含む）に沿わせて吉祥文様（鶴・梅・松竹梅・亀甲）を貼る補助。
// 平らな接平面ではなく弧長で円筒曲面に投影するため、12〜16 cm の鶴の翼でも布から浮き上がらない。
function stampMotifOnHem(m, kind, { hemY, w, dep, pleats, cnt, ang0, cy, rot = 0, scale = 1 }) {
  const cRot = Math.cos(rot),
    sRot = Math.sin(rot);
  const p = (u, v, out = 0.004) => {
    const du = (u * cRot - v * sRot) * scale;
    const dv = (u * sRot + v * cRot) * scale;
    const y = cy + dv;
    const t = clamp((y - hemY) / (0.5 - hemY));
    const rx = w * (1 - 0.08 * t);
    const rz = dep * (1 - 0.1 * t);
    const zOff = 0.012 + 0.003 * t;
    const rArc = Math.hypot(rx * Math.cos(ang0), rz * Math.sin(ang0)) || rx;
    const ang = ang0 + du / rArc;
    const fold = pleats * Math.cos(ang * (cnt / 2));
    const ex = Math.sin(ang) * rx * (1 + fold);
    const ez = Math.cos(ang) * rz * (1 + fold);
    const nx = Math.sin(ang) / rx,
      nz = Math.cos(ang) / rz;
    const nl = Math.hypot(nx, nz) || 1;
    return [ex + (nx / nl) * out, y, zOff + ez + (nz / nl) * out];
  };
  const tri = (col, a, b, c) => {
    const k = m.vertex(a, col, 1.0);
    m.vertex(b, col, 1.0);
    m.vertex(c, col, 1.0);
    m.indices.push(k, k + 1, k + 2);
  };
  const qd = (col, a, b, c, d) => {
    const k = m.vertex(a, col, 1.0);
    m.vertex(b, col, 1.0);
    m.vertex(c, col, 1.0);
    m.vertex(d, col, 1.0);
    m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };

  if (kind === 'tsuru') {
    // 翼を広げた飛鶴（等倍で翼幅 15 cm × 縦 10.6 cm。子どもは scale=0.86 で約 13 cm）。
    // 各翼を付け根→中翼→翼端の 2 段に分けて円筒曲面へぴったり沿わせる。
    const white = 0xf0eadb,
      ink = 0x262423,
      red = 0xa82e28;
    // 胴（ふっくらした白い体）
    qd(white, p(-0.012, -0.016), p(0.012, -0.016), p(0.014, 0.018), p(-0.014, 0.018));
    // 左右の優雅に広がった双翼（2 段分割＋先端の黒い風切羽）
    for (const s of sides) {
      const a0 = p(s * 0.01, -0.008),
        a1 = p(s * 0.01, 0.016);
      const b0 = p(s * 0.044, 0.006),
        b1 = p(s * 0.04, 0.036);
      const tip = p(s * 0.075, 0.022),
        tipLow = p(s * 0.06, 0.004);
      if (s > 0) {
        qd(white, a0, b0, b1, a1);
        tri(white, b0, tip, b1);
        tri(white, b0, tipLow, tip);
        // 翼後縁・先端の黒い風切羽
        tri(ink, p(s * 0.046, 0.006, 0.0052), p(s * 0.062, 0.005, 0.0052), p(s * 0.074, 0.02, 0.0052));
      } else {
        qd(white, b0, a0, a1, b1);
        tri(white, tip, b0, b1);
        tri(white, tipLow, b0, tip);
        tri(ink, p(s * 0.062, 0.005, 0.0052), p(s * 0.046, 0.006, 0.0052), p(s * 0.074, 0.02, 0.0052));
      }
    }
    // 細く伸びた首・頭・くちばし・紅い丹頂
    qd(white, p(-0.006, 0.016), p(0.006, 0.016), p(0.011, 0.054), p(0.001, 0.054));
    qd(white, p(0.0, 0.052), p(0.014, 0.052), p(0.013, 0.063), p(0.001, 0.063));
    tri(0x9a7a3a, p(0.013, 0.055, 0.0052), p(0.026, 0.057, 0.0052), p(0.013, 0.061, 0.0052));
    tri(red, p(0.002, 0.059, 0.0055), p(0.011, 0.059, 0.0055), p(0.006, 0.066, 0.0055));
    // 後ろへ広がる黒い尾羽と細い脚
    tri(ink, p(-0.014, -0.014, 0.0052), p(0.014, -0.014, 0.0052), p(-0.004, -0.044, 0.0052));
    tri(ink, p(-0.01, -0.014, 0.0052), p(0.016, -0.014, 0.0052), p(0.012, -0.038, 0.0052));
  } else if (kind === 'ume') {
    // 5 枚花弁の梅花（白梅と紅梅）＋金茶の花芯
    const petalCol = Math.round(cy * 20) & 1 ? 0xefe8d8 : 0xb23a3a;
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5,
        a1 = a + 0.56,
        a2 = a - 0.56;
      const r1 = 0.012,
        r2 = 0.036;
      qd(
        petalCol,
        p(Math.cos(a) * r1, Math.sin(a) * r1),
        p(Math.cos(a1) * r2 * 0.85, Math.sin(a1) * r2 * 0.85),
        p(Math.cos(a) * r2, Math.sin(a) * r2),
        p(Math.cos(a2) * r2 * 0.85, Math.sin(a2) * r2 * 0.85),
      );
    }
    qd(0xc49c42, p(-0.01, -0.01, 0.0055), p(0.01, -0.01, 0.0055), p(0.01, 0.01, 0.0055), p(-0.01, 0.01, 0.0055));
  } else if (kind === 'shochikubai') {
    // 松竹梅: 落ち着いた緑の三段扇松 + 笹葉 + 紅白梅花
    const pine = 0x2f5a34,
      bambooLeaf = 0x527a44;
    tri(pine, p(-0.044, -0.02), p(0.044, -0.02), p(0, 0.03));
    tri(pine, p(-0.032, 0.01), p(0.032, 0.01), p(0, 0.05));
    tri(bambooLeaf, p(0.02, -0.008), p(0.06, 0.018), p(0.042, 0.032));
    tri(bambooLeaf, p(-0.02, -0.008), p(-0.042, 0.032), p(-0.06, 0.018));
    for (const [ox, oy, c] of [
      [-0.026, 0.028, 0xefe8d8],
      [0.028, -0.015, 0xb23a3a],
    ]) {
      qd(c, p(ox - 0.015, oy - 0.015, 0.0055), p(ox + 0.015, oy - 0.015, 0.0055), p(ox + 0.015, oy + 0.015, 0.0055), p(ox - 0.015, oy + 0.015, 0.0055));
      qd(0xc49c42, p(ox - 0.005, oy - 0.005, 0.0068), p(ox + 0.005, oy - 0.005, 0.0068), p(ox + 0.005, oy + 0.005, 0.0068), p(ox - 0.005, oy + 0.005, 0.0068));
    }
  } else {
    // 亀甲（金茶の六角枠＋中の紅・白の吉祥花菱）
    const rO = 0.044,
      rI = 0.029;
    for (let i = 0; i < 6; i++) {
      const a0 = (TAU * i) / 6 + Math.PI / 6,
        a1 = (TAU * (i + 1)) / 6 + Math.PI / 6;
      qd(
        0xc29a42,
        p(Math.cos(a0) * rI, Math.sin(a0) * rI),
        p(Math.cos(a0) * rO, Math.sin(a0) * rO),
        p(Math.cos(a1) * rO, Math.sin(a1) * rO),
        p(Math.cos(a1) * rI, Math.sin(a1) * rI),
      );
    }
    const core = Math.round(cy * 10) & 1 ? 0xb23a3a : 0xefe8d8;
    qd(core, p(0, -0.02, 0.0055), p(0.02, 0, 0.0055), p(0, 0.02, 0.0055), p(-0.02, 0, 0.0055));
  }
}

function buildHaregi(m, spec, seed, hands) {
  const d = m.detail,
    ride = spec.horse === 'ride',
    young = !!(spec.young ?? spec.hair === 'short'),
    female = !!spec.wideObi,
    tight = !!(spec.horse || spec.baby),
    opt = typeof spec.hare === 'object' ? spec.hare : {};
  const wife = spec.hair === 'marumage' || !!spec.elderly, colors = wife ? NYOBO_PALETTES : HAREGI_PALETTES;
  const pal = colors[((seed | 0) % colors.length + colors.length) % colors.length];
  const clothCol = opt.color ?? pal.cloth;
  const motifKind = opt.pattern ?? pal.motif;
  const weave = { fabric: pal.band, tint: null, gain: pal.gain };

  // 1) 晴れ着の裾（hem 部位: 江戸染めの地色＋布柄＋紅絹の裾裏縁＋曲面沿いの吉祥裾模様）
  if (!ride) {
    const startHem = m.positions.length;
    m.part('hem');
    const hemY = female ? 0.068 : 0.095;
    const w = 0.202,
      dep = 0.148,
      pleats = 0.026,
      cnt = d ? (tight ? 12 : 20) : 8;
    m.loft(
      clothCol,
      [
        [hemY, w, dep, 0, 0.012, 0.84],
        [hemY + 0.04, w, dep, 0, 0.012, 0.96],
        [0.5, w * 0.92, dep * 0.9, 0, 0.015, 1.0],
        [0.74, 0.19, 0.146, 0, 0.004, 1.0],
        [0.855, 0.174, 0.132, 0, 0, 0.9],
      ],
      { count: cnt, pleats, ...weave },
    );
    // 裾のふき（赤い八掛・紅絹裏地を 1.8 cm 覗かせる）
    if (d) {
      m.loft(
        pal.lining,
        [
          [hemY - 0.005, w * 1.015, dep * 1.015, 0, 0.012, 0.96],
          [hemY + 0.016, w * 1.015, dep * 1.015, 0, 0.012, 1.0],
        ],
        { count: tight ? 10 : 18 },
      );
    }
    // 裾まわりの吉祥文様（曲面投影）。鶴は翼を広げた 12〜16 cm を 3 羽だけ、他の柄も 5 個に絞って品よく配置。
    if (d && !tight) {
      const spots =
        motifKind === 'tsuru'
          ? [
              [0.24, -0.22, 0.22],
              [0.4, 0.85, -0.18],
              [0.29, Math.PI - 0.35, 0.18],
            ]
          : [
              [0.24, 0.06, 0],
              [0.41, -0.48, 0],
              [0.27, 0.72, 0],
              [0.39, 1.48, 0],
              [0.28, Math.PI - 0.32, 0],
            ];
      const sc = motifKind === 'tsuru' ? (young ? 0.86 : 1.0) : young ? 1.0 : 1.15;
      for (const [sy, ang, rot] of spots) {
        stampMotifOnHem(m, motifKind, { hemY, w, dep, pleats, cnt, ang0: ang, cy: sy, rot, scale: sc });
      }
    }
    if (spec.tilt) m.transform(startHem, (x, y, z) => incline(spec, x, y, z));
  }

  // 2) 晴れ着の上半身（body 部位）: 明るい身頃＋重ね衿＋大きな結び帯＋子どもの肩揚げ
  const startBody = m.positions.length;
  m.part('body');
  const chest = [
    [0.78, 0.18, 0.132],
    [0.94, 0.176, 0.128],
    [1.1, 0.198, 0.144],
    [1.21, 0.218, 0.13],
    [1.265, 0.186, 0.102],
    [1.304, 0.088, 0.088],
  ];
  const sChest = m.positions.length;
  m.loft(clothCol, chest, { ...weave, count: d ? (tight ? 12 : 18) : 8 });
  m.transform(sChest, (x, y, z) => {
    const v = Math.max(0, 1 - Math.abs(x) / 0.095);
    if (z > 0 && y >= 1.21) z -= 0.062 * v;
    return [x, y, z];
  });

  // 華やかな重ね衿（白半襟＋金／紅の伊達衿＋本襟）
  for (const s of sides) {
    m.line(
      0xf6f1e4,
      [
        [s * 0.064, 1.286, 0.088],
        [s * 0.042, 1.215, 0.136],
        [0, 1.15, 0.149],
      ],
      0.015,
      4,
    );
    m.line(
      pal.obijime,
      [
        [s * 0.072, 1.284, 0.086],
        [s * 0.048, 1.212, 0.142],
        [0, 1.135, 0.154],
      ],
      0.012,
      4,
    );
  }

  // 大きな結び帯（前幅広の金襴帯・帯揚げ・帯締め・背中に大きく華やかな蝶／立て矢結びと 2 本の垂れ）
  const obiLow = female ? 0.8 : 0.78,
    obiHigh = female ? 1.03 : 0.94;
  m.loft(
    pal.obi,
    [
      [obiLow, 0.204, 0.16, 0, 0.004, 0.94],
      [obiHigh, 0.198, 0.156, 0, 0.004, 1.02],
    ],
    { count: d ? (tight ? 12 : 16) : 8, fabric: 6 },
  );
  // 帯揚げ（上端のふっくらした絞り布）と帯締め・金色の帯留め
  m.loft(
    pal.obiage,
    [
      [obiHigh - 0.004, 0.202, 0.159, 0, 0.005, 0.98],
      [obiHigh + 0.022, 0.197, 0.155, 0, 0.005, 1.03],
    ],
    { count: d ? 12 : 6 },
  );
  const midObi = (obiLow + obiHigh) * 0.5;
  m.loft(
    pal.obijime,
    [
      [midObi - 0.009, 0.209, 0.164, 0, 0.006, 1.0],
      [midObi + 0.009, 0.209, 0.164, 0, 0.006, 1.04],
    ],
    { count: d ? 12 : 6 },
  );
  m.oval(0xc49c42, 0, midObi, 0.172, 0.024, 0.016, 0.014, d ? 6 : 4);

  // 背中の大きく結んだ帯（立て矢／華やかな蝶結び: 中央結び玉＋左右へ大きく開く羽根 2 枚＋斜め下に垂れる 2 本の垂れ）
  const bz = -0.185,
    by = (obiLow + obiHigh) * 0.52;
  const bow = wife ? 0.66 : 1; // 女房の帯の結びは、小さく
  m.oval(pal.obi, 0, by, bz - 0.018, 0.068, 0.064, 0.055, d ? 8 : 5);
  for (const s of sides) {
    // 大きく開いた帯の羽根（左はやや上・右はやや下にして江戸の立て矢・蝶結びらしく）
    const tilt = s > 0 ? 0.048 : -0.018;
    const wStart = m.positions.length;
    m.oval(pal.obi, 0, 0, 0, 0.135 * bow, 0.072 * bow, 0.042, d ? 8 : 5);
    const ang = s * (0.28 + (s > 0 ? 0.14 : -0.04));
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    m.transform(wStart, (x, y, z) => [s * 0.115 * bow + x * ca - y * sa, by + 0.025 + tilt + x * sa + y * ca, bz - 0.032 + z - Math.abs(x) * 0.15]);
    // 腰の下へ華やかに垂れる帯の端 2 本
    const p0 = [s * 0.02, by - 0.02, bz - 0.035],
      p1 = [s * 0.088, by - 0.035, bz - 0.032],
      p2 = [s * 0.118, by - 0.24 * bow, bz - 0.042],
      p3 = [s * 0.036, by - 0.26 * bow, bz - 0.046];
    if (s > 0) quadDouble(m, pal.obi, pal.lining, p0, p1, p2, p3, 0.94, 1.02);
    else quadDouble(m, pal.obi, pal.lining, p1, p0, p3, p2, 0.94, 1.02);
  }

  // 子どもは、肩揚げ（両肩の上をつまんで縫い上げた立ちひだ＋飾り糸）
  if (young) {
    for (const s of sides) {
      const kx = s * 0.156;
      // つまんで縫い上げた肩揚げの立ちひだ（前肩〜肩頂〜後肩にかけてふっくら立つ段差）
      m.line(
        clothCol,
        [
          [kx, 1.245, 0.082],
          [kx + s * 0.014, 1.295, 0.035],
          [kx + s * 0.016, 1.302, -0.018],
          [kx, 1.255, -0.078],
        ],
        0.024,
        d ? 6 : 4,
      );
      if (d) {
        // 肩揚げの縫い目・紅白の飾り糸
        m.line(
          pal.obiage,
          [
            [kx - s * 0.01, 1.252, 0.086],
            [kx + s * 0.004, 1.304, 0.035],
            [kx + s * 0.006, 1.31, -0.018],
            [kx - s * 0.01, 1.26, -0.08],
          ],
          0.006,
          4,
        );
      }
    }
  }
  if (spec.tilt) m.transform(startBody, (x, y, z) => incline(spec, x, y, z));

  // 3) 少し長い袖（振袖／中振袖風の正月袖＋紅絹の裏地。柄は裾模様に絞って袖からの浮き出しを防ぐ）
  addOverlaySleeves(m, spec, seed, hands, {
    color: clothCol,
    cuffCol: pal.lining,
    fabric: pal.band,
    gain: pal.gain,
    longDrop: young ? 0.2 : wife ? 0.03 : 0.17,
  });
}

/** 公開フック（figure.js の figureGeometry から spec.hare があるときだけ呼ぶ） */
export function hareWear(m, spec, seed, cloth, skin, ride, hands, dress) {
  const kind = hareKind(spec);
  if (!kind) return;
  if (kind === 'kamishimo') buildKamishimo(m, spec, seed);
  else if (kind === 'haori') buildHaori(m, spec, seed, hands);
  else if (kind === 'haregi') buildHaregi(m, spec, seed, hands);
}

// ---- 年始の装いの役柄別配分表（HAREWEAR）と決定論選択関数 hareOf ----
export const HAREWEAR = {
  bushi: [{ w: 8, hare: 'kamishimo' }, { w: 2, hare: 'haori' }],
  kiba: [{ w: 7, hare: 'kamishimo' }, { w: 3, hare: 'haori' }],
  hayauma: [{ w: 1, hare: null }],
  shonin: [{ w: 6, hare: 'haori' }, { w: 2, hare: 'kamishimo' }, { w: 2, hare: null }],
  chonin: [{ w: 5, hare: 'haori' }, { w: 2, hare: 'kamishimo' }, { w: 3, hare: null }],
  inkyo: [{ w: 7, hare: 'haori' }, { w: 3, hare: null }],
  onna: [{ w: 8, hare: 'haregi' }, { w: 2, hare: null }],
  musume: [{ w: 9, hare: 'haregi' }, { w: 1, hare: null }],
  kodomo: [{ w: 9, hare: 'haregi' }, { w: 1, hare: null }],
  komori: [{ w: 6, hare: 'haregi' }, { w: 4, hare: null }],
  tedai: [{ w: 4, hare: 'haori' }, { w: 6, hare: null }],
};

const HAREWEAR_BODY = {
  'shonin/onna': [{ w: 8, hare: 'haregi' }, { w: 2, hare: null }],
  'tedai/onna': [{ w: 6, hare: 'haregi' }, { w: 4, hare: null }],
  'inkyo/roba': [{ w: 7, hare: 'haregi' }, { w: 3, hare: null }],
  'onna/roba': [{ w: 7, hare: 'haregi' }, { w: 3, hare: null }],
};

function mixInt(n) {
  let x = Math.imul((n | 0) + 1, 2654435761);
  x = Math.imul(x ^ (x >>> 15), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return (x ^ (x >>> 16)) >>> 0;
}

/** 役柄・体・人の番号から決定論的に年始の装い { hare: 'kamishimo'|'haori'|'haregi'|null } を返す。 */
export function hareOf(role, body = '', i = 0) {
  const table = (body && HAREWEAR_BODY[`${role}/${body}`]) || HAREWEAR[role] || [{ w: 1, hare: null }];
  let total = 0;
  for (const r of table) total += r.w;
  let pick = mixInt(i) % total;
  for (const r of table) {
    if (pick < r.w) return { hare: r.hare };
    pick -= r.w;
  }
  return { hare: null };
}
