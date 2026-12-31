// 多言語対応（日本語・English・中文）。three.js に頼らない（node でもそのまま読める）。
// 対象範囲: UI・見どころ名称/説明・物の分類名・データの根拠レベルの説明・主要地名。
// 根拠資料（書誌・頁・絵図の字の原本）は日本語のまま残す。
import { SPOT_I18N, PLACE_NAMES_I18N, PLACE_NOTE_I18N } from './spots_i18n.js';
import { EXTRA_LABEL_I18N } from './labels_i18n.js';
import { headline, HEADLINE_OVERRIDES } from './headline.js';

export const LANGS = ['ja', 'en', 'zh'];
export const LANG_LABELS = { ja: '日本語', en: 'EN', zh: '中文' };

let currentLang = 'ja';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = LANGS.includes(lang) ? lang : 'ja';
  return currentLang;
}

/** 辞書引き（無ければ ja、それも無ければ key）。 */
export function t(key, vars = null, lang = currentLang) {
  const rec = UI[key];
  let s = (rec && (rec[lang] || rec.ja)) || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  }
  return s;
}

export const UI = {
  title: { ja: '館林の復元 3D', en: 'Tatebayashi Castle 3D', zh: '馆林城 3D 复原' },
  versionBadge: { ja: 'v4', en: 'v4', zh: 'v4' },
  pageTitle: { ja: '館林の復元 3D（v4）', en: 'Tatebayashi Castle 3D Reconstruction (v4)', zh: '馆林城 3D 复原（v4）' },
  canvasAria: {
    ja: '館林の復元 3D の絵。矢印のキーで動かし、クリックで説明を出す',
    en: '3D reconstruction of Tatebayashi Castle. Use arrow keys to move and click to inspect.',
    zh: '馆林城 3D 复原场景。使用方向键移动，点击查看说明。',
  },
  btnSpots: { ja: '見どころ', en: 'Highlights', zh: '看点' },
  btnOrbit: { ja: '眺める', en: 'Orbit', zh: '俯瞰' },
  btnWalk: { ja: '歩く', en: 'Walk', zh: '漫步' },
  btnGps: { ja: '現地', en: 'On-Site', zh: '实地' },
  btnSound: { ja: '音', en: 'Sound', zh: '声音' },
  btnPanel: { ja: '見せ方', en: 'Display', zh: '显示' },
  btnFeedback: { ja: '情報提供', en: 'Feedback', zh: '提供线索' },
  btnShare: { ja: '共有', en: 'Share', zh: '分享' },
  btnHelp: { ja: '？', en: '?', zh: '？' },
  helpTitle: { ja: '操作のしかた', en: 'Controls & Help', zh: '操作说明' },
  spotsTitle: { ja: '見どころへ飛ぶ', en: 'Jump to Highlights', zh: '前往看点' },
  findPlaceholder: {
    ja: '名前で探す（町・寺社・門・藩士の名）',
    en: 'Search by name (towns, temples, shrines, gates, retainers)',
    zh: '按名称搜索（町名、城门、寺社、藩士名）',
  },
  panelTitle: { ja: '見せ方', en: 'Display Options', zh: '显示设置' },
  jumpLight: { ja: '光・季節', en: 'Light', zh: '光线、季节' },
  jumpColor: { ja: '色分け', en: 'Evidence', zh: '考证色标' },
  jumpLabel: { ja: '名札', en: 'Labels', zh: '标注' },
  jumpBase: { ja: 'いまの地図', en: 'Modern Map', zh: '现代地图' },
  jumpMore: { ja: 'そのほか', en: 'More', zh: '其他' },
  secLight: { ja: '通りの光', en: 'Lighting', zh: '场景光线' },
  lightDay: { ja: '昼', en: 'Day', zh: '白天' },
  lightNight: { ja: '夜', en: 'Night', zh: '夜晚' },
  lightPlain: { ja: '演出なし', en: 'Plain', zh: '无特效' },
  secSeason: { ja: '季節', en: 'Season', zh: '季节' },
  seasonAuto: { ja: 'いまの季節', en: 'Current', zh: '当前季节' },
  seasonHaru: { ja: '春', en: 'Spring', zh: '春' },
  seasonNatsu: { ja: '夏', en: 'Summer', zh: '夏' },
  seasonAki: { ja: '秋', en: 'Autumn', zh: '秋' },
  seasonFuyu: { ja: '冬', en: 'Winter', zh: '冬' },
  seasonYuki: { ja: '雪', en: 'Snow', zh: '雪' },
  weatherOn: { ja: '風・雨・雪・雷を動かす', en: 'Animate wind, rain, snow and thunder', zh: '显示风、雨、雪和雷电' },
  lightNote: {
    ja: '暖簾の絵や文字・灯り・荷姿は想像で補っています。町家を選ぶと、商いの根拠を読めます。町を歩く人・働く人・遊ぶ子どもも演出です（人数・役柄・男女・着物・動きに、資料の裏づけはありません）。色分けと地図の表示中、「演出なし」では、演出を外します。',
    en: 'The pictures and lettering on shop curtains, the lights and the loads of goods are supplied from imagination. Select a townhouse to read the basis for its trade. The people walking, working and playing in the town are also staged (their numbers, roles, gender, clothing and movements have no support in the sources). The staging is removed in Plain mode and while the color coding or the modern map is shown.',
    zh: '门帘上的图案和文字、灯光及货物的样式均为想象补绘。点击町家可查看复原其商贸活动的依据。街上走动、劳作的人和玩耍的孩子也是场景演出，人数、角色、性别、服饰和动作均无史料依据。开启考证色标或现代地图，或选择“无特效”时，将关闭这些演出。',
  },
  secSound: { ja: '音', en: 'Sound', zh: '声音' },
  soundOn: { ja: '町の音を鳴らす', en: 'Play the sounds of the town', zh: '播放街巷环境声' },
  jimakuOn: { ja: '狂言のせりふを、字幕で出す', en: 'Show subtitles at the kyogen rehearsal', zh: '显示狂言台词的字幕' },
  soundVolume: { ja: '音量', en: 'Volume', zh: '音量' },
  ariaJimaku: { ja: '狂言のせりふの字幕', en: 'Kyogen subtitles', zh: '狂言台词字幕' },
  soundNote: { ja: 'iPhone・iPad では、消音にしていると鳴りません。', en: 'On iPhone and iPad, no sound plays while the device is muted.', zh: '在 iPhone 和 iPad 上，静音时不会播放声音。' },
  soundKaze: { ja: '風', en: 'Wind', zh: '风' },
  soundAme: { ja: '雨と雷', en: 'Rain and thunder', zh: '雨和雷' },
  soundMizu: { ja: '水', en: 'Water', zh: '水' },
  soundKane: { ja: '時の鐘', en: 'Time bell', zh: '报时钟' },
  soundAshi: { ja: '足音', en: 'Footsteps', zh: '脚步声' },
  soundUma: { ja: '馬', en: 'Horses', zh: '马' },
  soundShigoto: { ja: '職人と車', en: 'Craftsmen and carts', zh: '工匠和车' },
  soundIkimono: { ja: '鳥・虫・蛙', en: 'Birds, insects, frogs', zh: '鸟、虫、蛙' },
  soundHito: { ja: 'ざわめき', en: 'Crowd', zh: '人声' },
  secEvidence: { ja: 'どこまでが資料か（色分け）', en: 'Evidence Level (Color Coding)', zh: '考证依据分级（色标）' },
  colorNormal: { ja: '色分けしない', en: 'Natural colors', zh: '不显示考证色标' },
  colorPlan: { ja: '場所を、何から決めたか', en: 'Basis for placement & footprint', zh: '位置的确定依据' },
  colorForm: { ja: '高さと屋根を、何から決めたか', en: 'Basis for height & roof form', zh: '高度与屋顶形态的依据' },
  evFine: { ja: 'くわしく 10 に分ける', en: 'Show all 10 detailed classes', zh: '细分为 10 级' },
  secLabel: { ja: '名札', en: 'Map Labels', zh: '地图标注' },
  noLabels: { ja: 'この版には、名札がありません。', en: 'No labels in this build.', zh: '此版本没有标注。' },
  secBase: { ja: 'いまの地図を地面に重ねる', en: 'Overlay Modern Map on Ground', zh: '在地面叠加现代地图' },
  baseNone: { ja: '重ねない', en: 'Off', zh: '不叠加' },
  basePale: { ja: '地図', en: 'Map', zh: '地图' },
  basePhoto: { ja: '空中写真', en: 'Aerial', zh: '航拍' },
  baseOpacity: { ja: '濃さ', en: 'Opacity', zh: '不透明度' },
  baseNote: {
    ja: '重ねている間だけ、国土地理院のサーバーから地図を取り寄せます。',
    en: 'Tiles are fetched from the Geospatial Information Authority of Japan (GSI) only while enabled.',
    zh: '只在叠加地图时，才从日本国土地理院的服务器加载地图数据。',
  },
  secMoreSum: { ja: '出す物・足もとの高さ', en: 'Layers & Walking Elevation', zh: '图层与漫步高度' },
  secLayers: { ja: '出す物', en: 'Visible Layers', zh: '显示图层' },
  secWalkGround: { ja: '歩くときの足もと', en: 'Walking Ground Level', zh: '漫步地面高度' },
  walkRestored: { ja: '幕末の地面の上を歩く', en: 'Walk on reconstructed 1848 ground', zh: '按幕末复原地面行走' },
  walkModern: { ja: 'いまの地面の高さから見る', en: 'View from modern ground elevation', zh: '按现代地面高度观看' },
  walkModernSmall: {
    ja: '現地に立ったときの目の高さ。堀の上や土居の中に、目が来る所もある',
    en: 'Eye level when standing on-site today (may sit above old moats or inside former ramparts).',
    zh: '实地站立时的视线高度（部分位置可能位于旧护城河上方或土垒内）。',
  },
  aboutSum: { ja: 'この 3D について', en: 'About this 3D Model', zh: '关于此 3D 复原' },
  aboutBody: {
    ja: '幕末（嘉永元年・1848 年）の館林城と城下町を、2 枚の絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）と文献から起こした復元です。3D（地形・建物・人・小物）とテクスチャ、計算で作った音は、CC0 1.0 です。人の声と咳は ElevenLabs で作ったもので、再利用できません。描画に three.js（MIT ライセンス）を使っています。',
    en: 'A reconstruction of Tatebayashi Castle and its castle town at the end of the Edo period (Kaei 1, 1848), made from two old maps (the Akimoto-period map of Tatebayashi Castle and the Kaei 1 map of the Tatebayashi castle town) and written sources. The 3D models (terrain, buildings, people and props), textures and synthesized sounds are released under CC0 1.0. The voices and coughs were made with ElevenLabs and may not be reused. Rendering uses three.js (MIT License).',
    zh: '这是幕末嘉永元年（1848年）馆林城与城下町的3D复原，依据《秋元时期馆林城图》《嘉永元年馆林城下町地图》两幅古地图及相关文献制作。3D模型（地形、建筑、人物和小道具）、贴图以及计算合成的声音按CC0 1.0许可公开。人声和咳嗽声由ElevenLabs生成，不可再利用。渲染使用three.js（MIT许可）。',
  },
  cc0Link: { ja: 'CC0 データ・変更履歴（GitHub）', en: 'CC0 Open Data & Changelog (GitHub)', zh: 'CC0 开放数据与更新日志（GitHub）' },
  sourcesLink: { ja: '参考にした資料の一覧（GitHub）', en: 'List of sources (GitHub, in Japanese)', zh: '参考资料一览（GitHub，日文）' },
  legendTitle: { ja: 'どこまでが資料か', en: 'Evidence Level', zh: '考证依据' },
  legendPlan: { ja: '場所', en: 'Placement', zh: '位置' },
  legendForm: { ja: '高さと屋根', en: 'Height & Roof', zh: '高度与屋顶' },
  spotsPlaces: { ja: '場所', en: 'Places', zh: '地点' },
  spotsScenes: { ja: '場面', en: 'Scenes', zh: '场景' },
  ariaSpotsSet: { ja: '見どころの分け方', en: 'Places or scenes', zh: '看点分类' },
  whenNight: { ja: '夜', en: 'Night', zh: '夜' },
  whenSummer: { ja: '夏', en: 'Summer', zh: '夏' },
  whenSpringSummer: { ja: '春と夏', en: 'Spring & summer', zh: '春夏' },
  guideStart: { ja: '見どころをめぐる', en: 'Start Tour', zh: '开始导览' },
  guidePrev: { ja: '◀ 前へ', en: '◀ Prev', zh: '◀ 上一个' },
  guideNext: { ja: '次へ ▶', en: 'Next ▶', zh: '下一个 ▶' },
  guideStand: { ja: '立って見る', en: 'Street View', zh: '实地视角' },
  guideOrbit: { ja: '上から見る', en: 'Bird’s-Eye', zh: '俯瞰视角' },
  legendKindLegend: { ja: '伝説', en: 'Legend', zh: '传说' },
  legendKindRecord: { ja: '記録', en: 'Record', zh: '记载' },
  legendKindTale: { ja: '言い伝え', en: 'Folk tale', zh: '口述传承' },
  legendReplay: { ja: 'もう一度見る', en: 'Watch Again', zh: '再看一次' },
  legendFxWaiting: { ja: '視点が着くと、演出が始まります。', en: 'The scene starts once the view arrives.', zh: '视角移动到位后，演出开始。' },
  legendFxPlain: { ja: 'いまの設定では演出が出ません。「見せ方」の「通りの光」を「昼」か「夜」にすると見られます。', en: 'Staged scenes are hidden in the current setting. Set "Lighting" under "Display" to Day or Night to see them.', zh: '当前设置下不显示演出。请在“显示”中将“场景光线”设为“白天”或“夜晚”。' },
  legendFxEvidence: { ja: '色分けの表示中は、演出を出しません。「見せ方」で色分けをやめると見られます。', en: 'Staged scenes are hidden while evidence coloring is on. Turn coloring off under "Display" to see them.', zh: '考证色标显示期间不显示演出。请在“显示”中关闭色标后观看。' },
  legendFxMap: { ja: 'いまの地図の表示中は、演出を出しません。「見せ方」で地図を消すと見られます。', en: 'Staged scenes are hidden while the modern map is shown. Hide the map under "Display" to see them.', zh: '现代地图显示期间不显示演出。请在“显示”中关闭地图后观看。' },
  legendFxTown: { ja: '「町と武家屋敷」の表示を消しているので、演出を出しません。', en: 'Staged scenes are hidden because "Town & Samurai Lots" is turned off.', zh: '由于关闭了“城下町与武士宅邸”，不显示演出。' },
  legendFxFar: { ja: '遠すぎて演出が見えません。近くへ寄ってください。', en: 'Too far away to see the scene. Move closer.', zh: '距离太远，看不到演出。请靠近。' },
  guideSourcePrefix: { ja: '根拠: ', en: 'Sources (JA): ', zh: '参考资料（日文）：' },
  introName: { ja: '幕末の館林城と城下町', en: 'Tatebayashi Castle & Town (1848)', zh: '幕末的馆林城与城下町' },
  introTextFull: {
    ja: '2 枚の絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）を、いまの地図の位置に合わせて立体にした復元です。建物や名札を押すと、説明と「どこまでが資料か」が出ます。',
    en: 'A 3D reconstruction made by fitting two old maps (the Akimoto-period map of Tatebayashi Castle and the Kaei 1 (1848) map of the castle town) to their place on the modern map. Tap a building or a label to see its description and evidence level.',
    zh: '将《秋元时期馆林城图》《嘉永元年馆林城下町地图》两幅古地图与现今地图的位置对齐，再制作成3D复原。点击建筑或标注，可查看说明及考证依据。',
  },
  introTextShort: {
    ja: '2 枚の絵図から立体にした復元です。建物や名札を押すと、説明と「どこまでが資料か」が出ます。',
    en: 'A 3D reconstruction from two old maps. Tap a building or a label to see its description and evidence level.',
    zh: '依据两幅古地图制作的立体复原。点击建筑或标注可查看说明与考证依据。',
  },
  shareSend: { ja: 'ほかのアプリで送る', en: 'Share via app', zh: '通过其他应用分享' },
  shareCopy: { ja: 'もう一度写す', en: 'Copy again', zh: '再次复制' },
  shareCopied: {
    ja: 'この見え方のリンクを写しました。開くと、同じ場所・同じ向きで見えます。',
    en: 'Link to this view copied. Opening it shows the same place, facing the same way.',
    zh: '已复制当前视角链接。打开即可还原相同位置与朝向。',
  },
  shareManual: {
    ja: 'この見え方のリンクです。下の欄を選んで、写してください。',
    en: 'Select and copy the link below to share this exact viewpoint.',
    zh: '这是当前视角的链接。请选中下方文本框中的链接并复制。',
  },
  openInMaps: { ja: '今の場所をほかの地図で開く', en: 'Open this location in', zh: '在其他地图中打开此处' },
  openMapsShort: { ja: '地図で開く:', en: 'Maps:', zh: '用地图打开：' },
  navNorth: { ja: '北を上', en: 'North', zh: '北↑' },
  navFaceNorth: { ja: '北を向く', en: 'North', zh: '朝北' },
  navLeft: { ja: '左回り', en: 'Left', zh: '左转' },
  navRight: { ja: '右回り', en: 'Right', zh: '右转' },
  navUp: { ja: '上から', en: 'Tilt Up', zh: '俯视' },
  navDown: { ja: '横から', en: 'Tilt Dn', zh: '平视' },
  navLookUp: { ja: '上へ', en: 'Look Up', zh: '抬头' },
  navLookDown: { ja: '下へ', en: 'Look Dn', zh: '低头' },
  navIn: { ja: '寄る', en: 'Zoom +', zh: '拉近' },
  navOut: { ja: '離れる', en: 'Zoom −', zh: '拉远' },
  navHome: { ja: '全体', en: 'Reset', zh: '全景' },
  loadingInit: { ja: '読み込んでいます…', en: 'Loading…', zh: '正在加载…' },
  loadingManifest: { ja: '一覧を読み込んでいます…', en: 'Loading manifest…', zh: '正在加载清单…' },
  loadingOverview: { ja: '全域を読み込んでいます…', en: 'Loading overview model…', zh: '正在加载整个场景…' },
  loadingDetail: { ja: 'くわしい説明を読み込んでいます…', en: 'Loading details…', zh: '正在加载详细说明…' },
  toastOte: { ja: '大手門の前に立ちました', en: 'Standing in front of the Ote-mon gate', zh: '已到达大手门前' },
  toastWalkGround: {
    ja: '「歩く」に切り替えると、この高さで立ちます',
    en: 'Switch to Walk mode to view from this elevation',
    zh: '切换到“漫步”模式后，将站在这个高度。',
  },
  creditDem: { ja: '標高: ', en: 'Elevation: ', zh: '高程：' },
  creditMap: { ja: '地図: ', en: 'Map: ', zh: '地图：' },
  // Card labels
  cardNear: { ja: '近くで見る', en: 'Zoom In', zh: '近看' },
  cardStand: { ja: 'ここに立つ', en: 'Stand Here', zh: '站在这里' },
  cardFeedback: { ja: '情報を寄せる', en: 'Report / Info', zh: '提供线索' },
  cardEvidence: { ja: 'どこまでが資料か', en: 'Evidence Level', zh: '考证依据' },
  cardDims: { ja: '大きさなど', en: 'Dimensions & Attributes', zh: '尺寸等信息' },
  cardReadings: { ja: '絵図の字', en: 'Historical Map Inscriptions', zh: '古地图题记' },
  cardReadingsDiff: { ja: '絵図の字（書き方が違います）', en: 'Map Inscriptions (Variant Spellings)', zh: '古地图题记（写法有异）' },
  cardReadingsNote: {
    ja: 'すぐ近くにある、同じか、よく似た字をまとめています。',
    en: 'Identical or very similar inscriptions found close by are grouped here.',
    zh: '已合并附近相同或相近的题记。',
  },
  cardSect: { ja: '宗派（絵図の書き込み）', en: 'Sect (as written on the map)', zh: '宗派（古地图上的注记）' },
  cardNameAside: { ja: '名前の補い', en: 'About the name', zh: '名称补充' },
  cardJaName: { ja: '日本語の名', en: 'Japanese name', zh: '日文名' },
  cardRecord: { ja: 'くわしい記録', en: 'Detailed Record', zh: '详细记录' },
  cardSources: { ja: '根拠にした資料', en: 'Reference Sources (Japanese)', zh: '参考资料（日文原名）' },
  cardPlace: { ja: '場所', en: 'Location', zh: '位置' },
  cardTapped: { ja: 'たたいた所', en: 'Selected Point', zh: '点击位置' },
  cardLatLon: { ja: '緯度経度', en: 'Lat / Lon', zh: '经纬度' },
  cardOriginDist: { ja: '原点からの距離', en: 'Offset from Origin', zh: '距原点距离' },
  cardElev: { ja: '標高', en: 'Elevation', zh: '海拔' },
  cardPlacement: { ja: '場所', en: 'Placement', zh: '位置' },
  cardShapeHeight: { ja: '形・高さ', en: 'Form & Height', zh: '形态与高度' },
  cardHeight: { ja: '高さ', en: 'Height', zh: '高度' },
  cardLabelSub: { ja: '{kind}（絵図から読んだ字）', en: '{kind} (read from historical map)', zh: '{kind}（古地图题记）' },
  cardUnsure: {
    ja: '字がはっきりしないので、読みは確かではありません。',
    en: 'The inscription is faint; this reading is uncertain.',
    zh: '字迹模糊，释读尚不确定。',
  },
  cardLabelNote: {
    ja: '名札は、絵図に字が書いてある所に立てています。',
    en: 'Labels stand where the inscription appears on the historical map.',
    zh: '标注放在古地图上写有对应文字的位置。',
  },
  cardSourceNoteEn: {
    ja: '',
    en: 'Note: Detailed Japanese bibliographic citations and archival notes remain in Japanese.',
    zh: '注：详细文献出处与史料备注保留日文原文。',
  },
  // 部品の名（読み上げ）と、かざしたときの説明。index.html の data-i18n-aria・data-i18n-title
  ariaMode: { ja: '動かし方', en: 'How to move', zh: '移动方式' },
  ariaAbout: { ja: '説明', en: 'About this item', zh: '说明' },
  ariaCloseSpots: { ja: '見どころの一覧を閉じる', en: 'Close the list of highlights', zh: '关闭看点列表' },
  ariaFind: { ja: '名前で探す', en: 'Search by name', zh: '按名称搜索' },
  ariaClosePanel: { ja: '見せ方の板を閉じる', en: 'Close display options', zh: '关闭显示设置' },
  ariaPanelJump: { ja: '見せ方の欄へ移る', en: 'Jump to a section', zh: '跳转到相应栏目' },
  ariaSoundKinds: { ja: '鳴らす音', en: 'Sounds to play', zh: '播放的声音' },
  ariaBaseOpacity: { ja: 'いまの地図の濃さ', en: 'Opacity of the modern map', zh: '现代地图的不透明度' },
  ariaFeedback: { ja: '情報提供フォーム', en: 'Feedback form', zh: '线索提供表单' },
  ariaCloseFeedback: { ja: '情報提供フォームを閉じる', en: 'Close the feedback form', zh: '关闭线索提供表单' },
  ariaShareUrl: { ja: 'この見え方のリンク', en: 'Link to this view', zh: '当前视角的链接' },
  ariaCloseShare: { ja: '共有の板を閉じる', en: 'Close sharing', zh: '关闭分享面板' },
  ariaCloseHelp: { ja: '操作のしかたを閉じる', en: 'Close controls & help', zh: '关闭操作说明' },
  ariaLegendMode: { ja: '何の根拠を見るか', en: 'Which basis to show', zh: '显示哪一种依据' },
  ariaLegendClose: { ja: '色分けをやめる', en: 'Turn off evidence coloring', zh: '关闭考证色标' },
  ariaGuide: { ja: '見どころの説明', en: 'About this highlight', zh: '看点说明' },
  ariaCloseGuide: { ja: '見どころの説明を閉じる', en: 'Close this description', zh: '关闭看点说明' },
  ariaInfo: { ja: '選んだ物の説明', en: 'About the selected object', zh: '所选对象的说明' },
  ariaCloseInfo: { ja: '説明を閉じる', en: 'Close the description', zh: '关闭说明' },
  ariaStick: { ja: '歩く棒（上へ倒すと前へ、横へ倒すと向きを変える）', en: 'Walking stick control (push up to go forward, sideways to turn)', zh: '行走摇杆（向上推前进，向左右推转向）' },
  ariaNav: { ja: '視点の操作', en: 'View controls', zh: '视角操作' },
  tipGps: { ja: '現地で GPS＋コンパス連動', en: 'Follow GPS and compass on-site', zh: '在实地与GPS和指南针联动' },
  tipSound: { ja: '町の音を鳴らす・止める', en: 'Turn the sounds of the town on or off', zh: '播放或停止街巷环境声' },
  tipShare: { ja: 'この見え方のリンクを写す', en: 'Copy a link to this view', zh: '复制当前视角的链接' },
  tipNorth: { ja: '北を上にする', en: 'Turn north up', zh: '使北方朝上' },
  tipLeft: { ja: '左へ回す（Q）', en: 'Rotate left (Q)', zh: '向左旋转（Q）' },
  tipRight: { ja: '右へ回す（E）', en: 'Rotate right (E)', zh: '向右旋转（E）' },
  tipUp: { ja: '上から見る（R）', en: 'View from above (R)', zh: '从上方看（R）' },
  tipDown: { ja: '横から見る（F）', en: 'View from the side (F)', zh: '从侧面看（F）' },
  tipIn: { ja: '寄る（＋）', en: 'Move closer (+)', zh: '靠近（＋）' },
  tipOut: { ja: '離れる（−）', en: 'Move away (−)', zh: '远离（−）' },
  tipHome: { ja: '城と町の全体に戻る（Home）', en: 'Back to the whole castle and town (Home)', zh: '返回城与城下町全景（Home）' },
  tipSpeed: { ja: '歩く速さを変える', en: 'Change walking speed', zh: '改变行走速度' },
  infoAria: { ja: '{name}の説明', en: 'About {name}', zh: '{name}的说明' },
  findNone: { ja: 'その名は見つかりません。絵図にある名（町・寺社・門・藩士）だけを探せます。', en: 'No such name. You can search only for names on the historical maps (towns, temples, shrines, gates, retainers).', zh: '没有找到这个名称。只能搜索古地图上的名称（町名、寺社、门、藩士）。' },
  latLon: { ja: '北緯 {lat}°・東経 {lon}°', en: '{lat}° N, {lon}° E', zh: '北纬{lat}°，东经{lon}°' },
  hudTiles: { ja: '読み込んだ細かい升 {n}／{all} 枚', en: 'Detailed tiles loaded: {n} of {all}', zh: '已加载精细区块：{n}／{all}' },
  hudTilesLoading: { ja: '（読み込み中 {n}）', en: ' ({n} loading)', zh: '（正在加载 {n}）' },
  hudTilesTris: { ja: '・三角形 {n}', en: '; triangles: {n}', zh: '；三角形：{n}' },
  hudTilesOverview: { ja: '＋全体の粗い形 {n}', en: ' + overview {n}', zh: '＋整体粗略模型 {n}' },
  demShort: { ja: '国土地理院 標高タイル', en: 'GSI Japan elevation tiles', zh: '日本国土地理院高程瓦片' },
  baseCredit: { ja: '国土地理院（地理院タイル）', en: 'Geospatial Information Authority of Japan (GSI Tiles)', zh: '日本国土地理院（地理院瓦片）' },
  loadNoWebgl: { ja: 'この端末では、3D の絵を描けませんでした。ほかのブラウザ（Chrome・Edge・Safari・Firefox の新しい版）で開いてみてください。', en: 'This device could not draw the 3D view. Please try another browser (a recent version of Chrome, Edge, Safari or Firefox).', zh: '此设备无法绘制3D画面。请改用其他浏览器（新版Chrome、Edge、Safari或Firefox）。' },
  loadFailed: { ja: '読み込めませんでした。通信の状態を確かめて、もう一度開いてください。（{msg}）', en: 'Could not load the page. Please check your connection and open it again. ({msg})', zh: '加载失败。请检查网络连接后重新打开。（{msg}）' },
  // 全体の地図（画面の隅）
  miniWord: { ja: '地図', en: 'Map', zh: '地图' },
  miniFold: { ja: '全体の地図をたたむ', en: 'Hide the overview map', zh: '收起全景地图' },
  miniOpen: { ja: '全体の地図を開く', en: 'Show the overview map', zh: '打开全景地图' },
  miniGo: { ja: '押した所へ移る', en: 'Click to go there', zh: '点击前往该处' },
  miniAt: { ja: '全体の地図。{place}のあたりで、{dir}を向いています', en: 'Overview map. You are near {place}, facing {dir}', zh: '全景地图。当前在{place}附近，朝向{dir}' },
  miniFacing: { ja: '全体の地図。{dir}を向いています', en: 'Overview map. Facing {dir}', zh: '全景地图。朝向{dir}' },
  hudAround: { ja: '{name}のあたり', en: 'Near {name}', zh: '{name}附近' },
  hudWhole: { ja: '館林城と城下町の全体', en: 'Tatebayashi Castle & Castle Town', zh: '馆林城与城下町全景' },
  hudDist: { ja: '{d} m 離れて', en: '{d} m away', zh: '距离 {d} m' },
  hudEye: { ja: '目の高さ {h} m', en: 'Eye level {h} m', zh: '视线高度 {h} m' },
  hudElev: { ja: '標高 {z} m', en: 'Elev {z} m', zh: '海拔 {z} m' },
  // GPS + Compass UI
  gpsTitle: { ja: '現地モード（GPS＋コンパス）', en: 'On-Site Mode (GPS + Compass)', zh: '实地模式（GPS＋指南针）' },
  gpsConnecting: { ja: '現在地と方位を取得しています…', en: 'Acquiring GPS position and compass…', zh: '正在获取当前位置与方位…' },
  gpsActive: { ja: '現地連動中（精度 ±{acc} m・方位 {hdg}°）', en: 'Live on-site (±{acc} m · Heading {hdg}°)', zh: '实地联动中（精度±{acc} m，方位{hdg}°）' },
  gpsCompassOnly: { ja: 'コンパス連動中（方位 {hdg}°・現在視点で見回し）', en: 'Compass preview (Heading {hdg}° · Look around here)', zh: '指南针联动中（方位{hdg}°，以当前视角环视）' },
  gpsOutside: {
    ja: '現在地は館林城の範囲外です（館林城まで約 {km} km・{dir}）。現地に行くと自動でその場所へ移動します。',
    en: 'You are outside the Tatebayashi Castle area (the castle is about {km} km to the {dir}). When you are on-site, the view moves to where you are automatically.',
    zh: '当前位置在馆林城范围以外（距馆林城约{km} km，方向{dir}）。到达实地后，视角会自动移至所在位置。',
  },
  gpsUseCompassOnly: { ja: 'コンパスだけ試す', en: 'Try Compass Here', zh: '仅试用指南针' },
  gpsLockHeading: { ja: '方位連動', en: 'Compass', zh: '方位联动' },
  gpsStop: { ja: '終了', en: 'Stop', zh: '退出' },
  gpsUnsupported: {
    ja: 'このブラウザでは位置情報（GPS）を利用できません（HTTPS で開く必要があります）。',
    en: 'Geolocation is unavailable in this browser (HTTPS required).',
    zh: '当前浏览器无法使用 GPS 定位（需通过 HTTPS 访问）。',
  },
  gpsDenied: {
    ja: '位置情報または方位センサーの許可が得られませんでした。端末の設定をご確認ください。',
    en: 'Location or orientation sensor permission was denied. Check your device settings.',
    zh: '未获得定位或方位传感器的使用权限，请检查设备设置。',
  },
  // Feedback form UI
  fbTitle: { ja: '情報提供・ご意見フォーム', en: 'Submit Historical Info / Feedback', zh: '线索与意见反馈' },
  fbIntro: {
    ja: '「ここはおかしい」「この建物や通りの史料・写真がある」など、お気づきの点をお寄せください。現在の視点と画面の写しを一緒に送れます。',
    en: 'Spot an inaccuracy or have historical photos/documents to share? Your current viewpoint and a screenshot can be attached automatically.',
    zh: '如果发现复原中有疑问，或手头有相关建筑、街道的史料或照片，欢迎提供。您可一并发送当前视角和屏幕截图。',
  },
  fbCategory: { ja: '種別', en: 'Category', zh: '分类' },
  fbCatError: { ja: '間違い・違和感の指摘', en: 'Inaccuracy / looks wrong', zh: '指出错误或不自然之处' },
  fbCatSource: { ja: '史料・古写真・文献の提供', en: 'Historical source / photo', zh: '提供史料、旧照片或文献' },
  fbCatPlace: { ja: '建物・町・寺社の情報', en: 'Building / town / temple info', zh: '建筑、街区或寺社信息' },
  fbCatOther: { ja: 'その他・ご感想', en: 'Other / comments', zh: '其他意见' },
  fbContext: { ja: '送信される位置・対象', en: 'Captured Viewpoint & Target', zh: '随表单发送的位置与对象' },
  fbAttachShot: { ja: '現在の 3D 画面のスクリーンショットを添付する', en: 'Attach screenshot of current 3D view', zh: '附带当前 3D 画面截图' },
  fbComment: { ja: '内容（必須）', en: 'Details (required)', zh: '详细说明（必填）' },
  fbCommentPh: {
    ja: '例：この門の位置はもう少し西側ではないか／〇〇町には△△屋があった 等',
    en: 'e.g. "Shouldn\'t this gate be a little farther west?" / "There was a … shop in …-cho."',
    zh: '例如，这道门的位置是否应该再往西一点？又如某个町曾有某家店铺等。',
  },
  fbSource: { ja: '根拠資料・参考 URL（任意）', en: 'Reference / URL (optional)', zh: '依据文献或参考链接（选填）' },
  fbSourcePh: { ja: '書名・頁数・URL・言い伝え等', en: 'Book title, page, URL, oral tradition…', zh: '书名、页码、网址或地方传承等' },
  fbFiles: { ja: '追加画像・根拠文書（任意・最大 5 件・各 10 MB まで）', en: 'Extra images / PDFs / docs (optional, up to 5 files, 10 MB each)', zh: '补充图片或依据文档（选填，最多 5 个，单个不超过 10 MB）' },
  fbContact: { ja: 'お名前・連絡先（任意）', en: 'Name / Contact (optional)', zh: '姓名或联系方式（选填）' },
  fbContactPh: { ja: '確認が必要な場合のメールや SNS 等（公開されません）', en: 'Email or handle if we may follow up (kept private)', zh: '如需进一步联系可留邮箱或账号（不会公开）' },
  fbSubmit: { ja: '送信する', en: 'Submit', zh: '提交' },
  fbSending: { ja: '送信しています…', en: 'Sending…', zh: '正在提交…' },
  fbSuccess: {
    ja: '送信しました（受付番号: {id}）。お寄せいただいた情報は確認のうえ、今後の改訂の参考にさせていただきます。',
    en: 'Submitted (Ref: {id}). Thank you — we will review your submission for future updates.',
    zh: '提交成功（受理编号：{id}）。我们会核实您提供的信息，供今后修订时参考。',
  },
  fbErrComment: { ja: '内容を入力してください。', en: 'Please enter a description.', zh: '请填写详细说明。' },
  fbErrTurnstile: { ja: '認証チェックを完了してから送信してください。', en: 'Please complete the verification check first.', zh: '请先完成人机验证后再提交。' },
  fbErrNetwork: { ja: '送信に失敗しました（{msg}）。時間をおいてお試しください。', en: 'Submission failed ({msg}). Please try again later.', zh: '提交失败（{msg}），请稍后再试。' },
  fbOffline: {
    ja: 'ローカルファイル表示時は直接送信できません。公開版ページ（code4history.dev）からご利用ください。',
    en: 'Direct submission is not available when the page is opened as a local file. Please use the public page (code4history.dev).',
    zh: '通过本地文件打开时无法直接提交，请前往公开版页面（code4history.dev）。',
  },
};

