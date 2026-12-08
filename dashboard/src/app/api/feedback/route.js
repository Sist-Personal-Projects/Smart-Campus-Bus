import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const SEED_FEEDBACK = [
  {
    id: "fb-01",
    category: "Incorrect location",
    busId: "bus-03",
    routeId: "route-02",
    rating: 3,
    description: "GPS marker showed bus at South Gate but bus had already crossed Science building.",
    submittedBy: "student_21bcs04@example.invalid",
    status: "In Review",
    createdAt: "2026-08-15T07:45:00Z",
  },
  {
    id: "fb-02",
    category: "General feedback",
    busId: null,
    routeId: "route-01",
    rating: 5,
    description: "Real-time occupancy info has saved me from waiting for crowded buses. Excellent app!",
    submittedBy: "prof.sharma@example.invalid",
    status: "Resolved",
    createdAt: "2026-08-14T16:20:00Z",
  },
  {
    id: "fb-03",
    category: "Incorrect occupancy status",
    busId: "bus-02",
    routeId: "route-01",
    rating: 4,
    description: "App showed High (80%) but there were at least 15 empty seats at Cafeteria stop.",
    submittedBy: "staff_lib99@example.invalid",
    status: "New",
    createdAt: "2026-08-15T08:10:00Z",
  },
];

function getFeedbackFilePath() {
  return path.join(process.cwd(), "src", "data", "feedback.json");
}

function getFeedbackStore() {
  if (!globalThis.__FEEDBACK_STORE__) {
    const filePath = getFeedbackFilePath();
    try {
      if (fs.existsSync(filePath)) {
        globalThis.__FEEDBACK_STORE__ = JSON.parse(fs.readFileSync(filePath, "utf8"));
      } else {
        globalThis.__FEEDBACK_STORE__ = JSON.parse(JSON.stringify(SEED_FEEDBACK));
        fs.writeFileSync(filePath, JSON.stringify(globalThis.__FEEDBACK_STORE__, null, 2), "utf8");
      }
    } catch (err) {
      globalThis.__FEEDBACK_STORE__ = JSON.parse(JSON.stringify(SEED_FEEDBACK));
    }
  }
  return globalThis.__FEEDBACK_STORE__;
}

function persistFeedback() {
  try {
    const filePath = getFeedbackFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(globalThis.__FEEDBACK_STORE__, null, 2), "utf8");
  } catch (err) {
    console.error("[Feedback] Error persisting to disk:", err.message);
  }
}

export async function GET() {
  const store = getFeedbackStore();
  return Response.json({ feedback: store, total: store.length });
}

export async function POST(request) {
  try {
    const data = await request.json();
    const store = getFeedbackStore();
    const newEntry = {
      id: `fb-${Date.now()}`,
      status: "New",
      createdAt: new Date().toISOString(),
      ...data,
    };
    store.unshift(newEntry);
    persistFeedback();
    return Response.json({ success: true, feedback: newEntry }, { status: 201 });
  } catch (error) {
    return Response.json({ message: "Failed to submit feedback" }, { status: 400 });
  }
}

export async function PUT(request) {
  try {
    const { id, status } = await request.json();
    const store = getFeedbackStore();
    const item = store.find((f) => f.id === id);
    if (!item) {
      return Response.json({ message: "Feedback not found" }, { status: 404 });
    }
    if (status) item.status = status;
    persistFeedback();
    return Response.json({ success: true, feedback: item }, { status: 200 });
  } catch (err) {
    return Response.json({ message: "Failed to update feedback" }, { status: 400 });
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return Response.json({ message: "id is required" }, { status: 400 });
    }
    const store = getFeedbackStore();
    const idx = store.findIndex((f) => f.id === id);
    if (idx === -1) {
      return Response.json({ message: "Feedback not found" }, { status: 404 });
    }
    store.splice(idx, 1);
    persistFeedback();
    return Response.json({ success: true }, { status: 200 });
  } catch (err) {
    return Response.json({ message: "Failed to delete feedback" }, { status: 400 });
  }
}
