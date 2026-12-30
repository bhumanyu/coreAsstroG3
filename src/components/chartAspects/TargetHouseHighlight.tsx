export type AspectHouseRole = 'SOURCE' | 'TARGET' | 'NONE';

export function resolveAspectHouseRole(houseNumber: number, sourceHouse: number | null, targetHouses: readonly number[]): AspectHouseRole {
  if (houseNumber === sourceHouse) return 'SOURCE';
  return targetHouses.includes(houseNumber) ? 'TARGET' : 'NONE';
}

export const ASPECT_HOUSE_CLASSES: Readonly<Record<AspectHouseRole, string>> = {
  SOURCE: 'ring-2 ring-ca-warning bg-ca-warning/15',
  TARGET: 'ring-2 ring-ca-primary bg-ca-primary/15',
  NONE: ''
};
