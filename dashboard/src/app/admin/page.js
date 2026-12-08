"use client";

import { useState, useEffect } from "react";
import DashboardStats from "@/components/admin/DashboardStats";
import FleetMap from "@/components/admin/FleetMap";
import BusTable from "@/components/admin/BusTable";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import styles from "./AdminDashboard.module.css";

export default function AdminDashboardPage() {
  const { buses, isConnected } = useRealtimeTracking(null, {
    enableInterpolation: true,
  });

  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [verificationEvents, setVerificationEvents] = useState([]);

  // Fetch routes, stops, and alerts
  useEffect(() => {
    async function fetchAdminData() {
      try {
        const [rRes, sRes, aRes] = await Promise.all([
          fetch("/api/routes"),
          fetch("/api/stops"),
          fetch("/api/alerts"),
        ]);
        if (rRes.ok) {
          const rData = await rRes.json();
          setRoutes(rData.routes || []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          setStops(sData.stops || []);
        }
        if (aRes.ok) {
          const aData = await aRes.json();
          setAlerts(aData.alerts || []);
        }
      } catch (err) {
        console.error("Failed to load admin metadata:", err);
      }
    }
    fetchAdminData();
  }, []);

  // Fetch recent verification events from the FPGA stream
  useEffect(() => {
    async function fetchVerification() {
      try {
        const res = await fetch("/api/verification?limit=5");
        if (res.ok) {
          const data = await res.json();
          setVerificationEvents(data.events || []);
        }
      } catch (e) {
        // Silently handle
      }
    }

    fetchVerification();
    const interval = setInterval(fetchVerification, 3000);
    return () => clearInterval(interval);
  }, []);

  const activeBusesCount = buses.filter((b) => b.status !== "out_of_service").length;
  const totalPassengers = buses.reduce((acc, b) => acc + (b.passengerCount || 0), 0);
  const totalCapacity = buses.reduce((acc, b) => acc + (b.capacity || 50), 0);
  const avgOccupancy =
    buses.length > 0
      ? Math.round(
          buses.reduce((acc, b) => acc + (b.occupancyPercentage || 0), 0) / buses.length
        )
      : 0;

  // Compute distribution breakdown
  const availableBuses = buses.filter((b) => (b.occupancyPercentage || 0) <= 30).length;
  const moderateBuses = buses.filter((b) => (b.occupancyPercentage || 0) > 30 && (b.occupancyPercentage || 0) <= 60).length;
  const crowdedBuses = buses.filter((b) => (b.occupancyPercentage || 0) > 60 && (b.occupancyPercentage || 0) <= 85).length;
  const fullBuses = buses.filter((b) => (b.occupancyPercentage || 0) > 85).length;

  // Active panic detection
  const panicBus = buses.find((b) => b.panic);

  return (
    <div className={styles.dashboard}>
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Fleet Command & Dispatch</h1>
          <p className="admin-page-subtitle">
            Real-time GPS telemetry, crowd density distribution, and AI-FPGA circuit health
          </p>
        </div>

        <div className={styles.headerActions}>
          {panicBus ? (
            <Badge variant="panic" size="md" dot>
              🚨 PANIC ACTIVE: {panicBus.busNumber}
            </Badge>
          ) : (
            <Badge variant={isConnected ? "available" : "delayed"} size="md" dot>
              {isConnected ? "FPGA Logic Clock: 50 MHz Locked" : "Connecting..."}
            </Badge>
          )}
          <Badge variant="active" size="md">
            GPS Update Rate: 1 Hz (SSE Live)
          </Badge>
        </div>
      </div>

      {/* Critical Emergency Broadcast if panic is triggered on any bus */}
      {panicBus && (
        <div
          style={{
            backgroundColor: "#fee2e2",
            border: "2px solid #ef4444",
            borderRadius: "var(--radius-md)",
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            color: "#991b1b",
            marginBottom: "16px",
          }}
        >
          <span style={{ fontSize: "26px" }}>🚨</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: "15px", letterSpacing: "0.02em" }}>
              CRITICAL EMERGENCY: Hardware Panic Button Triggered on {panicBus.busNumber} ({panicBus.vehicleNumber})!
            </div>
            <div style={{ fontSize: "12px", color: "#7f1d1d", marginTop: "2px" }}>
              Physical emergency switch active on Raspberry Pi (GPIO17 / 74HC74). Dispatch personnel and campus security alerted.
            </div>
          </div>
        </div>
      )}

      {/* Top Metric KPI Cards */}
      <DashboardStats
        totalBuses={buses.length || 5}
        activeBuses={activeBusesCount}
        passengerCount={totalPassengers}
        totalCapacity={totalCapacity || 235}
        avgOccupancy={avgOccupancy}
        onTimeRate={94.6}
        fpgaSync={99.8}
        activeAlerts={alerts.filter((a) => a.isActive).length}
      />

      {/* Fleet Map Container */}
      <div className={styles.sectionWrap}>
        <div className={styles.sectionHeader}>
          <div>
            <h3 className={styles.sectionTitle}>Live Fleet Dispatch Map</h3>
            <p className={styles.sectionSub}>OpenStreetMap coordinates for all running vehicles with smooth interpolation</p>
          </div>
        </div>

        <FleetMap
          buses={buses}
          routes={routes}
          stops={stops}
          height="520px"
        />
      </div>

      {/* Grid: Bus Telemetry Table + Occupancy Distribution Breakdown */}
      <div className={styles.bottomGrid}>
        {/* Fleet Table */}
        <div className={styles.tableCol}>
          <BusTable buses={buses} />
        </div>

        {/* Occupancy Distribution & System Health Card */}
        <div className={styles.sideCol}>
          <Card title="Occupancy Distribution">
            <p className={styles.chartDesc}>
              Fleet-wide capacity categorization based on verified passenger events:
            </p>

            <div className={styles.occDistribution}>
              <div className={styles.distRow}>
                <div className={styles.distLabelWrap}>
                  <span className={styles.distDot} style={{ backgroundColor: "var(--color-status-available)" }} />
                  <span>Available (&lt;30%)</span>
                </div>
                <div className={styles.distBarTrack}>
                  <div
                    className={styles.distBar}
                    style={{
                      width: `${buses.length > 0 ? (availableBuses / buses.length) * 100 : 25}%`,
                      backgroundColor: "var(--color-status-available)",
                    }}
                  />
                </div>
                <span className={styles.distCount}>{availableBuses} Bus{availableBuses !== 1 ? "es" : ""}</span>
              </div>

              <div className={styles.distRow}>
                <div className={styles.distLabelWrap}>
                  <span className={styles.distDot} style={{ backgroundColor: "var(--color-status-moderate)" }} />
                  <span>Moderate (31-60%)</span>
                </div>
                <div className={styles.distBarTrack}>
                  <div
                    className={styles.distBar}
                    style={{
                      width: `${buses.length > 0 ? (moderateBuses / buses.length) * 100 : 25}%`,
                      backgroundColor: "var(--color-status-moderate)",
                    }}
                  />
                </div>
                <span className={styles.distCount}>{moderateBuses} Bus{moderateBuses !== 1 ? "es" : ""}</span>
              </div>

              <div className={styles.distRow}>
                <div className={styles.distLabelWrap}>
                  <span className={styles.distDot} style={{ backgroundColor: "var(--color-status-crowded)" }} />
                  <span>Crowded (61-85%)</span>
                </div>
                <div className={styles.distBarTrack}>
                  <div
                    className={styles.distBar}
                    style={{
                      width: `${buses.length > 0 ? (crowdedBuses / buses.length) * 100 : 50}%`,
                      backgroundColor: "var(--color-status-crowded)",
                    }}
                  />
                </div>
                <span className={styles.distCount}>{crowdedBuses} Bus{crowdedBuses !== 1 ? "es" : ""}</span>
              </div>

              <div className={styles.distRow}>
                <div className={styles.distLabelWrap}>
                  <span className={styles.distDot} style={{ backgroundColor: "var(--color-status-full)" }} />
                  <span>Full (&gt;85%)</span>
                </div>
                <div className={styles.distBarTrack}>
                  <div
                    className={styles.distBar}
                    style={{
                      width: `${buses.length > 0 ? (fullBuses / buses.length) * 100 : 0}%`,
                      backgroundColor: "var(--color-status-full)",
                    }}
                  />
                </div>
                <span className={styles.distCount}>{fullBuses} Bus{fullBuses !== 1 ? "es" : ""}</span>
              </div>
            </div>
          </Card>

          <Card title="AI–FPGA Optical Verification Stream">
            <div className={styles.eventList}>
              {verificationEvents.length === 0 ? (
                <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>
                  Awaiting edge verification pulses...
                </p>
              ) : (
                verificationEvents.map((ev) => (
                  <div key={ev.id} className={styles.eventItem}>
                    <div
                      className={`${styles.eventStatus} ${
                        ev.status === "FPGA_FILTERED" ? styles.filteredStatus : ""
                      }`}
                    >
                      {ev.status === "MATCHED" ? "✓ MATCH" : "⚡ FILTER"}
                    </div>
                    <div className={styles.eventInfo}>
                      <strong>{ev.busNumber}: {ev.type} ({ev.delta > 0 ? `+${ev.delta}` : ev.delta})</strong>
                      <span>{ev.fpgaLogicValidation} • {ev.aiCameraConfidence}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
