import { notFound } from "next/navigation";

// Any address that isn't a page. Next's own fallback shows the same thing (not-found.tsx), but
// counts as a separate site to its router, so the links on it would reload everything.
export const dynamic = "force-static";

export default function Missing() {
  notFound();
}
