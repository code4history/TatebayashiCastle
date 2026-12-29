// 見出しに出す名前から、かっこ書きを外す（3D の名札・物を選んだ札の題・見どころの題・検索の行・「いまいるあたり」）。
// 物の名前そのもの（模型の側の name・訳の表の鍵）は変えない。見出しを出す所で、必ずこの関数を通す。
// 外した中身（推定・移築・別の呼び名 など）は aside に残り、札の本文の側（「記録」の欄）に出す。
// 例外: 読めない字の印の「（？）」「（?）」は、外さない。
// 全角「（…）」と半角「(…)」の両方を外すので、訳した名前（英語・中国語）にも、そのまま使える。
// three.js にも他の読み込みにも頼らない（node でもそのまま読める）。

/** 見出しの言い換え（個別）。かっこを外すだけでは足りない物だけ。鍵はもとの名前。 */
export const HEADLINE_OVERRIDES = {
  '応声寺 鐘楼（館林城鐘）': { title: '応声寺 館林城鐘', aside: '鐘楼' },
  '鐘楼（館林城鐘）': { title: '館林城鐘', aside: '鐘楼' },
};

const PAREN = /[（(]([^（）()]*)[）)]/g;
const UNREADABLE_MARK = /^[？?]$/;

/**
 * 名前から、かっこ書きを外す。
 * @param {string} name もとの名前
 * @returns {{title: string, aside: string}} title: 見出しに出す名・aside: 外した中身（なければ ''）
 */
export function headline(name) {
  const raw = String(name ?? '');
  const o = HEADLINE_OVERRIDES[raw];
  if (o) return { ...o };
  const parts = [];
  const title = raw.replace(PAREN, (m, inner) => {
    if (UNREADABLE_MARK.test(inner.trim())) return m;
    const s = inner.trim();
    if (s) parts.push(s);
    return '';
  }).replace(/\s{2,}/g, ' ').replace(/\s+([。、・])/g, '$1').trim();
  if (!title) return { title: raw, aside: '' }; // 全部がかっこの名は、そのまま
  return { title, aside: parts.join('・') };
}

/** 見出しに出す名（かっこ書きを外した名）だけが要るとき。 */
export const headlineTitle = (name) => headline(name).title;
