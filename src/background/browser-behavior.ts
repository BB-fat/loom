import { Observable, merge, fromEventPattern, share, tap } from "rxjs";
import { map } from "rxjs/operators";
import type { TabEvent, Browser } from "@loom/shared";

class BrowserBehaviorTracker {
  private static instance: BrowserBehaviorTracker;

  public readonly tabEvent$: Observable<TabEvent>;

  // 标签页信息缓存
  private tabCache = new Map<number, Browser.tabs.Tab>();

  // 每个窗口当前活动的标签页ID
  private activeTabMap = new Map<number, number>();

  private constructor() {
    // 初始化标签页缓存和活动标签页
    this.initializeTabCache();

    // 监听标签页更新事件，更新缓存
    browser.tabs.onUpdated.addListener((tabId, _changeInfo, tab) => {
      this.tabCache.set(tabId, tab);
    });

    // 创建标签页创建事件流
    const tabCreated$ = fromEventPattern<Browser.tabs.Tab>(
      (handler) => browser.tabs.onCreated.addListener(handler),
      (handler) => browser.tabs.onCreated.removeListener(handler),
    ).pipe(
      tap((tab) => {
        // 更新缓存
        if (tab.id !== undefined) {
          this.tabCache.set(tab.id, tab);
        }
      }),
      map(
        (tab): TabEvent => ({
          operation: "created",
          tab,
        }),
      ),
    );

    // 创建标签页关闭事件流
    const tabClosed$ = fromEventPattern<[number, unknown]>(
      (handler) => browser.tabs.onRemoved.addListener(handler),
      (handler) => browser.tabs.onRemoved.removeListener(handler),
    ).pipe(
      map(([tabId, _removeInfo]): TabEvent => {
        // 从缓存中获取完整的标签页信息
        const tab =
          this.tabCache.get(tabId) || ({ id: tabId } as Browser.tabs.Tab);

        // 从缓存中删除已关闭的标签页
        this.tabCache.delete(tabId);

        // 如果关闭的是当前活动标签页，从 activeTabMap 中清理
        if (tab.windowId !== undefined) {
          const activeTabId = this.activeTabMap.get(tab.windowId);
          if (activeTabId === tabId) {
            this.activeTabMap.delete(tab.windowId);
          }
        }

        return {
          operation: "closed",
          tab,
        };
      }),
    );

    // 创建标签页切换事件流
    const tabSwitched$ = fromEventPattern<{
      tabId: number;
      windowId: number;
    }>(
      (handler) => browser.tabs.onActivated.addListener(handler),
      (handler) => browser.tabs.onActivated.removeListener(handler),
    ).pipe(
      map((activeInfo): TabEvent => {
        // 获取之前活动的标签页ID
        const previousTabId = this.activeTabMap.get(activeInfo.windowId);

        // 更新当前窗口的活动标签页
        this.activeTabMap.set(activeInfo.windowId, activeInfo.tabId);

        return {
          operation: "switched",
          tab:
            this.tabCache.get(activeInfo.tabId) ||
            ({ id: activeInfo.tabId } as Browser.tabs.Tab),
          fromTab:
            previousTabId !== undefined
              ? this.tabCache.get(previousTabId) ||
                ({ id: previousTabId } as Browser.tabs.Tab)
              : undefined,
        };
      }),
    );

    // 合并所有标签页事件流并共享订阅
    this.tabEvent$ = merge(tabCreated$, tabClosed$, tabSwitched$).pipe(
      tap((event) => {
        console.log("[loom] tab-event", event);
      }),
      share(),
    );
  }

  /**
   * 初始化标签页缓存，加载所有现有标签页
   */
  private async initializeTabCache() {
    try {
      const tabs = await browser.tabs.query({});
      tabs.forEach((tab) => {
        if (tab.id !== undefined) {
          this.tabCache.set(tab.id, tab);
          // 记录每个窗口当前活动的标签页
          if (tab.active) {
            this.activeTabMap.set(tab.windowId, tab.id);
          }
        }
      });
    } catch (error) {
      console.error("[loom] Failed to initialize tab cache:", error);
    }
  }

  /**
   * 获取缓存的标签页信息
   */
  public getTab(tabId: number): Browser.tabs.Tab | undefined {
    return this.tabCache.get(tabId);
  }

  /**
   * 获取所有缓存的标签页
   */
  public getAllTabs(): Browser.tabs.Tab[] {
    return Array.from(this.tabCache.values());
  }

  public static getInstance(): BrowserBehaviorTracker {
    if (!BrowserBehaviorTracker.instance) {
      BrowserBehaviorTracker.instance = new BrowserBehaviorTracker();
    }
    return BrowserBehaviorTracker.instance;
  }
}

const browserBehaviorTracker = BrowserBehaviorTracker.getInstance();

export default browserBehaviorTracker;
