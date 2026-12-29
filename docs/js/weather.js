// 空模様（演出）。西から東へ吹く風に流れる物（土ぼこり・落ち葉・花びら・雪・冬の晴れ間の風花）と、夏の夕立・雷・濡れた道。
// 風の式は wind.js、夕立の時刻は storm.js。形と動きは、どれも手続きで作る（外部の絵は使わない）。館林の資料で確かめた物ではない。
// 雨・雪・花びらは、目のまわりの箱の中を流れる粒（位置は GPU で決める）。土ぼこり・落ち葉・雨の跳ねは、見ている所の近くの道にだけ置く。
import * as THREE from 'three';
import { WIND, windAt } from './wind.js';
import { kazahanaAt, stormAt } from './storm.js';

const TAU = Math.PI * 2;
const none = { cloud: 0, rain: 0, wet: 0, flash: 0, bolt: null };

/** 0〜1 の決まった乱数の並び。 */
function dice(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

/** 降る物。kind: rain（線）・snow・petal（点）。箱の大きさ box（m）の中を、目に付いて回る。far は、広い箱（奥の幕）に回す割合。 */
class Fall {
  constructor(scene, kind, count, box, far = 0) {
    this.kind = kind;
    const rand = dice(kind.length * 977 + count), line = kind === 'rain', n = line ? count * 2 : count;
    const seed = new Float32Array(n * 3), end = new Float32Array(n);
    for (let i = 0; i < count; i++) {
      const s = [rand(), rand(), rand()];
      for (let j = 0; j < (line ? 2 : 1); j++) {
        const k = line ? i * 2 + j : i;
        seed.set(s, k * 3);
        end[k] = j;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.u = {
      uEye: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) }, uDrift: { value: new THREE.Vector3() }, uSlant: { value: new THREE.Vector3() },
      uAmount: { value: 0 }, uT: { value: 0 }, uScale: { value: 600 }, uDim: { value: 1 }, uGrey: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float end;
        uniform vec3 uEye, uBox, uDrift, uSlant;
        uniform float uAmount, uT, uScale;
        varying float vA, vS, vUp;
        void main() {
          float pick = fract(position.x * 71.3 + position.z * 37.9);
          bool back = fract(position.y * 53.1 + position.x * 17.3) < ${far.toFixed(2)}; // 奥の幕
          vec3 box = back ? uBox * vec3(2.7, 1.3, 2.7) : uBox;
          vec3 p = position * box + uDrift * (.82 + .36 * fract(position.x * 13.7 + position.y * 5.1));
          ${line ? '' : `p.x += ${kind === 'petal' ? '.55' : '.22'} * sin(uT * (.9 + pick) + position.y * 40.);
          p.z += ${kind === 'petal' ? '.5' : '.2'} * sin(uT * (.7 + pick * .8) + position.x * 50.);`}
          p = mod(p - uEye + .5 * box, box) - .5 * box;
          float edge = length(p.xz) / (.5 * box.x);
          vA = step(pick, uAmount) * (1. - smoothstep(.72, 1., edge)) * smoothstep(${line ? '.5, 1.6' : '.35, 1.1'}, length(p));
          vS = pick;
          vUp = p.y / max(.1, length(p)); // 目より上か
          ${line ? 'if (back) vA *= .62;' : ''}
          p += uSlant * end;
          vec4 at = viewMatrix * vec4(p + uEye, 1.);
          gl_Position = projectionMatrix * at;
          ${line ? '' : `gl_PointSize = clamp(uScale * ${kind === 'petal' ? '.026' : '(.026 + .046 * pick * pick)'} / -at.z, ${kind === 'petal' ? '1.' : '1.7'}, 14.);`}
          if (vA <= 0.) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: line ? /* glsl */ `
        uniform float uDim;
        varying float vA, vS;
        void main() { gl_FragColor = vec4(vec3(.80, .86, .93) * uDim, vA * (.24 + .40 * vS)); }`
        : kind === 'snow' ? /* glsl */ `
        uniform float uDim, uGrey;
        varying float vA, vS, vUp;
        void main() {
          float r = length(gl_PointCoord - .5);
          // 明るい空を背にした雪は、陰になって灰色に見える
          vec3 c = mix(vec3(.98, .99, 1.), vec3(.76, .80, .86), uGrey * smoothstep(.10, .34, vUp));
          gl_FragColor = vec4(c * uDim, vA * smoothstep(.5, .16, r) * (.74 + .26 * vS));
        }`
          : /* glsl */ `
        uniform float uDim, uT;
        varying float vA, vS;
        void main() {
          float a = uT * (1.1 + vS * 2.3) + vS * 40.;
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (gl_PointCoord - .5);
          if (vA <= 0. || q.x * q.x / .22 + q.y * q.y / (.035 + .09 * abs(sin(a * .7))) > 1.) discard;
          gl_FragColor = vec4(mix(vec3(.93, .70, .74), vec3(1., .90, .89), vS) * uDim, 1.);
        }`,
    });
    this.mesh = line ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** v = [東, 上, 南] へ流れる速さ（m/s）。 */
  step(dt, camera, height, amount, v, dim) {
    this.mesh.visible = amount > 0.01;
    if (!this.mesh.visible) return;
    const u = this.u;
    u.uDrift.value.x += v[0] * dt;
    u.uDrift.value.y += v[1] * dt;
    u.uDrift.value.z += v[2] * dt;
    u.uSlant.value.set(v[0], v[1], v[2]).multiplyScalar(0.058);
    u.uEye.value.copy(camera.position);
    u.uAmount.value = amount;
    u.uT.value += dt;
    u.uDim.value = dim;
    u.uScale.value = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
}

/** 風の向きへ伸びる、やわらかい土ぼこりの板。1 つずつ、場所・長さ・太さ・濃さを持つ。 */
function dustMesh(count) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k of ['at', 'look']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uDim: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 at, look; // 場所と種・長さ・太さ・濃さ・（空き）
      varying vec2 vP;
      varying float vA, vS;
      void main() {
        vec4 c = viewMatrix * vec4(at.xyz, 1.);
        vec2 e = (mat3(viewMatrix) * vec3(1., .05, 0.)).xy; // 東
        float k = length(e);
        e = k > .05 ? e / k : vec2(1., 0.);
        c.xy += e * position.x * mix(look.y, look.x, k) + vec2(-e.y, e.x) * position.y * look.y;
        c.z += .6; // 地面との境が線にならないように、少し手前へ
        vP = position.xy * 2.;
        vA = look.z;
        vS = at.w;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDim;
      varying vec2 vP;
      varying float vA, vS;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.1))) * 43758.5); }
      float noise(vec2 p) {
        vec2 b = floor(p), t = fract(p);
        t = t * t * (3. - 2. * t);
        return mix(mix(hash(b), hash(b + vec2(1, 0)), t.x), mix(hash(b + vec2(0, 1)), hash(b + 1.), t.x), t.y);
      }
      void main() {
        float n = .6 * noise(vP * vec2(2.4, 2.) + vS * 37.) + .4 * noise(vP * vec2(5.7, 4.6) - vS * 19.);
        float body = 1. - smoothstep(.06, 1., vP.x * vP.x * .9 + vP.y * vP.y + (n - .5) * .95);
        gl_FragColor = vec4(mix(vec3(.66, .57, .44), vec3(.90, .83, .70), n) * uDim, body * vA);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

/** 軽い葉。二つ折りの細い板。 */
function leafMesh(count) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 0.22, -0.46, 1, 0, 0, 0, 0.22, 0.46, 0, 0, 0]), 3));
  g.setIndex([0, 4, 1, 4, 2, 1, 0, 3, 4, 4, 3, 2]);
  g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), count);
  const c = new THREE.Color(), tones = [0x9c5a28, 0xb8722c, 0xc99a3a, 0x8a4a2a, 0x7a5c36, 0xa83c26];
  for (let i = 0; i < count; i++) m.setColorAt(i, c.setHex(tones[i % tones.length]));
  m.frustumCulled = false;
  return m;
}

