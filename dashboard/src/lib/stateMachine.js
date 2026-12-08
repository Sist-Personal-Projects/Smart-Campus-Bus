/**
 * Smart Campus Bus — Bus Status State Machine
 *
 * Formal finite state machine for bus operating status per PRD §8.3.
 * Pure function: transition(currentStatus, event) → newStatus
 */

import { BUS_STATUS } from "./constants";

/**
 * Events that trigger state transitions.
 */
export const BUS_EVENT = {
  START_TRIP: "START_TRIP",
  APPROACH_STOP: "APPROACH_STOP",
  DEPART_STOP: "DEPART_STOP",
  DELAY_DETECTED: "DELAY_DETECTED",
  DELAY_CLEARED: "DELAY_CLEARED",
  COMPLETE_TRIP: "COMPLETE_TRIP",
  TAKE_OUT_OF_SERVICE: "TAKE_OUT_OF_SERVICE",
  RETURN_TO_SERVICE: "RETURN_TO_SERVICE",
  GPS_TIMEOUT: "GPS_TIMEOUT",
  GPS_RESTORED: "GPS_RESTORED",
};

/**
 * Transition table: { [currentState]: { [event]: nextState } }
 */
const TRANSITIONS = {
  [BUS_STATUS.TRIP_NOT_STARTED]: {
    [BUS_EVENT.START_TRIP]: BUS_STATUS.ACTIVE,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
    [BUS_EVENT.GPS_TIMEOUT]: BUS_STATUS.GPS_UNAVAILABLE,
  },

  [BUS_STATUS.ACTIVE]: {
    [BUS_EVENT.APPROACH_STOP]: BUS_STATUS.AT_STOP,
    [BUS_EVENT.DELAY_DETECTED]: BUS_STATUS.DELAYED,
    [BUS_EVENT.COMPLETE_TRIP]: BUS_STATUS.TRIP_COMPLETED,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
    [BUS_EVENT.GPS_TIMEOUT]: BUS_STATUS.GPS_UNAVAILABLE,
  },

  [BUS_STATUS.AT_STOP]: {
    [BUS_EVENT.DEPART_STOP]: BUS_STATUS.ACTIVE,
    [BUS_EVENT.DELAY_DETECTED]: BUS_STATUS.DELAYED,
    [BUS_EVENT.COMPLETE_TRIP]: BUS_STATUS.TRIP_COMPLETED,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
    [BUS_EVENT.GPS_TIMEOUT]: BUS_STATUS.GPS_UNAVAILABLE,
  },

  [BUS_STATUS.DELAYED]: {
    [BUS_EVENT.DELAY_CLEARED]: BUS_STATUS.ACTIVE,
    [BUS_EVENT.APPROACH_STOP]: BUS_STATUS.AT_STOP,
    [BUS_EVENT.COMPLETE_TRIP]: BUS_STATUS.TRIP_COMPLETED,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
    [BUS_EVENT.GPS_TIMEOUT]: BUS_STATUS.GPS_UNAVAILABLE,
  },

  [BUS_STATUS.TRIP_COMPLETED]: {
    [BUS_EVENT.START_TRIP]: BUS_STATUS.ACTIVE,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
    [BUS_EVENT.GPS_TIMEOUT]: BUS_STATUS.GPS_UNAVAILABLE,
  },

  [BUS_STATUS.OUT_OF_SERVICE]: {
    [BUS_EVENT.RETURN_TO_SERVICE]: BUS_STATUS.TRIP_NOT_STARTED,
  },

  [BUS_STATUS.GPS_UNAVAILABLE]: {
    [BUS_EVENT.GPS_RESTORED]: BUS_STATUS.ACTIVE,
    [BUS_EVENT.TAKE_OUT_OF_SERVICE]: BUS_STATUS.OUT_OF_SERVICE,
  },
};

/**
 * Transition the bus to a new status based on the given event.
 * @param {string} currentStatus - Current bus status value
 * @param {string} event - Event triggering the transition
 * @returns {string} New bus status
 * @throws {Error} If the transition is illegal
 */
export function transition(currentStatus, event) {
  const stateTransitions = TRANSITIONS[currentStatus];
  if (!stateTransitions) {
    throw new Error(
      `[StateMachine] Unknown state: "${currentStatus}". Valid states: ${Object.keys(TRANSITIONS).join(", ")}`
    );
  }

  const nextStatus = stateTransitions[event];
  if (!nextStatus) {
    throw new Error(
      `[StateMachine] Illegal transition: "${currentStatus}" + "${event}". ` +
      `Allowed events from "${currentStatus}": ${Object.keys(stateTransitions).join(", ")}`
    );
  }

  return nextStatus;
}

/**
 * Check whether a transition is valid without throwing.
 * @param {string} currentStatus
 * @param {string} event
 * @returns {boolean}
 */
export function canTransition(currentStatus, event) {
  const stateTransitions = TRANSITIONS[currentStatus];
  if (!stateTransitions) return false;
  return event in stateTransitions;
}

/**
 * Get all valid events for a given state.
 * @param {string} currentStatus
 * @returns {string[]}
 */
export function getValidEvents(currentStatus) {
  const stateTransitions = TRANSITIONS[currentStatus];
  return stateTransitions ? Object.keys(stateTransitions) : [];
}
