import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineMain } from "@storybook/react-vite/node";

const here = path.dirname(fileURLToPath(import.meta.url));
const { apps } = JSON.parse(fs.readFileSync(path.join(here, "../apps.json"), "utf8")) as {
  apps: { slug: string; title: string }[];
};

// 公開するとき（scripts/assemble.mjs）は、組み立てが取れたアプリだけを DEMO_APPS（slug をカンマ区切り）で渡す。
// 取れなかったアプリまで並べると、ハブの一覧に読み込めないまとまりが出るため。
// 手元で見るときは DEMO_DEV_REFS="shipping-custom=http://localhost:6007" のように、動かしているアプリの Storybook を渡す。
function parsePairs(v: string | undefined) {
  return Object.fromEntries(
    (v ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const i = s.indexOf("=");
        return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 1)];
      }),
  );
}

export default defineMain({
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  refs: (_config, { configType }) => {
    const urls: Record<string, string> =
      configType === "DEVELOPMENT"
        ? parsePairs(process.env.DEMO_DEV_REFS)
        : // ハブと同じドメインの相対パス。プレビュー（*.pages.dev）でも本番（demo.amp.tokyo）でも同じで動く
          Object.fromEntries(Object.keys(parsePairs(process.env.DEMO_APPS)).map((slug) => [slug, `/${slug}`]));
    // apps.json に無い slug（CI で試す見本など）は、slug をそのまま名前にする
    const title = (slug: string) => apps.find((a) => a.slug === slug)?.title ?? slug;
    return Object.fromEntries(Object.entries(urls).map(([slug, url]) => [slug, { title: title(slug), url }]));
  },
});
