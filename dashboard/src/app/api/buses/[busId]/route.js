import { getBusById, updateBus, deleteBus } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { busId } = await params;
  const bus = getBusById(busId);

  if (!bus) {
    return Response.json({ message: "Bus not found" }, { status: 404 });
  }

  return Response.json({ bus }, { status: 200 });
}

export async function PUT(request, { params }) {
  const { busId } = await params;

  try {
    const body = await request.json();
    const updated = updateBus(busId, body);

    if (!updated) {
      return Response.json({ message: "Bus not found" }, { status: 404 });
    }

    return Response.json({ success: true, bus: updated }, { status: 200 });
  } catch (error) {
    return Response.json({ message: "Invalid update payload" }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { busId } = await params;
  const deleted = deleteBus(busId);

  if (!deleted) {
    return Response.json({ message: "Bus not found" }, { status: 404 });
  }

  return Response.json({ success: true }, { status: 200 });
}
