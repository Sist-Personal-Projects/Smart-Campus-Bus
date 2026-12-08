/**
 * Smart Campus Bus — Geospatial & ETA Calculation Utilities
 *
 * Provides Haversine distance, bearing computation, position interpolation,
 * route-segment snapping, and multi-stop cumulative ETA calculations.
 */

const EARTH_RADIUS_KM = 6371;

// ─── Angle Helpers ───────────────────────────────────────────────────────────

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

// ─── Core Distance ───────────────────────────────────────────────────────────

/**
 * Calculate straight-line distance using the Haversine formula.
 * @param {{ lat: number, lng: number }} a - Origin point
 * @param {{ lat: number, lng: number }} b - Destination point
 * @returns {number} Distance in kilometers
 */
export function haversineDistance(a, b) {
  if (!a || !b) return 0;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const calc =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(calc), Math.sqrt(1 - calc));
  return EARTH_RADIUS_KM * c;
}

/**
 * Haversine distance in metres (convenience wrapper).
 * @param {{ lat: number, lng: number }} a
 * @param {{ lat: number, lng: number }} b
 * @returns {number} Distance in metres
 */
export function haversineDistanceMetres(a, b) {
  return haversineDistance(a, b) * 1000;
}

// ─── Bearing ─────────────────────────────────────────────────────────────────

/**
 * Calculate the initial bearing (forward azimuth) from point A to point B.
 * @param {{ lat: number, lng: number }} from
 * @param {{ lat: number, lng: number }} to
 * @returns {number} Bearing in degrees [0, 360)
 */
export function calculateBearing(from, to) {
  if (!from || !to) return 0;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  const bearing = toDeg(Math.atan2(y, x));
  return ((bearing % 360) + 360) % 360; // Normalize to [0, 360)
}

// ─── Position Interpolation ──────────────────────────────────────────────────

/**
 * Linearly interpolate between two GPS positions.
 * Used for smooth marker movement between GPS ticks.
 * @param {{ lat: number, lng: number }} from - Start position
 * @param {{ lat: number, lng: number }} to   - End position
 * @param {number} fraction - Interpolation factor [0.0, 1.0]
 * @returns {{ lat: number, lng: number }}
 */
export function interpolatePosition(from, to, fraction) {
  if (!from || !to) return from || to || { lat: 0, lng: 0 };
  const t = Math.max(0, Math.min(1, fraction));
  return {
    lat: from.lat + (to.lat - from.lat) * t,
    lng: from.lng + (to.lng - from.lng) * t,
  };
}

// ─── Route Segment Snapping ──────────────────────────────────────────────────

/**
 * Project a position onto the nearest point of a line segment.
 * Returns the perpendicular foot on the segment, or the nearest endpoint.
 * @param {{ lat: number, lng: number }} position
 * @param {{ lat: number, lng: number }} segStart
 * @param {{ lat: number, lng: number }} segEnd
 * @returns {{ point: { lat, lng }, fraction: number, distance: number }}
 *   fraction is 0.0 at segStart, 1.0 at segEnd
 */
export function snapToSegment(position, segStart, segEnd) {
  if (!position || !segStart || !segEnd) {
    return { point: position || segStart, fraction: 0, distance: 0 };
  }

  // Work in planar approximation (valid for campus-scale distances)
  const dx = segEnd.lng - segStart.lng;
  const dy = segEnd.lat - segStart.lat;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    // Segment is a single point
    return {
      point: { ...segStart },
      fraction: 0,
      distance: haversineDistance(position, segStart),
    };
  }

  // Parameter t of projection onto the infinite line
  const t =
    ((position.lng - segStart.lng) * dx + (position.lat - segStart.lat) * dy) /
    lenSq;
  const clampedT = Math.max(0, Math.min(1, t));

  const projected = {
    lat: segStart.lat + clampedT * dy,
    lng: segStart.lng + clampedT * dx,
  };

  return {
    point: projected,
    fraction: clampedT,
    distance: haversineDistance(position, projected),
  };
}

// ─── Find Current Segment on Route ───────────────────────────────────────────

/**
 * Walk the route stop sequence and find the segment closest to the bus.
 * @param {{ lat: number, lng: number }} position - Current bus position
 * @param {Array<{ lat: number, lng: number }>} routeStops - Ordered stop positions
 * @returns {{ segmentIndex: number, fraction: number, distance: number }}
 *   segmentIndex is the 0-based index of the segment start stop
 */
