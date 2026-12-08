import { getAllBuses } from "@/lib/busStateStore";
import { haversineDistanceMetres } from "@/lib/eta";
import { getPublicOccupancyLabel } from "@/lib/occupancyLabel";

export const dynamic = "force-dynamic";

/** Maximum allowed radius in metres */
const MAX_RADIUS_M = 2000;
/** Default radius in metres */
const DEFAULT_RADIUS_M = 1000;
/** Bus data older than this is considered stale (5 minutes) */
const STALE_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * GET /api/buses/nearby?lat=...&lng=...&radius=1000
 *
 * Returns only active buses within the requested radius of the user.
 * Privacy-safe: never exposes exact passenger count.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  // ── Parse & validate coordinates ──────────────────────────────────────────
  const lat = parseFloat(searchParams.get("lat"));
  const lng = parseFloat(searchParams.get("lng"));

  if (isNaN(lat) || isNaN(lng)) {
    return Response.json(
      { message: "lat and lng query parameters are required and must be numbers" },
      { status: 400 }
    );
  }

  if (lat < -90 || lat > 90) {
    return Response.json(
      { message: "lat must be between -90 and 90" },
      { status: 400 }
    );
  }

  if (lng < -180 || lng > 180) {
    return Response.json(
      { message: "lng must be between -180 and 180" },
      { status: 400 }
    );
  }

  // ── Parse & clamp radius ──────────────────────────────────────────────────
  let radius = parseInt(searchParams.get("radius")) || DEFAULT_RADIUS_M;
  radius = Math.min(Math.max(radius, 1), MAX_RADIUS_M);

  const userPosition = { lat, lng };
  const now = Date.now();

  // ── Filter & compute distances ────────────────────────────────────────────
  const allBuses = getAllBuses();
  const activeBusStatuses = new Set(["active", "at_stop", "delayed"]);

  const nearbyBuses = allBuses
    .filter((bus) => {
      // Only active buses
      if (!activeBusStatuses.has(bus.status)) return false;

      // Must have valid GPS position
      if (!bus.position || typeof bus.position.lat !== "number" || typeof bus.position.lng !== "number") {
        return false;
      }

      // Check staleness
      if (bus.lastUpdated) {
        const busTime = new Date(bus.lastUpdated).getTime();
        if (now - busTime > STALE_THRESHOLD_MS) return false;
      }

      return true;
    })
    .map((bus) => {
      const distanceMetres = Math.round(
        haversineDistanceMetres(userPosition, bus.position)
      );

      const occupancy = getPublicOccupancyLabel(bus.occupancyPercentage || 0);

      return {
        id: bus.id,
        busNumber: bus.busNumber,
        vehicleNumber: bus.vehicleNumber,
        routeId: bus.routeId,
        routeName: bus.routeName || null,
        direction: bus.direction || "forward",
        status: bus.status,
        position: {
          lat: bus.position.lat,
          lng: bus.position.lng,
        },
        occupancyLabel: occupancy.label,
        occupancyVariant: occupancy.variant,
        distanceMetres,
        lastUpdated: bus.lastUpdated,
      };
    })
    .filter((bus) => bus.distanceMetres <= radius)
    .sort((a, b) => a.distanceMetres - b.distanceMetres);

  return Response.json(
    {
      buses: nearbyBuses,
      total: nearbyBuses.length,
      userLat: lat,
      userLng: lng,
      radiusMetres: radius,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
