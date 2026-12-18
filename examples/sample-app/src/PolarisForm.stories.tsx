// Polaris web components の画面の紙芝居の見本。
// ラベルの文字や入力欄は Shadow DOM の中にあるので、Testing Library ではなく findByLabelDeep で探す。
import preview from "../.storybook/preview";
import { expect, waitFor } from "storybook/test";
import { clearCaption, findButtonDeep, findByLabelDeep, getShopifyCalls, loadPolaris, setValueDeep, show, spotlight } from "@anddtokyo/shopify-demo-kit";
import { PolarisForm } from "./PolarisForm";

const meta = preview.meta({
  title: "管理画面/Polaris の画面の見本",
  id: "polaris-form",
  // Polaris は版を固定して読む（既定は 1.1）。読み込みが済んでから描く
  loaders: [async () => loadPolaris()],
  render: () => <PolarisForm />,
});

export const Demo = meta.story({
  play: async ({ canvasElement }) => {
    const field = await findByLabelDeep(canvasElement, "帯に出す文", { timeout: 10000 });
    await show(canvasElement, "帯に出す文を入れます");
    await spotlight(field);
    setValueDeep(field, "年末年始の発送について");

    const save = await findButtonDeep(canvasElement, "保存する");
    await show(canvasElement, "「保存する」を押します");
    await spotlight(save);
    (save as HTMLElement).click();

    await waitFor(() => expect(getShopifyCalls().some((c) => c.api === "toast.show")).toBe(true));
    clearCaption(canvasElement);
  },
});
