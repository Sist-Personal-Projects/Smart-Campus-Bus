/**
 * Smart Campus Bus — Schedule Engine
 *
 * Generates daily timetables from route operating hours,
 * computes next departures, and classifies schedule status.
 */

import { getAllRoutes, getRouteById, getScheduleCache, setScheduleCache } from "./busStateStore";

/**
 * Parse an operating hours string like "07:00 – 21:00" into start/end objects.
 * @param {string} hoursStr
 * @returns {{ startHour: number, startMin: number, endHour: number, endMin: number }}
 */
function parseOperatingHours(hoursStr) {
  if (!hoursStr) return { startHour: 7, startMin: 0, endHour: 21, endMin: 0 };

  // Handle various dash/separator formats
  const parts = hoursStr.split(/\s*[–\-—]\s*/);
  if (parts.length !== 2) return { startHour: 7, startMin: 0, endHour: 21, endMin: 0 };

  const parseTime = (str) => {
    const match = str.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return { hour: 7, min: 0 };
    return { hour: parseInt(match[1], 10), min: parseInt(match[2], 10) };
  };

  const start = parseTime(parts[0]);
  const end = parseTime(parts[1]);

  return {
    startHour: start.hour,
    startMin: start.min,
    endHour: end.hour,
    endMin: end.min,
  };
}

/**
 * Parse a duration string like "25 mins" into minutes.
 * @param {string} durationStr
 * @returns {number} Duration in minutes
 */
function parseDurationMinutes(durationStr) {
  if (!durationStr) return 25;
  const match = durationStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 25;
}

/**
 * Generate a daily timetable for a route.
 * Produces departure entries at regular intervals based on estimated loop time.
 *
 * @param {string} routeId
 * @returns {Array<{ departureTime: string, arrivalTime: string, tripNumber: number, status: string }>}
 */
export function generateDailySchedule(routeId) {
  // Check cache first (regenerate once per day)
  const cached = getScheduleCache(routeId);
  if (cached) {
    const cacheDate = new Date(cached.generatedAt).toDateString();
    const today = new Date().toDateString();
    if (cacheDate === today) return cached.entries;
  }

  const route = getRouteById(routeId);
  if (!route) return [];

  const { startHour, startMin, endHour, endMin } = parseOperatingHours(route.operatingHours);
  const loopMinutes = parseDurationMinutes(route.estimatedDuration);

  // Interval between departures = loop time + 5 min buffer
  const intervalMinutes = loopMinutes + 5;

  const entries = [];
  let tripNumber = 1;

  // Generate trips from start to end operating hours
  let currentHour = startHour;
  let currentMin = startMin;

  const endTotalMin = endHour * 60 + endMin;

  while (currentHour * 60 + currentMin + loopMinutes <= endTotalMin) {
    const depTime = `${String(currentHour).padStart(2, "0")}:${String(currentMin).padStart(2, "0")}`;

    // Arrival = departure + loop duration
    let arrHour = currentHour;
    let arrMin = currentMin + loopMinutes;
    if (arrMin >= 60) {
      arrHour += Math.floor(arrMin / 60);
      arrMin = arrMin % 60;
    }
    const arrTime = `${String(arrHour).padStart(2, "0")}:${String(arrMin).padStart(2, "0")}`;

    // Determine status based on current time
    const status = getScheduleStatus(routeId, depTime);

    entries.push({
      tripNumber,
      departureTime: depTime,
      arrivalTime: arrTime,
      durationMinutes: loopMinutes,
      status,
    });

    tripNumber++;

    // Advance to next departure
    currentMin += intervalMinutes;
    if (currentMin >= 60) {
      currentHour += Math.floor(currentMin / 60);
      currentMin = currentMin % 60;
    }
  }

  // Cache the result
  setScheduleCache(routeId, entries);
  return entries;
}

/**
 * Get the next upcoming departure for a route.
 * @param {string} routeId
 * @returns {{ tripNumber, departureTime, arrivalTime, durationMinutes, status } | null}
 */
export function getNextDeparture(routeId) {
  const schedule = generateDailySchedule(routeId);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const entry of schedule) {
    const [h, m] = entry.departureTime.split(":").map(Number);
    const depMinutes = h * 60 + m;
    if (depMinutes >= nowMinutes) {
      return entry;
    }
  }

  // All trips completed for today
  return null;
}

/**
 * Check if current time falls within a route's operating window.
 * Uses IST (UTC+5:30) as the campus timezone.
 * @param {string} routeId
 * @returns {boolean}
 */
export function isWithinOperatingHours(routeId) {
  const route = getRouteById(routeId);
  if (!route) return false;

  const { startHour, startMin, endHour, endMin } = parseOperatingHours(route.operatingHours);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startTotal = startHour * 60 + startMin;
  const endTotal = endHour * 60 + endMin;

  return nowMinutes >= startTotal && nowMinutes <= endTotal;
}

/**
 * Classify a scheduled departure's status relative to current time.
 * @param {string} routeId
 * @param {string} departureTime - "HH:MM" format
 * @returns {"completed" | "in_progress" | "upcoming" | "delayed"}
 */
export function getScheduleStatus(routeId, departureTime) {
  const route = getRouteById(routeId);
  if (!route) return "upcoming";

  const loopMinutes = parseDurationMinutes(route.estimatedDuration);
  const [depH, depM] = departureTime.split(":").map(Number);
  const depTotalMin = depH * 60 + depM;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (nowMinutes >= depTotalMin + loopMinutes) {
    return "completed";
  }
  if (nowMinutes >= depTotalMin && nowMinutes < depTotalMin + loopMinutes) {
    return "in_progress";
  }
  return "upcoming";
}
