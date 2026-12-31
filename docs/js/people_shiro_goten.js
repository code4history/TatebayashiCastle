// 御殿と登城の人の、動きの登録所。three.js に頼らない。置き場所は model3d/people_shiro_goten.py、人の形と道具は people_shiro_goten_props.js。
//
//   藩主の座敷と南の庭  people_shiro_goten_tono.js・people_shiro_goten_niwa.js（春と夏の昼）・people_shiro_goten_rusu.js（留守の間の、秋・冬・雪の昼）
//   登城と下がりの列    people_shiro_goten_tojo.js（道中）・people_shiro_goten_genkan.js（玄関と、供の待つ間）・people_shiro_goten_michi.js（長い道の歩き）
//   玄関の取次・供待ち  people_shiro_goten_toritsugi.js・people_shiro_goten_tomo.js   門と番所  people_shiro_goten_mon.js
//   役所と白洲          people_shiro_goten_yakusho.js・people_shiro_goten_shirasu.js   台所・勝手  people_shiro_goten_daidoko.js・people_shiro_goten_sanno.js（三の丸の玄関も）
//   外回り              people_shiro_goten_nagaya.js・people_shiro_goten_uma.js（引き馬）・people_shiro_goten_soto.js（見廻り・物見・八幡宮）・people_shiro_goten_taiko.js
//   夕立                people_shiro_goten_ame.js（笠をかぶる・軒へ入って待つ）
//   部品                people_shiro_goten_kata.js（立ち居と礼）・people_shiro_goten_ma.js（間取りの座標と床の高さ）・people_shiro_goten_hito.js（人の形）・people_shiro_goten_dogu.js（道具の形）
//
// 場 1 つは { ORDER: 組の中の順 → 名, LOOK: 名 → 見かけ, cast(g): { who: { 名: Nin }, things: [Mochi], len: ひと巡りの秒 } }。
// 人が多い場は、ORDER・LOOK の代わりに、組の値の who（名）と look(名) を使う。
import { at as spot } from './people_bugei_kata.js';
import { kasaOf, tokei, yadori } from './people_shiro_goten_ame.js';
import * as daidoko from './people_shiro_goten_daidoko.js';
import * as mon from './people_shiro_goten_mon.js';
import * as nagaya from './people_shiro_goten_nagaya.js';
import * as rusu from './people_shiro_goten_rusu.js';
import { genkan as sannoGenkan, katte } from './people_shiro_goten_sanno.js';
import * as shirasu from './people_shiro_goten_shirasu.js';
import { hachiman, mimawari, monomi } from './people_shiro_goten_soto.js';
import * as taiko from './people_shiro_goten_taiko.js';
import * as tojo from './people_shiro_goten_tojo.js';
import * as tono from './people_shiro_goten_tono.js';
import * as uma from './people_shiro_goten_uma.js';
import { kanjo, karo, roka, yosho } from './people_shiro_goten_yakusho.js';

export const BA = { gt_tono: tono, gt_rusu: rusu, gt_tojo: tojo, gt_mon: mon, gt_shirasu: shirasu, gt_karo: karo, gt_kanjo: kanjo, gt_yosho: yosho, gt_roka: roka, gt_daidoko: daidoko, gt_sanno: sannoGenkan, gt_katte: katte, gt_nagaya: nagaya, gt_uma: uma, gt_mimawari: mimawari, gt_monomi: monomi, gt_hachiman: hachiman, gt_taiko: taiko };
const mod = (x, n) => ((x % n) + n) % n;
/** 組の値 g の 1 人の名と、その人の時計での時刻（登城の組は、組ごとに、ひと巡りの始まりが違う）。 */
export const nameOf = (g) => g.who ?? BA[g.kind].ORDER[g.order];
export const lookOf = (kind, name) => BA[kind].look?.(name) ?? BA[kind].LOOK[name];
/** 組の 1 人の、時刻 seconds の姿。人の形は道具の側（people_shiro_goten_props.js）が描く。夕立の時計と合わせるので、組ごとにずらした時刻ではなく、もとの時計で動く。A は雨宿りの姿（台本の代わり）、kasa は夕立の間の、yuki は雪の日の、笠のかぶり具合。 */
const run = (S) => (path, t, seconds = t) => {
  const g = path.game, C = S.cast(g), name = nameOf(g), y = C.hito ? C.hito(name, seconds) : C.who[name];
  if (!y) return { ...spot(g, 0, 0, 0), ghost: true, act: null, hidden: true };
  const toki = (q) => { const u0 = mod(tokei(S, q) + (g.zure ?? 0), C.len); return y.jikan ? y.jikan(u0) : u0; }, u = toki(seconds), A = S.ame ? yadori(S, g, C, name, seconds, toki) : null, w = A?.where ?? y.whereAt(u), o = (A && yadori(S, g, C, name, seconds - 0.034, toki)?.where) || y.whereAt(u - 0.034),
    yuki = S.ame?.kasa?.(C, g, name)?.(w) ?? 0, kasa = yuki ? yuki * kasaOf(seconds, g.id * 7 + g.order) : 0; // 笠をかぶる人（屋根の下では 0）。雪の日は、いつもかぶる
  return { ...spot(g, w.x, w.z, w.a), speed: Math.min(4, Math.hypot(w.x - o.x, w.z - o.z) / 0.034), ghost: true, act: null, hidden: A ? false : y.hiddenAt(u), butai: { C, u, A, kasa, yuki, name, y } }; // name・y は、音の部品（sound_shiro_toki.js）が読む
};
export const KINDS = Object.fromEntries(Object.entries(BA).map(([k, S]) => [k, run(S)]));
export const ACTS = {};
