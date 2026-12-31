// 町の人のしぐさのうち、people_roles.js の姿を組み合わせて足した物（演出。館林の資料の裏づけは無い）。three.js に頼らない。
// 形（体・着物・腕の作り）は people_roles.js と figure.js のまま。ここでは、手の置き所と持ち物の有無だけを決める。
import { ACTS, lookOf } from './people_roles.js';
import { bare, fists, palms } from './people_hands.js';
import { ACTS as KURASHI } from './people_kurashi_acts.js';
import { ACTS as BUGEI } from './people_bugei_acts.js';
import { ACTS as NIWA } from './people_niwa_acts.js';
import { ACTS as YUKARI } from './people_yukari_acts.js';
import { ACTS as SHIGOTO } from './people_shiro_shigoto_acts.js';
import { matome } from './matome.js';

export { fists } from './people_hands.js';
const cover = { towel: true, cheeks: true, kasa: false }; // 手拭いで、頭と口をおおう
export const MORE_ACTS = matome('しぐさ', KURASHI, BUGEI, NIWA, YUKARI, SHIGOTO, {
  // 暦の行事（動きは people_koyomi.js）: 餅つきのつき手・返し手・運ぶ人・煤竹を持つ人・掃く人・縄を掛ける人と引く人・暮市の売り手・拝む人・水を汲む人
  kine: { spec: { ...bare, hachimaki: true, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  kaeshi: { spec: { ...bare, towel: true, hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  hakobi: { spec: { ...bare, hands: ACTS.toshidama.spec.hands } },
  susudake: { spec: { ...bare, ...cover, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  haku: { spec: { ...bare, ...cover, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  shibaru: { spec: { ...bare, hachimaki: true, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  hiku2: { spec: { ...bare, hachimaki: true, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  urite: { spec: { ...bare, hachimaki: true, hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  omairi: { spec: { ...bare, kasa: false, hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  kumu: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  miruko: {},
  aisatsu: { spec: { ...bare } },
  // 雪の日と、館林の子の遊び（動きは people_snow.js）: 雪かき・雪玉・雪だるま・ネツキ・タケナンゴ
  yukikaki: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  yukigassen: { spec: { hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  yukidaruma: { spec: { hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  netsuki: { spec: { hands: { [-1]: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1])[-1], 1: palms([0.24, 0.8, 0.08], [0.245, 0.98, 0.02])[1] } } },
  takenango: { spec: { hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  // 立ち止まっている人（動きは people_still.js）: 高札を指でたどって読む人・笠の縁を上げて読む人・木戸守・数珠を繰る人・杖を突いて話す人・錫杖を突く人・
  // 笈の紐を締める人・博労・轡を取る供・待つ武士（左の手を鯉口に添える）・挟箱の供・ひと休みの職人・子の手を引く人と子・年寄りを支える人・掃く僧・経を読む僧
  yomite: { spec: { ...bare, hands: { [-1]: { hand: [-0.1, 1.0, 0.3], elbow: [-0.26, 1.03, 0.14], part: 'body', shape: 'flick' } } } },
  yomikasa: { spec: { hands: { [-1]: ACTS.nureru.spec.hands[-1] } } },
  saku: { spec: { ...bare, hands: fists([0.17, 1.24, 0.4], [0.25, 1.02, 0.18]) } }, // 高札場の柵につかまって、のぞき込む人
  kidoban: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  juzu: { spec: { ...bare, hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  katari: { spec: { hands: { [-1]: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1])[-1] } } },
  shakujo: { spec: { ...bare, hands: { [-1]: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1])[-1], 1: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1])[1] } } },
  oi: { stance: 'crouch', spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  bakuro: { spec: { hands: { [-1]: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1])[-1], 1: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1])[1] } } },
  kuchitori: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  machi: { spec: { hands: { 1: { hand: [0.19, 0.95, 0.17], elbow: [0.262, 1.0, 0.0], part: 'body' } } } },
  hako: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  yasumi: { spec: { ...bare, hachimaki: true, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  tebiki: { spec: { hands: { [-1]: { hand: [-0.262, 0.72, 0.07], part: 'body' } } } },
  tetsunagi: { spec: { hands: { 1: { hand: [0.15, 1.0, 0.15], elbow: [0.23, 1.0, 0.04], part: 'body', shape: 'palm' } } } },
  sasae: { spec: { hands: { 1: { hand: [0.15, 1.0, 0.25], elbow: [0.245, 0.98, 0.06], part: 'body', shape: 'palm' } } } },
  souji: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  kyohon: { spec: { ...bare, hands: palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]) } },
  // 暮市で買った品を、右の手に提げて歩く人（品が太ももに当たらないだけ、手を外へ出す）
  kaimono: { spec: { pole: false, toolbox: false, hands: { [-1]: { hand: [-0.33, 0.83, 0.1], elbow: [-0.285, 0.99, 0.02], part: 'arm', shape: 'fist' } } } },
  // 駕籠の客。乗っている間は正座し、右の手で、棒から下がる力綱につかまる（乗り降りの間は下ろしている）。綱の長さに合わせるので、背丈をばらつかせない
  noru: { exact: true, spec: { ...bare, kasa: false, hands: ACTS.yari.spec.hands } },
  // 子守。手と背の子は、役柄（komori）の形のまま。体の揺れは people_town.js
  komori: {},
  // 年寄り。縁台に腰掛ける（手は膝の上）・立ち話をする
  // 夜回り。両手の拍子木を、胸の前で打つ（手の動きは people_rigs.js の watchAt）
  hyoshigi2: { spec: { ...bare, hands: fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]) } },
  // 子どもの遊び（動きは people_games.js）: 相撲を見る子（しゃがむ・立つ）・鳶口を持つ子（右の手だけ）
  miru: { stance: 'crouch', spec: { hands: fists([0.15, 0.94, 0.33], [0.232, 0.985, 0.13]) } },
  miruta: { spec: { hands: fists([0.24, 0.76, 0.09], [0.243, 0.964, 0.024]) } },
  tobi: { spec: { hachimaki: true, hands: { [-1]: { hand: [-0.17, 1.03, 0.24], elbow: [-0.262, 0.985, 0.04], part: 'body', shape: 'fist' } } } },
  endai: { stance: 'sit', seat: 0.42, spec: ACTS.sit.spec },
  // 傘を持つ人（すぼめて提げる・差す。手の動きは people_rain.js の holdKasa）
  kasa: { spec: ACTS.kasasu.spec },
  // 雨に降られた人の右の手（頭にかざす・袖を払う・手のひらを出して雨を確かめる）。左の腕は、ふつうに振る
  // 雷に身をすくめて、両手で耳をふさぐ人
  mimi: { spec: { hands: Object.fromEntries([-1, 1].map((s) => [s, { hand: [s * 0.24, 0.8, 0.06], elbow: [s * 0.25, 0.98, 0.02], part: 'body', shape: 'palm' }])) } },
  te: { spec: { hands: ACTS.nureru.spec.hands, nureru: true } },
  // 風の強い季節の、手の空いている人の右の手（笠・顔・着物の前へやる。people_wind.js）。左の手は、役柄のまま
  kaze: { spec: { hands: { [-1]: ACTS.nureru.spec.hands[-1] } } },
  toshi: {},
});

export const actOf = (key) => MORE_ACTS[key] || ACTS[key];

// 夜に提灯を提げて歩く役柄と、提灯の種類（street_props.js の makeChochin）。士分と供の者は弓張、町の人はぶら提灯、年寄りは小さい小田原。
const LAMPS = { bushi: 'yumihari', chugen: 'yumihari', inkyo: 'odawara', bozu: 'odawara', yamabushi: 'odawara' };
/** 夜に歩く人の提灯（馬に乗った人・番人は持たない）。 */
export const lampOf = (role) => (['kiba', 'hayauma', 'mago', 'bannin', 'kodomo'].includes(role) ? null : LAMPS[role] || 'bura');

/** 役柄・体・しぐさを重ねた姿（people_roles.js の lookOf に、ここで足したしぐさを加えた物）。 */
export function lookFor(role, body, act) {
  const more = MORE_ACTS[act];
  if (!more) return lookOf(role, body, act);
  const base = lookOf(role, body, null);
  // 手の置き所を替えるしぐさでは、役柄の側の握りの点（grips）を捨てる（道具が、前の手の所に出ないように）
  return base && { ...base, ...(more.spec?.hands ? { grips: undefined } : null), ...more.spec };
}
