"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const StoryScene3D = dynamic(() => import("@/components/StoryScene3D"), { ssr: false });

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// The scroll-driven 3D story. Skipped entirely for reduced motion or no WebGL.
export function StoryScene({ photo }: { photo: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability is only known on the client
    setOn(!reduced && webglAvailable());
  }, []);

  return on ? <StoryScene3D photo={photo} /> : null;
}
