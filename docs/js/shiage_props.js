// 人の手と道具の原点は各呼び出し元に合わせる。寸法は m。

const signs = [-1, 1],
  tau = Math.PI * 2;
const brass = 0xb08a4a,
  iron = 0x413936;

// 隣り合う断面だけを結ぶ。閉じた継ぎ目には蓋を入れない。
function join(m, color, a, b, closed = true) {
  for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % a.length;
    m.face(Array.isArray(color) ? color[i] : color, a[i], a[j], b[j], b[i]);
  }
}
const ring = (n, point) => Array.from({ length: n }, (_, i) => point(Math.cos((tau * i) / n), Math.sin((tau * i) / n), i));

// 柄巻の交点を少し浮かせ、間から鮫皮をのぞかせる。
export function hilt(m, seed, short = false) {
  const z = short ? -0.006 : 0.055,
    end = short ? -0.13 : -0.2,
    r = short ? 0.0155 : 0.0165,
    guard = short ? 0.03 : 0.037,
    ito = seed % 2 ? 0x3a2f2a : 0x23262e,
    at = (t) => [0, t * (short ? 0.002 : 0.004), z + t * (end - z)];
  m.rod(iron, at(0), [0, 0, z + 0.006], guard, guard, 16);
  m.rod(brass, [0, 0, z - 0.002], at(0), r + 0.004, r + 0.004, 10);
  m.rod(ito, at(0), at(1), r, r - 0.001, 8);
  m.rod(iron, at(0), at(0.05), r + 0.001, r + 0.001, 10);
  m.rod(iron, at(1), [0, short ? 0.002 : 0.0045, short ? -0.14 : -0.212], r + 0.001, r, 10);
  const n = short ? 5 : 10;
  for (const s of signs) {
    for (let i = 0; i < n; i++) {
      const t = 0.075 + (0.88 * (i + 0.5)) / n,
        [, y, w] = at(t),
        p = (u, v) => [s * (r - 0.001 * t + 0.0004 - 0.0028 * Math.abs(u)), y + 0.0065 * u, w + 0.008 * v];
      m.face(i === (s > 0 ? 2 : n - 2) ? brass : 0xe1d6b7, p(0, -1), p(1, 0), p(0, 1), p(-1, 0));
      for (const d of signs) {
        const q = (u, v) => [s * (r - 0.001 * t + 0.001 - 0.004 * Math.abs(u)), y + 0.011 * u, w + d * (0.011 - 0.008 * Math.abs(u) + v)];
        m.face(i % 2 ? 0x504745 : 0x414149, q(0, 0), q(d, 0), q(d, 0.002), q(0, 0.002));
      }
    }
    m.rod(brass, [s * 0.024, 0, z + 0.006], [s * 0.024, 0, z + 0.0066], 0.003, 0.003, 5);
  }
}

export function blade(m) {
  // 峰・鎬・平地・刃文。横手から先では刃を一気に峰へ寄せる。
  const steps = [...Array.from({ length: 21 }, (_, i) => (i === 11 ? 0.5 : (0.94 * i) / 20)), 0.965, 0.985];
  for (const s of signs) {
    let prev;
    for (const [i, t] of steps.entries()) {
      const w = 0.0145 - 0.003 * t,
        y = 0.056 * t * (t - 1),
        k = Math.max(0, (t - 0.94) / 0.06) ** 2,
        p = (x, h) => [s * x * (1 - 0.28 * t) * (1 - k), y + w * (h + (1 - h) * k), 0.062 + 0.6 * t],
        row = [p(0, 1), p(0.0026, 0.86), p(0.0034, 0.28), p(0.0012, -0.62 + 0.09 * Math.sin(i * 2)), p(0, -1)],
        colors = t > 0.94 ? [0xa8b6bc, 0x8b9ba2, 0xdce4e7, 0xf4f5f1] : [0xc4ccd0, 0x8598a4, 0xbfcbd2, 0xf1f4f2];
      if (prev) join(m, colors, prev, row, false);
      prev = row;
    }
    for (let i = 0; i < 4; i++) m.face(i === 3 ? 0xffffff : 0xdce4e7, prev[i], prev[i + 1], [0, 0.0115, 0.662]);
  }
  m.rod(brass, [0, 0, 0.061], [0, -0.001, 0.08], 0.0165, 0.0155, 6);
}

