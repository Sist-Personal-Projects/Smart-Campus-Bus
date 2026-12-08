"use client";

import { useState, useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import BusMap from "@/components/tracking/BusMap";

export default function AdminGpsSimulatorPage() {
  const [buses, setBuses] = useState([]);
  const [stops, setStops] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState("");
  const [speed, setSpeed] = useState(25);
  const [heading, setHeading] = useState(45);
  const [status, setStatus] = useState("active");
  const [isSimulating, setIsSimulating] = useState(false);
  const [message, setMessage] = useState(null);

  const autoSimIntervalRef = useRef(null);

  const fetchBusesAndStops = async () => {
    try {
      const [bRes, sRes] = await Promise.all([
        fetch("/api/buses"),
        fetch("/api/stops"),
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        const bList = bData.buses || [];
        setBuses(bList);
        if (bList.length > 0) {
          setSelectedBusId((prev) => (prev && bList.some((b) => b.id === prev) ? prev : bList[0].id));
        }
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStops(sData.stops || []);
      }
    } catch (err) {
      console.error("Failed to load GPS simulator data:", err);
    }
  };

  useEffect(() => {
    fetchBusesAndStops();
  }, []);

  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0] || {
    id: "bus-01",
    busNumber: "CB-01",
    vehicleNumber: "KA-01-XX-0000",
    position: { lat: 12.9735, lng: 77.5965 },
    status: "active",
  };

  // Sync controls when selected bus changes
  useEffect(() => {
    if (selectedBus) {
      if (selectedBus.speed !== undefined) setSpeed(selectedBus.speed);
      if (selectedBus.heading !== undefined) setHeading(selectedBus.heading);
      if (selectedBus.status) setStatus(selectedBus.status);
    }
  }, [selectedBusId]);

  const sendGpsUpdate = async (newLat, newLng, newSpeed, newHeading, newStatus) => {
    const payload = {
      busId: selectedBus.id,
      lat: newLat,
      lng: newLng,
      speed: newSpeed ?? speed,
      heading: newHeading ?? heading,
      status: newStatus ?? status,
    };

    // Optimistic UI update — immediate response on arrow/button click
    setBuses((prev) =>
      prev.map((b) => {
        if (b.id === selectedBus.id) {
          return {
            ...b,
            position: { lat: newLat, lng: newLng },
            speed: payload.speed,
            heading: payload.heading,
            status: payload.status,
          };
        }
        return b;
      })
    );
    setMessage(`Updated ${selectedBus.busNumber} GPS telemetry (${newLat.toFixed(5)}, ${newLng.toFixed(5)}).`);

    try {
      await fetch("/api/simulators/gps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error("Failed to send GPS simulation:", err);
    }
  };

  const handleUpdateCoordinates = (deltaLat, deltaLng) => {
    if (!selectedBus) return;
    const currentLat = selectedBus.position?.lat || 12.9735;
    const currentLng = selectedBus.position?.lng || 77.5965;
    const newLat = currentLat + deltaLat;
    const newLng = currentLng + deltaLng;
    sendGpsUpdate(newLat, newLng, speed, heading, status);
  };

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    if (!selectedBus) return;
    sendGpsUpdate(
      selectedBus.position?.lat || 12.9735,
      selectedBus.position?.lng || 77.5965,
      speed,
      heading,
      newStatus
    );
  };

  const handleAutoNudge = () => {
    if (isSimulating) {
      if (autoSimIntervalRef.current) {
        clearInterval(autoSimIntervalRef.current);
        autoSimIntervalRef.current = null;
      }
      setIsSimulating(false);
      setMessage("Simulation paused.");
    } else {
      setIsSimulating(true);
      setMessage("Continuous route waypoint injection active.");
      let step = 0;
      autoSimIntervalRef.current = setInterval(() => {
        step += 0.05;
        const deltaLat = Math.sin(step) * 0.0003;
        const deltaLng = Math.cos(step) * 0.0003;
        setBuses((prev) => {
          const target = prev.find((b) => b.id === selectedBusId) || prev[0];
          if (!target) return prev;
          const nextLat = (target.position?.lat || 12.9735) + deltaLat;
          const nextLng = (target.position?.lng || 77.5965) + deltaLng;
          fetch("/api/simulators/gps", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              busId: target.id,
              lat: nextLat,
              lng: nextLng,
              speed: 24 + Math.round(Math.random() * 6),
              heading: (Math.round((step * 180) / Math.PI) % 360),
              status: "active",
            }),
          }).catch(() => {});
          return prev.map((b) =>
            b.id === target.id
              ? { ...b, position: { lat: nextLat, lng: nextLng } }
              : b
          );
        });
      }, 1500);
    }
  };

  useEffect(() => {
    return () => {
      if (autoSimIntervalRef.current) {
        clearInterval(autoSimIntervalRef.current);
      }
    };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">GPS Route Simulator Console</h1>
          <p className="admin-page-subtitle">
            Manually trigger vehicle coordinate changes, simulate GPS drift, speed changes, and traffic delays
          </p>
        </div>

        <Badge variant={isSimulating ? "active" : "neutral"} size="md" dot>
          {isSimulating ? "Auto-Injecting Waypoints" : "Manual Step Mode"}
        </Badge>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "24px", alignItems: "start" }}>
        {/* Controls Column */}
        <Card title="Simulation Controller">
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <Input
              as="select"
              label="Select Target Bus"
              value={selectedBusId}
              onChange={(e) => setSelectedBusId(e.target.value)}
            >
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.busNumber} ({b.vehicleNumber}) - {b.status}
                </option>
              ))}
            </Input>

            <Input
              as="select"
              label="Simulate Status"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="active">Active (Moving)</option>
              <option value="at_stop">At Stop (Boarding)</option>
              <option value="delayed">Delayed (Traffic)</option>
              <option value="out_of_service">Out of Service</option>
            </Input>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <Input
                type="number"
                label="Speed (km/h)"
                value={speed}
                onChange={(e) => {
                  const s = parseInt(e.target.value) || 0;
                  setSpeed(s);
                  sendGpsUpdate(selectedBus.position?.lat, selectedBus.position?.lng, s, heading, status);
                }}
              />
              <Input
                type="number"
                label="Heading (°)"
                value={heading}
                onChange={(e) => {
                  const h = parseInt(e.target.value) || 0;
                  setHeading(h);
                  sendGpsUpdate(selectedBus.position?.lat, selectedBus.position?.lng, speed, h, status);
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "var(--color-on-surface)" }}>
                Directional GPS Step Nudge:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6px" }}>
                <div />
                <Button variant="outline" size="sm" onClick={() => handleUpdateCoordinates(0.001, 0)}>
                  ↑ North
                </Button>
                <div />
                <Button variant="outline" size="sm" onClick={() => handleUpdateCoordinates(0, -0.001)}>
                  ← West
                </Button>
                <Button variant="primary" size="sm" onClick={handleAutoNudge}>
                  {isSimulating ? "⏸ Stop" : "▶ Auto"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleUpdateCoordinates(0, 0.001)}>
                  East →
                </Button>
                <div />
                <Button variant="outline" size="sm" onClick={() => handleUpdateCoordinates(-0.001, 0)}>
                  ↓ South
                </Button>
                <div />
              </div>
            </div>

            {message && (
              <div style={{ fontSize: "12px", color: "var(--color-primary-blue)", backgroundColor: "var(--color-primary-fixed)", padding: "8px", borderRadius: "6px" }}>
                {message}
              </div>
            )}
          </div>
        </Card>

        {/* Live Simulator Map Canvas */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700" }}>Live Simulator Map Canvas</h3>
          <BusMap
            buses={buses}
            selectedBusId={selectedBusId}
            stops={stops}
            center={[selectedBus.position?.lat || 12.9735, selectedBus.position?.lng || 77.5965]}
            zoom={16}
            height="580px"
          />
        </div>
      </div>
    </div>
  );
}
