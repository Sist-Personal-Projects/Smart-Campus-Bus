import { getBusById, updateBus } from "@/lib/busStateStore";
import { calculateOccupancyPercentage } from "@/lib/occupancy";
import { verifyPassengerEvent } from "@/lib/fpgaVerifier";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { busId, action, countDelta, directCount } = await request.json();
    const bus = getBusById(busId);

    if (!bus) {
      return Response.json({ message: "Bus not found" }, { status: 404 });
    }

    let newCount = bus.passengerCount;

    if (directCount !== undefined) {
      newCount = Math.max(0, Math.min(bus.capacity, directCount));
    } else if (action === "enter") {
      const add = countDelta || 1;
      newCount = Math.min(bus.capacity, bus.passengerCount + add);
      // Generate FPGA verification events
      for (let i = 0; i < add; i++) {
        verifyPassengerEvent(bus.id, bus.busNumber, "PASSENGER_ENTER", 1);
      }
    } else if (action === "exit") {
      const sub = countDelta || 1;
      newCount = Math.max(0, bus.passengerCount - sub);
      for (let i = 0; i < sub; i++) {
        verifyPassengerEvent(bus.id, bus.busNumber, "PASSENGER_EXIT", 1);
      }
    }

    const updated = updateBus(busId, {
      passengerCount: newCount,
      occupancyPercentage: calculateOccupancyPercentage(newCount, bus.capacity),
    });

    return Response.json({ success: true, updatedBus: updated }, { status: 200 });
  } catch (err) {
    return Response.json({ message: "Failed to update occupancy simulation" }, { status: 400 });
  }
}
