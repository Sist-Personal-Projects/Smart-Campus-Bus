import { getTrackingSnapshot } from "@/lib/busStateStore";
import { startEngine, stopEngine, onTick } from "@/lib/gpsEngine";

export const dynamic = "force-dynamic";

/**
 * Server-Sent Events endpoint for real-time bus position streaming.
 * GET /api/tracking/stream
 *
 * Starts the GPS simulation engine on first subscriber.
 * Emits `bus_positions` events every simulation tick (~1s).
 */
export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Start the simulation engine (idempotent)
      startEngine(1000);

      // Send initial snapshot immediately
      const initialData = getTrackingSnapshot();
      const initialEvent = formatSSE("bus_positions", {
        buses: initialData,
        timestamp: new Date().toISOString(),
      });
      controller.enqueue(encoder.encode(initialEvent));

      // Register tick listener
      const unsubscribe = onTick(() => {
        try {
          const snapshot = getTrackingSnapshot();
          const event = formatSSE("bus_positions", {
            buses: snapshot,
            timestamp: new Date().toISOString(),
          });
          controller.enqueue(encoder.encode(event));
        } catch (e) {
          // Client likely disconnected
          cleanup();
        }
      });

      // Send keepalive ping every 15 seconds
      const keepalive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch (e) {
          cleanup();
        }
      }, 15000);

      function cleanup() {
        unsubscribe();
        clearInterval(keepalive);
        stopEngine();
        try { controller.close(); } catch (e) { /* already closed */ }
      }

      // Listen for abort (client disconnect)
      // The controller's cancel is called when the client disconnects
    },

    cancel() {
      stopEngine();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Format data as an SSE event string.
 */
function formatSSE(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}
