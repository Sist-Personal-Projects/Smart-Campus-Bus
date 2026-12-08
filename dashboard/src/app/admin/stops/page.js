"use client";

import { useState, useEffect } from "react";
import Table from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import BusMap from "@/components/tracking/BusMap";

export default function AdminStopsPage() {
  const [stops, setStops] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStop, setEditingStop] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    lat: 12.9735,
    lng: 77.5965,
  });

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [stopToDelete, setStopToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchStops = async () => {
    try {
      const res = await fetch("/api/stops");
      if (res.ok) {
        const data = await res.json();
        setStops(data.stops || []);
      }
    } catch (err) {
      console.error("Failed to fetch stops:", err);
    }
  };

  useEffect(() => {
    fetchStops();
  }, []);

  const handleCreate = () => {
    setEditingStop(null);
    setFormData({
      name: "",
      lat: 12.9735,
      lng: 77.5965,
    });
    setModalOpen(true);
  };

  const handleEdit = (stop) => {
    setEditingStop(stop);
    setFormData({
      name: stop.name,
      lat: stop.lat,
      lng: stop.lng,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingStop) {
        // PUT
        const res = await fetch(`/api/stops/${editingStop.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error("Failed to update stop");
      } else {
        // POST
        const res = await fetch("/api/stops", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error("Failed to create stop");
      }

      setModalOpen(false);
      await fetchStops();
    } catch (err) {
      alert(err.message || "Failed to save stop");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromptDelete = (stop) => {
    setStopToDelete(stop);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!stopToDelete) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/stops/${stopToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete stop");

      setDeleteModalOpen(false);
      setStopToDelete(null);
      await fetchStops();
    } catch (err) {
      alert(err.message || "Failed to delete stop");
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Campus Stop Name",
      render: (val, row) => (
        <div>
          <strong style={{ fontSize: "14px" }}>{val}</strong>
          <div style={{ fontSize: "11px", color: "var(--color-outline)" }}>ID: {row.id}</div>
        </div>
      ),
    },
    {
      key: "lat",
      header: "Latitude",
      render: (val) => <span style={{ fontFamily: "monospace" }}>{val?.toFixed(4)}</span>,
    },
    {
      key: "lng",
      header: "Longitude",
      render: (val) => <span style={{ fontFamily: "monospace" }}>{val?.toFixed(4)}</span>,
    },
    {
      key: "routeIds",
      header: "Served Lines",
      render: (val) => <span>{val?.length || 1} routes</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (_, row) => (
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <Button variant="outline" size="sm" onClick={() => handleEdit(row)}>
            Edit
          </Button>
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
          <h1 className="admin-page-title">Stop Management & Coordinates</h1>
          <p className="admin-page-subtitle">
            Configure campus bus shelters, GPS pin geolocations, and line connections
          </p>
        </div>

        <Button variant="primary" onClick={handleCreate}>
          + Add New Campus Stop
        </Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>
        <Table columns={columns} data={stops} keyField="id" />

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700" }}>Campus Stops Map View</h3>
          <BusMap stops={stops} height="480px" />
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStop ? `Edit Stop: ${editingStop.name}` : "Create Campus Stop"}
        subtitle="Specify official stop title and GPS decimal coordinates"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={isSaving}>
              Save Stop
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Input
            label="Stop Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Nanotechnology Lab"
            required
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input
              type="number"
              step="0.0001"
              label="Latitude (Dec Degrees)"
              value={formData.lat}
              onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
              required
            />

            <Input
              type="number"
              step="0.0001"
              label="Longitude (Dec Degrees)"
              value={formData.lng}
              onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Stop Deletion"
        subtitle="Are you sure you want to delete this campus stop?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSaving}>
              Permanently Delete Stop
            </Button>
          </>
        }
      >
        <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", lineHeight: "1.5" }}>
          This will permanently delete <strong>{stopToDelete?.name}</strong> from the campus transit map and stop sequences.
        </p>
      </Modal>
    </div>
  );
}
