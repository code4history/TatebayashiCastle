import { townHead, townGear, workArm, tamoto, furisode, incline } from './figure_town.js';
import { rainHead, rainFoot, rainHem, rainWear, rainGear, rainLift, rainSnow } from './figure_rain.js';
import { hareWear } from './figure_hare.js';
import { bukeWear } from './figure_buke.js';
// 町の人の基準姿勢。特定の実在人物や所蔵品を写したものではない。
import { FigureMesh } from './figure_mesh.js';
import { HAIR, STRAW, WOOD } from './people_roles.js';
import { horse } from './horse.js';
import { saddleUp } from './people_uma.js';

const ivory = 0xeee3ca,
  ink = 0x251d1e,
  gold = 0xc49850;
const sides = [-1, 1];

const headAngles = [-0.24, 0.13, -0.06, 0.32, -0.16, 0.05];

/**
 * 粗い形（離れて見る人）の顔。眉・目・鼻・口を、頭の面のすぐ前に、平らな面で置く（39 面）。
 * 線は、細かい形より太くする（離れると、細い線は消えて、のっぺらぼうに見える）。on(x, y) は、頭の面の前後の位置。
 */
function farFace(m, on, skin, spec) {
  // 横に渡る帯。pts は [横, 高さ, 太さの割合] を、横の小さい順に
  const band = (color, r, out, pts) => m.strip(color, pts.map(([x, y, t = 1]) => [y + r * t, y - r * t].map((q) => [x, q, on(x, q) + out])));
  for (const s of sides) {
    const put = (color, r, out, pts) => band(color, r, out, s > 0 ? pts : pts.map(([x, ...q]) => [-x, ...q]).reverse());
    // 外の端は、頭の面の折れ目（横 5.3 cm）まで。越えると、まん中が面に埋まる
    put(spec.elderly ? 0x6f6a62 : ink, 0.0037, 0.003, [[0.011, 1.4915, 0.8], [0.033, 1.4985], [0.0525, 1.4945, 0.6]]);
    put(0xf3dfc8, 0.006, 0.0022, [[0.015, 1.4705, 0.15], [0.033, 1.4705], [0.0525, 1.4715, 0.15]]);
    put(ink, 0.0068, 0.003, [[0.0262, 1.471, 0.5], [0.0335, 1.4712], [0.0408, 1.4714, 0.5]]);
    put(ink, 0.0023, 0.0036, [[0.014, 1.4725, 0.7], [0.033, 1.4775], [0.0525, 1.4753, 0.8]]);
  }
  // 鼻: 眉間から、とがった先へ。下の面は陰になる
  const [top, tip, ...wings] = [[0, 1.488, 0.002], [0, 1.434, 0.017], [-0.013, 1.4275, 0.002], [0.013, 1.4275, 0.002]].map(([x, y, out]) => [x, y, on(x, y) + out]);
  for (const [a, b, c, light] of [[top, wings[0], tip, 0.97], [top, tip, wings[1], 0.97], [wings[0], wings[1], tip, 0.7]]) {
    const k = m.vertex(a, skin, light);
    m.vertex(b, skin, light);
    m.vertex(c, skin, light);
    m.indices.push(k, k + 1, k + 2);
  }
  band(spec.wideObi ? 0x963e36 : 0x83483b, 0.0036, 0.0025, [[-0.0205, 1.4065, 0.5], [0, 1.4035], [0.0205, 1.4065, 0.5]]);
}

