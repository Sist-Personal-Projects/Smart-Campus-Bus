"use client";

import { useState } from "react";
import Link from "next/link";
import Table from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { getOccupancyStatus } from "@/lib/occupancy";
import { BUS_STATUS_LABELS } from "@/lib/constants";
import styles from "./BusTable.module.css";

export default function BusTable({
  buses = [],
  routes = [],
  onEditBus,
  onDeleteBus,
  className = "",
}) {
  const [filterText, setFilterText] = useState("");

  const validBuses = Array.isArray(buses) ? buses : [];

  const filteredBuses = validBuses.filter(
    (b) =>
      b.busNumber?.toLowerCase().includes(filterText.toLowerCase()) ||
      b.vehicleNumber?.toLowerCase().includes(filterText.toLowerCase()) ||
      (b.status && b.status.toLowerCase().includes(filterText.toLowerCase()))
  );

  const getRouteInfo = (routeId) => {
    if (!routeId) return null;
    return routes.find((r) => r.id === routeId) || null;
  };

  const columns = [
    {
      key: "busNumber",
      header: "Bus / Fleet ID",
      render: (val, row) => (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <strong className={styles.busNumber}>{val}</strong>
            {row.panic && (
              <Badge variant="panic" size="sm" dot>
                🚨 PANIC
              </Badge>
            )}
          </div>
          <div className={styles.plate}>{row.vehicleNumber}</div>
        </div>
      ),
    },
    {
      key: "routeId",
      header: "Dedicated Route & Stops",
      render: (val, row) => {
        const route = getRouteInfo(val);
        if (route) {
          return (
            <div>
              <div style={{ fontWeight: "600", color: "var(--color-primary-blue)", fontSize: "13px" }}>
                🛣️ {route.name}
              </div>
              <div style={{ fontSize: "11px", color: "var(--color-on-surface-variant)", marginTop: "2px" }}>
                {route.startPoint} ⇄ {route.endPoint} • <strong>{route.stopIds?.length || route.totalStops || 0} stops</strong>
              </div>
            </div>
          );
        }
        return (
          <span className={styles.routeTag}>
            {row.routeName || (val ? val : "— Unassigned —")}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (val, row) => {
        if (row.panic) {
          return (
            <Badge variant="panic" size="sm" dot>
              🚨 EMERGENCY
            </Badge>
          );
        }
        const variant =
          val === "active" ? "active" : val === "delayed" ? "delayed" : val === "at_stop" ? "available" : "out_of_service";
        return (
          <Badge variant={variant} size="sm" dot>
            {BUS_STATUS_LABELS[val] || val}
          </Badge>
        );
      },
    },
    {
      key: "occupancyPercentage",
      header: "Occupancy (AI/FPGA)",
      render: (val, row) => {
        const occ = getOccupancyStatus(val || 0);
        return (
          <div className={styles.occCell}>
            <div className={styles.occBarBg}>
              <div
                className={styles.occBarFill}
                style={{ width: `${val || 0}%`, backgroundColor: occ.color }}
              />
            </div>
            <span className={styles.occText}>
              {val || 0}% ({row.passengerCount || 0}/{row.capacity || 50})
            </span>
          </div>
        );
      },
    },
    {
      key: "speed",
      header: "Speed",
      render: (val) => <span>{val || 0} km/h</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (_, row) => (
        <div className={styles.actionGroup}>
          <Link href={`/track/${row.id}`}>
            <Button variant="ghost" size="sm">
              Track ↗
            </Button>
          </Link>
          {onEditBus && (
            <Button variant="outline" size="sm" onClick={() => onEditBus(row)}>
              Edit
            </Button>
          )}
          {onDeleteBus && (
            <Button variant="danger" size="sm" onClick={() => onDeleteBus(row)}>
              Delete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h3 className={styles.title}>Fleet Directory & Telemetry</h3>
          <p className={styles.subtitle}>{filteredBuses.length} vehicles registered with dedicated routes</p>
        </div>

        <div className={styles.searchBox}>
          <input
            type="text"
            placeholder="Filter bus number or plate..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>

      <Table columns={columns} data={filteredBuses} keyField="id" />
    </div>
  );
}
