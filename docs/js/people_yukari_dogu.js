// 狂言の稽古の道具の形（three.js）: 扇・脇差・台本・鳴子・罠・松葉・縄・茶の道具・竹筒。
//
// 置き方・持たせ方は people_yukari_props.js。手に持つ物は、原点が握る所・+y が親指の側（物の先）・+z が指の先の側（people_yukari_yakusha.js の手の座標と同じ）。
// 床に置く物は、原点が床のまん中・+z が前。長さは m。
import * as THREE from 'three';
import { Parts, node } from './street_props.js';

const TAU = Math.PI * 2,
  BLACK = 0x18130f,
  LACQUER = 0x1c1614,
  GOLD = 0xb88a3c,
  BAMBOO = 0xb9a05c,
  PAPER = 0xe9dfc6,
  WOOD = 0x8a6238,
  STRAW = 0xbda064;
const kit = ({ detail = true, seed = 0 } = {}) => {
  const group = node(),
    m = new Parts(detail, seed);
  return { group, m, d: detail };
};
const done = ({ group, m }, more = {}, opt = {}) => {
  m.add(group, opt);
  return { group, ...more };
};

/** 扇（尺 0.32 m）。set(開き 0〜1)。閉じると細い棒、開くと 128 度。面は、握った手のひらに沿う（局所の yz の面）。 */
export function makeOgi({ detail = true, seed = 0 } = {}) {
  const group = node(),
    n = detail ? 18 : 9, // 面の折り目の数
    R = [0.118, 0.17, 0.225, 0.275, 0.3], // 地紙の、要からの長さ
    PIVOT = -0.035, // 要は、握りの少し下
    ribs = new Parts(detail, seed),
    C = new THREE.Color(),
    tone = [
      [0xe4d3a4, 0xe4d3a4, 0xd9c58e, 0xcbb074, 0x7d3a2c],
      [0xe8e2cf, 0xdcd6bf, 0x8fa3a0, 0xe0d9c4, 0x35506a],
      [0xd8bd78, 0xe2cf9b, 0xe2cf9b, 0x6f7f4b, 0x4d5a34],
    ][seed % 3],
    pos = new THREE.BufferAttribute(new Float32Array((n + 1) * R.length * 3), 3),
    col = [],
    idx = [];
  for (let i = 0; i <= n; i++)
    R.forEach((_, j) => {
      const c = C.setHex(tone[j]),
        k = i % 2 ? 0.86 : 1.04;
      col.push(c.r * k, c.g * k, c.b * k);
      if (i && j) {
        const a = i * R.length + j;
        idx.push(a - R.length - 1, a - 1, a, a - R.length - 1, a, a - R.length);
      }
    });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const leaf = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  leaf.castShadow = leaf.receiveShadow = true;
  leaf.frustumCulled = false;
  group.add(leaf);
  // 親骨 2 本と、中の骨
  const bones = [];
  for (let i = 0; i <= (detail ? 9 : 3); i++) {
    const b = node(group, 0, PIVOT, 0),
      m = new Parts(detail, seed),
      edge = i === 0 || i === (detail ? 9 : 3);
    m.box(edge ? 0x5a3d22 : 0x7a5833, 0, edge ? 0.15 : 0.066, 0, 0.0055, edge ? 0.31 : 0.14, edge ? 0.0125 : 0.008);
    m.add(b);
    bones.push(b);
  }
  ribs.rod(GOLD, [-0.012, PIVOT, 0], [0.012, PIVOT, 0], 0.0045, 0.0045, 6);
  ribs.add(group);
  let was = -1;
  function set(open = 0) {
    if (open === was) return;
    was = open;
    const span = (128 * Math.PI * Math.max(open, 0.012)) / 180,
      zig = 0.006 * (1 - open) + 0.0035;
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * span;
      R.forEach((r, j) => pos.setXYZ(i * R.length + j, (i % 2 ? zig : -zig) * (1.25 - 0.25 * open), PIVOT + r * Math.cos(a), r * Math.sin(a) + (open < 0.1 ? (i % 2 ? 0.0075 : -0.0075) : 0)));
    }
    bones.forEach((b, i) => {
      const u = i / (bones.length - 1) - 0.5;
      b.rotation.x = u * span;
      b.position.x = 0.006 * u;
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  set(0);
  return { group, set };
}
/** 脇差（鞘に納めたまま）。原点は、鞘の口のすぐ下（手で握る所）・+y が柄。全体で 0.62 m。 */
export function makeKogatana({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed }),
    n = detail ? 9 : 5,
    saya = [0x1b1716, 0x3a1d16, 0x22261f][seed % 3],
    wrap = [0x23262e, 0x3a3128, 0x2a2f2a][seed % 3];
  k.m.rod(saya, [0, 0.06, 0], [0, -0.12, 0.004], 0.0165, 0.0165, n);
  k.m.rod(saya, [0, -0.12, 0.004], [0, -0.39, 0.026], 0.0165, 0.0135, n);
  k.m.rod(GOLD, [0, -0.386, 0.0258], [0, -0.4, 0.027], 0.0145, 0.012, n);
  k.m.rod(0x3a3330, [0, 0.06, 0], [0, 0.067, 0], 0.031, 0.031, detail ? 14 : 7);
  k.m.rod(wrap, [0, 0.067, 0], [0, 0.205, -0.004], 0.0145, 0.0138, n);
  if (detail) for (let i = 0; i < 7; i++) k.m.rod(0xb9ad8c, [0, 0.082 + 0.0168 * i, 0], [0, 0.088 + 0.0168 * i, 0], 0.0151, 0.0151, 8);
  k.m.rod(GOLD, [0, 0.203, -0.004], [0, 0.211, -0.004], 0.0148, 0.013, n);
  k.m.line(wrap, [[0.017, 0.01, 0], [0.026, -0.05, 0.01], [0.018, -0.11, 0.004]], 0.0045, 4); // 下緒
  return done(k);
}
/** 積んだ台本（横長でない、和綴じの本）。 */
export function makeDaihon({ detail = true, seed = 0, n = 5 } = {}) {
  const k = kit({ detail, seed }),
    covers = [0x31415a, 0x6d5a36, 0x31415a, 0x4b5a48, 0x5a3b34];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const h = 0.012 + 0.006 * ((i * 7 + seed) % 3),
      a = 0.16 * Math.sin(i * 2.3 + seed),
      from = k.m.positions.length;
    k.m.box(PAPER, 0, y + h / 2, 0, 0.128, h - 0.003, 0.184);
    for (const s of [0, 1]) k.m.box(covers[i % 5], 0, y + (s ? h - 0.001 : 0.001), 0, 0.132, 0.002, 0.19);
    if (i === n - 1) k.m.box(0xe6dcc4, 0.044, y + h + 0.0006, 0.028, 0.026, 0.0008, 0.11); // 題簽
    k.m.transform(from, (x, v, z) => [x * Math.cos(a) + z * Math.sin(a), v, z * Math.cos(a) - x * Math.sin(a)]);
    y += h;
  }
  return done(k);
}
/** 膝に開いた本。原点は、背のまん中の下。+z が、読む人から向こう。 */
export function makeHirakibon({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  for (const s of [-1, 1]) {
    const p = (u, z) => [s * (0.004 + 0.124 * u), 0.012 + 0.012 * Math.sin(Math.PI * u) * (1 - 0.4 * u), z];
    for (let i = 0; i < 4; i++) {
      const a = p(i / 4, -0.09), b = p((i + 1) / 4, -0.09), c = p((i + 1) / 4, 0.09), d = p(i / 4, 0.09);
      if (s > 0) k.m.face(PAPER, d, c, b, a);
      else k.m.face(PAPER, a, b, c, d);
    }
    k.m.box(0x31415a, s * 0.066, 0.004, 0, 0.132, 0.008, 0.188);
    if (detail)
      for (let i = 0; i < 6; i++) {
        // 縦書きの行
        const u = 0.14 + 0.145 * i, q = p(u, 0);
        k.m.box(0x4a443c, q[0], q[1] + 0.0012, 0.006 * (i % 3), 0.0045, 0.0008, 0.142 - 0.02 * ((i * 3) % 4));
      }
  }
  return done(k);
}
/** 鳴子: 竹の先に下げた板と、板に当たる竹の管（壁に立てかけておく）。set() は、置いた向きに合わせて、板を下へ垂らす。原点は、手で握る所・+y が先（座敷の天井が低いので、竿は 1.07 m）。 */
export function makeNaruko({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  k.m.rod(BAMBOO, [0, -0.45, 0], [0, 0.62, 0], 0.0145, 0.0095, detail ? 8 : 5);
  if (detail) for (const y of [-0.32, -0.1, 0.13, 0.36]) k.m.rod(0x9d8446, [0, y, 0], [0, y + 0.008, 0], 0.0152 - 0.004 * (y + 0.32), 0.0152 - 0.004 * (y + 0.32), 8);
  k.m.add(k.group);
  const hang = node(k.group, 0, 0.6, 0),
    board = new Parts(detail, seed);
  board.line(STRAW, [[0, 0, 0], [0, -0.05, 0]], 0.003, 4);
  board.box(0xa98350, 0, -0.12, 0, 0.02, 0.14, 0.19);
  board.add(hang);
  for (const z of [-0.07, -0.0233, 0.0233, 0.07]) for (const x of [-1, 1]) {
    const q = new Parts(detail, seed);
    q.rod(BAMBOO, [x * 0.009, -0.005, 0], [x * 0.009, -0.11, 0], 0.0082, 0.0082, detail ? 7 : 4);
    q.add(node(hang, x * 0.0115, -0.07, z));
  }
  return { group: k.group, set: () => hang.quaternion.copy(k.group.quaternion).invert() };
}
/** 縄。set(点の並び [[x, y, z], …]（置いた物の親の座標）)。 */
export function makeNawa({ detail = true, seed = 0, count = 60, r = 0.0085, color = STRAW } = {}) {
  const group = node(),
    sides = detail ? 5 : 3,
    pos = new THREE.BufferAttribute(new Float32Array((count + 1) * sides * 3), 3).setUsage(THREE.DynamicDrawUsage),
    col = [],
    idx = [],
    c = new THREE.Color(color);
  for (let j = 0; j <= count; j++)
    for (let i = 0; i < sides; i++) {
      const k = 0.78 + 0.3 * ((i + j) % 2);
      col.push(c.r * k, c.g * k, c.b * k);
      if (j) {
        const a = j * sides + i,
          b = j * sides + ((i + 1) % sides);
        idx.push(a - sides, a, b, a - sides, b, b - sides);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);
  void seed;
  const A = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
  return {
    group,
    count,
    set(pts) {
      // 点の並びを、等しい数の節に引き直す
      const S = [0];
      for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
      const L = S.at(-1) || 1,
        at = (u) => {
          const s = u * L;
          let i = 1;
          while (i < S.length - 1 && S[i] < s) i++;
          const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
          return [0, 1, 2].map((n) => pts[i - 1][n] + (pts[i][n] - pts[i - 1][n]) * k);
        },
        P = Array.from({ length: count + 1 }, (_, j) => at(j / count));
      for (let j = 0; j <= count; j++) {
        T.fromArray(P[Math.min(count, j + 1)]).sub(A.fromArray(P[Math.max(0, j - 1)])).normalize();
        U.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0).addScaledVector(T, -(Math.abs(T.y) > 0.9 ? T.x : T.y)).normalize();
        W.crossVectors(T, U);
        for (let i = 0; i < sides; i++) {
          const a = (TAU * i) / sides + 0.9 * j;
          pos.setXYZ(j * sides + i, P[j][0] + r * (U.x * Math.cos(a) + W.x * Math.sin(a)), P[j][1] + r * (U.y * Math.cos(a) + W.y * Math.sin(a)), P[j][2] + r * (U.z * Math.cos(a) + W.z * Math.sin(a)));
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
/** 松葉の束（いぶす道具）。原点は握る所・+y が葉の先。 */
export function makeMatsuba({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  for (let b = 0; b < 3; b++) {
    const a = (b - 1) * 0.28,
      tip = [0.03 * (b - 1), 0.3 + 0.05 * (b === 1), Math.sin(a) * 0.2];
    k.m.rod(0x5a4029, [0, -0.06, 0], tip, 0.009, 0.004, 5);
    const n = detail ? 26 : 9;
    for (let i = 0; i < n; i++) {
      const u = 0.4 + (0.6 * i) / n,
        p = tip.map((v, j) => (j === 1 ? -0.06 + (v + 0.06) * u : v * u)),
        q = i * 2.4 + b,
        r = 0.075;
      k.m.rod(i % 3 ? 0x3f5c34 : 0x557043, p, [p[0] + r * Math.cos(q), p[1] + 0.055, p[2] + r * Math.sin(q)], 0.0022, 0.001, 3);
    }
  }
  return done(k);
}
/** 罠の棒と、棒の先に吊った餌（鼠の油揚げ）。縄の輪は makeNawa で描く。原点は、棒を床に立てた所・+z が餌の側。set({ swing: 餌の揺れ })。 */
export function makeWana({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  k.m.rod(0x7a5a34, [0, 0, 0], [0.0, 0.34, 0.0], 0.011, 0.009, 6);
  k.m.rod(0x7a5a34, [0, 0.33, 0], [0, 0.345, 0.2], 0.008, 0.006, 5);
  k.m.add(k.group);
  const hang = node(k.group, 0, 0.343, 0.19),
    m = new Parts(detail, seed);
  m.line(STRAW, [[0, 0, 0], [0, -0.075, 0]], 0.0025, 4);
  m.oval(0xa9722f, 0, -0.11, 0, 0.022, 0.042, 0.02, 8);
  m.rod(0x8a5a26, [0, -0.145, 0], [0.015, -0.19, 0.015], 0.004, 0.002, 4);
  m.add(hang);
  return { group: k.group, set: ({ swing = 0 } = {}) => hang.rotation.set(0.35 * swing, 0, swing) };
}
/** 銚子（酒を入れた、長い柄の鍋形の器）は使わず、竹筒の酒。原点は握る所・+y が口。 */
export function makeTakezutsu({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  k.m.rod(0x7f8a4a, [0, -0.13, 0], [0, 0.13, 0], 0.036, 0.036, detail ? 12 : 6);
  for (const y of [-0.125, 0.0, 0.122]) k.m.rod(0x5f6a36, [0, y, 0], [0, y + 0.008, 0], 0.0375, 0.0375, detail ? 12 : 6);
  k.m.rod(0x6b4c2c, [0, 0.13, 0], [0, 0.155, 0], 0.013, 0.012, 7);
  k.m.line(STRAW, [[0.036, 0.1, 0], [0.07, 0.17, 0], [0, 0.22, 0], [-0.07, 0.17, 0], [-0.036, 0.1, 0]], 0.0035, 4);
  return done(k);
}
/** 湯のみ。原点は底のまん中（床に置く）。 */
export function makeYunomi({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed }),
    c = [0xc9c2ae, 0x8d8f86, 0xb09a78, 0xd8d2c4][seed % 4];
  k.m.rod(c, [0, 0, 0], [0, 0.058, 0], 0.024, 0.0335, detail ? 12 : 7);
  k.m.rod(0x6e7b3a, [0, 0.05, 0], [0, 0.0585, 0], 0.029, 0.029, detail ? 10 : 6);
  return done(k);
}
/** 盆と土瓶。 */
export function makeBon({ detail = true, seed = 0 } = {}) {
  const k = kit({ detail, seed });
  k.m.rod(0x3a201a, [0, 0, 0], [0, 0.012, 0], 0.17, 0.175, detail ? 20 : 10);
  k.m.rod(0x5a2a20, [0, 0.012, 0], [0, 0.0125, 0], 0.16, 0.16, detail ? 20 : 10);
  k.m.oval(0x4b3b30, -0.05, 0.066, 0, 0.062, 0.05, 0.062, 12);
  k.m.rod(0x4b3b30, [0.0, 0.062, 0], [0.052, 0.098, 0], 0.012, 0.008, 6);
  k.m.rod(0x33281f, [-0.05, 0.112, 0], [-0.05, 0.126, 0], 0.024, 0.01, 8);
  k.m.line(0x7a6236, [[-0.05, 0.1, 0.05], [-0.05, 0.175, 0.035], [-0.05, 0.175, -0.035], [-0.05, 0.1, -0.05]], 0.004, 4);
  return done(k);
}
void BLACK;
