"use client";

import { useEffect } from "react";

/**
 * Keeps --vw equal to the real viewport width without the scrollbar, so the
 * CSS column maths matches what the WebGL engine measures. Lives in the root
 * layout so every route stays in sync.
 */
export function ViewportVars() {
  useEffect(() => {
    const root = document.documentElement;
    const set = () => root.style.setProperty("--vw", `${root.clientWidth}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(root);
    return () => ro.disconnect();
  }, []);
  return null;
}
