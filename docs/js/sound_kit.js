// 町の音の土台（乱数・波形の道具・遠さの式・鳴らし方）。three.js にも画面にも頼らない（試験から読める）。
// 物・風・水・鳥・虫の音は、ここの道具で波形を計算して AudioBuffer に入れ、Web Audio の節（音源・音量・濾波・左右）で鳴らす。人の声だけは計算で作らず、ファイルの音（clip）を使う。
// 波形を先に作っておくのは、鳴らす間の節の数と計算を少なくするため（スマートフォンでも重くしない）。
//
// 言葉: 波形 = 数の並び（−1〜1）・sr = 1 秒の標本の数・t60 = 60 dB 小さくなる（ほぼ聞こえなくなる）までの秒・dB = 大きさの比（−6 dB で半分）。

export const TAU = Math.PI * 2;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** dB → 倍率。 */
export const db = (x) => 10 ** (x / 20);

/** 種 → 0〜1 の決まった乱数の並び。同じ種なら、同じ並び。 */
export function dice(seed) {
  let a = Math.imul(Math.floor(seed * 7919) + 1, 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 乱数 r から、a〜b の値。 */
export const pick = (r, a, b) => a + (b - a) * r();
/** 乱数 r から、a〜b の値（比で一様。高さや大きさに使う）。 */
export const pickLog = (r, a, b) => a * (b / a) ** r();

// ---------------------------------------------------------------- 波形の道具（どれも、渡した並び d を書き換える）

/** 白い雑音。 */
export function white(d, r, gain = 1) {
  for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * gain;
  return d;
}

/** 固定の濾波（RBJ の式）。type: lowpass・highpass・bandpass（山の高さ 1）・peaking・lowshelf・highshelf。g は dB。 */
export function filter(d, sr, type, f, q = Math.SQRT1_2, g = 0) {
  const w = (TAU * Math.min(f, sr * 0.49)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (g / 40), sq = 2 * Math.sqrt(A) * al;
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') [b0, b1, b2, a0, a1, a2] = [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al];
  else if (type === 'highpass') [b0, b1, b2, a0, a1, a2] = [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al];
  else if (type === 'bandpass') [b0, b1, b2, a0, a1, a2] = [al, 0, -al, 1 + al, -2 * c, 1 - al];
  else if (type === 'peaking') [b0, b1, b2, a0, a1, a2] = [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
  else if (type === 'lowshelf') [b0, b1, b2, a0, a1, a2] = [A * (A + 1 - (A - 1) * c + sq), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - sq), A + 1 + (A - 1) * c + sq, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - sq];
  else if (type === 'highshelf') [b0, b1, b2, a0, a1, a2] = [A * (A + 1 + (A - 1) * c + sq), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - sq), A + 1 - (A - 1) * c + sq, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - sq];
  else throw new Error(`知らない濾波: ${type}`);
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let z1 = 0, z2 = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i], y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    d[i] = y;
  }
  return d;
}

/** 高さの動く濾波。freq(t) は Hz、q(t) か数。type: lowpass・highpass・bandpass（山の高さ 1）。 */
export function sweep(d, sr, type, freq, q = 1) {
  let s1 = 0, s2 = 0, a1 = 0, a2 = 0, a3 = 0, k = 1;
  const Q = typeof q === 'function' ? q : () => q;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 15)) {
      const t = i / sr, g = Math.tan((Math.PI * clamp(freq(t), 10, sr * 0.47)) / sr);
      k = 1 / Q(t);
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
      a3 = g * a2;
    }
    const x = d[i], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    d[i] = type === 'lowpass' ? v2 : type === 'bandpass' ? k * v1 : x - k * v1 - v2;
  }
  return d;
}

/** 折れ線 [[秒, 値], …] を、いつでも引ける関数に。間は直線（soft = true なら、角を丸める）。 */
export function line(points, soft = false) {
  let i = 0;
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    if (t >= points[points.length - 1][0]) return points[points.length - 1][1];
    if (t < points[i][0]) i = 0;
    while (t >= points[i + 1][0]) i++;
    const [t0, v0] = points[i], [t1, v1] = points[i + 1];
    let k = (t - t0) / (t1 - t0);
    if (soft) k = k * k * (3 - 2 * k);
    return v0 + (v1 - v0) * k;
  };
}

