import { useState, useEffect } from "react";
import type { SuggestionCase, CaseStats } from "@loom/shared";
import { caseStore } from "@/lib/case-store";
import { CaseList } from "./CaseList";
import { CaseDetail } from "./CaseDetail";
import { FilterBar } from "./FilterBar";
import { ActionBar } from "./ActionBar";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export interface FilterOptions {
  hostnames?: string[];
  startTime?: number;
  endTime?: number;
  status?: "success" | "failure";
  keyword?: string;
}

export default function CaseViewer() {
  const [cases, setCases] = useState<SuggestionCase[]>([]);
  const [stats, setStats] = useState<CaseStats | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<FilterOptions>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);

  // Load cases and stats
  const loadData = useCallback(async () => {
    const loadedCases = await caseStore.getCases(filters);
    const loadedStats = await caseStore.getStats();
    setCases(loadedCases);
    setStats(loadedStats);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedCase = cases.find((c) => c.id === selectedCaseId) || null;

  const handleSelectCase = (id: string) => {
    setSelectedCaseId(id);
  };

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === cases.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(cases.map((c) => c.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleDelete = async () => {
    const ids = Array.from(selectedIds);
    await caseStore.deleteCases(ids);
    setSelectedIds(new Set());
    setDeleteDialogOpen(false);
    await loadData();
  };

  const handleClearAll = async () => {
    await caseStore.clearAll();
    setClearAllDialogOpen(false);
    setSelectedIds(new Set());
    setSelectedCaseId(null);
    await loadData();
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Loom Case Viewer</h1>
        <div className="flex items-center gap-4">
          {stats && (
            <span className="text-sm text-gray-600">
              {stats.total}/{1000} cases
            </span>
          )}
          <button
            onClick={() => setClearAllDialogOpen(true)}
            className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded border border-red-300"
          >
            Clear All
          </button>
          <button
            onClick={() => window.close()}
            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded border border-gray-300"
          >
            Close
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar filters={filters} onFiltersChange={setFilters} />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Case List */}
        <div className="w-2/5 border-r border-gray-200 bg-white overflow-auto">
          <CaseList
            cases={cases}
            selectedCaseId={selectedCaseId}
            selectedIds={selectedIds}
            onSelectCase={handleSelectCase}
            onToggleSelect={handleToggleSelect}
            onSelectAll={handleSelectAll}
          />
        </div>

        {/* Case Detail */}
        <div className="flex-1 bg-white overflow-auto">
          <CaseDetail selectedCase={selectedCase} />
        </div>
      </div>

      {/* Action Bar */}
      {selectedIds.size > 0 && (
        <ActionBar
          selectedCount={selectedIds.size}
          selectedCases={cases.filter((c) => selectedIds.has(c.id))}
          onDelete={() => setDeleteDialogOpen(true)}
          onClearSelection={handleClearSelection}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        count={selectedIds.size}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      {/* Clear All Confirmation Dialog */}
      <DeleteConfirmDialog
        open={clearAllDialogOpen}
        count={stats?.total || 0}
        title="Clear All Cases"
        message="Are you sure you want to delete all cases? This action cannot be undone."
        onConfirm={handleClearAll}
        onCancel={() => setClearAllDialogOpen(false)}
      />
    </div>
  );
}
