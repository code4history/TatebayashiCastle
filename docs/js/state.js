// 画面の状態（視点と切り替え）と、URL の # との行き来。
// 同じ # を開くと、同じ見え方になる。画面写真の道具（tools/shots.mjs）も、この形で視点を書く。
// このファイルは three.js に頼らない。
//
// # の形（& でつなぐ。無い鍵は既定値）:
//   v=o,<x>,<y>,<距離>,<方位>,<仰角>   眺める。点 (x, y) を、方位（北から時計回りの度。カメラのいる側）・仰角（度）・距離（m）から見下ろす
//                                      （python -m model3d render の --bird と同じ数の並び）
//   v=w,<x>,<y>,<向き>,<上下>          歩く。点 (x, y) の地面の上（目の高さ）から、向き（北から時計回りの度）を見る。上下は見上げる角（度）
//                                      （--walk と同じ並び）
//   ss=haru・natsu・aki・fuyu・yuki   季節（春・夏・秋・冬・雪）。無ければ、開いた日の暦に合わせる
//   wx=0                               空模様（風・雨・雪・雷）を動かさない
//   c=plan / c=form                    根拠の色分け（平面／立体）。無ければ、ふつうの色
//   eg=1                               根拠の色分けを、3 段（絵図／資料・決まり／仮の値・手続き）＋いまの測量にまとめる
//   g=modern                           歩くときの足もと。無ければ、幕末の地面の上を歩く。g=modern で、いまの地面の高さから見る（AR で立つ高さ）
//   off=roads,town                     切ってある組
//   lx=dimension,person                出さない名札の組（labelset.js の LABEL_GROUPS の key）。無ければ、寸法の書き込み・そのほかの字・人の名・
//                                      読めていない字を出さない。lx=- で全部出す・lx=* で全部出さない。前の版の分類の名（town_name など）も読める
//   bm=pale,0.6 / bm=photo,0.6         いまの地図（淡色地図／写真）と、透けぐあい（0〜1。1 でいまの地図だけ）
//   s=<物の id>                        選んでいる物
//   p=<見どころの名>                   開いている見どころ（spots.js の id）。v が無ければ、その見どころの視点で開く

import { GROUPS_OFF, readGroupKeys } from './labelset.js';
import { SEASONS } from './calendar.js';

export const LAYERS = ['terrain', 'water', 'roads', 'castle', 'town', 'annot'];
export const LABELS_DEFAULT_OFF = [...GROUPS_OFF].sort();
export const WALK_GROUNDS = ['restored', 'modern'];
export const COLOR_MODES = ['normal', 'plan', 'form'];
export const BASEMAPS = ['none', 'pale', 'photo'];
export const LANGS = ['ja', 'en', 'zh'];

export function defaultState() {
  return {
    mode: 'orbit',
    orbit: { x: 0, y: 0, dist: 800, az: 180, el: 40 },
    walk: { x: 0, y: 0, heading: 0, pitch: 0 },
    light: 'day',
    season: null, // 選んだ季節（calendar.js）。null は、暦に合わせる
    weather: true, // 空模様を動かすか
    jimaku: true, // 狂言のせりふを字幕で出すか
    color: 'normal',
    evGroup: false,
    walkGround: 'restored',
    off: [],
    labelsOff: [...LABELS_DEFAULT_OFF],
    base: 'none',
    baseOpacity: 0.6,
    sel: null,
    spot: null,
    lang: 'ja',
    _hasView: false, // # に視点が書いてあったか（無ければ、全域が入る視点にする）
  };
}

