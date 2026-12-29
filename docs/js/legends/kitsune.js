// 狐の尾曳き（宵稲荷・夜明稲荷）の共通の部品。
// - 純粋な動きの計算（three.js に頼らない）と、白狐・松明の火・光る尾の跡（縄張りの線）・光の粒の 3D 表現。
import * as THREE from 'three';

import { makeFox } from '../legend_beasts.js';
import { glowSprite, glowTexture, groundGlow, part, parts } from '../legend_kit.js';
import { angDiff, clamp, clamp01, hash, lerp, sm } from '../legend_core.js';

/** 白狐の大きさ（実物の約 2 倍。鳥居を無理なくくぐり、中景でもくっきり見える寸法）。 */
export const FOX_SCALE = 1.6;
/** 駆け足 1 周期（makeFox の脚が 1 回転する間）で進む距離（m）。足の運びと走る速さを合わせる。 */
export const FOX_STRIDE = 1.85;

/**
 * 道筋 tr の長さ s の位置・向き・曲がるときの傾き（bank: rad。右曲がりで正・左曲がりで負）を返す（three.js 非依存）。
 */
export function foxSample(tr, s, v = 0) {
  const p = tr.at(s);
  const a = tr.at(Math.max(0, s - 0.9));
  const b = tr.at(Math.min(tr.len, s + 0.9));
  const turn = angDiff(a.yaw, b.yaw); // 正 = 右折、負 = 左折
  const bank = clamp((turn / 38) * clamp01(v / 2.2) * 0.34, -0.34, 0.34);
  return { x: p.x, y: p.y, yaw: p.yaw, bank };
}

/**
 * 狐の尾曳きの 3D 一式（白狐・松明の灯りと火の粉・地面に沿う光る縄張りの帯・光の粒）。
 * track: legend_core.js の track（尾の跡の帯を張る道筋）。
 */
