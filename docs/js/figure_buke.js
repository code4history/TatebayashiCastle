// 面と籠手は床置きと着用で同じ型を使う。
const ai = 0x202944,
  sumi = 0x171820,
  cloth = 0xe5dbc6,
  sides = [-1, 1];
export function men(m) {
  const d = m.detail;
  m.loft(
    ai,
    [
      [1.35, 0.106, 0.043, 0, 0.035],
      [1.54, 0.117, 0.045, 0, 0.026],
      [1.612, 0.095, 0.071, 0, 0.036],
      [1.63, 0.046, 0.047, 0, 0.029],
    ],
    { count: 10 },
  );
  for (let s of sides) {
    m.loft(
      ai,
      [
        [1.282, 0.055, 0.078, s * 0.154, 0.009],
        [1.337, 0.041, 0.078, s * 0.113],
        [1.51, 0.028, 0.09, s * 0.09],
      ],
      { count: 6 },
    );
    // 耳の後ろから後頭部の結び目に回す面紐。
    for (const t of sides)
      m.line(
        0x454364,
        [
          [s * 0.102, 1.476 + t * 0.086, 0.02],
          [s * 0.092, 1.476 + t * 0.065, -0.067],
          [0, 1.486, -0.134],
        ],
        0.008,
        3,
      );
    m.line(
      ai,
      [
        [0, 1.486, -0.134],
        [s * 0.046, 1.502, -0.143],
        [s * 0.021, 1.472, -0.14],
        [s * 0.047, 1.357, -0.128],
      ],
      0.009,
      3,
    );
    m.line(
      0x873523,
      [
        [0, 1.338, 0.106],
        [s * 0.08, 1.38, 0.105],
        [s * 0.103, 1.51, 0.102],
        [s * 0.072, 1.59, 0.083],
        [0, 1.609, 0.083],
      ],
      0.012,
      d ? 4 : 3,
    );
  }
  for (let i = -5; i <= 5; i += d ? 1 : 2) {
    const w = 0.101 - 0.042 * (i / 5) ** 2;
    m.line(
      0x69615b,
      [
        [-w, 1.473 + i * 0.022, 0.102],
        [0, 1.473 + i * 0.022, 0.156 - 0.001 * i * i],
        [w, 1.473 + i * 0.022, 0.102],
      ],
      0.004,
      3,
    );
  }
  m.rod(sumi, [0, 1.342, 0.136], [0, 1.606, 0.129], 0.007, 0.006, 4);
}
export function kote(m, e, h) {
  m.rod(ai, e, h, 0.079, 0.053, m.detail ? 8 : 4);
  m.loft(
    sumi,
    [
      [-0.061, 0.036, 0.044],
      [-0.015, 0.064, 0.076],
      [0.052, 0.047, 0.063],
    ].map(([y, w, d]) => [y + h[1], w, d, h[0], h[2]]),
    { count: 7 },
  );
}
// 帯の各断面を中心、幅方向、表の向きで指定。両面と小口を縫い合わせる。
function band(m, rows, width = 0.03) {
  const corners = rows.map(([x, y, z, u, v, w, nx, ny, nz]) => {
    const a = width / 2 / Math.hypot(u, v, w),
      b = 0.0025 / Math.hypot(nx, ny, nz);
    return [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([i, j]) => [x + i * a * u + j * b * nx, y + i * a * v + j * b * ny, z + i * a * w + j * b * nz]);
  });
  for (let j = 0; j < 4; j++) {
    if (!m.detail && j % 2) continue;
    const pairs = corners.map((row) => [row[j], row[(j + 1) % 4]]);
    m.strip(j % 2 ? 0xc3b9a6 : cloth, pairs);
  }
}
function tasuki(m) {
  for (let s of sides) {
    const start = m.positions.length;
    band(m, [
      [0.159, 1.052, 0.049, 0, 1, 0, 0, 0, 1],
      [0.195, 1.074, 0.129, 0, 1, 0, 0, 0, 1],
      [0.231, 1.116, 0.122, -1, 0.42, 0, 0, 0, 1],
      [0.214, 1.185, 0.095, -1, 0.27, 0, 0, 0, 1],
      [0.186, 1.235, 0.081, -1, 0.25, 0, 0, 0.4, 1],
      [0.157, 1.273, 0.023, -1, 0, 0, 0, 1, 0.2],
      [0.146, 1.271, -0.043, -1, 0, 0.2, 0, 1, -0.3],
      [0.121, 1.233, -0.099, -0.7, 0.7, 0, 0, 0.3, -1],
      [0.068, 1.196, -0.119, -0.6, 0.8, 0, 0, 0, -1],
      [0, 1.151, -0.137 - 0.003 * s, -0.6, 0.8, 0, 0, 0, -1],
      [-0.083, 1.095, -0.124, -0.55, 0.83, 0, 0, 0, -1],
      [-0.151, 1.05, -0.085, -0.4, 0.9, 0, 0, 0, -1],
      [-0.165, 1.032, -0.018, 0, 1, 0, -1, 0, 0],
      [-0.159, 1.052, 0.049, 0, 1, 0, 0, 0, 1],
    ]);
    m.transform(start, (x, y, z) => [x * s, y, z]);
  }
  for (let t of sides) {
    band(
      m,
      [
        [0.211, 1.089, 0.119, 0, 1, 0, 0, 0, 1],
        [0.211 + t * 0.039, 1.097, 0.134, 0, 1, 0, 0, 0, 1],
        [0.211 + t * 0.047, 1.081, 0.137, 0, 1, 0, 0, 0, 1],
        [0.211, 1.086, 0.13, 0, 1, 0, 0, 0, 1],
      ],
      0.019,
    );
    band(
      m,
      [
        [0.211, 1.085, 0.129, 1, 0, 0, 0, 0, 1],
        [0.211 + t * 0.013, 1.039, 0.144, 1, 0, 0, 0, 0, 1],
        [0.206 + t * 0.03, 0.974 + t * 0.017, 0.147, 1, 0, 0, 0, 0, 1],
      ],
      0.021,
    );
  }
}
// 可動腕と通常腕で同じ肘・手首を保ち、袖の筒を素肌の前腕に絞る。
function bareArm(m, spec, hands, p, end, skin) {
  const s = p.side,
    rig = p.name === 'rigFore',
    set = spec.hands?.[s],
    work = !!(set?.shape || spec.tasuki || spec.hanten);
  const e = set?.elbow || [s * (work ? 0.243 : 0.232), 0.964, work ? 0.024 : p.name === 'folded' ? 0.079 : 0.048];
  const h = hands[(s + 1) / 2] || [s * 0.222, 0.723, 0.197];
  const w = rig
    ? [s * 0.2258, 0.7636, 0.1596]
    : work || set
      ? h.map((v, i) => v + (e[i] - v) * (work ? 0.22 : 0.19))
      : [h[0] + (s * 0.242 - h[0]) * 0.19, h[1] + (0.977 - h[1]) * 0.16, h[2] * 0.81];
  const v = m.positions;
  m.color.setHex(skin);
  for (let i = p.start; i < end; i += 3) {
    const near = (q) => Math.hypot(v[i] - q[0], v[i + 1] - q[1], v[i + 2] - q[2]);
    const r = near(e),
      a = near(w);
    let center, scale;
    if (Math.abs(r - (work ? 0.063 : rig ? 0.072 : 0.078)) < 1e-6) {
      center = e;
      scale = 0.046 / r;
    } else if (Math.abs(a - (work ? 0.042 : rig ? 0.058 : 0.065)) < 1e-6 || Math.abs(a - 0.046) < 1e-6) {
      center = w;
      scale = 0.029 / a;
    } else if (near(h) > 0.026) continue;
    if (center) for (let j = 0; j < 3; j++) v[i + j] = center[j] + (v[i + j] - center[j]) * scale;
    m.colors.splice(i, 3, m.color.r, m.color.g, m.color.b);
  }
}
export function bukeWear(m, spec, seed, hands, young, skin) {
  const armor = spec.buke !== 'keiko',
    d = m.detail;
  const seam = spec.wideObi || spec.kesa ? 0.584 : spec.legs ? 0.827 : 0.713;
  const head = m.parts.find((p) => p.name === 'head');
  // 袖袋を引き上げる。可動袖の先頭にある肩の基準点は動かさない。
  for (const [j, p] of m.parts.entries()) {
    const end = m.parts[j + 1]?.start ?? m.positions.length;
    if (!armor && p.side && ['body', 'arm', 'forearm', 'folded', 'rigFore'].includes(p.name)) bareArm(m, spec, hands, p, end, skin);
    for (let i = p.start; i < end; i += 3) {
      const v = m.positions;
      if (p.name === 'hem' && v[i + 1] < 0.735) {
        const y = v[i + 1],
          side = Math.min(1, Math.abs(v[i]) / (spec.hakama ? 0.25 : 0.19));
        if (armor) v[i + 1] += Math.max(0, 0.5 - y) * 0.04;
        else if (spec.wideObi) v[i + 1] += Math.max(0, 0.5 - y) * 0.21;
        else {
          const t = Math.max(0, (0.735 - y) / 0.623);
          v[i + 1] = y + t * (0.255 + 0.24 * side ** 4);
          v[i] *= 1 - 0.196 * t * side ** 2;
        }
      }
      if (p.name === 'arm' || p.name === 'folded' || p.name === 'rigSleeve' || (p.name === 'body' && p.side)) {
        const y = v[i + 1];
        if (!spec.hands?.[p.side]?.shape && (y === seam || y === seam + 0.027 || y === seam + 0.035))
          v[i + 1] = armor ? y + (0.94 - y) * 0.81 : 0.954 + (y - seam) * 0.53;
        if (!armor && p.name === 'folded' && (y === 0.858 || y === 0.929 || y === seam + 0.035)) {
          v[i + 1] = 0.959 + (y - 0.858) * 0.28;
          v[i] = p.side * 0.225 + (v[i] - p.side * 0.162) * 0.55;
          v[i + 2] *= 0.48;
        }
      }
      if (p.name === 'rigFore' && armor) {
        // 可動腕は既存の前腕と同じ部位内で、手首に向けて籠手の筒をふくらませる。
        const t = Math.max(0, Math.min(1, (0.964 - v[i + 1]) / 0.2004));
        v[i] += (v[i] - p.side * (0.232 - 0.0062 * t)) * 0.22 * t;
        v[i + 2] += (v[i + 2] - (0.048 + 0.1116 * t)) * 0.18 * t;
        m.color.setHex(t > 0.87 ? sumi : ai);
        m.colors.splice(i, 3, m.color.r, m.color.g, m.color.b);
      }
      if (p === head && armor && v[i + 1] > 1.54) v[i + 1] = 1.54 + (v[i + 1] - 1.54) * 0.52;
    }
  }
  m.part('head', 0, head.rest);
  const start = m.positions.length;
  if (spec.buke === 'bogu') men(m);
  else {
    m.loft(
      cloth,
      armor
        ? [
            [1.496, 0.102, 0.115],
            [1.57, 0.107, 0.128],
            [1.62, 0.068, 0.084],
          ]
        : [
            [1.499, 0.104, 0.112],
            [1.535, 0.105, 0.113],
          ],
      { count: 14 },
    );
    for (let s of sides) m.rod(cloth, [0, 1.52, -0.115], [s * 0.049, 1.404, -0.142], 0.019, 0.012, 4);
  }
  const k = young ? 1.23 : 1,
    c = Math.cos(head.rest),
    a = Math.sin(head.rest);
  m.transform(start, (x, y, z) => [k * (x * c + z * a), 1.353 + k * (y - 1.365), k * (z * c - x * a)]);
  m.part('body');
  if (!armor) {
    tasuki(m);
    // つまみ上げた袴の両脇から帯へ集まるひだ。
    if (!spec.wideObi && d) {
      const c = spec.hakama?.[seed % spec.hakama.length] ?? spec.kimono[seed % spec.kimono.length];
      for (let s of sides)
        for (let t of sides) {
          const folds = [
            [0.155, 0.476, 0.116],
            [0.171, 0.603, 0.093],
            [0.156, 0.726, 0.074],
            [0.144, 0.831, 0.054],
          ];
          for (let j = 0; j < 3; j++) {
            const strip = folds.map(([x, y, z]) => [
              [s * (x - 0.012 * j), y, t * (z + 0.009 * j)],
              [s * (x - 0.016 - 0.012 * j), y + 0.018, t * (z + 0.015 + 0.009 * j)],
            ]);
            m.strip(c, strip);
            m.strip(c, strip.reverse());
          }
        }
    }
    for (const p of m.parts.filter((p) => p.name === 'leg')) {
      const x = p.side * (spec.wideObi ? 0.064 : 0.099),
        z = p.rest;
      m.part('leg', p.side, z);
      m.loft(
        skin,
        [
          [0.09, 0.035, 0.038, x, z],
          [0.175, 0.039, 0.046, x, 0.84 * z],
          [0.307, 0.054, 0.059, x, 0.63 * z],
          [0.465, 0.052, 0.055, x, 0.44 * z],
        ],
        { count: 8 },
      );
    }
    return;
  }
  // 竹の縦桟を黒い縁で束ねる。垂は短い五枚。
  m.loft(
    0x573522,
    [
      [0.837, 0.186, 0.159],
      [1, 0.191, 0.16],
      [1.145, 0.195, 0.153],
    ],
    { count: 14 },
  );
  if (d)
    for (let i = -9; i <= 9; i++) {
      const x = Math.sin(0.157 * i),
        z = Math.cos(0.157 * i);
      m.rod(i % 2 ? 0x985331 : 0x804126, [x * 0.184, 0.85, z * 0.154], [x * 0.191, 1.14, z * 0.154], 0.015, 0.014, 4);
    }
  for (let y of [0.831, 1.124])
    m.loft(
      sumi,
      [
        [y, 0.211, 0.174],
        [y + 0.031, 0.211, 0.174],
      ],
      { count: 12 },
    );
  for (let i = -2; i <= 2; i++) {
    const x = 0.084 * i,
      z = 0.17 - 0.016 * i * i;
    m.loft(
      ai,
      [
        [0.64 + 0.012 * Math.abs(i), 0.055, 0.022, x, z],
        [0.835, 0.049, 0.018, x * 0.89, z - 0.012],
      ],
      { count: 6 },
    );
  }
  if (!spec.rig)
    for (let s of sides) {
      m.part(spec.hands?.[s]?.part || (spec.hands?.[s] ? 'body' : 'arm'), s);
      const h = hands[(s + 1) / 2],
        e = spec.hands?.[s]?.elbow || [s * 0.232, 0.964, 0.048];
      kote(
        m,
        h.map((x, i) => x * 0.36 + e[i] * 0.64),
        h,
      );
    }
}
