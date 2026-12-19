import { useEffect, useState } from "react";

// Calls fn, waits ms AFTER it finishes, then calls it again. `fn` must be a stable reference.
export function usePolling(fn, ms) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let stopped = false;
    let timer;
    async function tick() {
      try {
        const result = await fn();
        if (!stopped) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!stopped) setError(err);
      }
      if (!stopped) timer = setTimeout(tick, ms);
    }
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [fn, ms, nonce]);

  return { data, error, reload: () => setNonce((n) => n + 1) };
}