export const SPOT_GROUP_I18N = {
  '城内': { en: 'Castle Grounds', zh: '城内' },
  '城下町': { en: 'Castle Town', zh: '城下町' },
  '寺社': { en: 'Temples & Shrines', zh: '寺社' },
  '伝説': { en: 'Legends', zh: '传说' },
  '城の中': { en: 'Life in the Castle', zh: '城中' },
  '城の仕事': { en: 'Work at the Castle', zh: '城中劳作' },
  '武家の家': { en: 'Samurai Households', zh: '武家宅邸' },
};

export const SPEED_I18N = {
  walk: { ja: '歩く', en: 'Walk', zh: '步行' },
  brisk: { ja: '早足', en: 'Brisk', zh: '快走' },
  run: { ja: '駆ける', en: 'Run', zh: '奔跑' },
};

export const LAYER_I18N = {
  terrain: { ja: '地面', en: 'Terrain', zh: '地面' },
  water: { ja: '水（堀・沼）', en: 'Water (Moats & Marsh)', zh: '水域（护城河、沼地）' },
  roads: { ja: '道', en: 'Roads', zh: '道路' },
  castle: { ja: '城の建物と塀', en: 'Castle Buildings & Walls', zh: '城郭建筑与围墙' },
  town: { ja: '町と武家屋敷', en: 'Town & Samurai Lots', zh: '城下町与武士宅邸' },
  annot: { ja: '注記', en: 'Annotations', zh: '注记' },
};