export function scabbard(m, seed, short = false) {
  const color = [0x1b1716, 0x3a1d18, 0x26282c][seed % 3],
    len = short ? 0.42 : 0.63,
    y = (t) => (short ? 0.004 * t : 0.056 * t * (t - 1)),
    section = (t, extra = 0) =>
      ring(10, (a, b) => {
        const r = (short ? 0.018 : 0.0205) - 0.003 * t + extra;
        return [a * r * 0.86, y(t) + b * r, len * t];
      });
  for (let i = 0; i < 10; i++) join(m, color, section(i / 10), section((i + 1) / 10));
  for (const t of [0, 1]) {
    const d = t ? -1 : 1,
      a = section(t, 0.001),
      b = section(t + 0.025 * d, 0.001);
    join(m, t ? iron : 0x8a7a5a, a, b);
    join(m, brass, b, section(t + 0.03 * d, 0.0005));
    if (t) for (let i = 1; i < 9; i++) m.face(iron, a[0], a[i], a[i + 1]);
    else {
      const rim = section(0, -0.005);
      join(m, brass, a, rim);
      join(m, 0x161415, rim, section(0.045, -0.005));
    }
  }
  const z = len / 7,
    h = y(1 / 7);
  m.box(iron, 0.02, h, z, 0.014, 0.014, 0.026);
  // 帯に差した姿では +y が下。栗形を通った緒を二つの輪に結ぶ。
  for (const s of signs) {
    const c = s > 0 ? 0x734c5b : 0x563448;
    m.line(
      c,
      [
        [0.022, h, z],
        [0.034, h + 0.016, z + 0.029 * s],
        [0.036, h + 0.028, z + 0.023 * s],
        [0.031, h + 0.021, z],
      ],
      0.0045,
      4,
    );
    const a = short ? 0.094 : 0.2;
    // 組紐の幅を保ちながら、少しねじって垂らす。
    let prev;
    for (let i = 0; i <= 9; i++) {
      const t = i / 9,
        w = t * (short ? 0.055 : 0.073),
        angle = 1.5 * t * s;
      const row = ring(4, (u, v) => [
        0.031 + 0.009 * Math.sin(t * 4) + 0.006 * t * s + 0.003 * u * Math.cos(angle) - 0.006 * v * Math.sin(angle),
        h + 0.021 + (a - 0.021) * t,
        z + w + s * (0.034 * Math.sin(1.4 * t) + 0.012 * t) + 0.003 * u * Math.sin(angle) + 0.006 * v * Math.cos(angle),
      ]);
      if (prev) join(m, i === 9 ? 0x976a60 : c, prev, row);
      prev = row;
    }
    m.face(0x976a60, ...prev);
  }
  m.rod(0x936672, [0.034, h + 0.011, z], [0.034, h + 0.029, z], 0.009, 0.008, 6);
}

// at の第2引数が木の軸。割り面の縁を動かさず、木口の内側で年輪を偏らせる。
export function timber(m, at, r, tall, seed, split = false, stump = false) {
  const n = m.detail ? (stump ? 14 : split ? 6 : 8) : split ? 4 : 6,
    bark = [0x684833, 0x513723, 0x795538, 0x63412c],
    rim = (i, e, k = 1) => {
      const a = ((Math.PI * i) / n) * (split ? 1 : 2),
        radius = r * (stump && e > 0 ? 0.88 : 1);
      return at(radius * k * Math.sin(a), e * tall, radius * (k * Math.cos(a) + (0.09 + 0.08 * Math.sin(seed)) * (1 - k)));
    };
  for (let i = 0; i < n; i++) {
    const a = rim(i, -1),
      b = rim(i + 1, -1),
      c = rim(i + 1, 1),
      d = rim(i, 1);
    m.face(bark[(seed + i) % 4], a, b, c, d);
    if (m.detail && (!split || i % 2)) {
      const mix = (p, q, t) => p.map((v, j) => v + (q[j] - v) * t),
        flake = (u, v) => {
          const p = mix(mix(a, b, u), mix(d, c, u), v);
          return mix(p, at(0, tall * (2 * v - 1), 0), -0.016);
        };
      m.face(i % 3 ? 0x493022 : 0x976d43, flake(0.15, 0.05), flake(0.29, 0.18), flake(0.43, 0.77 + 0.2 * m.rand()));
    }
    for (const e of signs) {
      let k = 1;
      if (m.detail && (!stump || e > 0))
        for (const [l, color] of [
          [0.91, 0x8f623e],
          [0.63, 0xdbb783],
          [0.54, 0xb18655],
        ]) {
          m.face(color, rim(i, e, k), rim(i + 1, e, k), rim(i + 1, e, l), rim(i, e, l));
          k = l;
        }
      m.face(m.detail ? 0xc59965 : 0xc9a06a, rim(i, e, k), rim(i + 1, e, k), rim(0, e, 0));
    }
  }
  if (split) {
    m.face(0xd9b47b, at(0, -tall, -r), at(0, -tall, r), at(0, tall, r), at(0, tall, -r));
    if (m.detail)
      for (let i = 0; i < 4; i++) {
        const z = r * (i - 1.6) * 0.44,
          e = i % 2 ? -1 : 1;
        m.face(
          i % 3 ? 0xb98450 : 0xf3d29a,
          at(-0.0003, e * tall, z),
          at(-0.002, e * tall * 0.86, z + 0.006),
          at(-0.0004, -e * tall * m.rand(), z + 0.009),
        );
      }
  }
}

