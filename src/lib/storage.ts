import { storage } from "#imports";
import { UserProfileSchema } from "@loom/shared";

// 新增：禁用建议的站点黑名单，存储 hostname 列表
export const disabledSites = storage.defineItem<string[]>(
  "local:disabledSites",
  { fallback: [] },
);

export const loomAgentEnabled = storage.defineItem<boolean>(
  "local:loomAgentEnabled",
  { fallback: true },
);

// 首次启动标记
export const isFirstLaunch = storage.defineItem<boolean>(
  "local:isFirstLaunch",
  { fallback: true },
);

// 缓存的用户 profile，用于快速加载
export const cachedUserProfile = storage.defineItem<UserProfileSchema | null>(
  "local:cachedUserProfile",
  { fallback: null },
);

// Developer mode toggle for case collection
export const devModeEnabled = storage.defineItem<boolean>(
  "local:devModeEnabled",
  { fallback: false },
);

// Flexbar integration configuration
export const flexbarServerUrl = storage.defineItem<string>(
  "local:flexbarServerUrl",
  { fallback: "ws://localhost:7788" },
);

// Flexbar AI suggestion toggle (controls whether suggestions are sent to FlexBar)
export const flexbarSuggestionEnabled = storage.defineItem<boolean>(
  "local:flexbarSuggestionEnabled",
  { fallback: true },
);

// FlexBar only mode - when enabled, suggestions only display on FlexBar device
export const flexbarOnlyMode = storage.defineItem<boolean>(
  "local:flexbarOnlyMode",
  { fallback: false },
);

export class LocalStorage {
  private prefix: string;
  // 缓存已创建的 storage items，避免重复创建
  private itemCache: Map<string, ReturnType<typeof storage.defineItem<string>>>;

  constructor(prefix?: string) {
    this.prefix = prefix ?? "";
    this.itemCache = new Map();
  }

  /**
   * 获取或创建缓存的 storage item
   */
  private getStorageItem(key: string) {
    const fullKey = `local:${this.prefix}.${key}`;

    if (!this.itemCache.has(fullKey)) {
      const item = storage.defineItem<string>(fullKey as `local:${string}`, {
        fallback: "",
      });
      this.itemCache.set(fullKey, item);
    }

    return this.itemCache.get(fullKey)!;
  }

  async getItem(key: string): Promise<string | null> {
    try {
      const item = this.getStorageItem(key);
      const value = await item.getValue();
      return value || null;
    } catch (error) {
      console.error("Failed to get item from storage:", error);
      return null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      const item = this.getStorageItem(key);
      await item.setValue(value);
    } catch (error) {
      console.error("Failed to set item in storage:", error);
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      const item = this.getStorageItem(key);
      await item.setValue("");
    } catch (error) {
      console.error("Failed to remove item from storage:", error);
    }
  }

  /**
   * 清空缓存（可选的辅助方法）
   */
  clearCache(): void {
    this.itemCache.clear();
  }
}
