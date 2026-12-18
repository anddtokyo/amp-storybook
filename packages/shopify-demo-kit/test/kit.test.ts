import { afterEach, describe, expect, it } from "vitest";
import { installFixedNow, uninstallFixedNow } from "../src/clock";
import { polarisScriptUrl } from "../src/polaris";
import { clearShopifyCalls, getShopifyCalls, installShopifyGlobal } from "../src/shopify-global";
import { clearCaption, show } from "../src/narrate";

describe("時刻の固定", () => {
  afterEach(() => uninstallFixedNow());
  it("引数なしの new Date() と Date.now() だけ固定する", () => {
    installFixedNow("2026-12-14T10:00:00+09:00");
    expect(new Date().toISOString()).toBe("2026-12-14T01:00:00.000Z");
    expect(Date.now()).toBe(Date.parse("2026-12-14T01:00:00Z"));
    expect(new Date("2026-01-01T00:00:00Z").getUTCFullYear()).toBe(2026);
  });
});

describe("Polaris の読み込み先", () => {
  it("版を固定した URL にする", () => {
    expect(polarisScriptUrl()).toBe("https://cdn.shopify.com/shopifycloud/polaris-1.1.js");
    expect(() => polarisScriptUrl("1")).toThrow();
  });
});

describe("window.shopify の作り物", () => {
  it("トーストを画面に出し、呼ばれた記録を残す", async () => {
    clearShopifyCalls();
    const shopify = installShopifyGlobal() as any;
    const id = shopify.toast.show("保存しました");
    expect(document.getElementById(id)?.textContent).toBe("保存しました");
    expect(await shopify.idToken()).toBe("demo-id-token");
    // 用意していない API も落ちずに答える
    await shopify.intents.invoke("edit:shopify/Product");
    expect(getShopifyCalls().map((c) => c.api)).toEqual(["toast.show", "idToken", "intents.invoke"]);
  });

  it("ui-title-bar は出さず、ui-modal は open のときだけ出す", async () => {
    const shopify = installShopifyGlobal() as any;
    document.body.innerHTML = `<ui-title-bar title="x"><button>押せない</button></ui-title-bar><ui-modal id="m"><p>中身</p></ui-modal>`;
    expect((document.querySelector("ui-title-bar") as HTMLElement).style.display).toBe("none");
    const modal = document.getElementById("m") as HTMLElement;
    expect(modal.style.display).toBe("none");
    await shopify.modal.show("m");
    expect(modal.style.display).toBe("block");
  });
});

describe("紙芝居の帯", () => {
  it("説明を出し、最後に終わりの印を付ける", async () => {
    history.replaceState(null, "", "/?demo-speed=0");
    document.body.innerHTML = `<div id="root"></div>`;
    const root = document.getElementById("root")!;
    await show(root, "押します");
    expect(document.body.dataset.demoCaption).toBe("押します");
    expect(document.getElementById("amp-demo-caption")?.textContent).toBe("押します");
    clearCaption(root);
    expect(document.body.dataset.demoDone).toBe("true");
    expect(document.getElementById("amp-demo-caption")).toBeNull();
  });
});
