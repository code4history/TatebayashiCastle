// 館林の復元 3D の閲覧画面（入口）。
// manifest.json を読み、全域の粗い版を出してから、見ている点の近くのタイルを読む。
// URL: index.html?data=<データの置き場所>&tiles=<同時に持つタイルの上限>#<視点と切り替え（state.js）>
import * as THREE from 'three';
import { Site, checkTestVectors, formatLonLat, externalMapUrls } from './geo.js';
import { defaultState, decodeState, encodeState, overviewOrbit, LAYERS } from './state.js';
import { openSource } from './source.js';
import { Materials } from './materials.js';
import { Street } from './street.js';
import { Lore } from './lore.js';
import { People } from './people.js';
import { Sky } from './sky.js';
import { World } from './world.js';
import { Controls, FOV, EYE_HEIGHT, SPEEDS } from './controls.js';
import { Labels } from './labels.js';
import { LABEL_GROUPS, arrangeLabels, countGroups } from './labelset.js';
import { Basemap, BASEMAP_CREDIT } from './basemap.js';
import { EV_CLASS, EV_GROUP, LAYER_NAMES, evidenceCode, evidenceGroups, formatCount } from './describe.js';
import { homeView } from './fit.js';
import { resolveSpots, spotOrbit, spotWalk } from './spots.js';
import { Guide } from './guide.js';
import { cardOf } from './card.js';
import { $, el } from './dom.js';
import { setLang, getLang, t, LAYER_I18N, LABEL_GROUP_I18N, EV_CLASS_I18N, EV_GROUP_I18N, SPEED_I18N, localizeName, localizeLabel } from './i18n.js';
import { GpsCompass } from './gps.js';
import { FeedbackModal } from './feedback.js';

const SKY = 0xcfdbe6;
/** 小さい画面（スマートフォンの縦と横）か。style.css の段と同じ。 */
const SMALL = '(max-width: 720px), (max-height: 500px)';

/** 読み込みの進み具合を出す。 */
function progress(text, got = 0, total = 0) {
  $('loading-text').textContent = total ? `${text}（${(got / 1e6).toFixed(0)}／${(total / 1e6).toFixed(0)} MB）` : text;
  $('loading-bar').hidden = !total;
  if (total) $('loading-bar').value = Math.min(100, (got / total) * 100);
}
/** 画面を描く間をあける（1 つのファイルにまとめた版では、ほどく仕事が続くので、間をあけないと進み具合が出ない）。 */
const breathe = () => new Promise((r) => setTimeout(r, 0));

