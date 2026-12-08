import { getBusById, updateBus, updateBusMeta } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { busId, lat, lng, speed, heading, status } = await request.json();
    const bus = getBusById(busId);

    if (!bus) {
      return Response.json({ message: "Bus not found" }, { status: 404 });
    }

    const updates = {};

    if (lat !== undefined && lng !== undefined) {
      updates.position = { lat, lng };
      // Also update target position in meta for interpolation
      updateBusMeta(busId, { targetPosition: { lat, lng }, lastGpsFix: new Date().toISOString() });
    }
    if (speed !== undefined) updates.speed = speed;
    if (heading !== undefined) updates.heading = heading;
    if (status !== undefined) updates.status = status;

    const updated = updateBus(busId, updates);

    return Response.json({ success: true, updatedBus: updated }, { status: 200 });
  } catch (err) {
    return Response.json({ message: "Failed to update GPS simulation" }, { status: 400 });
  }
}
