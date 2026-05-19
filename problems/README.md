# problems/

問題データ（JSON）の保存ディレクトリ。

- `algebra/` — 代数（平方根・有理化・二次方程式など）
- `geometry/` — 幾何（チェバの定理・円に内接する四角形など）
- `english/` — 英単語（将来拡張用）

## 仕組み

- **書き込み**：問題制作エディタ（`editor/`）が `npm run dev:editor` 経由で `<subject>/<id>.json` として保存
- **読み込み**：学習アプリ（`app/`）がビルド時に全JSONを取り込んで出題プールにする
- **永続化**：Git管理。commit & push で Vercel に自動デプロイ

## ファイル命名

`<id>.json` の `id` は UUID 推奨。エディタが自動生成する。

## スキーマ

`shared/src/types/problem.ts` の `Problem` 型に準拠。
