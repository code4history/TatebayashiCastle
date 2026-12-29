// 伝説の演出に出る生き物（金の亀・白い狐・竜・狸）の形。町の人・馬と同じ作り（figure_mesh.js の断面と楕円体を、頂点の色でまとめる）で、
// 部位ごとに別のメッシュにして、関節の所で動かす。前は +z、足もとが原点、長さは m。
// 史実の物ではなく演出（見どころの説明にそう書く）。形・色は実物に近い釣り合いを目指した想像で、資料の裏づけはない。
import * as THREE from 'three';

import { FigureMesh } from './figure_mesh.js';

/** 作り方（FigureMesh を受け取る関数）から、頂点の色のメッシュを作る。 */
function part(build, emissive = 0x000000, ei = 0, metal = false) {
  const m = new FigureMesh(true);
  build(m);
  const options = { vertexColors: true, emissive, emissiveIntensity: ei };
  const mat = metal
    ? new THREE.MeshPhongMaterial({ ...options, specular: 0x62421a, shininess: 27 })
    : new THREE.MeshLambertMaterial(options);
  const mesh = new THREE.Mesh(m.geometry(), mat);
  mesh.castShadow = true;
  return mesh;
}
const pivot = (x, y, z, ...kids) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(...kids);
  return g;
};
// 造形時の座標で作った部品を、動かす支点の座標に戻して取り付ける。
// あごだけは負の x 回転で下に開くよう、親子で半回転を打ち消す。
function attach(parent, mesh, x, y, z, jaw = false) {
  mesh.position.set(-x,-y,-z);
  const joint = pivot(x,y,z,mesh);
  parent.add(joint);
  if (!jaw) return joint;
  joint.rotation.y = Math.PI;
  const moving = pivot(0,0,0,mesh);
  moving.rotation.y = Math.PI;
  joint.add(moving);
  return moving;
}

const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => THREE.MathUtils.smoothstep(x, 0, 1);
// 曲がる芯に沿って楕円断面を運ぶ。各段は [x,y,z,横半径,厚み,明度,色]。
// 直前の横軸を次の断面に投影して、曲がり目でも毛束や角をねじらない。
function sweep(m, color, rows, n = 8) {
  const points = rows.map(row => new THREE.Vector3().fromArray(row));
  const side = new THREE.Vector3(1, 0, 0);
  const start = m.positions.length / 3;
  rows.forEach(([, , , w, h = w, light = 1, tint = color], i) => {
    const axis = new THREE.Vector3().subVectors(points[i + 1] ?? points[i], points[i - 1] ?? points[i]).normalize();
    side.addScaledVector(axis, -side.dot(axis));
    if (side.lengthSq() < 1e-6) side.set(0, 1, 0).cross(axis);
    side.normalize();
    const up = new THREE.Vector3().crossVectors(axis, side);
    for (let j = 0; j < n; j++) {
      const a = 2 * Math.PI * j / n;
      const v = points[i].clone().addScaledVector(side, w * Math.cos(a)).addScaledVector(up, h * Math.sin(a));
      const k = m.vertex(v.toArray(), tint, light * (1 + 0.17 * Math.sin(a)));
      const next = j + 1 === n ? k + 1 - n : k + 1;
      if (i) m.indices.push(k - n, next - n, k, k, next - n, next);
    }
  });
  const end = start + n * (rows.length - 1);
  for (let j = 2; j < n; j++) m.indices.push(start, start + j, start + j - 1, end, end + j - 1, end + j);
}

// ================================================================ 金の亀
const SHELL = { y0: 0.095 };
const bronze = 0x99682b;

