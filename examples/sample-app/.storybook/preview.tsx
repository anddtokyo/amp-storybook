import { definePreview } from "@storybook/react-vite";
import addonMsw from "msw-storybook-addon";
import "@anddtokyo/shopify-demo-kit/fonts.css";
import { configureNarration, installFixedNow, installShopifyGlobal, clearShopifyCalls } from "@anddtokyo/shopify-demo-kit";
import { createMswSetup } from "@anddtokyo/shopify-demo-kit/msw";
import { handlers, resetDb } from "../src/mocks";

// 画面に出る「今日」を固定し、撮るたびに同じ画像になるようにする
installFixedNow("2026-12-14T10:00:00+09:00");
// 新しい App Bridge（グローバルの shopify）の作り物。トーストは画面の下に出る
installShopifyGlobal({ shop: "demo-shop.myshopify.com" });
// この見本の画面には下の固定のボタン帯が無いので、説明の帯は下に寄せる
configureNarration({ captionBottom: 24 });

export default definePreview({
  // API はにせものの答え（src/mocks.ts）を返す
  addons: [addonMsw(createMswSetup(handlers))],
  // ストーリーを開くたびに、お店の状態を最初に戻す
  beforeEach: () => {
    resetDb();
    clearShopifyCalls();
  },
  parameters: {
    layout: "fullscreen",
  },
});
