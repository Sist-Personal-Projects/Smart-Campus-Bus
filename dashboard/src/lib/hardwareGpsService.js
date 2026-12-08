/**
 * Smart Campus Bus — Real Hardware GPS Service
 *
 * Connects bus-01 (Bus 999) to the live NEO-6M GPS module on the Raspberry Pi
 * via the server-side /api/hardware/gps bridge.
 *
 * Rules:
 * - bus-01 is Bus 999.
 * - Only bus-01 uses the real Raspberry Pi GPS.
 * - Excluded from gpsEngine simulated route movement.
 * - Refreshed at a stable 3-second interval (within the 2–5s requirement).
 * - Only updates when fix === true.
 * - Preserves last known coordinates when fix === false.
 * - Speed conversion: km/h = knots × 1.852.
 */

import { getBusById, updateBus } from "./busStateStore";
import { calculateBearing, haversineDistance } from "./eta";

// Hardware bus check: only buses in this set use real hardware GPS
export const HARDWARE_BUS_IDS = new Set(["bus-01"]);

const RASPBERRY_PI_GPS_URL = process.env.RASPBERRY_PI_GPS_URL;

let _pollerInterval = null;
let _isFetching = false;
let _lastFetchTime = 0;
let _lastValidPosition = null;
let _pollerSubscribers = 0;

/**
 * Fetch GPS data directly from RASPBERRY_PI_GPS_URL with fast timeout.
 */
export async function fetchRawGps() {
  try {
    const res = await fetch(RASPBERRY_PI_GPS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (res.ok) {
      const gps = await res.json();
      return {
        success: true,
        busId: "bus-01",
        fix: gps.fix,
        latitude: gps.latitude,
        longitude: gps.longitude,
        altitude: gps.altitude,
        satellites: gps.satellites,
        speed: gps.speed,
        speed_knots: gps.speed_knots ?? gps.speed,
      };
    }
  } catch (err) {
    // Graceful offline/timeout handling without blocking
  }

  return null;
}

/**
 * Synchronize real hardware GPS for bus-01.
 * Throttled to at most once per 2.5 seconds to prevent spamming the Pi.
 *
 * @param {string} busId - ID of bus to sync (must be in HARDWARE_BUS_IDS)
 * @returns {Promise<object|null>} The latest valid position or null
 */
export async function syncHardwareGps(busId = "bus-01") {
  if (!HARDWARE_BUS_IDS.has(busId)) return null;

  const now = Date.now();
  // Return cached result if called recently (within 2.5s)
  if (now - _lastFetchTime < 2500 && _lastValidPosition) {
    return _lastValidPosition;
  }
  if (_isFetching) {
    return _lastValidPosition;
  }

  _isFetching = true;
  try {
    const data = await fetchRawGps();
    _lastFetchTime = Date.now();

    if (!data || !data.success) {
      return _lastValidPosition;
    }

    // Only update position when fix === true
    if (data.fix === true && typeof data.latitude === "number" && typeof data.longitude === "number") {
      const currentBus = getBusById(busId);
      const prevPosition = currentBus?.position || _lastValidPosition?.position || null;

      const newLat = data.latitude;
      const newLng = data.longitude;

      // Speed conversion: km/h = knots × 1.852 (supports both speed and speed_knots)
      const rawSpeed =
        typeof data.speed === "number"
          ? data.speed
          : typeof data.speed_knots === "number"
            ? data.speed_knots
            : parseFloat(data.speed ?? data.speed_knots) || 0;
      const speedKmh = Math.round(rawSpeed * 1.852 * 10) / 10;

      // Compute heading if the bus has moved significantly (> 2m) and is in motion
      let heading = currentBus?.heading || 0;
      if (prevPosition && prevPosition.lat && prevPosition.lng) {
        const distKm = haversineDistance(prevPosition, { lat: newLat, lng: newLng });
        if (distKm > 0.002 && speedKmh > 0.5) {
          heading = Math.round(calculateBearing(prevPosition, { lat: newLat, lng: newLng }));
        }
      }

      const updatedPosition = { lat: newLat, lng: newLng };

      _lastValidPosition = {
        position: updatedPosition,
        speed: speedKmh,
        heading,
        lastUpdated: new Date().toISOString(),
      };

      // Update bus-01 in central state store (with active status)
      updateBus(busId, {
        position: updatedPosition,
        speed: speedKmh,
        heading,
        status: "active",
      });

      return _lastValidPosition;
    } else {
      // When fix === false:
      // - Do not overwrite the last valid GPS position
      // - Do not move bus-01 using fake GPS data
      // - Keep the last valid position
      console.warn(`[HardwareGPS] ${busId} reported fix === false; keeping last valid GPS coordinates`);
      return _lastValidPosition;
    }
  } catch (error) {
    console.error("[HardwareGPS] Sync error:", error.message);
  } finally {
    _isFetching = false;
  }

  return _lastValidPosition;
}

/**
 * Start the periodic hardware GPS poller (runs every 3000ms).
 */
export function startHardwareGpsPoller(intervalMs = 3000) {
  _pollerSubscribers++;

  if (_pollerInterval) return;

  // Run initial sync immediately
  syncHardwareGps("bus-01").catch(() => {});

  _pollerInterval = setInterval(() => {
    syncHardwareGps("bus-01").catch(() => {});
  }, intervalMs);

  console.log(`[HardwareGPS] Poller started (refresh every ${intervalMs}ms)`);
}

/**
 * Stop the periodic hardware GPS poller when all subscribers have disconnected.
 */
export function stopHardwareGpsPoller() {
  _pollerSubscribers = Math.max(0, _pollerSubscribers - 1);

  if (_pollerSubscribers > 0) return;

  if (_pollerInterval) {
    clearInterval(_pollerInterval);
    _pollerInterval = null;
  }
  console.log("[HardwareGPS] Poller stopped (no subscribers)");
}
