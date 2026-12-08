/**
 * Smart Campus Bus — Persistent State Store (Singleton)
 *
 * Single source of truth for all mutable bus positions, occupancy,
 * routes, stops, alerts, and verification events.
 *
 * Backed by the unified database layer (db.js) with disk persistence
 * in /src/data/*.json.
 */

import { db } from "./db";
import { calculateOccupancyPercentage } from "./occupancy";

// ─── Simulation Metadata & Transient Caches ─────────────────────────────────

const globalMetaStore = globalThis.__BUS_META_STORE__ || (globalThis.__BUS_META_STORE__ = {
  busMeta: {},                  // Per-bus simulation metadata
  verificationEvents: [],       // Ring buffer, max 500 events
  scheduleCache: {},            // { routeId: { generatedAt, entries[] } }
});

const MAX_VERIFICATION_EVENTS = 500;

function ensureMetaInitialized() {
  const buses = db.buses.find();
  buses.forEach((bus) => {
    if (!globalMetaStore.busMeta[bus.id]) {
      globalMetaStore.busMeta[bus.id] = {
        currentStopIndex: 0,
        direction: "forward",
        dwellRemainingMs: bus.status === "at_stop" ? 15000 + Math.random() * 15000 : 0,
        tripStartedAt: bus.status !== "out_of_service" ? bus.lastUpdated : null,
        lastGpsFix: bus.lastUpdated || new Date().toISOString(),
        targetPosition: { ...(bus.position || { lat: 12.9735, lng: 77.5965 }) },
      };
    }
  });
}

// ─── Bus Accessors ───────────────────────────────────────────────────────────

export function getAllBuses() {
  ensureMetaInitialized();
  return db.buses.find();
}

export function getBusById(id) {
  ensureMetaInitialized();
  const buses = db.buses.find();
  return buses.find((b) => b.id === id || b.busNumber?.toLowerCase() === id?.toLowerCase()) || null;
}

export function getBusesByRoute(routeId) {
  ensureMetaInitialized();
  return db.buses.find((b) => b.routeId === routeId);
}

export function getBusesByStatus(status) {
  ensureMetaInitialized();
  return db.buses.find((b) => b.status === status);
}

