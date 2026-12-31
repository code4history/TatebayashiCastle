// GLB（全域の粗い版・タイル）を読み、この画面で描ける形にととのえる。
// 頼る決まり（docs/design-3d.md の 4 章）:
// - タイルの GLB: 根のノードの translation が、タイルの南西の角。その子が、組（layer）ごとのノード。
// - 全域の粗い版: ノードの名前が「タイルの名前/組」。細かいタイルを読み込んだら、同じタイルの名前の分を描かない。
// - 頂点の属性 _OBJECTID（objects.json の n）と _EV（[平面の根拠, 立体の根拠, 0, 0]。正規化していない 8 ビット）。
//   three.js の読み込みでは、名前が小文字（_objectid・_ev）になる。ここで tbOid・tbEv に付け替える。
// - 法線の無い面は、面ごとの平らな陰影にする。
// - 木や石仏は、細かい形と粗い形の両方が入っている。どちらを描くかは、近さで決める（swap.js・world.js の look）。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Swap } from './swap.js';

const loader = new GLTFLoader();

/**
 * @param {ArrayBuffer} buffer GLB の中身
 * @param {object} o
 * @param {import('./materials.js').Materials} o.materials
 * @param {boolean} o.overview 全域の粗い版か
 * @param {(tile: string) => number[]|null} [o.tileUV] タイルの名前 → マスクの上の位置（[u, v]）。知らないタイルは null
 * @returns {Promise<{root: THREE.Object3D, meshes: THREE.Mesh[], triangles: number, spots: number[][], dispose: () => void}>} triangles は、全部を近くで見るときの数
 */
export async function loadModel(buffer, o) {
  const gltf = await loader.parseAsync(buffer, '');
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const found = [];
  const textures = new Set();
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const [tile, layer] = nodeNames(obj, scene, o.overview);
    const g = obj.geometry;
    rename(g, '_ev', 'tbEv');
    rename(g, '_objectid', 'tbOid');
    if (obj.material.map) textures.add(obj.material.map);
    found.push({ mesh: obj, tile, layer });
  });
  let root = scene;
  let meshes;
  if (o.overview) {
    // 組・材料ごとに 1 つに束ねる（ノードは、タイルの数 × 組の数だけあり、そのまま描くと回数が多すぎる）
    root = new THREE.Group();
    meshes = mergeOverview(found, o);
    for (const m of meshes) root.add(m);
    for (const f of found) f.mesh.geometry.dispose();
  } else {
    meshes = found.map(({ mesh, layer }) => {
      const g = mesh.geometry;
      mesh.material = convert(mesh.material, g, layer, o);
      mesh.userData.layer = layer;
      mesh.userData.overview = false;
      if (g.userData.swap) mesh.userData.swap = new Swap(g.index.array, g.userData.swap);
      mesh.receiveShadow = true;
      mesh.castShadow = layer === 'castle' || layer === 'town';
      mesh.matrixAutoUpdate = false;
      return mesh;
    });
  }
  let triangles = 0;
  for (const m of meshes) triangles += (m.userData.swap ? m.userData.swap.fineCount : m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  return {
    root,
    meshes,
    triangles,
    spots: scene.userData.spots || [],
    dispose() {
      for (const m of meshes) {
        m.geometry.dispose();
        if (!m.material.userData.shared) m.material.dispose();
      }
      for (const t of textures) t.dispose();
    },
  };
}

function convert(src, geometry, layer, o) {
  const m = o.materials.convert(src, { flat: !geometry.attributes.normal, layer, overview: !!o.overview, hasUv: !!geometry.attributes.uv });
  src.dispose();
  return m;
}

/**
 * メッシュが入っているノードの名前から、[タイルの名前（粗い版だけ）, 組] を返す。
 * 場面 → 根のノード（"root"）→ 組のノード → （材料が 2 つ以上なら）メッシュ、の並び。
 */
