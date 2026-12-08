import { getAllStops, addStop } from "@/lib/busStateStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const stops = getAllStops();
  return Response.json({ stops, total: stops.length }, { status: 200 });
}

export async function POST(request) {
  try {
    const body = await request.json();

    if (!body.name?.trim()) {
      return Response.json({ message: "Stop name is required" }, { status: 400 });
    }

    const newStop = addStop(body);
    return Response.json({ success: true, stop: newStop }, { status: 201 });
  } catch (error) {
    return Response.json({ message: "Invalid stop payload" }, { status: 400 });
  }
}
