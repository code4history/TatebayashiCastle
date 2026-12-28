// 多言語対応（日本語・English・中文）。three.js に頼らない（node でもそのまま読める）。
// 対象範囲: UI・見どころ名称/説明・物の分類名・データの根拠レベルの説明・主要地名。
// 根拠資料（書誌・頁・絵図の字の原本）は日本語のまま残す。
import { SPOT_I18N, PLACE_NAMES_I18N, PLACE_NOTE_I18N } from './spots_i18n.js';
import { EXTRA_LABEL_I18N } from './labels_i18n.js';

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
  versionBadge: { ja: 'v2', en: 'v2', zh: 'v2' },
  pageTitle: { ja: '館林の復元 3D（v2）', en: 'Tatebayashi Castle 3D Reconstruction (v2)', zh: '馆林城 3D 复原（v2）' },
  canvasAria: {
    ja: '館林の復元 3D の絵。矢印のキーで動かし、クリックで説明を出す',
    en: '3D reconstruction of Tatebayashi Castle. Use arrow keys to move and click to inspect.',
    zh: '馆林城 3D 复原场景。使用方向键移动，点击查看说明。',
  },
  btnSpots: { ja: '見どころ', en: 'Highlights', zh: '看点' },
  btnOrbit: { ja: '眺める', en: 'Orbit', zh: '俯瞰' },
  btnWalk: { ja: '歩く', en: 'Walk', zh: '漫步' },
  btnGps: { ja: '現地', en: 'On-Site', zh: '实地' },
  btnPanel: { ja: '見せ方', en: 'Display', zh: '显示' },
  btnFeedback: { ja: '情報提供', en: 'Feedback', zh: '提供线索' },
  btnShare: { ja: '共有', en: 'Share', zh: '分享' },
  btnHelp: { ja: '？', en: '?', zh: '？' },
  helpTitle: { ja: '操作のしかた', en: 'Controls & Help', zh: '操作说明' },
  spotsTitle: { ja: '見どころへ飛ぶ', en: 'Jump to Highlights', zh: '前往看点' },
  findPlaceholder: {
    ja: '名前で探す（町・寺社・門・藩士の名）',
    en: 'Search by name (towns, gates, temples, residents)',
    zh: '按名称搜索（町名、城门、寺社、藩士名）',
  },
  panelTitle: { ja: '見せ方', en: 'Display Options', zh: '显示设置' },
  jumpColor: { ja: '色分け', en: 'Evidence', zh: '考证色标' },
  jumpLabel: { ja: '名札', en: 'Labels', zh: '标注' },
  jumpBase: { ja: 'いまの地図', en: 'Modern Map', zh: '现代地图' },
  jumpMore: { ja: 'そのほか', en: 'More', zh: '其他' },
  secLight: { ja: '通りの光', en: 'Lighting', zh: '场景光线' },
  lightDay: { ja: '昼', en: 'Day', zh: '白天' },
  lightNight: { ja: '夜', en: 'Night', zh: '夜晚' },
  lightPlain: { ja: '演出なし', en: 'Plain', zh: '无特效' },
  lightNote: {
    ja: '暖簾の絵や文字・灯り・荷姿は想像で補っています。町家を選ぶと、商いの根拠を読めます。町を歩く人・働く人・遊ぶ子どもも演出です（人数・役柄・男女・着物・動きに、資料の裏づけはありません）。色分けと地図の表示中、「演出なし」では、演出を外します。',
    en: 'Shop curtains, lanterns, and wares are conjectural visual cues. Select a townhouse to inspect its historical basis. The people walking, working, and playing in the town are also staged: their numbers, roles, gender, clothing, and movements are not based on historical records. Effects are hidden in Plain mode and during evidence coloring or modern map overlay.',
    zh: '暖帘图案、灯笼与货物为推测表现。点击町家可查看商业考证依据。街上行走、劳作、玩耍的人物同样是演出（人数、身份、性别、服饰与动作均无史料依据）。选择“无特效”，或开启考证色标、现代地图叠加时，将关闭这些特效。',
  },
  secEvidence: { ja: 'どこまでが資料か（色分け）', en: 'Evidence Level (Color Coding)', zh: '考证依据分级（色标）' },
  colorNormal: { ja: '色分けしない', en: 'Natural colors', zh: '不着色（自然色）' },
  colorPlan: { ja: '場所を、何から決めたか', en: 'Basis for placement & footprint', zh: '位置与平面的依据' },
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
    zh: '仅在开启叠加时从日本国土地理院服务器加载地图瓦片。',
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
    ja: '幕末（嘉永元年・1848 年）の館林城と城下町を、2 枚の絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）と文献から起こした復元です。模型データ（GLB・テクスチャ）は CC0 1.0 で公開しています。描画に three.js（MIT ライセンス）を使っています。',
    en: 'A 3D reconstruction of late-Edo Tatebayashi Castle and castle town (1848 / Kaei 1), built from two historical maps and documentary sources. 3D meshes (GLB) and procedural textures are released under CC0 1.0. Rendered with three.js (MIT License).',
    zh: '基于两幅江户后期古地图与文献复原的幕末（嘉永元年・1848年）馆林城及城下町 3D 模型。GLB 模型与程序生成贴图以 CC0 1.0 公开发布。使用 three.js（MIT 许可）渲染。',
  },
  cc0Link: { ja: 'CC0 データ・変更履歴（GitHub）', en: 'CC0 Open Data & Changelog (GitHub)', zh: 'CC0 开放数据与更新日志（GitHub）' },
  legendTitle: { ja: 'どこまでが資料か', en: 'Evidence Level', zh: '考证依据' },
  legendPlan: { ja: '場所', en: 'Placement', zh: '位置' },
  legendForm: { ja: '高さと屋根', en: 'Height & Roof', zh: '高度与屋顶' },
  guideStart: { ja: '見どころをめぐる', en: 'Start Tour', zh: '开始导览' },
  guidePrev: { ja: '◀ 前へ', en: '◀ Prev', zh: '◀ 上一个' },
  guideNext: { ja: '次へ ▶', en: 'Next ▶', zh: '下一个 ▶' },
  guideStand: { ja: '立って見る', en: 'Street View', zh: '实地视角' },
  guideOrbit: { ja: '上から見る', en: 'Bird’s-Eye', zh: '俯瞰视角' },
  guideSourcePrefix: { ja: '根拠: ', en: 'Sources (JA): ', zh: '参考资料（日文）：' },
  introName: { ja: '幕末の館林城と城下町', en: 'Tatebayashi Castle & Town (1848)', zh: '幕末馆林城与城下町（1848）' },
  introTextFull: {
    ja: '2 枚の絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）を、いまの地図の位置に合わせて立体にした復元です。建物や名札を押すと、説明と「どこまでが資料か」が出ます。',
    en: 'A 3D reconstruction of late-Edo Tatebayashi (1848) georeferenced to modern maps from two historical plans. Click any building or label to inspect its description and evidence level.',
    zh: '将两幅江户后期古地图配准到现代地图后生成的立体复原。点击任意建筑或标注可查看说明与考证依据分级。',
  },
  introTextShort: {
    ja: '2 枚の絵図から立体にした復元です。建物や名札を押すと、説明と「どこまでが資料か」が出ます。',
    en: '3D reconstruction from two 1848 historical maps. Tap any building or label to see its evidence level.',
    zh: '依据两幅古地图制作的立体复原。点击建筑或标注可查看说明与考证依据。',
  },
  shareSend: { ja: 'ほかのアプリで送る', en: 'Share via app', zh: '通过其他应用分享' },
  shareCopy: { ja: 'もう一度写す', en: 'Copy again', zh: '再次复制' },
  shareCopied: {
    ja: 'この見え方のリンクを写しました。開くと、同じ場所・同じ向きで見えます。',
    en: 'Link copied. Opening it restores this exact viewpoint and settings.',
    zh: '已复制当前视角链接。打开即可还原相同位置与朝向。',
  },
  shareManual: {
    ja: 'この見え方のリンクです。下の欄を選んで、写してください。',
    en: 'Select and copy the link below to share this exact viewpoint.',
    zh: '请选中下方链接进行复制，以分享当前视角。',
  },
  openInMaps: { ja: '今の場所をほかの地図で開く', en: 'Open this location in', zh: '在其他地图中打开此处' },
  openMapsShort: { ja: '地図で開く:', en: 'Maps:', zh: '地图:' },
  navNorth: { ja: '北を上', en: 'North', zh: '指北' },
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
  loadingOverview: { ja: '全域を読み込んでいます…', en: 'Loading overview model…', zh: '正在加载全域模型…' },
  loadingDetail: { ja: 'くわしい説明を読み込んでいます…', en: 'Loading details…', zh: '正在加载详细说明…' },
  toastOte: { ja: '大手門の前に立ちました', en: 'Standing in front of Otemon Gate', zh: '已站立于大手门前' },
  toastWalkGround: {
    ja: '「歩く」に切り替えると、この高さで立ちます',
    en: 'Switch to Walk mode to view from this elevation',
    zh: '切换到“漫步”模式后将按此高度观看',
  },
  creditDem: { ja: '標高: ', en: 'Elevation: ', zh: '高程：' },
  creditMap: { ja: '地図: ', en: 'Map: ', zh: '地图：' },
  // Card labels
  cardNear: { ja: '近くで見る', en: 'Zoom In', zh: '近看' },
  cardStand: { ja: 'ここに立つ', en: 'Stand Here', zh: '站在这里' },
  cardFeedback: { ja: '情報を寄せる', en: 'Report / Info', zh: '提供线索' },
  cardEvidence: { ja: 'どこまでが資料か', en: 'Evidence Level', zh: '考证依据' },
  cardDims: { ja: '大きさなど', en: 'Dimensions & Attributes', zh: '尺寸与属性' },
  cardReadings: { ja: '絵図の字', en: 'Historical Map Inscriptions', zh: '古地图题记' },
  cardReadingsDiff: { ja: '絵図の字（書き方が違います）', en: 'Map Inscriptions (Variant Spellings)', zh: '古地图题记（写法有异）' },
  cardReadingsNote: {
    ja: 'すぐ近くにある、同じか、よく似た字をまとめています。',
    en: 'Grouped nearby identical or closely matching inscriptions.',
    zh: '已合并附近相同或相近的题记。',
  },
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
    zh: '标注立于古地图题记所在位置。',
  },
  cardSourceNoteEn: {
    ja: '',
    en: 'Note: Detailed Japanese bibliographic citations and archival notes remain in Japanese.',
    zh: '注：详细文献出处与史料备注保留日文原文。',
  },
  hudAround: { ja: '{name}のあたり', en: 'Near {name}', zh: '{name}附近' },
  hudWhole: { ja: '館林城と城下町の全体', en: 'Tatebayashi Castle & Castle Town', zh: '馆林城与城下町全景' },
  hudDist: { ja: '{d} m 離れて', en: '{d} m away', zh: '距离 {d} m' },
  hudEye: { ja: '目の高さ {h} m', en: 'Eye level {h} m', zh: '视线高度 {h} m' },
  hudElev: { ja: '標高 {z} m', en: 'Elev {z} m', zh: '海拔 {z} m' },
  // GPS + Compass UI
  gpsTitle: { ja: '現地モード（GPS＋コンパス）', en: 'On-Site Mode (GPS + Compass)', zh: '实地模式（GPS + 指南针）' },
  gpsConnecting: { ja: '現在地と方位を取得しています…', en: 'Acquiring GPS position and compass…', zh: '正在获取当前位置与方位…' },
  gpsActive: { ja: '現地連動中（精度 ±{acc} m・方位 {hdg}°）', en: 'Live on-site (±{acc} m · Heading {hdg}°)', zh: '实地联动中（精度 ±{acc} m · 方位 {hdg}°）' },
  gpsCompassOnly: { ja: 'コンパス連動中（方位 {hdg}°・現在視点で見回し）', en: 'Compass preview (Heading {hdg}° · Look around here)', zh: '指南针预览（方位 {hdg}° · 原地环视）' },
  gpsOutside: {
    ja: '現在地は館林城の範囲外です（館林城まで約 {km} km・{dir}）。現地に行くと自動でその場所へ移動します。',
    en: 'You are outside Tatebayashi Castle (~{km} km {dir} from castle center). On-site, the view follows your GPS automatically.',
    zh: '当前位置在馆林城范围外（距馆林城约 {km} km・{dir}）。到达实地后将自动跟随 GPS 移动。',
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
    zh: '未获得位置或方向传感器权限，请检查设备设置。',
  },
  // Feedback form UI
  fbTitle: { ja: '情報提供・ご意見フォーム', en: 'Submit Historical Info / Feedback', zh: '提供线索与纠错反馈' },
  fbIntro: {
    ja: '「ここはおかしい」「この建物や通りの史料・写真がある」など、お気づきの点をお寄せください。現在の視点と画面の写しを一緒に送れます。',
    en: 'Spot an inaccuracy or have historical photos/documents to share? Your current viewpoint and a screenshot can be attached automatically.',
    zh: '如发现复原中的疑问，或持有相关史料、旧照片，欢迎反馈。可自动附带当前视角坐标与画面截图。',
  },
  fbCategory: { ja: '種別', en: 'Category', zh: '分类' },
  fbCatError: { ja: '間違い・違和感の指摘', en: 'Inaccuracy / looks wrong', zh: '错误或违和感指出' },
  fbCatSource: { ja: '史料・古写真・文献の提供', en: 'Historical source / photo', zh: '提供史料/旧照片/文献' },
  fbCatPlace: { ja: '建物・町・寺社の情報', en: 'Building / town / temple info', zh: '建筑/町/寺社信息' },
  fbCatOther: { ja: 'その他・ご感想', en: 'Other / comments', zh: '其他意见' },
  fbContext: { ja: '送信される位置・対象', en: 'Captured Viewpoint & Target', zh: '附带的视角与对象' },
  fbAttachShot: { ja: '現在の 3D 画面のスクリーンショットを添付する', en: 'Attach screenshot of current 3D view', zh: '附带当前 3D 画面截图' },
  fbComment: { ja: '内容（必須）', en: 'Details (required)', zh: '详细说明（必填）' },
  fbCommentPh: {
    ja: '例：この門の位置はもう少し西側ではないか／〇〇町には△△屋があった 等',
    en: 'Describe what looks off or what historical details you can share…',
    zh: '例如：此城门位置是否偏西 / 某町曾有某商号等…',
  },
  fbSource: { ja: '根拠資料・参考 URL（任意）', en: 'Reference / URL (optional)', zh: '依据文献或参考链接（选填）' },
  fbSourcePh: { ja: '書名・頁数・URL・言い伝え等', en: 'Book title, page, URL, local memory…', zh: '书名、页码、网址、口述资料等' },
  fbFiles: { ja: '追加画像・根拠文書（任意・最大 5 件・各 10 MB まで）', en: 'Extra images / PDFs / docs (optional, up to 5 files, 10 MB each)', zh: '补充图片或依据文档（选填，最多 5 个，单个不超过 10 MB）' },
  fbContact: { ja: 'お名前・連絡先（任意）', en: 'Name / Contact (optional)', zh: '姓名或联系方式（选填）' },
  fbContactPh: { ja: '確認が必要な場合のメールや SNS 等（公開されません）', en: 'Email or handle if we may follow up (kept private)', zh: '如需进一步联系可留邮箱或账号（不会公开）' },
  fbSubmit: { ja: '送信する', en: 'Submit', zh: '提交' },
  fbSending: { ja: '送信しています…', en: 'Sending…', zh: '正在提交…' },
  fbSuccess: {
    ja: '送信しました（受付番号: {id}）。お寄せいただいた情報は確認のうえ、今後の改訂の参考にさせていただきます。',
    en: 'Submitted (Ref: {id}). Thank you — we will review your submission for future updates.',
    zh: '提交成功（受理编号：{id}）。感谢您的宝贵线索，我们将核实并用于后续版本修订。',
  },
  fbErrComment: { ja: '内容を入力してください。', en: 'Please enter a description.', zh: '请填写详细说明。' },
  fbErrTurnstile: { ja: '認証チェックを完了してから送信してください。', en: 'Please complete the verification check first.', zh: '请先完成人机验证后再提交。' },
  fbErrNetwork: { ja: '送信に失敗しました（{msg}）。時間をおいてお試しください。', en: 'Submission failed ({msg}). Please try again later.', zh: '提交失败（{msg}），请稍后再试。' },
  fbOffline: {
    ja: 'ローカルファイル表示時は直接送信できません。公開版ページ（code4history.dev）からご利用ください。',
    en: 'Direct submission is disabled when opened as a local file. Please use the public web viewer.',
    zh: '本地文件打开时无法直接提交，请使用在线公开版提交。',
  },
};

