// データ（manifest.json・objects.json・GLB など）と、画面に付いているファイル（人の声）の取り出し口。
// ふつうは、同じ置き場所から fetch で取る。1 つのファイルにまとめた版（tools/pack_single.mjs）では、
// ページの中に埋め込んだもの（<script type="application/octet-stream" data-tb-file="…">）から取り出す。

/**
 * 1 つにまとめた部品（tools/publish_public.py の pack_koe）を開く: 頭の 4 バイトが見出しの長さ・見出し（JSON。道 → [始まり, 長さ]）・中身。
 * @returns {(path: string) => ArrayBuffer|null} 道を渡すと、その中身の写しを返す
 */
export function openPack(buffer) {
  const size = new DataView(buffer).getUint32(0, true), body = 4 + size;
  const table = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  return (path) => (table[path] ? buffer.slice(body + table[path][0], body + table[path][0] + table[path][1]) : null);
}

class HttpSource {
  constructor(base, pack = '') {
    this.base = base.endsWith('/') ? base : base + '/';
    this.pack = pack; // 人の声を 1 つにまとめた部品（公開の版だけ。index.html の tb-pack）
    this.kind = 'http';
    this._early = new Map(); // 先に取り寄せを始めたもの（path → _load の返り値）
  }

  /** 先に取り寄せを始めておく（大きいファイルを、ほかの支度と並べて運ぶ）。中身は、あとで buffer が受け取る。 */
  start(path) {
    this._early.set(path, this._load(path));
  }

  /**
   * 大きいファイルを、進み具合を知らせながら取り寄せる。
   * fetch で届いた分ずつ受け取ると、38 MB を写し直すことになって 0.1〜0.2 秒よけいにかかるので、XMLHttpRequest を使う。
   * @returns {{done: Promise<ArrayBuffer>, tell: ((got: number, total: number) => void)|null}} tell に、進み具合を受け取る関数を入れる
   */
  _load(path) {
    const job = { tell: null, done: null };
    job.done = new Promise((ok, no) => {
      const x = new XMLHttpRequest();
      x.open('GET', this.base + path);
      x.responseType = 'arraybuffer';
      x.onprogress = (e) => job.tell && job.tell(e.loaded, e.lengthComputable ? e.total : 0);
      x.onload = () => (x.status >= 200 && x.status < 300 ? ok(x.response) : no(new Error(`${path} を読めない（${x.status}）`)));
      x.onerror = () => no(new Error(`${path} を読めない（つながらない）`));
      x.send();
    });
    job.done.catch(() => {}); // 誤りは、buffer で受け取ったときに出す
    return job;
  }

  async _get(path, optional) {
    const res = await fetch(this.base + path);
    if (!res.ok) {
      if (optional && res.status === 404) return null;
      throw new Error(`${path} を読めない（${res.status}）`);
    }
    return res;
  }

  async json(path, optional = false) {
    const res = await this._get(path, optional);
    return res ? res.json() : null;
  }

  /** 画面に付いているファイル（koe/ など、index.html の隣の物）。データの置き場（base）には入っていない。公開の版では、1 つの部品から取り出す。 */
  async asset(path) {
    const get = async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url} を読めない（${res.status}）`);
      return res.arrayBuffer();
    };
    if (!this.pack) return get(path);
    this._packed ||= get(this.pack).then(openPack);
    try {
      const got = (await this._packed)(path);
      if (got) return got;
    } catch (e) {
      this._packed = null; // 次に頼まれたとき、取り寄せ直す
      throw e;
    }
    throw new Error(`${path} が、${this.pack} に入っていない`);
  }

  /** onProgress(届いた量, 全体の量) は、大きいファイルの進み具合（バイト）。全体の量が分からなければ 0。 */
  async buffer(path, onProgress = null) {
    const early = this._early.get(path);
    this._early.delete(path);
    if (!early && !onProgress) return (await this._get(path, false)).arrayBuffer();
    const job = early || this._load(path);
    job.tell = onProgress;
    return job.done;
  }
}

class EmbeddedSource {
  constructor(nodes) {
    this.kind = 'embedded';
    this.files = new Map();
    for (const n of nodes) this.files.set(n.dataset.tbFile, n);
  }

  start() {} // 埋め込みなので、取り寄せは要らない

  async buffer(path) {
    const node = this.files.get(path);
    if (!node) throw new Error(`${path} が、このファイルに入っていない`);
    const bin = atob(node.textContent.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (node.dataset.enc !== 'gzip+base64') return bytes.buffer;
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }

  asset(path) { return this.buffer(path); }

  async json(path, optional = false) {
    if (!this.files.has(path)) {
      if (optional) return null;
      throw new Error(`${path} が、このファイルに入っていない`);
    }
    return JSON.parse(new TextDecoder().decode(await this.buffer(path)));
  }
}

/** データの取り出し口を開く。埋め込みがあればそれを、無ければ base（URL）を使う。pack は、人の声を 1 つにまとめた部品の道（公開の版だけ）。 */
export function openSource(base, pack = '') {
  const nodes = document.querySelectorAll('script[data-tb-file]');
  return nodes.length ? new EmbeddedSource(nodes) : new HttpSource(base, pack);
}
