// 年の暮れと正月。風の支点 top は mesh の親から見た座標。
import * as T from 'three';
import { Parts, node, wind, makeTeoke, makeHagoita } from './street_props.js';
const V = (...p) => new T.Vector3(...p),
  tau = 2 * Math.PI,
  sides = [-1, 1];
const wood = 0x815234,
  cedar = 0xc79c68,
  straw = 0xc29c54,
  cord = 0x795332,
  green = 0x59693b,
  leaf = 0x385438,
  paper = 0xf1e5cb,
  red = 0xad422a;
function free(group, part, at) {
  const m = part.add(group);
  m.position.fromArray(at);
  wind(group, m);
  return m;
}
// 松葉の房を一度だけ描き、向きの違う短い枝に重ねる。撮影台と Node で同じ画素を使う。
const lin = (hex) =>
  [16, 8, 0].map((sh) => {
    const c = ((hex >> sh) & 255) / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255;
  });
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function stroke(data, n, x0, y0, x1, y1, r0, r1, c0, cMid, c1) {
  const dx = x1 - x0,
    dy = y1 - y0,
    len2 = dx * dx + dy * dy || 1,
    pad = Math.ceil(Math.max(r0, r1)) + 1;
  const minX = Math.max(0, Math.floor(Math.min(x0, x1)) - pad),
    maxX = Math.min(n - 1, Math.ceil(Math.max(x0, x1)) + pad);
  const minY = Math.max(0, Math.floor(Math.min(y0, y1)) - pad),
    maxY = Math.min(n - 1, Math.ceil(Math.max(y0, y1)) + pad);
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const t = Math.max(0, Math.min(1, ((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / len2));
      const d = Math.hypot(px + 0.5 - (x0 + dx * t), py + 0.5 - (y0 + dy * t));
      const sa = Math.max(0, Math.min(1, r0 + (r1 - r0) * t + 0.58 - d));
      if (sa <= 0) continue;
      const col = t < 0.55 ? mix3(c0, cMid, t / 0.55) : mix3(cMid, c1, (t - 0.55) / 0.45);
      const p = (py * n + px) * 4,
        da = data[p + 3] / 255,
        out = sa + da * (1 - sa);
      for (let c = 0; c < 3; c++) data[p + c] = Math.round((col[c] * sa + data[p + c] * da * (1 - sa)) / out);
      data[p + 3] = Math.round(out * 255);
    }
  }
}
function buildMipmaps(data, n, alphaRef) {
  // 透明画素へ近傍の色を広げ、補間や縮小で縁が黒ずむのを防ぐ。
  let filled = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) filled[i] = data[i * 4 + 3] > 20 ? 1 : 0;
  for (let pass = 0; pass < 4; pass++) {
    const next = filled.slice(),
      copy = data.slice();
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        if (filled[i]) continue;
        let r = 0,
          g = 0,
          b = 0,
          cnt = 0;
        for (const [ox, oy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const nx = x + ox,
            ny = y + oy;
          if (nx < 0 || nx >= n || ny < 0 || ny >= n) continue;
          const j = ny * n + nx;
          if (!filled[j]) continue;
          r += copy[j * 4];
          g += copy[j * 4 + 1];
          b += copy[j * 4 + 2];
          cnt++;
        }
        if (cnt) {
          data[i * 4] = Math.round(r / cnt);
          data[i * 4 + 1] = Math.round(g / cnt);
          data[i * 4 + 2] = Math.round(b / cnt);
          next[i] = 1;
        }
      }
    filled = next;
  }
  let cov0 = 0;
  for (let i = 0; i < n * n; i++) if (data[i * 4 + 3] >= alphaRef) cov0++;
  cov0 /= n * n;
  const mips = [{ data, width: n, height: n }];
  let prev = data,
    w = n,
    lvl = 0;
  while (w > 1) {
    const nw = w >> 1,
      out = new Uint8Array(nw * nw * 4),
      rawA = new Float32Array(nw * nw);
    lvl++;
    for (let y = 0; y < nw; y++)
      for (let x = 0; x < nw; x++) {
        let r = 0,
          g = 0,
          b = 0,
          sa = 0,
          ur = 0,
          ug = 0,
          ub = 0;
        for (let oy = 0; oy < 2; oy++)
          for (let ox = 0; ox < 2; ox++) {
            const p = ((y * 2 + oy) * w + (x * 2 + ox)) * 4,
              a = prev[p + 3];
            sa += a;
            r += prev[p] * a;
            g += prev[p + 1] * a;
            b += prev[p + 2] * a;
            ur += prev[p];
            ug += prev[p + 1];
            ub += prev[p + 2];
          }
        const i = y * nw + x,
          q = i * 4;
        if (sa > 0) {
          out[q] = Math.round(r / sa);
          out[q + 1] = Math.round(g / sa);
          out[q + 2] = Math.round(b / sa);
          rawA[i] = sa / 4;
        } else {
          out[q] = Math.round(ur / 4);
          out[q + 1] = Math.round(ug / 4);
          out[q + 2] = Math.round(ub / 4);
        }
      }
    // 遠目で細い松葉が抜けて痩せないよう、縮小段の透過率を保つ。
    let scale = 1.75;
    if (nw >= 8) {
      let lo = 1,
        hi = 2.6;
      const target = Math.min(0.9, cov0 * (1 + 0.075 * lvl));
      for (let it = 0; it < 8; it++) {
        const mid = (lo + hi) / 2;
        let hit = 0;
        for (let i = 0; i < rawA.length; i++) if (rawA[i] * mid >= alphaRef) hit++;
        if (hit / rawA.length < target) lo = mid;
        else hi = mid;
      }
      scale = (lo + hi) / 2;
    }
    for (let i = 0; i < rawA.length; i++) out[i * 4 + 3] = Math.min(255, Math.round(rawA[i] * scale));
    mips.push({ data: out, width: nw, height: nw });
    prev = out;
    w = nw;
  }
  const tex = new T.DataTexture(data, n, n);
  tex.mipmaps = mips;
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
const pineCache = {};
function pineMap(spray = true) {
  const key = spray ? 'spray' : 'tuft';
  if (pineCache[key]) return pineCache[key];
  const n = 256,
    data = new Uint8Array(n * n * 4),
    rng = new Parts(true, spray ? 731 : 947);
  const bark0 = lin(0x523925),
    bark1 = lin(0x7c5c3e),
    bud = lin(0xa27e54);
  const rootCols = [lin(0x213a18), lin(0x2b481e), lin(0x26411b)],
    midCols = [lin(0x3a6426), lin(0x49772f), lin(0x355c22)],
    tipCols = [lin(0x82b04a), lin(0x9dc95c), lin(0x729f40)];
  const hubs = spray
    ? [
        [0.24, 0.24, 2.25, 0.235, 17, 2.45],
        [0.76, 0.26, 0.88, 0.235, 17, 2.45],
        [0.5, 0.28, 1.57, 0.23, 16, 2.35],
        [0.2, 0.53, 2.08, 0.245, 18, 2.55],
        [0.8, 0.54, 1.06, 0.245, 18, 2.55],
        [0.37, 0.67, 1.8, 0.255, 18, 2.4],
        [0.64, 0.68, 1.34, 0.255, 18, 2.4],
        [0.5, 0.72, 1.57, 0.265, 20, 2.5],
      ]
    : [
        [0.27, 0.26, 2.15, 0.34, 18, 2.35],
        [0.73, 0.27, 0.99, 0.34, 18, 2.35],
        [0.5, 0.24, 1.57, 0.32, 15, 2.2],
        [0.36, 0.45, 1.85, 0.36, 17, 2.25],
        [0.64, 0.46, 1.29, 0.36, 17, 2.25],
        [0.5, 0.47, 1.57, 0.5, 22, 2.4],
      ];
  const drawCluster = ([cx, cy, dir, len, count, spread], layer) => {
    for (let i = 0; i < count; i++) {
      if ((i & 1) !== layer) continue;
      const frac = (i + 0.5) / count - 0.5,
        ang = dir + frac * spread + (rng.rand() - 0.5) * 0.08;
      const l = len * (0.78 + 0.26 * rng.rand()) * (1 - 0.14 * Math.abs(frac));
      const bx = (cx + Math.cos(ang) * 0.01) * n,
        by = (cy + Math.sin(ang) * 0.01) * n;
      const ex = Math.max(2, Math.min(n - 3, (cx + Math.cos(ang) * l) * n)),
        ey = Math.max(2, Math.min(n - 3, (cy + Math.sin(ang) * l) * n));
      const k = Math.floor(rng.rand() * 3),
        w0 = spray ? 1.28 : 1.5,
        w1 = spray ? 0.55 : 0.65;
      stroke(data, n, bx, by, ex, ey, w0, w1, rootCols[k], midCols[k], tipCols[k]);
    }
  };
  for (const h of hubs) drawCluster(h, 0);
  // 枝先と芽鱗を奥と手前の松葉の間に描き、近づいた時に枝先が見えるようにする。
  if (spray) {
    stroke(data, n, n * 0.5, n * 0.01, n * 0.5, n * 0.34, 3.8, 2.6, bark0, bark1, bark1);
    stroke(data, n, n * 0.5, n * 0.32, n * 0.5, n * 0.72, 2.5, 1.5, bark0, bark1, bud);
    for (const [fx, fy, tx, ty] of [
      [0.5, 0.14, 0.24, 0.24],
      [0.5, 0.16, 0.76, 0.26],
      [0.5, 0.36, 0.2, 0.53],
      [0.5, 0.37, 0.8, 0.54],
      [0.5, 0.54, 0.37, 0.67],
      [0.5, 0.55, 0.64, 0.68],
    ])
      stroke(data, n, n * fx, n * fy, n * tx, n * ty, 2.2, 1.3, bark0, bark1, bud);
  } else {
    stroke(data, n, n * 0.5, n * 0.01, n * 0.5, n * 0.47, 3.8, 1.8, bark0, bark1, bud);
    for (const [fx, fy, tx, ty] of [
      [0.5, 0.14, 0.27, 0.26],
      [0.5, 0.15, 0.73, 0.27],
      [0.5, 0.31, 0.36, 0.45],
      [0.5, 0.32, 0.64, 0.46],
    ])
      stroke(data, n, n * fx, n * fy, n * tx, n * ty, 2.4, 1.3, bark0, bark1, bud);
  }
  for (const [cx, cy] of hubs) stroke(data, n, cx * n, cy * n, cx * n, cy * n + 2, 2.3, 1.8, bark1, bud, bud);
  for (const h of hubs) drawCluster(h, 1);
  return (pineCache[key] = buildMipmaps(data, n, 102));
}
function named(mesh, name) {
  mesh.name = name;
  return mesh;
}
function quad(m, c, a, b, d, e, l0 = 0.9, l1 = 1) {
  const k = m.vertex(a, c, l0);
  m.vertex(b, c, l0);
  m.vertex(d, c, l1);
  m.vertex(e, c, l1);
  m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
// 端面のない細い筒。節輪や枝の隠れた蓋を省いて三角形を抑える。
function tube(m, c, a, b, r0, r1 = r0, sides = 4, l0 = 0.92, l1 = 1) {
  const axis = V(...b).sub(V(...a)),
    len = axis.length();
  if (len < 1e-6) return;
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.normalize()),
    v = V(),
    base = m.positions.length / 3;
  for (let i = 0; i < sides; i++) {
    const t = (tau * i) / sides,
      k = base + i * 2,
      next = base + ((i + 1) % sides) * 2;
    for (const [h, s, l] of [
      [0, r0, l0],
      [len, r1, l1],
    ]) {
      v.set(Math.sin(t) * s, h, Math.cos(t) * s).applyQuaternion(q);
      m.vertex([a[0] + v.x, a[1] + v.y, a[2] + v.z], c, l);
    }
    m.indices.push(k, next, next + 1, k, next + 1, k + 1);
  }
}
function foliage(group, m, at, name, tex = false, spray = true) {
  const mesh = named(
    m.add(group, tex ? { map: pineMap(spray), alphaTest: 0.4, emissive: 0x0b1506 } : {}),
    name,
  );
  mesh.position.fromArray(at);
  wind(group, mesh);
  return mesh;
}
function tuft(m, [x, y, z], w, h, leanX = 0, leanZ = 0, tilt = 0.08) {
  const a = m.rand() * Math.PI;
  for (let i = 0; i < 2; i++) {
    const ang = a + (i * Math.PI) / 2,
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    const u = (w * ca) / 2,
      v = (w * sa) / 2;
    // 十字の板をわずかに外へ開き、斜め上から見た時に平面が薄く見えないようにする。
    const ox = -sa * h * tilt * (i ? 1 : -1),
      oz = ca * h * tilt * (i ? 1 : -1);
    const k = m.vertex([x - u, y, z - v], 0xd5dcc8, 0.78, [0, 0]);
    m.vertex([x + u, y, z + v], 0xd5dcc8, 0.78, [1, 0]);
    m.vertex([x + u + leanX + ox, y + h, z + v + leanZ + oz], 0xffffff, 1, [1, 1]);
    m.vertex([x - u + leanX + ox, y + h, z - v + leanZ + oz], 0xffffff, 1, [0, 1]);
    m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
}
// 一段の枝は中央から低く出し、外周に向かって反らせる。
function tier(group, m, y, r, h, count, seed, slim = false) {
  const b = new Parts(m.detail, seed),
    n = m.detail ? count : slim ? 2 : Math.ceil(count * 0.44);
  const w = slim ? (m.detail ? 0.19 : 0.215) : Math.min(r * (m.detail ? 0.84 : 0.92), h * (m.detail ? 0.92 : 0.98));
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n + (i ? b.rand() * 0.18 : 0),
      x = Math.cos(a),
      z = Math.sin(a),
      d = (r - w * 0.44) * (i ? 0.82 + b.rand() * 0.18 : 1);
    const pt = (t) => [x * d * t, h * 0.42 * t * t, z * d * t],
      world = (t, dy = 0) => {
        const p = pt(t);
        p[1] += y + dy;
        return p;
      };
    if (m.detail) {
      const r0 = Math.min(0.013, h * 0.036);
      tube(m, 0x624d38, world(0, -0.014), world(0.56, -0.01), r0, r0 * 0.62, 3, 0.85, 0.95);
      tube(m, 0x6c543c, world(0.56, -0.01), world(0.98, 0.025), r0 * 0.62, 0.004, 3, 0.95, 1);
    } else if (!slim) tube(m, wood, world(0), world(0.96), 0.011, 0.005, 3);
    else m.face(wood, world(0), world(1), [0, y + 0.024, 0]);
    const steps = m.detail ? (slim ? 3 : 6) : slim ? 1 : 2;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        p = pt(t),
        s = (j % 2 ? 1 : -1) * w * 0.16;
      p[0] += s * z;
      p[2] -= s * x;
      const th = Math.min(h - p[1] - 0.002, h * (0.4 + 0.18 * b.rand()));
      const lean = w * (0.08 + 0.16 * t);
      tuft(b, p, w * (0.84 + 0.26 * b.rand()), th, x * lean, z * lean, slim ? 0.06 : 0.1);
    }
  }
  tuft(b, [0, 0, 0], w, h, 0, 0, 0.05);
  const spray = foliage(group, b, [0, y, 0], '松葉', true, !slim);
  if (!slim) {
    spray.geometry.computeBoundingBox();
    const box = spray.geometry.boundingBox;
    spray.scale.x = (2 * r) / (box.max.x - box.min.x);
    spray.scale.z = (2 * r) / (box.max.z - box.min.z);
  }
}
function young(group, m, seed) {
  m.rod(0x625541, [0, 0, 0], [0, 0.708, 0], 0.012, 0.004, m.detail ? 4 : 3);
  for (let j = 0; j < 3; j++) tier(group, m, 0.16 + 0.16 * j, 0.264 - 0.041 * j, 0.255, 2, seed + j, true);
  const b = new Parts(m.detail, seed);
  tuft(b, [0, 0, 0], 0.195, 0.25, 0, 0, 0.05);
  foliage(group, b, [0, 0.57, 0], '松葉', true, false);
}
// 竹の葉は枝先から不揃いな扇状に垂らす。
function cane(group, m, base, h, lean, seed, small = false) {
  const pt = (t) => [base[0] + lean * t, base[1] + h * t, base[2]],
    r = small ? 0.009 : 0.023;
  m.rod(0x63833e, pt(0), pt(1), r, r * 0.32, m.detail ? 5 : 3);
  const b = new Parts(m.detail, seed),
    n = m.detail ? (small ? 4 : 7) : 3;
  for (let i = 0; i < n; i++) {
    const t = 0.06 + (0.88 * i) / (n - 1),
      a = i * 2.39 + seed,
      l = (small ? 0.14 : 0.38) * (0.74 + b.rand() * 0.56);
    const x = t * lean + l * Math.cos(a),
      z = l * Math.sin(a),
      y = t * h + Math.min(0.055 * h, l * 0.42);
    tube(b, 0x668041, [t * lean, t * h, 0], [x, y, z], r * 0.32, r * 0.11, 3);
    if (m.detail && !small) tube(m, 0x93a454, pt(t), pt(t + 0.008), r * (1.12 - 0.64 * t), r * (1.12 - 0.64 * t), 4);
    for (let j = 0; j < (m.detail ? 5 : 3); j++) {
      const v = a + (j - 2) * 0.64 + b.rand() * 0.42,
        L = l * (0.54 + 0.48 * b.rand()),
        dy = 0.36 + b.rand() * 0.68;
      const p = (u, w, f) => [
        x + L * (u * Math.cos(v) - w * Math.sin(v)),
        y - f * L * dy,
        z + L * (u * Math.sin(v) + w * Math.cos(v)),
      ];
      b.face(j % 2 ? 0x5c8532 : 0x7a9940, p(0, 0, 0), p(0.32, 0.062, 0.15), p(0.94, 0, 1), p(0.3, -0.062, 0.14));
    }
  }
  foliage(group, b, base, '笹');
}
// 割った薪を一本ずつ角張らせて立て、上に明るい木口と立体の縄を巻く。
function skirt(group, detail, seed, h, lo, hi) {
  const m = new Parts(detail, seed),
    wide = lo > 0.5,
    n = detail ? 18 : 10,
    da = tau / n;
  const ringPt = (a, y, r) => [r * Math.cos(a), y, r * Math.sin(a)];
  if (!detail) {
    for (let i = 0; i < n; i++) {
      const a0 = i * da,
        a1 = (i + 1) * da;
      quad(m, i % 3 ? 0x87583a : 0x6b4730, ringPt(a1, 0, lo), ringPt(a0, 0, lo), ringPt(a0, h, hi), ringPt(a1, h, hi), 0.85, 0.96);
      m.face(wide ? 0x7a6548 : 0xebcd96, [0, h, 0], ringPt(a1, h, hi), ringPt(a0, h, hi));
      for (const t of [0.2, 0.78]) {
        const rr = lo + (hi - lo) * t + 0.008,
          y = h * t;
        quad(m, straw, ringPt(a1, y, rr), ringPt(a0, y, rr), ringPt(a0, y + 0.024, rr), ringPt(a1, y + 0.024, rr), 0.9, 1);
      }
    }
    named(m.add(group), '薪');
    return;
  }
  // 大店の広い丸い囲いは外周に割木の木口を並べ、内側に土を盛る。
  const rIn = wide ? hi - 0.12 : Math.min(hi * 0.36, 0.052),
    baseCap = h - (wide ? 0.036 : Math.min(0.048, h * 0.095)),
    logs = [];
  for (let i = 0; i < n; i++) {
    const pin = i === 0 || i === n / 2;
    const topY = pin ? h : h - m.rand() * (wide ? 0.014 : Math.min(0.022, h * 0.052));
    const lipY = pin ? h : topY - (wide ? 0.01 : Math.min(0.014, h * 0.032));
    const rLo = pin ? lo : lo * (0.978 + 0.022 * m.rand()),
      rHi = pin ? hi : hi * (0.968 + 0.032 * m.rand());
    logs.push({ pin, topY, lipY, rLo, rHi, gLo: rLo * 0.91, gHi: rHi * 0.91, r: m.rand() });
  }
  for (let i = 0; i < n; i++) {
    const aMid = i * da,
      a0 = aMid - da * 0.5,
      a1 = aMid + da * 0.5,
      { topY, lipY, rLo, rHi, gLo, gHi, r } = logs[i];
    const bark = [0x6e4a32, 0x5c3d29, 0x7a5237, 0x64432e, 0x533826][i % 5];
    const sideCol = r > 0.78 ? 0xb58a58 : bark;
    const lBark = 0.84 + 0.22 * m.rand();
    // 割木の左右の斜面（法線は外向き。1 本ずつ稜線と溝が立体に出る）
    quad(m, sideCol, ringPt(aMid, 0, rLo), ringPt(a0, 0, gLo), ringPt(a0, lipY, gHi), ringPt(aMid, lipY, rHi), lBark * 0.84, lBark);
    quad(m, bark, ringPt(a1, 0, gLo), ringPt(aMid, 0, rLo), ringPt(aMid, lipY, rHi), ringPt(a1, lipY, gHi), lBark * 0.88, lBark * 1.02);
    // 明るい木の色の割った木口（上向き＋外向きにわずかに傾け、木目の断面を全面で示す）
    const ta0 = a0 + da * 0.035,
      ta1 = a1 - da * 0.035;
    const grain = i % 2 ? 0xf2d8a4 : 0xe7c68c,
      lGrain = 0.98 + 0.1 * m.rand();
    const k = m.vertex(ringPt(ta0, topY, rIn), 0xdab374, lGrain * 0.9);
    m.vertex(ringPt(ta1, topY, rIn), 0xdab374, lGrain * 0.9);
    m.vertex(ringPt(ta1, lipY, gHi), grain, lGrain);
    m.vertex(ringPt(aMid, lipY, rHi), grain, lGrain * 1.04);
    m.vertex(ringPt(ta0, lipY, gHi), grain, lGrain);
    m.indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4);
    if (wide) {
      // 囲いの内側の立ち上がり壁
      quad(m, 0x674931, ringPt(a0, baseCap, rIn), ringPt(a1, baseCap, rIn), ringPt(a1, topY, rIn), ringPt(a0, topY, rIn), 0.78, 0.9);
    }
    // 隣と高さが違う段差には明るい割木の側面を張って隙間を塞ぐ
    const next = logs[(i + 1) % n];
    const loLip = Math.min(lipY, next.lipY) - 0.004,
      hiLip = Math.max(lipY, next.lipY),
      hiTop = Math.max(topY, next.topY),
      gMax = Math.max(gHi, next.gHi);
    if (hiTop - loLip > 0.003)
      quad(m, 0xd8b176, ringPt(a1, loLip, gMax), ringPt(a1, loLip, rIn), ringPt(a1, hiTop, rIn), ringPt(a1, hiLip, gMax), 0.9, 1);
  }
  // 大店は内側に盛り土、大手・武家は木口の下に暗い芯を敷く（外周へ突き抜けない高さ）
  const capR = wide ? rIn + 0.004 : hi * 0.86,
    capCenterY = wide ? baseCap + 0.024 : baseCap;
  for (let i = 0; i < n; i++) {
    const a0 = (i - 0.5) * da,
      a1 = (i + 0.5) * da;
    m.face(wide ? (i % 2 ? 0x735e43 : 0x68543c) : 0x523b28, [0, capCenterY, 0], ringPt(a1, baseCap, capR), ringPt(a0, baseCap, capR));
  }
  // 上下 2 か所の立体的な二重巻き縄（法線は外向き、上斜面に光・下斜面に影）
  const ties = wide ? [0.22, 0.78] : [0.19, 0.79];
  for (const [ti, t] of ties.entries()) {
    const baseR = lo + (hi - lo) * t,
      rInRope = baseR - 0.004,
      rOut = Math.min(lo - 0.001, baseR + (wide ? 0.011 : 0.014));
    const ry = wide ? 0.01 : 0.012;
    for (let k = 0; k < 2; k++) {
      const y0 = h * t + k * ry * 1.9;
      for (let i = 0; i < n; i++) {
        const a0 = (i - 0.5) * da,
          a1 = (i + 0.5) * da;
        const twist = (i + k) % 2;
        const colTop = twist ? 0xe5c270 : 0xcba352,
          colBot = twist ? 0x9c7638 : 0x825f2a;
        const w0 = 0.003 * Math.sin(i * 2.1 + k),
          w1 = 0.003 * Math.sin((i + 1) * 2.1 + k);
        quad(m, colBot, ringPt(a1, y0 - ry + w1, rInRope), ringPt(a0, y0 - ry + w0, rInRope), ringPt(a0, y0 + w0, rOut), ringPt(a1, y0 + w1, rOut), 0.74, 0.96);
        quad(m, colTop, ringPt(a1, y0 + w1, rOut), ringPt(a0, y0 + w0, rOut), ringPt(a0, y0 + ry + w0, rInRope), ringPt(a1, y0 + ry + w1, rInRope), 1.04, 0.88);
      }
    }
    // 正面（+z）の結び目と短い垂れ端
    const yk = h * t + ry,
      zk = rOut + 0.003;
    tube(m, 0xdcb563, [-0.022, yk - 0.005, zk], [0.022, yk + 0.005, zk], 0.012, 0.012, 4, 0.9, 1.05);
    tube(m, 0xc49c4b, [-0.008, yk, zk + 0.002], [-0.036, yk - (ti ? 0.055 : 0.042), zk + 0.008], 0.009, 0.004, 3);
    tube(m, 0xd2aa56, [0.008, yk, zk + 0.002], [0.034, yk - (ti ? 0.048 : 0.038), zk + 0.009], 0.009, 0.004, 3);
  }
  named(m.add(group), '薪');
}
export function makeKadomatsu({ size = 'machi', seed = 0, detail = true, span = 2.4 } = {}) {
  const group = node(),
    ote = size === 'ote',
    shop = size === 'odana',
    cone = size === 'buke' && seed % 3 === 1;
  group.userData.wind = [];
  for (const s of ote ? sides : [1]) {
    const g = node(group, ote ? (s * span) / 2 : 0, 0, 0),
      m = new Parts(detail, seed);
    if (size === 'machi') {
      const twig = node(g, 0, 0.81, 0.081);
      young(twig, m, seed);
      if (detail) {
        for (const y of [0.052, 0.132]) {
          const rn = 12,
            r0 = 0.086,
            r1 = 0.097;
          for (let i = 0; i < rn; i++) {
            const a0 = (i * tau) / rn,
              a1 = ((i + 1) * tau) / rn;
            const p = (a, yy, r) => [r * Math.cos(a), yy, -0.072 + r * Math.sin(a)];
            quad(m, i % 2 ? 0x9c7638 : 0x87642d, p(a0, y, r0), p(a1, y, r0), p(a1, y + 0.01, r1), p(a0, y + 0.01, r1), 0.78, 0.96);
            quad(m, i % 2 ? 0xe0bc6a : 0xc9a150, p(a0, y + 0.01, r1), p(a1, y + 0.01, r1), p(a1, y + 0.02, r0), p(a0, y + 0.02, r0), 1.04, 0.88);
          }
          tube(m, straw, [-0.018, y + 0.009, 0.024], [0.018, y + 0.012, 0.024], 0.009, 0.009, 4);
        }
      } else {
        for (const y of [0.052, 0.132]) m.rod(straw, [0, y, -0.072], [0, y + 0.02, -0.072], 0.092, 0.092, 3);
      }
      m.add(twig);
      g.userData.wind = twig.userData.wind;
    } else {
      const pole = new Parts(detail, seed);
      pole.rod(0x635744, [0, 0, 0], [0, ote ? 3.94 : shop ? 3.97 : cone ? 2.44 : 2.25, 0], 0.043, 0.038, detail ? 8 : 4);
      if (shop) for (const x of sides) pole.rod(wood, [x * 0.36, 0.01, 0], [x * 0.26, 2, 0], 0.071, 0.043, 5);
      named(pole.add(g), '柱木');
      if (shop) skirt(g, detail, seed, 0.38, 0.75, 0.69);
      else skirt(g, detail, seed, ote ? 0.74 : 0.62, ote ? 0.315 : 0.42, ote ? 0.175 : 0.21);
      if (ote) {
        for (let i = 0; i < 3; i++) tier(g, m, 2 + i * 0.68, i ? 0.55 : 0.35, 0.68, 7, seed + i);
        const tip = new Parts(detail, seed);
        tuft(tip, [0, 0, 0], 0.22, 0.39, 0, 0, 0.05);
        foliage(g, tip, [0, 3.81, 0], '松葉', true, false);
        cane(g, m, [0, 2.51, -0.05], 2.29, s * 0.29, seed + s);
        cane(g, m, [0, 2.98, 0.018], 1.57, -s * 0.22, seed + 3);
      } else if (cone) {
        for (let i = 0; i < 6; i++) tier(g, m, 0.64 + i * 0.321, 0.645 - i * 0.089, 0.455, 6, seed + i);
      } else {
        const levels = shop ? 5 : 3;
        for (let i = 0; i < levels; i++)
          tier(
            g,
            m,
            shop ? 0.73 + i * 0.663 : 0.78 + i * 0.46,
            shop ? [1.04, 1.31, 1.28, 1.04, 0.68][i] : [1.25, 1.16, 0.83][i],
            shop ? 1.018 : 0.849,
            shop ? 7 : 11,
            seed + i,
          );
        for (const j of [-1, 0, 1])
          cane(
            g,
            m,
            [j * 0.14, shop ? 1.44 : 1.94, j * 0.12],
            (shop ? 2.91 : 2.81) - Math.abs(j) * (0.22 + m.rand() * 0.36),
            j * (shop ? 0.67 : 0.49),
            seed + j,
          );
      }
      named(m.add(g), '枝と稈');
    }
    group.userData.wind.push(...g.userData.wind);
  }
  const rope = V(0, 3.25, 0);
  if (ote) {
    const m = new Parts(detail, seed),
      wide = Math.max(0, span - 2.4),
      radius = 0.023 + 0.007 * wide;
    const p = (x) => [x, 3.25 - 0.04 * wide * (1 - ((2 * x) / span) ** 2), 0.058];
    const n = wide ? (detail ? 8 : 4) : 1;
    for (let i = 0; i < n; i++)
      m.rod(green, p((span + 0.44) * (i / n - 0.5)), p((span + 0.44) * ((i + 1) / n - 0.5)), radius, radius, detail ? 7 : 4);
    rope.fromArray(p(0));
    for (const s of sides) {
      m.rod(cord, [s * 0.08, rope.y, 0.058], [0, rope.y - 0.267, 0.058], 0.009, 0.009, 3);
      m.rod(straw, [(s * span) / 2, 3.201, 0.026], [(s * span) / 2, 3.295, 0.026], 0.072, 0.072, detail ? 7 : 4);
    }
    named(m.add(group), '横竹');
    const a = makeShime({ kind: 'maedare', width: 0.76, seed, detail }).group;
    a.position.copy(rope);
    a.position.y -= 0.26;
    group.add(a);
    group.userData.wind.push(...a.userData.wind);
  }
  return { group, rope: ote ? rope : V(0, size === 'machi' ? 0.94 : shop ? 3.9 : cone ? 2.39 : 2.2, 0) };
}
function apron(width, detail, seed) {
  const group = node(),
    m = new Parts(detail, seed),
    b = new Parts(detail, seed),
    n = detail ? 38 : 12;
  if (detail) {
    for (let i = 0; i < 3; i++) {
      const x0 = -0.35 + (0.7 * i) / 3,
        x1 = x0 + 0.7 / 3;
      const r0 = i === 0 ? 0.024 : 0.039,
        r1 = i === 2 ? 0.024 : 0.039;
      tube(m, i % 2 ? 0xdcb866 : straw, [x0, 0.006, 0.024], [x1, 0.006, 0.024], r0, r1, 4);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = i / n - 0.5,
      h = 0.45 + 0.17 * b.rand() - 0.17 * Math.abs(x),
      tw = 1.15 / n;
    b.face(
      i % 3 ? straw : cedar,
      [x * 0.67, 0, 0],
      [x * 0.91 + 0.12 * tw, -h * 0.98, 0.038],
      [x * 0.91 + 0.9 * tw, -h, 0.022],
      [x * 0.67 + 0.95 / n, 0, 0],
    );
  }
  free(group, b, [0, 0, 0]);
  for (const s of sides) {
    const fern = new Parts(detail, seed);
    for (let j = 0; j < (detail ? 3 : 2); j++) {
      const a = j * 0.48 - 0.48,
        N = detail ? 7 : 3;
      const p = (u, v) => [s * (u * Math.cos(a) - v * Math.sin(a)), u * Math.sin(a) + v - 0.08 * u * u, 0.052 + 0.065 * u];
      fern.face(0x4b7031, p(0, -0.011), p(0.5, 0), p(0, 0.011));
      for (let i = 0; i < N; i++)
        for (const t of sides) {
          const u = (i * 0.4) / N + 0.036,
            len = 0.068 * (1 - 0.25 * (i / N));
          fern.face(i % 2 ? 0x9cb574 : 0x5c803b, p(u, 0), p(u + 0.085, t * len), p(u + 0.056, 0));
        }
    }
    free(group, fern, [0, -0.045, 0]);
  }
  m.oval(0xe47a1e, 0, -0.053, 0.126, 0.094, 0.096, 0.094, 6);
  if (detail) {
    // 橙のへたと小さな葉（裏白の少し手前で読める位置）
    m.face(0x3f6327, [-0.018, 0.04, 0.145], [0.018, 0.04, 0.145], [0, 0.058, 0.165]);
    m.face(0x5d8b37, [0, 0.044, 0.15], [0.058, 0.088, 0.168], [0.095, 0.064, 0.175], [0.034, 0.04, 0.165]);
  }
  m.add(group);
  group.scale.setScalar(width);
  return { group };
}
// しめ縄は両端の中点が原点。輪と飾りは掛ける位置が原点。
export function makeShime({
  kind = 'nawa',
  width = kind === 'nawa' ? 1.9 : kind === 'wa' ? 0.215 : 0.45,
  seed = 0,
  detail = true,
} = {}) {
  if (kind === 'maedare') return apron(width, detail, seed);
  const group = node(),
    m = new Parts(detail, seed),
    n = detail ? 12 : 7,
    rope = kind === 'nawa',
    r = rope ? 0.021 : width * 0.055;
  const path = (t) =>
    rope
      ? [(t - 0.5) * width, -0.048 * width * 4 * t * (1 - t), 0]
      : [width * 0.45 * Math.sin(t * tau), width * 0.43 * (Math.cos(t * tau) - 1), 0];
  for (let i = 0; i < n; i++) m.rod(i % 2 ? straw : 0xb58a45, path(i / n), path((i + 1) / n), r, r, detail ? 4 : 3);
  const count = rope ? Math.max(3, Math.round(width / 0.29)) : 2;
  for (let i = 0; i < count; i++) {
    const b = new Parts(detail, seed + i),
      at = path(rope ? (i + 0.5) / count : 0.415 + i * 0.17);
    const len = rope ? 0.225 : width * 0.48;
    if (rope && i % 2 === 0) {
      for (let j = 0; j < 4; j++) {
        const x = j % 2 ? 0.025 : -0.025,
          y = -j * 0.052;
        b.face(paper, [x - 0.03, y, 0], [x + 0.03, y, 0], [-x + 0.03, y - 0.063, 0.009], [-x - 0.03, y - 0.063, 0.009]);
      }
    } else
      for (let k = 0; k < (detail ? 10 : 4); k++) {
        const x = (b.rand() - 0.5) * len * 0.49;
        b.face(straw, [0, 0, 0], [x - 0.004, -len * (0.76 + b.rand() * 0.27), 0.024], [x + 0.008, -len * 0.96, 0.017]);
      }
    free(group, b, at);
  }
  if (kind === 'kazari') {
    for (const s of sides) {
      const b = new Parts(detail, seed);
      b.rod(green, [0, 0, 0], [s * 0.28, -0.23, 0.025], 0.006, 0.003, 3);
      for (let i = 0; i < (detail ? 10 : 5); i++) {
        const k = i / (detail ? 10 : 5),
          x = s * 0.28 * k,
          y = -0.23 * k;
        for (const t of sides)
          b.face(
            i % 2 ? 0xa2aa76 : 0x738660,
            [x, y, 0],
            [x + s * 0.094 * t, y + 0.025 * t, 0.028],
            [x + s * 0.025, y - 0.021, 0.015],
          );
      }
      b.face(leaf, [0, 0, 0.014], [s * 0.064, 0.12, 0.013], [s * 0.167, 0.143, 0], [s * 0.094, 0.04, 0.027]);
      free(group, b, [0, -0.066, 0.03]).scale.setScalar(width / 0.45);
    }
    m.oval(0xdf7320, 0, -0.21 * width, 0.079, width * 0.13, width * 0.13, width * 0.13, 6);
  }
  m.add(group);
  return { group };
}

// 胴臼の木口から内側へ折り返し、餅の下までくぼませる。
export function makeMochitsuki({ detail = true, seed = 0 } = {}) {
  const group = node(),
    usu = node(group),
    kine = node(group, 0, 0.82, -0.67),
    kama = node(group, -0.87, 0, 0.17),
    oke = makeTeoke({ detail, seed }),
    ita = node(group, 0.92, 0, -0.2);
  group.add(oke);
  oke.position.set(0.48, 0, 0.39);
  const m = new Parts(detail, seed),
    n = detail ? 20 : 10;
  const profile = detail
    ? [
        [0, 0.255],
        [0.043, 0.257],
        [0.11, 0.236],
        [0.26, 0.214],
        [0.4, 0.268],
        [0.512, 0.279],
        [0.529, 0.268],
        [0.529, 0.218],
        [0.495, 0.202],
        [0.365, 0.157],
        [0.343, 0],
      ]
    : [
        [0, 0.255],
        [0.24, 0.218],
        [0.522, 0.279],
        [0.522, 0.208],
        [0.347, 0.142],
        [0.347, 0],
      ];
  for (let i = 0; i < n; i++) {
    const p = (j, k) => [profile[k][1] * Math.cos((j * tau) / n), profile[k][0], profile[k][1] * Math.sin((j * tau) / n)];
    for (let k = 1; k < profile.length; k++) {
      const inside = k >= profile.length - 3;
      m.face(
        inside ? wood : k === profile.length - 4 ? 0xe0ba82 : cedar,
        p(i, k - 1),
        p(i + 1, k - 1),
        p(i + 1, k),
        p(i, k),
        0.77 + 0.23 * Math.sin(i * 7) ** 2,
      );
    }
  }
  m.add(usu);
  const dough = new Parts(detail, seed);
  dough.loft(
    paper,
    [
      [0, 0.133, 0.133],
      [0.042, 0.175, 0.167],
      [0.113, 0.137, 0.121],
      [0.152, 0.064, 0.072],
    ],
    { count: 14, pleats: 0.05 },
  );
  const lump = dough.add(usu);
  lump.position.y = 0.346;
  function set(k) {
    lump.scale.set(1 - 0.085 * k, 0.48 + 0.52 * k, 1 - 0.085 * k);
  }
  set(1);
  const hammer = new Parts(detail, seed);
  hammer.rod(wood, [0, 0, -0.17], [0, 0, 0.76], 0.022, 0.018, detail ? 8 : 5);
  hammer.rod(cedar, [0, -0.353, 0.67], [0, 0.113, 0.67], 0.064, 0.082, detail ? 12 : 6);
  hammer.rod(wood, [0, -0.341, 0.67], [0, -0.302, 0.67], 0.066, 0.066, detail ? 10 : 5);
  hammer.add(kine);
  const pot = new Parts(detail, seed);
  pot.loft(
    0x423b33,
    [
      [0, 0.206, 0.206],
      [0.22, 0.217, 0.217],
      [0.27, 0.283, 0.283],
      [0.304, 0.216, 0.216],
    ],
    { count: 14 },
  );
  for (let i = 0; i < 2; i++) {
    const y = 0.305 + i * 0.14;
    pot.rod(cedar, [0, y, 0], [0, y + 0.14, 0], 0.225, 0.225, detail ? 14 : 7);
    pot.rod(cord, [0, y + 0.031, 0], [0, y + 0.052, 0], 0.231, 0.231, detail ? 14 : 7);
  }
  pot.box(wood, 0, 0.614, 0, 0.256, 0.058, 0.039);
  pot.add(kama);
  const board = new Parts(detail, seed);
  board.box(cedar, 0, 0.073, 0, 0.68, 0.047, 0.452);
  for (const s of sides) board.box(wood, s * 0.24, 0.025, 0, 0.043, 0.05, 0.38);
  for (let i = 0; i < (detail ? 8 : 4); i++)
    board.loft(
      paper,
      [
        [0.097, 0.044, 0.046],
        [0.119, 0.051, 0.051],
        [0.142, 0.024, 0.027],
      ].map((a) => [...a, 0.135 * ((i % 4) - 1.5), i < 4 ? -0.087 : 0.087]),
      { count: 7 },
    );
  board.add(ita);
  const tsuki = { x: 0, z: -0.941, hands: [kine.position.clone(), V(0, 0.82, -0.446)] },
    kaeshi = { x: 0, z: 0.619, hands: sides.map((x) => V(x * 0.096, 0.478, 0.079)) };
  return { group, usu, kine, kama, oke, ita, tsuki, kaeshi, mochi: { mesh: lump, set } };
}

// 三方と折敷。台の穴は奥の暗がりを小さな色面で示す。
function tray(m, x, y, z, w, stand) {
  const h = stand ? w * 0.49 : 0;
  if (stand) {
    m.box(cedar, x, y + h / 2, z, w * 0.72, h, w * 0.72);
    m.rod(cord, [x, y + h * 0.51, z + w * 0.36], [x, y + h * 0.51, z + w * 0.366], w * 0.116, w * 0.116, m.detail ? 7 : 4);
  }
  m.box(cedar, x, y + h + w * 0.046, z, w, w * 0.092, w);
  for (const s of sides) {
    m.box(straw, x + s * w * 0.48, y + h + w * 0.11, z, w * 0.041, w * 0.115, w);
    m.box(straw, x, y + h + w * 0.11, z + s * w * 0.48, w, w * 0.115, w * 0.041);
  }
}
export function makeKureichi({ goods = 'shime', seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  group.userData.wind = [];
  const n = detail ? 29 : 9;
  for (let i = 0; i < n; i++) {
    const a = -1.03 + (i * 2.06) / n,
      b = a + 2.06 / n;
    m.face(i % 3 ? straw : cedar, [a, 0.007, -0.89], [a, 0.007, 0.74], [b, 0.007, 0.74], [b, 0.007, -0.89]);
    const edge = 1.62;
    m.face(i % 2 ? straw : 0xae8d51, [a, 1.93, -0.87], [a, edge, 0.73], [b, edge, 0.73], [b, 1.93, -0.87]);
    m.face(i % 2 ? straw : cedar, [a, edge, 0.73], [a, edge - 0.089, 0.741], [b, edge - 0.095, 0.741], [b, edge, 0.73]);
  }
  for (const s of sides) {
    for (const t of sides) {
      const x = s * 0.923,
        z = t === 1 ? 0.695 : -0.816,
        y = t === 1 ? 1.62 : 1.924;
      m.rod(wood, [x, 0, z], [x, y + 0.073, z], 0.026, 0.023, detail ? 6 : 4);
      if (detail) m.rod(cord, [x, y - 0.066, z], [x, y + 0.036, z], 0.033);
    }
    m.rod(wood, [s * 0.923, 1.932, -0.87], [s * 0.923, 1.607, 0.74], 0.026);
    m.box(wood, s * 0.651, 0.143, 0.31, 0.066, 0.28, 0.501);
  }
  for (const z of [-0.81, 0.69]) m.rod(wood, [-1.049, z < 0 ? 1.905 : 1.59, z], [1.049, z < 0 ? 1.905 : 1.59, z], 0.022);
  m.box(cedar, 0, 0.301, 0.31, 1.69, 0.061, 0.592);
  if (goods === 'shime') {
    for (let i = 0; i < (detail ? 5 : 1); i++) {
      const a = makeShime({ kind: i % 2 ? 'wa' : 'kazari', width: 0.307, detail: false, seed: seed + i }).group;
      a.position.set((i - (detail ? 2 : 0)) * 0.318, 1.57, 0.686);
      group.add(a);
      group.userData.wind.push(...a.userData.wind);
    }
    for (let i = 0; i < (detail ? 3 : 1); i++) {
      const a = makeShime({ width: 1.39, detail: false, seed }).group;
      a.position.set(0, 0.354, 0.071 + 0.172 * i);
      a.rotation.x = -Math.PI / 2;
      group.add(a);
      group.userData.wind.push(...a.userData.wind);
    }
  } else if (goods === 'matsu') {
    for (let i = 0; i < (detail ? 4 : 1); i++) {
      const g = node(group, detail ? -0.624 + i * 0.39 : 0, 0.334, 0.243),
        b = new Parts(detail, seed + i);
      g.rotation.z = (i % 2 ? 1 : -1) * 0.105;
      young(g, b, seed + i);
      cane(g, b, [0.024, 0.28, 0.02], 0.66, -0.091, seed + i, true);
      b.rod(straw, [0, 0.124, 0], [0, 0.17, 0], 0.048, 0.048, 5);
      b.add(g);
      group.userData.wind.push(...g.userData.wind);
    }
  } else if (goods === 'oke') {
    for (const x of detail ? [-0.625, -0.254] : [-0.42]) {
      const bucket = makeTeoke({ water: false, detail, seed });
      bucket.position.set(x, 0.332, 0.271);
      group.add(bucket);
    }
    tray(m, 0.166, 0.332, 0.273, 0.347, true);
    if (detail) tray(m, 0.583, 0.332, 0.296, 0.342, false);
  } else {
    for (let i = 0; i < 5; i++) {
      const bat = makeHagoita({ seed: seed + i, detail });
      bat.position.set((i - 2) * 0.296, 0.411, 0.179);
      bat.rotation.x = -0.33;
      bat.rotation.z = (m.rand() - 0.5) * 0.35;
      group.add(bat);
      if (i % 2 || detail) {
        const x = (i - 2) * 0.297;
        m.oval(i % 2 ? red : green, x, 0.417, 0.453, 0.086, 0.086, 0.086, 7);
        m.rod(straw, [x, 0.403, 0.453], [x, 0.43, 0.453], 0.088, 0.088, detail ? 9 : 5);
      }
    }
    m.box(wood, 0, 0.609, 0.041, 1.397, 0.045, 0.043);
  }
  m.add(group);
  return { group, seller: V(0, 0.008, -0.414), customer: { x: 0, z: 1.035 } };
}

// 煤竹は下枝を払い、穂先だけを残す。
export function makeSusudake({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  m.rod(green, [0, -0.65, 0], [0, 2.56, 0], 0.021, 0.008, detail ? 8 : 4);
  if (detail)
    for (let i = 0; i < 8; i++) {
      const y = -0.48 + 0.36 * i,
        w = 0.023 - 0.0016 * i;
      m.rod(0x9b995a, [0, y, 0], [0, y + 0.019, 0], w, w, 4);
    }
  const n = detail ? 6 : 3;
  for (let j = 0; j < n; j++) {
    const a = j * 2.4,
      b = new Parts(detail, seed + j),
      x = 0.18 * Math.cos(a),
      z = 0.18 * Math.sin(a);
    b.rod(green, [0, 0, 0], [x, 0.386, z], 0.005, 0.002, 3);
    for (let i = 0; i < (detail ? 9 : 5); i++) {
      const t = 0.21 + i * 0.09,
        s = i % 2 ? 1 : -1;
      b.face(
        i % 2 ? leaf : green,
        [x * t, t * 0.386, z * t],
        [x * (t + 0.12) + z * 0.42 * s, t * 0.386 + 0.077, z * (t + 0.12) - x * 0.42 * s],
        [x * t + z * 0.73 * s, t * 0.386 + 0.182, z * t - x * 0.73 * s],
        [x * t + z * 0.18 * s, t * 0.386 + 0.098, z * t - x * 0.18 * s],
      );
    }
    free(group, b, [0, 1.89 + j * 0.08, 0]);
  }
  m.add(group);
  return group;
}

export function makeKagamimochi({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  if (detail) tray(m, 0, 0, 0, 0.32, true);
  else {
    m.box(cedar, 0, 0.078, 0, 0.227, 0.156, 0.227);
    m.box(cedar, 0, 0.173, 0, 0.32, 0.034, 0.32);
  }
  for (const [y, r, h] of [
    [0.19, 0.138, 0.079],
    [0.265, 0.106, 0.066],
  ]) {
    const rows = detail
      ? [
          [0, 0.82],
          [0.43, 1],
          [0.86, 0.8],
          [1, 0.47],
        ]
      : [
          [0, 1],
          [1, 0.69],
        ];
    m.loft(
      paper,
      rows.map(([k, w]) => [y + k * h, r * w, r * w]),
      { count: 9 },
    );
  }
  for (const s of sides) {
    m.face(0x3c3623, [0, 0.333, -0.019], [0, 0.333, 0.021], [s * 0.118, 0.362, 0.035], [s * 0.109, 0.362, -0.016]);
    m.face(
      0x443a25,
      [s * 0.109, 0.362, -0.016],
      [s * 0.118, 0.362, 0.035],
      [s * 0.148, 0.291, 0.053],
      [s * 0.136, 0.292, 0.008],
    );
  }
  m.loft(
    0xd9731f,
    [
      [0.333, 0.025, 0.025],
      [0.368, 0.048, 0.048],
      [0.404, 0.026, 0.026],
    ],
    { count: 7 },
  );
  m.face(green, [0, 0.404, 0], [0.029, 0.423, -0.021], [0.069, 0.41, 0], [0.028, 0.409, 0.018]);
  m.add(group);
  return group;
}

// 小正月の団子木。枝ごとに傾きと繭玉の間隔を変える。
export function makeDangogi({ seed = 0, detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  m.rod(wood, [0, 0, 0], [0.057, 1.424, 0], 0.026, 0.006, detail ? 6 : 4);
  const n = detail ? 6 : 5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39 + seed,
      h = 0.31 + (i * 0.81) / n,
      d = 0.24 + 0.19 * m.rand();
    const p = (t) => [h * 0.04 + t * d * Math.cos(a), h + 0.425 * t, t * d * Math.sin(a)];
    if (detail) m.rod(wood, p(0), p(1), 0.011, 0.004, 3);
    else m.rod(wood, p(0), p(1), 0.011, 0.005, 3);
    for (const t of detail ? [0.49, 0.96] : [0.87]) {
      const [x, y, z] = p(t),
        c = i % 3 === 0 && t > 0.7 ? 0xdc9785 : paper;
      const r = 0.032 + 0.013 * m.rand(),
        k = detail ? 4 : 3;
      const top = m.vertex([x, y + r * 1.24, z], c),
        bottom = m.vertex([x, y - r * 1.24, z], c, 0.64);
      const ring = (dy) =>
        Array.from({ length: k }, (_, j) =>
          m.vertex([x + r * Math.sin((tau * j) / k), y + dy * r, z + r * Math.cos((tau * j) / k)], c, 0.94 + dy * 0.1),
        );
      const upper = ring(detail ? 0.54 : 0),
        lower = detail ? ring(-0.54) : upper;
      for (let j = 0; j < k; j++) {
        const l = (j + 1) % k;
        m.indices.push(top, upper[j], upper[l], bottom, lower[l], lower[j]);
        if (detail) m.indices.push(lower[j], lower[l], upper[j], upper[j], lower[l], upper[l]);
      }
    }
  }
  m.add(group);
  return group;
}
