// Polaris web components を、版を固定して読み込む。
//
// Shopify の CDN の polaris-1.js（と polaris.js）は、新しい版が出ると自動で上がる。
// デモと撮影は版が変わると画像が変わるので、polaris-<major>.<minor>.js（例 polaris-1.1.js）を読む。
// 上げるときは、この既定値かアプリの指定を変える PR で、紙芝居の動画と画像を見比べてから上げる。
// 版の決まり: https://shopify.dev/docs/api/app-home/v1.1/web-components/versioning

/** 既定で読む版（2026-12 時点の最新の安定版） */
export const DEFAULT_POLARIS_VERSION = "1.1";

export function polarisScriptUrl(version: string = DEFAULT_POLARIS_VERSION) {
  if (!/^\d+\.\d+$/.test(version)) {
    throw new Error(`Polaris の版は「1.1」のように major.minor で固定する（自動で上がる「1」は使わない）: ${version}`);
  }
  return `https://cdn.shopify.com/shopifycloud/polaris-${version}.js`;
}

let loading: Promise<void> | undefined;

/**
 * Polaris web components を読み込み、部品が使えるようになるまで待つ。
 * Storybook では preview の beforeAll か loaders から呼ぶ。2 回目以降は同じ読み込みを待つだけ。
 */
export function loadPolaris({ version = DEFAULT_POLARIS_VERSION, doc = document } = {}): Promise<void> {
  if (loading) return loading;
  const src = polarisScriptUrl(version);
  loading = new Promise<void>((resolve, reject) => {
    const s = doc.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Polaris を読み込めなかった: ${src}`));
    doc.head.appendChild(s);
  }).then(() => doc.defaultView!.customElements.whenDefined("s-button").then(() => undefined));
  return loading;
}