function head(m, spec, seed, skin, young) {
  const start = m.positions.length,
    female = spec.wideObi;
  const hair = spec.hair,
    cheek = spec.elderly ? 0.073 : female || young ? 0.085 : 0.08;
  // 顎・口もと・頬骨・額・頭頂。正面にわずかに顎を出す。
  const skull = [
    [1.367, 0.029, 0.041, 0, 0.051, 0.72],
    [1.39, 0.057, 0.075, 0, 0.024, 0.88],
    [1.437, cheek, 0.093, 0, 0.011],
    [1.47, 0.083, 0.099, 0, 0.003],
    [1.51, 0.084, 0.101],
    [1.558, 0.074, 0.09],
    [1.59, 0.043, 0.056],
    [1.599, 0.015, 0.02],
  ];
  m.loft(skin, skull, { count: 18 });
  for (const s of sides) {
    m.oval(skin, s * 0.081, 1.446, -0.002, 0.014, 0.024, 0.015);
    if (m.detail) {
      // 眉、目尻、虹彩。上瞼と眉は顔の丸みに沿わせる。
      m.line(
        ink,
        [
          [0.012 * s, 1.491, 0.102],
          [0.035 * s, 1.498, 0.097],
          [0.059 * s, 1.493, 0.077],
        ],
        0.0034,
      );
      m.oval(0xf3dfc8, 0.033 * s, 1.471, 0.094, 0.015, 0.005, 0.004);
      m.oval(ink, 0.033 * s, 1.472, 0.098, 0.006, 0.006, 0.003);
      m.line(
        ink,
        [
          [0.016 * s, 1.471, 0.103],
          [0.033 * s, 1.476, 0.1],
          [0.054 * s, 1.474, 0.084],
        ],
        0.0029,
      );
    }
  }
  if (m.detail) {
    m.loft(
      skin,
      [
        [1.425, 0.011, 0.008, 0, 0.104, 0.72],
        [1.434, 0.012, 0.013, 0, 0.107, 1.05],
        [1.485, 0.005, 0.006, 0, 0.098],
      ],
      { count: 6 },
    );
    m.line(
      female ? 0x963e36 : 0x83483b,
      [
        [-0.019, 1.406, 0.098],
        [0, 1.403, 0.103],
        [0.019, 1.406, 0.098],
      ],
      0.0028,
    );
  } else farFace(m, (x, y) => m.front(skull, 18, x, y), skin, spec);
  // 男の子の 3 人に 1 人は、頭を剃って、てっぺんと耳の上に毛を残す（芥子坊主。豊雅『風流十二月 四月』の子の頭）。
  const keshi = young && !female && hair === 'short' && seed % 3 === 2;
  if (keshi) {
    m.oval(HAIR, 0, 1.598, -0.012, 0.03, 0.024, 0.034);
    for (const s of sides) m.oval(HAIR, 0.08 * s, 1.5, -0.02, 0.014, 0.03, 0.034);
  } else if (hair !== 'bald') {
    // 鬢と後ろ髪。月代のある人は額から頭頂までを空ける。
    m.oval(HAIR, 0, 1.49, -0.05, 0.092, 0.108, 0.077, 12);
    for (const s of sides) {
      m.oval(HAIR, 0.073 * s, 1.506, -0.008, female ? 0.04 : 0.019, 0.062, 0.082);
      if (hair === 'mage') m.oval(HAIR, 0.055 * s, 1.527, -0.055, 0.036, 0.066, 0.063);
    }
    if (hair === 'mage') {
      m.rod(HAIR, [0, 1.524, -0.108], [0, 1.612, -0.065], 0.035, 0.019);
      m.rod(0x625343, [0, 1.597, -0.074], [0, 1.61, -0.067], 0.022);
      m.rod(HAIR, [0, 1.612, -0.066], [0, 1.615, 0.052], 0.019, 0.031, 8);
    } else {
      m.oval(HAIR, 0, 1.557, -0.002, 0.097, 0.067, 0.119, 12);
      if (hair === 'chigo') {
        // 女の子。前髪を下ろし、てっぺんに小さな髷を結って、赤い布で留める（広重『風流おさなあそび』の女の子の頭）。
        m.oval(HAIR, 0, 1.532, 0.079, 0.08, 0.038, 0.038);
        m.oval(HAIR, 0, 1.612, -0.03, 0.04, 0.034, 0.046);
        m.oval(0xc23a2f, 0, 1.592, -0.03, 0.05, 0.012, 0.054);
      } else if (female) {
        m.oval(HAIR, 0, 1.579, 0.06, 0.076, 0.054, 0.064);
        m.oval(HAIR, 0, 1.54, -0.112, 0.092, 0.081, 0.06);
        const ribbon = hair === 'shimada' ? 0xb1372d : 0x925337;
        // 笠・莚・雨手拭いをかぶる人は、髷を低くまとめる（上に出ない）。
        if (!spec.kasa && !spec.rain?.hat && spec.rain?.wear !== 'mushiro' && spec.rain?.head !== 'tenugui') {
          m.oval(ribbon, 0, 1.613, -0.066, 0.08, 0.025, 0.066);
          for (const s of sides) m.oval(HAIR, s * 0.035, 1.639, -0.06, 0.049, 0.043, 0.055);
          m.rod(gold, [-0.122, 1.592, -0.052], [0.118, 1.634, -0.055], 0.004);
          m.oval(ribbon, 0.118, 1.634, -0.055, 0.013, 0.013, 0.013);
        }
      } else if (hair === 'long') {
        m.oval(HAIR, 0, 1.397, -0.091, 0.089, 0.116, 0.053);
      } else if (young) {
        m.oval(HAIR, 0, 1.532, 0.079, 0.08, 0.038, 0.038);
        if (hair === 'wakashu') {
          // 武家の少年。前髪を残し、後ろの髪を束ねて、小さな髷を前へ折る（剃った頭の子にはしない）
          m.rod(HAIR, [0, 1.558, -0.112], [0, 1.624, -0.066], 0.027, 0.016);
          m.rod(ivory, [0, 1.609, -0.077], [0, 1.622, -0.067], 0.019);
          m.rod(HAIR, [0, 1.624, -0.068], [0, 1.627, 0.018], 0.016, 0.024, 8);
        }
      }
    }
  }
  townHead(m, spec, seed);
  if (spec.hachimaki) {
    const playBand = young && spec.grips;
    // ねじり鉢巻。額に巻き、後ろで結ぶ。
    m.loft(
      ivory,
      [
        playBand ? [1.523, 0.119, 0.132] : [1.521, 0.089, 0.106, 0, -0.002],
        playBand ? [1.555, 0.116, 0.134] : [1.549, 0.084, 0.1, 0, -0.002],
      ],
      { count: 14 },
    );
    m.oval(ivory, 0.02, 1.535, -0.108, 0.026, 0.018, 0.018);
  }
  if (spec.tokin)
    m.loft(
      ink,
      [
        [1.534, 0.043, 0.037, 0, 0.101],
        [1.605, 0.036, 0.031, 0, 0.093],
      ],
      { count: 8 },
    );
  if (spec.kasa && !spec.rain?.hat && spec.rain?.wear !== 'mushiro' && spec.rain?.head !== 'tenugui') {
    m.loft(
      STRAW,
      [
        [1.526, 0.283, 0.275, 0, 0, 0.63],
        [1.54, 0.279, 0.272],
        [1.65, 0.095, 0.09],
        [1.671, 0.04, 0.04],
      ],
      { count: 24 },
    );
    if (m.detail)
      for (const s of sides)
        m.line(
          0x92754c,
          [
            [s * 0.114, 1.54, 0],
            [s * 0.067, 1.4, 0.034],
            [0, 1.365, 0.062],
          ],
          0.004,
        );
  }
  if (spec.rain) rainHead(m, spec, seed, skin, young);
  if (spec.sky) m.transform(start, (x, y, z) => [x, 1.37 + (y - 1.37) * 0.92 + z * 0.392, z * 0.92 - (y - 1.37) * 0.392]);
  // 首は胴側。顎の内側で重ねて、頭だけを振る。
  const angle = headAngles[seed],
    c = Math.cos(angle),
    s = Math.sin(angle);
  const scale = young ? 1.23 : 1;
  m.transform(start, (x, y, z) => [scale * (x * c + z * s) - (spec.pad ? 0.03 : 0), 1.353 + scale * (y - 1.365), scale * (z * c - x * s)]);
}

