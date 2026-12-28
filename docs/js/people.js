// 通行人。配置と経路は模型の一部、歩行時刻と見えている人物は閲覧画面が持つ。
import * as THREE from 'three';
import { ROLES, ACTS, lookOf, dressOf } from './people_roles.js';
import { figureGeometry } from './figure.js';
import { textile } from './figure_mesh.js';
import { movingGeometry, pose } from './gait.js';
import { preparePath, prepareTrip, motionAt, escort, settle, lanes } from './people_motion.js';

export class People {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, map: textile() });
    this.models = new Map();
    this.active = new Map();
    this.seconds = 0;
    this.paused = false;
    this.alive = false;
    this.frustum = new THREE.Frustum();
    this.sphere = new THREE.Sphere(new THREE.Vector3(), 1.8);
    this.matrix = new THREE.Matrix4();
  }

  load(data) {
    this.data = data && Array.isArray(data.people) ? data : null;
    this.paths = new Map();
    for (const [key, p] of Object.entries(this.data?.paths || {})) {
      const i = Number(key);
      const role = data.roles[data.people[i][3]].key;
      this.paths.set(i, p.trip ? prepareTrip(p) : preparePath({ ...p, horse: !!ROLES[role]?.horse }));
    }
    // その場にいる人（井戸端・店先・茶屋・番人）。場所は動かず、しぐさだけ時刻で変わる。
    // 人が道具を持って働いている店（敷地の番号）。店先に置いてある同じ道具は、street.js が描かない。
    this.manned = new Set();
    for (const [key, a] of Object.entries(this.data?.acts || {})) {
      const i = Number(key);
      const [x, y, yaw] = data.people[i];
      // 向鎚は、相手（mate）の横座と同じ時計で動く。
      this.paths.set(i, { ...a, home: [x, y, (yaw * Math.PI) / 180], phase: ((a.mate ?? i) * 7.31) % 61 });
      if (a.at && ACTS[a.idle]?.hold) this.manned.add(a.at);
    }
    this.specs = new Map();
    this.seconds = 0;
    // 前を横切る人を待った遅れ（人の番号 → 秒など。people_motion.js の giveWay）。時刻を戻したら捨てる。
    this.waits = new Map();
    this.clock = 0;
  }

  update(world, focus, enabled, night, camera = null, dt = 0) {
    const on = !!this.data && enabled && !world.layerOff.has('town');
    this.group.visible = on;
    this.alive = false;
    if (!on) return;
    if (!this.paused) this.seconds += dt;
    // 外から時刻を動かされたら（視点を選び直した・最初から）、覚えた遅れを捨てる。
    if (Math.abs(this.seconds - this.clock - (this.paused ? 0 : dt)) > 1e-6) this.waits.clear();
    this.clock = this.seconds;
    if (camera) {
      camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    const { people, roles, max_near: max } = this.data;
    const candidates = [],
      motions = [];
    for (let i = 0; i < people.length; i++) {
      const [x0, y0, yaw0, r, nocturnal] = people[i];
      const path = this.paths.get(i);
      const wait = this.waits.get(i);
      const motion = (motions[i] =
        path && (path.leader == null ? motionAt(path, this.seconds - (wait?.lag ?? 0)) : escort(motions[path.leader])));
      // 待っている間は、足踏みをしない。
      if (wait && motion && wait.ease < 1) motion.stride = (motion.stride ?? 1) * wait.ease;
      // 戸口や門の中にいる人は描かない。出て来たときに、前の横の寄りを引きずらない。
      if (motion?.hidden && wait) wait.seen = false;
      if ((night && !nocturnal) || motion?.hidden) continue;
      const { x, y, yaw } = motion || { x: x0, y: y0, yaw: (yaw0 * Math.PI) / 180 };
      const prior = this.active.get(i);
      const d = Math.hypot(x - focus.x, y - focus.y);
      const keep = camera && prior && this.frustum.intersectsSphere(this.sphere.set(prior.mesh.position, 1.8));
      // 道の属性や近い順の入れ替わりで、画面内の同じ人物を消さない。
      if (d > 95 && !keep) continue;
      const horse = !!ROLES[roles[r].key]?.horse;
      const groom = path?.leader != null;
      candidates.push({
        i,
        x,
        y,
        yaw,
        r,
        d,
        motion,
        keep: !!keep,
        horse,
        groom,
        path,
        // 身分（士分には町の人が道をあける）・子ども（大人に当たると転ぶ）・背丈（尻もちの腰の高さ）
        rank: ROLES[roles[r].key]?.rank ?? 0,
        kid: roles[r].key === 'kodomo',
        h: ROLES[roles[r].key]?.h ?? 1,
        // 立ち話と遊びは 2 人で時刻を合わせているので、ゆずるために時計を遅らせない。
        fixed: path?.chat != null || !!path?.play,
        ...lanes(path, motion),
      });
    }
    settle(candidates, this.waits, this.paused ? 0 : dt);
    candidates.sort((a, b) => Number(b.keep) - Number(a.keep) || a.d - b.d);
    const remaining = new Set(this.active.keys());
    let count = 0;
    for (const { i, x, y, yaw, r, d, motion, keep } of candidates) {
      if (count >= (max || 60) && !keep) break;
      const role = roles[r].key,
        // 体（男・女・男の子・女の子…。設計図の側が人ごとに決める。無ければ役柄のもとの体）
        body = this.data.bodies?.[people[i][5]]?.key,
        // その場のしぐさ（idle）か、歩く人・遊ぶ人の持ち物と姿（gear。竹馬など）
        act = this.paths.get(i)?.idle ?? this.paths.get(i)?.gear,
        look = role + '/' + (ROLES[role]?.as?.[body] ? body : '') + '/' + (ACTS[act]?.spec ? act : '');
      // 役柄・体・しぐさを重ねた姿。組ごとに 1 度だけ作る。
      if (!this.specs.has(look)) this.specs.set(look, lookOf(role, body, act));
      const spec = this.specs.get(look);
      let actor = this.active.get(i);
      // 地面・橋だけの高さを採る。タイルの切り替えで一時的に欠けたときだけ直前の高さを保つ。
      const previous = actor?.mesh.position;
      const adjacent = previous && Math.hypot(previous.x - x, previous.z + y) < 2;
      const z = world.groundZ(x, y) ?? (adjacent ? previous.y : null);
      if (z == null || !spec) continue;
      remaining.delete(i);
      count++;
      const near = d < (actor?.near ? 27 : 23);
      // 着物の色・柄・帯は、人ごとに別々に選ぶ。
      const seed = i % 6,
        dress = dressOf(spec, i),
        model = look + '/' + seed + '/' + (dress?.key ?? '') + '/' + near;
      if (!this.models.has(model)) {
        this.trim();
        this.models.set(model, figureGeometry(spec, seed, near, dress));
      }
      const base = this.models.get(model);
      if (!actor || actor.base !== base || !!motion !== actor.moving) {
        if (actor) this.remove(i);
        const mesh = new THREE.Mesh(motion ? movingGeometry(base) : base, this.material);
        mesh.castShadow = mesh.receiveShadow = true;
        // 道具や台に体を合わせる人は、背丈をばらつかせない。
        mesh.scale.setScalar(ACTS[act]?.exact ? 1 : 1 + (((i * 13) % 9) - 4) * 0.009);
        this.group.add(mesh);
        actor = { mesh, base, near, moving: !!motion };
        this.active.set(i, actor);
        // 座る・しゃがむ姿は、画面の外で作られても最初から形を整えておく（影が立ち姿にならないように）。
        if (motion?.stance) pose(mesh.geometry, base, spec, motion, i, mesh.scale.x);
      }
      actor.mesh.rotation.y = Math.PI - yaw;
      // 材の上に乗る木挽は、足もとの高さ（lift）だけ持ち上げる。
      actor.mesh.position.set(x, z + (this.paths.get(i)?.lift ?? 0), -y);
      if (motion) {
        this.alive = true;
        if (!camera || this.frustum.intersectsSphere(this.sphere.set(actor.mesh.position, 1.8)))
          pose(actor.mesh.geometry, base, spec, motion, i, actor.mesh.scale.x);
      }
    }
    for (const i of remaining) this.remove(i);
  }

  // 着物の組み合わせが多いので、作った形が増えすぎたら、いま誰も使っていない形を捨てる。
  trim(max = 260) {
    if (this.models.size < max) return;
    const used = new Set([...this.active.values()].map((a) => a.base));
    for (const [key, g] of this.models)
      if (!used.has(g)) {
        g.dispose();
        this.models.delete(key);
      }
  }

  remove(i) {
    const { mesh, moving } = this.active.get(i);
    this.group.remove(mesh);
    if (moving) mesh.geometry.dispose();
    this.active.delete(i);
  }
}
