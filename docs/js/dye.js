// 本紺屋町・新紺屋町と臼井家の紺屋表現。
// 建築は館林の史料、軒先・藍場・高干し櫓は北斎『画本東都遊』・鍬形蕙斎『職人尽絵詞』・
// 『人倫訓蒙図彙』・広重『名所江戸百景 神田紺屋町』・益子日下田邸を参考にした推定（docs/research/storefronts.md）。
import * as THREE from 'three';

// 藍の濃淡と晒し白を主体にした設計配色（史料の色値ではない）。
const INDIGO = [0x14213d, 0x1f3a5f, 0x2f6690, 0x5b9aa8, 0xe8e4d6, 0x1f3a5f, 0x2f6690, 0xa9c9c6];
const POLE = 0x7b5638;
const BAMBOO = 0xa8925a;
const WOOD = 0x784d30;
const PINE = 0xb98756;
const DARK = 0x3b261d;
const VAT = 0x3b3532;
const STRAW = 0xc3a86f;
const INDIGO_WATER = 0x102033;

// まっすぐな裾を持ち、風にゆるやかにたわむ反物（一反もの）の曲面。
export function boltGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 6, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const drop = .5 - p.getY(i); // 0(上端)〜1(下端)
    const wave = .055 * Math.sin(drop * Math.PI * 1.35) * drop + .018 * Math.cos(x * Math.PI) * drop;
    p.setZ(i, wave);
  }
  g.computeVertexNormals();
  return g;
}