export function makeTurtle() {
  const g = new THREE.Group();
  const shell = part((m) => {
    m.loft(0x62411b, [[0.043, 0.12, 0.19], [0.063, 0.218, 0.275], [0.085, 0.248, 0.31],
      [0.096, 0.249, 0.312], [0.105, 0.231, 0.285], [0.141, 0.206, 0.26], [0.19, 0.16, 0.2], [0.22, 0.075, 0.09]], { count: 40 });
    // 背の五列を左右で共有。背筋の両側で境をずらし、六角の椎甲板を作る。
    // 緯度と経度で各板を割り、縁から中心へ彫りの段を重ねる。
    function plate(poly, tint) {
      const average = i => poly.reduce((sum, p) => sum + p[i], 0) / poly.length;
      const cx = average(0), cz = average(1);
      const n = poly.length * 4;
      for (const [scale, lift, light] of [[1, 0, 0.38], [0.95, 0.005, 1.32], [0.84, 0.008, 0.88],
        [0.68, 0.01, 1.14], [0.6, 0.009, 0.8], [0.51, 0.012, 1.1], [0.05, 0.016, 1.22]]) {
        for (let j = 0; j < n; j++) {
          const p = poly[j >> 2], q = poly[((j >> 2) + 1) % poly.length];
          const a = lerp(cx, lerp(p[0], q[0], j % 4 / 4), scale);
          const b = lerp(cz, lerp(p[1], q[1], j % 4 / 4), scale);
          const r = Math.cos(b);
          const k = m.vertex([0.237 * r * Math.sin(a), 0.095+(0.135 + lift)*r * Math.cos(a), 0.3 * Math.sin(b)], tint, light);
          const l = j === n - 1 ? k + 1 - n : k + 1;
          if (scale < 1) m.indices.push(k - n, k, l - n, l - n, k, l);
          if (scale === 0.05 && j >= 2) m.indices.push(k - j, k, k - 1);
        }
      }
    }
    for (let i = 0; i<5; i++) {
      const z = (i - 2)*0.52, lo = z - 0.26, hi = z + 0.26;
      plate([[-0.32, lo], [0.32, lo], [0.46, z], [0.32, hi], [-0.32, hi], [-0.46, z]], 0xbe903d);
      for (const s of [-1, 1]) {
        const edge = [[0.32, lo], [1.28, lo], [1.28, hi], [0.32, hi], [0.46, z]];
        const side = edge.map(([x, y]) => [s * x, y]);
        plate(s<0 ? side.reverse() : side, i%2 ? 0xa87b32 : 0xb28539);
      }
    }
    // 縁甲板は外へ張り出し、下へ折り返す。
    for (let i = 0; i<26; i++) {
      for (const [row, [r, y, v]] of [[0.91, 0.15, 0.55], [0.99, 0.118, 1], [1.065, 0.101, 1.4], [1.055, 0.083, 0.73], [0.97, 0.07, 0.45]].entries()) {
        for (let j = 0; j <= 5; j++) {
          const a = (i + j/5)*Math.PI/13;
          const rim = j === 0 || j === 5;
          const k = m.vertex([0.235 * r * Math.sin(a), y-(rim ? 0.004 : 0), 0.3 * r * Math.cos(a)], 0xba8939, v*(rim ? 0.52 : 1));
          if (j && row) m.indices.push(k - 7, k - 1, k, k - 7, k, k - 6);
        }
      }
    }
  }, 0x2b1b04, 0.5, true);
  g.add(shell);
  const head = part((m) => {
    const neck = [[0, 0.124, -0.09, 0.047]];
    for (let i = 0; i<6; i++) {
      const y = 0.134 + i * 0.004, z = -0.01 + i * 0.019;
      neck.push([0, y, z, 0.039, 0.038, 0.58], [0, y + 0.002, z + 0.008, 0.042, 0.04, 1.22]);
    }
    sweep(m, bronze, [...neck, [0, 0.164, 0.113, 0.046, 0.042], [0, 0.168, 0.143, 0.045, 0.039],
      [0, 0.163, 0.178, 0.033, 0.025], [0, 0.152, 0.201, 0.012, 0.011, 0.7]], 16);
    for (const s of [-1, 1]) {
      m.oval(0xe1ae54, s * 0.039, 0.18, 0.15, 0.01, 0.012, 0.014);
      m.oval(0x271809, s * 0.045, 0.18, 0.153, 0.006, 0.008, 0.009);
      m.line(0x402812, [[s * 0.04, 0.151, 0.15], [s * 0.032, 0.15, 0.177], [s * 0.01, 0.146, 0.199]], 0.002);
    }
  }, 0x2b1b04, 0.3, true);
  const headG = pivot(0, 0, 0.2, head);
  g.add(headG);
  const legMesh = (front, s) => part(m => {
    const z = front ? 1 : -1;
    sweep(m, bronze, [[-s * 0.045, 0, 0, 0.047], [0, -0.031, z * 0.027, 0.044], [s * 0.026, -0.07, z * 0.043, 0.032],
      [s * 0.037, -0.087, z * 0.061, 0.044, 0.021], [s * 0.044, -0.091, z * 0.08, 0.046, 0.014]], 12);
    for (let i = -1.5; i <= 1.5; i++) {
      const x = s*(0.044 + i * 0.021);
      sweep(m, 0xb98a3e, [[x, -0.09, z * 0.068, 0.012], [x + s * 0.01, -0.089, z * 0.098, 0.012],
        [x + s*(0.018 + i * 0.005), -0.096, z*(0.125 - i * i * 0.006), 0.002, 0.003, 1.4]], 7);
    }
  }, 0x2b1b04, 0.25, true);
  const legs = [];
  for (const [sx, sz, front] of [[1, 1, true], [-1, 1, true], [1, -1, false], [-1, -1, false]]) {
    const L = pivot(sx * (front ? 0.178 : 0.168), SHELL.y0 + 0.012, sz * (front ? 0.15 : 0.17), legMesh(front, sx));
    L.rotation.z = -sx * 0.1;
    g.add(L);
    legs.push({ g: L, sx, sz });
  }
  const tail = part((m) => m.rod(bronze, [0, 0.09, -0.29], [0, 0.07, -0.4], 0.026, 0.004, 6), 0x2b1b04, 0.25, true);
  g.add(tail);
  // きらめき（控えめ）
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,236,170,0.9)');
  gr.addColorStop(0.3, 'rgba(240,200,110,0.35)');
  gr.addColorStop(1, 'rgba(240,190,80,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 64, 64);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.position.set(0, 0.3, 0);
  g.add(glow);
  g.scale.setScalar(1.8);
  const mats = [shell, head].map((m) => m.material);
  return {
    group: g,
    /** st は kameStep の返り値（walking・shine）。 */
    update(st, ms) {
      const ph = ms / 640;
      for (const { g: L, sx, sz } of legs) {
        // 対角の足が一緒に出る（前右と後左・前左と後右）
        const side = sx * sz > 0 ? 1 : -1;
        const swing = st.walking ? Math.sin(ph + (side > 0 ? 0 : Math.PI)) * 0.55 : 0;
        L.rotation.x = swing;
        L.position.y = SHELL.y0 + 0.01 + (st.walking ? Math.max(0, Math.cos(ph + (side > 0 ? 0 : Math.PI))) * 0.004 : 0);
      }
      // 首: 歩く間は伸ばして左右に振り、止まると少し引く（出て・入る）
      const ext = st.walking ? 1 : 0.55;
      headG.position.z = lerp(0.02, 0.2, ext) + (st.walking ? 0.02 * Math.sin(ph) : 0);
      headG.rotation.y = st.walking ? 0.28 * Math.sin(ph) : 0.1 * Math.sin(ms / 1500);
      headG.position.y = st.walking ? 0.004 * Math.sin(ph * 2) : 0;
      g.rotation.z = st.walking ? 0.03 * Math.sin(ph) : 0;
      glow.material.opacity = 0.12 + 0.35 * st.shine;
      glow.scale.setScalar(0.5 + 0.5 * st.shine);
      for (const m of mats) m.emissiveIntensity = 0.2 + 0.5 * st.shine;
      shell.material.emissiveIntensity = 0.25 + 0.6 * st.shine;
    },
  };
}

