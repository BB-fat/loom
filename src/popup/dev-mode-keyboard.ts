import { sendMessage } from "@/lib/message";

/**
 * Keyboard listener for developer mode toggle
 * Activates when user presses Ctrl+Shift+D (Cmd+Shift+D on Mac) 5 times
 */
class DevModeKeyboardListener {
  private pressCount = 0;
  private lastPressTime = 0;
  private readonly RESET_DELAY = 5000;
  private readonly REQUIRED_PRESSES = 5;

  constructor() {
    this.init();
  }

  private init() {
    document.addEventListener("keydown", this.handleKeyDown);
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
    const modifierKey = isMac ? event.metaKey : event.ctrlKey;

    if (modifierKey && event.shiftKey && event.key.toLowerCase() === "d") {
      event.stopPropagation();
      event.preventDefault();
      this.handlePress();
    }
  };

  private handlePress() {
    const now = Date.now();

    // Reset counter if too much time passed since last press
    if (now - this.lastPressTime > this.RESET_DELAY) {
      this.pressCount = 0;
    }

    this.pressCount++;
    this.lastPressTime = now;

    console.log(
      `[DevMode] Keyboard shortcut pressed ${this.pressCount}/${this.REQUIRED_PRESSES} times`,
    );

    // Toggle dev mode if reached required count
    if (this.pressCount >= this.REQUIRED_PRESSES) {
      this.toggleDevMode();
      this.pressCount = 0;
    }
  }

  private async toggleDevMode() {
    try {
      const newStatus = await sendMessage("toggleDevMode", undefined);
      console.log(
        `[DevMode] Developer mode ${newStatus ? "enabled" : "disabled"}`,
      );
    } catch (error) {
      console.error("[DevMode] Failed to toggle dev mode:", error);
    }
  }

  destroy() {
    document.removeEventListener("keydown", this.handleKeyDown);
  }
}

// Initialize listener
export const devModeKeyboardListener = new DevModeKeyboardListener();
