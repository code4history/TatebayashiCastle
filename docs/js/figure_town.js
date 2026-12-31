// 城下の暮らしの演出。嘉永の館林での装いを特定するものではない。
const sides = [-1, 1],
  cotton = 0xe2dcca;

export function townHead(m, spec, seed) {
  if (spec.elderly) {
    const grey = seed % 2 ? 0xaaa9a0 : 0xd4ccbb;
    m.oval(grey, 0, 1.499, -0.06, 0.091, 0.098, 0.065);
    for (const s of sides) {
      m.oval(grey, 0.074 * s, 1.514, -0.019, 0.021, 0.062, 0.07);
      if (m.detail) {
        m.line(
          0x926148,
          [
            [s * 0.02, 1.458, 0.101],
            [s * 0.04, 1.453, 0.09],
            [s * 0.057, 1.46, 0.072],
          ],
          0.0016,
        );
        m.rod(0x99694f, [s * 0.014, 1.433, 0.102], [s * 0.028, 1.402, 0.092], 0.0017);
        m.rod(grey, [s * 0.011, 1.493, 0.103], [s * 0.05, 1.499, 0.089], 0.004);
      }
    }
    if (spec.wideObi) {
      m.oval(grey, 0, 1.555, -0.004, 0.091, 0.056, 0.109);
      m.oval(grey, 0, 1.541, -0.121, 0.057, 0.05, 0.048);
    } else {
      m.rod(grey, [0, 1.535, -0.103], [0, 1.598, -0.065], 0.021, 0.011);
      m.rod(grey, [0, 1.598, -0.065], [0, 1.605, 0.028], 0.011, 0.018);
    }
  }
  if (spec.cheeks) {
    for (const s of sides) {
      m.rod(cotton, [s * 0.089, 1.553, -0.022], [s * 0.087, 1.432, 0.007], 0.047, 0.037);
      m.line(
        cotton,
        [
          [s * 0.093, 1.462, 0.013],
          [s * 0.068, 1.386, 0.047],
          [0, 1.355, 0.063],
        ],
        0.022,
      );
    }
    m.oval(cotton, 0.018, 1.353, 0.076, 0.028, 0.018, 0.026);
  }
  if (spec.towel) {
    m.oval(0x26201d, 0, 1.492, -0.052, 0.093, 0.112, 0.079);
    for (const s of sides) m.oval(0x26201d, s * 0.076, 1.501, 0, 0.024, 0.052, 0.066);
  }
  if (spec.towel || (spec.baby && spec.hair === 'chigo' && seed % 2)) {
    const top = m.positions.length;
    m.loft(
      cotton,
      [
        [1.526, 0.119, 0.148, 0, -0.014],
        [1.595, 0.115, 0.14, 0, -0.016],
        [1.656, 0.077, 0.092, 0, -0.036],
        [1.667, 0.035, 0.06, 0, -0.04],
      ],
      { count: 16, fabric: 2 },
    );
    m.transform(top, (x, y, z) => [x, y + 0.21 * x + 0.18 * z, z]);
    m.loft(
      cotton,
      [
        [1.406, 0.048, 0.021, 0.018, -0.148],
        [1.468, 0.093, 0.031, 0, -0.123],
        [1.563, 0.104, 0.046, 0, -0.097],
      ],
      { fabric: 2 },
    );
    if (!spec.cheeks) {
      m.oval(cotton, 0.083, 1.556, -0.087, 0.038, 0.029, 0.044);
      m.rod(cotton, [0.088, 1.556, -0.093], [0.127, 1.587, -0.141], 0.022, 0.011);
    }
  }
}

