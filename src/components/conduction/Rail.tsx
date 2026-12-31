"use client";

import { useStage } from "./Root";

/** Carries the line through a section that has no figure of its own. */
export function Rail({ className = "", kind = "rail" }: { className?: string; kind?: "rail" | "clinx" | "paper" }) {
  const { elRef } = useStage(kind);
  return <div ref={elRef} className={`rail-col ${className}`} aria-hidden="true" />;
}
