import { getAllBuses, getAllRoutes, getAllStops } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.toLowerCase() || "";

  if (!query || query.trim().length < 1) {
    return Response.json({ buses: [], routes: [], stops: [], results: [] }, { status: 200 });
  }

  const buses = getAllBuses();
  const routes = getAllRoutes();
  const stops = getAllStops();

  const matchedBuses = buses.filter(
    (b) =>
      b.busNumber.toLowerCase().includes(query) ||
      b.vehicleNumber.toLowerCase().includes(query) ||
      b.id.toLowerCase().includes(query)
  );

  const matchedRoutes = routes.filter(
    (r) =>
      r.name.toLowerCase().includes(query) ||
      r.startPoint.toLowerCase().includes(query) ||
      r.endPoint.toLowerCase().includes(query) ||
      r.id.toLowerCase().includes(query)
  );

  const matchedStops = stops.filter(
    (s) =>
      s.name.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query)
  );

  return Response.json({
    buses: matchedBuses,
    routes: matchedRoutes,
    stops: matchedStops,
    results: matchedBuses, // backwards compatibility
    total: matchedBuses.length + matchedRoutes.length + matchedStops.length,
  }, { status: 200 });
}