// 竿に掛けて垂らす藍の綛糸（かせ糸）の束。上部で結び、下部がふっくらと輪になる形。
export function skeinGeometry() {
  const pos = [], indices = [];
  const rings = [[-.5, .19], [-.36, .27], [-.12, .23], [.16, .18], [.38, .12], [.5, .06]];
  const segs = 12;
  for (let i = 0; i < rings.length; i++) {
    const [y, r] = rings[i];
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const rib = 1 + .15 * Math.sin(j * 3 + i * .6);
      pos.push(r * rib * Math.cos(a), y, r * .68 * rib * Math.sin(a));
      if (i) {
        const k = i * segs + j;
        const n = i * segs + (j + 1) % segs;
        indices.push(k - segs, n - segs, k, k, n - segs, n);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// 箍掛けの木桶・結桶・手桶。night で伏せる場合は底を上にして置く。
function tub(put, x, y, d, r, h, night, waterColor = INDIGO_WATER, uprightOnly = false) {
  if (night && uprightOnly) return;
  const flip = night;
  const drum = (yy, diam, t, col) => put('drum', x, yy, d, diam, t, diam, col);
  drum(y + h / 2, 2 * r, h, PINE);
  for (const ratio of [.18, .78]) drum(y + h * ratio, 2 * r + .014, .022, DARK);
  if (flip) {
    drum(y + h + .008, 2 * r - .012, .018, 0x9b6e44);
  } else {
    drum(y + h - .025, 2 * r - .04, .012, waterColor);
  }
}

// 軒下の簀の子（板敷き）。
function duckboard(put, x, d, w, depth) {
  put('box', x, .022, d, w, .028, depth - .08, DARK);
  const n = Math.max(4, Math.round(w / .14));
  for (let i = 0; i < n; i++) {
    const xx = x + ((i + .5) / n - .5) * w;
    put('box', xx, .048, d, w / n - .02, .022, depth, 0x9c7249);
  }
}

// 戸口脇の縦長看板（北斎『画本東都遊』参考。文字は描かない）。
function signboard(put, f) {
  const side = f.door < 0 ? -1 : 1;
  const x = Math.max(-f.w / 2 + .24, Math.min(f.w / 2 - .24, f.door + side * (f.width / 2 + .24)));
  put('box', x, 1.15, .14, .34, 1.08, .036, DARK);
  put('box', x, 1.15, .155, .26, .96, .018, 0x6b5138);
}

// 裏庭の高干し櫓（広重『神田紺屋町』・北斎参考、館林の屋根に合わせ地面から立てる）。
// 遠景でも町の特徴が見えるよう near=false でも柱と反物を描く。
function yardTower(put, f, near, night) {
  const back = f.yardBack;
  if (!Number.isFinite(back) || back < 6) return;
  const bd = -back;
  // 通り（目の高さ1.5m）から屋根越しに2m前後が見えるよう棟高より3.3m高く立てる。
  const th = Math.max(7.8, Math.min(9.6, (f.ridge || 5.5) + 3.3));
  const tw = Math.min(4.4, Math.max(2.8, f.w * .6));
  const td = 1.35;
  // 四隅の丸太柱
  for (const sx of [-.5, .5]) {
    for (const sz of [-.5, .5]) {
      put('drum', sx * tw, th / 2, bd + sz * td, .14, th, .14, POLE);
    }
  }
  // 水平の貫・渡し竿
  for (const sz of [-.5, .5]) {
    put('drum', 0, th - .14, bd + sz * td, .07, tw + .6, .07, BAMBOO, 0, Math.PI / 2);
    put('box', 0, th - 1.65, bd + sz * td, tw + .25, .075, .075, WOOD);
    put('box', 0, 2.8, bd + sz * td, tw + .25, .085, .085, WOOD);
  }
  for (const sx of [-.5, .5]) {
    for (const h of [2.8, th - 1.65, th - .25]) {
      put('box', sx * tw, h, bd, .075, .075, td + .25, WOOD);
    }
  }
  // 脇に立て掛けた掛け竿（昼夜とも残す）
  if (near) {
    put('drum', tw * .5 + .38, 2.8, bd + td * .45, .05, 5.8, .05, BAMBOO, .16);
  }
  if (night) return;
  // 昼のみ：長い反物（二つ折りで両側へ垂らすイメージ）を藍の濃淡・晒し白で掛ける
  const len = Math.min(6.0, th - 1.4);
  const cols = Math.max(3, Math.floor(tw / .65));
  for (let row = 0; row < 2; row++) {
    const zPos = bd + (row ? .5 : -.5) * td;
    const count = row === 0 ? cols : Math.max(2, cols - 1);
    for (let i = 0; i < count; i++) {
      const x = ((i + .5) / count - .5) * (tw - .35);
      const drop = len - ((f.seed + i * 3 + row) % 3) * .3;
      const tint = INDIGO[(f.seed + i + row * 2) % INDIGO.length];
      put('bolt', x, th - .16 - drop / 2, zPos + .04, .38, drop, 1, tint);
    }
  }
}

// 軒先の高い干し竿と垂れ布（北斎『画本東都遊』型）。
function eaveClothRack(put, f, near, night, lightMode = false) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2;
  const span = Math.min(lightMode ? 2.1 : 3.2, b - a - .15);
  if (span < 1.1) return;
  const poleH = Math.min(3.15, Math.max(2.75, f.height + .45));
  const d = f.eave + .18;
  // 支柱と横竿（昼夜とも残す）
  for (const s of [-.5, .5]) {
    put('drum', cx + s * span, poleH / 2, d, .06, poleH, .06, POLE);
  }
  put('drum', cx, poleH - .08, d, .045, span + .36, .045, BAMBOO, 0, Math.PI / 2);
  if (!night) {
    const count = Math.max(2, Math.min(lightMode ? 3 : 5, Math.floor(span / .52)));
    for (let i = 0; i < count; i++) {
      const x = cx + ((i + .5) / count - .5) * (span - .28);
      const len = Math.min(poleH - .78, 1.82 + ((f.seed + i) % 3) * .16);
      const tint = INDIGO[(f.seed + i * 2) % INDIGO.length];
      put('bolt', x, poleH - .1 - len / 2, d + .035, .36, len, 1, tint);
    }
  }
  if (near) {
    const boardW = Math.min(1.15, span * .55);
    duckboard(put, cx - span * .18, Math.max(.46, f.eave - .28), boardW, .68);
    tub(put, cx - span * .18, .06, Math.max(.46, f.eave - .28), .37, .26, night);
    tub(put, cx + span * .28, 0, Math.max(.42, f.eave - .32), .15, .28, night, INDIGO_WATER, true);
  }
}

// 開けた土間の藍場と結桶（鍬形蕙斎『職人尽絵詞』・『人倫訓蒙図彙』・益子日下田邸参考）。
function vatWorkshop(put, f, near, night) {
  const [a, b] = f.lattice;
  const w = b - a, cx = (a + b) / 2;
  if (w < 1.8) return;
  const span = Math.min(w - .14, 3.5);
  const left = cx - span / 2, right = cx + span / 2;
  if (!night) {
    // 昼：格子を開け放した暗い土間開口と奥の板壁・棚に見せる（本体壁 d=0 の手前へ重ねる）
    put('box', cx, f.head / 2, .078, span, f.head, .032, 0x1d1614);
    for (const x of [left, right]) put('box', x, f.head / 2, .13, .13, f.head, .14, DARK);
    put('box', cx, f.head - .07, .13, span + .12, .14, .14, WOOD);
    // 脇に寄せた引き戸
    put('box', right - .2, f.head / 2, .14, .36, f.head - .12, .05, 0x563928);
    if (near) {
      // 奥の板壁の桟と道具棚・小甕
      const boards = Math.max(6, Math.ceil(span / .28));
      for (let i = 0; i < boards; i++) {
        put('box', left + span * (i + .5) / boards, f.head / 2, .102, span / boards - .012, f.head - .14, .014,
          [0x31231c, 0x2b1e18, 0x382820][(i + f.seed) % 3]);
      }
      put('box', cx - .15, 1.28, .15, span - .55, .055, .18, WOOD);
      for (let i = 0; i < 4; i++) {
        const jx = left + .42 + i * .58;
        if (jx > right - .6) break;
        put('round', jx, 1.43, .16, .2, .22, .18, i % 2 ? 0x4d3c32 : 0x5c4738);
        put('drum', jx, 1.54, .16, .11, .05, .11, DARK);
      }
      // 土間の踏み固めた床（甕を埋める暗い土場）
      const floorW = Math.min(span - .95, 1.85);
      const floorX = left + .22 + floorW / 2;
      put('box', floorX, .035, .44, floorW, .07, .66, 0x352c25);
      // 土間に埋めた藍甕（2×2口）の縁・藁の円座蓋・藍液の面
      const cols = floorW >= 1.45 ? 2 : 1;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          const vx = left + .58 + c * .72;
          const vd = .29 + r * .33;
          if (vx > left + floorW - .15 || vd > f.eave - .08) continue;
          put('drum', vx, .14, vd, .54, .21, .54, VAT);
          const openVat = (r === 1 && c === 0);
          if (openVat) {
            put('drum', vx, .248, vd, .45, .012, .45, 0x0b172b);
            // 攪拌棒を斜めに立て掛ける
            put('drum', vx + .12, .62, vd - .02, .032, .96, .032, WOOD, .24);
          } else {
            // 円座状の藁蓋
            put('drum', vx, .262, vd, .52, .042, .52, STRAW);
            put('drum', vx, .29, vd, .14, .025, .14, WOOD);
          }
        }
      }
      // 軒先の大型結桶（腰の高さ）と手桶
      const tubX = right - .56;
      tub(put, tubX, 0, Math.min(f.eave - .2, .58), .4, .7, false);
      tub(put, tubX - .56, 0, Math.min(f.eave - .16, .66), .16, .29, false);
    }
  } else if (near) {
    // 夜：戸を閉め、伏せた桶だけ残す
    tub(put, right - .56, 0, Math.min(f.eave - .2, .58), .37, .34, true);
  }
  // 脇壁に立て掛けた型付け用の長板（甕と重ならない左端の外側へ寄せる）
  if (near) {
    const bx = Math.max(a + .22, left - .26);
    for (let i = 0; i < 2; i++) {
      put('box', bx + i * .06, 1.0, .18 + i * .05, .36, 1.98, .032, i === 0 ? 0x7c5b3e : 0x997c5b, -.11);
    }
  }
}