// ================================================================ 白狐
const FOX = { fur: 0xe9e4d6, dark: 0x463c34, nose: 0x241d19, ear: 0xad7762 };

export function makeFox() {
  const g = new THREE.Group();
  const body = part(m => {
    sweep(m, FOX.fur, [
      [0, 0.31, -0.295, 0.04, 0.048, 0.75], [0, 0.293, -0.245, 0.09, 0.1], [0, 0.295, -0.17, 0.103, 0.115],
      [0, 0.306, -0.083, 0.088, 0.092], [0, 0.31, 0.015, 0.087, 0.101], [0, 0.309, 0.118, 0.101, 0.126],
      [0, 0.325, 0.186, 0.098, 0.122], [0, 0.37, 0.237, 0.076, 0.093], [0, 0.424, 0.285, 0.063, 0.072],
      [0, 0.462, 0.325, 0.059, 0.062], [0, 0.469, 0.36, 0.066, 0.061], [0, 0.466, 0.398, 0.055, 0.047],
      [0, 0.451, 0.432, 0.034, 0.031], [0, 0.442, 0.475, 0.021, 0.02], [0, 0.443, 0.5, 0.014, 0.012],
    ], 18);
    m.oval(FOX.nose, 0, 0.445, 0.502, 0.016, 0.011, 0.012);
    for (const s of [-1, 1]) {
      // 耳の内側に赤み、目尻と頬毛には流れを付ける。
      sweep(m, FOX.nose, [[s * 0.029, 0.467, 0.428, 0.002], [s * 0.043, 0.476, 0.418, 0.007, 0.006],
        [s * 0.054, 0.486, 0.399, 0.004], [s * 0.059, 0.492, 0.39, 0.001]], 7);
      m.oval(0x986326, s * 0.044, 0.477, 0.422, 0.004, 0.004, 0.003, 6);
      for (let i = 0; i<3; i++) {
        const y = 0.472 - i * 0.016;
        sweep(m, FOX.fur, [[s * 0.041, y, 0.386, 0.017], [s * 0.057, y - 0.005, 0.354, 0.021, 0.014],
          [s*(0.088 - 0.006 * i), y - 0.015, 0.308 - i * 0.008, 0.001, 0.001, 0.72]], 7);
        sweep(m, FOX.fur, [[s * 0.04, 0.383 - i * 0.031, 0.258 - i * 0.018, 0.031],
          [s * 0.064, 0.34 - i * 0.034, 0.236 - i * 0.018, 0.026, 0.023], [s * 0.073, 0.294 - i * 0.036, 0.192 - i * 0.016, 0.001, 0.001, 0.69]], 7);
      }
    }
  }, 0x4a463a, 0.35);
  g.add(body);
  g.userData.ears = [-1,1].map(s => attach(body,part(m => {
      m.loft(FOX.fur, [[0.486, 0.034, 0.029, s * 0.041, 0.351], [0.525, 0.032, 0.021, s * 0.047, 0.341],
        [0.563, 0.018, 0.012, s * 0.058, 0.333], [0.604, 0.002, 0.003, s * 0.067, 0.327, 0.65]], { count: 12 });
      m.loft(FOX.ear, [[0.508, 0.017, 0.006, s * 0.046, 0.374], [0.526, 0.022, 0.006, s * 0.049, 0.36],
        [0.585, 0.002, 0.002, s * 0.062, 0.336]], { count: 8 });
  },0x4a463a,0.35),s*0.041,0.489,0.351));
  g.userData.jaw = attach(body,part(m => {
    sweep(m,FOX.fur,[[0,0.434,0.407,0.031,0.014],[0,0.426,0.455,0.023,0.012],
      [0,0.429,0.491,0.013,0.007]],10);
    for (const s of [-1,1]) {
      m.line(FOX.dark, [[s * 0.016, 0.435, 0.493], [s * 0.025, 0.431, 0.464], [s * 0.036, 0.435, 0.426]], 0.0016, 4);
    }
  },0x4a463a,0.35),0,0.435,0.407,true);
  const legMesh = front => part(m => {
    sweep(m, FOX.fur, [[0, front ? 0.062 : 0.04, 0, 0.025, 0.029], [0, 0.018, 0, 0.045, 0.057],
      [0, -0.065, front ? -0.01 : 0.037, 0.034, 0.041], [0, -0.135, front ? -0.012 : -0.025, 0.021, 0.024, 0.84],
      [0, -0.177, front ? 0 : -0.042, 0.017, 0.021, 0.7], [0, -0.226, 0, 0.016, 0.019, 1, FOX.dark]], 10);
  }, 0x4a463a, 0.3);
  const pawMesh = () => part(m => {
    sweep(m, FOX.dark, [[0, -0.214, -0.004, 0.016, 0.017],
      [0, -0.246, 0.014, 0.024, 0.021, 1, FOX.dark], [0, -0.253, 0.046, 0.026, 0.016, 1, FOX.dark],
      [0, -0.255, 0.062, 0.016, 0.012, 1, FOX.dark]], 10);
  }, 0x4a463a, 0.3);
  const legs = [];
  for (const [sx, z, front] of [[1, 0.17, true], [-1, 0.17, true], [1, -0.17, false], [-1, -0.17, false]]) {
    const L = pivot(sx * 0.062, 0.27, z, legMesh(front));
    const paw = pivot(0, -0.226, 0, pawMesh());
    paw.children[0].position.y = 0.226;
    L.add(paw);
    g.add(L);
    legs.push({ g: L, sx, front, z, paw });
  }
  const tail = pivot(0, 0.33, -0.245, part(m => {
    sweep(m, FOX.fur, [[0, 0, 0, 0.046, 0.05, 0.65], [0, -0.01, -0.088, 0.064, 0.069, 0.74],
      [0, -0.011, -0.159, 0.095, 0.091, 0.82], [0, 0.009, -0.254, 0.112, 0.117, 0.95],
      [0, 0.055, -0.342, 0.111, 0.128], [0, 0.121, -0.419, 0.094, 0.11],
      [0, 0.21, -0.465, 0.066, 0.081, 1.12], [0, 0.276, -0.509, 0.041, 0.043, 1.14]], 18);
    for (let j = 0; j<9; j++) {
      const a = j * 2 * Math.PI/9, x = Math.cos(a), y = Math.sin(a);
      sweep(m, FOX.fur, [[x * 0.062, y * 0.06, -0.13, 0.018], [x * 0.093, 0.02 + y * 0.099, -0.263 + y * 0.04, 0.025, 0.023],
        [x * 0.091, 0.08 + y * 0.098, -0.37 + y * 0.078, 0.019, 0.024], [x * 0.087, 0.163 + y * 0.076, -0.453 + y * 0.058, 0.001, 0.001, 0.8]], 6);
    }
  }, 0x5a563c, 0.4));
  g.add(tail);
  // 先端そのものを原点にして、火の粉を取り付けられるようにする。
  g.userData.tailTip = attach(tail,part(m => {
    sweep(m,FOX.fur,[[0,0.254,-0.489,0.043,0.047,1.12],[0,0.279,-0.512,0.04,0.043,1.14],
      [0,0.319,-0.591,0.002,0.002,1.18]],18);
  },0x5a563c,0.4),0,0.319,-0.591);
  // 元の尾と同数の輪・毛束で、地面に沿って左右へしなる二つの姿を一度だけ作る。
  const tip = g.userData.tailTip, tipRest = tip.position.clone();
  const hairs = [tail.children[0],tip.children[0]];
  for (const sign of [-1,1]) {
    const curve = (z,y,w,h=w) => [sign*0.115*Math.sin(z*5)*z,y,-z,w,h];
    const m = new FigureMesh(true);
    sweep(m,FOX.fur,[curve(0,0,0.046),curve(0.12,-0.021,0.078),curve(0.24,-0.072,0.107),
      curve(0.39,-0.145,0.136,0.129),curve(0.54,-0.193,0.141,0.13),curve(0.68,-0.221,0.123,0.108),
      curve(0.8,-0.255,0.086,0.072),curve(0.9,-0.284,0.052,0.045)],18);
    for (let j=0;j<9;j++) {
      const a = j*2*Math.PI/9;
      sweep(m,FOX.fur,[[0.23,-0.07,0.081,0.018],[0.39,-0.145,0.111,0.027],
        [0.56,-0.2,0.107,0.021],[0.73,-0.228,0.096,0.001]].map(([z,y,r,w])=>{
        const row=curve(z,y+r*Math.sin(a),w);
        row[0]+=r*Math.cos(a);
        return row;
      }),6);
    }
    const end = new FigureMesh(true);
    sweep(end,FOX.fur,[curve(0.875,-0.277,0.055,0.05),curve(0.91,-0.287,0.048,0.042),
      curve(1,-0.327,0.002)],18);
    // 末端の支点を移しても、毛束が本体から離れないよう局所座標へ戻す。
    const delta = new THREE.Vector3().fromArray(curve(1,-0.327,0)).sub(tipRest);
    end.transform(0,(x,y,z)=>[x-delta.x,y-delta.y,z-delta.z]);
    [m,end].forEach((shape,i)=>{
      const geo=hairs[i].geometry, target=shape.geometry();
      for (const key of ['position','normal']) (geo.morphAttributes[key] ??= []).push(target.attributes[key]);
    });
  }
  for (const mesh of hairs) mesh.updateMorphTargets();
  return {
    group: g,
    /** running: 走っている。sit: 座る（0〜1）。trail: 尾を曳く割合。 */
    update({ running, sit=0, trail=0 }, ms) {
      const ph = ms / 110;
      legs.forEach(({ g: L, sx, front, z, paw }) => {
        const a = running ? Math.sin(ph + (front ? 0 : Math.PI * 0.8) + (sx > 0 ? 0 : Math.PI * 0.45)) * 0.85 : 0;
        L.rotation.x = lerp(a, front ? 0 : -0.9, sit);
        paw.rotation.x = front ? 0 : 0.9 * sit;
        L.position.y = lerp(0.27, front ? 0.27 : 0.184, sit);
        L.position.z = z - sit * (front ? 0.105 : 0.053);
      });
      body.rotation.x = running ? Math.sin(ph * 2) * 0.035 : -sit * 0.35;
      body.position.y = running ? Math.abs(Math.sin(ph)) * 0.025 : -sit * 0.08;
      tail.position.set(0, 0.33 - 0.176 * sit, -0.245 - 0.092 * sit);
      tail.rotation.x = lerp(0.5 + (running ? Math.sin(ph * 0.5) * 0.12 : 0), 0.15, sit);
      tail.rotation.y = running ? Math.sin(ph * 0.5) * 0.18 : Math.sin(ms / 900) * 0.15;
      const k=THREE.MathUtils.clamp(trail,0,1), wave=Math.sin(ph*0.69);
      for (const mesh of hairs) {
        mesh.morphTargetInfluences[0]=k*(1-wave)/2;
        mesh.morphTargetInfluences[1]=k*(1+wave)/2;
      }
      tail.rotation.x*=1-k;
      tail.scale.y=lerp(1,tail.position.y/0.33,k);
      tip.position.set(k*wave*0.115*Math.sin(5),lerp(tipRest.y,-0.327,k),lerp(tipRest.z,-1,k));
    },
  };
}

