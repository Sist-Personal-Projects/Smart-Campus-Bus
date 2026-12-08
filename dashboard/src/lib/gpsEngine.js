/**
 * Smart Campus Bus — GPS Simulation Engine
 *
 * Server-side engine that continuously advances bus positions along
 * their assigned route corridors. Handles dwell at stops, speed
 * variation, delay injection, and passenger boarding/alighting events.
 */

import {
  getAllBuses,
  getBusMeta,
  updateBus,
  updateBusMeta,
  getRouteById,
  getStopsForRoute,
} from "./busStateStore";
import { haversineDistance, calculateBearing, interpolatePosition } from "./eta";
import { transition, canTransition, BUS_EVENT } from "./stateMachine";
import { verifyPassengerEvent } from "./fpgaVerifier";
import { BUS_STATUS } from "./constants";
import {
  HARDWARE_BUS_IDS,
  startHardwareGpsPoller,
  stopHardwareGpsPoller,
} from "./hardwareGpsService";
import {
  startHardwareOccupancyPoller,
  stopHardwareOccupancyPoller,
} from "./hardwareOccupancyService";
import {
  startHardwarePanicPoller,
  stopHardwarePanicPoller,
} from "./hardwarePanicService";

// ─── Engine Configuration ────────────────────────────────────────────────────

const CONFIG = {
  /** Default dwell time at each stop (ms) */
  STOP_DWELL_MS_MIN: 15000,
  STOP_DWELL_MS_MAX: 30000,

  /** Speed variation range: ±20% of base speed */
  SPEED_NOISE_FACTOR: 0.2,

  /** Base speed when none is set on the bus (km/h) */
  DEFAULT_SPEED_KMH: 22,

  /** Chance of a delay event per tick (0–1) */
  DELAY_PROBABILITY: 0.005,

  /** Delay duration range (ms) */
  DELAY_DURATION_MS_MIN: 10000,
  DELAY_DURATION_MS_MAX: 30000,

  /** Max passengers to board/alight at a single stop */
  MAX_PASSENGER_DELTA: 5,

  /** Minimum distance to snap to a stop (km) — ~30 meters */
  STOP_SNAP_DISTANCE_KM: 0.03,
};

// ─── Engine State ────────────────────────────────────────────────────────────

let _engineRunning = false;
let _engineInterval = null;
let _lastTickTime = null;
let _subscriberCount = 0;
let _onTickCallbacks = [];

// Per-bus delay timers
const _delayTimers = {};

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Start the simulation engine. Idempotent — calling multiple times
 * just increments the subscriber count.
 * @param {number} [tickIntervalMs=1000] - Simulation tick interval
 */
export function startEngine(tickIntervalMs = 1000) {
  _subscriberCount++;

  // Start real hardware GPS, occupancy, and panic pollers for hardware buses (bus-01)
  startHardwareGpsPoller(3000);
  startHardwareOccupancyPoller(3000);
  startHardwarePanicPoller(1000);

  if (_engineRunning) return;

  _engineRunning = true;
  _lastTickTime = Date.now();

  _engineInterval = setInterval(() => {
    const now = Date.now();
    const deltaMs = now - _lastTickTime;
    _lastTickTime = now;

    const changes = tickSimulation(deltaMs);

    // Notify SSE subscribers
    if (changes.length > 0 || _onTickCallbacks.length > 0) {
      _onTickCallbacks.forEach((cb) => {
        try { cb(changes); } catch (e) { /* swallow */ }
      });
    }
  }, tickIntervalMs);

  console.log("[GPSEngine] Simulation started");
}

/**
 * Stop the simulation engine. Decrements subscriber count;
 * only actually stops when all subscribers have disconnected.
 */
export function stopEngine() {
  _subscriberCount = Math.max(0, _subscriberCount - 1);
  stopHardwareGpsPoller();
  stopHardwareOccupancyPoller();
  stopHardwarePanicPoller();

  if (_subscriberCount > 0) return;

  if (_engineInterval) {
    clearInterval(_engineInterval);
    _engineInterval = null;
  }
  _engineRunning = false;
  console.log("[GPSEngine] Simulation stopped (no subscribers)");
}

/**
 * Register a callback invoked on every simulation tick.
 * @param {function} callback - Receives array of changed bus snapshots
 * @returns {function} Unsubscribe function
 */
export function onTick(callback) {
  _onTickCallbacks.push(callback);
  return () => {
    _onTickCallbacks = _onTickCallbacks.filter((cb) => cb !== callback);
  };
}