/** 大きさの形を掛ける。env(t) は倍率。1 標本ごとに引くので、速い立ち上がりも作れる。 */
export function shape(d, sr, env) {
  for (let i = 0; i < d.length; i++) d[i] *= env(i / sr);
  return d;
}
/** 大きさを、ゆっくり動かす（32 標本ごとに引いて、間は直線）。長い波形の、むら用。 */
export function sway(d, sr, env) {
  let a = env(0);
  for (let i = 0; i < d.length; i += 32) {
    const b = env((i + 32) / sr), n = Math.min(32, d.length - i);
    for (let j = 0; j < n; j++) d[i + j] *= a + ((b - a) * j) / 32;
    a = b;
  }
  return d;
}
/** 大きい所と小さい所の差を縮める（k = 0 で元のまま、1 で、いつも同じ大きさ）。長い余韻を、聞こえる大きさへ持ち上げる。 */
export function press(d, sr, k, slow = 0.25) {
  const up = Math.exp(-1 / (0.006 * sr)), down = Math.exp(-1 / (slow * sr));
  let e = 0, m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  const floor = m * 1e-3;
  for (let i = 0; i < d.length; i++) {
    const a = Math.abs(d[i]);
    e = a > e ? a + (e - a) * up : a + (e - a) * down;
    d[i] *= ((e + floor) / m) ** -k;
  }
  return d;
}

/** src を、at 秒の所から dst に足す。 */
export function add(dst, src, sr, at = 0, gain = 1) {
  const n0 = Math.round(at * sr), n = Math.min(src.length, dst.length - n0);
  for (let i = Math.max(0, -n0); i < n; i++) dst[n0 + i] += src[i] * gain;
  return dst;
}

/** 当たっている時間 T（秒）の柔らかさで、高い音がどれだけ弱まるか（硬い物どうしほど T が短く、高い音まで鳴る）。 */
export const knock = (f, T) => 1 / (1 + (2.4 * f * T) ** 2);

/**
 * 叩いた物の響き。modes = [[高さ Hz, 強さ, t60 秒, うなりの Hz（無ければ 0）, うなりの深さ 0〜1], …]。
 * at 秒の所に足す。contact は当たっている時間（秒）。0 から始まる正弦なので、頭で段差が出ない。
 */
export function ring(dst, sr, at, modes, gain = 1, contact = 0) {
  const n0 = Math.max(0, Math.round(at * sr));
  for (const [f, a, t60, beat = 0, deep = 0.6] of modes) {
    if (f >= sr * 0.48) continue;
    const parts = beat ? [[f - beat / 2, 1 / (1 + deep)], [f + beat / 2, deep / (1 + deep)]] : [[f, 1]];
    for (const [hz, share] of parts) {
      const fall = 10 ** (-3 / (t60 * sr)), c = Math.cos((TAU * hz) / sr) * fall, s = Math.sin((TAU * hz) / sr) * fall;
      const amp = gain * a * share * (contact ? knock(hz, contact) : 1), n = Math.min(dst.length, n0 + Math.ceil(t60 * 1.35 * sr));
      let x = 0, y = amp;
      for (let i = n0; i < n; i++) {
        dst[i] += x;
        const nx = c * x + s * y;
        y = c * y - s * x;
        x = nx;
      }
    }
  }
  return dst;
}

/**
 * 高さの動く声・笛。freq(t) = Hz・amp(t) = 大きさ（t は、声の始まりからの秒）。partials = 倍音の強さの並び（1 番めが基音）。
 * partials が関数のときは、(番号, 高さ Hz, t) → 強さ（母音の響きなど）。
 */
export function* tones(dst, sr, at, dur, freq, amp, partials = [1]) {
  const n0 = Math.round(at * sr), n = Math.min(dst.length - n0, Math.ceil(dur * sr));
  const fn = typeof partials === 'function' ? partials : null, count = fn ? fn.count : partials.length;
  const ks = new Float64Array(count);
  let ph = 0, f = freq(0), a = 0, df = 0, da = 0;
  a = amp(0);
  for (let i = 0; i < n; i++) {
    if (!(i & 15)) {
      const t = i / sr, t1 = Math.min(dur, (i + 16) / sr); // 声の終わりより先の時刻は、引かない
      f = freq(t);
      a = amp(t);
      df = (freq(t1) - f) / 16;
      da = (amp(t1) - a) / 16;
      for (let k = 0; k < count; k++) ks[k] = (k + 1) * f > sr * 0.46 ? 0 : fn ? fn(k + 1, (k + 1) * f, t) : partials[k];
    }
    let v = 0;
    for (let k = 0; k < count; k++) if (ks[k]) v += ks[k] * Math.sin((k + 1) * ph);
    if (n0 + i >= 0) dst[n0 + i] += v * a;
    if (i % 3000 === 2999) yield;
    ph += (TAU * f) / sr;
    if (ph > 1e4 * TAU) ph -= 1e4 * TAU;
    f += df;
    a += da;
  }
  return dst;
}
/** tones を、一気に作る（短い声用）。長い声は、作り方を function* にして yield* tones(…) とすると、小分けに進む。 */
export function tone(...a) { for (const step of tones(...a)) void step; return a[0]; }

