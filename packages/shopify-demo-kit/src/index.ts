// @anddtokyo/shopify-demo-kit
// Shopify アプリのデモ用 Storybook（ヘルプ・概要ページに埋め込む紙芝居と、撮影用の画面）の共通の道具。
// React に依存しない部分だけをここから出す。React の道具は ./react、App Bridge React 3 の作り物は ./app-bridge-v3、
// MSW の起動は ./msw、日本語の書体は ./fonts.css から読む。
export { configureNarration, show, pause, stepMs, spotlight, clearSpotlight, clearCaption, boundingRect } from "./narrate.js";
export type { NarrationOptions } from "./narrate.js";
export { installFixedNow, uninstallFixedNow } from "./clock.js";
export { fitToWidth, pageZoom } from "./fit.js";
export {
  walkDeep,
  deepQuery,
  deepQueryAll,
  innerControl,
  queryByLabelDeep,
  queryButtonDeep,
  findByLabelDeep,
  findButtonDeep,
  waitForDeep,
  setValueDeep,
} from "./deep.js";
export type { TextMatch } from "./deep.js";
export { DEFAULT_POLARIS_VERSION, polarisScriptUrl, loadPolaris } from "./polaris.js";
export { installShopifyGlobal, defineAppBridgeElements, getShopifyCalls, clearShopifyCalls } from "./shopify-global.js";
export type { InstallShopifyOptions, ShopifyCall } from "./shopify-global.js";
export { showToast, hideToast } from "./toast.js";
