/**
 * Smart Campus Bus — Real Hardware Panic Service
 *
 * Connects bus-01 (Bus 999) to the live physical panic button on the Raspberry Pi
 * via GPIO17 (74HC74 Q output) exposed by the configured Pi panic endpoint.
 *
 * Rules:
 * - bus-01 is Bus 999.
 * - Only bus-01 uses the real Raspberry Pi hardware panic switch.
 * - Polls at approximately 1-second interval.
 * - Associates panic state directly with bus-01.
 * - When panic === true: triggers clearly visible emergency alert.
 * - When panic === false: removes/clears the panic alert.
 * - If Pi API is unreachable: never falsely displays active panic.
 */

import { updateBus, syncPanicAlert } from "./busStateStore";

export const HARDWARE_BUS_IDS = new Set(["bus-01"]);
const RASPBERRY_PI_PANIC_URL = process.env.RASPBERRY_PI_PANIC_URL;

let _pollerInterval = null;
let _isFetching = false;
let _lastFetchTime = 0;
let _lastPanicState = false;
let _isOnline = true;
let _subscribers = 0;

/**
 * Fetch raw panic status directly from RASPBERRY_PI_PANIC_URL with fast timeout.
 */
export async function fetchRawPanic() {
  try {
    const res = await fetch(RASPBERRY_PI_PANIC_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (res.ok) {
      const hardware = await res.json();
      return {
        success: true,
        panic: Boolean(hardware.panic),
        online: true,
      };
    }
  } catch (err) {
    if (_isOnline) {
      console.warn("[HardwarePanic] Raspberry Pi panic endpoint unreachable:", err.message);
    }
  }

  // If unreachable, do not falsely display an active panic
  return {
    success: false,
    panic: false,
    online: false,
  };
}

/**
 * Synchronize real hardware panic state for bus-01.
 * Throttled to at most once per 700ms.
 *
 * @param {string} busId - ID of bus to sync (must be in HARDWARE_BUS_IDS)
 * @returns {Promise<{ panic: boolean, online: boolean }>}
 */
export async function syncHardwarePanic(busId = "bus-01") {
  if (!HARDWARE_BUS_IDS.has(busId)) {
    return { panic: false, online: true };
  }

  const now = Date.now();
  if (now - _lastFetchTime < 700) {
    return { panic: _lastPanicState, online: _isOnline };
  }
  if (_isFetching) {
    return { panic: _lastPanicState, online: _isOnline };
  }

  _isFetching = true;
  try {
    const result = await fetchRawPanic();
    _lastFetchTime = Date.now();
    _lastPanicState = Boolean(result.panic);
    _isOnline = Boolean(result.online);

    // Update central state store for bus-01
    updateBus(busId, {
      panic: _lastPanicState,
      panicDeviceOnline: _isOnline,
      panicLastChecked: new Date().toISOString(),
    });

    // Synchronize emergency alert
    syncPanicAlert(_lastPanicState);

    return { panic: _lastPanicState, online: _isOnline };
  } catch (err) {
    _lastPanicState = false;
    _isOnline = false;
    updateBus(busId, {
      panic: false,
      panicDeviceOnline: false,
    });
    syncPanicAlert(false);
  } finally {
    _isFetching = false;
  }

  return { panic: _lastPanicState, online: _isOnline };
}

/**
 * Start the periodic hardware panic poller (~1-second interval).
 */
export function startHardwarePanicPoller(intervalMs = 1000) {
  _subscribers++;

  if (_pollerInterval) return;

  // Run initial sync immediately
  syncHardwarePanic("bus-01").catch(() => {});

  _pollerInterval = setInterval(() => {
    syncHardwarePanic("bus-01").catch(() => {});
  }, intervalMs);

  console.log(`[HardwarePanic] Poller started (refresh every ${intervalMs}ms)`);
}

/**
 * Stop the periodic hardware panic poller when all subscribers have disconnected.
 */
export function stopHardwarePanicPoller() {
  _subscribers = Math.max(0, _subscribers - 1);

  if (_subscribers > 0) return;

  if (_pollerInterval) {
    clearInterval(_pollerInterval);
    _pollerInterval = null;
  }
  console.log("[HardwarePanic] Poller stopped (no subscribers)");
}
