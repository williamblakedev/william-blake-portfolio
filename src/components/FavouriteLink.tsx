import type { ReactNode } from "react";
import { site } from "@/content/site";

/** Opens Google's own page for picking favourite sites, with this one filled in. It used to be called "preferred sources". */
export function FavouriteLink({ children }: { children: ReactNode }) {
  return (
    <a
      href={`https://www.google.com/preferences/favorites?q=${new URL(site.url).hostname}`}
      className="link"
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  );
}
