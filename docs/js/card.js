// 選んだ物・名札・地面の説明の板（#info）の中身を作る。言葉は describe.js・i18n.js が決める。ここは並べ方だけ。
import { frontageNote } from './frontage.js';
import { el } from './dom.js';
import { basisOf, explain, plain, shortText } from './describe.js';
import { MAP_NAMES, categoryName } from './labels.js';
import { KINDS, modern, normName } from './labelset.js';
import { placeNote } from './spots.js';
import { t, getLang, GROUND_I18N, localizeName, localizeSpot, localizePlaceNote } from './i18n.js';

/** 地面の材料の名前 → 言葉（物として分かれていない地面をたたいたときに出す）。 */
const GROUND_NAMES = {
  ground_soil: '地面', ground_grass: '草地', rampart_grass: '土居（草）', road_soil: '道', plaza_soil: '広い空き地',
  moat_bed: '堀・沼の底', block_town: '町家の街区', block_jisha: '寺社の土地', block_goyochi: '御用地（藩の土地）', block_plain: '街区の地面', water: '水面', field_soil: '畑', paddy_soil: '田',
};

const swatch = (color) => el('span', { class: 'sw', style: `background: rgb(${color.join(',')})` });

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
      ? `东 ${x.toFixed(1)} m・北 ${y.toFixed(1)} m`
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
    rows.push([(MAP_NAMES[r.map] || '絵図').replace(/（.*$/, ''), el('span', {}, `「${r.text}」`, more.length ? el('small', {}, `（${more.join('。')}）`) : null)]);
  }
  return rows;
}

function readingBlock(item) {
  if (!item || !item.readings || !item.readings.length) return [];
  const texts = [...new Set(item.readings.map((r) => r.text))];
  const differs = texts.length > 1;
  return [
    el('h3', {}, differs ? t('cardReadingsDiff') : t('cardReadings')),
    table(readingRows(item.readings)),
    differs ? el('p', { class: 'note' }, t('cardReadingsNote')) : null,
  ];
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
    const rawTitle = item && (item.near > 0 || (!sel.row.name && item.readings && item.readings.length)) ? modern(item.full) : modern(e.title);
    const title = localizeName(rawTitle, lang);
    const spot = sel.spot && sel.spot.id !== env.guided ? sel.spot : null;
    const spotLoc = spot ? localizeSpot(spot, lang) : null;
    if (loading) {
      e.lead = [];
      e.facts = [];
      e.record = [];
    }
    const main = e.facts.slice(0, 7);
    const more = e.facts.slice(7);
    const factRow = (f) => [f.label, el('span', {}, f.value, f.basis ? el('span', { class: 'by', title: shortText(f.basis.text, 90) }, swatch(f.basis.color), f.basis.groupName) : null)];
    const sources = [...new Map([...e.basis, ...e.facts.map((f) => f.basis).filter(Boolean)].map((b) => [b.text, b])).values()].filter((b) => b.group !== 'provisional');
    return {
      title,
      nodes: [
        el('h2', {}, title), e.sub ? el('p', { class: 'sub' }, modern(e.sub)) : null,
        actions([[t('cardNear'), env.actions.near], [t('cardStand'), env.actions.stand], [t('cardFeedback'), env.actions.feedback]]),
        spotLoc ? el('p', { class: 'lead' }, spotLoc.text) : null,
        note ? el('p', { class: 'note' }, note) : null,
        ...(spot ? [] : e.lead.map((t0) => el('p', { class: 'lead' }, t0))),
        loading ? el('p', { class: 'note' }, t('loadingDetail')) : null,
        el('h3', {}, t('cardEvidence')), basisBox(e.sentence, e.basis),
        main.length ? el('h3', {}, t('cardDims')) : null, main.length ? table(main.map(factRow)) : null,
        ...readingBlock(item),
        closed(t('cardRecord'), ...[
          lang !== 'ja' ? el('p', { class: 'note' }, t('cardSourceNoteEn')) : null,
          spot && e.lead.length ? el('p', { class: 'note' }, e.lead.join('')) : null,
          more.length || e.record.length ? table([...more.map(factRow), ...e.record]) : null,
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
    const kind = KINDS[it.kind] ? KINDS[it.kind].name : categoryName(it.category);
    const title = localizeName(modern(it.full), lang);
    return {
      title,
      nodes: [
        el('h2', {}, title), el('p', { class: 'sub' }, t('cardLabelSub', { kind })),
        actions([[t('cardNear'), env.actions.near], [t('cardStand'), env.actions.stand], [t('cardFeedback'), env.actions.feedback]]),
        spotLoc ? el('p', { class: 'lead' }, spotLoc.text, el('small', {}, `（${sel.spot.source}）`)) : null,
        place ? el('p', { class: 'lead' }, placeText, el('small', {}, `（${place.source}）`)) : null,
        it.unsure ? el('p', { class: 'lead' }, t('cardUnsure')) : null,
        ...readingBlock(it),
        closed(t('cardRecord'), ...[
          lang !== 'ja' ? el('p', { class: 'note' }, t('cardSourceNoteEn')) : null,
          notes.length ? table(notes.map((n0) => ['読み取りの覚え', n0])) : null,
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