function garment(m, spec, seed, cloth, skin, ride, dress) {
  const short = spec.legs != null,
    female = spec.wideObi;
  const pants = spec.hakama?.[seed % spec.hakama.length];
  // 着物の柄。人ごとの着物（dress）があればその柄、無ければ役柄と番号で決める。
  const fabric = dress ? dress.fabric : female ? (seed % 2 ? 3 : 2) : spec.pom || pants || spec.kesa ? 0 : 1 + (seed % 2);
  const weave = dress ? { fabric, tint: dress.tint, gain: dress.gain } : { fabric };
  const obi = dress?.obi ?? spec.obi ?? 0x38302c;
  const tuck = !!spec.rain?.tuck && !ride && !short && !pants;
  const hem = short ? 0.625 : tuck ? (female ? 0.44 : 0.49) : female ? 0.073 : 0.112;
  const stagger = [0.07, -0.052, 0.037, -0.083, 0.017, -0.031][seed],
    wide = ride ? 1 / spec.h : 1; // 背丈の低い乗り手も、馬の胴をまたぐ幅まで脚を開く
  for (const s of sides) {
    const x = s * (ride ? 0.33 * wide : female ? 0.064 : 0.099),
      z = ride ? 0.145 : s * stagger;
    m.part(ride ? 'body' : 'leg', s, z);
    if (ride) {
      m.rod(pants, [s * 0.124, 0.835, 0], [s * 0.334 * wide, 0.57, 0.24], 0.117, 0.104, 10);
      m.rod(pants, [s * 0.334 * wide, 0.59, 0.24], [x, 0.218, z], 0.096, 0.072, 10);
    } else if (short) {
      m.loft(
        spec.legs ?? ivory,
        [
          [0.05, 0.038, 0.048, x, z],
          [0.19, 0.043, 0.051, x, z],
          [0.34, 0.062, 0.069, x, 0.8 * z],
          [0.48, 0.056, 0.064, x, 0.61 * z],
          [0.7, 0.084, 0.09, x * 0.79, 0],
        ],
        { count: 8 },
      );
      if (short && m.detail)
        for (const h of [0.16, 0.31, 0.35])
          m.loft(
            0x766b58,
            [
              [h, h < 0.2 ? 0.05 : 0.069, h < 0.2 ? 0.055 : 0.077, x, z * 0.85],
              [h + 0.014, h < 0.2 ? 0.05 : 0.069, h < 0.2 ? 0.055 : 0.077, x, z * 0.85],
            ],
            { count: 10 },
          );
    }
    if (!ride && !short) {
      if (tuck || spec.rain?.foot === 'hadashi') rainHem(m, spec, seed, skin, x, z, hem, true);
      else m.rod(ivory, [x, 0.04, z], [x, hem + 0.025, z * 0.78], 0.04, 0.038, 8);
    }
    const h = ride ? 0.16 : 0;
    if (spec.rain?.foot) {
      rainFoot(m, spec, seed, skin, x, h, z, short, tuck);
    } else {
      m.oval(0x91714a, x, h + 0.019, z + 0.044, 0.051, 0.019, 0.116, 10);
      m.oval(short ? skin : ivory, x, h + 0.051, z + 0.04, 0.047, 0.032, 0.107, 10);
      if (m.detail) for (const a of sides) m.rod(ink, [x + a * 0.049, h + 0.038, z + 0.01], [x, h + 0.087, z + 0.104], 0.01);
    }
  }
  if (!ride) {
    m.part('hem');
    const w = pants ? 0.246 : short ? 0.215 : 0.185;
    const d = pants ? 0.171 : short ? 0.135 : 0.133;
    const opts = pants ? { count: 24, pleats: 0.073, fabric: 1 } : { count: 24, pleats: 0.029, ...weave };
    m.loft(
      pants || cloth,
      [
        [hem, w, d, 0, 0.012, 0.7],
        [hem + 0.035, w, d, 0, 0.012],
        [0.5 + hem * 0.34, w * 0.9, d * 0.89, 0, 0.015],
        [0.735, 0.177, 0.133],
        [0.857, 0.154, 0.117, 0, 0, 0.7],
      ],
      opts,
    );
    if (m.detail && !pants)
      m.line(
        cloth,
        [
          [0.088, hem, 0.136],
          [0.085, 0.5 + hem * 0.34, 0.122],
          [0.08, 0.78, 0.122],
        ],
        0.005,
      );
    if (tuck) rainHem(m, spec, seed, cloth, skin, hem, female, false);
  }
  m.part('body');
  // 喉から胸元までひと続きの面。襟の前を下げて首との境目に水平な蓋を出さない。
  m.loft(
    skin,
    [
      [1.152, 0.006, 0.009, 0, 0.116],
      [1.21, 0.049, 0.038, 0, 0.089],
      [1.263, 0.072, 0.074, 0, 0.027],
      [1.31, 0.063, 0.068, 0, 0.006, 0.94],
      [1.346, 0.052, 0.057, 0, 0.002, 0.83],
      [1.407, 0.054, 0.063, 0, 0, 0.71],
      [1.431, 0.049, 0.055, 0, 0, 0.71],
    ],
    { count: 16 },
  );
  const chest = [
    [0.77, 0.163, 0.115],
    [0.93, 0.157, 0.11],
    [1.096, 0.185, 0.131],
    [1.209, 0.207, 0.118],
    [1.263, 0.178, 0.09],
    [1.302, 0.079, 0.079],
  ];
  const shoulder = m.positions.length;
  m.loft(cloth, chest, { ...weave, count: 24 });
  m.transform(shoulder, (x, y, z) => {
    const v = Math.max(0, 1 - Math.abs(x) / 0.092);
    if (z > 0 && y >= 1.209) z -= 0.061 * v;
    return [x, y, z];
  });
  // 衿腰はうなじを包み、左右が前に向かって下がる。
  for (const s of sides) {
    m.line(
      cloth,
      [
        [0, 1.314, -0.068],
        [s * 0.063, 1.309, -0.039],
        [s * 0.077, 1.298, 0.027],
        [s * 0.066, 1.286, 0.079],
      ],
      0.019,
      8,
    );
  }
  // 襟の端は胴の楕円断面に沿わせ、半襟を細くのぞかせる。
  const lapel = (side, color, width, depth) => {
    const pairs = [];
    for (const [y, w, d] of chest.slice(side === 1 ? 1 : 2)) {
      if (side === -1 && y < 1.12) {
        // 下前の先は上前にすっかり隠す。
        pairs.push([
          [-0.016, 1.144, 0.131],
          [0.012, 1.144, 0.131],
        ]);
        continue;
      }
      const t = (y - 1.096) / 0.206;
      const center = side * (t * 0.073 - 0.01);
      pairs.push(
        [-1, 1].map((s) => {
          const x = Math.max(-w * 0.98, Math.min(w * 0.98, center + s * width - side * (color === ivory ? 0.01 : 0)));
          return [x, y, Math.max(d * 0.82, d * Math.sqrt(Math.max(0.04, 1 - (x / w) ** 2))) + depth];
        }),
      );
    }
    m.strip(color, pairs);
  };
  for (const s of sides) {
    lapel(s, ivory, 0.022, s === 1 ? 0.014 : 0.008);
    lapel(s, spec.pom ? 0x695039 : cloth, 0.021, s === 1 ? 0.017 : 0.011);
  }
  const low = female ? 0.817 : 0.779,
    high = female ? 1.012 : 0.897;
  m.loft(
    obi,
    [
      [low, 0.183, 0.139],
      [high, 0.177, 0.135],
    ],
    { count: 18 },
  );
  m.loft(
    female ? gold : 0x756656,
    [
      [low + 0.044, 0.184, 0.141],
      [low + 0.055, 0.184, 0.141],
    ],
    { count: 18 },
  );
  if (female) {
    m.loft(
      obi,
      [
        [0.785, 0.111, 0.05, 0, -0.148],
        [0.966, 0.139, 0.073, 0, -0.157],
        [1.01, 0.115, 0.052, 0, -0.151],
      ],
      { count: 10 },
    );
    m.oval(gold, 0, 0.866, 0.14, 0.022, 0.013, 0.013);
  }
  if (spec.apron && !spec.hare) {
    // 前掛けは裾と一緒に動かす（座るときも腿に沿う）。
    m.part('hem');
    if (spec.tasuki) {
      const rows = [
        [0.398, 0.138, 0.156],
        [0.625, 0.144, 0.16],
        [0.78, 0.144, 0.146],
        [0.827, 0.147, 0.148],
      ];
      for (let i = -3; i < 3; i++) {
        m.strip(
          spec.apron,
          rows.map(([y, w, d]) => [i, i + 1].map((j) => [(j * w) / 3, y, d - 0.038 * (j / 3) ** 2])),
        );
      }
    } else
      m.strip(spec.apron, [
        [
          [-0.138, 0.398, 0.15],
          [0.138, 0.398, 0.15],
        ],
        [
          [-0.142, 0.785, 0.14],
          [0.142, 0.785, 0.14],
        ],
      ]);
    m.part('body');
  }
  if (spec.kesa) {
    m.strip(dress?.kesa ?? spec.kesa, [
      [
        [-0.156, 0.805, 0.143],
        [0.026, 0.805, 0.155],
      ],
      [
        [-0.047, 1.04, 0.15],
        [0.115, 1.04, 0.131],
      ],
      [
        [0.044, 1.2, 0.15],
        [0.175, 1.2, 0.098],
      ],
      [
        [0.074, 1.26, 0.116],
        [0.172, 1.25, 0.069],
      ],
    ]);
    m.line(
      gold,
      [
        [-0.141, 0.813, 0.15],
        [-0.029, 1.04, 0.153],
        [0.081, 1.249, 0.101],
      ],
      0.009,
    );
  }
  if (spec.pom)
    for (const s of sides) {
      m.line(
        0x68402e,
        [
          [s * 0.087, 1.282, 0.073],
          [s * 0.105, 1.166, 0.112],
          [s * 0.081, 0.902, 0.114],
        ],
        0.014,
      );
      for (const y of [0.96, 1.071, 1.183]) m.oval(spec.pom, s * 0.093, y, 0.135, 0.034, 0.038, 0.034);
    }
  if (spec.band)
    m.loft(
      spec.band,
      [
        [1.265, 0.096, 0.094],
        [1.31, 0.088, 0.09],
      ],
      { count: 14 },
    );
}

