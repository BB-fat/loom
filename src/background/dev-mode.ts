import { devModeEnabled } from "@/lib/storage";

/**
 * Developer mode manager for case collection
 */
export class DevMode {
  /**
   * Toggle developer mode on/off
   */
  async toggle(): Promise<boolean> {
    const currentValue = await devModeEnabled.getValue();
    const newValue = !currentValue;
    await devModeEnabled.setValue(newValue);
    console.log(
      `[DevMode] Developer mode ${newValue ? "enabled" : "disabled"}`,
    );
    return newValue;
  }

  /**
   * Get current developer mode status
   */
  async isEnabled(): Promise<boolean> {
    return await devModeEnabled.getValue();
  }

  /**
   * Set developer mode status
   */
  async setEnabled(enabled: boolean): Promise<void> {
    await devModeEnabled.setValue(enabled);
    console.log(`[DevMode] Developer mode ${enabled ? "enabled" : "disabled"}`);
  }
}

// Export singleton instance
export const devMode = new DevMode();
