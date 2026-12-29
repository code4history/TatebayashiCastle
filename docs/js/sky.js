// 光と空は鑑賞用の演出。日時や天体の位置を史料から復元したものではない。
import * as THREE from 'three';

/** 空の板（試しに撮るときは、これだけを使う）。 */
export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { cold: { value: 0 }, night: { value: 0 }, dusk: { value: 0 }, sunDir: { value: new THREE.Vector3() },
      summer: { value: 0 }, storm: { value: 0 }, flash: { value: 0 }, bolt: { value: new THREE.Vector3() },
      stormFrom: { value: new THREE.Vector2(-1, 0) }, heaps: { value: new THREE.Vector2(1, 1) } }, // 入道雲・夕立の雲・稲光（weather.js）
    depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec3 ray;
      void main(){
        vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.);
        ray=vec3(vec4(v.xyz,0.)*viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform float night, dusk, cold; // 夜・夕焼け（0〜1。伝説の景が、昼から移す）
      uniform float summer, storm, flash; // 入道雲（夏の昼）・夕立の雲・稲光の明るさ（0〜1）
      uniform vec2 stormFrom, heaps; // 夕立の来るほう（東・南）・入道雲の高さの倍率（北西・南西）
      uniform vec3 bolt; // 見えている稲妻: 方位（rad。北から東回り）・種・明るさ
      uniform vec3 sunDir;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 b=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(b),hash(b+vec2(1,0)),t.x),mix(hash(b+vec2(0,1)),hash(b+1.),t.x),t.y);
      }
      float clouds(vec2 p){
        float c=0., w=.54;
        for(int i=0;i<6;i++){
          c+=w*noise(p);
          p=mat2(1.69,1.08,-1.08,1.69)*p+8.5;
          w*=.49;
        }
        return smoothstep(.43,.80,c);
      }
      const float PI=3.14159265;
      float turn(float a){ return mod(a+PI,2.*PI)-PI; }
      // 入道雲: 西から北に湧く塔。こぶの重なり（billow）で、輪郭と陰影を作る。西の雲は日を背負うので、縁が光る
      float billow(vec2 p){
        const mat2 r=mat2(.80,.60,-.60,.80); // 段ごとに回して、升目が見えないようにする
        vec2 p2=r*p*2.13+5.2, p3=r*p2*2.07+1.7, p4=r*p3*2.11+8.8;
        float a=1.-abs(2.*noise(r*p)-1.), b=1.-abs(2.*noise(p2)-1.), c=1.-abs(2.*noise(p3)-1.), e=noise(p4);
        return .46*a+.27*b+.17*c+.10*e;
      }
      vec4 tower(float az,float h,float at,float wide,float high,float seed){
        float x=turn(az-at)/wide;
        if(abs(x)>1.7) return vec4(0.);
        vec2 q=vec2(turn(az-at)*11.+seed,h*12.5);
        float heap=billow(q);
        // 塔の並び: 高い塔のまわりに、低い塔が寄り添う
        float prof=high*max(exp(-x*x*5.)*(.86+.28*noise(vec2(seed,az*3.))),max(.62*exp(-pow(x+.62,2.)*9.),.5*exp(-pow(x-.70,2.)*7.)));
        float deep=prof-h+high*.34*(heap-.60);
        float m=smoothstep(0.,.010,deep);
        vec2 toSun=normalize(vec2(turn(atan(sunDir.x,-sunDir.z)-az),.75));
        float relief=heap-billow(q+toSun*.42);
        float rim=1.-smoothstep(.0,.05,deep);
        float lit=clamp(.50+1.55*relief+.42*rim+.30*smoothstep(0.,high,h),0.,1.);
        vec3 c=mix(vec3(.50,.565,.675),vec3(1.,.985,.95),lit);
        c=mix(vec3(.80,.80,.78),c,smoothstep(.0,.10,h)); // 裾は、霞に溶ける
        return vec4(c,m);
      }
      // 稲妻: 方位の線を、高さごとに折れ曲がらせる。枝を 2 本
      float strike(float az,float h){
        float s=bolt.y, x=turn(az-bolt.x), z=0., w=.075, f=5.;
        for(int i=0;i<5;i++){ z+=w*(noise(vec2(h*f+s,s*3.1))-.5); w*=.56; f*=2.3; }
        float a=smoothstep(.40,.33,h);
        float e=abs(x-z), core=smoothstep(.0042,.0008,e)+.42*exp(-e*70.);
        for(int k=0;k<2;k++){
          float hk=.13+.10*float(k)+.05*hash(vec2(s,float(k))), dir=k==0?1.:-1.;
          float b=x-z-dir*(hk-h)*(.55+.4*hash(vec2(s+3.,float(k))))-.02*(noise(vec2(h*40.+s,float(k)))-.5);
          core+=step(h,hk)*smoothstep(hk-.12,hk-.05,h)*smoothstep(.0028,.0004,abs(b))*.7;
        }
        return core*a;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        float sun=max(0.,dot(sunDir,d));
        vec3 base=mix(mix(vec3(.86,.82,.71),vec3(.96,.50,.24),dusk),vec3(.048,.086,.16),night);
        vec3 top=mix(mix(vec3(.105,.32,.64),vec3(.16,.17,.38),dusk),vec3(.003,.008,.032),night);
        float chill = min(cold,1.)*(1.-night)*(1.-dusk);
        float veil = max(cold-1.,0.)*chill;
        base=mix(base,vec3(.82,.86,.91),chill);
        top=mix(top,mix(vec3(.16,.36,.65),vec3(.53,.64,.77),veil),chill);
        vec3 col=mix(base,top,1.-exp(-4.*h));
        vec2 p=d.xz/(h+.055);
        if(night>.02) {
          // 星の位置は視線の方向で固定する。地平近くでは薄くする。
          vec2 s=d.xz/(1.+h)*255.;
          float mag=hash(floor(s));
          vec2 xy=fract(s)-.18-.64*vec2(hash(floor(s)+3.),hash(floor(s)+41.));
          col+=vec3(.83,.91,1.)*smoothstep(.969,1.,mag)*exp(-dot(xy,xy)*60.)*smoothstep(.035,.32,h)*night*night;
        }
        float day=(1.-night)*(1.-dusk), az=atan(d.x,-d.z);
        if(summer*day>.01 && h<.55){
          vec4 c=tower(az,h,-1.46,.46,.36*heaps.x,3.1);
          vec4 e=tower(az,h,-.62,.40,.24*heaps.x,11.7);
          vec4 g=tower(az,h,-2.35,.36+.14*(heaps.y-1.),.19*heaps.y,23.9);
          col=mix(col,g.rgb*.98,g.a*summer*day*.92);
          col=mix(col,e.rgb,e.a*summer*day*.95);
          col=mix(col,c.rgb,c.a*summer*day);
        }
        float a=clouds(p*vec2(1.9,2.8)+4.8)*smoothstep(.01,.17,h);
        col=mix(col,mix(mix(vec3(1.,.972,.91),vec3(.98,.58,.40),dusk),vec3(.069,.102,.168),night),a*.78);
        col+=mix(mix(vec3(1.,.79,.46),vec3(1.,.46,.16),dusk),vec3(.17,.24,.42),night)*(1.-.86*veil)*(.36*pow(sun,12.)+.65*pow(sun,240.)+smoothstep(.99989,.99994,sun));
        // 雪の日は、空の全体が、薄い灰色の雲におおわれる
        if(veil>.01) col=mix(col,mix(vec3(.80,.835,.875),vec3(.655,.70,.76),smoothstep(.02,.62,h))*(1.+.13*(noise(p*1.15+2.)-.5)*smoothstep(.0,.09,h)),veil*.80);
        if(storm>.005){
          // 西の空から、暗い雲が覆う。底は波打ち、地平は雨でけむる
          float west=smoothstep(-1.1,1.1,dot(d.xz,stormFrom)*1.2+(storm*2.6-1.3));
          float roll=.5*noise(p*1.1+vec2(0.,3.))+.32*noise(p*2.7+9.)+.18*noise(p*6.1);
          vec3 slate=mix(vec3(.155,.18,.215),vec3(.33,.36,.39),smoothstep(.25,.85,roll));
          slate=mix(vec3(.44,.47,.49),slate,smoothstep(.0,.22,h))*mix(1.,.42,night);
          col=mix(col,slate,west*(.55+.45*storm)*.97*smoothstep(0.,.35,storm));
          float near=exp(-pow(turn(az-bolt.x),2.)*(bolt.z>0.?5.:0.));
          col+=flash*vec3(.55,.60,.78)*(.28+.55*smoothstep(.3,.8,roll))*(bolt.z>0.?.35+.9*near:.8);
          if(bolt.z>0.) col+=vec3(.92,.94,1.)*strike(az,h)*bolt.z*2.2;
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return sky;
}

/** 光の組。hemi = [空の色, 地面の色, 強さ]・sun = [色, 強さ]・fog = 霞の色・dir = 日（月）のほう（x 東・y 上・z 南）。 */
const LOOKS = {
  fuyu: { hemi: [0xcbdfff, 0xbda999, .49], sun: [0xffdeb4, 1.12], fog: 0xe2e8ef, dir: [-.86,.53,.41], night: 0, dusk: 0 },
  yuki: { hemi: [0xd5e2f4, 0xb3c4dc, .78], sun: [0xfff4e3, .44], fog: 0xd6dee7, dir: [-.86,.57,.41], night: 0, dusk: 0 },
  day: { hemi: [0xd4e5ff, 0xbfa58e, 0.44], sun: [0xffe1b1, 1.23], fog: 0xeee8da, dir: [-0.86, 0.68, 0.41], night: 0, dusk: 0 },
  storm: { hemi: [0xa4b2c2, 0x6f675d, .40], sun: [0xcdd6df, .13], fog: 0x858f98, dir: [-.86,.68,.41], night: 0, dusk: 0 }, // 夕立
  night: { hemi: [0x92b9ff, 0x687ba3, 0.145], sun: [0x9abaff, 0.17], fog: 0x3e536f, dir: [0.38, 0.74, 0.55], night: 1, dusk: 0 },
  dusk: { hemi: [0x9ea8da, 0x94705c, 0.33], sun: [0xff9650, 0.92], fog: 0xcf9674, dir: [-0.93, 0.3, 0.24], night: 0, dusk: 1 }, // 西日
  dawn: { hemi: [0xaeb7e2, 0x967c6c, 0.34], sun: [0xffac78, 0.88], fog: 0xdcae96, dir: [0.93, 0.3, 0.2], night: 0, dusk: 0.8 }, // 東の空が白む
  plain: { hemi: [0xffffff, 0xb9b2a4, 0.42], sun: [0xffffff, 0.66], fog: 0xcfdbe6, dir: [-0.45, 0.7, 0.55], night: 0, dusk: 0 },
  evidence: { hemi: [0xffffff, 0xb9b2a4, 0.72], sun: [0xffffff, 0.34], fog: 0xcfdbe6, dir: [-0.45, 0.7, 0.55], night: 0, dusk: 0 },
};
const FLASH = new THREE.Color(0xdfe6ff); // 稲光の色
for (const l of Object.values(LOOKS)) {
  l.c = [l.hemi[0], l.hemi[1], l.sun[0], l.fog].map((h) => new THREE.Color(h));
  l.v = new THREE.Vector3(...l.dir).normalize();
}

export class Sky {
  constructor(scene, renderer, hemi, sun) {
    this.scene = scene;
    this.hemi = hemi;
    this.sun = sun;
    this.sky = skyDome();
    scene.add(this.sky, sun.target);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const shadow = sun.shadow;
    shadow.autoUpdate = false;
    shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize, 2048));
    shadow.normalBias = .028;
    shadow.bias = -.00015;
    shadow.radius = 1.6;
    Object.assign(shadow.camera, { left: -54, right: 54, bottom: -54, top: 54, near: 1, far: 220 });
    shadow.camera.updateProjectionMatrix();
  }

  setSeason(key, st) {
    this.day = key === 'yuki' ? LOOKS.yuki : key === 'fuyu' ? LOOKS.fuyu : LOOKS.day;
    this.sky.material.uniforms.cold.value = key === 'yuki' ? 2 : key === 'fuyu' ? 1 : 0;
    this.sky.material.uniforms.summer.value = key === 'natsu' ? 1 : 0;
    this.set(st);
  }

  set(st) {
    const evidence = st.color !== 'normal';
    this.active = !evidence && st.base === 'none' && st.light !== 'plain';
    this.night = this.active && st.light === 'night';
    this.sky.visible = this.active;
    this.look = this.night ? LOOKS.night : this.active ? (this.day || LOOKS.day) : evidence ? LOOKS.evidence : LOOKS.plain;
    this.moodKey = '';
    this._apply(this.look);
    this.last = null;
  }

  /**
   * 伝説の景の空（夕暮れ・夜・夜明け）。m = { night, dusk, dawn }（それぞれ 0〜1）か null。昼の光で見ているときだけ、昼から移す。
   * 毎こま呼んでよい（変わったときだけ、光を直す）。返り値: 変わったか。
   */
  mood(m, storm = null) {
    if (!this.look) return false;
    const on = m && this.active && !this.night;
    const round = (x) => Math.round(Math.min(1, Math.max(0, x)) * 500) / 500;
    const q = on ? [m.dusk || 0, m.dawn || 0, m.night || 0].map(round) : [0, 0, 0];
    // 夕立: 雲の広がりぶんだけ暗くし、稲光の間だけ、地面と町を明るくする（夜も、雲と稲光は出る）
    const wet = this.active && storm ? round(storm.cloud) : 0, flash = wet ? round(storm.flash) : 0;
    const heap = (this.active && storm?.heap) || [1, 1];
    q.push(wet, flash, storm?.from || 0, ...heap.map((x) => Math.round(x * 50)));
    const key = q.join('/');
    if (key === this.moodKey) return false;
    this.moodKey = key;
    const mix = { c: this.look.c.map((c) => c.clone()), v: this.look.v.clone(), hemi: [0, 0, this.look.hemi[2]], sun: [0, this.look.sun[1]], night: this.look.night, dusk: this.look.dusk };
    for (const [k, to] of [[q[0], LOOKS.dusk], [q[1], LOOKS.dawn], [q[2], LOOKS.night], [this.night ? 0 : wet, LOOKS.storm]]) {
      if (!k) continue;
      mix.c.forEach((c, i) => c.lerp(to.c[i], k));
      mix.v.lerp(to.v, k).normalize();
      mix.hemi[2] += (to.hemi[2] - mix.hemi[2]) * k;
      mix.sun[1] += (to.sun[1] - mix.sun[1]) * k;
      mix.night += (to.night - mix.night) * k;
      mix.dusk += (to.dusk - mix.dusk) * k;
    }
    this._apply(mix);
    const u = this.sky.material.uniforms, b = wet && storm.bolt;
    u.storm.value = wet;
    u.heaps.value.set(...heap);
    if (storm?.from) u.stormFrom.value.set(Math.sin((storm.from * Math.PI) / 180), -Math.cos((storm.from * Math.PI) / 180));
    u.flash.value = flash;
    u.bolt.value.set(b ? (b.az * Math.PI) / 180 : 0, b ? b.seed : 0, b ? b.k : 0);
    if (flash) {
      this.hemi.intensity += flash * 2.1;
      this.hemi.color.lerp(FLASH, flash * .7);
    }
    if (q[0] || q[1] || q[2]) this.last = null; // 日の向きが変わるので、影を取り直す
    return true;
  }

  _apply(l) {
    const { hemi, sun, scene, sky } = this;
    hemi.color.copy(l.c[0]);
    hemi.groundColor.copy(l.c[1]);
    hemi.intensity = Math.PI * l.hemi[2];
    sun.color.copy(l.c[2]);
    sun.intensity = Math.PI * l.sun[1];
    scene.fog.color.copy(l.c[3]);
    sky.material.uniforms.night.value = l.night;
    sky.material.uniforms.dusk.value = l.dusk;
    sky.material.uniforms.sunDir.value.copy(l.v);
  }

  update(world, focus, dist, walk) {
    const { sun, scene, sky } = this;
    // 近景の細かい版だけに影を落とす。移動中は 8 m ごとに影の範囲を移し、視線の回転では再計算しない。
    const near = this.active && dist < 80;
    const x = Math.round(focus.x / 8) * 8, z = -Math.round(focus.y / 8) * 8;
    const key = [near, x, z, world.version].join('/');
    if (key !== this.last) {
      this.last = key;
      sun.castShadow = near;
      sun.target.position.set(x, world.groundZ(x, -z) ?? 20, z);
      sun.position.copy(sun.target.position).addScaledVector(sky.material.uniforms.sunDir.value, 110);
      sun.shadow.needsUpdate = near;
    }
    scene.fog.near = walk ? (this.active ? 14 : 300) : dist * 2 + 2500;
    const rain = 1 - .5 * (this.sky.material.uniforms.storm.value || 0); // 夕立の間は、遠くがけむる
    scene.fog.far = walk ? (this.active ? (this.night ? 190 : 370) * rain : 3200) : dist * 5 + 12000 * rain * rain;
  }
}
