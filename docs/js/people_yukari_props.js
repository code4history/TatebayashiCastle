// 名の知られた人の家の、人の形と道具を、画面に出す（three.js）。登録は people_props.js（MAKE・DRAW）。
//
// 狂言の稽古は、組の先頭の人（石川直幹）の番で、出ている人と道具を全部置く（夜の庭の狐だけは、自分の番で、庭の地面に置く）。人から人へ渡す物・人の手が人に触れる所を、同じ時刻の姿から決めるため。
import * as THREE from 'three';
import { out } from './people_koyomi.js';
import { makeAndon, makeFuzukue, makeHaribako, makeKutsunugi, makeSuzuri, makeZaru } from './buke_props.js';
import { DRAW as NIWA_DRAW } from './people_niwa_props.js';
import * as DOGU from './people_yukari_dogu.js';
import * as KAZAI from './people_yukari_kazai.js';
import { LOOK as KYOGEN_LOOK, stageAt } from './people_yukari_kyogen.js';
import { LOOK as OKANOYA_LOOK, stageAt as okanoyaAt, chikei as okanoyaChikei } from './people_yukari_okanoya.js';
import { LOOK as RIGEN_LOOK, chikei } from './people_yukari_rigen.js';
import { stageAt as rigenAt } from './people_yukari_rigen_ame.js';
import { TERI, makeYakusha } from './people_yukari_yakusha.js';
import { stageAt as yonabeAt } from './people_yukari_yonabe.js';

const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  cap = (s) => s[0].toUpperCase() + s.slice(1);

/** 役者の見かけ（家ごとの表を合わせた物。名は重ならない）。 */
const LOOK = { ...KYOGEN_LOOK, ...RIGEN_LOOK, ...OKANOYA_LOOK };
export const MAKE = {
  yk_andon: makeAndon,
  yk_fuzukue: makeFuzukue,
  yk_haribako: makeHaribako,
  yk_kutsunugi: makeKutsunugi,
  yk_suzuri: makeSuzuri,
  yk_zaru: makeZaru,
  ...Object.fromEntries(['yagen', 'hyakumi', 'hikidashi', 'taku', 'saji', 'yakuho', 'akasaya', 'mushiro', 'dai', 'take', 'yokuin', 'umo', 'kagohane', 'umadai', 'itomaki', 'nugi', 'taru', 'hako', 'nigiri', 'ohitsu', 'obon', 'obuhimo', 'makurabyobu', 'shikibuton', 'yogi', 'fude', 'hon', 'kakimono', 'nuno'].map((k) => ['yk_' + k, KAZAI['make' + cap(k)]])),
  yakusha: ({ who, detail }) => makeYakusha({ ...LOOK[who], detail }),
  ...Object.fromEntries(['ogi', 'kogatana', 'daihon', 'hirakibon', 'naruko', 'nawa', 'matsuba', 'wana', 'takezutsu', 'yunomi', 'bon'].map((k) => ['yk_' + k, DOGU['make' + cap(k)]])),
};

/** 組の局所の置き方 { p, y, z } → 世界。base は床の高さ。 */
function lay(v, g, base, f) {
  const a = (g.turn * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a),
    dir = (o, [x, y, z]) => o.set(-c * x + s * z, y, -(s * x + c * z)),
    [e, n] = out(g, f.p[0], f.p[2]);
  v.group.position.set(e, base + f.p[1], -n);
  dir(Y, f.y).normalize();
  dir(Z, f.z);
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  v.group.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return v;
}
/**
 * 1 つの座敷（と、その庭）にいる人と道具を、まとめて置く。S = { men: { 名: 姿 }, things: [{ kind, opt, f, value }] }・night = 夜か。
 * 行灯（kind: 'andon'）があれば、その灯を、いる人に当てる（姿の kage は、物のかげで灯の届かない度合い 0〜1）。
 */
function oku(props, c, id, { men, things }, night) {
  const g = c.path.game,
    base = c.z + (c.path.lift ?? 0);
  let lamp = null;
  TERI.value = night ? 0.05 : 0.16;
  things.forEach(({ kind, opt, f, value }, n) => {
    if (!f) return;
    const v = lay(props.use('yk_' + kind, `${id}/${n}`, c.near, opt), g, base, f);
    v.set?.(value);
    if (kind !== 'andon' || !night) return;
    lamp = X.copy(v.group.position).setY(v.group.position.y + 0.38).clone(); // 灯は、紙のまん中
    props.lamps.add(lamp, base, c.d, 0.85);
  });
  for (const [who, q] of Object.entries(men)) {
    if (q.hidden) continue;
    const v = props.use('yakusha', `${id}/${who}`, c.near, { who }),
      [e, n] = out(g, q.where.x, q.where.z);
    props.put(v, e, n, base + (q.where.hop ?? 0), (g.turn * Math.PI) / 180 - q.where.a);
    if (lamp) v.akari.at.value.copy(lamp);
    v.akari.power.value = lamp ? 0.75 * (1 - (q.kage ?? 0)) : 0;
    v.set(q);
    if (props.audit && c.near)
      for (const s of ['R', 'L']) props.audit.push([`${who} の${s === 'R' ? '右' : '左'}手が、決めた所へ届くか`, v.gap[s] * v.h], [`${who} の${s === 'R' ? '右' : '左'}足が、床の置き場所へ届くか`, v.gap.foot[s] * v.h]);
  }
}
function kyogen(props, c, id) {
  if (c.motion.kitsune) return NIWA_DRAW.kitsune(props, c); // 庭の狐
  if (c.path.game.order) return;
  const { t, night } = c.motion.butai, g = c.path.game;
  props.jimaku = { at: g.c, turn: g.turn, z: c.z + (c.path.lift ?? 0), t, night }; // 字幕（jimaku.js）
  oku(props, c, id, stageAt(t, night), night);
}
/** 長澤理玄の家・岡谷瑳磨介の家の昼。庭の地面の高低に合わせて、組の先頭の人の番で、全部置く。 */
const ie = (stage, yomu) => (props, c, id) => {
  if (c.path.game.order) return;
  yomu((x, z) => {
    const h = c.ground(...out(c.path.game, x, z));
    return h == null ? null : h - c.z;
  });
  oku(props, c, id, stage(c.motion.butai.t), false);
};
/** 岡谷瑳磨介の家の夜。 */
function yonabe(props, c, id) {
  if (!c.path.game.order) oku(props, c, id, yonabeAt(c.motion.butai.t), true);
}
export const DRAW = { kyogen, rigen: ie(rigenAt, chikei), nigiri: ie(okanoyaAt, okanoyaChikei), yonabe };
export const AWAY = {};
