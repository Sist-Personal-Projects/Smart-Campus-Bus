/**
 * Smart Campus Bus — AI-FPGA Verification Pipeline
 *
 * Simulates dual-stage optical (AI camera) + digital logic (FPGA)
 * verification for passenger entry/exit events.
 * Privacy-first: no facial recognition or PII storage.
 */

import { addVerificationEvent } from "./busStateStore";

let _eventCounter = 100;

const FPGA_METHODS = [
  "CLK_CYCLE_SYNC",
  "STEPPER_EDGE_RISING",
  "DUAL_SENSOR_CONFIRM",
  "BEAM_BREAK_LATCH",
  "COUNTER_INCR_VALID",
];

const FILTER_REASONS = [
  "INSUFFICIENT_MASS",
  "NON_HUMAN_PROFILE",
  "MOTION_BLUR_REJECT",
  "SHADOW_ARTIFACT",
  "BAGGAGE_ONLY",
];

/**
 * Create and store a verified passenger event.
 *
 * @param {string} busId - Bus identifier
 * @param {string} busNumber - Human-readable bus number (e.g. "CB-01")
 * @param {"PASSENGER_ENTER" | "PASSENGER_EXIT"} eventType
 * @param {number} count - Number of passengers in this event (usually 1)
 * @returns {object} The verification event record
 */
export function verifyPassengerEvent(busId, busNumber, eventType, count = 1) {
  _eventCounter += 1;

  const aiConfidence = 94 + Math.random() * 5.5; // 94.0 – 99.5%
  const isFpgaFiltered = Math.random() < 0.03;   // 3% chance of non-human pulse

  let event;

  if (isFpgaFiltered) {
    const reason = FILTER_REASONS[Math.floor(Math.random() * FILTER_REASONS.length)];
    event = {
      id: `ev-${_eventCounter}`,
      busId,
      busNumber,
      type: "BAG_REJECTED",
      timestamp: new Date().toISOString(),
      aiCameraConfidence: `${aiConfidence.toFixed(1)}%`,
      fpgaLogicValidation: `FILTERED (${reason})`,
      opticalBeamTriggered: false,
      delta: 0,
      status: "FPGA_FILTERED",
    };
  } else {
    const method = FPGA_METHODS[Math.floor(Math.random() * FPGA_METHODS.length)];
    const delta = eventType === "PASSENGER_ENTER" ? count : -count;
    event = {
      id: `ev-${_eventCounter}`,
      busId,
      busNumber,
      type: eventType,
      timestamp: new Date().toISOString(),
      aiCameraConfidence: `${aiConfidence.toFixed(1)}%`,
      fpgaLogicValidation: `VALID (${method})`,
      opticalBeamTriggered: true,
      delta,
      status: "MATCHED",
    };
  }

  addVerificationEvent(event);
  return event;
}

/**
 * Generate a batch of simulated historical verification events.
 * Used to seed the ring buffer on first load.
 * @param {number} count - Number of events to generate
 * @param {Array<{ id: string, busNumber: string }>} buses
 */
export function seedVerificationEvents(count, buses) {
  if (!buses || buses.length === 0) return;

  for (let i = 0; i < count; i++) {
    const bus = buses[Math.floor(Math.random() * buses.length)];
    const type = Math.random() > 0.45 ? "PASSENGER_ENTER" : "PASSENGER_EXIT";
    verifyPassengerEvent(bus.id, bus.busNumber, type, 1);
  }
}
