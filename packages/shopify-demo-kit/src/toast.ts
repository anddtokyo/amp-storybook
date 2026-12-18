// 管理画面のトースト（画面の下に少しだけ出る知らせ）を、デモの iframe の中に出す。
// 「保存しました」のような知らせは操作の結果なので、紙芝居でも見えるほうが分かりやすい。

const STACK_ID = "amp-demo-toasts";
let seq = 0;

export function showToast(message: string, opts: { duration?: number; isError?: boolean } = {}): string {
  const doc = document;
  let stack = doc.getElementById(STACK_ID);
  if (!stack) {
    stack = doc.createElement("div");
    stack.id = STACK_ID;
    stack.setAttribute("role", "status");
    Object.assign(stack.style, {
      position: "fixed",
      left: "50%",
      bottom: "24px",
      transform: "translateX(-50%)",
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      alignItems: "center",
      zIndex: "2147483645",
      pointerEvents: "none",
    } satisfies Partial<CSSStyleDeclaration>);
    doc.body.appendChild(stack);
  }
  const id = `demo-toast-${++seq}`;
  const el = doc.createElement("div");
  el.id = id;
  el.textContent = message;
  Object.assign(el.style, {
    padding: "10px 16px",
    borderRadius: "8px",
    background: opts.isError ? "#8e1f0b" : "#303030",
    color: "#fff",
    font: "500 14px/1.4 'Noto Sans JP', sans-serif",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.25)",
  } satisfies Partial<CSSStyleDeclaration>);
  stack.appendChild(el);
  setTimeout(() => hideToast(id), opts.duration ?? 5000);
  return id;
}

export function hideToast(id: string) {
  document.getElementById(id)?.remove();
}
