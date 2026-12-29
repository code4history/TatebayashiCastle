// 打掛の姫（善導寺の竜の井の、竜神の妻・つつじが岡の、お辻の方）: 柄の小袖・打掛・背に下ろした長い髪。立つ・歩く・座る・深い礼のどれでも、打掛は肩から垂れ、床に着いた分は、まわりに広がる。
// 体と腕は、町の人と同じ骨組み（legend_rig.js）。布と髪は、姿勢と時刻だけで決まる。形と色は、高い身分の女の装いの一般的な姿からの見立て。
import * as THREE from 'three';

import { clamp01, lerp, sm } from '../legend_core.js';
import { glowSprite } from '../legend_kit.js';
import { rigFigure } from '../legend_rig.js';
import { SKINS } from '../figure.js';
import { TAU, cloth, hairCap, longHair, makeShine, shining, sides, wearOn, whiten } from './kinu.js';

/** 繰り返しの柄の絵（256 × 256）。plain: 左下の小さな所を白くする（小袖の、柄の無い部品が、そこを指す）。 */
function pattern(draw, ry = 1, plain = false) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  draw(x);
  if (plain) { x.fillStyle = '#fff'; x.fillRect(0, 236, 3, 14); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, ry);
  t.anisotropy = 4;
  return t;
}
/** 小袖の柄は、町の人の布見本（figure_mesh.js の textile）の 1 段めの座標で貼る。縦 0.55 m を 1 枚の絵に。 */
const KOSODE_V = 4096 / (184 * 0.55);
/** 青海波（重なる波）。 */
const seigaiha = (ground, line, light) => (x) => {
  x.fillStyle = ground; x.fillRect(0, 0, 256, 256);
  const R = 32;
  for (let j = 9; j >= -1; j--) for (let i = -1; i <= 4; i++) {
    const cx = i * 64 + (j & 1 ? 32 : 0) + 32, cy = j * 32 + 32;
    for (const [r, c, w] of [[R, ground, 0], [R - 2, line, 2.4], [R - 11, light, 1.6], [R - 20, line, 1.6]]) { x.beginPath(); x.arc(cx, cy, r, Math.PI, TAU); if (!w) { x.fillStyle = c; x.fill(); } else { x.strokeStyle = c; x.lineWidth = w; x.stroke(); } }
  }
};
/** 鱗文（三角の並び）。 */
const uroko = (ground, scale) => (x) => {
  x.fillStyle = ground; x.fillRect(0, 0, 256, 256);
  x.fillStyle = scale;
  for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const a = i * 32 + (j & 1 ? 16 : 0), b = j * 32; x.beginPath(); x.moveTo(a + 16, b + 3); x.lineTo(a + 31, b + 31); x.lineTo(a + 1, b + 31); x.closePath(); x.fill(); }
};
/** 躑躅の花と葉。 */
const azalea = (ground, petals, leaf, n = 9) => (x) => {
  x.fillStyle = ground; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) {
    const cx = 34 + ((i * 97) % 200), cy = 30 + ((i * 61) % 206), r = 15 + (i % 3) * 5;
    x.fillStyle = leaf; for (const a of [0.6, 2.5, 4.4]) { x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 1.35, r * 0.55, r * 0.24, a, 0, 7); x.fill(); }
    x.fillStyle = petals[i % petals.length]; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.56, r * 0.36, a, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(160,30,70,.7)'; x.lineWidth = 1.2; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i + 0.3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); x.stroke(); }
  }
};
/** 装いの組。kosode = 小袖の柄・robe = 打掛の柄・hem = 打掛の裏（裾のふきと、袖口）・neck = 打掛の襟・obi = 帯。 */
export const YOSOOI = {
  ryujin: { kosode: uroko('#eef4f2', '#79b6b2'), robe: seigaiha('#123f49', '#c8a758', '#3f8f92'), hem: 0x7fd0c4, neck: 0xe9efe9, obi: 0x1d5560, skin: 0xfff4ea },
  otsuji: { kosode: azalea('#fbf4ee', ['#e58aa6', '#f2b6c6'], '#9db98a', 7), robe: azalea('#b43a63', ['#f7d3dc', '#ffffff', '#ef9ab2'], '#5d8f5c', 10), hem: 0xf6dfe2, neck: 0xfbf1ea, obi: 0xc9a23a, skin: 0xfff1e6 },
};