function nodeNames(obj, scene, overview) {
  let p = obj;
  while (p.parent && p.parent.parent && p.parent.parent !== scene) p = p.parent;
  const name = String((p.userData && p.userData.name) || p.name || 'misc');
  if (!overview) return [null, name];
  const k = name.lastIndexOf('/');
  return k < 0 ? [null, name] : [name.slice(0, k), name.slice(k + 1)];
}

function rename(geometry, from, to) {
  const a = geometry.getAttribute(from);
  if (!a) return;
  geometry.setAttribute(to, a);
  geometry.deleteAttribute(from);
}

/** 全域の粗い版のメッシュを、（組・材料・法線の有無・UV の有無）ごとに 1 つに束ねる。頂点ごとに、持ち主のタイルを覚える。 */
function mergeOverview(found, o) {
  const groups = new Map();
  for (const f of found) {
    const g = f.mesh.geometry;
    const key = [f.layer, f.mesh.material.uuid, !!g.attributes.normal, !!g.attributes.uv].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  const out = [];
  for (const list of groups.values()) {
    let nv = 0;
    let ni = 0;
    for (const { mesh } of list) {
      nv += mesh.geometry.attributes.position.count;
      ni += mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count;
    }
    const first = list[0].mesh.geometry;
    const pos = new Float32Array(nv * 3);
    const nrm = first.attributes.normal ? new Float32Array(nv * 3) : null;
    const uv = first.attributes.uv ? new Float32Array(nv * 2) : null;
    const ev = new Uint8Array(nv * 4);
    const oid = new Float32Array(nv);
    const own = new Float32Array(nv * 2).fill(-1);
    const index = new Uint32Array(ni);
    let v0 = 0;
    let i0 = 0;
    const p = new THREE.Vector3();
    for (const { mesh, tile } of list) {
      const g = mesh.geometry;
      const a = g.attributes;
      const n = a.position.count;
      const identity = mesh.matrixWorld.equals(IDENTITY);
      if (identity) pos.set(a.position.array.subarray(0, n * 3), v0 * 3);
      else {
        for (let i = 0; i < n; i++) {
          p.fromBufferAttribute(a.position, i).applyMatrix4(mesh.matrixWorld);
          pos[(v0 + i) * 3] = p.x;
          pos[(v0 + i) * 3 + 1] = p.y;
          pos[(v0 + i) * 3 + 2] = p.z;
        }
      }
      if (nrm) nrm.set(a.normal.array.subarray(0, n * 3), v0 * 3);
      if (uv) uv.set(a.uv.array.subarray(0, n * 2), v0 * 2);
      if (a.tbEv) for (let i = 0; i < n * 4; i++) ev[v0 * 4 + i] = a.tbEv.array[i];
      if (a.tbOid) for (let i = 0; i < n; i++) oid[v0 + i] = a.tbOid.getX(i);
      const t = tile && o.tileUV ? o.tileUV(tile) : null;
      if (t) {
        for (let i = 0; i < n; i++) {
          own[(v0 + i) * 2] = t[0];
          own[(v0 + i) * 2 + 1] = t[1];
        }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) index[i0 + i] = g.index.array[i] + v0;
      else for (let i = 0; i < n; i++) index[i0 + i] = v0 + i;
      v0 += n;
      i0 += g.index ? g.index.count : n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (nrm) g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('tbEv', new THREE.BufferAttribute(ev, 4));
    g.setAttribute('tbOid', new THREE.BufferAttribute(oid, 1));
    g.setAttribute('tbOwn', new THREE.BufferAttribute(own, 2));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const layer = list[0].layer;
    const mesh = new THREE.Mesh(g, convert(list[0].mesh.material, g, layer, o));
    mesh.name = `overview ${layer} ${mesh.material.name}`;
    mesh.userData.layer = layer;
    mesh.userData.overview = true;
    mesh.matrixAutoUpdate = false;
    out.push(mesh);
  }
  return out;
}

const IDENTITY = new THREE.Matrix4();
