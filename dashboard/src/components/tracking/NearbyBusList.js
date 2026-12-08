"use client";

import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import styles from "./NearbyBusList.module.css";

/**
 * NearbyBusList — Sorted bus cards displayed below the map.
 * Shows privacy-safe occupancy labels (never exact passenger counts).
 */
export default function NearbyBusList({
  buses = [],
  isLoading = false,
  isSearching = false,
  isCustomLocation = false,
  className = "",
}) {
  const sectionTitle = isCustomLocation
    ? "Buses within 1 km of Selected Area"
    : "Buses within 1 km of You";

  // ── Loading Skeleton ──────────────────────────────────────────────────────
  if (isLoading || isSearching) {
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.header}>
          <h3 className={styles.title}>{sectionTitle}</h3>
          <Badge variant="neutral" size="sm">
            Searching area…
          </Badge>
        </div>
        <div className={styles.grid}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={styles.skeletonCard}>
              <div className={styles.skeletonLine} style={{ width: "60%" }} />
              <div className={styles.skeletonLine} style={{ width: "80%" }} />
              <div className={styles.skeletonLine} style={{ width: "45%" }} />
              <div className={styles.skeletonLine} style={{ width: "100%" }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Empty State ────────────────────────────────────────────────────────────
  if (buses.length === 0) {
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.header}>
          <h3 className={styles.title}>{sectionTitle}</h3>
          <Badge variant="neutral" size="sm">0 found</Badge>
        </div>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🔍</div>
          <p className={styles.emptyText}>
            {isCustomLocation
              ? "No campus buses are currently within 1 km of the selected location"
              : "No campus buses are currently within 1 km of your location"}
          </p>
          <p className={styles.emptyHint}>
            {isCustomLocation
              ? "Try dragging the map to another campus route or stop, or click 'Use My Location' to return to your current GPS position."
              : "Buses will appear here automatically when they enter range. The list updates in real time."}
          </p>
        </div>
      </div>
    );
  }

  // ── Bus Cards ──────────────────────────────────────────────────────────────
  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <h3 className={styles.title}>{sectionTitle}</h3>
          {isCustomLocation && (
            <span className={styles.customLocationTag}>Custom Search Center</span>
          )}
        </div>
        <Badge variant="available" size="sm" dot>
          {buses.length} found
        </Badge>
      </div>

      <div className={styles.grid}>
        {buses.map((bus) => (
          <div key={bus.id} className={styles.busCard}>
            {/* Row 1: Bus number + distance */}
            <div className={styles.cardTop}>
              <div className={styles.busIdGroup}>
                <span className={styles.busNumber}>{bus.busNumber}</span>
                <span className={styles.vehicleNumber}>{bus.vehicleNumber}</span>
              </div>
              <span className={styles.distanceBadge}>
                📍 {bus.distanceMetres} m away
              </span>
            </div>

            {/* Row 2: Route */}
            <div className={styles.routeRow}>
              <span className={styles.routeIcon}>🛣️</span>
              <span className={styles.routeName}>
                {bus.routeName || "Unknown Route"}
              </span>
              {bus.direction && (
                <span className={styles.direction}>· {bus.direction}</span>
              )}
            </div>

            {/* Row 3: Occupancy + Status */}
            <div className={styles.metaRow}>
              {bus.panic && (
                <Badge variant="panic" size="sm" dot>
                  🚨 PANIC
                </Badge>
              )}
              <Badge
                variant={bus.occupancyVariant || "neutral"}
                size="sm"
                dot
              >
                {bus.occupancyLabel}
              </Badge>
              <Badge
                variant={
                  bus.panic ? "panic" :
                  bus.status === "active" ? "active" :
                  bus.status === "delayed" ? "delayed" :
                  bus.status === "at_stop" ? "available" : "neutral"
                }
                size="sm"
              >
                {bus.panic ? "EMERGENCY" : bus.status}
              </Badge>
            </div>

            {/* Row 4: Last updated */}
            <div className={styles.updatedRow}>
              <span className={styles.updatedLabel}>
                Updated {formatTimeAgo(bus.lastUpdated)}
              </span>
            </div>

            {/* Row 5: Track button */}
            <div className={styles.actionRow}>
              <Link href={`/track/${bus.id}`} className={styles.trackLink}>
                <Button variant="primary" size="sm" fullWidth>
                  Track Bus →
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Format a timestamp into a human-readable relative time.
 */
function formatTimeAgo(isoString) {
  if (!isoString) return "—";
  const diff = Date.now() - new Date(isoString).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return new Date(isoString).toLocaleTimeString();
}
