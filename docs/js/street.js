// 鑑賞用の近景。町家の向きと間口に追従し、資料を調べる表示ではすべて外す。
// 道や家の当たり判定・物の番号には手を加えない。
import * as THREE from 'three';
import { fishGeometry, driedGeometry, fishCounter } from './fish.js';
import { dyeFront, boltGeometry, skeinGeometry } from './dye.js';
import { craftFront, isCraftTrade, sawBladeGeometry, moundGeometry, shavingGeometry, katanaGeometry, sickleGeometry } from './crafts.js';
import { frontage } from './frontage.js';
import { WIND_GLSL } from './wind.js';

const cloths = [0x233f53, 0x2f536b, 0x7e4336, 0x635067, 0x575e48, 0x9e7843];
const timber = 0x583a29, dark = 0x39271f, cedar = 0x976340;
function fabric() {
  const g = new THREE.PlaneGeometry(1, 1, 24, 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), drop = .5 - p.getY(i);
    p.setZ(i, .022 * Math.sin(x * 23 + drop) + .036 * drop * drop);
    p.setY(i, p.getY(i) + .02 * Math.cos(x * 10) * drop);
  }
  g.computeVertexNormals();
  return g;
}

// 品目を表す暖簾。屋号・家紋の転写はせず、図像を参考に記号・字を描く。
function curtain(trade) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const isDye = trade === '染物' || trade === '染紺屋・質';
  const isRakugan = trade === '菓子（落雁）';
  const isKake = trade === '質屋・掛屋';
  ctx.fillStyle = trade === '魚' ? '#183b53' : (isDye || isKake) ? '#18304d' : isRakugan ? '#203349' : '#763c2d';
  ctx.fillRect(0,0,256,256);
  ctx.strokeStyle = ctx.fillStyle = '#f2e5c8';
  if (isRakugan) {
    // 二重枡（ひし形）を 3 つ組み合わせた六角形（実在の三つ入れ子＋雪輪縁は写さない）。
    const cx = 128, cy = 124, R = 84;
    const pt = deg => [cx + R * Math.cos(deg * Math.PI / 180), cy + R * Math.sin(deg * Math.PI / 180)];
    const [top, ur, lr, bot, ll, ul] = [-90, -30, 30, 90, 150, 210].map(pt);
    const faces = [[[cx, cy], ul, top, ur], [[cx, cy], ur, lr, bot], [[cx, cy], bot, ll, ul]];
    ctx.lineJoin = 'miter';
    for (const face of faces) {
      const mx = (face[0][0] + face[2][0]) / 2, my = (face[0][1] + face[2][1]) / 2;
      for (const [scale, lw] of [[.92, 9], [.50, 8]]) {
        ctx.lineWidth = lw;
        ctx.beginPath();
        face.forEach(([x, y], i) => {
          const px = mx + (x - mx) * scale, py = my + (y - my) * scale;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else {
    ctx.lineWidth = isDye ? 14 : 4;
    ctx.beginPath();
    ctx.arc(128,116,isDye ? 72 : 89,0,Math.PI*2);
    ctx.stroke();
  }
  if (isRakugan) {
    // 二重枡紋のみで文字は描かない
  } else if (isDye) {
    // 職人尽絵詞の白抜き大紋に倣った抽象紋（実在の家紋・屋号は転写しない）。
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128,116,44,0,Math.PI*2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128,84); ctx.lineTo(160,116); ctx.lineTo(128,148); ctx.lineTo(96,116); ctx.closePath();
    ctx.fill();
  } else if (trade === '魚') {
    ctx.beginPath();
    ctx.moveTo(52,118);
    ctx.bezierCurveTo(96,69,135,74,170,110);
    ctx.lineTo(196,90);
    ctx.lineTo(191,116);
    ctx.lineTo(198,139);
    ctx.lineTo(169,124);
    ctx.quadraticCurveTo(106,177,52,118);
    ctx.fill();
    ctx.fillStyle = '#183b53';
    ctx.beginPath();
    ctx.arc(79,112,6,0,Math.PI*2);
    ctx.fill();
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 126px "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillText(({ '米穀・質':'米', '造り酒':'酒', '野菜':'菜', '質屋・掛屋':'質' })[trade] || trade[0],128,123);
  }
  if (!isDye && !isRakugan) {
    for (const y of [228,240]) {
      ctx.beginPath();
      for (let x=0; x<=256; x++) ctx.lineTo(x, y+4*Math.sin(x*Math.PI/32));
      ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
}

function glowMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0, 'rgba(255,180,72,.66)');
  g.addColorStop(.3, 'rgba(255,136,55,.26)');
  g.addColorStop(1, 'rgba(255,116,36,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,128,128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
}

/** 布が風になびく（暖簾）。上の縁は竿に留まり、下ほど大きく、風の向き（東）へ振れて、はためく。uWind は、町の材料と同じ値を見る。 */
function windy(material, wind) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `${WIND_GLSL}\n#include <common>`).replace('#include <project_vertex>', /* glsl */ `
      vec4 mvPosition = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec3 tbO = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz, tbN = normalize((modelMatrix * instanceMatrix * vec4(0., 0., 1., 0.)).xyz);
        float tbLen = length((instanceMatrix * vec4(0., 1., 0., 0.)).xyz), tbK = clamp(.5 - position.y, 0., 1.);
      #else
        vec3 tbO = vec3(0.), tbN = vec3(0., 0., 1.);
        float tbLen = 1., tbK = 0.;
      #endif
      mvPosition = modelMatrix * mvPosition;
      float tbG = tbWind(vec2(tbO.x, -tbO.z));
      // 布の面に当たる風は、面の表か裏へ押す。面に沿う風は、横へ流して波打たせる
      float tbA = clamp((tbN.x * .95 + .12 * sin(uWind.z * 1.7 + tbO.x)) * tbG * 1.25 + .09 * tbG * sin(uWind.z * (5. + 3. * tbG) - tbK * 3.1 + tbO.x * 2.3 + tbO.z), -1.15, 1.15);
      float tbR = tbK * tbLen;
      mvPosition.xyz += tbN * (tbR * sin(tbA) + .05 * tbG * tbK * sin(uWind.z * 7.3 - tbK * 5. + position.x * 4. + tbO.z * 1.9));
      mvPosition.y += tbR * (1. - cos(tbA));
      mvPosition.x += (1. - abs(tbN.x)) * tbR * .3 * tbG;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return material;
}

// 大きさ・色の違う同じ形をまとめ、種類ごとに一度で描く。
class Batch {
  constructor(group, geometry, material, cast = true) {
    Object.assign(this, { group, geometry, material, cast });
    this.count = 0;
  }
  add(matrix, color) {
    if (!this.mesh || this.mesh.instanceMatrix.count <= this.count) {
      const old = this.mesh;
      const mesh = new THREE.InstancedMesh(this.geometry, this.material, Math.max(32, this.count * 2));
      mesh.castShadow = this.cast;
      mesh.receiveShadow = true;
      if (old) {
        mesh.instanceMatrix.array.set(old.instanceMatrix.array);
        mesh.setColorAt(0, new THREE.Color());
        mesh.instanceColor.array.set(old.instanceColor.array);
        this.group.remove(old);
        old.dispose();
      }
      this.mesh = mesh;
      this.group.add(mesh);
    }
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count++, color);
  }
  done() {
    if (!this.mesh) return;
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
    this.mesh.boundingSphere = null;
  }
}

// 店ごとの番号（品の数や色のばらつきに使う）。model3d/people_scenes.py の seed_of と同じ。
export const frontSeed = (f) => Math.abs(Math.round(f.x * 371 + f.y * 113));

export class Street {
  /** @param wind 風の値（materials.js の uniforms.uWind）。無ければ、布は動かない */
  constructor(scene, wind = { value: new THREE.Vector4(0, 0, 0, 0) }) {
    this.wind = wind;
    this.group = new THREE.Group();
    scene.add(this.group);
    const mat = new THREE.MeshLambertMaterial();
    const cloth = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    this.paper = new THREE.MeshLambertMaterial({ emissive: 0xff962e });
    const box = new THREE.BoxGeometry();
    const pane = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    pane.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec2 sheet;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsheet = uv;');
      shader.fragmentShader = 'varying vec2 sheet;\n' + shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= .13 + .87*exp(-dot(sheet-.5,sheet-.5)*8.);');
    };
    this.batches = {
      glow: new Batch(this.group, new THREE.PlaneGeometry(), glowMaterial(), false),
      pane: new Batch(this.group, new THREE.PlaneGeometry(), pane, false),
      box: new Batch(this.group, box, mat),
      cloth: new Batch(this.group, fabric(), windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), wind)), // 暖簾
      bolt: new Batch(this.group, boltGeometry(), cloth),
      dried: new Batch(this.group, driedGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
      fish: new Batch(this.group, fishGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
      skein: new Batch(this.group, skeinGeometry(), mat),
      round: new Batch(this.group, new THREE.SphereGeometry(.5, 16, 10), mat),
      drum: new Batch(this.group, new THREE.CylinderGeometry(.5, .5, 1, 18), mat),
      saw: new Batch(this.group, sawBladeGeometry(), mat),
      mound: new Batch(this.group, moundGeometry(), mat),
      shaving: new Batch(this.group, shavingGeometry(), cloth, false),
      katana: new Batch(this.group, katanaGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true })),
      sickle: new Batch(this.group, sickleGeometry(), mat),
      ember: new Batch(this.group, box, new THREE.MeshBasicMaterial(), false),
      light: new Batch(this.group, box, this.paper, false),
    };
    this.lights = Array.from({ length: 8 }, () => new THREE.PointLight(0xff9d49, 0, 6.5, 1.65));
    this.group.add(...this.lights);
    this.fronts = [];
    this.manned = new Set();
  }

  // 職人（通行人の演出）が道具を持って働いている店。置いてある同じ道具（鉋・大鋸・鉄鎚）は描かない。
  setManned(lots) {
    this.manned = lots || new Set();
    this.last = null;
  }

  load(objects, details) {
    this.fronts = [];
    for (const row of objects) {
      if (row.type !== 'lot.machiya') continue;
      const params = details[row.id]?.params;
      for (const it of params?.items || []) {
        const f = frontage(it);
        if (!f) continue;
        const seed = frontSeed(f);
        this.fronts.push({ ...f, seed, id: row.id, tile: row.tile, trade: params.storefront?.trade, display: params.storefront?.display, yardBack: params.storefront?.yard_back_m, sideYard: params.storefront?.side_yard });
      }
    }
    for (const f of this.fronts) {
      if (f.trade && !isCraftTrade(f.trade) && !this.batches['mark-' + f.trade]) {
        this.batches['mark-' + f.trade] = new Batch(this.group, fabric(), windy(curtain(f.trade), this.wind));
      }
    }
    this.last = null;
  }

  update(world, focus, enabled, night) {
    this.group.visible = enabled && !world.layerOff.has('town') && this.fronts.length > 0;
    if (!this.group.visible) return;
    const key = [Math.round(focus.x / 5), Math.round(focus.y / 5), world.version, night].join('/');
    if (key === this.last) return;
    this.last = key;
    for (const batch of Object.values(this.batches)) batch.count = 0;
    this.paper.emissiveIntensity = night ? 2.6 : 0;
    const lamps = [];
    for (const f of this.fronts) {
      const distance = Math.hypot(focus.x - f.x, focus.y - f.y);
      if (distance > 85 || (f.tile && !world.tiles.has(f.tile))) continue;
      const z = world.groundZ(f.x, f.y);
      if (z == null) continue;
      f.manned = !night && this.manned.has(f.id);
      const lamp = decorate(f, z, this.batches, distance < 42, night);
      if (lamp) lamps.push({ lamp, distance });
    }
    for (const batch of Object.values(this.batches)) batch.done();
    lamps.sort((a, b) => a.distance - b.distance);
    this.lights.forEach((light, i) => {
      light.visible = night;
      light.intensity = lamps[i] ? 10 : 0;
      if (lamps[i]) light.position.copy(lamps[i].lamp);
    });
  }
}

function decorate(f, z, batches, near, night) {
  const { w, head, door, width, lattice, eave, height, pitch, seed, trade } = f;
  // 局所座標は右・上・通り側。平行四辺形の敷地では庇の先も傾ける。
  const frame = new THREE.Matrix4().makeRotationY(f.yaw).setPosition(f.x, z, -f.y);
  const m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), scale = new THREE.Vector3(), color = new THREE.Color();
  function put(shape, x, h, d, a, b, c, tint, tilt = 0, roll = 0) {
    m.makeRotationX(tilt);
    if (roll) m.multiply(m2.makeRotationZ(roll));
    m.scale(scale.set(a, b, c)).setPosition(x - f.shear * d, h, d);
    batches[shape].add(m.premultiply(frame), color.setHex(tint));
  }
  const box = (...args) => put('box', ...args);
  const fish = trade === '魚';
  const dye = trade === '染物' || trade === '染紺屋・質';
  const rakugan = trade === '菓子（落雁）';
  const kakeya = trade === '質屋・掛屋';
  const craft = isCraftTrade(trade);
  const openVat = dye && f.display === '開けた土間の藍場と結桶';
  const openCraft = trade === '鍛冶' || trade === '鞘・刀装具';
  const edge = height - pitch * eave;
  box(0, edge - .052, eave - .035, w, .115, .09, timber);
  box(0, head, .095, w, .115, .135, dark);
  if (near) {
    const n = Math.ceil(w / .48);
    for (let i = 0; i < n; i++) {
      const x = ((i + .5) / n - .5) * w;
      box(x, height - pitch * eave / 2 - .04, eave / 2, .067, .09, eave * Math.hypot(1, pitch), cedar, Math.atan(pitch));
    }
    for (const x of [-w/2+.08, door-width/2+.04, door+width/2-.04, w/2-.08]) {
      box(x, head/2, .08, .13, head, .13, timber);
      box(x, .065, .1, .18, .17, .19, 0x746c5e);
    }
    if (lattice && ((!fish && !openVat && !openCraft) || night)) {
      const [a,b] = lattice;
      for (const h of [.42, .88, 1.66]) box((a+b)/2, h, .091, b-a, h === .42 ? .091 : .032, .082, timber);
      box((a+b)/2, .39, .155, b-a, .07, .27, cedar);
      // 近景のみ細い縦格子（間隔約 10.5 cm・幅 3.6 cm）を InstancedMesh で重ね、粗い帯状開口を解消する。
      const spanL = b - a - .12;
      if (spanL > .3) {
        const slats = Math.max(3, Math.round(spanL / .105));
        const lh = Math.max(.6, head - .54);
        for (let i = 0; i < slats; i++) {
          const sx = a + .06 + ((i + .5) / slats) * spanL;
          box(sx, .44 + lh / 2, .086, .036, lh, .042, i % 5 === 0 ? timber : 0x67452f);
        }
      }
    }
  }
  const active = (trade && !craft) || f.shop || seed % 5 < 2;
  const hung = craft ? false : (dye || rakugan || kakeya) ? !night : active;
  if (night && active && lattice && (trade || seed % 3 !== 1)) {
    const [a,b] = lattice;
    // 格子の裏面 (3 cm) と桟 (5.5 cm) の間だけを照らす。
    put('pane', (a+b)/2, (head+.32)/2, .042, b-a-.26, head-.62, 1, seed%2 ? 0xffb354 : 0xd67334);
  }
  if (hung) {
    const fabricColor = (dye || kakeya) ? 0x18304d : rakugan ? 0x203349 : cloths[seed % cloths.length];
    const pole = Math.min(head + .08, height - .2);
    box(door, pole, .275, width + .25, .045, .048, cedar);
    for (const s of [-1,1]) box(door + s * width/2, pole, .17, .043, .06, .31, timber);
    const panels = (dye || rakugan || kakeya) ? 3 : (trade ? (width > 2.45 ? 5 : 3) : Math.max(3, Math.round(width / .53)));
    const drop = (dye || rakugan || kakeya) ? .86 : (.48 + (seed % 4) * .063);
    for (let j = 0; j < panels; j++) {
      const x = door + width * ((j + .5) / panels - .5);
      const mark = trade && j === Math.floor(panels/2);
      const base = trade ? (trade === '魚' ? 0x183b53 : (dye || kakeya) ? 0x18304d : rakugan ? 0x203349 : 0x763c2d) : fabricColor;
      put(mark ? 'mark-' + trade : 'cloth', x, pole - drop/2, .29, width / panels - .016, drop, 1, mark ? 0xffffff : base);
    }
  }
  if (fish && lattice) {
    // 夜は品を下げて格子を閉める。昼の演出は元の町家の前だけに置く。
    if (!night) fishCounter(f, put, near);
  } else if (dye && lattice) {
    dyeFront(f, put, near, night);
  } else if (kakeya) {
    // 宮杉家（並木町の町年寄・掛屋・質屋）: 藍暖簾のみの控えめな表構え（売り台は出さない）
  } else if (rakugan && lattice) {
    // 並木町の菓子屋（三桝屋の伝えによる見本）。昼は干菓子箱と井籠、夜は取り込む。
    if (!night && near) {
      const [a, b] = lattice;
      const cx = (a + b) / 2, span = Math.min(2.6, b - a - .2);
      // 戸口脇の縦看板（屋号は書かない）
      const sside = door < 0 ? -1 : 1;
      const sx = Math.max(-w / 2 + .24, Math.min(w / 2 - .24, door + sside * (width / 2 + .24)));
      box(sx, 1.2, .14, .34, 1.05, .036, dark);
      box(sx, 1.2, .155, .26, .93, .018, 0xb89668);
      if (span > 1.2) {
        // 桐の干菓子箱を載せる台
        const benchW = span * .64;
        const bx = cx - span * .16;
        box(bx, .42, .48, benchW, .065, .64, cedar);
        for (const k of [-1, 1]) for (const dd of [.24, .72]) box(bx + k * (benchW / 2 - .09), .2, dd, .07, .42, .07, dark);
        const trays = Math.max(2, Math.min(3, Math.floor(benchW / .52)));
        for (let i = 0; i < trays; i++) {
          const tx = bx + ((i + .5) / trays - .5) * (benchW - .14);
          // 浅い桐箱（縁と底）と淡い茶色の角形干菓子（麦落雁のイメージ）
          box(tx, .485, .48, .44, .055, .42, 0xd8bd92);
          box(tx, .505, .48, .39, .02, .37, 0xb59568);
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              box(tx + (c - 1) * .11, .528, .48 + (r - 1) * .105, .085, .026, .082, (r + c) % 2 ? 0xd2b384 : 0xc5a170);
            }
          }
        }
        // 脇に重ねた井籠（せいろう・3段の菓子運搬容器）
        const kx = cx + span * .34;
        for (let t = 0; t < 3; t++) {
          const y = .16 + t * .28;
          box(kx, y, .46, .52, .25, .42, t === 2 ? 0x5c3c28 : 0x6c4830);
          box(kx, y, .675, .44, .18, .015, 0x9c7249);
          box(kx, y + .13, .46, .54, .025, .44, dark);
        }
      }
    }
  } else if (craft && lattice) {
    craftFront(f, put, near, night);
  } else if (trade && lattice && lattice[1] - lattice[0] > 1.15) {
    const [a,b] = lattice;
    const cx = (a+b)/2, span = Math.min(2.7, b-a-.1);
    box(cx, .36, .51, span, .085, .71, cedar);
    for (const x of [-1,1]) for (const d of [.24,.8]) box(cx+x*(span/2-.1), .17, d, .08, .4, .08, dark);
    if (trade === '米穀・質') {
      for (const [x,h] of [[-.55,.66],[0,.66],[.55,.66],[-.275,1.12],[.275,1.12]]) {
        put('round', cx+x, h, .52, .55, .54, .91, 0xc59b5f);
        for (const d of [-.21,0,.21]) {
          const r = d ? .5 : .561;
          put('drum',cx+x,h,.52+d,r,.037,r,0x85603a,Math.PI/2);
        }
      }
    } else if (['造り酒','酒','醤油'].includes(trade)) {
      const soyMix = f.display === '杉玉・酒樽と醤油樽';
      const total = Math.floor(span/.57);
      const sakeN = soyMix ? Math.max(1, total - 1) : total;
      for (let i=0; i<sakeN; i++) {
        const x=cx-span/2+.31+.57*i;
        put('drum',x,.75,.52,.535,.7,.535,0xb28152);
        for (const h of [.48,.58,1.02]) put('drum',x,h,.52,.555,.04,.555,dark);
        put('drum',x,1.115,.52,.56,.04,.56,0xceaa7c);
      }
      if (soyMix) {
        // 端に小ぶりの醤油樽を添える（和泉屋九兵衛の記録・後年の醤油業にちなむ演出）
        const sx = cx + span / 2 - .28;
        for (const [dx, dd] of [[-.14, .46], [.14, .56]]) {
          put('drum', sx + dx, .61, dd, .32, .42, .32, 0x744b2c);
          for (const h of [.46, .74]) put('drum', sx + dx, h, dd, .335, .026, .335, dark);
          put('drum', sx + dx, .83, dd, .33, .025, .33, 0x9b6d47);
        }
      }
      if (trade === '造り酒') {
        box(cx,2.51,.53,.025,.64,.025,cedar);
        put('round',cx,2.08,.53,.54,.54,.54,0x49522a);
        for (let i=0; i<19; i++) {
          const angle = 2.4*i, r = Math.sqrt(i/19)*.25;
          put('round',cx+r*Math.cos(angle),2.08+r*Math.sin(angle),.53+Math.sqrt(.065-r*r),.12,.13,.12,i%2 ? 0x626331 : 0x4c542f);
        }
      }
    } else {
      const tint = {野菜:0x739246,豆:0xd5b06d,炭:0x302e2a,蝋燭:0xf5e7c8,菓子:0xca894f,鉄物:0x45413f,糀:0xe2d7af}[trade];
      for (let i=0; i<Math.floor(span/.57); i++) {
        const x=cx-span/2+.3+.57*i;
        box(x,.465,.53,.54,.125,.53,0xb68b58);
        box(x,.552,.79,.54,.066,.025,cedar);
        for (const s of [-1,1]) box(x+s*.26,.56,.53,.023,.08,.52,cedar);
        for (let j=0; j<6; j++) {
          const xx=x+((j%3)-1)*.14, d=.4+Math.floor(j/3)*.2;
          if (trade === '蝋燭') put('drum',xx,.69,d,.055,.32,.055,tint);
          else put('round',xx,.565,d,.15,.13,.17,tint);
        }
      }
    }
  }
  if (!active && seed % 3 !== 0) return null;
  const side = door < 0 ? 1 : -1;
  const x = door + side * (width/2 + .17), d = eave * .74;
  const h = Math.min(2.04, edge - .31);
  box(x, (height - pitch*d + h)/2, d, .022, height - pitch*d - h, .022, dark);
  put('light', x,h,d,.255,.4,.255,0xffe5b2);
  if (night) put('glow',x,h,d+.16,1.48,1.48,1,0xffffff);
  for (const dy of [-.21,.21]) box(x,h+dy,d,.31,.044,.31,dark);
  for (const dy of [-.12,0,.12]) box(x,h+dy,d,.263,.012,.263,timber);
  for (const dx of [-.13,.13]) for (const dz of [-.13,.13]) box(x+dx,h,d+dz,.018,.42,.018,dark);
  return new THREE.Vector3(x-f.shear*d,h-.31,d+.17).applyMatrix4(frame);
}
