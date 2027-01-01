"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

/**
 * A demo with its own code (public/clinx, public/isncsci), opened without leaving the site.
 * Only for links from within: anyone arriving straight at its address, search engines
 * included, gets the demo's own page (see rewrites in next.config.ts).
 */
export function Demo({ path, title }: { path: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = ref.current!;
    let raf = 0;
    let heard: Document | null = null;
    const root = document.documentElement;

    // Its links to the rest of the site go through this page, so they don't reload it either.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download") || !/^https?:$/.test(link.protocol)) return;
      const ours = link.origin === location.origin || link.origin === new URL(site.url).origin;
      if (!ours) {
        // Most other sites refuse to open inside a page.
        link.target = "_blank";
        link.rel = "noreferrer";
        return;
      }
      if (link.pathname === path && link.hash) {
        // This page keeps the steps, not the frame: a frame's are lost once it's closed, and Back would seem stuck.
        e.preventDefault();
        if (link.hash !== location.hash) history.pushState(null, "", path + link.hash);
        frame.contentWindow!.location.replace(link.hash);
        return;
      }
      if (link.pathname === path || /\.\w+$/.test(link.pathname)) return;
      e.preventDefault();
      // A stand-in where the link is, so the light sets off from it (Carry.tsx).
      const r = link.getBoundingClientRect();
      const stand = document.createElement("a");
      stand.href = link.pathname + link.hash;
      Object.assign(stand.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      stand.addEventListener("click", (c) => {
        c.preventDefault();
        router.push(link.pathname + link.hash);
      });
      document.body.append(stand);
      stand.click();
      stand.remove();
    };
    // Its own pages are in the address too, so they can be shared and survive a reload.
    const onHash = () => {
      if (location.pathname === path) history.replaceState(history.state, "", path + frame.contentWindow!.location.hash);
    };

    const onPop = () => {
      const at = frame.contentWindow?.location;
      // "#" rather than nothing, which would load it again.
      if (at && location.pathname === path && at.hash !== location.hash) at.replace(location.hash || "#");
    };
    window.addEventListener("popstate", onPop);

    // As soon as there's something to see. Its load event waits for every picture.
    const look = (e?: Event | number) => {
      const doc = frame.contentDocument;
      // The browser's own error page: it couldn't be fetched. Its own address is the best place to try again.
      if (!doc && typeof e === "object") return location.replace(path + location.hash);
      if (!doc || doc.URL === "about:blank" || doc.readyState === "loading" || !doc.body?.childElementCount) {
        raf = requestAnimationFrame(look);
        return;
      }
      if (heard === doc) return;
      heard = doc;
      doc.addEventListener("click", onClick);
      frame.contentWindow!.addEventListener("hashchange", onHash);
      raf = requestAnimationFrame(() => {
        setReady(true);
        root.dataset.demo = "";
        frame.focus({ preventScroll: true });
      });
    };
    frame.src = path + location.hash;
    look();
    frame.addEventListener("load", look);
    return () => {
      cancelAnimationFrame(raf);
      frame.removeEventListener("load", look);
      window.removeEventListener("popstate", onPop);
      delete root.dataset.demo;
    };
  }, [path, router]);

  return (
    <main id="main" className="demo" data-ready={ready ? "" : undefined}>
      <iframe ref={ref} title={title} allow="clipboard-write; fullscreen" />
    </main>
  );
}
