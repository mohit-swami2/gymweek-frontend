import { useEffect, useState } from 'react';

/** Delays a changing value so typing in a search box sends one request. */
export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    if (value === debounced) return undefined;
    const timer = setTimeout(() => setDebounced(value), value === '' ? 0 : delay);
    return () => clearTimeout(timer);
  }, [value, debounced, delay]);
  return [debounced, () => setDebounced(value)];
}
