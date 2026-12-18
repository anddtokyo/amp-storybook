# amp-storybook

and.d の Shopify アプリ（.amp シリーズ）の **デモ用 Storybook** の共通の道具と、各アプリのデモを 1 か所にまとめて公開するハブ。

デモ（ヘルプ・紹介ページに埋め込む「紙芝居」と、ヘルプの画像を撮るための画面）そのものは、各アプリのリポジトリに置く。
アプリのコードと同じコミットで組み立て・確認するので、画面が変わってデモが止まれば、そのアプリの PR で気づける。
このリポジトリはアプリのコードを持たない。

```
アプリのリポジトリ                         amp-storybook（このリポジトリ）
  <storybook のパッケージ>/  ── 使う ──▶  packages/shopify-demo-kit   共通の道具（GitHub Packages で配る）
  .github/workflows/demo-storybook.yml
        └── 呼ぶ ──────────────────────▶  .github/workflows/demo-storybook.yml   組み立て・確認・PR プレビュー
        └── artifact「demo-storybook」 ◀── 取りに行く ── hub/ + publish-hub.yml   公開（毎日）
                                                         └─▶ https://demo.amp.tokyo/（予定）
```

## 中身

| 場所 | 役割 |
|---|---|
| [`packages/shopify-demo-kit/`](packages/shopify-demo-kit/) | `@anddtokyo/shopify-demo-kit`。紙芝居の帯と囲み、時刻の固定、iframe の幅に合わせた縮小、日本語の書体、App Bridge の作り物（React 3 用と、新しいグローバルの `shopify` 用）、Polaris web components の版を固定した読み込みと Shadow DOM の中の探し方、MSW の起動、確認と撮影の CLI |
| [`.github/workflows/demo-storybook.yml`](.github/workflows/demo-storybook.yml) | 各アプリから呼ぶ共通ワークフロー（`workflow_call`） |
| [`hub/`](hub/) | ハブの Storybook（入口のページと、各アプリの Storybook を Composition の refs で並べる設定）と、公開するサイトの組み立て |
| [`.github/workflows/publish-hub.yml`](.github/workflows/publish-hub.yml) | 各アプリの組み立てを集めて Cloudflare Pages に公開する（毎日と手動） |
| [`.github/workflows/publish-demo-kit.yml`](.github/workflows/publish-demo-kit.yml) | shopify-demo-kit を GitHub Packages に出す（タグ `shopify-demo-kit-v*`） |
| [`examples/sample-app/`](examples/sample-app/) | アプリの Storybook の見本。CI で共通ワークフローとハブを通しで確かめるのにも使う |
| [`examples/caller-workflow.yml`](examples/caller-workflow.yml) | アプリ側に置く呼び出しの見本 |
| [`docs/add-an-app.md`](docs/add-an-app.md) | アプリにデモを足す手順 |
| [`docs/setup.md`](docs/setup.md) | このリポジトリと公開先の設定（人がする作業） |

## 公開の URL（全アプリ共通の形）

| 用途 | URL |
|---|---|
| 一覧（ハブ） | `https://demo.amp.tokyo/` |
| アプリの Storybook | `https://demo.amp.tokyo/<slug>/` |
| 埋め込み・撮影 | `https://demo.amp.tokyo/<slug>/iframe.html?id=<story id>&viewMode=story` |

- `<slug>` は and.d サイトのアプリのページ（`/amp/<slug>/`）と同じ名前（例 `shipping-custom`）
- story id は外（ヘルプ・紹介ページ・撮影）から参照される名前なので、決めたら変えない。紙芝居は `<名前>--demo`
- 各アプリの story の title は、アプリ名を付けずに「管理画面/…」「ストアフロント/…」から始める（ハブではアプリ名のまとまりの下に並ぶため）
- ハブ自身の `iframe.html` ではアプリの story は出ない。埋め込みは必ず `/<slug>/iframe.html` を使う
- デモは検索の対象にしない（`X-Robots-Tag: noindex`）。埋め込めるページは [`hub/site.json`](hub/site.json) の `frameAncestors` で絞る

## このリポジトリは公開

秘密の値・社内の情報（売上、顧客、非公開のリポジトリの名前や中身）を書かない。どこから組み立てを取るかはシークレット `DEMO_APP_SOURCES` に置き、Actions のログにもリポジトリ名を出さない。デモに出す店・商品・注文はすべて作り物にする。

## 手元で動かす

```bash
npm ci
npm run build -w @anddtokyo/shopify-demo-kit
npm test -w @anddtokyo/shopify-demo-kit

# 見本のアプリ
cd examples/sample-app && npm ci && npm run storybook        # http://localhost:6007

# ハブ（見本のアプリを横に動かしておくと、一覧に並ぶ）
cd hub && DEMO_DEV_REFS=sample=http://localhost:6007 npm run storybook   # http://localhost:6006
```
