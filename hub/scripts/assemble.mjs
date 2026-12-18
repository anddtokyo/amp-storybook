#!/usr/bin/env node
// 公開するサイト（hub/site/）を組み立てる。.github/workflows/publish-hub.yml が使う。
//
//   node scripts/assemble.mjs fetch     各アプリの組み立て（artifact「demo-storybook」）を取って apps-static/<slug>/ に置く
//   node scripts/assemble.mjs check     取ったものに、外から参照する story id（apps.json の stories）が全部あるか確かめる
//   node scripts/assemble.mjs compose   ハブ（storybook-static/）とアプリを site/ にまとめ、_headers と versions.json を書く
//
// fetch に要るもの（環境変数）
//   GH_TOKEN            アプリのリポジトリの Actions を読めるトークン（読み取り用 GitHub App のトークン）
//   DEMO_APP_SOURCES    どこから取るか。公開しない値なのでシークレットに置く（docs/setup.md）
//                       {"<slug>": {"repo": "<owner>/<repo>", "workflow": "<workflow のファイル名>", "branch": "<ブランチ>"}}
//   DEMO_LOCAL_APPS     （試すとき）"<slug>=<組み立てたフォルダ>,…"。書いたアプリは GitHub から取らずにこれを使う
//
// このリポジトリは公開で、Actions のログも誰でも読める。アプリのリポジトリ名はログに出さない（slug だけ出す）。
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const hub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appsStatic = path.join(hub, "apps-static");
const siteDir = path.join(hub, "site");
const { apps: listed } = JSON.parse(fs.readFileSync(path.join(hub, "apps.json"), "utf8"));
// DEMO_LOCAL_APPS に apps.json に無い slug があれば足す（CI で見本のアプリを載せて試すとき）
const apps = [
  ...listed,
  ...Object.keys(pairs(process.env.DEMO_LOCAL_APPS))
    .filter((slug) => !listed.some((a) => a.slug === slug))
    .map((slug) => ({ slug, title: slug })),
];
const site = JSON.parse(fs.readFileSync(path.join(hub, "site.json"), "utf8"));
const ARTIFACT = "demo-storybook";

const command = process.argv[2];
const commands = { fetch: fetchApps, check: checkApps, compose };
if (!commands[command]) {
  console.error("使い方: node scripts/assemble.mjs <fetch|check|compose>");
  process.exit(2);
}
await commands[command]();

function pairs(v) {
  return Object.fromEntries(
    (v ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.split("=")),
  );
}