export const SPOT_GROUP_I18N = {
  '城': { en: 'Castle', zh: '城郭' },
  '武家の町': { en: 'Samurai Quarter', zh: '武士町' },
  '城下町': { en: 'Castle Town', zh: '城下町' },
  '寺': { en: 'Temples & Shrines', zh: '寺社' },
};

export const SPEED_I18N = {
  walk: { ja: '歩く', en: 'Walk', zh: '步行' },
  brisk: { ja: '早足', en: 'Brisk', zh: '快走' },
  run: { ja: '駆ける', en: 'Run', zh: '奔跑' },
};

export const LAYER_I18N = {
  terrain: { ja: '地面', en: 'Terrain', zh: '地面' },
  water: { ja: '水（堀・沼）', en: 'Water (Moats & Swamp)', zh: '水域（护城河与沼泽）' },
  roads: { ja: '道', en: 'Roads', zh: '道路' },
  castle: { ja: '城の建物と塀', en: 'Castle Buildings & Walls', zh: '城郭建筑与围墙' },
  town: { ja: '町と武家屋敷', en: 'Town & Samurai Lots', zh: '城下町与武士宅邸' },
  annot: { ja: '注記', en: 'Annotations', zh: '注记' },
};

export const LABEL_GROUP_I18N = {
  castle: { ja: '城と郭・門', en: 'Castle, Baileys & Gates', zh: '城郭与城门' },
  place: { ja: '町の名・道の名', en: 'Towns & Streets', zh: '町名与街道' },
  temple: { ja: '寺社', en: 'Temples & Shrines', zh: '寺社' },
  public: { ja: '役所・番所', en: 'Offices & Guardhouses', zh: '官署与番所' },
  house: { ja: '屋敷の種類', en: 'Lot Types', zh: '宅邸类型' },
  person: { ja: '人の名', en: 'Resident Names', zh: '居住者姓名' },
  dimension: { ja: '寸法の書き込み', en: 'Map Dimensions', zh: '古图尺寸注记' },
  other: { ja: 'そのほかの字', en: 'Other Inscriptions', zh: '其他文字' },
  unread: { ja: '読めていない字', en: 'Uncertain Readings', zh: '未确定释读' },
};

