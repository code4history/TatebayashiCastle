// 伝説の演出の部品（three.js）。材・光の玉・球と棒・町の人と同じ作りの人（townFigure）・舞台に置くための道具。legend.js と legend2.js が使う。
import * as THREE from 'three';

import { dressOf, lookOf } from './people_roles.js';
import { figureGeometry } from './figure.js';
import { textile } from './figure_mesh.js';
import { movingGeometry, pose } from './gait.js';
import { toWorld, toHeading } from './legend_core.js';

export const RAD = Math.PI / 180;
export const lerp = (a, b, k) => a + (b - a) * k;

// ---- 部品 ----
export const lam = (color, o = {}) => new THREE.MeshLambertMaterial({
  color, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
  transparent: o.alpha != null, opacity: o.alpha ?? 1, depthWrite: o.depthWrite ?? true, side: o.side ?? THREE.FrontSide,
});
export const add = (color, alpha = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity: alpha, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
export function glowSprite(color, size = 1, alpha = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: alpha,
  }));
  s.scale.setScalar(size);
  return s;
}
/** 地面のきわで光る glowSprite。光の板が地面に刺さって、横一直線に切れて見えないように、手前にあるものとして描く（下半分が、地面の上の光だまりに見える）。 */
export function groundGlow(color, size = 1, alpha = 1) {
  const s = glowSprite(color, size, alpha), line = 'gl_Position = projectionMatrix * mvPosition;';
  s.material.onBeforeCompile = (p) => {
    if (!p.vertexShader.includes(line)) throw new Error('three.js の板の描き方が変わった');
    p.vertexShader = p.vertexShader.replace(line, `${line}
  vec4 lift = mvPosition; lift.z = min(lift.z + 2.6 * scale.y, 0.3 * lift.z); lift = projectionMatrix * lift;
  gl_Position.z = lift.z / lift.w * gl_Position.w;`);
  };
  s.material.customProgramCacheKey = () => 'ground-glow';
  return s;
}
export const SPHERE = new THREE.SphereGeometry(0.5, 14, 10);
export const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
export function ball(mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(SPHERE, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
export function rod(mat, r, len, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(CYL, mat);
  m.scale.set(r * 2, len, r * 2);
  m.position.set(x, y, z);
  return m;
}

/**
 * 組み立てを、途中で区切れるようにする。gen は、区切ってよい所で yield する generator。
 * build() は一度に組み立て、build.slowly() は 1 区切りずつ進む（legend.js が、景の始まる前の何こまかに分けて呼ぶ）。
 */
export function bySteps(gen) {
  const build = () => {
    const g = gen();
    for (;;) {
      const r = g.next();
      if (r.done) return r.value;
    }
  };
  build.slowly = gen;
  return build;
}

/**
 * 景の全部（人・道具・幕・光）を、同じ濃さ k（0〜1）にする。景の state が fade を返すと、毎こま、置いたあとに呼ばれる（legend.js）。
 * 景が自分で変えている濃さ（炎・光など）には、掛け合わせる。物ごとに薄くすると、消し忘れた物だけが残る。
 * userData.keep の物（模型の一部の代わり。c.cut）は、薄くしない。
 */
export function fade(group, k) {
  group.traverse((o) => {
    if (!o.material || o.userData.keep) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const u = m.userData;
      if (u.solid === undefined) u.solid = !m.transparent;
      if (u.faded === undefined || m.opacity !== u.faded) u.own = m.opacity; // 景が、このこまで決めた濃さ
      m.opacity = u.faded = u.own * k;
      if (u.solid) {
        m.transparent = k < 0.999;
        m.forceSinglePass = true; // 裏表のある布も、1 度で描く（薄くする間、裏と表を別々に描き直すと、描き方の用意がもう 2 通り要り、こまが落ちる）
      }
    }
  });
}

/**
 * 町の人と同じ作りの人（figure.js の形・gait.js の姿勢）。役柄は people_roles.js の ROLES、着物は dress（無ければ id から選ぶ）。
 * set({travel, stride, bow, gesture, ...}) で、歩き・礼・手の振りを付ける（gait.js の pose）。足もとが原点、前は +z。
 * look で、姿の一部を差し替える（例: { hair: 'bald' } = 髷を外して、自分の髪を着せる）。
 */
export function townFigure({ role, body, id, seed = 0, dress = null, act, detail = true, rig = false, look = null }) {
  const spec = { ...lookOf(role, body, act), ...look, ...(rig ? { rig: true, staff: false, pole: false, toolbox: false, pack: 0, pack2: 0 } : null) }; // rig: 腕の動く人（legend_rig.js）。手の物は、持たせない
  const dr = dress || dressOf(spec, id);
  const base = figureGeometry(spec, seed, detail, dr); // detail=false は、群れの人の粗い形（町の人の遠くの版。三角形がほぼ半分）
  const geo = movingGeometry(base);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: textile() }));
  mesh.castShadow = true;
  const group = new THREE.Group();
  group.userData.person = true; // 点検（足もとの高さ）の対象
  group.userData.coarse = !detail; // 粗い形か（画面に大きく写る人は、細かい形にする）
  group.add(mesh);
  return {
    group, mesh, spec, base,
    set(m) {
      pose(geo, base, spec, { travel: 0, stride: 0, ...m }, id, 1);
    },
  };
}

