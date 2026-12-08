"use client";

import { use, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AlertBanner from "@/components/alerts/AlertBanner";
import BusMap from "@/components/tracking/BusMap";
import BusInfoPanel from "@/components/tracking/BusInfoPanel";
import RouteTimeline from "@/components/tracking/RouteTimeline";
import AlertCard from "@/components/alerts/AlertCard";
import Spinner from "@/components/ui/Spinner";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import {
  calculateETA,
  calculateMultiStopETA,
  findCurrentSegment,
} from "@/lib/eta";
import styles from "./TrackPage.module.css";

export default function TrackBusPage({ params }) {
  // Unwrap params using React.use for Next.js 15/16 compliance
  const resolvedParams = use(params);
  const busId = resolvedParams.busId;

  // ── Live Tracking State via SSE + Interpolation ─────────────────────────
  const {
    buses,
    selectedBus,
    isConnected,
    isInterpolating,
    lastServerTick,
    error,
  } = useRealtimeTracking(busId, { enableInterpolation: true });

  // ── Route & Stop Resolution ─────────────────────────────────────────────
  const [route, setRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [hardwarePanic, setHardwarePanic] = useState(false);
  const [panicOnline, setPanicOnline] = useState(true);

  // 1-second hardware panic polling for instantaneous alert response
  useEffect(() => {
    let isMounted = true;
    async function checkPanic() {
      try {
        const res = await fetch("/api/hardware/panic");
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setHardwarePanic(Boolean(data.panic));
            setPanicOnline(data.online !== false);
          }
        } else {
          if (isMounted) {
            setHardwarePanic(false);
            setPanicOnline(false);
          }
        }
      } catch (err) {
        if (isMounted) {
          setHardwarePanic(false);
          setPanicOnline(false);
        }
      }
    }

    checkPanic();
    const interval = setInterval(checkPanic, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!selectedBus) return;

    // Fetch full tracking data for this bus (route + stops) and active alerts concurrently
    async function fetchBusContext() {
      try {
        const [trackRes, alertRes] = await Promise.all([
          fetch(`/api/tracking?busId=${selectedBus.id}`),
          fetch("/api/alerts?active=true"),
        ]);

        if (trackRes.ok) {
          const data = await trackRes.json();
          setRoute(data.route || null);
          setRouteStops(data.stops || []);
        }

        if (alertRes.ok) {
          const alertData = await alertRes.json();
          const relevant = (alertData.alerts || []).filter(
            (a) =>
              a.busId === selectedBus.id ||
              a.routeId === selectedBus.routeId
          );
          setActiveAlerts(relevant);
        }
      } catch (e) {
        // Silently handle — we still have the live position
      }
    }

    fetchBusContext();
  }, [selectedBus?.id, selectedBus?.routeId]);

  // Evaluate display bus and panic states unconditionally for hooks
  const displayBus = selectedBus || buses[0] || null;
  const isBus01 = displayBus?.id === "bus-01" || displayBus?.busNumber?.includes("999");
  const isPanicActive = Boolean(displayBus?.panic || (isBus01 && hardwarePanic));

  // Merged bus object containing live panic state
  const liveBus = displayBus
    ? {
        ...displayBus,
        panic: isPanicActive,
        panicDeviceOnline: panicOnline,
      }
    : null;

  // ── Computed: Dynamic Alerts with instantaneous panic synchronization ──
  const effectiveAlerts = useMemo(() => {
    if (isPanicActive && displayBus) {
      const emergencyAlert = {
        id: "alert-panic-bus-01",
        title: "EMERGENCY: Hardware Panic Button Triggered",
        message: `Physical panic switch on ${displayBus.busNumber} is active! Campus security and emergency dispatch alerted.`,
        priority: "critical",
        busId: displayBus.id,
        routeId: displayBus.routeId,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      const filtered = activeAlerts.filter((a) => !a.id.includes("panic"));
      return [emergencyAlert, ...filtered];
    }
    return activeAlerts.filter((a) => !a.id.includes("panic") || a.isActive);
  }, [isPanicActive, displayBus, activeAlerts]);

  // ── Computed: Current Segment, Next Stop, ETAs ──────────────────────────
  const trackingData = useMemo(() => {
    if (!displayBus || routeStops.length < 2) {
      return {
        currentStopIndex: displayBus?.currentStopIndex ?? 0,
        nextStop: routeStops[1] || routeStops[0] || null,
        etaLabel: "Arriving Soon",
        multiStopETAs: [],
      };
    }

    // Use the server's currentStopIndex if available, otherwise compute locally
    let segIdx = displayBus.currentStopIndex ?? 0;
    let segFraction = 0;

    if (segIdx === 0 && displayBus.position) {
      // Refine with local segment finder
      const segment = findCurrentSegment(displayBus.position, routeStops);
      segIdx = segment.segmentIndex;
      segFraction = segment.fraction;
    }

    // Next stop is the end of the current segment
    const nextStopIdx = Math.min(segIdx + 1, routeStops.length - 1);
    const nextStop = routeStops[nextStopIdx];

    // Single-stop ETA
    const speed = displayBus.speed || 20;
    const etaInfo = nextStop
      ? calculateETA(
          displayBus.position,
          { lat: nextStop.lat, lng: nextStop.lng },
          speed
        )
      : { eta: "Arriving Soon", minutes: null };

    // Multi-stop cumulative ETAs
    const multiStopETAs = calculateMultiStopETA(
      displayBus.position,
      speed,
      routeStops,
      segIdx,
      segFraction,
      { dwellTimeMinutes: 0.5 }
    );

    return {
      currentStopIndex: segIdx,
      nextStop,
      etaLabel: etaInfo.eta,
      multiStopETAs,
    };
  }, [displayBus, routeStops]);

  // ── Loading State ───────────────────────────────────────────────────────
  if (!selectedBus && buses.length === 0) {
    return (
      <>
        <Header />
        <main className={styles.loadingContainer}>
          <Spinner size="lg" label="Connecting to Campus GPS telemetry..." />
        </main>
        <Footer />
      </>
    );
  }

  // If the requested bus isn't found, show available buses
  if (!displayBus) {
    return (
      <>
        <Header />
        <main className={styles.loadingContainer}>
          <p>Bus not found. Select a bus from the fleet.</p>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <AlertBanner alerts={effectiveAlerts} />

      <main className={styles.main}>
        <div className="container">
          {/* Top Bar: Selector & Status */}
          <div className={styles.topBar}>
            <div className={styles.busSelector}>
              <span className={styles.selectorLabel}>Switch Bus:</span>
              <div className={styles.selectorTabs}>
                {buses.map((b) => {
                  const isActive = b.id === displayBus.id;
                  const bPanic = Boolean(b.panic || (b.id === "bus-01" && hardwarePanic));
                  return (
                    <Link
                      key={b.id}
                      href={`/track/${b.id}`}
                      className={`${styles.tabBtn} ${isActive ? styles.activeTab : ""}`}
                    >
                      <span className={styles.tabBus}>{b.busNumber}</span>
                      {bPanic ? (
                        <span style={{ color: "#EF4444", fontWeight: 700 }}>🚨 PANIC</span>
                      ) : (
                        <span className={styles.tabStatus}>({b.status})</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              {isPanicActive && (
                <div className={styles.panicActiveBeacon}>
                  <span>🚨 PANIC ACTIVE: Bus-01</span>
                </div>
              )}
              {isBus01 && !panicOnline && (
                <span className={styles.offlineNotice}>
                  Panic Sensor: Offline
                </span>
              )}
              <div className={styles.liveBeacon}>
                <span
                  className={styles.beaconDot}
                  style={{
                    backgroundColor: isConnected
                      ? "var(--color-status-available)"
                      : "var(--color-status-moderate)",
                  }}
                />
                <span>
                  {isConnected
                    ? "Live SSE Stream Active"
                    : "Polling GPS Telemetry"}
                  {isInterpolating ? " • 60fps Interpolation" : ""}
                </span>
              </div>
            </div>
          </div>

          {/* Tracking Workspace: Split Layout */}
          <div className={styles.trackingGrid}>
            {/* Left Column: Info & Progression */}
            <div className={styles.sideCol}>
              <BusInfoPanel
                bus={liveBus}
                route={route}
                nextStop={trackingData.nextStop}
                eta={trackingData.etaLabel}
              />

              {effectiveAlerts.length > 0 && (
                <div className={styles.alertSection}>
                  <h4 className={styles.sectionHeading}>Route Advisory</h4>
                  {effectiveAlerts.map((alert) => (
                    <AlertCard key={alert.id} alert={alert} />
                  ))}
                </div>
              )}

              <RouteTimeline
                stops={routeStops}
                busPosition={displayBus.position}
                speed={displayBus.speed}
                currentStopIndex={trackingData.currentStopIndex}
                multiStopETAs={trackingData.multiStopETAs}
              />
            </div>

            {/* Right Column: Interactive OpenStreetMap */}
            <div className={styles.mapCol}>
              <BusMap
                buses={liveBus}
                selectedBusId={displayBus.id}
                stops={routeStops}
                center={[displayBus.position.lat, displayBus.position.lng]}
                zoom={16}
                height="700px"
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
