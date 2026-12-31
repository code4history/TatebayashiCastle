// 選んだ物・名札・地面の説明の板（#info）の中身を作る。言葉は describe.js・i18n.js が決める。ここは並べ方だけ。
import { frontageNote } from './frontage.js';
import { el } from './dom.js';
import { basisOf, explain, plain, shortText } from './describe.js';
import { MAP_NAMES, categoryName } from './labels.js';
import { KINDS, modern, normName } from './labelset.js';
import { placeNote } from './spots.js';
import { headline } from './headline.js';
import { t, getLang, GROUND_I18N, localizeAside, localizeHeadline, localizeSpot, localizePlaceNote } from './i18n.js';
import { localizeFactLabel, localizeFactValue, localizeKind, localizeKindTitle, localizeMap, localizePlace, localizeReading, localizeSentence, localizeSub } from './card_i18n.js';

/** 地面の材料の名前 → 言葉（物として分かれていない地面をたたいたときに出す）。 */
const GROUND_NAMES = {
  ground_soil: '地面', ground_grass: '草地', rampart_grass: '土居（草）', road_soil: '道', plaza_soil: '広い空き地',
  moat_bed: '堀・沼の底', block_town: '町家の街区', block_jisha: '寺社の土地', block_goyochi: '御用地（藩の土地）', block_plain: '街区の地面', shirasu: '白洲', water: '水面', field_soil: '畑', paddy_soil: '田',
};

const swatch = (color) => el('span', { class: 'sw', style: `background: rgb(${color.join(',')})` });

/** 見出しから外したかっこ書きの中身（名前の補い）と、訳したときの日本語の名。札の「記録」の欄に出す。 */
function nameRows(head) {
  const rows = [];
  if (head.aside) rows.push([t('cardNameAside'), head.aside]);
  if (head.translated && head.ja && head.ja !== head.title) rows.push([t('cardJaName'), head.ja]);
  return rows;
}

/** 名札の字（「本城（本丸）」）に付いていたかっこの中身も、名前の補いに足す（名札の字と物の名で、かっこ書きが違うことがある）。 */
function withLabelAside(head, labelText, lang) {
  const more = labelText ? headline(labelText).aside : '';
  if (!more || head.aside.includes(more)) return head;
  const shown = localizeAside(more, lang);
  return { ...head, aside: [head.aside, shown].filter(Boolean).join(lang === 'en' ? '; ' : '・') };
}

function basisLabel(jaLabel) {
  if (jaLabel === '場所') return t('cardPlacement');
  if (jaLabel === '形・高さ') return t('cardShapeHeight');
  if (jaLabel === '高さ') return t('cardHeight');
  return jaLabel;
}

/** 「どこまでが資料か」の欄: 1 文と、場所・形の 2 行（色つきの札）。 */
function basisBox(sentence, rows) {
  const lang = getLang();
  return el('div', { class: 'basis' },
    sentence ? el('p', { class: 'basis-say' }, sentence) : null,
    el('dl', {}, rows.map((b) => [
      el('dt', {}, basisLabel(b.label)),
      el('dd', {}, el('span', { class: 'chip' }, swatch(b.color), b.groupName), ' ', el('span', { class: 'from' }, lang === 'ja' ? shortText(b.text) : b.name)),
    ])));
}

function table(rows) {
  return el('table', {}, rows.map(([k, v]) => el('tr', {}, el('th', { scope: 'row' }, k), el('td', {}, v))));
}

/** 閉じた欄。一度開いたら、次に選んだ物でも開いておく（根拠を続けて見る人が、毎回開かなくてよいように）。 */
let recordOpen = false;
const closed = (title, ...body) => el('details', { open: recordOpen, ontoggle: (e) => { recordOpen = e.currentTarget.open; } }, el('summary', {}, title), ...body);

/** 場所の行（緯度経度・外部地図リンク・現地の座標・標高）。 */
function placeRows(env, x, y, z) {
  const lang = getLang();
  const offset = lang === 'en'
    ? `E ${x.toFixed(1)} m, N ${y.toFixed(1)} m`
    : lang === 'zh'
      ? `东 ${x.toFixed(1)} m，北 ${y.toFixed(1)} m`
      : `東 ${x.toFixed(1)} m・北 ${y.toFixed(1)} m`;
  const mapUrls = env.mapUrls ? env.mapUrls(x, y) : null;
  const latLonCell = mapUrls
    ? el('span', {},
      env.lonLat(x, y),
      el('div', { class: 'card-maps' },
        el('a', { href: mapUrls.google, target: '_blank', rel: 'noopener' }, 'Google Maps ↗'),
        el('a', { href: mapUrls.osm, target: '_blank', rel: 'noopener' }, 'OSM ↗'),
      ),
    )
    : env.lonLat(x, y);
  const rows = [[t('cardLatLon'), latLonCell], [t('cardOriginDist'), offset]];
  if (z !== undefined && z !== null) rows.push([t('cardElev'), `${z.toFixed(1)} m`]);
  return rows;
}