/** 頭と尻をなめらかに（ぷつっと鳴らさない）。 */
export function ends(d, sr, head = 0.002, tail = 0.02) {
  const a = Math.min(d.length, Math.round(head * sr)), b = Math.min(d.length, Math.round(tail * sr));
  for (let i = 0; i < a; i++) d[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / a);
  for (let i = 0; i < b; i++) d[d.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / b);
  return d;
}

/** 鳴らし続ける音の継ぎ目をつなぐ: 終わりの sec 秒を頭に重ね、短くした並びを返す（繰り返しても、切れ目が分からない）。 */
export function seam(d, sr, sec = 1) {
  const x = Math.round(sec * sr), n = d.length - x, out = d.slice(0, n);
  for (let i = 0; i < x; i++) { const k = (i / x) * (Math.PI / 2); out[i] = d[i] * Math.sin(k) + d[n + i] * Math.cos(k); }
  return out;
}

/** ゆっくり揺れる乱れ（0〜1 くらい。まん中 0.5）。rate = 1 秒の揺れの数。風のむら・声の揺れに使う。 */
export function drift(r, rate) {
  const at = [], v = (n) => { while (at.length <= n) at.push(r()); return at[n]; };
  return (t) => { const u = Math.max(0, t) * rate, n = Math.floor(u), k = u - n; return lerp(v(n), v(n + 1), k * k * (3 - 2 * k)); };
}

/** 山の高さ（いちばん大きい値）をそろえる。 */
export function peak(d, to = 0.9) {
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m > 0) for (let i = 0, k = to / m; i < d.length; i++) d[i] *= k;
  return d;
}
/** ならした大きさ（二乗平均）をそろえる。飛び出た山は、丸めて 0.97 までに収める。 */
export function even(d, to = 0.16) {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i] * d[i];
  const k = to / (Math.sqrt(s / d.length) || 1);
  for (let i = 0; i < d.length; i++) { const v = d[i] * k, a = Math.abs(v); d[i] = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.37 * Math.tanh((a - 0.6) / 0.37)); }
  return d;
}

/** 短い音の大きさをそろえる: いちばん強い 40 ms のならした大きさを to にする（山の高さより、耳の大きさに近い）。 */
export function punch(d, sr, to = 0.22) {
  const n = Math.max(1, Math.round(0.04 * sr));
  let s = 0, m = 0;
  for (let i = 0; i < d.length; i++) { s += d[i] * d[i] - (i >= n ? d[i - n] * d[i - n] : 0); m = Math.max(m, s); }
  const k = to / (Math.sqrt(m / n) || 1);
  for (let i = 0; i < d.length; i++) { const v = d[i] * k, a = Math.abs(v); d[i] = a < 0.65 ? v : Math.sign(v) * (0.65 + 0.32 * Math.tanh((a - 0.65) / 0.32)); }
  return d;
}

/** 屋外の照り返し（家並みの壁・地面）。list = [[遅れ 秒, 強さ, 高い音の上限 Hz], …]。乾いた音に、町の広さを付ける。 */
export function echo(d, sr, list) {
  const dry = d.slice();
  for (const [late, k, cut] of list) add(d, filter(dry.slice(), sr, 'lowpass', cut), sr, late, k);
  return d;
}

// ---------------------------------------------------------------- 波形を作って、控えておく

/**
 * 波形 1 つの作り方。key = 名前（同じ名前は、1 度だけ作る）・sec = 長さ・fine = 標本の細かさ（1 = 画面の音と同じ。低い音だけの物は 0.5 か 0.25）。
 * draw(d, sr, r) は、0 の並び d に音を足し込む（別の並びを返してもよい）。重い物は function* にして、段ごとに yield する（下の Oven が、こまの合間に少しずつ進める）。
 */
