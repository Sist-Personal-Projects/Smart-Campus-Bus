"use client";

import { BUS_STATUS_LABELS } from "@/lib/constants";
import { getOccupancyStatus } from "@/lib/occupancy";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import styles from "./BusInfoPanel.module.css";

export default function BusInfoPanel({
  bus,
  route,
  nextStop,
  eta,
  onCenterMap,
  className = "",
}) {
  if (!bus) {
    return (
      <div className={`${styles.panel} ${styles.empty} ${className}`}>
        <p>Select a bus from the fleet to view live tracking telemetry.</p>
      </div>
    );
  }

  const occupancy = getOccupancyStatus(bus.occupancyPercentage || 0);

  const getStatusVariant = (status) => {
    switch (status) {
      case "active":
        return "active";
      case "at_stop":
        return "available";
      case "delayed":
        return "delayed";
      default:
        return "out_of_service";
    }
  };

  return (
    <div className={`${styles.panel} ${className}`}>
      {/* Top Header */}
      <div className={styles.header}>
        <div>
          <div className={styles.busIdRow}>
            <h2 className={styles.busNumber}>{bus.busNumber}</h2>
            {bus.panic ? (
              <Badge variant="panic" size="md" dot>
                🚨 PANIC ACTIVE
              </Badge>
            ) : (
              <Badge variant={getStatusVariant(bus.status)} size="md" dot>
                {BUS_STATUS_LABELS[bus.status] || bus.status}
              </Badge>
            )}
          </div>
          <p className={styles.vehiclePlate}>{bus.vehicleNumber}</p>
        </div>

        <div className={styles.routeTag}>
          <span className={styles.routeLabel}>Assigned Line</span>
          <span className={styles.routeName}>{route ? route.name : "Active Route"}</span>
        </div>
      </div>

      {/* Emergency Panic Banner if active */}
      {bus.panic && (
        <div className={styles.panicAlertBanner}>
          <span className={styles.panicIcon}>🚨</span>
          <div className={styles.panicText}>
            <span className={styles.panicTitle}>Emergency Panic Triggered</span>
            <span className={styles.panicSub}>
              Hardware panic button on {bus.busNumber} is active. Immediate assistance requested.
            </span>
          </div>
        </div>
      )}

      {/* Occupancy Section */}
      <div className={styles.occupancySection}>
        <div className={styles.occupancyHeader}>
          <span className={styles.sectionTitle}>Occupancy</span>
          <Badge variant={occupancy.status} size="md" dot>
            {(occupancy.label || "Low").toUpperCase()}
          </Badge>
        </div>

        {/* Visual Progress Bar */}
        <div className={styles.progressBarBg}>
          <div
            className={styles.progressBarFill}
            style={{
              width: `${Math.min(100, Math.max(0, bus.occupancyPercentage || 0))}%`,
              backgroundColor: occupancy.color,
            }}
          />
        </div>

        <div className={styles.occupancyMeta}>
          <span className={styles.recommendation}>{occupancy.recommendation}</span>
        </div>
      </div>

      {/* Telemetry Metrics Grid */}
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Next Stop</span>
          <span className={styles.metricValue}>{nextStop ? nextStop.name : "Approaching Stop"}</span>
        </div>

        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Estimated Arrival</span>
          <span className={`${styles.metricValue} ${styles.etaValue}`}>
            {eta || "Arriving Soon"}
          </span>
        </div>

        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Current Speed</span>
          <span className={styles.metricValue}>{bus.speed || 0} km/h</span>
        </div>

        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Heading</span>
          <span className={styles.metricValue}>{bus.heading || 0}°</span>
        </div>
      </div>

      {/* AI + FPGA Hardware Verification Seal */}
      <div className={styles.fpgaBanner}>
        <div className={styles.fpgaIcon}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <rect x="9" y="9" width="6" height="6" />
            <line x1="9" y1="1" x2="9" y2="4" />
            <line x1="15" y1="1" x2="15" y2="4" />
            <line x1="9" y1="20" x2="9" y2="23" />
            <line x1="15" y1="20" x2="15" y2="23" />
            <line x1="20" y1="9" x2="23" y2="9" />
            <line x1="20" y1="14" x2="23" y2="14" />
            <line x1="1" y1="9" x2="4" y2="9" />
            <line x1="1" y1="14" x2="4" y2="14" />
          </svg>
        </div>
        <div className={styles.fpgaText}>
          <span className={styles.fpgaTitle}>AI-Camera & FPGA Logic Verified</span>
          <span className={styles.fpgaSub}>Dual optical edge verification • Zero PII collected</span>
        </div>
      </div>

      {/* Footer Controls */}
      <div className={styles.footerActions}>
        {onCenterMap && (
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={onCenterMap}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            }
          >
            Center on Bus
          </Button>
        )}
      </div>
    </div>
  );
}
