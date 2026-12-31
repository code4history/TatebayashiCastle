// 伝説の景の形・絵・描き方を、始まる前に、少しずつ描く側（GPU）へ送る。
//
// 形も絵も、初めて描くこまで送り込まれる。人と道具の多い景（天王祭は、形 350・絵 37 枚・7 MB）では、始めのこまと、場面の替わり目のこまで、画面が 0.5〜2 秒止まっていた。
// ここでは、景の全部（まだ出番の来ない物も）を小さな束に分け、視点が飛んでいる間の何こまかに分けて送る。
import * as THREE from 'three';

const MAPS = ['map', 'alphaMap', 'emissiveMap', 'bumpMap', 'normalMap'];
const listOf = (m) => (Array.isArray(m) ? m : [m]);
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

/**
 * 1 区切りごとに、その重さ（1 で、1 こまぶん）を yield する。送り込みは、呼んだときには終わらず、描く側にたまるので、時間でなく量で区切る。
 * gl = { renderer, camera, scene }。景の物の見え方（濃さ・見えているか）は変えない。
 * geos は、いま付いている形のほかに送る形（握り方で差し替える手など）。
 */
export function* warm(group, { renderer, camera, scene }, geos = new Set()) {
  const parts = [], texs = new Set();
  group.traverse((o) => {
    if (!o.material) return;
    parts.push(o);
    if (o.geometry) geos.add(o.geometry);
    for (const m of listOf(o.material)) for (const k of MAPS) if (m[k]) texs.add(m[k]);
  });
  // 絵: 25 万画素で 1 こまぶん
  for (const tex of texs) {
    if (tex.image) renderer.initTexture(tex);
    yield Math.max(0.2, ((tex.image?.width ?? 0) * (tex.image?.height ?? 0)) / 250000);
  }
  // 形: 4 画素の板に、無地で描いて送り込む（見えている画面には触れない）
  const box = new THREE.Scene(), dot = new THREE.WebGLRenderTarget(4, 4), plain = new THREE.MeshBasicMaterial();
  for (const list of chunks([...geos], 20)) {
    box.clear();
    for (const g of list) {
      const m = new THREE.Mesh(g, plain);
      m.frustumCulled = false;
      box.add(m);
    }
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(dot);
    renderer.render(box, camera);
    renderer.setRenderTarget(was);
    yield 1;
  }
  box.clear();
  dot.dispose();
  plain.dispose();
  // 描き方: そのままの姿と、薄くした姿（始まりと終わり）の 2 通り
  for (const thin of [false, true])
    for (const list of chunks(parts, 40)) {
      const mats = new Set(list.flatMap((o) => listOf(o.material)).filter((m) => m.userData.solid ?? !m.transparent)), was = [...mats].map((m) => [m, m.transparent]);
      for (const m of mats) (m.transparent = thin), (m.forceSinglePass = true);
      renderer.compile({ traverse: (f) => list.forEach(f), traverseVisible: () => {} }, camera, scene);
      for (const [m, t] of was) m.transparent = t;
      yield 1;
    }
}
