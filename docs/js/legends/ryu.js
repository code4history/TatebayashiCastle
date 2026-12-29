// 芝居のできる竜（善導寺の竜の井の、竜神の妻の正体）。体・角・爪は legend_beasts.js の makeDragon。ここでは、目とまぶた・なびく髭とたてがみ・頭の向き・闇に浮かぶ縁の光・体を走る光の輪・光にほどける材料を足す。
// 姿は、体の線（spine）と、頭の向きと、顔の値（口・まぶた・目の光）だけで決まる。前のこまを覚えない。
import * as THREE from 'three';

import { lerp, sm } from '../legend_core.js';
import { makeDragon } from '../legend_beasts.js';
import { glowSprite } from '../legend_kit.js';
import { cloth, sides } from './kinu.js';

const TEAL = 0x23494f, TIP = 0x9fe6d6;

/** 竜の材料に、縁の光・体を走る光の輪・ほどけ方を足す。 */
function scaly(mat, u) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGlow: u.glow, uShow: u.show, uRim: u.rim, uRimC: u.rimC, uRing: u.ring, uRingK: u.ringK, uRingC: u.ringC });
    s.vertexShader = `varying vec3 vRise;\n${s.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n  vRise=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `uniform float uGlow,uShow,uRim,uRing,uRingK; uniform vec3 uRimC,uRingC; varying vec3 vRise;
      float rh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float rn(vec3 x){ vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(rh(p),rh(p+vec3(1,0,0)),f.x),mix(rh(p+vec3(0,1,0)),rh(p+vec3(1,1,0)),f.x),f.y),mix(mix(rh(p+vec3(0,0,1)),rh(p+vec3(1,0,1)),f.x),mix(rh(p+vec3(0,1,1)),rh(p+vec3(1,1,1)),f.x),f.y),f.z); }
      ${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*uGlow;
      { float rf=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2); totalEmissiveRadiance += uRimC*rf*uRim; }
      #ifdef USE_MAP
        float along=vMapUv.y/27.;
      #else
        float along=1.;
      #endif
      totalEmissiveRadiance += uRingC*uRingK*exp(-pow((along-uRing)*13.,2.))*(.5+.5*diffuseColor.g*2.);
      if(uShow<.999){ float ge=uShow*1.12-(.62*rn(vRise*4.2)+.38*rn(vRise*11.)); if(ge<0.) discard; totalEmissiveRadiance += uRimC*(1.5*smoothstep(.14,0.,ge)+.8*(1.-uShow)); }`);
  };
  mat.customProgramCacheKey = () => 'scaly';
  return mat;
}

/**
 * 竜。size = 体の太さの倍率（1 で、胴のいちばん太い所の半径 0.35 m）。
 * set({ t, spine, dir, jaw, lid, gaze, glow, show, rim, ring, ringK, wind })
 *   spine(u) … 尾（0）から頭の付け根（1）への、体の線（この物の局所の Vector3）。dir … 顔の向く向き（Vector3）
 *   jaw 口の開き 0〜1・lid まぶた 0（見開く）〜1（閉じる）・gaze 目の光・rim 縁の光・ring（0 = 尾 〜 1 = 頭）と ringK で、体を走る光の輪・droop たてがみと髭が、重さで垂れる割合
 */
export function makeRyu({ size = 1.25 } = {}) {
  const u = { glow: { value: 0.12 }, show: { value: 1 }, rim: { value: 0.5 }, rimC: { value: new THREE.Color(0x58d6c4) }, ring: { value: -1 }, ringK: { value: 0 }, ringC: { value: new THREE.Color(0xffdf90) } };
  let line = null;
  const Q = new THREE.Vector3(), d = makeDragon((s) => Q.copy(line(s)).multiplyScalar(1 / size).clone(), { bare: true, legsAt: [0.34, 0.7], smooth: true });
  d.group.traverse((o) => { if (o.isMesh) scaly(o.material, u); });
  const { head, jaw } = d;
  // 目: 金の玉に縦の瞳・上下のまぶた・にじむ光
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc83c, transparent: true }), slit = new THREE.MeshBasicMaterial({ color: 0x1a0c04, transparent: true }), skin = scaly(new THREE.MeshLambertMaterial({ color: 0x2f6f68, side: THREE.DoubleSide }), u);
  const eyes = sides.map((s) => {
    const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), gold), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), slit), up = new THREE.Mesh(new THREE.SphereGeometry(0.0685, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.53), skin), low = up.clone(), light = glowSprite(0xffb52e, 0.55, 0);
    g.position.set(s * 0.2, 0.092, 0.306);
    g.rotation.y = s * 0.62; // 少し外を向く
    pupil.scale.set(0.32, 0.86, 0.4); pupil.position.z = 0.047;
    low.scale.set(0.99, -0.99, 0.99);
    light.position.z = 0.09;
    g.add(ball, pupil, up, low, light);
    head.add(g);
    return { g, pupil, up, low, light };
  });
  // たてがみ: 頭の後ろへ流れる毛束。髭: 上あごの両わきから、長く弧を描く 2 本
  const locks = sides.flatMap((s) => Array.from({ length: 13 }, (_, i) => ({ rows: 8, cols: 3, s, i, len: 0.85 + 0.4 * Math.sin(i * 1.9 + 1), color: (v, w) => [v > 0.72 ? TIP : i % 2 ? 0x2f7f7c : TEAL, 0.8 + 0.35 * v + (w === 0.5 ? 0.12 : 0)] })));
  const crest = Array.from({ length: 9 }, (_, i) => ({ rows: 8, cols: 3, top: true, i, len: 0.8 + 0.3 * Math.cos(i * 2.2), color: (v, w) => [v > 0.75 ? TIP : i % 2 ? TEAL : 0x2f7f7c, 0.8 + 0.35 * v + (w === 0.5 ? 0.12 : 0)] }));
  const whisk = sides.map((s) => ({ rows: 22, cols: 5, whisker: true, s, color: (v) => [0xe9dcae, 0.85 + 0.3 * v] }));
  const mane = cloth([...locks, ...crest, ...whisk], scaly(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), u));
  mane.mesh.castShadow = true;
  head.add(mane.mesh);
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Gv = new THREE.Vector3(), Qi = new THREE.Quaternion();
  /** 額（目の間の少し上）の、頭の座標。手が触れる所。 */
  const brow = new THREE.Vector3(0, 0.205, 0.17);
  return {
    group: d.group, head, brow, uniforms: u,
    /** 目の、世界の位置（i 0 = 右の目・1 = 左の目）。set のあとに読む。 */
    eyeAt(i, out = new THREE.Vector3()) { d.group.updateWorldMatrix(true, true); return eyes[i].g.getWorldPosition(out); },
    /** 頭の付け根が at・顔の向きが dir のときの、額の位置（局所）。手を伸ばす先に使う。 */
    browAt(at, dir, out = new THREE.Vector3()) {
      Z.copy(dir).normalize(); Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize(); X.crossVectors(Y, Z);
      return out.copy(brow).multiplyScalar(1.55 * size).applyMatrix4(M.makeBasis(X, Y, Z)).add(at);
    },
    set({ t, spine, dir, jaw: open = 0, lid = 0, gaze = 1, glow = 0.12, show = 1, rim = 0.5, ring = -1, ringK = 0, wind = 1, droop = 0.35 }) {
      line = spine;
      Object.assign(u.glow, { value: glow }); u.show.value = show; u.rim.value = rim; u.ring.value = ring; u.ringK.value = ringK;
      d.group.visible = show > 0.004;
      if (!d.group.visible) return;
      d.update(size, t * 1000);
      if (dir) { Z.copy(dir).normalize(); Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize(); X.crossVectors(Y, Z); head.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
      jaw.rotation.x = 0.17 - 0.75 * open;
      const vis = show > 0.5;
      Gv.set(0, -1, 0).applyQuaternion(Qi.copy(head.quaternion).invert()); // 重さの向き（頭の座標）。毛束は、先ほど下へ垂れる
      for (const e of eyes) {
        e.g.visible = vis;
        e.up.rotation.x = lerp(-0.42, 1.02, sm(lid));
        e.low.rotation.x = lerp(0.5, -0.42, sm(lid));
        e.pupil.visible = lid < 0.8;
        e.light.material.opacity = 0.85 * gaze * (1 - 0.92 * lid);
        e.light.scale.setScalar(0.24 + 0.2 * gaze);
      }
      for (const s of [...locks, ...crest]) for (let j = 0; j < s.rows; j++) {
        const v = j / (s.rows - 1), w = 0.056 * Math.sin(Math.PI * Math.min(1, 0.3 + 0.7 * v)) ** 0.8 + 0.003, sway = v * v * wind;
        let x, y, z, bx, by;
        if (s.top) {
          const a = (s.i - 4) * 0.036;
          x = a * (1 + 1.5 * v) + 0.1 * sway * Math.sin(t * 2.1 + s.i * 1.3 + v * 3); y = 0.2 + 0.3 * Math.sin(v * 1.9) + 0.12 * sway * Math.sin(t * 1.7 + s.i + v * 4); z = 0.05 - 0.05 * Math.abs(s.i - 4) * 0.7 - s.len * v; bx = 1; by = 0;
        } else {
          const y0 = 0.2 - s.i * 0.042;
          x = s.s * (0.185 + 0.36 * v ** 0.8 * (0.7 + 0.3 * Math.sin(s.i * 2.1)) + 0.1 * sway * Math.sin(t * 2.3 + s.i * 0.8 + v * 4)); y = y0 + (0.2 - 0.034 * s.i) * v + 0.14 * sway * Math.sin(t * 1.9 + s.i * 0.7 - v * 4.5 + s.s); z = 0.1 - 0.012 * s.i - s.len * v; bx = 0.35 * s.s; by = 0.94;
        }
        { const f = droop * s.len * v * v; x += Gv.x * f; y += Gv.y * f; z += Gv.z * f * 1.25; }
        for (let i = 0; i < 3; i++) { const q = (i - 1) * w, bump = i === 1 ? 0.03 * (1 - v) : 0; mane.put(s, j, i, x + bx * q + (s.top ? 0 : s.s * bump), y + by * q + (s.top ? bump : 0), z); }
      }
      for (const s of whisk) for (let j = 0; j < s.rows; j++) {
        const v = j / (s.rows - 1), r = lerp(0.021, 0.004, v), px = s.s * (0.15 + 0.72 * Math.sin(v * 1.7)), py = 0.01 + 0.13 * Math.sin(v * 2.6) - 0.62 * v * v + 0.13 * v * wind * Math.sin(v * 6.5 - t * 2.2 + s.s), pz = 0.7 + 0.34 * Math.sin(v * 2.4) - 0.5 * v * v + 0.09 * v * wind * Math.sin(v * 5 - t * 1.7);
        const wx = px + Gv.x * 0.25 * v * v, wy = py + Gv.y * 0.12 * v * v, wz = pz + Gv.z * 0.3 * v * v;
        for (let i = 0; i < 5; i++) { const a = (i / 4) * Math.PI * 2; mane.put(s, j, i, wx + r * Math.cos(a), wy + r * Math.sin(a), wz + 0.4 * r * Math.cos(a)); }
      }
      mane.done();
    },
  };
}
