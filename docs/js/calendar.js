// 暦と季節（演出）。three.js に頼らない（試験から読める）。
// 画面の季節は、春・夏・秋・冬・雪の 5 つ。選んでいなければ、開いた日の暦に合わせる。
// 季節の小物（門松・凧揚げなど）は、いまは年末年始の分だけがある。

export const SEASONS = ['haru', 'natsu', 'aki', 'fuyu', 'yuki'];

/** その日の季節（新暦の月で分ける）。雪は、選んだときだけ。 */
export function seasonOf(date = new Date()) {
  const m = date.getMonth() + 1;
  return m >= 3 && m <= 5 ? 'haru' : m >= 6 && m <= 8 ? 'natsu' : m >= 9 && m <= 11 ? 'aki' : 'fuyu';
}

/** 画面の季節。st.season が無ければ、暦から。 */
export const seasonIn = (st, date = new Date()) => (SEASONS.includes(st?.season) ? st.season : seasonOf(date));

/** 日付（月・日）が、from〜to（'12-13' の形。年をまたいでよい）に入るか。 */
export function within(date, from, to) {
  const k = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return from <= to ? k >= from && k <= to : k >= from || k <= to;
}

/** 年末年始の小物と遊びを出す期間。煤払いの 12 月 13 日から、凧揚げの 1 月の末まで。 */
export const NEW_YEAR = ['12-13', '01-31'];

/** 門松としめ縄を出す期間。しめ飾りは 28 日か 30 日に飾る（館林の聞き取り）。江戸の町では、寛文 2 年（1662）から、七日に外すようになったといわれる。 */
export const MATSU = ['12-28', '01-07'];

/** 年末年始の小物・遊びを出すか。暦で冬のときは、期間 span の間だけ。冬か雪を自分で選んだときは、いつでも。 */
export function festive(st, date = new Date(), span = NEW_YEAR) {
  const s = seasonIn(st, date);
  return (s === 'fuyu' || s === 'yuki') && (st?.season === s || within(date, ...span));
}
