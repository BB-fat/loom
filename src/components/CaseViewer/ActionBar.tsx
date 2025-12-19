import type { SuggestionCase } from "@loom/shared";
import { exportToJSON, exportToCSV } from "./export-utils";

interface ActionBarProps {
  selectedCount: number;
  selectedCases: SuggestionCase[];
  onDelete: () => void;
  onClearSelection: () => void;
}

export function ActionBar({
  selectedCount,
  selectedCases,
  onDelete,
  onClearSelection,
}: ActionBarProps) {
  const handleExportJSON = () => {
    exportToJSON(selectedCases);
  };

  const handleExportCSV = () => {
    exportToCSV(selectedCases);
  };

  return (
    <div className="bg-white border-t border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-700">
          Selected <span className="font-medium">{selectedCount}</span> case(s)
        </span>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportJSON}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
          >
            Export JSON
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
          >
            Export CSV
          </button>
          <button
            onClick={onDelete}
            className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
          >
            Delete Selected
          </button>
          <button
            onClick={onClearSelection}
            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
          >
            Clear Selection
          </button>
        </div>
      </div>
    </div>
  );
}