export const LABEL_GROUP_I18N = {
  castle: { ja: '城と郭・門', en: 'Castle, Baileys & Gates', zh: '城郭与城门' },
  place: { ja: '町の名・道の名', en: 'Towns & Streets', zh: '町名与道路名' },
  temple: { ja: '寺社', en: 'Temples & Shrines', zh: '寺社' },
  public: { ja: '役所・番所', en: 'Offices & Guardhouses', zh: '官署和岗亭' },
  house: { ja: '屋敷の種類', en: 'Lot Types', zh: '宅邸类型' },
  edo: { ja: '人の名・江戸期', en: 'Residents, Edo period', zh: '居住者·江户时期' },
  meiji: { ja: '人の名・明治初め', en: 'Residents, early Meiji', zh: '居住者·明治初年' },
  dimension: { ja: '寸法の書き込み', en: 'Map Dimensions', zh: '古图尺寸注记' },
  other: { ja: 'そのほかの字', en: 'Other Inscriptions', zh: '其他文字' },
  unread: { ja: '読めていない字', en: 'Unread Inscriptions', zh: '未确定释读' },
};

/** 選択肢の横の ⓘ を押すと開く説明（名札の切り替え）。 */
export const LABEL_GROUP_INFO = {
  edo: {
    ja: '江戸の終わりの住人です。武家は『館林市史』の「藩士住宅図面」に残る前の住人と『山田音羽子とお国替絵巻』、町家は嘉永元年（1848）の城下町の絵図によります。記録の無い屋敷と長屋には出ません。',
    en: 'People who lived here at the end of the Edo period. Samurai: earlier occupants recorded on the retainers’ house plans (History of Tatebayashi City) and the picture scroll by Yamada Otowako. Townspeople: the castle-town map of 1848. Lots and row houses without a record stay blank.',
    zh: '江户时代末期的居住者。武士依据《馆林市史》所载“藩士住宅图面”中的前任住户及《山田音羽子与国替绘卷》，町人依据嘉永元年（1848年）的城下町绘图。没有记录的宅邸和长屋不显示。',
  },
  meiji: {
    ja: '館林城絵図（秋元図）に書いてある、武家の住人です。明治 2 年（1869）より後の図とみられ、江戸期とは住む家が替わっている屋敷があります。',
    en: 'Samurai residents written on the Akimoto-period map of Tatebayashi Castle. The map is thought to date from after 1869, and some houses had changed hands since the Edo period.',
    zh: '馆林城绘图（秋元图）上书写的武士居住者。该图推测绘于明治二年（1869年）以后，部分宅邸的住户与江户时期不同。',
  },
};

