# @anddtokyo/shopify-demo-kit

Shopify アプリのデモ用 Storybook（ヘルプ・紹介ページに埋め込む「紙芝居」と、撮影用の画面）の共通の道具。
Storybook 10・11、React 17 以上で使う想定。React に依存しない部分は、どの画面の作りでも使える。

## 入れる

GitHub Packages で配っている。公開のパッケージでも、入れるにはトークンが要る。

```ini
# アプリの storybook のパッケージの .npmrc（トークンは書かない）
@anddtokyo:registry=https://npm.pkg.github.com
```

- 手元: classic の個人アクセストークン（`read:packages`）を自分の `~/.npmrc` に `//npm.pkg.github.com/:_authToken=…` で置く
- CI: 共通ワークフローが `GITHUB_TOKEN`（か `NPM_PAT`）で入れる。`GITHUB_TOKEN` で入れるには、このパッケージの設定「Manage Actions access」にアプリのリポジトリを足す

```bash
npm i -D @anddtokyo/shopify-demo-kit playwright
```

## 道具

| 読み込み | 中身 |
|---|---|
| `@anddtokyo/shopify-demo-kit` | 紙芝居（`show` `spotlight` `clearCaption` `pause` `configureNarration`）、時刻の固定（`installFixedNow`）、幅合わせ（`fitToWidth` `pageZoom`）、Shadow DOM の中の探し方（`findByLabelDeep` `findButtonDeep` `deepQuery` `setValueDeep` ほか）、Polaris web components の読み込み（`loadPolaris`）、グローバルの `shopify` の作り物（`installShopifyGlobal` `getShopifyCalls`） |
| `@anddtokyo/shopify-demo-kit/react` | `useFitToWidth(width)` |
| `@anddtokyo/shopify-demo-kit/app-bridge-v3` | App Bridge React 3（`@shopify/app-bridge-react` 3 系）の作り物。Vite の alias で差し替える（react-router-dom 6 以上が要る） |
| `@anddtokyo/shopify-demo-kit/msw` | `createMswSetup(handlers)`。msw-storybook-addon 3 の `addonMsw` に渡す。サブパスの公開でも Service Worker を見つける |
| `@anddtokyo/shopify-demo-kit/fonts.css` | 日本語の書体を Noto Sans JP にそろえる（`--demo-latin-font` でアプリの英数字の書体を渡す） |
| `npx shopify-demo-kit check` | 組み立てた `storybook-static/` の紙芝居を待ち時間なしで最後まで動かす。止まったら終了コード 1。`--width` で幅を変える |
| `npx shopify-demo-kit record` | 紙芝居を gif と mp4 に撮る（ffmpeg を使う） |

使い方の全体は [`examples/sample-app`](../../examples/sample-app/) を見る。

### 紙芝居の約束

- 紙芝居の story id は `--demo` で終わる。最後に `clearCaption(canvasElement)` を呼ぶ（`body[data-demo-done]` が付き、確認と撮影の道具が終わりを知る）
- URL に `&demo-speed=0` を付けると待ち時間なしで進む（確認の道具が使う）
- 説明の帯が画面の固定のボタン帯に重なるときは `configureNarration({ captionBottom: 84 })` のように位置を変える

### Polaris web components の画面

- `loadPolaris()` は Shopify の CDN から **版を固定した** `polaris-1.1.js` を読む（自動で上がる `polaris-1.js` は使わない）。上げるときは、既定の版を変える PR で紙芝居の動画と画像を見比べる
- ラベルや入力欄は Shadow DOM の中にあり、Testing Library の `getByLabelText`・`getByRole("button")` では見つからない。`findByLabelDeep(canvasElement, "商品タグ")`・`findButtonDeep(canvasElement, "保存")` を使う
- Polaris の部品の外側（host）は `display: contents` で大きさを持たない。`spotlight` は中身の大きさで囲む

### App Bridge

- 新しい App Bridge（CDN の `app-bridge.js` とグローバルの `shopify`）: `installShopifyGlobal()` を preview で 1 回呼ぶ。`shopify.toast.show` は画面の下に出す。`ui-title-bar` などの枠の部品は出さない。用意していない API は何もせずに答え、`getShopifyCalls()` に記録が残る
- App Bridge React 3: `.storybook/main.ts` の `viteFinal` で `@shopify/app-bridge-react`・`@shopify/app-bridge-utils`・`@shopify/app-bridge/actions` を `@anddtokyo/shopify-demo-kit/app-bridge-v3` に向ける

## 版を上げて出す

1. `package.json` の `version` を上げる PR を出してマージする
2. `shopify-demo-kit-v<version>` のタグを push する（`.github/workflows/publish-demo-kit.yml` が出す）
