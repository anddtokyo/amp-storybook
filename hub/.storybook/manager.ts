import { addons, type State } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: ".amp シリーズ デモ",
    brandUrl: "/",
    brandTarget: "_self",
  }),
  layoutCustomisations: {
    // 入口のページ（はじめに）では、下の操作パネルを出さない。アプリの紙芝居では Interactions を見られるよう出す
    showPanel(state: State, defaultValue: boolean) {
      return state.storyId?.startsWith("hub--") ? false : defaultValue;
    },
  },
});
