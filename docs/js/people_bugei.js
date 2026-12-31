// 武芸の稽古と馬場の動き（演出）。three.js に頼らない。置き場所は model3d/people_bugei.py、道具は people_bugei_props.js。
//
//   馬場   people_bugei_baba.js（輪を回る乗り手・引き馬・馬見所の前で見る人・順番を待つ馬・埒の外の子ども）
//   御厩   people_bugei_umaya.js（こする・脚を洗う・飼葉）
//   剣     people_bugei_ken.js（素振り・父子の打ち込み）・people_bugei_gekiken.js（防具を着けた撃剣と、見る人）
//   ほか   people_bugei_iai.js（居合）・people_bugei_yari.js（槍・薙刀）・people_bugei_yumi.js（巻藁の弓）・people_bugei_wana.js（犬狩の箱わなを運ぶ 2 人）
//   部品   people_bugei_kata.js（こまの補間・刀の向き・送り足・組の座標）
//
// 音の部品へ渡す値（どれも「それからの秒」。無い間は null か無し）: hizume・fumi（馬の蹄が着く）・utsu（木刀・竹刀が当たる）・furu（振り下ろす）・fumikomu（足を踏み込む）
import { BABA } from './people_bugei_baba.js';
import { KEN } from './people_bugei_ken.js';
import { GEKI } from './people_bugei_gekiken.js';
import { IAI_KINDS } from './people_bugei_iai.js';
import { UMAYA } from './people_bugei_umaya.js';
import { WANA_KINDS } from './people_bugei_wana.js';
import { YARI } from './people_bugei_yari.js';
import { YUMI_KINDS } from './people_bugei_yumi.js';

export const KINDS = { ...BABA, ...KEN, ...GEKI, ...IAI_KINDS, ...YARI, ...YUMI_KINDS, ...UMAYA, ...WANA_KINDS };
