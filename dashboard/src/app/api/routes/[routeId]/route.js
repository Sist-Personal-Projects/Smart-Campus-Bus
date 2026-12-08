import { getRouteById, updateRoute, deleteRoute, getStopsForRoute, getBusesByRoute } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { routeId } = await params;
  const route = getRouteById(routeId);

  if (!route) {
    return Response.json({ message: "Route not found" }, { status: 404 });
  }

  const stops = getStopsForRoute(routeId);
  const buses = getBusesByRoute(routeId);

  return Response.json({ route, stops, buses }, { status: 200 });
}

export async function PUT(request, { params }) {
  const { routeId } = await params;

  try {
    const body = await request.json();
    const updated = updateRoute(routeId, body);

    if (!updated) {
      return Response.json({ message: "Route not found" }, { status: 404 });
    }

    return Response.json({ success: true, route: updated }, { status: 200 });
  } catch (error) {
    return Response.json({ message: "Invalid update payload" }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { routeId } = await params;
  const deleted = deleteRoute(routeId);

  if (!deleted) {
    return Response.json({ message: "Route not found" }, { status: 404 });
  }

  return Response.json({ success: true }, { status: 200 });
}