/**
 * Check if the engine is currently running.
 */
export function isEngineRunning() {
  return _engineRunning;
}

// ─── Core Simulation Tick ────────────────────────────────────────────────────

/**
 * Advance the simulation by deltaMs milliseconds.
 * @param {number} deltaMs - Elapsed time since last tick
 * @returns {Array<object>} Array of bus states that changed
 */
export function tickSimulation(deltaMs) {
  const buses = getAllBuses();
  const changed = [];

  for (const bus of buses) {
    // Skip buses that shouldn't be simulated
    if (
      bus.status === BUS_STATUS.OUT_OF_SERVICE ||
      bus.status === BUS_STATUS.TRIP_NOT_STARTED ||
      bus.status === BUS_STATUS.TRIP_COMPLETED ||
      bus.status === BUS_STATUS.GPS_UNAVAILABLE
    ) {
      continue;
    }

    // Exclude real hardware buses (bus-01 = Bus 999) from simulated movement
    if (HARDWARE_BUS_IDS.has(bus.id)) {
      continue;
    }

    if (!bus.routeId) continue;

    const meta = getBusMeta(bus.id);
    if (!meta) continue;

    const route = getRouteById(bus.routeId);
    if (!route) continue;

    const routeStops = getStopsForRoute(bus.routeId);
    if (!routeStops || routeStops.length < 2) continue;

    let wasChanged = false;

    // ── Handle AT_STOP dwell ──────────────────────────────────────────────
    if (bus.status === BUS_STATUS.AT_STOP) {
      meta.dwellRemainingMs -= deltaMs;

      if (meta.dwellRemainingMs <= 0) {
        meta.dwellRemainingMs = 0;

        // Advance to next stop index
        if (meta.direction === "forward") {
          meta.currentStopIndex++;
          if (meta.currentStopIndex >= routeStops.length - 1) {
            // Reached final stop — reverse direction
            meta.direction = "return";
          }
        } else {
          meta.currentStopIndex--;
          if (meta.currentStopIndex <= 0) {
            meta.direction = "forward";
          }
        }

        // Depart stop
        if (canTransition(bus.status, BUS_EVENT.DEPART_STOP)) {
          bus.status = transition(bus.status, BUS_EVENT.DEPART_STOP);
        }

        // Apply speed with noise
        bus.speed = applySpeedNoise(CONFIG.DEFAULT_SPEED_KMH);

        updateBusMeta(bus.id, meta);
        updateBus(bus.id, { status: bus.status, speed: bus.speed });
        wasChanged = true;
      } else {
        updateBusMeta(bus.id, meta);
      }
    }

    // ── Handle DELAYED state ─────────────────────────────────────────────
    else if (bus.status === BUS_STATUS.DELAYED) {
      if (_delayTimers[bus.id]) {
        _delayTimers[bus.id] -= deltaMs;
        if (_delayTimers[bus.id] <= 0) {
          delete _delayTimers[bus.id];
          if (canTransition(bus.status, BUS_EVENT.DELAY_CLEARED)) {
            bus.status = transition(bus.status, BUS_EVENT.DELAY_CLEARED);
            bus.speed = applySpeedNoise(CONFIG.DEFAULT_SPEED_KMH);
            updateBus(bus.id, { status: bus.status, speed: bus.speed });
            wasChanged = true;
          }
        }
      } else {
        // Safety: if no timer set, clear delay immediately
        if (canTransition(bus.status, BUS_EVENT.DELAY_CLEARED)) {
          bus.status = transition(bus.status, BUS_EVENT.DELAY_CLEARED);
          updateBus(bus.id, { status: bus.status });
          wasChanged = true;
        }
      }
    }

    // ── Handle ACTIVE movement ───────────────────────────────────────────
    else if (bus.status === BUS_STATUS.ACTIVE) {
      // Random delay injection
      if (Math.random() < CONFIG.DELAY_PROBABILITY) {
        if (canTransition(bus.status, BUS_EVENT.DELAY_DETECTED)) {
          bus.status = transition(bus.status, BUS_EVENT.DELAY_DETECTED);
          bus.speed = Math.max(2, bus.speed * 0.3); // Slow to crawl
          _delayTimers[bus.id] =
            CONFIG.DELAY_DURATION_MS_MIN +
            Math.random() * (CONFIG.DELAY_DURATION_MS_MAX - CONFIG.DELAY_DURATION_MS_MIN);
          updateBus(bus.id, { status: bus.status, speed: bus.speed });
          wasChanged = true;
          continue; // Skip movement this tick
        }
      }

      // Compute movement
      const speed = bus.speed || CONFIG.DEFAULT_SPEED_KMH;
      const distanceToTravelKm = (speed / 3600) * (deltaMs / 1000);

      // Get current target stop
      const targetStopIdx =
        meta.direction === "forward"
          ? meta.currentStopIndex + 1
          : meta.currentStopIndex - 1;

      // Bounds check
      const clampedTargetIdx = Math.max(0, Math.min(routeStops.length - 1, targetStopIdx));
      const targetStop = routeStops[clampedTargetIdx];

      if (!targetStop) continue;

      const targetPos = { lat: targetStop.lat, lng: targetStop.lng };
      const distToTarget = haversineDistance(bus.position, targetPos);

      if (distanceToTravelKm >= distToTarget || distToTarget < CONFIG.STOP_SNAP_DISTANCE_KM) {
        // Arrived at stop — snap position and transition to AT_STOP
        bus.position = { ...targetPos };
        meta.currentStopIndex = clampedTargetIdx;
        meta.targetPosition = { ...targetPos };

        // Dwell timer
        meta.dwellRemainingMs =
          CONFIG.STOP_DWELL_MS_MIN +
          Math.random() * (CONFIG.STOP_DWELL_MS_MAX - CONFIG.STOP_DWELL_MS_MIN);

        if (canTransition(bus.status, BUS_EVENT.APPROACH_STOP)) {
          bus.status = transition(bus.status, BUS_EVENT.APPROACH_STOP);
        }
        bus.speed = 0;

        // Simulate passenger boarding/alighting at stop
        simulatePassengerActivity(bus);

        updateBus(bus.id, {
          position: bus.position,
          status: bus.status,
          speed: bus.speed,
          heading: bus.heading,
        });
        updateBusMeta(bus.id, meta);
        wasChanged = true;
      } else {
        // Interpolate position along the segment
        const fraction = distanceToTravelKm / distToTarget;
        const newPos = interpolatePosition(bus.position, targetPos, fraction);
        const newHeading = calculateBearing(bus.position, targetPos);

        bus.position = newPos;
        bus.heading = Math.round(newHeading);
        meta.targetPosition = { ...targetPos };
        meta.lastGpsFix = new Date().toISOString();

        updateBus(bus.id, {
          position: bus.position,
          heading: bus.heading,
          lastUpdated: meta.lastGpsFix,
        });
        updateBusMeta(bus.id, meta);
        wasChanged = true;
      }
    }

    if (wasChanged) {
      changed.push(bus.id);
    }
  }

  return changed;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Apply Gaussian-like speed noise to a base speed.
 * @param {number} baseSpeed - km/h
 * @returns {number} Noised speed (minimum 5 km/h)
 */
function applySpeedNoise(baseSpeed) {
  const noise = 1 + (Math.random() * 2 - 1) * CONFIG.SPEED_NOISE_FACTOR;
  return Math.max(5, Math.round(baseSpeed * noise));
}

/**
 * Simulate passenger boarding and alighting at a stop.
 * Generates FPGA verification events for each passenger movement.
 * @param {object} bus - Mutable bus object
 */
function simulatePassengerActivity(bus) {
  // Random boarding (1–5 passengers)
  const boarding = 1 + Math.floor(Math.random() * CONFIG.MAX_PASSENGER_DELTA);
  const actualBoarding = Math.min(boarding, bus.capacity - bus.passengerCount);

  if (actualBoarding > 0) {
    bus.passengerCount += actualBoarding;
    for (let i = 0; i < actualBoarding; i++) {
      verifyPassengerEvent(bus.id, bus.busNumber, "PASSENGER_ENTER", 1);
    }
  }

  // Random alighting (0–3 passengers)
  const alighting = Math.floor(Math.random() * 4);
  const actualAlighting = Math.min(alighting, bus.passengerCount);

  if (actualAlighting > 0) {
    bus.passengerCount -= actualAlighting;
    for (let i = 0; i < actualAlighting; i++) {
      verifyPassengerEvent(bus.id, bus.busNumber, "PASSENGER_EXIT", 1);
    }
  }

  // Recalculate occupancy
  bus.occupancyPercentage = Math.round((bus.passengerCount / bus.capacity) * 100);
}
