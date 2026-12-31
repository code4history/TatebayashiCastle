// 通行人。配置と経路は模型の一部、歩行時刻と見えている人物は閲覧画面が持つ。
import * as THREE from 'three';
import { BODIES, ROLES, dressOf } from './people_roles.js';
import { actOf, lampOf, lookFor } from './people_acts.js';
import { figureGeometry } from './figure.js';
import { textile } from './figure_mesh.js';
import { movingGeometry, pose } from './gait.js';
import { attend, beside, preparePath, prepareTrip, motionAt, escort, settle, lanes, passTimes, steedOf } from './people_motion.js';
import { hareOf } from './figure_hare.js';
import { HARE, onDay } from './people_koyomi.js';
import { breeze, gripOf, windy } from './people_wind.js';
import { DOWN, Shower, accompany, chance, earOf, holdKasa, rainWho, sidestep, snowKasa, snowWear } from './people_rain.js';
import { PACE, REST, SHORT, began } from './people_snow.js';
import { alive, mood } from './people_still.js';
import { prepareMaki } from './people_town.js';
import { air } from './people_games.js';
import { EXTRA } from './people_extra.js';
import { CART, KAGO, prepareRig, rigAt, yieldRigs } from './people_rigs.js';
import { Props, RING, Rigs, buildOf } from './people_props.js';
import { Shitsurai } from './shitsurai.js';
import { MAT, Saien } from './saien.js';

const FAR = 95, // 視点の注目位置から、この距離までの人を起こす（m）
  AFAR = 45, // 目がこれより離れていたら（m）、まん中の人も粗い形にする
  LENS = Math.tan(Math.PI / 6), // ふだんの画角（60 度）の半分の正接
  eyed = new THREE.Vector3();

/**
 * 形の細かさを決める近さ（m）。画面のまん中の点からの遠さ d と、目からの遠さの、近いほう（眺める視点では、まん中から外れた手前の人が、大きく写る）。
 * 望遠で大きく写しているときは、その分だけ近いとみる。
 */
export function nearness(d, camera, x, y, z) {
  if (!camera) return d;
  const e = camera.position.distanceTo(eyed.set(x, z, -y)),
    zoom = Math.tan((camera.fov * Math.PI) / 360) / LENS;
  return (e * zoom > AFAR ? e : Math.min(d, e)) * zoom;
}

