// 情報提供フォーム UI（Cloudflare Worker + D1 + R2 + Turnstile 連携）。
// フォームを開いた瞬間だけ現在の 3D 画面を 1 枚キャプチャし、Turnstile スクリプトも開いたときだけ遅延読込する。
import { $, el } from './dom.js';
import { t, getLang } from './i18n.js';

export const DEFAULT_FEEDBACK_API = 'https://tatebayashi-castle-feedback.rekishikokudo.workers.dev';
const DEFAULT_TURNSTILE_SITEKEY = '0x4AAAAAAHDpc5fqMqQeASl2';

let turnstilePromise = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstilePromise) return turnstilePromise;
  turnstilePromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => reject(new Error('turnstile_load_failed'));
    document.head.appendChild(s);
  });
  return turnstilePromise;
}

export class FeedbackModal {
  /**
   * @param {object} o
   * @param {string} [o.apiUrl]
   * @param {string} [o.version]
   * @param {() => {hash: string, lat: number, lon: number, x: number, y: number, selectedId: string, selectedName: string}} o.getContext
   * @param {() => Promise<Blob|null>} o.captureShot
   */
  constructor(o) {
    this.apiUrl = (o.apiUrl || DEFAULT_FEEDBACK_API).replace(/\/$/, '');
    this.version = o.version || 'v1';
    this.getContext = o.getContext;
    this.captureShot = o.captureShot;
    this._shotBlob = null;
    this._shotUrl = null;
    this._ctx = null;
    this._tsWidgetId = null;
    this._tsToken = '';
    this._sending = false;
  }

  /** シートを開く直前に呼ぶ: 現在の視点情報・スクリーンショットを取得し、フォームを描画する。 */
  async prepare() {
    this._ctx = this.getContext();
    this._clearShot();
    try {
      this._shotBlob = await this.captureShot();
      if (this._shotBlob) this._shotUrl = URL.createObjectURL(this._shotBlob);
    } catch {
      this._shotBlob = null;
    }
    this.render();
    this._mountTurnstile();
  }

  _clearShot() {
    if (this._shotUrl) {
      URL.revokeObjectURL(this._shotUrl);
      this._shotUrl = null;
    }
    this._shotBlob = null;
  }

