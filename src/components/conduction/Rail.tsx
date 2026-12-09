"use client";

import { useStage } from "./Root";

/** Carries the line through a section that has no figure of its own. */
export function Rail() {
  const { elRef } = useStage("rail");
  return <div ref={elRef} className="rail-col" aria-hidden="true" />;
}