export class People {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, map: textile() });
    this.models = new Map();
    this.active = new Map();
    this.ghosts = new Map(); // 形を道具の側が描く人（motion.ghost）の、前のこまの所。見えている間は、人の数の上限で消さない
    this.seconds = 0;
    this.paused = false;
    this.alive = false;
    this.hideAreas = null; // 伝説の演出のあいだ、この円の中の人を出さない（[{x, y, r}]。門番が行列に引きずられないように）
    this.frustum = new THREE.Frustum();
    this.sphere = new THREE.Sphere(new THREE.Vector3(), 1.8);
    this.matrix = new THREE.Matrix4();
    this.things = new THREE.Group(); // 乗り物と、手に持つ物・置いてある物
    scene.add(this.things);
    this.vehicles = new Rigs(this.things); // 駕籠と大八車
    this.props = new Props(this.things);
    this.shitsurai = new Shitsurai(this.things, scene); // 座敷と庭の置いてある物と、障子
    this.saien = new Saien(this.things); // 菜園の株
    this.wide = false; // 人を描かない遠さでも、武家の障子（夜は灯）を出すか（main.js が決める）
    this.settle = settle; // 近くの人どうしの、よける・待つ（点検の道具が、全域を分けて流すために差し替える）
    this.far = FAR;
    this.season = 'natsu'; // 季節（calendar.js の seasonIn）。風の強さと、季節の遊びを選ぶ
    this.festive = false; // 年末年始の遊びを出すか（calendar.js の festive）
    this.sky = null; // 空模様 { storm（storm.js の stormAt）, since（季節を選んでからの秒）, clock（風の時計） }（main.js の weather）
    this.rain = new Shower(); // 夕立の段取り（people_rain.js）
    this.worn = new Map(); // 人の番号 → いま着けている雨の装い（見えていない間にだけ替える）
    this.day = null; // 暦の行事の日（'12-28' の形。main.js が毎こま入れる）
    this.besides = new Map(); // 2 人連れの連れの付いている向き（people_rain.js の accompany）
    this.slips = new Map(); // 軒下へ走る人が、近くの人の横へ寄った分（people_rain.js の sidestep）
    this.glances = new Map(); // 立ち止まっている人が、そばを通る人へ向けた顔の角（people_still.js の alive）
  }

  load(data) {
    this.data = data && Array.isArray(data.people) ? data : null;
    this.shitsurai.load(this.data);
    this.saien.load(this.data);
    this.paths = new Map();
    const games = new Map(); // 遊びの組の番号 → 人数
    for (const [key, p] of Object.entries(this.data?.paths || {})) {
      const i = Number(key);
      const role = data.roles[data.people[i][3]].key;
      if (p.game) {
        // 遊びの子。同じ組の子は、同じ時計で動く。k は背丈の比、count は組の人数
        const [x, y, yaw] = data.people[i];
        games.set(p.game.id, (games.get(p.game.id) || 0) + 1);
        const body = data.bodies?.[data.people[i][5]]?.key;
        // 武家の屋敷と馬場の組は、役柄ごとの背丈（袴の少年など）を使う。build は、体の横幅の比（形と同じ）
        this.paths.set(i, { ...p, home: [x, y, (yaw * Math.PI) / 180], k: (EXTRA.has(p.game.kind) && lookFor(role, body, null)?.h) || (BODIES[body]?.h ?? 0.66), build: buildOf(i) });
        continue;
      }
      this.paths.set(i, p.trip ? prepareTrip({ ...p, k: BODIES[data.bodies?.[data.people[i][5]]?.key]?.h ?? 1 }) : p.rig != null ? p : p.maki ? prepareMaki({ phase: (i * 7.31) % 61, ...p }) : preparePath({ ...p, horse: !!ROLES[role]?.horse }));
    }
    const moto = (p) => (p.game.moto == null ? p.game : { ...moto(this.paths.get(p.game.moto)), ...p.game }); // 大きな値（道筋など）は、もとの 1 人だけが持つ
    for (const p of [...this.paths.values()]) if (p.game?.moto != null) p.game = moto(p);
    for (const p of this.paths.values()) if (p.game) p.game = { ...p.game, count: games.get(p.game.id) };
    for (const p of this.paths.values()) if (p.game?.haya != null) p.game.haya = passTimes(this.paths.get(p.game.haya), p.game.c); // 早馬が、木戸守のそばを通る時刻
    // その場にいる人（井戸端・店先・茶屋・番人）。場所は動かず、しぐさだけ時刻で変わる。
    // 人が道具を持って働いている店（敷地の番号）。店先に置いてある同じ道具は、street.js が描かない。
    this.manned = new Set();
    for (const [key, a] of Object.entries(this.data?.acts || {})) {
      const i = Number(key);
      const [x, y, yaw] = data.people[i];
      // 向鎚は、相手（mate）の横座と同じ時計で動く。
      this.paths.set(i, { ...a, home: [x, y, (yaw * Math.PI) / 180], phase: ((a.mate ?? i) * 7.31) % 61 });
      if (a.at && actOf(a.idle)?.hold) this.manned.add(a.at);
    }
    // 乗り物の組。担ぎ手・引く人・客は、組の時計で動く（人の番号 → { rig: 組の番号, crew か rider: 順 }）。
    this.rigs = (this.data?.rigs || []).map(prepareRig);
    this.posts = new Map();
    this.rigs.forEach((r, rig) => {
      r.crew.forEach((i, crew) => this.posts.set(i, { rig, crew }));
      (r.riders || []).forEach((q, rider) => {
        this.posts.set(q.who, { rig, rider });
        const [, , , role, , body] = this.data.people[q.who];
        q.aged = !!lookFor(this.data.roles[role].key, this.data.bodies?.[body]?.key, null)?.elderly;
      });
    });
    // 人ごとの、動き回る範囲 [まん中の東, 北, 半径]。遠くの人は、居場所を求めるまでもなく省く（全員ぶんを毎こま求めると、姿勢の計算より重い）。
    this.reach = (this.data?.people || []).map((_, i) => {
      if (this.posts.has(i)) return null;
      const r = rangeOf(this.paths.get(i), data.people[i], this.paths),
        to = data.ame?.[i]; // 雨が来たときの行き先まで
      return to ? [(r[0] + to[0]) / 2, (r[1] + to[1]) / 2, r[2] + Math.hypot(to[0] - r[0], to[1] - r[1]) / 2 + 2] : [r[0], r[1], r[2] + 8];
    });
    this.specs = new Map();
    this.seconds = 0;
    // 前を横切る人を待った遅れ（人の番号 → 秒など。people_motion.js の giveWay）。時刻を戻したら捨てる。
    this.waits = new Map();
    this.rigWaits = new Map(); // 乗り物が、先を横切る馬やほかの乗り物を待った遅れ（組の番号 → { lag, ease, held }）
    this.clock = 0;
    this.whos = new Map();
    this.worn.clear();
    this.rain.load(this.data, this.paths, (i) => this.who(i), this.rigs.filter((r) => !r.night));
  }

  /** その人の、雨に関わる持ち前（役柄・体・雨具・荷）。 */
  who(i) {
    let w = this.whos.get(i);
    if (!w) {
      const { people, roles, bodies } = this.data,
        role = roles[people[i][3]].key,
        body = bodies?.[people[i][5]]?.key;
      w = rainWho(i, role, body, lookFor(role, body, null) || {}, this.posts.has(i));
      // 傘を持って出ている人（夏の昼。すぼめて提げている）と、相合傘の 2 人連れ
      const path = this.paths.get(i);
      w.carry = !!path?.points && !path.gear && !path.horse && (!!path.pair || (!!w.hand && w.free && chance(i, 1) < (w.kid ? 0.15 : 0.45)));
      this.whos.set(i, w);
    }
    return w;
  }

  update(world, focus, enabled, night, camera = null, dt = 0) {
    const town = !!this.data && !world.layerOff.has('town'),
      on = town && enabled;
    this.group.visible = this.things.visible = on;
    this.shitsurai.panes.visible = on || (town && this.wide);
    this.alive = false;
    this.shown = this.states = null; // いま出している人と乗り物（音の部品 sound.js が読む）
    const room = { focus, season: this.season, night: !!night, wet: (this.sky?.storm?.rain ?? 0) > 0.08, wind: this.sky?.clock ?? this.seconds, dt: 0, free: true, version: world.version },
      ground = (x, y) => (world.loaded?.(x, y) ?? true ? world.groundZ(x, y) : null); // 粗い全体の形で描いている所には、置かない
    if (!on && this.shitsurai.panes.visible) this.shitsurai.slide(room, ground);
    world.materials?.uniforms?.uSaien?.value.set(focus.x, -focus.y, on && this.data?.saien ? MAT : 0);
    if (!on) return;
    if (!this.paused) this.seconds += dt;
    // 外から時刻を動かされたら（視点を選び直した・最初から）、覚えた遅れと、車の荷を捨てる。
    if (Math.abs(this.seconds - this.clock - (this.paused ? 0 : dt)) > 1e-6) {
      this.waits.clear();
      this.rigWaits.clear();
      this.vehicles.loads.clear();
      this.slips.clear();
      this.glances.clear();
      this.besides.clear();
      this.rain.stirred = false;
      this.jumped = true; // このこまは、見えている人の装いも替えてよい
    }
    this.clock = this.seconds;
    if (this.season !== this.lately) {
      // 季節が替わった: 雪の日の装いと歩みへ、いちどに替わる（木も地面も、同じこまで替わる）
      began.at = this.lately === undefined || this.jumped ? 0 : this.seconds;
      this.lately = this.season;
      this.jumped = true;
    } else if (this.jumped) began.at = 0;
    air.shift = (this.sky?.clock ?? this.seconds) - this.seconds;
    this.rain.tune(this.sky, this.seconds, this.waits);
    if (camera) {
      camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    const step = this.paused ? 0 : dt;
    const { list, states } = this.gather(focus, night, camera, step);
    this.props.env = { seconds: this.seconds, wind: this.sky?.clock ?? this.seconds, storm: this.sky?.storm?.from != null ? this.sky.storm : null, night, season: this.season, focus, close: (d, x, y, z) => nearness(d, camera, x, y, z) };
    this.draw(world, list, states, camera);
    this.shitsurai.update({ ...room, dt: step, free: !!this.jumped }, ground);
    this.saien.update(room, ground);
    this.shown = list;
    this.states = states;
    this.jumped = false;
  }

  /** このこまの、近くにいる人の場所と姿（よけた後・待った後）。画面に出す順に並べて返す。 */
  gather(focus, night, camera, dt) {
    const { people, roles } = this.data;
    const candidates = [],
      motions = [];
    mood.night = !!night;
    mood.storm = this.rain.now; // 夕立の時計（馬場の騎馬が、降っている間、馬を止める。people_bugei_baba.js）
    // 雪の日は、歩く人と乗り物の時計を、そろって遅く進める（どの 2 人も、いつもと同じ所ですれ違う）
    const snowy = this.season === 'yuki',
      pace = snowy ? PACE : 1,
      now = this.seconds * pace;
    mood.pace = pace;
    // 乗り物の組は、組ごとに 1 度だけ求める（駕籠と車は昼だけ・夜回りは夜だけ）
    const states = this.rigs.map((r, n) => {
      if (!!r.night !== !!night || (snowy && r.kind === 'daihachi')) return null; // 雪の日は、大八車は出ない
      const w = this.rigWaits.get(n),
        s = rigAt(r, now - (w?.lag ?? 0));
      s.ease = w?.ease ?? 1;
      if (s.ease < 1) for (const m of [s, ...s.crew]) [m.speed, m.stride] = [m.speed * s.ease, (m.stride ?? 0) * s.ease];
      s.d = Math.hypot(s.x - focus.x, s.y - focus.y);
      s.hide = !!this.hideAreas?.some((h) => [s, ...s.crew].some((m) => Math.hypot(m.x - h.x, m.y - h.y) < h.r));
      s.near = s.d < this.far && !s.hide;
      return s;
    });
    for (let i = 0; i < people.length; i++) {
      const [x0, y0, yaw0, r, nocturnal] = people[i];
      const path = this.paths.get(i),
        range = this.reach[i];
      if (range && Math.hypot(range[0] - focus.x, range[1] - focus.y) - range[2] > this.far && !this.active.has(i) && !this.active.has(path?.leader ?? i + 1)) continue;
      const post = this.posts.get(i),
        state = post && states[post.rig];
      if (path && !this.inSeason(path)) continue;
      if (snowy && !path?.days && (REST.has(path?.idle) || REST.has(path?.game?.kind) || path?.kotoro)) continue; // 地べたの遊びと、外で座る人は休む
      if (path?.leader != null && !motions[path.leader]) continue; // 馬が遠い
      if (path?.tsure != null && !motions[path.tsure]) continue; // 連れが遠い
      const wait = this.waits.get(path?.retsu ?? i); // 行列の人は、先頭の人と同じ時計で動く
      const walks = !!(path?.points || path?.tomo != null),
        clock = (walks ? now : this.seconds) - (wait?.lag ?? 0);
      const motion = (motions[i] = post
        ? state && (post.crew != null ? state.crew[post.crew] : state.riders[post.rider])
        : path?.leader != null
          ? escort(motions[path.leader])
          : path?.tsure != null
            ? beside(motions[path.tsure], path.side)
            : path?.tomo != null
            ? attend(this.paths.get(path.tomo), path, clock)
            : this.rain.motion(i, path, clock) || (path && motionAt(path, clock)));
      if (snowy && motion) {
        if (walks && motion.speed && !path.horse) (motion.speed *= pace), (motion.pace = SHORT);
        if (walks) motion.kasa = snowKasa(motion);
      }
      // 待っている間は、足踏みをしない。
      if (wait && motion && wait.ease < 1) motion.stride = (motion.stride ?? 1) * wait.ease;
      // 戸口や門の中にいる人は描かない。出て来たときに、前の横の寄りを引きずらない。
      if (motion?.hidden && wait) wait.seen = false;
      // nocturnal: 0 = 昼だけ・1 = 昼も夜も・2 = 夜だけ
      if ((night ? !nocturnal : nocturnal === 2) || motion?.hidden || (post && !motion)) continue;
      const { x, y, yaw } = motion || { x: x0, y: y0, yaw: (yaw0 * Math.PI) / 180 };
      if (post ? state.hide : this.hideAreas && this.hideAreas.some((h) => Math.hypot(x - h.x, y - h.y) < h.r)) continue;
      const prior = this.active.get(i) ?? this.ghosts.get(i);
      // 同じ組の人は、乗り物の所にいるものとして、いっしょに出し入れする。
      const d = post && post.crew != null ? state.d : Math.hypot(x - focus.x, y - focus.y);
      const keep = camera && prior && this.frustum.intersectsSphere(this.sphere.set(prior.mesh.position, 1.8));
      // 道の属性や近い順の入れ替わりで、画面内の同じ人物を消さない。
      if (d > (path?.game?.far ?? 0) && d > this.far && !keep) continue; // 馬場の騎馬は、見通しの利く端から端まで出す（game.far）
      const horse = !!ROLES[roles[r].key]?.horse;
      const groom = path?.leader != null || (!!post && state.kind !== 'yomawari');
      const later = (u) => this.rain.motion(i, path, clock + u) || motionAt(path, clock + u),
        errand = this.rain.on && this.rain.now.plans?.get(i)?.kind === 'mise';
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
        steed: horse && (path?.points || path?.game?.ring) ? steedOf(ROLES[roles[r].key].horse, later, this.paths.get(i + 1)?.leader === i || path.game?.kind === 'hikiuma') : null, // 馬の体の、これから通る所
        next: !horse && path?.points ? later : null, // その人の、u 秒後の所（馬の前へ入るかを見る）
        groom,
        path,
        post,
        // その場のしぐさ（idle）か、歩く人・遊ぶ人の持ち物と姿（gear。竹馬など）。夜に歩く人は、提灯を提げる
        act: motion?.act !== undefined ? motion.act : (path?.idle ?? path?.gear ?? (night && path ? (lampOf(roles[r].key) ? 'chochin' : undefined) : undefined)),
        // 身分（士分には町の人が道をあける）・子ども（大人に当たると転ぶ）・背丈（尻もちの腰の高さ）
        rank: ROLES[path?.retsu != null ? roles[people[path.retsu][3]].key : roles[r].key]?.rank ?? 0, // 供の人は、主人と同じに道をあけてもらう
        kid: roles[r].key === 'kodomo',
        h: ROLES[roles[r].key]?.h ?? 1,
        // 立ち話と遊びは 2 人で時刻を合わせているので、ゆずるために時計を遅らせない。雨で店の覆いを出す人（errand）は、空の時計で動くので、ほかの人が待つ。
        fixed: path?.chat != null || !!path?.play || !!path?.game || !!post || path?.tsure != null || path?.retsu != null || errand,
        errand,
        ...lanes(path, motion),
      });
      // 風の強い季節の昼: 手の空いている人の何人かは、突風のときに、笠や顔へ手をやる
      const c = candidates.at(-1);
      if (snowy && !c.act && this.snowy(i, path)?.act) c.act = 'kasa';
      if (c.act === undefined && !night && windy(this.season) && path?.points && path.chat == null && gripOf(i, this.who(i))) c.act = 'kaze';
    }
    // 乗り物そのもの。人は、担ぎ手や引く人ではなく、この長い形をよける。夜回りの 2 人は、人としてよける（待つのは、組ごと）。
    const bodies = [],
      watch = [];
    states.forEach((s, n) => {
      if (s?.near) (s.kind === 'yomawari' ? watch : bodies).push(bodyOf(s, n, this.rigs[n], now - (this.rigWaits.get(n)?.lag ?? 0)));
    });
    if (this.slips.size) for (const c of candidates) c.slip = this.slips.get(c.i); // 横へ寄っている分は、ぶつかったかどうかの見立てにも入れる
    this.settle([...candidates, ...bodies], this.waits, dt * pace);
    if (windy(this.season)) breeze(candidates, { clock: this.sky?.clock ?? this.seconds, season: this.season, waits: this.waits, dt: dt * pace, who: (i) => this.who(i) });
    if (dt > 0) yieldRigs([...bodies, ...watch], candidates, this.rigWaits, dt * pace);
    // 行列の供は、先頭の人が横へよけた分だけ、いっしょに寄る。2 人連れの連れは、横へよけた相手の真横に付く
    const leads = candidates.filter((c) => c.path?.tomo != null || c.path?.tsure != null).map((c) => [c, candidates.find((q) => q.i === (c.path.tomo ?? c.path.tsure))]);
    for (const [c, lead] of leads)
      if (lead && c.path.tsure != null) accompany(c, lead, this.besides, dt);
      else if (lead) (c.x += lead.x - lead.motion.x), (c.y += lead.y - lead.motion.y);
    if (this.rain.on || this.rain.stirred || windy(this.season)) sidestep(candidates, this.slips, dt, this.waits);
    for (const [c, lead] of leads) if (lead && c.path.tsure != null) accompany(c, lead, this.besides, 0);
    alive(candidates, [...bodies, ...watch], this.glances, this.seconds, dt, this.waits); // 立ち止まっている人の、息・重心・目
    candidates.sort((a, b) => Number(b.keep) - Number(a.keep) || a.d - b.d);
    return { list: this.pick(candidates), states };
  }

  /** いまの季節・日に出す人か。season（出す季節の並び）・festive（年末年始だけ）・days（暦の行事の日）の印の無い人は、いつも出す。 */
  inSeason(path) {
    return (!path.season || path.season.includes(this.season)) && (!path.festive || this.festive) && (!path.days || onDay(this.day, path.days));
  }

  /** 正月の装い（figure_hare.js の spec.hare）。行事の人は決めた物を、町の人は、松の内だけ、役柄ごとの割合で着る。雨具の人は着ない。 */
  hareOf(i, role, body, path, act) {
    if (path?.hare) return path.hare;
    if (!this.day || !onDay(this.day, HARE) || path?.days || this.posts.has(i) || (act && !['browse', 'gossip', 'hanetsuki', 'temari', 'miruko'].includes(act))) return null;
    return hareOf(role, body, i).hare;
  }

  /** 画面に出す人を、上限まで選ぶ。乗り物と遊びの組は、全員がそろうときだけ出す（担ぎ手の 1 人だけが見える、を起こさない）。 */
  pick(candidates) {
    const max = this.data.max_near || 60;
    const mates = new Map(),
      keyOf = (c) => (c.post?.crew != null ? 'r' + c.post.rig : c.path?.game ? 'g' + c.path.game.id : null);
    for (const c of candidates) {
      const key = keyOf(c);
      if (key) (mates.get(key) || mates.set(key, []).get(key)).push(c);
    }
    const out = [],
      done = new Set();
    for (const c of candidates) {
      if (done.has(c.i)) continue;
      const team = mates.get(keyOf(c)) || [c];
      if (out.length + team.length > max && !team.some((q) => q.keep)) {
        if (team.length > 1) continue;
        break;
      }
      for (const q of team) {
        out.push(q);
        done.add(q.i);
      }
    }
    return out;
  }

  /** 役柄・体・しぐさを重ねた姿。組ごとに 1 度だけ作る。 */
  specOf(role, body, act, rain = null, hare = null) {
    const look = role + '/' + (ROLES[role]?.as?.[body] ? body : '') + '/' + (actOf(act)?.spec ? act : '') + (rain ? '/' + Object.entries(rain).join() : '') + (hare ? '/' + hare : '');
    if (!this.specs.has(look)) {
      const spec = lookFor(role, body, act);
      this.specs.set(look, spec && (rain || hare) ? { ...spec, ...(rain && { rain }), ...(hare && { hare }) } : spec);
    }
    return [look, this.specs.get(look)];
  }

  /** 雪の日の装い（人ごとに 1 度だけ決める）。 */
  snowy(i, path) {
    const w = this.who(i);
    if (w.snow === undefined) {
      const [, , , , , body] = this.data.people[i];
      w.snow = snowWear(i, this.data.bodies?.[body]?.key, w, path, path?.idle ?? path?.gear);
    }
    return w.snow;
  }

  /**
   * いま着けている装い { act, rain } か null。着けていてほしい装い（people_rain.js の wear）へは、見えていない間にだけ替える。
   * 時刻が飛んだこま（撮影・視点の選び直し）と、手拭い（手が頭にある間）は、すぐ替える。
   */
  outfit(i, motion, z) {
    const want = this.season === 'yuki' ? this.snowy(i, this.paths.get(i)) : this.rain.wear(i, motion),
      have = this.worn.get(i) ?? null;
    if (want === have) return have;
    const free = this.jumped || !this.active.has(i) || motion?.hidden || (want?.now && motion?.cover) || (have?.now && !want);
    if (!free && this.eye && this.frustum.intersectsSphere(this.sphere.set(this.sphere.center.set(motion?.x ?? 0, (z ?? 0) + 0.9, -(motion?.y ?? 0)), 1.8))) return have;
    if (want) this.worn.set(i, want);
    else this.worn.delete(i);
    return want;
  }

  draw(world, list, states, camera = null) {
    const { people, roles } = this.data;
    const remaining = new Set(this.active.keys());
    this.ghosts.clear();
    const ground = (x, y) => world.groundZ(x, y);
    // 1) 大八車は、人の姿勢より先に置く（引く人・押す人の手の行き先が決まる）
    const shown = new Set(list.filter((c) => c.post?.crew != null && states[c.post.rig].kind !== 'yomawari').map((c) => c.post.rig));
    this.vehicles.begin(shown);
    this.vehicles.rain = this.rain.covered();
    this.vehicles.free = this.jumped;
    for (const n of shown) {
      const s = states[n];
      const floor = ground(s.x, s.y) ?? 0;
      s.fine = nearness(s.d, camera, s.x, s.y, floor + 1) < (s.crew.some((_, k) => this.active.get(this.rigs[n].crew[k])?.near) ? 34 : 30);
      this.sphere.center.set(s.x, floor, -s.y);
      this.sphere.radius = 3.2;
      s.seen = !camera || this.frustum.intersectsSphere(this.sphere);
      if (s.kind === 'daihachi') s.placed = this.vehicles.placeCart(n, this.rigs[n], s, s.fine, ground, s.seen);
    }
    const riders = [];
    if (world.version !== this.ground) {
      this.ground = world.version; // 町のタイルが替わったら、敷く物の下の地面を測り直す
      this.props.beds.clear();
      this.props.floors.clear();
    }
    this.props.begin();
    this.eye = camera;
    let kasa = 0; // 近い順に、細かい形の傘の数
    for (const { i, x, y, yaw, r, d, motion, post, act: did } of list) {
      const role = roles[r].key,
        // 体（男・女・男の子・女の子…。設計図の側が人ごとに決める。無ければ役柄のもとの体）
        body = this.data.bodies?.[people[i][5]]?.key,
        path = this.paths.get(i);
      let actor = this.active.get(i);
      const who = this.who(i),
        worn = this.outfit(i, motion && { ...motion, x, y }, actor?.mesh.position.y);
      // 傘の人のしぐさ: 雨の装いで傘を持つ人と、夏に、すぼめた傘を提げて出ている人
      const act = worn?.act ?? (did === undefined && who.carry && this.season === 'natsu' && !this.props.env.night ? 'kasa' : did);
      if (act === 'kasa' && motion) {
        const hold = holdKasa(motion.kasa || {}, spec0(role, body), !!path?.pair);
        motion.arms = { ...motion.arms, ...hold.arms };
        motion.kasa = { ...(motion.kasa || { up: 0, open: 0 }), dir: hold.dir };
      }
      if (act === 'te' && motion?.palm) {
        const k = spec0(role, body);
        motion.arms = { ...motion.arms, [-1]: { p: motion.palm.map((v) => v * k) } };
      } else if (act === 'kaze' && motion?.palm) {
        // 手を下ろしている間は、歩みに合わせて、ふつうに振る
        const k = spec0(role, body),
          [px, py, pz, up] = motion.palm;
        const swing = -0.148 * paceOf(role, body, motion, i, k) * (1 - up);
        motion.arms = { [-1]: { p: [px * k, (py + 0.12 * Math.abs(swing)) * k, (pz + swing) * k] } };
      } else if (act === 'chochin' && motion && !motion.arms?.[1]) {
        // 夜に提灯を提げて歩く人: 提灯は右の手。空いた左の手は下ろして、歩みに合わせて小さく振る
        const k = spec0(role, body),
          swing = 0.1 * paceOf(role, body, motion, i, k);
        motion.arms = { ...motion.arms, 1: { p: [0.225 * k, (0.79 + 0.12 * Math.abs(swing)) * k, (0.07 + swing) * k] } };
      } else if (act === 'noru' && motion) {
        const k = spec0(role, body);
        motion.arms = { [-1]: { p: DOWN.map((v) => v * k), to: RING, k: motion.rope ?? 0 } };
      } else if (act === 'mimi') {
        const k = spec0(role, body);
        motion.arms = Object.fromEntries([-1, 1].map((side) => [side, { p: earOf(side, motion.ears).map((v) => v * k) }]));
      }
      const [look, spec] = this.specOf(role, body, act, worn?.rain, worn?.rain && !worn.light ? null : this.hareOf(i, role, body, path, act));
      // 地面・橋だけの高さを採る。タイルの切り替えで一時的に欠けたときだけ直前の高さを保つ。
      const previous = actor?.mesh.position;
      const adjacent = previous && Math.hypot(previous.x - x, previous.z + y) < 2;
      // 家の床の上の人（path.on = 家のまん中）は、家を据えた所の地面をもとにする（床は水平なので、いる所の地面の高低は効かない）
      const on = path?.on && !motion?.off ? path.on : null;
      const z = (on ? ground(on[0], on[1]) : ground(x, y)) ?? (adjacent ? previous.y : null);
      if (z == null || !spec) continue;
      remaining.delete(i);
      // 足もとの、z からの高さ（up）: 床の上の人の床（lift）と、はねる高さ（hop）。家の床と庭を行き来する人（motion.floor: 1 = 床の上 〜 0 = その場の地面）は、その間を移る
      const lift = motion?.off ? 0 : (path?.lift ?? 0),
        up = lift + (motion?.hop ?? 0) + (on && motion?.floor != null ? (1 - motion.floor) * ((ground(x, y) ?? z) - z - lift) : 0);
      const close = nearness(d, camera, x, y, z + up + 1);
      if (motion?.ghost) {
        // 人の形を描かず、道具の側だけを置く（夜の狐など）
        if (actor) this.remove(i);
        this.alive = true;
        const at = new THREE.Vector3(x, z + up, -y);
        this.ghosts.set(i, { mesh: { position: at } });
        this.props.carry({ i, act, role, spec, motion, id: i, build: 1, x, y, z, up, yaw, scale: 1, near: close < 27, d: close, path, ground, who, fine: false, list, seen: !camera || this.frustum.intersectsSphere(this.sphere.set(at, 1.8)) });
        continue;
      }
      const near = close < (actor?.near ? 27 : 23);
      // 着物の色・柄・帯は、人ごとに別々に選ぶ。
      const seed = i % 6,
        dress = dressOf(spec, i),
        model = look + '/' + seed + '/' + (dress?.key ?? '') + '/' + near;
      if (!this.models.has(model)) {
        this.trim();
        const g = figureGeometry(spec, seed, near, dress);
        g.userData.build = buildOf(i);
        this.models.set(model, g);
      }
      const base = this.models.get(model);
      if (!actor || actor.base !== base || !!motion !== actor.moving) {
        if (actor) this.remove(i);
        const mesh = new THREE.Mesh(motion ? movingGeometry(base) : base, this.material);
        mesh.castShadow = mesh.receiveShadow = true;
        // 道具や台に体を合わせる人と、遊びの子（手や道具を合わせ合う）と、水まきの人（左の手の手桶に、右の手の柄杓を合わせる）は、背丈をばらつかせない。
        mesh.scale.setScalar(actOf(act)?.exact || path?.game || path?.maki ? 1 : scaleOf(i));
        this.group.add(mesh);
        actor = { mesh, base, near, moving: !!motion };
        this.active.set(i, actor);
        // 座る・しゃがむ姿は、画面の外で作られても最初から形を整えておく（影が立ち姿にならないように）。
        if (motion?.stance) pose(mesh.geometry, base, spec, motion, i, mesh.scale.x);
      }
      actor.mesh.rotation.set(0, Math.PI - yaw + (motion?.sway ?? 0), motion?.roll ?? 0);
      // 材の上に乗る木挽は、足もとの高さ（lift）だけ持ち上げる。hop は、はねる高さ。
      actor.mesh.position.set(x, z + up, -y);
      if (motion) {
        this.alive = true;
        if (!camera || this.frustum.intersectsSphere(this.sphere.set(actor.mesh.position, 1.8)))
          pose(actor.mesh.geometry, base, spec, motion, i, actor.mesh.scale.x);
      }
      if (act === 'kasa' && motion?.kasa.open > 0.05) kasa++;
      if (motion && this.props.wanted(act, path, motion))
        this.props.carry({ i, act, role, spec, motion, id: i, build: buildOf(i), x, y, z, up, yaw: yaw - (motion?.sway ?? 0), scale: actor.mesh.scale.x, near, d: close, path, ground, who, fine: near || (kasa <= 20 && close < 38), list });
      if (post) {
        const s = states[post.rig];
        if (post.crew != null) (s.posed ||= [])[post.crew] = { spec, id: i, build: buildOf(i), z };
        else if (motion.aboard > 0) riders.push([s, motion, actor.mesh, z, { spec, id: i, build: buildOf(i) }]);
      }
    }
    // 2) 駕籠は、担ぎ手の肩に載せて置く。客は、揺れる籠と一緒に動く
    for (const n of shown) {
      const s = states[n];
      if (s.kind === 'kago' && s.posed?.[0] && s.posed[1]) this.vehicles.placeKago(n, this.rigs[n], s, s.fine, s.posed, ground);
      else if (this.vehicles.audit && s.posed) this.vehicles.gapsCart(n, this.rigs[n], s, s.posed);
    }
    for (const [s, ...rider] of riders) if (s.body) this.vehicles.placeRider(s, ...rider);
    this.props.standing(this.data.lamps || [], ground);
    if (this.rain.on) this.props.awnings(this.data.mise || [], (n) => this.rain.cover(n), ground);
    // 持ち主が場を離れている間（夜・季節の外・夕立で軒へ走った間）も残る、庭の据え物
    this.props.left(this.paths, ground, (i, path) => {
      if ((this.props.env.night && !people[i][4]) || !this.inSeason(path)) return true;
      const m = this.rain.motion(i, path, this.seconds);
      return m?.off ? m : false; // 夕立で手を止めた・走っている・軒の下にいる（その姿を渡す）
    });
    this.props.end();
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

/** 人ごとの背丈のばらつき（±3.6 %）。 */
const scaleOf = (i) => 1 + (((i * 13) % 9) - 4) * 0.009;
/** その体の背丈の比（lookFor の h）。 */
const heights = new Map();
function spec0(role, body) {
  const key = role + '/' + body;
  if (!heights.has(key)) heights.set(key, lookFor(role, body, null)?.h ?? 1);
  return heights.get(key);
}

/** 歩みに合わせた、手の振れ（-1〜1。左の手が前なら正。止まっていれば 0）。歩幅と始まりは、gait.js と同じ。 */
function paceOf(role, body, motion, i, k) {
  const legs = ROLES[role].as?.[body]?.legs ?? ROLES[role].legs,
    phase = (motion.travel ?? 0) / ((legs ? 1.22 : 1.02) * k * scaleOf(i)) + i * 0.371;
  return Math.cos(2 * Math.PI * phase) * (motion.stride ?? 0);
}

/** 道筋（しぐさ・遊び）の人が動き回る範囲 [東, 北, 半径]。よけて横へ出る分も入れる。 */
function rangeOf(path, [x, y], paths) {
  if (path?.leader != null || path?.tsure != null || path?.tomo != null) {
    const r = rangeOf(paths.get(path.leader ?? path.tsure ?? path.tomo), [x, y], paths);
    return [r[0], r[1], r[2] + 2];
  }
  if (path?.points) {
    const xs = path.points.map((q) => q[0]),
      ys = path.points.map((q) => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
      cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return [cx, cy, Math.max(...path.points.map((q) => Math.hypot(q[0] - cx, q[1] - cy))) + 3];
  }
  const c = path?.play || path?.kotoro || path?.game?.mid || path?.game?.c || path?.maki?.spots[1];
  return c ? [c[0], c[1], path?.game?.reach ?? path?.game?.far ?? 9] : [x, y, 2];
}

/** よける計算に入れる、乗り物 1 つ分の長い形。men は、夜回りの 2 人（乗り物の形を持たない）。 */
export function bodyOf(s, n, rig = null, clock = 0) {
  const size = s.kind === 'kago' ? KAGO : CART;
  return {
    i: -1 - n,
    x: s.x,
    y: s.y,
    yaw: s.yaw,
    groom: false,
    horse: false,
    vehicle: true,
    long: size.long,
    half: size.wide,
    rank: 0,
    path: {},
    motion: { tx: Math.sin(s.yaw), ty: Math.cos(s.yaw), speed: s.speed, stride: s.speed > 0.05 ? 1 : 0 },
    still: s.q.hold != null,
    soon: rig ? [0.8, 1.6, 2.4].map((u) => rigAt(rig, clock + u)) : [s], // これから 2.4 秒の場所と向き
    men: s.kind === 'yomawari' ? s.crew : null,
    n,
  };
}