export const wave = (key, sec, fine, seed, draw) => ({ key, sec, fine, seed, draw });
/**
 * ファイルの音 1 つ（人の声）。波形（wave）と同じ所で使える。file = 名（取り寄せ方は、Oven に渡す load が決める）・sec = 1 周の長さ（秒）・
 * pad = 前後に付いている、続きの長さ（秒）。開いたら、まん中の 1 周だけを切り出すので、圧縮の余白が継ぎ目に出ない。
 */
export const clip = (key, file, sec, pad = 0.25) => ({ key, file, sec, pad });
/** 表の中の、波形とファイルの音を、みな拾う。 */
export const wavesIn = (v) => (v?.draw || v?.file ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(wavesIn) : []);

function* cook(w, rate) {
  const sr = rate * w.fine, d = new Float32Array(Math.ceil(w.sec * sr)), made = w.draw(d, sr, dice(w.seed));
  const out = made && typeof made.next === 'function' ? yield* made : made;
  return out instanceof Float32Array ? out : d;
}
/** 波形を、すぐに作る（試験と測る道具が使う）。 */
export function samplesOf(w, rate) {
  const it = cook(w, rate);
  for (;;) { const s = it.next(); if (s.done) return s.value; }
}

const shelf = new Map(); // 名前と標本の数 → AudioBuffer
const keyOf = (w, rate) => `${w.key}@${rate}`;
function store(ctx, w, d) {
  const b = ctx.createBuffer(1, d.length, ctx.sampleRate * w.fine);
  if (b.copyToChannel) b.copyToChannel(d, 0);
  else b.getChannelData(0).set(d);
  shelf.set(keyOf(w, ctx.sampleRate), b);
  return b;
}
/** 作り置きの波形（まだ無ければ、その場で作る。ファイルの音が、まだ届いていなければ、無音）。 */
export const bufferOf = (ctx, w) => shelf.get(keyOf(w, ctx.sampleRate)) || (w.file ? ctx.createBuffer(1, Math.ceil(w.sec * 8000), 8000) : store(ctx, w, samplesOf(w, ctx.sampleRate)));
/** 圧縮された音を開き、1 周ぶんを切り出して、控える。人の声は 24 kHz なので、その細かさのまま開く（画面の音の細かさに広げると、倍の場所を使う）。 */
async function unpack(ctx, w, bytes) {
  let all;
  try { all = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(bytes.slice(0)); } catch { all = await ctx.decodeAudioData(bytes); }
  const sr = all.sampleRate, from = Math.round(w.pad * sr), n = Math.round(w.sec * sr), b = ctx.createBuffer(1, n, sr), one = all.getChannelData(0).subarray(from, from + n);
  if (one.length < n) throw new Error(`${w.file}: 短い（${all.duration} 秒）`);
  if (b.copyToChannel) b.copyToChannel(one, 0);
  else b.getChannelData(0).set(one);
  shelf.set(keyOf(w, ctx.sampleRate), b);
}
/** 使わなくなった波形を手放す（鳴っている間の物は、鳴り終わるまで残る）。 */
export const forget = (ctx, list) => { for (const w of list) shelf.delete(keyOf(w, ctx.sampleRate)); };
export const baked = (ctx, w) => shelf.has(keyOf(w, ctx.sampleRate));

