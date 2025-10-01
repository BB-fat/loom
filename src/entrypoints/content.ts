import "@/assets/tailwind.css";
import main from "@/content/main";

export default defineContentScript({
  matches: ["<all_urls>"],
  cssInjectionMode: "ui",
  allFrames: true,
  main,
});
