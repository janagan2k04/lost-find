import { useEffect, useState } from 'react';

/**
 * Returns `value` once it has stopped changing for `delayMs`. Used by search boxes, so the
 * list is fetched when the user pauses typing, not on every key press.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
