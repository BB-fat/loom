import type { BrowserContext, Suggestion, SuggestionCase } from "@loom/shared";
import { caseStore } from "@/lib/case-store";
import { devMode } from "./dev-mode";
import uuid from "@/lib/uuid";

/**
 * Suggestion case collector
 * Collects suggestion request data when developer mode is enabled
 */
class CaseCollector {
  /**
   * Collect a successful suggestion case
   */
  async collectSuccess(
    context: BrowserContext,
    suggestions: Suggestion[],
    duration: number,
  ): Promise<void> {
    const enabled = await devMode.isEnabled();
    if (!enabled) {
      return;
    }

    try {
      const caseData = await this.buildCaseData(
        context,
        suggestions,
        duration,
        undefined,
      );
      await caseStore.addCase(caseData);
      console.log("[CaseCollector] Collected success case:", caseData.id);
    } catch (error) {
      console.error("[CaseCollector] Failed to collect success case:", error);
    }
  }

  /**
   * Collect a failed suggestion case
   */
  async collectFailure(
    context: BrowserContext,
    duration: number,
    error: string,
  ): Promise<void> {
    const enabled = await devMode.isEnabled();
    if (!enabled) {
      return;
    }

    try {
      const caseData = await this.buildCaseData(context, [], duration, error);
      await caseStore.addCase(caseData);
      console.log("[CaseCollector] Collected failure case:", caseData.id);
    } catch (err) {
      console.error("[CaseCollector] Failed to collect failure case:", err);
    }
  }

  /**
   * Build case data from context and results
   */
  private async buildCaseData(
    context: BrowserContext,
    suggestions: Suggestion[],
    duration: number,
    error?: string,
  ): Promise<SuggestionCase> {
    // Extract URL and hostname from context
    const url = context.tabInfo?.currentTab.url || "";
    let hostname = "";
    try {
      if (url) {
        hostname = new URL(url).hostname;
      }
    } catch {
      hostname = "unknown";
    }

    // Get extension version
    const manifest = browser.runtime.getManifest();
    const extensionVersion = manifest.version || "unknown";

    return {
      id: uuid(),
      timestamp: Date.now(),
      hostname,
      url,
      browserContext: context,
      suggestions,
      metadata: {
        extensionVersion,
        userAgent: navigator.userAgent,
        duration,
        error,
      },
    };
  }
}

// Export singleton instance
export const caseCollector = new CaseCollector();