/** 波形を、描画の合間に少しずつ作る。budget = 1 回に使ってよい時間（ms）・load(名) = ファイルの音の取り寄せ方（ArrayBuffer を返す。無ければ、ファイルの音は鳴らない）。 */
export class Oven {
  constructor(ctx, budget = 3, load = null) { Object.assign(this, { ctx, budget, load, queue: [], job: null, timer: null, away: new Map() }); }
  /** 作っておきたい波形を並べる。もう有る物・並んでいる物は飛ばす。first = 列の先頭へ割り込む（すぐに要る物）。 */
  want(list, first = false) {
    const need = list.filter((w) => !baked(this.ctx, w)), all = need.filter((w) => !w.file && this.job?.w !== w && (first || !this.queue.includes(w)));
    for (const w of need) if (w.file) this._bring(w);
    this.queue = first ? [...all, ...this.queue.filter((w) => !all.includes(w))] : [...this.queue, ...all];
    this._next();
  }
  /** ファイルの音を取り寄せる。取れなければ、鳴らさないまま、20 秒あけて取り直す。 */
  _bring(w) {
    if (!this.load || this.away.get(w) > performance.now()) return;
    this.away.set(w, Infinity);
    Promise.resolve(this.load(w.file)).then((bytes) => unpack(this.ctx, w, bytes)).then(() => this.away.delete(w), () => this.away.set(w, performance.now() + 20000));
  }
  get idle() { return !this.job && !this.queue.length; }
  _next() {
    if (this.timer != null || this.idle) return;
    this.timer = setTimeout(() => { this.timer = null; this.work(); this._next(); }, 0);
  }
  work() {
    const until = performance.now() + this.budget;
    while (performance.now() < until) {
      if (!this.job) {
        const w = this.queue.shift();
        if (!w) return;
        if (baked(this.ctx, w)) continue;
        this.job = { w, it: cook(w, this.ctx.sampleRate) };
      }
      const s = this.job.it.next();
      if (s.done) { store(this.ctx, this.job.w, s.value); this.job = null; }
    }
  }
  clear() { this.queue = []; this.job = null; clearTimeout(this.timer); this.timer = null; }
}

// ---------------------------------------------------------------- 鳴らす

const counts = new WeakMap(); // 節の数（いま・いちばん多いとき）
/** いま鳴っている節の数を数える。n を足して、{ live, most, rang: 1 度ずつの音の、名ごとの回数 } を返す。key = いま鳴らす波形の名。 */
export function tally(ctx, n = 0, key = null) {
  let c = counts.get(ctx);
  if (!c) counts.set(ctx, (c = { live: 0, most: 0, rang: {} }));
  c.live += n;
  c.most = Math.max(c.most, c.live);
  if (key) { const name = key.replace(/-\d+$/, ''); c.rang[name] = (c.rang[name] || 0) + 1; }
  return c;
}

/** 節をあと n 個足すと、決めた上限（tally(ctx).limit。無ければ、いくつでも）を超えるか。 */
export const crowded = (ctx, n) => { const c = tally(ctx); return c.limit != null && c.live + n > c.limit; };

/**
 * 波形を 1 度だけ鳴らす。when = 始まりの秒（ctx の時計）。鳴り終えたら、節を外す。返り値の end は終わりの秒、stop() は途中で静かに止める。
 * out は、つなぐ先の節か、置き場所 { to: 節, gain: 倍率, pan: 左右 −1〜1, cut: 高い音の上限 Hz, late: 遅れ 秒 }（下の place が作る）。
 * 置き場所なら、左右と、遠いときの濾波を、この音だけに付ける（節は 2〜4 個。鳴り終われば無くなる）。
 */
export function shot(ctx, out, w, when, { gain = 1, rate = 1, from = 0, dur = null, head = 0, tail = 0.02 } = {}) {
  const at0 = out.to ? out : null, buffer = bufferOf(ctx, w), s = ctx.createBufferSource(), g = ctx.createGain(), all = [s, g];
  const at = Math.max(when + (at0?.late || 0), ctx.currentTime), len = Math.max(0.01, dur ?? (buffer.duration - from) / rate), end = at + len, k = gain * (at0?.gain ?? 1);
  s.buffer = buffer;
  s.playbackRate.value = rate;
  if (head) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(k, at + head); } else g.gain.setValueAtTime(k, at);
  if (dur != null) { g.gain.setValueAtTime(k, Math.max(at + head, end - tail)); g.gain.linearRampToValueAtTime(0, end); }
  if (at0?.cut < 9000) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.5;
    f.frequency.value = at0.cut;
    s.connect(f);
    f.connect(g);
    all.push(f);
  } else s.connect(g);
  if (at0 && Math.abs(at0.pan) > 0.06 && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(at0.pan, -1, 1);
    g.connect(p);
    p.connect(at0.to);
    all.push(p);
  } else g.connect(at0 ? at0.to : out);
  s.start(at, from);
  s.stop(end + 0.01);
  tally(ctx, all.length, w.key);
  let live = true;
  s.onended = () => { if (!live) return; live = false; for (const n of all) n.disconnect(); tally(ctx, -all.length); };
  return {
    end,
    stop(t = ctx.currentTime, soft = 0.08) {
      if (!live || t >= end) return;
      if (t < at) return void s.stop(t); // まだ始まっていなければ、鳴らさずに外す
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, soft / 3);
      s.stop(t + soft * 1.6);
    },
  };
}

