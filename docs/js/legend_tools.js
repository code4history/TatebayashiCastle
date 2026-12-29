// 伝説の道具。単位は m。人の正面は +z、右手は −x。握りの軸は親指側を向く。
import * as T from 'three';
import { FigureMesh } from './figure_mesh.js';
import { tanukiHead, tanukiTail } from './legend_beasts.js';
import { armorMount } from './legend_props.js';

const V=(...a)=>new T.Vector3(...a), sides=[-1,1], tau=2*Math.PI;
const wood=0x966133, pale=0xc39a60, black=0x221c1b, iron=0x444044, gold=0xc19745, red=0x932f21, ivory=0xe8d9b6;
const up=[0,1,0], along=[0,0,1], across=[1,0,0];
function grip(name,p,axis=up,hold='fist',normal) {
  const g={name,p:V(...p),axis:V(...axis).normalize(),hold};
  if (normal) g.n=V(...normal).normalize();
  return g;
}
const pole=(a,b)=>[grip('right',[0,a,0]),grip('left',[0,b,0])];
const support=(x,y,z=0)=>sides.map(s=>grip(s<0?'right':'left',[s*x,y,z],along,'flat',[0,-1,0]));
function mesh(build) {
  const m=new FigureMesh(true);
  build(m);
  const obj=new T.Mesh(m.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  obj.castShadow=true;
  return obj;
}
function tool(grips,build) {
  const g=new T.Group();
  g.userData.grips=grips;
  if (build) g.add(mesh(build));
  return g;
}
function box(m,c,x,y,z,w,h,d) {
  const k=m.positions.length/3;
  for(let i=0;i<8;i++) m.vertex([x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2],c,i&2?1:0.78);
  for(const [a,b,e,f] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]])
    m.indices.push(k+a,k+b,k+e,k+a,k+e,k+f);
}
function face(m,c,...points) {
  const k=m.positions.length/3;
  points.forEach(p=>m.vertex(p,c));
  for(let i=2;i<points.length;i++) m.indices.push(k,k+i-1,k+i);
}
function band(m,c,y,r,h,n=12) {
  m.strip(c,Array.from({length:n+1},(_,i)=>{
    const x=r*Math.cos(i*tau/n),z=r*Math.sin(i*tau/n);
    return [[x,y-h/2,z],[x,y+h/2,z]];
  }));
}

export function makeFellingSaw() {
  const grips=[];
  return tool(grips,m=>{
    box(m,0x77777a,0,0,-0.016,1.6,0.007,0.168);
    box(m,iron,0,0,-0.094,1.61,0.012,0.018);
    for(let i=0;i<48;i++) {
      const x=i/30-0.8;
      face(m,0xa19f93,[x,0,0.067],[x+1/30,0,0.067],[x+(i%2?0.025:0.008),0,0.102]);
    }
    for(const s of sides) {
      const x=s*0.79;
      m.rod(wood,[x,-0.18,0],[x,0.18,0],0.022,0.022,8);
      m.rod(iron,[x,-0.046,0],[x,0.046,0],0.026,0.026,7);
      for(const t of sides) grips.push(grip((s<0?'a.':'b.')+(t<0?'right':'left'),[x,t*0.109,0],[0,-t,0]));
    }
  });
}

export function makeLadder({length=4.5,joined=1}={}) {
  const rungs=[], grips=[], height=length+(joined-1)*(length-0.7);
  const g=tool(grips,m=>{
    for(let j=0;j<joined;j++) {
      const y=j*(length-0.7), z=-j*0.063;
      for(const s of sides) {
        const x=0.24*s;
        m.rod(pale,[x,y,z],[x,y+length,z],0.033,0.029,5);
        if(j) for(const h of [0.1,0.58]) {
          // 縄を二重に巻き、上下の梯子を束ねる。
          for(const t of sides) {
            const d=y+h, u=x+t*0.04;
            face(m,wood,[u,d-0.04,z-0.04],[u,d-0.04,z+0.102],[u,d+0.04,z+0.102],[u,d+0.04,z-0.04]);
            for(const offset of [-0.021,0.021]) {
              const v=d+offset, w=z+0.031+t*0.071;
              face(m,offset>0?0x735034:0x84633c,[x-0.04,v-0.019,w],[x+0.04,v-0.019,w],
                [x+0.04,v+0.019,w],[x-0.04,v+0.019,w]);
            }
          }
        }
      }
    }
    // 継ぎ目をまたいでも段の間隔を一定に保つ。
    for(let y=0.28;y<height-0.1;y+=0.36) {
      const section=Math.min(joined-1,Math.max(0,Math.floor((y-0.35)/(length-0.7))));
      const z=-section*0.063;
      rungs.push(y);
      // 端面は竹の内側に隠れる。
      m.strip(wood,[[0.015,0.02],[0.015,-0.02],[-0.023,0],[0.015,0.02]].map(
        ([h,d])=>[[-0.24,y+h,z+d],[0.24,y+h,z+d]]));
    }
    for(const [id,y,z] of [['a',height-0.63,-(joined-1)*0.063],['b',0.63,0]])
      for(const s of sides) grips.push(grip(id+(s<0?'.right':'.left'),[s*0.24,y,z]));
  });
  g.userData.rungs=rungs;
  return g;
}

