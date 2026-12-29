// 絹と髪と、自分でも光る材料（伝説の景の、清竜権現・竜神の妻・お辻の方の姿に使う）。
// 着物の布と髪は、時刻と体の姿勢だけで決まる（前のこまを覚えない）。
import * as THREE from 'three';

import { clamp01, lerp, sm } from '../legend_core.js';
import { FigureMesh } from '../figure_mesh.js';
import { armorMount } from '../legend_props.js';

export const TAU = Math.PI * 2, sides = [-1, 1], HAIR = 0x17110f;

/** shining に渡す値の組。glow = 自分で光る割合・show = 形になっている割合・sweep = 体を上る光の帯の高さ（世界の y。-99 で無し）・sweepC = その色。 */
export const makeShine = (glow = 0.5) => ({ glow: { value: glow }, show: { value: 1 }, sweep: { value: -99 }, sweepC: { value: new THREE.Color(0x8ff0d8) }, edge: { value: new THREE.Color(1, 0.6, 0.18) } });
/**
 * 自分でも光る材料。頂点の色を、glow の割合だけ、灯りに頼らず明るくする。show（0〜1）で、光の中から、まだらに形になる（縁が edge の色に光る）。
 * sweep の高さに、鱗の形の光の帯が走る。景の全部で同じ組を使う（人の体・着物・髪・扇が、いっしょに現れて、いっしょに消える）。
 */