/**
 * 腕の骨の、立って腕を下ろしたときの位置（身長の係数 1 の人の m。x は左手の側。右手は x の符号を変える）。
 * 伝説の人（spec.rig）の袖と前腕は、この位置で作り、legend_rig.js が、肩・肘・手首で曲げる。
 */
export const ARM = { shoulder: [0.185, 1.19, 0], elbow: [0.232, 0.964, 0.048], wrist: [0.2258, 0.7636, 0.1596], hand: [0.222, 0.723, 0.197] };

/** 曲がる腕の、袖と前腕（手は legend_hands.js の形を、legend_rig.js が付ける）。部位の始めの 3 点は、肩と胴の向きを読むための印で、面は張らない。 */
function rigArms(m, spec, seed, cloth, dress) {
  const formal = spec.wideObi || spec.kesa;
  const seam = formal ? 0.584 : spec.legs ? 0.827 : 0.713;
  const look = dress
    ? { count: 12, pleats: 0.028, fabric: dress.fabric, tint: dress.tint, gain: dress.gain }
    : { count: 12, pleats: 0.028, fabric: formal ? (seed % 2 ? 3 : 2) : 1 };
  for (const s of sides) {
    const at = ([x, y, z]) => [s * x, y, z];
    m.part('rigSleeve', s);
    const [sx, sy, sz] = at(ARM.shoulder);
    for (const p of [[sx, sy, sz], [sx, sy + 0.1, sz], [sx, sy, sz + 0.1]]) m.vertex(p, cloth);
    m.loft(
      cloth,
      [
        [seam, 0.043, 0.069, s * 0.229, 0.04, 0.57],
        [seam + 0.027, 0.066, 0.104, s * 0.229, 0.046, 0.82],
        [0.944, 0.074, 0.112, s * 0.232, 0.032],
        [1.112, 0.071, 0.104, s * 0.209, 0.011],
        [1.214, 0.059, 0.089, s * 0.177, 0],
        [1.259, 0.039, 0.058, s * 0.154, 0],
      ],
      look,
    );
    m.part('rigFore', s);
    m.rod(cloth, at(ARM.elbow), at(ARM.wrist), 0.072, 0.058, 10);
    m.oval(cloth, ...at(ARM.elbow), 0.07, 0.07, 0.07); // 肘の丸み（曲げたときに、袖とのすき間を見せない）
    m.rod(ivory, at(ARM.wrist), at(ARM.wrist.map((v, i) => v + (ARM.hand[i] - v) * 0.35)), 0.044, 0.03, 8);
  }
}

