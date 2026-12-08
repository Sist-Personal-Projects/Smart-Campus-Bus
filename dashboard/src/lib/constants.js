/**
 * Smart Campus Bus — App Constants
 */

/** Bus operating statuses (PRD §8.3) */
export const BUS_STATUS = {
  ACTIVE: "active",
  AT_STOP: "at_stop",
  DELAYED: "delayed",
  TRIP_NOT_STARTED: "trip_not_started",
  TRIP_COMPLETED: "trip_completed",
  OUT_OF_SERVICE: "out_of_service",
  GPS_UNAVAILABLE: "gps_unavailable",
};

export const BUS_STATUS_LABELS = {
  [BUS_STATUS.ACTIVE]: "Active",
  [BUS_STATUS.AT_STOP]: "At Stop",
  [BUS_STATUS.DELAYED]: "Delayed",
  [BUS_STATUS.TRIP_NOT_STARTED]: "Trip Not Started",
  [BUS_STATUS.TRIP_COMPLETED]: "Trip Completed",
  [BUS_STATUS.OUT_OF_SERVICE]: "Out of Service",
  [BUS_STATUS.GPS_UNAVAILABLE]: "GPS Unavailable",
};

/** Alert priority levels (PRD §8.9) */
export const ALERT_PRIORITY = {
  INFORMATIONAL: "informational",
  WARNING: "warning",
  CRITICAL: "critical",
};

/** Feedback issue categories (PRD §8.10) */
export const FEEDBACK_CATEGORIES = [
  "Incorrect location",
  "Incorrect occupancy status",
  "Missing bus",
  "Route or stop issue",
  "Website issue",
  "General feedback",
];

/** Admin navigation items (PRD §9.2) */
export const ADMIN_NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Bus Management", href: "/admin/buses", icon: "bus" },
  { label: "Route Management", href: "/admin/routes", icon: "route" },
  { label: "Stop Management", href: "/admin/stops", icon: "stop" },
  { label: "Live Fleet Tracking", href: "/admin/fleet", icon: "map" },
  { label: "Occupancy Monitoring", href: "/admin/occupancy", icon: "people" },
  { label: "AI–FPGA Verification", href: "/admin/verification", icon: "chip" },
  { label: "GPS Simulator", href: "/admin/simulators/gps", icon: "gps" },
  { label: "Occupancy Simulator", href: "/admin/simulators/occupancy", icon: "simulator" },
  { label: "Alerts", href: "/admin/alerts", icon: "alert" },
  { label: "Feedback", href: "/admin/feedback", icon: "feedback" },
  { label: "Reports", href: "/admin/reports", icon: "report" },
  { label: "System Settings", href: "/admin/settings", icon: "settings" },
];

/** Public navigation items (PRD §8.1) */
export const PUBLIC_NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Live Tracking", href: "/track/bus-01" },
  { label: "Routes & Timetable", href: "/routes" },
  { label: "Alerts", href: "/alerts" },
  { label: "Feedback", href: "/feedback" },
];