export function shining(mat, u) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGlow: u.glow, uShow: u.show, uSweep: u.sweep, uSweepC: u.sweepC, uEdge: u.edge });
    s.vertexShader = `varying vec3 vRise;\n${s.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n  vRise=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `uniform float uGlow,uShow,uSweep; uniform vec3 uSweepC,uEdge; varying vec3 vRise;
      float gh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float gn(vec3 x){ vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(gh(p),gh(p+vec3(1,0,0)),f.x),mix(gh(p+vec3(0,1,0)),gh(p+vec3(1,1,0)),f.x),f.y),mix(mix(gh(p+vec3(0,0,1)),gh(p+vec3(1,0,1)),f.x),mix(gh(p+vec3(0,1,1)),gh(p+vec3(1,1,1)),f.x),f.y),f.z); }
      float gscale(vec2 q){ q.x+=.5*mod(floor(q.y),2.); vec2 c=fract(q)-vec2(.5,0.); return smoothstep(.10,.0,abs(length(c*vec2(1.,.9))-.5)); }
      ${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*uGlow;
      if(uSweep>-90.){ float sb=exp(-pow((vRise.y-uSweep)*4.5,2.))+.35*smoothstep(uSweep,uSweep-.5,vRise.y); totalEmissiveRadiance += uSweepC*sb*(.10+1.25*gscale(vec2((vRise.x-vRise.z)*11.,vRise.y*13.))); }
      if(uShow<.999){ float ge=uShow*1.12-(.62*gn(vRise*11.)+.38*gn(vRise*27.)); if(ge<0.) discard; totalEmissiveRadiance += uEdge*(1.15*smoothstep(.16,0.,ge)+.55*(1.-uShow)); }`);
  };
  mat.customProgramCacheKey = () => 'shining';
  return mat;
}

/** 作り方（FigureMesh を受け取る関数）から、メッシュを作る。 */
export function figMesh(build, mat) {
  const m = new FigureMesh(true);
  build(m);
  return new THREE.Mesh(m.geometry(), mat);
}

/** 毎こま形を変える布。rows × cols の格子（{ rows, cols, color(縦 0〜1, 横 0〜1) → [色, 明るさ], uv? }）を何枚か、1 つの網に。 */
export function cloth(sheets, mat) {
  let n = 0;
  const idx = [], col = [], uv = [], c = new THREE.Color();
  for (const s of sheets) {
    s.at = n;
    for (let j = 0; j < s.rows; j++) for (let i = 0; i < s.cols; i++) {
      const [hex, light] = s.color(j / (s.rows - 1), i / (s.cols - 1));
      c.setHex(hex).multiplyScalar(light);
      col.push(c.r, c.g, c.b);
      uv.push(...(s.uv ? s.uv(j / (s.rows - 1), i / (s.cols - 1)) : [0.02, 0.02]));
      const k = n + j * s.cols + i;
      if (i && j) idx.push(k - s.cols - 1, k - s.cols, k, k - s.cols - 1, k, k - 1);
    }
    n += s.rows * s.cols;
  }
  const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, sheets, put(s, j, i, x, y, z) { pos.setXYZ(s.at + j * s.cols + i, x, y, z); }, done() { pos.needsUpdate = true; geo.computeVertexNormals(); } };
}

/** 顔と首を、白粉の白に。唇を紅に（skin = もとの肌の色）。返り値は、人のメッシュの部位の一覧。 */
export function whiten(f, skinHex, to = 0xfff1e4) {
  const geo = f.mesh.geometry, col = geo.attributes.color.clone(), parts = geo.userData.parts, h0 = parts.findIndex((q) => q.name === 'head');
  geo.setAttribute('color', col);
  const skin = new THREE.Color(skinHex), white = new THREE.Color(to), q = new THREE.Color();
  const from = parts[h0].start / 3, till = (parts[h0 + 1]?.start ?? 1e12) / 3;
  for (let i = 0; i < col.count; i++) {
    q.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const l = q.r / skin.r, head = i >= from && i < till, near = head ? 0.06 : 0.03;
    if (Math.abs(q.g / skin.g - l) < near && Math.abs(q.b / skin.b - l) < near && l > 0.5) { const k = head ? lerp(1, Math.min(1.05, l), 0.7) : l; col.setXYZ(i, white.r * k, white.g * k, white.b * k); }
    else if (head && q.r > 3.0 * q.g && q.r > 0.15) col.setXYZ(i, 0.72, 0.06, 0.07);
  }
  return parts;
}
/** 人のメッシュから、部位（脚・裾など）を描かなくする。 */
export function dropParts(f, names) {
  const geo = f.mesh.geometry, parts = geo.userData.parts, index = geo.index.array, keep = [];
  const cut = parts.map((p, i) => [p.name, p.start / 3, (parts[i + 1]?.start ?? 1e12) / 3]).filter(([n]) => names.includes(n));
  for (let i = 0; i < index.length; i += 3) if (!cut.some(([, a, b]) => index[i] >= a && index[i] < b)) keep.push(index[i], index[i + 1], index[i + 2]);
  geo.setIndex(keep);
}
/** 人の部位（head・body）に、物を付けて動かす。返り値 { mount, follow }。follow は、set のあとに呼ぶ。物は、身長の係数 1 の人の寸法で作る。 */
export function wearOn(f, name, mesh) {
  const mount = new THREE.Group();
  mesh.scale.setScalar(f.spec.h);
  mount.add(mesh);
  f.group.add(mount);
  return { mount, follow: armorMount(f.mesh.geometry, name, 0, mount) };
}
/** まん中で分けて耳を隠し、後ろへ下ろした髪の、頭に付く分。deco(m) で、飾りを足す。頭の向き（figure.js の headAngles）に合わせて回す。 */
export function hairCap(f, mat, deco = null) {
  const parts = f.mesh.geometry.userData.parts, rest = parts.find((q) => q.name === 'head').rest, ch = Math.cos(rest), sh = Math.sin(rest);
  return figMesh((m) => {
    m.oval(HAIR, 0, 1.49, -0.052, 0.094, 0.11, 0.08, 14);
    m.oval(HAIR, 0, 1.553, -0.012, 0.096, 0.064, 0.112, 14);
    m.oval(HAIR, 0, 1.45, -0.095, 0.074, 0.09, 0.05, 12);
    for (const s of sides) {
      m.oval(HAIR, 0.074 * s, 1.5, -0.004, 0.034, 0.078, 0.082, 10);
      m.oval(HAIR, 0.05 * s, 1.567, 0.046, 0.056, 0.036, 0.056, 10);
      m.oval(HAIR, 0.083 * s, 1.52, 0.044, 0.018, 0.05, 0.03, 8);
    }
    deco?.(m);
    m.transform(0, (x, y, z) => [x * ch + z * sh, y, z * ch - x * sh]);
  }, mat);
}
/**
 * 背に下ろした長い髪と、顔の両わきの房（wearOn で頭に付けた hairCap の mount から垂れる）。len = 長さ（m。身長の係数 1）。
 * update(mount, t, { wind, floor }) を、follow のあとに呼ぶ。floor = 床の高さ（体の局所。これより下へは垂れず、後ろへ流れる）。float = 宙で、後ろへなびく割合・lean = 着物の背にそって、後ろへ離れる割合。
 * 顔の両わきの房は、深く頭を下げると、頬にそって顎のほうへ寄る（真下へ垂らすと、うつむいた顔から、角のように突き出して見える）。
 */
export function longHair(f, mat, { len = 1.12, side = 0.44 } = {}) {
  const k = f.spec.h, back = { rows: 20, cols: 7, color: (v, u) => [HAIR, 1 + 0.8 * Math.max(0, Math.cos((u - 0.38) * 9))] }, locks = sides.map((s) => ({ rows: 9, cols: 3, s, color: () => [HAIR, 1.2] }));
  const net = cloth([back, ...locks], mat), M = new THREE.Matrix4(), A = new THREE.Vector3(), chin = new THREE.Vector3();
  return {
    mesh: net.mesh,
    update(mount, t, { wind = 1, floor = -99, float = 0, lean = 0.13 } = {}) {
      mount.updateWorldMatrix(true, false);
      M.copy(f.group.matrixWorld).invert().multiply(mount.matrixWorld);
      A.set(0, 1.47 * k, -0.128 * k).applyMatrix4(M);
      let y = A.y, z = A.z;
      const step = (len * k) / (back.rows - 1);
      for (let j = 0; j < back.rows; j++) {
        const v = j / (back.rows - 1), sw = 0.09 * v * v * Math.sin(t * 1.15 + v * 2.6) * wind;
        if (j) { // 下へ垂れ、床に着いたら後ろへ
          const free = clamp01((y - floor) / step);
          y -= step * free * (1 - 0.06 * v); z -= step * Math.sqrt(1 - free * free) + step * (lean + 0.5 * float * v);
        }
        const W = lerp(0.15, 0.21, sm(v * 3)) * (1 - 0.35 * v ** 3) * k;
        for (let i = 0; i < back.cols; i++) { const u = i / (back.cols - 1) - 0.5; net.put(back, j, i, A.x + u * W + sw * 0.7, y + 0.01, z - 0.045 * Math.cos(u * 3) + sw); }
      }
      chin.set(0, -1, 0).transformDirection(M);
      const low = sm((0.86 + chin.y) / 0.6), dy = -(1 - 0.62 * low) + 0.8 * low * chin.y, dz = 0.8 * low * chin.z, dl = Math.hypot(dy, dz) || 1; // うつむきの深さ（0〜1）と、房の下がる向き
      for (const s of locks) {
        A.set(s.s * 0.093 * k, 1.5 * k, 0.035 * k).applyMatrix4(M);
        for (let j = 0; j < s.rows; j++) {
          const v = j / (s.rows - 1), sw = 0.02 * v * Math.sin(t * 1.6 + v * 3 + s.s) * wind;
          for (let i = 0; i < 3; i++) { const u = i / 2 - 0.5; net.put(s, j, i, A.x + s.s * (0.012 + lerp(0.03, -0.035, low) * v) + u * 0.034 + sw * (1 - low), Math.max(floor, A.y + (dy / dl) * side * v * k - 0.05 * low * Math.sin(v * 3.1)), A.z + (dz / dl) * side * v * k + (0.05 * Math.sin(v * 2.6) + 0.045 * v) * (1 - low) - Math.abs(u) * 0.01); }
        }
      }
      net.done();
    },
  };
}