// ================================================================ 竜
const DR = { back: 0x2f6f68, jade: 0x4f9a8a, dark: 0x23494f, belly: 0xe2d4a2, horn: 0xe6dcae, gold: 0xe0b84a, tooth: 0xf1ecdc };
const RINGS = 72, SIDES = 14;

/** 竜。curve(u, ph) = 尾（0）から頭（1）への、体の線。bare: true なら、髭とたてがみと目の無い頭にする（景の側で、動く物を付ける。legends/ryu.js）。legsAt = 後ろ脚と前脚の付く所（0〜1）。
 * smooth: true なら、体が真上を向く所でも、背の向きがねじれない（尾から頭へ、背の向きを運びながら、少しずつ真上へ戻す）。 */
export function makeDragon(curve, { bare = false, legsAt = [0.3, 0.62], smooth: carried = false } = {}) {
  const g = new THREE.Group();
  // 腹から背へ半周ずつ鏡写しにして継ぎ目を閉じる。鱗と腹板は一度だけ描く。
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 64;
  const ctx = tile.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  for (let row = -1; row <= 3; row++) {
    for(const [dy,width,color] of [[0,5,'#696c61'],[3,2,'#faf4db']]) {
      const y = row * 32 + dy;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 76 + Math.abs(row%2)*18; x<280; x += 36) {
        ctx.lineTo(x, y);
        ctx.quadraticCurveTo(x + 18, y - 34, x + 36, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  const scales = new THREE.CanvasTexture(tile);
  scales.wrapT = THREE.RepeatWrapping;
  const pos = new Float32Array(RINGS * SIDES * 3);
  const col = [], uv = [], idx = [];
  const geo = new THREE.BufferGeometry();
  for (let i = 0; i<RINGS; i++) {
    for (let j = 0; j<SIDES; j++) {
      const h = Math.min(j, SIDES - j);
      const c = new THREE.Color(h<3 ? DR.belly : h<5 ? DR.jade : DR.back);
      col.push(...c.multiplyScalar(0.79 + 0.18 * i/RINGS).toArray());
      uv.push(h/7, i * 0.38);
      if (!i) continue;
      const a = i * SIDES + j, b = i * SIDES+(j + 1)%SIDES;
      idx.push(a - SIDES, b - SIDES, a, b - SIDES, b, a);
    }
  }
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const body = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: scales, vertexColors: true, emissive: 0x0c2a30, emissiveIntensity: 0.45 }));
  body.castShadow = true;
  body.frustumCulled = false;
  g.add(body);
  const head = part(m => {
    sweep(m, DR.jade, [[0, 0, -0.35, 0.125], [0, 0.01, -0.22, 0.219, 0.2], [0, 0.024, 0, 0.275, 0.22],
      [0, 0.02, 0.207, 0.24, 0.179], [0, 0.016, 0.315, 0.179, 0.126], [0, -0.008, 0.49, 0.139, 0.082],
      [0, 0.016, 0.643, 0.174, 0.098], [0, 0.04, 0.729, 0.189, 0.116], [0, 0.023, 0.812, 0.137, 0.077]], 16);
    for (const s of [-1, 1]) {
      const lock = (color, rows, n = 7) => sweep(m, color, rows.map(([x, ...rest]) => [x * s, ...rest]), n);
      m.oval(DR.dark, s * 0.098, 0.103, 0.768, 0.045, 0.029, 0.047);
      m.oval(0x181914, s * 0.097, 0.12, 0.782, 0.029, 0.02, 0.032);
      m.oval(DR.dark, s * 0.189, 0.083, 0.271, 0.085, 0.073, 0.082, 10);
      if (!bare) m.oval(DR.gold, s * 0.209, 0.092, 0.306, 0.061, 0.05, 0.06, 10);
      if (!bare) m.oval(0x201407, s * 0.229, 0.093, 0.338, 0.03, 0.041, 0.029);
      if (!bare) m.oval(DR.tooth, s * 0.234, 0.112, 0.361, 0.009, 0.01, 0.009, 6);
      lock(0xc09b52, [[0.079, 0.089, 0.389, 0.019], [0.172, 0.139, 0.33, 0.041], [0.254, 0.184, 0.227, 0.05],
        [0.306, 0.232, 0.098, 0.03], [0.336, 0.312, 0.065, 0.002]]);
      lock(DR.horn, [[0.126, 0.142, -0.08, 0.061], [0.152, 0.288, -0.165, 0.048], [0.21, 0.389, -0.304, 0.036],
        [0.19, 0.478, -0.45, 0.023], [0.226, 0.586, -0.536, 0.002]], 10);
      lock(DR.horn, [[0.165, 0.317, -0.198, 0.037], [0.265, 0.412, -0.213, 0.023], [0.303, 0.56, -0.17, 0.002]]);
      lock(DR.horn, [[0.207, 0.389, -0.31, 0.031], [0.303, 0.42, -0.388, 0.021], [0.367, 0.49, -0.408, 0.002]]);
      if (!bare) for (let i = 0; i<5; i++) {
        const y = 0.17 - i * 0.077;
        lock(i%2 ? DR.back : DR.dark, [[0.166, y, 0.121, 0.079], [0.276, y + 0.041, -0.027, 0.087, 0.067],
          [0.339, y + 0.016, -0.197, 0.062, 0.074], [0.342, y + 0.06, -0.359, 0.034],
          [0.417, y + 0.158 - i * 0.051, -0.476 - i * 0.03, 0.002]]);
      }
      // 髭は緩い弧を描き、先だけを上に返す。
      const whisker = new THREE.CatmullRomCurve3([
        [0.153, 0.006, 0.696], [0.481, 0.044, 0.91], [0.665, -0.052, 0.931],
        [0.743, -0.248, 0.893], [0.726, -0.45, 0.814], [0.752, -0.613, 0.696],
        [0.841, -0.714, 0.631], [0.95, -0.706, 0.666], [0.99, -0.633, 0.724],
      ].map(p => new THREE.Vector3(...p)));
      if (!bare) lock(DR.belly, whisker.getPoints(28).map((p, i) => [...p.toArray(), lerp(0.023, 0.002, i / 28)]));
      for (let i = 0; i<4; i++) {
        const z = 0.39 + i * 0.108, len = i === 3 ? 0.167 : 0.078;
        lock(DR.tooth, [[0.114, -0.042, z, 0.028], [0.12, -0.064 - len * 0.45, z + 0.016, 0.019], [0.113, -0.06 - len, z - 0.014, 0.001]]);
      }
    }
    if (!bare) for (let i = -2; i <= 2; i++) {
      const x = i * 0.072;
      sweep(m, DR.dark, [[x, 0.156, 0.048, 0.066], [x, 0.266, -0.14, 0.073], [x, 0.25, -0.309, 0.061],
        [x, 0.309, -0.453, 0.037], [x, 0.432 - 0.041 * Math.abs(i), -0.61, 0.003]]);
    }
  }, 0x10343a, 0.29);
  g.add(head);
  const jaw = attach(head,part(m => {
    sweep(m, DR.belly, [[0, -0.098, 0.117, 0.152, 0.094], [0, -0.156, 0.304, 0.146, 0.073],
      [0, -0.208, 0.493, 0.119, 0.052], [0, -0.246, 0.669, 0.139, 0.047], [0, -0.224, 0.77, 0.109, 0.038]], 12);
    sweep(m, 0x77362c, [[0, -0.108, 0.195, 0.134, 0.055], [0, -0.135, 0.367, 0.113, 0.048],
      [0, -0.167, 0.535, 0.096, 0.034], [0, -0.194, 0.687, 0.061, 0.017]], 10);
    for (const s of [-1,1]) {
      const lock = (color, rows) => sweep(m,color,rows.map(([x,...rest])=>[x*s,...rest]),7);
      lock(0xc29d51, [[0.051, -0.239, 0.655, 0.044], [0.077, -0.316, 0.56, 0.033], [0.06, -0.392, 0.469, 0.022],
        [0.111, -0.456, 0.327, 0.002]]);
    }
  },0x10343a,0.29),0,-0.098,0.117,true);
  g.userData.jaw = jaw;
  const tail = part(m => {
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.086;
      sweep(m, i%2 ? DR.jade : DR.back, [[0, 0, 0.096, 0.066], [0, y * 0.55, -0.068, 0.062],
        [0, y, -0.209, 0.036, 0.052], [0, y * 1.12 + 0.095, -0.445 + 0.045 * Math.abs(i), 0.002]]);
    }
  });
  g.add(tail);
  const legMesh = () => part(m => {
    sweep(m, DR.jade, [[0, 0, 0, 0.124], [0, -0.145, -0.063, 0.108], [0, -0.245, -0.139, 0.085],
      [0, -0.36, -0.066, 0.074], [0, -0.451, 0.084, 0.057], [0, -0.474, 0.158, 0.098, 0.064]], 10);
    for (let i = -1; i <= 1; i++) {
      sweep(m, DR.jade, [[i * 0.051, -0.461, 0.137, 0.042], [i * 0.095, -0.47, 0.241, 0.032],
        [i * 0.116, -0.506, 0.31, 0.027, 0.027, 1, DR.horn], [i * 0.118, -0.58, 0.321, 0.012, 0.012, 1, DR.horn],
        [i * 0.108, -0.61, 0.286, 0.001, 0.001, 1, DR.horn]], 7);
    }
  }, 0x10343a, 0.4);
  const legs = [];
  for (const [s, sd] of legsAt.flatMap((q) => [[q, 1], [q, -1]])) {
    const L = legMesh();
    g.add(L);
    legs.push({ L, s, sd });
  }
  // 背びれ
  const finMat = new THREE.MeshLambertMaterial({ color: DR.dark, emissive: 0x10343a, emissiveIntensity: 0.5 });
  const finGeo = new THREE.ConeGeometry(0.07, 0.32, 5);
  const fins = [];
  for (let i = 0; i < 26; i++) {
    const f = new THREE.Mesh(finGeo, finMat);
    g.add(f);
    fins.push(f);
  }
  const A = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const ups = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const centers = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const tans = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const radius = (u) => 0.05 + 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.1)), 0.65) * (0.23 + 0.77 * smooth(u * 9));
  return {
    group: g, jaw, head, body,
    update(k, ms) {
      g.visible = k > 0.01;
      if (!g.visible) return;
      const ph = ms / 1700;
      const kk = Math.max(0.01, k);
      for (let i = 0; i < RINGS; i++) {
        const u = i / (RINGS - 1);
        centers[i].copy(curve(u, ph)).multiplyScalar(k);
        T.copy(curve(Math.min(1, u + 0.01), ph)).sub(curve(Math.max(0, u - 0.01), ph)).normalize();
        tans[i].copy(T);
        N.set(0, 1, 0).cross(T);
        if (N.lengthSq() < 1e-4) N.set(1, 0, 0);
        N.normalize();
        B.copy(T).cross(N).normalize();
        if (carried) {
          const flat = Math.hypot(T.x, T.z); // 1 = 寝ている・0 = 真上を向く
          if (i) { Q.copy(ups[i - 1]).addScaledVector(T, -ups[i - 1].dot(T)).normalize(); B.lerp(Q, 1 - 0.3 * smooth((flat - 0.3) / 0.5)).addScaledVector(T, -B.dot(T)).normalize(); }
          N.crossVectors(B, T).normalize();
        }
        ups[i].copy(B);
        const r = radius(u) * kk;

        for (let j = 0; j < SIDES; j++) {
          const a = (j / SIDES - 0.25) * Math.PI * 2;
          const sn = Math.sin(a);
          A.copy(centers[i]).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, sn * r * 0.95);
          const o = (i * SIDES + j) * 3;
          pos[o] = A.x; pos[o + 1] = A.y; pos[o + 2] = A.z;
        }
      }
      geo.attributes.position.needsUpdate = true;
      tail.position.copy(centers[0]);
      tail.scale.setScalar(kk);
      tail.quaternion.setFromRotationMatrix(basis.makeBasis(N.crossVectors(ups[0], tans[0]), ups[0], tans[0]));
      geo.computeVertexNormals();
      // 頭は先端に、曲線の向きへ
      const hp = curve(1, ph), hq = curve(0.97, ph);
      head.position.copy(hp).multiplyScalar(k);
      Q.copy(hp).sub(hq).normalize();
      // 向き: 前（+z）が曲線の向き、上は、なるべく真上
      N.set(0, 1, 0).cross(Q);
      if (N.lengthSq() < 1e-4) N.set(1, 0, 0);
      N.normalize();
      B.copy(Q).cross(N).normalize();
      head.quaternion.setFromRotationMatrix(basis.makeBasis(N, B, Q));
      head.scale.setScalar(kk * 1.55);
      legs.forEach(({ L, s, sd }) => {
        const i = Math.round(s * (RINGS - 1));
        const r = radius(s) * kk;
        L.visible = true;
        // 胴の側面から、少し開いてぶら下がる
        L.position.copy(centers[i]).addScaledVector(carried ? N.crossVectors(ups[i], tans[i]) : N.set(0, 1, 0).cross(tans[i]).normalize(), sd * r * 0.9).addScaledVector(ups[i], -r * 0.2);
        L.scale.setScalar(kk * 1.2);
        L.rotation.set(0, Math.atan2(tans[i].x, tans[i].z), sd * 0.35);
      });
      fins.forEach((f, n) => {
        const u = 0.3 + 0.68 * (n / (fins.length - 1));
        const i = Math.min(RINGS - 1, Math.round(u * (RINGS - 1)));
        const r = radius(u) * kk;
        f.position.copy(centers[i]).addScaledVector(ups[i], r * 0.95);
        T.copy(ups[i]).addScaledVector(tans[i], -0.55).normalize();
        f.quaternion.setFromUnitVectors(A.set(0, 1, 0), T);
        f.scale.setScalar(kk * (0.6 + 0.6 * Math.sin(Math.PI * u)));
      });
    },
  };
}

