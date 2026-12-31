// 音の時刻を、画面の動きから求める（足音・蹄・槌・鉋・大鋸）。Web Audio にも three.js にも頼らない（試験から読める）。
// 式は、動かす側（gait.js の pose・people_motion.js の idle）と同じ。動かす側の式を変えたら、tests/viewer/sound_sync.test.mjs が落ちて知らせる。

const mod = (x, n) => ((x % n) + n) % n;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

// ---------------------------------------------------------------- 足音

/** 歩みの位相（1 で 2 歩）。整数を通るときに右足、半分の所で左足が着く。gait.js の pose の cycle・phase と同じ式。 */
export function stepPhase(motion, spec, id, scale = 1) {
  const cycle = motion.play ? 1.17 : (spec.legs ? 1.22 : 1.02) * spec.h * (1 - 0.2 * (spec.elderly ? 1 : 0)) * (motion.pace ?? 1); // pace = 雪の日の、小さい歩幅
  return motion.travel / (cycle * scale) + (motion.beat ?? id * 0.371);
}
/** 人の形の大きさ（people.js の draw と同じ。道具に体を合わせる人は 1）。 */
export const scaleOf = (i, exact = false) => (exact ? 1 : 1 + (((i * 13) % 9) - 4) * 0.009);

/**
 * 位相が from から to へ進む間に、shifts のどれかが整数を通る所。返り値 [{ u: この間の割合 0〜1, n: 何番めの shifts か }, …]（早い順）。
 * 1 こまで 1 より多く進んだとき（時刻が飛んだとき）と、戻ったときは、鳴らさない。
 */
export function landings(from, to, shifts) {
  const go = to - from, out = [];
  if (!(go > 0) || go > 1) return out;
  shifts.forEach((q, n) => { const k = Math.ceil(from + q - 1e-9); if (k <= to + q && k > from + q) out.push({ u: (k - from - q) / go, n }); });
  return out.sort((a, b) => a.u - b.u);
}
/** 足音の番号: 0 = 右足・1 = 左足。 */
export const FEET = [0, 0.5];

// ---------------------------------------------------------------- 蹄

/** 馬の歩みの位相（1 で 1 完歩）と、4 本の脚のずれ（右後ろ・左後ろ・右前・左前）。gait.js の pose の horsePhase・hoof と同じ式。 */
export function hoofPhase(motion, id, scale = 1) {
  const gallop = motion.gallop ?? 0, fast = motion.trot ?? 0;
  return { phase: motion.travel / ((1.63 + 1.67 * gallop) * scale) + id * 0.213, shifts: gallop ? [0, 0.11, 0.42, 0.53] : [0, 0.5, 0.25 + 0.25 * fast, 0.75 + 0.25 * fast] };
}

// ---------------------------------------------------------------- 仕事の手もと

/** people_motion.js の idle の、周期 period の中の from〜to だけ 1（前後 ramp 秒でならす）。 */
export function span(t, period, from, to, ramp) { const u = mod(t, period); return smooth(clamp((u - from) / ramp)) * smooth(clamp((to - u) / ramp)); }
/**
 * しぐさごとの、音の出る時。every = 1 度の周期（秒）・at = 周期の中の割合・on = 働いている間（周期・始まり・終わり・ならし）。
 * 槌は、振り上げて（0.56 まで）打ち下ろし、0.7 で当たる。鉋は、前へ伸ばした手を引く半周、大鋸は、上へ引く半周（切る）と下ろす半周。
 */
