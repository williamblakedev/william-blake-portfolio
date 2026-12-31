"use client";

import { Approval } from "@/components/conduction/Approval";
import { site } from "@/content/site";

const ignore = () => {};

/** The home page's approval panel on its own, with no figure behind it. */
export function TryApproval() {
  return (
    <div className="over-line self-center">
      <Approval onChange={ignore} />
      {/* Solid, so the line stays behind the words. */}
      <p className="readout bg-bg py-4 leading-relaxed text-ink-3">{site.conduction.systems.demo.note}</p>
    </div>
  );
}
