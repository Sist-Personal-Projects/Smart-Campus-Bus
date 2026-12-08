"use client";

import { useState, useCallback, useRef, useEffect } from "react";

/**
 * useGeolocation — Enhanced browser geolocation hook.
 *
 * Key design decisions:
 * - Lazy activation: does nothing until startWatching() is called.
 * - Uses watchPosition for continuous tracking (not just getCurrentPosition).
 * - Reports accuracy so the UI can warn when accuracy is low.
 * - Does NOT fallback to campus center — surfaces the real error.
 * - Does NOT persist the user's location anywhere.
 *
 * @returns {{
 *   position: { lat: number, lng: number } | null,
 *   accuracy: number | null,
 *   error: string | null,
 *   permissionState: 'prompt' | 'granted' | 'denied' | 'unavailable',
 *   isWatching: boolean,
 *   isLoading: boolean,
 *   startWatching: () => void,
 *   stopWatching: () => void,
 * }}
 */
export function useGeolocation() {
  const [position, setPosition] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [error, setError] = useState(null);
  const [permissionState, setPermissionState] = useState("prompt"); // prompt | granted | denied | unavailable
  const [isWatching, setIsWatching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const watchIdRef = useRef(null);
  const isMountedRef = useRef(true);

  // Track mount state for cleanup safety
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Cleanup watch on unmount
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (isMountedRef.current) {
      setIsWatching(false);
      setIsLoading(false);
    }
  }, []);

  const startWatching = useCallback(() => {
    // Browser check
    if (typeof window === "undefined" || !navigator.geolocation) {
      setPermissionState("unavailable");
      setError("Geolocation is not supported by this browser.");
      return;
    }

    // Clear previous watch if any
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setIsLoading(true);
    setError(null);

    const watchId = navigator.geolocation.watchPosition(
      // Success callback
      (pos) => {
        if (!isMountedRef.current) return;

        const userPos = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };

        setPosition(userPos);
        setAccuracy(pos.coords.accuracy); // in metres
        setPermissionState("granted");
        setIsWatching(true);
        setIsLoading(false);
        setError(null);
      },
      // Error callback
      (err) => {
        if (!isMountedRef.current) return;

        setIsLoading(false);

        switch (err.code) {
          case err.PERMISSION_DENIED:
            setPermissionState("denied");
            setError("Location permission was denied. Please allow location access in your browser settings.");
            break;
          case err.POSITION_UNAVAILABLE:
            setPermissionState("unavailable");
            setError("Location information is unavailable. Please check your device's GPS.");
            break;
          case err.TIMEOUT:
            setError("Location request timed out. Please try again.");
            break;
          default:
            setError("An unknown error occurred while detecting your location.");
            break;
        }
      },
      // Options
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
      }
    );

    watchIdRef.current = watchId;
  }, []);

  return {
    position,
    accuracy,
    error,
    permissionState,
    isWatching,
    isLoading,
    startWatching,
    stopWatching,
  };
}
