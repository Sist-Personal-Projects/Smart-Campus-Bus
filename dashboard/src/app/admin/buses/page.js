"use client";

import { useState, useEffect } from "react";
import BusTable from "@/components/admin/BusTable";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function AdminBusesPage() {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [routeMode, setRouteMode] = useState("existing"); // "existing" or "new"

  const [formData, setFormData] = useState({
    busNumber: "",
    vehicleNumber: "",
    capacity: 50,
    status: "active",
    routeId: "",
  });

  // Custom route fields when creating a dedicated route for the bus
  const [customRoute, setCustomRoute] = useState({
    name: "",
    startPoint: "",
    endPoint: "",
    operatingHours: "07:00 – 21:00",
    estimatedDuration: "20 mins",
    stopIds: [],
  });

  // Delete Confirmation Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [busToDelete, setBusToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchBusesRoutesStops = async () => {
    try {
      const [busRes, routeRes, stopRes] = await Promise.all([
        fetch("/api/buses"),
        fetch("/api/routes"),
        fetch("/api/stops"),
      ]);
      if (busRes.ok) {
        const busData = await busRes.json();
        setBuses(busData.buses || []);
      }
      if (routeRes.ok) {
        const routeData = await routeRes.json();
        setRoutes(routeData.routes || []);
      }
      if (stopRes.ok) {
        const stopData = await stopRes.json();
        setStops(stopData.stops || []);
      }
    } catch (err) {
      console.error("Failed to fetch buses/routes/stops:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBusesRoutesStops();
  }, []);

  const handleOpenAdd = () => {
    setEditingBus(null);
    setRouteMode("existing");
    const nextNum = buses.length + 1;
    const defaultRoute = routes[0]?.id || "";
    setFormData({
      busNumber: `CB-0${nextNum}`,
      vehicleNumber: `KA-01-EA-${1000 + nextNum}`,
      capacity: 50,
      status: "active",
      routeId: defaultRoute,
    });
    setCustomRoute({
      name: `Route ${nextNum}: Dedicated Line`,
      startPoint: "Main Gate",
      endPoint: "Library Circle",
      operatingHours: "07:00 – 21:00",
      estimatedDuration: "20 mins",
      stopIds: stops.slice(0, 4).map((s) => s.id),
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (bus) => {
    setEditingBus(bus);
    setRouteMode("existing");
    setFormData({
      busNumber: bus.busNumber,
      vehicleNumber: bus.vehicleNumber,
      capacity: bus.capacity,
      status: bus.status,
      routeId: bus.routeId || "",
    });
    const currentRoute = routes.find((r) => r.id === bus.routeId);
    setCustomRoute({
      name: currentRoute?.name || `Route for ${bus.busNumber}`,
      startPoint: currentRoute?.startPoint || "Main Gate",
      endPoint: currentRoute?.endPoint || "Library Circle",
      operatingHours: currentRoute?.operatingHours || "07:00 – 21:00",
      estimatedDuration: currentRoute?.estimatedDuration || "20 mins",
      stopIds: currentRoute?.stopIds ? [...currentRoute.stopIds] : [],
    });
    setModalOpen(true);
  };

  const toggleStopInCustomRoute = (stopId) => {
    setCustomRoute((prev) => {
      const exists = prev.stopIds.includes(stopId);
      const newStops = exists
        ? prev.stopIds.filter((id) => id !== stopId)
        : [...prev.stopIds, stopId];
      return { ...prev, stopIds: newStops };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      let finalRouteId = formData.routeId;

      // If user chose to create a new dedicated route for this bus
      if (routeMode === "new") {
        const createRouteRes = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: customRoute.name || `Dedicated Route: ${formData.busNumber}`,
            startPoint: customRoute.startPoint || "Main Gate",
            endPoint: customRoute.endPoint || "Hostel Complex",
            operatingHours: customRoute.operatingHours,
            estimatedDuration: customRoute.estimatedDuration,
            stopIds: customRoute.stopIds,
            status: "active",
          }),
        });

        if (!createRouteRes.ok) throw new Error("Failed to create dedicated route for bus");
        const createdRouteData = await createRouteRes.json();
        finalRouteId = createdRouteData.route.id;
      }

      if (editingBus) {
        // PUT update
        const res = await fetch(`/api/buses/${editingBus.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            routeId: finalRouteId,
          }),
        });
        if (!res.ok) throw new Error("Failed to update bus");
      } else {
        // POST new bus
        const res = await fetch("/api/buses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            routeId: finalRouteId,
            passengerCount: 0,
            occupancyPercentage: 0,
            speed: 0,
            heading: 0,
            position: { lat: 12.9735, lng: 77.5965 },
          }),
        });
        if (!res.ok) throw new Error("Failed to create bus");
      }

      setModalOpen(false);
      await fetchBusesRoutesStops();
    } catch (err) {
      alert(err.message || "Operation failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromptDelete = (bus) => {
    setBusToDelete(bus);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!busToDelete) return;
    setIsSaving(true);

    try {
      const res = await fetch(`/api/buses/${busToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete bus");

      setDeleteModalOpen(false);
      setBusToDelete(null);
      await fetchBusesRoutesStops();
    } catch (err) {
      alert(err.message || "Failed to delete vehicle");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Bus Fleet Management</h1>
          <p className="admin-page-subtitle">
            Configure vehicle fleet specifications, dedicated route lines, and distinct designated stops
          </p>
        </div>

        <Button variant="primary" onClick={handleOpenAdd}>
          + Register New Bus
        </Button>
      </div>

      <BusTable
        buses={buses}
        routes={routes}
        onEditBus={handleOpenEdit}
        onDeleteBus={handlePromptDelete}
      />

      {/* Add / Edit Bus Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBus ? `Edit Bus: ${editingBus.busNumber}` : "Register New Campus Bus"}
        subtitle="Configure vehicle parameters, dedicated transit line, and designated stops"
        maxWidth="680px"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={isSaving}>
              {editingBus ? "Save Changes" : "Register Vehicle & Route"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input
              label="Bus Identifier / Fleet Number"
              value={formData.busNumber}
              onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
              placeholder="CB-06"
              required
            />

            <Input
              label="Registration License Plate"
              value={formData.vehicleNumber}
              onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
              placeholder="KA-01-XY-1234"
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input
              type="number"
              label="Passenger Capacity (Seats)"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 50 })}
              required
            />

            <Input
              as="select"
              label="Operating Status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="active">Active (In Service)</option>
              <option value="at_stop">At Stop (Boarding)</option>
              <option value="delayed">Delayed (Traffic)</option>
              <option value="out_of_service">Out of Service (Depot)</option>
            </Input>
          </div>

          {/* Route Assignment Section */}
          <div style={{ borderTop: "1px solid var(--color-outline-variant)", paddingTop: "14px", marginTop: "4px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <label style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-on-surface)" }}>
                Dedicated Bus Route & Stops
              </label>

              <div style={{ display: "flex", gap: "8px" }}>
                <Button
                  type="button"
                  size="sm"
                  variant={routeMode === "existing" ? "primary" : "outline"}
                  onClick={() => setRouteMode("existing")}
                >
                  Existing Route
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={routeMode === "new" ? "primary" : "outline"}
                  onClick={() => setRouteMode("new")}
                >
                  + New Custom Route
                </Button>
              </div>
            </div>

            {routeMode === "existing" ? (
              <Input
                as="select"
                label="Select Route Line for this Bus"
                value={formData.routeId}
                onChange={(e) => setFormData({ ...formData, routeId: e.target.value })}
              >
                <option value="">-- No Route Assigned (Standby) --</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.startPoint} ⇄ {r.endPoint} • {r.stopIds?.length || r.totalStops || 0} stops)
                  </option>
                ))}
              </Input>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", backgroundColor: "var(--color-surface-container-low)", padding: "14px", borderRadius: "10px" }}>
                <Input
                  label="New Dedicated Route Name"
                  value={customRoute.name}
                  onChange={(e) => setCustomRoute({ ...customRoute, name: e.target.value })}
                  placeholder={`Route ${routes.length + 1}: Express Line`}
                  required
                />

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <Input
                    label="Origin / Start Terminal"
                    value={customRoute.startPoint}
                    onChange={(e) => setCustomRoute({ ...customRoute, startPoint: e.target.value })}
                    placeholder="e.g. South Gate"
                    required
                  />
                  <Input
                    label="Destination / End Terminal"
                    value={customRoute.endPoint}
                    onChange={(e) => setCustomRoute({ ...customRoute, endPoint: e.target.value })}
                    placeholder="e.g. Sports Complex"
                    required
                  />
                </div>

                {/* Stop Selection Checkboxes */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "var(--color-on-surface)", marginBottom: "6px", display: "block" }}>
                    Select Designated Stops for this Bus (In Order):
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "8px", maxHeight: "160px", overflowY: "auto", padding: "4px" }}>
                    {stops.map((stop) => {
                      const isSelected = customRoute.stopIds.includes(stop.id);
                      const orderIdx = customRoute.stopIds.indexOf(stop.id);
                      return (
                        <div
                          key={stop.id}
                          onClick={() => toggleStopInCustomRoute(stop.id)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "6px 10px",
                            borderRadius: "6px",
                            border: `1.5px solid ${isSelected ? "var(--color-primary-blue)" : "var(--color-outline-variant)"}`,
                            backgroundColor: isSelected ? "var(--color-primary-fixed)" : "var(--color-surface)",
                            cursor: "pointer",
                            fontSize: "12px",
                          }}
                        >
                          <span
                            style={{
                              width: "18px",
                              height: "18px",
                              borderRadius: "50%",
                              backgroundColor: isSelected ? "var(--color-primary-blue)" : "var(--color-outline-variant)",
                              color: isSelected ? "#fff" : "var(--color-on-surface-variant)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "10px",
                              fontWeight: "700",
                            }}
                          >
                            {isSelected ? orderIdx + 1 : "+"}
                          </span>
                          <span style={{ fontWeight: isSelected ? "600" : "normal" }}>{stop.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Vehicle Deletion"
        subtitle="Are you sure you want to remove this bus from the fleet?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSaving}>
              Permanently Delete Bus
            </Button>
          </>
        }
      >
        <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", lineHeight: "1.5" }}>
          This will permanently delete <strong>{busToDelete?.busNumber} ({busToDelete?.vehicleNumber})</strong> from the campus database and stop all live GPS tracking broadcasts for this vehicle.
        </p>
      </Modal>
    </div>
  );
}
