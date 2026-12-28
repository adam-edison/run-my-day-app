import { toOrderedLabels, toLabelPath } from '../../../src/label/label';
import type { Label, LabelChangeResult } from '../../../src/label/label';

export const workId = 'a1b2c3d4-0000-4000-8000-000000000001';
export const workPlanningId = 'a1b2c3d4-0000-4000-8000-000000000002';
export const homeId = 'a1b2c3d4-0000-4000-8000-000000000003';
export const gardenId = 'a1b2c3d4-0000-4000-8000-000000000004';
export const gardenWateringId = 'a1b2c3d4-0000-4000-8000-000000000005';
export const homeWateringId = 'a1b2c3d4-0000-4000-8000-000000000006';
export const newId = 'a1b2c3d4-0000-4000-8000-000000000009';

export function toTag(id: string, name: string, fields: Partial<Label> = {}): Label {
  return {
    id,
    kind: 'tag',
    createdAt: '2026-12-01T15:00:00.000Z',
    name,
    color: 'blue',
    parentId: null,
    ...fields,
  };
}

export function toCategory(id: string, name: string, fields: Partial<Label> = {}): Label {
  return { ...toTag(id, name), kind: 'category', ...fields };
}

export function toPaths(labels: Label[]): string[] {
  return toOrderedLabels(labels, 'tag').map(({ id, name }) => {
    const path = toLabelPath(labels, id);
    return path === '' ? name : `${path} › ${name}`;
  });
}

export function toChangedLabels(result: LabelChangeResult): Label[] {
  if (result.type === 'refused') {
    throw new Error(`Expected changed labels instead of ${result.refusal}`);
  }

  return result.labels;
}
