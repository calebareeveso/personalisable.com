"use client";

import { useState } from "react";

export function SnippetBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  return (
    <div className="relative rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
      {/* Terminal-style header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
          <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
          <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
        </div>
        <button
          onClick={copy}
          className="text-xs px-3 py-1 rounded-md border border-gray-200 bg-white text-gray-600 hover:text-black hover:border-gray-300 transition-colors font-medium"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      {/* Code */}
      <pre className="p-4 text-sm font-mono text-black overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
