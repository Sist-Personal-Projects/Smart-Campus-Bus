"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BusSearch from "@/components/search/BusSearch";
import AlertBanner from "@/components/alerts/AlertBanner";
import BusesAroundYou from "@/components/tracking/BusesAroundYou";
import OccupancyBadge from "@/components/tracking/OccupancyBadge";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import styles from "./page.module.css";

export default function HomePage() {
  const { buses } = useRealtimeTracking(null, { enableInterpolation: true });
  const [routes, setRoutes] = useState([]);
  const [alerts, setAlerts] = useState([]);

  // Panic state machine: 'normal' | 'active' | 'resolved'
  const [panicState, setPanicState] = useState("normal");
  const [resolvedTimestamp, setResolvedTimestamp] = useState(null);
  const wasPanicRef = useRef(false);

  // Poll hardware panic endpoint approximately once per second for zero-delay response
  useEffect(() => {
    let isMounted = true;
    async function checkPanic() {
      try {
        const res = await fetch("/api/hardware/panic");
        if (res.ok) {
          const data = await res.json();
          if (!isMounted) return;
          const isPanic = Boolean(data.panic);

          if (isPanic) {
            wasPanicRef.current = true;
            setPanicState("active");
          } else {
            if (wasPanicRef.current) {
              // State transition: ACTIVE -> RESOLVED
              wasPanicRef.current = false;
              setPanicState("resolved");
              setResolvedTimestamp(
                new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })
              );
            }
          }
        }
      } catch (err) {
        // Silently handle connection drops
      }
    }

    checkPanic();
    const interval = setInterval(checkPanic, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Also check if any bus in real-time tracking stream reports panic
  useEffect(() => {
    const bus01 = buses.find((b) => b.id === "bus-01" || b.busNumber?.includes("999"));
    if (bus01) {
      if (bus01.panic) {
        wasPanicRef.current = true;
        setPanicState("active");
      } else if (wasPanicRef.current) {
        wasPanicRef.current = false;
        setPanicState("resolved");
        setResolvedTimestamp(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      }
    }
  }, [buses]);

  // Keep resolved status visible, auto-return to normal after 30 seconds
  useEffect(() => {
    if (panicState === "resolved") {
      const timer = setTimeout(() => {
        setPanicState("normal");
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [panicState]);

  useEffect(() => {
    async function fetchPublicData() {
      try {
        const [routeRes, alertRes] = await Promise.all([
          fetch("/api/routes"),
          fetch("/api/alerts?active=true"),
        ]);
        if (routeRes.ok) {
          const rData = await routeRes.json();
          setRoutes(rData.routes || []);
        }
        if (alertRes.ok) {
          const aData = await alertRes.json();
          setAlerts(aData.alerts || []);
        }
      } catch (e) {
        console.error("Failed to load public route/alert/stop data:", e);
      }
    }

    fetchPublicData();
  }, []);

  // Dynamically synchronize panic emergency alert into top AlertBanner
  const displayAlerts = useMemo(() => {
    if (panicState === "active") {
      const emergencyAlert = {
        id: "alert-panic-bus-01",
        title: "EMERGENCY ALERT: Bus-01 Emergency Assistance Activated",
        message:
          "An emergency alert has been activated on Bus-01. Please check the bus immediately.",
        priority: "critical",
        busId: "bus-01",
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      const filtered = alerts.filter((a) => !a.id.includes("panic"));
      return [emergencyAlert, ...filtered];
    }
    return alerts.filter((a) => !a.id.includes("panic") || a.isActive);
  }, [panicState, alerts]);

  return (
    <>
      <Header />
      <AlertBanner alerts={displayAlerts} />

      <main className={styles.main}>
        {/* ── PROMINENT EMERGENCY / STATUS SECTION ON HOME PAGE ── */}
        {panicState === "active" && (
          <section className={styles.emergencySection}>
            <div className="container">
              <div
                className={styles.emergencyCardActive}
                role="alert"
                aria-live="assertive"
              >
                <div className={styles.emergencyCardTop}>
                  <div className={styles.emergencyHeadingGroup}>
                    <span className={styles.emergencyIconLarge}>🚨</span>
                    <div>
                      <div className={styles.emergencyBadgeRow}>
                        <span className={styles.emergencyTagBadge}>
                          EMERGENCY ALERT
                        </span>
                        <span className={styles.emergencyHardwareBadge}>
                          Hardware Panic Switch Active (GPIO17)
                        </span>
                      </div>
                      <h2 className={styles.emergencyTitle}>
                        Bus-01 Emergency Assistance Activated
                      </h2>
                      <p className={styles.emergencyDesc}>
                        An emergency alert has been activated on Bus-01. Please check
                        the bus immediately.
                      </p>
                    </div>
                  </div>

                  <div className={styles.emergencyActions}>
                    <Link
                      href="/track/bus-01"
                      className={styles.emergencyPrimaryBtn}
                    >
                      Track Bus-01 Immediately →
                    </Link>
                    <Link
                      href="/alerts"
                      className={styles.emergencySecondaryBtn}
                    >
                      Alert Board
                    </Link>
                  </div>
                </div>

                <div className={styles.emergencyMetaRow}>
                  <div className={styles.emergencyMetaItem}>
                    <span className={styles.emergencyMetaLabel}>
                      Identified Vehicle:
                    </span>
                    <span className={styles.emergencyMetaVal}>
                      Bus-01 (Bus 999 • KA-01-EA-1001)
                    </span>
                  </div>
                  <div className={styles.emergencyMetaItem}>
                    <span className={styles.emergencyMetaLabel}>
                      Current Status:
                    </span>
                    <span
                      className={styles.emergencyMetaVal}
                      style={{ color: "#fca5a5" }}
                    >
                      🚨 Emergency Assistance Activated
                    </span>
                  </div>
                  <div className={styles.emergencyMetaItem}>
                    <span className={styles.emergencyMetaLabel}>
                      Response Team:
                    </span>
                    <span className={styles.emergencyMetaVal}>
                      Campus Dispatch & Safety Notified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {panicState === "resolved" && (
          <section className={styles.emergencySection}>
            <div className="container">
              <div
                className={styles.emergencyCardResolved}
                role="status"
                aria-live="polite"
              >
                <div className={styles.emergencyCardTop}>
                  <div className={styles.emergencyHeadingGroup}>
                    <span className={styles.resolvedIconLarge}>✅</span>
                    <div>
                      <div className={styles.emergencyBadgeRow}>
                        <span className={styles.resolvedTagBadge}>
                          Emergency Resolved
                        </span>
                        <span className={styles.resolvedHardwareBadge}>
                          Cleared {resolvedTimestamp ? `at ${resolvedTimestamp}` : "recently"}
                        </span>
                      </div>
                      <h2 className={styles.emergencyTitle}>
                        Bus-01 Emergency Alert Cleared
                      </h2>
                      <p className={styles.emergencyDesc}>
                        Bus-01 emergency alert has been cleared. Current status: Normal.
                      </p>
                    </div>
                  </div>

                  <div className={styles.emergencyActions}>
                    <Link
                      href="/track/bus-01"
                      className={styles.emergencyPrimaryBtn}
                      style={{ color: "#15803d" }}
                    >
                      Track Bus-01 Status →
                    </Link>
                    <button
                      className={styles.resolvedDismissBtn}
                      onClick={() => setPanicState("normal")}
                    >
                      Dismiss ✕
                    </button>
                  </div>
                </div>

                <div className={styles.resolvedMetaRow}>
                  <div className={styles.emergencyMetaItem}>
                    <span className={styles.emergencyMetaLabel}>Vehicle:</span>
                    <span className={styles.emergencyMetaVal}>
                      Bus-01 (Bus 999)
                    </span>
                  </div>
                  <div className={styles.emergencyMetaItem}>
                    <span className={styles.emergencyMetaLabel}>
                      Current Status:
                    </span>
                    <span
                      className={styles.emergencyMetaVal}
                      style={{ color: "#16a34a" }}
                    >
                      Normal • Operating Nominally
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── HERO SECTION ── */}
        <section className={styles.heroSection}>
          <div className="container">
            <div className={styles.heroContent}>
              <div className={styles.heroTag}>
                <span className={styles.pulseDot} />
                <span>Next-Gen Campus Transit • GPS & FPGA Synchronized</span>
              </div>

              <h1 className={styles.heroTitle}>
                Track Your Campus Bus <span className={styles.titleHighlight}>in Real Time</span>
              </h1>

              <p className={styles.heroDesc}>
                Know exactly where your bus is, its verified occupancy level, and accurate arrival times at campus stops. No registration required.
              </p>

              {/* Central Search Component */}
              <div className={styles.searchWrapper}>
                <BusSearch placeholder="Search bus number (CB-01), campus route, or stop name..." />
              </div>

              {/* Quick Jump Shortcuts */}
              <div className={styles.quickPills}>
                <span className={styles.quickLabel}>Popular Lines:</span>
                {buses.slice(0, 3).map((b) => (
                  <Link key={b.id} href={`/track/${b.id}`} className={styles.quickPill}>
                    🚌 {b.busNumber} ({b.routeName || "Active"})
                  </Link>
                ))}
                <Link href="/routes" className={styles.quickPill}>
                  📅 Full Visual Timetable →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── LIVE FLEET SNAPSHOT GRID ── */}
        <section className={styles.fleetSection}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Live Fleet Status</h2>
                <p className={styles.sectionSub}>Current active buses on campus routes ({buses.length} vehicles registered)</p>
              </div>
              <Link href={buses[0] ? `/track/${buses[0].id}` : "/track/bus-01"}>
                <Button variant="outline" size="sm">
                  View Full Tracking Map →
                </Button>
              </Link>
            </div>

            <div className={styles.busGrid}>
              {buses.length === 0 ? (
                <p style={{ gridColumn: "1 / -1", textAlign: "center", padding: "32px", color: "var(--color-on-surface-variant)" }}>
                  Connecting to live campus telemetry stream...
                </p>
              ) : (
                buses.map((bus) => {
                  const route = routes.find((r) => r.id === bus.routeId);
                  const isOutOfService = bus.status === "out_of_service";
                  const isBusPanic = Boolean(
                    bus.panic || (bus.id === "bus-01" && panicState === "active")
                  );

                  return (
                    <Card
                      key={bus.id}
                      hoverable={!isOutOfService}
                      className={`${styles.busCard} ${
                        isOutOfService ? styles.outOfServiceCard : ""
                      } ${isBusPanic ? styles.panicBusCardHighlight : ""}`}
                    >
                      <div className={styles.busCardHeader}>
                        <div>
                          <div className={styles.busIdWrap}>
                            <span className={styles.busNumber}>{bus.busNumber}</span>
                            {isBusPanic ? (
                              <Badge variant="panic" size="sm" dot>
                                🚨 PANIC
                              </Badge>
                            ) : (
                              <Badge
                                variant={
                                  bus.status === "active"
                                    ? "active"
                                    : bus.status === "delayed"
                                    ? "delayed"
                                    : bus.status === "at_stop"
                                    ? "available"
                                    : "out_of_service"
                                }
                                size="sm"
                                dot
                              >
                                {bus.status}
                              </Badge>
                            )}
                          </div>
                          <span className={styles.plateNumber}>{bus.vehicleNumber}</span>
                        </div>
                        <div className={styles.speedBadge}>
                          {isBusPanic ? "🚨 ALERT" : bus.speed > 0 ? `${bus.speed} km/h` : "Idle"}
                        </div>
                      </div>

                      <div className={styles.busRouteRow}>
                        <span className={styles.routeIcon}>🛣️</span>
                        <span className={styles.busRouteName}>
                          {bus.routeName || (route ? route.name : "Maintenance / Standby")}
                        </span>
                      </div>

                      <div className={styles.occupancyWrap}>
                        <OccupancyBadge
                          percentage={bus.occupancyPercentage}
                          passengerCount={bus.passengerCount}
                          capacity={bus.capacity}
                          showRecommendation
                        />
                      </div>

                      <div className={styles.busCardFooter}>
                        {!isOutOfService ? (
                          <Link href={`/track/${bus.id}`} className={styles.trackBtnLink}>
                            <Button variant="primary" size="sm" fullWidth>
                              Track Live GPS →
                            </Button>
                          </Link>
                        ) : (
                          <span className={styles.outOfServiceText}>Scheduled Depot Maintenance</span>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* ── BUSES AROUND YOU ── */}
        <section className={styles.nearbySection}>
          <div className="container">
            <BusesAroundYou buses={buses} />
          </div>
        </section>

        {/* ── CAMPUS ROUTES & VISUAL TIMETABLE HIGHLIGHTS ── */}
        <section className={styles.routesSection}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Campus Transit Lines</h2>
                <p className={styles.sectionSub}>Operating hours, frequency and designated stops</p>
              </div>
              <Link href="/routes">
                <Button variant="ghost" size="sm">
                  View Full Schedule & Timetables →
                </Button>
              </Link>
            </div>

            <div className={styles.routesGrid}>
              {routes.map((route) => (
                <div key={route.id} className={styles.routeCard}>
                  <div className={styles.routeTop}>
                    <span className={styles.routeBadge}>Route {route.id.split("-")[1] || route.id}</span>
                    <Badge variant={route.status === "active" ? "available" : "inactive"} size="sm">
                      {route.status || "active"}
                    </Badge>
                  </div>

                  <h3 className={styles.routeNameHeading}>{route.name}</h3>
                  <div className={styles.routeEndpoints}>
                    <strong>{route.startPoint}</strong> <span>⇄</span> <strong>{route.endPoint}</strong>
                  </div>

                  <div className={styles.routeDetailsList}>
                    <div className={styles.routeDetailItem}>
                      <span className={styles.detailLabel}>Operating Hours:</span>
                      <span className={styles.detailVal}>{route.operatingHours}</span>
                    </div>
                    <div className={styles.routeDetailItem}>
                      <span className={styles.detailLabel}>Loop Time:</span>
                      <span className={styles.detailVal}>{route.estimatedDuration}</span>
                    </div>
                    <div className={styles.routeDetailItem}>
                      <span className={styles.detailLabel}>Total Stops:</span>
                      <span className={styles.detailVal}>{route.stopIds?.length || route.totalStops || 0} Designated Stops</span>
                    </div>
                    <div className={styles.routeDetailItem}>
                      <span className={styles.detailLabel}>Assigned Buses:</span>
                      <span className={styles.detailVal}>
                        {buses.filter((b) => b.routeId === route.id && b.status !== "out_of_service").length} Buses Active
                      </span>
                    </div>
                  </div>

                  <div className={styles.routeActions}>
                    <Link href={`/routes/${route.id}`} className={styles.routeLinkBtn}>
                      <Button variant="outline" size="sm" fullWidth>
                        View Timetable & Map
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PRIVACY-FIRST AI & FPGA TECHNOLOGY ── */}
        <section className={styles.techSection}>
          <div className="container">
            <div className={styles.techHeader}>
              <span className={styles.techSuper}>Privacy-Preserving Hardware Architecture</span>
              <h2 className={styles.techTitle}>How Smart Campus Bus Works</h2>
              <p className={styles.techSub}>
                Combining Edge Computer Vision with FPGA logic verification for accurate crowd counting with zero identity storage.
              </p>
            </div>

            <div className={styles.techGrid}>
              <div className={styles.techCard}>
                <div className={styles.techIcon}>👁️</div>
                <h3 className={styles.techCardTitle}>AI Entry / Exit Detection</h3>
                <p className={styles.techCardDesc}>
                  Overhead optical sensors count passenger directional movement at doors. No facial recognition or biometric data is ever processed or saved.
                </p>
              </div>

              <div className={styles.techCard}>
                <div className={styles.techIcon}>⚡</div>
                <h3 className={styles.techCardTitle}>FPGA Hardware Verification</h3>
                <p className={styles.techCardDesc}>
                  Digital logic circuits cross-verify entry/exit pulse timestamps against optical beam breaks to filter noise, luggage, and false triggers.
                </p>
              </div>

              <div className={styles.techCard}>
                <div className={styles.techIcon}>🔒</div>
                <h3 className={styles.techCardTitle}>Zero Login Required</h3>
                <p className={styles.techCardDesc}>
                  Instant public access for students, faculty, and campus visitors without account creation, sign-up forms, or tracking cookies.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
