import { getAllRoutes, addRoute } from "@/lib/busStateStore";
import { validateRoute } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const routes = getAllRoutes();
  return Response.json({ routes, total: routes.length }, { status: 200 });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { isValid, errors } = validateRoute(body);

    if (!isValid) {
      return Response.json({ message: "Validation failed", errors }, { status: 400 });
    }

    const newRoute = addRoute(body);
    return Response.json({ success: true, route: newRoute }, { status: 201 });
  } catch (error) {
    return Response.json({ message: "Invalid route payload" }, { status: 400 });
  }
}
