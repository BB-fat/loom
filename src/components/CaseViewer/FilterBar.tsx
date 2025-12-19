import { useState } from "react";
import type { FilterOptions } from "./CaseViewer";

interface FilterBarProps {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
}

export function FilterBar({ filters, onFiltersChange }: FilterBarProps) {
  const [keyword, setKeyword] = useState(filters.keyword || "");

  const handleTimeRangeChange = (range: string) => {
    const now = Date.now();
    let startTime: number | undefined;

    switch (range) {
      case "today":
        startTime = now - 24 * 60 * 60 * 1000;
        break;
      case "week":
        startTime = now - 7 * 24 * 60 * 60 * 1000;
        break;
      case "month":
        startTime = now - 30 * 24 * 60 * 60 * 1000;
        break;
      default:
        startTime = undefined;
    }

    onFiltersChange({ ...filters, startTime, endTime: undefined });
  };

  const handleStatusChange = (status: string) => {
    onFiltersChange({
      ...filters,
      status: status === "all" ? undefined : (status as "success" | "failure"),
    });
  };

  const handleKeywordSearch = () => {
    onFiltersChange({ ...filters, keyword: keyword || undefined });
  };

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-3">
      <div className="flex items-center gap-4 flex-wrap">
        {/* Time Range Filter */}
        <select
          className="text-sm border border-gray-300 rounded px-3 py-1.5 pr-8 bg-white"
          onChange={(e) => handleTimeRangeChange(e.target.value)}
          value={
            !filters.startTime
              ? "all"
              : filters.startTime > Date.now() - 2 * 24 * 60 * 60 * 1000
                ? "today"
                : filters.startTime > Date.now() - 8 * 24 * 60 * 60 * 1000
                  ? "week"
                  : "month"
          }
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>

        {/* Status Filter */}
        <select
          className="text-sm border border-gray-300 rounded px-3 py-1.5 pr-8 bg-white"
          onChange={(e) => handleStatusChange(e.target.value)}
          value={!filters.status ? "all" : filters.status}
        >
          <option value="all">All Status</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
        </select>

        {/* Keyword Search */}
        <div className="flex gap-2 flex-1">
          <input
            type="text"
            placeholder="Search keyword..."
            className="text-sm border border-gray-300 rounded px-3 py-1.5 flex-1 min-w-[200px]"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleKeywordSearch();
              }
            }}
          />
          <button
            onClick={handleKeywordSearch}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Search
          </button>
        </div>
      </div>
    </div>
  );
}
