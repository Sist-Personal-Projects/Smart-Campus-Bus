"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useGeolocation } from "@/hooks/useGeolocation";
import { getOccupancyStatus } from "@/lib/occupancy";
import styles from "./BusSearch.module.css";

export default function BusSearch({
  placeholder = "Search by bus (e.g. CB-01), route, or campus stop...",
  className = "",
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ buses: [], routes: [], stops: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [nearbyMessage, setNearbyMessage] = useState(null);
  const containerRef = useRef(null);

  const { position, getLocation, isLoading: isLocating } = useGeolocation();

  // Query search API
  useEffect(() => {
    if (!query.trim()) {
      setResults({ buses: [], routes: [], stops: [] });
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/buses/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults({
            buses: data.buses || [],
            routes: data.routes || [],
            stops: data.stops || [],
          });
          setIsOpen(true);
        }
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle GPS Nearest Stop Click
  const handleFindNearest = async () => {
    try {
      const pos = await getLocation();
      if (pos?.lat && pos?.lng) {
        const res = await fetch(`/api/stops/nearby?lat=${pos.lat}&lng=${pos.lng}`);
        if (res.ok) {
          const data = await res.json();
          const nearest = data.nearest || (data.stops && data.stops[0]);
          if (nearest) {
            setNearbyMessage(`Nearest stop: ${nearest.name} (~${nearest.distanceMeters || 120}m away)`);
            setQuery(nearest.name);
          }
        }
      }
    } catch (err) {
      console.error("GPS Nearby search error:", err);
    }
  };

  const totalResults = results.buses.length + results.routes.length + results.stops.length;

  return (
    <div className={`${styles.searchContainer} ${className}`} ref={containerRef}>
      <div className={styles.inputWrapper}>
        <div className={styles.searchIcon}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        <input
          type="text"
          className={styles.input}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (totalResults > 0) setIsOpen(true);
          }}
        />

        {query && (
          <button className={styles.clearBtn} onClick={() => setQuery("")} aria-label="Clear search">
            ✕
          </button>
        )}

        <button
          type="button"
          className={styles.gpsBtn}
          onClick={handleFindNearest}
          disabled={isLocating}
          title="Find nearest campus stop using GPS"
        >
          {isLocating ? (
            <span className={styles.gpsSpinner} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
          )}
          <span className={styles.gpsBtnText}>Nearby Stop</span>
        </button>
      </div>

      {nearbyMessage && (
        <div className={styles.nearbyBanner}>
          <span>📍 {nearbyMessage}</span>
          <button onClick={() => setNearbyMessage(null)}>✕</button>
        </div>
      )}

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className={styles.dropdown}>
          {totalResults === 0 ? (
            <div className={styles.noResults}>
              {isSearching ? "Searching campus network..." : `No results found for "${query}"`}
            </div>
          ) : (
            <>
              {/* Bus Results */}
              {results.buses.length > 0 && (
                <div className={styles.group}>
                  <div className={styles.groupHeader}>Campus Buses</div>
                  {results.buses.map((bus) => (
                    <div
                      key={bus.id}
                      className={styles.resultItem}
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/track/${bus.id}`);
                      }}
                    >
                      <div className={styles.itemIcon}>🚌</div>
                      <div className={styles.itemInfo}>
                        <div className={styles.itemTitle}>{bus.busNumber} ({bus.vehicleNumber})</div>
                        <div className={styles.itemSub}>Occupancy: {getOccupancyStatus(bus.occupancyPercentage || 0).label.toUpperCase()} • Status: {bus.status}</div>
                      </div>
                      <span className={styles.itemAction}>Track Live →</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Route Results */}
              {results.routes.length > 0 && (
                <div className={styles.group}>
                  <div className={styles.groupHeader}>Campus Routes</div>
                  {results.routes.map((route) => (
                    <div
                      key={route.id}
                      className={styles.resultItem}
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/routes`);
                      }}
                    >
                      <div className={styles.itemIcon}>🛣️</div>
                      <div className={styles.itemInfo}>
                        <div className={styles.itemTitle}>{route.name}</div>
                        <div className={styles.itemSub}>{route.startPoint} ⇄ {route.endPoint} • {route.estimatedDuration}</div>
                      </div>
                      <span className={styles.itemAction}>View Timetable →</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Stop Results */}
              {results.stops.length > 0 && (
                <div className={styles.group}>
                  <div className={styles.groupHeader}>Campus Stops</div>
                  {results.stops.map((stop) => (
                    <div
                      key={stop.id}
                      className={styles.resultItem}
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/routes`);
                      }}
                    >
                      <div className={styles.itemIcon}>🚏</div>
                      <div className={styles.itemInfo}>
                        <div className={styles.itemTitle}>{stop.name}</div>
                        <div className={styles.itemSub}>Served by {stop.routeIds?.length || 1} routes</div>
                      </div>
                      <span className={styles.itemAction}>Show Routes →</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
