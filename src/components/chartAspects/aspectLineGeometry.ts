export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export type HouseCoordinates = Readonly<Partial<Record<number, Point2D>>>;

export const NORTH_HOUSE_COORDINATES: HouseCoordinates = Object.freeze({
  1: Object.freeze({ x: 50, y: 25 }),
  2: Object.freeze({ x: 25, y: 9 }),
  3: Object.freeze({ x: 9, y: 25 }),
  4: Object.freeze({ x: 25, y: 50 }),
  5: Object.freeze({ x: 9, y: 75 }),
  6: Object.freeze({ x: 25, y: 91 }),
  7: Object.freeze({ x: 50, y: 75 }),
  8: Object.freeze({ x: 75, y: 91 }),
  9: Object.freeze({ x: 91, y: 75 }),
  10: Object.freeze({ x: 75, y: 50 }),
  11: Object.freeze({ x: 91, y: 25 }),
  12: Object.freeze({ x: 75, y: 9 })
});

export const SOUTH_INDIAN_SIGN_LAYOUT: readonly (readonly (number | null)[])[] = Object.freeze([
  Object.freeze([12, 1, 2, 3]),
  Object.freeze([11, null, null, 4]),
  Object.freeze([10, null, null, 5]),
  Object.freeze([9, 8, 7, 6])
]);

export function getSignForHouse(ascendantSignNumber: number, houseNumber: number): number | null {
  if (!Number.isInteger(ascendantSignNumber) || ascendantSignNumber < 1 || ascendantSignNumber > 12) {
    return null;
  }
  if (!Number.isInteger(houseNumber) || houseNumber < 1 || houseNumber > 12) {
    return null;
  }
  const signNumber = ((ascendantSignNumber - 1 + houseNumber - 1) % 12) + 1;
  return signNumber;
}

export function getSouthIndianHouseCoordinates(ascendantSignNumber: number): HouseCoordinates | null {
  if (!Number.isInteger(ascendantSignNumber) || ascendantSignNumber < 1 || ascendantSignNumber > 12) {
    return null;
  }

  const coordinates: Partial<Record<number, Point2D>> = {};
  for (let houseNumber = 1; houseNumber <= 12; houseNumber += 1) {
    const signNumber = getSignForHouse(ascendantSignNumber, houseNumber);
    if (signNumber === null) return null;

    for (let row = 0; row < SOUTH_INDIAN_SIGN_LAYOUT.length; row += 1) {
      const column = SOUTH_INDIAN_SIGN_LAYOUT[row].indexOf(signNumber);
      if (column >= 0) {
        coordinates[houseNumber] = Object.freeze({
          x: (column + 0.5) * 25,
          y: (row + 0.5) * 25
        });
        break;
      }
    }
  }
  return Object.freeze(coordinates);
}

/** Pull back without crossing the source, including coincident endpoints. */
export function shortenLineEnd(source: Point2D, target: Point2D, inset: number): Point2D {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance === 0 || !Number.isFinite(inset) || inset <= 0) return target;
  const ratio = Math.min(inset, distance / 2) / distance;
  return { x: target.x - dx * ratio, y: target.y - dy * ratio };
}
