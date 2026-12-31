// 獅子頭の渡御（外加法師 shishi・外伴木 shishi2）の共通の部品。
// - 先頭の人は rigFigure + wearLionHead で、両手で獅子頭の下縁を握り、向き・かしげ・うなずき・口を操る。
// - 後ろの人は rigFigure で、両手を上げて唐草の幕を頭の上で支える。
// - 歩みの位相から id 由来のずれを打ち消し、先頭から尾へそろったムカデの波を伝える。
import * as THREE from 'three';

import { makeShishiCloth, wearLionHead } from '../legend_props.js';
import { rigFigure } from '../legend_rig.js';

/** 股引・脚絆の若者（chugen）の 1 歩周期（m）。 */
export const SHISHI_CYCLE = 1.22;

/**
 * id に付く既定の位相ずれ（id * 0.371）を打ち消し、先頭から i 番目ごとに lag 周期だけ遅れる travel を返す。
 */
export function syncedTravel(baseTravel, id, i, lag = 0.16, cycle = SHISHI_CYCLE) {
  return baseTravel - (id * 0.371 + i * lag) * cycle;
}

/**
 * 獅子の一座（先頭 1 人 + 後ろの担ぎ手 + 獅子頭 + 唐草の幕）。
 * 三角形数を 6 万以下に余裕で収めるため、先頭だけ detail: true、幕の中の後ろの人は detail: false にする（8 人で計約 3.7 万）。
 */
