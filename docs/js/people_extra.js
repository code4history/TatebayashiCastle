// 組の動き（path.game）のうち、分野ごとのファイルに分けた物の登録所。three.js に頼らない。
//
//   （城内: 御殿と登城は people_shiro_goten.js・people_shiro_goten_props.js）
//   動き    people_kurashi.js（武家の屋敷の暮らし）・people_bugei.js（武芸と馬場）・people_niwa.js（庭・玄関・長屋・夜の狐）・people_yukari.js（名の知られた人の家）が、KINDS = { 種類: (path, t, seconds) => 姿 } を出す
//   道具    people_kurashi_props.js・people_bugei_props.js・people_niwa_props.js・people_yukari_props.js（three.js）が、MAKE = { 名前: 作る関数 } と DRAW = { 種類: (props, c, id) => 置く } を出す（登録は people_props.js）
//
// 種類（path.game.kind）を足すときは、分野のファイルの KINDS に 1 行足すだけでよい。姿の値（arms・stance・look …）の約束は people_still.js の冒頭と同じ。
import { KINDS as KURASHI } from './people_kurashi.js';
import { KINDS as BUGEI } from './people_bugei.js';
import { KINDS as NIWA } from './people_niwa.js';
import { KINDS as YUKARI } from './people_yukari.js';
import { KINDS as SHIGOTO } from './people_shiro_shigoto.js';
import { KINDS as SHIRO_GOTEN } from './people_shiro_goten.js';
import { matome } from './matome.js';

export const EXTRA = new Map(Object.entries(matome('組の種類', KURASHI, BUGEI, NIWA, YUKARI, SHIGOTO, SHIRO_GOTEN)));
