/**
 * Smart Campus Bus — WebSocket Server Helpers
 * Placeholder for WebSocket server-side logic.
 * TODO: Implement with 'ws' package when ready.
 */

/**
 * Broadcast a message to all connected clients.
 * @param {WebSocketServer} wss - WebSocket server instance
 * @param {object} data - Data to broadcast
 */
export function broadcast(wss, data) {
  if (!wss) return;
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(message);
    }
  });
}

/**
 * Create a bus position update message.
 * @param {object} bus - Bus data with position
 * @returns {object} Formatted WebSocket message
 */
export function createPositionUpdate(bus) {
  return {
    type: "BUS_POSITION_UPDATE",
    timestamp: new Date().toISOString(),
    data: {
      busId: bus.id,
      position: bus.position,
      speed: bus.speed,
      heading: bus.heading,
      status: bus.status,
    },
  };
}

/**
 * Create an occupancy update message.
 * @param {object} bus - Bus data with occupancy info
 * @returns {object} Formatted WebSocket message
 */
export function createOccupancyUpdate(bus) {
  return {
    type: "OCCUPANCY_UPDATE",
    timestamp: new Date().toISOString(),
    data: {
      busId: bus.id,
      passengerCount: bus.passengerCount,
      capacity: bus.capacity,
      occupancyPercentage: bus.occupancyPercentage,
    },
  };
}
