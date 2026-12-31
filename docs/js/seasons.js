// 設計図の樹形には触れず、同じ板の絵を替える。升の順序は town_parts._leaf_slot と共通。
import * as THREE from 'three';

export const SEASON_ORDER = ['natsu', 'haru', 'aki', 'fuyu', 'yuki'];
const sheets = new Map();
const autumn = ['#bc4929', '#a83026', '#d9531f', '#df8322', '#e7b737', '#9f5627'];

function twigs(g, random) {
  g.lineCap = 'round';
  function fork(x, y, angle, length, width, depth) {
    const a = angle + (random() - .5) * .36;
    const u = x + length * Math.cos(a), v = y + length * Math.sin(a);
    g.strokeStyle = depth > 2 ? '#48362a' : '#624b39';
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + u) / 2 + random() * 6 - 3, (y + v) / 2 + 3, u, v);
    g.stroke();
    if (!depth) return;
    for (const side of [-1, 1]) {
      fork(u, v, a * .83 - .17 * Math.PI / 2 + side * (.26 + random() * .49),
        length * (.59 + random() * .25), Math.max(1.35, width * .69), depth - 1);
    }
  }
  // 板の中心が実際の枝先。下側にも短い側枝を回す。
  for (let j = 0; j < 10; j++) fork(128, 132, -.5 * Math.PI + (j - 4.5) * .55, 31 + random() * 10, 5, 4);
}

/** 桜: 葉の房の形（すき間と、ふちの凹凸）をそのまま花の房にして、枝の上に重ねる。すき間なく塗ると、遠くで、紙を重ねた箱に見える。 */
function blossoms(g, leaves, random) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const f = c.getContext('2d');
  f.drawImage(leaves, 0, 0);
  f.globalCompositeOperation = 'source-atop';
  f.globalAlpha = .84;
  f.fillStyle = '#eec3cb';
  f.fillRect(0, 0, 256, 256);
  f.globalAlpha = 1;
  const pink = ['#cf949f', '#e3aeb8', '#f0c8cf', '#fae0e2', '#fff3ef'];
  for (let i = 0; i < 900; i++) {
    const x = random() * 256, y = random() * 256, a = random() * 6.283;
    f.fillStyle = pink[Math.min(4, Math.floor((1 - y / 256) * 2.2 + random() * 2.9))];
    f.beginPath();
    for (let k = 0; k < 5; k++) {
      const t = a + k * 1.257;
      f.ellipse(x + 2.7 * Math.cos(t), y + 2.7 * Math.sin(t), 2.9, 2.2, t, 0, 6.284);
    }
    f.fill();
    f.fillStyle = '#c98089';
    f.fillRect(x - .7, y - .7, 1.4, 1.4);
  }
  g.drawImage(c, 0, 0);
}

