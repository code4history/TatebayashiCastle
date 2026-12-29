// 伝説の演出の小物の形（three.js）。神輿・茶碗・巻物の名号・葦。形を作る所だけ（動かす・置くのは legend2.js）。
// 形はすべて手続きで作る（外部のファイル・画像を読み込まない）。足もとが原点、長さは m。
import * as THREE from 'three';

import { FigureMesh } from './figure_mesh.js';

import { lam, rod, glowSprite } from './legend_kit.js';

/** 頂点の色のメッシュ（FigureMesh）。 */
function fmesh(build, emissive = 0x000000, ei = 0) {
  const m = new FigureMesh(true);
  build(m);
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive, emissiveIntensity: ei }));
  mesh.castShadow = true;
  return mesh;
}

const TAU = 2 * Math.PI;
const signs = [-1, 1];
const gold = 0xcba251, vermilion = 0x9e3224, lacquer = 0x241c19, timber = 0x674127;

// 細工を同じ頂点色メッシュにまとめる。板の各面は別々の法線を持たせる。
function board(m, color, x, y, z, w, h, d) {
  const corners = [];
  for (let i = 0; i < 8; i++) corners.push([x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2]);
  for (const face of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]]) {
    const [a,b,c,d] = face.map(i => m.vertex(corners[i], color, i & 2 ? 1 : 0.81));
    m.indices.push(a,b,c,a,c,d);
  }
}

// 一本の曲線を太さの違う輪でつなぐ。各点は [x, y, z, 半径]。
function carving(m, color, path, sides = 6) {
  const p = path.map(row => new THREE.Vector3().fromArray(row));
  const normal = new THREE.Vector3(0, 0, 1);
  p.forEach((v, i) => {
    const t = new THREE.Vector3().subVectors(p[i+1] ?? v, p[i-1] ?? v).normalize();
    normal.addScaledVector(t, -normal.dot(t));
    if (normal.lengthSq() < 1e-6) normal.set(1,0,0).cross(t);
    if (normal.lengthSq() < 1e-6) normal.set(0,1,0).cross(t);
    normal.normalize();
    const b = new THREE.Vector3().crossVectors(t, normal);
    for (let j = 0; j < sides; j++) {
      const a = j * TAU / sides, r = path[i][3];
      const q = v.clone().addScaledVector(normal, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a));
      const k = m.vertex(q.toArray(), color, 0.92 + 0.16 * Math.cos(a));
      const l = j === sides - 1 ? k + 1 - sides : k + 1;
      if (i) m.indices.push(k-sides,l-sides,k,k,l-sides,l);
      if (j >= 2 && !i) m.indices.push(k-j,k,k-1);
      if (j >= 2 && i === p.length-1) m.indices.push(k-j,k-1,k);
    }
  });
}

function hinge(parent, x, y, z, mesh) {
  const g = new THREE.Group();
  g.position.set(x,y,z);
  g.add(mesh);
  parent.add(g);
  return g;
}

/** 茶碗。高さ 0.07 m・足もとが原点。 */
export function cup() {
  const profile = [[0,0],[0.022,0],[0.022,0.008],[0.033,0.013],[0.042,0.023],[0.046,0.036],
    [0.049,0.048],[0.051,0.058],[0.0515,0.062],[0.052,0.069],[0.049,0.07],[0.045,0.046],[0.036,0.025],[0.022,0.018],[0,0.018]];
  const geo = new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),24);
  const colors=[];
  for (let i=0;i<=24;i++) for (let j=0;j<profile.length;j++) {
    const blue = j===7 || j===9 || (j===5 && i%4===2) || (j===4 && i%4===1) || (j===6 && i%4===3);
    const c = new THREE.Color(blue ? 0x305473 : j<3 ? 0xb19063 : 0xebe1c6);
    colors.push(...c.multiplyScalar(0.95+0.083*Math.sin(i*TAU/6+j*2.46)).toArray());
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const m = new THREE.Mesh(geo,new THREE.MeshPhongMaterial({vertexColors:true,shininess:32,specular:0x42433b,side:THREE.DoubleSide}));
  m.castShadow=true;
  return m;
}

/** 神輿。原点が中心、担ぎ棒は z 方向に 3.2 m。天王祭の屋台（幅 2.7 m・長さ 4.5 m）・笠鉾（高さ約 4 m）と並ぶ大きさ。 */
export function mikoshi() {
  const g = new THREE.Group();
  g.add(fmesh(m => {
    board(m,lacquer,0,0,0,1.3,0.193,1.3);
    board(m,gold,0,0.066,0,1.319,0.037,1.319);
    board(m,vermilion,0,0.51,0,0.917,0.81,0.917);
    for (let i=0;i<4;i++) {
      const start=m.positions.length;
      board(m,lacquer,0,0.527,0.464,0.669,0.679,0.031);
      for (const s of signs) {
        board(m,0x80301f,s*0.155,0.52,0.487,0.276,0.576,0.025);
        for (const y of [0.316,0.736]) board(m,gold,s*0.23,y,0.509,0.158,0.035,0.017);
        m.rod(gold,[s*0.059,0.508,0.494],[s*0.059,0.508,0.541],0.037,0.034,8);
      }
      board(m,gold,0,0.51,0.507,0.023,0.61,0.022);
      board(m,lacquer,0.453,0.53,0.453,0.085,0.87,0.085);
      for (let j=-3;j<=3;j++) board(m,vermilion,j*0.188,0.214,0.582,0.032,0.222,0.032);
      for (const y of [0.174,0.302,0.89]) board(m,y===0.89?gold:vermilion,0,y,0.582,1.218,0.034,0.042);
      // 反り上がる軒と隅棟
      for (let j=-6;j<=6;j++) {
        const x=j*0.117, y=0.94+0.093*x*x;
        board(m,timber,x,y,0.56,0.049,0.052,0.314);
      }
      carving(m,gold,[[0,1.521,0,0.038],[0.24,1.246,0.24,0.023],[0.49,1.12,0.49,0.022],[0.716,1.092,0.716,0.024],[0.761,1.159,0.761,0.008]]);
      m.loft(vermilion,[[0.62,0.065,0.065,0.702,0.702],[0.791,0.034,0.034,0.702,0.702],
        [0.814,0.056,0.056,0.702,0.702],[0.88,0.025,0.025,0.702,0.702]],{count:8});
      m.rod(gold,[0.702,0.828,0.702],[0.702,1.074,0.702],0.017,0.013,5);
      m.transform(start,(x,y,z)=>[x*Math.cos(i*TAU/4)+z*Math.sin(i*TAU/4),y,z*Math.cos(i*TAU/4)-x*Math.sin(i*TAU/4)]);
    }
    const start=m.positions.length;
    m.loft(lacquer,[[0.934,0.95,0.95],[1.004,1.02,1.02],[1.067,0.73,0.73],[1.21,0.39,0.39],[1.51,0.109,0.109]],{count:4});
    m.transform(start,(x,y,z)=>[(x+z)*0.7071,y+0.081*(x*x+z*z),(z-x)*0.7071]);
    for (const s of signs) board(m,timber,0,-0.097,s*0.521,1.461,0.112,0.11);
  }));
  g.userData.shoulders = signs.flatMap(s=>[-1.4,-0.88,0.88,1.4].map(z=>new THREE.Vector3(s*0.55,-0.2,z)));
  g.userData.grips = [];
  g.userData.poles = signs.map(s => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,3.2,10),lam(lacquer));
    pole.position.set(s*0.55,-0.15,0);
    pole.rotation.x = Math.PI/2;
    for (const end of signs) pole.add(rod(lam(gold),0.052,0.113,0,end*1.537,0));
    g.add(pole);
    return pole;
  });
  g.userData.hoju = hinge(g,0,1.504,0,fmesh(m => {
    m.loft(gold,[[0,0.132,0.132],[0.059,0.081,0.081],[0.139,0.117,0.117],[0.208,0.071,0.071],[0.321,0.005,0.005]],{count:12});
    for (const s of signs) for (let j=0;j<4;j++) {
      carving(m,gold,[[0,0.104,0,0.042],[s*0.163,0.106,-0.03*j,0.029],[s*(0.291-j*0.038),0.286-j*0.032,-0.043*j,0.003]],5);
    }
    carving(m,gold,[[0,0.125,0,0.043],[0,0.193,0.133,0.037],[0,0.277,0.135,0.053],[0,0.256,0.232,0.004]]);
  }));
  return g;
}

/**
 * 葦の茎と葉（InstancedMesh）。葉は、ひとつの側（+x）にだけ付く（片葉）。1 本の茎に LEAVES 枚。
 * 呼び手が、本ごとに setMatrixAt する: 茎は i 番、葉は i * LEAVES + l 番。茎は高さ 1 m・足もとが原点、葉は根もとが原点で高さ 1.5 m。
 */
export function makeReeds(N = 150, LEAVES = 4) {
  const stalk = fmesh(m => {
    m.loft(0x91884b,[[0,0.021,0.021],[0.38,0.016,0.016],[0.387,0.021,0.021,0,0,0.63],
      [0.398,0.015,0.015],[0.692,0.014,0.014],[0.705,0.018,0.018,0,0,0.56],
      [0.714,0.012,0.012],[0.879,0.008,0.008]],{count:4});
    m.loft(0xb49962,[[0.857,0.008,0.008],[0.931,0.043,0.035,0.019],[1,0.002,0.002,0.091]],{count:5});
  });
  const stems = new THREE.InstancedMesh(stalk.geometry,stalk.material,N);
  const leaf = fmesh(m => m.strip(0x789344,[
    [[-0.008,0,0],[0.008,0,0]],[[-0.034,0.27,0],[0.096,0.25,0.013]],
    [[-0.016,0.607,0.012],[0.144,0.59,0.031]],[[0.024,0.912,0.054],[0.15,0.89,0.02]],
    [[0.171,1.204,0.07],[0.233,1.176,0.01]],[[0.419,1.5,0.032],[0.421,1.499,0.032]],
  ]));
  leaf.material.side = THREE.DoubleSide;
  const colors = leaf.geometry.attributes.color;
  for (let i=0;i<colors.count;i++) {
    const v=0.55+i*0.075+(i%2)*0.186;
    colors.setXYZ(i,colors.getX(i)*v,colors.getY(i)*v,colors.getZ(i)*v);
  }
  const leaves = new THREE.InstancedMesh(leaf.geometry,leaf.material,N*LEAVES);
  stems.frustumCulled = leaves.frustumCulled = false;
  return { stems, leaves, N, LEAVES };
}

