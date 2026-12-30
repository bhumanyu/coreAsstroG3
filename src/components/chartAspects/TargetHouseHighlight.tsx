import type { ChartAspectHouseRelationship, Planet } from '../../types';

export type AspectHouseRole = 'SELECTED' | 'OUTGOING_SOURCE' | 'OUTGOING_TARGET' | 'INCOMING_SOURCE' | 'INCOMING_TARGET' | 'NONE';

export type AspectHouseSelection =
  | { kind: 'NONE' }
  | { kind: 'PLANET'; planet: Planet; house: number | null }
  | { kind: 'HOUSE'; house: number };

// Visual precedence only; details retain every canonical record.
export function resolveAspectHouseRole(houseNumber: number, selection: AspectHouseSelection,
  outgoing: readonly ChartAspectHouseRelationship[], incoming: readonly ChartAspectHouseRelationship[]): AspectHouseRole {
  if (selection.kind !== 'NONE' && houseNumber === selection.house) return 'SELECTED';
  if (outgoing.some(edge => edge.sourceHouse === houseNumber)) return 'OUTGOING_SOURCE';
  if (incoming.some(edge => edge.sourceHouse === houseNumber)) return 'INCOMING_SOURCE';
  if (outgoing.some(edge => edge.targetHouse === houseNumber)) return 'OUTGOING_TARGET';
  if (incoming.some(edge => edge.targetHouse === houseNumber)) return 'INCOMING_TARGET';
  return 'NONE';
}

export const ASPECT_HOUSE_CLASSES: Readonly<Record<AspectHouseRole, string>> = {
  SELECTED: 'ring-2 ring-ca-warning bg-ca-warning/15 outline outline-2 outline-ca-warning',
  OUTGOING_SOURCE: 'ring-2 ring-ca-warning bg-ca-warning/15',
  OUTGOING_TARGET: 'ring-2 ring-ca-primary bg-ca-primary/15',
  INCOMING_SOURCE: 'ring-2 ring-ca-success bg-ca-success/15',
  INCOMING_TARGET: 'ring-2 ring-ca-success bg-ca-success/10',
  NONE: ''
};