export function townGear(m, spec, seed, skin, build) {
  if (spec.basket) {
    // 背負い籠は下を絞り、縁と胴の箍を分ける。
    m.loft(
      0xae864e,
      [
        [0.787, 0.118, 0.087, 0, -0.26],
        [1.18, 0.193, 0.139, 0, -0.264],
      ],
      { count: 16, fabric: 4 },
    );
    for (const t of [0, 0.48, 0.96]) {
      const w = 0.122 + 0.075 * t,
        d = 0.091 + 0.052 * t,
        y = 0.787 + 0.393 * t;
      m.loft(
        0x765434,
        [
          [y, w, d, 0, -0.264],
          [y + 0.018, w + 0.003, d + 0.003, 0, -0.264],
        ],
        { count: 16 },
      );
    }
    m.oval(0x593c24, 0, 1.183, -0.264, 0.177, 0.006, 0.121);
    for (const s of sides)
      m.line(
        0xa4865a,
        [
          [s * 0.115, 1.17, -0.242],
          [s * 0.121, 1.28, 0],
          [s * 0.115, 1.19, 0.111],
          [s * 0.169, 0.991, 0.078],
          [s * 0.17, 0.917, -0.037],
          [s * 0.096, 0.88, -0.223],
        ],
        0.015,
      );
  }
  if (spec.tasuki) {
    for (const s of sides) {
      m.line(
        cotton,
        [
          [s * 0.191, 1.074, 0.056],
          [s * 0.163, 1.216, 0.092],
          [s * 0.139, 1.271, 0],
          [s * 0.118, 1.22, -0.111],
          [0, 1.139, -0.144],
          [-s * 0.164, 1.047, -0.082],
          [-s * 0.192, 1.074, 0.056],
        ],
        0.014,
      );
    }
    m.oval(cotton, 0.122, 1.216, -0.117, 0.029, 0.021, 0.02);
    m.rod(cotton, [0.12, 1.21, -0.119], [0.144, 1.111, -0.143], 0.014, 0.02);
  }
  if (spec.hanten) {
    const start = m.positions.length;
    // 腹掛と、前を開けた半纏の厚い衿。
    m.strip(
      0x202938,
      [
        [0.771, 0.117, 0.152],
        [0.94, 0.112, 0.147],
        [1.106, 0.094, 0.155],
        [1.204, 0.065, 0.135],
      ].map(([y, w, z]) => [
        [-w, y, z],
        [w, y, z],
      ]),
    );
    for (const s of sides) {
      m.line(
        0x171f2b,
        [
          [s * 0.117, 0.73, 0.123],
          [s * 0.115, 0.94, 0.121],
          [s * 0.092, 1.14, 0.127],
          [s * 0.068, 1.286, 0.084],
        ],
        0.024,
      );
      if (m.detail) m.rod(0x85878a, [s * 0.086, 0.975, 0.151], [0, 0.948, 0.152], 0.003);
    }
    if (spec.tilt) m.transform(start, (x, y, z) => incline(spec, x, y, z));
  }
  if (spec.pad) {
    m.loft(
      0x856348,
      [
        [1.239, 0.069, 0.107, 0.15 / build],
        [1.273, 0.063, 0.109, 0.15 / build],
      ],
      { count: 12 },
    );
  }
  if (spec.fork) {
    m.part('staff');
    const x = -0.29 / build;
    m.rod(0x745231, [x, 0, 0.22], [x, 1.23, 0.22], 0.013, 0.016);
    for (const s of sides) m.rod(0x745231, [x, 1.21, 0.22], [x + s * 0.047, 1.308, 0.22], 0.015, 0.011);
    m.rod(0x46352c, [x, 1.184, 0.22], [x, 1.217, 0.22], 0.018);
    m.part('body');
  }
  if (spec.caneHeld) {
    m.part('staff');
    m.rod(0x69452c, [0.267, 0, 0.349], [0.267, 0.919, 0.309], 0.012, 0.016);
    m.rod(0x553a29, [0.267, 0.918, 0.257], [0.267, 0.918, 0.368], 0.019, 0.016);
    m.part('body');
  }
  if (spec.baby) baby(m, seed, skin);
}

