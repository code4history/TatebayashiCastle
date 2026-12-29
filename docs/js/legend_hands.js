// 原点は握りの中心。親指側が +Y、手首は −Z。左右の反転で面の向きは変えない。
function hand(m, side, skin, kind) {
  const flat = kind === 'flat', pinch = kind === 'pinch';
  const x = side * (flat ? 0 : 0.021);
  const rod = (a,b,r,t=r,n=4) => m.rod(skin,a,b,r,t,n);
  const base = [0,0,-0.061], palm = [x,0,flat ? 0.002 : -0.006];
  // 手の甲から手首へ絞る。
  const start = m.positions.length;
  rod(base,palm,0.024,0.042,m.detail?6:5);
  m.transform(start,(u,v,z)=>[u*0.48+x*0.52*Math.max(0,Math.min(1,(z+0.061)/0.055)),v,z]);
  if (!m.detail) {
    rod(palm,flat?[0,0,0.058]:[-side*0.019,0,0.019],0.031,0.018,5);
    rod([x,0.024,-0.027],[-side*0.021,0.028,0],0.014,0.01,3);
    return;
  }
  for (let i=0;i<4;i++) {
    const y=0.027-i*0.018, r=i===3?0.008:0.0095;
    const root=[x,y,-0.011];
    if (flat) {
      rod(root,[0,y*1.08,[0.053,0.061,0.056,0.043][i]],r,r*0.8,5);
    } else {
      const bent=pinch && i>0;
      const joint=[side*0.013,y,bent?0.007:pinch?0.017:0.025];
      rod(root,joint,r*1.15,r);
      rod(joint,[side*(bent?-0.006:-0.022),y,bent?-0.017:pinch?0.008:0.012],r,r*0.88);
    }
  }
  rod([x,0.022,-0.042],[flat?0:-side*0.023,0.039,flat?0.019:-0.008],0.015,0.012);
  if (!flat) rod([-side*0.023,0.039,-0.008],[-side*(pinch?0.016:0.025),0.019,pinch?-0.004:0.012],0.012,0.01);
}

export function fistHand(m,side,skin) { hand(m,side,skin,'fist'); }
export function flatHand(m,side,skin) { hand(m,side,skin,'flat'); }
export function pinchHand(m,side,skin) { hand(m,side,skin,'pinch'); }
