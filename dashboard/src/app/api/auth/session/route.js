import { cookies } from "next/headers";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token");

  if (!token?.value) {
    return Response.json({ user: null }, { status: 401 });
  }

  // Active mock session
  const user = {
    id: "admin-01",
    username: "admin",
    name: "Campus Fleet Administrator",
    role: "admin",
    email: "transport-admin@example.invalid",
    avatar: "/avatar.png",
  };

  return Response.json({ user }, { status: 200 });
}
