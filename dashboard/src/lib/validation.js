/**
 * Smart Campus Bus — Input Validation
 * Simple validation schemas for API inputs.
 */

/**
 * Validate login input.
 */
export function validateLogin(data) {
  const errors = {};
  if (!data.username?.trim()) errors.username = "Username is required";
  if (!data.password?.trim()) errors.password = "Password is required";
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate bus creation/update input.
 */
export function validateBus(data) {
  const errors = {};
  if (!data.busNumber?.trim()) errors.busNumber = "Bus number is required";
  if (!data.vehicleNumber?.trim()) errors.vehicleNumber = "Vehicle number is required";
  if (!data.capacity || data.capacity <= 0) errors.capacity = "Capacity must be a positive number";
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate route creation/update input.
 */
export function validateRoute(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = "Route name is required";
  if (!data.startPoint?.trim()) errors.startPoint = "Start point is required";
  if (!data.endPoint?.trim()) errors.endPoint = "End point is required";
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate feedback submission.
 */
export function validateFeedback(data) {
  const errors = {};
  if (!data.category?.trim()) errors.category = "Category is required";
  if (!data.description?.trim()) errors.description = "Description is required";
  if (data.description && data.description.length > 1000) {
    errors.description = "Description must be under 1000 characters";
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = "Invalid email format";
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate alert creation.
 */
export function validateAlert(data) {
  const errors = {};
  if (!data.title?.trim()) errors.title = "Title is required";
  if (!data.message?.trim()) errors.message = "Message is required";
  if (!data.priority) errors.priority = "Priority is required";
  return { isValid: Object.keys(errors).length === 0, errors };
}
