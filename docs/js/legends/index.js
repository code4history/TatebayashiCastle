// 伝説の景の一覧（1 つの景 = 1 つのファイル。作り方は docs/legend-scenes.md）。
//
// 景のファイルが default で出す物:
//   act    演出の名（spots.js の legend.act）
//   info   { dur 長さ（秒）, stage [東, 北, 向き], ref { a, yaw }（結ぶ物。placeStage が使う）, reach, clear [[東, 北, 半径], …]（町の人を出さない所）, season（話の季節。無ければ暦のまま） }
//   state  時刻（0〜dur）から、姿の数字。three.js に頼らない。いつ呼んでも、同じ時刻なら同じ値
//   cam    カメラの台本（legend_cam.js の shots）
//   hero   時刻から { at: [右, 前, 高さ], facing } 。その時刻に、画面に入っていなければならない主役（点検に使う）
//   build  () => { group, update(st, c) }。形を作り、毎こま置く
import aoume from './aoume.js';
import atago from './atago.js';
import ichigami from './ichigami.js';
import kame from './kame.js';
import kane from './kane.js';
import katahaashi from './katahaashi.js';
import kumano from './kumano.js';
import mujina from './mujina.js';
import obiki from './obiki.js';
import ocha from './ocha.js';
import ryunoi from './ryunoi.js';
import seiryu from './seiryu.js';
import shishi from './shishi.js';
import shishi2 from './shishi2.js';
import shuto from './shuto.js';
import tenno from './tenno.js';
import tobu from './tobu.js';
import tsutsuji from './tsutsuji.js';
import yoi from './yoi.js';

// 1 行に 1 つ（足すときに、ほかの係とぶつからないように）
export const SCENES = {
  aoume,
  atago,
  ichigami,
  kame,
  kane,
  katahaashi,
  kumano,
  mujina,
  obiki,
  ocha,
  ryunoi,
  seiryu,
  shishi,
  shishi2,
  shuto,
  tenno,
  tobu,
  tsutsuji,
  yoi,
};