export function buildShishiTroupe({ variant = 0, count = 8, id0 = 111, seed = 1, role = 'chugen' } = {}) {
  const group = new THREE.Group();
  const men = Array.from({ length: count }, (_, i) => {
    const f = rigFigure({ role, id: id0 + i, seed: i % 6, detail: i === 0 });
    f.group.userData.label = i === 0 ? '先頭' : `担ぎ手${i + 1}`;
    if (i) f.group.userData.covered = '獅子の幕の中'; // 頭は幕に隠れるので、粗い形でよい
    // 頭のてっぺんになりうる点（髷・頭のてっぺん・後ろ頭）の番号を、1 度だけ控えておく（毎こま、全部の頂点を見ない）。うつむくと、後ろ頭がいちばん高くなる
    const pos = f.base.attributes.position, parts = f.base.userData.parts, n = parts.findIndex((q) => q.name === 'head');
    const tops = [0, 20, 40, 60, 80].map((deg) => {
      const s = Math.sin((deg * Math.PI) / 180), k = Math.cos((deg * Math.PI) / 180);
      let best = -Infinity, at = 0;
      for (let q = parts[n].start / 3; q < (parts[n + 1]?.start ?? pos.count * 3) / 3; q++) { const v = k * pos.getY(q) - s * pos.getZ(q); if (v > best) (best = v), (at = q); }
      return at;
    });
    f.userData = { tops: [...new Set(tops)] };
    return f;
  });
  const worn = wearLionHead(men[0], { variant });
  const cloth = makeShishiCloth({ men: count, seed });
  cloth.mesh.userData.label = '獅子幕';
  cloth.mesh.userData.touch = false;
  group.add(...men.map((m) => m.group), cloth.mesh);

  const v3 = new THREE.Vector3(), crown = new THREE.Vector3();
  const ridge = [];
  /** いまの姿の、頭のてっぺん（その人の局所の点）。 */
  const topOf = (f) => {
    const P = f.mesh.geometry.attributes.position;
    return crown.fromBufferAttribute(P, f.userData.tops.reduce((a, b) => (P.getY(b) > P.getY(a) ? b : a)));
  };

  /**
   * 毎こま更新。
   * - poses: 長さ count の配列。各要素 { x, y, z, yaw, travel, stride, run, stoop, bow, drop, feet, roll, pitch, visible, air, sidestep, close, clothDrop }
   * - lionPose: { jaw, turn, nod, roll }
   */
  function update(poses, lionPose, c, { tailLen = 0.85, tailSway = 0 } = {}) {
    let shown = 0;
    for (let i = 0; i < count; i++) {
      const f = men[i];
      const p = poses[i];
      const vis = p && p.visible !== false;
      f.group.visible = vis;
      if (!vis) continue;
      shown = i + 1;
      // わざと跳ぶ・踏ん張る・玉突きになる瞬間だけ点検の印を付ける
      f.group.userData.air = !!p.air;
      f.group.userData.sidestep = !!p.sidestep;
      f.group.userData.close = !!p.close;

      c.put(f.group, p.x, p.y, p.z ?? 0, p.yaw, true);
      if (p.roll) f.group.rotation.z = p.roll;
      else f.group.rotation.z = 0;
      if (p.pitch) f.group.rotation.x = p.pitch;
      else f.group.rotation.x = 0;

      const stoop = p.stoop ?? (i === 0 ? 0.16 : 0.24);
      const drop = p.drop ?? 0;
      const poseBase = {
        travel: p.travel ?? 0,
        stride: p.stride ?? 0,
        run: !!p.run,
        stoop,
        bow: p.bow ?? 0,
        drop,
        feet: p.feet,
        stance: p.stance,
        depth: p.depth,
      };

      if (i === 0) {
        f.set(poseBase);
        worn.update(lionPose);
        f.set({ ...poseBase, hands: f.grab(worn.lion) });
      } else {
        // 後ろの人: 両手を頭の前上（幕の内側）へ上げて幕を支える。しゃがんだときは、先に体だけを曲げて、手を、頭のてっぺんより下に収める（幕を突き破らない）
        const depth = p.depth ?? 0;
        let lift = Math.max(0.72, (p.handLift ?? 1.46) - stoop * 0.24 - drop * 0.85 - depth * 0.42);
        if (depth > 0.05) {
          f.set(poseBase);
          lift = Math.min(lift, topOf(f).y - 0.12);
        }
        const fwd = (p.handFwd ?? 0.15) + stoop * 0.14 + depth * 0.14;
        const spread = p.handSpread ?? 0.20;
        f.set({
          ...poseBase,
          hands: {
            R: { p: [-spread, lift, fwd], axis: [0, 0, 1], hold: 'flat', n: [0, 1, 0] },
            L: { p: [spread, lift, fwd], axis: [0, 0, 1], hold: 'flat', n: [0, 1, 0] },
          },
        });
      }
    }

    // 幕: 先頭 = 獅子頭の後ろ縁、中間 = 各人の実際の頭頂（boundingBox.max.y）より少し上、末尾 = 尾の端
    cloth.mesh.visible = shown >= 2;
    if (cloth.mesh.visible) {
      group.updateMatrixWorld(true);
      ridge.length = 0;
      worn.rim.getWorldPosition(v3);
      ridge.push({ x: v3.x, y: v3.y + 0.02, z: v3.z, ground: c.groundAt(v3.x, -v3.z) });
      for (let i = 1; i < shown; i++) {
        // いまの頭のてっぺんの、真上 10 cm に背筋を張る。前かがみで走っても、ばったりしゃがんでも、頭と髷が幕を突き破らない
        topOf(men[i]).applyMatrix4(men[i].group.matrixWorld);
        v3.copy(crown).y += 0.1;
        ridge.push({ x: v3.x, y: v3.y, z: v3.z, ground: c.groundAt(v3.x, -v3.z) });
      }
      const last = men[shown - 1];
      const lastTop = topOf(last).y;
      const tailY = Math.max(0.75, lastTop - 0.34);
      v3.set(tailSway, tailY, -tailLen).applyMatrix4(last.group.matrixWorld);
      ridge.push({ x: v3.x, y: v3.y, z: v3.z, ground: c.groundAt(v3.x, -v3.z) });
      cloth.set(ridge, c.ms);
    }
  }

  function look(name) {
    group.updateMatrixWorld(true);
    if (name === 'hand') return men[0].R.getWorldPosition(new THREE.Vector3());
    if (name === 'head') return worn.lion.getWorldPosition(new THREE.Vector3());
    if (name === 'foot') {
      const m = men[Math.min(2, count - 1)].group;
      return new THREE.Vector3(0, 0.35, 0).applyMatrix4(m.matrixWorld);
    }
    return men[0].group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.3, 0));
  }

  return { group, men, worn, cloth, update, look };
}
