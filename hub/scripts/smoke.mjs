#!/usr/bin/env node
// 組み立てたサイト（hub/site/）を開いて、ハブの一覧にアプリのまとまりが出るか、埋め込みの URL で紙芝居が最後まで動くかを見る。
//
//   node scripts/smoke.mjs <slug> <紙芝居の story id>
//
// 入っている Chrome を使うときは CHROMIUM_PATH で場所を渡す。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const [slug, storyId] = process.argv.slice(2);
if (!slug || !storyId) {
  console.error("使い方: node scripts/smoke.mjs <slug> <紙芝居の story id>");
  process.exit(2);
}
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../site");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  let p = path.join(dir, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
  if (!p.startsWith(dir) || !fs.existsSync(p)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
let ng = 0;
try {
  const page = await browser.newPage();
  await page.goto(`${base}/`);
  // ハブの左の一覧に、アプリのまとまり（refs）の名前と、その中のストーリーの並び（「管理画面」など）が出る
  const { apps } = JSON.parse(fs.readFileSync(path.join(dir, "..", "apps.json"), "utf8"));
  const title = apps.find((a) => a.slug === slug)?.title ?? slug;
  try {
    await page.getByText(title, { exact: true }).first().waitFor({ timeout: 20000 });
    await page.locator(`[data-ref-id="${slug}"], [data-ref="${slug}"]`).or(page.getByText("管理画面", { exact: true })).first().waitFor({ timeout: 20000 });
    console.log(`OK  ハブの一覧に「${title}」のまとまりが出た`);
  } catch {
    ng++;
    console.log(`NG  ハブの一覧に「${title}」のまとまりが出ない`);
  }
  await page.screenshot({ path: path.join(dir, "..", "smoke-hub.png") });
  const embed = await browser.newPage();
  await embed.goto(`${base}/${slug}/iframe.html?id=${storyId}&viewMode=story&demo-speed=0`);
  try {
    await embed.waitForSelector("body[data-demo-done]", { timeout: 20000 });
    console.log(`OK  /${slug}/iframe.html?id=${storyId} が最後まで動いた`);
  } catch {
    ng++;
    console.log(`NG  /${slug}/iframe.html?id=${storyId} が最後まで動かない`);
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(ng ? 1 : 0);
