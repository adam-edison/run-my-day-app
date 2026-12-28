import {
  type Label,
  type LabelRow,
  maxTagLevels,
  toFamilyIds,
  toLabelHeight,
} from '@run-my-day/core/label';

import type { SpotRow } from './label-spot.domain';

export function toOtherRows(rows: LabelRow[], labels: Label[], id: string): LabelRow[] {
  const familyIds = toFamilyIds(labels, id);
  return rows.filter(row => !familyIds.includes(row.label.id));
}

export function toHiddenIds(labels: Label[], id: string): string[] {
  return toFamilyIds(labels, id).filter(memberId => memberId !== id);
}

export function toSpotRows(rows: LabelRow[], labels: Label[], id: string): SpotRow[] {
  return toOtherRows(rows, labels, id).map(({ label, level, isCollapsed }) => ({
    id: label.id,
    level,
    isClosed: isCollapsed,
  }));
}

export function toDeepestLevel(labels: Label[], { id, kind }: Label): number {
  const levels = kind === 'tag' ? maxTagLevels : 1;
  return levels - toLabelHeight(labels, id) + 1;
}

export function toToggledIds(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter(otherId => otherId !== id) : [...ids, id];
}
