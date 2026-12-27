// 建物の設計図から、通りに面した戸口と軒の位置を引く。町名や通り名から家業を推測しない。
// model3d/shapes/town_parts.py の machiya、town_shops.py の shop と shoda に対応。
export function frontage(item) {
  const v = item.values;
  if (!v || !item.xy || !Number.isFinite(item.yaw_deg)) return null;
  const w = v.width_m;
  if (!(w > 1.5)) return null;
  let door, width, eave, height, pitch, head, lattice;
  const rice = item.part === 'shoda';
  if (rice) {
    const k = v.ken_m ?? 1.818;
    door = -3.75 * k;
    width = 2 * k;
    lattice = [-2.75 * k, -.25 * k];
    pitch = v.roof_pitch ?? .49;
    height = (v.geya_z_m ?? 3.65) - .5 * k * pitch;
    eave = 1.07;
    head = Math.min(height - .2, 2.45);
  } else if (item.part === 'shop') {
    let edge = -w / 2;
    for (const [kind, span] of v.front_1f || []) {
      if (kind === 'door') {
        door = edge + span / 2;
        width = span;
      }
      if (kind === 'lattice') lattice = [edge, edge + span];
      edge += span;
    }
    pitch = v.geya_pitch;
    height = v.geya_z_m - v.geya_m * pitch;
    head = Math.min(height - .25, 2.3);
    eave = v.geya_eave_m;
  } else if (item.part === 'machiya') {
    const side = v.door_side === 'right' ? 1 : -1;
    width = Math.min(v.door_w_m ?? 1.8, .45 * w);
    door = side * (w / 2 - .18 - width / 2);
    let [la, lb] = [side * (w / 2 - .34 - width), -side * (w / 2 - .16)].sort((a,b) => a-b);
    // model3d/shapes/town_parts.py と合わせ、広い間口（4柱間以上）の端 1〜2 間は居宅壁として格子から外す。
    const bays = Math.max(1, Math.round((lb - la) / 1.82));
    const wallBays = bays >= 6 ? 2 : bays >= 4 ? 1 : 0;
    if (wallBays) {
      const cut = (lb - la) * wallBays / bays;
      if (side < 0) lb -= cut; else la += cut;
    }
    lattice = [la, lb];
    height = v.hisashi_z_m ?? 2.3;
    head = Math.min(height - .12, v.wall_height_m - .15);
    pitch = v.hisashi_pitch ?? .3;
    eave = v.hisashi_m;
  } else return null;
  if (![door,width,height,head,pitch,eave,...item.xy].every(Number.isFinite) || eave < .45 || width < .65 || head < 1.7) return null;
  const depth = Number.isFinite(v.depth_m) ? v.depth_m : 7.27;
  const wallH = v.wall_height_m ?? v.plate_m ?? 3.0;
  const roofPitch = v.roof_pitch ?? .5;
  const ridge = Number.isFinite(wallH) && Number.isFinite(roofPitch) ? wallH + .5 * depth * roofPitch : 5.5;
  return { x: item.xy[0], y: item.xy[1], yaw: item.yaw_deg * Math.PI / 180, shear: v.shear || 0,
    w, door, width, lattice, eave, height, head, pitch, depth, ridge, rice, shop: item.part === 'shop' };
}

// 商いの根拠と、陳列・色・明かりの演出は区別する。
export function frontageNote(detail) {
  const store = detail?.params?.storefront;
  if (store?.approximate) {
    const label = store.scope === "town" ? "町から推定" : "位置はおおよそ";
    const display = store.display && store.display_basis
      ? "【昼の陳列案】" + store.display + "。" + store.display_basis
      : " 暖簾や荷姿、灯りは想像で補っています。";
    return "【" + label + "】" + store.trade + "。" + store.basis + display;
  }
  if (store?.scope === "house" && store.display && store.display_basis) {
    return "【家の記録】" + store.trade + "。" + store.basis + "【昼の陳列案】" + store.display + "。" + store.display_basis;
  }
  const items = detail?.params?.items || [];
  if (items.some(it => it.part === 'shoda')) return '正田家は米穀商・質屋でした（『館林市史 特別編』「城下町と武家屋敷」71〜72頁）。俵の数や置き方、暖簾や灯りは想像で補っています。';
  if (items.some(it => it.part === 'shop' || it.part === 'machiya')) return '店先の色、暖簾や灯りは想像で補っています。この家の商売を示すものではありません。';
  return null;
}
