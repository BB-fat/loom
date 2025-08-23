import { onMessage } from "@/lib/message";

export default function main() {
  console.log("[loom-background] Background script loaded.");

  onMessage("dispatchBehaviors", (behaviors) => {
    console.log("[loom-background] dispatchBehaviors", behaviors);
  });
}
