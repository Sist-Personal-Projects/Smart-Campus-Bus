"use client";

/**
 * @deprecated Use `useRealtimeTracking` from `@/hooks/useRealtimeTracking` instead.
 * This hook is kept for backward compatibility but does not support SSE streaming
 * or client-side position interpolation for smooth marker animation.
 */

import { useState, useEffect } from "react";

/**
 * Hook for live bus position tracking.
 * Polls the tracking API and merges WebSocket updates.
 *
 * @param {string|null} busId - The bus ID to track, or null for all buses
 * @param {object} options - { pollInterval: number }
 * @returns {{ buses, selectedBus, isLoading, error, lastUpdated }}
 */
export function useBusTracking(busId = null, options = {}) {
  const { pollInterval = 5000 } = options;
  const [buses, setBuses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchPositions() {
      try {
        const url = busId
          ? `/api/tracking?busId=${busId}`
          : "/api/tracking";
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to fetch tracking data");
        const data = await res.json();
        if (isMounted) {
          setBuses(data.buses || []);
          setLastUpdated(new Date());
          setError(null);
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchPositions();
    const interval = setInterval(fetchPositions, pollInterval);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [busId, pollInterval]);

  const selectedBus = busId
    ? buses.find((b) => b.id === busId) || null
    : null;

  return { buses, selectedBus, isLoading, error, lastUpdated };
}
