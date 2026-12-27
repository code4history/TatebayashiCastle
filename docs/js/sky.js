// 光と空は鑑賞用の演出。日時や天体の位置を史料から復元したものではない。
import * as THREE from 'three';

function skyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { night: { value: false }, sunDir: { value: new THREE.Vector3() } },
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
      uniform bool night;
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
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        float sun=max(0.,dot(sunDir,d));
        vec3 base=night?vec3(.048,.086,.16):vec3(.86,.82,.71);
        vec3 top=night?vec3(.003,.008,.032):vec3(.105,.32,.64);
        vec3 col=mix(base,top,1.-exp(-4.*h));
        vec2 p=d.xz/(h+.055);
        if(night) {
          // 星の位置は視線の方向で固定する。地平近くでは薄くする。
          vec2 s=d.xz/(1.+h)*255.;
          float mag=hash(floor(s));
          vec2 xy=fract(s)-.18-.64*vec2(hash(floor(s)+3.),hash(floor(s)+41.));
          col+=vec3(.83,.91,1.)*smoothstep(.969,1.,mag)*exp(-dot(xy,xy)*60.)*smoothstep(.035,.32,h);
        }
        float a=clouds(p*vec2(1.9,2.8)+4.8)*smoothstep(.01,.17,h);
        col=mix(col, night?vec3(.069,.102,.168):vec3(1.,.972,.91),a*.78);
        col+=(night?vec3(.17,.24,.42):vec3(1.,.79,.46))*(.36*pow(sun,12.)+.65*pow(sun,240.)+smoothstep(.99989,.99994,sun));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return sky;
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

  set(st) {
    const { hemi, sun, scene, sky } = this;
    const evidence = st.color !== 'normal';
    this.active = !evidence && st.base === 'none' && st.light !== 'plain';
    this.night = this.active && st.light === 'night';
    const night = this.night;
    sky.visible = this.active;
    hemi.color.set(!this.active ? 0xffffff : night ? 0x92b9ff : 0xd4e5ff);
    hemi.groundColor.set(!this.active ? 0xb9b2a4 : night ? 0x687ba3 : 0xbfa58e);
    hemi.intensity = Math.PI * (!this.active ? (evidence ? .72 : .42) : night ? .145 : .44);
    sun.color.set(!this.active ? 0xffffff : night ? 0x9abaff : 0xffe1b1);
    sun.intensity = Math.PI * (!this.active ? (evidence ? .34 : .66) : night ? .17 : 1.23);
    scene.fog.color.set(!this.active ? 0xcfdbe6 : night ? 0x3e536f : 0xeee8da);
    sky.material.uniforms.night.value = night;
    sky.material.uniforms.sunDir.value.set(...(!this.active ? [-.45,.7,.55] : night ? [.38,.74,.55] : [-.86,.68,.41])).normalize();
    this.last = null;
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
    scene.fog.far = walk ? (this.active ? (this.night ? 190 : 370) : 3200) : dist * 5 + 12000;
  }
}
