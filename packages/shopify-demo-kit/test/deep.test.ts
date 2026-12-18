import { describe, expect, it, beforeEach } from "vitest";
import { deepQueryAll, findButtonDeep, queryButtonDeep, queryByLabelDeep, setValueDeep } from "../src/deep";

// Polaris web components と同じ作り（外側に label 属性、Shadow DOM の中に <label> と <input>）の部品
class FakeTextField extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<label for="i">${this.getAttribute("label")}</label><input id="i" />`;
  }
}
class FakeButton extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: "open" }).innerHTML = `<button><slot></slot></button>`;
  }
}
customElements.define("x-text-field", FakeTextField);
customElements.define("s-button", FakeButton);

describe("Shadow DOM の中を探す", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="app">
        <x-text-field label="商品タグ"></x-text-field>
        <s-button>保存する</s-button>
        <label for="plain">ふつうの欄</label><input id="plain" />
        <div id="host"></div>
      </div>`;
    const host = document.getElementById("host")!;
    host.attachShadow({ mode: "open" }).innerHTML = `<label>入れ子 <input name="nested" /></label>`;
  });

  it("label 属性から Shadow DOM の中の入力欄を返す", () => {
    const el = queryByLabelDeep(document, "商品タグ");
    expect(el?.tagName).toBe("INPUT");
    expect((el?.getRootNode() as ShadowRoot).host.tagName).toBe("X-TEXT-FIELD");
  });

  it("<label for> と、Shadow DOM の中の <label> の中の入力欄", () => {
    expect(queryByLabelDeep(document, "ふつうの欄")?.id).toBe("plain");
    expect(queryByLabelDeep(document, /入れ子/)?.getAttribute("name")).toBe("nested");
  });

  it("ボタンを見えている文字で探す", async () => {
    expect(queryButtonDeep(document, "保存する")?.tagName).toBe("S-BUTTON");
    await expect(findButtonDeep(document, "無いボタン", { timeout: 100 })).rejects.toThrow("ボタン「無いボタン」");
  });

  it("deepQueryAll は Shadow DOM の中も数える", () => {
    expect(deepQueryAll(document, "input").length).toBe(3);
  });

  it("setValueDeep は値を入れて input を送る", () => {
    const input = queryByLabelDeep(document, "商品タグ") as HTMLInputElement;
    let fired = 0;
    input.addEventListener("input", () => fired++);
    setValueDeep(input, "クール便");
    expect(input.value).toBe("クール便");
    expect(fired).toBe(1);
  });
});
