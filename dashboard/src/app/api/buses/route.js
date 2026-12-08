import { getAllBuses, addBus } from "@/lib/busStateStore";
import { validateBus } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const routeId = searchParams.get("routeId");

  let buses = getAllBuses();

  if (status) {
    buses = buses.filter((b) => b.status === status);
  }
  if (routeId) {
    buses = buses.filter((b) => b.routeId === routeId);
  }

  return Response.json({ buses, total: buses.length }, { status: 200 });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { isValid, errors } = validateBus(body);

    if (!isValid) {
      return Response.json({ message: "Validation failed", errors }, { status: 400 });
    }

    const newBus = addBus(body);
    return Response.json({ success: true, bus: newBus }, { status: 201 });
  } catch (error) {
    return Response.json({ message: "Invalid bus payload" }, { status: 400 });
  }
}
