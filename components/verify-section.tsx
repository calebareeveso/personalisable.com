"use client";

import { verifySite, forceVerifySite } from "@/app/actions";
import { useState, useTransition } from "react";

export function VerifySection({
  siteId,
  siteUrl,
  verified,
}: {
  siteId: string;
  siteUrl: string;
  verified: boolean;
}) {
  const [status, setStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleVerify() {
    setStatus("idle");
    setMessage("");
    startTransition(async () => {
      const result = await verifySite(siteId, siteUrl);
      if (result.success) {
        setStatus("success");
        setMessage("SDK detected — site verified!");
      } else {
        setStatus("error");
        setMessage(result.error || "Verification failed.");
      }
    });
  }

  function handleForceVerify() {
    startTransition(async () => {
      const result = await forceVerifySite(siteId);
      if (result.success) {
        setStatus("success");
        setMessage("Site force-verified for testing.");
      } else {
        setStatus("error");
        setMessage(result.error || "Force verify failed.");
      }
    });
  }

  if (verified) {
    return (
      <div className="flex items-center gap-2 mt-4 text-sm">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Verified
        </span>
        <span className="text-gray-500">SDK is installed and detected.</span>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center gap-2">
        <button
          onClick={handleVerify}
          disabled={isPending}
          className="h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50"
        >
          {isPending ? "Checking\u2026" : "Verify Installation"}
        </button>

        {status === "error" && (
          <button
            onClick={handleForceVerify}
            disabled={isPending}
            className="h-9 px-4 rounded-md border border-gray-200 bg-white text-sm font-medium text-black hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Force Verify
          </button>
        )}
      </div>

      {message && (
        <p
          className={`text-sm ${status === "success" ? "text-emerald-600" : "text-red-600"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
