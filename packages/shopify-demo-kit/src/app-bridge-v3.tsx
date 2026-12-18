// App Bridge React 3（@shopify/app-bridge-react 3 系）の作り物。
//
// App Bridge は Shopify 管理画面の中でしか動かない。デモは管理画面の外（ヘルプ・概要ページの iframe）で開くので、
// アプリの Storybook の設定（.storybook/main.ts の viteFinal）で、次のモジュールをこのファイルに向ける。
//
//   { find: /^@shopify\/app-bridge-react(\/.*)?$/, replacement: require.resolve("@anddtokyo/shopify-demo-kit/app-bridge-v3") }
//   { find: /^@shopify\/app-bridge-utils(\/.*)?$/, ... }
//   { find: /^@shopify\/app-bridge\/actions$/, ... }
//
// 画面遷移（useNavigate）は react-router-dom 6 以上の useNavigate に渡す。API の呼び出し（authenticatedFetch）は
// ふつうの fetch にし、答えは MSW のハンドラーが返す。足りない部品は、アプリで使っているものだけ足していく。
import { useEffect, type PropsWithChildren } from "react";
import { useNavigate as useRouterNavigate } from "react-router-dom";
import { showToast, hideToast } from "./toast.js";

const app = { dispatch: () => {}, subscribe: () => () => {}, getState: async () => ({}) };

export function Provider({ children }: PropsWithChildren<Record<string, unknown>>) {
  return <>{children}</>;
}

/** 管理画面の上部に出る読み込み中の帯。デモでは出さない */
export function Loading() {
  return null;
}

/** 管理画面の上部の題名。デモでは出さない */
export function TitleBar() {
  return null;
}

/** 管理画面の上部の保存バー。デモでは出さない */
export function ContextualSaveBar() {
  return null;
}

/** トースト。デモでは画面の下に出す */
export function Toast({ content, error, duration, onDismiss }: { content: string; error?: boolean; duration?: number; onDismiss?: () => void }) {
  useEffect(() => {
    const id = showToast(content, { isError: error, duration });
    const t = setTimeout(() => onDismiss?.(), duration ?? 5000);
    return () => {
      clearTimeout(t);
      hideToast(id);
    };
    // 出すのは開いたとき 1 回だけ（onDismiss は描き直しのたびに変わるので見ない）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, error, duration]);
  return null;
}

export const useAppBridge = () => app;

/** API は MSW のハンドラーが答える */
export const authenticatedFetch = (_app?: unknown) => (uri: RequestInfo | URL, options?: RequestInit) => fetch(uri, options);

export const useAuthenticatedFetch = () => authenticatedFetch(app);

export const getSessionToken = async (_app?: unknown) => "demo-session-token";

export const useNavigate = () => {
  const navigate = useRouterNavigate();
  return (to: string | { name?: string; path?: string }) => navigate(typeof to === "string" ? to : to.path ?? "/");
};

export const Redirect = {
  Action: { APP: "APP", ADMIN_PATH: "ADMIN_PATH", ADMIN_SECTION: "ADMIN_SECTION", REMOTE: "REMOTE" },
  create: (_app?: unknown) => ({ dispatch: () => {} }),
};