export const EV_CLASS_I18N = {
  0: { ja: '根拠の記録なし', en: 'No recorded basis', zh: '无依据记录' },
  1: { ja: '絵図に描いてある', en: 'Drawn on historical map', zh: '古地图绘制' },
  2: { ja: '絵図の書き込み', en: 'Historical map note', zh: '古地图文字注记' },
  3: { ja: 'ジオラマ制作のときの調査図', en: 'Museum diorama survey plan', zh: '复原模型调查图' },
  4: { ja: '館林の文献・資料', en: 'Tatebayashi historical records', zh: '馆林文献史料' },
  5: { ja: 'この復元での判断', en: 'Editorial judgment in this project', zh: '本项目复原判断' },
  6: { ja: 'ほかの資料からの推定', en: 'Estimated from comparative sources', zh: '依据同类资料推定' },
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
  'ground.plaza': { en: 'Open Plaza', zh: '空地广场' },
  'ground.hatake': { en: 'Dry Field', zh: '旱田' },
  'ground.ta': { en: 'Rice Paddy', zh: '水田' },
  'ground.naegi': { en: 'Nursery Field', zh: '苗圃' },
  'tree.take': { en: 'Bamboo Grove', zh: '竹林' },
  'tree.yabu': { en: 'Thicket', zh: '灌木丛' },
  water: { en: 'Moat / Swamp', zh: '护城河 / 沼泽' },
  rampart: { en: 'Earthen Rampart (Doi)', zh: '土垒' },
  rampart_gap: { en: 'Rampart Opening', zh: '土垒缺口' },
  wall: { en: 'Wall / Stonework', zh: '围墙 / 石垣' },
  'wall.dobei': { en: 'Earthen Plaster Wall', zh: '土塀' },
  'wall.ishigaki': { en: 'Stone Retaining Wall', zh: '石垣' },
  'wall.saku': { en: 'Wooden Palisade / Fence', zh: '木栅栏' },
  'wall.planting': { en: 'Rampart Hedge', zh: '土垒绿篱' },
  'wall.unknown': { en: 'Wall (type provisional)', zh: '围墙（类型未定）' },
  bridge: { en: 'Bridge', zh: '桥' },
  'bridge.wooden': { en: 'Wooden Bridge', zh: '木桥' },
  'bridge.earthen': { en: 'Earthen Causeway', zh: '土桥' },
  'bridge.abutment': { en: 'Bridge Abutment', zh: '石砌桥台' },
  'bridge.unknown': { en: 'Bridge (type provisional)', zh: '桥（类型未定）' },
  road: { en: 'Road', zh: '道路' },
  road_surface: { en: 'Road', zh: '道路' },
  gate: { en: 'Gate', zh: '门' },
  'gate.yaguramon': { en: 'Yaguramon (Turret Gate)', zh: '橹门' },
  'gate.yakuimon': { en: 'Yakuimon Gate', zh: '药医门' },
  'gate.kabukimon': { en: 'Kabukimon (Crossbeam Gate)', zh: '冠木门 / 栅门' },
  'gate.munemon': { en: 'Munemon Gate', zh: '栋门' },
  'gate.kido': { en: 'Kido (Town Barrier Gate)', zh: '木户门' },
  'gate.torii': { en: 'Torii Gate', zh: '鸟居' },
  'gate.nagayamon': { en: 'Nagayamon (Gatehouse)', zh: '长屋门' },
  'gate.heijumon': { en: 'Heijumon Gate', zh: '塀重门' },
  'gate.unknown': { en: 'Gate (form provisional)', zh: '门（形式未定）' },
  turret: { en: 'Turret (Yagura)', zh: '橹' },
  'turret.niju': { en: 'Two-Story Turret', zh: '二重橹' },
  'turret.taiko': { en: 'Drum Turret', zh: '太鼓橹' },
  'turret.monomi': { en: 'Watchtower Turret', zh: '望楼橹' },
  'turret.unknown': { en: 'Turret (type provisional)', zh: '橹（类型未定）' },
  building: { en: 'Building', zh: '建筑' },
  'building.dozo': { en: 'Earthen Storehouse (Dozo)', zh: '土藏（仓库）' },
  'building.bansho': { en: 'Guardhouse (Bansho)', zh: '番所' },
  'building.bansho_plan': { en: 'Guardhouse (from floor plan)', zh: '番所（依据平面图）' },
  'building.yakusho': { en: 'Domain Office', zh: '役所（官署）' },
  'building.koshikake': { en: 'Waiting Bench Pavilion', zh: '腰挂（候待所）' },
  'building.shrine': { en: 'Shrine', zh: '神社' },
  'building.hokora': { en: 'Small Wayside Shrine', zh: '小祠' },
  'building.shaden': { en: 'Shrine Hall', zh: '社殿' },
  'building.goten_plan': { en: 'Palace / Office (from floor plan)', zh: '御殿 / 役所（依据平面图）' },
  'building.nagaya': { en: 'Rowhouse (Nagaya)', zh: '长屋' },
  'building.samurai_house': { en: 'Samurai Residence', zh: '武士住宅' },
  'building.generic': { en: 'Building', zh: '建筑' },
  'building.hinomi': { en: 'Fire Watchtower', zh: '火见橹（瞭望台）' },
  'building.kosatsu': { en: 'Official Noticeboard (Kosatsuba)', zh: '高札场' },
  'building.unknown': { en: 'Building (type provisional)', zh: '建筑（类型未定）' },
  temple: { en: 'Temple Building', zh: '寺院建筑' },
  'temple.zendoji': { en: 'Temple Building', zh: '寺院建筑' },
  'temple.edo': { en: 'Temple / Shrine Building', zh: '寺社建筑' },
  'temple.sando': { en: 'Shrine / Temple Approach', zh: '参道' },
  'grave.sakakibara': { en: 'Grave Site', zh: '墓所' },
  grave: { en: 'Grave Site', zh: '墓所' },
  lot: { en: 'Lot', zh: '宅地' },
  'lot.machiya': { en: 'Townhouse (Machiya)', zh: '町家' },
  'lot.samurai': { en: 'Samurai Estate', zh: '武士宅邸' },
  'lot.temple': { en: 'Temple / Shrine Precinct', zh: '寺社境内' },
  'lot.facility': { en: 'Domain Facility Lot', zh: '官署与设施用地' },
  'lot.field': { en: 'Farmland', zh: '农田' },
  'lot.unknown': { en: 'Lot (use provisional)', zh: '用地（用途未定）' },
  'prop.well': { en: 'Well', zh: '水井' },
  'prop.ishidan': { en: 'Stone Steps', zh: '石阶' },
  'prop.pine': { en: 'Pine Tree', zh: '松树' },
  'prop.sugi': { en: 'Cedar Tree', zh: '杉树' },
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
  moat_bed: { en: 'Moat / Swamp Bed', zh: '护城河/沼泽底' },
  block_town: { en: 'Townhouse Block', zh: '町家街区' },
  block_jisha: { en: 'Temple / Shrine Grounds', zh: '寺社用地' },
  block_goyochi: { en: 'Domain Reserve Land', zh: '藩御用地' },
  block_plain: { en: 'Block Ground', zh: '街区地面' },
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
  '番所': { en: 'Guardhouse', zh: '番所' },
  '木戸守長屋': { en: 'Gatekeepers’ Rowhouse', zh: '守门人长屋' },
};

export function localizeSpot(spot, lang = currentLang) {
  if (lang === 'ja' || !spot) return { name: spot?.name || '', text: spot?.text || '' };
  const tr = SPOT_I18N[spot.id]?.[lang];
  return {
    name: tr?.name || localizeName(spot.name, lang),
    text: tr?.text || spot.text,
  };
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
