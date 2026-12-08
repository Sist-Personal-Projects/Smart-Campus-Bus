"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./AlertBanner.module.css";

export default function AlertBanner({ alerts = [], className = "" }) {
  const [isDismissed, setIsDismissed] = useState(false);

  if (!alerts || alerts.length === 0 || isDismissed) return null;

  const topAlert = alerts.find((a) => a.priority === "critical") || alerts[0];

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "critical":
        return styles.critical;
      case "warning":
        return styles.warning;
      default:
        return styles.informational;
    }
  };

  return (
    <div className={`${styles.banner} ${getPriorityStyle(topAlert.priority)} ${className}`}>
      <div className={`container ${styles.bannerInner}`}>
        <div className={styles.alertContent}>
          <span className={styles.alertIcon}>
            {topAlert.priority === "critical" ? "⚠️" : topAlert.priority === "warning" ? "⚡" : "ℹ️"}
          </span>
          <span className={styles.alertTitle}>
            <strong>{topAlert.title}:</strong> {topAlert.message}
          </span>
        </div>

        <div className={styles.actions}>
          <Link href="/alerts" className={styles.viewLink}>
            View All ({alerts.length}) →
          </Link>
          <button
            className={styles.dismissBtn}
            onClick={() => setIsDismissed(true)}
            aria-label="Dismiss alert"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