export function seasonalLeaves(summer, season) {
  if (!summer || !season) return summer;
  const key = Math.min(season, 3); // 雪も冬枝に重ねる
  if (sheets.has(key)) return sheets.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  let seed = 1851;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let slot = 0; slot < 8; slot++) {
    g.save();
    g.translate(slot * 512, 0);
    g.beginPath();
    g.rect(0, 0, 256, 256);
    g.clip();
    if (slot >= 2 && (key === 3 || (key === 1 && slot === 2))) {
      twigs(g, random);
      if (key === 1) blossoms(g, summer.image, random);
    } else {
      g.drawImage(summer.image, 0, 0);
      if (slot) {
        // 元の葉の陰影を残し、若葉は透かす。
        g.globalCompositeOperation = 'source-atop';
        g.globalAlpha = slot === 1 ? .26 : key === 1 ? .48 : .76;
        g.fillStyle = slot === 1 ? ['','#95be48','#173927','#0d2922'][key]
          : key === 1 ? '#b4cb49' : autumn[slot - 2];
        g.fillRect(0, 0, 256, 256);
        if (key === 1 && slot > 2) {
          g.globalCompositeOperation = 'destination-out';
          g.globalAlpha = .86;
          for (let i = 0; i < 85; i++) {
            g.beginPath();
            g.ellipse(random()*256, random()*256, 10, 6, random()*3, 0, 6.284);
            g.fill();
          }
        }
      }
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = summer.colorSpace;
  tex.anisotropy = summer.anisotropy;
  tex.repeat.x = 1 / 16;
  sheets.set(key, tex);
  return tex;
}

export const seasonBody = /* glsl */ `
// 夏は田の刈り株の筋だけを青田にする。
if (uSeason == 0 && uPlant == 4 && uEvMode == 0) {
  diffuseColor.rgb = vec3(.095,.35,.038) * (.68 + diffuseColor.g);
}
if (uSeason != 0 && uPlant != 0 && uEvMode == 0) {
  bool spring = uSeason == 1, fall = uSeason == 2;
  vec2 q = vTbWorld.xz / 256.;
  float grain = texture2D(uGrain, q * 6.).r;
  float luma = dot(diffuseColor.rgb, vec3(.3,.55,.15));
  if (uPlant == 1) {
    diffuseColor.rgb *= spring ? vec3(1.52,1.54,1.03) : fall ? vec3(1.29,1.02,.82) : vec3(.62,.74,.8);
    if (fall) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.16,.03), .55*smoothstep(.75,.96,grain));
  } else if (uPlant == 2) {
    diffuseColor.rgb = (spring ? vec3(.84,1.41,.32) : fall ? vec3(1.48,1.21,.41) : vec3(1.72,1.36,.76)) * luma * 1.24;
  } else if (uPlant == 6) {
    // 春の「竹の秋」: 所どころが、うすく黄ばむ。秋冬にも葉は落とさない。
    if (spring) diffuseColor.rgb *= mix(vec3(1.05,1.03,.95), vec3(1.24,1.04,.83), smoothstep(.3,.75,grain));
  } else if (uPlant == 5) {
    // 屋敷の菜園の野菜: 冬も青い（大根・葱・冬菜）。春は若く明るく、秋から冬は少し沈む
    diffuseColor.rgb *= spring ? vec3(1.24,1.2,.98) : fall ? vec3(1.03,.98,.88) : vec3(.83,.9,.86);
  } else if (uPlant == 3 || uPlant == 4) {
    if (spring && uPlant == 3) {
      float rim = 1. - abs(normalize(cameraPosition - vTbWorld).y);
      diffuseColor.rgb = mix(vec3(.11,.19,.15),vec3(.55,.67,.77), rim*rim) * (.87+.24*grain);
    } else if (spring || fall) {
      diffuseColor.rgb = (spring ? vec3(.21,.42,.067) : vec3(.63,.397,.064)) * (.63 + luma + grain*.29);
    }
  }
}
`;

// 通行経路を現地座標に一度だけ焼く。幅の違う帯を重ね、中心ほど深く踏む。
// 通行人そのものは動いても、足跡の帯は動かない。
export function tracks(bounds, paths, objects, meshes) {
  const [x0, y0, x1, y1] = bounds;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = Math.round(c.width * (y1-y0) / (x1-x0));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(c.width / (x1-x0), c.height / (y1-y0));
  g.translate(-x0, -y0);
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const { points } of Object.values(paths || {})) {
    if (!points?.length) continue;
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  }
  for (const o of objects) {
    if (!o.type.startsWith('gate.') || !o.anchor) continue;
    const [x, y] = o.anchor;
    g.moveTo(x, y);
    g.lineTo(x + .1, y);
  }
  for (const [width, color] of [[4.6, '#490000'], [2.9, '#a00'], [1.6, '#f00']]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  // 赤は人の経路。緑には全域版の道を直接塗り、経路の無い通りでも両端に雪を残す。
  const w = c.width, h = c.height;
  const data = g.getImageData(0, 0, w, h).data;
  const sx = w / (x1 - x0), sy = h / (y1 - y0);
  for (const mesh of meshes || []) {
    if (mesh.material.name !== 'road_soil' || !mesh.geometry.index) continue;
    const pos = mesh.geometry.attributes.position.array, index = mesh.geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const i0 = index[i] * 3, i1 = index[i + 1] * 3, i2 = index[i + 2] * 3;
      const ax = (pos[i0] - x0) * sx, ay = (-pos[i0 + 2] - y0) * sy;
      const bx = (pos[i1] - x0) * sx, by = (-pos[i1 + 2] - y0) * sy;
      const cx = (pos[i2] - x0) * sx, cy = (-pos[i2 + 2] - y0) * sy;
      const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(denom) < 1e-4) continue;
      const inv = 1 / denom;
      const xMin = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const xMax = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
      const yMin = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const yMax = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let py = yMin; py <= yMax; py++) {
        const y = py + .5, row = py * w;
        for (let px = xMin; px <= xMax; px++) {
          const x = px + .5;
          const w1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) * inv;
          const w2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) * inv;
          if (w1 >= -1e-5 && w2 >= -1e-5 && w1 + w2 <= 1 + 1e-5) {
            const k = (row + px) * 4;
            data[k + 1] = 255;
            data[k + 3] = 255;
          }
        }
      }
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export const snowBody = /* glsl */ `
if (uSeason == 4 && uEvMode == 0 && uSnow != 0) {
  vec2 p = vTbWorld.xz / 256.;
  float fleck = texture2D(uGrain, p*11. + vTbWorld.y*.04).r;
  float drift = texture2D(uGrain, p*.71).r;
  float grain = .66*fleck + .34*drift;
  // 建物は三角形の実際の傾き、葉の板は樹冠から外へ向く法線、地面・道は頂点の滑らかな法線を使う。
  #ifdef TB_FOLIAGE
    float cover = smoothstep(-.13,.48,vCrownUp + .52*(grain-.5));
  #elif defined(TB_GROUND_UP)
    float mottle = .55*grain + .45*texture2D(uGrain, p*3.1 + .37).r;
    float cover = smoothstep(.52,.85,vGroundUp + .30*(mottle-.5));
  #else
    vec3 face = normalize(cross(dFdx(vTbWorld), dFdy(vTbWorld)));
    float up = gl_FrontFacing ? face.y : -face.y;
    float cover = smoothstep(.43,.78,up + .23*(grain-.5));
    if (uSnow == 2) cover = smoothstep(.04,.44,up + .25*(grain-.5));
  #endif
  #ifdef TB_GROUND
    if (uSnow == 3 || uSnow == 4) {
      vec2 at = (vTbWorld.xz - uEdge.xy) / max(uEdge.zw - uEdge.xy, vec2(1.));
      at.y = 1.-at.y;
      vec2 mark = texture2D(uTracks, at).rg;
      vec2 stepUV = vec2(2.15) / max(uEdge.zw - uEdge.xy, vec2(1.));
      float edge = min(min(texture2D(uTracks,at+vec2(stepUV.x,0.)).g,
                           texture2D(uTracks,at-vec2(stepUV.x,0.)).g),
                       min(texture2D(uTracks,at+vec2(0.,stepUV.y)).g,
                           texture2D(uTracks,at-vec2(0.,stepUV.y)).g));
      float worn = max(mark.r, mark.g * edge * .72);
      float scuff = smoothstep(.12,.90,worn + (grain-.5)*.53 + (drift-.5)*.26);
      cover *= 1. - scuff*.93;
    }
  #endif
  float relief = dot(diffuseColor.rgb,vec3(.29,.57,.14));
  vec3 powder = vec3(.81,.88,.97)*(.78 + .21*grain + .32*min(.55,relief));
  diffuseColor.rgb = mix(diffuseColor.rgb,powder,cover*(.87 + .10*grain));
}
`;
