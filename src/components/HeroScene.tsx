"use client";

import { useEffect, useState } from "react";
import { HeroNetwork } from "@/components/HeroNetwork";

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// The original 2D network, shown only when the 3D story can't run
// (reduced motion or no WebGL). Otherwise the fixed 3D scene owns the backdrop.
export function HeroScene() {
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability is only known on the client
    setFallback(reduced || !webglAvailable());
  }, []);

  return fallback ? <HeroNetwork /> : null;
}
