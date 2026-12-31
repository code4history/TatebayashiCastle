// 名の知られた人の家 3 軒（石川直幹・長澤理玄・岡谷瑳磨介）の動きの登録所。three.js に頼らない。置き場所は model3d/people_yukari.py、道具と人の形は people_yukari_props.js。
//
//   長澤家      people_yukari_rigen.js（診察・薬研・翼の台本）・people_yukari_rigen_ame.js（時計の割り振りと、夕立の段取り）・people_yukari_kazai.js（道具の形）
//   岡谷家      people_yukari_okanoya.js（夕方の握り飯と竹やぶ・雨宿り）・people_yukari_yonabe.js（夜の 1 つの行灯）・people_yukari_kazai.js（道具の形）
//   狂言の稽古  people_yukari_kyogen.js（曲ごとの台本は people_yukari_sado.js など。人の形は people_yukari_yakusha.js・道具は people_yukari_dogu.js）
//   部品        people_yukari_kata.js（動きの帳面）・people_yukari_mono.js（道具の居場所の帳面）・people_yukari_hone.js（骨の計算）
//
// 音の部品へ渡す値（どれも「それからの秒」。無い間は null）: hyoshi（足拍子が床を踏む）・ogi（扇を閉じる・扇で物を打つ）
import { at as spot } from './people_bugei_kata.js';
import { KYOGEN_KINDS } from './people_yukari_kyogen.js';
import { ORDER as NIGIRI, whereOf as nigiriOf } from './people_yukari_okanoya.js';
import { ORDER } from './people_yukari_rigen.js';
import { whereOf } from './people_yukari_rigen_ame.js';
import { ORDER as YONABE, whereOf as yonabeOf } from './people_yukari_yonabe.js';

/**
 * 長澤理玄の家の人・岡谷瑳磨介の家の人（昼と夜）。order は、組の番号 → 名、where は、名と時刻 → 所。人の形は people_yukari_props.js が描く。
 * 夕立の時計と合わせるので、組ごとにずらした時刻（t）ではなく、もとの時計（seconds）で動く。
 */
const ie = (order, where) => (path, t, seconds = t) => {
  const g = path.game,
    who = order[g.order],
    w = where(who, seconds),
    o = where(who, seconds - 0.034);
  return { ...spot(g, w.x, w.z, w.a), speed: Math.min(4, Math.hypot(w.x - o.x, w.z - o.z) / 0.034), ghost: true, act: null, hidden: !!w.hidden, ...(w.edge != null && { edge: w.edge }), butai: { t: seconds } };
};
export const KINDS = { ...KYOGEN_KINDS, rigen: ie(ORDER, whereOf), nigiri: ie(NIGIRI, nigiriOf), yonabe: ie(YONABE, yonabeOf) };