// 軒先の藍の綛糸（かせ糸）干しと水桶（安政期館林「木綿・同糸・同縞類」推定）。
function skeinRack(put, f, near, night) {
  const [a, b] = f.lattice;
  const cx = (a + b) / 2;
  const span = Math.min(3.0, b - a - .16);
  if (span < 1.1) return;
  const poleH = Math.min(2.22, f.height - .14);
  // 庇先の明るい位置に出し、背後の暗い格子に対して藍と白の綛糸が映えるようにする
  const d = f.eave + .06;
  for (const s of [-.5, .5]) {
    put('drum', cx + s * span, poleH / 2, d, .055, poleH, .055, POLE);
  }
  put('drum', cx, poleH - .05, d, .042, span + .32, .042, BAMBOO, 0, Math.PI / 2);
  if (!night) {
    const n = Math.max(5, Math.min(11, Math.floor(span / .26)));
    for (let i = 0; i < n; i++) {
      const x = cx + ((i + .5) / n - .5) * (span - .22);
      const len = .68 + ((f.seed + i) % 3) * .055;
      const tint = INDIGO[(f.seed + Math.floor(i / 2)) % INDIGO.length];
      put('skein', x, poleH - .07 - len / 2, d, .21, len, .15, tint);
    }
  }
  if (near) {
    const td = Math.max(.46, f.eave - .26);
    duckboard(put, cx - .12, td, Math.min(1.1, span * .52), .64);
    tub(put, cx - .24, .06, td, .35, .26, night);
    tub(put, cx + .34, 0, td + .04, .16, .28, night, INDIGO_WATER, true);
  }
}

// 紺屋の店先・裏手を描画。display に応じて昼夜の構成を切り替える。
export function dyeFront(f, put, near, night) {
  if (!f.lattice) return;
  const d = f.display || '';
  if (d === '藍暖簾と手桶（表構えの仮設）') {
    if (near) {
      signboard(put, f);
      const [a, b] = f.lattice;
      const x = f.door < 0 ? a + .45 : b - .45;
      tub(put, x, 0, Math.max(.4, f.eave - .32), .16, .29, night, INDIGO_WATER, true);
    }
    return;
  }
  if (near) signboard(put, f);
  if (d === '軒先の干し布と裏手の高干し櫓') {
    yardTower(put, f, near, night);
    eaveClothRack(put, f, near, night, true);
  } else if (d === '開けた土間の藍場と結桶') {
    vatWorkshop(put, f, near, night);
  } else if (d === '軒先の藍の綛糸干しと水桶') {
    skeinRack(put, f, near, night);
  } else if (d === '格子と軒先の干し布') {
    eaveClothRack(put, f, near, night, false);
  } else {
    // 旧データ互換：display 未指定の染物は控えめな軒竿＋水桶のみ（小売台や多色巻き物は出さない）
    eaveClothRack(put, f, near, night, true);
  }
}
