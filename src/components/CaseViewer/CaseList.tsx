import type { SuggestionCase } from "@loom/shared";

interface CaseListProps {
  cases: SuggestionCase[];
  selectedCaseId: string | null;
  selectedIds: Set<string>;
  onSelectCase: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
}

export function CaseList({
  cases,
  selectedCaseId,
  selectedIds,
  onSelectCase,
  onToggleSelect,
  onSelectAll,
}: CaseListProps) {
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  };

  const formatFullTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString(undefined, {
      hour12: false,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  };

  const getPreviewText = (caseData: SuggestionCase) => {
    const beforeCursor = caseData.browserContext.cursorInfo?.beforeCursor || "";
    return beforeCursor.length > 30
      ? beforeCursor.substring(0, 30) + "..."
      : beforeCursor || "(empty)";
  };

  const isSuccess = (caseData: SuggestionCase) => !caseData.metadata.error;

  return (
    <div className="h-full flex flex-col">
      {/* Select All Header */}
      <div className="border-b border-gray-200 px-4 py-2 bg-gray-50">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={cases.length > 0 && selectedIds.size === cases.length}
            onChange={onSelectAll}
            className="w-4 h-4"
          />
          <span className="text-sm text-gray-700 font-medium">
            Select All ({cases.length})
          </span>
        </label>
      </div>

      {/* Case List */}
      <div className="flex-1 overflow-auto">
        {cases.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            No cases found
          </div>
        ) : (
          cases.map((caseData, index) => (
            <div
              key={caseData.id}
              className={`
                border-b border-gray-200 px-4 py-3 cursor-pointer hover:bg-gray-50
                ${selectedCaseId === caseData.id ? "bg-blue-50 border-l-4 border-l-blue-500" : ""}
              `}
              onClick={() => onSelectCase(caseData.id)}
            >
              <div className="flex items-start gap-3">
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.has(caseData.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleSelect(caseData.id);
                  }}
                  className="mt-1 w-4 h-4"
                  onClick={(e) => e.stopPropagation()}
                />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">
                      #{index + 1}
                    </span>
                    <span
                      className="text-xs text-gray-500"
                      title={formatFullTime(caseData.timestamp)}
                    >
                      {formatTime(caseData.timestamp)}
                    </span>
                    {isSuccess(caseData) ? (
                      <span className="text-green-600 text-sm">✓</span>
                    ) : (
                      <span className="text-red-600 text-sm">✗</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-700 font-medium mb-1 truncate">
                    {caseData.hostname}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {getPreviewText(caseData)}
                  </div>
                  {!isSuccess(caseData) && (
                    <div className="text-xs text-red-600 mt-1 truncate">
                      Error: {caseData.metadata.error}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
