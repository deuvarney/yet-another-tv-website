import { useEffect, useRef } from 'react';

/**
 * Hook that returns the previous value of a given `value`.
 *
 * @param {T} value - The value to get the previous value of.
 * @returns {T | undefined} The previous value of `value`, or `undefined` if it is the first time the hook is ran.
 */
function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  // Reading the ref during render is the point of this hook: it returns the value from the previous render
  // eslint-disable-next-line react-hooks/refs
  return ref.current;
}

export default usePrevious;