export function addBus(busData) {
  ensureMetaInitialized();
  const buses = db.buses.find();

  // Generate collision-free ID
  const existingNums = buses
    .map((b) => {
      const match = b.id?.match(/bus-(\d+)/i);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !isNaN(n));
  const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
  const id = `bus-${String(maxNum + 1).padStart(2, "0")}`;

  const newBus = {
    id,
    busNumber: busData.busNumber || `CB-${String(maxNum + 1).padStart(2, "0")}`,
    vehicleNumber: busData.vehicleNumber || `KA-01-EA-${1000 + maxNum + 1}`,
    capacity: busData.capacity || 50,
    status: busData.status || "trip_not_started",
    routeId: busData.routeId || null,
    position: busData.position || { lat: 12.9735, lng: 77.5965 },
    speed: busData.speed || 0,
    heading: busData.heading || 0,
    passengerCount: busData.passengerCount || 0,
    occupancyPercentage: calculateOccupancyPercentage(busData.passengerCount || 0, busData.capacity || 50),
    lastUpdated: new Date().toISOString(),
  };

  db.buses.insert(newBus);

  globalMetaStore.busMeta[newBus.id] = {
    currentStopIndex: 0,
    direction: "forward",
    dwellRemainingMs: 0,
    tripStartedAt: null,
    lastGpsFix: newBus.lastUpdated,
    targetPosition: { ...newBus.position },
  };

  return newBus;
}

export function updateBus(id, updates) {
  ensureMetaInitialized();
  const bus = getBusById(id);
  if (!bus) return null;

  const mergedUpdates = { ...updates, lastUpdated: new Date().toISOString() };

  // Recalculate occupancy if passenger count or capacity changed
  if ("passengerCount" in updates || "capacity" in updates) {
    const pCount = updates.passengerCount !== undefined ? updates.passengerCount : bus.passengerCount;
    const cap = updates.capacity !== undefined ? updates.capacity : bus.capacity;
    mergedUpdates.occupancyPercentage = calculateOccupancyPercentage(pCount, cap);
  }

  // Update simulation meta target position if position changed
  if (updates.position && globalMetaStore.busMeta[bus.id]) {
    globalMetaStore.busMeta[bus.id].targetPosition = { ...updates.position };
    globalMetaStore.busMeta[bus.id].lastGpsFix = mergedUpdates.lastUpdated;
  }

  return db.buses.update(bus.id, mergedUpdates);
}

export function deleteBus(id) {
  ensureMetaInitialized();
  const bus = getBusById(id);
  if (!bus) return false;

  const deleted = db.buses.delete(bus.id);
  delete globalMetaStore.busMeta[bus.id];

  // Remove from any route's activeBusIds
  const routes = db.routes.find();
  routes.forEach((route) => {
    if (route.activeBusIds && route.activeBusIds.includes(bus.id)) {
      db.routes.update(route.id, {
        activeBusIds: route.activeBusIds.filter((bId) => bId !== bus.id),
      });
    }
  });

  return deleted;
}

// ─── Bus Meta Accessors (simulation internals) ──────────────────────────────

export function getBusMeta(busId) {
  ensureMetaInitialized();
  return globalMetaStore.busMeta[busId] || null;
}

export function updateBusMeta(busId, updates) {
  ensureMetaInitialized();
  if (!globalMetaStore.busMeta[busId]) return null;
  Object.assign(globalMetaStore.busMeta[busId], updates);
  return globalMetaStore.busMeta[busId];
}

// ─── Route Accessors ─────────────────────────────────────────────────────────

export function getAllRoutes() {
  return db.routes.find();
}

export function getRouteById(id) {
  return db.routes.findById(id);
}

export function addRoute(routeData) {
  const routes = db.routes.find();

  // Generate collision-free ID
  const existingNums = routes
    .map((r) => {
      const match = r.id?.match(/route-(\d+)/i);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !isNaN(n));
  const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
  const id = `route-${String(maxNum + 1).padStart(2, "0")}`;

  const newRoute = {
    id,
    name: routeData.name || `Route ${maxNum + 1}`,
    startPoint: routeData.startPoint || "Main Gate",
    endPoint: routeData.endPoint || "Library Circle",
    operatingHours: routeData.operatingHours || "07:00 – 21:00",
    estimatedDuration: routeData.estimatedDuration || "20 mins",
    totalStops: routeData.stopIds?.length || routeData.totalStops || 0,
    stopIds: routeData.stopIds || [],
    activeBusIds: routeData.activeBusIds || [],
    status: routeData.status || "active",
    ...routeData,
  };

  return db.routes.insert(newRoute);
}

export function updateRoute(id, updates) {
  const route = getRouteById(id);
  if (!route) return null;

  const merged = { ...updates };
  if (merged.stopIds) {
    merged.totalStops = merged.stopIds.length;
  }

  return db.routes.update(id, merged);
}

export function deleteRoute(id) {
  const deleted = db.routes.delete(id);
  if (!deleted) return false;

  // Unassign buses that were on this route
  const buses = db.buses.find((b) => b.routeId === id);
  buses.forEach((b) => {
    db.buses.update(b.id, { routeId: null });
  });

  return true;
}

// ─── Stop Accessors ──────────────────────────────────────────────────────────

export function getAllStops() {
  return db.stops.find();
}

export function getStopById(id) {
  return db.stops.findById(id);
}

export function getStopsForRoute(routeId) {
  const route = getRouteById(routeId);
  if (!route || !Array.isArray(route.stopIds)) return [];
  const stops = db.stops.find();
  return route.stopIds
    .map((sid) => stops.find((s) => s.id === sid))
    .filter(Boolean);
}

export function addStop(stopData) {
  const stops = db.stops.find();

  // Generate collision-free ID
  const existingNums = stops
    .map((s) => {
      const match = s.id?.match(/stop-(\d+)/i);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !isNaN(n));
  const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
  const id = `stop-${String(maxNum + 1).padStart(2, "0")}`;

  const newStop = {
    id,
    name: stopData.name || `Stop ${maxNum + 1}`,
    lat: Number(stopData.lat) || 12.9735,
    lng: Number(stopData.lng) || 77.5965,
    order: stopData.order || stops.length + 1,
    routeIds: Array.isArray(stopData.routeIds) ? stopData.routeIds : [],
    ...stopData,
  };

  return db.stops.insert(newStop);
}

export function updateStop(id, updates) {
  const stop = getStopById(id);
  if (!stop) return null;

  const merged = { ...updates };
  if (merged.lat !== undefined) merged.lat = Number(merged.lat);
  if (merged.lng !== undefined) merged.lng = Number(merged.lng);

  return db.stops.update(id, merged);
}

export function deleteStop(id) {
  const deleted = db.stops.delete(id);
  if (!deleted) return false;

  // Remove stop from any route's stopIds
  const routes = db.routes.find();
  routes.forEach((route) => {
    if (route.stopIds && route.stopIds.includes(id)) {
      const updatedStopIds = route.stopIds.filter((sid) => sid !== id);
      db.routes.update(route.id, {
        stopIds: updatedStopIds,
        totalStops: updatedStopIds.length,
      });
    }
  });

  return true;
}

// ─── Alert Accessors ─────────────────────────────────────────────────────────

export function getAllAlerts() {
  return db.alerts.find();
}

export function getAlertById(id) {
  return db.alerts.findById(id);
}

export function getActiveAlerts() {
  return db.alerts.find((a) => a.isActive);
}

export function addAlert(alertData) {
  const newAlert = {
    id: `alert-${Date.now()}`,
    createdAt: new Date().toISOString(),
    isActive: true,
    title: alertData.title || "Service Update",
    message: alertData.message || "",
    priority: alertData.priority || "warning",
    busId: alertData.busId || null,
    routeId: alertData.routeId || null,
    ...alertData,
  };
  return db.alerts.unshift(newAlert);
}

export function updateAlert(id, updates) {
  return db.alerts.update(id, updates);
}

export function deactivateAlert(id) {
  return updateAlert(id, { isActive: false });
}

export function deleteAlert(id) {
  return db.alerts.delete(id);
}

const PANIC_ALERT_ID = "alert-panic-bus-01";

export function syncPanicAlert(isPanic) {
  const existingAlert = getAlertById(PANIC_ALERT_ID);

  if (isPanic) {
    if (existingAlert) {
      if (!existingAlert.isActive) {
        updateAlert(PANIC_ALERT_ID, {
          isActive: true,
          title: "🚨 EMERGENCY: Bus 999 Panic Button Activated",
          message: "Hardware emergency panic switch triggered on Bus 999 (CB-01). Immediate campus security and dispatch attention required.",
          priority: "critical",
          updatedAt: new Date().toISOString(),
        });
      }
    } else {
      addAlert({
        id: PANIC_ALERT_ID,
        title: "🚨 EMERGENCY: Bus 999 Panic Button Activated",
        message: "Hardware emergency panic switch triggered on Bus 999 (CB-01). Immediate campus security and dispatch attention required.",
        priority: "critical",
        busId: "bus-01",
        routeId: "route-01",
        isActive: true,
      });
    }
  } else {
    if (existingAlert && existingAlert.isActive) {
      deactivateAlert(PANIC_ALERT_ID);
    }
  }
}

// ─── Verification Events ────────────────────────────────────────────────────

export function getVerificationEvents(limit = 50) {
  return globalMetaStore.verificationEvents.slice(0, limit);
}

export function addVerificationEvent(event) {
  globalMetaStore.verificationEvents.unshift(event);
  if (globalMetaStore.verificationEvents.length > MAX_VERIFICATION_EVENTS) {
    globalMetaStore.verificationEvents.length = MAX_VERIFICATION_EVENTS;
  }
  return event;
}

export function getVerificationStats() {
  const total = globalMetaStore.verificationEvents.length;
  const matched = globalMetaStore.verificationEvents.filter((e) => e.status === "MATCHED").length;
  const filtered = globalMetaStore.verificationEvents.filter((e) => e.status === "FPGA_FILTERED").length;
  return {
    totalEventsVerified24h: total,
    matchedEvents: matched,
    filteredEvents: filtered,
    accuracyRate: total > 0 ? `${((matched / total) * 100).toFixed(2)}%` : "100.00%",
  };
}

// ─── Schedule Cache ──────────────────────────────────────────────────────────

export function getScheduleCache(routeId) {
  return globalMetaStore.scheduleCache[routeId] || null;
}

export function setScheduleCache(routeId, entries) {
  globalMetaStore.scheduleCache[routeId] = {
    generatedAt: new Date().toISOString(),
    entries,
  };
}

// ─── Snapshot for SSE Broadcasting ───────────────────────────────────────────

export function getTrackingSnapshot() {
  ensureMetaInitialized();
  const buses = db.buses.find();
  const routes = db.routes.find();

  return buses
    .filter((b) => b.status !== "out_of_service")
    .map((b) => {
      const meta = globalMetaStore.busMeta[b.id];
      const route = b.routeId ? routes.find((r) => r.id === b.routeId) : null;
      return {
        id: b.id,
        busNumber: b.busNumber,
        position: { ...b.position },
        targetPosition: meta?.targetPosition ? { ...meta.targetPosition } : { ...b.position },
        speed: b.speed,
        heading: b.heading,
        status: b.status,
        routeId: b.routeId,
        routeName: route ? route.name : "Unassigned",
        passengerCount: b.passengerCount,
        capacity: b.capacity,
        occupancyPercentage: b.occupancyPercentage,
        currentStopIndex: meta?.currentStopIndex ?? 0,
        direction: meta?.direction ?? "forward",
        lastUpdated: b.lastUpdated,
        panic: Boolean(b.panic),
        panicDeviceOnline: b.panicDeviceOnline ?? true,
      };
    });
}

export function getFullBusTracking(busId) {
  ensureMetaInitialized();
  const bus = getBusById(busId);
  if (!bus) return null;

  const route = bus.routeId ? getRouteById(bus.routeId) : null;
  const stops = route ? getStopsForRoute(bus.routeId) : [];
  const meta = globalMetaStore.busMeta[bus.id];

  return {
    bus: {
      ...bus,
      currentStopIndex: meta?.currentStopIndex ?? 0,
      direction: meta?.direction ?? "forward",
      panic: Boolean(bus.panic),
      panicDeviceOnline: bus.panicDeviceOnline ?? true,
    },
    route,
    stops,
    timestamp: new Date().toISOString(),
  };
}
