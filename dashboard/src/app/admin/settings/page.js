"use client";

import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    appName: "Smart Campus Bus",
    lowThreshold: 30,
    moderateThreshold: 60,
    highThreshold: 85,
    gpsUpdateIntervalSec: 5,
    fpgaSyncTimeoutMs: 250,
    enableMockSimulators: true,
    alertEmail: "transport-ops@example.invalid",
  });
  const [saved, setSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = await res.json();
          if (data.settings) {
            setSettings(data.settings);
          }
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3500);
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">System Settings & Occupancy Thresholds</h1>
          <p className="admin-page-subtitle">
            Configure telemetry polling frequencies, crowd categorization thresholds, and FPGA clock tolerances
          </p>
        </div>

        {saved && (
          <div style={{ color: "var(--color-status-available)", fontWeight: "700", fontSize: "14px" }}>
            ✓ Settings saved to backend database
          </div>
        )}
      </div>

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "780px" }}>
        <Card title="Occupancy Categorization Thresholds (%)">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
            <Input
              type="number"
              label="Low Occupancy Max (%)"
              value={settings.lowThreshold}
              onChange={(e) => setSettings({ ...settings, lowThreshold: parseInt(e.target.value) || 30 })}
              helperText="Seats Likely Available"
            />
            <Input
              type="number"
              label="Moderate Max (%)"
              value={settings.moderateThreshold}
              onChange={(e) => setSettings({ ...settings, moderateThreshold: parseInt(e.target.value) || 60 })}
              helperText="Some Seats Available"
            />
            <Input
              type="number"
              label="High Max (%)"
              value={settings.highThreshold}
              onChange={(e) => setSettings({ ...settings, highThreshold: parseInt(e.target.value) || 85 })}
              helperText="Crowded / Standing Only"
            />
          </div>
        </Card>

        <Card title="Hardware Telemetry & Sensor Frequencies">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input
              type="number"
              label="GPS Polling Interval (seconds)"
              value={settings.gpsUpdateIntervalSec}
              onChange={(e) => setSettings({ ...settings, gpsUpdateIntervalSec: parseInt(e.target.value) || 5 })}
              helperText="Frequency of live position broadcasts"
            />
            <Input
              type="number"
              label="FPGA Pulse Sync Window (ms)"
              value={settings.fpgaSyncTimeoutMs}
              onChange={(e) => setSettings({ ...settings, fpgaSyncTimeoutMs: parseInt(e.target.value) || 250 })}
              helperText="Maximum allowed skew between optical & clock triggers"
            />
          </div>
        </Card>

        <Card title="Administrative Notifications">
          <Input
            type="email"
            label="Transport Dispatch Alert Email"
            value={settings.alertEmail || ""}
            onChange={(e) => setSettings({ ...settings, alertEmail: e.target.value })}
            helperText="Emergency alerts and breakdown reports will be forwarded to this inbox."
          />
        </Card>

        <div>
          <Button type="submit" variant="primary" size="lg" isLoading={isSaving}>
            Save System Configurations
          </Button>
        </div>
      </form>
    </div>
  );
}
