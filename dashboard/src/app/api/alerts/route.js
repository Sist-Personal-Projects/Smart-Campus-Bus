import { getAllAlerts, getActiveAlerts, addAlert } from "@/lib/busStateStore";
import { validateAlert } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const activeOnly = searchParams.get("active") === "true";
  const priority = searchParams.get("priority");

  let alerts = activeOnly ? getActiveAlerts() : getAllAlerts();

  if (priority) {
    alerts = alerts.filter((a) => a.priority === priority);
  }

  return Response.json({ alerts, total: alerts.length }, { status: 200 });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { isValid, errors } = validateAlert(body);

    if (!isValid) {
      return Response.json({ message: "Validation failed", errors }, { status: 400 });
    }

    const newAlert = addAlert(body);
    return Response.json({ success: true, alert: newAlert }, { status: 201 });
  } catch (error) {
    return Response.json({ message: "Invalid alert payload" }, { status: 400 });
  }
}
