// 新しい App Bridge（CDN の app-bridge.js と、グローバルの shopify）の作り物。
//
// デモは Shopify 管理画面の外（ヘルプ・概要ページの iframe）で開くので、本物の App Bridge は動かない。
// アプリが呼ぶ shopify.toast.show() などを、画面の中で見える形か「何もしない」で受ける。
// 名前と形は @shopify/app-bridge-types（0.7 系）の ShopifyGlobal に合わせている。
// ここに無い API を呼んだときは、何もしない関数（Promise を返す）が答え、呼ばれた記録だけ残る。
//
// App Bridge React 3（@shopify/app-bridge-react のモジュールを差し替える方式）は、別の道具（./app-bridge-v3）。
import { showToast, hideToast } from "./toast.js";

export interface ShopifyCall {
  api: string;
  args: unknown[];
}

export interface InstallShopifyOptions {
  apiKey?: string;
  shop?: string;
  locale?: string;
  /** shopify.user() の答え */
  user?: Record<string, unknown>;
  /** shopify.resourcePicker() の答え（選ばれた品物など）。既定は「選ばずに閉じた」 */
  resourcePicker?: unknown;
  /** そのほかの API を上書きする */
  overrides?: Record<string, unknown>;
}

const calls: ShopifyCall[] = [];

/** 作り物の shopify が呼ばれた記録（紙芝居の確認で「保存のトーストが出たか」などを見る） */
export function getShopifyCalls(): readonly ShopifyCall[] {
  return calls;
}

export function clearShopifyCalls() {
  calls.length = 0;
}

function record(api: string, args: unknown[]) {
  calls.push({ api, args });
}

function overlayFor(id: string): (Element & { showOverlay?: () => void; hideOverlay?: () => void; toggleOverlay?: () => void }) | null {
  return document.getElementById(id);
}

/** 何もしない（Promise を返す）関数を、どの名前で引いても返す入れ物 */
function noopNamespace(name: string, impl: Record<string, unknown> = {}): any {
  return new Proxy(impl, {
    get(target, key) {
      if (key in target) return target[key as string];
      if (typeof key === "symbol" || key === "then") return undefined;
      return (...args: unknown[]) => {
        record(`${name}.${key}`, args);
        return Promise.resolve(undefined);
      };
    },
  });
}

export function installShopifyGlobal(opts: InstallShopifyOptions = {}) {
  const win = window as unknown as { shopify?: unknown };
  const config = {
    apiKey: opts.apiKey ?? "demo",
    shop: opts.shop ?? "demo-shop.myshopify.com",
    locale: opts.locale ?? "ja",
    host: "",
  };
  const loadingState = { on: false };

  const impl: Record<string, unknown> = {
    config,
    origin: window.location.origin,
    ready: Promise.resolve(),
    environment: { mobile: false, embedded: false, pos: false, intent: false },
    loading: (isLoading?: boolean) => {
      record("loading", [isLoading]);
      loadingState.on = isLoading ?? true;
    },
    idToken: async () => {
      record("idToken", []);
      return "demo-id-token";
    },
    user: async () => {
      record("user", []);
      return opts.user ?? { name: "デモ", accountAccess: "Account owner" };
    },
    toast: {
      show: (message: string, o?: { duration?: number; isError?: boolean }) => {
        record("toast.show", [message, o]);
        return showToast(message, o);
      },
      hide: (id: string) => {
        record("toast.hide", [id]);
        hideToast(id);
      },
    },
    modal: {
      show: async (id: string) => {
        record("modal.show", [id]);
        const el = overlayFor(id);
        if (el?.showOverlay) el.showOverlay();
        else el?.setAttribute("open", "");
      },
      hide: async (id: string) => {
        record("modal.hide", [id]);
        const el = overlayFor(id);
        if (el?.hideOverlay) el.hideOverlay();
        else el?.removeAttribute("open");
      },
      toggle: async (id: string) => {
        record("modal.toggle", [id]);
        const el = overlayFor(id);
        if (el?.toggleOverlay) el.toggleOverlay();
        else el?.toggleAttribute("open");
      },
    },
    saveBar: {
      // 保存バーは管理画面の上の枠に出るもの。デモの iframe には出さない
      show: async (id: string) => record("saveBar.show", [id]),
      hide: async (id: string) => record("saveBar.hide", [id]),
      toggle: async (id: string) => record("saveBar.toggle", [id]),
      leaveConfirmation: async () => record("saveBar.leaveConfirmation", []),
    },
    resourcePicker: async (o: unknown) => {
      record("resourcePicker", [o]);
      return opts.resourcePicker;
    },
    scopes: noopNamespace("scopes", {
      query: async () => ({ granted: [], required: [], optional: [] }),
    }),
    ...opts.overrides,
  };

  const shopify = new Proxy(impl, {
    get(target, key) {
      if (key in target) return target[key as string];
      if (typeof key === "symbol" || key === "then") return undefined;
      return noopNamespace(String(key));
    },
  });
  win.shopify = shopify;
  defineAppBridgeElements();
  return shopify;
}

/**
 * App Bridge の部品（管理画面の枠に出るもの）を、デモの中では出さないようにする。
 * 定義しないと、中に書いた文字やボタンがそのまま画面に出てしまう。
 * ui-modal は、shopify.modal.show(id) か open 属性で、画面の上に重ねて出す。
 */
export function defineAppBridgeElements(registry: CustomElementRegistry = customElements) {
  const hidden = ["ui-title-bar", "ui-nav-menu", "s-app-nav", "ui-save-bar"];
  for (const name of hidden) {
    if (registry.get(name)) continue;
    registry.define(
      name,
      class extends HTMLElement {
        connectedCallback() {
          this.style.display = "none";
        }
      },
    );
  }
  if (!registry.get("ui-modal")) {
    registry.define("ui-modal", DemoUiModal);
  }
}

class DemoUiModal extends HTMLElement {
  static observedAttributes = ["open"];
  connectedCallback() {
    this.render();
  }
  attributeChangedCallback() {
    this.render();
  }
  show() {
    this.setAttribute("open", "");
  }
  hide() {
    this.removeAttribute("open");
  }
  private render() {
    const open = this.hasAttribute("open");
    Object.assign(this.style, open
      ? {
          display: "block",
          position: "fixed",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          minWidth: "min(620px, 90vw)",
          maxHeight: "80vh",
          overflow: "auto",
          background: "#fff",
          borderRadius: "12px",
          boxShadow: "0 0 0 100vmax rgba(0, 0, 0, 0.5), 0 4px 20px rgba(0, 0, 0, 0.3)",
          zIndex: "2147483000",
        }
      : { display: "none" });
  }
}
