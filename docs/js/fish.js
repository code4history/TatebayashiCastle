// 肴町の売り方の仮説。京都の挿絵・近隣の忍の記録と館林の記録を分ける（docs/research/storefronts.md）。
import * as THREE from 'three';

// 皿に横たえた魚。断面を変えて背から腹に色を付け、尾びれ・背びれを続ける。
// 魚種を特定する資料はない。大小の魚で一つの形状を共用する。
export function fishGeometry() {
  const pos = [], colors = [], indices = [];
  function vertex(x, y, z, tint) {
    pos.push(x, y, z);
    colors.push(...new THREE.Color(tint).toArray());
  }
  const sections = [[-.5,.01],[-.41,.089],[-.26,.132],[-.09,.14],[.13,.096],[.32,.028],[.345,.03]];
  for (const [i,[x,r]] of sections.entries()) {
    for (let j=0; j<12; j++) {
      const angle = j * Math.PI / 6, h = Math.cos(angle);
      vertex(x, r*h, r*.54*Math.sin(angle), h > .8 ? 0x385365 : h > .35 ? 0x829fac : h > -.3 ? 0xcbd6d2 : 0xfff1cc);
      if (i) {
        const k = i*12 + j, n = i*12 + (j+1)%12;
        indices.push(k-12,n-12,k, k,n-12,n);
      }
    }
  }
  function fin(points) {
    const k = pos.length / 3;
    for (const [x,y] of points) vertex(x,y,0,0x556b76);
    for (let i=2; i<points.length; i++) indices.push(k,k+i-1,k+i);
  }
  fin([[.31,0],[.5,.144],[.452,0],[.5,-.144]]);
  fin([[-.19,.119],[-.025,.205],[.063,.1]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// 開いた干物の左右の身、乾いた縁と中骨。尾を上にして竿に掛ける。
export function driedGeometry() {
  const p = [], colors = [], idx = [];
  const sections = [[-.5,.025],[-.41,.145],[-.2,.19],[.04,.154],[.24,.095],[.35,.026],[.49,.11]];
  for (const [i,[y,width]] of sections.entries()) {
    for (let j=0; j<9; j++) {
      const u = (j-4)/4;
      p.push(width*u, y, .031*Math.sin(Math.abs(u)*Math.PI)+.023*y*y);
      const tint = i===6 || j===0 || j===8 ? 0x805335 : j===4 ? 0xe7be86 : j%2 ? 0xc78043 : 0xde9959;
      colors.push(...new THREE.Color(tint).toArray());
      if (i && j) {
        const k = i*9+j;
        idx.push(k-10,k-9,k, k-10,k,k-1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 座標は町家の正面に沿って、横・高さ・通り側。品はすべて庇の下に納める。
export function fishCounter(f, put, near) {
  const [a,b] = f.lattice, w = b-a, mid = (a+b)/2;
  if (w < 2.1 || f.eave < .8) return;
  const deep = Math.min(f.eave-.05,.85), top = .63;
  const box = (...args) => put('box', ...args);
  const wood=0x8a5333, pine=0xbd8652, dark=0x472920;
  const mixed = f.display === '干物と少量の鮮魚';
  const hanging = mixed || f.display === '干物と桶';
  const span = Math.min(w-.22, 3.6+(f.seed%5)*.31);
  const left = mid-span/2, right = mid+span/2;
  // 町家本体の格子は残し、開け放ったように見える日陰と奥棚を重ねる。
  box(mid,(f.head+.32)/2,.081,span,f.head-.32,.036,0x201513);
  for (const x of [left,right]) box(x,f.head/2,.15,.135,f.head,.16,dark);
  box(mid,f.head-.18,.17,span,.2,.18,wood);
  box(mid,1.12,.18,span-.1,.058,.18,wood);
  box(mid,(top-.065)/2,.18,span,top-.065,.12,dark);
  const boards = Math.ceil(span/.23);
  // 奥棚の背板は外より暗くする。天板に腰板の木口を重ねない。
  if (near) {
    for (let i=0;i<boards;i++) {
      box(left+span*(i+.5)/boards,(f.head+top)/2,.109,span/boards-.009,f.head-top,.014,
        [0x3e2a21,0x36241c,0x462f24][(i+f.seed)%3]);
    }
    for (const x of [left+.13,mid+.05,right-.13]) box(x,(f.head+top)/2,.133,.073,f.head-top,.048,0x281e18);
  }
  for (let i=0; i<boards; i++) {
    box(left+span*(i+.5)/boards,(top-.065)/2,deep-.12,span/boards-.008,top-.065,.051,[0x875334,0x805035,0x935e3f][(i+f.seed)%3]);
  }
  for (const x of [left+.08,mid,right-.08]) box(x,.28,deep-.075,.1,.57,.125,dark);
  box(mid,.12,deep-.08,span,.08,.087,wood);
  for (let i=0; i<3; i++) box(mid,top-.041,.14+(deep-.14)*(i+.5)/3,span+.1,.082,(deep-.14)/3-.006,i===1?0xb38152:pine);
  function tub(x,h,z,r,high,lid) {
    const drum = (y,diam,t,color) => put('drum',x,y,z,diam,t,diam,color);
    drum(h+high/2,2*r,high,pine);
    for (const ratio of [.14,.78,.87]) drum(h+high*ratio,2*r+.012,.016,0x56381f);
    drum(h+high+.002,2*r-.037,.006,0x33221a);
    if (lid) {
      drum(h+high+.013,2*r+.02,.026,0xcb9869);
      box(x,h+high+.038,z,1.69*r,.027,.04,wood);
    }
  }
  const rack = f.head-.29;
  if (hanging) {
    box(mid,rack,.46,span,.044,.045,0xb18c53);
    for (const x of [left+.1,right-.1]) box(x,rack,.3,.038,.051,.4,wood);
  }
  if (!near) return;
  for (let i=0; i<5; i++) {
    const x = left+.31+.29*i;
    if (x>right-.2) break;
    const h = .18+((f.seed+i)%3)*.042;
    put('round',x,1.15+h*.46,.212,.205,h,.165,i%2?0x7a6650:0x694231);
    put('drum',x,1.15+h*.94,.212,.115,.06,.115,0x473022);
  }
  const d = (deep+.23)/2;
  tub(right-.36,top,d,.236,.353,true);
  if (span<2.6) return;
  if (hanging) {
    const groups=span>3.4 ? 2 : 1;
    for (let i=0;i<groups;i++) {
      const start = i===0 ? left+.31 : right-.9;
      for (let j=0;j<4;j++) {
        const x=start+j*.172;
        const len=.29+((i+j+f.seed)%4)*.032;
        const drop=.07+((j*3+f.seed)%5)*.037;
        box(x,rack-drop/2,.46,.009,drop,.009,0xe1bf83);
        put('dried',x,rack-drop-len*.4,.46,len,len,len,j%2 ? 0xffe6bb:0xffffff,.08*(j-1));
      }
    }
    // 浅い笊に開きを伏せる。店先で干しているとの断定はしない。
    const x=left+.51;
    put('drum',x,top+.022,d,.57,.044,.49,0xb48349);
    put('drum',x,top+.045,d,.535,.006,.45,0x795334);
    for (let j=-1;j<=1;j++) put('dried',x+j*.126,top+.063,d,.365,.365,.365,0xffeacf,-1.43);
  } else {
    tub(left+.41,top,d,.255,.36,true);
    tub(left+1.02,top,d,.198,.261,true);
  }
  if (mixed) {
    // 一軒に限った陳列例。産地も魚種も設定しない。
    put('drum',mid,top+.026,d,.76,.048,.48,0xb8b29a);
    put('drum',mid,top+.052,d,.706,.009,.424,0xe6dcc2);
    for (const [x,z,len] of [[-.03,-.074,.46],[.068,.077,.31]]) {
      const h=top+.061+.092*len;
      put('fish',mid+x,h,d+z,len,len,len,0xf0ebd6,-.84);
      put('round',mid+x-.375*len,h+.078*len,d+z+.009,.015,.015,.015,0x101820);
    }
  } else if (span>3.1) {
    tub(mid+.2,top,d,.18,.19,false);
    tub(right-.89,top,d,.159,.26,true);
  }
}