/** GitHub Actions の出力（$GITHUB_OUTPUT）に書く。手元では何もしない */
function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function gh(pathname) {
  const res = await fetch(`https://api.github.com${pathname}`, {
    headers: {
      authorization: `Bearer ${process.env.GH_TOKEN}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  return res;
}

async function fetchApps() {
  const local = pairs(process.env.DEMO_LOCAL_APPS);
  const sources = process.env.DEMO_APP_SOURCES ? JSON.parse(process.env.DEMO_APP_SOURCES) : {};
  // 念のため、リポジトリ名がログに出ても伏せ字になるようにする
  for (const s of Object.values(sources)) if (process.env.GITHUB_ACTIONS && s.repo) console.log(`::add-mask::${s.repo}`);

  fs.rmSync(appsStatic, { recursive: true, force: true });
  fs.mkdirSync(appsStatic, { recursive: true });
  const built = [];
  const versions = [];
  for (const app of apps) {
    const dest = path.join(appsStatic, app.slug);
    if (local[app.slug]) {
      fs.cpSync(path.resolve(local[app.slug]), dest, { recursive: true });
      built.push(app.slug);
      versions.push({ slug: app.slug, builtAt: new Date().toISOString() });
      console.log(`取った（手元）  ${app.slug}`);
      continue;
    }
    const src = sources[app.slug];
    if (!src) {
      console.log(`::warning::${app.slug}: 取り先（DEMO_APP_SOURCES）が無いので載せない`);
      continue;
    }
    try {
      const q = new URLSearchParams({ status: "success", per_page: "1", ...(src.branch ? { branch: src.branch } : {}), ...(src.event ? { event: src.event } : {}) });
      const runs = await (await gh(`/repos/${src.repo}/actions/workflows/${src.workflow}/runs?${q}`)).json();
      const run = runs.workflow_runs?.[0];
      if (!run) throw new Error("成功した実行が無い");
      const arts = await (await gh(`/repos/${src.repo}/actions/runs/${run.id}/artifacts?name=${ARTIFACT}`)).json();
      const art = arts.artifacts?.find((a) => !a.expired);
      if (!art) throw new Error(`最新の成功した実行に ${ARTIFACT} が無いか、保存期限が切れた（${run.created_at}）`);
      // ダウンロードは別のホストへ転送される。fetch は転送先に Authorization を付けない
      const zip = Buffer.from(await (await gh(`/repos/${src.repo}/actions/artifacts/${art.id}/zip`)).arrayBuffer());
      const zipPath = path.join(appsStatic, `${app.slug}.zip`);
      fs.writeFileSync(zipPath, zip);
      fs.mkdirSync(dest, { recursive: true });
      execFileSync("unzip", ["-q", "-o", zipPath, "-d", dest]);
      fs.rmSync(zipPath);
      built.push(app.slug);
      versions.push({ slug: app.slug, commit: run.head_sha, builtAt: run.created_at });
      console.log(`取った  ${app.slug}（${run.created_at} の実行）`);
    } catch (e) {
      // 1 つのアプリが取れなくても、ほかのアプリは公開する（取れなかったアプリはハブに並べない）
      console.log(`::warning::${app.slug}: 取れなかった: ${e.message}`);
      fs.rmSync(dest, { recursive: true, force: true });
    }
  }
  fs.writeFileSync(path.join(appsStatic, "versions.json"), JSON.stringify(versions, null, 2));
  setOutput("apps", built.join(","));
  console.log(`\n載せるアプリ: ${built.join(", ") || "（なし）"}`);
}

function checkApps() {
  let ng = 0;
  for (const app of apps) {
    const indexPath = path.join(appsStatic, app.slug, "index.json");
    if (!fs.existsSync(indexPath)) continue;
    const ids = new Set(Object.keys(JSON.parse(fs.readFileSync(indexPath, "utf8")).entries ?? {}));
    const missing = (app.stories ?? []).filter((id) => !ids.has(id));
    if (missing.length) {
      ng++;
      console.log(`::error::${app.slug}: 外から参照している story が無い: ${missing.join(", ")}`);
    } else {
      console.log(`OK  ${app.slug}（${ids.size} 本）`);
    }
  }
  // 1 つでも欠けたら公開しない。公開中のサイトは前の版のまま残る
  if (ng) process.exit(1);
}

function compose() {
  const hubBuild = path.join(hub, "storybook-static");
  if (!fs.existsSync(path.join(hubBuild, "index.html"))) {
    console.error("hub/storybook-static が無い。先に npm run build（DEMO_APPS を付けて）で組み立てる");
    process.exit(2);
  }
  fs.rmSync(siteDir, { recursive: true, force: true });
  fs.cpSync(hubBuild, siteDir, { recursive: true });
  // fetch で取れたアプリ（apps-static/ の下のフォルダ）を、そのまま /<slug>/ に置く
  const fetched = fs.existsSync(appsStatic) ? fs.readdirSync(appsStatic, { withFileTypes: true }).filter((d) => d.isDirectory()) : [];
  for (const d of fetched) {
    const from = path.join(appsStatic, d.name);
    if (fs.existsSync(path.join(from, "index.html"))) fs.cpSync(from, path.join(siteDir, d.name), { recursive: true });
  }
  const versions = path.join(appsStatic, "versions.json");
  fs.writeFileSync(path.join(siteDir, "versions.json"), fs.existsSync(versions) ? fs.readFileSync(versions) : "[]");
  // Cloudflare Pages は一番上の _headers だけを読む（アプリの中の _headers は効かない）
  fs.writeFileSync(
    path.join(siteDir, "_headers"),
    [
      "/*",
      // デモは検索の対象にしない（本文と画像はヘルプ・紹介ページの側に置く）
      "  X-Robots-Tag: noindex",
      // 埋め込んでよいページを絞る
      `  Content-Security-Policy: frame-ancestors ${site.frameAncestors.join(" ")}`,
      "  Referrer-Policy: strict-origin-when-cross-origin",
      "",
    ].join("\n"),
  );
  console.log(`組み立てた: ${siteDir}`);
}
