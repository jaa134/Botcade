export const coord = (i: number) => "abcdefgh"[i % 8]! + (8 - Math.floor(i / 8));
