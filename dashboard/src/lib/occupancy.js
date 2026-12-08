/**
 * Smart Campus Bus — Occupancy Utilities
 * Categorize occupancy percentages into human-readable statuses.
 */

const THRESHOLDS = {
  low: parseInt(process.env.OCCUPANCY_LOW_MAX) || 30,
  moderate: parseInt(process.env.OCCUPANCY_MODERATE_MAX) || 60,
  high: parseInt(process.env.OCCUPANCY_HIGH_MAX) || 85,
};

/**
 * Get occupancy status category from percentage.
 * @param {number} percentage - 0–100
 * @returns {{ status, label, color, recommendation }}
 */
export function getOccupancyStatus(percentage) {
  if (percentage <= THRESHOLDS.low) {
    return {
      status: "low",
      label: "Low",
      color: "var(--color-status-available)",
      bgColor: "var(--color-status-available-bg)",
      recommendation: "Seats are likely available.",
    };
  }
  if (percentage <= THRESHOLDS.moderate) {
    return {
      status: "moderate",
      label: "Moderate",
      color: "var(--color-status-moderate)",
      bgColor: "var(--color-status-moderate-bg)",
      recommendation: "Some seats may be available.",
    };
  }
  if (percentage <= THRESHOLDS.high) {
    return {
      status: "high",
      label: "High",
      color: "var(--color-status-crowded)",
      bgColor: "var(--color-status-crowded-bg)",
      recommendation: "The bus is crowded.",
    };
  }
  return {
    status: "full",
    label: "Full",
    color: "var(--color-status-full)",
    bgColor: "var(--color-status-full-bg)",
    recommendation: "Consider another bus or route.",
  };
}

/**
 * Calculate occupancy percentage from count and capacity.
 * @param {number} count - Current passenger count
 * @param {number} capacity - Total capacity
 * @returns {number} Percentage (0–100)
 */
export function calculateOccupancyPercentage(count, capacity) {
  if (!capacity || capacity <= 0) return 0;
  return Math.min(Math.round((count / capacity) * 100), 100);
}
