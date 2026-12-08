import { cookies } from "next/headers";

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    const demoPassword = process.env.DEMO_ADMIN_PASSWORD;
    const demoUsers = ["admin", "admin@example.invalid", "dispatcher"];
    if (demoPassword && demoUsers.includes(username) && password === demoPassword) {
      const user = {
        id: "admin-01",
        username: username,
        name: "Campus Fleet Administrator",
        role: "admin",
        avatar: "/avatar.png",
      };

      const cookieStore = await cookies();
      cookieStore.set("auth_token", `mock-token-${Date.now()}`, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24, // 1 day
      });

      return Response.json({ success: true, user }, { status: 200 });
    }

    return Response.json({ message: "Invalid username or password" }, { status: 401 });
  } catch (err) {
    return Response.json({ message: "Internal server error" }, { status: 500 });
  }
}
