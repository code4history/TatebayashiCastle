// 見どころの一覧（#spots）・名前で探す（#find）・見どころの説明（#guide）の部品。
// 視点を動かすのは main.js。ここは、一覧と説明を並べ、押されたことを知らせるだけ。
import { $, el } from './dom.js';
import { SPOT_SETS, setOf } from './spots.js';
import { KINDS, normName } from './labelset.js';
import { shortText } from './describe.js';
import { headline } from './headline.js';
import { t, getLang, LABEL_GROUP_I18N, SPOT_GROUP_I18N, localizeHeadline, localizeSpot } from './i18n.js';
import { localizeKind } from './card_i18n.js';

/** 場面の見られる時（scenes.js の when）→ 文字の鍵。 */
const WHEN = { yoru: 'whenNight', natsu: 'whenSummer', harunatsu: 'whenSpringSummer' };

/** はじめの説明。丈の低い画面（スマートフォンの横）では、more を出さずに、短い文にする（style.css の .more・.less）。 */
function introContent() {
  const lang = getLang();
  if (lang !== 'ja') {
    return {
      name: t('introName'),
      text: [el('span', { class: 'more' }, t('introTextFull')), el('span', { class: 'less' }, t('introTextShort'))],
    };
  }
  return {
    name: '幕末の館林城と城下町',
    text: [
      '2 枚の絵図', el('span', { class: 'more' }, '（秋元時代の館林城絵図・嘉永元年の館林城下地図）を、いまの地図の位置に合わせて'), el('span', { class: 'less' }, 'から'),
      '立体にした復元です。建物や名札を押すと、説明と「どこまでが資料か」が出ます。',
    ],
  };
}

/**
 * 名前で探す。合い方（同じ → 頭が同じ → 途中にある）と、大事さの順に、12 件まで。
 * 人の名は 445 件あるので、後ろに回す（「寺」で探したときに、寺田さんより、寺を先に出す）。
 * @param {Array<{keys: string[], name: string, rank: number, it: {kind: string}}>} rows keys は normName を通した名
 */
export function findNames(rows, q) {
  return rows.map((r) => {
    const match = Math.max(...r.keys.map((k) => (k === q ? 3 : k.startsWith(q) ? 2 : k.includes(q) ? 1 : 0)));
    return { r, match, score: match - (r.it.kind === 'person' ? 1.5 : 0) };
  }).filter((x) => x.match > 0).sort((a, b) => b.score - a.score || b.r.rank - a.r.rank || a.r.name.length - b.r.name.length).slice(0, 12).map((x) => x.r);
}

export class Guide {
  /**
   * @param {object} o
   * @param {Array} o.spots 見どころ（spots.js の resolveSpots）
   * @param {Array} o.items 整理した名札（探す相手）
   * @param {(spot: object) => void} o.onSpot 見どころが選ばれた
   * @param {(spot: object) => void} o.onView 「立って見る」「上から見る」が押された
   * @param {(item: object) => void} o.onFind 探した名前が選ばれた
   * @param {() => void} o.onClose 説明が閉じられた
   */
  constructor(o) {
    Object.assign(this, o);
    this.at = -1; // 開いている見どころの番号（−1 = なし・はじめの説明）
    this.intro = false;
    this.set = 'place'; // 一覧に並べている組（'place' 場所・'scene' 場面）
    this._sets();
    this._list();
    this._finder();
    $('guide-close').addEventListener('click', () => {
      this.close();
      this.onClose();
    });
    $('guide-start').addEventListener('click', () => this._go(this._row('place')[0]));
    $('guide-prev').addEventListener('click', () => this._step(-1));
    $('guide-next').addEventListener('click', () => this._step(1));
    $('guide-view').addEventListener('click', () => this.spot && this.onView(this.spot));
    $('guide-replay').addEventListener('click', () => this.spot && this.onReplay && this.onReplay(this.spot));
    this._fx = null;
  }

  /**
   * 伝説の演出や場面の人が、いま出ていない理由（'plain' 'evidence' 'map' 'town' 'far' 'wait'。出ていれば null）。その説明に、その旨を出す。
   */
  setFx(reason) {
    if (this._fx === reason) return;
    this._fx = reason;
    this._fxText();
  }

