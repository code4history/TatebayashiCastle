# 館林城・城下町 3D 復元 / Tatebayashi Castle 3D Reconstruction

群馬県館林市の幕末（嘉永元年・1848 年）の館林城と城下町を、2 枚の古絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）と地域文献・現地調査から立体に復元したオープンデータ・プロジェクトです。

A 3D historical reconstruction of late-Edo Tatebayashi Castle and Castle Town (1848 / Kaei 1) in Gunma, Japan, georeferenced from two historical maps and documentary sources, with 3D models, textures and synthesized sounds released under **CC0 1.0** (the voices are not reusable; see [Licenses](#権利とライセンス--licenses)).

- **3D ビューワーを見る（最新版）**: https://code4history.dev/TatebayashiCastle/
- **CC0 オープンデータ（GLB・テクスチャ）**: https://code4history.dev/TatebayashiCastle/cc0/
- **変更履歴（ChangeLog）**: [CHANGELOG.md](CHANGELOG.md)
- **参照した資料・出典**: [SOURCES.md](SOURCES.md)
- **リリース一覧**: https://github.com/code4history/TatebayashiCastle/releases

## 主な機能 / Features

- **「どこまでが資料か」の可視化（根拠色分け）**: 3,640 オブジェクトすべてに平面・立体の根拠階級（絵図／文献・調査図／推定／仮の値／現代測量）を記録し、色分けとクリック詳細で確認できます。
- **見どころ 123 件**: 「場所」（城内・城下町・寺社の紹介 68 件）と「場面」（伝説 19 景と、城と町の人の 36 の場面）に分けて、上からと、立った目の高さから見られます。
- **伝説 19 景**: 「善導寺の竜の井」「狐の尾曳き」「法泉寺の金の亀」「天王祭」「獅子頭の渡御」「空を飛ぼうとした医者」など、館林に伝わる話を、その場所で 30〜65 秒の短い場面にして見せます。もとの本と頁を添えています。
- **城と町の人の 36 の場面（演出）**: 登城の列・玄関の取次・白洲・扶持米の渡し・弓と鉄炮の稽古・時の太鼓・狂言の稽古・藩医の診察など。選ぶと、始まりから見られます。
- **季節と空模様**: 春・夏・秋・冬・雪を選べます（選ばなければ、開いた日の季節）。冬の西風、夏の夕立と雷、雪、年の暮れと正月の行事も出ます。
- **町の音**: 「音」を押すと、風・水・時の鐘と太鼓・足音・職人の道具・弓と鉄炮・鳥と虫・人のざわめきが、見ている所に合わせて鳴ります（押すまで鳴りません）。
- **全体の地図**: 画面の隅の小さな地図に、いま見ている所と、向いている方が出ます。押すと、そこへ移れます。
- **町の人（演出）**: 昼は約 1,900 人が歩き、働き、遊びます。人の数・役柄・男女・着物・動きは町の性格から置いた演出で、館林の資料の裏づけはありません（建物や地形の根拠の色分けとは別の扱いです）。
- **日・英・中の 3 言語切替**: 画面上部の言語メニュー（`日本語` / `EN` / `中文`）または `#lang=en` / `#lang=zh` で切り替えられます。出典の書誌と、絵図の字・人の名は、日本語のまま出します。
- **現地モード（GPS＋コンパス）**: スマートフォンで「現地」ボタンを押すと、現在地と端末コンパスの方位・傾きに合わせて、その場所の幕末の景色を見回せます（範囲外からもコンパス連動の試用が可能）。
- **Google Maps / OpenStreetMap 連携**: いま見ている地点と同じ場所を、ほかの地図で開けます。
- **情報提供フォーム**: ビューワーの「情報提供」ボタン（または建物説明カード内「情報を寄せる」）から、現在の視点・自動撮影スクリーンショット・文章・根拠文書（画像・PDF 等）を寄せることができます。いただいた情報は今後のバージョンの改訂に活かします。

## バージョン運用 / Versioning

- **メジャーバージョン（`v1`, `v2`, ...）**: 3D モデル（`.glb`）・テクスチャ（`.png`）の更新時に繰り上げ、ファイル名にもメジャー番号（`*_v1.glb` 等）を付与します。
- **マイナーバージョン（`v1.1`, `v1.2`, ...）**: ビューワー UI・多言語データ・メタデータのみの更新時に繰り上げます（3D モデル・テクスチャは同一メジャー版を継続利用します）。

## オープンデータ（CC0 1.0） / Open Data

すべての `.glb`・テクスチャ `.png` ファイルにはバージョン番号を付けて公開しています。最新は `v4` です。前の版は、GitHub Release の [v1](https://github.com/code4history/TatebayashiCastle/releases/tag/v1)・[v2](https://github.com/code4history/TatebayashiCastle/releases/tag/v2)・[v3](https://github.com/code4history/TatebayashiCastle/releases/tag/v3) に残しています（`v2`・`v3` のデータは、`docs/data/v2/`・`docs/data/v3/` からも読めます）。

| ファイル（`v4`） | 内容 | 入手先 |
|---|---|---|
| `docs/data/v4/overview_v4.glb` / `tatebayashi-castle-overview-v4.glb` | 全域概観 GLB | [GitHub Release v4](https://github.com/code4history/TatebayashiCastle/releases/tag/v4) |
| `docs/data/v4/textures/*_v4.png` / `tatebayashi-castle-textures-v4.zip` | テクスチャ全 38 種 | [GitHub Release v4](https://github.com/code4history/TatebayashiCastle/releases/tag/v4) |
| `docs/data/v4/tiles/*_v4.glb` / `tatebayashi-castle-tiles-v4.zip` | 高精細 128 m タイル GLB 全 368 枚＋遠景タイル＋属性 JSON＋全体の地図の絵 | [GitHub Release v4](https://github.com/code4history/TatebayashiCastle/releases/tag/v4) |
| `tatebayashi-castle-viewer-v4.html` | オフライン単一ファイル HTML ビューワー（約 189 MB。町の人・伝説・音を含む） | [GitHub Release v4](https://github.com/code4history/TatebayashiCastle/releases/tag/v4) |

- 形式: glTF 2.0 バイナリ（`.glb`）、単位はメートル（m）、Y-up（+X=東、−Z=北、+Y=上）
- 座標系: 原点付近を中心とした横メルカトル図法（GRS80、詳細は `docs/data/v4/manifest.json`）
- ほかの 3D ソフトで使うときは、Release の zip のタイルをお使いください。`docs/data/v4/tiles/` の GLB はビューワー用で、木・石仏・門などに、近くで見る細かい形と、離れて見る粗い形の両方が入っています（ふつうの道具で開くと、重なって見えます）。zip のタイルは、細かい形だけにしてあります。
- 町の人の配置と経路（`docs/data/v4/people.json`）は演出のデータで、史料に基づく復元ではありません。
- 人・小物・伝説の登場人物などの形と動きは、GLB ではなく、ビューワーのプログラム（`docs/js/` の `figure*.js`・`people*.js`・`street_props*.js`・`legend*.js`・`legends/` ほか）が作ります。音も同じく、`docs/js/sound*.js` が計算で作ります。

## 権利とライセンス / Licenses

| 対象 | ライセンス・扱い |
|---|---|
| **3D**: 地形・建物・道・木などの GLB と、その座標・属性のデータ（`docs/data/`・Release の配布物）、ビューワーが作る人・小物・動物などの形と動き | [CC0 1.0 Universal](LICENSES/CC0-1.0.txt) |
| **テクスチャ**: `docs/data/*/textures/` の PNG、ビューワーが作る模様・灯り・空などの絵、全体の地図の絵 | [CC0 1.0 Universal](LICENSES/CC0-1.0.txt) |
| **合成音**: 風・雨・水・鳥・虫・鐘・足音・馬・職人の道具・祭囃子など、ビューワーのプログラムが計算で作る音 | [CC0 1.0 Universal](LICENSES/CC0-1.0.txt) |
| **音声**: 町の人の話し声・ざわめき・咳（`docs/koe.bin` と、単一ファイル版の中の同じ音） | **再利用できません。** [ElevenLabs](https://elevenlabs.io/) で作った素材を、画面に組み込んだものです。音だけを取り出して使うことや、配ることはできません |
| 描画ライブラリ [three.js](https://threejs.org/) | [MIT License](LICENSES/THREE-MIT.txt) |
| 地形の土台標高・重ね合わせ現代地図 | 国土地理院 標高タイル・地理院タイル（出典表示のうえ利用） |
| 参照した古絵図・本・絵・写真・地番図の原本 | 本リポジトリには含みません（各所蔵者・著者・提供元の権利に従います。一覧は [SOURCES.md](SOURCES.md)） |

**In short:** the 3D models (terrain, structures, people and props), textures and synthesized sounds are CC0 1.0. The voices and coughs (`docs/koe.bin`) were generated with ElevenLabs and may **not** be reused.

※ 本プロジェクトは継続的に考証・改訂を進めています。歴史的に未確定の部分は「推定」「仮」と明記してあります。誤りのご指摘や史料情報がありましたら、ビューワー内の「情報提供」フォームまたは GitHub 経由でお知らせください。
