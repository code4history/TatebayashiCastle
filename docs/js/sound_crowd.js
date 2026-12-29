// 大勢の足音。人の声は sound_koe.js。
import { add, even, filter, samplesOf, seam, wave } from './sound_kit.js';
import { WORK } from './sound_work.js';

/** 大勢の足音を、まとめた 1 つの音（近い数人より後ろの分）。草履・草鞋・下駄の 1 歩を、1 秒に 13 ほど、ばらばらに重ねる。 */
export const ashiOku = wave('ashi-oku', 10 + 0.8, 0.5, 961, function* (d, sr, r) {
  const kinds = ['zori', 'waraji', 'zori', 'geta', 'zori'].map((s) => WORK.steps.tsuchi[s]);
  const ready = kinds.map((list) => samplesOf(list[Math.floor(r() * list.length)], sr)); // 1 歩の波形を、この細かさで作り直して使う
  yield;
  for (let i = 0; i < 145; i++) {
    const one = ready[Math.floor(r() * ready.length)];
    add(d, one, sr, r() * 10.6, 0.12 + 0.88 * r() ** 2.2);
  }
  filter(d, sr, 'lowpass', 3000, 0.6);
  yield;
  return even(seam(d, sr, 0.8), 0.09);
});

export const CROWD = { ashi: [ashiOku] };
