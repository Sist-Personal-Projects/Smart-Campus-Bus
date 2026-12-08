/**
 * Smart Campus Bus — API Client
 * Fetch wrapper with error handling for frontend API calls.
 */

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * Make an API request.
 * @param {string} endpoint - API endpoint (e.g., "/api/buses")
 * @param {object} options - Fetch options
 * @returns {Promise<any>}
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = "GET", body, headers = {} } = options;

  const config = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  };

  if (body && method !== "GET") {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, config);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// Convenience methods
export const api = {
  get: (endpoint) => apiRequest(endpoint),
  post: (endpoint, body) => apiRequest(endpoint, { method: "POST", body }),
  put: (endpoint, body) => apiRequest(endpoint, { method: "PUT", body }),
  delete: (endpoint) => apiRequest(endpoint, { method: "DELETE" }),
};
