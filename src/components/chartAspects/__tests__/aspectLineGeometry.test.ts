import { describe, expect, it } from 'vitest';
import {
  getSignForHouse,
  getSouthIndianHouseCoordinates,
  NORTH_HOUSE_COORDINATES
} from '../aspectLineGeometry';

describe('aspect line geometry', () => {
  it('uses the North Indian house centroids', () => {
    expect(NORTH_HOUSE_COORDINATES[1]).toEqual({ x: 50, y: 25 });
    expect(NORTH_HOUSE_COORDINATES[7]).toEqual({ x: 50, y: 75 });
    expect(NORTH_HOUSE_COORDINATES[4]).toEqual({ x: 25, y: 50 });
  });

  it('converts South Indian houses for Aries, Taurus, Gemini, and Capricorn ascendants', () => {
    expect(getSignForHouse(1, 1)).toBe(1);
    expect(getSignForHouse(1, 4)).toBe(4);
    expect(getSignForHouse(2, 1)).toBe(2);
    expect(getSignForHouse(2, 12)).toBe(1);
    expect(getSignForHouse(3, 1)).toBe(3);
    expect(getSignForHouse(10, 1)).toBe(10);

    expect(getSouthIndianHouseCoordinates(1)?.[1]).toEqual({ x: 37.5, y: 12.5 });
    expect(getSouthIndianHouseCoordinates(1)?.[4]).toEqual({ x: 87.5, y: 37.5 });
    expect(getSouthIndianHouseCoordinates(2)?.[1]).toEqual({ x: 62.5, y: 12.5 });
  });

  it('produces twelve unique valid house coordinates', () => {
    for (const ascendant of [1, 2, 3, 10]) {
      const coordinates = getSouthIndianHouseCoordinates(ascendant);
      expect(coordinates).not.toBeNull();
      const points = Array.from({ length: 12 }, (_, index) => coordinates?.[index + 1]);
      expect(points.every(Boolean)).toBe(true);
      expect(new Set(points.map(point => `${point?.x},${point?.y}`)).size).toBe(12);
    }
  });

  it('rejects invalid ascendant and house inputs', () => {
    expect(getSignForHouse(0, 1)).toBeNull();
    expect(getSignForHouse(13, 1)).toBeNull();
    expect(getSignForHouse(1, 0)).toBeNull();
    expect(getSignForHouse(1, 13)).toBeNull();
    expect(getSouthIndianHouseCoordinates(0)).toBeNull();
    expect(getSouthIndianHouseCoordinates(13)).toBeNull();
  });
});
