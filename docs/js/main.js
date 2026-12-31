// 館林の復元 3D の閲覧画面（入口）。
// manifest.json を読み、全域の粗い版を出してから、見ている点の近くのタイルを読む。
// URL: index.html?data=<データの置き場所>&tiles=<同時に持つタイルの上限>#<視点と切り替え（state.js）>
import * as THREE from 'three';
import { Site, checkTestVectors, externalMapUrls } from './geo.js';
import { defaultState, decodeState, encodeState, overviewOrbit, LAYERS } from './state.js';
import { openSource } from './source.js';
import { Materials } from './materials.js';
import { Street } from './street.js';
import { Weather } from './weather.js';
import { MATSU, SEASONS, festive as festiveNow, seasonIn } from './calendar.js';
import { KINDS as SOUND_KINDS, Sound, viewOf } from './sound.js';
import { dateFrom, dayOf } from './people_koyomi.js';
import { Festive } from './festive.js';
import { Legends } from './legend.js';
import { placeStage, ACTS as LEGEND_ACTS } from './legend_step.js';
import { SCENES as LEGEND_SCENES } from './legends/index.js';
import { camOrbit, chase, gazeAt, gazeZoom, hasCam, heroPan } from './legend_cam.js';
import { sm, toWorld } from './legend_core.js';
import { People } from './people.js';
import { Sky } from './sky.js';
import { World } from './world.js';
import { Controls, FOV, EYE_HEIGHT, SPEEDS } from './controls.js';
import { Labels } from './labels.js';
import { Jimaku } from './jimaku.js';
import { MiniMap } from './minimap.js';
import { LABEL_GROUPS, arrangeLabels, countGroups, spotLabels } from './labelset.js';
import { Basemap, BASEMAP_CREDIT } from './basemap.js';
import { EV_CLASS, EV_GROUP, LAYER_NAMES, evidenceCode, evidenceGroups, formatCount } from './describe.js';
import { homeView } from './fit.js';
import { resolveSpots, spotOrbit, spotWalk } from './spots.js';
import { sceneTeam } from './scenes.js';
import { Guide } from './guide.js';
import { cardOf } from './card.js';
import { $, el, withInfo } from './dom.js';
import { setLang, getLang, t, LAYER_I18N, LABEL_GROUP_I18N, LABEL_GROUP_INFO, EV_CLASS_I18N, EV_GROUP_I18N, SPEED_I18N, localizeHeadline } from './i18n.js';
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
/** 緯度経度（「北緯 36.24900°・東経 139.53900°」）。 */
const lonLatText = (lon, lat) => t('latLon', { lat: lat.toFixed(5), lon: lon.toFixed(5) });
/** 画面を描く間をあける（1 つのファイルにまとめた版では、ほどく仕事が続くので、間をあけないと進み具合が出ない）。 */
const breathe = () => new Promise((r) => setTimeout(r, 0));