  _fxText() {
    const box = $('guide-fx');
    const s = this.spot;
    const key = { plain: 'legendFxPlain', evidence: 'legendFxEvidence', map: 'legendFxMap', town: 'legendFxTown', far: 'legendFxFar', wait: 'legendFxWaiting' }[this._fx];
    box.hidden = !s || !(s.legend || s.scene) || !key;
    box.textContent = box.hidden ? '' : t(key);
  }

  get spot() {
    return this.spots[this.at] || null;
  }

  /** その組（'place' か 'scene'）の見どころを、並べる順に。番号も「前へ」「次へ」も、組の中で数える。 */
  _row(set) {
    return this.spots.filter((s) => setOf(s) === set);
  }

  _step(d) {
    const row = this.spot ? this._row(setOf(this.spot)) : [];
    this._go(row[row.indexOf(this.spot) + d]);
  }

  /** 一覧の上の、場所と場面の切り替え。 */
  _sets() {
    for (const { key } of SPOT_SETS) $(`spots-${key}`).addEventListener('click', () => this.show(key));
  }

  /** 一覧に並べる組を替える。 */
  show(set) {
    this.set = set;
    this._list();
    this.render();
  }

  /** 言語切替時に一覧と現在表示を再描画する。 */
  refreshLang() {
    this._shown = null;
    this._list();
    this.render(this._walking || false);
  }

  _list() {
    const lang = getLang();
    const box = $('spots-list');
    box.replaceChildren();
    this.buttons = new Map();
    for (const { key } of SPOT_SETS) {
      $(`spots-${key}`).setAttribute('aria-pressed', String(key === this.set));
      $(`spots-${key}-n`).textContent = String(this._row(key).length);
    }
    const row = this._row(this.set);
    for (const g of SPOT_SETS.find((s) => s.key === this.set).groups) {
      const list = row.filter((s) => s.group === g);
      if (!list.length) continue;
      const ul = el('ul', { class: 'grid' });
      for (const s of list) {
        const loc = localizeSpot(s, lang);
        const b = el('button', { type: 'button', 'data-spot': s.id, onclick: () => this._go(s) },
          el('span', { class: 'no', 'aria-hidden': 'true' }, String(row.indexOf(s) + 1)), el('span', { class: 'name' }, loc.name),
          ...(s.scene?.when ? [el('small', { class: 'when' }, t(WHEN[s.scene.when]))] : []));
        this.buttons.set(s.id, b);
        ul.append(el('li', {}, b));
      }
      const gLabel = lang === 'ja' ? g : (SPOT_GROUP_I18N[g]?.[lang] || g);
      box.append(el('h3', {}, gLabel), ul);
    }
  }

  _go(s) {
    if (!s) return;
    this.open(s);
    this.onSpot(s);
  }

  /** 見どころの説明を出す（視点は動かさない）。 */
  open(spot) {
    this.at = this.spots.indexOf(spot);
    this.intro = false;
    if (this.set !== setOf(spot)) {
      this.set = setOf(spot); // 一覧を開いたとき、いまの見どころの組が並んでいるように
      this._list();
    }
    this.render();
    if (this.onShow) this.onShow(this.spot);
  }

  /** 開いた直後の、はじめの説明。 */
  openIntro() {
    this.at = -1;
    this.intro = true;
    this.render();
    if (this.onShow) this.onShow(null);
  }

  close() {
    this.at = -1;
    this.intro = false;
    this.render();
    if (this.onShow) this.onShow(null);
  }

