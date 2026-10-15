import { useEffect, useRef } from 'react';

/**
 * Custom hook for Admin-to-Customer synchronization.
 * Uses periodic polling of HTTP APIs + event synchronization.
 *
 * @param {Function} callback Function to execute on every polling tick / sync event
 * @param {number} intervalMs Polling interval in milliseconds (default 5000ms)
 * @param {boolean} enabled Whether polling is active (default true)
 */
export function usePolling(callback, intervalMs = 5000, enabled = true) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    // 1. Immediate listener for same-session/same-window admin actions
    const handleSyncEvent = () => {
      if (typeof savedCallback.current === 'function') {
        savedCallback.current();
      }
    };

    window.addEventListener('gogreen:products-changed', handleSyncEvent);
    window.addEventListener('gogreen:categories-changed', handleSyncEvent);

    // 2. Periodic HTTP Polling (synchronizes multi-tab, multi-window, and multi-user actions)
    const tick = () => {
      // Only poll when the browser tab is visible to avoid unnecessary background network traffic
      if (document.visibilityState === 'visible' && typeof savedCallback.current === 'function') {
        savedCallback.current();
      }
    };

    const id = setInterval(tick, intervalMs);

    // Re-check whenever tab regains focus
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(id);
      window.removeEventListener('gogreen:products-changed', handleSyncEvent);
      window.removeEventListener('gogreen:categories-changed', handleSyncEvent);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [intervalMs, enabled]);
}

export default usePolling;