function sleeves(m, spec, seed, cloth, skin, ride, dress) {
  if (spec.rig) return void rigArms(m, spec, seed, cloth, dress) || [];
  const formal = spec.wideObi || spec.kesa,
    young = spec.young ?? spec.hair === 'short';
  const hands = [];
  for (const s of sides) {
    // しぐさ（people_roles.js の ACTS）が手の位置を決めている側は、それに従う。
    const set = spec.hands?.[s];
    const grip = !set && s === 1 && (spec.staff || spec.horse || spec.toolbox || spec.pole);
    // 引き回し合羽のとき、物を持っていない腕は合羽の内側へ収まるので外に描かない（突き抜けを防ぐ）。
    if (spec.rain?.wear === 'kappa' && !set && !grip) {
      hands.push([s * 0.16, 0.85, 0.08]);
      continue;
    }
    const folded = !spec.tasuki && !set && !young && !spec.legs && (formal || seed === 1 || (seed === 3 && s === -1));
    m.part(set ? set.part || 'body' : grip || ride ? 'body' : folded ? 'folded' : 'arm', s);
    const high = grip && (spec.toolbox || spec.pole);
    const [hx, hy, hz] = set?.hand || [
      s * (grip ? (high ? 0.157 : ride ? 0.155 : 0.319) : folded ? 0.033 : 0.222),
      high ? 1.286 : grip || ride ? 1.044 : folded ? 0.921 + s * 0.019 : 0.723,
      high ? 0.258 : grip || ride ? 0.294 : folded ? 0.22 : 0.197,
    ];
    const seam = formal ? 0.584 : spec.legs ? 0.827 : 0.713;
    // 袖の下に布の重みを残し、肘から手首を通る袖口へつなぐ。
    const bag = [
      [seam, 0.043, 0.069, s * 0.229, 0.04, 0.57],
      [seam + 0.027, 0.066, 0.104, s * 0.229, 0.046, 0.82],
      [0.944, 0.074, 0.112, s * 0.232, 0.032],
      [1.112, 0.071, 0.104, s * 0.209, 0.011],
      [1.214, 0.059, 0.089, s * 0.177, 0],
      [1.259, 0.039, 0.058, s * 0.154, 0],
    ];
    // 袖の柄は、人ごとの着物があれば身ごろと同じにする。
    const look = dress
      ? { count: 12, pleats: 0.028, fabric: dress.fabric, tint: dress.tint, gain: dress.gain }
      : { count: 12, pleats: 0.028, fabric: formal ? (seed % 2 ? 3 : 2) : 1 };
    if (spec.hanten || spec.tasuki || set?.shape) {
      if (furisode(spec, set)) tamoto(m, spec, s, set, cloth, bag, look);
      hands.push(workArm(m, spec, s, set, cloth, skin, BUILDS[seed]));
      continue;
    }
    const hand = [hx, hy, hz];
    hands.push(hand);
    const elbow = set?.elbow || [s * 0.232, 0.964, folded ? 0.079 : 0.048];
    const wrist = set
      ? hand.map((v, i) => v + (elbow[i] - v) * 0.19)
      : [hx + (s * 0.242 - hx) * 0.19, hy + (0.977 - hy) * 0.16, hz * 0.81];
    // 肘を前へ出すしぐさは、袖の袋から出る二の腕を足す。
    if (set?.elbow) m.rod(cloth, [s * 0.185, 1.215, 0], elbow, 0.068, 0.078, 10);
    m.loft(cloth, bag, look);
    if (young && !set) m.part('forearm', s);
    m.rod(cloth, elbow, wrist, 0.078, 0.065, 10);
    if (folded)
      m.loft(
        cloth,
        [
          [seam + 0.035, 0.042, 0.06, s * 0.21, 0.08, 0.68],
          [0.858, 0.116, 0.089, s * 0.162, 0.109],
          [0.929, 0.116, 0.089, s * 0.16, 0.104],
        ],
        { count: 10 },
      );
    m.rod(ivory, wrist, hand, 0.046, 0.023, 8);
    m.oval(skin, hx, hy, hz, 0.035, 0.049, 0.039);
    if (m.detail) m.oval(skin, hx - s * 0.027, hy + 0.009, hz + 0.013, 0.013, 0.025, 0.017);
  }
  return hands;
}

function gear(m, spec) {
  if (spec.staff) m.part('staff');
  if (spec.staff) m.rod(WOOD, [0.344, 0, 0.324], [0.303, 1.731, 0.275], 0.016, 0.012, 8);
  if (spec.swords)
    for (const j of [0, 1]) {
      const x = 0.187 + j * 0.029,
        y = 0.881 - j * 0.061,
        len = j ? 0.38 : 0.64;
      m.line(
        ink,
        [
          [x + 0.054, y - 0.15, -len],
          [x + 0.022, y - 0.07, -len * 0.45],
          [x, y, 0.141],
        ],
        0.021,
      );
      m.rod(gold, [x, y, 0.129], [x, y + 0.006, 0.149], 0.048, 0.049, 10);
      m.rod(ink, [x, y, 0.15], [x, y + 0.06, 0.367 - j * 0.064], 0.019);
      if (m.detail)
        for (let z = 0.17; z < 0.357 - j * 0.064; z += 0.026) {
          const h = y + (z - 0.15) * 0.28;
          m.rod(0x947e5a, [x, h, z], [x, h + 0.002, z + 0.006], 0.02);
        }
    }
  if (spec.pack && !spec.hare) {
    // 背負った風呂敷包み。丸い包みを斜めに背負い、布の端を左の肩と右の脇から前へ回して、胸の前で結ぶ。
    const start = m.positions.length,
      c = Math.cos(0.6),
      t = Math.sin(0.6);
    m.oval(spec.pack, 0, 0, 0, 0.205, 0.115, 0.1, 12);
    m.transform(start, (x, y, z) => [x * c - y * t, 1.075 + x * t + y * c, z - 0.19]);
    const knot = [0.03, 1.17, 0.14];
    m.line(spec.pack, [[0.15, 1.19, -0.19], [0.135, 1.3, -0.07], [0.1, 1.285, 0.06], knot], 0.017, 6);
    m.line(spec.pack, [[-0.15, 0.97, -0.19], [-0.2, 0.98, -0.04], [-0.14, 1.07, 0.1], knot], 0.017, 6);
    m.oval(spec.pack, 0.03, 1.17, 0.152, 0.036, 0.026, 0.024);
    for (const end of [0.078, -0.012]) m.rod(spec.pack, [0.03, 1.165, 0.158], [end, 1.118, 0.166], 0.014, 0.009);
  }
  if (spec.pack2) {
    // 振り分け荷物。小さい包みを 2 つ、ひもでつないで右の肩の前後に振り分ける（左の手は杖）。
    const x = -0.105;
    m.oval(spec.pack2, x, 1.06, 0.168, 0.075, 0.085, 0.055);
    m.oval(spec.pack2, x, 1.04, -0.178, 0.08, 0.095, 0.06);
    m.line(
      0xb59865,
      [
        [x, 1.13, 0.165],
        [x - 0.01, 1.288, 0.07],
        [x - 0.01, 1.3, -0.05],
        [x, 1.12, -0.17],
      ],
      0.011,
    );
  }
  if (spec.toolbox) {
    m.rod(WOOD, [0.147, 1.337, -0.308], [0.147, 1.337, 0.288], 0.112, 0.112, 4);
    for (const z of [-0.19, 0.181]) m.rod(ink, [0.147, 1.337, z], [0.147, 1.337, z + 0.025], 0.116, 0.116, 4);
  }
  if (spec.pole) {
    m.rod(WOOD, [0.15, 1.295, -0.786], [0.15, 1.29, 0.771], 0.018);
    for (const z of [-0.72, 0.72]) {
      if (spec.pole === 'tubs') {
        // 棒手振りの盤台（浅い桶）。縄で吊り、魚を並べる。
        for (const s of sides) m.rod(0x8d7a55, [0.15, 1.29, z], [0.15 + 0.2 * s, 0.6, z], 0.006);
        for (const s of sides) m.rod(0x8d7a55, [0.15, 1.29, z], [0.15, 0.6, z + 0.2 * s], 0.006);
        m.rod(0xb38a58, [0.15, 0.49, z], [0.15, 0.6, z], 0.2, 0.215, 14);
        for (const h of [0.505, 0.575])
          m.rod(0x4d3524, [0.15, h, z], [0.15, h + 0.014, z], 0.211 + (h - 0.49) * 0.14, 0.213 + (h - 0.49) * 0.14, 14);
        m.rod(0x3d2c21, [0.15, 0.59, z], [0.15, 0.594, z], 0.19, 0.19, 14);
        for (const [dx, dz, tint] of [
          [-0.07, -0.05, 0xc9ccc8],
          [0.05, 0.02, 0xaab1b3],
          [-0.02, 0.09, 0xd6d3c6],
        ])
          m.oval(tint, 0.15 + dx, 0.607, z + dz, 0.035, 0.02, 0.1, 6);
        continue;
      }
      for (const s of sides) m.rod(WOOD, [0.15, 1.29, z], [0.15 + 0.157 * s, 0.74, z], 0.006);
      m.loft(STRAW, [
        [0.515, 0.104, 0.104, 0.15, z],
        [0.744, 0.165, 0.165, 0.15, z],
      ]);
      for (const h of [0.605, 0.716])
        m.loft(WOOD, [
          [h, 0.14 + (h - 0.605) * 0.26, 0.14 + (h - 0.605) * 0.26, 0.15, z],
          [h + 0.018, 0.144 + (h - 0.605) * 0.26, 0.144 + (h - 0.605) * 0.26, 0.15, z],
        ]);
      for (const s of sides) m.oval(0x576838, 0.15 + 0.054 * s, 0.739, z, 0.082, 0.066, 0.092);
    }
  }
}
// 小道具の箱。面ごとに頂点を分けて、角を立てる。
function block(m, color, [cx, cy, cz], [sx, sy, sz]) {
  const half = [sx / 2, sy / 2, sz / 2];
  for (let axis = 0; axis < 3; axis++)
    for (const s of sides) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3,
        base = m.positions.length / 3;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = [cx, cy, cz];
        p[axis] += s * half[axis];
        p[u] += a * half[u];
        p[v] += b * half[v];
        m.vertex(p, color);
      }
      if (s > 0) m.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else m.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
}

