// 群れ咲くツツジ（つつじが岡の起源の、南岸の花の丘）。1 株 = でこぼこの丸い茂みに、葉と花の絵を貼った物を、数百まとめて描く。植わる時刻と、咲く時刻を、株ごとに決めておく。
import * as THREE from 'three';

import { hash } from '../legend_core.js';

/** 茂みの絵: 上の半分 = 葉だけ・下の半分 = 花ざかり（同じ所に、同じ葉）。花は白で描き、株の色を掛ける。 */
function bushTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const x = cv.getContext('2d');
  const leaves = (y0) => { x.fillStyle = '#2d4a24'; x.fillRect(0, y0, 512, 256); for (let i = 0; i < 1500; i++) { const px = hash(i * 1.7) * 512, py = y0 + hash(i * 2.9) * 256, r = 5 + 6 * hash(i * 4.1); x.fillStyle = ['#2a4722', '#3a5f2c', '#4c7a37', '#5f8f45', '#24401f'][i % 5]; x.beginPath(); x.ellipse(px, py, r, r * 0.42, hash(i * 5.3) * 6.28, 0, 7); x.fill(); } };
  leaves(0); leaves(256);
  x.save(); x.beginPath(); x.rect(0, 256, 512, 256); x.clip();
  for (let i = 0; i < 640; i++) {
    const px = hash(i * 7.1 + 3) * 512, py = 256 + hash(i * 9.3 + 5) * 256, r = 8 + 5 * hash(i * 3.7), a0 = hash(i) * 6.28;
    for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * 6.283; x.fillStyle = `rgba(255,255,255,${0.86 + 0.14 * (k % 2)})`; x.beginPath(); x.ellipse(px + Math.cos(a) * r * 0.52, py + Math.sin(a) * r * 0.52, r * 0.56, r * 0.4, a, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(214,214,214,.95)'; x.beginPath(); x.arc(px, py, r * 0.2, 0, 7); x.fill();
  }
  x.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
/** でこぼこの、丸い茂み（底は開いている）。およそ 100 の三角形。 */
function bushGeometry() {
  const cols = 10, rows = 5, pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const a = ((i % cols) / cols) * Math.PI * 2, b = (j / rows) * Math.PI * 0.56, r = 0.5 * (1 + 0.12 * Math.sin(a * 3 + j) + 0.08 * Math.cos(a * 5 - j * 2));
    pos.push(Math.cos(a) * Math.sin(b) * r, Math.max(-0.02, 0.62 * Math.cos(b) * (1 + 0.1 * (j / rows) * Math.sin(a * 4 + j * 1.7)) + 0.07), Math.sin(a) * Math.sin(b) * r);
    uv.push((i / cols) * 2, 1 - j / rows);
    if (i && j) { const k = j * (cols + 1) + i; idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const HUES = [0xe0407a, 0xf07aa6, 0xffffff, 0xd8305e, 0xf59ab8, 0xf25a52, 0xe85a9a];

/**
 * ツツジの群れ。list = [{ p 根もと（Vector3）, s 大きさ, t 植わる秒, bloom 咲き始めの秒, hue 色の番号, grow [育ち始め, 育ち終わりの秒, 倍率]（無くてよい） }]。set(t, held) を毎こま（時刻だけで決まる）。
 * held = { i 株の番号, p 根もと（Vector3） }。人が抱いて運ぶ苗のように、1 株だけ、置き場をじかに決める。
 * 高さの決まらない所（地面に合わせる）は、place(関数 (株) → 高さ) を、地面が変わったときに呼ぶ。
 */
export function makeAzaleas(list) {
  const geo = bushGeometry(), n = list.length, bl = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), uT = { value: 0 };
  const mat = new THREE.MeshLambertMaterial({ map: bushTexture() });
  const mesh = new THREE.InstancedMesh(geo, mat, n), O = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { c.setHex(HUES[(b.hue ?? i) % HUES.length]); bl.setXYZW(i, b.bloom, c.r, c.g, c.b); });
  geo.setAttribute('aBloom', bl);
  mat.onBeforeCompile = (s) => { // 花の絵へ、株ごとの時刻で、まだらに変わる
    s.uniforms.uT = uT;
    s.vertexShader = `attribute vec4 aBloom; varying vec4 vBloom;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBloom=aBloom;');
    s.fragmentShader = `uniform float uT; varying vec4 vBloom; float zh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float zn(vec2 p){ vec2 b=floor(p), t=fract(p); t=t*t*(3.-2.*t); return mix(mix(zh(b),zh(b+vec2(1,0)),t.x),mix(zh(b+vec2(0,1)),zh(b+1.),t.x),t.y); }\n${s.fragmentShader}`.replace('#include <map_fragment>', `
      vec2 q=vec2(vMapUv.x,vMapUv.y*.5); vec4 leaf=texture2D(map,q+vec2(0.,.5)), full=texture2D(map,q);
      float k=clamp((uT-vBloom.x)/1.5,0.,1.), h=.55*zn(vMapUv*vec2(26.,22.))+.45*zn(vMapUv*vec2(61.,53.)), petal=smoothstep(.16,.42,min(full.r,min(full.g,full.b)));
      float on=petal*smoothstep(h*.8,h*.8+.2,k); diffuseColor.rgb*=mix(leaf.rgb,full.rgb*vBloom.yzw*1.12,on);`);
  };
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { touch: true, stay: true });
  return {
    mesh,
    place(f) { list.forEach((b) => { b.y = f(b); }); },
    set(t, held = null) {
      uT.value = t;
      let any = false;
      list.forEach((b, i) => {
        const u = Math.min(1, Math.max(0, (t - b.t) / 0.9)), g = u === 0 ? 0 : 1 - (1 - u) ** 3 * Math.cos(u * 7); // 少しはずんで、立ち上がる
        any ||= g > 0;
        if (held?.i === i) O.position.copy(held.p); else O.position.set(b.p.x, (b.y ?? b.p.y) - 0.04, b.p.z);
        O.rotation.set(0.03 * Math.sin(t * 1.3 + i), i * 2.4, 0.03 * Math.cos(t * 1.1 + i * 2));
        const big = b.grow ? 1 + (b.grow[2] - 1) * THREE.MathUtils.smoothstep(t, b.grow[0], b.grow[1]) : 1, w = b.s * g * big;
        O.scale.set(w, w * (0.9 + 0.2 * hash(i)), w);
        if (g <= 0) O.scale.setScalar(1e-5);
        O.updateMatrix();
        mesh.setMatrixAt(i, O.matrix);
      });
      mesh.visible = any;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * 花の足もとの草地（散った花びら入り）。まん中から外へ、ふぞろいな縁で広がる。lay(ground)（mizu.js の groundPatch）で地面にそわせ、set(d) で、広がった半径（m）。
 */
export function makeMeadow({ at = [0, 0], max = 34, segs = 64, rings = 15 } = {}) {
  const n = (segs + 1) * (rings + 1), pos = new Float32Array(n * 3), dist = new Float32Array(n), idx = [], pts = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= segs; i++) { const a = (i / segs) * Math.PI * 2, r = max * (j / rings) ** 1.2, k = j * (segs + 1) + i; pts.push([at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r]); dist[k] = r; if (i && j) idx.push(k - segs - 2, k - segs - 1, k, k - segs - 2, k, k - 1); }
  const geo = new THREE.BufferGeometry(), uD = { value: 0 };
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(dist, 1));
  geo.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uD = uD;
    s.vertexShader = `attribute float aR; varying float vR; varying vec2 vG;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vR=aR; vG=position.xz;');
    s.fragmentShader = `uniform float uD; varying float vR; varying vec2 vG;
      float mh(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float mn(vec2 p){ vec2 b=floor(p), t=fract(p); t=t*t*(3.-2.*t); return mix(mix(mh(b),mh(b+vec2(1,0)),t.x),mix(mh(b+vec2(0,1)),mh(b+1.),t.x),t.y); }\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float e=uD-vR+3.2*(mn(vG*.6)-.5)+1.4*(mn(vG*1.9)-.5); if(e<0.) discard;
      float g=mn(vG*9.)*.6+mn(vG*23.)*.4; vec3 grass=mix(vec3(.085,.15,.045),vec3(.24,.34,.10),g);
      vec2 c=floor(vG*13.); float r=mh(c), p=step(.80,r)*smoothstep(.42,.24,length(fract(vG*13.)-.5-.18*(vec2(mh(c+3.),mh(c+7.))-.5)))*smoothstep(3.,8.,e);
      diffuseColor.rgb=mix(grass,mix(vec3(.80,.16,.34),vec3(.95,.55,.68),mh(c+11.)),p); diffuseColor.a*=smoothstep(0.,1.1,e)*(.72+.28*g);`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.ghost = true;
  let laid = null;
  return {
    mesh,
    lay(ground) { if (laid === ground) return; laid = ground; pts.forEach(([x, y], k) => { pos[k * 3] = -x; pos[k * 3 + 1] = ground.z(x, y) + 0.05; pos[k * 3 + 2] = y; }); geo.attributes.position.needsUpdate = true; },
    set(d) { mesh.visible = d > 0.05; uD.value = d; },
  };
}