async function main() {
  const params = new URLSearchParams(location.search);
  let trial = dateFrom(params.get('day')); // 試しの日付（?day=12-28）。季節・門松・暦の行事が、その日の姿になる
  const today = () => trial || new Date();
  const metaData = document.querySelector('meta[name="tb-data"]')?.content || 'data/';
  {
    // 言語を先に決める（読み込みの知らせから、その言語で出す）: リンクの #lang= → ?lang= → 前に選んだもの
    let saved = null;
    try { saved = localStorage.getItem('tb_lang'); } catch { /* 覚えられない端末 */ }
    setLang((/(?:^|[#&])lang=(\w+)/.exec(location.hash) || [])[1] || params.get('lang') || saved || 'ja');
  }
  const viewerVersion = document.querySelector('meta[name="tb-version"]')?.content || 'v1';
  const source = openSource(params.get('data') || metaData, document.querySelector('meta[name="tb-pack"]')?.content);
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
  const street = new Street(scene, materials.uniforms.uWind);
  const weather = new Weather(scene, materials);
  const sound = new Sound({ load: (path) => source.asset(path) }); // 町の音。利用者が「音」を押すまで、鳴らさない（人の声のファイルも、取り寄せない）
  sound.setObjects(objects);
  const festive = new Festive(scene, materials.uniforms.uWind); // 年末年始の門松としめ縄
  const legends = new Legends(scene);
  legends.gl = { renderer, camera, scene };
  let legendFreeze = null; // 撮影・試験用: 伝説の演出の時刻を止める（始まりからの秒）
  let fineScale = 1; // 撮影・試験用: 木と石を細かく描く遠さの倍率（setFine）
  const people = new People(scene);
  // 通行人（演出）の置き場所。無くても動く
  source.json('people.json', true).then((d) => { people.load(d); street.setManned(people.manned); weather.setRoads(d && d.paths); setSeason(true); if (guide.spot?.scene) openScene(guide.spot); requestRender(); }).catch(() => {});
  const byId = new Map(objects.map((o) => [o.id, o]));

  // ---- 名札・見どころ ----
  const items = arrangeLabels(labelRows || [], objects, labelNotes);
  const itemOf = new Map(); // 物の番号 → その物の名札（人の名の名札は、後に回す）
  for (const it of items) {
    if (it.n && it.kind !== 'person' && !itemOf.has(it.n)) itemOf.set(it.n, it);
    // 屋根の上に立てるのは、1 つの建物だけの物（敷地は、木や塀も同じ番号なので、高くなりすぎる）
    if (it.object && !it.object.type.startsWith('lot')) world.watchTops.add(it.n);
  }
  const spots = resolveSpots(objects, items);
  items.push(...spotLabels(spots, items)); // 物に名が無くて名札の出ない見どころ（町から推定した店の見本）にも、名札を立てる
  const labels = new Labels($('labels'), camera);
  labels.setItems(items);
  labels.topOf = (n) => world.topOf(n);
  // 上の帯の実際の下の端を測り、板（説明の札・見どころの一覧など）の上の端を、その下にする（ボタンが折り返して帯が高くなっても重ならない）
  {
    const bar = $('bar');
    const sync = () => document.documentElement.style.setProperty('--bar-bottom', `${Math.ceil(bar.getBoundingClientRect().bottom)}px`);
    sync();
    if (typeof ResizeObserver === 'function') new ResizeObserver(sync).observe(bar);
    window.addEventListener('resize', sync);
  }
  labels.formatText = (it) => localizeHeadline(it.text, getLang()).title; // 名札の字: かっこ書きを外す（中身は、押した札の「記録」に出る）
  /** 伝説の舞台を、見どころが結ぶ物の位置と向きから決める。向き（設計図の yaw_deg）は、details.json を読んだあとに分かる。 */
  const placeLegends = (yawOf) => {
    for (const s of spots) {
      if (!s.legend) continue;
      const st = placeStage(s.legend.act, s.object ? s.object.anchor : null, s.object && yawOf ? yawOf(s.object) : null);
      s.stage = st;
      s.x = st[0];
      s.y = st[1];
      s.rot = st[3];
      legends.setStage(s.legend.act, st);
    }
  };
  // 天王祭の門（追手の外の門・内の門）の位置を、読んだ置き場のデータから取る
  const oteGates = ['追手の外の門', '追手の内の門'].map((n) => objects.find((o) => o.name === n && o.anchor));
  if (oteGates.every(Boolean)) LEGEND_ACTS.tenno.gates = oteGates.map((o) => [o.anchor[0], o.anchor[1]]);
  placeLegends(null);
  const spotOf = new Map(spots.filter((s) => s.n && s.id !== 'castle' && !s.legend).map((s) => [s.n, s]));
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
  let mini = null; // 全体の地図（画面の隅）。前の版のデータには絵が無いので、そのときは出さない
  if (manifest.minimap) source.buffer(manifest.minimap.file).then((picture) => {
    mini = new MiniMap({ map: manifest.minimap, picture, onGo: goPoint, onFold: () => { tuckGuide(); rectsAt = 0; requestRender(); } });
    tuckGuide();
    rectsAt = 0;
    requestRender();
  }).catch((e) => console.warn('全体の地図の絵を読めない', e));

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
    if (mini) mini.w = 0; // 地図の大きさを測り直す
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
    return homeView(objects, { w, h, fov: FOV, pad, rects: rectsOf(['guide', 'nav', 'hud', 'mini']) }) || overviewOrbit(manifest.bounds, w / Math.max(1, h), FOV);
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

  /** 季節（選んでいなければ、開いた日の暦から）を、木・草・田畑・空・空模様に効かせる。again は、通行人の道が読めたとき（雪の踏み跡を引き直す）。 */
  // 伝説を見ている間は、話の季節（祭の日・花の咲くころ。景の info.season）にする。利用者が季節を選んでいるときは、選んだ季節のまま。
  let season = '', tale = null;
  function setSeason(again = false) {
    const key = (!st.season && tale) || seasonIn(st, today());
    if (key === season && !again) return;
    season = key;
    materials.setSeason(key, manifest.bounds, people.data?.paths, objects, world.overview?.meshes);
    sky.setSeason(key, st);
    weather.setSeason(key);
    festive.snow.value = key === 'yuki' ? 1 : 0;
  }

  /** 視点のほかの切り替え（色分け・名札・地図・出す物）を効かせる。 */
  function applyLook() {
    materials.setEvidenceMode(st.color);
    materials.setPalette(legend, st.evGroup && groups.length > 0);
    setSeason();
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
    placeSide();
    const [g] = rectsOf(['guide']);
    const hit = g && rectsOf([...Object.keys(SHEETS), 'info']).some((r) => r.x0 < g.x1 && r.x1 > g.x0 && r.y0 < g.y1 && r.y1 > g.y0);
    box.classList.toggle('under', !!hit);
  }
  /**
   * 右の列（色分けの凡例・全体の地図）を、上から、重ならないように並べる。
   * 地図は右上。上の帯・現地の帯・凡例・（歩いている間の）見どころの説明と重なるときは、その下へ下げる。スマートフォンの縦で歩くときは、右下（棒の反対側）。
   * 物の説明の札は、この列の下に収める（--side）。札の場所が足りなくなるときと、開いた板の下になるときは、地図を引っ込める。
   */
  function placeSide() {
    const box = $('mini'), [legendBox] = rectsOf(['legend']), nav = $('nav').getBoundingClientRect();
    let side = legendBox ? legendBox.y1 + 6 : 0;
    box.classList.remove('under');
    box.style.top = '';
    const r = box.getBoundingClientRect(), walk = controls.mode === 'walk';
    if (r.height) {
      let top = r.top;
      if (walk && matchMedia('(max-width: 720px)').matches) top = nav.top - 8 - r.height;
      else {
        for (const b of rectsOf(['bar', 'gps-bar', 'legend', ...(walk ? ['guide'] : [])]).sort((p, q) => p.y0 - q.y0)) {
          if (b.x1 > r.left && b.x0 < r.right && b.y1 > top && b.y0 < top + r.height) top = b.y1 + 6;
        }
      }
      box.style.top = `${Math.round(top)}px`;
      const bottom = top + r.height, over = rectsOf([...Object.keys(SHEETS), ...(small() ? ['info'] : [])]);
      const covered = over.some((b) => b.x1 > r.left && b.x0 < r.right && b.y1 > top && b.y0 < bottom);
      const tight = !small() && !$('info').hidden && nav.top - 18 - bottom < 260;
      if (covered || tight) box.classList.add('under');
      else side = bottom + 8;
    }
    document.documentElement.style.setProperty('--side', `${Math.ceil(side)}px`);
  }
  for (const [id, button] of Object.entries(SHEETS)) {
    $(button).addEventListener('click', (e) => {
      const open = $(id).hidden;
      openSheet(open ? id : null);
      if (open && id === 'sharebox') copyLink();
      if (open && id === 'spots') guide.clearFind();
      if (open && id === 'feedback') feedbackModal.prepare();
      // キーボードで開いたときは、板の中の始めの部品へ移る（上の帯のボタンを、全部通り過ぎなくてよいように）
      if (open && e.detail === 0) $(id).querySelector('input, select, a[href], button:not(.x)')?.focus();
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
  let legendFx; // 伝説の見どころの説明に出している「演出が出ない理由」（変わったときだけ書き直す）
  const guide = new Guide({
    spots, items,
    onSpot: (s) => goSpot(s),
    onView: (s) => (controls.mode !== 'walk' ? standAt(s) : s.scene ? lookDown(s) : goSpot(s)),
    onFind: (it) => goItem(it),
    // 伝説の見どころを開いたら演出を始め、閉じたり別へ移ったら止める（同じ見どころを選び直す・「もう一度見る」は、始め直す）
    onShow: (s) => {
      if (s && s.legend) {
        loadDetails(); // 物の向きが分かると、舞台が向きに付いていく
        if (legends.current !== s.legend.act) legends.play(s.legend.act, performance.now());
      } else legends.stop();
      if (s?.scene) openScene(s);
      else closeScene();
      legendFx = undefined;
      if (s) spotLens();
      else lensTo(0, 0);
    },
    onReplay: (s) => (s.scene ? startScene(s) : playLegend(s)),
    onClose: () => {
      syncUi();
      $('spots-toggle').focus();
    },
  });

  function goSpot(s, fly = true) {
    openSheet(null);
    select(null);
    atHome = false;
    controls.flyTo(s.legend ? legendView(s, 0) || spotOrbit(s, camera.aspect) : spotOrbit(s, camera.aspect), fly ? flyMs() : 0);
    if (s.legend) playLegend(s, controls.flightMs);
    if (s.scene) arriveAt(s, controls.flightMs);
    syncUi();
    spotLens(); // 札の形（歩くときは上に寄る）が替わったあとで、枠を測る
  }

  // ---- 場面（scenes.js）。人の時計・季節・昼夜を、場面の始まりに合わせる ----
  let borrowed = null; // 場面のために替えた設定 { 名: [もとの値, 替えた値] }。場面を離れたら、もとへ戻す（そのあいだに利用者が選び直した設定は、そのまま）
  let arrival = 0;
  const teamOf = (s) => (people.data ? sceneTeam(s.scene, people.paths, people.data.people) : null);
  /** 場面の組がいる季節と昼夜へ替え、人の時計を始まりへ合わせる。人のデータがまだなら、読み終えたときに、もう一度呼ばれる。 */
  function openScene(s) {
    giveBack();
    const team = teamOf(s);
    if (team) {
      const now = seasonIn(st, today()), dark = st.light === 'night';
      const want = s.scene.season || (team.seasons && !team.seasons.includes(now) ? (now === 'yuki' && team.seasons.includes('fuyu') ? 'fuyu' : team.seasons[0]) : now);
      borrowed = {};
      if (want !== now) borrowed.season = [st.season, want];
      if (team.night !== null && team.night !== dark && st.light !== 'plain') borrowed.light = [st.light, team.night ? 'night' : 'day'];
      for (const [k, [, v]] of Object.entries(borrowed)) st[k] = v;
      startScene(s);
    }
    applyLook();
    syncUi();
  }
  function giveBack() {
    for (const [k, [was, now]] of Object.entries(borrowed || {})) if (st[k] === now) st[k] = was;
    borrowed = null;
  }
  function closeScene() {
    clearTimeout(arrival);
    if (!borrowed) return;
    giveBack();
    applyLook();
    syncUi();
  }
  /** 場面を、始まりから。delay は、着くまでの時間（ms）。 */
  function startScene(s, delay = 0) {
    const team = teamOf(s);
    if (!team) return;
    people.seconds = Math.max(0, team.at - delay / 1000);
    requestRender();
  }
  /** 場面へ飛んで、着いたら、その所に立って見る（途中で利用者が視点を動かしたら、そのまま）。 */
  function arriveAt(s, ms) {
    const seq = controls.userSeq;
    clearTimeout(arrival);
    startScene(s, ms);
    arrival = setTimeout(() => {
      if (guide.spot === s && controls.userSeq === seq && controls.mode === 'orbit' && s.walk) standAt(s);
    }, ms + 60);
  }

  /**
   * 説明の板・上の帯・操作のボタンに隠れない所のうち、横長の絵（3:2）がいちばん大きく入る枠（画面の px）。
   * 見どころの主役を、この枠のまん中に置く。
   */
  function freeFrame() {
    const rect = (id) => { const e = $(id), r = e.getBoundingClientRect(); return e.hidden || !r.height ? null : r; };
    const top = rect('bar')?.bottom ?? 0, bottom = rect('nav')?.top ?? innerHeight, g = rect('guide');
    const whole = { x0: 0, x1: innerWidth, y0: top, y1: bottom };
    if (!g) return whole;
    const size = (f) => Math.min((f.x1 - f.x0) / 1.5, f.y1 - f.y0);
    return [{ ...whole, y1: Math.min(bottom, g.top) }, { ...whole, x0: g.right }, { ...whole, x1: g.left }, { ...whole, y0: Math.max(top, g.bottom) }]
      .reduce((m, f) => (size(f) > size(m) ? f : m));
  }
  /** 枠に合わせて小さく写す倍率（台本の距離と望遠は、画面いっぱいに見せるときの値）。camOrbit が、画角を広げて合わせる。 */
  function frameFit() {
    const f = freeFrame(), w = Math.max(1, f.x1 - f.x0), h = Math.max(1, f.y1 - f.y0);
    return Math.min(1.75, Math.max(1, 0.8 * Math.max(innerHeight / h, (1.5 * innerHeight) / w)));
  }

  /** 見どころは、説明の札に隠れない、空いた枠のまん中に見えるよう、絵をずらす（歩くときは、ずらさない）。 */
  function spotLens() {
    if (controls.mode === 'walk') return lensTo(0, 0);
    const f = freeFrame();
    return lensTo(Math.round(innerWidth / 2 - (f.x0 + f.x1) / 2), Math.round(innerHeight / 2 - (f.y0 + f.y1) / 2));
  }

  // ---- 伝説のカメラワーク ----
  // 演出が始まったら、台本（legend_cam.js）どおりに視点を動かす。見ている人が自分で動かしたら、その回は止める。
  let cine = null; // { spot, seq, from: 始まったときの視点, at: その時刻, z0: 舞台の地面の高さ, fit }
  /** 台本の、t 秒のときの視点。z は、舞台の地面からの高さ。台本が無ければ null。 */
  const legendView = (s, t, fit = frameFit()) => (s.stage && hasCam(s.legend.act) ? camOrbit(s.legend.act, s.stage, t, fit) : null);
  let filmView = null; // 撮影・試験用の視点
  /** 撮影・試験用: 舞台の局所で決めた視点。look があれば、演出の中の点（人の手もとなど）を、見る点にする。 */
  function testView(s, { view: [lx, ly, lz, dist, az, el], look }) {
    const p = look ? legends.lookAt(s.legend.act, look) : null;
    const [x, y] = p ? [p.x, -p.z] : toWorld(s.stage, lx, ly);
    return { x, y, z: p ? p.y - (cine.z0 ?? 0) + lz : lz, dist, az: (s.stage[2] + az + 720) % 360, el };
  }
  function endCine() {
    if (!cine) return;
    cine = null;
    applyLens();
    controls.leaveCine();
    document.body.classList.remove('cine');
    rectsAt = 0;
  }
  /** 1 こま進める（視点を置く前に呼ぶ）。演出と同じ時刻の視点を、同じこまに置く。返り値: 台本で動いている途中か。 */
  function stepCine(t, dt) {
    if (!cine) return false;
    const s = cine.spot;
    if (guide.spot !== s || controls.mode !== 'orbit' || controls.userSeq !== cine.seq || legends.current !== s.legend.act) {
      endCine();
      return false;
    }
    const el = legendFreeze ?? legends.elapsed(t);
    if (el < 0 || (controls.flying && legendFreeze == null)) return true; // 視点が着くのを待つ
    const g = world.groundZ(s.stage[0], s.stage[1]);
    if (g === null) return true;
    cine.z0 = cine.z0 === null || legendFreeze != null ? g : cine.z0 + (g - cine.z0) * Math.min(1, dt * 5);
    const fit = frameFit();
    cine.fit = cine.fit === null || legendFreeze != null ? fit : cine.fit + (fit - cine.fit) * Math.min(1, dt * 3);
    const v = filmView ? testView(s, filmView) : legendView(s, el, cine.fit);
    if (!v) { endCine(); return false; }
    v.z += cine.z0;
    if (!cine.from) {
      const o = controls.orbit;
      cine.from = { x: o.x, y: o.y, z: controls._targetZ ?? g, dist: o.dist, az: o.az, el: o.el };
      cine.at = t;
    }
    // 着いた所の視点から、台本の視点へ、0.9 秒でなめらかに移る
    const k = legendFreeze != null ? 1 : sm((t - cine.at) / 900);
    if (k < 1) {
      const f = cine.from, mix = (a, b) => a + (b - a) * k;
      v.az = f.az + ((((v.az - f.az) % 360) + 540) % 360 - 180) * k;
      for (const c of ['x', 'y', 'z', 'dist', 'el']) v[c] = mix(f[c], v[c]);
      v.lens = mix(1, v.lens ?? 1);
    }
    controls.setCine(v);
    // 縦長など、横の狭い枠では、主役が枠の外へ出ないように、カメラは動かさず、絵だけを横へずらす
    const f = freeFrame(), want = filmView ? 0 : heroPan(s.legend.act, s.stage, el, v, cine.z0, { w: innerWidth, h: innerHeight, fov: FOV, frame: f.x1 - f.x0, tall: f.y1 - f.y0 }) * k;
    const jump = legendFreeze != null || (cine.last !== undefined && (LEGEND_SCENES[s.legend.act]?.cam?.cuts || []).some((c) => c > cine.last && c <= el));
    cine.pan = jump || cine.pan === undefined ? want : cine.pan + (want - cine.pan) * Math.min(1, dt * 2.6);
    cine.last = el;
    applyLens();
    return el < legends.duration + 0.3;
  }

  /** 流している伝説の、次に切り替わる場面が離れているとき（天王祭の城内・つつじが岡の南岸）、その所。町のタイルを、先に読んでおく。 */
  function placeAhead(t, focus) {
    const s = guide.spot, cam = s && s.legend && s.stage && legends.current === s.legend.act ? LEGEND_SCENES[s.legend.act]?.cam : null;
    if (!cam || !cam.cuts) return null;
    const el = legendFreeze ?? legends.elapsed(t);
    for (const c of cam.cuts) {
      if (c <= el) continue;
      const q = cam(c + 0.01), [x, y] = toWorld(s.stage, q[0], q[1]);
      if (Math.hypot(x - focus.x, y - focus.y) > 90) return { x, y };
    }
    return null;
  }

  // ---- 「立って見る」で、主役を目で追う ----
  // 伝説を立って見ているあいだ、立つ所はそのまま、首だけをゆっくり主役へ向ける。見ている人が自分で向きを変える・歩くと、そこで止める
  // （「もう一度見る」「立って見る」で、また追う）。動きを減らす設定の端末では、はじめの向きのまま。
  let gaze = null; // { spot, seq, h: 向きの速さ, p: 見上げる角の速さ }
  const zoom = { v: 0 }; // 望遠の、変わる速さ
  const watch = (s) => { gaze = s.legend && s.stage && hasCam(s.legend.act) && flyMs() ? { spot: s, seq: controls.userSeq, h: { v: 0 }, p: { v: 0 } } : null; };
  /** 1 こま進める（視点を置く前に呼ぶ）。返り値: 追っている途中か。 */
  function stepGaze(t, dt) {
    if (gaze && (guide.spot !== gaze.spot || controls.mode !== 'walk' || controls.userSeq !== gaze.seq || legends.current !== gaze.spot.legend.act || (legendFreeze === null && legends.elapsed(t) > legends.duration))) gaze = null;
    if (!gaze) {
      if (controls.walkLens === 1) return false;
      controls.walkLens = controls.mode === 'walk' && controls.walkLens > 1.004 ? chase(controls.walkLens, 1, zoom, dt, 0.5, 4) : 1; // 目で追うのをやめたら、ふだんの広さへ
      requestRender();
      return false;
    }
    const s = gaze.spot;
    const el = legendFreeze ?? legends.elapsed(t), z0 = world.groundZ(s.stage[0], s.stage[1]), w = controls.walk;
    // 場面が離れた所へ移る景（spots.js の stands）は、立つ所も、場面といっしょに移す
    const k = s.stands ? Math.max(0, s.stands.findLastIndex(([t0]) => el >= t0)) : -1, moved = k !== (gaze.k ?? -1);
    if (moved) { controls.standOn(s.x + s.stands[k][1], s.y + s.stands[k][2]); gaze.k = k; requestRender(); }
    if (el < 0 || controls.eyeZ === null || z0 === null) return true; // 始まり・足もとの高さが決まるのを待つ
    // 主役が塀や門の向こうにいるあいだ（spots.js の seen の外）は、最後に見た向きのまま待つ
    const to = !s.seen || s.seen.some(([a, b]) => el >= a && el <= b) ? gazeAt(s.legend.act, s.stage, el, { x: w.x, y: w.y, z: controls.eyeZ }, z0) : null;
    // 主役が、説明の板に隠れない枠のまん中に来る向き
    const near = gazeZoom(to?.dist); // 離れた主役は、大きく写す
    controls.walkLens = legendFreeze != null || moved ? near : chase(controls.walkLens, near, zoom, dt, 1.4, 1);
    const f = freeFrame(), px = Math.tan((FOV * Math.PI) / 360) / (innerHeight / 2) / controls.walkLens, deg = 180 / Math.PI;
    const head = to ? to.heading - Math.atan(((f.x0 + f.x1) / 2 - innerWidth / 2) * px) * deg : w.heading, up = to ? to.pitch + Math.atan(((f.y0 + f.y1) / 2 - innerHeight / 2) * px) * deg : w.pitch;
    const turn = ((((head - w.heading) % 360) + 540) % 360) - 180;
    if (legendFreeze != null || moved) { w.heading += turn; w.pitch = up; gaze.h.v = gaze.p.v = zoom.v = 0; } else {
      w.heading = chase(w.heading, w.heading + turn, gaze.h, dt);
      w.pitch = chase(w.pitch, up, gaze.p, dt);
    }
    return true;
  }

  /** 伝説の景の、町の人を出さない所 [{x, y, r}]（東・北・半径 m。景ごとの clear）。 */
  let clearFor = null, clearList = null;
  function clearAreas(act) {
    if (clearFor !== act) {
      const a = LEGEND_ACTS[act], list = a.clear || a.gates?.map(([x, y]) => [x, y, 12]);
      clearFor = act;
      clearList = list ? list.map(([x, y, r]) => ({ x, y, r })) : null;
    }
    return clearList;
  }

  /** 見どころの主役の、場所と大きさ（向こうの物の名札を、前に重ねないため）。物に結ばない見どころ（通り・辻）と、伝説・敷地は、無し。 */
  function subjectOf(s) {
    if (!s || !s.n || s.legend || !/^(temple|shrine|building|gate)/.test(s.object.type)) return null;
    const z0 = world.groundZ(s.x, s.y), z1 = world.topOf(s.n);
    return z0 == null || z1 == null || z1 - z0 < 1 ? null : { n: s.n, x: s.x, y: s.y, z0, z1, r: Math.min(7, Math.max(1.6, (z1 - z0) * 0.7)) };
  }

  /** 伝説の演出を、始めから見せる（視点が着いてから）。 */
  function playLegend(s, waitMs = 0) {
    controls.leaveCine();
    cine = hasCam(s.legend.act) ? { spot: s, seq: controls.userSeq, from: null, at: 0, z0: null, fit: null } : null;
    document.body.classList.toggle('cine', !!cine);
    legends.play(s.legend.act, performance.now() + Math.max(0, waitMs - 1200));
    legendFreeze = null;
    legendFx = undefined;
    spotLens(); // 板の高さが変わるので、枠を取り直す
    if (controls.mode === 'walk') watch(s);
    requestRender();
  }

  /** 場面を、少し引いて上から見る（人の時計は、そのまま）。 */
  function lookDown(s) {
    const o = spotOrbit(s, camera.aspect);
    controls.flyTo({ ...o, dist: Math.max(20, o.dist * 1.8), el: 26 }, flyMs());
    syncUi();
    spotLens();
  }

  function standAt(s) {
    const w = spotWalk(s);
    if (!w) return;
    select(null);
    atHome = false;
    controls.setWalk(w);
    spotLens(); // 上から見るときの、絵のずれを戻す
    // 演出が終わっている（終わりかけている）ときは、立った所から、始めから見せる
    if (s.legend && legends.current === s.legend.act && legends.duration - legends.elapsed(performance.now()) < 4) legends.play(s.legend.act, performance.now());
    watch(s);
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

  /**
   * 全体の地図で押した所へ移る。眺めるときは、向きはそのままで、その所を見る（遠くから見ているときは、寄る）。歩くときは、いちばん近い道に立つ。
   */
  function goPoint(x, y) {
    openSheet(null);
    select(null);
    if (guide.spot || guide.intro) guide.close();
    atHome = false;
    if (controls.mode === 'walk') {
      const road = world.nearestRoad(x, y, 200);
      controls.setWalk({ x: road ? road.x : x, y: road ? road.y : y, pitch: 0 });
    } else {
      const o = controls.orbit;
      lensTo(0, 0);
      controls.flyTo({ x, y, dist: Math.min(o.dist, 420), el: Math.min(60, Math.max(28, o.el)) }, flyMs());
    }
    syncUi();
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
    const x = lens.x + (cine?.pan || 0);
    if (x || lens.y) camera.setViewOffset(innerWidth, innerHeight, x, lens.y, innerWidth, innerHeight);
    else camera.clearViewOffset();
  }

  function select(sel) {
    selected = sel;
    materials.setSelected(sel && sel.row ? sel.row.n : 0);
    labels.selected = sel && sel.item ? sel.item : null;
    if (!sel) { if (guide.spot && !$('guide').hidden) spotLens(); else lensTo(0, 0); }
    renderInfo();
    requestRender();
    if (sel?.row) loadDetails();
  }

  function loadDetails() {
    if (!detailsAsked) {
      detailsAsked = true;
      const done = (d) => {
        details = d || {}; // 読めなくても、名前と根拠だけは出す
        placeLegends((o) => details[o.id]?.params?.yaw_deg ?? null);
        street.load(objects, details);
        festive.load(objects, details, street.fronts);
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
      lonLat: (x, y) => lonLatText(...site.toWgs(x, y)),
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
    box.setAttribute('aria-label', t('infoAria', { name: card.title }));
    if (box.hidden) box.scrollTop = 0;
    box.hidden = false;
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
    const line = el('label', {}, input, ' ', el('span', { 'data-label-group': g.key }, g.name));
    $('label-kinds').append(...(LABEL_GROUP_INFO[g.key] ? withInfo(line, g.key, LABEL_GROUP_INFO[g.key][getLang()], `${LABEL_GROUP_I18N[g.key][getLang()]}: ${t('ariaAbout')}`) : [line]));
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
  for (const r of document.querySelectorAll('input[name="season"]')) r.addEventListener('change', () => {
    st.season = r.value || null;
    applyLook();
  });
  $('jimaku-on').addEventListener('change', (e) => {
    st.jimaku = e.target.checked;
    applyLook();
  });
  $('weather').addEventListener('change', (e) => {
    st.weather = e.target.checked;
    applyLook();
  });
  // 音: 押したときに始まる（開いただけでは鳴らない）。リンクにも残さない
  function setSound(on) {
    if (on) sound.enable();
    else sound.disable();
    $('sound-toggle').setAttribute('aria-pressed', String(on));
    $('sound-on').checked = on;
    requestRender();
  }
  $('sound-toggle').addEventListener('click', () => setSound(!sound.on));
  $('sound-on').addEventListener('change', (e) => setSound(e.target.checked));
  $('sound-volume').addEventListener('input', (e) => {
    sound.setVolume(Number(e.target.value));
    $('sound-volume-out').textContent = `${Math.round(e.target.value * 100)}%`;
  });
  for (const kind of Object.keys(SOUND_KINDS)) {
    const key = `sound${kind[0].toUpperCase()}${kind.slice(1)}`, input = el('input', { type: 'checkbox', value: kind, checked: '' });
    input.addEventListener('change', () => sound.setKind(kind, input.checked ? 1 : 0));
    $('sound-kinds').append(el('label', {}, input, ' ', el('span', { 'data-i18n': key }, t(key))));
  }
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
      + (manifest.build && manifest.build.id ? `版の印は ${manifest.build.id}。` : '') + '3D（地形・建物・人・小物）とテクスチャ、計算で作った音は、CC0 1.0 です。人の声と咳は ElevenLabs で作ったもので、再利用できません。描画に three.js（MIT ライセンス）を使っています。'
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
    for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
    for (const node of document.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
    for (const node of document.querySelectorAll('[data-layer-label]')) {
      const k = node.dataset.layerLabel;
      node.textContent = LAYER_I18N[k]?.[next] || LAYER_NAMES[k] || k;
    }
    for (const node of document.querySelectorAll('[data-label-group]')) {
      const k = node.dataset.labelGroup;
      node.textContent = LABEL_GROUP_I18N[k]?.[next] || k;
    }
    for (const node of document.querySelectorAll('[data-info]')) node.textContent = LABEL_GROUP_INFO[node.dataset.info][next];
    for (const node of document.querySelectorAll('[data-info-of]')) node.setAttribute('aria-label', `${LABEL_GROUP_I18N[node.dataset.infoOf][next]}: ${t('ariaAbout')}`);
    showCredits();
    updateAboutText();
    guide.refreshLang();
    mini?.words();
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

  const tb = manifest.terrain_base || {};
  /** 出典（標高・いまの地図）。 */
  function showCredits() {
    $('credit-link').textContent = getLang() === 'ja' ? BASEMAP_CREDIT.text : t('baseCredit');
    $('credit-link').href = BASEMAP_CREDIT.href;
    if (!tb.attribution) return;
    const own = String(tb.attribution).replace(/（.*$/, ''), short = getLang() === 'ja' || tb.source !== 'gsi_dem' ? own : t('demShort');
    const a = tb.attribution_url ? el('a', { href: tb.attribution_url, target: '_blank', rel: 'noopener', title: tb.attribution }, short) : short;
    $('credit-dem').replaceChildren(t('creditDem'), a);
    $('credit-dem').hidden = false;
  }
  showCredits();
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
    for (const r of document.querySelectorAll('input[name="season"]')) {
      r.checked = r.value === (st.season || '');
      r.disabled = st.color !== 'normal' || st.base !== 'none';
    }
    $('jimaku-on').checked = st.jimaku !== false;
    $('weather').checked = st.weather !== false;
    $('weather').disabled = st.color !== 'normal' || st.base !== 'none' || st.light === 'plain';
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
    placeSide(); // 歩く・眺めるで、説明の場所が替わる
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
    return best ? best.it.full : null;
  }

  function updateHud() {
    const s = world.stats();
    const count = (n) => (getLang() === 'ja' ? formatCount(n) : n.toLocaleString('en-US')), dot = getLang() === 'ja' ? '・' : ' · ';
    $('hud-tiles').textContent = t('hudTiles', { n: s.tiles, all: s.tilesTotal }) + (s.loading ? t('hudTilesLoading', { n: s.loading }) : '') + t('hudTilesTris', { n: count(s.tileTriangles) })
      + (s.overviewTriangles ? t('hudTilesOverview', { n: count(s.overviewTriangles) }) : '');
    const walk = controls.mode === 'walk';
    const at = controls.focus();
    const lang = getLang();
    const name = walk || controls.orbit.dist < 900 ? placeNear(at.x, at.y) : null;
    const locName = name ? localizeHeadline(name, lang).title : null;
    $('hud-place').textContent = locName ? t('hudAround', { name: locName }) : walk ? '' : controls.orbit.dist >= 900 ? t('hudWhole') : '';
    $('hud-place').hidden = !$('hud-place').textContent;
    const [lon, lat] = site.toWgs(at.x, at.y);
    const pos = $('hud-pos');
    pos.dataset.keep = modernWalk() ? '1' : '0';
    if (walk) {
      const old = world.groundZ(at.x, at.y);
      const now = manifest.ground ? world.tableZ(at.x, at.y, 'modern') : null;
      let feet = old === null ? '' : `${dot}${t('hudElev', { z: old.toFixed(1) })}`;
      if (modernWalk() && now !== null) {
        const d = old === null ? null : now - old;
        if (lang === 'ja') {
          const diff = d === null || Math.abs(d) < 0.05 ? '幕末の地面と同じ高さ' : `幕末の地面より ${Math.abs(d).toFixed(1)} m ${d > 0 ? '高い' : '低い'}`;
          feet = `・いまの地面の上（標高 ${now.toFixed(1)} m。${diff}）`;
        } else {
          feet = `${dot}${t('hudElev', { z: now.toFixed(1) })}`;
        }
      }
      pos.textContent = `${lonLatText(lon, lat)}${dot}${t('hudEye', { h: EYE_HEIGHT })}${feet}`;
    } else pos.textContent = `${lonLatText(lon, lat)}${dot}${t('hudDist', { d: Math.round(controls.orbit.dist) })}`;
    const mapUrls = externalMapUrls(lon, lat, controls.orbit.dist, walk);
    $('hud-gmaps').href = mapUrls.google;
    $('hud-osm').href = mapUrls.osm;
    // 北の針: 眺めるときは、画面の上から見た北の向き
    const turn = walk ? -controls.walk.heading : 180 - controls.orbit.az;
    $('needle').setAttribute('transform', `rotate(${turn.toFixed(1)} 12 12)`);
    mini?.update(controls, FOV, innerWidth / Math.max(1, innerHeight), locName || '');
  }

  /** 名札を置かない所（画面の部品の下）。部品が変わったときか、少し間をおいて測り直す。 */
  const PARTS = ['bar', 'gps-bar', 'spots', 'panel', 'feedback', 'sharebox', 'help', 'legend', 'info', 'guide', 'nav', 'hud', 'credits', 'stick', 'mini', 'jimaku'];
  const jimaku = new Jimaku($('jimaku'), () => rectsOf(PARTS.filter((id) => id !== 'jimaku'))), seen = new THREE.Vector3();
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
  let hudAt = 0;
  let mood = null; // 伝説の景の空（夕暮れ・夜・夜明け）
  let weatherAt = 0, weatherAlive = false;
  const weatherNow = () => ({
    dark: mood ? Math.max(mood.night || 0, 0.55 * (mood.dusk || 0), 0.45 * (mood.dawn || 0)) : 0,
    world, camera, focus: controls.focus(), dist: controls.mode === 'walk' ? 0 : controls.orbit.dist, height: innerHeight,
    on: sky.active && st.weather !== false, night: sky.night, calm: !!(guide.spot && (guide.spot.legend || guide.spot.scene)), // 伝説と場面を見ている間は、夕立を出さない
  });
  let slow = 16; // 1 こまの時間（ms）のならした値
  let held = false; // 撮影・試験用: 自分では描かず、still() で 1 こまずつ描く
  function frame(t) {
    requestAnimationFrame(frame);
    if (!held) step(t);
  }
  function step(t) {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const seq = changeSeq;
    const filming = stepCine(t, dt) || stepGaze(t, dt); // 伝説のカメラワーク・立って見る人の目（視点を置く前に、向きを決める）
    const moving = controls.update(dt);
    const sliding = moveLens();
    if (t - lastWorld > 150) {
      lastWorld = t;
      worldUpdates++;
      const focus = controls.focus();
      const dist = controls.mode === 'walk' ? 0 : controls.orbit.dist;
      world.wantGround = modernWalk();
      world.update(focus, controls.mode, dist, placeAhead(t, focus));
      basemap.update(focus, dist);
    }
    const blank = !world.overview && !world.tiles.size; // まだ何も読めていない（描いても空だけなので、読み込みに時間を回す）
    // 選んだ伝説の演出。動いている間は描き続けるが、「落ち着いた」の判定には入れない
    const walkNow = controls.mode === 'walk';
    // 演出のあいだ、舞台の上にいる町の人を出さない（景ごとの clear。天王祭では、大手門の門番も。演出の側の門番が、脇に立つ）
    people.hideAreas = guide.spot && guide.spot.legend ? clearAreas(guide.spot.legend.act) : null;
    const told = (guide.spot?.legend && LEGEND_SCENES[guide.spot.legend.act]?.info.season) || null;
    if (told !== tale) {
      tale = told;
      setSeason();
      needsRender = true;
    }
    const fxMs = legendFreeze != null && legends.cur ? legends.cur.startMs + legendFreeze * 1000 : t;
    // 選んだ伝説は、少し遠くからでも見せる（飛んだ先の視点は 50 m ほど。見どころの説明を読むため、引いても消さない）
    const fxChosen = sky.active && (walkNow || controls.orbit.dist < 260);
    const taleAlive = legends.update(world, fxChosen, fxMs, legendFreeze == null && !held);
    // 景の空: 景の決めた値をそのまま。景を閉じたら、1 秒ほどで昼へ戻す
    if (legends.mood) mood = { ...legends.mood };
    else if (mood) {
      const k = held ? 0 : Math.exp(-dt * 4);
      for (const c of Object.keys(mood)) mood[c] *= k;
      if (Math.max(...Object.values(mood)) < 0.01) mood = null;
    }
    // 空模様（風・雨・雪・雷）。描くこまの分だけ進める。伝説の演出の間は、夕立を出さない
    if (t - weatherAt >= 32 || needsRender || moving) {
      weatherAlive = weather.update(Math.min(0.1, Math.max(0, (t - weatherAt) / 1000)), weatherNow());
      weatherAt = t;
      if (weatherAlive) needsRender = true;
    }
    if (sky.mood(mood || (weather.storm.cloud ? {} : null), weather.storm) || mood && !legends.mood) needsRender = true;
    if (guide.spot && (guide.spot.legend || guide.spot.scene)) {
      const reason = !sky.active ? (st.color !== 'normal' ? 'evidence' : st.base !== 'none' ? 'map' : 'plain')
        : world.layerOff.has('town') ? 'town' : (guide.spot.legend ? !fxChosen : !walkNow && !controls.flying && controls.orbit.dist >= 80) ? 'far' : null;
      if (reason !== legendFx) {
        legendFx = reason;
        guide.setFx(reason);
      }
    }
    if (sound.on) sound.update(dt, viewOf({ controls, weather, people, sky, season, world, air: st.weather !== false, calm: !!(guide.spot && guide.spot.legend), quiet: !sky.active,
      legend: legends.current && legendFreeze == null && legends.group.visible ? { act: legends.current, t: legends.elapsed(t), stage: legends.stageOf(legends.current), scene: LEGEND_SCENES[legends.current] } : null })); // 伝説の景の音（legend_sounds.js）
    const walking = people.alive && !people.paused && t - peopleFrame >= 32;
    if ((needsRender || moving || sliding || taleAlive || walking) && !blank) {
      needsRender = false;
      const walk = controls.mode === 'walk';
      sky.update(world, controls.focus(), walk ? 0 : controls.orbit.dist, walk);
      // 木と石は、近くだけ細かい形で描く。上から眺めるときと、大きな画面では、もっと遠くまで
      world.look([camera.position.x, -camera.position.z, camera.position.y], fineScale * (walk ? 1 : 3) * Math.max(1, Math.min(2, innerHeight / 900)));
      const near = sky.active && (walk || controls.orbit.dist < 80);
      if (near) loadDetails();
      street.update(world, controls.focus(), near, sky.night);
      festive.update(world, controls.focus(), sky.active && (walk || controls.orbit.dist < 140) && festiveNow(st, today(), MATSU) && !(guide.spot && guide.spot.legend) && !world.layerOff.has('town'));
      people.season = season; // 季節の遊び・水まき・風の強さ（people_props.js）。伝説を見ている間は、話の季節
      people.festive = festiveNow(st, today());
      people.day = guide.spot && guide.spot.legend ? null : dayOf(st, today()); // 年の暮れと正月の行事（people_koyomi.js）
      people.sky = weather; // 空模様（storm・since・clock）。夕立の雨宿り・傘・凧の風
      people.wide = sky.active && !walk && controls.orbit.dist < 300; // 人を描かない遠さでも、武家の座敷の障子（夜は灯）は出す
      people.update(world, controls.focus(), near, sky.night, camera, Math.max(0, Math.min(.1, (t - peopleFrame) / 1000)));
      peopleFrame = t;
      camera.getWorldDirection(seen);
      jimaku.update(near && people.alive && st.jimaku !== false && !guide.spot?.legend ? people.props.jimaku : null, [camera.position.x, -camera.position.z, camera.position.y], [seen.x, -seen.z, seen.y], t);
      // 動く物の影。演出のあいだは、描くのが間に合っていれば毎こま、遅い端末では間引く
      slow += (dt * 1000 - slow) * 0.05;
      if ((people.alive || taleAlive) && t - peopleShadow > (taleAlive && slow < 24 ? 0 : taleAlive ? 60 : 100)) {
        sky.sun.shadow.needsUpdate = true;
        peopleShadow = t;
      }
      renderer.render(scene, camera);
      frames++;
      // 歩くときは、目の前の名だけ（遠くの名は、家並みの向こうに重なって読めない）
      labels.scale = walk ? 0.34 : 1;
      labels.viewDist = walk ? 0 : controls.orbit.dist;
      labels.mute = filming; // 台本で動くあいだは、名札と全体の地図を出さない（絵に集中できるように）
      mini?.mute(filming);
      labels.subject = subjectOf(guide.spot);
      labels.reach = guide.spot?.scene ? 45 : Infinity; // 場面を見ている間は、遠くの物の名札を、座敷の壁や人に重ねない
      labels.update(controls.focus(), 0, innerWidth, innerHeight, avoidRects(t));
      if (!filming || t - hudAt > 500) { hudAt = t; updateHud(); }
    }
    const settled = (!detailsAsked || !!details) && world.settled && basemap.settled && !moving && !sliding && !needsRender && seq === changeSeq;
    quiet = settled ? quiet + 1 : 0;
    // # の書き換えは、動きが止まってから
    if (t - hashAt > 400 && !filming) {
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

  addEventListener('resize', () => {
    resize();
    if (guide.spot) spotLens(); // 空いた枠が変わった
  });
  if (getLang() !== 'ja') applyLang(getLang(), false);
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
  setSeason(true); // 雪の道の踏み跡は、全域版の道から描く
  $('loading').hidden = true;

  // ---- 道具（画面写真・試験）から使う口 ----
  return {
    manifest, objects, site,
    /** 季節を選ぶ（空か知らない名なら、暦に合わせる）。返り値: いまの季節。 */
    setSeason(key) {
      st.season = SEASONS.includes(key) ? key : null;
      applyLook();
      return season;
    },
    /** 暦の日付を替える（'12-28' の形。空なら、開いた日に戻す）。返り値: 行事を選ぶ日。 */
    setDay(text) {
      trial = dateFrom(text);
      setSeason(true);
      requestRender();
      return dayOf(st, today());
    },
    /** 空模様の時刻（秒）を決めて、止める（撮影・試験用）。since は、その季節を選んでからの秒（夕立の時計）。run 秒ぶん、手前から流して、粒を散らしておく。 */
    setWeatherTime(clock, since = clock, { run = 0, paused = true } = {}) {
      weather.paused = false;
      weather.clock = clock - run;
      weather.since = since - run;
      for (let n = Math.round(run * 30); n > 0; n--) weather.update(1 / 30, weatherNow());
      weather.clock = clock;
      weather.since = since;
      weather.paused = paused;
      requestRender();
      return weather.storm;
    },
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
    /** 比べる絵と撮影用: 木と石を細かく描く遠さの倍率（ふだんは 1。Infinity で、読み込んだタイルの全部を細かく・0 で全部を粗く）。 */
    setFine(scale) {
      fineScale = scale;
      requestRender();
    },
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
    spots: () => spots.map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y, stage: s.stage || null })),
    /** 視点を決める道具（tools/spot_sheet.mjs）用: 見どころの視点の値を、この画面の中だけで替えて試す。 */
    trySpot(id, view, walk) { const s = spots.find((x) => x.id === id); if (s) Object.assign(s, { view, walk }); },
    /** 伝説の演出の時刻を、始まりから seconds 秒で止める（撮影と試験用。null で、また流す）。 */
    legendAt(seconds) {
      legendFreeze = seconds;
      requestRender();
      return legends.current;
    },
    /**
     * カメラの台本の代わりに、決めた視点から見る（動きを横や近くから確かめる道具用。null で台本に戻す）。
     * view = [右, 前, 高さ, 距離, 向き, 俯角]（舞台の局所）。look は、build の返り値の look(名前) が返す点を、見る点にするときの名前。
     */
    legendView(view, look = null) {
      filmView = view ? { view, look } : null;
      requestRender();
    },
    /**
     * 撮影用: 演出を t 秒で止めた 1 こまだけを描いて、絵（JPEG の data URL）を返す。image が偽なら、絵は返さない（画面の写真を撮るとき）。
     * 呼んだあとは、自分では描かない（hold(false) で戻す）。同じ時刻なら、いつ呼んでも同じ絵になる。
     */
    still(t, { view = null, look = null, image = true, quality = 0.86 } = {}) {
      held = true;
      if (controls.mode === 'walk' && !gaze && guide.spot?.legend) watch(guide.spot);
      filmView = view ? { view, look } : null;
      legendFreeze = t;
      needsRender = true;
      for (let i = 0; i < (look ? 2 : 1); i++) { needsRender = true; step(performance.now()); } // look は、置いた後の点を見るので 2 度
      return image ? canvas.toDataURL('image/jpeg', quality) : null;
    },
    /** 試験用: 演出を fps の刻みで始めから終わりまで進め、1 こまごとの計算の時間（ms）と、部品ごとの内訳を返す（絵は描かない）。 */
    pace(dur, fps = 30) {
      held = true;
      const rows = [], by = {};
      const parts = { 演出: [legends, 'update'], 町の人: [people, 'update'], 店先: [street, 'update'], 光: [sky, 'update'], 名札: [labels, 'update'], 町: [world, 'update'] };
      const draw = renderer.render;
      renderer.render = () => {};
      const saved = Object.entries(parts).map(([k, [o, f]]) => {
        const own = Object.hasOwn(o, f), fn = o[f];
        o[f] = function timed(...q) { const t0 = performance.now(); const r = fn.apply(o, q); by[k] = (by[k] || 0) + performance.now() - t0; return r; };
        return () => { if (own) o[f] = fn; else delete o[f]; };
      });
      for (let i = 0; i <= dur * fps; i++) {
        for (const k of Object.keys(parts)) by[k] = 0;
        legendFreeze = i / fps;
        needsRender = true;
        const t0 = performance.now();
        step(t0);
        rows.push({ t: i / fps, ms: performance.now() - t0, by: { ...by }, tris: legends.triangles() });
      }
      saved.forEach((f) => f());
      renderer.render = draw;
      return rows;
    },
    /** 自分では描かない（on）・また描く（off）。 */
    hold(on) {
      held = on;
      if (!on) requestRender();
    },
    /** 見どころの説明なしで、演出を指定の秒で止めて出す（生き物・人の姿を近くから撮る道具用）。 */
    legendShow(act, seconds) {
      legends.play(act, performance.now());
      legendFreeze = seconds;
      requestRender();
    },
    /** 音の様子（試験用）: 鳴っているか・節の数・続いている音・鳴いている鳥や虫・1 こまの計算（ms）。 */
    soundInfo: () => ({ ...sound.stats(), cost: sound.cost }),
    legendInfo: () => ({ act: legends.current, t: legends.elapsed(performance.now()), ready: !legends.prep, fx: legendFx ?? null, triangles: legends.triangles() }),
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
    ? t('loadNoWebgl')
    : t('loadFailed', { msg: e.message });
  throw e;
});