export function makeTeoke() {
  const g=tool([grip('right',[0,0.398,0],across),grip('left',[0,0,0],along,'flat',[0,-1,0])],m=>{
    // 桶板の内側を暗く落とし、口を開ける。
    const n=16;
    for(let i=0;i<n;i++) {
      const point=(j,r,y)=>[r*Math.cos(j*tau/n),y,r*Math.sin(j*tau/n)];
      const a=point(i,0.148,0.256),b=point(i+1,0.148,0.256);
      face(m,i%2?pale:0xb58650,point(i,0.126,0),point(i+1,0.126,0),b,a);
      face(m,wood,a,b,point(i+1,0.135,0.256),point(i,0.135,0.256));
      face(m,0x73502c,point(i,0.135,0.256),point(i+1,0.135,0.256),point(i+1,0.113,0.01),point(i,0.113,0.01));
      face(m,wood,[0,0.008,0],point(i,0.126,0),point(i+1,0.126,0));
    }
    for(const s of sides) box(m,wood,s*0.141,0.306,0,0.023,0.23,0.049);
    box(m,pale,0,0.398,0,0.32,0.03,0.032);
    for(const y of [0.043,0.218]) band(m,iron,y,0.129+y*0.086,0.018,16);
  });
  const water=new T.Mesh(new T.CircleGeometry(0.133,16).rotateX(-Math.PI/2),new T.MeshPhongMaterial({color:0x70999e}));
  water.position.y=0.212;
  g.add(water);
  g.userData.water=water;
  return g;
}

// 世界座標の二点を結ぶ。時刻を戻しても同じ軌道をたどる。
export function makeWaterThrow({seed=0}={}) {
  const group=tool([]), from=V(),to=V(),matrix=new T.Matrix4();
  const drops=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xbcdde1,transparent:true,opacity:0.78,depthWrite:false}),40);
  drops.frustumCulled=false;
  group.add(drops);
  let start=Infinity,duration=1;
  function set(ms) {
    const time=(ms-start)/1000;
    group.visible=time>=0 && time<duration+0.21;
    if(!group.visible) return;
    let count=0;
    for(let i=0;i<40;i++) {
      const t=(time-i*0.005)/duration;
      if(t<0 || t>1) continue;
      const a=i*2.4+seed, w=(i%5+2)*0.011, d=t*(0.11+0.14*Math.sin(i*17));
      const p=matrix.makeScale(w,w*(1.1+Math.sin(a)*0.4),w);
      p.setPosition(from.x+(to.x-from.x)*t+d*Math.cos(a),
        from.y+(to.y-from.y)*t+4.905*duration**2*t*(1-t)+d*Math.sin(a),
        from.z+(to.z-from.z)*t+d*Math.sin(a*2));
      drops.setMatrixAt(count++,p);
    }
    drops.count=count;
    drops.instanceMatrix.needsUpdate=true;
  }
  group.visible=false;
  return {group,set,burst(t0,a,b) {
    start=t0; from.copy(a); to.copy(b);
    duration=Math.max(0.45,Math.sqrt(from.distanceTo(to)*0.23));
    set(t0);
  }};
}

