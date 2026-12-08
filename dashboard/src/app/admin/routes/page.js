"use client";

import { useState, useEffect } from "react";
import RouteEditor from "@/components/admin/RouteEditor";
import Table from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

export default function AdminRoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchRoutesAndStops = async () => {
    try {
      const [routeRes, stopRes] = await Promise.all([
        fetch("/api/routes"),
        fetch("/api/stops"),
      ]);
      if (routeRes.ok) {
        const routeData = await routeRes.json();
        setRoutes(routeData.routes || []);
      }
      if (stopRes.ok) {
        const stopData = await stopRes.json();
        setStops(stopData.stops || []);
      }
    } catch (err) {
      console.error("Failed to fetch routes/stops:", err);
    }
  };

  useEffect(() => {
    fetchRoutesAndStops();
  }, []);

  const handleCreate = () => {
    setSelectedRoute(null);
    setEditorOpen(true);
  };

  const handleEdit = (route) => {
    setSelectedRoute(route);
    setEditorOpen(true);
  };

  const handleSaveRoute = async (savedRoute) => {
    setIsSaving(true);
    try {
      if (selectedRoute) {
        // PUT
        const res = await fetch(`/api/routes/${selectedRoute.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedRoute),
        });
        if (!res.ok) throw new Error("Failed to update route line");
      } else {
        // POST
        const res = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedRoute),
        });
        if (!res.ok) throw new Error("Failed to create route line");
      }

      setEditorOpen(false);
      await fetchRoutesAndStops();
    } catch (err) {
      alert(err.message || "Failed to save route");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromptDelete = (route) => {
    setRouteToDelete(route);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!routeToDelete) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/routes/${routeToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete route");

      setDeleteModalOpen(false);
      setRouteToDelete(null);
      await fetchRoutesAndStops();
    } catch (err) {
      alert(err.message || "Failed to delete route");
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Route Line",
      render: (val, row) => (
        <div>
          <strong style={{ fontSize: "14px" }}>{val}</strong>
          <div style={{ fontSize: "12px", color: "var(--color-on-surface-variant)" }}>
            {row.startPoint} ⇄ {row.endPoint}
          </div>
        </div>
      ),
    },
    {
      key: "operatingHours",
      header: "Schedule Hours",
    },
    {
      key: "estimatedDuration",
      header: "Loop Time",
    },
    {
      key: "totalStops",
      header: "Stops",
      render: (val) => <span>{val} designated stops</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (val) => (
        <Badge variant={val === "active" ? "available" : "neutral"} size="sm">
          {val}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (_, row) => (
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <Button variant="outline" size="sm" onClick={() => handleEdit(row)}>
            Edit Route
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
          <h1 className="admin-page-title">Route Management</h1>
          <p className="admin-page-subtitle">
            Configure transit lines, stop sequences, operational hours, and bus allocations
          </p>
        </div>

        <Button variant="primary" onClick={handleCreate}>
          + Create New Route Line
        </Button>
      </div>

      <Table columns={columns} data={routes} keyField="id" />

      <RouteEditor
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        route={selectedRoute}
        allStops={stops}
        onSave={handleSaveRoute}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Route Deletion"
        subtitle="Are you sure you want to delete this campus route line?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSaving}>
              Permanently Delete Route
            </Button>
          </>
        }
      >
        <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", lineHeight: "1.5" }}>
          This will permanently delete <strong>{routeToDelete?.name} ({routeToDelete?.startPoint} ⇄ {routeToDelete?.endPoint})</strong> and clear all associated timetables and vehicle assignments.
        </p>
      </Modal>
    </div>
  );
}
