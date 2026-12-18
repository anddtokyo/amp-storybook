#!/usr/bin/env node
// 組み立てた Storybook（storybook-static/）を確かめる・撮る道具。アプリの storybook/ から npx で呼ぶ。
//
//   shopify-demo-kit check  [--dir storybook-static] [--out check-output] [--width 1150] [--only <id の一部>]
//     紙芝居（id が --demo で終わるストーリー）を待ち時間なしで最後まで動かし、ほかのストーリーは開けるかだけ見る。
//     エラーが出たり、紙芝居が最後（body[data-demo-done]）まで進まなかったりしたら、終了コード 1。
//     終わりの画面を <out>/<id>.png に残す（幅が 1150 以外なら <out>/w<幅>/）。
//
//   shopify-demo-kit record [--dir storybook-static] [--out check-output] [--width 1200] [--height 760] [--only …]
//     紙芝居をふつうの速さで動かし、<out>/<id>.gif と .mp4 に撮る（ffmpeg を使う。無ければ画像のまま残す）。
//
// 入っている Chrome を使うときは CHROMIUM_PATH で場所を渡す（npx playwright install を省ける）。
// playwright はアプリの storybook/ の devDependencies に入れる（この道具は入れない）。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";

const [command, ...rest] = process.argv.slice(2);
const { values: args } = parseArgs({
  args: rest,
  options: {
    dir: { type: "string", default: "storybook-static" },
    out: { type: "string", default: "check-output" },
    width: { type: "string" },
    height: { type: "string" },
    only: { type: "string" },
    timeout: { type: "string", default: "20000" },
  },
});

if (command !== "check" && command !== "record") {
  console.error("使い方: shopify-demo-kit <check|record> [--dir storybook-static] [--out check-output] [--width N] [--only 文字]");
  process.exit(2);
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("playwright が入っていない。アプリの storybook/ で npm i -D playwright を入れる");
  process.exit(2);
}

const dir = path.resolve(args.dir);
const indexPath = path.join(dir, "index.json");
if (!fs.existsSync(indexPath)) {
  console.error(`${indexPath} が無い。先に storybook build で組み立てる`);
  process.exit(2);
}
const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
const stories = Object.values(index.entries)
  .filter((e) => e.type === "story")
  .filter((e) => !args.only || e.id.includes(args.only));
const isDemo = (id) => id.endsWith("--demo");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
const server = http.createServer((req, res) => {
  let p = path.join(dir, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (p.endsWith(path.sep)) p = path.join(p, "index.html");
  if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

try {
  process.exitCode = command === "check" ? await check() : await record();
} finally {
  await browser.close();
  server.close();
}

async function check() {
  const width = Number(args.width ?? 1150);
  const outDir = path.resolve(args.out, width === 1150 ? "" : `w${width}`);
  fs.mkdirSync(outDir, { recursive: true });
  let failed = 0;
  for (const s of stories) {
    const page = await browser.newPage({ viewport: { width, height: 1200 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errors.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url().replace(base, "")}`));
    await page.goto(`${base}/iframe.html?id=${s.id}&viewMode=story&demo-speed=0`);
    try {
      if (isDemo(s.id)) await page.waitForSelector("body[data-demo-done]", { timeout: Number(args.timeout) });
      else await page.waitForSelector("#storybook-root > *", { timeout: Number(args.timeout) });
    } catch {
      const caption = await page.locator("body").getAttribute("data-demo-caption").catch(() => null);
      errors.push(isDemo(s.id) ? `紙芝居が最後まで進まなかった${caption ? `（止まった場面:「${caption}」）` : ""}` : "画面が出なかった");
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `${s.id}.png`), fullPage: true });
    const sbError = await page.locator("#error-message").textContent().catch(() => "");
    if (sbError?.trim()) errors.push(sbError.trim());
    console.log(`${errors.length ? "NG" : "OK"}  ${s.id}`);
    for (const e of errors) console.log(`    ${e.slice(0, 300)}`);
    if (errors.length) failed++;
    await page.close();
  }
  console.log(`\n${stories.length} 本中 ${failed} 本が NG（幅 ${width}px）`);
  return failed ? 1 : 0;
}

async function record() {
  const size = { width: Number(args.width ?? 1200), height: Number(args.height ?? 760) };
  const outDir = path.resolve(args.out);
  fs.mkdirSync(outDir, { recursive: true });
  const hasFfmpeg = (() => {
    try {
      execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  })();
  const FPS = 8;
  let failed = 0;
  for (const s of stories.filter((e) => isDemo(e.id))) {
    // Playwright の録画は専用の ffmpeg が要るので使わず、一定の間隔で画面を撮って、つなぐ
    const frames = fs.mkdtempSync(path.join(outDir, ".frames-"));
    const page = await browser.newPage({ viewport: size });
    await page.goto(`${base}/iframe.html?id=${s.id}&viewMode=story`);
    let n = 0;
    let doneAt = 0;
    const times = [];
    const started = Date.now();
    while (Date.now() - started < 180000) {
      const t = Date.now();
      times.push(t);
      await page.screenshot({ path: path.join(frames, `${String(n++).padStart(5, "0")}.png`) });
      if (!doneAt && (await page.locator("body[data-demo-done]").count())) doneAt = t;
      if (doneAt && t - doneAt > 1500) break;
      await page.waitForTimeout(Math.max(0, 1000 / FPS - (Date.now() - t)));
    }
    await page.close();
    if (!doneAt) {
      console.log(`最後まで進まなかった  ${s.id}`);
      failed++;
    }
    if (!hasFfmpeg) {
      console.log(`撮った（ffmpeg が無いので画像のまま）  ${frames}`);
      continue;
    }
    // 撮れた間隔は一定でないので、1 枚ごとの長さを書いた一覧からつなぐ（実際の速さで再生される）
    const list = times
      .map((t, i) => `file '${String(i).padStart(5, "0")}.png'\nduration ${(((times[i + 1] ?? t + 1000 / FPS) - t) / 1000).toFixed(3)}`)
      .join("\n");
    fs.writeFileSync(path.join(frames, "list.txt"), `${list}\nfile '${String(times.length - 1).padStart(5, "0")}.png'\n`);
    const input = ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(frames, "list.txt")];
    execFileSync("ffmpeg", [...input, "-vf", "fps=10,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", path.join(outDir, `${s.id}.gif`)]);
    execFileSync("ffmpeg", [...input, "-pix_fmt", "yuv420p", "-vf", `fps=24,scale=${size.width}:-2`, path.join(outDir, `${s.id}.mp4`)]);
    fs.rmSync(frames, { recursive: true });
    console.log(`撮った  ${s.id}`);
  }
  return failed ? 1 : 0;
}
