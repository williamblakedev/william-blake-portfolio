import { useEffect, useRef, useState } from "react";

/**
 * A link that names a result ("Injury level T5") should land on that result, not on the chapter at rest.
 * The chapter may not be drawn yet when it's pressed, so the request waits until it's `ready`.
 */
export function useAsked(ready: boolean, onAsk: (show: string) => void) {
  const pending = useRef<string | null>(null);
  const latest = useRef(onAsk);
  const [asks, setAsks] = useState(0);

  useEffect(() => {
    latest.current = onAsk;
  });

  useEffect(() => {
    const click = (e: MouseEvent) => {
      // A new tab or window leaves this page as it is.
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const show = (e.target as Element).closest<HTMLElement>("a[data-show]")?.dataset.show;
      if (!show) return;
      pending.current = show;
      setAsks((n) => n + 1);
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);

  useEffect(() => {
    if (!ready || !pending.current) return;
    const timer = setTimeout(() => {
      if (pending.current) latest.current(pending.current);
      pending.current = null;
    });
    return () => clearTimeout(timer);
  }, [ready, asks]);
}
