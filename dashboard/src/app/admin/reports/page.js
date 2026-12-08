"use client";

import Card from "@/components/ui/Card";
import Table from "@/components/ui/Table";
import Button from "@/components/ui/Button";

export default function AdminReportsPage() {
  const hourlyData = [
    { hour: "07:00 – 08:00", count: 210, peak: "Normal", load: "42%" },
    { hour: "08:00 – 09:00", count: 580, peak: "🔴 Morning Rush", load: "89%" },
    { hour: "09:00 – 10:00", count: 490, peak: "🔴 Morning Rush", load: "78%" },
    { hour: "10:00 – 11:00", count: 230, peak: "Normal", load: "46%" },
    { hour: "11:00 – 12:00", count: 180, peak: "Normal", load: "36%" },
    { hour: "12:00 – 13:00", count: 340, peak: "🟡 Lunch Wave", load: "68%" },
    { hour: "13:00 – 14:00", count: 390, peak: "🟡 Lunch Wave", load: "72%" },
    { hour: "16:00 – 17:00", count: 520, peak: "🔴 Evening Departure", load: "84%" },
    { hour: "17:00 – 18:00", count: 610, peak: "🔴 Evening Departure", load: "92%" },
  ];

  const columns = [
    { key: "hour", header: "Time Window" },
    { key: "count", header: "Total Boardings" },
    { key: "peak", header: "Peak Classification" },
    { key: "load", header: "Avg Capacity Utilization" },
  ];

  const handleExportCsv = () => {
    alert("Exporting campus ridership telemetry report (CSV) for transport audit...");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Ridership Reports & Utilization Analytics</h1>
          <p className="admin-page-subtitle">
            Historical peak-hour crowd density, route efficiency metrics, and transport audit logs
          </p>
        </div>

        <Button variant="outline" onClick={handleExportCsv}>
          📥 Export CSV Audit Report
        </Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <Card title="Total Trips Run Today">
          <h2 style={{ fontSize: "28px", margin: "4px 0" }}>64 Completed</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Across 3 campus routes</p>
        </Card>
        <Card title="Total Passengers Transported">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-primary-blue)" }}>2,419 Students</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Edge camera & FPGA verified</p>
        </Card>
        <Card title="Avg Station Wait Time">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-status-available)" }}>4.8 Minutes</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Below 6.0 min target</p>
        </Card>
        <Card title="Fleet Efficiency">
          <h2 style={{ fontSize: "28px", margin: "4px 0", color: "var(--color-orange-accent)" }}>88.4%</h2>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>Optimum bus-to-corridor match</p>
        </Card>
      </div>

      <Table columns={columns} data={hourlyData} keyField="hour" />
    </div>
  );
}
