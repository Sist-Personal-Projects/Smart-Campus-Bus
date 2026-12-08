/**
 * Smart Campus Bus — Auth Utilities
 * JWT token helpers for server-side authentication.
 * TODO: Install jsonwebtoken and bcryptjs before using.
 */


/**
 * Sign a JWT token.
 * @param {object} payload - Data to encode
 * @returns {string} JWT token
 */
export async function signToken(payload) {
  // TODO: Implement with jsonwebtoken
  // Read the signing secret and expiry from server-side settings.
  // const jwt = require('jsonwebtoken');
  // return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
  return `mock-token-${Date.now()}`;
}

/**
 * Verify a JWT token.
 * @param {string} token - JWT token to verify
 * @returns {object|null} Decoded payload or null
 */
export async function verifyToken(token) {
  // TODO: Implement with jsonwebtoken
  // Read the signing secret and expiry from server-side settings.
  // const jwt = require('jsonwebtoken');
  // try {
  //   return jwt.verify(token, JWT_SECRET);
  // } catch {
  //   return null;
  // }
  if (token && token.startsWith("mock-token-")) {
    return { role: "admin", username: "admin" };
  }
  return null;
}

/**
 * Hash a password.
 * @param {string} password - Plain-text password
 * @returns {string} Hashed password
 */
export async function hashPassword(password) {
  // TODO: Implement with bcryptjs
  // const bcrypt = require('bcryptjs');
  // return bcrypt.hash(password, 12);
  return `hashed-${password}`;
}

/**
 * Compare password against hash.
 * @param {string} password - Plain-text password
 * @param {string} hash - Stored hash
 * @returns {boolean}
 */
export async function comparePassword(password, hash) {
  // TODO: Implement with bcryptjs
  // const bcrypt = require('bcryptjs');
  // return bcrypt.compare(password, hash);
  return hash === `hashed-${password}`;
}