/** まとめた字の一覧（どの絵図に、どう書いてあるか）。読みの違いは、ここに全部残す。 */
function readingRows(readings) {
  const seen = new Set();
  const rows = [];
  for (const r of readings) {
    const key = `${r.map}|${r.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const n = readings.filter((q) => q.map === r.map && q.text === r.text).length;
    const more = [];
    if (typeof r.confidence === 'number') more.push(`読みの確からしさ ${Math.round(r.confidence * 100)}%`);
    if (n > 1) more.push(`${n} か所`);
    if (r.alt && r.alt.length) more.push(`別の読み: ${r.alt.join('／')}`);
    const [open, close] = getLang() === 'en' ? [' (', ')'] : ['（', '）'];
    rows.push([localizeMap((MAP_NAMES[r.map] || '絵図').replace(/（.*$/, '')), el('span', {}, `「${r.text}」`, more.length ? el('small', {}, `${open}${localizeReading(more.join('。'))}${close}`) : null)]);
  }
  return rows;
}

function readingBlock(item) {
  if (!item || !item.readings || !item.readings.length) return [];
  const texts = [...new Set(item.readings.map((r) => r.text))];
  const differs = texts.length > 1 && !item.names; // 人の名は、違う人の名が並んでいる（書き方の違いではない）
  return [
    el('h3', {}, differs ? t('cardReadingsDiff') : t('cardReadings')),
    table(readingRows(item.readings)),
    differs ? el('p', { class: 'note' }, t('cardReadingsNote')) : null,
  ];
}

/** 寺の名の脇に絵図が書く宗派（名札にはせず、ここに出す）。 */
function sectBlock(item) {
  if (!item || !item.sects || !item.sects.length) return [];
  const rows = item.sects.map((s) => [localizeMap((MAP_NAMES[s.map] || '絵図').replace(/（.*$/, '')), `「${s.text}」`]);
  return [el('h3', {}, t('cardSect')), table(rows)];
}

/**
 * 板の中身を作る。
 * @param {object} sel 選んだもの: {row, item, spot, point} か {item} か {ground}
 * @param {object} env {legend, rules, detail, lonLat, guided 開いている見どころの id, actions: {near, stand, feedback?}}
 * @returns {{title: string, nodes: Array}}
 */
export function cardOf(sel, env) {
  const lang = getLang();
  const actions = (list) => el('div', { class: 'actions' }, list.filter(([, fn]) => !!fn).map(([name, fn]) => el('button', { type: 'button', onclick: fn }, name)));
  if (sel.row) {
    const loading = env.detail === null;
    const note = sel.row.type === 'lot.machiya' && frontageNote(env.detail);
    const e = explain(sel.row, env.detail || {}, env);
    const item = sel.item || null;
    const fromItem = !!(item && (item.near > 0 || item.kind === 'person' || (!sel.row.name && item.readings && item.readings.length)));
    const rawTitle = fromItem ? modern(item.full) : modern(e.title);
    const head = withLabelAside(localizeHeadline(rawTitle, lang), fromItem ? item.text : '', lang);
    const title = localizeKindTitle(head.title);
    const spot = sel.spot && sel.spot.id !== env.guided ? sel.spot : null;
    const spotLoc = spot ? localizeSpot(spot, lang) : null;
    if (loading) {
      e.lead = [];
      e.facts = [];
      e.record = [];
    }
    const main = e.facts.slice(0, 7);
    const more = e.facts.slice(7);
    const factRow = (f) => [localizeFactLabel(f.label), el('span', {}, f.label === '通り・町' ? localizePlace(f.value) : localizeFactValue(f.value), f.basis ? el('span', { class: 'by', title: shortText(f.basis.text, 90) }, swatch(f.basis.color), f.basis.groupName) : null)];
    const sources = [...new Map([...e.basis, ...e.facts.map((f) => f.basis).filter(Boolean)].map((b) => [b.text, b])).values()].filter((b) => b.group !== 'provisional');
    return {
      title,
      nodes: [
        el('h2', {}, title), e.sub ? el('p', { class: 'sub' }, localizeSub(modern(e.sub))) : null,
        actions([[t('cardNear'), env.actions.near], [t('cardStand'), env.actions.stand], [t('cardFeedback'), env.actions.feedback]]),
        spotLoc ? el('p', { class: 'lead' }, spotLoc.text) : null,
        note ? el('p', { class: 'note' }, localizeSentence(note)) : null,
        ...(spot ? [] : e.lead.map((t0) => el('p', { class: 'lead' }, localizeSentence(t0)))),
        loading ? el('p', { class: 'note' }, t('loadingDetail')) : null,
        el('h3', {}, t('cardEvidence')), basisBox(localizeSentence(e.sentence), e.basis),
        main.length ? el('h3', {}, t('cardDims')) : null, main.length ? table(main.map(factRow)) : null,
        ...readingBlock(item),
        ...sectBlock(item),
        closed(t('cardRecord'), ...[
          lang !== 'ja' ? el('p', { class: 'note' }, t('cardSourceNoteEn')) : null,
          spot && e.lead.length ? el('p', { class: 'note' }, e.lead.map((x) => localizeSentence(x)).join(lang === 'en' ? ' ' : '')) : null,
          nameRows(head).length || more.length || e.record.length ? table([...nameRows(head), ...more.map(factRow), ...e.record.map(([k, v]) => [localizeFactLabel(k), v])]) : null,
          sources.length ? el('h3', {}, t('cardSources')) : null,
          sources.length ? el('ul', { class: 'sources' }, sources.map((b) => el('li', {}, b.text))) : null,
          el('h3', {}, t('cardPlace')), table(placeRows(env, sel.row.anchor[0], sel.row.anchor[1], sel.point ? sel.point.z : undefined)),
        ]),
      ],
    };
  }
  if (sel.item) {
    const it = sel.item;
    const norm = normName(it.full);
    const place = placeNote(it.kind, norm);
    const placeText = place ? localizePlaceNote(norm, place.text, lang) : null;
    const spotLoc = sel.spot && sel.spot.id !== env.guided ? localizeSpot(sel.spot, lang) : null;
    const notes = [...new Set((it.readings || []).map((r) => plain(r.note)).filter(Boolean))];
    const kind = localizeKind(it.kind, KINDS[it.kind] ? KINDS[it.kind].name : categoryName(it.category));
    const head = withLabelAside(localizeHeadline(modern(it.full), lang), it.text, lang);
    const title = head.title;
    return {
      title,
      nodes: [
        el('h2', {}, title), el('p', { class: 'sub' }, t('cardLabelSub', { kind })),
        actions([[t('cardNear'), env.actions.near], [t('cardStand'), env.actions.stand], [t('cardFeedback'), env.actions.feedback]]),
        spotLoc ? el('p', { class: 'lead' }, spotLoc.text, el('small', {}, `（${sel.spot.source}）`)) : null,
        place ? el('p', { class: 'lead' }, placeText, el('small', {}, `（${place.source}）`)) : null,
        it.unsure ? el('p', { class: 'lead' }, t('cardUnsure')) : null,
        ...readingBlock(it),
        ...sectBlock(it),
        closed(t('cardRecord'), ...[
          lang !== 'ja' ? el('p', { class: 'note' }, t('cardSourceNoteEn')) : null,
          nameRows(head).length ? table(nameRows(head)) : null,
          notes.length ? table(notes.map((n0) => [localizeFactLabel('読み取りの覚え'), n0])) : null,
          el('p', { class: 'note' }, t('cardLabelNote')),
          el('h3', {}, t('cardPlace')), table(placeRows(env, it.x, it.y)),
        ]),
      ],
    };
  }
  const g = sel.ground;
  const jaTitle = GROUND_NAMES[g.material] || '地面';
  const title = lang === 'ja' ? jaTitle : (GROUND_I18N[g.material]?.[lang] || (lang === 'en' ? 'Ground' : '地面'));
  const b = (code) => basisOf(['', 'map:', 'map-note:', 'survey:', 'source:', 'human:', 'rule:', 'rule?:', 'procedural', 'modern:gsi_dem'][code] || '', env.legend, env.rules);
  return {
    title,
    nodes: [
      el('h2', {}, title), actions([[t('cardStand'), env.actions.stand], [t('cardFeedback'), env.actions.feedback]]),
      el('h3', {}, t('cardEvidence')), basisBox(null, [{ label: '場所', ...b(g.ev[0]) }, { label: '高さ', ...b(g.ev[1]) }]),
      el('h3', {}, t('cardTapped')), table(placeRows(env, g.x, g.y, g.z)),
    ],
  };
}
