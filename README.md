# 館林城・城下町 3D 復元 / Tatebayashi Castle 3D Reconstruction

群馬県館林市の幕末（嘉永元年・1848 年）の館林城と城下町を、2 枚の古絵図（秋元時代の館林城絵図・嘉永元年の館林城下地図）と地域文献・現地調査から立体に復元したオープンデータ・プロジェクトです。

A 3D historical reconstruction of late-Edo Tatebayashi Castle and Castle Town (1848 / Kaei 1) in Gunma, Japan, georeferenced from two historical maps and documentary sources, with 3D meshes and procedural textures released under **CC0 1.0**.

- **3D ビューワーを見る（最新版）**: https://code4history.dev/TatebayashiCastle/
- **CC0 オープンデータ（GLB・テクスチャ）**: https://code4history.dev/TatebayashiCastle/cc0/
- **変更履歴（ChangeLog）**: [CHANGELOG.md](CHANGELOG.md)
- **参照した資料・出典**: [SOURCES.md](SOURCES.md)
- **リリース一覧**: https://github.com/code4history/TatebayashiCastle/releases

## 主な機能 / Features

- **「どこまでが資料か」の可視化（根拠色分け）**: 2,432 オブジェクトすべてに平面・立体の根拠階級（絵図／文献・調査図／推定／仮の値／現代測量）を記録し、色分けとクリック詳細で確認できます。
- **日・英・中の 3 言語切替**: 画面上部の言語メニュー（`日本語` / `EN` / `中文`）または `#lang=en` / `#lang=zh` で、UI・3D 空間内の浮遊名札・見どころ・分類名・根拠レベル説明を切り替えられます。
- **Google Maps / OpenStreetMap 連携**: 左下の現在地表示・「共有」パネル・選択した建物の説明カードから、現在見ている地点と同じ場所・ズームで Google Maps や OpenStreetMap を開けます。
- **現地モード（GPS＋コンパス）**: スマートフォンで「現地」ボタンを押すと、現在地（WGS84 → 現地座標）と端末コンパスの方位・傾きに合わせて、その場所の幕末の景色を見回せます（範囲外からもコンパス連動の試用が可能）。
- **町の人（演出）**: 町人・商人・職人・武士・旅人・子どもなど、昼は約 790 人が歩き、働き、遊びます。人の数・役柄・男女・着物・動きは町の性格から置いた演出で、館林の資料の裏づけはありません（建物や地形の根拠の色分けとは別の扱いです）。
- **情報提供フォーム**: ビューワーの「情報提供」ボタン（または建物説明カード内「情報を寄せる」）から、現在の視点・自動撮影スクリーンショット・文章・根拠文書（画像・PDF 等）を寄せることができます。いただいた情報は今後のバージョンの改訂に活かします。

## バージョン運用 / Versioning

- **メジャーバージョン（`v1`, `v2`, ...）**: 3D モデル（`.glb`）・テクスチャ（`.png`）の更新時に繰り上げ、ファイル名にもメジャー番号（`*_v1.glb` 等）を付与します。
- **マイナーバージョン（`v1.1`, `v1.2`, ...）**: ビューワー UI・多言語データ・メタデータのみの更新時に繰り上げます（3D モデル・テクスチャは同一メジャー版を継続利用します）。

## オープンデータ（CC0 1.0） / Open Data

すべての `.glb`・手続き生成テクスチャ `.png` ファイルにはバージョン番号（`v1`〜）を付けて公開しています。最新は `v2` です（`v1` のデータも `docs/data/v1/` と [GitHub Release v1](https://github.com/code4history/TatebayashiCastle/releases/tag/v1) に残しています）。

| ファイル（`v2`） | 内容 | 入手先 |
|---|---|---|
| `docs/data/v2/overview_v2.glb` / `tatebayashi-castle-overview-v2.glb` | 全域概観 GLB | [GitHub Release v2](https://github.com/code4history/TatebayashiCastle/releases/tag/v2) |
| `docs/data/v2/textures/*_v2.png` / `tatebayashi-castle-textures-v2.zip` | 手続き生成テクスチャ全 21 種 | [GitHub Release v2](https://github.com/code4history/TatebayashiCastle/releases/tag/v2) |
| `docs/data/v2/tiles/*_v2.glb` / `tatebayashi-castle-tiles-v2.zip` | 高精細 128 m タイル GLB 全 368 枚＋遠景タイル＋属性 JSON | [GitHub Release v2](https://github.com/code4history/TatebayashiCastle/releases/tag/v2) |
| `tatebayashi-castle-viewer-v2.html` | オフライン単一ファイル HTML ビューワー（約 76.5 MB。町の人を含む） | [GitHub Release v2](https://github.com/code4history/TatebayashiCastle/releases/tag/v2) |

- 形式: glTF 2.0 バイナリ（`.glb`）、単位はメートル（m）、Y-up（+X=東、−Z=北、+Y=上）
- 座標系: 原点付近を中心とした横メルカトル図法（GRS80、詳細は `docs/data/v2/manifest.json`）
- 町の人の配置と経路（`docs/data/v2/people.json`）は演出のデータで、史料に基づく復元ではありません。

## 権利とライセンス / Licenses

| 対象 | ライセンス・扱い |
|---|---|
| GLB 3D モデル・手続き生成テクスチャ PNG・座標/形状メタデータ（`docs/data/`・Release の CC0 データ） | [CC0 1.0 Universal](LICENSES/CC0-1.0.txt) |
| 描画ライブラリ [three.js](https://threejs.org/) | [MIT License](LICENSES/THREE-MIT.txt) |
| 地形の土台標高・重ね合わせ現代地図 | 国土地理院 標高タイル・地理院タイル（出典表示のうえ利用） |
| 参照した古絵図・文献・写真の原本 | 本リポジトリには含みません（各所蔵者・著者の権利に従います。一覧は [SOURCES.md](SOURCES.md)） |

※ 本プロジェクトは継続的に考証・改訂を進めています。歴史的に未確定の部分は「推定」「仮」と明記してあります。誤りのご指摘や史料情報がありましたら、ビューワー内の「情報提供」フォームまたは GitHub 経由でお知らせください。
