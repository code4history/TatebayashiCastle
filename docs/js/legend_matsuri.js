// 天王祭の踊り場と道中の装束。町ごとの配色と花の意匠は演出上の見立て。
import * as T from 'three';
import { FigureMesh } from './figure_mesh.js';
import { armorMount } from './legend_props.js';
import { wearHanten, wearHachimaki } from './legend_tools.js';

const tau=2*Math.PI, signs=[-1,1], cream=0xf3dfae, gold=0xc99d41, black=0x241e20, red=0xac302b;
function shape(build) {
  const m=new FigureMesh(true);
  build(m);
  const o=new T.Mesh(m.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  o.castShadow=true;
  return o;
}
function grip(name,x,y,z,axis=[0,1,0]) {
  return {name,p:new T.Vector3(x,y,z),axis:new T.Vector3(...axis),hold:'fist'};
}
function prop(grips,build) {
  const group=new T.Group();
  group.userData.grips=grips;
  group.add(shape(build));
  return group;
}
function disc(m,c,x,y,z,w,h,n=10) {
  const k=m.positions.length/3;
  for(let j=0;j<n;j++) {
    const a=tau*j/n;
    m.vertex([x+w*Math.cos(a),y+h*Math.sin(a),z],c,0.93+0.1*Math.sin(a));
    if(j>=2) m.indices.push(k,k+j-1,k+j);
  }
}
function flower(m,x,y,z,r,c) {
  for(let i=0;i<6;i++) {
    const a=i*tau/6;
    disc(m,c,x+0.56*r*Math.sin(a),y+0.56*r*Math.cos(a),z,0.39*r,0.39*r,6);
  }
  disc(m,gold,x,y,z+0.003,0.33*r,0.33*r,7);
}

export function makeKanabo() {
  const g=prop([grip('right',0,0.96,0)],m=>{
    m.rod(0x373133,[0,0,0],[0,1.52,0],0.015,0.012,8);
    for(const y of [0.01,1.43,1.49]) m.rod(gold,[0,y,0],[0,y+0.03,0],0.019,0.019,8);
    for(const s of signs) m.line(black,[[0,1.51,0],[s*0.093,1.606,0],[0,1.722,0]],0.01,5);
  });
  g.userData.rings=[];
  for(const s of signs) for(let j=0;j<3;j++) {
    const ring=new T.Mesh(new T.TorusGeometry(0.037,0.005,5,14),new T.MeshLambertMaterial({color:0x97805a}));
    ring.position.set(s*(0.046+0.016*j),1.525+0.016*j,0);
    ring.rotation.y=1.18;
    g.add(ring);
    g.userData.rings.push(ring);
  }
  return g;
}

/** 要が握りの中心。扇面は xy、正面は +z。 */
export function makeOgi({open=1}={}) {
  const group=prop([grip('right',0,0,0)],m=>m.rod(gold,[0,0,-0.013],[0,0,0.013],0.012,0.012,8));
  const ribs=[];
  for(let i=0;i<=12;i++) {
    const rib=shape(m=>{
      m.rod(black,[0,-0.029,0],[0,0.305,0],i%12?0.003:0.006,0.004,4);
      if(i===12) return;
      m.strip(i%2?0xcfad6e:cream,[[[0,0.108,0],[0.022,0.106,0]],[[0,0.302,0],[0.062,0.296,0]]]);
      m.line(red,[[0,0.287,0.001],[0.059,0.281,0.001]],0.003,3);
      if(i%3===1) {
        const y=i%2?0.228:0.186, x=0.1*y;
        m.line(0x415335,[[0.009,y-0.055,0.002],[x,y,0.002],[0.038,y+0.03,0.002]],0.003,3);
        flower(m,x,y,0.003,0.029,0x96212d);
        flower(m,x,y,0.007,0.018,0xe6644c);
      }
    });
    rib.position.z=0.00035*i;
    group.add(rib);
    ribs.push(rib);
  }
  function set(k) {
    const angle=T.MathUtils.clamp(k,0,1);
    ribs.forEach((rib,i)=>{
      rib.rotation.z=(6-i)*angle*0.2;
      rib.scale.x=Math.max(0.055,angle);
    });
  }
  set(open);
  return {group,set};
}

export function makeFue() {
  const g=prop([grip('right',-0.322,0,0,[1,0,0]),grip('left',-0.152,0,0,[1,0,0])],m=>{
    m.rod(0xbd8749,[-0.459,0,0],[0.082,0,0],0.012,0.014,10);
    for(const x of [-0.457,-0.424,-0.06,0.042,0.065])
      m.rod(red,[x,0,0],[x+0.014,0,0],0.015,0.015,7);
    for(const x of [0,-0.114,-0.149,-0.184,-0.242,-0.286,-0.327,-0.362])
      m.rod(black,[x,0,0],[x,0.012,-0.007],0.005,0.005,6);
  });
  g.userData.mouth=new T.Vector3(0,0,-0.014);
  return g;
}

export function makeShimedaiko() {
  const g=prop([],m=>{
    for(const s of signs) {
      for(const t of signs) m.rod(black,[0.136*s,0.013,t*0.165],[s*0.136,0.285,-t*0.133],0.016,0.016,5);
      m.rod(0x71401f,[-0.15,0.05,s*0.125],[0.15,0.05,s*0.125],0.013,0.013,6);
    }
    m.rod(0x7f251e,[0,0.26,0],[0,0.431,0],0.143,0.143,16);
    for(const y of [0.243,0.427]) m.rod(cream,[0,y,0],[0,y+0.026,0],0.191,0.191,24);
    for(let i=0;i<28;i++) {
      const p=j=>[0.19*Math.cos(j*tau/28),j%2?0.442:0.254,0.19*Math.sin(j*tau/28)];
      m.rod(i%2?0xb84323:0x893115,p(i),p(i+1),0.009,0.009,4);
    }
  });
  g.userData.head=new T.Vector3(0,0.453,0);
  return g;
}

// 既存の姿勢更新に追従。衣装は人物生成直後に着せる。
function follow(f,fn) {
  const previous=f.set.bind(f);
  f.set=(motion={})=>{previous(motion);fn();};
  fn();
}
function mount(f,name,o) {
  const root=new T.Group();
  o.scale.setScalar(f.spec.h);
  root.add(o);
  f.group.add(root);
  follow(f,armorMount(f.mesh.geometry,name,0,root));
  return root;
}
function hat(back) {
  return shape(m=>{
    m.loft(0xb48950,[[0,0.291,0.291],[0.021,0.285,0.285],[0.109,0.144,0.144],[0.14,0.071,0.071]],{count:24});
    for(let j=0;j<24;j++) {
      const a=tau*j/24,x=Math.sin(a),z=Math.cos(a);
      m.rod(j%2?cream:gold,[0,0.141,0],[0.29*x,0.016,0.29*z],0.004,0.006,4);
      m.loft(j%3?red:cream,[[0.018,0.039,0.039,0.244*x,0.244*z],[0.063,0.047,0.046,0.244*x,0.244*z],
        [0.093,0.019,0.021,0.244*x,0.244*z]],{count:6,pleats:0.23});
    }
    m.transform(0,(x,y,z)=>back?[x,1.015+z,-0.202-y]:[x,y+1.588-z*0.105,z]);
  });
}

// 袖や脚の色は人物ごとの描画用頂点に書き、骨組みの動きは人物側に任せる。
function tint(f,part,color,low=0,high=2) {
  const {attributes:a,userData:{parts}}=f.mesh.geometry;
  const c=new T.Color(color);
  parts.forEach(({name,start},j)=>{
    if(name!==part) return;
    const end=parts[j+1]?.start??a.position.array.length;
    for(let i=start/3;i<end/3;i++) {
      const y=f.base.attributes.position.getY(i)/f.spec.h;
      if(y>=low && y<=high) a.color.setXYZ(i,c.r,c.g,c.b);
    }
  });
  a.color.needsUpdate=true;
}

export function wearWakashu(f,{color=0x20334e,crest='目',line=cream}={}) {
  const coat=wearHanten(f,{color,crest,line});
  const head=wearHachimaki(f,line);
  tint(f,'rigSleeve',color);
  tint(f,'rigFore',color);
  tint(f,'leg',0x252837,0.084);
  const bib=mount(f,'body',shape(m=>{
    m.strip(0x201f25,[[[-0.072,0.792,0.164],[0.072,0.792,0.164]],[[-0.063,1.12,0.165],[0.063,1.12,0.165]],
      [[-0.033,1.225,0.139],[0.033,1.225,0.139]]]);
    for(const s of signs) m.rod(line,[0,1.101,0.169],[s*0.092,1.239,0.126],0.008,0.008,4);
  }));
  head.add(shape(m=>{
    for(let i=-4;i<=4;i++) {
      const a=i*0.34;
      m.rod(color,[0.122*Math.sin(a),1.489,0.122*Math.cos(a)],
        [0.122*Math.sin(a+0.196),1.529,0.122*Math.cos(a+0.196)],0.007,0.007,3);
    }
    m.transform(0,(x,y,z)=>[x*f.spec.h,y*f.spec.h,z*f.spec.h]);
  }));
  return [coat,head,bib];
}

// 袴の各段を、同じ側の脚の最も近い高さの頂点と一緒に動かす。
function trousers(f,s) {
  const h=f.spec.h, base=f.base.attributes.position, live=f.mesh.geometry.attributes.position;
  const parts=f.base.userData.parts, j=parts.findIndex(p=>p.name==='leg' && p.side===s);
  const pants=shape(m=>{
    m.loft(0x313045,[[0.326,0.079,0.082],[0.363,0.088,0.089],[0.399,0.119,0.126],
      [0.535,0.129,0.151],[0.69,0.116,0.147],[0.788,0.099,0.13]],{count:16,pleats:0.085});
    m.rod(gold,[0,0.349,0],[0,0.36,0],0.09,0.09,12);
    m.transform(0,(x,y,z)=>[(x+s*0.098)*h,y*h,z*h]);
  });
  const pos=pants.geometry.attributes.position, rest=pos.clone();
  const anchors=[];
  for(let i=0;i<pos.count;i++) {
    let best=Infinity;
    for(let v=parts[j].start/3;v<parts[j+1].start/3;v++) {
      const d=Math.abs(base.getY(v)-pos.getY(i));
      if(d<best) {best=d;anchors[i]=v;}
    }
  }
  follow(f,()=>{
    anchors.forEach((v,i)=>pos.setXYZ(i,rest.getX(i)+live.getX(v)-base.getX(v),
      rest.getY(i)+live.getY(v)-base.getY(v),rest.getZ(i)+live.getZ(v)-base.getZ(v)+parts[j].rest*h*(1-rest.getY(i)/h)));
    pos.needsUpdate=true;
  });
  f.group.add(pants);
  return pants;
}

/** 短い着物の素体に伊勢袴を重ねる。髪は生成時に look で稚児髷（chigo）にする。 */
export function wearTekomai(f) {
  tint(f,'leg',0x292533,0.08);
  tint(f,'leg',cream,0.032,0.08);
  tint(f,'rigSleeve',0x793334);
  const pieces=[mount(f,'body',hat(true))];
  pieces.push(mount(f,'body',shape(m=>{
    for(const s of signs) {
      m.line(red,[[s*0.211,1.151,-0.224],[s*0.134,1.271,0],[s*0.116,1.18,0.111],[0,1.026,0.153]],0.012,5);
    }
    m.loft(0xa57430,[[0.823,0.196,0.166],[0.897,0.19,0.152]],{count:16});
  })));
  for(const s of signs) {
    const cuff=shape(m=>{
      m.rod(black,[s*0.231,0.892,0.09],[s*0.228,0.758,0.165],0.082,0.066,9);
      m.rod(red,[s*0.229,0.789,0.147],[s*0.228,0.774,0.157],0.079,0.074,9);
    });
    cuff.geometry.scale(f.spec.h,f.spec.h,f.spec.h);
    f.bindArm(cuff,s);
    f.group.add(cuff);
    pieces.push(cuff,trousers(f,s));
  }
  return pieces;
}

// 振りは肘と手首の間から下へ垂らす。腕が立っても幅がつぶれないよう、前後にゆとりを取る。
function hangingSleeve(f,s) {
  const sleeve=shape(m=>{
    for(const t of signs) {
      const start=m.positions.length;
      for(let j=0;j<5;j++) {
        const y=j*0.2;
        m.strip(j===4?0x802135:0xc64a46,[[[0,y,0],[1,y,0]],[[0,y+0.2,0],[1,y+0.2,0]]]);
      }
      for(let j=0;j<4;j++) flower(m,0.27+j%2*0.44,0.23+j*0.196,0.01,0.15,j%2?cream:0xf9a47a);
      m.transform(start,(u,v,d)=>[u,v,t*(0.051+d)]);
    }
    for(const u of [0,1]) m.strip(0xb03534,[[[u,0,-0.051],[u,0,0.051]],[[u,1,-0.051],[u,1,0.051]]]);
    m.strip(0x6e1722,[[[0,1,-0.051],[0,1,0.051]],[[1,1,-0.051],[1,1,0.051]]]);
  });
  const pos=sleeve.geometry.attributes.position, rest=pos.clone(), h=f.spec.h;
  const {E,W}=f.joints[s<0?'R':'L'];
  follow(f,()=>{
    const dx=W.x-E.x, dz=W.z-E.z, length=Math.hypot(dx,dz);
    const u=length<0.001?0:dx/length, v=length<0.001?1:dz/length;
    for(let i=0;i<pos.count;i++) {
      const a=rest.getX(i), b=rest.getY(i), d=rest.getZ(i)*h;
      const w=(a-0.5)*(0.23*h-length)*b;
      pos.setXYZ(i,E.x+dx*a+w*u+d*v,E.y+(W.y-E.y)*a-0.418*h*b,
        E.z+dz*a+w*v-d*u);
    }
    pos.needsUpdate=true;
    sleeve.geometry.computeVertexNormals();
    sleeve.geometry.computeBoundingSphere();
  });
  f.group.add(sleeve);
  return sleeve;
}

export function wearOdoriko(f) {
  tint(f,'rigSleeve',0xc64a46);
  tint(f,'rigFore',0xb63736);
  const kasa=mount(f,'head',hat(false));
  const obi=mount(f,'body',shape(m=>{
    m.loft(0xc48c3f,[[0.83,0.199,0.161],[1.018,0.194,0.164]],{count:18});
    for(const s of signs) {
      m.strip(0x76243a,[[[s*0.006,1.045,-0.173],[s*0.151,1.068,-0.169]],
        [[s*0.005,0.926,-0.237],[s*0.14,0.928,-0.215]],
        [[s*0.012,0.433,-0.232],[s*0.162,0.428,-0.217]]]);
      for(let j=0;j<4;j++) flower(m,s*0.082,0.489+j*0.12,-0.245,0.046,cream);
    }
  }));
  return [kasa,obi,...signs.map(s=>hangingSleeve(f,s))];
}