function baby(m, seed, skin) {
  const cloth = [0xa64439, 0x435779, 0xb97448][seed % 3],
    tie = 0xe2ba83;
  // 背中の帯の上に座り、肩越しに横を向く。
  m.loft(
    cloth,
    [
      [0.915, 0.072, 0.065, 0, -0.236],
      [0.982, 0.124, 0.095, 0, -0.229],
      [1.192, 0.116, 0.093, 0, -0.198],
      [1.248, 0.074, 0.069, 0, -0.2],
    ],
    { fabric: 3 },
  );
  const start = m.positions.length;
  m.oval(skin, 0, 1.307, 0, 0.09, 0.101, 0.092, 12);
  m.oval(0x503932, 0, 1.374, -0.018, 0.069, 0.038, 0.068);
  for (const s of sides) {
    m.oval(skin, s * 0.086, 1.299, 0, 0.014, 0.019, 0.011, 6);
    if (m.detail) {
      m.oval(0xe4a184, s * 0.04, 1.284, 0.068, 0.032, 0.028, 0.018);
      m.line(
        0x452a21,
        [
          [s * 0.019, 1.313, 0.091],
          [s * 0.036, 1.309, 0.085],
          [s * 0.05, 1.314, 0.076],
        ],
        0.0028,
      );
    }
  }
  if (m.detail) m.rod(0xa65148, [-0.01, 1.267, 0.084], [0.01, 1.267, 0.084], 0.003);
  m.transform(start, (x, y, z) => [0.087 + 0.36 * x + 0.933 * z, y, -0.206 - 0.933 * x + 0.36 * z]);
  for (const s of sides) {
    m.rod(cloth, [s * 0.066, 1.19, -0.21], [s * 0.171, 1.225, -0.101], 0.054, 0.043);
    m.oval(skin, s * 0.176, 1.233, -0.077, 0.031, 0.027, 0.037);
    m.rod(cloth, [s * 0.068, 0.982, -0.228], [s * 0.185, 0.951, -0.127], 0.062, 0.046);
    m.rod(skin, [s * 0.181, 0.956, -0.129], [s * 0.19, 0.859, -0.146], 0.033, 0.022);
    m.oval(skin, s * 0.193, 0.853, -0.133, 0.025, 0.021, 0.044);
    m.line(
      tie,
      [
        [s * 0.1, 1.098, -0.259],
        [s * 0.134, 1.254, -0.122],
        [s * 0.12, 1.285, 0],
        [s * 0.098, 1.225, 0.112],
        [0, 1.119, 0.157],
        [-s * 0.135, 0.991, 0.105],
        [-s * 0.187, 0.973, 0],
        [-s * 0.147, 0.958, -0.182],
        [0, 0.933, -0.28],
      ],
      0.018,
    );
  }
  m.loft(
    tie,
    [
      [1.033, 0.128, 0.103, 0, -0.217],
      [1.105, 0.127, 0.105, 0, -0.214],
    ],
    { count: 14 },
  );
}

// 前へ倒すのは腰から上。膝を前に曲げ、足裏と手の目標点を残す。
export function incline(spec, x, y, z) {
  const sink = spec.sink || 0;
  const q = Math.max(0, Math.min(1, (y - 0.1) / 0.62));
  const a = spec.tilt * Math.max(0, Math.min(1, (y - 0.72) / 0.19)),
    c = Math.cos(a),
    s = Math.sin(a);
  return [x, 0.8 + (y - 0.8) * c - z * s - q * sink, z * c + (y - 0.8) * s + 4 * q * (1 - q) * sink];
}

/** しぐさで曲げる腕でも、袂のある着物か（仕事着・襷掛け・稽古着は、筒袖のまま）。 */
export const furisode = (spec, set) => !!set?.shape && !spec.hanten && !spec.tasuki && !spec.guards && !spec.buke;

const STAND = { S: [0.185, 1.19, 0], E: [0.232, 0.964, 0.048] }; // ふだんの袖（figure.js の sleeves）の、肩と肘
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
/**
 * 曲がる腕の、袂のある袖。ふだんの袖と同じ断面 rows を、しぐさの腕に合わせて置き直す: 肘より上は上腕の向きに、肘より下の袋は、肘から真下へ垂らす。
 * 部位の hang に、頂点ごとの、垂れる所か（1・0）を控える。動かすのは people_arms.js と gait.js。
 */
