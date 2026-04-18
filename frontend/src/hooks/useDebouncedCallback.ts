import { useEffect, useMemo, useRef } from "react";

export function useDebouncedCallback<A extends unknown[]>(fn: (...args: A) => void, delayMs: number) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const timer = useRef<number | null>(null);

  const debounced = useMemo(() => {
    const d = (...args: A) => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        fnRef.current(...args);
      }, delayMs);
    };
    return d;
  }, [delayMs]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  return debounced;
}