// 文字は画面のある時だけ描く。縦書き一列で外部の字形を使わない。
function inscription(text,color=black) {
  if (!text || typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');
  canvas.width=128;
  canvas.height=128*Array.from(text).length;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#'+new T.Color(color).getHexString();
  ctx.font='bold 108px serif';
  ctx.textAlign='center';
  Array.from(text).forEach((c,i)=>ctx.fillText(c,64,i*128+104));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
}

function lantern(g,text,x,y,z) {
  const swing=tool([],m=>{
    for(const s of sides) m.rod(black,[0,0,0],[s*0.091,-0.13,0],0.004,0.004,4);
    for(const h of [-0.13,-0.457]) m.rod(black,[0,h-0.018,0],[0,h+0.018,0],0.095,0.095,10);
  });
  const paper=mesh(m=>{
    m.loft(0xffcb78,[[-0.45,0.087,0.087],[-0.406,0.128,0.128],[-0.34,0.143,0.143],
      [-0.243,0.143,0.143],[-0.177,0.128,0.128],[-0.135,0.09,0.09]],{count:12});
    for(const h of [-0.387,-0.355,-0.226,-0.195]) band(m,0x996638,h,Math.abs(h+0.29)>0.08?0.136:0.145,0.006,12);
  });
  paper.material.emissive.setHex(0x9e4716);
  const lamp=new T.Object3D();
  lamp.position.y=-0.29;
  swing.add(paper,lamp);
  const mat=inscription(text);
  if(mat) {
    const label=new T.Mesh(new T.PlaneGeometry(0.11,0.21),mat);
    label.position.set(0,-0.29,0.145);
    swing.add(label);
  }
  swing.position.set(x,y,z);
  g.add(swing);
  Object.assign(g.userData,{swing,lamp});
  return g;
}

export function makeChochin({text=''}={}) {
  const g=tool([grip('right',[0,0,0],along)],m=>{
    m.rod(wood,[0,0,-0.095],[0,0,0.455],0.015,0.011,7);
    m.rod(black,[0,0,0.381],[0,0,0.427],0.014,0.014,6);
  });
  return lantern(g,text,0,0,0.405);
}

export function makeFude() {
  return tool([grip('right',[0,0,0],up,'pinch')],m=>{
    m.rod(pale,[0,-0.059,0],[0,0.207,0],0.012,0.009,7);
    m.rod(black,[0,-0.074,0],[0,-0.046,0],0.014,0.014,7);
    m.loft(0x47372d,[[-0.133,0.001,0.001,0,0.007],[-0.099,0.013,0.013],
      [-0.087,0.015,0.015],[-0.072,0.011,0.011]],{count:8});
  });
}

export function makeFudeDai() {
  const g=tool([],m=>{
    box(m,0x704027,0,0.255,0,0.87,0.046,0.45);
    for(const s of sides) {
      box(m,wood,s*0.337,0.137,0,0.045,0.224,0.36);
      box(m,black,s*0.337,0.024,0,0.078,0.048,0.416);
    }
    box(m,ivory,-0.091,0.28,0,0.43,0.003,0.34);
    box(m,iron,0.247,0.295,0,0.114,0.033,0.21);
    box(m,0x110f11,0.247,0.313,0,0.088,0.004,0.164);
  });
  const brush=makeFude();
  brush.rotation.x=Math.PI/2;
  brush.position.set(0.352,0.293,-0.033);
  g.add(brush);
  g.userData.brush=brush;
  return g;
}

export function makeIchigami() {
  const g=tool(support(0.134,0),m=>{
    box(m,black,0,0.218,-0.124,0.312,0.416,0.026);
    for(const s of sides) box(m,black,s*0.146,0.213,0,0.021,0.399,0.24);
    for(const [y,w,h,c] of [[0.023,0.34,0.046,black],[0.052,0.318,0.012,gold],
      [0.411,0.315,0.032,black],[0.431,0.333,0.011,gold],[0.448,0.34,0.024,black]])
      box(m,c,0,y,0,w,h,0.28);
    m.rod(gold,[0,0.258,-0.105],[0,0.258,-0.091],0.112,0.112,10);
    for(const s of sides) {
      m.rod(gold,[s*0.024,0.301,0],[s*0.05,0.35,0],0.011,0.001,3);
      m.rod(0x753823,[s*0.049,0.229,0.021],[s*0.014,0.178,0.058],0.02,0.014,3);
      face(m,black,[s*0.01,0.28,0.043],[s*0.027,0.285,0.034],[s*0.012,0.274,0.043]);
    }
    m.loft(0x96532b,[[0.058,0.102,0.071],[0.121,0.092,0.064],[0.179,0.054,0.045],
      [0.232,0.067,0.045],[0.249,0.034,0.027]],{count:8});
    m.loft(0xc19250,[[0.24,0.026,0.024],[0.277,0.044,0.042],[0.305,0.033,0.034],
      [0.341,0.014,0.013]],{count:7});
  });
  g.userData.doors=sides.map(s=>{
    const door=tool([],m=>{
      box(m,black,-s*0.077,0,0,0.152,0.35,0.019);
      for(const y of [-0.121,0.121]) box(m,gold,-s*0.028,y,0.011,0.068,0.017,0.005);
      box(m,gold,-s*0.132,0,0.014,0.023,0.037,0.014);
    });
    door.position.set(s*0.154,0.228,0.121);
    g.add(door);
    return door;
  });
  return g;
}

export function makeShomon() {
  const grips=[],group=tool(grips);
  const halves=sides.map(s=>{
    const sheet=mesh(m=>{
      for(let i=0;i<10;i++) {
        const row=j=>[0.006*Math.sin(j*4),0.085-j*0.017,0];
        face(m,ivory,row(i),[s*0.21,row(i)[1],0],[s*0.21,row(i+1)[1],0],row(i+1));
      }
      for(let j=1;j<=6;j++) for(let i=0;i<4;i++) {
        const x=s*j*0.028,y=0.059-i*0.032;
        const w=0.002+j%3*0.001,h=0.017+0.011*Math.sin(i*j);
        face(m,black,[x,y,0.001],[x+w,y,0.001],[x+w,y-h,0.001],[x,y-h,0.001]);
      }
      if(s>0) face(m,red,[0.145,-0.065,0.002],[0.169,-0.065,0.002],[0.169,-0.041,0.002],[0.145,-0.041,0.002]);
    });
    grips.push(grip(s<0?'right':'left',[s*0.19,0,0],up,'pinch'));
    group.add(sheet);
    return sheet;
  });
  return {group,set(k) {
    k=T.MathUtils.clamp(k,0,1);
    halves.forEach((h,i)=>{
      const s=sides[i];
      h.rotation.z=-s*0.26*k;
      h.position.set(s*0.092*k,s*0.022*k,0);
      grips[i].p.set(s*0.19,0,0).applyQuaternion(h.quaternion).add(h.position);
      grips[i].axis.set(0,1,0).applyQuaternion(h.quaternion);
    });
  }};
}

export function makeKoban({n=12}={}) {
  return tool(support(0.132,0.106),m=>{
    box(m,wood,0,0.054,0,0.18,0.108,0.17);
    box(m,black,0,0.055,0.086,0.069,0.046,0.003);
    box(m,pale,0,0.117,0,0.34,0.024,0.28);
    for(const s of sides) {
      box(m,wood,0,0.143,s*0.135,0.34,0.038,0.01);
      box(m,wood,s*0.165,0.143,0,0.01,0.038,0.26);
    }
    box(m,ivory,-0.088,0.145,0,0.098,0.032,0.193);
    box(m,red,-0.088,0.163,0,0.098,0.003,0.006);
    for(let i=0;i<n;i++) {
      const x=0.001+(i%3)*0.049,z=0.069-Math.floor(i/3)%4*0.046,y=0.13+Math.floor(i/3)*0.006;
      const start=m.positions.length;
      m.loft(i%2?0xdbac46:0xe2bc5e,[[y,0.022,0.044,x,z],[y+0.006,0.022,0.044,x,z]],{count:7});
      m.transform(start,(u,h,v)=>[u,h-(v-z)*0.102,v]);
    }
  });
}

// 紅白の二色をねじった五角断面。節の数は固定し、点列が変わっても同じ頂点を使う。
export function makeTsuna({n=40}={}) {
  const geo=new T.BufferGeometry(), index=[], colors=[];
  const pos=new T.BufferAttribute(new Float32Array((n+1)*5*3),3);
  const dyes=[new T.Color(red),new T.Color(ivory)];
  for(let i=0;i<=n;i++) for(let j=0;j<5;j++) {
    const p=5*i+j, q=5*i+(j+1)%5;
    colors.push(...dyes[j<2?0:1].toArray());
    if(i) index.push(p-5,q-5,p,p,q-5,q);
  }
  geo.setIndex(index);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const rope=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  rope.userData.grips=[];
  rope.frustumCulled=false;
  rope.castShadow=true;
  rope.visible=false;
  const curve=new T.CatmullRomCurve3(), p=V(),axis=V(),u=V(),v=V();
  function set(points) {
    rope.visible=points.length>1;
    if(!rope.visible) return;
    curve.points=points;
    u.set(0,1,0);
    for(let i=0;i<=n;i++) {
      curve.getPoint(i/n,p);
      curve.getTangent(i/n,axis);
      if(!axis.lengthSq()) axis.set(0,0,1);
      u.addScaledVector(axis,-u.dot(axis));
      if(u.lengthSq()<1e-8) (Math.abs(axis.x)<0.9?u.set(1,0,0):u.set(0,1,0)).cross(axis);
      u.normalize();
      v.crossVectors(axis,u);
      for(let j=0;j<5;j++) {
        const a=j*tau/5+i*1.22, x=0.0225*Math.cos(a),y=0.0225*Math.sin(a);
        pos.setXYZ(i*5+j,p.x+x*u.x+y*v.x,p.y+x*u.y+y*v.y,p.z+x*u.z+y*v.z);
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
  return {mesh:rope,set};
}

export function makeTaiko() {
  const grips=[];
  const g=tool(grips,m=>{
    m.rod(wood,[0,0,-1.3],[0,0,1.3],0.032,0.032,8);
    for(const s of sides) {
      for(const t of sides) {
        grips.push(grip((s>0?'a.':'b.')+(t<0?'right':'left'),[0,0,s*0.97+t*0.145],along));
        m.rod(black,[0,0,s*0.116],[t*0.21,-0.356,s*0.184],0.014,0.014,5);
      }
      m.rod(ivory,[s*0.217,-0.51,0],[s*0.244,-0.51,0],0.249,0.245,16);
    }
    const start=m.positions.length;
    m.loft(0x802e18,[[-0.222,0.247,0.247],[0,0.277,0.277],[0.222,0.247,0.247]],{count:14});
    for(const s of sides) band(m,black,s*0.202,0.253,0.028,14);
    m.transform(start,(x,y,z)=>[y,-0.51-x,z]);
  });
  g.userData.shoulders=[V(0,-0.032,0.97),V(0,-0.032,-0.97)];
  return g;
}

export function makeBachi() {
  return tool([grip('right',[0,0,0],along)],m=>m.rod(pale,[0,0,-0.085],[0,0,0.32],0.016,0.022,8));
}

function flag(group,{width,height,x,y,z,color,text}) {
  const cloth=new T.Mesh(new T.PlaneGeometry(width,height,4,7),new T.MeshLambertMaterial({color,side:T.DoubleSide}));
  cloth.position.set(x+width/2,y-height/2,z);
  cloth.castShadow=true;
  group.add(cloth);
  const mat=inscription(text,ivory);
  if(mat) {
    const letters=new T.Mesh(new T.PlaneGeometry(width,height,4,7),mat);
    // 文字を布の中央に収め、両側から読めるよう裏面は左右を返す。
    const uv=letters.geometry.attributes.uv;
    const aspect=Math.max(1.19,1.42*height/(width*Array.from(text).length));
    for(let i=0;i<uv.count;i++) uv.setXY(i,1.42*(uv.getX(i)-0.5)+0.5,aspect*(uv.getY(i)-0.5)+0.5);
    cloth.add(letters);
    letters.position.z=0.003;
    const back=letters.clone();
    back.geometry=letters.geometry.clone();
    const reverse=back.geometry.attributes.uv;
    for(let i=0;i<reverse.count;i++) reverse.setX(i,1-reverse.getX(i));
    back.position.z=-0.003;
    cloth.add(back);
  }
  function set(ms,wind=1) {
    const pos=cloth.geometry.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const u=(i%5)/4,v=Math.floor(i/5)/7;
      const dz=wind*width*u*v*(0.38*Math.sin(ms/235-u*5-v*3)+0.16*Math.cos(ms/147-v*11));
      pos.setZ(i,dz);
    }
    pos.needsUpdate=true;
    cloth.geometry.computeVertexNormals();
    for(const layer of cloth.children) layer.geometry.setAttribute('position',pos);
  }
  set(0);
  return {group,set};
}

export function makeNobori({text='',color=0x243859}={}) {
  const g=tool(pole(1.26,0.79),m=>{
    m.rod(pale,[0,0,0],[0,4,0],0.022,0.017,7);
    m.rod(wood,[-0.08,3.88,0],[0.71,3.88,0],0.013,0.013,5);
    for(let i=0;i<7;i++) box(m,color,0.02,3.79-i*0.445,0,0.082,0.072,0.041);
  });
  return flag(g,{width:0.6,height:2.8,x:0.04,y:3.87,z:0,color,text});
}

export function makeTakahari({text=''}={}) {
  const g=tool(pole(1.22,0.74),m=>{
    m.rod(wood,[0,0,0],[0,3,0],0.021,0.015,6);
    m.rod(black,[0,2.976,0],[0,2.976,0.283],0.016,0.012,5);
  });
  return lantern(g,text,0,2.97,0.25);
}

// 人物を作った直後に着せる。胴・頭と一緒に動く土台と、風で動く布を分ける。
function wear(figure,name,obj) {
  const mount=tool([]);
  mount.add(obj);
  obj.scale.setScalar(figure.spec.h);
  const follow=armorMount(figure.mesh.geometry,name,0,mount);
  const set=figure.set.bind(figure);
  figure.set=motion=>{ set(motion); follow?.(); };
  figure.group.add(mount);
  return mount;
}

export function wearHanten(figure,{color=0x233954,crest='',line=ivory}={}) {
  const coat=tool([],m=>{
    const rows=[[0.707,0.222,0.173],[0.83,0.199,0.158],[1.08,0.216,0.156],[1.201,0.239,0.136],[1.278,0.166,0.106]];
    for(let j=0;j<rows.length-1;j++) {
      const section=([h,w,d],a)=>[w*Math.sin(a),h,d*Math.cos(a)];
      const row=[];
      for(let i=0;i<=20;i++) {
        const a=0.21+i*(tau-0.42)/20;
        row.push([section(rows[j],a),section(rows[j+1],a)]);
      }
      m.strip(color,row.reverse());
    }
    for(const s of sides) {
      m.strip(line,rows.map(([h,w,d])=>[[s*w*0.22,h,d],[s*w*0.34,h,d*0.97]]));
    }
    for(let i=0;i<20;i++) {
      const p=(j,r)=>[r*Math.cos(j*tau/20),1.057+r*Math.sin(j*tau/20),-0.176];
      face(m,line,p(i,0.097),p(i,0.112),p(i+1,0.112),p(i+1,0.097));
    }
  });
  const label=inscription(crest,line);
  if(label) {
    const mark=new T.Mesh(new T.PlaneGeometry(0.14,0.14),label);
    mark.position.set(0,1.057,-0.177);
    mark.rotation.y=Math.PI;
    coat.add(mark);
  }
  return wear(figure,'body',coat);
}

/** 狸の毛の色の手（rigFigure の skin に渡す）。 */
export const MUJINA_SKIN=0x2c2620;
/** 人（僧の姿の rigFigure。skin: MUJINA_SKIN）を、着物を着た狸にする: 狸の頭・首の毛・裾から出る尾。人の頭は、狸の頭の中に隠れる。返り値の tail.rotation で、尾を振れる。 */
export function wearMujina(figure) {
  const head=mesh(m=>{
    tanukiHead(m);
    m.loft(0x8a7556,[[0.74,0.075,0.07],[0.8,0.105,0.1],[0.87,0.118,0.112],[0.93,0.1,0.1]],{count:14,pleats:0.02});
    m.transform(0,(x,y,z)=>[x*0.95,(y-0.955)*0.95+1.475,z*0.95+0.012]);
  });
  const tail=mesh(m=>{
    tanukiTail(m);
    m.transform(0,(x,y,z)=>[x*1.15,(y-0.25)*1.15,(z+0.12)*1.15]);
  });
  const root=tool([]);
  tail.position.set(0,0.72,-0.13);
  root.add(tail);
  return {head:wear(figure,'head',head),root:wear(figure,'body',root),tail};
}

export function wearHachimaki(figure,color=ivory) {
  return wear(figure,'head',mesh(m=>{
    band(m,color,1.508,0.119,0.048,16);
    for(const s of sides) m.rod(color,[0,1.50,-0.113],[s*0.069,1.388,-0.166],0.021,0.012,4);
  }));
}

export function wearSashimono(figure,{color=0x943625,mark=''}={}) {
  const g=tool([],m=>{
    m.rod(black,[0,0.83,-0.205],[0,2.34,-0.205],0.016,0.012,6);
    m.rod(wood,[0,2.31,-0.205],[0.39,2.31,-0.205],0.01,0.01,5);
    for(const y of [0.9,1.17]) box(m,wood,0,y,-0.186,0.067,0.04,0.082);
  });
  const banner=flag(g,{width:0.35,height:0.8,x:0.014,y:2.305,z:-0.205,color,text:mark});
  return {group:wear(figure,'body',g),set:banner.set};
}
