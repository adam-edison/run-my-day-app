import type { Label } from '@run-my-day/core/label';
import fc from 'fast-check';

const homeId = 'c1b2c3d4-0000-4000-8000-000000000001';
const gardenId = 'c1b2c3d4-0000-4000-8000-000000000002';
const callsId = 'c1b2c3d4-0000-4000-8000-000000000003';
const workId = 'c1b2c3d4-0000-4000-8000-000000000004';
const healthId = 'c1b2c3d4-0000-4000-8000-000000000005';
const labelFields = { createdAt: '2026-12-01T15:00:00.000Z', color: 'red' as const };
const firstLevel = { ...labelFields, parentId: null };

export const queriedLabels: Label[] = [
  { ...firstLevel, id: workId, kind: 'category', name: 'Work' },
  { ...firstLevel, id: healthId, kind: 'category', name: 'Health' },
  { ...firstLevel, id: homeId, kind: 'tag', name: 'Home' },
  { ...labelFields, id: gardenId, kind: 'tag', name: 'Garden', parentId: homeId },
  { ...firstLevel, id: callsId, kind: 'tag', name: 'Calls' },
];

export const categoryIds = fc.constantFrom(workId, healthId);

export const tagIds = fc.constantFrom(homeId, gardenId, callsId);
