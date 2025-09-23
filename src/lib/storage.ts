import { storage } from "#imports";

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

export class LocalStorage {
  private prefix: string;
  constructor(prefix?: string) {
    this.prefix = prefix ?? "";
  }

  async getItem(key: string): Promise<string | null> {
    try {
      const item = storage.defineItem<string>(`local:${this.prefix}.${key}`, {
        fallback: "",
      });
      const value = await item.getValue();
      return value || null;
    } catch (error) {
      console.error("Failed to get item from storage:", error);
      return null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      const item = storage.defineItem<string>(`local:${this.prefix}.${key}`, {
        fallback: "",
      });
      await item.setValue(value);
    } catch (error) {
      console.error("Failed to set item in storage:", error);
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      const item = storage.defineItem<string>(`local:${this.prefix}.${key}`, {
        fallback: "",
      });
      await item.setValue("");
    } catch (error) {
      console.error("Failed to remove item from storage:", error);
    }
  }
}
