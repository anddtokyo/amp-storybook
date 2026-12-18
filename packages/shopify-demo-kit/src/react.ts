// React から使う道具。
import { useLayoutEffect } from "react";
import { fitToWidth } from "./fit.js";

/**
 * 決まった幅（管理画面なら 1200px など）で描き、iframe がそれより狭いときは画面全体を縮めて見せる。
 * 画面を包む部品（AppShell など）で 1 回呼ぶ。
 */
export function useFitToWidth(width: number) {
  useLayoutEffect(() => fitToWidth(width), [width]);
}