export function buildKitsune({ track: tr, scale = FOX_SCALE, macroTrails = [], rampartRings = [] } = {}) {
  const group = new THREE.Group();

  // 白狐本体: foxWrap（世界の位置と向き）→ foxTilt（坂の傾き・曲がりの傾き・跳躍）→ fox
  const foxRig = makeFox();
  const fox = foxRig.group;
  fox.scale.setScalar(scale);
  // 途中で狐だけを光の粒へ薄められるよう、fade() に上書きされない設定にする
  const foxMats = [];
  fox.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      m.userData.solid = false;
      foxMats.push(m);
    }
  });
  const foxBody = fox.children[0];
  const foxTail = fox.children[fox.children.length - 1];
  const foxTilt = new THREE.Group();
  foxTilt.add(fox);
  const foxWrap = new THREE.Group();
  foxWrap.userData.label = '白狐';
  foxWrap.add(foxTilt);
  group.add(foxWrap);

  // 尾の淡い光（尾の先に添える）
  const tailGlow = groundGlow(0xfff4cf, 1.35, 0.55);
  tailGlow.userData.ghost = true;
  const tailTip = part(fox, 'tailTip');
  if (tailTip) {
    tailGlow.position.set(0, 0.08, -0.05);
    tailTip.add(tailGlow);
  } else {
    tailGlow.position.set(0, 0.35, -0.95);
    fox.add(tailGlow);
  }

  // 松明の火（狐の先を照らす温かい灯りと、揺らめく火の粉）
  const torchGroup = new THREE.Group();
  torchGroup.userData.ghost = true;
  const torchHalo = glowSprite(0xffa642, 2.2, 0.85);
  const torchCore = glowSprite(0xfff5cb, 0.72, 1.0);
  torchGroup.add(torchHalo, torchCore);
  const SPARKS = 14;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xffd578, size: 0.16, map: glowTexture(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  torchGroup.add(sparks);
  group.add(torchGroup);

  // 光る尾の跡（地面の起伏に沿う 5 列リボン: 中心だけ明るく、両端は 0 へやわらかく溶けて管に見えない）
  const NS = 104;
  const COLS = 5;
  const COL_OFF = [-1.0, -0.38, 0.0, 0.38, 1.0];
  const COL_PROF = [0.0, 0.32, 1.0, 0.32, 0.0];
  function makeSoftRibbon(nSeg) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nSeg * COLS * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nSeg * COLS * 3), 3));
    const idx = [];
    for (let i = 0; i < nSeg - 1; i++) {
      for (let j = 0; j < COLS - 1; j++) {
        const a = i * COLS + j, b = a + COLS;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.userData.ghost = true;
    return { mesh, geo, mat, nSeg };
  }
  const ribbonObj = makeSoftRibbon(NS);
  const ribbon = ribbonObj.mesh;
  group.add(ribbon);

  // 遠景の縄張り線（宵稲荷のクレーン俯瞰で城の堀・通りを夜明稲荷までなぞる細い金色の光線）
  const macros = macroTrails.map((cfg) => {
    const r = makeSoftRibbon(cfg.segs ?? 160);
    const headSp = glowSprite(0xffd44c, 6.0, 0);
    headSp.userData.ghost = true;
    const endSp = glowSprite(0xffcc44, 12.0, 0);
    endSp.userData.ghost = true;
    group.add(r.mesh, headSp, endSp);
    return { ...cfg, ...r, headSp, endSp };
  });

  // 城の外まわりの土居と堀のふちの輪郭線（3 列の細い金色リボン。夜明稲荷到着後に順にぽうっと浮かび上がる）
  const RCOLS = 3;
  const ROFF = [-1.0, 0.0, 1.0];
  const RPROF = [0.0, 1.0, 0.0];
  const rings = rampartRings.map((flat) => {
    const nPts = Math.floor(flat.length / 2);
    // 各点の局所座標と外向き単位法線を前計算（画面で毎こま計算しない）
    const pts = [];
    for (let i = 0; i < nPts; i++) pts.push([flat[i * 2], flat[i * 2 + 1]]);
    const norms = [];
    for (let i = 0; i < nPts; i++) {
      const prev = pts[(i - 1 + nPts - 1) % (nPts - 1)];
      const next = pts[(i + 1) % (nPts - 1)];
      let dx = next[0] - prev[0], dy = next[1] - prev[1];
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl; dy /= dl;
      norms.push([-dy, dx]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nPts * RCOLS * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nPts * RCOLS * 3), 3));
    const idx = [];
    for (let i = 0; i < nPts - 1; i++) {
      for (let j = 0; j < RCOLS - 1; j++) {
        const a = i * RCOLS + j, b = a + RCOLS;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData.ghost = true;
    group.add(mesh);
    return { mesh, geo, mat, pts, norms, nPts };
  });

  // 光の粒（飛び出しの霊気／社へ吸い込まれて消える粒）
  const MOTES = 64;
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff0be, size: 0.28, map: glowTexture(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  motes.userData.ghost = true;
  group.add(motes);

  const v3 = new THREE.Vector3();

  function update(st, c) {
    const f = st.fox;
    const t = c.t;
    const fadeK = st.fade ?? 1;

    // 1. 白狐の配置と姿勢
    foxWrap.visible = f.a > 0.01;
    if (foxWrap.visible) {
      c.put(foxWrap, f.x, f.y, 0, f.yaw, true);
      // 地面の前後 0.65 m の高低差から、坂に沿うピッチを求める（下り坂で正 = 鼻先が下）
      const rad = ((c.stage[2] + f.yaw) * Math.PI) / 180;
      const fx = Math.sin(rad), fy = Math.cos(rad);
      const [wx, wy] = c.at(f.x, f.y);
      const gAhead = c.groundAt(wx + fx * 0.65, wy + fy * 0.65);
      const gBehind = c.groundAt(wx - fx * 0.65, wy - fy * 0.65);
      const slopePitch = clamp(-Math.atan2(gAhead - gBehind, 1.3), -0.52, 0.52) * (1 - f.sit * 0.75);

      // 走る速さと足の運びを合わせる（距離 travel から位相を決めるので滑らない）
      const stridePh = (f.travel / FOX_STRIDE) * Math.PI * 2;
      const foxMs = f.running ? stridePh * 110 : t * 1000;
      foxRig.update({ running: f.running, sit: f.sit, trail: f.trail }, foxMs);

      // 跳躍のピッチ（上がり始めで鼻先を上げ、着地前に鼻先を前下へ）＋ 坂の傾き ＋ コーナーの内傾
      const bow = f.bow ?? 0;
      const glance = f.glance ?? 0;
      const crouch = f.crouch ?? 0;
      foxTilt.position.set(0, (f.hop ?? 0) - crouch * 0.055 * scale, 0);
      foxTilt.rotation.order = 'YXZ';
      foxTilt.rotation.set(slopePitch + (f.pitch ?? 0) + crouch * 0.14, glance * 0.24, f.bank ?? 0);

      // 座って礼をする（頭と背を伏せ、尾の付け根も胴に合わせて密着させるので千切れない）
      if (foxBody) {
        foxBody.rotation.x += bow * 0.26;
      }
      if (foxTail) {
        if (bow > 0.001) {
          // body の回転（原点軸）による尾の付け根のわずかな浮き・後退を補正して密着させる
          foxTail.position.y += bow * 0.075;
          foxTail.position.z += bow * 0.05;
          foxTail.rotation.x += bow * 0.15;
        }
        if (f.tailSwing !== undefined) foxTail.rotation.y += f.tailSwing;
      }
      const alert = f.earAlert ?? 0;
      parts(fox, 'ears').forEach((e, i) => {
        const s = i ? -1 : 1;
        const runWag = f.running ? 0.14 * Math.sin(stridePh * 0.5 + i) : 0.04 * Math.sin(t * 2.1 + i);
        e.rotation.z = s * (-0.18 * alert + runWag);
        e.rotation.x = 0.14 * alert - 0.12 * (f.running ? 1 : 0);
      });
      const jaw = part(fox, 'jaw');
      if (jaw) jaw.rotation.x = -0.32 * clamp01(f.jaw ?? 0);

      // 狐の濃さ（fade() の u.own として自然に掛かる）
      const op = clamp01(f.a);
      for (const m of foxMats) {
        m.opacity = op;
        m.transparent = op < 0.999 || fadeK < 0.999;
      }
      const tg = clamp01(st.tailGlow ?? 0.5);
      tailGlow.visible = tg * op > 0.02;
      tailGlow.material.opacity = (0.28 + 0.55 * tg) * op;
      tailGlow.scale.setScalar(0.75 + 0.65 * tg);
    }

    // 2. 松明の灯りと火の粉（決定論的）
    const ta = clamp01(st.torch?.a ?? 0);
    torchGroup.visible = ta > 0.01;
    if (torchGroup.visible) {
      const flick = 0.88 + 0.12 * Math.sin(t * 17.3) + 0.05 * Math.cos(t * 29.1);
      const tz = (st.torch.z ?? 1.05) + 0.07 * Math.sin(t * 4.2);
      c.put(torchGroup, st.torch.x, st.torch.y, tz, 0, true);
      torchHalo.material.opacity = 0.72 * ta * flick;
      torchHalo.scale.setScalar((1.22 + 0.28 * flick) * (0.4 + 0.6 * ta));
      torchCore.material.opacity = 0.92 * ta;
      torchCore.scale.setScalar((0.38 + 0.10 * flick) * (0.4 + 0.6 * ta));
      const sp = sparkGeo.attributes.position.array;
      for (let i = 0; i < SPARKS; i++) {
        const life = 0.75 + 0.45 * hash(i + 11);
        const ph = ((t / life + hash(i + 37)) % 1 + 1) % 1;
        const a = hash(i + 71) * Math.PI * 2 + t * 1.8;
        const r = 0.06 + 0.32 * ph;
        sp[i * 3] = Math.cos(a) * r;
        sp[i * 3 + 1] = 0.85 * ph - 0.18 * ph * ph;
        sp[i * 3 + 2] = Math.sin(a) * r;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = 0.85 * ta;
    }

    // 2.5. 景の灯り（松明や、消えるときの霊光が地面・鳥居・社・町屋の壁を照らす）
    if (c.lamp) {
      if (st.lamp && st.lamp.power > 0.05) {
        c.lamp(st.lamp.x, st.lamp.y, st.lamp.z ?? 1.0, st.lamp.power, {
          color: st.lamp.color ?? 0xffa64a, reach: st.lamp.reach ?? 16, follow: st.lamp.follow ?? true,
        });
      } else if (ta > 0.02) {
        const flick = 0.90 + 0.10 * Math.sin(t * 17.3);
        c.lamp(st.torch.x, st.torch.y, (st.torch.z ?? 1.0) + 0.25, 34 * ta * flick, {
          color: 0xffa448, reach: 16, follow: true,
        });
      }
    }

    // 3. 光る尾の跡（幅を抑え、両端が地面へやわらかく溶ける 5 列光の帯。狐の近くは明るく、離れるほど淡く溶ける）
    const trSt = st.trail;
    const lenFrom = trSt?.from ?? 0;
    const lenTo = trSt?.to ?? 0;
    const trAlpha = clamp01(trSt?.a ?? 1);
    const wScale = trSt?.widthScale ?? 1;
    const isGold = !!trSt?.gold;
    ribbon.visible = tr && lenTo - lenFrom > 0.08 && trAlpha > 0.01;
    if (ribbon.visible) {
      const pos = ribbonObj.geo.attributes.position.array;
      const col = ribbonObj.geo.attributes.color.array;
      for (let i = 0; i < NS; i++) {
        const k = i / (NS - 1);
        const s = lerp(lenFrom, lenTo, k);
        const q = tr.at(s);
        // 狐から離れるほど淡く細く溶け、尾のすぐ後ろだけ明るく輝く
        const tipFade = sm(k / 0.08) * sm((1 - k) / 0.035);
        const taper = 0.55 + 0.45 * Math.pow(k, 0.85);
        const halfW = (0.145 + 0.015 * Math.sin(s * 0.9 - t * 2.1)) * wScale * taper * (0.35 + 0.65 * tipFade);
        const nearK = Math.pow(k, 2.2);
        const br = (0.06 + 0.94 * nearK) * tipFade * trAlpha;
        for (let j = 0; j < COLS; j++) {
          const lat = COL_OFF[j] * halfW;
          const [wx, wy] = c.at(q.x + q.nx * lat, q.y + q.ny * lat);
          const gz = c.groundAt(wx, wy);
          const o = (i * COLS + j) * 3;
          pos[o] = wx;
          pos[o + 1] = gz + (j === 2 ? 0.065 : 0.045);
          pos[o + 2] = -wy;
          const ek = COL_PROF[j];
          if (isGold) {
            col[o] = lerp(0.95, 1.0, nearK) * br * ek;
            col[o + 1] = lerp(0.60, 0.84, nearK) * br * ek;
            col[o + 2] = lerp(0.08, 0.26, nearK) * br * ek;
          } else {
            col[o] = lerp(0.95, 1.0, nearK) * br * ek;
            col[o + 1] = lerp(0.68, 0.92, nearK) * br * ek;
            col[o + 2] = lerp(0.24, 0.60, nearK) * br * ek;
          }
        }
      }
      ribbonObj.geo.attributes.position.needsUpdate = true;
      ribbonObj.geo.attributes.color.needsUpdate = true;
      ribbonObj.mat.opacity = (isGold ? 0.72 : 0.62) * trAlpha;
    }

    // 3.5. 遠景の城の縄張り光線（カメラ距離に合わせた細い純金色。先端がいちばん明るく、後ろは淡く溶ける）
    if (macros.length) {
      const mList = st.macro || [];
      macros.forEach((mc, idx) => {
        const ms = mList[idx];
        const a = clamp01(ms?.a ?? 0);
        const from = ms?.from ?? 0, to = ms?.to ?? 0;
        mc.mesh.visible = a > 0.01 && to - from > 0.5;
        if (mc.mesh.visible) {
          const pos = mc.geo.attributes.position.array;
          const col = mc.geo.attributes.color.array;
          const hwBase = ms.width ?? 1.2;
          const lift = ms.lift ?? 0.9;
          const nSeg = mc.nSeg;
          for (let i = 0; i < nSeg; i++) {
            const k = i / (nSeg - 1);
            const s = lerp(from, to, k);
            const q = mc.track.at(s);
            const tipFade = sm(k / 0.04) * sm((1 - k) / 0.025);
            const nearHead = Math.pow(k, 1.85);
            const hw = hwBase * (0.68 + 0.42 * nearHead) * (0.45 + 0.55 * tipFade);
            const br = (0.36 + 0.64 * nearHead) * tipFade * a;
            for (let j = 0; j < COLS; j++) {
              const lat = COL_OFF[j] * hw;
              const [wx, wy] = c.at(q.x + q.nx * lat, q.y + q.ny * lat);
              const rawG = c.groundAt(wx, wy);
              const gz = Number.isFinite(rawG) ? Math.max(rawG, c.baseZ - 3.6) : c.baseZ - 1.5;
              const o = (i * COLS + j) * 3;
              pos[o] = wx;
              pos[o + 1] = gz + lift + (j === 2 ? 0.16 : 0.0);
              pos[o + 2] = -wy;
              const ek = COL_PROF[j];
              // 白飛びを避けて青を抑えた純金色: 後ろは淡い琥珀金、先端はいちばん明るい黄金
              col[o] = lerp(0.98, 1.0, nearHead) * br * ek;
              col[o + 1] = lerp(0.68, 0.88, nearHead) * br * ek;
              col[o + 2] = lerp(0.10, 0.34, nearHead) * br * ek;
            }
          }
          mc.geo.attributes.position.needsUpdate = true;
          mc.geo.attributes.color.needsUpdate = true;
          mc.mat.opacity = (ms.opacity ?? 0.88) * a;
        }
        const hg = clamp01(ms?.headGlow ?? 0) * a;
        mc.headSp.visible = hg > 0.02 && to > 1.0;
        if (mc.headSp.visible) {
          const q = mc.track.at(to);
          const [wx, wy] = c.at(q.x, q.y);
          const rawG = c.groundAt(wx, wy);
          const gz = Number.isFinite(rawG) ? Math.max(rawG, c.baseZ - 3.6) : c.baseZ - 1.5;
          mc.headSp.position.set(wx, gz + (ms.lift ?? 0.9) + 0.8, -wy);
          mc.headSp.scale.setScalar(lerp(1.4, 7.2, hg));
          mc.headSp.material.opacity = 0.85 * hg;
        }
        const eg = clamp01(ms?.endGlow ?? 0);
        mc.endSp.visible = eg > 0.02;
        if (mc.endSp.visible) {
          const q = mc.track.at(mc.track.len);
          const [wx, wy] = c.at(q.x, q.y);
          const rawG = c.groundAt(wx, wy);
          const gz = Number.isFinite(rawG) ? Math.max(rawG, c.baseZ - 3.6) : c.baseZ - 1.5;
          mc.endSp.position.set(wx, gz + 2.2, -wy);
          mc.endSp.scale.setScalar(lerp(6.0, 16.0, eg));
          mc.endSp.material.opacity = 0.82 * eg;
        }
      });
    }

    // 3.6. 城の外まわりの土居と堀のふち（金色の細い輪郭が順にぽうっと浮かび上がる）
    if (rings.length) {
      const rp = st.ramparts;
      const alphas = rp?.alphas || [];
      const scales = rp?.scales || [];
      const hwBase = rp?.width ?? 1.2;
      const lift = rp?.lift ?? 1.6;
      rings.forEach((rg, idx) => {
        const a = clamp01(alphas[idx] ?? 0);
        rg.mesh.visible = a > 0.01;
        if (!rg.mesh.visible) return;
        const hw = hwBase * (scales[idx] ?? 1);
        const pos = rg.geo.attributes.position.array;
        const col = rg.geo.attributes.color.array;
        const glowBoost = 0.85 + 0.25 * Math.sin(Math.PI * Math.min(1, a * 1.4));
        const br = a * glowBoost;
        for (let i = 0; i < rg.nPts; i++) {
          const [lx, ly] = rg.pts[i];
          const [nx, ny] = rg.norms[i];
          for (let j = 0; j < RCOLS; j++) {
            const lat = ROFF[j] * hw;
            const [wx, wy] = c.at(lx + nx * lat, ly + ny * lat);
            const rawG = c.groundAt(wx, wy);
            const gz = Number.isFinite(rawG) ? Math.max(rawG, c.baseZ - 3.6) : c.baseZ + 0.6;
            const o = (i * RCOLS + j) * 3;
            pos[o] = wx;
            pos[o + 1] = gz + lift + (j === 1 ? 0.16 : 0.0);
            pos[o + 2] = -wy;
            const ek = RPROF[j];
            col[o] = 1.00 * br * ek;
            col[o + 1] = 0.78 * br * ek;
            col[o + 2] = 0.18 * br * ek;
          }
        }
        rg.geo.attributes.position.needsUpdate = true;
        rg.geo.attributes.color.needsUpdate = true;
        rg.mat.opacity = 0.90 * a;
      });
    }

    // 4. 光の粒（飛び出しの霊気 or 社へ吸い込まれる粒）
    const mSt = st.motes;
    const ma = clamp01(mSt?.a ?? 0);
    motes.visible = ma > 0.01;
    if (motes.visible) {
      const mp = moteGeo.attributes.position.array;
      const pull = clamp01(mSt.pull ?? 0); // 0 = 狐のまわり、1 = 吸い込み先（to）へ集まる
      const [fx0, fy0] = c.at(mSt.x, mSt.y);
      const fz0 = c.groundAt(fx0, fy0);
      const [tx0, ty0] = mSt.to ? c.at(mSt.to[0], mSt.to[1]) : [fx0, fy0];
      const tz0 = mSt.to ? c.groundAt(tx0, ty0) + (mSt.to[2] ?? 1.2) : fz0 + 1.5;
      for (let i = 0; i < MOTES; i++) {
        const h1 = hash(i + 3), h2 = hash(i + 29), h3 = hash(i + 61);
        // 粒ごとに少しずつ遅れて吸い込まれる
        const p = sm(clamp01((pull - h3 * 0.35) / 0.65));
        const swirl = h1 * Math.PI * 2 + t * (1.8 + 1.4 * h2) + p * 4.5;
        const spread = (0.18 + 0.85 * h2) * (1 - 0.82 * p);
        const bx = lerp(fx0, tx0, p) + Math.cos(swirl) * spread;
        const by = lerp(fy0, ty0, p) + Math.sin(swirl) * spread;
        const riseH = mSt.to
          ? lerp(fz0 + 0.25 + 0.9 * h3, tz0, p) + 0.45 * Math.sin(Math.PI * p) * (0.4 + 0.6 * h1)
          : fz0 + 0.25 + (0.6 + 1.9 * h3) * (1 - 0.3 * ma) + 0.25 * Math.sin(t * 2.5 + i);
        mp[i * 3] = bx;
        mp[i * 3 + 1] = riseH;
        mp[i * 3 + 2] = -by;
      }
      moteGeo.attributes.position.needsUpdate = true;
      moteMat.opacity = Math.min(1, ma * 1.1);
    }
  }

  function look(name) {
    foxWrap.updateMatrixWorld(true);
    if (name === 'head') {
      v3.set(0, 0.48 * scale, 0.42 * scale).applyMatrix4(foxTilt.matrixWorld);
      return v3.clone();
    }
    if (name === 'foot') {
      v3.set(0, 0.08, 0.1 * scale).applyMatrix4(foxTilt.matrixWorld);
      return v3.clone();
    }
    v3.set(0, 0.4 * scale, 0).applyMatrix4(foxWrap.matrixWorld);
    return v3.clone();
  }

  return { group, foxWrap, foxRig, update, look };
}
