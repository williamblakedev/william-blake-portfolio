"use client";

import { useCallback, useState } from "react";
import type { FrameInfo } from "@/lib/conduction/engine";
import { useWeave } from "./Root";

/** A question, answered as the signal goes by. Small, so the big ones stand out. */
export function Quiz() {
  const [answered, setAnswered] = useState(false);
  const onFrame = useCallback((f: FrameInfo) => {
    if (f.visible && f.signal > 1.1) setAnswered(true);
  }, []);
  const { elRef } = useWeave("quiz", answered ? "answered" : "asked", onFrame);
  return <div ref={elRef} className="quiz-box gl-room" aria-hidden="true" />;
}