export function pack(m, wood, cord) {
  const gold = 0xb69856;
  for (const s of signs) {
    const x = s * 0.13;
    for (const y of [0.17, 0.48]) {
      m.box(iron, s * 0.174, y, 0.15, 0.059, 0.031, 0.008);
      for (const u of [0.154, 0.191]) m.rod(gold, [s * u, y, 0.154], [s * u, y, 0.158], 0.004, 0.003, 5);
      m.box(wood, x, y, -0.15, 0.052, 0.046, 0.025);
    }
    for (const z of [-0.12, 0.12]) m.box(iron, s * 0.19, 0.013, z, 0.038, 0.019, 0.038);
    m.box(iron, s * 0.024, 0.34, 0.149, 0.038, 0.044, 0.008);
    m.rod(gold, [s * 0.022, 0.34, 0.15], [s * 0.022, 0.34, 0.166], 0.007, 0.006, 6);
    m.line(
      0x845333,
      [
        [x, 0.17, -0.16],
        [x, 0.28, -0.18],
        [x, 0.48, -0.16],
      ],
      0.014,
      5,
    );
    m.line(
      cord,
      [
        [x, 0.086, -0.14],
        [x, 0.086, 0.15],
        [x, 0.6, 0.166],
        [x, 0.636, 0.16],
        [x, 0.7, 0.043],
        [x, 0.721, 0],
        [x, 0.7, -0.043],
        [x, 0.636, -0.16],
        [x, 0.086, -0.14],
      ],
      0.009,
      5,
    );
    m.line(
      cord,
      [
        [0, 0.5, 0.168],
        [0.065 * s, 0.531, 0.182],
        [0.071 * s, 0.509, 0.181],
        [0, 0.5, 0.17],
        [0.042 * s, 0.425, 0.167],
      ],
      0.006,
      4,
    );
    m.rod(0x91381e, [0.042 * s, 0.425, 0.167], [0.045 * s, 0.389, 0.169], 0.005, 0.013, 6);
    // 端面の渦巻き
    const spiral = Array.from({ length: 22 }, (_, i) => [0.201 * s, 0.67 + 0.002 * i * Math.cos(i * 0.72), 0.002 * i * Math.sin(i * 0.72)]);
    join(
      m,
      0x917749,
      spiral,
      spiral.map(([x, y, z]) => [x, 0.67 + (y - 0.67) * 0.86, z * 0.86]),
      false,
    );
  }
  m.box(cord, 0, 0.5, 0.16, 0.42, 0.017, 0.008);
  m.box(0xca6b36, 0, 0.5, 0.176, 0.027, 0.031, 0.019);
}

