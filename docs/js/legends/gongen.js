// 清竜権現（清竜様の井戸）の姿: 十二単の女官。白い肌・垂髪・金の額飾り・襲（かさね）の色目が見える襟と袖口と裾・緋の袴・裳と引腰・檜扇・光背。
// 体と腕は、町の人と同じ骨組み（legend_rig.js）。着物・袖・髪・引腰は、宙に浮いて、ゆっくりなびく（時刻だけで決まる）。
// 形と色は、女官の装束の一般的な姿からの見立て（本は「十二単の女官姿で光り輝いていた」とだけ書く）。
import * as THREE from 'three';

import { clamp01, lerp, sm } from '../legend_core.js';
import { glowTexture } from '../legend_kit.js';
import { rigFigure } from '../legend_rig.js';
import { TAU, cloth, dropParts, figMesh, hairCap, longHair, makeShine, shining, sides, wearOn, whiten } from './kinu.js';

const GOLD = 0xe2b24a, WHITE = 0xfbf3e4;
/** 襲の色目（外から内へ）: 表着の紅・紅梅・薄紅・白・萌黄・青緑・単の緋。 */
const KASANE = [0xc8354a, 0xe4778c, 0xf3b9c0, 0xfbf1e6, 0xb9cf84, 0x5fa08c, 0xb8322a];

/** 織りの柄（表着の、金の丸い花）。左下の隅は白（柄の無い布は、そこを指す）。 */
function brocade() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const flower = (cx, cy, r) => {
    x.strokeStyle = '#ffe9a8'; x.fillStyle = '#ffd98a'; x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.36, r * 0.2, a, 0, 7); x.fill(); }
    x.beginPath(); x.arc(cx, cy, r * 0.16, 0, 7); x.fill();
  };
  flower(34, 34, 19); flower(96, 92, 19);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** 檜扇の絵（金の雲・松と梅）。 */
function fanTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#f6e6bd'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = 'rgba(222,170,60,.85)';
  for (const [a, b, r] of [[60, 60, 50], [120, 40, 40], [180, 70, 44], [400, 50, 54], [460, 80, 44], [330, 34, 36], [250, 200, 40], [70, 200, 46], [450, 210, 40]]) { x.beginPath(); x.ellipse(a, b, r * 1.5, r * 0.5, 0, 0, 7); x.fill(); }
  x.strokeStyle = '#6d4326'; x.lineWidth = 7; x.beginPath(); x.moveTo(120, 240); x.quadraticCurveTo(190, 150, 300, 150); x.quadraticCurveTo(380, 150, 430, 96); x.stroke();
  x.fillStyle = '#3f7a50'; for (const [a, b] of [[210, 132], [262, 118], [330, 126], [392, 96]]) { x.beginPath(); x.ellipse(a, b, 34, 13, 0, 0, 7); x.fill(); }
  x.fillStyle = '#d8405a'; for (const [a, b] of [[160, 186], [190, 170], [300, 170], [350, 158], [420, 120]]) for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU; x.beginPath(); x.arc(a + 7 * Math.cos(q), b + 7 * Math.sin(q), 5, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(120,80,30,.35)'; x.lineWidth = 1.6; for (let i = 0; i <= 24; i++) { x.beginPath(); x.moveTo((i / 24) * 512, 0); x.lineTo((i / 24) * 512, 256); x.stroke(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** 光背（細い 2 重の輪と、放射の筋）。 */
function haloTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const x = cv.getContext('2d'), g = x.createRadialGradient(256, 256, 60, 256, 256, 250);
  g.addColorStop(0, 'rgba(255,206,120,.30)'); g.addColorStop(0.45, 'rgba(255,186,84,.16)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(255,212,116,.98)'; x.lineWidth = 3.8; x.beginPath(); x.arc(256, 256, 150, 0, 7); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.arc(256, 256, 163, 0, 7); x.stroke();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU, r1 = i % 4 === 0 ? 244 : i % 2 ? 196 : 218, q = x.createLinearGradient(256 + 168 * Math.cos(a), 256 + 168 * Math.sin(a), 256 + r1 * Math.cos(a), 256 + r1 * Math.sin(a));
    q.addColorStop(0, 'rgba(255,212,116,.95)'); q.addColorStop(1, 'rgba(255,188,84,0)');
    x.strokeStyle = q; x.lineWidth = i % 4 === 0 ? 3.6 : 2; x.beginPath(); x.moveTo(256 + 168 * Math.cos(a), 256 + 168 * Math.sin(a)); x.lineTo(256 + r1 * Math.cos(a), 256 + r1 * Math.sin(a)); x.stroke();
  }
  return new THREE.CanvasTexture(cv);
}
/** 井戸の底に見える姿（光の中に立つ、十二単の女官。水ごしに、上から見る絵）。 */
export function gongenPicture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const x = cv.getContext('2d');
  const path = (c, f, w = 0, s = null) => { x.beginPath(); f(); if (c) { x.fillStyle = c; x.fill(); } if (w) { x.lineWidth = w; x.strokeStyle = s; x.stroke(); } };
  let g = x.createRadialGradient(256, 236, 20, 256, 250, 250); // 後ろの光
  g.addColorStop(0, 'rgba(255,250,222,1)'); g.addColorStop(0.45, 'rgba(255,224,146,.9)'); g.addColorStop(0.8, 'rgba(190,232,180,.35)'); g.addColorStop(1, 'rgba(120,220,190,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  path(null, () => x.arc(256, 128, 92, 0, 7), 5, 'rgba(255,216,120,.95)'); // 頭光
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; path(null, () => { x.moveTo(256 + 98 * Math.cos(a), 128 + 98 * Math.sin(a)); x.lineTo(256 + 122 * Math.cos(a), 128 + 122 * Math.sin(a)); }, 2.4, 'rgba(255,214,120,.8)'); }
  path('#2a1c18', () => { x.moveTo(214, 110); x.bezierCurveTo(200, 210, 176, 300, 184, 372); x.lineTo(328, 372); x.bezierCurveTo(336, 300, 312, 210, 298, 110); }); // 背の髪
  ['#c23a2e', '#6fb09a', '#c6d894', '#fff7ec', '#f7c6cc', '#ea8a9c', '#cf4259'].forEach((c, i) => { // 裾の重ね（内 → 外）
    const w = 156 - i * 3, y = 470 - i * 11, o = 10 + i * 9;
    for (const s of sides) path(c, () => { x.moveTo(256, 190); x.bezierCurveTo(256 + s * 60, 230, 256 + s * (w - 40), 350, 256 + s * w, y); x.quadraticCurveTo(256 + s * w * 0.5, y + 20, 256 + s * o, y + 8); x.lineTo(256 + s * 3, 240); });
  });
  for (const s of sides) { // 大袖
    ['#6fb09a', '#fff7ec', '#f7c6cc', '#cf4259'].forEach((c, i) => path(c, () => { x.moveTo(256 + s * 26, 178); x.bezierCurveTo(256 + s * 92, 188, 256 + s * 128, 232, 256 + s * (136 - i * 5), 342 - i * 9); x.quadraticCurveTo(256 + s * 92, 360 - i * 9, 256 + s * (60 - i), 330 - i * 8); x.bezierCurveTo(256 + s * 62, 280, 256 + s * 42, 246, 256 + s * 8, 236); }));
  }
  ['#c23a2e', '#fff7ec', '#c6d894', '#f7c6cc'].forEach((c, i) => { for (const s of sides) path(null, () => { x.moveTo(256 + s * (13 + i * 6), 160 + i * 3); x.lineTo(256 - s * 2, 206 + i * 8); }, 5, c); }); // 襟
  path('#fbe3a4', () => { x.moveTo(256, 268); x.arc(256, 268, 58, Math.PI * 1.16, Math.PI * 1.84); x.closePath(); }, 3, '#d59a3a'); // 檜扇
  path('#fff1e2', () => x.ellipse(256, 128, 27, 34, 0, 0, 7)); // 顔
  path('#2a1c18', () => { x.moveTo(256, 86); x.bezierCurveTo(222, 88, 222, 118, 226, 152); x.bezierCurveTo(218, 130, 208, 96, 256, 78); x.bezierCurveTo(304, 96, 294, 130, 286, 152); x.bezierCurveTo(290, 118, 290, 88, 256, 86); });
  x.strokeStyle = '#3a2622'; x.lineWidth = 2.6; for (const s of sides) { x.beginPath(); x.moveTo(256 + s * 7, 128); x.quadraticCurveTo(256 + s * 13, 131, 256 + s * 19, 127); x.stroke(); }
  path('#c43a44', () => x.ellipse(256, 148, 4.5, 2.4, 0, 0, 7));
  path('#f2c65a', () => { x.moveTo(234, 92); x.lineTo(238, 72); x.lineTo(247, 84); x.lineTo(256, 64); x.lineTo(265, 84); x.lineTo(274, 72); x.lineTo(278, 92); });
  g = x.createRadialGradient(256, 250, 60, 256, 250, 256); // 全体に光をかぶせ、縁を溶かす
  g.addColorStop(0, 'rgba(255,240,190,.26)'); g.addColorStop(1, 'rgba(255,220,150,.10)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.globalCompositeOperation = 'destination-in';
  g = x.createRadialGradient(256, 256, 130, 256, 256, 255); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 檜扇（開いた扇。要が原点・+y が扇のまん中の先・+z が表）。両端から、六色の組紐が垂れる。 */
function makeFan(glow) {
  const g = new THREE.Group(), R0 = 0.075, R1 = 0.34, A = 1.02, n = 24;
  const geo = new THREE.BufferGeometry(), p = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = lerp(-A, A, i / n), z = i % 2 ? 0.006 : 0;
    p.push(Math.sin(a) * R0, Math.cos(a) * R0, z, Math.sin(a) * R1, Math.cos(a) * R1, z);
    uv.push(i / n, 0, i / n, 1);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, shining(new THREE.MeshLambertMaterial({ map: fanTexture(), side: THREE.DoubleSide }), glow)));
  const ribs = figMesh((m) => {
    for (const s of sides) m.rod(0xd9b56a, [0, 0, 0.002], [Math.sin(s * A) * (R1 + 0.006), Math.cos(A) * (R1 + 0.006), 0.002], 0.007, 0.005, 5);
    for (let i = -4; i <= 4; i++) m.rod(0xe6cc92, [0, 0, 0], [Math.sin(i * A * 0.22) * R0 * 1.1, Math.cos(i * A * 0.22) * R0 * 1.1, 0], 0.005, 0.004, 4);
    m.oval(GOLD, 0, 0, 0.004, 0.011, 0.011, 0.009, 7);
  }, shining(new THREE.MeshLambertMaterial({ vertexColors: true }), glow));
  g.add(ribs);
  g.userData.grips = [
    { name: 'right', p: new THREE.Vector3(-0.012, -0.012, -0.004), axis: new THREE.Vector3(0.25, 1, 0).normalize(), hold: 'pinch' },
    { name: 'left', p: new THREE.Vector3(0.05, 0.045, -0.012), axis: new THREE.Vector3(-0.5, 1, 0).normalize(), n: new THREE.Vector3(0, 0, -1), hold: 'flat' },
  ];
  g.userData.ends = sides.map((s) => new THREE.Vector3(Math.sin(s * A) * R1, Math.cos(A) * R1, 0));
  return g;
}

