// 分野ごとのファイルが出す表（組の種類・しぐさ・道具）を、1 つに束ねる。
/**
 * 同じ名前に別の物が登録されていたら、読み込みの時点で知らせる（黙って上書きすると、ほかの組の道具が別の物に化けて、離れた所で画面が止まる）。
 * 同じ物を 2 つの分野が使うのは、かまわない。
 */
export function matome(what, ...tables) {
  const all = {};
  for (const table of tables)
    for (const [name, v] of Object.entries(table ?? {})) {
      if (name in all && all[name] !== v) throw new Error(`${what}の名前「${name}」が、2 つの分野で重なっている。どちらかの名前を変える`);
      all[name] = v;
    }
  return all;
}
