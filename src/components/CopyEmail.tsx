"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";

type CopyEmailProps = {
  className?: string;
  /** Show the address beside the button (when it isn't already on screen). */
  withAddress?: boolean;
};

export function CopyEmail({ className, withAddress = false }: CopyEmailProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
    } catch {
      // Clipboard can be blocked; the address is still selectable text.
    }
  }

  return (
    <p className={`readout flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2 ${className ?? ""}`}>
      {withAddress ? (
        <span>
          or email <span className="select-all text-ink">{site.email}</span>
        </span>
      ) : null}
      <button
        type="button"
        onClick={copy}
        className="rounded-full border border-rule-strong min-h-11 px-4 text-ink transition-colors hover:border-signal"
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
      </button>
    </p>
  );
}