export const EV_CLASS_I18N = {
  0: { ja: '根拠の記録なし', en: 'No recorded basis', zh: '无依据记录' },
  1: { ja: '絵図に描いてある', en: 'Drawn on historical map', zh: '见于古地图绘图' },
  2: { ja: '絵図の書き込み', en: 'Historical map note', zh: '古地图文字注记' },
  3: { ja: 'ジオラマ制作のときの調査図', en: 'Survey drawings for the diorama', zh: '沙盘模型制作时的调查图' },
  4: { ja: '館林の文献・資料', en: 'Tatebayashi historical records', zh: '馆林文献史料' },
  5: { ja: 'この復元での判断', en: 'Editorial judgment in this project', zh: '本项目复原判断' },
  6: { ja: 'ほかの資料からの推定', en: 'Estimated from comparative sources', zh: '依据其他资料推定' },
  7: { ja: '仮の値（資料なし）', en: 'Provisional value (no source)', zh: '暂定值（无史料）' },
  8: { ja: '自動で作った形（資料なし）', en: 'Procedural geometry (no source)', zh: '程序生成形态（无史料）' },
  9: { ja: 'いまの測量', en: 'Modern survey / DEM', zh: '现代测绘数据' },
};

export const EV_GROUP_I18N = {
  map: { ja: '絵図', en: 'Historical Map', zh: '古地图', longEn: 'From historical maps', longZh: '源自古地图' },
  sourced: { ja: '資料・推定', en: 'Sources & Est.', zh: '史料与推定', longEn: 'Historical sources & comparative estimates', longZh: '基于文献史料及比较推定' },
  provisional: { ja: '仮', en: 'Provisional', zh: '暂定', longEn: 'Provisional (no direct historical source)', longZh: '无直接史料，暂定制作' },
  modern: { ja: 'いまの測量', en: 'Modern Survey', zh: '现代测绘', longEn: 'Modern survey (elevation, etc.)', longZh: '现代测绘（高程等）' },
};

