// 御殿と登城の、人の形と道具を画面に出す（three.js）。登録は people_props.js（MAKE・DRAW）。
//
// 人は、めいめいの番で、自分の形と、自分が持ち主の道具（Mochi の owner）を置く。人から人へ渡す物は、持ち主 1 人が、渡したあとも描く。
import * as THREE from 'three';
import { out } from './people_koyomi.js';
import { makeTeoke } from './street_props.js';
import { makeHasamibako, makeTakeboki, makeYari } from './street_props_winter.js';
import { makeDaikon, makeFuzukue, makeHibachi, makeKiseru, makeMakiwari, makeMakiyama, makeOno, makeSuzuri, makeTabakobon, makeZaru } from './buke_props.js';
import { makeOgi, makeYunomi } from './people_yukari_dogu.js';
import { makeFude } from './people_yukari_kazai.js';
import * as DOGU from './people_shiro_goten_dogu.js';
import * as DAIDOKO from './people_shiro_goten_dogu_daidoko.js';
import { makeHikiuma } from './people_shiro_goten_dogu_uma.js';
import { BA, lookOf, nameOf } from './people_shiro_goten.js';
import { kaburu } from './people_shiro_goten_ame.js';
import { makeHito } from './people_shiro_goten_hito.js';
import { jimen, sueru } from './people_shiro_goten_ma.js';

const SEN = []; // 縄の通る点の控え
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(),
  cap = (s) => s[0].toUpperCase() + s.slice(1);
/** 道具の名 → 作る関数。 */
const DO = {
  ...Object.fromEntries(['shokendai', 'kyosoku', 'shitone', 'daito', 'fukusa', 'kyatatsu', 'karikomi', 'matsuba', 'zokin', 'zori', 'oke', 'cho', 'bo', 'dogutate', 'kami', 'fuda', 'mushiro', 'tegami', 'fubako', 'soroban', 'taba', 'koyori', 'sumitori', 'hibashi', 'sumi', 'shirabon', 'koishi', 'onusa', 'odaiko', 'bachi', 'koban', 'senko', 'warajiAmi', 'waraTaba', 'warajiTaba', 'tarai', 'nunoAra', 'hoshizao', 'furoshiki'].map((k) => [k, DOGU['make' + cap(k)]])),
  ...Object.fromEntries(['kamado', 'futa', 'hifukidake', 'irori', 'shakushi', 'zen', 'mizugame', 'bandai', 'uo', 'nikago', 'maruta', 'tsurubeoke', 'tenbin', 'makitaba', 'makiwari1'].map((k) => [k, DAIDOKO['make' + cap(k)]])),
  /** 天目台だけ。茶碗は、別の物として動く。 */
  chadai: (o) => {
    const v = DOGU.makeTenmoku(o);
    v.set({ wan: false });
    return { group: v.group };
  },
  chawan: (o) => {
    const v = DOGU.makeTenmoku({ ...o, dai: false });
    return { group: v.group, set: (cha) => v.set({ wan: true, cha }) };
  },
  takeboki: makeTakeboki,
  hasamibako: makeHasamibako,
  yari: makeYari,
  zaru: makeZaru,
  ogi: makeOgi,
  fude: makeFude,
  kiseru: makeKiseru,
  tabakobon: makeTabakobon,
  fuzukue: makeFuzukue,
  suzuri: makeSuzuri,
  daikon: makeDaikon,
  na: makeDaikon,
  teoke: (o) => ({ group: makeTeoke(o) }),
  ono: makeOno,
  makiwari: makeMakiwari,
  makiyama: makeMakiyama,
  hibachi: makeHibachi,
  yunomi: makeYunomi,
  hikiuma: makeHikiuma,
};
export const MAKE = {
  gt_hito: ({ who, detail }) => {
    const at = who.indexOf('/');
    return makeHito({ ...lookOf(who.slice(0, at), who.slice(at + 1)), ame: !!BA[who.slice(0, at)].ame?.kasa, detail });
  },
  ...Object.fromEntries(Object.entries(DO).map(([k, make]) => ['gt_' + k, make])),
};

