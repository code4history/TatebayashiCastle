// 芝居の字幕: 狂言の稽古を、座敷の開いた側（庭・縁）から見ている間、いま言っているせりふを、画面の下に出す。
//
// どの組の・いつの・どこ、は people_yukari_props.js が、置くたびに props.jimaku へ書く。せりふの字と秒は people_yukari_kyogen.js、英中の訳は kyogen_i18n.js。
import { honyaku } from './kyogen_i18n.js';
import { serifuAt } from './people_yukari_kyogen.js';

const RAD = Math.PI / 180;
/**
 * 目 eye = [東, 北, 上]・見ている向き dir（長さ 1。同じ並び）から、舞台 q = { at: [東, 北], turn: 向き（度）, z: 床の高さ } の芝居が見えるか。
 * 座敷の三方は襖なので、開いた側（舞台の前）にいて、近くて、そちらを向いているときだけ。
 */
export function mieru(q, [e, n, up], dir) {
  const s = Math.sin(q.turn * RAD), c = Math.cos(q.turn * RAD), dx = e - q.at[0], dy = n - q.at[1],
    x = -c * dx + s * dy, // 舞台の座標（people_koyomi.js の out の逆）
    z = s * dx + c * dy, high = up - q.z, far = Math.hypot(dx, dy, high - 0.9);
  if (z < 1.3 || Math.abs(x) > 1.7 + 0.95 * (z - 1.3) || far > 13 || high < -1 || high > 5) return false;
  return (-dx * dir[0] - dy * dir[1] - (high - 0.9) * dir[2]) / far > 0.72;
}

/** 字幕の箱。box は #jimaku、parts() は、よける部品の箱（px）の並び。 */
export class Jimaku {
  constructor(box, parts) {
    Object.assign(this, { box, parts, key: '', placedAt: -1e9 });
  }
  /** 毎こま。q が無い（稽古が出ていない・切ってある）か、見えない所なら消す。 */
  update(q, eye, dir, now) {
    const live = q && mieru(q, eye, dir) ? serifuAt(q.t, q.night).map((v) => honyaku(v)) : [],
      key = live.map(({ na, ji }) => `${na}|${ji}`).join('\n');
    if (key !== this.key) {
      this.key = key;
      this.box.replaceChildren(...live.map(({ na, ji }) => {
        const p = document.createElement('p'), b = document.createElement('b');
        b.textContent = na;
        p.append(b, ji);
        return p;
      }));
      this.box.hidden = !live.length;
      this.placedAt = -1e9;
    }
    if (live.length && now - this.placedAt > 500) this.place(now);
  }
  /** 下のまん中から、ほかの部品に重ならない所まで上げる。 */
  place(now) {
    this.placedAt = now;
    const { box } = this;
    box.style.bottom = '';
    const r = box.getBoundingClientRect(), list = this.parts();
    let { bottom } = r;
    for (let n = 0; n < 8; n++) {
      const hit = list.filter((p) => p.x0 < r.right && p.x1 > r.left && p.y0 < bottom && p.y1 > bottom - r.height);
      if (!hit.length) break;
      bottom = Math.min(...hit.map((p) => p.y0)) - 6;
    }
    if (bottom - r.height > 0 && bottom !== r.bottom) box.style.bottom = `${Math.round(innerHeight - bottom)}px`;
  }
}