const r1 = (v) => Math.round(v * 10) / 10;
const num = (s, d) => {
  const v = Number(s);
  return Number.isFinite(v) ? v : d;
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** 角度を 0〜360 にそろえる。 */
export const norm360 = (a) => ((a % 360) + 360) % 360;

/** 状態 → # の中身（先頭の # は付けない）。 */
export function encodeState(st) {
  const p = [];
  if (st.mode === 'walk') {
    const w = st.walk;
    p.push(`v=w,${r1(w.x)},${r1(w.y)},${r1(norm360(w.heading))},${r1(w.pitch)}`);
  } else {
    const o = st.orbit;
    p.push(`v=o,${r1(o.x)},${r1(o.y)},${r1(o.dist)},${r1(norm360(o.az))},${r1(o.el)}`);
  }
  if (st.color !== 'normal') p.push(`c=${st.color}`);
  if (st.light && st.light !== 'day') p.push('light=' + st.light);
  if (st.season) p.push('ss=' + st.season);
  if (st.weather === false) p.push('wx=0');
  if (st.jimaku === false) p.push('cc=0');
  if (st.evGroup) p.push('eg=1');
  if (st.walkGround === 'modern') p.push('g=modern');
  const off = LAYERS.filter((l) => st.off.includes(l));
  if (off.length) p.push(`off=${off.join(',')}`);
  const lx = [...new Set(st.labelsOff)].sort();
  if (lx.join(',') !== LABELS_DEFAULT_OFF.join(',')) {
    p.push(`lx=${lx.includes('*') ? '*' : lx.length ? lx.map(encodeURIComponent).join(',') : '-'}`);
  }
  if (st.base !== 'none') p.push(`bm=${st.base},${Math.round(st.baseOpacity * 100) / 100}`);
  if (st.sel) p.push(`s=${encodeURIComponent(st.sel)}`);
  if (st.spot) p.push(`p=${encodeURIComponent(st.spot)}`);
  if (st.lang && st.lang !== 'ja' && LANGS.includes(st.lang)) p.push(`lang=${st.lang}`);
  return p.join('&');
}

/** # の中身（先頭の # があってもよい）→ 状態。読めない所は既定値のまま。 */
export function decodeState(hash, base = defaultState()) {
  const st = structuredCloneSafe(base);
  const text = String(hash || '').replace(/^#/, '');
  if (!text) return st;
  for (const part of text.split('&')) {
    const k = part.indexOf('=');
    if (k < 0) continue;
    const key = part.slice(0, k);
    const val = part.slice(k + 1);
    if (key === 'v') {
      const a = val.split(',');
      if (a[0] === 'w') {
        st.mode = 'walk';
        st.walk = {
          x: num(a[1], st.walk.x), y: num(a[2], st.walk.y),
          heading: norm360(num(a[3], 0)), pitch: clamp(num(a[4], 0), -85, 85),
        };
        st._hasView = true;
      } else if (a[0] === 'o') {
        st.mode = 'orbit';
        st.orbit = {
          x: num(a[1], st.orbit.x), y: num(a[2], st.orbit.y),
          dist: clamp(num(a[3], st.orbit.dist), 3, 20000),
          az: norm360(num(a[4], st.orbit.az)), el: clamp(num(a[5], st.orbit.el), 2, 90),
        };
        st._hasView = true;
      }
    } else if (key === 'c') {
      if (COLOR_MODES.includes(val)) st.color = val;
    } else if (key === 'light') {
      if (['day', 'night', 'plain'].includes(val)) st.light = val;
    } else if (key === 'ss') {
      if (SEASONS.includes(val)) st.season = val;
    } else if (key === 'wx') {
      st.weather = val !== '0';
    } else if (key === 'cc') {
      st.jimaku = val !== '0';
    } else if (key === 'eg') {
      st.evGroup = val === '1';
    } else if (key === 'g') {
      if (WALK_GROUNDS.includes(val)) st.walkGround = val;
    } else if (key === 'off') {
      st.off = val.split(',').filter((l) => LAYERS.includes(l));
    } else if (key === 'lx') {
      st.labelsOff = val === '-' ? [] : readGroupKeys(val.split(',').filter(Boolean).map(safeDecode));
    } else if (key === 'bm') {
      const a = val.split(',');
      if (BASEMAPS.includes(a[0])) st.base = a[0];
      st.baseOpacity = clamp(num(a[1], st.baseOpacity), 0, 1);
    } else if (key === 's') {
      st.sel = safeDecode(val) || null;
    } else if (key === 'p') {
      st.spot = /^[a-z0-9_-]{1,40}$/.test(val) ? val : null;
    } else if (key === 'lang') {
      if (LANGS.includes(val)) st.lang = val;
    }
  }
  return st;
}

function safeDecode(v) {
  try {
    return decodeURIComponent(v);
  } catch {
    return '';
  }
}

function structuredCloneSafe(o) {
  return JSON.parse(JSON.stringify(o));
}

/** 全域が入る、はじめの視点（南の空から北を見る）。bounds は [x0, y0, x1, y1]。 */
export function overviewOrbit(bounds, aspect = 1.6, fovDeg = 50) {
  const [x0, y0, x1, y1] = bounds;
  const w = x1 - x0;
  const h = y1 - y0;
  const el = 42;
  const half = Math.tan((fovDeg * Math.PI) / 360);
  // 横幅が入る距離と、奥行き（斜めに見るので sin(仰角) 倍）が入る距離の、大きいほう
  const dist = Math.max(w / 2 / (half * aspect), (h * Math.sin((el * Math.PI) / 180)) / 2 / half) * 1.15 + 30;
  return { x: r1((x0 + x1) / 2), y: r1((y0 + y1) / 2), dist: r1(dist), az: 180, el };
}
