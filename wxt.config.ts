import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  srcDir: "src",
  manifest: {
    name: "Loom",
    permissions: ["storage", "tabs"],
  },
  webExt: {
    openDevtools: true,
    keepProfileChanges: true,
    chromiumProfile: "./.browser-profile/chromium",
    firefoxProfile: "./.browser-profile/firefox",
  },
});