// 薄い板（鋸の刃・布）。両面を描く。点は外回りに並べる。
function plate(m, color, points) {
  for (const flip of [0, 1]) {
    const base = m.positions.length / 3;
    for (const p of points) m.vertex(p, color);
    for (let i = 1; i < points.length - 1; i++) m.indices.push(base, base + i + flip, base + i + 1 - flip);
  }
}

// 柄と頭のある槌。柄は a から b へ、頭は b に付く。
function mallet(m, a, b, size, shaft = 0.013) {
  m.rod(WOOD, a, b, shaft, shaft, 6);
  block(m, 0x3a3d42, b, size);
}

// しぐさの小道具。形と色は見分けるための一般的な姿（演出）。
function props(m, spec) {
  const dark = 0x3b2a20,
    water = 0x9fb6ba,
    steel = 0xaeb4b8,
    pale = 0xdec69c;
  const k = spec.h;
  if (spec.stilts) {
    // 竹馬。地面から握る手の上まで届く竹 2 本と、足掛け。足もとは spec.stilts（m）だけ地面から上がっている。
    // 竹の下の端は同じ側の足と一緒に動き、上の端は握った手に留まる（gait.js の stilt）。
    const down = -spec.stilts / k;
    for (const s of sides) {
      const x = s * 0.125;
      m.part('stilt', s);
      m.rod(0x7d9a4a, [x, down, 0.13], [x * 1.04, 1.36, 0.21], 0.019, 0.016, 6);
      for (const h of [down + 0.22, 0.36, 0.78, 1.2])
        m.rod(0x5f7a38, [x, h, 0.13 + (h - down) * 0.044], [x, h + 0.012, 0.13 + (h - down) * 0.044], 0.022, 0.022, 6);
      block(m, 0x8a6a44, [x * 0.9, -0.02, 0.07], [0.1, 0.035, 0.2]);
      m.rod(0x6e5a3c, [x, -0.03, 0.13], [x, 0.0, 0.0], 0.008);
    }
    m.part('body');
  }
  if (spec.shells) {
    // 赤貝馬。足の下の貝殻と、そこから両手へ上がるひも。
    for (const s of sides) {
      const x = s * 0.09,
        [hx, hy, hz] = spec.hands[s].hand;
      m.part('stilt', s);
      m.oval(0xd9c9b4, x, -spec.shells / k / 2, 0.04, 0.062, spec.shells / k / 2, 0.075, 8);
      m.line(
        0x6e5a3c,
        [
          [x, 0.0, 0.1],
          [(x + hx) / 2, 0.45, 0.16],
          [hx, hy, hz],
        ],
        0.006,
      );
    }
    m.part('body');
  }
  if (spec.ball) {
    // 手鞠。地面に置いた形で作り、つくときの高さは動きが決める（gait.js の ball）。
    m.part('ball');
    const r = 0.052 / k,
      [x, , z] = spec.hands[-1].hand;
    m.oval(0xb8432f, x, r, z + 0.02, r, r, r, 10);
    m.loft(0xe8d9a8, [
      [r * 0.85, r * 1.02, r * 1.02, x, z + 0.02],
      [r * 1.15, r * 1.02, r * 1.02, x, z + 0.02],
    ]);
    m.part('body');
  }
  if (spec.top) {
    // 独楽。投げる子の前の地面で回っている。ひもは右の手に残る。
    const z = spec.top / k,
      [hx, hy, hz] = spec.hands[-1].hand;
    m.part('ground');
    m.rod(0x3a3d42, [0, 0, z], [0, 0.03 / k, z], 0.004 / k, 0.006 / k, 6);
    m.rod(0xb04a3a, [0, 0.028 / k, z], [0, 0.075 / k, z], 0.008 / k, 0.052 / k, 12);
    m.rod(0x2f5d8a, [0, 0.075 / k, z], [0, 0.092 / k, z], 0.052 / k, 0.046 / k, 12);
    m.rod(0xd9c9b4, [0, 0.092 / k, z], [0, 0.12 / k, z], 0.01 / k, 0.006 / k, 6);
    m.part('swing', -1);
    m.line(
      0xd9cfae,
      [
        [hx, hy, hz],
        [hx - 0.02, hy - 0.16, hz + 0.1],
        [hx + 0.02, hy - 0.3, hz + 0.05],
      ],
      0.005,
    );
    m.part('body');
  }
  if (spec.stool) {
    // 低い腰掛け。地面に置くので、体のしぐさと一緒には動かさない。
    m.part('ground');
    block(m, 0x7a5a3c, [0, spec.stool - 0.02, -0.01], [0.34, 0.04, 0.27]);
    for (const s of sides) block(m, 0x5d432d, [s * 0.13, (spec.stool - 0.04) / 2, -0.01], [0.035, spec.stool - 0.04, 0.24]);
    m.part('body');
  }
  if (spec.plane) {
    // 鉋。前かがみ（spec.plane は bow の大きさ）になったときに台が水平になるよう、起こして持たせる。
    const start = m.positions.length,
      tilt = 0.23 * spec.plane;
    m.part('work');
    block(m, 0x9b683b, [0, 0, 0], [0.074, 0.058, 0.27]);
    block(m, 0x34383d, [0, 0.045, -0.02], [0.05, 0.05, 0.012]);
    const c = Math.cos(tilt),
      t = Math.sin(tilt);
    m.transform(start, (x, y, z) => [x, 0.888 + y * c + z * t, 0.5 + z * c - y * t]);
    m.part('body');
  }
  if (spec.hammer) {
    // 小槌。持つ手と一緒に、肩を軸に振る。
    const [x, y, z] = spec.hammer;
    m.part('swing', -1);
    mallet(m, [x, y, z - 0.05], [x, y - 0.004, z + 0.2], [0.046, 0.1, 0.046]);
    m.part('body');
  }
  if (spec.tongs) {
    // 火箸。左の手から金床の上の鉄へ。
    const [x, y, z] = spec.hands[1].hand;
    for (const s of sides) m.rod(0x34383d, [x + s * 0.012, y + 0.004, z - 0.06], [0.03 + s * 0.004, y - 0.02, z + 0.23], 0.007);
  }
  if (spec.sledge) {
    // 向鎚（大槌）。両手で持ち、肩を軸に振りかぶる。
    m.part('swing', 0);
    mallet(m, [0, 1.154, 0.1], [0, 0.85, 0.77], [0.075, 0.115, 0.075], 0.017);
    m.part('body');
  }
  if (spec.saw) {
    // 前挽大鋸。幅の広い鋸身（刃渡り 54 cm・先の幅 36 cm ほど）の先を下にして、材の挽き目に通す。歯は手前（人の側）、
    // 柄は鋸身の背の側から「へ」の字に手前へ曲がる（竹中大工道具館の解説と、置戸町立図書館の所蔵品の寸法を参考にした形）。
    // 点は、前かがみ（spec.saw ラジアン）になった体の正面の面で [前後, 高さ] に決め、立った形の座標へ戻して置く。
    const c = Math.cos(spec.saw),
      t = Math.sin(spec.saw),
      at = (z, y, x = 0) => [x, 0.84 + (y - 0.84) * c + z * t, z * c - (y - 0.84) * t];
    m.part('work');
    plate(m, 0x3d4247, [at(0.5, 0), at(0.857, 0.12), at(0.857, 0.22), at(0.8, 0.42), at(0.73, 0.56), at(0.5, 0.56)]);
    plate(m, 0x3d4247, [at(0.64, 0.56), at(0.73, 0.56), at(0.72, 0.8), at(0.665, 0.8)]);
    // 歯の並ぶ縁を、明るい鋼の色で細く見せる
    plate(m, 0x9aa0a4, [at(0.5, 0, 0.002), at(0.512, 0.004, 0.002), at(0.512, 0.56, 0.002), at(0.5, 0.56, 0.002)]);
    plate(m, 0x9aa0a4, [at(0.5, 0, -0.002), at(0.512, 0.004, -0.002), at(0.512, 0.56, -0.002), at(0.5, 0.56, -0.002)]);
    m.rod(WOOD, at(0.705, 0.785), at(0.42, 0.985), 0.021, 0.019, 6);
    m.part('body');
  }
  if (spec.blade) {
    // 研ぐ刀身。両手で砥石に当てる。
    m.part('work');
    block(m, steel, [-0.05, 1.075, 0.535], [0.6, 0.008, 0.03]);
    block(m, dark, [-0.39, 1.075, 0.535], [0.1, 0.014, 0.022]);
    m.part('body');
  }
  if (spec.piece) {
    // 細工の品（白鞘・柄・鐔）は左の手で膝の上に押さえ、右の手の道具を動かす。
    const [x, y, z] = spec.hands[-1].hand;
    if (spec.piece === 'saya') m.rod(pale, [0.17, 0.968, 0.06], [-0.03, 0.972, 0.62], 0.02, 0.016, 6);
    else if (spec.piece === 'tsuka') {
      m.rod(0xe8e2d0, [0.14, 0.968, 0.2], [0.0, 0.972, 0.47], 0.019, 0.017, 6);
      m.rod(0x1f3954, [0.115, 0.9685, 0.25], [0.04, 0.971, 0.39], 0.022, 0.021, 6);
    } else m.rod(0x3b2c26, [0.045, 0.972, 0.355], [0.045, 0.982, 0.355], 0.045, 0.045, 12);
    m.part('work', -1);
    if (spec.piece === 'tsuba') m.rod(steel, [x - 0.05, y - 0.004, z - 0.07], [x + 0.06, y - 0.012, z + 0.03], 0.006);
    else block(m, 0x9b683b, [x + 0.005, y - 0.012, z + 0.015], [0.04, 0.028, 0.085]);
    m.part('body');
  }
  if (spec.cloth) {
    // 藍に浸す布。しゃがんだ体の前へまっすぐ垂れるよう、上体の傾き（0.6）のぶん前へ振る。
    const [, y, z] = spec.hands[1].hand,
      drop = (h) => [y - 0.825 * h, z + 0.565 * h];
    m.part('work');
    const rows = [0, 0.11, 0.22, 0.31].map((h, i) => {
      const [yy, zz] = drop(h),
        w = 0.125 - i * 0.012;
      return [
        [-w, yy, zz + 0.012 * (i % 2)],
        [w, yy, zz - 0.012 * (i % 2)],
      ];
    });
    for (let i = 1; i < rows.length; i++)
      plate(m, i % 2 ? 0x1f3a5f : 0x2f6690, [rows[i - 1][0], rows[i - 1][1], rows[i][1], rows[i][0]]);
    m.part('body');
  }
  if (spec.cup) {
    // 湯呑み。持つ手と一緒に口もとへ上がる。
    const [x, y, z] = spec.hands[1].hand;
    m.part('sip', 1);
    m.rod(0xd8d2c0, [x - 0.012, y + 0.012, z + 0.032], [x - 0.012, y + 0.084, z + 0.032], 0.029, 0.036, 8);
    m.part('body');
  }
  if (spec.tray) {
    // 丸盆と湯呑み 2 つ。
    const y = 1.045,
      z = 0.37;
    m.rod(0x5a2f22, [0, y, z], [0, y + 0.02, z], 0.2, 0.21, 14);
    for (const s of sides) m.rod(0xd8d2c0, [s * 0.075, y + 0.02, z + 0.01], [s * 0.075, y + 0.09, z + 0.01], 0.029, 0.036, 8);
  }
  if (spec.bucket) {
    // 手桶。2 本の柄と横の持ち手。
    const [x, y, z] = spec.hands[-1].hand;
    m.rod(WOOD, [x, y - 0.44, z], [x, y - 0.2, z], 0.105, 0.125, 12);
    for (const h of [0.4, 0.26]) m.rod(dark, [x, y - h, z], [x, y - h + 0.018, z], 0.126 - h * 0.05, 0.127 - h * 0.05, 12);
    m.rod(water, [x, y - 0.2, z], [x, y - 0.197, z], 0.112, 0.112, 12);
    for (const a of sides) m.rod(WOOD, [x + a * 0.118, y - 0.22, z], [x + a * 0.118, y - 0.004, z], 0.012);
    m.rod(WOOD, [x - 0.13, y - 0.012, z], [x + 0.13, y - 0.012, z], 0.013);
  }
  if (spec.tub) {
    // たらい。地面に置くので、しゃがむ体と一緒には動かさない。
    m.part('ground');
    m.rod(WOOD, [0, 0, 0.56], [0, 0.19, 0.56], 0.275, 0.31, 16);
    for (const h of [0.04, 0.13]) m.rod(dark, [0, h, 0.56], [0, h + 0.02, 0.56], 0.283 + h * 0.18, 0.287 + h * 0.18, 16);
    m.rod(water, [0, 0.19, 0.56], [0, 0.193, 0.56], 0.285, 0.285, 16);
    m.oval(0xe6dfce, 0.03, 0.2, 0.52, 0.12, 0.035, 0.085);
    m.part('body');
  }
}

