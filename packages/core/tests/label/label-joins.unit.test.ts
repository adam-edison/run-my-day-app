import { describe, expect, it } from 'vitest';

import { addLabel, deleteLabel, moveLabel, withReplacedLabels } from '../../src/label/label';
import {
  gardenId,
  gardenWateringId,
  homeId,
  homeWateringId,
  newId,
  toChangedLabels,
  toPaths,
  toTag,
  workId,
} from '../_fixtures/label/labels';

const callsId = 'a1b2c3d4-0000-4000-8000-000000000021';
const laterCallsId = 'a1b2c3d4-0000-4000-8000-000000000022';

describe('tags with the same name in the same place', () => {
  it('joins Home/Garden/Watering with Home/Watering when Garden is deleted, and tags both tasks Home/Watering', () => {
    const tags = [
      toTag(homeId, 'Home'),
      toTag(gardenId, 'Garden', { parentId: homeId }),
      toTag(gardenWateringId, 'Watering', {
        parentId: gardenId,
        createdAt: '2026-12-02T15:00:00.000Z',
      }),
      toTag(homeWateringId, 'Watering', { parentId: homeId }),
    ];

    const result = deleteLabel(tags, { id: gardenId });

    const replacements = result.type === 'changed' ? result.replacements : [];
    const waterPlants = { categoryId: null, tagIds: [gardenId, gardenWateringId] };
    const fixGate = { categoryId: null, tagIds: [homeWateringId] };
    expect(toPaths(toChangedLabels(result))).toEqual(['Home', 'Home › Watering']);
    expect(withReplacedLabels(waterPlants, replacements).tagIds).toEqual([homeWateringId]);
    expect(withReplacedLabels(fixGate, replacements).tagIds).toEqual([homeWateringId]);
  });

  it('joins a tag "Calls" from a phone with the older "Calls" from a laptop, and keeps the older color', () => {
    const calls = toTag(callsId, 'Calls', { color: 'red' });
    const later = { color: 'green' as const, createdAt: '2026-12-02T15:00:00.000Z' };

    const result = addLabel([calls], toTag(laterCallsId, 'calls', later), 'join');

    expect(result).toEqual({
      type: 'changed',
      labels: [calls],
      replacements: [{ id: laterCallsId, newId: callsId }],
    });
  });

  it('nests the tags of both joined tags in the one that stays', () => {
    const tags = [
      toTag(callsId, 'Calls'),
      toTag(gardenId, 'Bank', { parentId: callsId }),
      toTag(homeId, 'Home'),
      toTag(laterCallsId, 'Calls', { parentId: homeId, createdAt: '2026-12-02T15:00:00.000Z' }),
      toTag(newId, 'Dentist', { parentId: laterCallsId }),
    ];

    const result = moveLabel(tags, { id: laterCallsId, parentId: null, afterId: homeId }, 'join');

    expect(toPaths(toChangedLabels(result))).toEqual([
      'Calls',
      'Calls › Bank',
      'Calls › Dentist',
      'Home',
    ]);
  });
});

describe('changes from two devices', () => {
  it('refuses the move of Work into Home after Home moved into Work', () => {
    const tags = [toTag(homeId, 'Home'), toTag(workId, 'Work')];

    const laptop = moveLabel(tags, { id: homeId, parentId: workId, afterId: null }, 'join');
    const labels = toChangedLabels(laptop);
    const phone = moveLabel(labels, { id: workId, parentId: homeId, afterId: null }, 'join');

    expect(phone).toEqual({ type: 'refused', refusal: 'insideItself' });
    expect(toPaths(labels)).toEqual(['Work', 'Work › Home']);
  });

  it('puts a tag on the first level when its parent was deleted on another device', () => {
    const result = addLabel([], toTag(newId, 'Planning', { parentId: workId }), 'join');

    expect(toPaths(toChangedLabels(result))).toEqual(['Planning']);
  });
});
