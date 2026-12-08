import { getStopById, updateStop, deleteStop } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { stopId } = await params;
  const stop = getStopById(stopId);

  if (!stop) {
    return Response.json({ message: "Stop not found" }, { status: 404 });
  }

  return Response.json({ stop }, { status: 200 });
}

export async function PUT(request, { params }) {
  const { stopId } = await params;

  try {
    const body = await request.json();
    const updated = updateStop(stopId, body);

    if (!updated) {
      return Response.json({ message: "Stop not found" }, { status: 404 });
    }

    return Response.json({ success: true, stop: updated }, { status: 200 });
  } catch (error) {
    return Response.json({ message: "Invalid update payload" }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { stopId } = await params;
  const deleted = deleteStop(stopId);

  if (!deleted) {
    return Response.json({ message: "Stop not found" }, { status: 404 });
  }

  return Response.json({ success: true }, { status: 200 });
}
