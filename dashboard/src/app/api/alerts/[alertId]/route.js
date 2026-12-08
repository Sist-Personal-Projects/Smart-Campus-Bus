import { getAlertById, updateAlert, deactivateAlert, deleteAlert } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { alertId } = await params;
  const alert = getAlertById(alertId);

  if (!alert) {
    return Response.json({ message: "Alert not found" }, { status: 404 });
  }

  return Response.json({ alert }, { status: 200 });
}

export async function PUT(request, { params }) {
  const { alertId } = await params;

  try {
    const body = await request.json();
    const updated = updateAlert(alertId, body);

    if (!updated) {
      return Response.json({ message: "Alert not found" }, { status: 404 });
    }

    return Response.json({ success: true, alert: updated }, { status: 200 });
  } catch (error) {
    return Response.json({ message: "Invalid update payload" }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const { alertId } = await params;
  const deleted = deleteAlert(alertId);

  if (!deleted) {
    return Response.json({ message: "Alert not found" }, { status: 404 });
  }

  return Response.json({ success: true }, { status: 200 });
}
