"use client";

import { useState, useEffect } from "react";
import Table from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

export default function AdminAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    priority: "warning",
    busId: "",
    routeId: "",
  });

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [alertToDelete, setAlertToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchAlertsData = async () => {
    try {
      const [alertRes, busRes, routeRes] = await Promise.all([
        fetch("/api/alerts"),
        fetch("/api/buses"),
        fetch("/api/routes"),
      ]);
      if (alertRes.ok) {
        const data = await alertRes.json();
        setAlerts(data.alerts || []);
      }
      if (busRes.ok) {
        const data = await busRes.json();
        setBuses(data.buses || []);
      }
      if (routeRes.ok) {
        const data = await routeRes.json();
        setRoutes(data.routes || []);
      }
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    }
  };

  useEffect(() => {
    fetchAlertsData();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          busId: formData.busId || null,
          routeId: formData.routeId || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to broadcast alert");

      setModalOpen(false);
      setFormData({
        title: "",
        message: "",
        priority: "warning",
        busId: "",
        routeId: "",
      });
      await fetchAlertsData();
    } catch (err) {
      alert(err.message || "Failed to broadcast alert");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromptDelete = (alert) => {
    setAlertToDelete(alert);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!alertToDelete) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/alerts/${alertToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete alert");

      setDeleteModalOpen(false);
      setAlertToDelete(null);
      await fetchAlertsData();
    } catch (err) {
      alert(err.message || "Failed to delete alert");
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Alert Title / Advisory",
      render: (val, row) => (
        <div>
          <strong style={{ fontSize: "14px" }}>{val}</strong>
          <div style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>
            {row.message}
          </div>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Severity",
      render: (val) => (
        <Badge
          variant={val === "critical" ? "danger" : val === "warning" ? "delayed" : "primary"}
          size="sm"
        >
          {val}
        </Badge>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      render: (val) => (
        <Badge variant={val ? "available" : "inactive"} size="sm" dot>
          {val ? "Broadcasting" : "Archived"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (_, row) => (
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <Button variant="danger" size="sm" onClick={() => handlePromptDelete(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Service Alerts & Broadcast Hub</h1>
          <p className="admin-page-subtitle">
            Publish real-time service advisories, delay notifications, and emergency road diversions
          </p>
        </div>

        <Button variant="primary" onClick={() => setModalOpen(true)}>
          + Broadcast New Advisory
        </Button>
      </div>

      <Table columns={columns} data={alerts} keyField="id" />

      {/* Broadcast Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Broadcast Service Alert"
        subtitle="This message will immediately appear on all student tracking interfaces"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleBroadcast} isLoading={isSaving}>
              Publish Broadcast →
            </Button>
          </>
        }
      >
        <form onSubmit={handleBroadcast} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Input
            label="Advisory Headline"
            placeholder="e.g. Route 2 Temporary Diverted via Main Gate"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />

          <Input
            as="select"
            label="Severity / Priority Level"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
          >
            <option value="critical">Critical (Red Banner - Urgent Emergency)</option>
            <option value="warning">Warning (Amber - Delays & Traffic)</option>
            <option value="informational">Informational (Blue - Maintenance / Schedules)</option>
          </Input>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input
              as="select"
              label="Impacted Bus (Optional)"
              value={formData.busId}
              onChange={(e) => setFormData({ ...formData, busId: e.target.value })}
            >
              <option value="">-- All Fleet --</option>
              {buses.map((b) => (
                <option key={b.id} value={b.id}>{b.busNumber}</option>
              ))}
            </Input>

            <Input
              as="select"
              label="Impacted Route (Optional)"
              value={formData.routeId}
              onChange={(e) => setFormData({ ...formData, routeId: e.target.value })}
            >
              <option value="">-- All Lines --</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </Input>
          </div>

          <Input
            as="textarea"
            label="Detailed Notice Message"
            placeholder="Provide clear guidance for students (e.g. Expected delay is ~15 minutes, please board Route 1 instead)..."
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            required
          />
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Alert Deletion"
        subtitle="Are you sure you want to delete this broadcast notice?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSaving}>
              Permanently Delete Alert
            </Button>
          </>
        }
      >
        <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", lineHeight: "1.5" }}>
          This will permanently delete <strong>{alertToDelete?.title}</strong> and remove it from public student banners.
        </p>
      </Modal>
    </div>
  );
}
