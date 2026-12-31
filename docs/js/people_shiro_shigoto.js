// 城の仕事の動き（演出）の登録所。three.js に頼らない。置き場所は model3d/people_shiro_shigoto.py、道具は people_shiro_shigoto_props.js（形は people_shiro_shigoto_katachi.js）。
//
//   扶持米の渡し  people_shiro_shigoto_kome.js（帳場の蔵役人・升取り・俵かつぎ・受け取りの足軽と中間・車の番）
//   堀ざらい      people_shiro_shigoto_hori.js（棹の人・鋤簾の人・泥を揚げる人・畚の 2 人組・均す人・見張りの役人・休む人）
//   弓の稽古      people_shiro_shigoto_yumi.js（射る人・待つ人・師範・矢取り。射の形は people_bugei_yumi.js）
//   鉄炮の稽古    people_shiro_shigoto_teppo.js（射る人・組頭・的見・支度の人）
//   手仕事        people_shiro_shigoto_te.js（塩硝の調合・武具の手入れ・籾蔵の積みかえ）
//   外まわり      people_shiro_shigoto_soto.js（松の手入れと竹伐り・土居の草刈り・塀の繕い・水門の舟）
//   部品          people_shiro_shigoto_kata.js（腕の届き・段の並び・顔の向き。武芸の部品 people_bugei_kata.js に足した物）
//
// 組の種類（path.game.kind）ごとに、(path, t, seconds) => 姿 を出す。1 つの組の中の役は path.yaku で分ける。
import { horizarai } from './people_shiro_shigoto_hori.js';
import { fuchimai } from './people_shiro_shigoto_kome.js';
import { SOTO_KINDS } from './people_shiro_shigoto_soto.js';
import { TE_KINDS } from './people_shiro_shigoto_te.js';
import { AME as TEPPO_AME, teppo } from './people_shiro_shigoto_teppo.js';
import { AME as MATOBA_AME, matoba } from './people_shiro_shigoto_yumi.js';

export const KINDS = { fuchimai, horizarai, matoba, teppo, ...TE_KINDS, ...SOTO_KINDS };
/** 夕立のとき、道具を持ったまま軒へ入る組 → { kiri: 手を止める切りのよい時, moti: 行き帰りと軒の下の、手の物 }。ほかの組は、濡れても仕事を続ける。 */
export const AME = { matoba: MATOBA_AME, teppo: TEPPO_AME };
