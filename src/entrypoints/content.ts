import main from "@/content/main";

export default defineContentScript({
  matches: ["<all_urls>"],
  main,
});