/**
 * いくつかの音を、時刻をずらして鳴らす（鴉の「かあ、かあ、かあ」など）。rows = [[時刻, () => shot(…)], …]。
 * later(時刻, 鳴らす関数) を渡すと、その時刻が来るまで節を作らない（町の中で、先の声の分まで節を増やさないため）。
 */
export const series = (rows, later = null) => (later ? (rows.forEach(([t, go]) => later(t, go)), []) : rows.map(([, go]) => go()));

/**
 * 鳴らし続ける音を、重ねた層で作る。layers = [{ w: 波形, gain: (p) => 大きさ, rate: (p) => 速さ, cut: { type, f: (p) => Hz, q } }, …]。
 * p は set({...}) で渡した値（強さ・遠さなど）をためた物。set の 2 つめは、効かせ始める秒（書き出しのとき、先の時刻を渡せる）。
 * soft = 値が追いつくまでの秒。open = 始まりに、なめらかに大きくする秒。at = 始まりの時刻（書き出しのとき、先の時刻を渡せる。無ければ、いま）。聞こえない大きさ（QUIET より小さい）の層は、節を外して休ませ、要るときにまた起こす。節の数が上限なら、空くまで起こさない。
 */
const QUIET = 0.004;
export function layers(ctx, list, first, { seed = 1, soft = 0.25, open = 0.6, at: begin = null } = {}) {
  const node = ctx.createGain(), r = dice(seed), t0 = begin ?? ctx.currentTime, p = { ...first }, rows = list.map((q) => ({ q, on: null }));
  let live = true, left = 0;
  node.gain.setValueAtTime(0, t0);
  node.gain.linearRampToValueAtTime(1, t0 + open);
  tally(ctx, 1);
  const wake = (row, at, now) => {
    const { q } = row, s = ctx.createBufferSource(), g = ctx.createGain(), f = q.cut ? ctx.createBiquadFilter() : null, all = f ? [s, f, g] : [s, g];
    s.buffer = bufferOf(ctx, q.w);
    s.loop = true;
    if (q.rate) s.playbackRate.setValueAtTime(q.rate(p), at);
    g.gain.setValueAtTime(now, at);
    if (f) {
      f.type = q.cut.type;
      f.Q.value = q.cut.q ?? 0.7;
      f.frequency.setValueAtTime(q.cut.f(p), at);
    }
    all.reduce((a, b) => (a.connect(b), b)).connect(node);
    s.start(at, r() * s.buffer.duration * 0.95);
    left++;
    tally(ctx, all.length);
    s.onended = () => { for (const n of all) n.disconnect(); tally(ctx, -all.length); if (!--left && !live) { node.disconnect(); tally(ctx, -1); } };
    row.on = { s, g, f };
  };
  for (const row of rows) { const k = Math.max(0, row.q.gain(p)); if (k > QUIET && !crowded(ctx, 3)) wake(row, t0, k); }
  return {
    node,
    set(v, at = ctx.currentTime, within = soft) {
      if (!live) return;
      Object.assign(p, v);
      for (const row of rows) {
        const { q } = row, k = Math.max(0, q.gain(p));
        if (!row.on) { if (k <= QUIET || crowded(ctx, 3)) continue; wake(row, at, 0); }
        const { s, g, f } = row.on;
        g.gain.setTargetAtTime(k > QUIET ? k : 0, at, within);
        if (q.rate) s.playbackRate.setTargetAtTime(q.rate(p), at, within);
        if (f) f.frequency.setTargetAtTime(q.cut.f(p), at, within);
        if (k <= QUIET) { s.stop(at + within * 7); row.on = null; }
      }
    },
    stop(at = ctx.currentTime, out = 0.5) {
      if (!live) return;
      live = false;
      const now = node.gain.value; // cancelAndHoldAtTime の無い端末（Safari・Firefox）では、いまの大きさから下げる
      if (node.gain.cancelAndHoldAtTime) node.gain.cancelAndHoldAtTime(at);
      else { node.gain.cancelScheduledValues(at); node.gain.setValueAtTime(now, at); }
      node.gain.setTargetAtTime(0, at, out / 4);
      for (const row of rows) row.on?.s.stop(at + out * 1.5);
      if (!left) { node.disconnect(); tally(ctx, -1); }
    },
  };
}

