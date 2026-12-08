import { NextResponse } from "next/server";
import { updateBus } from "@/lib/busStateStore";

const RASPBERRY_PI_GPS_URL = process.env.RASPBERRY_PI_GPS_URL;

export async function GET() {
  try {
    const response = await fetch(RASPBERRY_PI_GPS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: `Raspberry Pi GPS returned HTTP ${response.status}`,
        },
        { status: 502 }
      );
    }

    const gps = await response.json();

    // Synchronize bus-01 in central state store when fix is valid
    if (gps.fix === true && typeof gps.latitude === "number" && typeof gps.longitude === "number") {
      const rawSpeed =
        typeof gps.speed === "number"
          ? gps.speed
          : typeof gps.speed_knots === "number"
            ? gps.speed_knots
            : parseFloat(gps.speed ?? gps.speed_knots) || 0;
      const speedKmh = Math.round(rawSpeed * 1.852 * 10) / 10;
      updateBus("bus-01", {
        position: { lat: gps.latitude, lng: gps.longitude },
        speed: speedKmh,
        status: "active",
      });
    }

    return NextResponse.json({
      success: true,
      busId: "bus-01",

      fix: gps.fix,

      latitude: gps.latitude,
      longitude: gps.longitude,

      altitude: gps.altitude,
      satellites: gps.satellites,
      speed: gps.speed,
      speed_knots: gps.speed_knots ?? gps.speed,
    });
  } catch (error) {
    console.error("GPS connection error:", error);

    return NextResponse.json(
      {
        success: false,
        busId: "bus-01",
        error: "Could not connect to Raspberry Pi GPS",
      },
      { status: 502 }
    );
  }
}
