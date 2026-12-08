"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import { getPublicOccupancyLabel } from "@/lib/occupancyLabel";
import NearbyBusMap from "./NearbyBusMap";
import NearbyBusList from "./NearbyBusList";
import Button from "@/components/ui/Button";
import styles from "./BusesAroundYou.module.css";

/** Radius in metres for the nearby-bus circle (Fixed at 1 km) */
const RADIUS_M = 1000;
/** Earth radius in km for client-side Haversine */
const EARTH_R_KM = 6371;

/**
 * Client-side Haversine distance (metres).
 * Used to re-filter live bus positions against the active search center
 * without making a round-trip to the API on every SSE tick.
 */
function haversineM(a, b) {
  if (!a || !b) return Infinity;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2);
  const c = Math.sin(dLng / 2);
  const h = s * s + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * c * c;
  return EARTH_R_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 1000;
}

/**
 * Generate simulator buses at known distances from the active search center (dev only).
 * Places 3 test buses: 200 m, 800 m, 1200 m away along different bearings.
 */
function generateSimulatorBuses(centerPos) {
  if (!centerPos) return [];
  const offsetLat = (m) => m / 111_320;
  const offsetLng = (m) => m / (111_320 * Math.cos((centerPos.lat * Math.PI) / 180));

  return [
    {
      id: "sim-200m",
      busNumber: "SIM-200",
      vehicleNumber: "KA-SIM-200M",
      routeId: "route-01",
      routeName: "🧪 Simulator Route",
      direction: "forward",
      status: "active",
      position: { lat: centerPos.lat + offsetLat(200), lng: centerPos.lng },
      occupancyPercentage: 20,
      passengerCount: 10,
      capacity: 50,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sim-800m",
      busNumber: "SIM-800",
      vehicleNumber: "KA-SIM-800M",
      routeId: "route-02",
      routeName: "🧪 Simulator Route",
      direction: "forward",
      status: "at_stop",
      position: { lat: centerPos.lat, lng: centerPos.lng + offsetLng(800) },
      occupancyPercentage: 65,
      passengerCount: 33,
      capacity: 50,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: "sim-1200m",
      busNumber: "SIM-1200",
      vehicleNumber: "KA-SIM-1200M",
      routeId: "route-03",
      routeName: "🧪 Simulator Route",
      direction: "forward",
      status: "active",
      position: { lat: centerPos.lat - offsetLat(1200), lng: centerPos.lng },
      occupancyPercentage: 92,
      passengerCount: 46,
      capacity: 50,
      lastUpdated: new Date().toISOString(),
    },
  ];
}

/**
 * Helper to determine if search center has moved away from user's GPS (> 20m)
 */
function isFarFromUser(searchCenter, userPosition) {
  if (!searchCenter || !userPosition) return false;
  const dLat = Math.abs(searchCenter.lat - userPosition.lat);
  const dLng = Math.abs(searchCenter.lng - userPosition.lng);
  return dLat > 0.00018 || dLng > 0.00018;
}

/**
 * BusesAroundYou — Orchestrator component.
 *
 * Supports moving the 1km circle anywhere on the map (Chalo app style).
 * User's real GPS marker stays at their real coordinates.
 */