export function findCurrentSegment(position, routeStops) {
  if (!position || !routeStops || routeStops.length < 2) {
    return { segmentIndex: 0, fraction: 0, distance: Infinity };
  }

  let bestSegmentIndex = 0;
  let bestFraction = 0;
  let bestDistance = Infinity;

  for (let i = 0; i < routeStops.length - 1; i++) {
    const snap = snapToSegment(position, routeStops[i], routeStops[i + 1]);
    if (snap.distance < bestDistance) {
      bestDistance = snap.distance;
      bestSegmentIndex = i;
      bestFraction = snap.fraction;
    }
  }

  return {
    segmentIndex: bestSegmentIndex,
    fraction: bestFraction,
    distance: bestDistance,
  };
}

// ─── ETA Calculation ─────────────────────────────────────────────────────────

/**
 * Calculate ETA from current position to a target stop.
 * @param {{ lat: number, lng: number }} busPosition
 * @param {{ lat: number, lng: number }} stopPosition
 * @param {number} speedKmh - Current bus speed in km/h
 * @returns {{ eta: string, minutes: number | null }}
 */
export function calculateETA(busPosition, stopPosition, speedKmh) {
  if (!busPosition || !stopPosition) {
    return { eta: "ETA unavailable", minutes: null };
  }

  if (!speedKmh || speedKmh <= 0) {
    return { eta: "Waiting for GPS update", minutes: null };
  }

  const distanceKm = haversineDistance(busPosition, stopPosition);
  const timeHours = distanceKm / speedKmh;
  const minutes = Math.round(timeHours * 60);

  if (minutes < 1) {
    return { eta: "Arriving now", minutes: 0 };
  }
  if (minutes === 1) {
    return { eta: "1 min", minutes: 1 };
  }
  return { eta: `${minutes} mins`, minutes };
}

// ─── Multi-Stop Cumulative ETA ───────────────────────────────────────────────

/**
 * Compute cumulative ETA from the bus's current position to every upcoming stop.
 * Takes into account the actual route path (segment-by-segment distance sums)
 * plus a configurable dwell time at each intermediate stop.
 *
 * @param {{ lat: number, lng: number }} busPosition
 * @param {number} speedKmh - Bus speed in km/h
 * @param {Array<{ lat: number, lng: number, name?: string, id?: string }>} routeStops
 * @param {number} currentSegmentIdx - Index of the segment the bus is currently on
 * @param {number} segmentFraction - How far along the current segment (0–1)
 * @param {object} [options]
 * @param {number} [options.dwellTimeMinutes=0.5] - Dwell time at each intermediate stop
 * @returns {Array<{ stopIndex: number, distanceKm: number, etaMinutes: number, etaLabel: string }>}
 */
export function calculateMultiStopETA(
  busPosition,
  speedKmh,
  routeStops,
  currentSegmentIdx = 0,
  segmentFraction = 0,
  options = {}
) {
  const { dwellTimeMinutes = 0.5 } = options;
  const results = [];

  if (!busPosition || !routeStops || routeStops.length < 2 || !speedKmh || speedKmh <= 0) {
    return results;
  }

  let cumulativeDistKm = 0;
  let cumulativeDwellMin = 0;

  // Distance from bus position to the end of the current segment
  const currentSegEnd = routeStops[currentSegmentIdx + 1];
  if (currentSegEnd) {
    const segDist = haversineDistance(
      routeStops[currentSegmentIdx],
      currentSegEnd
    );
    cumulativeDistKm += segDist * (1 - segmentFraction);
  }

  // First upcoming stop is the end of the current segment
  const firstUpcomingIdx = currentSegmentIdx + 1;

  for (let i = firstUpcomingIdx; i < routeStops.length; i++) {
    if (i > firstUpcomingIdx) {
      // Add full segment distance
      cumulativeDistKm += haversineDistance(routeStops[i - 1], routeStops[i]);
      // Add dwell time for the intermediate stop we passed through
      cumulativeDwellMin += dwellTimeMinutes;
    }

    const travelMinutes = (cumulativeDistKm / speedKmh) * 60;
    const totalMinutes = Math.round(travelMinutes + cumulativeDwellMin);

    let etaLabel;
    if (totalMinutes < 1) {
      etaLabel = "Arriving now";
    } else if (totalMinutes === 1) {
      etaLabel = "1 min";
    } else {
      etaLabel = `${totalMinutes} mins`;
    }

    results.push({
      stopIndex: i,
      distanceKm: Math.round(cumulativeDistKm * 1000) / 1000,
      etaMinutes: totalMinutes,
      etaLabel,
    });
  }

  return results;
}
