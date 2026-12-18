// ハブの入口。左の一覧の下に、アプリごとのデモ（refs）が並ぶ。
import { useEffect, useState } from "react";
import preview from "../.storybook/preview";
import data from "../apps.json";

type Version = { slug: string; commit?: string; builtAt?: string };

function Welcome() {
  // 公開のときに scripts/assemble.mjs が書く。手元では無い
  const [versions, setVersions] = useState<Record<string, Version> | null>(null);
  useEffect(() => {
    fetch(new URL("versions.json", document.baseURI.replace(/iframe\.html.*$/, "")))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((list: Version[]) => setVersions(Object.fromEntries(list.map((v) => [v.slug, v]))))
      .catch(() => {});
  }, []);

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "40px 24px", font: "15px/1.8 'Noto Sans JP', sans-serif", color: "#303030" }}>
      <h1 style={{ fontSize: 24 }}>.amp シリーズのデモ</h1>
      <p>
        and.d の Shopify アプリ（.amp シリーズ）の画面を、管理画面の外で動かして見せるデモです。
        ヘルプ（help.amp.tokyo）とアプリの紹介ページ（and-d.tokyo）に埋め込む「紙芝居」と、ヘルプの画像を撮るための画面があります。
        画面に出る店や商品、注文はすべて作り物です。
      </p>
      <h2 style={{ fontSize: 18, marginTop: 32 }}>アプリ</h2>
      <ul>
        {data.apps.map((a) => {
          const v = versions?.[a.slug];
          // 公開のときに組み立てが取れなかったアプリは、リンクを出さない
          if (versions && !v) {
            return (
              <li key={a.slug}>
                {a.title} <span style={{ color: "#616161", fontSize: 13 }}>（準備中）</span>
              </li>
            );
          }
          return (
            <li key={a.slug}>
              <a href={`/${a.slug}/`} target="_top">
                {a.title}
              </a>
              {v?.builtAt && (
                <span style={{ color: "#616161", fontSize: 13 }}>
                  {" "}
                  （{new Date(v.builtAt).toLocaleDateString("ja-JP")} の版{v.commit ? `・${v.commit.slice(0, 7)}` : ""}）
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <h2 style={{ fontSize: 18, marginTop: 32 }}>埋め込みの URL</h2>
      <p>
        ストーリー 1 本だけを出す URL です。<code>&lt;app&gt;</code> はアプリの名前（上の一覧の URL）、<code>&lt;story id&gt;</code> は左の一覧で選んだときの URL の <code>id</code> です。
      </p>
      <pre style={{ background: "#f1f1f1", padding: 12, borderRadius: 8, whiteSpace: "pre-wrap" }}>
        {"https://demo.amp.tokyo/<app>/iframe.html?id=<story id>&viewMode=story"}
      </pre>
      <p>
        紙芝居（id が <code>--demo</code> で終わるもの）は、開くと最後まで自動で進みます。URL に <code>&amp;demo-speed=0</code> を付けると待ち時間なしで進みます。
      </p>
    </main>
  );
}

const meta = preview.meta({
  title: "はじめに",
  id: "hub",
  render: () => <Welcome />,
});

export const About = meta.story({ name: "このサイトについて" });
