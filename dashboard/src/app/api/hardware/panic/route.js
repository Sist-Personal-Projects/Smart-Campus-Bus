import { NextResponse } from "next/server";
import { updateBus, syncPanicAlert } from "@/lib/busStateStore";

const RASPBERRY_PI_PANIC_URL = process.env.RASPBERRY_PI_PANIC_URL;
const BUS_ID = "bus-01";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch(RASPBERRY_PI_PANIC_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });

    if (!response.ok) {
      // Do not falsely display an active panic if unreachable
      updateBus(BUS_ID, {
        panic: false,
        panicDeviceOnline: false,
      });
      syncPanicAlert(false);

      return NextResponse.json(
        {
          success: false,
          busId: BUS_ID,
          panic: false,
          online: false,
          error: `Raspberry Pi panic endpoint returned HTTP ${response.status}`,
        },
        {
          status: 502,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    const hardware = await response.json();
    const isPanic = Boolean(hardware.panic);

    // Update bus-01 in central state store
    updateBus(BUS_ID, {
      panic: isPanic,
      panicDeviceOnline: true,
      panicLastUpdated: new Date().toISOString(),
    });

    // Synchronize alert in central state store
    syncPanicAlert(isPanic);

    return NextResponse.json(
      {
        success: true,
        busId: BUS_ID,
        panic: isPanic,
        online: true,
        timestamp: new Date().toISOString(),
        source: "hardware",
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    // If Pi API is unreachable, do not falsely display an active panic
    updateBus(BUS_ID, {
      panic: false,
      panicDeviceOnline: false,
    });
    syncPanicAlert(false);

    return NextResponse.json(
      {
        success: false,
        busId: BUS_ID,
        panic: false,
        online: false,
        error: "Could not connect to Raspberry Pi panic API",
      },
      {
        status: 502,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