export const TYPE_I18N = {
  terrain: { en: 'Terrain', zh: '地面' },
  ground: { en: 'Ground', zh: '地面' },
  'ground.block': { en: 'City Block Ground', zh: '街区地面' },
  'ground.plaza': { en: 'Open Plaza', zh: '广场空地' },
  'ground.hatake': { en: 'Dry Field', zh: '旱田' },
  'ground.saien': { en: 'Kitchen Garden', zh: '菜园' },
  'ground.niwa': { en: 'Yard', zh: '庭院' },
  'ground.kusa': { en: 'Grassy Ground', zh: '草地' },
  'ground.keidai': { en: 'Temple / Shrine Precinct', zh: '寺社境内' },
  'ground.ta': { en: 'Rice Paddy', zh: '水田' },
  'ground.naegi': { en: 'Nursery Field', zh: '苗圃' },
  'tree.take': { en: 'Bamboo Grove', zh: '竹林' },
  'tree.yabu': { en: 'Thicket', zh: '灌木丛' },
  water: { en: 'Moat / Marsh', zh: '护城河、沼地' },
  rampart: { en: 'Earthen Rampart (Doi)', zh: '土垒' },
  rampart_gap: { en: 'Rampart Opening', zh: '土垒缺口' },
  wall: { en: 'Wall / Stonework', zh: '围墙、石垣' },
  'wall.dobei': { en: 'Earthen Plaster Wall', zh: '土墙' },
  'wall.ishigaki': { en: 'Stone Retaining Wall', zh: '石垣' },
  'wall.saku': { en: 'Wooden Palisade / Fence', zh: '木栅栏' },
  'wall.planting': { en: 'Rampart Hedge', zh: '土垒绿篱' },
  'wall.unknown': { en: 'Wall (type provisional)', zh: '围墙（类型未定）' },
  bridge: { en: 'Bridge', zh: '桥' },
  'bridge.wooden': { en: 'Wooden Bridge', zh: '木桥' },
  'bridge.earthen': { en: 'Earthen Causeway', zh: '土桥' },
  'bridge.abutment': { en: 'Bridge Abutment', zh: '桥台' },
  'bridge.unknown': { en: 'Bridge (type provisional)', zh: '桥（类型未定）' },
  road: { en: 'Road', zh: '道路' },
  road_surface: { en: 'Road', zh: '道路' },
  gate: { en: 'Gate', zh: '门' },
  'gate.yaguramon': { en: 'Yaguramon (Turret Gate)', zh: '橹门' },
  'gate.yakuimon': { en: 'Yakuimon Gate', zh: '药医门' },
  'gate.kabukimon': { en: 'Kabukimon (Crossbeam Gate)', zh: '冠木门（横梁门）' },
  'gate.munemon': { en: 'Munemon Gate', zh: '栋门' },
  'gate.kido': { en: 'Kido (Town Barrier Gate)', zh: '木户门（街区关门）' },
  'gate.torii': { en: 'Torii Gate', zh: '鸟居' },
  'gate.nagayamon': { en: 'Nagayamon (Gatehouse)', zh: '长屋门' },
  'gate.heijumon': { en: 'Heijumon Gate', zh: '围墙门' },
  'gate.unknown': { en: 'Gate (form provisional)', zh: '门（形式未定）' },
  turret: { en: 'Turret (Yagura)', zh: '橹楼' },
  'turret.niju': { en: 'Two-Story Turret', zh: '二重橹' },
  'turret.taiko': { en: 'Drum Turret', zh: '太鼓橹' },
  'turret.monomi': { en: 'Watchtower Turret', zh: '瞭望橹楼' },
  'turret.unknown': { en: 'Turret (type provisional)', zh: '橹楼（类型未定）' },
  building: { en: 'Building', zh: '建筑' },
  'building.dozo': { en: 'Earthen Storehouse (Dozo)', zh: '土墙仓房' },
  'building.bansho': { en: 'Guardhouse (Bansho)', zh: '岗亭' },
  'building.bansho_plan': { en: 'Guardhouse (from floor plan)', zh: '岗亭（依据平面图）' },
  'building.yakusho': { en: 'Domain Office', zh: '藩厅（官署）' },
  'building.koshikake': { en: 'Waiting Bench Pavilion', zh: '候待亭' },
  'building.shrine': { en: 'Shrine', zh: '神社' },
  'building.hokora': { en: 'Small Wayside Shrine', zh: '小祠' },
  'building.shaden': { en: 'Shrine Hall', zh: '社殿' },
  'building.goten_plan': { en: 'Palace / Office (from floor plan)', zh: '御殿、官署（依据平面图）' },
  'building.nagaya': { en: 'Row House (Nagaya)', zh: '长屋（连排住宅）' },
  'building.samurai_house': { en: 'Samurai Residence', zh: '武士住宅' },
  'building.generic': { en: 'Building', zh: '建筑' },
  'building.hinomi': { en: 'Fire Watchtower', zh: '火警瞭望台' },
  'building.kosatsu': { en: 'Official Noticeboard (Kosatsuba)', zh: '高札场' },
  'building.unknown': { en: 'Building (type provisional)', zh: '建筑（类型未定）' },
  temple: { en: 'Temple Building', zh: '寺院建筑' },
  'temple.zendoji': { en: 'Temple Building', zh: '寺院建筑' },
  'temple.edo': { en: 'Temple / Shrine Building', zh: '寺社建筑' },
  'temple.sando': { en: 'Shrine / Temple Approach', zh: '参道' },
  'temple.sekizo': { en: 'Stone Monument', zh: '石造物' },
  'grave.bochi': { en: 'Graveyard', zh: '墓地' },
  'grave.sakakibara': { en: 'Grave Site', zh: '墓所' },
  grave: { en: 'Grave Site', zh: '墓所' },
  lot: { en: 'Lot', zh: '宅地' },
  'lot.machiya': { en: 'Townhouse (Machiya)', zh: '町家（街区民居）' },
  'lot.samurai': { en: 'Samurai Estate', zh: '武士宅邸' },
  'lot.temple': { en: 'Temple / Shrine Precinct', zh: '寺社境内' },
  'lot.facility': { en: 'Domain Facility Lot', zh: '官署与设施用地' },
  'lot.field': { en: 'Farmland', zh: '农田' },
  'lot.unknown': { en: 'Lot (use provisional)', zh: '用地（用途未定）' },
  'prop.well': { en: 'Well', zh: '水井' },
  'prop.ishidan': { en: 'Stone Steps', zh: '石阶' },
  'prop.pine': { en: 'Pine Tree', zh: '松树' },
  'prop.sugi': { en: 'Cedar Tree', zh: '杉树' },
  'building.komewatashi': { en: 'Rice Stipend Office', zh: '廪米发放处' },
  'building.itegoya': { en: 'Shooting Shed', zh: '射击小屋' },
  'prop.azuchi': { en: 'Archery Butt', zh: '弓箭靶场' },
  'prop.teppo_azuchi': { en: 'Musket Target Bank', zh: '火枪靶土堤' },
  'building.ensho_koya': { en: 'Gunpowder Workshop', zh: '火药调配所' },
  'building.bannin': { en: "Watchman's Hut", zh: '看守小屋' },
  'building.umaya': { en: 'Stable', zh: '马厩' },
  'building.oumaya': { en: 'Domain stables', zh: '御马厩' },
  'building.norimonobeya': { en: 'Palanquin House', zh: '轿舆房' },
  'building.yumimi': { en: 'Archery Viewing Pavilion', zh: '观射亭' },
  'gate.suimon': { en: 'Water Gate', zh: '水门' },
  'prop.funatsuki': { en: 'Boat Landing', zh: '码头' },
  'gate.karamon': { en: 'Karamon Gate', zh: '唐门' },
  'building.nagaya_ninomaru': { en: 'Row House (Nagaya)', zh: '长屋（连排住宅）' },
  'tree.kodachi': { en: 'Trees', zh: '树丛' },
  prop: { en: 'Small Feature', zh: '小型构件' },
  tree: { en: 'Tree', zh: '树木' },
  label: { en: 'Label', zh: '标注' },
};

