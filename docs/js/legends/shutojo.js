// 金山の種痘所（万延元年〔1860〕。遠山椿吉『長沢理玄』7〜8 頁。docs/research/yukari.md 3 節）の、その場だけの造り。shuto.js の終わりの幕が使う。
//
// 「金山の東端に出城の如き一郭あり（約七反歩許）…長屋の位置は北側にて東西に亙り一棟四五戸其他一二棟なり、東南は広濶なる余地を存せり、
//  …眺望佳絶の東南は入口に属して玄関及勝手口なり、客間座敷並に住居等は悉く北面して」（同書）。
// 町の模型では、その一郭は「御用地畑」（嘉永図）。畑の上に、踏み固めた庭を敷いて、長屋を建てる。
import * as THREE from 'three';

import { clamp01, hash, lerp } from '../legend_core.js';
import { box, shape } from './rigen.js';

const WALL = 0xcdbb98, POST = 0x4a3524, BOARD = 0x75573a, ROOF = 0x7d7568, DARK = 0x1c1713, SHOJI = 0xe9e2cf;

/** 札の字（縦書き）。 */
function fuda(text, w, h, { ground = '#c9ad7c', ink = '#1d1712' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = Math.round((128 * h) / w);
  const g = cv.getContext('2d');
  g.fillStyle = ground;
  g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = 'rgba(70,48,26,.35)';
  for (let i = 0; i < 16; i++) { g.beginPath(); const x = (i + 0.5) * 8 + 3 * Math.sin(i * 2.1); g.moveTo(x, 0); g.bezierCurveTo(x + 4, cv.height * 0.3, x - 4, cv.height * 0.7, x + 2, cv.height); g.stroke(); }
  g.fillStyle = ink;
  const s = Math.min(100, (cv.height * 0.9) / text.length);
  g.font = `700 ${s}px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","Noto Serif JP",serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...text].forEach((ch, i) => g.fillText(ch, 64, cv.height * 0.05 + s * (i + 0.5)));
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map }));
}

/**
 * 長屋 1 棟。原点は、玄関の前の地面・正面は +z・右（正面から見て）が +x。from〜to は、玄関からの左右の端（m）。
 * doors = 玄関の口、kitchen = 勝手口のまん中（無ければ null）。
 */
export function makeNagaya({ from = -14, to = 8, depth = 6.4, door = 0, kitchen = -5.9 } = {}) {
  const g = new THREE.Group(), w = to - from, eave = 2.42, top = 4.15, over = 0.95;
  const open = (x) => (door !== null && Math.abs(x - door) < 1.25) || (kitchen !== null && Math.abs(x - kitchen) < 0.85);
  const body = shape((m) => {
    box(m, 0x8b8272, (from + to) / 2, 0.09, -depth / 2, w + 0.5, 0.18, depth + 0.5); // 土の壇
    box(m, WALL, (from + to) / 2, 1.42, -depth, w, 2.5, 0.12);
    for (const x of [from, to]) {
      box(m, WALL, x, 1.42, -depth / 2, 0.12, 2.5, depth);
      m.strip(WALL, [[[x, 2.6, 0], [x, 2.6, -depth]], [[x, top - 0.08, -depth / 2 + 0.01], [x, top - 0.08, -depth / 2 - 0.01]]]);
    }
    const n = Math.round(w / 1.1), step = w / n;
    for (let i = 0; i <= n; i++) if (!open(from + i * step) || Math.abs(from + i * step - door) > 1.15) box(m, POST, from + i * step, 1.38, 0.02, 0.13, 2.4, 0.13);
    for (let i = 0; i < n; i++) {
      const x = from + (i + 0.5) * step, k = (i * 7 + 3) % 5;
      if (open(x)) continue;
      if (k === 1 || k === 3) { // 障子 2 枚（腰板つき）
        for (const s of [-1, 1]) {
          box(m, BOARD, x + s * step * 0.235, 0.5, 0.0, step * 0.44, 0.62, 0.04);
          box(m, SHOJI, x + s * step * 0.235, 1.45, 0.0, step * 0.44, 1.26, 0.02);
          for (let q = -1; q <= 1; q++) box(m, POST, x + s * step * 0.235 + q * step * 0.13, 1.45, 0.014, 0.014, 1.26, 0.012);
          for (let q = 0; q < 4; q++) box(m, POST, x + s * step * 0.235, 0.98 + q * 0.32, 0.014, step * 0.44, 0.014, 0.012);
        }
      } else {
        box(m, BOARD, x, 0.62, 0, step * 0.88, 0.86, 0.05);
        box(m, WALL, x, 1.72, 0, step * 0.88, 1.36, 0.05);
        if (k === 0) { box(m, DARK, x, 1.75, 0.028, step * 0.6, 0.62, 0.01); for (let q = 0; q < 7; q++) box(m, POST, x - step * 0.27 + q * step * 0.09, 1.75, 0.045, 0.028, 0.66, 0.03); } // 連子窓
      }
    }
    box(m, POST, (from + to) / 2, 2.52, 0.02, w + 0.13, 0.17, 0.15); // 桁
    if (door !== null) { box(m, DARK, door, 1.36, -1.6, 2.4, 2.3, 0.04); box(m, 0x9a7a4e, door, 0.36, -0.9, 2.3, 0.36, 1.3); box(m, BOARD, door, 0.24, 0.18, 1.5, 0.12, 0.42); } // 玄関の奥・上がり口・式台
    if (kitchen !== null) { box(m, DARK, kitchen, 1.36, -1.5, 1.62, 2.3, 0.04); box(m, 0x5d5044, kitchen + 0.35, 0.45, -1.15, 0.8, 0.55, 0.5); m.oval(0x26211d, kitchen + 0.35, 0.76, -1.15, 0.2, 0.12, 0.2, 10); } // 勝手の奥・かまどと釜
  }, { side: THREE.DoubleSide });
  const roof = shape((m) => {
    const x0 = from - 0.7, x1 = to + 0.7, zf = over, zb = -depth - over, zm = -depth / 2, drop = (top - eave) * (over / (depth / 2 + over)) * 0.55;
    const slab = (za, ya, zc, yc) => {
      m.strip(ROOF, [[[x0, ya + 0.1, za], [x1, ya + 0.1, za]], [[x0, yc + 0.1, zc], [x1, yc + 0.1, zc]]]);
      m.strip(0x5b4a38, [[[x0, ya, za], [x1, ya, za]], [[x0, yc, zc], [x1, yc, zc]]]);
      m.strip(0x5e564b, [[[x0, ya, za], [x1, ya, za]], [[x0, ya + 0.1, za], [x1, ya + 0.1, za]]]);
      for (const x of [x0, x1]) m.strip(0x5e564b, [[[x, ya, za], [x, ya + 0.1, za]], [[x, yc, zc], [x, yc + 0.1, zc]]]);
      for (let k = 1; k < 4; k++) { // 押さえの竹と、石
        const u = k / 4, z = lerp(za, zc, u), y = lerp(ya, yc, u) + 0.13;
        m.rod(0x8d7a4e, [x0 + 0.1, y, z], [x1 - 0.1, y, z], 0.03, 0.03, 5);
        for (let i = 0; i < Math.round(w / 1.5); i++) m.oval(i % 3 ? 0x8f8a80 : 0x77736a, x0 + 0.8 + i * 1.5 + 0.5 * hash(i + k * 31), y + 0.06, z, 0.12, 0.075, 0.1, 6);
      }
    };
    slab(zf, eave - drop + 0.1, zm, top);
    slab(zb, eave - drop + 0.1, zm, top);
    box(m, 0x5a5348, (x0 + x1) / 2, top + 0.17, zm, x1 - x0, 0.14, 0.34);
  }, { side: THREE.DoubleSide });
  g.add(body, roof);
  for (const o of [body, roof]) o.receiveShadow = true;
  if (door !== null) {
    const f = fuda('牛痘會所', 0.34, 1.36), b = shape((m) => box(m, 0x5a4027, 0, 0, -0.02, 0.4, 1.42, 0.035));
    f.position.set(door + 1.42, 1.62, 0.125);
    b.position.set(door + 1.42, 1.62, 0.115);
    g.add(b, f);
  }
  return g;
}

/** 踏み固めた庭。畑の畝を隠す厚み LIFT で敷く。area = [x0, y0, x1, y1]（局所）。lay(ground) で、地面にそわせる。 */
export function makeNiwa([x0, y0, x1, y1], thick) {
  const nx = Math.round(x1 - x0), ny = Math.round(y1 - y0), pos = new Float32Array((nx + 1) * (ny + 1) * 3), col = new Float32Array(pos.length), idx = [], c = new THREE.Color();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, v = 0.92 + 0.13 * hash(i * 3.1 + j * 17.7) - 0.05 * hash(i * 0.7 + 9);
    c.setHex(0xab9a7a).multiplyScalar(v);
    c.toArray(col, k * 3);
    if (i < nx && j < ny) idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.ghost = true;
  let laid = null;
  const flat = new Float32Array((nx + 1) * (ny + 1)), at = (i, j) => flat[Math.min(ny, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))];
  /** 庭の厚み: まん中は thick、縁の 1.4 m で、地面の下へ下がる。 */
  const lift = (x, y) => { const e = Math.min(x - x0, x1 - x, y - y0, y1 - y); return thick * clamp01((e - 0.2) / 1.2); };
  return {
    mesh, lift,
    /** 庭の上の面の高さ。庭の外は null。 */
    top(x, y) {
      if (!laid || x <= x0 || x >= x1 || y <= y0 || y >= y1) return null;
      const u = x - x0, v = y - y0, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b) + lift(x, y);
    },
    lay(ground) {
      if (laid === ground) return;
      laid = ground;
      const raw = (i, j) => ground.z(x0 + Math.min(nx, Math.max(0, i)), y0 + Math.min(ny, Math.max(0, j)));
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let q = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) q += raw(i + a, j + b); flat[j * (nx + 1) + i] = q / 49; }
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const k = (j * (nx + 1) + i) * 3, x = x0 + i, y = y0 + j, edge = Math.min(i, j, nx - i, ny - j) === 0;
        pos[k] = -x; pos[k + 1] = at(i, j) + (edge ? -0.3 : lift(x, y)); pos[k + 2] = y;
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

/** 遠くの富士。原点は麓のまん中・正面は +z。高さ 1 の形なので、scale で大きさを決める。霞の色に溶ける。 */
export function makeFuji() {
  const n = 40, pos = [], col = [], idx = [], c = new THREE.Color();
  const prof = (u) => { const a = Math.abs(u); return a < 0.085 ? 1 - 0.035 * Math.sin((u + 0.085) * 55) : Math.max(0, (1 - ((a - 0.085) / 0.915) ** 0.62)); }; // 稜線: 頂は少し平らで、裾は長く引く
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, h = prof(u), snow = Math.max(0, 0.62 + 0.05 * Math.sin(i * 2.7) + 0.03 * Math.sin(i * 5.3));
    for (const [y, hex, a] of [[0, 0xaebfd0, 0], [h * 0.34, 0x9fb3c9, 0.55], [Math.min(h, snow), 0x8ba3bf, 0.92], [Math.max(Math.min(h, snow), Math.min(h, snow + 0.02)), h > snow ? 0xf2f5f8 : 0x8ba3bf, 0.95], [h, h > snow ? 0xf7f9fb : 0x8ba3bf, 0.95]]) {
      pos.push(u * 2.05, y, 0);
      c.setHex(hex);
      col.push(c.r, c.g, c.b, a);
    }
    if (i < n) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  mesh.renderOrder = -1;
  mesh.userData.ghost = true;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * 桃の林（花ざかり）。原点から見て、向き yaw（度）の左右 half 度・近さ r0〜r1 m の、扇の形の土地に、低い木を n 本。原点は [x, y]（局所）。
 * 町の模型は、田の先を水の色で終えているので、林の足もとの土地も、いっしょに敷く。
 */
export function makeMomo({ x, y, yaw, half = 46, r0 = 205, r1 = 300, n = 420 }) {
  const RAD = Math.PI / 180, polar = (r, a) => [x + r * Math.sin((yaw + a) * RAD), y + r * Math.cos((yaw + a) * RAD)];
  const crown = shape((m) => {
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? 1.05 + 0.3 * hash(i) : 0; m.oval([0xeaa6bc, 0xf3bfce, 0xe093ac][i % 3], r * Math.cos(a), 1.5 + 0.3 * hash(i + 5) + (i ? 0 : 0.45), r * Math.sin(a), 1.15, 0.72, 1.15, 6); }
    m.rod(0x5a4636, [0, -0.3, 0], [0.05, 1.3, 0], 0.13, 0.08, 4);
  }, { detail: false });
  const g = new THREE.Group(), trees = new THREE.InstancedMesh(crown.geometry, crown.material, n), o = new THREE.Object3D();
  const land = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: 0x93a35c, side: THREE.DoubleSide })), idx = [], SEG = 40;
  land.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 4 * 3), 3));
  for (let i = 0; i < SEG; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
  land.geometry.setIndex(idx);
  for (const q of [trees, land]) { q.frustumCulled = false; q.userData.ghost = true; g.add(q); }
  let laid = -1;
  return {
    group: g,
    /** z = 林の地面の高さ（世界の座標）。 */
    lay(c, z) {
      const v = c.world.version ?? 0;
      if (laid === v) return;
      laid = v;
      const pos = land.geometry.attributes.position;
      for (let i = 0; i <= SEG; i++) for (let k = 0; k < 4; k++) {
        const a = -half * 1.12 + (2.24 * half * i) / SEG, end = Math.min(i, SEG - i) < 1, [wx, wy] = c.at(...polar([r0 - 16 - 5 * hash(i), r0 - 9 - 5 * hash(i), r1 + 12, r1 + 40][k], a));
        pos.setXYZ(i * 4 + k, wx, z + (k === 0 || k === 3 || end ? -1.2 : 0), -wy);
      }
      pos.needsUpdate = true;
      land.geometry.computeVertexNormals();
      for (let i = 0; i < n; i++) {
        const [wx, wy] = c.at(...polar(r0 + (r1 - r0) * hash(i * 3.3 + 5), half * (2 * hash(i * 1.7) - 1)));
        o.position.set(wx, z, -wy);
        o.rotation.y = hash(i) * 6.28;
        o.scale.setScalar(1.25 + 0.75 * hash(i + 40));
        o.updateMatrix();
        trees.setMatrixAt(i, o.matrix);
      }
      trees.instanceMatrix.needsUpdate = true;
    },
  };
}
