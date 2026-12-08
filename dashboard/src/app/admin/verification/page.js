"use client";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Table from "@/components/ui/Table";

export default function AdminVerificationPage() {
  const events = [
    {
      id: "ev-101",
      busId: "bus-01",
      busNumber: "CB-01",
      type: "PASSENGER_ENTER",
      timestamp: "08:32:45 IST",
      aiCameraConfidence: "99.2%",
      fpgaLogicValidation: "VALID (CLK_CYCLE_SYNC)",
      delta: "+1",
      status: "MATCHED",
    },
    {
      id: "ev-102",
      busId: "bus-02",
      busNumber: "CB-02",
      type: "PASSENGER_EXIT",
      timestamp: "08:32:10 IST",
      aiCameraConfidence: "97.8%",
      fpgaLogicValidation: "VALID (STEPPER_EDGE_RISING)",
      delta: "-1",
      status: "MATCHED",
    },
    {
      id: "ev-103",
      busId: "bus-04",
      busNumber: "CB-04",
      type: "PASSENGER_ENTER",
      timestamp: "08:31:02 IST",
      aiCameraConfidence: "98.9%",
      fpgaLogicValidation: "VALID (DUAL_SENSOR_CONFIRM)",
      delta: "+1",
      status: "MATCHED",
    },
    {
      id: "ev-104",
      busId: "bus-03",
      busNumber: "CB-03",
      type: "BAG_REJECTED",
      timestamp: "08:29:15 IST",
      aiCameraConfidence: "94.1%",
      fpgaLogicValidation: "FILTERED (INSUFFICIENT_MASS)",
      delta: "0",
      status: "FPGA_FILTERED",
    },
  ];

  const columns = [
    { key: "busNumber", header: "Bus ID" },
    { key: "type", header: "Event Type" },
    { key: "timestamp", header: "Timestamp" },
    { key: "aiCameraConfidence", header: "AI Camera Conf." },
    { key: "fpgaLogicValidation", header: "FPGA Digital Verification" },
    { key: "delta", header: "Count Delta" },
    {
      key: "status",
      header: "Logic State",
      render: (val) => (
        <Badge variant={val === "MATCHED" ? "available" : "delayed"} size="sm">
          {val}
        </Badge>
      ),
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">AI–FPGA Hardware Verification</h1>
          <p className="admin-page-subtitle">
            Inspect dual-stage sensor pulse validation, clock synchronization, and false-trigger filtering
          </p>
        </div>

        <Badge variant="available" size="md" dot>
          FPGA Circuit Health: NOMINAL
        </Badge>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <Card title="Firmware Architecture">
          <strong style={{ fontSize: "16px" }}>EdgeXilinx v2.4.1</strong>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)", marginTop: "4px" }}>Hardware Clock: 50.000 MHz</p>
        </Card>
        <Card title="AI Neural Model">
          <strong style={{ fontSize: "16px" }}>EdgeYOLO-Pedestrian v4.2</strong>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)", marginTop: "4px" }}>Inference: 14ms on Edge TPU</p>
        </Card>
        <Card title="Sync Accuracy Rate">
          <strong style={{ fontSize: "16px", color: "var(--color-status-available)" }}>99.82% Accuracy</strong>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)", marginTop: "4px" }}>3,482 verified events in 24h</p>
        </Card>
        <Card title="Noise / Bag Rejections">
          <strong style={{ fontSize: "16px", color: "var(--color-status-moderate)" }}>48 Non-Human Pulses</strong>
          <p style={{ fontSize: "12px", color: "var(--color-on-surface-variant)", marginTop: "4px" }}>Filtered by digital logic comparator</p>
        </Card>
      </div>

      <Table columns={columns} data={events} keyField="id" />
    </div>
  );
}
