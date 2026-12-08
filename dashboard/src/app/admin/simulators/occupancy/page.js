"use client";

import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import OccupancyBadge from "@/components/tracking/OccupancyBadge";
import { calculateOccupancyPercentage } from "@/lib/occupancy";

export default function AdminOccupancySimulatorPage() {
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState("");
  const [log, setLog] = useState([]);

  const fetchBuses = async () => {
    try {
      const res = await fetch("/api/buses");
      if (res.ok) {
        const data = await res.json();
        const bList = data.buses || [];
        setBuses(bList);
        if (bList.length > 0) {
          setSelectedBusId((prev) => (prev && bList.some((b) => b.id === prev) ? prev : bList[0].id));
        }
      }
    } catch (err) {
      console.error("Failed to load buses for occupancy simulator:", err);
    }
  };

  useEffect(() => {
    fetchBuses();
  }, []);

  const currentBus = buses.find((b) => b.id === selectedBusId) || buses[0] || {
    id: "bus-01",
    busNumber: "CB-01",
    passengerCount: 0,
    capacity: 50,
    occupancyPercentage: 0,
  };

  const triggerPassengerEvent = async (type, count = 1) => {
    if (!currentBus) return;
    const currentCount = currentBus.passengerCount || 0;
    const capacity = currentBus.capacity || 50;
    const optimisticCount = type === "enter"
      ? Math.min(capacity, currentCount + count)
      : Math.max(0, currentCount - count);
    const optimisticPct = Math.round((optimisticCount / capacity) * 100);

    // Optimistic UI update — immediate user feedback
    setBuses((prev) =>
      prev.map((b) => (b.id === currentBus.id ? { ...b, passengerCount: optimisticCount, occupancyPercentage: optimisticPct } : b))
    );

    const optimisticLogItem = {
      time: new Date().toLocaleTimeString(),
      bus: currentBus.busNumber,
      type: type === "enter" ? `Passenger Boarding (+${count})` : `Passenger Alighting (-${count})`,
      status: "FPGA Synchronized",
    };
    setLog((prev) => [optimisticLogItem, ...prev.slice(0, 8)]);

    try {
      const res = await fetch("/api/simulators/occupancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          busId: currentBus.id,
          action: type,
          countDelta: count,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = data.updatedBus;
        setBuses((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b))
        );
      }
    } catch (err) {
      console.error("Failed to trigger passenger event:", err);
    }
  };

  const handleSetDirect = async (newCountStr) => {
    if (!currentBus) return;
    const capacity = currentBus.capacity || 50;
    const validCount = Math.max(0, Math.min(capacity, parseInt(newCountStr) || 0));
    const optimisticPct = Math.round((validCount / capacity) * 100);

    // Optimistic UI update
    setBuses((prev) =>
      prev.map((b) => (b.id === currentBus.id ? { ...b, passengerCount: validCount, occupancyPercentage: optimisticPct } : b))
    );

    try {
      const res = await fetch("/api/simulators/occupancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          busId: currentBus.id,
          directCount: validCount,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = data.updatedBus;
        setBuses((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b))
        );
      }
    } catch (err) {
      console.error("Failed to set direct passenger count:", err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Passenger Occupancy Simulator</h1>
          <p className="admin-page-subtitle">
            Simulate passenger boarding/alighting events and test automated crowd alert triggers
          </p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>
        {/* Simulator Controls */}
        <Card title="Trigger Passenger Movement Events">
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <Input
              as="select"
              label="Select Simulated Bus"
              value={selectedBusId}
              onChange={(e) => setSelectedBusId(e.target.value)}
            >
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.busNumber} (Current Load: {b.passengerCount || 0}/{b.capacity || 50})
                </option>
              ))}
            </Input>

            <div style={{ backgroundColor: "var(--color-surface-container-low)", padding: "16px", borderRadius: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong>Current State: {currentBus.busNumber}</strong>
                <OccupancyBadge
                  percentage={currentBus.occupancyPercentage}
                  passengerCount={currentBus.passengerCount}
                  capacity={currentBus.capacity}
                  showCount
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "12px" }}>
                <Button variant="success" size="md" onClick={() => triggerPassengerEvent("enter", 1)}>
                  +1 Passenger Enter
                </Button>
                <Button variant="danger" size="md" onClick={() => triggerPassengerEvent("exit", 1)}>
                  -1 Passenger Exit
                </Button>
                <Button variant="outline" size="sm" onClick={() => triggerPassengerEvent("enter", 5)}>
                  +5 Group Boarding
                </Button>
                <Button variant="outline" size="sm" onClick={() => triggerPassengerEvent("exit", 5)}>
                  -5 Group Alighting
                </Button>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <Input
                type="number"
                label="Direct Override Passenger Count"
                value={currentBus.passengerCount || 0}
                onChange={(e) => handleSetDirect(e.target.value)}
                min="0"
                max={currentBus.capacity || 50}
              />
            </div>
          </div>
        </Card>

        {/* Live Simulation Pulse Stream */}
        <Card title="Simulated Optical Pulse Log">
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {log.length === 0 ? (
              <p style={{ color: "var(--color-on-surface-variant)", fontSize: "13px", textAlign: "center", padding: "24px" }}>
                Trigger boarding or alighting events to view simulated FPGA clock validation logs.
              </p>
            ) : (
              log.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    backgroundColor: "var(--color-surface-container-low)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <strong>{item.bus}:</strong> {item.type}
                  </div>
                  <div style={{ color: "var(--color-status-available)", fontWeight: "600" }}>
                    ✓ {item.status} ({item.time})
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