/**
 * 清竜権現。set({ t, a 現れ具合（0〜1。光の中から形になる）, fan 扇の高さ（1 = 口もとを隠す・0 = 胸の前）, bless 袖を広げる（0〜1）, nod, look, wind 風 }) を毎こま。
 * 足もとが原点、前は +z（浮かせるのは、置く側で）。glow = 自分で光る割合の uniform。
 */
export function makeGongen() {
  const group = new THREE.Group(), shine = makeShine(0.72);
  const f = rigFigure({ role: 'musume', id: 8, seed: 5, look: { hair: 'bald' }, skin: 0xfbe6d6, dress: { key: 'gongen', cloth: 0xb42a40, fabric: 0, tint: null, gain: 1, obi: 0xb8322a } });
  f.group.userData.person = false; // 宙に浮く。足もとの点検は、しない
  group.add(f.group);
  whiten(f, 0xddab89);
  dropParts(f, ['leg', 'hem']); // 脚と、もとの裾は、袴の中に隠れる
  shining(f.mesh.material, shine);
  const k = f.spec.h;
  const lac = () => shining(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), shine);
  // 髪と、金の額飾り
  const cap = wearOn(f, 'head', hairCap(f, lac(), (m) => {
    for (const s of sides) { // 左右へ立つ花と、垂れる歩揺
      m.rod(GOLD, [s * 0.03, 1.588, 0.094], [s * 0.084, 1.63, 0.07], 0.006, 0.003, 5);
      m.oval(GOLD, s * 0.088, 1.634, 0.068, 0.017, 0.017, 0.008, 7);
      m.oval(0xd8405a, s * 0.088, 1.634, 0.076, 0.006, 0.006, 0.004, 6);
      for (const [a, b] of [[0.094, 0.05], [0.103, 0.022]]) { m.rod(GOLD, [s * a, 1.545, b], [s * a, 1.44, b], 0.0018, 0.0018, 3); m.oval(GOLD, s * a, 1.432, b, 0.0055, 0.008, 0.0055, 5); }
    }
    for (let i = -3; i <= 3; i++) { const h = 0.052 - 0.0055 * i * i; m.rod(GOLD, [i * 0.0165, 1.57, 0.105 - 0.0022 * i * i], [i * 0.021, 1.585 + h, 0.1 - 0.0024 * i * i], 0.0075, 0.002, 5); }
    for (let i = -5; i <= 5; i++) m.oval(GOLD, i * 0.0155, 1.568 - 0.0006 * i * i, 0.107 - 0.0019 * i * i, 0.009, 0.0085, 0.006, 6);
    m.oval(0x4fc3a6, 0, 1.592, 0.112, 0.012, 0.015, 0.008, 8);
  }));
  // 襟の重ねと、唐衣（丈の短い上着）
  const chest = [[0.8, 0.182, 0.142], [0.93, 0.18, 0.138], [1.096, 0.2, 0.146], [1.209, 0.214, 0.13], [1.275, 0.176, 0.1], [1.31, 0.088, 0.086]];
  const on = (y, a, out) => { // 胴の断面の上の点
    let i = 0;
    while (i < chest.length - 2 && y > chest[i + 1][0]) i++;
    const u = clamp01((y - chest[i][0]) / (chest[i + 1][0] - chest[i][0])), w = lerp(chest[i][1], chest[i + 1][1], u) + out, d = lerp(chest[i][2], chest[i + 1][2], u) + out;
    return [w * Math.sin(a), y, d * Math.cos(a) - (Math.cos(a) > 0 && y > 1.2 ? 0.05 * Math.max(0, 1 - Math.abs(a) / 0.45) : 0)];
  };
  const coat = figMesh((m) => {
    // 襟: 内（白）から外へ、少しずつ外にずらす
    [WHITE, KASANE[6], KASANE[5], KASANE[4], KASANE[2], KASANE[1]].forEach((c, j) => {
      for (const s of sides) {
        const rows = [];
        for (let i = 0; i <= 10; i++) { const y = lerp(1.0, 1.318, i / 10), v = clamp01((y - 1.135 + 0.012 * j) / 0.185), a = s * lerp(y < 1.13 ? 0.035 * j - 0.09 * (1 - (y - 1.0) / 0.13) : 0.03 * j, 0.6 + 0.055 * j, v ** 1.1); rows.push([on(y, a - s * 0.014, 0.008 + 0.0035 * j + (s > 0 ? 0.002 : 0)), on(y, a + s * 0.12, 0.008 + 0.0035 * j + (s > 0 ? 0.002 : 0))]); }
        m.strip(c, s > 0 ? rows.map(([a, b]) => [b, a]) : rows);
      }
    });
    // 唐衣: 前の開いた、丈の短い上着（深い緑に金の縁）
    const N = 26, open = 0.55;
    for (let j = 0; j < 5; j++) {
      const y0 = [0.86, 0.97, 1.08, 1.19, 1.265][j], y1 = [0.97, 1.08, 1.19, 1.265, 1.312][j], rows = [];
      for (let i = 0; i <= N; i++) { const a = lerp(open, TAU - open, i / N), w = (y) => open + 0; rows.push([on(y0, a, 0.03 - w(0) * 0 + 0.012 * (1 - j / 5)), on(y1, a, 0.03)]); }
      m.strip(0x2f7f74, rows.reverse());
    }
    for (const s of sides) { const rows = []; for (let i = 0; i <= 8; i++) { const y = lerp(0.86, 1.3, i / 8); rows.push([on(y, s * open, 0.034), on(y, s * (open + 0.13), 0.036)]); } m.strip(GOLD, s > 0 ? rows.map(([a, b]) => [b, a]) : rows); }
    m.loft(0xb8322a, [[0.955, 0.187, 0.148], [1.0, 0.186, 0.147]], { count: 22 });
    m.loft(GOLD, [[0.97, 0.19, 0.151], [0.985, 0.19, 0.151]], { count: 22 });
  }, lac());
  const jacket = wearOn(f, 'body', coat);

  // ---- なびく布: 裾の重ね・袴・裳・大袖・引腰
  const pattern = brocade();
  const silk = shining(new THREE.MeshLambertMaterial({ vertexColors: true, map: pattern, side: THREE.DoubleSide }), shine);
  const COLS = 27, ROWS = 11;
  const skirts = [...KASANE.map((c, j) => ({ rows: ROWS, cols: COLS, j, open: 0.5 - 0.052 * j, len: 1.03 + 0.04 * j, wide: 0.62 - 0.012 * j, color: (v, u) => [c, (0.62 + 0.42 * v) * (0.93 + 0.1 * Math.cos(u * TAU * 7))], uv: j === 0 ? (v, u) => [0.13 + u * 5, v * 3.2] : null })),
    { rows: ROWS, cols: COLS, j: 7, open: 0, len: 1.3, wide: 0.4, color: (v, u) => [0xd23a2c, (0.7 + 0.35 * v) * (0.82 + 0.26 * Math.abs(Math.sin(u * TAU * 5)))] }, // 緋の袴
    { rows: ROWS + 4, cols: 15, j: -1, train: true, color: (v, u) => [Math.abs(u - 0.5) > 0.44 || v > 0.94 ? 0x7fa9c9 : WHITE, (0.86 + 0.14 * v) * (0.86 + 0.2 * Math.abs(Math.sin(u * Math.PI * 8)))] }]; // 裳
  const N = 13;
  const sleeves = sides.flatMap((s) => [
    { rows: 8, cols: N, side: s, cuff: 0, color: (v) => [KASANE[0], 0.7 + 0.34 * v], uv: (v, u) => [0.13 + v * 2.4, u * 2.6] },
    ...[1, 2, 3, 4, 5, 6].map((j) => ({ rows: 2, cols: N, side: s, cuff: j, color: () => [KASANE[j], 1] })),
  ]);
  const ribbons = sides.flatMap((s) => [0, 1].map((n) => ({ rows: 26, cols: 3, side: s, n, color: (v, u) => [u === 0.5 ? WHITE : n ? 0xf0b8c4 : GOLD, 1] })));
  const drape = cloth([...skirts, ...sleeves], silk);
  const airy = cloth(ribbons, shining(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false }), shine));
  const hair = longHair(f, lac());
  const fan = makeFan(shine);
  const cordSheets = sides.flatMap((s) => [0, 1, 2].map((n) => ({ rows: 9, cols: 2, side: s, n, color: () => [[0xd8405a, 0xf0d060, 0x5fa08c][n], 1] })));
  const cords = cloth(cordSheets, lac());
  f.group.add(drape.mesh, airy.mesh, hair.mesh, fan, cords.mesh);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc774, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(0, 1.42 * k, -0.42);
  aura.position.set(0, 0.95, -0.5);
  group.add(halo, aura);
  halo.renderOrder = aura.renderOrder = -1;

  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return {
    group, figure: f, fan, shine, halo, aura,
    set({ t, a = 1, fan: up = 0, bless = 0, nod = 0, look = 0, wind = 1 }) {
      shine.show.value = a;
      group.visible = a > 0.004;
      if (!group.visible) return;
      // 扇: 口もと（up 1）→ 胸の前（0）→ 右手に残して、袖を広げる（bless）
      const b = sm(bless);
      fan.position.set(lerp(-0.0, -0.45, b), lerp(lerp(0.86, 1.155, up), 1.13, b) * k, lerp(0.33, 0.2, b));
      fan.rotation.set(lerp(-0.14, -0.1, up) - 0.25 * b, -0.35 * b, lerp(0, 0.5, b), 'YXZ');
      const grips = f.grab(fan, { R: 'right', L: 'left' }, { R: 1, L: 1 - b });
      if (b > 0.01) { const w = b; grips.L = { p: [0.5, 1.1 * k, 0.22], axis: [0.35, 0.5, 0.8], n: [0.1, 0.75, 0.65], hold: 'flat', w: 1 }; if (w < 0.99) { const o = f.grab(fan, { L: 'left' }).L; grips.L.p = new THREE.Vector3(...grips.L.p).lerp(o.p, 1 - w); grips.L.axis = new THREE.Vector3(...grips.L.axis).lerp(o.axis, 1 - w).normalize(); grips.L.n = new THREE.Vector3(...grips.L.n).lerp(o.n, 1 - w).normalize(); } }
      f.set({ hands: grips, nod, look, bow: 0.12 });
      cap.follow(); jacket.follow();
      const w = wind, y0 = 1.0 * k;
      // 裾の重ね
      for (const s of skirts) for (let j = 0; j < s.rows; j++) {
        const v = j / (s.rows - 1);
        for (let i = 0; i < s.cols; i++) {
          const u = i / (s.cols - 1);
          if (s.train) { // 裳: 腰の後ろから、長く後ろへ引く
            const a1 = lerp(-1.15, 1.15, u), W = lerp(0.19, 0.62, v ** 0.8), wave = 0.05 * v * Math.sin(t * 1.5 + v * 5 + u * 3) * w;
            drape.put(s, j, i, Math.sin(a1) * W + 0.05 * v * Math.sin(t * 0.9 + v * 3), y0 * 0.98 - (1.05 * v - 0.12 * v * v) + 0.03 * Math.sin(i * 2.2) * v + wave, -0.17 - 0.1 * Math.cos(a1) - 1.0 * v ** 1.7 + wave);
            continue;
          }
          const o1 = s.open * (0.3 + 0.7 * v), a1 = lerp(o1, TAU - o1, u), back = (1 - Math.cos(a1)) / 2, fold = Math.cos(a1 * 9) * 0.03 * v;
          const W = lerp(0.164 + 0.006 * (7 - s.j), s.wide, v ** 1.2) * (1 + fold), d = lerp(0.13 + 0.005 * (7 - s.j), s.wide * 0.84, v ** 1.2) * (1 + fold);
          const L = s.len * (1 + 0.26 * back * v), wave = v * v * w * (0.05 * Math.sin(t * 1.35 + a1 * 2) + 0.03 * Math.sin(t * 2.1 - a1 * 3 + v * 4)); // 重ねの全部が、同じ波で揺れる（突き抜けない）
          drape.put(s, j, i, Math.sin(a1) * W + wave * 0.6 + 0.05 * v * v * Math.sin(t * 0.8), y0 - L * v * (1 - 0.06 * v) + wave * 0.5, Math.cos(a1) * d - (0.16 + 0.42 * back) * v ** 1.8 + wave);
        }
      }
      // 大袖: 腕にそって、下へ垂れる
      for (const s of sleeves) {
        const J = f.joints[s.side < 0 ? 'R' : 'L'];
        D.copy(J.H).sub(J.W).normalize();
        for (let j = 0; j < s.rows; j++) {
          const v = s.cuff ? 1 + 0.022 * (s.cuff - 1) + 0.026 * j - 0.006 : j / (s.rows - 1);
          const vv = Math.min(1, v), e = 0.5;
          if (vv < e) A.lerpVectors(J.S, J.E, vv / e); else A.lerpVectors(J.E, J.W, (vv - e) / (1 - e));
          B.copy(vv < e ? J.E : J.W).sub(vv < e ? J.S : J.E).normalize();
          A.addScaledVector(B, v > 1 ? (v - 1) * 1.1 : 0);
          X.crossVectors(Y, B);
          if (X.lengthSq() < 0.02) X.set(0, 0, 1);
          X.normalize();
          const drop = lerp(0.13, 0.6, sm(vv * 1.15)) - 0.012 * s.cuff, th = lerp(0.07, 0.075, vv) - 0.006 * s.cuff;
          const sway = 0.07 * w * Math.sin(t * 1.25 + s.side + vv * 1.5) * vv;
          for (let i = 0; i < N; i++) {
            const p = (i / (N - 1)) * TAU, q1 = (1 - Math.cos(p)) / 2, lat = th * Math.sin(p) * (1 - 0.35 * q1), yy = lerp(0.062, -drop, q1);
            drape.put(s, j, i, A.x + X.x * lat + s.side * sway * q1 * 0.6, A.y + yy, A.z + X.z * lat - sway * q1 - 0.05 * q1 * vv);
          }
        }
      }
      drape.done();
      // 引腰（腰の後ろから、左右へ長くなびく 4 筋）
      for (const s of ribbons) for (let j = 0; j < s.rows; j++) {
        const v = j / (s.rows - 1), L = 1.75 + 0.35 * s.n, rise = 0.55 + 0.35 * s.n;
        const x = s.side * (0.1 + 0.95 * v * (1 + 0.25 * s.n) + 0.1 * Math.sin(t * 1.1 + v * 5 + s.n)) , y = y0 * 0.98 - 0.42 * Math.sin(v * 2.4) + rise * v * v * (0.75 + 0.25 * Math.sin(t * 0.7 + s.side)) + 0.12 * v * Math.sin(t * 1.7 - v * 7 + s.side + s.n * 2) * w, z = -0.2 - 0.35 * L * v * 0.6 - 0.1 * Math.sin(v * 6 - t * 1.4) * v;
        for (let i = 0; i < 3; i++) { const o = (i - 1) * 0.05 * (1 - 0.3 * v), tw = Math.sin(v * 5 - t * 1.2 + s.n * 1.7); airy.put(s, j, i, x + o * 0.35 * tw, y + o * (0.55 + 0.45 * tw), z + o * 0.6); }
      }
      airy.done();
      hair.update(cap.mount, t, { wind: w, float: 1 });
      // 扇の紐
      fan.updateMatrix();
      for (const s of cordSheets) {
        A.copy(fan.userData.ends[s.side < 0 ? 0 : 1]).applyMatrix4(fan.matrix);
        for (let j = 0; j < s.rows; j++) { const v = j / (s.rows - 1); for (let i = 0; i < 2; i++) cords.put(s, j, i, A.x + (i - 0.5) * 0.012 + s.side * 0.012 * s.n + 0.03 * v * Math.sin(t * 1.9 + s.n + v * 3), A.y - (0.34 + 0.05 * s.n) * v, A.z + 0.012 * s.n + 0.05 * v * Math.sin(t * 1.4 + s.n * 2)); }
      }
      cords.done();
      halo.material.opacity = a * (0.92 + 0.08 * Math.sin(t * 1.7));
      halo.rotation.z = t * 0.05;
      aura.material.opacity = 0.34 * a;
      aura.scale.setScalar(3.6 + 0.12 * Math.sin(t * 2.2));
    },
  };
}
