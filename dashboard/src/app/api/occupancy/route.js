import { getAllBuses } from "@/lib/busStateStore";
import { syncHardwareOccupancy } from "@/lib/hardwareOccupancyService";

export const dynamic = "force-dynamic";

export async function GET() {
  await syncHardwareOccupancy("bus-01");
  const buses = getAllBuses();

  const occupancyData = buses.map((bus) => ({
    busId: bus.id,
    busNumber: bus.busNumber,
    vehicleNumber: bus.vehicleNumber,
    passengerCount: bus.passengerCount,
    capacity: bus.capacity,
    occupancyPercentage: bus.occupancyPercentage,
    status: bus.status,
    lastUpdated: bus.lastUpdated,
  }));

  const totalPassengers = buses.reduce((acc, b) => acc + b.passengerCount, 0);
  const totalCapacity = buses.reduce((acc, b) => acc + b.capacity, 0);
  const avgOccupancy =
    buses.length > 0
      ? Math.round(
          buses.reduce((acc, b) => acc + b.occupancyPercentage, 0) / buses.length
        )
      : 0;

  return Response.json({
    buses: occupancyData,
    summary: {
      totalPassengers,
      totalCapacity,
      averageOccupancy: avgOccupancy,
      activeBuses: buses.filter((b) => b.status !== "out_of_service").length,
    },
    timestamp: new Date().toISOString(),
  });
}