  /** walking = いま歩いているか（「立って見る」と「上から見る」を入れ替える）。 */
  render(walking = this._walking || false) {
    this._walking = walking;
    const s = this.spot;
    const box = $('guide');
    box.hidden = !s && !this.intro;
    for (const [id, b] of this.buttons) {
      if (s && id === s.id) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
    if (box.hidden) return;
    const lang = getLang();
    const row = s ? this._row(setOf(s)) : [], at = row.indexOf(s);
    const key = `${lang}:${s ? s.id : 'intro'}`;
    if (this._shown !== key) {
      // 中身が替わったときだけ書き直す（読み上げの端末が、同じ説明を何度も読まないように）
      this._shown = key;
      const intro = s ? null : introContent();
      const loc = s ? localizeSpot(s, lang) : null;
      $('guide-no').textContent = s ? `${at + 1}／${row.length}` : '';
      $('guide-name').textContent = s ? loc.name : intro.name;
      $('guide-text').replaceChildren(...(s ? [loc.text] : intro.text));
      $('guide-source').textContent = s ? `${loc.aside ? `${t('cardNameAside')}: ${loc.aside}${getLang() === 'en' ? '.' : '。'} ` : ''}${t('guideSourcePrefix')}${s.source}` : '';
      // 伝説: 「伝説」か「言い伝え」かの別と、演出で足した所
      const lg = s && s.legend, when = s?.scene?.when; // 場面: 見られる季節か夜
      $('guide-legend').hidden = !lg && !when;
      $('guide-kind').textContent = lg ? t(lg.kind === '伝説' ? 'legendKindLegend' : lg.kind === '記録' ? 'legendKindRecord' : 'legendKindTale') : when ? t(WHEN[when]) : '';
      this._fxText();
    }
    $('guide-replay').hidden = !s || !(s.legend || s.scene);
    $('guide-no').hidden = !s;
    $('guide-source').hidden = !s;
    $('guide-start').hidden = !!s || !this.spots.length;
    $('guide-prev').hidden = $('guide-next').hidden = !s;
    $('guide-prev').disabled = at <= 0;
    $('guide-next').disabled = at >= row.length - 1;
    const v = $('guide-view');
    v.hidden = !s || (!walking && !s.walk);
    v.textContent = walking ? t('guideOrbit') : t('guideStand');
  }

  // ---- 名前で探す ----

  _finder() {
    const input = $('find');
    const list = $('find-list');
    const rows = [];
    const seen = new Map();
    for (const it of this.items) {
      if (['dimension', 'other', 'unread'].includes(it.kind) || (it.kind === 'samurai' || it.kind === 'machiya')) continue;
      const names = [it.full, it.text, it.whole, ...(it.readings || []).map((r) => r.text)].filter(Boolean);
      const key = `${it.kind}|${normName(it.full)}`;
      if (it.names && it.names.length > 1) { // 1 つの屋敷に 2 人（並べて書いてある人・同居の人）: 1 人ずつ挙げる
        for (const n of it.names) rows.push({ it, keys: [normName(n)], name: n, kind: KINDS[it.kind].name, rank: it.rank });
        continue;
      }
      // 長い通りの町は、1 つだけ挙げる（同じ所を指す行が並ばないように）
      if ((it.kind === 'town' || it.kind === 'street') && seen.has(key)) continue;
      seen.set(key, true);
      rows.push({ it, keys: [...new Set(names.map(normName))], name: it.whole && it.whole !== it.full && !it.full.startsWith(it.whole) ? `${it.whole} ${it.full}` : it.full, kind: KINDS[it.kind].name, rank: it.rank });
    }
    // 英語・中国語の名でも探せるようにする
    for (const r of rows) if (r.it.kind !== 'person') r.keys = [...new Set([...r.keys, ...['en', 'zh'].map((l) => localizeHeadline(r.name, l)).filter((h) => h.translated).map((h) => h.title.toLowerCase())])];
    const shown = (name) => (getLang() === 'ja' ? headline(name) : localizeHeadline(name)).title;
    const show = () => {
      const q = normName(input.value.trim()).toLowerCase();
      list.replaceChildren();
      $('spots-list').hidden = !!q;
      list.hidden = !q;
      if (!q) return [];
      const hit = findNames(rows, q);
      for (const r of hit) {
        list.append(el('li', {}, el('button', { type: 'button', onclick: () => this.onFind(r.it) }, shortText(shown(r.name), getLang() === 'en' ? 34 : 18), el('small', {}, r.it.kind === 'person' ? LABEL_GROUP_I18N[r.it.group][getLang()] : localizeKind(r.it.kind, r.kind)))));
      }
      if (!hit.length) list.append(el('li', { class: 'none' }, t('findNone')));
      return hit;
    };
    input.addEventListener('input', (e) => {
      if (!e.isComposing) show();
    });
    input.addEventListener('compositionend', show);
    input.addEventListener('search', show);
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; // 変換の確定の Enter では、動かさない
      const hit = show();
      if (hit.length) this.onFind(hit[0].it);
    });
    this.clearFind = () => {
      input.value = '';
      show();
    };
  }
}
