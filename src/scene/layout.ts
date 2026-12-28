import { Vector3 } from "three";

export const TABLE_R = 1.25;
export const TABLE_Y = 0.76;
export const SEAT_R = 1.62;
export const HEAD_Y = 1.32;
export const EYE = new Vector3(0, 1.38, 2.08);

const FIRST = 104;
const STEP = 38;

/** Angle of a seat from the human's chair, clockwise seen from above. Seat 0 is the human. */
export const seatAngle = (seat: number) => (seat === 0 ? 0 : ((FIRST + STEP * (seat - 1)) * Math.PI) / 180);

export function around(seat: number, radius: number, y = 0): [number, number, number] {
  const a = seatAngle(seat);
  return [-Math.sin(a) * radius, y, Math.cos(a) * radius];
}

export const headOf = (seat: number) => (seat === 0 ? EYE.clone() : new Vector3(...around(seat, SEAT_R, HEAD_Y)));