/** 組の局所の置き方 { p, y, z } → 世界。 */
export function lay(v, g, base, f) {
  const a = (g.turn * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), dir = (o, [x, y, z]) => o.set(-c * x + s * z, y, -(s * x + c * z)), [e, n] = out(g, f.p[0], f.p[2]);
  v.group.position.set(e, base + f.p[1], -n);
  dir(Y, f.y).normalize();
  dir(Z, f.z);
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return v;
}
/** 組の高さの 0（標高 m）。sue があれば御殿を据えた高さ、無ければ、組の原点の地面。beds は、町の地面が替わるたびに空になる控え（people_props.js）。 */
function baseOf(g, ground, beds) {
  const key = 'gt/' + (g.sue ?? g.c).join();
  if (!beds.has(key)) {
    const z = g.sue ? sueru(g.sue, ground) : ground(...g.c);
    if (z == null) return null;
    beds.set(key, z);
  }
  return beds.get(key);
}
const FINE = 15; // これより近い人は、細かい形（m）
/** 人を作る仕事を、こまに分ける: 飛んで来た時（時刻が跳んだこま）のほかは、1 こまに 2 人まで。env はこまごとに替わる（people.js）。 */
const shigoto = { env: null, at: 0, left: 0 };
function koma(env) {
  if (shigoto.env === env) return;
  const d = env.seconds - shigoto.at;
  Object.assign(shigoto, { env, at: env.seconds, left: d < 0 || d > 0.25 || d === 0 ? 99 : 2 });
}
/** 人 1 人の形を借りる。近い形・粗い形のどちらも無くて、このこまの仕事を使い切っていれば、null（次のこまに作る）。 */
function hitoOf(props, c, who) {
  const key = 'gt_hito:' + c.i, have = props.lent.get(key), want = c.d < (have?.shape.includes('/true/') ? FINE + 2 : FINE), shape = (near) => `gt_hito/${near}/${who}`,
    ready = (near) => have?.shape === shape(near) || props.free.get(shape(near))?.length > 0;
  let near = want;
  if (!ready(want)) {
    if (shigoto.left > 0) shigoto.left--;
    else if (ready(!want)) near = !want;
    else return null;
  }
  return props.use('gt_hito', c.i, near, { who });
}
function draw(props, c) {
  const g = c.path.game, who = nameOf(g), q0 = c.motion.butai;
  if (!q0) return;
  koma(props.env);
  const base = baseOf(g, c.ground, props.beds) ?? c.z, { C, u, A } = q0, kasa = props.env.season === 'yuki' ? q0.yuki : q0.kasa, y = C.who[who], hidden = A ? false : y.hiddenAt(u), near = c.d < 27;
  jimen.at = (x, z) => {
    const h = c.ground(...out(g, x, z));
    return h == null ? 0 : h - base;
  };
  if (!hidden && c.seen !== false) {
    const v = hitoOf(props, c, `${g.kind}/${who}`);
    if (v) {
      // 14 m より遠い人の姿は、間をおいて計算する（所は、毎こま動かす）。人ごとに半こまずらして、1 つのこまに集まらないようにする
      const w = A?.where ?? y.whereAt(u), [e, n] = out(g, w.x, w.z), ma = c.d < 14 ? 0 : c.d < 34 ? 0.027 : c.d < 62 ? 0.044 : 0.06, ima = props.env.seconds;
      props.put(v, e, n, base + (w.hop ?? 0), (g.turn * Math.PI) / 180 - w.a);
      if (v.whose !== c.i || Math.abs(ima - v.toki) >= ma || shigoto.left > 2) {
        v.set(kaburu(A ? A.pose() : y.at(u), kasa));
        v.toki = v.whose !== c.i ? ima - 0.017 * (c.i % 2) : ima;
      }
      v.whose = c.i;
      if (props.audit && near) for (const s of ['R', 'L']) props.audit.push([`${who} の${s === 'R' ? '右' : '左'}手が、決めた所へ届くか`, v.gap[s] * v.h], [`${who} の${s === 'R' ? '右' : '左'}足が、床の置き場所へ届くか`, v.gap.foot[s] * v.h]);
    }
  }
  if (C.kazu !== C.things.length) (C.kazu = C.things.length), (C.mine = new Map()); // 組を作るたびに、道具が増える
  const mine = C.mine, list = mine.get(who) ?? mine.set(who, C.things.map((m, i) => [m, i]).filter(([m]) => m.owner === y)).get(who);
  for (const [m, i] of list) {
    if (m.toki && !m.toki.includes(props.env.season)) continue; // 季節の物（火鉢など）
    const f = A ? A.frame(m) : m.frame(m.jikan ? m.jikan(u) : u);
    if (!f) continue;
    if (m.kind === 'kemuri') {
      // 煙と湯気（people_props.js の yuge）。形の値は { t: 時計, koi: 濃さ, hiro: 流れ }、opt.r は大きさ
      const k = m.shape(u);
      if (k.koi < 0.01 || !near) continue;
      const v = lay(props.use('yuge', `${g.id}/${i}`), g, base, f);
      v.group.scale.setScalar(m.opt.r ?? 0.4);
      v.set(k.t, k.koi, k.hiro);
      continue;
    }
    if (m.kind === 'chochin') {
      // 提灯（people_props.js の chochin と灯り）。右の手の前に、弓張を提げる
      const v = lay(props.use('chochin', `${g.id}/${i}`, near, { kind: 'yumihari', seed: 1 }), g, base, f);
      v.set({ glow: 1, swing: [0.05 * Math.sin(u * 5.2), 0.03 * Math.sin(u * 2.6)] });
      props.lamps.add(v.group.localToWorld(X.set(0, 0, 0.21)), c.z, c.d);
      continue;
    }
    if (m.kind === 'himo') {
      // 縄（people_bugei_props.js の kuchinawa）。形の値は、通る点の並び（組の座標）
      props.use('kuchinawa', `${g.id}/${i}`, near).set([m.shape(u).map(([x, h, z], k) => { const [e, n] = out(g, x, z); return (SEN[k] ??= new THREE.Vector3()).set(e, base + h, -n); })]);
      continue;
    }
    const v = lay(props.use('gt_' + m.kind, `${g.id}/${i}`, near, m.opt), g, base, f);
    v.set?.(m.shape ? m.shape(u) : m.value(u));
  }
  jimen.at = null;
}
export const DRAW = Object.fromEntries(Object.keys(BA).map((k) => [k, draw]));
export const AWAY = {};