export const GROUND_I18N = {
  ground_soil: { en: 'Ground', zh: '地面' },
  ground_grass: { en: 'Grassland', zh: '草地' },
  rampart_grass: { en: 'Earthen Rampart (Grass)', zh: '土垒（草坡）' },
  road_soil: { en: 'Road', zh: '道路' },
  plaza_soil: { en: 'Open Plaza', zh: '空地' },
  moat_bed: { en: 'Moat / Marsh Bed', zh: '护城河与沼地底部' },
  block_town: { en: 'Townhouse Block', zh: '民居街区（町家）' },
  block_jisha: { en: 'Temple / Shrine Grounds', zh: '寺社用地' },
  block_goyochi: { en: 'Domain Reserve Land', zh: '藩用地' },
  block_plain: { en: 'Block Ground', zh: '街区地面' },
  shirasu: { en: 'White Sand Yard (Shirasu)', zh: '白洲（铺白砂的庭院）' },
  water: { en: 'Water Surface', zh: '水面' },
  field_soil: { en: 'Dry Field', zh: '旱田' },
  paddy_soil: { en: 'Rice Paddy', zh: '水田' },
};

/** 名称を現在言語向けに整形する（主要地名辞書にあれば対訳を付与）。 */
export function localizeName(jaName, lang = currentLang) {
  if (lang === 'ja' || !jaName) return jaName;
  const s = String(jaName);
  const direct = PLACE_NAMES_I18N[s] || EXTRA_LABEL_I18N[s];
  if (direct && direct[lang]) return `${direct[lang]} (${s})`;
  // 部分一致（例: "法輪寺 本堂" など）
  for (const [k, v] of Object.entries(PLACE_NAMES_I18N)) {
    if (s.startsWith(`${k} `) && v[lang]) {
      const rest = s.slice(k.length + 1);
      const sub = PART_NAMES_I18N[rest]?.[lang];
      return sub ? `${v[lang]} — ${sub} (${s})` : `${v[lang]} (${s})`;
    }
  }
  return s;
}

