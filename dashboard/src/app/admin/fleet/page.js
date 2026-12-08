"use client";

import { useState, useEffect } from "react";
import FleetMap from "@/components/admin/FleetMap";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import Badge from "@/components/ui/Badge";

export default function AdminFleetPage() {
  const { buses, isConnected, isInterpolating } = useRealtimeTracking(null, {
    enableInterpolation: true,
  });
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [rRes, sRes] = await Promise.all([
          fetch("/api/routes"),
          fetch("/api/stops"),
        ]);
        if (rRes.ok) {
          const rData = await rRes.json();
          setRoutes(rData.routes || []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          setStops(sData.stops || []);
        }
      } catch (err) {
        console.error("Failed to load fleet metadata:", err);
      }
    }
    loadData();
  }, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Live Fleet Tracking</h1>
          <p className="admin-page-subtitle">
            Real-time OpenStreetMap multi-bus monitoring with directional telemetry and route inspector
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <Badge variant={isConnected ? "available" : "delayed"} size="md" dot>
            {isConnected ? "SSE Telemetry Stream Active" : "Connecting to Fleet..."}
          </Badge>
          {isInterpolating && (
            <Badge variant="neutral" size="md">
              60fps Interpolation
            </Badge>
          )}
        </div>
      </div>

      <FleetMap
        buses={buses}
        routes={routes}
        stops={stops}
        height="750px"
      />
    </div>
  );
}