  render() {
    const body = $('feedback-body');
    if (!body) return;
    const isFile = location.protocol === 'file:';
    const ctx = this._ctx || this.getContext();
    const posText = ctx.selectedName
      ? `${ctx.selectedName}（${ctx.lat.toFixed(5)}°N, ${ctx.lon.toFixed(5)}°E）`
      : `${ctx.lat.toFixed(5)}°N, ${ctx.lon.toFixed(5)}°E`;

    body.replaceChildren();
    body.append(el('p', { class: 'note' }, t('fbIntro')));

    if (isFile) {
      body.append(el('p', { class: 'fb-msg fb-err' }, t('fbOffline')));
      return;
    }

    const form = el('form', { id: 'fb-form', class: 'fb-form' });
    // Honeypot
    form.append(el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', style: 'display:none' }));

    // Context summary
    form.append(el('div', { class: 'fb-ctx' }, el('strong', {}, t('fbContext')), el('div', {}, posText)));

    // Screenshot preview + toggle
    if (this._shotUrl) {
      const cb = el('input', { type: 'checkbox', id: 'fb-attach-shot', checked: true });
      form.append(
        el('div', { class: 'fb-shot-box' },
          el('label', { class: 'fb-check' }, cb, ' ', t('fbAttachShot')),
          el('img', { src: this._shotUrl, alt: 'Screenshot preview', class: 'fb-shot-img' }),
        ),
      );
    }

    // Category
    const sel = el('select', { name: 'category', id: 'fb-cat' },
      el('option', { value: 'error' }, t('fbCatError')),
      el('option', { value: 'source' }, t('fbCatSource')),
      el('option', { value: 'place' }, t('fbCatPlace')),
      el('option', { value: 'other' }, t('fbCatOther')),
    );
    form.append(el('label', { class: 'fb-field' }, el('span', {}, t('fbCategory')), sel));

    // Comment
    form.append(el('label', { class: 'fb-field' },
      el('span', {}, t('fbComment')),
      el('textarea', { name: 'comment', id: 'fb-comment', rows: 4, required: true, maxlength: 5000, placeholder: t('fbCommentPh') }),
    ));

    // Source note
    form.append(el('label', { class: 'fb-field' },
      el('span', {}, t('fbSource')),
      el('input', { type: 'text', name: 'source_note', maxlength: 2000, placeholder: t('fbSourcePh') }),
    ));

    // Extra files
    form.append(el('label', { class: 'fb-field' },
      el('span', {}, t('fbFiles')),
      el('input', { type: 'file', name: 'files', id: 'fb-files', multiple: true, accept: 'image/*,.pdf,.txt,.md,.csv,.doc,.docx' }),
    ));

    // Contact
    form.append(el('label', { class: 'fb-field' },
      el('span', {}, t('fbContact')),
      el('input', { type: 'text', name: 'contact', maxlength: 300, placeholder: t('fbContactPh') }),
    ));

    // Turnstile mount
    form.append(el('div', { id: 'fb-turnstile', class: 'fb-turnstile' }));

    // Status message + submit button
    const statusEl = el('p', { id: 'fb-status', class: 'fb-msg', hidden: true, role: 'status' });
    const submitBtn = el('button', { type: 'submit', id: 'fb-submit', class: 'main' }, t('fbSubmit'));
    form.append(statusEl, el('div', { class: 'fb-actions' }, submitBtn));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submit(form, statusEl, submitBtn);
    });
    body.append(form);
  }

  async _mountTurnstile() {
    if (location.protocol === 'file:') return;
    const host = $('fb-turnstile');
    if (!host) return;
    this._tsToken = '';
    try {
      const ts = await loadTurnstile();
      if (!ts || !host.isConnected) return;
      host.replaceChildren();
      this._tsWidgetId = ts.render(host, {
        sitekey: DEFAULT_TURNSTILE_SITEKEY,
        language: getLang(),
        callback: (token) => { this._tsToken = token; },
        'expired-callback': () => { this._tsToken = ''; },
        'error-callback': () => { this._tsToken = ''; },
      });
    } catch {
      // オフラインやブロック時は送信時にエラー表示
    }
  }

  async _submit(form, statusEl, submitBtn) {
    if (this._sending) return;
    const comment = (form.elements.comment?.value || '').trim();
    if (comment.length < 2) {
      statusEl.textContent = t('fbErrComment');
      statusEl.className = 'fb-msg fb-err';
      statusEl.hidden = false;
      return;
    }
    if (!this._tsToken) {
      statusEl.textContent = t('fbErrTurnstile');
      statusEl.className = 'fb-msg fb-err';
      statusEl.hidden = false;
      return;
    }

    this._sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = t('fbSending');
    statusEl.hidden = true;

    try {
      const ctx = this._ctx || this.getContext();
      const fd = new FormData();
      fd.append('category', form.elements.category.value);
      fd.append('comment', comment);
      fd.append('source_note', (form.elements.source_note?.value || '').trim());
      fd.append('contact', (form.elements.contact?.value || '').trim());
      fd.append('website', form.elements.website?.value || '');
      fd.append('view_hash', ctx.hash || '');
      fd.append('lat', String(ctx.lat));
      fd.append('lon', String(ctx.lon));
      fd.append('x', String(ctx.x));
      fd.append('y', String(ctx.y));
      fd.append('selected_id', ctx.selectedId || '');
      fd.append('selected_name', ctx.selectedName || '');
      fd.append('lang', getLang());
      fd.append('viewer_version', this.version);
      fd.append('cf-turnstile-response', this._tsToken);

      const attachShot = $('fb-attach-shot');
      if (this._shotBlob && (!attachShot || attachShot.checked)) {
        fd.append('screenshot', this._shotBlob, 'viewer_screenshot.jpg');
      }
      const filesInput = $('fb-files');
      if (filesInput && filesInput.files) {
        for (const f of [...filesInput.files].slice(0, 5)) {
          fd.append('files', f, f.name);
        }
      }

      const resp = await fetch(`${this.apiUrl}/api/submit`, { method: 'POST', body: fd });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      statusEl.textContent = t('fbSuccess', { id: data.id });
      statusEl.className = 'fb-msg fb-ok';
      statusEl.hidden = false;
      form.elements.comment.value = '';
      form.elements.source_note.value = '';
      if (filesInput) filesInput.value = '';
      if (window.turnstile && this._tsWidgetId !== null) {
        window.turnstile.reset(this._tsWidgetId);
        this._tsToken = '';
      }
    } catch (err) {
      statusEl.textContent = t('fbErrNetwork', { msg: err.message || 'error' });
      statusEl.className = 'fb-msg fb-err';
      statusEl.hidden = false;
    } finally {
      this._sending = false;
      submitBtn.disabled = false;
      submitBtn.textContent = t('fbSubmit');
    }
  }
}
