"use client";

import { useWebSocketContext } from "@/context/WebSocketContext";

/**
 * Hook to access WebSocket connection state and messaging.
 * @returns {{ isConnected, lastMessage, sendMessage }}
 */
export function useWebSocket() {
  return useWebSocketContext();
}
