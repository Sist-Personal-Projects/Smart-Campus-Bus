"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AlertBanner from "@/components/alerts/AlertBanner";
import BusMap from "@/components/tracking/BusMap";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useRealtimeTracking } from "@/hooks/useRealtimeTracking";
import { getOccupancyStatus } from "@/lib/occupancy";
import styles from "./RoutesPage.module.css";

export default function RoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [scheduleData, setScheduleData] = useState(null);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);

  // Live real-time bus tracking stream
  const { buses } = useRealtimeTracking(null, { enableInterpolation: true });

  // Fetch routes, stops, and alerts
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [rRes, sRes, aRes] = await Promise.all([
          fetch("/api/routes"),
          fetch("/api/stops"),
          fetch("/api/alerts?active=true"),
        ]);
        if (rRes.ok) {
          const rData = await rRes.json();
          const rList = rData.routes || [];
          setRoutes(rList);
          if (rList.length > 0) {
            setSelectedRouteId((prev) => (prev && rList.some((r) => r.id === prev) ? prev : rList[0].id));
          }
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
        console.error("Failed to load routes/stops data:", err);
      }
    }
    loadInitialData();
  }, []);

  const currentRoute = routes.find((r) => r.id === selectedRouteId) || routes[0] || {
    id: "route-01",
    name: "Campus Route",
    startPoint: "Main Gate",
    endPoint: "Hostel",
    operatingHours: "07:00 – 21:00",
    estimatedDuration: "20 mins",
    stopIds: [],
  };

  const routeStops = Array.isArray(currentRoute.stopIds)
    ? currentRoute.stopIds.map((id) => stops.find((s) => s.id === id)).filter(Boolean)
    : [];

  const routeBuses = buses.filter((b) => b.routeId === currentRoute.id);

  // Fetch dynamic schedule from the schedule API
  useEffect(() => {
    if (!selectedRouteId) return;
    async function fetchSchedule() {
      setIsLoadingSchedule(true);
      try {
        const res = await fetch(`/api/schedule?routeId=${selectedRouteId}`);
        if (res.ok) {
          const data = await res.json();
          setScheduleData(data);
        }
      } catch (e) {
        // Fallback
      } finally {
        setIsLoadingSchedule(false);
      }
    }

    fetchSchedule();
  }, [selectedRouteId]);

  // Build timetable rows: if we have dynamic schedule, compute inter-stop times
  const trips = scheduleData?.schedule || [];

  return (
    <>
      <Header />
      <AlertBanner alerts={alerts.filter((a) => a.isActive)} />

      <main className={styles.main}>
        <div className="container">
          {/* Header */}
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>Campus Routes & Dedicated Stop Schedules</h1>
              <p className={styles.pageSub}>
                Each campus bus operates on its own dedicated route with designated stop nodes and scheduled departures
              </p>
            </div>

            <div className={styles.headerBadge}>
              <span className={styles.liveDot} />
              <span>{routes.length} Dedicated Lines in Service</span>
            </div>
          </div>

          {/* Route Switcher Tabs */}
          <div className={styles.tabsContainer}>
            {routes.map((route) => {
              const isSelected = route.id === selectedRouteId;
              const lineBuses = buses.filter((b) => b.routeId === route.id && b.status !== "out_of_service");
              const lineNum = route.id.replace("route-", "");
              const assignedBus = buses.find((b) => b.routeId === route.id);

              return (
                <button
                  key={route.id}
                  className={`${styles.tabBtn} ${isSelected ? styles.activeTab : ""}`}
                  onClick={() => setSelectedRouteId(route.id)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <div className={styles.tabBadge}>Line {lineNum}</div>
                    {assignedBus && (
                      <span style={{ fontSize: "11px", fontWeight: "700", color: isSelected ? "#fff" : "var(--color-primary-blue)" }}>
                        🚌 {assignedBus.busNumber}
                      </span>
                    )}
                  </div>
                  <div className={styles.tabTitle}>{route.name}</div>
                  <div className={styles.tabSub}>
                    {route.stopIds?.length || route.totalStops || 0} Designated Stops • {route.estimatedDuration}
                    {lineBuses.length > 0 && ` • ${lineBuses.length} Live`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Route Overview Card */}
          <div className={styles.overviewCard}>
            <div className={styles.overviewHeader}>
              <div>
                <span className={styles.overviewTag}>Dedicated Transit Line</span>
                <h2 className={styles.overviewTitle}>{currentRoute.name}</h2>
                <div className={styles.endpoints}>
                  <span>📍 {currentRoute.startPoint}</span>
                  <span className={styles.arrow}>⇄</span>
                  <span>📍 {currentRoute.endPoint}</span>
                </div>
              </div>

              <div className={styles.quickInfoGrid}>
                <div className={styles.infoBox}>
                  <span className={styles.infoLabel}>Operating Hours</span>
                  <span className={styles.infoVal}>{currentRoute.operatingHours}</span>
                </div>
                <div className={styles.infoBox}>
                  <span className={styles.infoLabel}>Loop Duration</span>
                  <span className={styles.infoVal}>{currentRoute.estimatedDuration}</span>
                </div>
                <div className={styles.infoBox}>
                  <span className={styles.infoLabel}>Assigned Fleet</span>
                  <span className={styles.infoVal} style={{ color: "var(--color-primary-blue)" }}>
                    {routeBuses.length > 0 ? routeBuses.map((b) => b.busNumber).join(", ") : "Standby Fleet"}
                  </span>
                </div>
              </div>
            </div>

            {/* Stop Sequence Strip */}
            <div style={{ marginTop: "20px", borderTop: "1px solid var(--color-outline-variant)", paddingTop: "16px" }}>
              <span style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--color-on-surface-variant)", display: "block", marginBottom: "10px" }}>
                Designated Stop Sequence for this Line ({routeStops.length} Stops):
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                {routeStops.map((stop, sIdx) => (
                  <div key={stop.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", backgroundColor: "var(--color-surface-container-high)", padding: "6px 12px", borderRadius: "8px", fontSize: "13px" }}>
                      <span style={{ width: "20px", height: "20px", borderRadius: "50%", backgroundColor: "var(--color-primary-blue)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "700" }}>
                        {sIdx + 1}
                      </span>
                      <strong>{stop.name}</strong>
                    </div>
                    {sIdx < routeStops.length - 1 && (
                      <span style={{ color: "var(--color-outline)", fontSize: "14px", fontWeight: "bold" }}>→</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Live Buses on this Route */}
            {routeBuses.length > 0 && (
              <div className={styles.activeBusesRow}>
                <span className={styles.activeBusLabel}>Live Vehicles on this Line:</span>
                <div className={styles.busChips}>
                  {routeBuses.map((bus) => (
                    <Link key={bus.id} href={`/track/${bus.id}`} className={styles.busChip}>
                      <span className={styles.chipNumber}>{bus.busNumber}</span>
                      <span className={styles.chipStatus}>({bus.status} • {getOccupancyStatus(bus.occupancyPercentage || 0).label.toUpperCase()})</span>
                      <span className={styles.chipArrow}>Track Live ↗</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Visual Timetable Grid */}
          <div className={styles.timetableSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionHeading}>Scheduled Departure Timetable</h3>
                <p className={styles.sectionSub}>All campus bus departure times across designated stops</p>
              </div>
              <span className={styles.timezoneLabel}>Indian Standard Time (IST)</span>
            </div>

            <div className={styles.timetableWrapper}>
              <table className={styles.timetableTable}>
                <thead>
                  <tr>
                    <th className={styles.thTrip}>Trip / Run</th>
                    {routeStops.map((stop, idx) => (
                      <th key={stop.id} className={styles.thStop}>
                        <span className={styles.thStopOrder}>Stop #{idx + 1}</span>
                        <span className={styles.thStopName}>{stop.name}</span>
                      </th>
                    ))}
                    <th className={styles.thStatus}>Run Status</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.length === 0 ? (
                    <tr>
                      <td colSpan={Math.max(3, routeStops.length + 2)} style={{ textAlign: "center", padding: "24px", color: "var(--color-on-surface-variant)" }}>
                        {isLoadingSchedule ? "Calculating timetable matrix..." : "No scheduled trips configured."}
                      </td>
                    </tr>
                  ) : (
                    trips.map((trip) => {
                      const [depH, depM] = (trip.departureTime || "08:00").split(":").map(Number);
                      const isLive = trip.status === "in_progress";
                      const minutesPerStop = Math.max(2, Math.round(trip.durationMinutes / Math.max(1, routeStops.length - 1)));

                      return (
                        <tr
                          key={trip.tripNumber}
                          className={`${styles.timeRow} ${isLive ? styles.liveRow : ""}`}
                        >
                          <td className={styles.tdTrip}>
                            <strong>Trip {trip.tripNumber}</strong>
                            {isLive && <span className={styles.livePill}>LIVE</span>}
                          </td>

                          {routeStops.map((stop, stopIdx) => {
                            const totalOffset = stopIdx * minutesPerStop;
                            let stopMin = depM + totalOffset;
                            let stopH = depH;
                            if (stopMin >= 60) {
                              stopH += Math.floor(stopMin / 60);
                              stopMin = stopMin % 60;
                            }
                            const formattedTime = `${String(stopH).padStart(2, "0")}:${String(stopMin).padStart(2, "0")}`;

                            return (
                              <td key={stop.id} className={styles.tdTime}>
                                {formattedTime}
                              </td>
                            );
                          })}

                          <td className={styles.tdStatus}>
                            <Badge
                              variant={
                                isLive
                                  ? "active"
                                  : trip.status === "completed"
                                  ? "inactive"
                                  : "neutral"
                              }
                              size="sm"
                            >
                              {trip.status === "completed"
                                ? "Departed"
                                : trip.status === "in_progress"
                                ? "In Progress"
                                : "Scheduled"}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Route OpenStreetMap & Sequence */}
          <div className={styles.mapSection}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionHeading}>Interactive Route Corridor Map</h3>
                <p className={styles.sectionSub}>OpenStreetMap stop coordinates and live bus telemetry for {currentRoute.name}</p>
              </div>
            </div>

            <BusMap
              buses={routeBuses}
              stops={routeStops}
              center={[routeStops[0]?.lat || 12.9735, routeStops[0]?.lng || 77.5965]}
              zoom={15}
              height="450px"
            />
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
