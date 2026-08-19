import { useEffect } from 'react';

/**
 * Custom hook to handle socket event subscription and cleanup.
 *
 * @param {Function} subscribeFn - The function that sets up the socket listener and returns an unsubscribe function.
 * @param {Function} callback - The event handler callback.
 */
export default function useSocketSubscription(subscribeFn, callback) {
  useEffect(() => {
    const unsubscribe = subscribeFn(callback);
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [subscribeFn, callback]);
}