/** 素焼きの甕（口が大きい）。高さ 0.46 m。 */
export function jarMesh() {
  // 底・胴・肩の押し縞・折り返した口縁・内壁。三つ目の値は焼き色の明るさ。
  const rows = [
    [0, 0, 0.4], [0.12, 0, 0.47], [0.134, 0.018, 0.73], [0.19, 0.072, 0.87],
    [0.236, 0.148, 1], [0.256, 0.22, 1], [0.253, 0.272, 1.08], [0.242, 0.307, 1],
    [0.238, 0.315, 0.46], [0.241, 0.323, 1.23], [0.229, 0.336, 0.56], [0.229, 0.343, 1.12],
    [0.18, 0.387, 0.95], [0.168, 0.409, 0.62], [0.179, 0.431, 0.82],
    [0.201, 0.439, 0.78], [0.204, 0.453, 1.22], [0.192, 0.46, 1.35],
    [0.166, 0.456, 1.05], [0.151, 0.416, 0.43], [0.211, 0.295, 0.17], [0, 0.052, 0.08],
  ];
  const geo = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const colors = [];
  const clay = new THREE.Color(0xa96340);
  const ash = new THREE.Color(0x594638);
  for (let i = 0; i <= 20; i++) {
    const a = i * Math.PI / 10;
    for (const [, y, light] of rows) {
      const smoke = Math.sin(3 * a + y * 11) + 0.6 * Math.cos(5 * a - y * 19);
      const c = clay.clone().lerp(ash, Math.max(0, smoke * 0.41));
      colors.push(...c.multiplyScalar(light * (1 + 0.09 * Math.sin(a * 9 + y * 152))).toArray());
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = lam(0xffffff, { emissive: 0x2a1408, ei: 0.5, side: THREE.DoubleSide });
  mat.vertexColors = true;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.userData.grips = [-1,1].map(s=>({
    name:s<0?'right':'left',hold:'flat',p:new THREE.Vector3(s*0.253,0.196,0),
    axis:new THREE.Vector3(0,1,0),n:new THREE.Vector3(s,0,0),
  }));
  return m;
}

// ---------------------------------------------------------------- 各演出の形

/** 舞台に置くための共通の道具。 */
export function makeCtx(stage, world, baseZ, ms, t, reach = 1.4, light = null) {
  const at = (lx, ly) => toWorld(stage, lx, ly);
  const groundAt = (wx, wy) => world.groundZ(wx, wy, baseZ + reach) ?? baseZ;
  world.cut?.(null); // 描かない箱は、毎こま決め直す
  return {
    stage, world, baseZ, ms, t, at, groundAt,
    /** 局所の (lx, ly, lz) に置く。yaw は局所の向き（度）。地面に沿わせるときは follow（既定は舞台の高さ）。 */
    put(obj, lx, ly, lz = 0, yaw = 0, follow = false) {
      const [wx, wy] = toWorld(stage, lx, ly);
      const gz = follow ? groundAt(wx, wy) : baseZ;
      obj.position.set(wx, gz + lz, -wy);
      obj.rotation.order = 'YXZ'; // あとから付ける傾き（rotation.x・z）は、物の前と右を軸にする。舞台の向きを変えても、傾きが付いていく
      obj.rotation.y = Math.PI - toHeading(stage, yaw) * RAD;
    },
    /**
     * 町の模型のうち、箱の中に丸ごと入る物を、このこまは描かない（1 つの景に 1 か所）。同じ形の動く物を、代わりに置く（撞木・鐘・戸）。
     * 中心は局所の (lx, ly, lz)、half = [右, 前, 高さ] の半分の長さ、yaw は局所の向き。代わりに置く物は userData.keep = true にする（始まりと終わりで薄くしない）。
     */
    cut(lx, ly, lz, half, yaw = 0) {
      const [wx, wy] = toWorld(stage, lx, ly);
      const m = new THREE.Matrix4().makeRotationY(Math.PI - toHeading(stage, yaw) * RAD).setPosition(wx, baseZ + lz, -wy);
      world.cut?.(m.scale(new THREE.Vector3(half[0], half[2], half[1])).invert());
    },
    /**
     * 灯り（1 つの景に 1 つ）: 局所の (lx, ly, lz) に、power の強さで置く。毎こま呼ぶ（呼ばなければ消える）。
     * 炎・提灯・光る物が、まわりの人・地面・建物を照らす。power の目安は、提灯 8・焚き火 40・燃える家 160。reach は届く m。
     */
    lamp(lx, ly, lz, power, { color = 0xffa04a, reach: far = 14, follow = false } = {}) {
      if (!light) return;
      const [wx, wy] = toWorld(stage, lx, ly);
      light.position.set(wx, (follow ? groundAt(wx, wy) : baseZ) + lz, -wy);
      light.color.set(color);
      light.intensity = power;
      light.distance = far;
    },
  };
}

/** 造形の部品を名前で探す（userData.名前 か、object の name）。無ければ null。動かす側は、無ければ動かさない。 */
export function part(obj, name) {
  if (!obj) return null;
  return (obj.userData && obj.userData[name]) || obj.getObjectByName(name) || null;
}

/** part() の、配列の版（左右 2 つの眉・耳・担ぎ棒など）。無ければ空の配列。 */
export function parts(obj, name) {
  const v = part(obj, name);
  return v ? [].concat(v) : [];
}
