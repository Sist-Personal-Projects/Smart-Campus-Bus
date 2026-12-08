import { getVerificationEvents, getVerificationStats, getAllBuses } from "@/lib/busStateStore";
import { seedVerificationEvents } from "@/lib/fpgaVerifier";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get("limit")) || 50;
  const busId = searchParams.get("busId");

  // Seed initial verification events if the buffer is empty
  let events = getVerificationEvents(500);
  if (events.length === 0) {
    const buses = getAllBuses().filter((b) => b.status !== "out_of_service");
    seedVerificationEvents(100, buses);
    events = getVerificationEvents(500);
  }

  // Filter by bus if specified
  if (busId) {
    events = events.filter((e) => e.busId === busId);
  }

  const stats = getVerificationStats();

  return Response.json({
    circuitHealth: "NOMINAL",
    fpgaFirmwareVersion: "v2.4.1-EdgeXilinx",
    aiModel: "EdgeYOLO-Pedestrian-v4.2",
    ...stats,
    events: events.slice(0, limit),
  });
}