// 閉じた輪を三角断面でつなぐ。鐶は頭の輪をまたいで奥行き方向に垂れる。
function hoop(m, c, n, point) {
  const rows = ring(n, (a, b) => ring(3, (u, v) => point(a, b, u, v)));
  rows.forEach((row, i) => join(m, c, row, rows[(i + 1) % n]));
}
export function finial(m, r, metal) {
  hoop(m, metal, 24, (a, b, u, v) => [(0.062 + 0.007 * u) * a, 1.635 + (0.078 + 0.007 * u) * b, 0.007 * v]);
  for (const s of signs)
    for (const t of [-0.81, -0.46, -0.1]) {
      const x = s * 0.062 * Math.cos(t),
        y = 0.035 + 0.078 * Math.sin(t);
      hoop(r, 0xc1a360, 10, (a, b, u, v) => [x + 0.0035 * v + s * 0.006 * b, y - 0.015 + (0.023 + 0.0035 * u) * a, (0.022 + 0.0035 * u) * b]);
    }
  m.rod(iron, [0, 1.552, 0], [0, 1.717, 0], 0.006, 0.004, 6);
  for (let i = 0; i < 3; i++) {
    const y = 1.593 + i * 0.027;
    m.rod(metal, [0, y, 0], [0, y + 0.018, 0], 0.03 - i * 0.004, 0.008, 8);
  }
  for (const y of [0.053, 0.77, 0.789, 1.48, 1.55, 1.709]) m.rod(y === 0.77 ? iron : metal, [0, y, 0], [0, y + 0.009, 0], 0.016, 0.016, 6);
}

export function folds(m, s, cover, paper) {
  // 小口の谷を引っ込め、左右交互に紙を折り返す。
  for (let i = 0; i < 8; i++) {
    const y = -0.004 + i * 0.0015;
    for (const d of signs) {
      const p = (a, b) => [s * (0.004 + 0.092 * a), y + 0.0015 * b, d * (0.12 - 0.002 * ((i + b) % 2))];
      m.face(i % 2 ? paper : 0xc4ac87, p(0, 0), p(1, 0), p(1, 1), p(0, 1));
      const q = (a, b) => [s * (0.05 + d * (0.046 - 0.002 * ((i + b) % 2))), y + 0.0015 * b, 0.119 * a];
      m.face(i % 2 ? 0xe1d1ac : paper, q(-1, 0), q(1, 0), q(1, 1), q(-1, 1));
    }
  }
  m.box(paper, s * 0.05, 0.0075, 0, 0.092, 0.001, 0.24);
  for (const z of [-0.123, 0.123]) m.box(cover, s * 0.052, -0.0038, z, 0.098, 0.001, 0.002);
  if (s > 0) m.box(0xe5cfa1, 0.077, -0.0104, 0.05, 0.022, 0.001, 0.116);
  // 墨の濃淡だけを置く。実在の経文は写さない。
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 14; j++) {
      const x = s * (0.016 + 0.017 * i),
        z = 0.092 - 0.014 * j;
      if (i === 4 && j > 8) break;
      const ink = m.rand() < 0.25 ? 0x64594e : 0x353337;
      const mark = (u, v) => [x + u * 0.001, 0.0083, z + v * 0.001];
      const tilt = 3 * m.rand() - 1.5,
        base = m.rand() * 6 - 3,
        lean = 5 * m.rand() - 2.5;
      m.face(ink, mark(-4, base + 1), mark(3, base + tilt), mark(4, base - 1), mark(-3, base - 0.5));
      m.face(ink, mark(lean - 1, 5), mark(lean + 1, 4), mark(-tilt, -5), mark(-tilt - 1, -4));
      m.face(ink, mark(-3, 4), mark(-1, base), mark(-5, lean - 2));
      m.face(ink, mark(0, base - 1), mark(2, tilt), mark(4, -4 + lean), mark(3, -4 + lean));
    }
}

