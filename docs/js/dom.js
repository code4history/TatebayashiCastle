// 画面の部品を作る、小さな道具。
export const $ = (id) => document.getElementById(id);

/** 要素を作る。attrs の class・style・on…（関数）を見分け、children の null は飛ばす。 */
/**
 * 選択肢の行 line の横に ⓘ を付ける。押すと、すぐ下に説明 words が開き、もう一度押すと閉じる。name は、ボタンの読み上げの名。
 * 言語を替えたときは、main.js の applyLang が、data-info・data-info-of を手がかりに入れ直す。
 * @returns {Array} [行とボタン, 説明]
 */
export function withInfo(line, key, words, name) {
  const text = el('p', { class: 'info-text', id: `info-${key}`, 'data-info': key, hidden: true }, words);
  const button = el('button', { type: 'button', class: 'info-btn', 'aria-expanded': 'false', 'aria-controls': text.id, 'aria-label': name, 'data-info-of': key,
    onclick: () => {
      text.hidden = !text.hidden;
      button.setAttribute('aria-expanded', String(!text.hidden));
    } }, el('span', { 'aria-hidden': 'true' }, 'i'));
  return [el('div', { class: 'choice-line' }, line, button), text];
}

export function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
