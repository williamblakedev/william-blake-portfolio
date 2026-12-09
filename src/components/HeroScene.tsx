"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { HeroNetwork } from "@/components/HeroNetwork";

const HeroScene3D = dynamic(() => import("@/components/HeroScene3D"), { ssr: false });

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// 3D hero where it's safe; the original 2D network for reduced motion or no WebGL.
export function HeroScene() {
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability is only known on the client
    setMode(!reduced && webglAvailable() ? "3d" : "2d");
  }, []);

  if (mode === "pending") return null;
  return mode === "3d" ? <HeroScene3D /> : <HeroNetwork />;
}
