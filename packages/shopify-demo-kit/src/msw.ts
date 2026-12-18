// MSW（API の答えを用意する仕組み）を、公開と同じ形で動くように起動する。
//
// 公開先は https://demo.amp.tokyo/<app>/ のようにサブパスの下なので、Service Worker のファイルは
// Storybook と同じ場所（document.baseURI 基準）から読む。msw-storybook-addon 3 の addonMsw に渡す。
//
//   import addonMsw from "msw-storybook-addon";
//   import { createMswSetup } from "@anddtokyo/shopify-demo-kit/msw";
//   export default definePreview({ addons: [addonMsw(createMswSetup(handlers))], ... });
import type { RequestHandler } from "msw";
import { setupWorker } from "msw/browser";

export interface MswSetupOptions {
  /** 答えを用意していないと知らせる API のパスの頭（既定 /api/）。画面の素材（js・css・画像）は素通しにする */
  apiPrefix?: string | string[];
  /** Service Worker のファイル名（storybook の staticDirs に置いたもの） */
  workerFile?: string;
}

export function createMswSetup(handlers: RequestHandler[], { apiPrefix = "/api/", workerFile = "mockServiceWorker.js" }: MswSetupOptions = {}) {
  const prefixes = Array.isArray(apiPrefix) ? apiPrefix : [apiPrefix];
  return async () => {
    const worker = setupWorker(...handlers);
    await worker.start({
      quiet: true,
      serviceWorker: { url: new URL(workerFile, document.baseURI).pathname },
      onUnhandledRequest: (req, print) => {
        const path = new URL(req.url).pathname;
        if (prefixes.some((p) => path.startsWith(p))) print.error();
      },
    });
    return worker;
  };
}
