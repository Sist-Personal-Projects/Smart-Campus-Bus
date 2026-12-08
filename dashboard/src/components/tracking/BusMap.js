"use client";

import { useEffect, useRef, useState } from "react";
import { getOccupancyStatus } from "@/lib/occupancy";
import styles from "./BusMap.module.css";

export default function BusMap({
  buses = [],
  selectedBusId = null,
  stops = [],
  routeCoordinates = null,
  onBusSelect,
  center = [12.9735, 77.5965], // Campus central coordinates
  zoom = 15,
  height = "520px",
  interactive = true,
  className = "",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({ buses: {}, stops: {} });
  const polylineRef = useRef(null);
  const leafletRef = useRef(null);
  const [isMapReady, setIsMapReady] = useState(false);

  // ── Initialize Leaflet Map Instance ──────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let isCancelled = false;

    async function initMap() {
      try {
        const L = (await import("leaflet")).default;
        leafletRef.current = L;

        if (isCancelled || !mapContainerRef.current) return;

        // Clean up existing map instance or container leaflet ID if present
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        } else if (mapContainerRef.current._leaflet_id) {
          delete mapContainerRef.current._leaflet_id;
        }

        // Initialize map instance
        const map = L.map(mapContainerRef.current, {
          center: center,
          zoom: zoom,
          zoomControl: false,
          attributionControl: true,
          dragging: interactive,
          touchZoom: interactive,
          scrollWheelZoom: interactive,
        });

        // Add OpenStreetMap tile layer
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        // Add Zoom control at top-right
        L.control.zoom({ position: "topright" }).addTo(map);

        if (!isCancelled) {
          mapInstanceRef.current = map;
          setIsMapReady(true);
        } else {
          map.remove();
        }
      } catch (err) {
        console.error("[BusMap] Initialization error:", err);
      }
    }

    initMap();

    return () => {
      isCancelled = true;
      setIsMapReady(false);
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          /* ignore */
        }
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // ── Update stops markers & route polyline ───────────────────────────────────
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current) return;

    let isCancelled = false;

    async function updateStopsAndRoute() {
      try {
        const L = (await import("leaflet")).default;

        if (isCancelled || !mapInstanceRef.current) return;
        const map = mapInstanceRef.current;

        // Clear existing stop markers safely
        if (markersRef.current.stops) {
          Object.values(markersRef.current.stops).forEach((m) => {
            try { m.remove(); } catch (e) { /* ignore */ }
          });
        }
        markersRef.current.stops = {};

        // Draw Stops
        const stopLatLngs = [];
        const validStops = Array.isArray(stops) ? stops : [];

        validStops.forEach((stop, idx) => {
          if (!stop?.lat || !stop?.lng || !mapInstanceRef.current || isCancelled) return;
          const latLng = [stop.lat, stop.lng];
          stopLatLngs.push(latLng);

          const stopIcon = L.divIcon({
            className: "custom-stop-icon",
            html: `
              <div style="
                width: 24px;
                height: 24px;
                border-radius: 50%;
                background: #ffffff;
                border: 3px solid #173A5E;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 700;
                color: #173A5E;
              ">
                ${idx + 1}
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
            popupAnchor: [0, -12],
          });

          if (mapInstanceRef.current && !isCancelled) {
            const marker = L.marker(latLng, { icon: stopIcon })
              .bindPopup(`
                <div style="font-family: var(--font-family); padding: 4px;">
                  <strong style="font-size: 14px; color: #111c2d;">${stop.name}</strong>
                  <div style="font-size: 12px; color: #73777f; margin-top: 2px;">Stop #${idx + 1}</div>
                </div>
              `);

            marker.addTo(mapInstanceRef.current);
            markersRef.current.stops[stop.id || idx] = marker;
          }
        });

        // Draw Route Polyline
        if (polylineRef.current) {
          try { polylineRef.current.remove(); } catch (e) { /* ignore */ }
          polylineRef.current = null;
        }

        const pointsToDraw = routeCoordinates || (stopLatLngs.length > 1 ? stopLatLngs : null);
        if (pointsToDraw && pointsToDraw.length > 1 && mapInstanceRef.current && !isCancelled) {
          polylineRef.current = L.polyline(pointsToDraw, {
            color: "#2E74B5",
            weight: 4,
            opacity: 0.85,
            dashArray: "8, 6",
            lineJoin: "round",
          }).addTo(mapInstanceRef.current);
        }
      } catch (err) {
        console.error("[BusMap] Stop/Route update error:", err);
      }
    }

    updateStopsAndRoute();

    return () => {
      isCancelled = true;
    };
  }, [isMapReady, stops, routeCoordinates]);

  // ── Update buses markers ───────────────────────────────────────────────────
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current) return;

    let isCancelled = false;

    async function updateBuses() {
      try {
        const L = leafletRef.current || (await import("leaflet")).default;
        leafletRef.current = L;

        if (isCancelled || !mapInstanceRef.current) return;
        const map = mapInstanceRef.current;

        const busList = Array.isArray(buses) ? buses : buses ? [buses] : [];
        const currentBusIds = new Set(busList.map((b) => b.id));

        // Remove stale markers
        if (markersRef.current.buses) {
          Object.keys(markersRef.current.buses).forEach((id) => {
            if (!currentBusIds.has(id)) {
              try { markersRef.current.buses[id].remove(); } catch (e) { /* ignore */ }
              delete markersRef.current.buses[id];
            }
          });
        }

        // Add or update bus markers
        busList.forEach((bus) => {
          if (!bus?.position?.lat || !bus?.position?.lng || !mapInstanceRef.current || isCancelled) return;
          const latLng = [bus.position.lat, bus.position.lng];
          const isSelected = bus.id === selectedBusId;

          const isPanic = Boolean(bus.panic);
          const statusColor = isPanic
            ? "#EF4444"
            : bus.status === "active"
            ? "#22C55E"
            : bus.status === "delayed"
            ? "#F59E0B"
            : bus.status === "at_stop"
            ? "#2E74B5"
            : "#73777F";

          const busIcon = L.divIcon({
            className: "custom-bus-icon",
            html: `
              <div style="
                position: relative;
                width: ${isSelected || isPanic ? "44px" : "36px"};
                height: ${isSelected || isPanic ? "44px" : "36px"};
                background-color: ${isPanic ? "#DC2626" : "#173A5E"};
                border: 3px solid ${isPanic ? "#FF0000" : isSelected ? "#F28C18" : statusColor};
                border-radius: 50%;
                box-shadow: ${isPanic ? "0 0 16px 4px rgba(239, 68, 68, 0.85)" : "0 4px 12px rgba(0, 0, 0, 0.35)"};
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                transition: transform 0.2s ease, border-color 0.3s ease;
              ">
                <svg width="${isSelected || isPanic ? "20" : "16"}" height="${isSelected || isPanic ? "20" : "16"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.3.5-.1 1.2.4 1.5.2.1.5.2.7.2H5v3c0 .6.4 1 1 1h2" />
                  <circle cx="7" cy="17" r="2" />
                  <path d="M9 17h6" />
                  <circle cx="17" cy="17" r="2" />
                </svg>
                <div style="
                  position: absolute;
                  bottom: -18px;
                  left: 50%;
                  transform: translateX(-50%);
                  background: ${isPanic ? "#B91C1C" : "#173A5E"};
                  color: #ffffff;
                  padding: 1px 6px;
                  border-radius: 4px;
                  font-size: 10px;
                  font-weight: 700;
                  white-space: nowrap;
                  border: 1px solid ${isPanic ? "#FF8888" : "rgba(255,255,255,0.2)"};
                ">
                  ${bus.busNumber}${isPanic ? " 🚨 PANIC" : ""}
                </div>
              </div>
            `,
            iconSize: isSelected || isPanic ? [44, 44] : [36, 36],
            iconAnchor: isSelected || isPanic ? [22, 22] : [18, 18],
            popupAnchor: [0, -20],
          });

          const iconKey = `${isSelected}-${isPanic}-${statusColor}-${bus.busNumber}`;

          if (markersRef.current.buses[bus.id]) {
            // Update existing marker position
            const marker = markersRef.current.buses[bus.id];
            marker.setLatLng(latLng);
            if (marker._iconKey !== iconKey) {
              marker.setIcon(busIcon);
              marker._iconKey = iconKey;
            }
          } else if (mapInstanceRef.current && !isCancelled) {
            // Create new marker
            const marker = L.marker(latLng, { icon: busIcon })
              .bindPopup(`
                <div style="font-family: var(--font-family); min-width: 180px; padding: 4px;">
                  ${isPanic ? `<div style="background: #fee2e2; color: #b91c1c; border: 1px solid #ef4444; border-radius: 4px; padding: 4px 6px; font-weight: 700; font-size: 11px; margin-bottom: 6px; text-align: center;">🚨 EMERGENCY PANIC ACTIVE</div>` : ""}
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                    <strong style="font-size: 15px; color: #111c2d;">${bus.busNumber}</strong>
                    <span style="font-size: 11px; padding: 2px 6px; border-radius: 9999px; background: ${statusColor}22; color: ${statusColor}; font-weight: 700; text-transform: uppercase;">
                      ${isPanic ? "PANIC" : bus.status}
                    </span>
                  </div>
                    <div style="font-size: 12px; color: #43474e; margin-bottom: 4px;">
                      Occupancy: <strong style="text-transform: uppercase;">${getOccupancyStatus(bus.occupancyPercentage || 0).label}</strong>
                    </div>
                  <div style="font-size: 12px; color: #43474e; margin-bottom: 8px;">
                    Speed: <strong>${bus.speed || 0} km/h</strong>
                  </div>
                </div>
              `);

            marker.on("click", () => {
              onBusSelect?.(bus);
            });

            marker.addTo(mapInstanceRef.current);
            marker._iconKey = iconKey;
            markersRef.current.buses[bus.id] = marker;
          }

          // Center on selected bus
          if (isSelected && mapInstanceRef.current && !isCancelled) {
            try {
              mapInstanceRef.current.panTo(latLng, { animate: true, duration: 0.8 });
            } catch (e) {
              /* ignore */
            }
          }
        });
      } catch (err) {
        console.error("[BusMap] Bus marker update error:", err);
      }
    }

    updateBuses();

    return () => {
      isCancelled = true;
    };
  }, [isMapReady, buses, selectedBusId, onBusSelect]);

  // ── Recenter map function ──────────────────────────────────────────────────
  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    try {
      if (selectedBusId && markersRef.current.buses[selectedBusId]) {
        mapInstanceRef.current.panTo(markersRef.current.buses[selectedBusId].getLatLng(), { animate: true });
      } else {
        mapInstanceRef.current.setView(center, zoom, { animate: true });
      }
    } catch (e) {
      console.warn("[BusMap] Recenter warning:", e);
    }
  };

  return (
    <div className={`${styles.mapWrapper} ${className}`} style={{ height }}>
      <div ref={mapContainerRef} className={styles.mapContainer} />

      {/* Floating Map Overlay Controls */}
      <div className={styles.mapControls}>
        <button
          className={styles.controlBtn}
          onClick={handleRecenter}
          title="Recenter Map"
          aria-label="Recenter Map"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>

      {/* Live Radar Badge */}
      <div className={styles.radarBadge}>
        <span className={styles.radarDot} />
        <span>OpenStreetMap Live GPS</span>
      </div>
    </div>
  );
}
