// 年末年始の飾り（演出）: 門松としめ縄を、大手門・武家屋敷の門・大店・町家の戸口・鳥居に置く。出すのは、calendar.js の festive が真のときだけ。
// 形は street_props_season.js（江戸時代の図をもとにした見立て。典拠は docs/research/street-props.md）。
// 大手門の大飾りの柱木 一丈三尺は、館林の伝説「館林城の松かざり」による。門松を鳶職に頼み、しめ飾りを年の内に飾ることは、館林の民俗の本の聞き取り。
// どの家に、どの形を立てたかの記録は無い。門の格と、敷地・間口の広さで分けた見立て。
import * as THREE from 'three';
import { makeKadomatsu, makeShime } from './street_props_season.js';
import { WIND_GLSL } from './wind.js';

const S = new THREE.Vector3();
const D = Math.PI / 180;

/** 高い所ほど、風で東へしなる（松・竹・しめ縄）。雪の日は、上を向いた面に雪が載る。 */
function sway(material, wind, snow) {
  const m = material.clone(), leaf = material.alphaTest > 0;
  m.customProgramCacheKey = () => `tb-festive|${leaf ? 1 : 0}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.uniforms.uSnowOn = snow;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', 'uniform float uSnowOn;\nvarying float vTbUp;\nvarying vec3 vTbAt;\n#include <common>')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      if (uSnowOn > 0.) {
        float tbLump = sin(vTbAt.x * 41. + vTbAt.y * 13.) * sin(vTbAt.z * 47. - vTbAt.y * 11.);
        float tbSnow = uSnowOn * .94 * ${leaf ? 'smoothstep(.04, .42, vTbUp + .13 * tbLump)' : 'smoothstep(.34, .60, vTbUp + .07 * tbLump)'};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, .98)${leaf ? ' * 1.5' : ''}, tbSnow); // 松葉の板は、影の側を向いた面も白く見せる
      }`);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `${WIND_GLSL}\nvarying float vTbUp;\nvarying vec3 vTbAt;\n#include <common>`).replace('#include <project_vertex>', /* glsl */ `
      vTbUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;
      vTbAt = transformed;
      vec4 mvPosition = modelMatrix * instanceMatrix * vec4(transformed, 1.);
      vec3 tbO = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
      float tbG = tbWind(vec2(tbO.x, -tbO.z)), tbH = max(0., mvPosition.y - tbO.y - 1.4);
      mvPosition.x += tbG * tbH * (.022 + .016 * sin(uWind.z * 3.3 + tbO.x + tbH));
      mvPosition.z += tbG * tbH * .012 * sin(uWind.z * 2.6 + tbO.z + tbH * 2.);
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return m;
}

/** 同じ材料の部品を、1 つの形にまとめる（描く回数を減らす）。 */
function merged(meshes) {
  const names = Object.keys(meshes[0].geometry.attributes), out = new THREE.BufferGeometry(), index = [];
  const total = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  const arrays = Object.fromEntries(names.map((k) => [k, new Float32Array(total * meshes[0].geometry.attributes[k].itemSize)]));
  let base = 0;
  for (const m of meshes) {
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld), n = g.attributes.position.count;
    for (const k of names) {
      const at = g.attributes[k], size = at.itemSize;
      for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) arrays[k][(base + i) * size + j] = at.getComponent(i, j); // 詰めた数（正規化）は、もとの値で読む
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i));
    else for (let i = 0; i < n; i++) index.push(base + i);
    base += n;
    g.dispose();
  }
  for (const k of names) out.setAttribute(k, new THREE.BufferAttribute(arrays[k], meshes[0].geometry.attributes[k].itemSize));
  out.setIndex(index);
  return out;
}

/** 同じ形を、たくさんの所に、材料ごとに 1 回で描く。 */
export class Repeat {
  constructor(parent, sample, wind, snow = { value: 0 }) {
    this.parent = parent;
    const by = new Map();
    sample.updateMatrixWorld(true);
    sample.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      const k = m.material; // 中身の同じ材料は、1 つとみる
      const key = [k.type, k.map?.uuid, k.color?.getHex(), k.vertexColors, k.alphaTest, k.side, k.transparent, k.opacity, ...Object.keys(m.geometry.attributes).sort()].join();
      if (!by.has(key)) by.set(key, []);
      by.get(key).push(m);
    });
    this.parts = [...by.values()].map((list) => ({ geometry: merged(list), material: wind ? sway(list[0].material, wind, snow) : list[0].material, mesh: null }));
  }

  set(places) {
    for (const p of this.parts) {
      if (!p.mesh || p.mesh.instanceMatrix.count < places.length) {
        if (p.mesh) { this.parent.remove(p.mesh); p.mesh.dispose(); }
        p.mesh = new THREE.InstancedMesh(p.geometry, p.material, Math.max(8, Math.ceil(places.length * 1.5)));
        p.mesh.castShadow = p.mesh.receiveShadow = true;
        this.parent.add(p.mesh);
      }
      places.forEach((m, i) => p.mesh.setMatrixAt(i, m));
      p.mesh.count = places.length;
      p.mesh.visible = places.length > 0;
      p.mesh.instanceMatrix.needsUpdate = true;
      p.mesh.boundingSphere = null;
    }
  }
}

/** 門の外への向き（設計図の yaw_deg は、東が 0・反時計回りで、正面が局所の −y）と、門に向かって横の向き。 */
const outOf = (yaw) => [Math.sin(yaw * D), -Math.cos(yaw * D)];
const along = (yaw) => [Math.cos(yaw * D), Math.sin(yaw * D)];

/**
 * 飾りを置く所の一覧（現地の座標）。three.js に頼らない形で返す（試験から見る）。
 * [{ kind, x, y, face（飾りの正面の向き。[東, 北]）, up（地面からの高さ）, width, scale }]
 * @param objects objects.json・details 物の詳しい記録（details.json）・fronts 町家の表（street.js の fronts）
 */
export function places(objects, details, fronts) {
  const out = [];
  const pair = (kind, x, y, yaw, half, ahead, scale = 1) => {
    const f = outOf(yaw), u = along(yaw);
    for (const s of [-1, 1]) out.push({ kind, x: x + f[0] * ahead + s * u[0] * half, y: y + f[1] * ahead + s * u[1] * half, face: f, up: 0, scale });
  };
  for (const o of objects) {
    const p = details[o.id]?.params;
    if (!p || !o.anchor) continue;
    if (o.id === 'gate@-0189,-0075') { // 大手の外の門
      const f = outOf(p.yaw_deg);
      // 門の東の石垣が、門の前 1〜5 m で通路へ張り出すので、その先に立てる
      out.push({ kind: 'ote', x: o.anchor[0] + f[0] * 5.3, y: o.anchor[1] + f[1] * 5.3, face: f, up: 0, scale: 1 });
    } else if (o.type === 'gate.torii') {
      const v = p.values || {}, h = v.height_m || 3.4;
      out.push({ kind: 'nawa', x: o.anchor[0], y: o.anchor[1], face: outOf(p.yaw_deg || 0), up: h * 0.66, width: (v.width_m || 2.7) - (v.post_m || 0.27), scale: 1 });
    } else if (o.type === 'lot.samurai') {
      for (const it of p.items || []) {
        if (it.part !== 'catalog' || !String(it.type).startsWith('gate.')) continue;
        const v = it.values || {}, half = (v.width_m || 1.8) / 2, high = !['gate.munemon', 'gate.kido'].includes(it.type), seed = Math.abs(Math.round(it.xy[0] * 7 + it.xy[1] * 3));
        if (high) pair('buke', it.xy[0], it.xy[1], it.yaw_deg, half + 0.95, 0.95, 0.9);
        else if (it.type === 'gate.munemon' && seed % 3 === 0) pair('buke_matsu', it.xy[0], it.xy[1], it.yaw_deg, half + 0.45, 0.95, 0.8); // 生垣の外へ離して立てる
        else pair('machi_tatsu', it.xy[0], it.xy[1], it.yaw_deg, half, (v.post_m || 0.27) / 2 + 0.03, 1); // 門の柱に、若松の枝を結ぶ
      }
    }
  }
  for (const f of fronts || []) {
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), face = [s, -c]; // 局所の +z（通りの側）
    const at = (q, d) => [f.x + q * c + d * s, f.y + q * s - d * c];
    const big = f.w >= 11.5; // 918 軒のうち 27 軒
    if (big) for (const k of [-1, 1]) { // 大店は、戸口の両脇に大きな飾り
      const [x, y] = at(Math.max(-f.w / 2 + 1, Math.min(f.w / 2 - 1, f.door + k * (f.width / 2 + 1.5))), f.eave + 0.9);
      out.push({ kind: 'odana', x, y, face, up: 0, scale: 0.86, lot: f.id });
    }
    else for (const k of [-1, 1]) {
      const [x, y] = at(f.door + k * (f.width / 2 + 0.03), 0.16);
      out.push({ kind: 'machi', x, y, face, up: 0, scale: 1, lot: f.id });
    }
    const [x, y] = at(f.door, 0.3); // 軒の桁に隠れない高さに
    out.push({ kind: 'nawa', x, y, face, up: Math.min(f.head - 0.2, 2.04), width: f.width + 0.1, scale: 1, lot: f.id });
  }
  return out;
}

const SAMPLES = {
  ote: () => makeKadomatsu({ size: 'ote', span: 4.4 }).group,
  buke: () => makeKadomatsu({ size: 'buke', seed: 0 }).group,
  buke_matsu: () => makeKadomatsu({ size: 'buke', seed: 1 }).group,
  odana: () => makeKadomatsu({ size: 'odana', seed: 0 }).group,
  machi: () => makeKadomatsu({ size: 'machi', seed: 0 }).group,
  machi_tatsu: () => makeKadomatsu({ size: 'machi', seed: 1 }).group, // 小さな屋敷の門柱に
  nawa: () => makeShime({ kind: 'nawa', width: 1 }).group, // 幅 1 m で作って、横に伸ばす
};

export class Festive {
  constructor(scene, wind) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.wind = wind;
    this.snow = { value: 0 }; // 雪の日は 1（main.js の setSeason）
    this.repeats = {};
    this.all = null;
    this.last = '';
  }

  /** 物の向きと町家の表が分かったら、置く所を決める。 */
  load(objects, details, fronts) {
    this.all = places(objects, details, fronts);
    this.last = '';
  }

  /** 近くの飾りだけを置き直す（8 m 動くか、地面が読めたとき）。on は、出すか。 */
  update(world, focus, on) {
    this.group.visible = !!(on && this.all);
    if (!this.group.visible) return;
    const key = [Math.round(focus.x / 8), Math.round(focus.y / 8), world.version].join('/');
    if (key === this.last) return;
    this.last = key;
    const by = {};
    for (const p of this.all) {
      const d = Math.hypot(p.x - focus.x, p.y - focus.y);
      if (d > (p.kind === 'machi' || p.kind === 'nawa' || p.kind === 'machi_tatsu' ? 62 : 120)) continue;
      const z = world.groundZ(p.x, p.y);
      if (z == null) continue;
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(p.face[0], -p.face[1])).setPosition(p.x, z + p.up, -p.y); // 正面 +z を face へ
      m.scale(S.set((p.width || 1) * p.scale, p.scale, p.scale));
      (by[p.kind] ||= []).push(m);
    }
    for (const kind of Object.keys(SAMPLES)) {
      if (!by[kind] && !this.repeats[kind]) continue;
      this.repeats[kind] ||= new Repeat(this.group, SAMPLES[kind](), this.wind, this.snow);
      this.repeats[kind].set(by[kind] || []);
    }
  }
}
