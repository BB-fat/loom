import type { BrowserContext, InputEvent, TabEvent, SuggestionEvent } from "@loom/shared";

/**
 * 预处理后的 BrowserContext
 */
export type PreprocessedBrowserContext = Omit<BrowserContext, "behaviorHistory"> & {
    behaviorHistory: string[];
};

export const preprocessBrowserContext = (browserContext: BrowserContext): PreprocessedBrowserContext => {
    const behaviorHistory: string[] = [];
    if (browserContext.behaviorHistory) {
        browserContext.behaviorHistory.forEach((behavior) => {
            let description: string | null = null;

            switch (behavior.type) {
                case "input-event": {
                    const data = behavior.data as InputEvent | undefined;
                    if (data?.recentInput) {
                        description = `用户输入了: "${data.recentInput}"`;
                    } else if (data?.recentDeleted) {
                        description = `用户删除了: "${data.recentDeleted}"`;
                    }
                    break;
                }

                case "tab-event": {
                    const data = behavior.data as TabEvent | undefined;
                    // 排除 created 类型
                    if (data?.operation === "closed") {
                        const title = data.tab?.title || "未知页面";
                        description = `关闭了标签页: ${title}`;
                    } else if (data?.operation === "switched") {
                        const fromTitle = data.fromTab?.title || "未知页面";
                        const toTitle = data.tab?.title || "未知页面";
                        description = `从 "${fromTitle}" 切换到 "${toTitle}"`;
                    }
                    break;
                }

                case "suggestion-event": {
                    const data = behavior.data as SuggestionEvent | undefined;
                    if (data?.operation === "accepted" && data.suggestion) {
                        description = `接受了建议: "${String(data.suggestion.data)}"`;
                    } else if (data?.operation === "rejected" && data.suggestion) {
                        description = `拒绝了建议: "${String(data.suggestion.data)}"`;
                    }
                    break;
                }

                // 排除 text-event
                case "text-event":
                    break;

                default:
                    break;
            }

            if (description) {
                behaviorHistory.push(description);
            }
        });
    }
    return {
        ...browserContext,
        behaviorHistory,
    };
};