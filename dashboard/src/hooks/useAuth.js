"use client";

import { useAuthContext } from "@/context/AuthContext";

/**
 * Hook to access authentication state and actions.
 * @returns {{ user, isAuthenticated, isLoading, login, logout }}
 */
export function useAuth() {
  return useAuthContext();
}
