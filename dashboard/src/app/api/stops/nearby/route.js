import { getAllStops } from "@/lib/busStateStore";
import { haversineDistance } from "@/lib/eta";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat"));
  const lng = parseFloat(searchParams.get("lng"));
  const limit = parseInt(searchParams.get("limit")) || 3;

  if (isNaN(lat) || isNaN(lng)) {
    return Response.json(
      { message: "lat and lng query parameters are required" },
      { status: 400 }
    );
  }

  const userPosition = { lat, lng };
  const stops = getAllStops();

  const withDistances = stops
    .map((stop) => {
      const distKm = haversineDistance(userPosition, { lat: stop.lat, lng: stop.lng });
      return {
        ...stop,
        distanceKm: distKm,
        distanceMeters: Math.round(distKm * 1000),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);

  return Response.json({
    stops: withDistances,
    nearest: withDistances[0] || null,
  }, { status: 200 });
}
