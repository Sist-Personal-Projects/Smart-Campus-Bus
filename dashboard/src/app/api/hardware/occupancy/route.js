import { NextResponse } from "next/server";
import { updateBus } from "@/lib/busStateStore";

const RASPBERRY_PI_OCCUPANCY_URL = process.env.RASPBERRY_PI_OCCUPANCY_URL;

const BUS_ID = "bus-01";
const CAPACITY = 50;

export async function GET() {
  try {
    const response = await fetch(RASPBERRY_PI_OCCUPANCY_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          busId: BUS_ID,
          error: "Could not connect to Raspberry Pi occupancy API",
        },
        { status: 502 }
      );
    }

    const hardware = await response.json();

    const aiCount = Number(hardware.ai_count);

    if (!Number.isFinite(aiCount) || aiCount < 0) {
      return NextResponse.json(
        {
          success: false,
          busId: BUS_ID,
          error: "Invalid occupancy data received from Raspberry Pi",
        },
        { status: 502 }
      );
    }

    const occupancyPercentage = Math.min(
      100,
      Math.round((aiCount / CAPACITY) * 100)
    );

    // Update bus-01 in central state store
    updateBus(BUS_ID, {
      passengerCount: aiCount,
      occupancyPercentage,
    });

    return NextResponse.json({
      success: true,
      busId: BUS_ID,
      capacity: CAPACITY,
      aiCount,
      passengerCount: aiCount,
      occupancyPercentage,
      source: "hardware",
    });
  } catch (error) {
    console.error("Hardware occupancy connection error:", error);

    return NextResponse.json(
      {
        success: false,
        busId: BUS_ID,
        error: "Could not connect to Raspberry Pi occupancy API",
      },
      { status: 502 }
    );
  }
}
