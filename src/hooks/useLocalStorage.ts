import { useCallback, useEffect, useState } from "react";

const PREFIX = "chargeNearMe:v1:";

export function useLocalStorage<T>(key: string, initial: T) {
  const full = PREFIX + key;
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(full);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch { /* ignore */ }
  }, [full]);
  const set = useCallback((u: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const next = typeof u === "function" ? (u as (p: T) => T)(prev) : u;
      try { localStorage.setItem(full, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, [full]);
  return [value, set] as const;
}
