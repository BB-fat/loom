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
