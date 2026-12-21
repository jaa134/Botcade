import { bots } from "./types";

export const seats = [0, 1, 2, 3] as const;
export type Seat = (typeof seats)[number];

export function seatAt(position: number): Seat {
  const seat = seats[position % seats.length];
  if (seat === undefined) throw new RangeError("Invalid seat position");
  return seat;
}

export function tableBots(skill: number) {
  return [bots[skill]!, bots[skill ^ 1]!, bots[skill >= 3 ? skill - 2 : skill + 2]!] as const;
}

export function seatName(seat: number, skill: number) {
  return seat === 0 ? "You" : tableBots(skill)[seat - 1]!.name;
}
