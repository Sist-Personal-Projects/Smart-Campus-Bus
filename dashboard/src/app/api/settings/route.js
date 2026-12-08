import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = db.settings.find();
  return Response.json({ settings }, { status: 200 });
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const updated = db.settings.update(null, {
      ...body,
      updatedAt: new Date().toISOString(),
    });
    return Response.json({ success: true, settings: updated }, { status: 200 });
  } catch (err) {
    return Response.json({ message: "Failed to update system settings" }, { status: 400 });
  }
}
