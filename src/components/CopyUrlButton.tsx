"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyUrlButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may fail in restricted contexts
    }
  };

  return (
    <button type="button" onClick={handleCopy} className="btn-secondary">
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-600" />
          Copied URL
        </>
      ) : (
        <>
          <Link2 className="h-4 w-4" />
          Copy Shareable URL
        </>
      )}
    </button>
  );
}
