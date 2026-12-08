export async function GET() {
  return Response.json({
    summary: {
      totalTripsToday: 64,
      totalPassengersToday: 2419,
      averageWaitTimeMins: 4.8,
      fleetUtilizationPct: 88,
      onTimePerformancePct: 94.6,
    },
    hourlyRidership: [
      { hour: "07:00", passengers: 210, peak: false },
      { hour: "08:00", passengers: 580, peak: true },
      { hour: "09:00", passengers: 490, peak: true },
      { hour: "10:00", passengers: 230, peak: false },
      { hour: "11:00", passengers: 180, peak: false },
      { hour: "12:00", passengers: 340, peak: false },
      { hour: "13:00", passengers: 390, peak: false },
      { hour: "14:00", passengers: 220, peak: false },
      { hour: "15:00", passengers: 310, peak: false },
      { hour: "16:00", passengers: 520, peak: true },
      { hour: "17:00", passengers: 610, peak: true },
      { hour: "18:00", passengers: 440, peak: false },
    ],
    routePerformance: [
      { routeId: "route-01", name: "Main Campus Loop", trips: 32, onTimePct: 96, avgLoad: "62%" },
      { routeId: "route-02", name: "North Campus Express", trips: 24, onTimePct: 91, avgLoad: "78%" },
      { routeId: "route-03", name: "Hostel Shuttle", trips: 8, onTimePct: 98, avgLoad: "45%" },
    ],
  });
}
