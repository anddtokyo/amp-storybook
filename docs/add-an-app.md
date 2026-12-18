# アプリにデモ用 Storybook を足す

アプリのリポジトリに足すのは、デモ用 Storybook のパッケージ（アプリの依存とは別）と、呼び出しの短い workflow の 2 つ。

## 1. デモ用 Storybook のパッケージを置く

アプリの画面のソースの近く（例 `web/frontend/storybook/`）に、アプリとは別の `package.json` で置く。アプリの依存（TypeScript・Vite・React の版）を上げずに済む。

- 形は [`examples/sample-app`](../examples/sample-app/) と同じ。`@anddtokyo/shopify-demo-kit` と `playwright` を devDependencies に入れる
- `.npmrc` に `@anddtokyo:registry=https://npm.pkg.github.com`（トークンは書かない）
- MSW の Service Worker は `npx msw init public --no-save` で置き、`staticDirs: ["../public"]` で配る
- 組み立ての npm スクリプト `build-storybook` は `storybook-static/` に出す
- story の title は「管理画面/…」「ストアフロント/…」から始める。紙芝居の id は `<名前>--demo`
- モック（API の答え）とデモのデータはアプリ側に置く。実在の店や顧客の情報は入れない

## 2. 呼び出しの workflow を置く

[`examples/caller-workflow.yml`](../examples/caller-workflow.yml) を `.github/workflows/demo-storybook.yml` に写し、`app_slug`・`working_directory`・`paths`・既定ブランチ・`prepare_command`（アプリの依存の入れ方）を直す。

- `permissions` に `contents: read` と `packages: read`
- `secrets: inherit` で、アプリのリポジトリのシークレットを渡す（使うのは `NPM_PAT`・`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID`。無いものは飛ばす）
- PR では Cloudflare Pages のプレビュー（`https://<app_slug>-pr-<番号>.<プロジェクト>.pages.dev`）に上げる。URL は実行のまとめに出る

## 3. 人がする設定

- **shopify-demo-kit を GitHub Packages から入れる許可**: GitHub の組織のパッケージ `shopify-demo-kit` の設定 → Manage Actions access → アプリのリポジトリを足す（Read）。組織全体をまとめて許可する設定は無いので、アプリごとに 1 回
- **プレビューを使うなら**: アプリのリポジトリに `CLOUDFLARE_API_TOKEN`（Cloudflare Pages の編集だけ）と `CLOUDFLARE_ACCOUNT_ID` のシークレット
- **ハブに載せる**: このリポジトリの [`hub/apps.json`](../hub/apps.json) に slug・名前・外から参照する story id を足す PR と、シークレット `DEMO_APP_SOURCES` にそのアプリの取り先を足す（[setup.md](setup.md)）