// ================================================================ 狸（応声寺の守鶴。札の文は「ムジナ」。見た目は狸）
const TAN = { fur: 0x8a7556, dark: 0x2c2620, belly: 0xd9ccaa, mask: 0x25201a, nose: 0x15110d };

/** 狸の頭（首の付け根が y 0.86、顔は +z。耳の先まで 1.17）。 */
export function tanukiHead(m) {
  sweep(m, TAN.fur, [[0, 0.928, -0.156, 0.075, 0.073], [0, 0.964, -0.09, 0.16, 0.133],
    [0, 0.956, 0.012, 0.201, 0.158], [0, 0.952, 0.094, 0.184, 0.142], [0, 0.945, 0.155, 0.136, 0.108],
    [0, 0.925, 0.2, 0.081, 0.069, 1, TAN.belly], [0, 0.915, 0.254, 0.052, 0.041, 1, TAN.belly],
    [0, 0.922, 0.276, 0.03, 0.026, 1, TAN.belly]], 18);
  m.oval(TAN.nose, 0, 0.936, 0.272, 0.036, 0.024, 0.026, 10);
  for (const s of [-1, 1]) {
    // 目の下から頬へ広がる黒い毛。
    sweep(m, TAN.mask, [[s * 0.032, 0.963, 0.214, 0.012], [s * 0.075, 0.963, 0.186, 0.048, 0.041],
      [s * 0.121, 0.949, 0.165, 0.046, 0.055], [s * 0.164, 0.92, 0.127, 0.035, 0.042], [s * 0.211, 0.883, 0.08, 0.002]], 10);
    sweep(m, TAN.belly, [[s * 0.039, 1.01, 0.18, 0.009], [s * 0.094, 1.023, 0.147, 0.025, 0.02],
      [s * 0.149, 1.009, 0.117, 0.025, 0.02], [s * 0.185, 0.977, 0.09, 0.002]], 8);
    m.oval(0x895831, s * 0.082, 0.973, 0.213, 0.021, 0.019, 0.016);
    m.oval(TAN.nose, s * 0.082, 0.975, 0.224, 0.015, 0.014, 0.009);
    m.oval(0xffedd0, s * 0.078, 0.98, 0.232, 0.004, 0.004, 0.003, 5);
    for (let i = 0; i<3; i++) {
      const y = 0.951 - i * 0.033;
      sweep(m, i === 0 ? TAN.fur : 0xb9a17a, [[s * 0.13, y, 0.082, 0.041], [s * 0.163, y - 0.017, 0.053, 0.047],
        [s*(0.237 - i * 0.014), y - 0.054, -0.011, 0.002]], 7);
    }
    m.loft(TAN.dark, [[1.018, 0.05, 0.04, s * 0.115, 0.007], [1.101, 0.064, 0.046, s * 0.139, 0.005],
      [1.153, 0.049, 0.032, s * 0.154, 0.003], [1.173, 0.021, 0.018, s * 0.156, 0.001, 1.5]], { count: 12 });
    m.loft(0x976c53, [[1.063, 0.021, 0.012, s * 0.129, 0.046], [1.11, 0.039, 0.012, s * 0.146, 0.043],
      [1.156, 0.016, 0.007, s * 0.151, 0.029]], { count: 10 });
  }
}
/** 狸の尾（腰の後ろ y 0.28 から、後ろへ上がる）。 */
export function tanukiTail(m) {
  sweep(m, TAN.fur, [[0, 0.282, -0.147, 0.08], [0, 0.216, -0.26, 0.104], [0, 0.22, -0.348, 0.126, 0.118, 0.82],
    [0, 0.264, -0.405, 0.121, 0.112, 1, 0x47392c], [0, 0.315, -0.431, 0.12, 0.11, 1, 0x594632],
    [0, 0.375, -0.439, 0.118, 0.111, 1.2], [0, 0.436, -0.425, 0.108, 0.106], [0, 0.495, -0.407, 0.089, 0.088, 1, TAN.dark],
    [0, 0.545, -0.373, 0.061, 0.059, 1, TAN.dark], [0, 0.568, -0.315, 0.009, 0.009, 1, TAN.dark]], 16);
}

