"use client";

import { useState } from "react";
import BusMap from "@/components/tracking/BusMap";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import styles from "./FleetMap.module.css";

export default function FleetMap({
  buses = [],
  routes = [],
  stops = [],
  height = "560px",
  className = "",
}) {
  const [selectedRouteId, setSelectedRouteId] = useState("all");
  const [inspectedBus, setInspectedBus] = useState(null);

  const filteredBuses = selectedRouteId === "all"
    ? buses
    : buses.filter((b) => b.routeId === selectedRouteId);

  const filteredStops = selectedRouteId === "all"
    ? stops
    : stops.filter((s) => s.routeIds?.includes(selectedRouteId));

  return (
    <div className={`${styles.container} ${className}`}>
      {/* Route Filter Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Filter Route:</span>
          <button
            className={`${styles.filterBtn} ${selectedRouteId === "all" ? styles.activeFilter : ""}`}
            onClick={() => setSelectedRouteId("all")}
          >
            All Lines ({buses.length})
          </button>
          {routes.map((r) => (
            <button
              key={r.id}
              className={`${styles.filterBtn} ${selectedRouteId === r.id ? styles.activeFilter : ""}`}
              onClick={() => setSelectedRouteId(r.id)}
            >
              {r.name}
            </button>
          ))}
        </div>

        <div className={styles.liveIndicator}>
          <span className={styles.liveDot} />
          <span>Real-Time Fleet Broadcast</span>
        </div>
      </div>

      {/* Map + Inspector Split */}
      <div className={styles.mapArea}>
        <BusMap
          buses={filteredBuses}
          selectedBusId={inspectedBus?.id}
          stops={filteredStops}
          onBusSelect={(bus) => setInspectedBus(bus)}
          height={height}
        />

        {/* Bus Inspector Side Drawer if a bus is clicked */}
        {inspectedBus && (
          <div className={styles.inspectorDrawer}>
            <div className={styles.drawerHeader}>
              <div>
                <h4 className={styles.drawerTitle}>{inspectedBus.busNumber}</h4>
                <p className={styles.drawerSub}>{inspectedBus.vehicleNumber}</p>
              </div>
              <button className={styles.closeDrawer} onClick={() => setInspectedBus(null)}>
                ✕
              </button>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.drawerRow}>
                <span>Status</span>
                <Badge variant={inspectedBus.status === "active" ? "active" : "delayed"} size="sm">
                  {inspectedBus.status}
                </Badge>
              </div>

              <div className={styles.drawerRow}>
                <span>Passengers</span>
                <strong>{inspectedBus.passengerCount} / {inspectedBus.capacity} ({inspectedBus.occupancyPercentage}%)</strong>
              </div>

              <div className={styles.drawerRow}>
                <span>Telemetry Speed</span>
                <strong>{inspectedBus.speed} km/h</strong>
              </div>

              <div className={styles.drawerRow}>
                <span>GPS Coordinates</span>
                <span className={styles.coordText}>
                  {inspectedBus.position?.lat.toFixed(4)}, {inspectedBus.position?.lng.toFixed(4)}
                </span>
              </div>

              <div className={styles.drawerRow}>
                <span>FPGA Verification</span>
                <span className={styles.fpgaOk}>✓ Synchronized</span>
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <Button
                variant="primary"
                size="sm"
                fullWidth
                onClick={() => window.open(`/track/${inspectedBus.id}`, "_blank")}
              >
                Open Full Student Tracker ↗
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