export function tools(m, wood) {
  for (const s of signs) {
    for (const y of [0.109, 0.209]) {
      m.box(0x604123, 0, y, s * 0.135, 0.56, 0.003, 0.001);
      m.box(0x604123, s * 0.28, y, 0, 0.001, 0.003, 0.27);
    }
    m.box(iron, s * 0.2, 0.16, 0, 0.022, 0.304, 0.276);
    for (const d of signs) {
      for (const y of [0.033, 0.16, 0.285]) m.rod(0x968061, [s * 0.2, y, d * 0.138], [s * 0.2, y, d * 0.141], 0.0045, 0.0035, 5);
      m.box(iron, s * 0.267, 0.32, d * 0.15, 0.064, 0.025, 0.003);
    }
    for (let i = 0; i < 12; i++) {
      const y = 0.022 + 0.023 * i,
        x = 0.3 * m.rand() - 0.24;
      m.face(i % 2 ? wood : 0x775633, [x, y, 0.1355 * s], [x + 0.102, y + 0.003, 0.1355 * s], [x + 0.19, y, 0.1355 * s]);
    }
  }
  m.box(iron, 0, 0.28, 0.14, 0.036, 0.077, 0.008);
  m.rod(brass, [0, 0.264, 0.144], [0, 0.264, 0.154], 0.008, 0.008, 6);
  // 物差しと鋸は、蓋の上ではなく、うしろの面に、紐で留める（蓋には腰を掛ける）。上に寝かせた形を、うしろへ起こす
  const back = ([x, y, z]) => [x, z + 0.17, -(y - 0.333) - 0.1365],
    lay = (color, x, y, z, w, h, d) => m.box(color, ...back([x, y, z]), w, d, h),
    rod = (color, q, r, ...more) => m.rod(color, back(q), back(r), ...more),
    face = (color, ...q) => m.face(color, ...q.map(back));
  lay(0xbe925a, 0.02, 0.337, -0.093, 0.42, 0.008, 0.036);
  for (let i = 0; i <= 40; i++) {
    const l = i % 5 ? 0.009 : 0.022;
    lay(iron, -0.18 + 0.01 * i, 0.3412, -0.076 - l / 2, 0.001, 0.0005, l);
  }
  rod(0x5a4030, [-0.254, 0.346, 0.086], [-0.05, 0.346, 0.086], 0.013, 0.011, 8);
  rod(brass, [-0.065, 0.346, 0.086], [-0.05, 0.346, 0.086], 0.012, 0.012, 8);
  const p = (x, z) => [x, 0.344 - 0.033 * x, z];
  face(0x7f8383, p(-0.05, 0.081), p(0.25, 0.047), p(0.25, 0.116), p(-0.05, 0.094));
  for (let i = 0; i < 28; i++) {
    const x = -0.03 + i * 0.01,
      z = 0.094 + ((x + 0.05) * 0.022) / 0.3;
    face(0xb7bab6, p(x, z - 0.001), p(x + 0.01, z), p(x + 0.003, z + 0.006));
  }
  for (const x of [-0.12, 0.13]) m.box(0x8a4a2c, x, 0.17, -0.1635, 0.009, 0.27, 0.003);
}

export function staff(m) {
  const rows = [
    [0, 0.016],
    [0.004, 0.0185],
    [0.045, 0.0185],
    [0.05, 0.016],
    [0.36, 0.0157],
    [0.65, 0.016],
    [1.36, 0.016],
    [1.73, 0.014],
    [1.735, 0.0175],
    [1.776, 0.0175],
    [1.78, 0.015],
  ];
  let last;
  for (const [i, [y, r]] of rows.entries()) {
    const row = ring(10, (a, b) => [a * r, y, b * r]);
    if (last) join(m, i <= 3 || i >= 8 ? (i === 2 || i === 9 ? 0x39393b : 0x5d5b57) : row.map((_, j) => [0x785638, 0x876141, 0x745437][j % 3]), last, row);
    if (i === 0 || i === 10) for (let j = 1; j < 9; j++) m.face(iron, row[0], row[j], row[j + 1]);
    last = row;
  }
  for (const y of [0.024, 1.755])
    for (const s of signs) {
      m.rod(0x938374, [s * 0.016, y, 0], [s * 0.02, y, 0], 0.004, 0.0025, 6);
      m.rod(0x938374, [0, y, s * 0.016], [0, y, s * 0.02], 0.004, 0.0025, 6);
    }
}

export function beads(m) {
  const n = m.detail ? 22 : 8,
    sides = m.detail ? 7 : 3,
    p = (i) => [0.052 * Math.sin((tau * i) / n), -0.115 + 0.13 * Math.cos((tau * i) / n), 0.012];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = p(i),
      main = i === n / 2,
      r = main ? 0.013 : 0.0085,
      color = main ? 0xb08a5a : i % 4 ? 0x502f23 : 0x693f2e,
      // 正面に丸い輪郭を残し、隣り合う面は頂点を共有して陰をつなぐ。
      row = ring(sides, (a, b) => m.vertex([x + a * r, y + b * r, z], color, 0.92 + 0.12 * b));
    for (const s of signs) {
      const tip = m.vertex([x, y, z + s * r], color);
      for (let j = 0; j < sides; j++) m.indices.push(tip, row[j], row[(j + s + sides) % sides]);
    }
    const [u, v] = p(i + 1);
    m.face(0xb18a52, [x - 0.0017, y, z], [x + 0.0017, y, z], [u + 0.0017, v, z], [u - 0.0017, v, z]);
  }
  for (const s of signs) {
    const a = [0, -0.245, 0.012],
      b = [s * 0.009, -0.271, 0.012],
      c = [s * 0.014, -0.315, 0.012];
    if (!m.detail) {
      m.face(0xc9b38a, a, [c[0] - 0.009, c[1], c[2]], [c[0] + 0.009, c[1], c[2]]);
      continue;
    }
    m.rod(0x916542, a, b, 0.003, 0.005, 3);
    m.rod(0xc9b38a, b, c, 0.005, 0.009, 5);
  }
}