export const WORKS = {
  forge: { every: 1.2, on: [11, 0.4, 7.4, 0.35], marks: [{ at: 0.7, kind: 'kozuchi' }] },
  sledge: { every: 1.2, shift: 0.6, on: [11, 0.4, 7.4, 0.35], marks: [{ at: 0.7, kind: 'mukozuchi' }] },
  tap: { every: 0.8, on: [11, 0.4, 7.4, 0.35], marks: [{ at: 0.7, kind: 'kanazuchi' }] },
  plane: { every: 1.9, on: [14, 0.4, 10.4, 0.5], marks: [{ at: 0.25, kind: 'kanna', dur: 0.95 }] },
  saw: { every: 1.5, on: [15, 0.5, 11.2, 0.6], marks: [{ at: 0.75, kind: 'oga', cut: true, dur: 0.75 }, { at: 0.25, kind: 'oga', cut: false, dur: 0.75 }] },
  // 鍛冶の横座が、11 秒ごとに手を止めて火床を見る間に、ふいごを押して引く（動きは無い。音だけ）
  fuigo: { every: 11, on: [11, 0, 11, 0.01], marks: [{ at: 7.7 / 11, kind: 'fuigo', dur: 1.25 }, { at: 9 / 11, kind: 'fuigo', back: true, dur: 1.25 }] },
};
/** 働く人（path.idle と path.phase）の、時刻 from〜to（people.seconds）の間に鳴る音。返り値 [{ t, kind, k: 大きさ, … }, …]。 */
export function workHits(path, from, to) {
  const w = WORKS[path.idle];
  if (!w || !(to > from) || to - from > 1) return [];
  const out = [], base = path.phase + (w.shift || 0);
  for (const m of w.marks) {
    const first = Math.ceil((from + base) / w.every - m.at);
    for (let n = first; ; n++) {
      const t = (n + m.at) * w.every - base;
      if (t > to) break;
      const k = span(t + path.phase, ...w.on);
      if (t > from && k > 0.35) out.push({ ...m, t, k });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- だれが、何を履いて、どれだけ話すか

/** 役柄ごとの履物（いくつかあれば、人の番号で分ける）。旅・担ぎ・馬の供は、足に結ぶ草鞋。 */
const WEAR = {
  tabibito: ['waraji'], hyakusho: ['waraji'], mago: ['waraji'], botefuri: ['waraji'], kagokaki: ['waraji'], kurumahiki: ['waraji'], yamabushi: ['waraji'], chugen: ['waraji', 'zori'], bannin: ['zori'],
  bushi: ['zori'], bozu: ['zori', 'geta'], shokunin: ['zori', 'waraji'], hanten: ['zori', 'waraji'], onna: ['zori', 'geta'], musume: ['geta', 'zori'], kodomo: ['zori', 'geta'], inkyo: ['zori'], yomawari: ['geta'],
};
export const shoeOf = (role, i = 0) => { const w = WEAR[role] || ['zori', 'zori', 'geta']; return w[(i * 7) % w.length]; };

/** 体つき（無ければ役柄）→ 声の素材の名（sound_koe.js の KOE）。年寄りの女の声の素材は無いので、女の人たちの声で代える。 */
const KOE_OF = { onna: 'onna', musume: 'onna', roba: 'onna', rojin: 'toshiyori', inkyo: 'toshiyori', kodomo: 'kodomo', otokonoko: 'kodomo', onnanoko: 'kodomo' };
export const koeOf = (role, body) => KOE_OF[body] || KOE_OF[role] || 'otoko';

/** 連れ・話し相手の届く所（m）。 */
const PAL = 1.8;
/**
 * その人が、いまどれだけ声を出しているか（0〜1）。立ち話と遊びは 1・そばに人がいれば、ときどき話す。
 * ひとりの人は、声を出さない（静かな道や夜に、ひとりで歩く人から声がすると、気味がわるい）。
 */
function talking(c, kid, list) {
  if (c.motion?.chat || c.path?.idle === 'gossip') return c.motion?.chat || 1;
  if (kid && (c.motion?.play || c.path?.play || c.path?.game || c.path?.kotoro)) return 1;
  const pal = list.some((o) => o !== c && !o.horse && Math.abs(o.x - c.x) < PAL && Math.abs(o.y - c.y) < PAL);
  return !pal || WORKS[c.path?.idle] ? 0 : kid ? 0.7 : 0.4;
}
/**
 * 近くの人たち（people.js の gather が返す list）から、声の素材ごとの大きさと場所。roleOf・bodyOf = その人の役柄・体つきの名。
 * 1 人の声は、4 m までは同じ大きさで、あとは遠さに反比例。何人分かは、力（2 乗）で足す。場所は、よく聞こえる人のほうへ寄せた、まん中。
 * 返り値 { otoko・onna・toshiyori・kodomo: { level 0〜1, x, y }（声の聞こえる人がいる分だけ）, nigiwai: 人出の多さ 0〜1 }
 */
export function voicesOf(list, roleOf, bodyOf = () => null) {
  const all = {}, out = {};
  let many = 0;
  for (const c of list) {
    if (c.horse) continue;
    const koe = koeOf(roleOf(c), bodyOf(c)), a = c.d < 60 ? (talking(c, koe === 'kodomo', list) * 4) / Math.max(4, c.d) : 0, w = a * a, q = (all[koe] ||= { w: 0, x: 0, y: 0 });
    q.w += w;
    q.x += w * c.x;
    q.y += w * c.y;
    many += 1 / (1 + (c.d / 12) ** 2);
  }
  for (const [koe, q] of Object.entries(all)) if (q.w > 1e-6) out[koe] = { level: clamp(Math.sqrt(q.w)), x: q.x / q.w, y: q.y / q.w };
  out.nigiwai = smooth(clamp((many - 4) / 22));
  return out;
}

/** 自分の歩み: 速さ v（m/s）→ 1 秒の歩数。駆けても、足の運べる速さまで。 */
export const cadence = (v) => (v < 0.15 ? 0 : Math.min(3.3, 1.45 + 0.33 * v));

// ---------------------------------------------------------------- 季節と昼夜の、鳥・虫

/**
 * いま鳴く物。wait = 次に鳴くまでの秒（短い・長い）・far = 聞く人からの遠さ（m）・up = 高さ（m）・stay = 同じ所で鳴く回数・gain = 大きさ（dB）。
 * 雨の間は、田の蛙のほかは黙る。雪の日は、間が長く、遠い。
 */
const BIRDS = {
  uguisu: { wait: [9, 24], far: [18, 70], up: 3, stay: [2, 5], near: 18, gain: -9 }, hibari: { wait: [10, 26], far: [60, 140], up: 45, stay: [2, 4], near: 45, gain: -10 },
  tsubame: { wait: [12, 34], far: [6, 26], up: 5, stay: [1, 3], near: 7, gain: -12 }, suzume: { wait: [5, 16], far: [5, 28], up: 4, stay: [2, 5], near: 6, gain: -11 },
  tobi: { wait: [26, 70], far: [60, 180], up: 60, stay: [1, 2], near: 60, gain: -9 }, karasu: { wait: [20, 60], far: [25, 150], up: 9, stay: [1, 3], near: 28, gain: -8 },
  niwatori: { wait: [45, 130], far: [40, 170], up: 0, stay: [1, 3], near: 40, gain: -8 }, mozu: { wait: [22, 60], far: [18, 80], up: 6, stay: [1, 3], near: 20, gain: -8 },
  kari: { wait: [70, 160], far: [120, 260], up: 90, stay: [1, 1], near: 90, gain: -9 }, kamo: { wait: [18, 50], far: [20, 90], up: 0, stay: [1, 3], near: 20, gain: -9, water: true },
  higurashi: { wait: [6, 16], far: [22, 80], up: 6, stay: [2, 4], near: 24, gain: -9 }, hototogisu: { wait: [35, 90], far: [60, 200], up: 20, stay: [1, 2], near: 50, gain: -8 },
  aogaeru: { wait: [1.6, 5], far: [5, 26], up: 0, stay: [5, 12], near: 6, gain: -12, water: true }, amagaeru: { wait: [5, 13], far: [4, 22], up: 0, stay: [2, 4], near: 5, gain: -12, water: true },
  suzumushi: { wait: [8.5, 15], far: [3, 14], up: 0, stay: [3, 7], near: 5, gain: -7 }, koorogi: { wait: [3.2, 6.5], far: [2.5, 12], up: 0, stay: [5, 12], near: 4.5, gain: -7 }, matsumushi: { wait: [1, 2.4], far: [4, 16], up: 0, stay: [8, 20], near: 5.5, gain: -8 },
  inu: { wait: [60, 170], far: [120, 380], up: 0, stay: [1, 2], near: 90, gain: -8 }, hyoshigi: { wait: [28, 60], far: [30, 160], up: 1, stay: [1, 1], near: 30, gain: -9 },
};
const SING = {
  haru: { day: ['uguisu', 'hibari', 'tsubame', 'suzume', 'tobi', 'karasu', 'niwatori'], night: ['aogaeru', 'inu'] },
  natsu: { day: ['tsubame', 'suzume', 'karasu', 'tobi', 'niwatori'], night: ['amagaeru', 'aogaeru', 'hototogisu', 'inu'] },
  aki: { day: ['mozu', 'suzume', 'karasu', 'tobi', 'kari', 'niwatori'], night: ['suzumushi', 'koorogi', 'matsumushi', 'inu'] },
  fuyu: { day: ['suzume', 'karasu', 'tobi', 'kamo', 'niwatori'], night: ['inu', 'hyoshigi'] },
  yuki: { day: ['suzume', 'karasu', 'niwatori'], night: ['inu', 'hyoshigi'] },
};
/** 季節・昼夜・空模様 → 鳴く物の表 { 名: 上の行 }。 */
export function singers(season, night, storm = null) {
  if (storm && storm.rain > 0.08) return night ? { amagaeru: BIRDS.amagaeru } : {};
  const list = [...(SING[season] || SING.natsu)[night ? 'night' : 'day']];
  if (!night && storm && storm.cloud > 0.45) list.splice(0, list.length, 'higurashi', 'karasu'); // 夕立の前とあとの暗がりで、蜩が鳴く
  if (!night && storm && storm.wet > 0.25) list.push('amagaeru'); // 雨上がりの、雨蛙
  return Object.fromEntries(list.map((k) => [k, season === 'yuki' ? { ...BIRDS[k], wait: BIRDS[k].wait.map((v) => v * 1.8), far: BIRDS[k].far.map((v) => v * 1.5) } : BIRDS[k]]));
}
/** 途切れずに鳴く、まとめた音の大きさ（0〜1）: 田の蛙・草むらの虫・油蝉。water = 水辺の近さ（0〜1）。 */
export function choirs(season, night, storm = null, water = 0) {
  const rain = storm?.rain || 0, dark = storm?.cloud || 0;
  return {
    kaeru: season === 'natsu' && night ? 0.25 + 0.75 * water : season === 'natsu' && (storm?.wet || 0) > 0.3 && rain < 0.4 ? 0.3 * water : season === 'haru' && night ? 0.45 * water : 0,
    mushi: season === 'aki' && night ? 1 : 0,
    semi: season === 'natsu' && !night ? Math.max(0, 1 - 2.2 * dark - 3 * rain) : 0,
  };
}
/** 時の鐘の数。hour = 24 時間の時刻。暁九つ・八つ・七つ・明け六つ・五つ・四つ・昼九つ…。 */
export const tokiOf = (hour) => [9, 8, 7, 6, 5, 4][Math.floor(mod(hour + 1, 12) / 2)];

// ---------------------------------------------------------------- 場所の音（竹やぶ・松・御厩・寺社・水門と舟着き）

/**
 * 近くにいるとき、間をおいて鳴る音。reach = 鳴らす遠さ（m）・wait = 次までの秒（短い・長い）。
 * 御厩は、昼は馬がよく動き、夜は、ときどき鼻を鳴らすくらい。寺社に参る人は、昼だけ（雨の間と雪の日は、まばら）。
 */
export const BASHO = {
  take: { reach: 90, wait: [5, 16] }, matsu: { reach: 55 },
  umaya: { reach: 70, wait: { day: [4, 11], night: [9, 26] } },
  yashiro: { reach: 90, wait: [40, 110] }, tera: { reach: 90, wait: [50, 130] },
  fune: { reach: 60, nami: [2, 6], moyai: [8, 20], atari: [15, 40] },
};
/** 馬房の馬の音を 1 つ選ぶ: [[音の名（sound.js の STRIKE）, 何秒あとか, 大きさ], …]。u = 0〜1 の乱数 2 つ。藁を食む音は、3〜5 口つづく。 */
export function umayaOf(night, u, v) {
  const table = night ? [['hanaiki', 0.45], ['yukaita', 0.25], ['warahami', 0.25], ['ibae', 0.05]] : [['yukaita', 0.3], ['hanaiki', 0.22], ['warahami', 0.38], ['ibae', 0.1]];
  let name = table[0][0];
  for (let i = 0, s = 0; i < table.length; i++) { s += table[i][1]; if (u < s) { name = table[i][0]; break; } }
  if (name === 'warahami') return Array.from({ length: 3 + Math.floor(3 * v) }, (_, i) => [name, 0.62 * i, i ? 0.8 : 1]);
  if (name === 'yukaita' && v < 0.3) return [[name, 0, 1], [name, 0.42, 0.7]]; // 2 度、踏み替える
  return [[name, 0, 1]];
}
/** 参る人の音の並び。社: 賽銭 → 鈴 → 柏手 2 つ。寺の堂: 賽銭 → 鰐口（柏手は打たない）。 */
export const sanpaiOf = (tera) => (tera ? [['saisen', 0, 1], ['waniguchi', 1.3, 1]] : [['saisen', 0, 1], ['yashirosuzu', 1.2, 1], ['te', 4.4, 1], ['te', 5.1, 1]]);
/**
 * 寺の堂の、朝と夕方のお勤めの音の並び（木魚と鉦だけ。読経の声は作らない）。sec = 長さ（秒）・u = 0〜1 の乱数。
 * 鉦を 1 つ打ってから、木魚を、はじめはゆっくり、だんだん詰めて、同じ間で打ち続ける。区切りに鉦。
 */
export function okyoOf(sec, u) {
  const out = [['fusegane', 0, 1]], beat = 0.58 + 0.1 * u;
  let t = 2.6, n = 0;
  for (; t < sec - 3; n++) { out.push(['mokugyo', t, n < 4 ? 0.8 : 1]); t += n < 4 ? beat * (1.9 - 0.22 * n) : beat; if (n > 6 && n % 24 === 0) out.push(['fusegane', t - beat / 2, 0.7]); }
  out.push(['fusegane', t + 0.6, 1], ['fusegane', t + 2.2, 0.8]);
  return out;
}
/** 物の一覧（objects.json）の 1 行 → 場所の音の種類（無ければ null）。社は、拝殿か、1 棟だけの社殿。灯籠・鳥居・狛犬などは除く。 */
export function bashoOf(o) {
  const type = String(o.type || ''), name = o.name || '', note = o.note || '';
  if (type === 'turret.taiko') return 'taiko';
  if (type === 'tree.take' || (type.startsWith('tree') && /竹/.test(name))) return 'take';
  if (type === 'prop.pine' || (type.startsWith('tree') && /松/.test(name + note))) return 'matsu';
  if (type === 'building.umaya' || /^御厩/.test(name)) return 'umaya';
  if (type === 'prop.funatsuki' || type === 'gate.suimon') return 'fune';
  if (/鳥居|灯籠|狛犬|手水|神狐|絵馬|標|碑|塔|水盤|長屋|住宅|庫裏|墓|門|鐘楼|納屋|学頭|石/.test(name)) return null;
  if (/本堂/.test(name)) return 'hondo';
  if (/(観音|薬師|阿弥陀|不動|地蔵|太子|観世音|権現)堂/.test(name)) return 'tera';
  if (type === 'building.shaden' || type === 'building.shrine' || (/^temple/.test(type) && /拝殿|稲荷|天満宮|八幡|神社|天王|聖天/.test(name) && !/本殿/.test(name))) return 'yashiro';
  return null;
}
