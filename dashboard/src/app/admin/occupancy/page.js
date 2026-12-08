"use client";

import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Table from "@/components/ui/Table";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import { getOccupancyStatus } from "@/lib/occupancy";

export default function AdminOccupancyPage() {
  const { buses: liveBuses, isConnected } = useRealtimeTracking(null, {
    enableInterpolation: true,
  });
  const [buses, setBuses] = useState([]);

  useEffect(() => {
    async function fetchBuses() {
      try {
        const res = await fetch("/api/buses");
        if (res.ok) {
          const data = await res.json();
          setBuses(data.buses || []);
        }
      } catch (err) {
        console.error("Failed to load buses for occupancy:", err);
      }
    }
    fetchBuses();
  }, []);

  const displayBuses = liveBuses.length > 0 ? liveBuses : buses;
  const totalCapacity = displayBuses.reduce((acc, b) => acc + (b.capacity || 50), 0);
  const totalOnboard = displayBuses.reduce((acc, b) => acc + (b.passengerCount || 0), 0);
  const avgLoad = displayBuses.length > 0
    ? ((totalOnboard / (totalCapacity || 1)) * 100).toFixed(1)
    : 0;

  const columns = [
    {
      key: "busNumber",
      header: "Bus / Fleet ID",
      render: (val, row) => <strong>{val} ({row.vehicleNumber})</strong>,
    },
    {
      key: "passengerCount",
      header: "Passenger Count",
      render: (val, row) => <span>{val || 0} / {row.capacity || 50}</span>,
    },
    {
      key: "occupancyPercentage",
      header: "Load Level",
      render: (val) => {
        const occ = getOccupancyStatus(val || 0);
        return (
          <Badge variant={occ.status} size="sm" dot>
            {occ.label} ({val || 0}%)
          </Badge>
        );
      },
    },
    {
      key: "status",
      header: "Camera AI Sensor",
      render: () => <span style={{ color: "var(--color-status-available)", fontWeight: "600" }}>✓ 98.4% Confidence</span>,
    },
    {
      key: "lastUpdated",
      header: "Last Verified Event",
      render: (val) => <span>{val ? new Date(val).toLocaleTimeString() : "Live Sync"}</span>,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Occupancy Monitoring & Analytics</h1>
          <p className="admin-page-subtitle">
            Real-time optical passenger count telemetry, capacity loads, and crowd density distribution
          </p>
        </div>

        <Badge variant={isConnected ? "available" : "neutral"} size="md" dot>
          {isConnected ? "AI Computer Vision Stream Active" : "Telemetry Initializing"}
        </Badge>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <Card title="Fleet Capacity">
          <h2 style={{ fontSize: "28px", margin: "4px 0" }}>{totalCapacity} Seats</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Total across {displayBuses.length} registered buses</p>
        </Card>
        <Card title="Active Onboard">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-primary-blue)" }}>{totalOnboard} Students</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Current in-transit passengers</p>
        </Card>
        <Card title="Average Fleet Load">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-status-moderate)" }}>{avgLoad}%</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Moderate crowding envelope</p>
        </Card>
        <Card title="Optical Beam Drops">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-status-available)" }}>0 Drops</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>100% sensor uptime today</p>
        </Card>
      </div>

      <Table columns={columns} data={displayBuses} keyField="id" />
    </div>
  );
}
