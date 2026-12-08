"use client";

import { useState, useEffect } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AlertCard from "@/components/alerts/AlertCard";
import styles from "./AlertsPage.module.css";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchAlerts() {
      try {
        const res = await fetch("/api/alerts");
        if (res.ok) {
          const data = await res.json();
          setAlerts(data.alerts || []);
        }
      } catch (err) {
        console.error("Failed to load alerts:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAlerts();
  }, []);

  const filteredAlerts = filter === "all"
    ? alerts
    : alerts.filter((a) => a.priority === filter);

  return (
    <>
      <Header />

      <main className={styles.main}>
        <div className="container">
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>Campus Service Alerts & Advisories</h1>
              <p className={styles.pageSub}>
                Real-time notifications regarding delays, route diversions, and bus maintenance
              </p>
            </div>

            {/* Emergency Hotline Banner */}
            <div className={styles.hotlineCard}>
              <span className={styles.hotlineIcon}>📞</span>
              <div>
                <strong>Campus Transport Hotline:</strong>
                <div className={styles.hotlineNum}>+91 (080) 2345-6789</div>
              </div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className={styles.toolbar}>
            <div className={styles.tabs}>
              <button
                className={`${styles.tab} ${filter === "all" ? styles.activeTab : ""}`}
                onClick={() => setFilter("all")}
              >
                All Alerts ({alerts.length})
              </button>
              <button
                className={`${styles.tab} ${filter === "critical" ? styles.activeTab : ""}`}
                onClick={() => setFilter("critical")}
              >
                🚨 Critical ({alerts.filter((a) => a.priority === "critical").length})
              </button>
              <button
                className={`${styles.tab} ${filter === "warning" ? styles.activeTab : ""}`}
                onClick={() => setFilter("warning")}
              >
                ⚡ Delays / Warnings ({alerts.filter((a) => a.priority === "warning").length})
              </button>
              <button
                className={`${styles.tab} ${filter === "informational" ? styles.activeTab : ""}`}
                onClick={() => setFilter("informational")}
              >
                ℹ️ Maintenance ({alerts.filter((a) => a.priority === "informational").length})
              </button>
            </div>
          </div>

          {/* Alerts Grid */}
          <div className={styles.alertsGrid}>
            {isLoading ? (
              <div className={styles.emptyCard}>
                <p>Loading active campus advisories...</p>
              </div>
            ) : filteredAlerts.length === 0 ? (
              <div className={styles.emptyCard}>
                <p>No active alerts under this category. All campus lines operating nominally.</p>
              </div>
            ) : (
              filteredAlerts.map((alert) => (
                <AlertCard key={alert.id} alert={alert} />
              ))
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
