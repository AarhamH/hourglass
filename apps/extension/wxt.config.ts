import { defineConfig } from "wxt";

const appUrl = (process.env.WXT_HOURGLASS_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Hourglass",
    description: "Usage-rights status and ad age for Meta ads.",
    permissions: ["storage"],
    host_permissions: [
      "https://www.facebook.com/ads/library/*",
      "https://adsmanager.facebook.com/*",
      "https://business.facebook.com/*",
      `${appUrl}/*`,
    ],
  },
});
