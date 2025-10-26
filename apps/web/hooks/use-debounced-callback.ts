import { useCallback, useEffect, useRef } from "react";

/**
 * Create a debounced function that delays invoking `callback` until `wait` milliseconds have elapsed since the last call.
 *
 * Any pending invocation is cleared when the component unmounts or when `wait` changes.
 *
 * @param callback - Function to invoke after the debounce delay; called with the most recent arguments provided to the debounced function
 * @param wait - Delay in milliseconds to wait after the last call before invoking `callback`
 * @returns A debounced function with the same argument types as `callback` that delays invocation until the debounce interval has passed
 */
export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  wait: number
) {
  // Use a ref to store the latest callback.
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Use a ref to store the timeout ID
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup function
  useEffect(() => {
    // Clear the timeout when the component unmounts or dependencies change
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [wait]); // Rerun effect only if wait time changes

  // The debounced function
  const debouncedCallback = useCallback(
    (...args: A) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, wait);
    },
    [wait] // Dependency is only the wait time
  );

  return debouncedCallback;
}