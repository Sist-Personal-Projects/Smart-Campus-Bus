"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import styles from "./NearbyBusMap.module.css";

/**
 * NearbyBusMap — Interactive Leaflet map with draggable search circle (Chalo-style).
 *
 * - User's real GPS marker stays at `userPosition`.
 * - The 1 km radius circle moves smoothly with the map center while dragging.
 * - On `moveend` (or "Search This Area"), calls `onSearchCenterChange` with the new center.
 * - Clicking any bus marker opens a popup and shows a prominent "Track Bus" panel.
 * - Provides a "Use My Location" button to return the circle to the user's GPS.
 */
export default function NearbyBusMap({
  userPosition,
  searchCenter,
  nearbyBuses = [],
  radiusMetres = 1000,
  isSearching = false,
  onSearchCenterChange,
  onUseMyLocation,
  onBusSelect,
  height = "480px",
  className = "",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const userMarkerRef = useRef(null);
  const searchMarkerRef = useRef(null);
  const radiusCircleRef = useRef(null);
  const busMarkersRef = useRef({});
  const leafletRef = useRef(null);
  const isDraggingRef = useRef(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [isMovedAway, setIsMovedAway] = useState(false);
  const [isMapMoving, setIsMapMoving] = useState(false);
  const [selectedBus, setSelectedBus] = useState(null);

  // Keep selectedBus data fresh when live SSE updates arrive
  useEffect(() => {
    if (selectedBus) {
      const fresh = nearbyBuses.find((b) => b.id === selectedBus.id);
      if (fresh) {
        setSelectedBus(fresh);
      }
    }
  }, [nearbyBuses, selectedBus]);

  // Helper to check if search center differs from real user GPS (> 20m)
  const checkIfMoved = useCallback((center, userPos) => {
    if (!center || !userPos) return false;
    const dLat = Math.abs(center.lat - userPos.lat);
    const dLng = Math.abs(center.lng - userPos.lng);
    return dLat > 0.00018 || dLng > 0.00018;
  }, []);

  // ── Initialize Leaflet Map ──────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let isCancelled = false;

    async function initMap() {
      try {
        const L = (await import("leaflet")).default;
        leafletRef.current = L;
        if (isCancelled || !mapContainerRef.current) return;

        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        } else if (mapContainerRef.current._leaflet_id) {
          delete mapContainerRef.current._leaflet_id;
        }

        const initialCenter = searchCenter || userPosition || { lat: 12.9735, lng: 77.5965 };

        const map = L.map(mapContainerRef.current, {
          center: [initialCenter.lat, initialCenter.lng],
          zoom: 15,
          zoomControl: false,
          attributionControl: true,
          dragging: true,
          touchZoom: true,
          scrollWheelZoom: true,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 20,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        L.control.zoom({ position: "topright" }).addTo(map);

        // ── Smooth Circle Movement on Drag / Move ──
        map.on("movestart", () => {
          isDraggingRef.current = true;
          setIsMapMoving(true);
        });

        map.on("move", () => {
          const center = map.getCenter();
          const latLng = [center.lat, center.lng];

          // Move the 1km radius circle smoothly with the map center
          if (radiusCircleRef.current) {
            radiusCircleRef.current.setLatLng(latLng);
          }

          // Move the search location marker smoothly
          if (searchMarkerRef.current) {
            searchMarkerRef.current.setLatLng(latLng);
          }
        });

        map.on("moveend", () => {
          isDraggingRef.current = false;
          setIsMapMoving(false);
          const center = map.getCenter();
          const newPos = { lat: center.lat, lng: center.lng };

          onSearchCenterChange?.(newPos);
        });

        if (!isCancelled) {
          mapInstanceRef.current = map;
          setIsMapReady(true);
        } else {
          map.remove();
        }
      } catch (err) {
        console.error("[NearbyBusMap] Init error:", err);
      }
    }

    initMap();

    return () => {
      isCancelled = true;
      setIsMapReady(false);
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (e) { /* ignore */ }
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // ── Sync Map Center when searchCenter changes externally ──
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !searchCenter) return;

    const map = mapInstanceRef.current;
    const currentCenter = map.getCenter();
    const targetLatLng = [searchCenter.lat, searchCenter.lng];

    const dLat = Math.abs(currentCenter.lat - searchCenter.lat);
    const dLng = Math.abs(currentCenter.lng - searchCenter.lng);

    if (dLat > 0.00005 || dLng > 0.00005) {
      map.panTo(targetLatLng, { animate: true, duration: 0.6 });
    }

    if (radiusCircleRef.current) {
      radiusCircleRef.current.setLatLng(targetLatLng);
    }

    setIsMovedAway(checkIfMoved(searchCenter, userPosition));
  }, [isMapReady, searchCenter, userPosition, checkIfMoved]);

  // ── Real User Marker (Pulsing Blue Dot) — Always stays at user's actual GPS ──
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !userPosition) return;

    let isCancelled = false;

    async function updateUserMarker() {
      try {
        const L = (await import("leaflet")).default;
        if (isCancelled || !mapInstanceRef.current) return;

        const latLng = [userPosition.lat, userPosition.lng];

        const userIcon = L.divIcon({
          className: "custom-user-icon",
          html: `
            <div style="
              position: relative;
              width: 24px;
              height: 24px;
              cursor: pointer;
            ">
              <div style="
                position: absolute;
                inset: -6px;
                border-radius: 50%;
                background: rgba(37, 99, 235, 0.25);
                animation: userPulse 2s ease-in-out infinite;
              "></div>
              <div style="
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: #2563EB;
                border: 3px solid #ffffff;
                box-shadow: 0 2px 8px rgba(37, 99, 235, 0.6);
              "></div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng(latLng);
          userMarkerRef.current.setIcon(userIcon);
        } else {
          userMarkerRef.current = L.marker(latLng, {
            icon: userIcon,
            zIndexOffset: 900,
          })
            .bindPopup(`
              <div style="font-family: var(--font-family); padding: 4px; text-align: center;">
                <strong style="color: #2563EB; font-size: 13px;">📍 Your Current Location</strong>
                <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Real-time GPS Fix</div>
              </div>
            `)
            .addTo(mapInstanceRef.current);
        }
      } catch (err) {
        console.error("[NearbyBusMap] User marker error:", err);
      }
    }

    updateUserMarker();

    return () => { isCancelled = true; };
  }, [isMapReady, userPosition]);

  // ── 1 km Radius Circle & Search Center Pin ───────────────────────────────────
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current) return;

    let isCancelled = false;

    async function updateCircleAndSearchMarker() {
      try {
        const L = (await import("leaflet")).default;
        if (isCancelled || !mapInstanceRef.current) return;

        const centerPos = searchCenter || userPosition;
        if (!centerPos) return;

        const latLng = [centerPos.lat, centerPos.lng];
        const isMoved = checkIfMoved(centerPos, userPosition);

        // 1km radius circle
        if (radiusCircleRef.current) {
          radiusCircleRef.current.setLatLng(latLng);
          radiusCircleRef.current.setRadius(radiusMetres);
          radiusCircleRef.current.setStyle({
            color: isMoved ? "#F28C18" : "#2563EB",
            fillColor: isMoved ? "#F28C18" : "#2563EB",
          });
        } else {
          radiusCircleRef.current = L.circle(latLng, {
            radius: radiusMetres,
            color: isMoved ? "#F28C18" : "#2563EB",
            weight: 2,
            opacity: 0.75,
            fillColor: isMoved ? "#F28C18" : "#2563EB",
            fillOpacity: 0.08,
            dashArray: "6, 4",
          }).addTo(mapInstanceRef.current);
        }

        // Search Center Marker (Visible when moved away from user)
        if (isMoved) {
          const searchIcon = L.divIcon({
            className: "custom-search-center-icon",
            html: `
              <div style="
                display: flex;
                flex-direction: column;
                align-items: center;
                transform: translate(-50%, -100%);
              ">
                <div style="
                  background: #173A5E;
                  color: #ffffff;
                  border: 1px solid #F28C18;
                  padding: 2px 8px;
                  border-radius: 12px;
                  font-size: 10px;
                  font-weight: 700;
                  white-space: nowrap;
                  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  margin-bottom: 2px;
                  display: flex;
                  align-items: center;
                  gap: 4px;
                ">
                  <span style="color: #F28C18;">📍</span> Search Location
                </div>
                <div style="
                  width: 14px;
                  height: 14px;
                  border-radius: 50%;
                  background: #F28C18;
                  border: 2px solid #ffffff;
                  box-shadow: 0 2px 6px rgba(242, 140, 24, 0.6);
                "></div>
              </div>
            `,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          });

          if (searchMarkerRef.current) {
            searchMarkerRef.current.setLatLng(latLng);
            searchMarkerRef.current.setIcon(searchIcon);
          } else {
            searchMarkerRef.current = L.marker(latLng, {
              icon: searchIcon,
              zIndexOffset: 950,
              interactive: false,
            }).addTo(mapInstanceRef.current);
          }
        } else {
          if (searchMarkerRef.current) {
            try { searchMarkerRef.current.remove(); } catch (e) { /* ignore */ }
            searchMarkerRef.current = null;
          }
        }
      } catch (err) {
        console.error("[NearbyBusMap] Circle update error:", err);
      }
    }

    updateCircleAndSearchMarker();

    return () => { isCancelled = true; };
  }, [isMapReady, searchCenter, userPosition, radiusMetres, checkIfMoved]);

  // ── Bus Markers within the Search Circle ────────────────────────────────────
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current) return;

    let isCancelled = false;

    async function updateBusMarkers() {
      try {
        const L = leafletRef.current || (await import("leaflet")).default;
        leafletRef.current = L;
        if (isCancelled || !mapInstanceRef.current) return;

        const currentBusIds = new Set(nearbyBuses.map((b) => b.id));

        // Remove stale markers
        Object.keys(busMarkersRef.current).forEach((id) => {
          if (!currentBusIds.has(id)) {
            try { busMarkersRef.current[id].remove(); } catch (e) { /* ignore */ }
            delete busMarkersRef.current[id];
          }
        });

        // Add or update bus markers
        nearbyBuses.forEach((bus) => {
          if (!bus.position?.lat || !bus.position?.lng) return;

          const latLng = [bus.position.lat, bus.position.lng];
          const isCurrentSelected = selectedBus?.id === bus.id;

          const statusColor =
            bus.status === "active" ? "#22C55E" :
            bus.status === "delayed" ? "#F59E0B" :
            bus.status === "at_stop" ? "#2E74B5" : "#73777F";

          const busIcon = L.divIcon({
            className: "custom-bus-icon",
            html: `
              <div style="
                position: relative;
                width: ${isCurrentSelected ? "44px" : "38px"};
                height: ${isCurrentSelected ? "44px" : "38px"};
                background-color: #173A5E;
                border: 3px solid ${isCurrentSelected ? "#F28C18" : statusColor};
                border-radius: 50%;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                cursor: pointer;
                transition: transform 0.2s ease, border-color 0.2s ease;
                transform: ${isCurrentSelected ? "scale(1.15)" : "scale(1)"};
              ">
                <svg width="${isCurrentSelected ? "20" : "17"}" height="${isCurrentSelected ? "20" : "17"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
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
                  background: #173A5E;
                  color: #ffffff;
                  padding: 1px 6px;
                  border-radius: 4px;
                  font-size: 10px;
                  font-weight: 700;
                  white-space: nowrap;
                  border: 1px solid rgba(255,255,255,0.25);
                ">
                  ${bus.busNumber}
                </div>
              </div>
            `,
            iconSize: isCurrentSelected ? [44, 44] : [38, 38],
            iconAnchor: isCurrentSelected ? [22, 22] : [19, 19],
            popupAnchor: [0, -22],
          });

          // Popup content (privacy-safe: no exact passenger count)
          const popupHtml = `
            <div style="font-family: var(--font-family); min-width: 210px; padding: 6px;">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                <strong style="font-size: 16px; color: var(--color-on-surface); font-weight: 700;">Bus ${bus.busNumber}</strong>
                <span style="font-size: 10px; padding: 2px 8px; border-radius: 9999px; background: ${statusColor}22; color: ${statusColor}; font-weight: 700; text-transform: uppercase;">
                  ${bus.status}
                </span>
              </div>
              <div style="font-size: 12px; color: var(--color-on-surface-variant); margin-bottom: 3px;">
                🚐 <strong>${bus.vehicleNumber || "—"}</strong>
              </div>
              <div style="font-size: 12px; color: var(--color-on-surface-variant); margin-bottom: 3px;">
                🛣️ ${bus.routeName || "Campus Route"} · ${bus.direction || "forward"}
              </div>
              <div style="font-size: 12px; color: var(--color-on-surface-variant); margin-bottom: 3px;">
                📍 <strong>${bus.distanceMetres} m</strong> away
              </div>
              <div style="font-size: 12px; color: var(--color-on-surface-variant); margin-bottom: 3px;">
                👥 Occupancy: <strong>${bus.occupancyLabel}</strong>
              </div>
              <div style="font-size: 11px; color: var(--color-outline); margin-bottom: 10px;">
                Updated ${bus.lastUpdated ? new Date(bus.lastUpdated).toLocaleTimeString() : "just now"}
              </div>
              <a href="/track/${bus.id}" style="
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                width: 100%;
                padding: 8px 12px;
                background: #173A5E;
                color: #ffffff;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 700;
                text-decoration: none;
                box-shadow: 0 2px 6px rgba(23, 58, 94, 0.3);
                transition: background 0.15s ease;
              " onmouseover="this.style.background='#2563EB'" onmouseout="this.style.background='#173A5E'">
                🚌 Track Bus Live →
              </a>
            </div>
          `;

          const iconKey = `${isCurrentSelected}-${statusColor}-${bus.busNumber}`;

          if (busMarkersRef.current[bus.id]) {
            const marker = busMarkersRef.current[bus.id];
            marker.setLatLng(latLng);
            if (marker._iconKey !== iconKey) {
              marker.setIcon(busIcon);
              marker._iconKey = iconKey;
              marker.setPopupContent(popupHtml);
            }
          } else if (mapInstanceRef.current && !isCancelled) {
            const marker = L.marker(latLng, { icon: busIcon })
              .bindPopup(popupHtml)
              .on("click", (e) => {
                marker.openPopup();
                setSelectedBus(bus);
                onBusSelect?.(bus);
              });

            marker._iconKey = iconKey;
            marker.addTo(mapInstanceRef.current);
            busMarkersRef.current[bus.id] = marker;
          }
        });
      } catch (err) {
        console.error("[NearbyBusMap] Bus marker error:", err);
      }
    }

    updateBusMarkers();

    return () => { isCancelled = true; };
  }, [isMapReady, nearbyBuses, selectedBus, onBusSelect]);

  // ── Actions ──
  const handleUseMyLocationClick = () => {
    if (!userPosition || !mapInstanceRef.current) return;
    mapInstanceRef.current.setView([userPosition.lat, userPosition.lng], 15, { animate: true });
    onUseMyLocation?.();
  };

  const handleSearchThisAreaClick = () => {
    if (!mapInstanceRef.current) return;
    const center = mapInstanceRef.current.getCenter();
    onSearchCenterChange?.({ lat: center.lat, lng: center.lng });
  };

  return (
    <div className={`${styles.mapWrapper} ${className}`} style={{ height }}>
      <div ref={mapContainerRef} className={styles.mapContainer} />

      {/* Floating Center Search This Area Banner (when moved) */}
      <div className={styles.searchThisAreaWrapper}>
        {isSearching || isMapMoving ? (
          <div className={styles.searchingPill}>
            <span className={styles.searchingSpinner} />
            <span>Searching this area…</span>
          </div>
        ) : isMovedAway ? (
          <button
            type="button"
            className={styles.searchThisAreaBtn}
            onClick={handleSearchThisAreaClick}
          >
            <span>🔍 Search This Area</span>
          </button>
        ) : null}
      </div>

      {/* Selected Bus Floating Quick Action Card (Shown when a bus is clicked) */}
      {selectedBus && (
        <div className={styles.selectedBusCard}>
          <button
            type="button"
            className={styles.closeSelectedBtn}
            onClick={() => setSelectedBus(null)}
            aria-label="Close bus details"
          >
            ✕
          </button>
          <div className={styles.selectedBusInfo}>
            <div className={styles.selectedBusHeader}>
              <div className={styles.selectedBusNumberWrap}>
                <span className={styles.selectedBusNumber}>Bus {selectedBus.busNumber}</span>
                <span className={styles.selectedPlate}>{selectedBus.vehicleNumber}</span>
              </div>
              <Badge
                variant={
                  selectedBus.status === "active" ? "active" :
                  selectedBus.status === "delayed" ? "delayed" :
                  selectedBus.status === "at_stop" ? "available" : "neutral"
                }
                size="sm"
                dot
              >
                {selectedBus.status}
              </Badge>
            </div>

            <div className={styles.selectedRouteLine}>
              <span>🛣️ {selectedBus.routeName || "Campus Line"}</span>
              <span className={styles.selectedDistanceBadge}>📍 {selectedBus.distanceMetres} m away</span>
            </div>

            <div className={styles.selectedOccupancyLine}>
              <Badge variant={selectedBus.occupancyVariant || "neutral"} size="sm">
                👥 {selectedBus.occupancyLabel}
              </Badge>
            </div>
          </div>

          <div className={styles.selectedBusAction}>
            <Link href={`/track/${selectedBus.id}`} className={styles.trackLink}>
              <Button variant="primary" size="md" fullWidth>
                🚌 Track Bus →
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Floating Map Controls */}
      <div className={styles.mapControls}>
        {/* Use My Location Button */}
        <button
          type="button"
          className={`${styles.controlBtn} ${styles.myLocationBtn} ${!isMovedAway ? styles.myLocationActive : ""}`}
          onClick={handleUseMyLocationClick}
          title="Use My Location (Return circle to GPS)"
          aria-label="Use My Location"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <line x1="12" y1="2" x2="12" y2="5" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="2" y1="12" x2="5" y2="12" />
            <line x1="19" y1="12" x2="22" y2="12" />
          </svg>
          <span className={styles.btnLabel}>Use My Location</span>
        </button>
      </div>

      {/* Mode / Radar Badge */}
      <div className={`${styles.radarBadge} ${isMovedAway ? styles.customAreaBadge : ""}`}>
        <span className={styles.radarDot} />
        <span>{isMovedAway ? "Custom Search Area · 1 km Radius" : "Your Location · 1 km Radius"}</span>
      </div>

      {/* Drag instruction helper for user */}
      {!selectedBus && (
        <div className={styles.dragHint}>
          <span>Tap any bus marker for live tracking · Drag map to move search circle</span>
        </div>
      )}
    </div>
  );
}