/** 雨の跳ね。地面に広がる小さな輪。 */
function rippleMesh(count) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uAmount: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vP; varying float vK; void main() { vP = uv * 2. - 1.; vK = instanceMatrix[3][3]; mat4 m = instanceMatrix; m[3][3] = 1.; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }',
    fragmentShader: 'uniform float uAmount; varying vec2 vP; varying float vK; void main() { float r = length(vP), k = fract(vK); gl_FragColor = vec4(.82, .88, .94, uAmount * .5 * (1. - k) * smoothstep(.22, 0., abs(r - .2 - .75 * k))); }',
  }), count);
  m.frustumCulled = false;
  m.renderOrder = 4;
  return m;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

export class Weather {
  /** @param materials materials.js の Materials（uWind・uWet を持つ） */
  constructor(scene, materials) {
    this.materials = materials;
    this.season = 'natsu';
    this.clock = 0; // 風の時計
    this.since = 0; // この季節を選んでからの秒（夕立の時計）
    this.paused = false;
    this.storm = none;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.rain = new Fall(this.group, 'rain', 11000, [30, 20, 30], 0.45);
    this.snow = new Fall(this.group, 'snow', 16000, [30, 18, 30], 0.5);
    this.petal = new Fall(this.group, 'petal', 150, [40, 16, 40]);
    this.dust = dustMesh(84);
    this.leaf = leafMesh(70);
    this.ring = rippleMesh(80);
    this.group.add(this.dust, this.leaf, this.ring);
    this.rand = dice(20261229);
    this.puffs = Array.from({ length: 84 }, () => ({ life: 0 }));
    this.leaves = Array.from({ length: 70 }, () => ({ on: false }));
    this.rings = Array.from({ length: 80 }, () => ({ k: 1, x: 0, y: 0, z: 0, size: 0.2 }));
    this.roads = [];
  }

