"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import styles from "./RouteEditor.module.css";

export default function RouteEditor({
  isOpen,
  onClose,
  route = null,
  allStops = [],
  onSave,
}) {
  const [formData, setFormData] = useState({
    name: "",
    startPoint: "",
    endPoint: "",
    operatingHours: "07:00 – 21:00",
    estimatedDuration: "20 mins",
    status: "active",
    stopIds: [],
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: route?.name || "",
        startPoint: route?.startPoint || "",
        endPoint: route?.endPoint || "",
        operatingHours: route?.operatingHours || "07:00 – 21:00",
        estimatedDuration: route?.estimatedDuration || "20 mins",
        status: route?.status || "active",
        stopIds: Array.isArray(route?.stopIds) ? [...route.stopIds] : [],
      });
    }
  }, [route, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.({
      ...route,
      ...formData,
      totalStops: formData.stopIds.length,
    });
  };

  const toggleStop = (stopId) => {
    setFormData((prev) => {
      const exists = prev.stopIds.includes(stopId);
      const newStops = exists
        ? prev.stopIds.filter((id) => id !== stopId)
        : [...prev.stopIds, stopId];
      return { ...prev, stopIds: newStops };
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={route ? `Edit Route: ${route.name}` : "Create New Campus Route"}
      subtitle="Configure line details, schedule, and stop sequence"
      maxWidth="620px"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            Save Route
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <Input
          label="Route Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g. Science Park Shuttle"
          required
        />

        <div className={styles.row}>
          <Input
            label="Origin / Start Point"
            value={formData.startPoint}
            onChange={(e) => setFormData({ ...formData, startPoint: e.target.value })}
            placeholder="e.g. Main Gate"
            required
          />
          <Input
            label="Destination / End Point"
            value={formData.endPoint}
            onChange={(e) => setFormData({ ...formData, endPoint: e.target.value })}
            placeholder="e.g. Library Circle"
            required
          />
        </div>

        <div className={styles.row}>
          <Input
            label="Operating Hours"
            value={formData.operatingHours}
            onChange={(e) => setFormData({ ...formData, operatingHours: e.target.value })}
            placeholder="07:00 – 21:00"
          />
          <Input
            label="Est. Loop Duration"
            value={formData.estimatedDuration}
            onChange={(e) => setFormData({ ...formData, estimatedDuration: e.target.value })}
            placeholder="25 mins"
          />
        </div>

        <div className={styles.stopsSection}>
          <label className={styles.sectionLabel}>Select Route Stops (In Order)</label>
          <div className={styles.stopsGrid}>
            {allStops.map((stop) => {
              const isSelected = formData.stopIds.includes(stop.id);
              const orderIndex = formData.stopIds.indexOf(stop.id);

              return (
                <div
                  key={stop.id}
                  className={`${styles.stopCard} ${isSelected ? styles.selectedStop : ""}`}
                  onClick={() => toggleStop(stop.id)}
                >
                  <div className={styles.stopNumber}>
                    {isSelected ? orderIndex + 1 : "+"}
                  </div>
                  <div className={styles.stopName}>{stop.name}</div>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