async function main() {
  const params = new URLSearchParams(location.search);
  const metaData = document.querySelector('meta[name="tb-data"]')?.content || 'data/';
  const viewerVersion = document.querySelector('meta[name="tb-version"]')?.content || 'v1';
  const source = openSource(params.get('data') || metaData);
  progress(t('loadingManifest'));
  await breathe();
  const manifest = await source.json('manifest.json');
  if (manifest.overview && manifest.overview.file) source.start(manifest.overview.file); // いちばん大きいので、名札の整理などと並べて運ぶ
  // objects.json は必ず要る。ほかは、無くても動く（名札・決まりの値・テクスチャが出ないだけ）
  const [objects, labelRows, labelNotes, rules, glbMaterials, textures] = await Promise.all([
    source.json(manifest.objects || 'objects.json'),
    source.json(manifest.labels || 'labels.json', true),
    source.json('label_notes.json', true),
    source.json('rules.json', true),
    source.json('materials.json', true),
    source.json('textures/manifest.json', true),
  ]);
  const site = Site.fromManifest(manifest.site);
  const legend = manifest.evidence_legend || [];
  const groups = evidenceGroups(legend);
  // 座標の式の確かめ: この画面の式（geo.js）が、3D を作った式（manifest.json の見本の値）と合うか
  const geoCheck = checkTestVectors(site, manifest.geo && manifest.geo.test_vectors);
  if (!geoCheck.ok) {
    $('notice').textContent = `この版は、位置の計算が合っていません（最大 ${geoCheck.maxLocalM.toFixed(1)} m のずれ）。いまの地図との重なりと、緯度経度が、ずれて見えます。`;
    $('notice').hidden = false;
    console.warn('座標の式が、この 3D を作った式と合わない。viewer/js/geo.js を model3d/geo.py に合わせる', geoCheck);
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = () => matchMedia(SMALL).matches;
  const flyMs = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1400);

  // ---- 描画 ----
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 2000, 12000);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 9000);
  // 光は、確認用の描画（model3d/render.py）に合わせる: 南西の上から。明るさは 0.42 ＋ 0.66·cos
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9b2a4, 0.42 * Math.PI);
  const sun = new THREE.DirectionalLight(0xffffff, 0.66 * Math.PI);
  sun.position.set(-0.45, 0.7, 0.55); // 現地の (東 −0.45, 北 −0.55, 上 0.70)
  scene.add(hemi, sun);
  const sky = new Sky(scene, renderer, hemi, sun);

  const materials = new Materials(legend);
  {
    const b = manifest.bounds;
    materials.setEdgeFade(b, Math.min(260, Math.min(b[2] - b[0], b[3] - b[1]) * 0.14));
  }
  let needsRender = true;
  let changeSeq = 0;
  const requestRender = () => {
    needsRender = true;
    changeSeq++;
  };

  const maxTiles = Math.min(64, Math.max(4, Number(params.get('tiles')) || 25));
  const world = new World({
    manifest, objects, source, materials, site, maxTiles,
    onChange: requestRender,
  });
  scene.add(world.group);
  const street = new Street(scene);
  const lore = new Lore(scene);
  const people = new People(scene);
  // 通行人（演出）の置き場所。無くても動く
  source.json('people.json', true).then((d) => { people.load(d); street.setManned(people.manned); requestRender(); }).catch(() => {});
  const byId = new Map(objects.map((o) => [o.id, o]));

  // ---- 名札・見どころ ----
  const items = arrangeLabels(labelRows || [], objects, labelNotes);
  const itemOf = new Map(); // 物の番号 → その物の名札（人の名の名札は、後に回す）
  for (const it of items) {
    if (it.n && it.kind !== 'person' && !itemOf.has(it.n)) itemOf.set(it.n, it);
    // 屋根の上に立てるのは、1 つの建物だけの物（敷地は、木や塀も同じ番号なので、高くなりすぎる）
    if (it.object && !it.object.type.startsWith('lot')) world.watchTops.add(it.n);
  }
  const labels = new Labels($('labels'), camera);
  labels.setItems(items);
  labels.topOf = (n) => world.topOf(n);
  labels.formatText = (it) => localizeLabel(it.text, getLang());
  const spots = resolveSpots(objects, items);
  const spotOf = new Map(spots.filter((s) => s.n && s.id !== 'castle').map((s) => [s.n, s]));
  /** 名札 → 見どころ（通りの名で結んだものと、「善導寺」のように本堂を代わりに立てた名も）。 */
  const spotFor = (it) => spotOf.get(it.n) || spotOf.get(it.mainPart) || spots.find((s) => s.find.label && s.find.label === it.full) || null;
  /** 名札 → 選んだもの（物に結べていれば、物の説明を出す）。 */
  const pickOf = (it) => (it.object ? { row: it.object, item: it, spot: spotFor(it) } : { item: it, spot: spotFor(it) });

  const controls = new Controls(canvas, camera, {
    // 歩くときの足もと: 幕末の地面（三角形から）か、いまの地面（地面の表から）
    ground: (x, y, maxZ) => (modernWalk() ? world.tableZ(x, y, 'modern') : world.groundZ(x, y, maxZ)),
    groundVersion: () => world.version,
    bounds: manifest.bounds,
    onChange: requestRender,
    onMove: () => leaveIntro(),
    onTap: (cx, cy, type) => tap(cx, cy, type),
  });
  controls.setFallbackZ(manifest.site.flat_ground_z_m ?? 20);
  if (textures && params.get('tex') !== '0') materials.setTextures(textures, glbMaterials, (p) => source.buffer(p), requestRender);
  const basemap = new Basemap(site, materials.uniforms, requestRender, coarse || small() ? 4 : 6);

  // ---- 状態 ----
  let lastWorld = 0; // タイルを選び直した時刻
  let worldUpdates = 0;
  const st = decodeState(location.hash, defaultState());
  let selected = null; // {row, item?, spot?, point?}・{item}・{ground}
  let details = null; // 物を選んだとき、または近景を描くときに一度だけ読む
  let detailsAsked = false;
  let tapped = null; // 押して選んだもの（リンクで開いたものと分ける。視点を動かしてよいのは、押したときだけ）
  let atHome = false; // 開いた直後の全体の視点のまま、まだ動かしていないか

  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    applyLens();
    placeSheets();
    labels.maxShown = Math.max(10, Math.min(34, Math.round((w * h) / 23000)));
    tuckGuide();
    if (atHome && controls.mode === 'orbit') controls.setOrbit(homeOrbit());
    rectsAt = 0;
    requestRender();
  }

  /** 開いた直後の視点: 城と町の全体が、画面の部品に隠れない所に入る。 */
  function homeOrbit() {
    const w = innerWidth;
    const h = innerHeight;
    const pad = { top: 62 / h, left: 14 / w, right: 14 / w, bottom: (h <= 500 ? 60 : w <= 720 ? 90 : guide.intro ? 110 : 60) / h };
    return homeView(objects, { w, h, fov: FOV, pad, rects: rectsOf(['guide', 'nav', 'hud']) }) || overviewOrbit(manifest.bounds, w / Math.max(1, h), FOV);
  }

  /** 出ている部品の箱（px）。 */
  function rectsOf(ids) {
    const list = [];
    for (const id of ids) {
      const e = $(id);
      if (e.hidden || e.classList.contains('under')) continue;
      const r = e.getBoundingClientRect();
      if (r.width) list.push({ x0: r.left - 2, y0: r.top - 2, x1: r.right + 2, y1: r.bottom + 2 });
    }
    return list;
  }

  /** いまの地面の高さから見ているか（歩くとき・切り替えが「いまの地面」・地面の表がある）。 */
  function modernWalk() {
    return controls.mode === 'walk' && st.walkGround === 'modern' && !!manifest.ground;
  }

  /** いまの状態（# に書くもの）。 */
  function currentState() {
    return {
      ...st,
      mode: controls.mode,
      orbit: { ...controls.orbit },
      walk: { ...controls.walk },
      sel: selected && selected.row ? selected.row.id : null,
      spot: guide.spot ? guide.spot.id : null,
    };
  }

  /** 状態を画面に効かせる。 */
  function applyState(s) {
    Object.assign(st, s);
    if (s.mode === 'walk') {
      controls.orbit = { ...controls.orbit, ...s.orbit };
      controls.setWalk(s.walk);
    } else {
      controls.walk = { ...controls.walk, ...s.walk };
      controls.setOrbit(s.orbit);
    }
    applyLook();
    const row = s.sel ? byId.get(s.sel) : null;
    const now = selected && selected.row ? selected.row : null;
    if (!row) select(null);
    else if (row !== now) select({ row, item: itemOf.get(row.n), spot: spotOf.get(row.n) });
    const spot = s.spot ? spots.find((x) => x.id === s.spot) : null;
    if (spot) guide.open(spot);
    else if (guide.spot) guide.close();
    if (s.lang && s.lang !== getLang()) applyLang(s.lang, false);
    lastWorld = 0; // 次のフレームで、タイルを選び直す
    syncUi();
    requestRender();
  }

  /** 視点のほかの切り替え（色分け・名札・地図・出す物）を効かせる。 */
  function applyLook() {
    materials.setEvidenceMode(st.color);
    materials.setPalette(legend, st.evGroup && groups.length > 0);
    sky.set(st);
    materials.uniforms.uScenic.value = sky.active;
    world.setLayersOff(st.off);
    labels.setOff(st.labelsOff);
    labels.setLayersOff(st.off);
    basemap.set(st.base, st.baseOpacity);
    syncUi();
    requestRender();
  }

  // ---- 開く板（一度に開くのは 1 つ）----
  const SHEETS = { spots: 'spots-toggle', panel: 'panel-toggle', feedback: 'feedback-toggle', sharebox: 'share', help: 'help-toggle' };
  function openSheet(id) {
    for (const [k, button] of Object.entries(SHEETS)) {
      const open = k === id;
      $(k).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
    }
    if (id && small()) select(null); // 小さい画面では、下から出る板どうしが重なるので、説明の板は閉じる
    placeSheets();
    tuckGuide();
    rectsAt = 0;
    requestRender();
  }
  /** 「共有」「？」「情報提供」の板は、押したボタンの下に出す（スマートフォンの縦では CSS のまま）。 */
  function placeSheets() {
    for (const id of ['sharebox', 'help', 'feedback']) {
      const box = $(id);
      box.style.left = '';
      if (box.hidden || matchMedia('(max-width: 720px)').matches) continue;
      box.style.left = `${Math.max(10, Math.min(innerWidth - box.offsetWidth - 10, $(SHEETS[id]).getBoundingClientRect().left))}px`;
    }
  }
  /** 開いた板や、選んだ物の説明と重なる間は、見どころの説明を引っ込める（後ろに、半分だけ残って見えないように）。 */
  function tuckGuide() {
    const box = $('guide');
    box.classList.remove('under');
    const [g] = rectsOf(['guide']);
    const hit = g && rectsOf([...Object.keys(SHEETS), 'info']).some((r) => r.x0 < g.x1 && r.x1 > g.x0 && r.y0 < g.y1 && r.y1 > g.y0);
    box.classList.toggle('under', !!hit);
  }
  for (const [id, button] of Object.entries(SHEETS)) {
    $(button).addEventListener('click', () => {
      const open = $(id).hidden;
      openSheet(open ? id : null);
      if (open && id === 'sharebox') copyLink();
      if (open && id === 'spots') guide.clearFind();
      if (open && id === 'feedback') feedbackModal.prepare();
    });
  }
  for (const b of document.querySelectorAll('[data-close]')) {
    b.addEventListener('click', () => {
      openSheet(null);
      $(SHEETS[b.dataset.close]).focus();
    });
  }

  // 小さい画面の「見せ方」: 下に続く欄があることが分かるように、板の頭に、欄へ飛ぶボタンを並べる
  for (const b of document.querySelectorAll('#panel-jump button')) {
    b.addEventListener('click', () => {
      const box = $('panel');
      box.scrollTo({ top: $(b.dataset.jump).offsetTop - box.querySelector('.sheet-head').offsetHeight, behavior: flyMs() ? 'smooth' : 'auto' });
    });
  }

  let toastTimer = null;
  function toast(text) {
    $('toast').textContent = text;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4200);
  }

  // ---- 見どころ ----
  const guide = new Guide({
    spots, items,
    onSpot: (s) => goSpot(s),
    onView: (s) => (controls.mode === 'walk' ? goSpot(s) : standAt(s)),
    onFind: (it) => goItem(it),
    onClose: () => {
      syncUi();
      $('spots-toggle').focus();
    },
  });

  function goSpot(s, fly = true) {
    openSheet(null);
    select(null);
    atHome = false;
    controls.flyTo(spotOrbit(s, camera.aspect), fly ? flyMs() : 0);
    syncUi();
  }

  function standAt(s) {
    const w = spotWalk(s);
    if (!w) return;
    select(null);
    atHome = false;
    controls.setWalk(w);
    syncUi();
    canvas.focus({ preventScroll: true });
  }

  /** 名札（探した名前）の所へ行き、説明を出す。 */
  function goItem(it) {
    openSheet(null);
    atHome = false;
    if (guide.spot || guide.intro) guide.close();
    lensTo(0, 0);
    controls.flyTo(closeView(it), flyMs());
    select(pickOf(it));
    syncUi();
  }

  /** 物や名札を近くで見る視点。広いものほど、離れて見る。 */
  function closeView(it) {
    const wide = { water: 900, kuruwa: 300, town: 260, street: 190, maintemple: 150, goten: 140, temple: 110 }[it.kind] || 80;
    const el0 = Math.min(45, Math.max(24, controls.orbit.el));
    const k = camera.aspect < 1 ? 1.35 : 1;
    // 説明の板が、右（PC）か下（スマートフォン）に出るので、その分だけ中心をずらす
    const az = (controls.mode === 'walk' ? controls.walk.heading + 180 : controls.orbit.az) * (Math.PI / 180);
    const dist = wide * k;
    const right = camera.aspect >= 1 ? dist * 0.16 : 0;
    const down = camera.aspect < 1 ? dist * 0.3 : 0;
    const f = [-Math.sin(az), -Math.cos(az)];
    return { x: it.x + f[1] * right - f[0] * down, y: it.y - f[0] * right - f[1] * down, dist, el: el0, az: (az * 180) / Math.PI };
  }

  /** そばの道に立って、点のほうを見る。道が無ければ、カメラのいる側の少し手前に立つ。 */
  function standNear(x, y, away = 16) {
    const road = world.nearestRoad(x, y, 70);
    const az = (controls.mode === 'walk' ? controls.walk.heading + 180 : controls.orbit.az) * (Math.PI / 180);
    let px = x + Math.sin(az) * away;
    let py = y + Math.cos(az) * away;
    if (road && road.d > 5) [px, py] = [road.x, road.y];
    atHome = false;
    controls.setWalk({ x: px, y: py, heading: (Math.atan2(x - px, y - py) * 180) / Math.PI, pitch: 2 });
    syncUi();
    canvas.focus({ preventScroll: true });
  }

  /** たたいた所に立って、いま見ている向きを見る。 */
  function standHere(x, y) {
    const heading = controls.mode === 'walk' ? controls.walk.heading : controls.orbit.az + 180;
    atHome = false;
    controls.setWalk({ x, y, heading, pitch: 0 });
    syncUi();
    canvas.focus({ preventScroll: true });
  }

  /** 「歩く」を押したとき、どこに立つか。 */
  function startWalk() {
    const s = guide.spot;
    if (s && s.walk) return standAt(s);
    const o = controls.orbit;
    const ote = spots.find((x) => x.id === 'ote');
    if ((atHome || o.dist > 1000) && ote) {
      // 全体を眺めているときは、どこに立つか決められないので、大手門の前に立つ
      standAt(ote);
      guide.open(ote);
      syncUi();
      toast(t('toastOte'));
      return undefined;
    }
    const road = world.nearestRoad(o.x, o.y, 160);
    controls.setMode('walk', road ? { x: road.x, y: road.y } : null);
    atHome = false;
    syncUi();
    return undefined;
  }

  // ---- たたいて物の中身を出す ----
  const raycaster = new THREE.Raycaster();

  /** 画面の点にある物を探す。返り値: {n, row, x, y, z, material, ev} か null。 */
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    for (const h of raycaster.intersectObjects(world.pickTargets(), false)) {
      const g = h.object.geometry;
      const oid = g.getAttribute('tbOid');
      const n = oid ? Math.round(oid.getX(h.face.a)) : 0;
      const row = world.byN.get(n) || null;
      const x = h.point.x;
      const y = -h.point.z;
      // 粗い版のうち、細かいタイルを読み込んで描いていない分は、相手にしない
      if (h.object.userData.overview && world.overviewHidden(h.object, h.face.a)) continue;
      const evA = g.getAttribute('tbEv');
      return {
        n, row, x, y, z: h.point.y, material: h.object.material.name, layer: h.object.userData.layer,
        ev: evA ? [evA.getX(h.face.a), evA.getY(h.face.a)] : [0, 0],
      };
    }
    return null;
  }

  function tap(clientX, clientY, type) {
    openSheet(null);
    const r = canvas.getBoundingClientRect();
    const it = labels.hit(clientX - r.left, clientY - r.top, type === 'mouse' ? 2 : 9);
    const hit = it ? null : pickAt(clientX, clientY);
    if (it) select(pickOf(it));
    else if (!hit) select(null);
    else if (hit.row) select({ row: hit.row, item: itemOf.get(hit.row.n), spot: spotOf.get(hit.row.n), point: hit });
    else select({ ground: hit });
    tapped = selected;
    uncover();
  }

  /**
   * 押した物が、説明の板の下に隠れるときは、板に隠れない所へ絵をずらす。
   * カメラは動かさず、写す範囲だけをずらす（大きさも向きも変わらない。板を閉じると、もとの絵に戻る。# の視点も変わらない）。
   */
  function uncover() {
    const [box] = rectsOf(['info']);
    if (!selected || !box) return;
    const at = selected.point || selected.ground || selected.item || { x: selected.row.anchor[0], y: selected.row.anchor[1] };
    const v = new THREE.Vector3(at.x, world.groundZ(at.x, at.y) ?? 20, -at.y).project(camera);
    const px = (v.x * 0.5 + 0.5) * innerWidth;
    const py = (-v.y * 0.5 + 0.5) * innerHeight;
    const below = box.x1 - box.x0 > innerWidth * 0.8; // スマートフォンの縦: 板は、下いっぱいに出る
    const top = below ? Math.min(box.y0, innerHeight * 0.46) : box.y0; // くわしい説明が読めると、ここまで伸びる
    if (v.z > 1 || px < box.x0 - 30 || px > box.x1 + 30 || py < top - 24 || py > box.y1 + 30) return;
    if (below) lensTo(lens.x, Math.min(innerHeight * 0.62, lens.y + py - (64 + (top - 64) * 0.68)));
    else lensTo(Math.min(innerWidth * 0.62, lens.x + px - Math.max(60, box.x0 - 110)), lens.y);
  }

  let lens = { x: 0, y: 0 }; // 写す範囲のずれ（px。右・下が正）
  let lensMove = null; // ずらしている途中: {from, to, at, ms}
  function lensTo(x, y) {
    const now = lensMove ? lensMove.to : lens;
    if (now.x === x && now.y === y) return;
    lensMove = { from: lens, to: { x, y }, at: performance.now(), ms: flyMs() * 0.28 };
    requestRender();
  }
  /** ずらしている途中なら、1 こま進める。返り値: 途中か。 */
  function moveLens() {
    if (!lensMove) return false;
    const { from, to, at, ms } = lensMove;
    const t = ms ? Math.min(1, (performance.now() - at) / ms) : 1;
    const k = 1 - (1 - t) ** 3;
    lens = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
    if (t >= 1) lensMove = null;
    applyLens();
    return true;
  }
  function applyLens() {
    if (lens.x || lens.y) camera.setViewOffset(innerWidth, innerHeight, lens.x, lens.y, innerWidth, innerHeight);
    else camera.clearViewOffset();
  }

  function select(sel) {
    selected = sel;
    materials.setSelected(sel && sel.row ? sel.row.n : 0);
    labels.selected = sel && sel.item ? sel.item : null;
    if (!sel) lensTo(0, 0);
    renderInfo();
    requestRender();
    if (sel?.row) loadDetails();
  }

  function loadDetails() {
    if (!detailsAsked) {
      detailsAsked = true;
      const done = (d) => {
        details = d || {}; // 読めなくても、名前と根拠だけは出す
        street.load(objects, details);
        sky.last = null;
        requestRender();
        if (selected && selected.row) renderInfo();
        if (selected && selected === tapped) uncover();
      };
      source.json('details.json', true).then(done).catch(() => done(null));
    }
  }

  function renderInfo() {
    const box = $('info');
    rectsAt = 0;
    if (!selected) {
      box.hidden = true;
      $('info-body').replaceChildren();
      tuckGuide();
      return;
    }
    const sel = selected;
    const at = sel.row ? { x: sel.row.anchor[0], y: sel.row.anchor[1] } : sel.item ? sel.item : sel.ground;
    const card = cardOf(sel, {
      legend, rules, detail: sel.row && details ? details[sel.row.id] || {} : null, // null は、まだ読んでいる途中
      lonLat: (x, y) => formatLonLat(...site.toWgs(x, y)),
      mapUrls: (x, y) => {
        const [lo, la] = site.toWgs(x, y);
        return externalMapUrls(lo, la, 50, false);
      },
      guided: guide.spot ? guide.spot.id : null,
      actions: {
        near: () => {
          atHome = false;
          lensTo(0, 0);
          controls.flyTo(closeView({ ...at, kind: sel.item ? sel.item.kind : '' }), flyMs());
          syncUi();
        },
        stand: () => {
          lensTo(0, 0);
          if (small()) select(null);
          if (sel.ground) standHere(at.x, at.y);
          else standNear(at.x, at.y);
        },
        feedback: () => {
          openSheet('feedback');
          feedbackModal.prepare();
        },
      },
    });
    $('info-body').replaceChildren(...card.nodes.filter(Boolean));
    box.setAttribute('aria-label', `${card.title}の説明`);
    if (box.hidden) box.scrollTop = 0;
    box.hidden = false;
    box.dataset.legend = st.color === 'normal' ? '0' : '1';
    tuckGuide();
  }
  $('info-close').addEventListener('click', () => {
    select(null);
    canvas.focus({ preventScroll: true });
  });

  // ---- 共有 ----
  async function copyLink() {
    const hash = `#${encodeState(currentState())}`;
    const focus = controls.focus();
    const [lo, la] = site.toWgs(focus.x, focus.y);
    const urls = externalMapUrls(lo, la, controls.orbit.dist, controls.mode === 'walk');
    $('share-gmaps').href = urls.google;
    $('share-osm').href = urls.osm;
    const file = location.protocol === 'file:';
    // 手もとのファイルを開いているときは、その場所（ファイルの置き場所）は渡さず、# から後ろだけを渡す
    const text = file ? hash : `${location.href.split('#')[0]}${hash}`;
    $('share-url').value = text;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      $('share-url').select();
      try {
        ok = document.execCommand('copy');
      } catch { /* 下の欄から、手で写してもらう */ }
    }
    const what = file ? 'この見え方の印（# から後ろ）' : 'この見え方のリンク';
    if (getLang() === 'ja') {
      $('share-done').textContent = (ok ? `${what}を写しました。` : `${what}です。下の欄を選んで、写してください。`)
        + (file ? '同じファイルを開いた人が、アドレスの最後に付けると、同じ見え方になります。' : '開くと、同じ場所・同じ向きで見えます。');
    } else {
      $('share-done').textContent = ok ? t('shareCopied') : t('shareManual');
    }
  }
  $('share-copy').addEventListener('click', copyLink);
  // スマートフォンなど、送る先を選ぶ画面を出せる端末だけ（LINE・メールなど）
  $('share-send').hidden = !navigator.share || location.protocol === 'file:';
  $('share-send').addEventListener('click', () => navigator.share({ title: document.title, url: $('share-url').value }).catch(() => {})); // やめたときも、何もしない
  $('share-url').addEventListener('focus', (e) => e.target.select());

  // ---- 画面の部品 ----
  const present = new Set(manifest.layers || LAYERS);
  for (const l of LAYERS) {
    if (!present.has(l)) continue; // この版に無い物は、行ごと出さない
    const input = el('input', { type: 'checkbox', value: l });
    input.addEventListener('change', () => {
      st.off = LAYERS.filter((k) => present.has(k) && !document.querySelector(`#layers input[value="${k}"]`).checked);
      applyLook();
    });
    $('layers').append(el('label', {}, input, ' ', el('span', { 'data-layer-label': l }, LAYER_NAMES[l])));
  }
  const labelCounts = countGroups(items);
  for (const g of LABEL_GROUPS) {
    if (!labelCounts.get(g.key)) continue;
    const input = el('input', { type: 'checkbox', value: g.key });
    input.addEventListener('change', () => {
      st.labelsOff = [...document.querySelectorAll('#label-kinds input')].filter((c) => !c.checked).map((c) => c.value);
      applyLook();
    });
    $('label-kinds').append(el('label', {}, input, ' ', el('span', { 'data-label-group': g.key }, g.name)));
  }
  if (!items.length) $('label-kinds').append(el('p', { class: 'note', 'data-i18n': 'noLabels' }, t('noLabels')));
  const setColor = (mode) => {
    // はじめて色分けするときは、3 つのまとめ（絵図・資料と推定・仮）で見せる
    if (st.color === 'normal' && mode !== 'normal' && !$('ev-fine').checked) st.evGroup = groups.length > 0;
    st.color = mode;
    applyLook();
  };
  for (const r of document.querySelectorAll('input[name="light"]')) r.addEventListener('change', () => {
    st.light = r.value;
    applyLook();
  });
  for (const r of document.querySelectorAll('input[name="color"]')) r.addEventListener('change', () => setColor(r.value));
  for (const b of document.querySelectorAll('#legend-mode button')) b.addEventListener('click', () => setColor(b.dataset.color));
  $('legend-close').addEventListener('click', () => {
    setColor('normal');
    canvas.focus({ preventScroll: true });
  });
  $('ev-fine').addEventListener('change', (e) => {
    st.evGroup = !e.target.checked;
    if (st.color === 'normal') st.color = 'form'; // 色分けしていないときに入れたら、色分けも始める（入れても何も起きない、を無くす）
    applyLook();
  });
  $('ev-group-box').hidden = groups.length === 0;
  for (const r of document.querySelectorAll('input[name="walkground"]')) {
    r.addEventListener('change', () => {
      st.walkGround = r.value;
      applyLook();
      if (controls.mode !== 'walk') toast(t('toastWalkGround'));
      else controls.setWalk({ ...controls.walk });
    });
  }
  $('walk-ground-box').hidden = !manifest.ground;
  for (const r of document.querySelectorAll('input[name="base"]')) {
    r.addEventListener('change', () => {
      st.base = r.value;
      applyLook();
    });
  }
  $('base-opacity').addEventListener('input', (e) => {
    st.baseOpacity = Number(e.target.value);
    applyLook();
  });
  for (const b of document.querySelectorAll('#mode button')) {
    b.addEventListener('click', () => {
      if (b.dataset.mode === controls.mode) return;
      openSheet(null);
      if (b.dataset.mode === 'walk') {
        if (small()) select(null);
        startWalk();
      } else {
        const w = controls.walk;
        const back = guide.spot;
        if (back) goSpot(back);
        else controls.flyTo({ x: w.x + Math.sin((w.heading * Math.PI) / 180) * 30, y: w.y + Math.cos((w.heading * Math.PI) / 180) * 30, dist: 130, el: 34, az: w.heading + 180 }, flyMs());
      }
      syncUi();
      canvas.focus({ preventScroll: true });
    });
  }
  if (params.get('panel') === '1') openSheet('panel');
  addEventListener('keydown', (e) => {
    if (e.key === 'Home' && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      NAV.home();
      return;
    }
    if (e.key !== 'Escape' || e.isComposing) return;
    const open = Object.keys(SHEETS).find((id) => !$(id).hidden);
    if (open) {
      openSheet(null);
      $(SHEETS[open]).focus();
    } else if (selected) {
      select(null);
      canvas.focus({ preventScroll: true });
    } else if (guide.spot || guide.intro) {
      guide.close();
      syncUi();
    }
  });
  // 自分で動かし始めたら、はじめの説明は引っ込める
  const leaveIntro = () => {
    atHome = false;
    if (guide.intro) {
      guide.close();
      syncUi();
    }
  };
  canvas.addEventListener('wheel', leaveIntro, { passive: true });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons) {
      leaveIntro();
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    canvas.dataset.over = labels.hit(e.clientX - r.left, e.clientY - r.top, 2) ? '1' : '0';
  });

  const NAV = {
    north: () => controls.faceNorth(),
    left: () => controls.rotateBy(controls.mode === 'walk' ? -15 : 15),
    right: () => controls.rotateBy(controls.mode === 'walk' ? 15 : -15),
    up: () => controls.rotateBy(0, 10),
    down: () => controls.rotateBy(0, -10),
    in: () => controls.zoomBy(0.7),
    out: () => controls.zoomBy(1 / 0.7),
    // 寄りすぎたり、向きが分からなくなったりしたとき、開いた直後の眺めへ戻る
    home: () => {
      openSheet(null);
      select(null);
      guide.close();
      controls.flyTo(homeOrbit(), flyMs());
      atHome = true;
      syncUi();
    },
    speed: () => {
      controls.speed = (controls.speed + 1) % SPEEDS.length;
      syncUi();
    },
  };
  for (const b of document.querySelectorAll('#nav button')) {
    b.addEventListener('click', () => {
      leaveIntro();
      NAV[b.dataset.nav]();
    });
  }

  // 歩く棒
  const stick = $('stick');
  const knob = $('stick-knob');
  let stickId = null;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2 - 20);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2 - 20);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    knob.style.transform = `translate(${dx * (r.width / 2 - 20)}px, ${dy * (r.height / 2 - 20)}px)`;
    const dead = (v) => (Math.abs(v) < 0.18 ? 0 : v);
    controls.stick.x = dead(dx);
    controls.stick.y = dead(-dy);
    requestRender();
  };
  const stickEnd = () => {
    stickId = null;
    knob.style.transform = '';
    controls.stick.x = controls.stick.y = 0;
  };
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    stickMove(e);
    e.preventDefault();
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === stickId && stickMove(e));
  stick.addEventListener('pointerup', stickEnd);
  stick.addEventListener('pointercancel', stickEnd);

  // ---- 現地モード（GPS＋コンパス） ----
  const gps = new GpsCompass({
    site,
    bounds: manifest.bounds,
    onPose: ({ x, y, heading, pitch, onSite }) => {
      leaveIntro();
      atHome = false;
      if (onSite && st.walkGround !== 'modern' && manifest.ground) {
        st.walkGround = 'modern';
      }
      const next = {
        x: x !== undefined ? x : controls.walk.x,
        y: y !== undefined ? y : controls.walk.y,
        heading: heading !== undefined ? heading : controls.walk.heading,
        pitch: pitch !== undefined ? pitch : controls.walk.pitch,
      };
      if (controls.mode !== 'walk') {
        if (!onSite && x === undefined) startWalk();
        else controls.setWalk(next);
      } else {
        controls.setWalk(next);
      }
      syncUi();
    },
    onStatus: (info) => {
      const bar = $('gps-bar');
      $('gps-toggle').setAttribute('aria-pressed', String(!!info.active));
      if (!info.active) {
        bar.hidden = true;
        if (info.error) toast(info.error);
        return;
      }
      bar.hidden = false;
      $('gps-text').textContent = info.text || '';
      $('gps-compass-only').hidden = !info.canCompassOnly;
      const lockBtn = $('gps-compass-toggle');
      lockBtn.hidden = !!info.canCompassOnly;
      lockBtn.setAttribute('aria-pressed', String(info.compassEnabled !== false));
    },
  });
  $('gps-toggle').addEventListener('click', () => {
    openSheet(null);
    if (gps.active) gps.stop();
    else gps.start();
  });
  $('gps-compass-only').addEventListener('click', () => {
    if (controls.mode !== 'walk') startWalk();
    gps.enableCompassOnly();
  });
  $('gps-compass-toggle').addEventListener('click', () => gps.toggleCompass());
  $('gps-stop').addEventListener('click', () => gps.stop());

  // ---- 情報提供フォーム ----
  const feedbackModal = new FeedbackModal({
    version: viewerVersion,
    getContext: () => {
      const focus = controls.focus();
      const [lon, lat] = site.toWgs(focus.x, focus.y);
      const selName = selected?.row?.name || selected?.item?.full || '';
      const selId = selected?.row?.id || '';
      return {
        hash: encodeState(currentState()),
        lat, lon, x: Math.round(focus.x * 10) / 10, y: Math.round(focus.y * 10) / 10,
        selectedId: selId, selectedName: selName,
      };
    },
    captureShot: () => {
      renderer.render(scene, camera);
      return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.85));
    },
  });

  // ---- 多言語切替（ja / en / zh） ----
  function updateAboutText() {
    const lang = getLang();
    if (lang !== 'ja') {
      $('about').textContent = `${t('aboutBody')}${manifest.build?.id ? ` (${viewerVersion} / ${manifest.build.id})` : ''}`;
      return;
    }
    const made = manifest.made_at ? new Date(manifest.made_at).toLocaleString('ja-JP', { dateStyle: 'long', timeStyle: 'short' }) : '不明';
    $('about').textContent = `幕末の館林城と城下町を、2 枚の絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）から起こした復元（${viewerVersion}）です。${made}に作りました。`
      + `土地の高さは、${tb.source === 'flat' ? 'まだ平らなままです' : `${tb.attribution || 'いまの標高'}をもとに、堀と土居を加えています`}。`
      + (manifest.build && manifest.build.id ? `版の印は ${manifest.build.id}。` : '') + '模型データ（GLB・テクスチャ）は CC0 1.0 で公開しています。描画に three.js（MIT ライセンス）を使っています。'
      + (manifest.single && manifest.single.tiles < manifest.single.tiles_total ? `この版は、一部の範囲（${manifest.single.range}）だけを切り出したものです。` : '');
  }

  function applyLang(lang, persist = true) {
    const next = setLang(lang);
    st.lang = next;
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : next;
    document.title = t('pageTitle');
    $('lang-select').value = next;
    $('find').placeholder = t('findPlaceholder');
    for (const node of document.querySelectorAll('[data-i18n]')) {
      node.textContent = t(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll('[data-layer-label]')) {
      const k = node.dataset.layerLabel;
      node.textContent = LAYER_I18N[k]?.[next] || LAYER_NAMES[k] || k;
    }
    for (const node of document.querySelectorAll('[data-label-group]')) {
      const k = node.dataset.labelGroup;
      node.textContent = LABEL_GROUP_I18N[k]?.[next] || k;
    }
    if (tb.attribution) {
      const short = String(tb.attribution).replace(/（.*$/, '');
      const a = tb.attribution_url ? el('a', { href: tb.attribution_url, target: '_blank', rel: 'noopener', title: tb.attribution }, short) : short;
      $('credit-dem').replaceChildren(t('creditDem'), a);
    }
    updateAboutText();
    guide.refreshLang();
    if (selected) renderInfo();
    if (!$('feedback').hidden) feedbackModal.render();
    syncUi();
    updateHud();
    if (persist) {
      try { localStorage.setItem('tb_lang', next); } catch { /* ignore */ }
    }
    requestRender();
  }
  $('lang-select').addEventListener('change', (e) => applyLang(e.target.value, true));

  $('credit-link').textContent = BASEMAP_CREDIT.text;
  $('credit-link').href = BASEMAP_CREDIT.href;
  const tb = manifest.terrain_base || {};
  if (tb.attribution) {
    const short = String(tb.attribution).replace(/（.*$/, '');
    const a = tb.attribution_url ? el('a', { href: tb.attribution_url, target: '_blank', rel: 'noopener', title: tb.attribution }, short) : short;
    $('credit-dem').append(t('creditDem'), a);
    $('credit-dem').hidden = false;
  }
  updateAboutText();

  function helpRows() {
    const walk = controls.mode === 'walk';
    const lang = getLang();
    if (lang === 'en') {
      if (coarse) {
        return walk
          ? [['Bottom-left stick', 'Move forward/back & turn'], ['Drag screen', 'Look around'], ['Tap object/label', 'Show description']]
          : [['1 finger drag', 'Pan'], ['2 fingers pinch', 'Zoom'], ['2 fingers twist', 'Rotate'], ['2 fingers up/down', 'Tilt'], ['Tap object/label', 'Show description']];
      }
      return walk
        ? [['W / S (↑ / ↓)', 'Forward / Backward'], ['A / D', 'Strafe'], ['← / →', 'Turn'], ['Drag', 'Look around'], ['Shift', 'Move faster'], ['Click object/label', 'Show description']]
        : [['Left drag', 'Pan'], ['Right drag (or Shift+drag)', 'Rotate / Tilt'], ['Wheel', 'Zoom'], ['Arrow keys', 'Pan'], ['Q / E', 'Rotate'], ['R / F', 'Tilt'], ['+ / −', 'Zoom'], ['Home', 'Reset view'], ['Click object/label', 'Show description'], ['Esc', 'Close panel']];
    }
    if (lang === 'zh') {
      if (coarse) {
        return walk
          ? [['左下摇杆', '前进/后退与转向'], ['拖动画面', '环顾四周'], ['点击建筑/标注', '查看说明']]
          : [['单指拖动', '平移'], ['双指缩放', '拉近/拉远'], ['双指旋转', '旋转视角'], ['双指上下滑', '调整俯仰角'], ['点击建筑/标注', '查看说明']];
      }
      return walk
        ? [['W / S（↑ / ↓）', '前进 / 后退'], ['A / D', '左右平移'], ['← / →', '转向'], ['拖动', '环顾四周'], ['Shift', '按住加速'], ['点击建筑/标注', '查看说明']]
        : [['左键拖动', '平移'], ['右键拖动（或 Shift+左键）', '旋转 / 俯仰'], ['滚轮', '缩放'], ['方向键', '平移'], ['Q / E', '旋转'], ['R / F', '俯仰'], ['＋ / −', '缩放'], ['Home', '回到全景'], ['点击建筑/标注', '查看说明'], ['Esc', '关闭面板']];
    }
    const pick = coarse ? '建物・名札を押す' : '建物・名札をクリック';
    if (coarse) {
      return walk
        ? [['左下の棒', '前へ・後ろへ・向きを変える'], ['指でなぞる', '見回す'], [pick, '説明を出す']]
        : [['指 1 本', '動かす'], ['指 2 本でつまむ', '寄る・離れる'], ['指 2 本でひねる', '回す'], ['指 2 本をそろえて上下', '傾ける'], [pick, '説明を出す']];
    }
    return walk
      ? [['W・S（↑・↓）', '前へ・後ろへ'], ['A・D', '横へ'], ['←・→', '向きを変える'], ['ドラッグ', '見回す'], ['Shift', '押している間、速く'], [pick, '説明を出す']]
      : [['左ドラッグ', '動かす'], ['右ドラッグ', '回す・傾ける（Shift を押して左ドラッグでも）'], ['ホイール', '寄る・離れる'], ['矢印', '動かす'], ['Q・E', '回す'], ['R・F', '傾ける'], ['＋・−', '寄る・離れる'],
        ['Home', '全体に戻る'], [pick, '説明を出す'], ['Esc', '開いている板を閉じる']];
  }

  /** 状態に合わせて、部品の見た目を直す。 */
  function syncUi() {
    const walk = controls.mode === 'walk';
    document.body.dataset.mode = controls.mode;
    for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', String(b.dataset.mode === controls.mode));
    for (const r of document.querySelectorAll('input[name="light"]')) {
      r.checked = r.value === st.light;
      r.disabled = st.color !== 'normal' || st.base !== 'none';
    }
    for (const r of document.querySelectorAll('input[name="color"]')) r.checked = r.value === st.color;
    for (const r of document.querySelectorAll('input[name="base"]')) r.checked = r.value === st.base;
    for (const r of document.querySelectorAll('input[name="walkground"]')) r.checked = r.value === st.walkGround;
    $('ev-fine').checked = st.color !== 'normal' && !st.evGroup;
    for (const c of document.querySelectorAll('#layers input')) c.checked = !st.off.includes(c.value);
    for (const c of document.querySelectorAll('#label-kinds input')) c.checked = !st.labelsOff.includes(c.value) && !st.labelsOff.includes('*');
    $('base-opacity').value = String(st.baseOpacity);
    $('base-opacity-box').hidden = st.base === 'none';
    $('base-opacity-out').textContent = `${Math.round(st.baseOpacity * 100)}%`;
    $('credit').hidden = st.base === 'none';
    stick.hidden = !walk;
    for (const b of document.querySelectorAll('#nav button')) {
      const k = b.dataset.nav;
      b.hidden = walk ? k === 'in' || k === 'out' || k === 'home' : k === 'speed';
      const lang = getLang();
      const sp = SPEEDS[controls.speed];
      const cap = {
        north: walk ? t('navFaceNorth') : t('navNorth'),
        up: walk ? t('navLookUp') : t('navUp'),
        down: walk ? t('navLookDown') : t('navDown'),
        speed: SPEED_I18N[sp.key]?.[lang] || sp.name,
      }[k];
      if (cap) b.querySelector('span').textContent = cap;
    }
    const help = el('dl');
    for (const [k, v] of helpRows()) help.append(el('dt', {}, k), el('dd', {}, v));
    $('help-body').replaceChildren(help);
    guide.render(walk);
    // 凡例
    const lg = $('legend');
    lg.hidden = st.color === 'normal';
    $('info').dataset.legend = lg.hidden ? '0' : '1';
    if (!lg.hidden) {
      const lang = getLang();
      for (const b of document.querySelectorAll('#legend-mode button')) b.setAttribute('aria-pressed', String(b.dataset.color === st.color));
      const key = st.color === 'plan' ? 'ev_plan' : 'ev_form';
      const count = new Map();
      for (const o of objects) count.set(evidenceCode(o[key]), (count.get(evidenceCode(o[key])) || 0) + 1);
      const ul = $('legend-list');
      ul.replaceChildren();
      // まとめるときは、まとめごとに 1 行（数は、中の階級の合計）
      const rows = st.evGroup && groups.length
        ? groups.map((g) => ({
          name: lang === 'ja' ? (EV_GROUP[g.key] || { long: g.name }).long : (lang === 'en' ? EV_GROUP_I18N[g.key]?.longEn : EV_GROUP_I18N[g.key]?.longZh) || g.name,
          color: g.color,
          n: g.codes.reduce((a, c) => a + (count.get(c) || 0), 0),
        }))
        : legend.map((row) => ({
          name: lang === 'ja' ? (EV_CLASS[row.code] || row).name : (EV_CLASS_I18N[row.code]?.[lang] || row.name),
          color: row.color,
          n: count.get(row.code) || 0,
        }));
      for (const row of rows) {
        const unit = lang === 'en' ? `${row.n}` : lang === 'zh' ? `${row.n} 项` : `${row.n} 件`;
        ul.append(el('li', { 'data-none': row.n ? '0' : '1' },
          el('span', { class: 'sw', style: `background: rgb(${row.color.join(',')})` }), el('span', {}, row.name), el('span', { class: 'n' }, unit)));
      }
    }
    rectsAt = 0;
  }

  /** 見ている所の、いちばん近い町・通り・郭・目印の名。 */
  const places = items.filter((it) => ['town', 'street', 'kuruwa', 'landmark', 'maingate', 'mouth', 'goten', 'maintemple'].includes(it.kind));
  function placeNear(x, y) {
    let best = null;
    for (const it of places) {
      const d = Math.hypot(it.x - x, it.y - y) * (it.kind === 'town' || it.kind === 'street' || it.kind === 'kuruwa' ? 0.7 : 1);
      if (d < 170 && (!best || d < best.d)) best = { d, it };
    }
    return best ? best.it.full.replace(/（.*$/, '') : null;
  }

  function updateHud() {
    const s = world.stats();
    $('hud-tiles').textContent = `読み込んだ細かい升 ${s.tiles}／${s.tilesTotal} 枚${s.loading ? `（読み込み中 ${s.loading}）` : ''}・三角形 ${formatCount(s.tileTriangles)}`
      + (s.overviewTriangles ? `＋全体の粗い形 ${formatCount(s.overviewTriangles)}` : '');
    const walk = controls.mode === 'walk';
    const at = controls.focus();
    const lang = getLang();
    const name = walk || controls.orbit.dist < 900 ? placeNear(at.x, at.y) : null;
    const locName = name ? localizeName(name, lang) : null;
    $('hud-place').textContent = locName ? t('hudAround', { name: locName }) : walk ? '' : controls.orbit.dist >= 900 ? t('hudWhole') : '';
    $('hud-place').hidden = !$('hud-place').textContent;
    const [lon, lat] = site.toWgs(at.x, at.y);
    const pos = $('hud-pos');
    pos.dataset.keep = modernWalk() ? '1' : '0';
    if (walk) {
      const old = world.groundZ(at.x, at.y);
      const now = manifest.ground ? world.tableZ(at.x, at.y, 'modern') : null;
      let feet = old === null ? '' : `・${t('hudElev', { z: old.toFixed(1) })}`;
      if (modernWalk() && now !== null) {
        const d = old === null ? null : now - old;
        if (lang === 'ja') {
          const diff = d === null || Math.abs(d) < 0.05 ? '幕末の地面と同じ高さ' : `幕末の地面より ${Math.abs(d).toFixed(1)} m ${d > 0 ? '高い' : '低い'}`;
          feet = `・いまの地面の上（標高 ${now.toFixed(1)} m。${diff}）`;
        } else {
          feet = ` · ${t('hudElev', { z: now.toFixed(1) })}`;
        }
      }
      pos.textContent = `${formatLonLat(lon, lat)}・${t('hudEye', { h: EYE_HEIGHT })}${feet}`;
    } else pos.textContent = `${formatLonLat(lon, lat)}・${t('hudDist', { d: Math.round(controls.orbit.dist) })}`;
    const mapUrls = externalMapUrls(lon, lat, controls.orbit.dist, walk);
    $('hud-gmaps').href = mapUrls.google;
    $('hud-osm').href = mapUrls.osm;
    // 北の針: 眺めるときは、画面の上から見た北の向き
    const turn = walk ? -controls.walk.heading : 180 - controls.orbit.az;
    $('needle').setAttribute('transform', `rotate(${turn.toFixed(1)} 12 12)`);
  }

  /** 名札を置かない所（画面の部品の下）。部品が変わったときか、少し間をおいて測り直す。 */
  const PARTS = ['bar', 'gps-bar', 'spots', 'panel', 'feedback', 'sharebox', 'help', 'legend', 'info', 'guide', 'nav', 'hud', 'credits', 'stick'];
  // 部品の大きさが変わったら（くわしい記録を開いた・説明があとから長くなった）、下に隠れる名札をよける
  const grown = new ResizeObserver(() => {
    tuckGuide();
    rectsAt = 0;
    requestRender();
  });
  for (const id of PARTS) grown.observe($(id));
  let rects = [];
  function avoidRects(t) {
    if (t - rectsAt > 700 || rectsAt === 0) {
      rectsAt = t;
      rects = rectsOf(PARTS);
    }
    return rects;
  }

  // ---- 毎フレーム ----
  let last = performance.now();
  let lastHash = '';
  let hashAt = 0;
  let quiet = 0;
  let frames = 0;
  let peopleFrame = 0, peopleShadow = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const seq = changeSeq;
    const moving = controls.update(dt);
    const sliding = moveLens();
    if (t - lastWorld > 150) {
      lastWorld = t;
      worldUpdates++;
      const focus = controls.focus();
      const dist = controls.mode === 'walk' ? 0 : controls.orbit.dist;
      world.wantGround = modernWalk();
      world.update(focus, controls.mode, dist);
      basemap.update(focus, dist);
    }
    const blank = !world.overview && !world.tiles.size; // まだ何も読めていない（描いても空だけなので、読み込みに時間を回す）
    // 伝説の演出（近くにあるときだけ動く）。動いている間は描き続けるが、「落ち着いた」の判定には入れない
    const loreAlive = lore.update(world, controls.focus(), sky.active && (controls.mode === 'walk' || controls.orbit.dist < 80), t);
    const walking = people.alive && !people.paused && t - peopleFrame >= 32;
    if ((needsRender || moving || sliding || loreAlive || walking) && !blank) {
      needsRender = false;
      const walk = controls.mode === 'walk';
      sky.update(world, controls.focus(), walk ? 0 : controls.orbit.dist, walk);
      const near = sky.active && (walk || controls.orbit.dist < 80);
      if (near) loadDetails();
      street.update(world, controls.focus(), near, sky.night);
      people.update(world, controls.focus(), near, sky.night, camera, Math.max(0, Math.min(.1, (t - peopleFrame) / 1000)));
      peopleFrame = t;
      if (people.alive && t - peopleShadow > 100) {
        sky.sun.shadow.needsUpdate = true;
        peopleShadow = t;
      }
      renderer.render(scene, camera);
      frames++;
      // 歩くときは、目の前の名だけ（遠くの名は、家並みの向こうに重なって読めない）
      labels.scale = walk ? 0.34 : 1;
      labels.viewDist = walk ? 0 : controls.orbit.dist;
      labels.update(controls.focus(), 0, innerWidth, innerHeight, avoidRects(t));
      updateHud();
    }
    const settled = (!detailsAsked || !!details) && world.settled && basemap.settled && !moving && !sliding && !needsRender && seq === changeSeq;
    quiet = settled ? quiet + 1 : 0;
    // # の書き換えは、動きが止まってから
    if (t - hashAt > 400) {
      hashAt = t;
      const h = encodeState(currentState());
      if (h !== lastHash && !moving) {
        lastHash = h;
        history.replaceState(null, '', `#${h}`);
      }
    }
  }

  addEventListener('hashchange', () => {
    if (location.hash.replace(/^#/, '') === lastHash) return;
    applyState(withSpotView(decodeState(location.hash, { ...defaultState(), orbit: { ...controls.orbit }, walk: { ...controls.walk } })));
  });

  /** # に見どころだけが書いてあって、視点が無いときは、その見どころの視点にする。何も無ければ、全体の視点。 */
  function withSpotView(s) {
    if (s._hasView) return s;
    const spot = s.spot ? spots.find((x) => x.id === s.spot) : null;
    return { ...s, mode: 'orbit', orbit: spot ? spotOrbit(spot, camera.aspect) : homeOrbit() };
  }

  addEventListener('resize', resize);
  const savedLang = (() => { try { return localStorage.getItem('tb_lang'); } catch { return null; } })();
  const initLang = (st.lang && st.lang !== 'ja') ? st.lang : (params.get('lang') || savedLang || 'ja');
  if (initLang !== 'ja') applyLang(initLang, false);
  const first = !location.hash;
  if (first) guide.openIntro();
  resize();
  applyState(withSpotView(st));
  if (first) guide.openIntro();
  atHome = !st._hasView && !st.spot;
  syncUi();
  if (location.hash) lastHash = '';
  updateHud(); // 読み込んでいる間も、いる所の名を出しておく
  requestAnimationFrame(frame);
  progress(t('loadingOverview'));
  await breathe();
  const size = manifest.overview && manifest.overview.bytes;
  await world.loadOverview((got) => progress(t('loadingOverview'), got, size || 0));
  $('loading').hidden = true;

  // ---- 道具（画面写真・試験）から使う口 ----
  return {
    manifest, objects, site,
    setLang: (lang) => applyLang(lang, false),
    openFeedback: () => { openSheet('feedback'); return feedbackModal.prepare(); },
    /** # の形の文字列で、視点と切り替えを決める。 */
    setState(hash) {
      atHome = false;
      openSheet(null);
      guide.close();
      applyState(withSpotView(decodeState(hash, defaultState())));
    },
    getState: () => encodeState(currentState()),
    // 同じ経過時刻の動作を比較できるようにする。通常の移動では時刻を戻さない。
    setPeopleTime(seconds, paused = true) {
      if (Number.isFinite(seconds)) people.seconds = Math.max(0, seconds);
      people.paused = paused;
      peopleFrame = performance.now();
      peopleShadow = -Infinity;
      requestRender();
    },
    getPeopleTime: () => people.seconds,
    // 人の時計を、決まった刻みで seconds 秒だけ進めて止める（撮影と確かめ用）。
    // 待つ・ぶつかる動きは、流した時刻の積み重ねで起きるので、時刻を飛ばす setPeopleTime では再現できない。
    stepPeople(seconds, dt = 1 / 30) {
      const walk = controls.mode === 'walk',
        near = sky.active && (walk || controls.orbit.dist < 80);
      people.paused = false;
      for (let n = Math.round(seconds / dt); n > 0; n--) people.update(world, controls.focus(), near, sky.night, camera, dt);
      people.paused = true;
      peopleFrame = performance.now();
      peopleShadow = -Infinity;
      requestRender();
      return people.seconds;
    },
    geoCheck,
    /** 地面の表から引いた高さ（field は 'modern' か 'restored'）。 */
    tableZ: (x, y, field) => world.tableZ(x, y, field),
    stats: () => ({ ...world.stats(), frames, mode: controls.mode, color: st.color, base: st.base, basePending: basemap.pending }),
    /** 読み込みと描画が落ち着くまで待つ。 */
    whenIdle(timeoutMs = 60000) {
      const t0 = performance.now();
      const after = worldUpdates + 1; // 視点を変えたあとに、タイルを選び直してから数える
      lastWorld = 0;
      quiet = 0;
      return new Promise((resolve, reject) => {
        const tick = () => {
          if (quiet >= 3 && worldUpdates > after) resolve(true);
          else if (performance.now() - t0 > timeoutMs) reject(new Error('落ち着くのを待ち切れなかった'));
          else setTimeout(tick, 50);
        };
        tick();
      });
    },
    /** 現地の点（東・北。高さは地面から lift）が、画面のどこに写るか。 */
    screenPointOf(x, y, lift = 0) {
      const z = (world.groundZ(x, y) ?? 0) + lift;
      const v = new THREE.Vector3(x, z, -y).project(camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, visible: v.z > -1 && v.z < 1 };
    },
    pickAt,
    groundZ: (x, y) => world.groundZ(x, y),
    /** カメラの位置（現地の座標: 東・北・上）。 */
    cameraPosition: () => ({ x: camera.position.x, y: -camera.position.z, z: camera.position.y }),
    shownLabels: () => labels.shown.map((p) => p.it.text),
    /** 出ている名札の箱（重なりの確かめ）。 */
    labelBoxes: () => labels.shown.map((p) => ({ text: p.it.text, kind: p.it.kind, ...p.box })),
    /** 字の頭が合う、出ている名札のまん中（たたく試験に使う）。 */
    labelPoint(text) {
      const p = labels.shown.find((q) => q.it.text.startsWith(text));
      return p ? { x: (p.box.x0 + p.box.x1) / 2, y: (p.box.y0 + p.box.y1) / 2 } : null;
    },
    /** 名札の数（整理する前の行・整理したあと・切り替えの組ごと）。 */
    labelCount: () => ({ rows: (labelRows || []).length, items: items.length, on: items.filter((it) => !st.labelsOff.includes(it.group)).length }),
    spots: () => spots.map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y })),
    /** 見どころへ、すぐに移る（動きなし）。 */
    goSpot(id, walk = false) {
      const s = spots.find((x) => x.id === id);
      if (!s) throw new Error(`見どころ ${id} が無い`);
      guide.open(s);
      if (walk) standAt(s);
      else goSpot(s, false);
    },
  };
}

let rectsAt = 0; // 画面の部品の場所を測った時刻（0 なら、次に測り直す）

window.tbViewer = main().catch((e) => {
  console.error(e);
  const box = $('loading');
  box.hidden = false;
  box.dataset.error = '1';
  $('loading-bar').hidden = true;
  $('loading-text').textContent = /WebGL/i.test(String(e && e.message))
    ? 'この端末では、3D の絵を描けませんでした。ほかのブラウザ（Chrome・Edge・Safari・Firefox の新しい版）で開いてみてください。'
    : `読み込めませんでした。通信の状態を確かめて、もう一度開いてください。（${e.message}）`;
  throw e;
});
