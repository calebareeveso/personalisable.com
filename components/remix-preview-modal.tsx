"use client";

import { useState, useEffect } from "react";

export function RemixPreviewModal({
  pId,
  siteUrl,
  children,
}: {
  pId: string;
  siteUrl: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      window.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div
        onClick={() => setOpen(true)}
        className="cursor-pointer"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setOpen(true)}
      >
        {children}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 lg:p-10">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-xl border border-gray-200 shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 flex-shrink-0">
              <span className="text-sm font-mono text-gray-500">
                Personalisation ID:{" "}
                <span className="text-black font-medium">{pId}</span>
              </span>
              <button
                onClick={() => setOpen(false)}
                className="h-8 px-3 rounded-md border border-gray-200 bg-white text-sm font-medium text-black hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>

            {/* Interactive iframe */}
            <div className="flex-1">
              <iframe
                src={`${siteUrl}?p_id=${pId}`}
                className="w-full h-full border-none"
                title={`Remix preview: ${pId}`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
