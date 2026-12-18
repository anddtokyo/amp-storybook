import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  // MSW の Service Worker（public/mockServiceWorker.js）を一緒に配る
  staticDirs: ["../public"],
});
