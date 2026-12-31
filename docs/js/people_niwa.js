// 武家の屋敷の庭・玄関・長屋と、夜の狐の動き（演出）。three.js に頼らない。置き場所は model3d/people_niwa.py、道具は people_niwa_props.js。
//
//   薪割り  people_niwa_maki.js
//   庭掃き  people_niwa_haki.js（秋と冬は、落ち葉を掃き寄せて山にする）
//   夜の狐  people_niwa_kitsune.js（人の形は描かず、狐だけを描く。姿の ghost）
//   玄関    people_niwa_genkan.js（登城する主人の見送りと出迎え）
//   隠居    people_niwa_inkyo.js（庭をながめて歩く）
//   部品    people_bugei_kata.js（こまの補間・刃物の向き・足の運び・組の座標）
//
// 音の部品へ渡す値（どれも「それからの秒」。無い間は null か無し）: wari（斧が薪に入る）・oku（薪が山に落ちる）。竹ぼうきは broom（軸の向き d が往復する）
import { GENKAN_KINDS } from './people_niwa_genkan.js';
import { HAKI_KINDS } from './people_niwa_haki.js';
import { INKYO_KINDS } from './people_niwa_inkyo.js';
import { KITSUNE_KINDS } from './people_niwa_kitsune.js';
import { MAKI_KINDS } from './people_niwa_maki.js';

export const KINDS = { ...MAKI_KINDS, ...HAKI_KINDS, ...KITSUNE_KINDS, ...GENKAN_KINDS, ...INKYO_KINDS };