// ---------------------------------------------------------------- 第 1・2 段の景の造形
// 炎: 縦の板を、火の立つ向きのまわりにカメラへ向け、画素ごとに、立ちのぼる乱れで縁を裂く。白 → 黄 → 橙 → 赤の順に、縁へ行くほど暗い。
const fireTime = { value: 0 };
function fireMesh(n) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: fireTime, o: { value: 1 } },
    vertexShader: `
      varying vec2 q; varying float seed;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec3 at = m[3].xyz, up = m[1].xyz;
        float h = length(up), w = length(m[0].xyz);
        up /= max(h, 1e-5);
        vec3 side = normalize(cross(up, cameraPosition - at) + vec3(1e-5));
        q = vec2(position.x * 2., position.y); seed = float(gl_InstanceID) * 1.731 + at.x * .13;
        gl_Position = projectionMatrix * viewMatrix * vec4(at + side * position.x * w * 2.5 + up * position.y * h * 1.3, 1.);
      }`,
    fragmentShader: `
      uniform float t, o; varying vec2 q; varying float seed;
      float r(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r(i), r(i + vec2(1., 0.)), f.x), mix(r(i + vec2(0., 1.)), r(i + vec2(1.)), f.x), f.y); }
      float fbm(vec2 p) { return .56 * n(p) + .28 * n(p * 2.1 + 7.) + .16 * n(p * 4.3 + 3.); }
      void main() {
        float y = q.y, s = t * 1.5 + seed * 9.;
        float x = q.x + (fbm(vec2(seed * 2., y * 1.7 - s)) - .5) * 1.25 * y;              // 先へ行くほど、左右に揺れる
        float w = mix(.74, .07, pow(y, .72)) * smoothstep(-.22, .14, y);                  // 根は広く、先は細い
        float body = 1. - smoothstep(0., w, abs(x));
        float tear = fbm(vec2(x * 2.4 + seed * 3., y * 2.2 - s * 1.75));                  // 立ちのぼる乱れが、縁と先を裂く
        float f = clamp(body * 1.12 - (1. - tear) * (.42 + .78 * y) + .06, 0., 1.);
        vec3 c = mix(vec3(.50, .04, .01), vec3(.95, .27, .03), smoothstep(.03, .30, f));
        c = mix(c, vec3(1., .62, .13), smoothstep(.24, .56, f));
        c = mix(c, vec3(1., .90, .55), smoothstep(.56, .92, f) * (1. - .5 * y));
        float a = smoothstep(.02, .22, f) * smoothstep(0., .13, y) * o;                   // 根もとは、燃える物に溶け込む
        gl_FragColor = vec4(c * a, a * .86);                                              // 少しだけ足し込む（重なった所が明るい）
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat, n);
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.onBeforeRender = () => { mat.uniforms.o.value = mat.opacity; }; // 景の全部を薄くする仕組み（fade）は、材料の opacity を変える
  return m;
}

/** 炎の群れ（幅 w・高さ h）。n は、もとの舌の数の目安（板は、その 6 割ほど）。set(強さ 0〜1, 時刻 ms)。 */
export function flames(n, w, h) {
  const g = new THREE.Group(), N = Math.max(3, Math.ceil(n * 0.6)), fire = fireMesh(N), mat = fire.material;
  const pose = new THREE.Object3D();
  const dots = new THREE.BufferGeometry(), pos = [];
  for (let i=0;i<n*3;i++) {
    const a=i*2.39996, r=w*(0.16+0.37*((i*0.317)%1));
    pos.push(r*Math.sin(a),h*(0.42+0.59*((i*0.367)%1)),r*Math.cos(a));
  }
  dots.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const sparks = new THREE.Points(dots,new THREE.PointsMaterial({color:0xffc14b,size:0.069,transparent:true,depthWrite:false}));
  g.add(fire,sparks);
  g.userData.sparks = sparks;
  return {
    group:g,
    set(k,ms) {
      g.visible = k > 0.02;
      if (!g.visible) return;
      fireTime.value = (ms / 1000) % 1000;
      mat.opacity = Math.min(1, 1.15 * k);
      for (let i=0;i<N;i++) {
        const a=i*2.39996, r=Math.sqrt(i/N), ph=ms/103+i*1.73;
        const fl=0.9+0.1*Math.sin(ph*0.6);
        pose.position.set(w*0.4*r*Math.sin(a),(h < w ? 0.35 - 0.5*r : h*0.3*((i*0.381)%1)),w*0.4*r*Math.cos(a));
        pose.scale.set(w*0.42*(0.5+0.5*k)*fl,h*(1.0-0.42*r)*(0.35+0.65*k)*fl,w*0.42);
        pose.rotation.set(0,0,-0.3*r*Math.sin(a));
        pose.updateMatrix();
        fire.setMatrixAt(i,pose.matrix);
      }
      fire.instanceMatrix.needsUpdate = true;
      dots.setDrawRange(0,Math.round(k*n*3));
      sparks.material.opacity = k;
    },
  };
}

/** 杉の単木。height は樹高、crown はいちばん下の枝の半径（ともに m）。
 * 既定は愛宕の大杉。幹と針葉の材を分け、火を伴わない景でも使える。
 */
export function cedarTree({ height = 22.23, crown = 4.2, seed = 0 } = {}) {
  const phase = seed * 2.399963;
  const spread = crown/4.2;
  const jitter = i => Math.sin(phase*(i+1))*0.19;
  const tree = new THREE.Group();
  const trunk = fmesh(m => {
    m.loft(0xffffff,[[0,1.61,1.54],[1.25,1.278,1.264],[5,1.156,1.149,0.084],
      [11,0.945,0.957,-0.052],[16,0.62,0.66],[20,0.22,0.25]],{count:30,pleats:0.047});
    for (let i=0;i<15;i++) {
      const a=i*TAU/15+phase, x=Math.sin(a), z=Math.cos(a);
      carving(m,i%2?0xc0a988:0x917453,[[2.112*x,0.02,2.112*z,0.211],[1.267*x,1.22,1.267*z,0.157],
        [1.154*x,4.63,1.154*z,0.084],[0.979*x,9.5,0.979*z,0.057],[0.697*x,14,0.697*z,0.008]],5);
    }
    for (let i=0;i<6;i++) {
      const a=i*2.4+phase;
      m.rod(0xa68c74,[0,4+i,0],[1.47*Math.sin(a),4.67+i,1.47*Math.cos(a)],0.31,0.158,7);
    }
  });
  const bark=trunk.material;
  bark.color.setHex(0x74543a);
  tree.add(trunk);
  const cones=[];
  for (let i=0;i<6;i++) {
    const r=(4.2-i*0.5)*spread*(1+jitter(i)*0.38);
    const c=fmesh(m => {
      for (let j=0;j<9;j++) {
        const a=j*TAU/9+i*1.851+phase+jitter(i+j);
        const reach=r*(0.89+0.18*Math.cos(a*3.1+i));
        const x=reach*Math.sin(a), z=reach*Math.cos(a), y=0.635*Math.sin(j*7+i+phase);
        carving(m,0x81694a,[[0,0,0,0.18],[x*0.76,y-0.65,z*0.76,0.104],[x,y-0.853,z,0.019]],4);
        m.loft(0xffffff,[[y-1.16,r*0.17,r*0.175,x*0.8,z*0.8,0.571],
          [y-0.745,r*0.395,r*0.396,x*0.647,z*0.647,0.829],[y+0.325,r*0.418,r*0.412,x*0.348,z*0.348],
          [i===5 ? 1.98 : y+2.23,0.049,0.046,0,0,1.42]],{count:6,pleats:0.104});
      }
    });
    c.material.color.setHex(i%2?0x315432:0x274631);
    c.position.y=8.4+i*2.37;
    tree.add(c);
    cones.push(c);
  }
  trunk.scale.set(spread,1,spread);
  tree.scale.y = height/22.23;
  return {tree,trunk,cones,bark};
}

export function makeAtagoProps() {
  const {tree,trunk,cones,bark} = cedarTree();
  const crownFire=flames(26,5,10);
  crownFire.group.position.set(0,17.5,0);
  const tongue = new THREE.Group();
  const core = fireMesh(1);
  core.material.opacity = 0.9;
  core.setMatrixAt(0, new THREE.Matrix4());
  core.scale.set(4.2,8.6,4.2);
  tongue.add(core);
  tongue.position.set(0,17.5,0);
  tree.add(tongue);
  const crownGlow = glowSprite(0xff8a30, 14, 0);
  crownGlow.position.set(0, 20, 0);
  tree.add(crownGlow);
  tree.add(crownFire.group);
  // 神主の居宅（燃えた家。想像の小さな家）
  const house = new THREE.Group();
  const wallMat = lam(0xc4b48e);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 4.6), wallMat);
  wall.position.y = 1.3;
  wall.castShadow = true;
  const roof = fmesh(m => {
    // 寄棟の棟と軒。焦げる色は屋根全体の材に掛ける。
    for (let i=0;i<9;i++) {
      const t=i/9;
      const w=3.629-2.21*t, d=2.712-2.62*t, y=-0.938+1.824*t;
      const start=m.positions.length;
      m.loft(i%2?0xe1dace:0xfff8ee,[[y,w,d],[y+0.076,w,d],[y+0.253,w-0.283,Math.max(0.025,d-0.318)]],{count:4});
      m.transform(start,(x,y,z)=>{
        const top = y > -0.938+1.824*t+0.2;
        const halfW = top ? w-0.283 : w, halfD = top ? Math.max(0.025,d-0.318) : d;
        return [x+z*halfW/halfD,y,z-x*halfD/halfW];
      });
    }
    board(m,0xc7bba4,0,0.921,0,3.19,0.218,0.37);
  });
  const roofMat = roof.material;
  roofMat.color.setHex(0x4a4036);
  roof.position.y=3.5;
  house.add(wall,roof,fmesh(m => {
    for (const s of signs) {
      for (let i=-3;i<=3;i++) board(m,timber,i*1.033,1.3,s*2.329,0.108,2.6,0.11);
      for (const y of [0.232,1.966,2.463]) {
        board(m,timber,0,y,s*2.338,6.54,0.139,0.11);
        board(m,timber,s*3.219,y,0,0.104,0.139,4.77);
      }
      board(m,lacquer,0,1.078,s*2.362,2.04,1.684,0.062);
      for (let j=-8;j<=8;j++) board(m,timber,j*0.118,1.078,s*2.402,0.042,1.69,0.058);
      for (let j=-2;j<=2;j++) board(m,timber,s*3.23,1.3,j*1.104,0.117,2.6,0.13);
    }
  }));
  const houseFire = flames(10, 4.2, 3.6);
  houseFire.group.position.set(0, 0.322, 0);
  roof.add(houseFire.group);
  // 大鋸（二人挽き）と梯子
  const saw = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 0.012), lam(0x9a9ea4));
  saw.add(blade, rod(lam(0x6a4a2c), 0.03, 0.4, -1.85, 0, 0), rod(lam(0x6a4a2c), 0.03, 0.4, 1.85, 0, 0));
  saw.add(fmesh(m => {
    for (let i=0;i<44;i++) {
      const x=i*0.08-1.72;
      m.loft(0x636568,[[-0.171,0.002,0.004,x-0.016],[-0.094,0.041,0.009,x]],{count:4});
    }
    for (const s of signs) board(m,timber,s*1.781,0,0,0.137,0.166,0.079);
  }));
  const ladder = new THREE.Group();
  ladder.add(fmesh(m => {
    for (const s of signs) m.rod(0x8a6a44,[s*0.3,0,0],[s*0.3,14,0],0.04,0.04,6);
    for (let i=0;i<19;i++) {
      const y=0.5+i*0.7;
      m.rod(0x8a6a44,[-0.3,y,0],[0.3,y,0],0.025,0.025,5);
    }
    for (let i=0;i<19;i++) for (const s of signs) {
      const y=0.5+i*0.7;
      m.rod(0xba995f,[s*0.3,y-0.048,0],[s*0.3,y+0.048,0],0.056,0.056,5);
    }
  }));
  ladder.rotation.x = -0.12;
  return { tree, trunk, cones, crownFire, tongue, crownGlow, house, wallMat, roofMat, roof, houseFire, saw, ladder, bark };
}

/** 舟の上の琴（長さ 1.3 m）と太鼓（直径 0.4 m）。位置は舟の座標で、この関数の中で決めてある。 */
export function makeKotoDrum() {
  const koto = fmesh(m => {
    board(m,timber,0,0,0,0.334,0.096,1.3);
    for (const s of signs) {
      board(m,lacquer,0,-0.091,s*0.451,0.3,0.083,0.056);
      board(m,lacquer,0,0.047,s*0.596,0.35,0.041,0.077);
      board(m,gold,0,0.07,s*0.596,0.335,0.012,0.017);
    }
    for (let i=0;i<13;i++) {
      const x = (i-6)*0.024, y = 0.056-0.00021*(i-6)**2, z = (i-6)*0.064;
      board(m,i%2?0xab723e:0xa56c39,x,y-0.009,0,0.025,0.018,1.107);
      for (const s of signs) {
        m.rod(0xe5d3a6,[x+s*0.01,y,z],[x,0.112,z],0.007,0.005,4);
        m.rod(0xffefd3,[x,0.11,z],[x,0.075,s*0.6],0.0021,0.0021,3);
      }
    }
  });
  koto.position.set(-0.55,0.52,-0.5);
  koto.rotation.y = 0.3;
  const drum = fmesh(m => {
    m.loft(0x872e1f,[[-0.144,0.179,0.179],[0,0.203,0.203],[0.144,0.179,0.179]],{count:20});
    for (const s of signs) {
      m.rod(0xdec396,[0,s*0.109,0],[0,s*0.155,0],0.197,0.187,20);
      m.rod(0xb88e56,[s*0.118,0.165,-0.162],[s*0.046,0.178,0.17],0.012,0.009,6);
      for (let j=0;j<16;j++) {
        const x=Math.cos(j*TAU/16), z=Math.sin(j*TAU/16);
        m.rod(lacquer,[0.19*x,s*0.128,0.19*z],[0.201*x,s*0.128,0.201*z],0.012,0.01,5);
      }
    }
  });
  drum.position.set(0.55,0.5,-0.75);
  return { koto, drum };
}

/** 沼の南岸のつつじ（7 株。各株は枝葉と 18 輪の花）と、龍燈の松のつもりの小さな松。bushes[i] = {b, x, y, flowers}（x, y は舞台の局所の位置）。呼び手が、育ち（scale）と花（visible）を動かす。 */
function blossom(color, depth) {
  const flower = fmesh(m => {
    for (let i=0;i<5;i++) {
      const a=i*TAU/5;
      const point = (r,b,y,light) => m.vertex([r*Math.sin(a+b),y,r*Math.cos(a+b)],color,light);
      const root=point(0,0,0,0.5), l=point(0.58,-0.68,depth,0.88), r=point(0.58,0.68,depth,0.81);
      const tip=point(1,0,depth+0.12,1.3), left=point(0.91,-0.41,depth+0.17,1.18), right=point(0.91,0.41,depth+0.17,1.21);
      m.indices.push(root,l,r,l,left,tip,l,tip,r,r,tip,right);
    }
    m.rod(0xefbb59,[0,0,0],[0,depth+0.093,0],0.071,0.167,5);
  });
  flower.material.side = THREE.DoubleSide;
  return flower;
}

/** 市神の箱（白い布でくるんだ小さな祠。0.34 × 0.26 × 0.26 m）と、観音の前の石の台（0.7 × 0.4 × 0.5 m）。足もとが原点。 */
export function makeIchigamiProps() {
  const box = new THREE.Group();
  // 呼び手は台と箱の中心を指定する。底の位置を変えず、包みの合わせ目と水引を重ねる。
  box.add(fmesh(m => {
    board(m,0xede7d6,0,0,0,0.34,0.26,0.26);
    for (const s of signs) {
      board(m,timber,s*0.156,0,0.131,0.023,0.26,0.019);
      board(m,0xfaf5e6,s*0.073,0,0.132,0.142,0.244,0.014);
      const from=m.positions.length;
      board(m,0x886039,s*0.103,0.181,0,0.252,0.033,0.339);
      board(m,0xc0925c,s*0.103,0.18,0.17,0.252,0.033,0.018);
      m.transform(from,(x,y,z)=>[x,y-0.452*(s*x-0.103),z]);
      carving(m,vermilion,[[0,0.018,0.158,0.007],[s*0.04,0.05,0.161,0.006],[s*0.064,0.039,0.162,0.007],
        [s*0.046,0.011,0.158,0.006],[0,0.018,0.157,0.006],[s*0.027,-0.07,0.168,0.004]]);
    }
    board(m,0x4e3420,0,0.241,0,0.034,0.036,0.369);
    board(m,vermilion,0,0.012,0,0.351,0.014,0.289);
    m.oval(0xb93b29,0,0.014,0.157,0.016,0.014,0.011,6);
  }));
  const stone=fmesh(m => {
    m.loft(0x948e80,[[-0.2,0.454,0.328,0,0,0.58],[-0.145,0.488,0.349],
      [0.138,0.462,0.32,0.01],[0.19,0.431,0.297,0,0,1.24]],{count:4});
    m.transform(0,(x,y,z)=>[(x+z*1.4)*0.707,y,(z-x/1.4)*0.707]);
    for (let j=0;j<m.colors.length;j+=3) {
      const v=0.84+0.19*Math.sin(m.positions[j]*17+m.positions[j+2]*23);
      for (let i=0;i<3;i++) m.colors[j+i]*=v;
    }
  });
  return {box,stone};
}

export function boatMesh() {
  const g = new THREE.Group();
  const edge = 0x422d21;
  // 艫から舳先へ。各断面は奥行、半幅、舷の反り。
  const stations = [[-3.61,0.71,0.12],[-3.24,0.91,0.059],[-2.3,1.06,0.021],
    [-1,1.138,0],[1,1.138,0],[2.2,1.015,0.059],[3.12,0.544,0.214],[3.861,0.235,0.33]];
  const hull = fmesh(m => {
    for (const s of signs) {
      for (let i=0;i<4;i++) {
        const row = (w,h,z,j) => [s*w*(0.692+0.077*j),-0.136+j*0.18+h,z];
        m.strip([0x493729,0x735035,0x95643b,0xab7746][i],stations.map(([z,w,h])=>[row(w,h,z,i),row(w,h,z,i+1)]));
      }
      for (const y of [0.224,0.59]) carving(m,edge,stations.map(([z,w,h])=>[s*w*(y>0.5?1:0.85),y+h,z,0.047]),5);
      for (const z of [-3.21,-1.936]) {
        board(m,timber,s*0.853,1.107,z,0.086,1.614,0.085);
        m.rod(timber,[s*0.853,1.556,z],[s*0.503,1.91,z],0.038,0.038,4);
        board(m,edge,0,1.9,z,2.1,0.104,0.116);
      }
      for (let j=-3;j<=3;j++) board(m,timber,s*1.011,0.46,j*0.589,0.081,0.373,0.083);
      m.rod(edge,[s*0.968,1.961,-3.34],[s*0.968,1.961,-1.815],0.053,0.053,6);
    }
    for (let i=1;i<stations.length;i++) {
      const [z,w]=stations[i], [z0,w0]=stations[i-1];
      // 乗員の足もとは一律 0.3 m。舷だけを反らせ、床は水平に保つ。
      const span = (z,w) => [[-w*0.9,0.3,z],[w*0.9,0.3,z]];
      m.strip(i%2?0x946842:0x825a3b,[span(z0,w0),span(z,w)]);
    }
    board(m,timber,0,0.527,3.861,0.444,0.717,0.062);
    for (const s of signs) m.rod(edge,[s*0.214,0.876,3.861],[s*0.162,0.185,3.855],0.032,0.032,5);
    for (let j=-4;j<=4;j++) board(m,0x765336,j*0.181,0.303,-0.487,0.012,0.009,5.25);
    board(m,timber,0,0.346,-3.61,1.315,0.696,0.081);
    carving(m,edge,[[0,0.181,3.861,0.081],[0,0.51,3.908,0.074],[0,0.988,3.957,0.048]]);
    for (let j=-9;j<=9;j++) {
      const h=2.167-0.0023*j*j;
      board(m,j%2?0xb89a63:0xc5aa76,j*0.109,h,-2.57,0.114,0.063,1.61);
    }
    for (const z of [-3.301,-2.57,-1.839]) carving(m,edge,Array.from({length:11},(_,i)=>[(i-5)*0.205,2.204-0.008*(i-5)**2,z,0.025]));
  });
  hull.material.side = THREE.DoubleSide;
  g.add(hull);
  g.userData.oar = hinge(g,0.576,0.799,3.065,fmesh(m => {
    carving(m,0xa47444,[[-0.56,0.484,0.869,0.034],[0,0,0,0.04],[1.091,-0.607,-0.274,0.044]],7);
    m.loft(0x725036,[[-0.951,0.057,0.139,1.71,-0.433],[-0.882,0.062,0.156,1.585,-0.397],[-0.558,0.048,0.038,1,-0.244]],{count:6});
  }));
  return g;
}

/**
 * 獅子頭。形は、いま尾曳稲荷神社に伝わる 2 体の写真による見立て: 横幅のある四角ばった大きな頭。黒の漆に、目のまわり・鼻のわき・口のまわりの赤い筋。
 * 大きく丸く張り出した金属の目と、渦を巻いた太い眉。横に広い獅子鼻と大きな鼻の穴。頭の上に茶色の毛。両わきに垂れた耳。下あごは別の部品。
 */
export function lionHead(variant = 0) {
  const g = new THREE.Group();
  const black = 0x100f10, red = 0xa63629, wood = 0x867d73;
  // 左は内巻きの眉、右は段の付いた額。木地は稜線ほど広く露出させる。
  const grain = new THREE.Color(wood);
  const wear = (m, start, exposure) => {
    for (let i=start;i<m.positions.length;i+=3) {
      const [x,y,z]=m.positions.slice(i,i+3);
      const t=0.45*Math.sin(x*19+y*31)+0.32*Math.sin(y*57-z*36)+0.24*Math.cos(45*x+53*z);
      // 凹みには漆が残る。右の個体は剥げが広い。
      const k=THREE.MathUtils.smoothstep(exposure(x,y,z)+0.55*t+(variant?0.14:0),0.42,0.98);
      for (let j=0;j<3;j++) m.colors[i+j]=THREE.MathUtils.lerp(m.colors[i+j],[grain.r,grain.g,grain.b][j],k);
    }
  };
  const square = x => Math.sign(x)*Math.pow(Math.abs(x),0.55);
  const head=fmesh(m=>{
    const rows=[[-0.255,0.437,0.462],[-0.211,0.507,0.5],[-0.101,0.536,0.483],
      [0.057,0.534,0.41],[0.185,0.5,0.374],[0.294,0.445,0.32],[0.348,0.364,0.254]];
    m.loft(black,rows,{count:32});
    // かぶった人の頭が入るよう、頭蓋の底蓋と後頭部中央の壁だけを抜く（外側の形と色は変えない）。
    const nRing = 32, stride = nRing + 1, sideQuads = (rows.length - 1) * nRing;
    const capBottomStart = sideQuads * 6, capBottomEnd = capBottomStart + (nRing - 2) * 3;
    const kept = [];
    for (let t = 0; t < m.indices.length; t += 3) {
      if (t >= capBottomStart && t < capBottomEnd) continue;
      if (t < capBottomStart) {
        const quad = (t / 6) | 0;
        const row = (quad / nRing) | 0;
        const col = quad % nRing;
        if (row < rows.length - 2 && col >= 13 && col < 19) continue;
      }
      kept.push(m.indices[t], m.indices[t + 1], m.indices[t + 2]);
    }
    m.indices = kept;
    // 頬から顎を前へ張り、後頭部はほぼ垂直に落とす。
    m.transform(0,(x,y,z)=>{
      const [,w,d]=rows.find(row=>row[0]===y);
      return [w*square(x/w),y,(z<0?0.53:d)*square(z/d)-0.043];
    });
    wear(m,0,(_x,y,z)=>y>0.25 && z>0.08?0.64:0.05);
    for (const s of signs) {
      const start=m.positions.length;
      carving(m,black,[[s*0.48,0.008,0.258,0.064],[s*0.461,-0.092,0.397,0.098],
        [s*0.403,-0.177,0.532,0.089],[s*0.287,-0.22,0.599,0.048],[s*0.105,-0.244,0.628,0.032]],10);
      wear(m,start,(x,y,z)=>Math.abs(x)>0.51 || z>0.61?0.61:0.13);
      // 頬の彫りの頂に残る朱。各断面の最初の頂点を結ぶ稜線に沿わせる。
      const rouge=new THREE.Color(0x511c18);
      for (let i=start;i<start+4*10*3;i+=10*3) rouge.toArray(m.colors,i);
      carving(m,red,[[s*0.498,0.028,0.303,0.009],[s*0.469,-0.038,0.468,0.012],
        [s*0.419,-0.097,0.544,0.008],[s*0.363,-0.142,0.59,0.006]]);
      m.oval(red,s*0.273,0.076,0.35,0.173,0.153,0.1,14);
      m.oval(0x551a17,s*0.273,0.077,0.375,0.163,0.143,0.119,14);
      m.oval(variant?0x61483e:0x716151,s*0.271,0.078,0.417,0.157,0.121,0.134,18);
    }
    // 鼻梁から左右の小鼻へ。鼻孔は縁を手前に起こし、奥へ暗く落とす。
    const start=m.positions.length;
    m.loft(black,[[-0.221,0.165,0.079,0,0.586],[-0.169,0.305,0.146,0,0.559],
      [-0.068,0.3,0.14,0,0.542],[0.005,0.17,0.128,0,0.479],[0.097,0.098,0.089,0,0.401],
      [0.219,0.073,0.066,0,0.351]],{count:20});
    wear(m,start,(_x,y,z)=>z>0.61?0.6:0.03);
    for (const s of signs) {
      const side=m.positions.length;
      m.oval(black,s*0.228,-0.102,0.546,0.117,0.118,0.127,12);
      wear(m,side,(_x,y,z)=>z>0.59?0.49:0.04);
      carving(m,red,[[s*0.087,0.052,0.475,0.008],[s*0.161,0.016,0.55,0.012],
        [s*0.295,0.003,0.572,0.01],[s*0.347,-0.084,0.565,0.007]]);
    }
    const tip=m.positions.length;
    m.oval(black,0,-0.098,0.633,0.166,0.136,0.116,16);
    wear(m,tip,(_x,y,z)=>z>0.655?0.93:0.31);
    for (const s of signs) {
      const from=m.positions.length;
      m.loft(black,[[0.623,0.142,0.101],[0.686,0.115,0.102],[0.724,0.091,0.087],
        [0.73,0.078,0.058,0,0,0.68],[0.702,0.072,0.052,0,0,0.04]],{count:18});
      m.transform(from,(x,y,z)=>[x+s*0.164,-0.161-z*0.89,y]);
      wear(m,from,(_x,y,z)=>z>0.72?0.94:0.29);
      m.oval(0x190f0c,s*0.164,-0.161,0.707,0.073,0.052,0.009,12);
    }
    if (variant) {
      for (let i=0;i<5;i++) {
        carving(m,i%2?0x211d1c:0x6e645a,Array.from({length:17},(_,j)=>{
          const x=(j-8)*(0.028-i*0.002);
          return [x,0.169+i*0.034+0.85*x*x,0.385-i*0.021-0.6*x*x,0.018];
        }));
      }
    }
    // 毛は横になで付け、少しずつずらして細い束を重ねる。
    for (let i=0;i<27;i++) {
      const z=-0.461+i*0.026, h=0.355+0.021*Math.cos(i*7)-0.21*(z+0.1)**2;
      carving(m,[0x37241b,0x503426,0x624637][i%3],[[-0.548,h-0.213,z,0.009],[-0.38,h-0.016,z,0.033],
        [-0.133,h+0.013,z+0.015,0.032],[0.085,h,z+0.027,0.029],[0.354,h+0.001,z,0.028],
        [0.532,h-0.148,z-0.027,0.004]],5);
    }
  });
  head.material=new THREE.MeshPhongMaterial({vertexColors:true,specular:0x343132,shininess:36,side:THREE.DoubleSide});
  g.add(head);
  // 瞳は銅の面に沿う薄い楕円体。演出側から左右別々に視線をずらせる。
  const pupilGeometry=new THREE.SphereGeometry(1,12,6);
  const pupilMaterial=new THREE.MeshLambertMaterial({color:0x090706});
  g.userData.pupils=signs.map(s=>{
    const pupil=new THREE.Mesh(pupilGeometry,pupilMaterial);
    pupil.scale.set(0.049,0.049,0.012);
    pupil.position.set(s*0.246,0.068,0.538);
    pupil.rotation.set(0.09,-s*0.14,0);
    g.add(pupil);
    return pupil;
  });
  g.userData.brows=signs.map(s=>hinge(g,0,0,0,fmesh(m=>{
    const ridge=[[0.493,0.237,0.267,0.029],[0.427,0.254,0.366,0.07],[0.336,0.23,0.448,0.078],
      [0.226,0.183,0.484,0.067]];
    if (variant) ridge.push([0.139,0.17,0.445,0.057],[0.094,0.2,0.422,0.023]);
    else for (let j=0;j<=17;j++) {
      const a=-1.12-j*0.354, r=0.081-j*0.004;
      ridge.push([0.16+r*Math.cos(a),0.227+r*Math.sin(a),0.485+j*0.003,0.05-j*0.002]);
    }
    carving(m,variant?0x351f1b:0x211515,ridge.map(([x,y,z,r])=>[s*x,y,z,r]),10);
    wear(m,0,(_x,y,z)=>z>0.52?0.39:0.08);
    carving(m,variant?0x997848:0xd5aa58,ridge.map(([x,y,z,r])=>[s*x,y,z+r*0.965,r*0.16]),5);
  })));
  g.userData.ears=signs.map(s=>hinge(g,s*0.445,0.287,variant?0.164:0.03,fmesh(m=>{
    const fold=variant && s<0;
    m.loft(black,[[-0.374,0.049,0.027,s*0.184,0.142],[-0.299,0.096,0.049,s*0.176,0.114],
      [-0.18,0.113,0.062,s*0.148,0.081],[-0.066,0.081,0.051,s*0.103,0.043],
      [0.025,0.067,0.04,s*0.041,0.014],[0.036,0.041,0.024]],{count:14});
    if (fold) m.transform(0,(x,y,z)=>[x*0.36,y*0.85+0.045,z+0.076-y*0.43]);
    wear(m,0,(_x,y)=>y>-0.17?0.76:0.14);
  })));
  const jaw=fmesh(m=>{
    for (const s of signs) m.oval(black,s*0.376,0.041,-0.109,0.067,0.098,0.124,8);
    m.loft(black,[[-0.095,0.382,0.274,0,-0.212],[-0.064,0.452,0.303,0,-0.212],
      [-0.009,0.467,0.319,0,-0.212]],{count:24});
    wear(m,0,(_x,y)=>y<-0.08?0.45:0.12);
    carving(m,red,Array.from({length:17},(_,j)=>[(j-8)*0.053,-0.012,-0.534+0.00291*(j-8)**2,0.008]));
    for (let i=-3;i<=3;i++) board(m,0x766859,i*0.072,-0.002,-0.516+i*i*0.004,0.053,0.014,0.027);
  });
  hinge(g,0,-0.267,0.084,jaw).rotation.y=Math.PI;
  g.userData.jaw = jaw;
  // 幕の先端を結ぶ後頭部の縁（上中央）。世界座標は rim.getWorldPosition() で得る。
  const rim = new THREE.Object3D();
  rim.name = 'rim';
  rim.position.set(0, 0.30, -0.52);
  g.add(rim);
  g.userData.rim = rim;
  g.userData.rimWidth = 0.35;
  g.userData.rimDrop = 0.36;
  g.scale.setScalar(0.66);
  return g;
}

/**
 * 山車（屋台）。『たてばやしの民俗』91〜92 頁: 目車町の山車は弘化 2 年の箱が残り、木造の組立式で、前部の踊り場（約 4 畳半）と後部の楽屋（約 3 畳）に仕切り、
 * 約 1 間半 × 2 間半。棟の端・妻・欄間に竜や杏などの彫刻を飾る。口絵の大正の写真は、囲いの付いた舞台に提灯と幕、上に張り子の人形。
 * 寸法と、前が踊り場・後が楽屋の作りは文による（箱書きは弘化 2 年）。高さ・色・飾りは見立て。牛が曳く・屋根の上の人形・提灯の欄干は大正の写真の姿なので、入れていない（人が曳く）。前は +z、足もとが原点。
 */
export function dashi({variant=0}={}) {
  const g = new THREE.Group();
  const cream = 0xe2cda0, dye = variant?0x20454f:0x82291e;
  const screen = variant?0x6e2926:0x232840;
  const edge = variant?0x446d71:0x483e56;
  // 彫り物の薄い板や象嵌。裏に板がある面は一枚で張る。
  function panel(m,c,...points) {
    const k=m.positions.length/3;
    for(const p of points) m.vertex(p,c);
    for(let i=2;i<points.length;i++) m.indices.push(k,k+i-1,k+i);
  }
  function disc(m,c,x,y,z,r,h=r,n=10) {
    panel(m,c,...Array.from({length:n},(_,j)=>[x+r*Math.cos(j*TAU/n),y+h*Math.sin(j*TAU/n),z]));
  }
  function bird(m,x,y,z,r) {
    for(const s of signs) {
      const pts=[[0,0],[0.26,0.49],[0.68,0.66],[1,0.58],[0.62,0.4],[0.31,0.03],[0,-0.19]];
      m.strip(cream,pts.slice(0,4).map(([u,v],j)=>[[x+s*u*r,y+v*r,z],[x+s*pts[6-j][0]*r,y+pts[6-j][1]*r,z+0.014]]));
    }
    disc(m,gold,x,y,z+0.017,r*0.16,r*0.29,7);
  }
  function wave(m,x,y,z,r,s,c) {
    const path=Array.from({length:11},(_,j)=>{
      const a=j*0.58-1.1, d=r*(1-0.074*j);
      return [x+s*d*Math.cos(a),y+d*Math.sin(a),z,r*(0.205-0.014*j)];
    });
    carving(m,c,path,4);
  }
  g.add(fmesh(m => {
    board(m,timber,0,1.155,0,2.7,0.18,4.5);
    for (let j=0;j<15;j++) board(m,j%2?0xa07143:0x996739,0,1.246,j*0.3-2.1,2.67,0.008,0.294);
    for (const s of signs) {
      m.rod(lacquer,[-1.32,0.5,s*1.5],[1.32,0.5,s*1.5],0.084,0.084,8);
      board(m,timber,s*0.91,0.83,0,0.193,0.65,4.2);
      // 縦縞の幕は車輪の内側。ひだの山と谷に濃淡を付ける。
      for (let j=0;j<13;j++) {
        const z = j*0.34-2.04;
        board(m,j%2?cream:dye,s*1.064,0.799,z,0.052,0.705+0.034*Math.sin(j*3),0.344);
        board(m,j%2?0xcbbda0:dye,s*1.089,0.807,z,0.024,0.68,0.046);
      }
      for (let j=-4;j<=4;j++) board(m,j%2?cream:dye,j*0.283,0.809,s*2.21,0.285,0.71,0.041);
      board(m,lacquer,0,1.147,s*2.218,2.69,0.09,0.054);
      board(m,gold,0,1.19,s*2.226,2.69,0.018,0.044);
      board(m,lacquer,s*1.318,1.157,0,0.06,0.098,4.49);
      board(m,gold,s*1.319,1.196,0,0.06,0.016,4.49);
      // 前の高欄
      for (let j=0;j<=6;j++) {
        const z = -0.43+j*0.433;
        const major = j%3===0;
        board(m,vermilion,s*1.273,1.544,z,0.07,major?0.72:0.41,0.07);
        if (major) m.loft(gold,[[1.831,0.061,0.061,s*1.273,z],[1.916,0.075,0.075,s*1.273,z],
          [1.998,0.008,0.008,s*1.273,z]],{count:7});
      }
      for (const h of [1.4,1.697,1.77]) board(m,h===1.77?lacquer:vermilion,s*1.273,h,0.869,0.086,0.064,2.69);
    }
    for (const h of [1.4,1.697,1.77]) board(m,h===1.77?lacquer:vermilion,0,h,2.17,2.57,0.064,0.085);
    for (let j=-3;j<=3;j++) board(m,vermilion,j*0.323,1.531,2.17,0.052,0.464,0.052);
    // 楽屋の板壁、格子と仕切り。欄間には雲を抜ける竜を浮き彫りにする。
    board(m,0x64432b,0,2.04,-1.355,2.49,1.56,1.689);
    for (const s of signs) {
      board(m,0x3a2b23,s*1.253,2.3,-1.36,0.042,0.72,1.57);
      for (let j=0;j<12;j++) board(m,timber,s*1.284,2.3,-2.088+j*0.131,0.06,0.703,0.042);
      for (const y of [1.352,1.939,2.656,2.793]) board(m,lacquer,s*1.266,y,-1.35,0.083,0.074,1.8);
      for (const z of [-2.174,-0.519]) board(m,vermilion,s*1.25,2.074,z,0.113,1.633,0.122);
      board(m,screen,s*0.59,1.961,-0.495,1.162,1.356,0.037);
      for (let i=0;i<4;i++) board(m,edge,s*(0.164+i*0.27),1.965,-0.469,0.059,1.296,0.026);
      board(m,0x52301a,0,2.791,s===1?-0.437:-2.17,2.578,0.319,0.09);
      // 欄間を受ける斗と肘木、柱脚の金具。側板は腰長押で仕切る。
      for(const z of [-2.14,-0.52]) {
        for(const [y,w,h,c] of [[1.39,0.17,0.085,gold],[2.61,0.22,0.064,timber],
          [2.69,0.31,0.083,0x996239],[2.78,0.41,0.07,timber]])
          board(m,c,s*1.238,y,z===-2.14?-2.25+w/2:z,0.184,h,w);
      }
      for(let j=0;j<6;j++) {
        const z=-2.02+j*0.26;
        board(m,j%2?0x956137:0x80512d,s*1.252,1.64,z,0.041,0.49,0.25);
        board(m,gold,s*1.3,1.94,z,0.014,0.039,0.042);
      }
      // 正面の引き幕。裾の霞と抜き紋。
      for(const h of [1.35,1.41,2.54]) board(m,h===1.41?gold:cream,s*0.59,h,-0.445,1.15,0.019,0.012);
      const cx=s*0.59;
      disc(m,cream,cx,2.041,-0.436,0.276,0.276,24);
      disc(m,screen,cx,2.041,-0.433,0.25,0.25,24);
      if(variant) bird(m,cx,2.007,-0.426,0.216);
      else for(let j=0;j<8;j++) {
        const a=j*TAU/8;
        disc(m,cream,cx+0.135*Math.cos(a),2.041+0.135*Math.sin(a),-0.425,0.057,0.057,8);
      }
      if(!variant) disc(m,gold,cx,2.041,-0.425,0.058);
      for(let j=0;j<6;j++) {
        const x=s*(0.09+j*0.18);
        m.strip(cream,Array.from({length:8},(_,i)=>{
          const a=i*Math.PI/7;
          return [[x+0.099*Math.cos(a),1.47+0.099*Math.sin(a),-0.433],
            [x+0.084*Math.cos(a),1.47+0.084*Math.sin(a),-0.433]];
        }));
      }
    }
    // 背面は框に納めた板戸と明かり取り。
    for(let j=-8;j<=8;j++) {
      const x=j*0.137;
      board(m,j%2?0x754624:0x895632,x,1.69,-2.204,0.131,0.706,0.022);
      board(m,timber,x,2.35,-2.218,0.034,0.591,0.032);
    }
    for(const y of [1.33,2.04,2.64]) board(m,lacquer,0,y,-2.22,2.53,0.078,0.054);
    for(const x of [-1.19,0,1.19]) board(m,vermilion,x,2.01,-2.225,0.085,1.38,0.043);
    for(const s of signs) for(const h of [1.47,1.92,2.71]) {
      board(m,gold,s*1.091,h,-2.234,0.185,0.059,0.02);
      disc(m,gold,s*0.115,h,-2.242,0.034);
    }
    // 唐破風と切妻。屋根板の面をつないで妻の隙間をふさぐ。
    const profile=x=>variant?3.52-0.52*Math.abs(x)+0.092*x*x:2.959+0.55*Math.exp(-3*x*x)+0.12*(x/1.34)**6;
    const xs=Array.from({length:25},(_,i)=>(i-12)*0.107);
    for(const z of [-2.178,-0.33]) {
      m.strip(0x643819,xs.map(x=>[[x,2.81,z],[x,profile(x),z]]));
      for(const h of [0,0.058]) carving(m,h?gold:lacquer,xs.map(x=>[x,profile(x)+h,z,h?0.017:0.063]),5);
      for(const s of signs) {
        const x=s*0.39;
        board(m,timber,x,3.014,z,0.05,0.31,0.092);
        board(m,gold,x,2.971,z,0.083,0.049,0.103);
      }
    }
    for(let j=1;j<xs.length;j++) {
      const l=xs[j-1],r=xs[j],a=profile(l),b=profile(r);
      panel(m,j%2?0x342e28:0x453a2d,[l,a,-2.18],[l,a,-0.33],[r,b,-0.33],[r,b,-2.18]);
      if(j%2===0) board(m,lacquer,r,b,-1.255,0.024,0.036,1.854);
    }
    board(m,lacquer,0,3.575,-1.255,0.158,0.118,1.914);
    for(const z of [-2.217,-0.282]) {
      const side=z<-1?-1:1;
      disc(m,lacquer,0,3.575,z,0.119,0.114,14);
      disc(m,gold,0,3.575,z+side*0.013,0.072);
      disc(m,timber,0,3.575,z+side*0.017,0.04);
    }
    // 軒を支える桁と短い垂木。妻と側壁の間も板でふさぐ。
    for(const s of signs) {
      const h=profile(1.255);
      board(m,0x52341e,s*1.241,(h+2.8)/2,-1.265,0.076,h-2.8,1.845);
      board(m,timber,s*1.28,h-0.034,-1.255,0.09,0.072,1.881);
      for(let i=0;i<8;i++) {
        board(m,0xa07343,s*1.307,h-0.092,-2.075+i*0.231,0.074,0.067,0.069);
      }
      for(let j=0;j<3;j++) {
        const x=s*(0.367+j*0.313);
        board(m,0x59321c,x,2.793,-0.385,0.124,0.151,0.092);
      }
    }
    if(variant) {
      // 塚場町は波頭の上を飛ぶ千鳥の見立て。
      for(const s of signs) {
        for(let j=0;j<4;j++) {
          const x=s*(0.153+j*0.294);
          wave(m,x,2.788,-0.344,0.144,s,j%2?gold:0xba7432);
          wave(m,x,2.788,-2.223,0.119,-s,0x976c39);
          if(j%2) bird(m,x,2.88,-0.28,0.14);
        }
        // 波間に白い飛沫、千鳥の足元に短い波の筋。
        for(let i=0;i<9;i++) {
          const x=0.12+i*0.125;
          disc(m,cream,s*x,2.731+0.044*Math.sin(20*x),-0.308,0.017,0.013,6);
        }
        carving(m,0xb47e43,Array.from({length:16},(_,i)=>{
          const x=0.02+0.079*i;
          return [s*x,2.692+0.038*Math.sin(20*x),-0.321,0.018];
        }),5);
        bird(m,s*0.182,3.074+(s>0?0.074:0),-0.273,0.193);
      }
    } else {
      // 目車町は竜の首から波の間へ鱗を重ね、前脚を張り出す。
      for (const s of signs) {
        for(let j=0;j<3;j++) wave(m,s*(0.54+0.295*j),2.804,-0.35,0.129,s,0xc18c49);
        carving(m,0x9e5f2b,[[0,3.022,-0.245,0.081],[s*0.32,2.786,-0.275,0.088],
          [s*0.53,2.773,-0.26,0.072],[s*0.82,2.91,-0.291,0.049],[s*1.15,2.72,-0.346,0.006]],7);
        for(let j=0;j<8;j++) {
          const x=0.21+j*0.082, y=2.78+Math.max(0,0.32-x)*0.73+Math.max(0,x-0.53)*0.47;
          const z=-0.168-j*0.008;
          m.rod(j%2?0xbd8645:0x94562b,[s*x,y,-0.298],[s*x,y,z],0.053,0.043,5);
          disc(m,gold,s*x,y,z+0.001,0.026,0.012,6);
        }
        carving(m,timber,[[s*0.22,2.888,-0.25,0.048],[s*0.42,2.927,-0.207,0.043],[s*0.55,2.837,-0.161,0.038]]);
        for(let j=-1;j<=1;j++) m.rod(gold,[s*0.54,2.838,-0.16],[s*(0.61+j*0.047),2.754,-0.113],0.017,0.002,4);
        m.rod(gold,[s*0.065,3.037,-0.211],[s*0.192,3.227,-0.25],0.036,0.004,5);
        m.rod(gold,[s*0.127,3.121,-0.221],[s*0.231,3.14,-0.24],0.019,0.003,4);
        carving(m,0xc2843a,[[s*0.03,3.037,-0.074,0.029],[s*0.121,3.076,-0.119,0.042],[s*0.24,3.052,-0.27,0.004]]);
        m.rod(0x75431f,[s*0.091,3.016,-0.171],[s*0.091,3.016,-0.085],0.05,0.037,6);
        disc(m,cream,s*0.091,3.016,-0.082,0.029);
        disc(m,lacquer,s*0.086,3.014,-0.079,0.014);
        carving(m,gold,[[s*0.074,2.927,-0.052,0.014],[s*0.23,2.844,-0.118,0.012],[s*0.33,2.89,-0.19,0.004]],4);
      }
      m.oval(0x965923,0,2.997,-0.201,0.144,0.141,0.113,9);
      m.oval(0x593524,0,2.862,-0.127,0.113,0.034,0.075,7);
      m.oval(0xc0833d,0,2.922,-0.123,0.114,0.05,0.092,8);
      for(const s of signs) disc(m,lacquer,s*0.056,2.934,-0.035,0.017,0.012);
      // 背面の妻に沓を掲げる人物。
      m.loft(0xad7138,[[2.71,0.204,0.03,0,-2.214],[2.851,0.089,0.032,0,-2.211],[3.023,0.119,0.031,0,-2.209]],{count:8});
      disc(m,cream,0,3.079,-2.232,0.074,0.09);
      for(const s of signs) {
        disc(m,lacquer,s*0.031,3.089,-2.233,0.013,0.006,5);
        board(m,0x592d1d,s*0.257,3.199,-2.211,0.033,0.039,0.055);
      }
      disc(m,lacquer,0,3.159,-2.234,0.086,0.039);
      for(const s of signs) {
        m.rod(gold,[s*0.073,2.97,-2.205],[s*0.213,3.14,-2.209],0.046,0.027,5);
        board(m,0x40241a,s*0.22,3.174,-2.214,0.143,0.049,0.064);
      }
    }

  }));
  g.children[0].material.side=THREE.DoubleSide;
  const wheels = [];
  for (const s of signs) for (const z of [-1.5,1.5]) {
    const wheel = fmesh(m => {
      m.rod(lacquer,[-0.084,0,0],[0.084,0,0],0.5,0.5,20);
      m.rod(timber,[-0.09,0,0],[0.09,0,0],0.448,0.448,16);
      for (let i=0;i<10;i++) {
        const a=i*TAU/10;
        m.rod(0x906038,[s*0.092,0,0],[s*0.092,0.434*Math.sin(a),0.434*Math.cos(a)],0.037,0.024,4);
      }
      m.rod(lacquer,[-0.124,0,0],[0.124,0,0],0.131,0.131,10);
      m.rod(gold,[-0.135,0,0],[0.135,0,0],0.073,0.073,8);
    });
    wheel.position.set(s*1.214,0.5,z);
    wheels.push(wheel);
    g.add(wheel);
  }
  Object.assign(g.userData,{ wheels, grips:[], deckY:1.25, towPoint:new THREE.Vector3(0,0.9,2.25) });
  return g;
}

export function kasaboko(c1) {
  const g = new THREE.Group();
  g.userData.grips = stickGrips(1.27,0.81,true);
  const blue = (c1 & 255) > (c1 >> 16);
  g.add(fmesh(m => {
    m.rod(timber,[0,0,0],[0,3.78,0],0.043,0.034,9);
    m.loft(c1,[[3.077,0.899,0.899,0,0,0.62],[3.14,0.9,0.9],[3.385,0.564,0.564],[3.524,0.152,0.152]],{count:20});
    for (let i=0;i<20;i++) {
      const a=i*TAU/20, x=Math.sin(a), z=Math.cos(a);
      carving(m,0xc1965b,[[0,3.579,0,0.013],[0.57*x,3.393,0.57*z,0.01],[0.901*x,3.137,0.901*z,0.012]],4);
      m.rod(0x805927,[0,2.868,0],[0.864*x,3.104,0.864*z],0.009,0.01,4);
    }
    for (const y of [2.88,3.55]) m.rod(gold,[0,y-0.05,0],[0,y+0.05,0],0.091,0.071,10);
    // 出しは薄と月、または剣を見立てたもの。
    if (blue) {
      m.loft(0xd7d3bf,[[3.676,0.072,0.044],[4.025,0.048,0.026],[4.165,0.002,0.002]],{count:4});
      board(m,gold,0,3.715,0,0.38,0.055,0.104);
    } else {
      m.rod(gold,[0,3.864,-0.026],[0,3.864,0.026],0.201,0.201,20);
      for (let i=-3;i<=3;i++) {
        const x=i*0.098;
        carving(m,0x9f8744,[[0,3.557,0.068,0.009],[x,3.84,0.066,0.012],
          [1.3*x,3.949-0.025*Math.abs(i),0.067,0.031],[1.59*x,4.013-0.032*Math.abs(i),0.068,0.002]],4);
      }
    }
  }));
  g.userData.fringe = hinge(g,0,3.115,0,fmesh(m => {
    for (let i=0;i<20;i++) {
      const start=m.positions.length;
      const color=i%2?0xeee2c4:c1;
      m.loft(color,[[-0.324,0.091,0.014,0,0.889],[-0.232,0.129,0.023,0,0.889],
        [0,0.14,0.022,0,0.872]],{count:4});
      m.rod(gold,[0,-0.263,0.891],[0,-0.343,0.891],0.022,0.013,4);
      if (!(i%5)) {
        board(m,color,0,-0.567,0.843,0.136,0.666,0.019);
        board(m,gold,0,-0.822,0.855,0.14,0.045,0.018);
      }
      const a=i*TAU/20;
      m.transform(start,(x,y,z)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)]);
    }
  }));
  return g;
}

// ---------------------------------------------------------------- 第 0 段の景（legend.js）の造形
/** 青梅天神の梅（芽 sproutG と若木 tree）。tree は足もとが原点・幹の高さ 1 m（呼び手が trunk.scale.y で育てる）・crown が枝と花。flowers[i] = {f, x, y, z, lag} は、呼び手が scale と visible で咲かせる。 */
export function makeUmeTree() {
  const sproutG = new THREE.Group();
  sproutG.add(fmesh(m => {
    carving(m,0x567335,[[0,0,0,0.014],[0.018,0.154,0,0.012],[0,0.282,0,0.009]]);
    for (const s of signs) carving(m,0x86a645,[[0,0.238,0,0.003],[s*0.064,0.271,0.019,0.038],[s*0.133,0.285,0.022,0.001]],5);
    m.oval(0xabc45d,0,0.295,0,0.016,0.032,0.015,6);
  }));
  const tree = new THREE.Group(), crown = new THREE.Group();
  const trunk = fmesh(m => m.loft(0x594030,[[0,0.106,0.104],[0.114,0.079,0.083,-0.022],
    [0.37,0.065,0.067,0.058],[0.61,0.053,0.054],[0.824,0.041,0.044,-0.043],[1,0.022,0.022,0.032]],{count:12,pleats:0.08}));
  tree.add(trunk,crown);
  const flowers=[], branches=[];
  const petals = [blossom(0xfff4ec,0.196),blossom(0xec8da1,0.173),blossom(0xffd4d8,0.18)];
  for (let i=0;i<5;i++) {
    const a=i*TAU/5+0.4;
    const b=fmesh(m => {
      const point = (radius,h,turn=0) => [radius*Math.cos(a+turn),h,radius*Math.sin(a+turn)];
      const base=point(0.41,0.42+0.09*Math.cos(a),-0.19);
      carving(m,0x523524,[[0,0,0,0.046],[...point(0.19,0.232),0.042],[...base,0.034],
        [...point(0.58,0.543),0.027],[...point(0.74,0.85),0.016],[...point(0.76,1.15),0.004]]);
      for (let j=0;j<7;j++) {
        const turn=(j-3)*0.181;
        const tip=point(0.893+0.168*Math.sin(j*5+i),0.794+0.493*((j*0.39+i*0.47)%1),turn);
        const fork=point(0.592,0.615,turn*0.87);
        carving(m,0x684330,[[...base,0.019],[...fork,0.014],[...tip,0.004]],5);
        m.oval(0xb2465b,...tip,0.023,0.031,0.023,5);
        for (const t of [0.387,0.874]) {
          const [x,y,z]=tip.map((v,k)=>fork[k]*(1-t)+v*t);
          const f=petals[flowers.length%3].clone();
          f.rotation.set(1.21*Math.sin(a+j),i+turn,1.33*Math.cos(a+t));
          flowers.push({f,x,y,z,lag:((flowers.length*0.131)%1)*0.6});
          crown.add(f);
        }
      }
    });
    crown.add(b);
    branches.push({b,a});
  }
  return {sproutG,tree,trunk,crown,branches,flowers};
}

function stickGrips(right,left,upright=false) {
  return [right,left].map((t,i)=>({
    name:i?'left':'right',hold:'fist',
    p:upright?new THREE.Vector3(0,t,0):new THREE.Vector3(0,0,t),
    axis:upright?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1),
  }));
}

/** 平鍬。手もとの木口から +z へ。刃先は下向きで手もとに寄る。 */
export function makeHoe() {
  const group = new THREE.Group();
  group.userData.grips = stickGrips(0.12,0.62);
  group.add(fmesh(m => {
    carving(m, 0xa37649, [[0,0,0,0.019],[0,0,0.035,0.021],[0,0,0.65,0.017],
      [0,0,1.21,0.022],[0,0,1.30,0.025],[0,0,1.32,0.022]], 10);
    const from = m.positions.length;
    m.loft(0x79502f, [[-0.147,0.065,0.012],[-0.07,0.059,0.022],[0,0.048,0.033],[0.045,0.042,0.026]], {count:10});
    for (const y of [-0.054,0.027]) board(m,0x423934,0,y,0,0.099,0.013,0.061);
    // 鍛えた鉄板の両端をわずかに反らせ、研いだ先だけを明るくする。
    for (const [lo,hi,c] of [[-0.251,-0.115,0x474440],[-0.273,-0.251,0xa49e90]]) {
      const i = m.positions.length;
      board(m,c,0,(lo+hi)/2,0,0.14,hi-lo,0.019);
      m.transform(i,(x,y,z)=>[x*(1+y*0.23),y,z*Math.min(1,0.09+(y+0.273)*23)]);
    }
    const a = 25*Math.PI/180;
    m.transform(from,(x,y,z)=>[x,y*Math.cos(a)-z*Math.sin(a),1.27+y*Math.sin(a)+z*Math.cos(a)]);
  }));
  return group;
}

function propRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** 掘り口は原点。既存の地面のすぐ上に底を置き、内壁と掘り返した土で深さを見せる。 */
export function makeDigSite({radius = 0.9, seed = 0} = {}) {
  const group = new THREE.Group(), random = propRandom(seed);
  const floor = 0.014;
  group.userData.pit = {center:new THREE.Vector3(0,floor,0), radius:radius*0.68, depth:0.18*radius};
  const pit = fmesh(m => {
    const n = 33;
    const edge = Array.from({length:n}, () => 0.94+random()*0.12);
    const center = m.vertex([0,0,0],0x20130e);
    for (const [r,y,c] of [[0.69,0,0x261811],[0.78,0.065,0x462b1b],[0.87,0.16,0x63432d],
      [0.93,0.18,0x906542],[1.08,0.083,0x6b492e],[1.22,-0.017,0x765638]]) {
      for (let i=0;i<n;i++) {
        const a = TAU*i/n, d = edge[i]*r*radius;
        const p = m.vertex([d*Math.cos(a),y*radius*(0.76+random()*0.44),d*Math.sin(a)],c,0.54+random()*0.58);
        const q = i===n-1?p+1-n:p+1;
        if (p<=n) m.indices.push(center,q,p);
        else m.indices.push(p-n,q-n,p,p,q-n,q);
      }
    }
  });
  pit.position.y = floor;
  group.add(pit);
  const piles = [];
  // 土くれを層ごとにずらし、片側に積み上げる。
  for (let layer=0;layer<4;layer++) {
    const pile = fmesh(m => {
      for (let i=0;i<28;i++) {
        const scattered = i<9, a = scattered?random()*TAU:Math.PI+(random()-0.5)*(1.38-layer*0.22);
        const d = scattered?1.09+random()*0.85:1.15+random()*0.55;
        const x = d*Math.cos(a), z = d*Math.sin(a);
        const w = scattered?0.02+random()*0.071:0.16+random()*0.145;
        const h = w*(0.47+random()*0.56)+(scattered?0:0.056*layer);
        const c = [0x563922,0x775238,0x865e3e,0x69452a][(random()*4)|0];
        const start = m.positions.length;
        m.loft(c,[[-0.025,w,w*0.79,x,z,0.56],[h*0.45,w*0.78,w*0.67,x,z,0.85],
          [h,w*0.38,w*0.31,x-w*0.18,z,1.15]],{count:5});
        m.transform(start,(u,v,t)=>[(u+(random()-0.5)*w*0.36)*radius,(v<0?v:v+random()*w*0.23)*radius,(t+(random()-0.5)*w*0.4)*radius]);
      }
    });
    group.add(pile);
    piles.push(pile);
  }
  function set(k) {
    k = THREE.MathUtils.clamp(k,0,1);
    group.visible = k>0;
    pit.scale.set(Math.sqrt(k),k,Math.sqrt(k));
    piles.forEach((p,i)=>{
      const f = THREE.MathUtils.smoothstep(k,i*0.19,0.43+i*0.19);
      p.visible = f>0;
      p.scale.set(Math.sqrt(k),f,Math.sqrt(k));
    });
  }
  set(0);
  return {group,set};
}

/** 水面を原点に一度の飛沫を再生。時刻は演出側のミリ秒。 */
export function makeSplash({size = 1, seed = 0} = {}) {
  const group = new THREE.Group(), random = propRandom(seed);
  group.scale.setScalar(size);
  const foam = new THREE.MeshBasicMaterial({color:0xe4f6f5,transparent:true,opacity:0.87,depthWrite:false});
  const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),foam,24);
  drops.frustumCulled = false;
  const paths = Array.from({length:drops.count},(_,i)=>{
    const a = TAU*(i+random())/drops.count;
    return [Math.sin(a),Math.cos(a),0.45+random()*1.12,2+random()*2.8,0.014+random()*0.026];
  });
  // 水膜の根はつながり、上縁は不揃いの房に割れる。
  const sheet = fmesh(m=>{
    for (let i=0;i<12;i++) {
      const a = TAU*i/12, h = 0.27+random()*0.53;
      const point = (da,r,y,c)=>m.vertex([r*Math.sin(a+da),y,r*Math.cos(a+da)],c);
      const k=point(-0.27,0.21,0,0x709da1);
      point(0.27,0.21,0,0x709da1);
      point(-0.23,0.41,h*0.56,0xc5e4e3);
      point(0.2,0.44,h*0.38,0xb8dddc);
      point(0.12,0.62,h,0xffffff);
      m.indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
    }
  });
  Object.assign(sheet.material,{side:THREE.DoubleSide,transparent:true,depthWrite:false});
  sheet.castShadow=false;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.964,1,24).rotateX(-Math.PI/2),foam.clone());
  ring.position.y=0.016;
  group.add(sheet,drops,ring);
  const particle = new THREE.Object3D();
  let start = Infinity;
  function set(ms) {
    const t = (ms-start)/(1000*Math.sqrt(size));
    group.visible = t>=0 && t<1.27;
    if (!group.visible) return;
    const r=0.17+1.29*t;
    ring.scale.setScalar(r);
    ring.material.opacity=0.83*(1-t/1.27);
    sheet.visible=t<0.58;
    sheet.scale.set(0.62+t,Math.max(0.001,Math.sin(t*Math.PI/0.58)),0.62+t);
    sheet.material.opacity=0.81*Math.max(0,1-t/0.58);
    let n=0;
    for (const [x,z,v,u,w] of paths) {
      const y = t*(u-4.905*t);
      if (y<=0) continue;
      particle.position.set(x*(0.18+v*t),y,z*(0.18+v*t));
      particle.scale.set(w,w*(1+Math.abs(u-9.81*t)*0.46),w);
      particle.updateMatrix();
      drops.setMatrixAt(n++,particle.matrix);
    }
    drops.count=n;
    drops.instanceMatrix.needsUpdate=true;
  }
  group.visible=false;
  return {group,burst(t0) { start=t0; set(t0); },set};
}

/** 握りを原点に +z が切っ先。反りの内側は +y。 */
export function makeKatana() {
  const group = new THREE.Group();
  group.userData.grips = stickGrips(0.046,-0.084);
  group.userData.grip = new THREE.Vector3();
  group.add(fmesh(m=>{
    carving(m,0x262126,[[0,0,-0.14,0.018],[0,0,0.095,0.016]],8);
    for (let i=0;i<8;i++) {
      const z = -0.136+i*0.031;
      carving(m,i?0x716045:gold,[[0,0,z,0.019],[0,0,z+0.009,0.019]],6);
    }
    carving(m,0x43382b,[[0,0,0.092,0.047],[0,0,0.102,0.047]],12);
    board(m,gold,0,0,0.119,0.019,0.037,0.034);
    for (const s of signs) {
      const spine = [], edge = [];
      for (let i=0;i<=6;i++) {
        const t=i/6,z=0.13+0.63*t,y=0.052*t*t;
        const ridge=[s*0.005*(1-t**6),y,z];
        spine.push([ridge,[0,y+0.014*(1-t**6),z]]);
        edge.push([[0,y-0.021*(1-t**6),z],ridge]);
      }
      for (const [strip,c] of [[spine,0x818a94],[edge,0xe3e8e9]]) m.strip(c,s>0?strip.reverse():strip);
    }
  }));
  return group;
}

/** 槍。握りから石突きまで 0.75 m、穂先まで 1.95 m。 */
export function makeYari() {
  const group = new THREE.Group();
  group.userData.grips = stickGrips(-0.24,0.41);
  group.userData.grip = new THREE.Vector3();
  group.add(fmesh(m=>{
    carving(m,0x52332a,[[0,0,-0.75,0.018],[0,0,1.68,0.014]],8);
    for (const z of [-0.75,1.47,1.56,1.63])
      carving(m,0x28282a,[[0,0,z,0.02],[0,0,z+0.047,0.019]],8);
    carving(m,gold,[[0,0,1.66,0.021],[0,0,1.68,0.021]],8);
    carving(m,0xb9c4cc,[[0,0,1.68,0.012],[0,0,1.73,0.036],[0,0,1.95,0.001]],4);
  }));
  return group;
}

// 人のメッシュ上で、同じ部位の離れた三点を選び、その向きと移動を別の部品へ写す。
// yRange ([minY, maxY]) を渡すと、その高さ帯（すね等）の頂点だけで組む。
function partTracker(geometry, name, side, yRange = null) {
  const {parts} = geometry.userData;
  const j = parts.findIndex(p=>p.name===name && p.side===side);
  if (j<0) return null;
  const pos = geometry.attributes.position;
  const start = parts[j].start/3, end = (parts[j+1]?.start/3)||pos.count;
  const indices = [];
  for (let i=start;i<end;i++) {
    if (!yRange || (pos.getY(i)>=yRange[0] && pos.getY(i)<=yRange[1])) indices.push(i);
  }
  if (indices.length < 3) {
    indices.length = 0;
    for (let i=start;i<end;i++) indices.push(i);
  }
  const first = indices[0];
  const origin=new THREE.Vector3(), u=new THREE.Vector3(), v=new THREE.Vector3(), w=new THREE.Vector3();
  origin.fromBufferAttribute(pos,first);
  function farthest(area) {
    let best=first, score=0;
    for (let k=1;k<indices.length;k++) {
      const i = indices[k];
      v.fromBufferAttribute(pos,i).sub(origin);
      const d = area?v.cross(u).lengthSq():v.lengthSq();
      if (d>score) { best=i; score=d; }
    }
    return best;
  }
  const second=farthest(false);
  u.fromBufferAttribute(pos,second).sub(origin);
  const third=farthest(true);
  function frame(matrix) {
    origin.fromBufferAttribute(pos,first);
    u.fromBufferAttribute(pos,second).sub(origin).normalize();
    v.fromBufferAttribute(pos,third).sub(origin);
    w.crossVectors(u,v).normalize();
    v.crossVectors(w,u);
    return matrix.makeBasis(u,v,w).setPosition(origin);
  }
  const inverse=frame(new THREE.Matrix4()).invert();
  return out=>frame(out).multiply(inverse);
}

export function armorMount(geometry, name, side, mesh, yRange = null) {
  const track = partTracker(geometry, name, side, yRange);
  if (!track) return null;
  mesh.matrixAutoUpdate=false;
  return ()=>{
    track(mesh.matrix);
    mesh.matrixWorldNeedsUpdate=true;
  };
}

// 人のメッシュから横幅の体格比（figure.js の build）を逆算する。
function figureBuild(geometry, spec) {
  const {parts} = geometry.userData;
  const pos = geometry.attributes.position;
  const k = spec.h;
  const leg = parts.findIndex(p=>p.name==='leg' && p.side===1);
  if (leg >= 0) {
    const start = parts[leg].start/3, end = (parts[leg+1]?.start/3)||pos.count;
    let sum = 0, n = 0;
    for (let i=start;i<end;i++) {
      const y = pos.getY(i)/k;
      if (y >= 0.14 && y <= 0.45) { sum += pos.getX(i); n++; }
    }
    const base = spec.wideObi ? 0.064 : 0.099;
    if (n > 0) return THREE.MathUtils.clamp(sum/(n*k*base), 0.85, 1.15);
  }
  return 1;
}

/**
 * 獅子頭を先頭の townFigure（detail: true / false 両対応）にかぶせて追従させる。
 * 両腕も獅子頭の内側下縁を支える姿勢へ持ち上げ、胴の動き（歩き・かがみ）に合わせる。
 * 返り値:
 * - group: 人の頭に追従する土台グループ（figure.group の子）
 * - lion: lionHead(variant) 本体（userData.jaw / brows / ears / pupils / rim はそのまま）
 * - rim: 幕の先頭を結ぶ後ろ縁の Object3D（lion.userData.rim と同じ）
 * - update({ jaw, turn, nod, roll }):
 *     jaw:  口の開き（0 = 閉じ、1 = 最大開き -0.55 rad）
 *     turn: 左右の首振り（rad。正で左 +x、負で右 -x）
 *     nod:  うなずき・あおり（rad。正で下向き、負で上向き）
 *     roll: 首のかしげ（rad。正で右傾き、負で左傾き）
 * - recommendedPose: 歩きながら支えるときのおすすめ set() 引数（{ stride: 1, bow: 0.5 }）
 */
export function wearLionHead(figure, { variant = 0 } = {}) {
  const k = figure.spec.h;
  const geo = figure.mesh.geometry;
  const lion = lionHead(variant);
  // 腕の動く人（rigFigure）が、獅子頭の下の縁を両手で支えて操るための握り位置（lion の局所座標）
  lion.userData.grips = [
    { name: 'right', p: new THREE.Vector3(-0.34, -0.25, 0.08), axis: new THREE.Vector3(0, 0.25, 1).normalize(), hold: 'fist' },
    { name: 'left', p: new THREE.Vector3(0.34, -0.25, 0.08), axis: new THREE.Vector3(0, 0.25, 1).normalize(), hold: 'fist' },
  ];
  const mount = new THREE.Group();
  mount.name = 'lionMount';
  const pivot = new THREE.Group();
  pivot.name = 'lionPivot';
  pivot.rotation.order = 'YXZ';
  // 支点を人の頭の中央に置き、首振り・うなずきでも人の頭が外へ飛び出さないようにする。
  pivot.position.set(0, 1.495 * k, 0.03 * k);
  lion.position.set(0, 0, 0.06 * k);
  pivot.add(lion);
  mount.add(pivot);
  figure.group.add(mount);

  const followHead = armorMount(geo, 'head', 0, mount) || armorMount(geo, 'body', 0, mount);
  const trackBody = partTracker(geo, 'body', 0);

  // 両腕を肩から前に出し、肘を曲げて獅子頭の底の縁を中から支える形を静止姿勢から作っておく。
  const posAttr = geo.attributes.position;
  const armParts = [];
  const { parts } = geo.userData;
  for (let j = 0; j < parts.length; j++) {
    const p = parts[j];
    if (p.name !== 'arm' && p.name !== 'folded') continue;
    const start = p.start / 3, end = (parts[j + 1]?.start / 3) || posAttr.count;
    const held = new Float32Array((end - start) * 3);
    const s = p.side || 1;
    const yS = 1.19 * k, zS = 0;
    const yE = 0.964 * k, zE = 0.048 * k;
    const thS = -0.44, csS = Math.cos(thS), snS = Math.sin(thS);
    const thE = -2.22;
    for (let i = start; i < end; i++) {
      let x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      // 肘より先の腕と手を滑らかに上へ折り曲げ、顎の蝶番の後ろ側で獅子頭を中から支える。
      const bendW = THREE.MathUtils.smoothstep((z - zE) + Math.max(0, 0.88 * k - y) * 0.7, 0.025 * k, 0.13 * k);
      if (bendW > 0) {
        const a = thE * bendW, ca = Math.cos(a), sa = Math.sin(a);
        const dy = y - yE, dz = z - zE;
        y = yE + dy * ca - dz * sa;
        z = zE + dy * sa + dz * ca;
        // 手先を少し内側へ寄せ、獅子頭の頬の内側に収める。
        x -= s * 0.045 * k * bendW;
      }
      // 肩から腕全体を前方へ持ち上げる。
      const dyS = y - yS, dzS = z - zS;
      y = yS + dyS * csS - dzS * snS;
      z = zS + dyS * snS + dzS * csS;
      const o = (i - start) * 3;
      held[o] = x; held[o + 1] = y; held[o + 2] = z;
    }
    armParts.push({ start, end, held });
  }

  const bodyMat = new THREE.Matrix4();
  const tmp = new THREE.Vector3();
  function syncArms() {
    if (!armParts.length || !trackBody) return;
    trackBody(bodyMat);
    for (const { start, end, held } of armParts) {
      for (let i = start; i < end; i++) {
        const o = (i - start) * 3;
        tmp.set(held[o], held[o + 1], held[o + 2]).applyMatrix4(bodyMat);
        posAttr.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
    }
    posAttr.needsUpdate = true;
  }

  const origSet = figure.set.bind(figure);
  figure.set = motion => {
    origSet(motion);
    if (followHead) followHead();
    syncArms();
  };
  if (followHead) followHead();
  syncArms();

  function update({ jaw = 0, turn = 0, nod = 0, roll = 0 } = {}) {
    const j = THREE.MathUtils.clamp(jaw, 0, 1);
    lion.userData.jaw.rotation.x = -0.55 * j;
    pivot.rotation.set(nod, turn, roll, 'YXZ');
    mount.updateMatrixWorld(true);
  }
  update();

  return {
    group: mount,
    lion,
    rim: lion.userData.rim,
    update,
    recommendedPose: { stride: 1, bow: 0.5 },
  };
}

let shishiClothTex = null;
// 祭りの獅子幕の染め抜き柄（DataTexture: Node の試験でも canvas なしで動く）。
// 横方向 u（0〜1）は左裾 → 背筋（0.5）→ 右裾。縦方向 v は背に沿う繰り返し（約 1.15 m で 1 模様）。
function makeShishiClothTexture() {
  if (shishiClothTex) return shishiClothTex;
  const W = 512, H = 512;
  const data = new Uint8Array(W * H * 4);
  const toLin = hex => [16, 8, 0].map(sh => {
    const c = ((hex >> sh) & 255) / 255;
    return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255;
  });
  // 獅子頭の黒・朱に合う落ち着いた濃紺＋生成りの染め抜き＋浅葱の差し色＋裾の細い朱筋
  const indigo = toLin(0x18253f);
  const ecru = toLin(0xd9ceb4);
  const slate = toLin(0x466686);
  const verm = toLin(0x8e3529);

  // 型染めらしい輪郭のくっきりした距離評価
  const smoothBand = (d, r, feather = 0.0045) => 1 - THREE.MathUtils.smoothstep(d, r - feather, r + feather);
  const spiralHit = (x, y, cx, cy, rMax, dir, phase) => {
    const dx = x - cx, dy = y - cy;
    const r = Math.hypot(dx, dy);
    if (r > rMax + 0.018) return 0;
    const ang = Math.atan2(dy, dx * dir) + phase;
    let best = 9;
    for (let k = -1; k <= 2; k++) {
      const a = ang + k * TAU;
      if (a < 0.25 || a > 2.25 * TAU) continue;
      const targetR = (a / (2.25 * TAU)) * rMax;
      best = Math.min(best, Math.abs(r - targetR));
    }
    const lineW = 0.0082 * (0.45 + 0.55 * (r / Math.max(0.01, rMax)));
    return smoothBand(best, lineW, 0.0038);
  };
  const leafHit = (x, y, cx, cy, ang, len, wid) => {
    const dx = x - cx, dy = y - cy;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    if (u < -0.01 || u > len + 0.01) return 0;
    const t = THREE.MathUtils.clamp(u / len, 0, 1);
    const half = wid * Math.sin(Math.PI * Math.pow(t, 0.72));
    return smoothBand(Math.abs(v), half, 0.0035);
  };

  for (let py = 0; py < H; py++) {
    const v = py / H; // 0..1 長さ方向 1 周期
    for (let px = 0; px < W; px++) {
      const u = px / W; // 0 = 左裾, 0.5 = 背筋, 1 = 右裾
      const edge = Math.min(u, 1 - u); // 裾からの距離 0..0.5
      const fromSpine = Math.abs(u - 0.5); // 背筋からの距離 0..0.5
      // 木綿の織り目と藍染めの自然なむら
      const weave = 0.94 + 0.045 * Math.sin(px * 1.57) * Math.sin(py * 1.57)
        + 0.03 * Math.sin(u * 19 + v * 13) + 0.02 * Math.cos(u * 31 - v * 23);

      let r = indigo[0] * weave, g = indigo[1] * weave, b = indigo[2] * weave;
      const mix = (col, a) => {
        if (a <= 0) return;
        const t = Math.min(1, a);
        r += (col[0] - r) * t;
        g += (col[1] - g) * t;
        b += (col[2] - b) * t;
      };

      // 1) 裾の子持ち縞（生成りの太帯・細筋と、獅子頭の朱を呼ぶ落ち着いた朱筋）
      if (edge < 0.125) {
        const band1 = smoothBand(Math.abs(edge - 0.056), 0.012, 0.003);
        const band2 = smoothBand(Math.abs(edge - 0.024), 0.0045, 0.0025);
        const band3 = smoothBand(Math.abs(edge - 0.094), 0.0038, 0.0025);
        const redLine = smoothBand(Math.abs(edge - 0.079), 0.0052, 0.0025);
        mix(ecru, Math.max(band1, band2, band3) * 0.92);
        mix(verm, redLine * 0.88);
      }

      // 2) 背筋の二本筋と巴風の円紋（0.5 周期ごと）
      if (fromSpine < 0.088) {
        const spineLine = smoothBand(Math.abs(fromSpine - 0.070), 0.0034, 0.0022);
        const spineLine2 = smoothBand(Math.abs(fromSpine - 0.060), 0.0020, 0.0018);
        mix(slate, Math.max(spineLine, spineLine2 * 0.7) * 0.85);
        const dv = ((v + 0.25) % 0.5) - 0.25;
        const dr = Math.hypot(fromSpine, dv * 0.42);
        const outerRing = smoothBand(Math.abs(dr - 0.044), 0.0040, 0.0024);
        const innerRing = smoothBand(Math.abs(dr - 0.036), 0.0020, 0.0020);
        const innerDot = smoothBand(dr, 0.0095, 0.0025);
        const th = Math.atan2(dv * 0.42, u - 0.5);
        const comma = smoothBand(Math.abs(dr - 0.022), 0.0055, 0.0024) * (0.5 + 0.5 * Math.cos(th * 3 - dr * 42));
        mix(slate, innerRing * 0.65);
        mix(ecru, Math.max(outerRing * 0.88, comma * 0.82, innerDot * 0.72));
      }

      // 3) 両わきの唐草模様（繊細な S 字の蔓・大小の渦・添え葉）
      if (edge >= 0.105 && fromSpine >= 0.078) {
        const lx = (edge - 0.105) / 0.317; // 0..1 わき帯の幅方向
        const ly = v;
        const vineX = 0.5 + 0.21 * Math.sin(ly * TAU);
        const dVine = Math.abs(lx - vineX) * 0.32;
        let kara = smoothBand(dVine, 0.0075, 0.0032);
        const sx = lx * 0.32, sy = ly * 0.62;
        kara = Math.max(
          kara,
          spiralHit(sx, sy, 0.10, 0.155, 0.078, 1, 0.35),
          spiralHit(sx, sy, 0.225, 0.465, 0.078, -1, 0.35),
          spiralHit(sx, sy, 0.235, 0.15, 0.050, -1, 1.85),
          spiralHit(sx, sy, 0.09, 0.47, 0.050, 1, 1.85),
          leafHit(sx, sy, 0.15, 0.28, -0.55, 0.052, 0.015),
          leafHit(sx, sy, 0.17, 0.33, 2.55, 0.052, 0.015),
          leafHit(sx, sy, 0.16, 0.03, 0.6, 0.048, 0.014),
          leafHit(sx, sy, 0.16, 0.59, -2.5, 0.048, 0.014),
        );
        const halo = smoothBand(dVine, 0.015, 0.007) * 0.32;
        mix(slate, halo);
        mix(ecru, kara * 0.88);
      }

      const idx = (py * W + px) * 4;
      data[idx] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
      data[idx + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
      data[idx + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  shishiClothTex = tex;
  return tex;
}

/**
 * 獅子舞の幕（人の背と頭の上にかぶさり、両わきへ垂れ、裾が地面から 0.75〜0.9 m で開く布）。
 * 返り値: { mesh, set(ridge, ms) }
 * - ridge: 背の線が通る世界座標の並び（先頭 = 獅子頭の後ろ縁、次 = 各人の頭〜肩の上、最後 = 尾の端）。
 *   各要素は { x, y, z, ground }（または Vector3 / [x, y, z, ground]）。ground 省略時は 0。
 * - ms: 経過ミリ秒（歩みに合わせた裾のゆれ・はためき）。
 */
export function makeShishiCloth({ men = 8, seed = 0 } = {}) {
  const COLS = 13; // 左裾(0) 〜 背筋(6) 〜 右裾(12)。下は開いている。
  const RINGS = Math.max(40, Math.min(85, men * 8 + 9)); // men=8 で 73×13 → 1,728 三角形（2,500 以下）
  const vCount = RINGS * COLS;
  const pos = new Float32Array(vCount * 3);
  const col = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = [];
  for (let i = 0; i < RINGS; i++) {
    const u = i / (RINGS - 1);
    for (let j = 0; j < COLS; j++) {
      const s = (j / (COLS - 1)) * 2 - 1; // -1..+1
      const a = Math.abs(s);
      const o2 = (i * COLS + j) * 2;
      uv[o2] = j / (COLS - 1);
      uv[o2 + 1] = u * Math.max(1, men * 0.92);
      // 背の上を明るく、垂れ下がる裾にわずかな陰影を乗せる
      const sh = 1.0 - 0.16 * a * a;
      const o3 = (i * COLS + j) * 3;
      col[o3] = sh; col[o3 + 1] = sh; col[o3 + 2] = sh;
      if (i < RINGS - 1 && j < COLS - 1) {
        const a0 = i * COLS + j, a1 = a0 + 1, b0 = a0 + COLS, b1 = b0 + 1;
        idx.push(a0, a1, b0, a1, b1, b0);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({
    map: makeShishiClothTexture(),
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const phase0 = seed * 1.731;
  const spineP = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const spineG = new Float32Array(RINGS);
  const spineSag = new Float32Array(RINGS);
  const tangents = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const rights = Array.from({ length: RINGS }, () => new THREE.Vector3());
  const T = new THREE.Vector3(), R = new THREE.Vector3(), prevR = new THREE.Vector3(1, 0, 0);

  function readPoint(pt) {
    if (Array.isArray(pt)) return { x: pt[0], y: pt[1], z: pt[2], ground: pt[3] ?? 0 };
    return { x: pt.x, y: pt.y, z: pt.z, ground: pt.ground ?? pt.gz ?? pt.groundY ?? 0 };
  }

  // Catmull-Rom 補間（1 成分）
  const catmull = (p0, p1, p2, p3, t) => {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };

  function set(ridge, ms = 0) {
    if (!ridge || ridge.length < 2) {
      mesh.visible = false;
      return;
    }
    // 同一点が連続しても破れないよう間引く
    const pts = [];
    for (const raw of ridge) {
      const p = readPoint(raw);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) continue;
      if (pts.length) {
        const q = pts[pts.length - 1];
        if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 1e-4) continue;
      }
      pts.push(p);
    }
    if (pts.length < 2) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    // 制御点間の弧長を測り、等間隔に RINGS 点を取る。人と人の間には自然な懸垂線状のたるみを付ける。
    const n = pts.length;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
    }
    const totalLen = cum[n - 1];
    if (totalLen < 1e-4) {
      mesh.visible = false;
      return;
    }

    // 模様の縦伸びが総延長に比例するよう UV の V を合わせる（約 1.15 m で 1 模様）
    const repeatV = Math.max(1, totalLen / 1.15);
    const uvArr = geo.attributes.uv.array;

    let seg = 0;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1);
      const dist = u * totalLen;
      while (seg < n - 2 && cum[seg + 1] < dist) seg++;
      const span = Math.max(1e-5, cum[seg + 1] - cum[seg]);
      const t = THREE.MathUtils.clamp((dist - cum[seg]) / span, 0, 1);
      const p0 = pts[Math.max(0, seg - 1)], p1 = pts[seg], p2 = pts[seg + 1], p3 = pts[Math.min(n - 1, seg + 2)];
      const x = catmull(p0.x, p1.x, p2.x, p3.x, t);
      const z = catmull(p0.z, p1.z, p2.z, p3.z, t);
      // 高さは人の頭上で丸く持ち上がり（端点勾配 0）、人と人の間で滑らかにたるむ。
      const yLin = p1.y + (p2.y - p1.y) * t;
      const sagAmp = Math.min(0.095, span * 0.075) * (seg === n - 2 ? 0.35 : 1);
      const sagShape = Math.sin(Math.PI * t) ** 2; // 端点 0（勾配も 0）、中点 1
      const y = yLin - sagAmp * sagShape;
      spineP[i].set(x, y, z);
      spineG[i] = p1.ground + (p2.ground - p1.ground) * t;
      spineSag[i] = sagShape;
      for (let j = 0; j < COLS; j++) uvArr[(i * COLS + j) * 2 + 1] = u * repeatV;
    }
    geo.attributes.uv.needsUpdate = true;

    // 各断面の接線と水平右方向を求める（激しく振り回してもねじれない）
    prevR.set(1, 0, 0);
    for (let i = 0; i < RINGS; i++) {
      const a = spineP[Math.max(0, i - 1)], b = spineP[Math.min(RINGS - 1, i + 1)];
      T.subVectors(b, a);
      const horizLen = Math.hypot(T.x, T.z);
      if (horizLen > 1e-4) {
        // 頭→尾の向き T に対し、水平右方向 R = normalize(T × Y) = (-Tz, 0, Tx) / horizLen
        R.set(-T.z / horizLen, 0, T.x / horizLen);
        prevR.copy(R);
      } else {
        R.copy(prevR);
      }
      tangents[i].copy(T).normalize();
      rights[i].copy(R);
    }

    const tSec = ms / 1000;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1);
      const p = spineP[i];
      const gz = spineG[i];
      const sag = spineSag[i];
      const rVec = rights[i];

      // 曲率（急旋回・振り回し時に外側の裾がふくらむ）
      let bend = 0;
      if (i > 0 && i < RINGS - 1) {
        T.subVectors(tangents[i + 1], tangents[i - 1]);
        bend = THREE.MathUtils.clamp(T.dot(rVec) * 0.35, -0.14, 0.14);
      }

      // 獅子頭の縁(u=0)は頭幅(0.35 m)に合わせ、胴は肩幅を包む(0.41 m、たるみ部でわずかに絞る)、尾は丸くすぼめる。
      const frontBlend = THREE.MathUtils.smoothstep(u, 0, 0.055);
      const tailTaper = 1 - 0.52 * THREE.MathUtils.smoothstep(u, 0.85, 1.0);
      const halfW = THREE.MathUtils.lerp(0.35, 0.41 - 0.032 * sag, frontBlend) * tailTaper;

      // 裾の高さ: 地面から 0.78〜0.86 m を基準に、歩みでわずかに揺れる（0.75〜0.9 m に収まる）。
      // 先頭(u=0)は獅子頭の後ろ縁から先頭の人の肩〜腰へ滑らかに垂れ、尾の端も丸く収める。
      const stepWave = Math.sin(tSec * 5.2 - u * 12 + phase0);
      const hemBase = gz + 0.82 + 0.032 * stepWave * frontBlend;
      const frontHem = Math.max(gz + 0.90, p.y - 0.68);
      const targetHem = THREE.MathUtils.lerp(frontHem, hemBase, frontBlend) + 0.10 * THREE.MathUtils.smoothstep(u, 0.90, 1.0);
      // 地面にもぐらず、背より上にも裏返らないよう安全に抑える
      const hemY = Math.min(p.y - 0.14, Math.max(gz + 0.75 * frontBlend + 0.35 * (1 - frontBlend), targetHem));
      const drop = Math.max(0.14, p.y - hemY);
      const archDrop = Math.min(drop * 0.42, 0.24); // 頭・肩を丸く包む上部アーチの深さ

      for (let j = 0; j < COLS; j++) {
        const s = (j / (COLS - 1)) * 2 - 1; // -1(左裾) .. 0(背) .. +1(右裾)
        const a = Math.abs(s);
        const sign = Math.sign(s);
        // 断面形: 上半(a<=0.45)は肩を包む丸いアーチ、下半(a>0.45)は腰まで素直に垂れる布
        const shoulder = 0.45;
        let lat, yOff;
        if (a <= shoulder) {
          const k = a / shoulder;
          const ang = k * Math.PI * 0.5;
          lat = sign * halfW * Math.sin(ang);
          yOff = -archDrop * (1 - Math.cos(ang));
        } else {
          const k = (a - shoulder) / (1 - shoulder); // 0..1 垂れ下がり
          // 裾に向かってわずかに外へ広がり、縦ひだと歩みのゆれが乗る
          const pleat = 0.022 * Math.sin(u * 28 + sign * 0.9 + phase0) * k * k;
          const sway = (0.042 * Math.sin(tSec * 4.8 - u * 10 + phase0 + sign * 0.4) + bend * (0.6 + 0.4 * sign)) * k * k * frontBlend;
          lat = sign * (halfW * (1 + 0.06 * k) + pleat) + sway;
          yOff = -archDrop - (drop - archDrop) * k;
        }
        // 尾の端(u=1)で背の中心から裾にかけて軽く後ろへ流す
        const o = (i * COLS + j) * 3;
        pos[o] = p.x + rVec.x * lat;
        pos[o + 1] = p.y + yOff;
        pos[o + 2] = p.z + rVec.z * lat;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return { mesh, set };
}

/** townFigure を作った直後に一度だけ着せる。detail: true（顔・手あり）/ false の両対応。短い着物で両腕が空く chugen を想定。 */
export function makeGusoku(figure, {side='defender', seed=0}={}) {
  const red=side==='attacker', hat=seed%3===1;
  const iron=red?(seed%2?0x67251d:0x752f25):(seed%2?0x233640:0x242730);
  const braid=red?0xd09651:0x708d9b, rim=0x161718;
  const pieces=[], mounts=[], geo=figure.mesh.geometry;
  const h = figure.spec.h;
  const build = figureBuild(geo, figure.spec);
  const headYaw = geo.userData.parts.find(p=>p.name==='head')?.rest ?? 0;
  function add(name,s,buildFn,xScale=build,yRange=null) {
    const mesh=fmesh(buildFn);
    mesh.name=name+(s===0?'':s<0?'R':'L'); // 右手は −x
    mesh.geometry.scale(h*xScale,h,h);
    if (name==='arm' && figure.bindArm) { // 腕の動く人（legend_rig.js）: 袖は上腕に、籠手は前腕に付ける
      figure.bindArm(mesh,s);
      pieces.push(mesh);
      figure.group.add(mesh);
      return mesh;
    }
    const follow=armorMount(geo,name,s,mesh,yRange) ||
      armorMount(geo,'folded',s,mesh,yRange) || armorMount(geo,'body',0,mesh);
    if (follow) mounts.push(follow);
    pieces.push(mesh);
    figure.group.add(mesh);
    return mesh;
  }
  add('head',0,m=>{
    if (hat) {
      // 陣笠: 眉・目を隠さず、髷（y≈1.634）を覆う高さに置く。
      m.loft(iron,[[1.536,0.236,0.24],[1.554,0.238,0.244],[1.72,0.026,0.026]],{count:14});
    } else {
      // 兜鉢: 眉（y≈1.486）より上に縁を上げ、顔を隠さない。
      m.loft(iron,[[1.504,0.144,0.152],[1.572,0.146,0.158],[1.65,0.1,0.114],
        [1.688,0.029,0.035]],{count:12,pleats:0.08});
      // 眉庇: 眉の上から前へわずかに起こし、目元が暗くならないようにする。
      const visor = m.positions.length;
      board(m,rim,0,1.524,0.125,0.23,0.017,0.105);
      m.transform(visor,(x,y,z)=>[x,y+(z-0.08)*0.18,z]);
      // 錣: 後頭部から耳の後ろ〜頬の横まで。前を少し開いて斜め前からも顔を見せる。
      for (let j=0;j<3;j++) {
        const r=0.152+j*0.018,y=1.508-j*0.055;
        const band=[];
        for (let i=0;i<=10;i++) {
          const a=1.15+i*(TAU-2.3)/10;
          band.push([[r*Math.sin(a),y,-0.01+r*Math.cos(a)],[(r+0.02)*Math.sin(a),y-0.064,-0.01+(r+0.02)*Math.cos(a)]]);
        }
        m.strip(j===1?braid:iron,band.reverse());
      }
    }
    if (red) {
      const start=m.positions.length;
      board(m,gold,0,1.606,0.174,0.088,0.088,0.012);
      m.transform(start,(x,y,z)=>[(x-y+1.606)*0.707,1.606+(x+y-1.606)*0.707,z]);
    } else for (const s of signs)
      m.rod(gold,[0,1.558,0.168],[s*0.137,1.745,0.18],0.026,0.004,5);
    // 素体の頭の向き（figure.js の headAngles）に兜・陣笠を合わせる。
    if (headYaw) {
      const c = Math.cos(headYaw), sn = Math.sin(headYaw);
      m.transform(0,(x,y,z)=>[x*c+z*sn,y,z*c-x*sn]);
    }
  });
  add('body',0,m=>{
    m.loft(iron,[[0.79,0.186,0.153],[0.913,0.18,0.154],[1.116,0.218,0.168],
      [1.218,0.197,0.144],[1.25,0.133,0.107]],{count:12});
    for(let i=0;i<5;i++) {
      const y=0.875+i*0.065, w=0.186+i*0.009, d=0.157+i*0.004;
      const row=[];
      for(let j=0;j<=8;j++) {
        const a=(j-4)*0.39;
        row.push([[w*Math.sin(a),y,d*Math.cos(a)],[w*Math.sin(a),y+0.014,d*Math.cos(a)]]);
      }
      m.strip(i===0?braid:rim,row.reverse());
    }
    for(const s of signs) {
      board(m,braid,s*0.116,1.167,0.137,0.029,0.134,0.027);
      board(m,gold,s*0.116,1.12,0.155,0.022,0.025,0.01);
    }
    // 八間の草摺。各板に隙間を取り、下へ広げる。
    for(let i=0;i<8;i++) {
      const a=TAU*i/8;
      for(let j=0;j<3;j++) {
        const start=m.positions.length, y=0.795-j*0.089;
        // 内側と上下は重なって隠れるので、表と左右の小口だけを張る。
        const w=0.065+j*0.01, z=0.184+j*0.027;
        m.strip(iron,[[-w,z-0.029],[-w,z],[w,z],[w,z-0.029]].reverse()
          .map(([x,d])=>[[x,y-0.049,d+0.015],[x,y+0.049,d-0.015]]));
        m.transform(start,(x,h,z)=>[1.16*(x*Math.cos(a)+z*Math.sin(a)),h,z*Math.cos(a)-x*Math.sin(a)]);
      }
    }
  });
  for(const s of signs) {
    const arm=add('arm',s,m=>{
      for(let j=0;j<4;j++) {
        board(m,j===0?braid:iron,s*(0.247+0.021*j),1.255-j*0.074,0.018,0.098,0.07,0.245);
      }
      // 細かい素体（detail: true）の丸い袖・手首にも突き抜けない太さに揃える。
      m.rod(iron,[s*0.235,0.956,0.055],[s*0.227,0.766,0.171],0.098,0.078,7);
      m.rod(braid,[s*0.227,0.79,0.156],[s*0.227,0.769,0.169],0.085,0.085,7);
    });
    arm.userData.grip=new THREE.Vector3(s*0.222*build,0.723,0.197).multiplyScalar(h);
    const z=geo.userData.parts.find(p=>p.name==='leg' && p.side===s)?.rest || 0;
    add('leg',s,m=>{
      // 細かい素体の脚絆の紐（y=0.16, 0.31, 0.35）がはみ出さない余裕を取る。
      m.loft(iron,[[0.085,0.06,0.072,s*0.099,z],[0.323,0.086,0.1,s*0.099,z*0.8],
        [0.448,0.079,0.088,s*0.099,z*0.62]],{count:7});
      board(m,braid,s*0.099,0.343,z*0.78+0.095,0.084,0.019,0.016);
    },build,[0.08*h,0.48*h]);
  }
  const setPose=figure.set.bind(figure);
  figure.set=motion=>{
    setPose(motion);
    for (const follow of mounts) follow();
  };
  return pieces;
}
