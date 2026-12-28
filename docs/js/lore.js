// 伝説の小さな演出。近くに寄ったときだけ動かし、資料を調べる表示（根拠の色分け・いまの地図）では出さない。
// 史実の物ではない。物の番号・当たり判定・設計図には手を加えない（説明は、見どころの文に書く）。
import * as THREE from 'three';

import { LORE, kameStep } from './lore_step.js';

function goldTurtle() {
  const g = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: 0xe0b23a, emissive: 0x8a5a08, emissiveIntensity: 0.5 });
  const deep = new THREE.MeshLambertMaterial({ color: 0xb98a20, emissive: 0x5a3a04, emissiveIntensity: 0.4 });
  const ball = new THREE.SphereGeometry(0.5, 20, 12);
  const part = (mat, sx, sy, sz, x, y, z) => {
    const m = new THREE.Mesh(ball, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // 前は +z。甲羅・腹・頭・尾・4 本の脚
  part(gold, 0.30, 0.17, 0.36, 0, 0.10, 0);
  part(deep, 0.27, 0.06, 0.33, 0, 0.055, 0);
  // 甲羅の亀甲の筋（細い帯を 3 本ずつ）
  for (const z of [-0.09, 0, 0.09]) part(deep, 0.302, 0.150, 0.012, 0, 0.105, z);
  for (const x of [-0.075, 0.075]) part(deep, 0.012, 0.160, 0.34, x, 0.105, 0);
  const head = part(gold, 0.085, 0.075, 0.11, 0, 0.105, 0.225);
  part(deep, 0.03, 0.03, 0.09, 0, 0.06, -0.20);
  const legs = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) legs.push(part(gold, 0.085, 0.045, 0.11, sx * 0.145, 0.03, sz * 0.125));
  const eye = new THREE.MeshBasicMaterial({ color: 0x1a1208 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(ball, eye);
    e.scale.setScalar(0.016);
    e.position.set(sx * 0.03, 0.125, 0.262);
    g.add(e);
  }
  // 甲羅の上のきらめき（加算の光の板）
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,244,190,1)');
  gr.addColorStop(0.25, 'rgba(255,214,110,0.55)');
  gr.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 64, 64);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  glow.position.set(0, 0.22, 0);
  g.add(glow);
  return { group: g, gold, head, legs, glow };
}

export class Lore {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.items = LORE.map((d) => ({ ...d, ...goldTurtle() }));
    for (const it of this.items) this.group.add(it.group);
  }

  /**
   * 毎フレーム呼ぶ。近くに動く物があれば真を返す（描き続けてもらうため）。
   * @param {number} ms いまの時刻（ミリ秒）
   * @param {boolean} enabled 近景を出してよいか（ふつうの色・近い視点）
   */
  update(world, focus, enabled, ms) {
    let alive = false;
    const on = enabled && !world.layerOff.has('town');
    for (const it of this.items) {
      const near = on && Math.hypot(focus.x - it.x, focus.y - it.y) < 70;
      it.group.visible = near;
      if (!near) continue;
      const st = kameStep(ms / 1000);
      const a = (it.heading * Math.PI) / 180;
      const x = it.x + Math.sin(a) * it.run * st.along;
      const y = it.y + Math.cos(a) * it.run * st.along;
      const z = world.groundZ(x, y);
      if (z == null) {
        it.group.visible = false;
        continue;
      }
      const sway = st.walking ? Math.sin(ms / 260) : 0;
      it.group.position.set(x, z + 0.01, -y);
      it.group.rotation.set(0, Math.PI - a + sway * 0.10, 0);
      it.group.scale.setScalar(Math.max(0.001, st.scale));
      it.legs.forEach((leg, i) => { leg.position.z = (i < 2 ? 0.125 : -0.125) + (st.walking ? Math.sin(ms / 260 + (i % 3 ? Math.PI : 0)) * 0.03 : 0); });
      it.head.position.z = 0.225 + (st.walking ? 0.012 * Math.sin(ms / 520) : 0);
      it.gold.emissiveIntensity = 0.35 + 0.65 * st.shine;
      it.glow.scale.setScalar(0.25 + 0.55 * st.shine);
      it.glow.material.opacity = 0.25 + 0.75 * st.shine;
      alive = true;
    }
    this.group.visible = alive;
    return alive;
  }
}
