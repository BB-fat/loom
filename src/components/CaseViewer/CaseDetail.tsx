import { useState } from "react";
import type { SuggestionCase } from "@loom/shared";

interface CaseDetailProps {
  selectedCase: SuggestionCase | null;
}

type Tab = "context" | "response" | "meta";

export function CaseDetail({ selectedCase }: CaseDetailProps) {
  const [activeTab, setActiveTab] = useState<Tab>("context");

  if (!selectedCase) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        Select a case to view details
      </div>
    );
  }

  const formatJSON = (obj: unknown) => {
    return JSON.stringify(obj, null, 2);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString("en-US");
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header Info */}
      <div className="border-b border-gray-200 px-6 py-4 bg-gray-50">
        <div className="text-sm space-y-1">
          <div>
            <span className="font-medium">Time:</span>{" "}
            {formatTime(selectedCase.timestamp)}
          </div>
          <div>
            <span className="font-medium">URL:</span>{" "}
            <a
              href={selectedCase.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {selectedCase.url}
            </a>
          </div>
          <div>
            <span className="font-medium">Status:</span>{" "}
            {selectedCase.metadata.error ? (
              <span className="text-red-600">
                ✗ Failed ({selectedCase.metadata.duration}ms)
              </span>
            ) : (
              <span className="text-green-600">
                ✓ Success ({selectedCase.metadata.duration}ms)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex">
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 ${
            activeTab === "context"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-900"
          }`}
          onClick={() => setActiveTab("context")}
        >
          Context
        </button>
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 ${
            activeTab === "response"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-900"
          }`}
          onClick={() => setActiveTab("response")}
        >
          Response
        </button>
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 ${
            activeTab === "meta"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-900"
          }`}
          onClick={() => setActiveTab("meta")}
        >
          Metadata
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {activeTab === "context" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Browser Context</h3>
              <button
                onClick={() =>
                  copyToClipboard(formatJSON(selectedCase.browserContext))
                }
                className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
              >
                Copy JSON
              </button>
            </div>
            <pre className="bg-gray-100 p-4 rounded text-xs font-mono overflow-auto">
              {formatJSON(selectedCase.browserContext)}
            </pre>
          </div>
        )}

        {activeTab === "response" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">
                Suggestions ({selectedCase.suggestions.length})
              </h3>
              <button
                onClick={() =>
                  copyToClipboard(formatJSON(selectedCase.suggestions))
                }
                className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
              >
                Copy JSON
              </button>
            </div>
            {selectedCase.suggestions.length === 0 ? (
              <div className="text-gray-500 text-center py-8">
                No suggestions returned
              </div>
            ) : (
              <div className="space-y-4">
                {selectedCase.suggestions.map((suggestion, index) => (
                  <div
                    key={suggestion.id}
                    className="border border-gray-200 rounded p-4"
                  >
                    <div className="text-sm font-medium mb-2">
                      Suggestion #{index + 1}
                    </div>
                    <div className="bg-blue-50 p-3 rounded text-sm">
                      {typeof suggestion.data === "string"
                        ? suggestion.data
                        : formatJSON(suggestion.data)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "meta" && (
          <div>
            <h3 className="text-lg font-medium mb-4">Metadata</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="font-medium">Extension Version:</span>{" "}
                {selectedCase.metadata.extensionVersion}
              </div>
              <div>
                <span className="font-medium">User Agent:</span>{" "}
                {selectedCase.metadata.userAgent}
              </div>
              <div>
                <span className="font-medium">Duration:</span>{" "}
                {selectedCase.metadata.duration}ms
              </div>
              {selectedCase.metadata.error && (
                <div>
                  <span className="font-medium text-red-600">Error:</span>
                  <pre className="bg-red-50 p-3 rounded mt-2 text-xs font-mono">
                    {selectedCase.metadata.error}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
