/**
 * Smart Campus Bus — Database & Storage Engine (Unified Data Access Layer)
 *
 * Provides a high-level CRUD collection interface for:
 *   - buses
 *   - routes
 *   - stops
 *   - alerts
 *   - feedback
 *   - settings
 *   - verification
 *   - reports
 *
 * Persistent storage is synchronized with JSON document storage in /src/data/*.json
 * and maintained in globalThis for zero-loss fast reload across Next.js dev server worker processes.
 */

import fs from "fs";
import path from "path";
import seedBuses from "@/data/buses.json";
import seedRoutes from "@/data/routes.json";
import seedStops from "@/data/stops.json";
import seedAlerts from "@/data/alerts.json";

// Default settings seed
const DEFAULT_SETTINGS = {
  appName: "Smart Campus Bus",
  lowThreshold: 30,
  moderateThreshold: 60,
  highThreshold: 85,
  gpsUpdateIntervalSec: 5,
  fpgaSyncTimeoutMs: 250,
  enableMockSimulators: true,
  alertEmail: "transport-ops@example.invalid",
  updatedAt: new Date().toISOString(),
};

// Default feedback seed
const DEFAULT_FEEDBACK = [
  {
    id: "fb-01",
    category: "Incorrect location",
    busId: "bus-03",
    routeId: "route-02",
    rating: 3,
    description: "GPS marker showed bus at South Gate but bus had already crossed Science building.",
    submittedBy: "student_21bcs04@example.invalid",
    status: "In Review",
    createdAt: "2026-08-15T07:45:00Z",
  },
  {
    id: "fb-02",
    category: "General feedback",
    busId: null,
    routeId: "route-01",
    rating: 5,
    description: "Real-time occupancy info has saved me from waiting for crowded buses. Excellent app!",
    submittedBy: "prof.sharma@example.invalid",
    status: "Resolved",
    createdAt: "2026-08-14T16:20:00Z",
  },
  {
    id: "fb-03",
    category: "Incorrect occupancy status",
    busId: "bus-02",
    routeId: "route-01",
    rating: 4,
    description: "App showed High (80%) but there were at least 15 empty seats at Cafeteria stop.",
    submittedBy: "staff_lib99@example.invalid",
    status: "New",
    createdAt: "2026-08-15T08:10:00Z",
  },
];

// Helper to resolve absolute file path
function getFilePath(filename) {
  return path.join(process.cwd(), "src", "data", filename);
}

// Low-level disk I/O
function loadFile(filename, fallback) {
  try {
    const filePath = getFilePath(filename);
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error(`[DB] Error loading ${filename}:`, err.message);
  }
  return JSON.parse(JSON.stringify(fallback));
}

function saveFile(filename, data) {
  try {
    const filePath = getFilePath(filename);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error(`[DB] Error saving ${filename}:`, err.message);
  }
}

/**
 * Collection abstraction supporting CRUD operations
 */
class Collection {
  constructor(name, filename, defaultSeed, isObject = false) {
    this.name = name;
    this.filename = filename;
    this.defaultSeed = defaultSeed;
    this.isObject = isObject;
    this._data = null;
  }

  _init() {
    if (this._data === null) {
      this._data = loadFile(this.filename, this.defaultSeed);
    }
  }

  _persist() {
    saveFile(this.filename, this._data);
  }

  // --- Array Collection Methods ---

  find(filterFn) {
    this._init();
    if (this.isObject) return this._data;
    if (typeof filterFn === "function") {
      return this._data.filter(filterFn);
    }
    return [...this._data];
  }

  findById(id) {
    this._init();
    if (this.isObject) return null;
    return this._data.find((item) => item.id === id) || null;
  }

  findOne(filterFn) {
    this._init();
    if (this.isObject) return this._data;
    return this._data.find(filterFn) || null;
  }

  insert(item) {
    this._init();
    if (this.isObject) {
      this._data = { ...this._data, ...item };
      this._persist();
      return this._data;
    }
    this._data.push(item);
    this._persist();
    return item;
  }

  unshift(item) {
    this._init();
    if (this.isObject) return this.insert(item);
    this._data.unshift(item);
    this._persist();
    return item;
  }

  update(id, updates) {
    this._init();
    if (this.isObject) {
      Object.assign(this._data, updates);
      this._persist();
      return this._data;
    }
    const target = this.findById(id);
    if (!target) return null;
    Object.assign(target, updates);
    this._persist();
    return target;
  }

  delete(id) {
    this._init();
    if (this.isObject) return false;
    const index = this._data.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this._data.splice(index, 1);
    this._persist();
    return true;
  }

  deleteWhere(filterFn) {
    this._init();
    if (this.isObject) return 0;
    const initialLen = this._data.length;
    this._data = this._data.filter((item) => !filterFn(item));
    const deletedCount = initialLen - this._data.length;
    if (deletedCount > 0) {
      this._persist();
    }
    return deletedCount;
  }

  count(filterFn) {
    this._init();
    if (this.isObject) return 1;
    if (typeof filterFn === "function") {
      return this._data.filter(filterFn).length;
    }
    return this._data.length;
  }

  raw() {
    this._init();
    return this._data;
  }
}

// ─── Global Database Singleton ───────────────────────────────────────────────

function createDatabaseInstance() {
  return {
    buses: new Collection("buses", "buses.json", seedBuses),
    routes: new Collection("routes", "routes.json", seedRoutes),
    stops: new Collection("stops", "stops.json", seedStops),
    alerts: new Collection("alerts", "alerts.json", seedAlerts),
    feedback: new Collection("feedback", "feedback.json", DEFAULT_FEEDBACK),
    settings: new Collection("settings", "settings.json", DEFAULT_SETTINGS, true),
    connected: true,
    type: "persistent-json",
  };
}

const db = globalThis.__DATABASE_INSTANCE__ || (globalThis.__DATABASE_INSTANCE__ = createDatabaseInstance());

export function getDb() {
  return db;
}

export { db };
export default db;