/**
 * 鳴らし続ける波形 1 つを、置き場所つきで鳴らす。節は 4 つだけ（音源 → 濾波 → 音量 → 左右。layers と spot を重ねると 6 つ要る）。far が無ければ、音源と音量の 2 つ。
 * set({ level: 大きさ, far: 遠さ m（こもり方だけを決める。大きさは level で渡す）, pan: 左右 }, 効かせ始める秒, 追いつくまでの秒)。
 */
export function solo(ctx, w, { level = 0.5, far = null, pan = 0, seed = 1, soft = 0.5, open = 1.2, at = null } = {}) {
  const t0 = at ?? ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = far == null ? null : ctx.createBiquadFilter(), q = far == null || !ctx.createStereoPanner ? null : ctx.createStereoPanner(), all = [s, f, g, q].filter(Boolean);
  const cut = (d) => Math.min(dull(d), ctx.sampleRate * 0.46);
  let live = true;
  s.buffer = bufferOf(ctx, w);
  s.loop = true;
  g.gain.setValueAtTime(0, t0);
  g.gain.setTargetAtTime(level, t0, open / 3);
  if (f) { f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = cut(far); }
  if (q) q.pan.value = clamp(pan, -1, 1);
  all.reduce((a, b) => (a.connect(b), b));
  s.start(t0, dice(seed)() * s.buffer.duration * 0.95);
  tally(ctx, all.length);
  s.onended = () => { for (const n of all) n.disconnect(); tally(ctx, -all.length); };
  return {
    node: all[all.length - 1],
    set(v, when = ctx.currentTime, within = soft) {
      if (!live) return;
      if (v.level != null) g.gain.setTargetAtTime(v.level, when, within);
      if (f && v.far != null) f.frequency.setTargetAtTime(cut(v.far), when, within);
      if (q && v.pan != null) q.pan.setTargetAtTime(clamp(v.pan, -1, 1), when, within);
    },
    stop(when = ctx.currentTime, out = 0.5) {
      if (!live) return;
      live = false;
      g.gain.setTargetAtTime(0, when, out / 4);
      s.stop(when + out * 1.5);
    },
  };
}

/**
 * 間を置いてくり返す音（1 声ずつ鳴く鳥や虫・拍のある仕事）。next(r, n) は、n 度めの音を { play: (ctx, out, when) => …, wait: 次までの秒 } で返す（play は無くてもよい）。
 * fill(until) を呼ぶたびに、その時刻までの音を先に並べる（画面では 0.3 秒ごとに 1 秒ほど先まで。書き出しでは、終わりまで一度に）。
 */
export function stream(ctx, seed, next, { start = 0.05, gain = 1 } = {}) {
  const node = ctx.createGain(), r = dice(seed), going = [];
  let t = ctx.currentTime + start, n = 0, live = true;
  node.gain.value = gain;
  tally(ctx, 1);
  return {
    node,
    set(v, at = ctx.currentTime) { if (v.gain != null) node.gain.setTargetAtTime(v.gain, at, 0.2); },
    fill(until) {
      if (!live) return;
      if (t < ctx.currentTime) t = ctx.currentTime + 0.02; // 画面が隠れていた間の分は、とばす
      while (t < until) {
        const q = next(r, n++), v = q.play?.(ctx, node, t);
        for (const one of Array.isArray(v) ? v : v ? [v] : []) going.push(one);
        t += Math.max(0.01, q.wait);
      }
      while (going.length && going[0].end < ctx.currentTime) going.shift();
    },
    stop(at = ctx.currentTime, out = 0.4) {
      if (!live) return;
      live = false;
      node.gain.cancelScheduledValues(at);
      node.gain.setTargetAtTime(0, at, out / 4);
      for (const v of going) v.stop?.(at + out);
      setTimeout(() => { node.disconnect(); tally(ctx, -1); }, (at - ctx.currentTime + out * 3) * 1000);
    },
  };
}

/**
 * 出口。大勢の音が重なっても割れないように、大きい所をおさえてから、残った頭を丸める。返り値の node へ鳴らす。
 */
