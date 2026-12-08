import {
  getAllBuses,
  getTrackingSnapshot,
  getFullBusTracking,
} from "@/lib/busStateStore";
import { startEngine } from "@/lib/gpsEngine";
import { HARDWARE_BUS_IDS, syncHardwareGps } from "@/lib/hardwareGpsService";
import { syncHardwareOccupancy } from "@/lib/hardwareOccupancyService";
import { syncHardwarePanic } from "@/lib/hardwarePanicService";

export const dynamic = "force-dynamic";

export async function GET(request) {
  // Ensure the simulation engine and hardware pollers are running
  startEngine(1000);

  const { searchParams } = new URL(request.url);
  const busId = searchParams.get("busId");

  // Trigger non-blocking hardware synchronization in background
  if (!busId || HARDWARE_BUS_IDS.has(busId) || busId === "999") {
    syncHardwareGps("bus-01").catch(() => {});
    syncHardwareOccupancy("bus-01").catch(() => {});
    syncHardwarePanic("bus-01").catch(() => {});
  }

  if (busId) {
    const tracking = getFullBusTracking(busId);
    if (!tracking) {
      return Response.json({ message: "Bus not found" }, { status: 404 });
    }
    return Response.json(tracking);
  }

  // Return all tracked buses (lightweight snapshot)
  const snapshot = getTrackingSnapshot();

  // Also include out-of-service buses for fleet completeness
  const allBuses = getAllBuses();
  const outOfService = allBuses
    .filter((b) => b.status === "out_of_service")
    .map((b) => ({
      id: b.id,
      busNumber: b.busNumber,
      position: { ...b.position },
      targetPosition: { ...b.position },
      speed: 0,
      heading: 0,
      status: b.status,
      routeId: b.routeId,
      routeName: "Out of Service",
      passengerCount: 0,
      capacity: b.capacity,
      occupancyPercentage: 0,
      currentStopIndex: 0,
      direction: "forward",
      lastUpdated: b.lastUpdated,
      panic: Boolean(b.panic),
      panicDeviceOnline: b.panicDeviceOnline ?? true,
    }));

  return Response.json({
    buses: [...snapshot, ...outOfService],
    timestamp: new Date().toISOString(),
  });
}
