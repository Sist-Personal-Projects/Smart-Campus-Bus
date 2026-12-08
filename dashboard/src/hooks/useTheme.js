"use client";

import { useThemeContext } from "@/context/ThemeContext";

/**
 * Hook to access and toggle theme.
 * @returns {{ theme: 'light' | 'dark', toggleTheme: () => void }}
 */
export function useTheme() {
  return useThemeContext();
}