/** 見出しから外した中身のうち、決まった言い回し。名の部分は PLACE_NAMES_I18N などで引く（引けなければ日本語のまま）。 */
const ASIDE_I18N = {
  '推定': { en: 'conjectural', zh: '推定' },
  '形は推定': { en: 'form is conjectural', zh: '形制为推定' },
  '位置は推定': { en: 'location is conjectural', zh: '位置为推定' },
  '位置はおおよそ': { en: 'location is approximate', zh: '位置为大致范围' },
  '名は読み切れない': { en: 'the name could not be read in full', zh: '名称无法完全辨读' },
  'のちに観性寺へ移築': { en: 'later moved to Kansho-ji', zh: '后迁建至观性寺' },
  '嘉永 6 年築': { en: 'built in 1853 (Kaei 6)', zh: '嘉永6年（1853年）建' },
  '鐘楼': { en: 'bell tower', zh: '钟楼' },
  '拝殿・本殿': { en: 'worship hall and main sanctuary', zh: '拜殿・本殿' },
  '藩庁': { en: 'domain administration office', zh: '藩厅' },
  '藩主の住居': { en: 'the lord’s residence', zh: '藩主的住居' },
  '藩の役所': { en: 'domain office', zh: '藩的官署' },
  '本丸': { en: 'main bailey', zh: '本丸' },
};

/** 外した中身（aside）を、いまの言語にする。訳が引ける部分だけ訳し、引けない部分は日本語のまま。 */
export function localizeAside(aside, lang = currentLang) {
  if (lang === 'ja' || !aside) return aside || '';
  const one = (seg) => ASIDE_I18N[seg]?.[lang] || EXTRA_LABEL_I18N[seg]?.[lang] || PLACE_NAMES_I18N[seg]?.[lang] || null;
  const whole = one(aside);
  if (whole) return whole;
  return aside.split('・').map((seg) => one(seg.trim()) || seg).join(lang === 'en' ? '; ' : '・');
}