export function tamoto(m, spec, s, set, cloth, rows, look) {
  const start = m.positions.length,
    hang = [];
  m.loft(cloth, rows, look);
  const S0 = STAND.S.map((v, i) => (i ? v : s * v)),
    E0 = STAND.E.map((v, i) => (i ? v : s * v)),
    E = set.elbow || [s * 0.243, 0.964, 0.024],
    S = spec.tilt ? incline(spec, s * 0.174, 1.21, 0) : [s * 0.174, 1.21, 0];
  const from = E0.map((v, i) => v - S0[i]),
    to = E.map((v, i) => v - S[i]),
    grow = Math.hypot(...to) / Math.hypot(...from);
  // 上腕の向き from → to へ、いちばん小さく回す
  const a = unit(from),
    b = unit(to),
    c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  m.transform(start, (x, y, z) => {
    const low = y < E0[1] - 0.004;
    hang.push(low ? 1 : 0);
    if (low) return [E[0] + x - E0[0], E[1] + y - E0[1], E[2] + z - E0[2]];
    const p = [x - S0[0], y - S0[1], z - S0[2]],
      d = (n[0] * p[0] + n[1] * p[1] + n[2] * p[2]) / Math.max(1 + c, 1e-3);
    return [
      S[0] + grow * (p[0] * c + n[1] * p[2] - n[2] * p[1] + n[0] * d),
      S[1] + grow * (p[1] * c + n[2] * p[0] - n[0] * p[2] + n[1] * d),
      S[2] + grow * (p[2] * c + n[0] * p[1] - n[1] * p[0] + n[2] * d),
    ];
  });
  m.parts.at(-1).hang = hang;
}

export function workArm(m, spec, s, set, cloth, skin, build) {
  const hand = set?.hand.slice() || [s * 0.223, 0.721, 0.168];
  if (set?.shape) hand[0] /= build;
  // 年寄りは腕ごと背を曲げるので、外付けの道具に合わせる手だけ先に逆へ戻す。
  if (spec.elderly && set?.shape) {
    const d = Math.max(0, Math.min(0.54, (hand[1] - 0.81) / 0.94));
    hand[1] += d * 0.06;
    hand[2] -= d * (0.14 + 0.32 * d);
  }
  const [x, y, z] = hand,
    elbow = set?.elbow || [s * 0.243, 0.964, 0.024];
  const shoulder = spec.tilt ? incline(spec, s * 0.174, 1.21, 0) : [s * 0.174, 1.21, 0];
  const wrist = hand.map((v, i) => v + 0.22 * (elbow[i] - v));
  if (!furisode(spec, set)) { // 袂のある人は、上腕を袖の筒（tamoto）がおおう
    m.oval(cloth, ...shoulder, 0.075, 0.059, 0.075);
    m.rod(cloth, shoulder, elbow, 0.075, 0.062, 10);
  }
  m.oval(cloth, ...elbow, 0.063, 0.065, 0.065);
  m.rod(cloth, elbow, wrist, 0.063, 0.042, 10);
  if (spec.guards)
    m.rod(
      0x25293a,
      hand.map((v, i) => v + 0.67 * (elbow[i] - v)),
      wrist,
      0.059,
      0.045,
      8,
    );
  m.rod(skin, wrist, hand, 0.032, 0.027);
  const palm = set?.shape === 'palm';
  m.oval(skin, x, y, z - (palm ? 0.015 : 0), 0.035, palm ? 0.072 : 0.043, palm ? 0.016 : 0.039);
  if (m.detail) {
    m.rod(skin, [x - s * 0.029, y + 0.019, z - 0.01], [x - s * 0.029, y + 0.009, z + 0.025], 0.014, 0.011);
    if (set?.shape === 'string') {
      for (const d of sides) m.rod(skin, [x + d * 0.022, y + 0.018, z], [x + d * 0.041, y + 0.092, z + 0.017], 0.011, 0.007);
    }
    if (set?.shape === 'flick') m.rod(skin, [x, y, z], [x + 0.044, y - 0.008, z + 0.044], 0.012, 0.007);
    if (!palm) for (const d of [-1, 0, 1]) m.rod(skin, [x - 0.021, y + 0.016 * d, z + 0.027], [x + 0.021, y + 0.016 * d, z + 0.027], 0.009);
  }
  return hand;
}