function mount(m, spec, seed, hand, build) {
  if (spec.horse) {
    const ride = spec.horse === 'ride';
    const x = ride ? 0 : 0.86,
      z = ride ? 0 : 0.28;
    const target = [x - 0.119, 1.44, z + 1.076];
    m.part('rein');
    const grip = hand.map((a, i) => a * spec.h * (i === 0 ? build : 1) + (ride && i === 1 ? saddleUp(spec.h) : 0));
    if (!spec.tazuna) m.line(0x61412b, [grip, [(grip[0] + target[0]) / 2, ride ? 1.375 : 0.997, (grip[2] + target[2]) / 2], target], 0.01); // tazuna: 左右の手綱を、道具の側（people_bugei_props.js）が毎こま張る人
    horse(m, x, z, seed, ride);
  }
}

/** 馬上の人の脚と鐙（名前は胴や腕と同じ body）に、low の印を付ける。体をかがめても、鐙に置いたままにする（gait.js）。 */
function markLegs(g) {
  const { parts } = g.userData,
    p = g.attributes.position.array;
  parts.forEach((q, n) => {
    if (q.name !== 'body' || !q.side) return;
    let low = Infinity;
    for (let a = q.start + 1; a < (parts[n + 1]?.start ?? p.length); a += 3) low = Math.min(low, p[a]);
    if (low < 1) q.low = true;
  });
}

