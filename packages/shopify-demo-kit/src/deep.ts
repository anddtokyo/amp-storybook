// Shadow DOM の中まで届く探し方。
//
// Polaris web components（<s-text-field label="…"> など）は、ラベルの文字や入力欄を Shadow DOM の中に描く。
// Testing Library の getByLabelText や getByRole("button") はそこに届かないので、紙芝居の操作はこちらで探す。
// 外側（light DOM）に書いた文字（<s-button>保存</s-button> の「保存」など）は、ふつうの探し方でも見つかる。

export type TextMatch = string | RegExp;

type Root = Document | Element | ShadowRoot;

function matches(text: string | null | undefined, want: TextMatch) {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  return typeof want === "string" ? t === want : want.test(t);
}

/** root とその中のすべての（open な）Shadow DOM を、上から順にたどる */
export function* walkDeep(root: Root): Generator<Element> {
  const start: Element[] =
    root instanceof Element ? [root] : Array.from((root as Document | ShadowRoot).children);
  const stack = [...start].reverse();
  while (stack.length) {
    const el = stack.pop()!;
    yield el;
    const kids = [...(el.shadowRoot ? Array.from(el.shadowRoot.children) : []), ...Array.from(el.children)];
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
}

/** querySelectorAll の Shadow DOM 越え版 */
export function deepQueryAll<E extends Element = Element>(root: Root, selector: string): E[] {
  const out: E[] = [];
  for (const el of walkDeep(root)) if (el.matches(selector)) out.push(el as E);
  return out;
}

export function deepQuery<E extends Element = Element>(root: Root, selector: string): E | null {
  for (const el of walkDeep(root)) if (el.matches(selector)) return el as E;
  return null;
}

const CONTROL = "input, textarea, select, button, [role=switch], [role=checkbox], [role=radio], [role=combobox], [contenteditable=true]";

/** Polaris の部品なら Shadow DOM の中の本当の入力欄、そうでなければその要素 */
export function innerControl(el: Element): Element {
  if (el.matches(CONTROL)) return el;
  return (el.shadowRoot && deepQuery(el.shadowRoot, CONTROL)) ?? el.querySelector(CONTROL) ?? el;
}

/**
 * ラベルの文字から入力欄を探す（すぐ返す。無ければ null）。
 * 1. label 属性（<s-text-field label="商品タグ">）→ その部品の中の入力欄
 * 2. <label> 要素（Shadow DOM の中も）→ for で指す要素か、中の入力欄
 * 3. aria-label
 */
export function queryByLabelDeep(root: Root, label: TextMatch): Element | null {
  for (const el of walkDeep(root)) {
    if (el.hasAttribute("label") && matches(el.getAttribute("label"), label)) return innerControl(el);
  }
  for (const el of walkDeep(root)) {
    if (el.tagName !== "LABEL" || !matches(el.textContent, label)) continue;
    const forId = el.getAttribute("for");
    if (forId) {
      const scope = el.getRootNode() as Document | ShadowRoot;
      const target = scope.getElementById?.(forId) ?? null;
      if (target) return innerControl(target);
    }
    const inside = el.querySelector(CONTROL);
    if (inside) return inside;
  }
  for (const el of walkDeep(root)) {
    if (matches(el.getAttribute("aria-label"), label)) return innerControl(el);
  }
  return null;
}

/**
 * 文字からボタンを探す（すぐ返す。無ければ null）。
 * <s-button>・<button>・role=button・<s-link>・<a> の、見えている文字（light DOM）か aria-label で探す。
 * Polaris のボタンは外側（host）を返す。click() は host に送れば中のボタンに届く。
 */
export function queryButtonDeep(root: Root, name: TextMatch): Element | null {
  const sel = "s-button, s-clickable, s-link, button, a, [role=button]";
  for (const el of walkDeep(root)) {
    if (!el.matches(sel)) continue;
    if (matches(el.textContent, name) || matches(el.getAttribute("aria-label"), name) || matches(el.getAttribute("accessibilitylabel"), name)) return el;
  }
  return null;
}

/** 見つかるまで待つ（既定 3 秒）。見つからなければ、何を探したかを書いて投げる */
export async function waitForDeep<T>(
  find: () => T | null | undefined,
  { timeout = 3000, interval = 50, what = "要素" }: { timeout?: number; interval?: number; what?: string } = {},
): Promise<T> {
  const until = Date.now() + timeout;
  for (;;) {
    const found = find();
    if (found) return found;
    if (Date.now() > until) throw new Error(`${what}が見つからない（${timeout}ms 待った）`);
    await new Promise((r) => setTimeout(r, interval));
  }
}

export const findByLabelDeep = (root: Root, label: TextMatch, opts?: { timeout?: number }) =>
  waitForDeep(() => queryByLabelDeep(root, label), { ...opts, what: `ラベル「${label}」の入力欄` });

export const findButtonDeep = (root: Root, name: TextMatch, opts?: { timeout?: number }) =>
  waitForDeep(() => queryButtonDeep(root, name), { ...opts, what: `ボタン「${name}」` });

/**
 * 入力欄に文字を入れる。Shadow DOM の中の input にも効くよう、値を入れて input と change を送る。
 * userEvent.type が届かない所で使う（1 文字ずつの見た目は出ない）。
 */
export function setValueDeep(control: Element, value: string) {
  const el = innerControl(control) as HTMLInputElement | HTMLTextAreaElement;
  const proto = Object.getPrototypeOf(el);
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
}
