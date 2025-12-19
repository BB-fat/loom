import type { SuggestionCase } from "@loom/shared";

/**
 * Download a file with the given content
 */
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export cases to JSON format
 */
export function exportToJSON(cases: SuggestionCase[]) {
  const exportData = {
    exportedAt: new Date().toISOString(),
    count: cases.length,
    cases,
  };

  const json = JSON.stringify(exportData, null, 2);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `loom-cases-${timestamp}.json`;

  downloadFile(json, filename, "application/json");
}

/**
 * Export cases to CSV format
 */
export function exportToCSV(cases: SuggestionCase[]) {
  // CSV headers
  const headers = [
    "id",
    "timestamp",
    "hostname",
    "url",
    "beforeCursor",
    "afterCursor",
    "suggestion",
    "duration",
    "status",
    "error",
    "browserContext",
    "suggestions",
  ];

  // Convert cases to CSV rows
  const rows = cases.map((c) => {
    const beforeCursor = c.browserContext.cursorInfo?.beforeCursor || "";
    const afterCursor = c.browserContext.cursorInfo?.afterCursor || "";
    const firstSuggestion =
      c.suggestions.length > 0
        ? typeof c.suggestions[0].data === "string"
          ? c.suggestions[0].data
          : JSON.stringify(c.suggestions[0].data)
        : "";
    const status = c.metadata.error ? "error" : "success";

    return [
      c.id,
      new Date(c.timestamp).toISOString(),
      c.hostname,
      c.url,
      escapeCSV(beforeCursor),
      escapeCSV(afterCursor),
      escapeCSV(firstSuggestion),
      c.metadata.duration.toString(),
      status,
      escapeCSV(c.metadata.error || ""),
      escapeCSV(JSON.stringify(c.browserContext)),
      escapeCSV(JSON.stringify(c.suggestions)),
    ];
  });

  // Build CSV content
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `loom-cases-${timestamp}.csv`;

  downloadFile(csvContent, filename, "text/csv");
}

/**
 * Escape special characters in CSV fields
 */
function escapeCSV(value: string): string {
  // If value contains comma, newline, or double quote, wrap in quotes and escape quotes
  if (value.includes(",") || value.includes("\n") || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