/** 肌の色と、横幅の体格比（人の番号 seed 0〜5 ごと）。 */
export const SKINS = [0xc38c6a, 0xe0ab84, 0xd39b77, 0xe5ba94, 0xc49170, 0xddab89];
export const BUILDS = [0.956, 1.023, 1.07, 0.97, 1.01, 0.938];

/** 人の形。dress は人ごとの着物（people_roles.js の dressOf。色・柄・帯）。無ければ、役柄と番号（seed）で決める。 */
export function figureGeometry(spec, seed, detail = true, dress = null) {
  const m = new FigureMesh(detail),
    ride = spec.horse === 'ride';
  const cloth = dress?.cloth ?? spec.kimono[seed % spec.kimono.length];
  const skin = SKINS[seed];
  const young = spec.young ?? spec.hair === 'short';
  if (spec.cane && !spec.hands && seed % 2 === 0) {
    spec = { ...spec, caneHeld: true, hands: { 1: { hand: [0.267, 0.923, 0.29], elbow: [0.235, 1.015, 0.091] } } };
  }
  garment(m, spec, seed, cloth, skin, ride, dress);
  m.part('head', 0, headAngles[seed]);
  head(m, spec, seed, skin, young);
  if (spec.tilt) m.transform(0, (x, y, z) => incline(spec, x, y, z));
  const hands = sleeves(m, spec, seed, cloth, skin, ride, dress);
  if (spec.rain) rainWear(m, spec, seed, cloth, skin, ride, hands);
  if (spec.hare) hareWear(m, spec, seed, cloth, skin, ride, hands, dress);
  if (spec.buke) bukeWear(m, spec, seed, hands, young, skin);
  // 年寄りの背は腰から丸め、顎の高さから上は前を向いたままにする。
  if (spec.elderly)
    m.transform(0, (x, y, z) => {
      const d = Math.max(0, Math.min(0.54, y - 0.81));
      return [x, y - d * 0.06, z + d * (0.14 + 0.32 * d)];
    });
  const k = spec.h,
    build = BUILDS[seed],
    lift = spec.rain ? rainLift(spec) : 0,
    seat = ride ? saddleUp(k) : 0;
  m.transform(0, (x, y, z) => [x * k * build, (y + lift) * k + seat, z * k]);
  const start = m.positions.length;
  m.part('body');
  townGear(m, spec, seed, skin, build);
  gear(m, spec);
  props(m, spec);
  if (spec.rain) rainGear(m, spec, seed, build);
  m.transform(start, (x, y, z) => [x * k * build, (y + lift) * k + seat, z * k]);
  mount(m, spec, seed, hands[1], build);
  const g = m.geometry();
  if (ride) markLegs(g);
  if (spec.rain?.snow) rainSnow(g, spec);
  return g;
}
