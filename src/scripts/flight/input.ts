/** What the pilot asks for. Kept free of three.js, so the page can use it before anything heavy loads. */

export interface FlightInput {
  /** -1 left to 1 right. */
  roll: number;
  /** -1 nose down to 1 nose up. */
  pitch: number;
  yaw: number;
  throttleUp: boolean;
  throttleDown: boolean;
  boost: boolean;
  /** Advanced flight only. The throttle lever: 1 is full power, 1.2 the burner fully lit. */
  lever: number;
  gearDown: boolean;
  /** 0 up, 0.5 for take-off, 1 for landing. */
  flaps: number;
  /** Air brakes in flight, wheel brakes on the ground. */
  brake: boolean;
}

export const NO_INPUT: FlightInput = { roll: 0, pitch: 0, yaw: 0, throttleUp: false, throttleDown: false, boost: false, lever: 0, gearDown: true, flaps: 0, brake: false };

/** Metres per second. Slower than this the wings stop holding the jet up. */
export const STALL_SPEED = 62;
