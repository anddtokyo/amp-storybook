# 設定（人がする作業）

このリポジトリは公開なので、ここには値を書かない。値は GitHub の Settings → Secrets and variables → Actions に置く。

## 1. 組織の Actions の設定

- 組織の Settings → Actions → General で、アプリの（非公開の）リポジトリから **公開のリポジトリの再利用ワークフロー** を呼べるようにする（「Allow all actions and reusable workflows」か、許可の一覧に `anddtokyo/amp-storybook/.github/workflows/*` を足す）
- 外の人からの PR の workflow は「承認してから動かす」にする（このリポジトリの Settings → Actions → General → Fork pull request workflows）。外からの PR にはシークレットは渡らない

## 2. shopify-demo-kit を出す

1. `shopify-demo-kit-v0.1.0` のタグを push する（`publish-demo-kit.yml` が `GITHUB_TOKEN` で出す。追加のシークレットは要らない）
2. 出たパッケージ（組織の Packages → `shopify-demo-kit`）の Package settings → **Manage Actions access** に、使うアプリのリポジトリを Read で足す。**Repository access** にこのリポジトリが Write で入っているかも見る
3. 公開範囲（Visibility）はどちらでもよい。公開にしても、入れるにはトークンが要る

## 3. ハブの公開に要るもの

| 種類 | 名前 | 中身 |
|---|---|---|
| variable | `REPO_READER_CLIENT_ID` | 読み取り用 GitHub App の Client ID（旧 amp-storybook と同じ App） |
| secret | `REPO_READER_PRIVATE_KEY` | 同じ App の秘密鍵 |
| secret | `DEMO_APP_SOURCES` | アプリごとの取り先（下の形） |
| secret | `CLOUDFLARE_API_TOKEN` | Cloudflare Pages の編集だけの API トークン（and.d アカウント） |
| secret | `CLOUDFLARE_ACCOUNT_ID` | and.d アカウントの ID |

- 読み取り用 GitHub App に **Actions: Read** の権限を足す（他のリポジトリの artifact を取るため）。権限を足すと、組織の App の設定で承認が要る
- `DEMO_APP_SOURCES` の形（`workflow` はアプリ側の呼び出しの workflow のファイル名、`branch` はどのブランチの成功した実行を使うか。`event` を書くとその種類の実行だけ使う）

```json
{
  "shipping-custom": { "repo": "anddtokyo/<アプリのリポジトリ>", "workflow": "demo-storybook.yml", "branch": "master" }
}
```

`REPO_READER_CLIENT_ID` が無いあいだは、公開の workflow は動かない（飛ばす）。

## 4. demo.amp.tokyo を割り当てる

公開先は Cloudflare Pages（and.d アカウント）のプロジェクト `amp-demo`。最初の公開（`publish-hub.yml` の成功）のあと、次の順で割り当てる。

1. Cloudflare の **Workers & Pages** → `amp-demo` → **Custom domains** → **Set up a custom domain** → `demo.amp.tokyo` → Continue
2. DNS
   - `amp.tokyo` が同じ Cloudflare アカウントのゾーンなら、画面の案内どおりに進めると `CNAME demo → amp-demo の pages.dev` が自動で入る
   - 別の DNS（お名前.com など）なら、そこで `demo` の CNAME を `amp-demo` の `*.pages.dev`（プロジェクトの画面に出る名前）に向ける。先に 1 をしてから CNAME を足す（逆の順だと 522 になる）
3. 状態が Active になったら、`https://demo.amp.tokyo/` と `https://demo.amp.tokyo/<slug>/iframe.html?id=<story id>&viewMode=story` を開いて確かめる
4. ヘルプ（help.amp.tokyo）と紹介ページ（and-d.tokyo）からの埋め込みを、`demo.amp.tokyo` の URL に切り替える

`*.pages.dev` の URL を閉じたいときは、Bulk Redirects で `demo.amp.tokyo` に転送できる（PR プレビューは `*.amp-demo…pages.dev` のブランチの URL なので、転送の条件に気をつける）。

参考: [Cloudflare Pages の Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
