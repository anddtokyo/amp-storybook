// 紙芝居の進め方。ストーリーの play 関数から使う。
//
//   await show(canvasElement, "「料金ルールを追加する」を押します");
//   await spotlight(button);
//   await userEvent.click(button);
//   ...
//   clearCaption(canvasElement);
//
// 説明文は画面の下に帯で出す。撮影や確認の道具が場面と終わりを知れるよう、
// body の data-demo-caption（今の説明）と data-demo-done（終わった）に印を付ける。
import { pageZoom } from "./fit.js";

const CAPTION_ID = "amp-demo-caption";
const RING_ID = "amp-demo-ring";

export interface NarrationOptions {
  /** 説明の帯の下端と画面の下端の間（px）。アプリの画面の下に固定のボタン帯があるときは、その上に出す */
  captionBottom: number;
  /** 囲みの色 */
  ringColor: string;
  /** 1 場面の長さ（ms）。URL の ?demo-speed= が優先 */
  stepMs: number;
  /** 説明 1 文字ごとに足す長さ（ms）。長い説明ほど長く見せる */
  msPerChar: number;
}

const options: NarrationOptions = {
  captionBottom: 84,
  ringColor: "#ff6b00",
  stepMs: 1200,
  msPerChar: 60,
};

/** 帯の位置や速さをアプリごとに変える。.storybook/preview で 1 回呼ぶ */
export function configureNarration(next: Partial<NarrationOptions>) {
  Object.assign(options, next);
}

/** 1 場面の長さ（ms）。URL に ?demo-speed=0 を付けると待たない（確認の道具が使う） */
export function stepMs() {
  const v = new URLSearchParams(globalThis.location?.search ?? "").get("demo-speed");
  return v === null || v === "" || Number.isNaN(Number(v)) ? options.stepMs : Number(v);
}

export const pause = (ms = stepMs()) => new Promise<void>((r) => setTimeout(r, ms));

/** 説明の帯を出して、読み終わるまで待つ */
export async function show(canvasElement: Element, text: string) {
  const doc = canvasElement.ownerDocument;
  let el = doc.getElementById(CAPTION_ID);
  if (!el) {
    el = doc.createElement("div");
    el.id = CAPTION_ID;
    el.setAttribute("role", "status");
    Object.assign(el.style, {
      position: "fixed",
      left: "50%",
      transform: "translateX(-50%)",
      maxWidth: "80%",
      padding: "10px 18px",
      borderRadius: "999px",
      background: "rgba(32, 34, 35, 0.88)",
      color: "#fff",
      font: "600 15px/1.5 'Noto Sans JP', 'Hiragino Sans', sans-serif",
      zIndex: "2147483647",
      pointerEvents: "none",
    } satisfies Partial<CSSStyleDeclaration>);
    doc.body.appendChild(el);
  }
  el.style.bottom = `${options.captionBottom}px`;
  delete doc.body.dataset.demoDone;
  // 画面を縮めていても、帯の文字は元の大きさで出す
  el.style.setProperty("zoom", String(1 / pageZoom(doc)));
  el.textContent = text;
  doc.body.dataset.demoCaption = text;
  const base = stepMs();
  await pause(base === 0 ? 0 : base + text.length * options.msPerChar);
}

/** 最後の場面のあと、帯と囲みを消して「終わった」印を付ける */
export function clearCaption(canvasElement: Element) {
  const doc = canvasElement.ownerDocument;
  doc.getElementById(CAPTION_ID)?.remove();
  clearSpotlight(doc);
  delete doc.body.dataset.demoCaption;
  doc.body.dataset.demoDone = "true";
}

/**
 * 次に触る所を枠で囲み、画面の真ん中に見えるようにする。
 * 埋め込み先の iframe は高さが限られるので、縦に長い画面ではこれで追う。
 * Polaris web components の部品は、外側（host）を渡せばよい。
 */
export async function spotlight(el: Element, { pad = 6 } = {}) {
  const doc = el.ownerDocument;
  el.scrollIntoView?.({ block: "center", behavior: stepMs() === 0 ? "auto" : "smooth" });
  await pause(Math.min(stepMs(), 400));
  let ring = doc.getElementById(RING_ID);
  if (!ring) {
    ring = doc.createElement("div");
    ring.id = RING_ID;
    Object.assign(ring.style, {
      position: "fixed",
      borderRadius: "8px",
      pointerEvents: "none",
      zIndex: "2147483646",
      transition: "all 0.25s ease",
    } satisfies Partial<CSSStyleDeclaration>);
    doc.body.appendChild(ring);
  }
  ring.style.border = `3px solid ${options.ringColor}`;
  ring.style.boxShadow = `0 0 0 4px ${options.ringColor}33`;
  // 枠は画面の縮みを割り戻し、getBoundingClientRect の値（縮んだあとの位置）そのままで置く
  ring.style.setProperty("zoom", String(1 / pageZoom(doc)));
  const r = boundingRect(el);
  Object.assign(ring.style, {
    left: `${r.left - pad}px`,
    top: `${r.top - pad}px`,
    width: `${r.width + pad * 2}px`,
    height: `${r.height + pad * 2}px`,
    display: "block",
  });
}

export function clearSpotlight(doc: Document) {
  doc.getElementById(RING_ID)?.remove();
}

/**
 * 要素の外枠。Polaris web components の外側は display: contents で大きさを持たないので、
 * そのときは Shadow DOM の中身（無ければ子）を合わせた枠にする。
 */
export function boundingRect(el: Element): DOMRect {
  const r = el.getBoundingClientRect();
  if (r.width > 0 || r.height > 0) return r;
  const parts = [...(el.shadowRoot?.children ?? []), ...el.children]
    .map((c) => boundingRect(c))
    .filter((p) => p.width > 0 || p.height > 0);
  if (!parts.length) return r;
  const left = Math.min(...parts.map((p) => p.left));
  const top = Math.min(...parts.map((p) => p.top));
  const right = Math.max(...parts.map((p) => p.right));
  const bottom = Math.max(...parts.map((p) => p.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}
