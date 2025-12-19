import type { SuggestionCase, CaseQueryOptions, CaseStats } from "@loom/shared";
import { CASE_STORE_CONFIG } from "@loom/shared";

/**
 * IndexedDB wrapper for storing suggestion cases
 */
class CaseStore {
  private dbPromise: Promise<IDBDatabase> | null = null;

  /**
   * Initialize and get database instance
   */
  private async getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(
        CASE_STORE_CONFIG.DB_NAME,
        CASE_STORE_CONFIG.DB_VERSION,
      );

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(CASE_STORE_CONFIG.STORE_NAME)) {
          const objectStore = db.createObjectStore(
            CASE_STORE_CONFIG.STORE_NAME,
            { keyPath: "id" },
          );

          // Create indexes for efficient querying
          objectStore.createIndex("timestamp", "timestamp", { unique: false });
          objectStore.createIndex("hostname", "hostname", { unique: false });
        }
      };
    });

    return this.dbPromise;
  }

  /**
   * Add a new case to the store
   * Automatically enforces FIFO cleanup if count exceeds MAX_CASES
   */
  async addCase(caseData: SuggestionCase): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readwrite");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);

    // Add the new case
    await new Promise<void>((resolve, reject) => {
      const request = store.add(caseData);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });

    // Check count and cleanup if necessary
    await this.enforceMaxCases();
  }

  /**
   * Enforce FIFO cleanup: delete oldest cases if count exceeds MAX_CASES
   */
  private async enforceMaxCases(): Promise<void> {
    const count = await this.getCount();
    if (count <= CASE_STORE_CONFIG.MAX_CASES) {
      return;
    }

    const toDelete = count - CASE_STORE_CONFIG.MAX_CASES;
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readwrite");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);
    const index = store.index("timestamp");

    // Get oldest cases by timestamp
    const oldest = await new Promise<SuggestionCase[]>((resolve, reject) => {
      const request = index.openCursor(null, "next");
      const results: SuggestionCase[] = [];
      let deletedCount = 0;

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && deletedCount < toDelete) {
          results.push(cursor.value);
          deletedCount++;
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });

    // Delete oldest cases
    for (const caseToDelete of oldest) {
      await new Promise<void>((resolve, reject) => {
        const request = store.delete(caseToDelete.id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
  }

  /**
   * Get cases with optional filtering and pagination
   */
  async getCases(options: CaseQueryOptions = {}): Promise<SuggestionCase[]> {
    const {
      limit,
      offset = 0,
      hostnames,
      startTime,
      endTime,
      status,
      keyword,
    } = options;

    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readonly");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);
    const index = store.index("timestamp");

    // Get all cases in reverse chronological order
    const allCases = await new Promise<SuggestionCase[]>((resolve, reject) => {
      const request = index.openCursor(null, "prev");
      const results: SuggestionCase[] = [];

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });

    // Apply filters
    let filtered = allCases;

    if (hostnames && hostnames.length > 0) {
      filtered = filtered.filter((c) => hostnames.includes(c.hostname));
    }

    if (startTime !== undefined) {
      filtered = filtered.filter((c) => c.timestamp >= startTime);
    }

    if (endTime !== undefined) {
      filtered = filtered.filter((c) => c.timestamp <= endTime);
    }

    if (status) {
      filtered = filtered.filter((c) => {
        const hasError = !!c.metadata.error;
        return status === "failure" ? hasError : !hasError;
      });
    }

    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      filtered = filtered.filter((c) => {
        // Search in cursor context
        const beforeCursor =
          c.browserContext.cursorInfo?.beforeCursor?.toLowerCase() || "";
        const afterCursor =
          c.browserContext.cursorInfo?.afterCursor?.toLowerCase() || "";

        // Search in suggestions
        const suggestionTexts = c.suggestions
          .map((s) => (typeof s.data === "string" ? s.data.toLowerCase() : ""))
          .join(" ");

        return (
          beforeCursor.includes(lowerKeyword) ||
          afterCursor.includes(lowerKeyword) ||
          suggestionTexts.includes(lowerKeyword)
        );
      });
    }

    // Apply pagination
    const start = offset;
    const end = limit ? offset + limit : undefined;
    return filtered.slice(start, end);
  }

  /**
   * Delete cases by IDs
   */
  async deleteCases(ids: string[]): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readwrite");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);

    for (const id of ids) {
      await new Promise<void>((resolve, reject) => {
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
  }

  /**
   * Get total count of cases
   */
  async getCount(): Promise<number> {
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readonly");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);

    return new Promise((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get statistics about stored cases
   */
  async getStats(): Promise<CaseStats> {
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readonly");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);

    const allCases = await new Promise<SuggestionCase[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    const success = allCases.filter((c) => !c.metadata.error).length;
    const failure = allCases.filter((c) => !!c.metadata.error).length;
    const hostnamesSet = new Set(allCases.map((c) => c.hostname));

    return {
      total: allCases.length,
      success,
      failure,
      hostnames: Array.from(hostnamesSet).sort(),
    };
  }

  /**
   * Clear all cases from the store
   */
  async clearAll(): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(CASE_STORE_CONFIG.STORE_NAME, "readwrite");
    const store = tx.objectStore(CASE_STORE_CONFIG.STORE_NAME);

    await new Promise<void>((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// Export singleton instance
export const caseStore = new CaseStore();