/**
 * 見出しに出す名を、いまの言語で作る（かっこ書きを外した名と、外した中身）。見出しを出す所は、必ずこれを通す。
 * @returns {{title: string, aside: string, ja: string, translated: boolean}} ja: かっこを外した日本語の名
 */
export function localizeHeadline(jaName, lang = currentLang) {
  const h = headline(jaName);
  if (lang === 'ja' || !jaName) return { title: h.title, aside: h.aside, ja: h.title, translated: false };
  const raw = String(jaName);
  const exact = !HEADLINE_OVERRIDES[raw] && (EXTRA_LABEL_I18N[raw]?.[lang] || PLACE_NAMES_I18N[raw]?.[lang]);
  if (exact) {
    const e = headline(exact);
    return { title: e.title, aside: e.aside, ja: h.title, translated: true };
  }
  let tr = localizeLabel(h.title, lang);
  if (tr === h.title) {
    const n = localizeName(h.title, lang);
    tr = n.endsWith(` (${h.title})`) ? n.slice(0, -(h.title.length + 3)) : n; // 日本語の原名を添える書き方は、外す（原名は「日本語の名」の行に出す）
  }
  const translated = tr !== h.title;
  const e = translated ? headline(tr) : { title: h.title, aside: '' };
  const aside = [e.aside, localizeAside(h.aside, lang)].filter(Boolean).join(lang === 'en' ? '; ' : '・');
  return { title: e.title, aside, ja: h.title, translated };
}

/** 3D 浮遊名札向けの簡潔な対訳（括弧の日本語重複を付けず、画面上で重なりにくくする）。 */
export function localizeLabel(jaText, lang = currentLang) {
  if (lang === 'ja' || !jaText) return jaText;
  const raw = String(jaText);
  const direct = EXTRA_LABEL_I18N[raw]?.[lang] || PLACE_NAMES_I18N[raw]?.[lang];
  if (direct) return direct;

  // 末尾の注記（（推定）・（位置は推定）・（形は推定）・（？））を剥がして辞書引き
  const suffixRules = [
    ['（位置は推定）', { en: ' (est.)', zh: '（推定）' }],
    ['（形は推定）', { en: ' (est.)', zh: '（推定）' }],
    ['（推定）', { en: ' (est.)', zh: '（推定）' }],
    ['（？）', { en: ' (?)', zh: '（？）' }],
  ];
  for (const [suf, trSuf] of suffixRules) {
    if (raw.endsWith(suf)) {
      const base = raw.slice(0, -suf.length);
      const baseTr = EXTRA_LABEL_I18N[base]?.[lang] || PLACE_NAMES_I18N[base]?.[lang];
      if (baseTr) return `${baseTr}${trSuf[lang]}`;
    }
  }

  // スペース区切り（例: "法輪寺 本堂" / "〇〇 鳥居"）
  const sp = raw.indexOf(' ');
  if (sp > 0) {
    const head = raw.slice(0, sp);
    const tail = raw.slice(sp + 1);
    const hTr = EXTRA_LABEL_I18N[head]?.[lang] || PLACE_NAMES_I18N[head]?.[lang];
    const tTr = PART_NAMES_I18N[tail]?.[lang] || EXTRA_LABEL_I18N[tail]?.[lang];
    if (hTr && tTr) return lang === 'zh' ? `${hTr}${tTr}` : `${hTr} ${tTr}`;
  }
  return raw;
}

const PART_NAMES_I18N = {
  '本堂': { en: 'Main Hall', zh: '本堂' },
  '山門': { en: 'Main Gate', zh: '山门' },
  '鐘楼': { en: 'Bell Tower', zh: '钟楼' },
  '庫裡': { en: 'Monastic Quarters', zh: '库里' },
  '不動堂': { en: 'Fudo Hall', zh: '不动堂' },
  '弁天堂': { en: 'Benten Hall', zh: '弁天堂' },
  '薬師堂': { en: 'Yakushi Hall', zh: '药师堂' },
  '本殿': { en: 'Main Sanctuary', zh: '本殿' },
  '拝殿': { en: 'Worship Hall', zh: '拜殿' },
  '鳥居': { en: 'Torii Gate', zh: '鸟居' },
  '番所': { en: 'Guardhouse', zh: '岗亭' },
  '木戸守長屋': { en: 'Gatekeepers’ Row House', zh: '守门人长屋' },
};

export function localizeSpot(spot, lang = currentLang) {
  if (!spot) return { name: '', aside: '', text: '' };
  if (lang === 'ja') {
    const h = headline(spot.name);
    return { name: h.title, aside: h.aside, text: spot.text || '',  };
  }
  const tr = SPOT_I18N[spot.id]?.[lang];
  const h = tr?.name ? headline(tr.name) : localizeHeadline(spot.name, lang); // 訳の名のかっこ書きも外す（中身は aside へ）
  return { name: h.title, aside: h.aside, text: tr?.text || spot.text,  };
}

export function localizePlaceNote(key, jaText, lang = currentLang) {
  if (lang === 'ja' || !key) return jaText;
  return PLACE_NOTE_I18N[key]?.[lang] || jaText;
}

export function localizeType(type, jaFallback, lang = currentLang) {
  if (lang === 'ja') return jaFallback;
  let k = String(type || '');
  for (;;) {
    if (TYPE_I18N[k]?.[lang]) return TYPE_I18N[k][lang];
    if (!k.includes('.')) return lang === 'en' ? 'Feature' : '对象';
    k = k.slice(0, k.lastIndexOf('.'));
  }
}

/** 根拠レベル 1 文サマリー（英語・中国語）。日本語は既存の describe.js を使う。 */
export function localizedBasisSentence(planGroup, formGroup, type, lang = currentLang) {
  if (lang === 'ja') return null;
  const t0 = String(type || '');
  if (t0 === 'terrain') {
    return lang === 'en'
      ? 'Base elevation comes from modern GSI DEM data, with moats and ramparts added from historical maps.'
      : '基础高程源自现代国土地理院高程数据，护城河与土垒依据古地图复原。';
  }
  if (t0 === 'lot.field' || t0 === 'lot.unknown' || (t0.startsWith('lot') && !formGroup)) {
    return lang === 'en'
      ? (planGroup === 'map' ? 'Placement and boundary are traced from historical maps. No building is placed.' : 'No building is placed on this lot.')
      : (planGroup === 'map' ? '位置与边界依据古地图描绘，未配置建筑。' : '此地块未配置建筑。');
  }
  const pEn = {
    map: 'Placement is traced from historical maps',
    sourced: 'Placement is estimated from historical records',
    provisional: 'Placement is provisional',
    modern: 'Placement uses modern survey data',
  }[planGroup] || 'Placement is provisional';
  const fEn = {
    map: 'and dimensions/form come from historical map inscriptions.',
    sourced: 'while height and form are reconstructed from documentary and comparative sources.',
    provisional: 'while height and roof form are provisional (no direct historical record).',
    modern: 'while elevation uses modern survey data.',
  }[formGroup] || 'while form is provisional.';
  const pZh = {
    map: '位置与平面依据古地图描绘',
    sourced: '位置依据文献史料推定',
    provisional: '位置为暂定推测',
    modern: '位置依据现代测绘数据',
  }[planGroup] || '位置为暂定推测';
  const fZh = {
    map: '，尺寸与形态亦源自古地图注记。',
    sourced: '，高度与形态结合文献及同类实例复原。',
    provisional: '，高度与屋顶形态因缺乏直接史料而暂定制作。',
    modern: '，高程采用现代测绘数据。',
  }[formGroup] || '，形态为暂定制作。';
  return lang === 'en' ? `${pEn}, ${fEn}` : `${pZh}${fZh}`;
}

export function compassDir(deg, lang = currentLang) {
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  const arr = {
    ja: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    zh: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'],
  }[lang] || ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return arr[idx];
}
