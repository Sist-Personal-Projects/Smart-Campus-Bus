/**
 * Smart Campus Bus — Real Hardware Occupancy Service
 *
 * Connects bus-01 (Bus 999) to the live AI camera occupancy system (YOLO)
 * on the Raspberry Pi via the server-side /api/hardware/occupancy bridge.
 *
 * Rules:
 * - bus-01 is Bus 999 with Capacity = 50.
 * - Only bus-01 uses the real hardware AI camera occupancy.
 * - Excluded from gpsEngine passenger simulation.
 * - Uses ai_count directly as passenger count from the YOLO vision model.
 * - Refreshed at 3-second intervals (within 2–5s requirement).
 * - Preserves last known valid occupancy on network glitches.
 * - Does NOT expose exact counts publicly.
 */

import { getBusById, updateBus } from "./busStateStore";

export const HARDWARE_BUS_IDS = new Set(["bus-01"]);
const CAPACITY = 50;
const RASPBERRY_PI_OCCUPANCY_URL = process.env.RASPBERRY_PI_OCCUPANCY_URL;

let _occupancyInterval = null;
let _isFetching = false;
let _lastFetchTime = 0;
let _lastValidOccupancy = null;
let _subscribers = 0;

/**
 * Fetch raw occupancy directly from RASPBERRY_PI_OCCUPANCY_URL with fast timeout.
 */
export async function fetchRawOccupancy() {
  try {
    const res = await fetch(RASPBERRY_PI_OCCUPANCY_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (res.ok) {
      const hardware = await res.json();
      const aiCount = Number(hardware.ai_count);

      if (Number.isFinite(aiCount) && aiCount >= 0) {
        const occupancyPercentage = Math.min(100, Math.round((aiCount / CAPACITY) * 100));

        return {
          success: true,
          busId: "bus-01",
          capacity: CAPACITY,
          aiCount,
          passengerCount: aiCount,
          occupancyPercentage,
          source: "hardware",
        };
      }
    }
  } catch (err) {
    // Graceful offline/timeout handling without blocking
  }

  return null;
}

/**
 * Synchronize real hardware occupancy for bus-01.
 * Throttled to at most once per 2.5 seconds.
 *
 * @param {string} busId - ID of bus to sync (must be in HARDWARE_BUS_IDS)
 * @returns {Promise<object|null>} The latest valid occupancy or null
 */
export async function syncHardwareOccupancy(busId = "bus-01") {
  if (!HARDWARE_BUS_IDS.has(busId)) return null;

  const now = Date.now();
  // Return cached result if called within 2.5 seconds
  if (now - _lastFetchTime < 2500 && _lastValidOccupancy) {
    return _lastValidOccupancy;
  }
  if (_isFetching) {
    return _lastValidOccupancy;
  }

  _isFetching = true;
  try {
    const data = await fetchRawOccupancy();
    _lastFetchTime = Date.now();

    if (!data || !data.success) {
      return _lastValidOccupancy;
    }

    const passengerCount = Number.isFinite(data.passengerCount)
      ? data.passengerCount
      : Number.isFinite(data.aiCount)
        ? data.aiCount
        : 0;

    const occupancyPercentage = Number.isFinite(data.occupancyPercentage)
      ? data.occupancyPercentage
      : Math.min(100, Math.round((passengerCount / CAPACITY) * 100));

    _lastValidOccupancy = {
      passengerCount,
      occupancyPercentage,
      lastUpdated: new Date().toISOString(),
    };

    // Update bus-01 in central state store
    updateBus(busId, {
      passengerCount,
      occupancyPercentage,
    });

    return _lastValidOccupancy;
  } catch (error) {
    console.error("[HardwareOccupancy] Sync error:", error.message);
  } finally {
    _isFetching = false;
  }

  return _lastValidOccupancy;
}

/**
 * Start the periodic hardware occupancy poller (runs every 3000ms).
 */
export function startHardwareOccupancyPoller(intervalMs = 3000) {
  _subscribers++;

  if (_occupancyInterval) return;

  // Run initial sync immediately
  syncHardwareOccupancy("bus-01").catch(() => {});

  _occupancyInterval = setInterval(() => {
    syncHardwareOccupancy("bus-01").catch(() => {});
  }, intervalMs);

  console.log(`[HardwareOccupancy] Poller started (refresh every ${intervalMs}ms)`);
}

/**
 * Stop the periodic hardware occupancy poller when all subscribers have disconnected.
 */
export function stopHardwareOccupancyPoller() {
  _subscribers = Math.max(0, _subscribers - 1);

  if (_subscribers > 0) return;

  if (_occupancyInterval) {
    clearInterval(_occupancyInterval);
    _occupancyInterval = null;
  }
  console.log("[HardwareOccupancy] Poller stopped (no subscribers)");
}