  /** 道の線（通行人の歩く線）から、土ぼこりと落ち葉の出る所を拾う。 */
  setRoads(paths) {
    this.roads = [];
    for (const { points } of Object.values(paths || {})) {
      for (let i = 1; i < (points || []).length; i++) {
        const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
        for (let j = 0; j < n; j++) this.roads.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
      }
    }
    this.here = null;
  }

  setSeason(key) {
    if (key === this.season) return;
    this.season = key;
    this.since = 0;
    for (const p of this.puffs) p.life = 0;
    for (const p of this.leaves) p.on = false;
  }

  /** 近くの道の点（20 m 動くごとに拾い直す）。 */
  nearRoads(f) {
    if (!this.here || Math.hypot(f.x - this.here.x, f.y - this.here.y) > 20) {
      this.here = { x: f.x, y: f.y };
      const by = this.roads.map((p) => [p, Math.hypot(p[0] - f.x, p[1] - f.y)]).filter((q) => q[1] < 60).sort((a, b) => a[1] - b[1]);
      this.near = by.map((q) => q[0]); // 近い順
    }
    return this.near;
  }

  /**
   * 1 こま進める。返り値: 動いているか（描き続けるか）。
   * o: { world, camera, focus {x, y}, dist（歩くときは 0）, height（画面の高さ px）, on（鑑賞用の光のとき）, night, calm（伝説の演出の間。夕立を出さない）, dark（景の空の暗さ 0〜1。夕暮れ・夜） }
   */
  update(dt, o) {
    const step = this.paused ? 0 : dt, u = this.materials.uniforms, w = WIND[this.season] || WIND.natsu;
    this.clock += step;
    this.since += step;
    const near = o.on && o.dist < 90, sky = o.on && o.dist < 260; // 遠くからの眺めでは、粒を描かない（描き続けない）
    u.uWind.value.set(w.base, w.gust, this.clock % 100000, o.on && o.dist < 320 ? 1 : 0);
    this.storm = o.on && this.season === 'natsu' && !o.calm ? stormAt(this.since) : none;
    u.uWet.value = this.storm.wet;
    this.group.visible = sky;
    if (!sky) return this.storm.cloud > 0;
    const cam = o.camera.position, dim = (o.night ? 0.42 : 1) * (1 - 0.66 * (o.dark || 0)), blow = windAt(this.clock, cam.x, -cam.z, this.season);
    this.rain.step(step, o.camera, o.height, this.storm.rain, [1.2 + 7 * blow + 2.4 * this.storm.rain, -9.4, 0.5], dim * 0.95);
    this.snow.u.uGrey.value = this.season === 'yuki' ? 1 : 0;
    this.snow.step(step, o.camera, o.height, this.season === 'yuki' ? 0.92 : this.season === 'fuyu' && !o.calm ? 0.22 * kazahanaAt(this.since) : 0, [0.5 + 8 * blow * blow + 1.6 * blow, -1.15, 0.12 * Math.sin(this.clock * 0.4)], dim);
    this.petal.step(step, o.camera, o.height, this.season === 'haru' ? 0.55 : 0, [0.35 + 3 * blow, -0.55, 0.1], dim);
    this._dust(step, o, near, dim);
    this._leaves(step, o, near);
    this._rings(step, o, near);
    return near || this.rain.mesh.visible || this.snow.mesh.visible || this.petal.mesh.visible || this.storm.cloud > 0;
  }

