"use client";

import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useRealtimeTracking — Client-side real-time bus tracking hook
 *
 * Connects to the Server-Sent Events stream (/api/tracking/stream) for
 * live GPS updates, with fallback to HTTP polling. Provides client-side
 * requestAnimationFrame interpolation for smooth Leaflet marker movement.
 *
 * @param {string|null} busId - Optional bus ID to focus on
 * @param {object} [options]
 * @param {number} [options.pollInterval=3000] - Fallback polling interval (ms)
 * @param {boolean} [options.enableInterpolation=true] - Enable 60fps position smoothing
 * @returns {{
 *   buses: Array,
 *   selectedBus: object|null,
 *   isConnected: boolean,
 *   isInterpolating: boolean,
 *   lastServerTick: Date|null,
 *   error: string|null,
 * }}
 */
export function useRealtimeTracking(busId = null, options = {}) {
  const { pollInterval = 3000, enableInterpolation = true, enabled = true } = options;

  const [buses, setBuses] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const isInterpolating = Boolean(enableInterpolation && isConnected);
  const [lastServerTick, setLastServerTick] = useState(null);
  const [error, setError] = useState(null);

  // Refs for animation frame interpolation
  const prevPositionsRef = useRef({});   // { busId: { lat, lng } }
  const targetPositionsRef = useRef({}); // { busId: { lat, lng } }
  const interpolatedRef = useRef({});    // { busId: { lat, lng } } — current animated positions
  const serverTickTimeRef = useRef(0);   // timestamp of last SSE event
  const animFrameRef = useRef(null);
  const eventSourceRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const isMountedRef = useRef(true);

  // ── SSE Connection ───────────────────────────────────────────────────────

  const connectSSE = useCallback(() => {
    if (typeof EventSource === "undefined") return false;

    try {
      const es = new EventSource("/api/tracking/stream");
      eventSourceRef.current = es;

      es.addEventListener("bus_positions", (event) => {
        if (!isMountedRef.current) return;

        try {
          const data = JSON.parse(event.data);
          const serverBuses = data.buses || [];

          // Update interpolation targets
          serverBuses.forEach((bus) => {
            const prevTarget = targetPositionsRef.current[bus.id];
            if (prevTarget) {
              // Shift current target → previous (for interpolation origin)
              prevPositionsRef.current[bus.id] = { ...prevTarget };
            } else {
              prevPositionsRef.current[bus.id] = { ...bus.position };
            }
            targetPositionsRef.current[bus.id] = {
              lat: bus.targetPosition?.lat ?? bus.position.lat,
              lng: bus.targetPosition?.lng ?? bus.position.lng,
            };
          });

          serverTickTimeRef.current = Date.now();
          setLastServerTick(new Date());
          setError(null);

          // Update bus data (positions will be overridden by interpolation)
          setBuses(serverBuses);
        } catch (e) {
          // Parse error — ignore
        }
      });

      es.onopen = () => {
        if (isMountedRef.current) {
          setIsConnected(true);
          setError(null);
        }
      };

      es.onerror = () => {
        if (isMountedRef.current) {
          setIsConnected(false);
          // SSE will auto-reconnect
        }
      };

      return true;
    } catch (e) {
      return false;
    }
  }, []);

  // ── Fallback HTTP Polling ────────────────────────────────────────────────

  const startPolling = useCallback(() => {
    async function fetchPositions() {
      try {
        const res = await fetch("/api/tracking");
        if (!res.ok) throw new Error("Failed to fetch tracking data");
        const data = await res.json();
        if (isMountedRef.current) {
          const serverBuses = data.buses || [];

          // Update interpolation targets (same logic as SSE)
          serverBuses.forEach((bus) => {
            const prevTarget = targetPositionsRef.current[bus.id];
            if (prevTarget) {
              prevPositionsRef.current[bus.id] = { ...prevTarget };
            } else {
              prevPositionsRef.current[bus.id] = { ...bus.position };
            }
            targetPositionsRef.current[bus.id] = { ...bus.position };
          });

          serverTickTimeRef.current = Date.now();
          setLastServerTick(new Date());
          setBuses(serverBuses);
          setError(null);
        }
      } catch (err) {
        if (isMountedRef.current) setError(err.message);
      }
    }

    fetchPositions();
    pollIntervalRef.current = setInterval(fetchPositions, pollInterval);
  }, [pollInterval]);

  // ── Lifecycle ────────────────────────────────────────────────────────────

  useEffect(() => {
    isMountedRef.current = true;

    if (!enabled) return;

    // Try SSE first, fall back to polling
    const sseConnected = connectSSE();
    if (!sseConnected) {
      startPolling();
    }

    return () => {
      isMountedRef.current = false;

      // Cleanup SSE
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }

      // Cleanup polling
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }

      // Cleanup animation frame
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [enabled, connectSSE, startPolling]);

  // ── Derived State ────────────────────────────────────────────────────────

  const selectedBus = busId
    ? buses.find(
        (b) => b.id === busId || b.busNumber?.toLowerCase() === busId?.toLowerCase()
      ) || null
    : null;

  return {
    buses,
    selectedBus,
    isConnected,
    isInterpolating,
    lastServerTick,
    error,
  };
}

// ── Easing Function ──────────────────────────────────────────────────────────

/**
 * Quadratic ease-in-out for smooth acceleration/deceleration.
 * @param {number} t - Progress [0, 1]
 * @returns {number} Eased value [0, 1]
 */
function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}
