"use client";

import { calculateETA } from "@/lib/eta";
import styles from "./RouteTimeline.module.css";

export default function RouteTimeline({
  stops = [],
  busPosition = null,
  speed = 25,
  currentStopIndex = 1,
  multiStopETAs = [],
  className = "",
}) {
  if (!stops || stops.length === 0) {
    return (
      <div className={`${styles.emptyTimeline} ${className}`}>
        <p>No route stops available.</p>
      </div>
    );
  }

  // Build a lookup map for cumulative multi-stop ETAs if provided
  const etaMap = {};
  if (Array.isArray(multiStopETAs)) {
    multiStopETAs.forEach((item) => {
      etaMap[item.stopIndex] = item.etaLabel;
    });
  }

  return (
    <div className={`${styles.timeline} ${className}`}>
      <div className={styles.timelineHeader}>
        <span className={styles.timelineTitle}>Route Stop Sequence</span>
        <span className={styles.totalStops}>{stops.length} Stops</span>
      </div>

      <div className={styles.timelineList}>
        {stops.map((stop, idx) => {
          const isPassed = idx < currentStopIndex;
          const isCurrent = idx === currentStopIndex;
          const isUpcoming = idx > currentStopIndex;

          const etaLabel =
            etaMap[idx] ||
            (busPosition
              ? calculateETA(busPosition, { lat: stop.lat, lng: stop.lng }, speed || 20).eta
              : `${(idx - currentStopIndex) * 4} mins`);

          return (
            <div
              key={stop.id || idx}
              className={`${styles.stopItem} ${isPassed ? styles.passed : ""} ${isCurrent ? styles.current : ""} ${isUpcoming ? styles.upcoming : ""}`}
            >
              <div className={styles.indicatorCol}>
                <div className={styles.node}>
                  {isPassed && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                  {isCurrent && (
                    <div className={styles.busMarkerIcon}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.3.5-.1 1.2.4 1.5.2.1.5.2.7.2H5v3c0 .6.4 1 1 1h2" />
                        <circle cx="7" cy="17" r="2" />
                        <path d="M9 17h6" />
                        <circle cx="17" cy="17" r="2" />
                      </svg>
                      <span className={styles.pingRing} />
                    </div>
                  )}
                </div>
                {idx < stops.length - 1 && <div className={styles.line} />}
              </div>

              <div className={styles.contentCol}>
                <div className={styles.stopMeta}>
                  <span className={styles.stopName}>{stop.name}</span>
                  <span className={styles.stopOrder}>Stop #{idx + 1}</span>
                </div>

                <div className={styles.stopStatus}>
                  {isPassed && <span className={styles.statusPassed}>Departed</span>}
                  {isCurrent && (
                    <span className={styles.statusCurrent}>
                      Approaching • <strong className={styles.etaHighlight}>{etaLabel}</strong>
                    </span>
                  )}
                  {isUpcoming && (
                    <span className={styles.statusUpcoming}>
                      Est: {etaLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
