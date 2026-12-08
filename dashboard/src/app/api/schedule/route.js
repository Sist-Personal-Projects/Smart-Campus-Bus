import { getRouteById } from "@/lib/busStateStore";
import { generateDailySchedule, getNextDeparture, isWithinOperatingHours } from "@/lib/scheduleEngine";

export const dynamic = "force-dynamic";

/**
 * GET /api/schedule?routeId=route-01
 * GET /api/schedule?routeId=route-01&next=true
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const routeId = searchParams.get("routeId");
  const nextOnly = searchParams.get("next") === "true";

  if (!routeId) {
    return Response.json({ message: "routeId query parameter is required" }, { status: 400 });
  }

  const route = getRouteById(routeId);
  if (!route) {
    return Response.json({ message: "Route not found" }, { status: 404 });
  }

  if (nextOnly) {
    const next = getNextDeparture(routeId);
    return Response.json({
      routeId,
      routeName: route.name,
      nextDeparture: next,
      isOperating: isWithinOperatingHours(routeId),
      timestamp: new Date().toISOString(),
    });
  }

  const schedule = generateDailySchedule(routeId);
  return Response.json({
    routeId,
    routeName: route.name,
    operatingHours: route.operatingHours,
    estimatedDuration: route.estimatedDuration,
    totalStops: route.totalStops,
    isOperating: isWithinOperatingHours(routeId),
    schedule,
    totalTrips: schedule.length,
    timestamp: new Date().toISOString(),
  });
}
