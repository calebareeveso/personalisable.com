"use client";

import { addSite } from "@/app/actions";
import { useState, useTransition, useRef, useEffect } from "react";

export function AddSiteModal() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = await addSite(formData);
      if (result?.error) setError(result.error);
      // redirect happens server-side on success
    });
  }

  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          setError("");
        }}
        className="h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
      >
        Add Website
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-xl border border-gray-200 shadow-lg w-full max-w-md mx-4 p-6">
            <h2 className="text-base font-medium text-black mb-1">
              Add Website
            </h2>
            <p className="text-sm text-gray-500 mb-5">
              Enter the URL of the website you want to personalise.
            </p>

            <form action={handleSubmit}>
              <input
                ref={inputRef}
                name="url"
                type="text"
                placeholder="https://example.com"
                required
                className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:border-black transition-colors"
              />

              {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}

              <div className="flex items-center justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-9 px-4 rounded-md border border-gray-200 bg-white text-sm font-medium text-black hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? "Adding\u2026" : "Add Site"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