export default function BusesAroundYou({ buses: propBuses = null }) {
  const {
    position: userPosition,
    accuracy,
    error: geoError,
    permissionState,
    isLoading: geoLoading,
    startWatching,
  } = useGeolocation();

  const { buses: trackedBuses } = useRealtimeTracking(null, {
    enabled: !propBuses,
    enableInterpolation: false,
  });

  const liveBuses = propBuses || trackedBuses;

  const [uiState, setUiState] = useState("idle");
  // idle | requesting | detecting | located | denied | unavailable | low_accuracy | backend_error | no_buses

  // Search Center State (initialized to userPosition, moves when map is dragged)
  const [searchCenter, setSearchCenter] = useState(null);
  const [isSearchingArea, setIsSearchingArea] = useState(false);
  const [backendError, setBackendError] = useState(null);
  const [simulatorEnabled, setSimulatorEnabled] = useState(false);

  const hasActivatedRef = useRef(false);
  const isManuallyMovedRef = useRef(false);
  const searchTimeoutRef = useRef(null);
  const isDev = process.env.NODE_ENV === "development";

  // ── Initialize or sync searchCenter with userPosition on first fix ────────
  useEffect(() => {
    if (userPosition && !isManuallyMovedRef.current) {
      setSearchCenter({ lat: userPosition.lat, lng: userPosition.lng });
    }
  }, [userPosition]);

  // ── Handle geolocation state changes ──────────────────────────────────────
  useEffect(() => {
    if (!hasActivatedRef.current) return;

    if (geoLoading) {
      setUiState("detecting");
      return;
    }

    if (permissionState === "denied") {
      setUiState("denied");
      return;
    }

    if (permissionState === "unavailable") {
      setUiState("unavailable");
      return;
    }

    if (userPosition && accuracy && accuracy > RADIUS_M) {
      setUiState("low_accuracy");
    } else if (userPosition) {
      if (uiState !== "located" && uiState !== "low_accuracy" && uiState !== "backend_error" && uiState !== "no_buses") {
        setUiState("located");
      }
    }
  }, [geoLoading, permissionState, userPosition, accuracy]);

  // Active target center for distance calculations
  const activeCenter = searchCenter || userPosition;
  const isCustomLocation = isFarFromUser(searchCenter, userPosition);

  // ── Fetch nearby buses from API whenever searchCenter changes ─────────────
  const fetchNearbyForCenter = useCallback(async (center) => {
    if (!center) return;
    setIsSearchingArea(true);

    try {
      const res = await fetch(
        `/api/buses/nearby?lat=${center.lat}&lng=${center.lng}&radius=${RADIUS_M}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.json();
      setBackendError(null);
    } catch (err) {
      console.error("[BusesAroundYou] API fetch error:", err);
      setBackendError("Could not reach backend API. Using live stream telemetry.");
    } finally {
      // Short timeout so the user sees smooth "Searching this area..." feedback
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = setTimeout(() => {
        setIsSearchingArea(false);
      }, 350);
    }
  }, []);

  // Initial fetch on location discovery
  useEffect(() => {
    if (userPosition && hasActivatedRef.current && !isManuallyMovedRef.current) {
      fetchNearbyForCenter(userPosition);
    }
  }, [userPosition?.lat, userPosition?.lng, fetchNearbyForCenter]);

  // ── Compute nearby buses relative to activeCenter (Real-time SSE updates) ──
  const nearbyBuses = useMemo(() => {
    if (!activeCenter) return [];

    let allBuses = [...liveBuses];

    // Add dev simulator buses centered on active search circle
    if (isDev && simulatorEnabled) {
      const simBuses = generateSimulatorBuses(activeCenter);
      allBuses = [...allBuses, ...simBuses];
    }

    const activeBusStatuses = new Set(["active", "at_stop", "delayed"]);
    const now = Date.now();
    const staleMs = 5 * 60 * 1000;

    return allBuses
      .filter((bus) => {
        if (!activeBusStatuses.has(bus.status)) return false;
        if (!bus.position?.lat || !bus.position?.lng) return false;
        if (bus.lastUpdated) {
          const age = now - new Date(bus.lastUpdated).getTime();
          if (age > staleMs) return false;
        }
        return true;
      })
      .map((bus) => {
        const distanceMetres = Math.round(haversineM(activeCenter, bus.position));
        const occ = getPublicOccupancyLabel(bus.occupancyPercentage || 0);
        return {
          id: bus.id,
          busNumber: bus.busNumber,
          vehicleNumber: bus.vehicleNumber || "—",
          routeId: bus.routeId,
          routeName: bus.routeName || null,
          direction: bus.direction || "forward",
          status: bus.status,
          position: { lat: bus.position.lat, lng: bus.position.lng },
          occupancyLabel: occ.label,
          occupancyVariant: occ.variant,
          distanceMetres,
          lastUpdated: bus.lastUpdated,
        };
      })
      .filter((bus) => bus.distanceMetres <= RADIUS_M)
      .sort((a, b) => a.distanceMetres - b.distanceMetres);
  }, [activeCenter, liveBuses, simulatorEnabled, isDev]);

  // ── Update empty state when bus count changes ─────────────────────────────
  useEffect(() => {
    if (!hasActivatedRef.current || !activeCenter) return;
    if (uiState === "denied" || uiState === "unavailable") return;

    if (nearbyBuses.length === 0 && uiState === "located") {
      setUiState("no_buses");
    } else if (nearbyBuses.length > 0 && uiState === "no_buses") {
      setUiState(accuracy && accuracy > RADIUS_M ? "low_accuracy" : "located");
    }
  }, [nearbyBuses.length, activeCenter, uiState, accuracy]);

  // ── Drag / Move Search Center Handlers ────────────────────────────────────
  const handleSearchCenterChange = useCallback((newCenter) => {
    isManuallyMovedRef.current = true;
    setSearchCenter(newCenter);
    fetchNearbyForCenter(newCenter);
  }, [fetchNearbyForCenter]);

  const handleUseMyLocation = useCallback(() => {
    if (!userPosition) return;
    isManuallyMovedRef.current = false;
    const userPos = { lat: userPosition.lat, lng: userPosition.lng };
    setSearchCenter(userPos);
    fetchNearbyForCenter(userPos);
  }, [userPosition, fetchNearbyForCenter]);

  // ── Activation handlers ───────────────────────────────────────────────────
  const handleActivate = useCallback(() => {
    hasActivatedRef.current = true;
    setUiState("requesting");
    startWatching();
  }, [startWatching]);

  const handleRetry = useCallback(() => {
    hasActivatedRef.current = true;
    setUiState("requesting");
    startWatching();
  }, [startWatching]);

  // ── Render UI states ──────────────────────────────────────────────────────

  // IDLE: Show the activation button
  if (uiState === "idle") {
    return (
      <div className={styles.idleContainer}>
        <div className={styles.idleContent}>
          <div className={styles.idleIcon}>📍</div>
          <h3 className={styles.idleTitle}>Buses Around You</h3>
          <p className={styles.idleDesc}>
            Find campus buses near your current location or drag the search circle to any area on campus. Real-time updates within 1 km.
          </p>
          <Button variant="primary" size="lg" onClick={handleActivate}>
            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              Find Nearby Buses
            </span>
          </Button>
          <p className={styles.idlePrivacy}>
            🔒 Your location is used in memory only and is never stored, logged or shared.
          </p>
        </div>

        {/* Dev simulator toggle */}
        {isDev && (
          <div className={styles.devToggle}>
            <label className={styles.devLabel}>
              <input
                type="checkbox"
                checked={simulatorEnabled}
                onChange={(e) => setSimulatorEnabled(e.target.checked)}
              />
              🧪 Dev Simulator (test buses at 200m, 800m, 1200m from search center)
            </label>
          </div>
        )}
      </div>
    );
  }

  // REQUESTING / DETECTING
  if (uiState === "requesting" || uiState === "detecting") {
    return (
      <div className={styles.stateContainer}>
        <div className={styles.stateContent}>
          <div className={styles.spinner} />
          <h3 className={styles.stateTitle}>
            {uiState === "requesting" ? "Requesting Location Permission…" : "Detecting Your Location…"}
          </h3>
          <p className={styles.stateDesc}>
            {uiState === "requesting"
              ? "Please allow location access when prompted by your browser."
              : "Getting a GPS fix. This usually takes a few seconds."}
          </p>
        </div>
      </div>
    );
  }

  // DENIED
  if (uiState === "denied") {
    return (
      <div className={styles.stateContainer}>
        <div className={styles.errorContent}>
          <div className={styles.errorIcon}>🚫</div>
          <h3 className={styles.stateTitle}>Location Permission Denied</h3>
          <p className={styles.stateDesc}>
            {geoError || "You've blocked location access for this site."}
          </p>
          <div className={styles.browserInstructions}>
            <strong>To enable location access:</strong>
            <ol>
              <li>Click the lock/info icon (🔒) in your browser's address bar</li>
              <li>Find "Location" in the permissions list</li>
              <li>Change it to "Allow"</li>
              <li>Reload the page or click "Try Again" below</li>
            </ol>
          </div>
          <Button variant="primary" onClick={handleRetry}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // UNAVAILABLE
  if (uiState === "unavailable") {
    return (
      <div className={styles.stateContainer}>
        <div className={styles.errorContent}>
          <div className={styles.errorIcon}>📵</div>
          <h3 className={styles.stateTitle}>Location Unavailable</h3>
          <p className={styles.stateDesc}>
            {geoError || "Your browser or device does not support geolocation. Please try on a different device or enable GPS."}
          </p>
          <Button variant="outline" onClick={handleRetry}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // ── Located / Low Accuracy / Backend Error / No Buses ─────────────────────
  const showMap = ["located", "low_accuracy", "backend_error", "no_buses"].includes(uiState);

  if (showMap && userPosition) {
    return (
      <div className={styles.locatedContainer}>
        {/* Banners */}
        {uiState === "low_accuracy" && (
          <div className={styles.warningBanner}>
            <span className={styles.warningIcon}>⚠️</span>
            <div>
              <strong>GPS accuracy is low ({Math.round(accuracy)}m)</strong>
              <p>Your GPS accuracy is broader than 1 km. Results may vary. Move to an open area for a sharper GPS lock.</p>
            </div>
          </div>
        )}

        {uiState === "backend_error" && (
          <div className={styles.errorBanner}>
            <span className={styles.warningIcon}>⚠️</span>
            <div>
              <strong>Backend Notice</strong>
              <p>{backendError}</p>
            </div>
          </div>
        )}

        {/* Interactive Draggable Search Map */}
        <NearbyBusMap
          userPosition={userPosition}
          searchCenter={searchCenter || userPosition}
          nearbyBuses={nearbyBuses}
          radiusMetres={RADIUS_M}
          isSearching={isSearchingArea}
          onSearchCenterChange={handleSearchCenterChange}
          onUseMyLocation={handleUseMyLocation}
          height="480px"
        />

        {/* Bus list below map */}
        <NearbyBusList
          buses={nearbyBuses}
          isLoading={false}
          isSearching={isSearchingArea}
          isCustomLocation={isCustomLocation}
        />

        {/* Dev simulator toggle */}
        {isDev && (
          <div className={styles.devToggle}>
            <label className={styles.devLabel}>
              <input
                type="checkbox"
                checked={simulatorEnabled}
                onChange={(e) => setSimulatorEnabled(e.target.checked)}
              />
              🧪 Dev Simulator (test buses at 200m, 800m, 1200m from search center)
            </label>
          </div>
        )}
      </div>
    );
  }

  return null;
}
