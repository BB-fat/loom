import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  srcDir: "src",
  manifest: {
    name: "Loom",
    permissions: ["storage", "tabs", "clipboardRead"],
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  webExt: {
    openDevtools: true,
    keepProfileChanges: true,
    chromiumProfile: "./.browser-profile/chromium",
    firefoxProfile: "./.browser-profile/firefox",
  },
});