const ROWS = 15, COLS = 21;
/**
 * 打掛の姫。set(motion) は rigFigure と同じ姿勢（stance・depth・bow・hands …）に、次を足した物: t 時刻・wind 風（0〜）・floor 床の高さ（体の局所。既定 0.012）。
 * 返り値: { group, figure, shine（光り方。kinu.js）, set, eyes(k) 目の光, uchikake.visible = false で、打掛を脱ぐ }。
 */
export function makeHime({ yosooi = 'ryujin', id = 8, seed = 5, len = 1.62, hair = 1.12, robe: worn = true } = {}) {
  const Yo = YOSOOI[yosooi], shine = makeShine(0.12);
  const f = rigFigure({ role: 'onna', id, seed, look: { hair: 'bald' }, skin: 0xfbe6d6, dress: { key: `hime-${yosooi}`, cloth: 0xffffff, fabric: 1, tint: 0xffffff, gain: 1, obi: Yo.obi } });
  const group = f.group, k = f.spec.h;
  whiten(f, SKINS[seed], Yo.skin);
  f.mesh.material.map = pattern(Yo.kosode, KOSODE_V, true);
  shining(f.mesh.material, shine);
  const lac = () => shining(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), shine);
  const cap = wearOn(f, 'head', hairCap(f, lac(), (m) => { m.rod(0xe2b24a, [-0.075, 1.6, 0.03], [0.08, 1.606, 0.03], 0.0045, 0.0045, 5); m.oval(0xe2b24a, 0.084, 1.607, 0.03, 0.012, 0.012, 0.012, 7); }));
  const locks = longHair(f, lac(), { len: hair, side: 0.36 });
  const trunk = wearOn(f, 'body', new THREE.Group());
  // 打掛: 後ろから両わきへ回り、前は開く。裏の色の細い帯（ふき）を、裾と前の縁に
  const open = 0.62, body = { rows: ROWS, cols: COLS, color: (v) => [0xffffff, 0.78 + 0.26 * v], uv: (v, u) => [0.02 + u * 4, 1 - v * 3.2] }, fuki = { rows: 2, cols: COLS, hem: true, color: (v) => [Yo.hem, 1] };
  const edges = sides.map((s) => ({ rows: ROWS, cols: 2, side: s, color: () => [Yo.neck, 1] }));
  const N = 11, sleeves = sides.flatMap((s) => [{ rows: 7, cols: N, sleeve: s, cuff: 0, color: (v) => [0xffffff, 0.76 + 0.26 * v], uv: (v, u) => [0.02 + v * 1.5, u * 2.4] }, { rows: 2, cols: N, sleeve: s, cuff: 1, color: () => [Yo.hem, 1] }]);
  const plain = [fuki, ...edges, ...sleeves.filter((s) => s.cuff)], figured = [body, ...sleeves.filter((s) => !s.cuff)];
  const net = cloth(figured, shining(new THREE.MeshLambertMaterial({ vertexColors: true, map: pattern(Yo.robe), side: THREE.DoubleSide }), shine)), trim = cloth(plain, lac());
  const robe = new THREE.Group();
  robe.add(net.mesh, trim.mesh);
  net.mesh.castShadow = true;
  robe.visible = worn;
  group.add(robe, locks.mesh);
  const eyes = sides.map((s) => { const e = glowSprite(0xffd23f, 0.085, 0); cap.mount.add(e); const rest = f.mesh.geometry.userData.parts.find((q) => q.name === 'head').rest, x = s * 0.034, z = 0.112; e.position.set((x * Math.cos(rest) + z * Math.sin(rest)) * k, 1.472 * k, (z * Math.cos(rest) - x * Math.sin(rest)) * k); return e; });

  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => new THREE.Vector3()));
  function drape(t, wind, floor, back) {
    const M = trunk.mount.matrix;
    for (let i = 0; i < COLS; i++) {
      const u = i / (COLS - 1), a = lerp(open, TAU - open, u), sa = Math.sin(a), ca = Math.cos(a), rear = (1 - ca) / 2;
      P0.set(sa * 0.235 * k, (1.292 - 0.055 * Math.abs(sa)) * k, (ca * 0.128 - 0.03) * k).applyMatrix4(M);
      P1.set(sa * 0.222 * k, 0.83 * k, (ca * 0.185 - 0.02 - 0.07 * rear) * k).applyMatrix4(M);
      const L = len * k * (1 + 0.16 * rear), d1 = P0.distanceTo(P1);
      // 床に着いたあとに広がる向き: まわりへ。立っているときは、後ろへ引く
      const ox = sa * lerp(1, 0.45, back), oz = lerp(ca, Math.min(ca, 0) - 0.75 * rear, back), on = Math.hypot(ox, oz) || 1;
      A.copy(P0);
      for (let j = 0; j < ROWS; j++) {
        const s = (j / (ROWS - 1)) * L, g = grid[j][i];
        if (s <= d1) g.lerpVectors(P0, P1, s / d1);
        else {
          // 腰から下: 少し開きながら落ち、床に着いたら、床の上を外へ
          const rest = s - d1, drop = Math.max(0.02, P1.y - floor), flare = 0.3 + 0.1 * rear, fall = Math.min(rest, drop * Math.hypot(1, flare)), q = fall / Math.hypot(1, flare), lie = (rest - fall) * lerp(0.5, 1, back); // 座ると、ひだになって縮む
          const wave = Math.sin(a * 6 + 1.3) * (0.012 + 0.05 * clamp01(lie * 3)) + wind * 0.03 * (q / drop) * Math.sin(t * 1.7 + a * 2);
          g.set(P1.x + (ox / on) * (q * flare + lie) + sa * wave * 0.6, Math.max(floor, P1.y - q) + (lie > 0 ? 0.012 + 0.02 * Math.max(0, Math.sin(a * 6 + 1.3)) * clamp01(lie * 5) : 0), P1.z + (oz / on) * (q * flare + lie) + ca * wave);
        }
        net.put(body, j, i, g.x, g.y, g.z);
      }
      const a1 = grid[ROWS - 1][i], b1 = grid[ROWS - 2][i];
      B.copy(a1).sub(b1).normalize();
      trim.put(fuki, 0, i, a1.x, a1.y, a1.z);
      trim.put(fuki, 1, i, a1.x + B.x * 0.035, a1.y + B.y * 0.035 + 0.004, a1.z + B.z * 0.035);
    }
    for (const e of edges) for (let j = 0; j < ROWS; j++) { // 前の縁の襟
      const i = e.side > 0 ? 0 : COLS - 1, g = grid[j][i], h = grid[j][e.side > 0 ? 1 : COLS - 2];
      B.copy(g).sub(h).normalize();
      trim.put(e, j, 0, g.x - B.x * 0.004, g.y - B.y * 0.004, g.z - B.z * 0.004 + 0.004);
      trim.put(e, j, 1, g.x + B.x * 0.05, g.y + B.y * 0.05, g.z + B.z * 0.05 + 0.004);
    }
    for (const s of sleeves) { // 袖
      const J = f.joints[s.sleeve < 0 ? 'R' : 'L'];
      for (let j = 0; j < s.rows; j++) {
        const v = s.cuff ? 0.985 + 0.045 * j : j / (s.rows - 1), vv = Math.min(1, v), e = 0.5;
        if (vv < e) A.lerpVectors(J.S, J.E, vv / e); else A.lerpVectors(J.E, J.W, (vv - e) / (1 - e));
        B.copy(vv < e ? J.E : J.W).sub(vv < e ? J.S : J.E).normalize();
        if (v > 1) A.addScaledVector(B, v - 1);
        X.crossVectors(UP, B);
        if (X.lengthSq() < 0.02) X.set(0, 0, 1);
        X.normalize();
        const drop = lerp(0.14, 0.5, sm(vv * 1.15)), th = lerp(0.112, 0.1, vv), sway = 0.05 * wind * Math.sin(t * 1.3 + s.sleeve + vv) * vv;
        for (let i = 0; i < N; i++) {
          const p = (i / (N - 1)) * TAU, q = (1 - Math.cos(p)) / 2, lat = th * Math.sin(p) * (1 - 0.3 * q);
          (s.cuff ? trim : net).put(s, j, i, A.x + X.x * lat, Math.max(floor + 0.01, A.y + lerp(0.1, -drop, q)), A.z + X.z * lat - sway * q);
        }
      }
    }
    net.done(); trim.done();
  }
  return {
    group, figure: f, shine, uchikake: robe, cap, trunk,
    eyes(e) { for (const s of eyes) { s.material.opacity = e; s.scale.setScalar(0.06 + 0.05 * e); } },
    set({ t = 0, wind = 0.6, floor = 0.012, ...motion }) {
      f.set(motion);
      cap.follow(); trunk.follow();
      const sit = motion.stance === 'seiza' ? motion.depth ?? 1 : 0;
      if (robe.visible) drape(t, wind, floor, 1 - sit);
      locks.update(cap.mount, t, { wind, floor: floor + 0.05, lean: 0.12 + 0.26 * sit });
    },
  };
}