  /** 土ぼこり。強い風の来た道の上で立ち、東へ流れて消える。雨と雪の日は立たない。 */
  _dust(dt, o, near, dim) {
    const dry = near && (this.season === 'fuyu' || this.season === 'aki') && !this.storm.wet;
    this.dust.visible = dry;
    if (!dry) return;
    const roads = this.nearRoads(o.focus), { at, look } = this.dust.geometry.attributes, r = this.rand;
    this.puffs.forEach((p, i) => {
      if (p.life <= 0 && roads.length && dt) {
        const [x, y] = roads[Math.floor(r() * r() * roads.length)], w = windAt(this.clock, x, y, this.season); // 近い所ほど多く
        if (w > 0.44 && r() < dt * 7 * (w - 0.38)) {
          const z = o.world.groundZ(x, y);
          if (z != null) Object.assign(p, { x: x + (r() - 0.5) * 3, y: y + (r() - 0.5) * 3, z, life: 1, span: 1.6 + 1.9 * r(), v: 3.2 + 6.2 * w, size: 0.8 + 1.25 * r() * r(), w, seed: r() });
        }
      }
      if (p.life > 0) {
        p.life -= dt / p.span;
        p.x += p.v * dt;
        const k = 1 - Math.max(0, p.life), z = o.world.groundZ(p.x, p.y), h = p.size * (0.7 + 0.9 * k);
        if (z != null) p.z += (z - p.z) * Math.min(1, dt * 6);
        at.setXYZW(i, p.x, p.z + h * 0.42 + 0.25 * k, -p.y, p.seed);
        look.setXYZW(i, h * (3 + 3.4 * p.w), h, Math.sin(Math.PI * Math.min(1, k * 1.02)) * (0.08 + 0.5 * p.w), 0);
      } else look.setXYZW(i, 0, 0, 0, 0);
    });
    at.needsUpdate = look.needsUpdate = true;
    this.dust.material.uniforms.uDim.value = dim;
  }

  /** 落ち葉。凪では道の端に寝ていて、風が来ると、跳ねながら東へ走る。 */
  _leaves(dt, o, near) {
    const n = !near ? 0 : this.season === 'aki' ? 70 : this.season === 'fuyu' ? 26 : 0, roads = n ? this.nearRoads(o.focus) : [];
    this.leaf.visible = n > 0 && roads.length > 0;
    if (!this.leaf.visible) return;
    this.leaf.count = n;
    const r = this.rand;
    for (let i = 0; i < n; i++) {
      const p = this.leaves[i];
      if (!p.on || Math.abs(p.x - o.focus.x) > 46 || Math.abs(p.y - o.focus.y) > 46) {
        const [x, y] = roads[Math.floor(r() * r() * roads.length)];
        Object.assign(p, { on: true, x: x + (r() - 0.5) * 5, y: y + (r() - 0.5) * 5, v: 0, phase: r() * TAU, yaw: r() * TAU, size: 0.026 + 0.022 * r(), light: 0.7 + 0.6 * r() });
      }
      const w = windAt(this.clock, p.x, p.y, this.season), goal = Math.max(0, w - 0.34) * 9.5 * p.light;
      p.v += (goal - p.v) * Math.min(1, dt * (goal > p.v ? 2.2 : 1.2));
      p.x += p.v * dt;
      p.y += Math.sin(p.phase * 0.31) * p.v * 0.16 * dt;
      p.phase += p.v * dt * 2.6;
      const run = Math.min(1, p.v / 2), z = o.world.groundZ(p.x, p.y);
      const hop = Math.abs(Math.sin(p.phase)) * 0.34 * run * p.light;
      P.set(p.x, (z ?? -99) + 0.012 + hop, -p.y);
      E.set(p.phase * 1.7 * run, p.yaw + p.phase * 0.6, p.phase * 1.1 * run);
      this.leaf.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.setScalar(p.size)));
    }
    this.leaf.instanceMatrix.needsUpdate = true;
  }

  /** 雨の跳ね。目の近くの地面だけ。 */
  _rings(dt, o, near) {
    this.ring.visible = near && this.storm.rain > 0.05;
    if (!this.ring.visible) return;
    const r = this.rand, cam = o.camera.position, wide = 13;
    this.ring.material.uniforms.uAmount.value = this.storm.rain;
    this.rings.forEach((p, i) => {
      p.k += dt / 0.42;
      if (p.k >= 1) {
        p.x = o.focus.x * (o.dist ? 1 : 0) + (o.dist ? 0 : cam.x) + (r() - 0.5) * 2 * wide;
        p.y = o.focus.y * (o.dist ? 1 : 0) + (o.dist ? 0 : -cam.z) + (r() - 0.5) * 2 * wide;
        p.z = o.world.groundZ(p.x, p.y) ?? -99;
        p.k = r() * 0.3;
        p.size = 0.1 + 0.14 * r();
      }
      M.makeScale(p.size, 1, p.size).setPosition(p.x, p.z + 0.02, -p.y);
      M.elements[15] = p.k; // 輪の広がり（描くときに 1 へ戻す）
      this.ring.setMatrixAt(i, M);
    });
    this.ring.instanceMatrix.needsUpdate = true;
  }
}
