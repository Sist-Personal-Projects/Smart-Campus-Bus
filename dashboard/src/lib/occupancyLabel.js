/**
 * Smart Campus Bus — Privacy-Safe Occupancy Labels
 *
 * Maps occupancy percentage to a public-safe label.
 * Never exposes exact passenger count to public-facing UIs.
 */

/**
 * Convert an occupancy percentage into a public-safe label.
 * @param {number} percentage - 0 to 100
 * @returns {{ label: string, variant: string }}
 */
export function getPublicOccupancyLabel(percentage) {
  if (percentage <= 0) {
    return { label: "Empty", variant: "low" };
  }
  if (percentage < 60) {
    return { label: "Seats Available", variant: "moderate" };
  }
  if (percentage < 90) {
    return { label: "Almost Full", variant: "high" };
  }
  return { label: "Full", variant: "full" };
}