export function towel(m, color) {
  const rows = m.detail ? [0, 0.18, 0.46, 0.7, 0.84, 0.865, 0.9, 0.95, 1] : [0, 0.5, 1];
  for (const s of signs) {
    const line = (t) =>
      Array.from({ length: m.detail ? 10 : 3 }, (_, j) => {
        const u = j / (m.detail ? 9 : 2);
        return [
          s * (0.012 + 0.018 * t + 0.008 * Math.sin(u * 17 + s * t * 2) * Math.sqrt(t)),
          -0.17 * t + 0.005 * t * Math.sin(u * 12 + s),
          (2 * u - 1) * (0.03 + 0.03 * Math.sqrt(t)),
        ];
      });
    for (let i = 1; i < rows.length; i++) join(m, i === 5 || i === 7 ? 0x485874 : color, line(rows[i - 1]), line(rows[i]), false);
  }
  m.oval(color, 0, 0.004, 0, 0.026, 0.02, 0.036, 6);
}

export function rag(m) {
  m.box(0x8d8f8a, 0, 0, 0, 0.17, 0.014, 0.12);
  if (!m.detail) return m.box(0x7c7f7a, 0.02, 0.01, 0.01, 0.13, 0.008, 0.09);
  const surface = (u, v, lift = 0) => [0.02 + 0.065 * u, 0.014 + lift + 0.003 * Math.sin(10 * u + 2 * v) + 0.0017 * Math.cos(6 * v - u), 0.01 + 0.045 * v],
    row = (v) => Array.from({ length: 13 }, (_, i) => surface(i / 6 - 1, v));
  for (let i = 0; i < 6; i++) join(m, 0x858880, row(i / 3 - 1), row((i + 1) / 3 - 1), false);
  for (const s of signs) {
    for (const edge of [row(s), Array.from({ length: 7 }, (_, i) => surface(s, i / 3 - 1))])
      join(
        m,
        0x727671,
        edge,
        edge.map(([x, , z]) => [x, 0.006, z]),
        false,
      );
    for (let i = 0; i < 18; i++) {
      const t = -0.91 + 0.1 * i;
      for (const v of [() => s * 0.86, (u) => s * u * 0.9]) {
        const p = (a, b) => surface(t + a, v(t + a) + b, 0.001);
        m.face(0xd7cfb5, p(0, 0), p(0.065, 0), p(0.065, 0.03), p(0, 0.03));
      }
    }
  }
}

export function lash(m, x, i) {
  const dx = i % 2 ? 0.006 : -0.006;
  for (const s of signs) {
    m.face(0x553820, [x - 0.009, 0.08, s * 0.044], [x, 0.12, s * 0.045], [x + dx, 0.78, 0.008 + s * 0.04]);
    const y = s > 0 ? 0.86 : 0.45,
      z = s * 0.084;
    const belt = (t) => ring(6, (a, b) => [x + 0.054 * a, y + 0.014 * t + 0.022 * a, s * (0.024 + 0.074 * b)]);
    join(m, 0xac8b52, belt(-1), belt(1));
    for (const d of signs)
      m.face(
        0xd2b072,
        [x - 0.044, y + d * 0.039, z],
        [x + 0.044, y - d * 0.039, z],
        [x + 0.044, y - d * 0.039 + 0.013, z],
        [x - 0.044, y + d * 0.039 + 0.013, z],
      );
    m.rod(0x927245, [x - 0.012, y - 0.01, z], [x + 0.012, y + 0.02, z], 0.016, 0.012, 3);
  }
  m.face(0x3d2b20, [x + dx, 0.961, 0.044], [x + dx + 0.008, 0.961, 0.043], [x + dx, 0.961, -0.009]);
}
