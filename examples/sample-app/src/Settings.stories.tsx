// 紙芝居の見本（ふつうの React の画面）。id は外から参照される名前なので、決めたら変えない
import preview from "../.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { clearCaption, getShopifyCalls, show, spotlight } from "@anddtokyo/shopify-demo-kit";
import { SettingsPage } from "./SettingsPage";

const meta = preview.meta({
  title: "管理画面/送料無料の条件を変える",
  id: "change-threshold",
  render: () => <SettingsPage />,
});

export const Demo = meta.story({
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByLabelText("送料無料にする合計金額（円）");
    await waitFor(() => expect(input).toHaveValue("5000"));

    await show(canvasElement, "送料無料にする合計金額を入れます");
    await spotlight(input);
    await userEvent.clear(input);
    await userEvent.type(input, "8000");

    const save = canvas.getByRole("button", { name: "保存する" });
    await show(canvasElement, "「保存する」を押します");
    await spotlight(save);
    await userEvent.click(save);

    await waitFor(() => expect(getShopifyCalls().some((c) => c.api === "toast.show")).toBe(true));
    await show(canvasElement, "8,000 円以上の注文が送料無料になりました");
    clearCaption(canvasElement);
  },
});

/** 撮影用。開いただけの画面 */
export const Screen = meta.story({ name: "開いただけ" });
