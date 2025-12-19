import type { BrowserContext } from "./browser-context.ts";
import type { Suggestion } from "./suggestion.ts";

/**
 * Suggestion case data collected in developer mode
 */
export interface SuggestionCase {
  /** Unique identifier (UUID) */
  id: string;
  /** Unix timestamp */
  timestamp: number;
  /** Hostname from URL (used for filtering) */
  hostname: string;
  /** Full URL */
  url: string;
  /** Complete browser context */
  browserContext: BrowserContext;
  /** AI-generated suggestions */
  suggestions: Suggestion[];
  /** Metadata about the request */
  metadata: SuggestionCaseMetadata;
}

export interface SuggestionCaseMetadata {
  /** Extension version */
  extensionVersion: string;
  /** Browser user agent */
  userAgent: string;
  /** Request duration in milliseconds */
  duration: number;
  /** Error message if request failed */
  error?: string;
}

/**
 * Storage configuration constants
 */
export const CASE_STORE_CONFIG = {
  /** IndexedDB database name */
  DB_NAME: "loom-case-store",
  /** Object store name */
  STORE_NAME: "cases",
  /** Maximum number of cases to store (FIFO cleanup) */
  MAX_CASES: 1000,
  /** Database version */
  DB_VERSION: 1,
} as const;

/**
 * Query options for retrieving cases
 */
export interface CaseQueryOptions {
  /** Limit number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Filter by hostname(s) */
  hostnames?: string[];
  /** Filter by time range (start timestamp) */
  startTime?: number;
  /** Filter by time range (end timestamp) */
  endTime?: number;
  /** Filter by status (success = no error, failure = has error) */
  status?: "success" | "failure";
  /** Search keyword in context and suggestions */
  keyword?: string;
}

/**
 * Case statistics
 */
export interface CaseStats {
  /** Total number of cases */
  total: number;
  /** Number of successful cases */
  success: number;
  /** Number of failed cases */
  failure: number;
  /** Unique hostnames */
  hostnames: string[];
}