export function guard(ctx, out = ctx.destination) {
  const node = ctx.createDynamicsCompressor(), round = ctx.createWaveShaper(), curve = new Float32Array(1025), top = 0.72;
  node.threshold.value = -12;
  node.knee.value = 10;
  node.ratio.value = 6;
  node.attack.value = 0.004;
  node.release.value = 0.22;
  // 0.72 までは、そのまま。その上は、1 で 0.93 に着くように、なめらかに寝かせる（1 を超えた分も 0.93）
  for (let i = 0; i < 1025; i++) { const x = (i - 512) / 512, a = Math.abs(x), u = (a - top) / (1 - top); curve[i] = Math.sign(x) * (a < top ? a : top + (1 - top) * (u - 0.25 * u ** 4)); }
  round.curve = curve;
  node.connect(round);
  round.connect(out);
  tally(ctx, 2);
  return { node };
}

// ---------------------------------------------------------------- 遠さ

/** 音の速さ（m/s）。1 km で約 3 秒遅れる。 */
export const SOUND = 340;
/** 遠さ d（m）での大きさ（near m の所を 1 とする。倍の遠さで半分）。 */
export const fade = (d, near = 3) => near / Math.max(near, d);
/** 遠さ d（m）で残る、高い音の上限（Hz）。空気と家並みで、高い音から先に消える。 */
export const dull = (d) => clamp(19000 / (1 + (Math.max(0, d) / 34) ** 1.05), 240, 19000);
/** 遠さ d（m）での遅れ（秒）。 */
export const late = (d) => Math.max(0, d) / SOUND;

/** 聞く人 ear から見た、点 [東, 北, 地面からの高さ] の、遠さ d（m）と左右 pan（−1〜1。右が正）。 */
export function aim(ear, [x, y, z]) {
  const dx = x - ear.x, dy = y - ear.y, flat = Math.hypot(dx, dy), d = Math.hypot(flat, z - (ear.up ?? 1.5)), h = (ear.heading * Math.PI) / 180;
  const side = flat > 1e-6 ? (dx * Math.cos(h) - dy * Math.sin(h)) / flat : 0;
  return { d, pan: 0.8 * side * Math.min(1, flat / 2.5) * (flat / (d || 1)) };
}
/**
 * 聞く人から見た、音の置き場所（shot の out に渡す）。ear = { x, y, up（地面からの高さ m）, heading（向き。度。北 0・東 90） }、at = [東, 北, 高さ]。
 * near = この距離で、大きさ 1（倍の遠さで半分）。真横の音は、片耳へ 8 割まで寄せる。すぐ近くの音は、まん中へ戻す。
 */
export function place(ear, at, { to = null, near = 3, gain = 1, muffle = 1 } = {}) {
  const { d, pan } = aim(ear, [at[0], at[1], (at[2] || 0) + 1.2]);
  return { to, d, gain: gain * fade(d, near), pan, cut: dull(d) * muffle, late: late(d) };
}

/**
 * 音の置き場所 1 つ（高い音の上限 → 大きさ → 左右）。この入口 node へ鳴らすと、遠さ far（m）と左右 pan（−1〜1）が付く。
 * hold = 近くなっても、これより大きくしない距離（m）。
 */
export function spot(ctx, out, { far = 0, pan = 0, near = 3, gain = 1, muffle = 1 } = {}) {
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const cut = (d) => clamp(dull(d) * muffle, 200, Math.min(19000, ctx.sampleRate * 0.46));
  f.type = 'lowpass';
  f.Q.value = 0.5;
  f.frequency.value = cut(far);
  g.gain.value = gain * fade(far, near);
  if (s) s.pan.value = clamp(pan, -1, 1);
  f.connect(g);
  g.connect(s || out);
  s?.connect(out);
  const size = s ? 3 : 2;
  tally(ctx, size);
  let live = true;
  return {
    node: f,
    set(v, at = ctx.currentTime, within = 0.08) {
      if (v.far != null) far = v.far;
      if (v.gain != null) gain = v.gain;
      if (v.far != null) f.frequency.setTargetAtTime(cut(far), at, within);
      if (v.far != null || v.gain != null) g.gain.setTargetAtTime(gain * fade(far, near), at, within);
      if (s && v.pan != null) s.pan.setTargetAtTime(clamp(v.pan, -1, 1), at, within);
    },
    free() { if (!live) return; live = false; f.disconnect(); g.disconnect(); s?.disconnect(); tally(ctx, -size); },
  };
}
