import { describe, expect, it } from 'vitest';

import { toFoundLabels, toLabelRows, toTaskLabelNames } from '../../src/label/label';
import {
  gardenId,
  gardenWateringId,
  homeId,
  newId,
  toCategory,
  toTag,
  workId,
} from '../_fixtures/label/labels';

const labels = [
  toCategory(newId, 'Health'),
  toTag(gardenWateringId, 'Watering', { parentId: gardenId }),
  toTag(homeId, 'Home'),
  toTag(gardenId, 'Garden', { parentId: homeId }),
  toTag(workId, 'Work'),
];

describe('the list of tags', () => {
  it('shows each nested tag under its parent with its level, and leaves out the categories', () => {
    const rows = toLabelRows({ labels, kind: 'tag', collapsedIds: [] });

    expect(rows.map(({ label, level, hasNested }) => [label.name, level, hasNested])).toEqual([
      ['Home', 1, true],
      ['Garden', 2, true],
      ['Watering', 3, false],
      ['Work', 1, false],
    ]);
  });

  it('hides Watering when Garden is collapsed', () => {
    const rows = toLabelRows({ labels, kind: 'tag', collapsedIds: [gardenId] });

    expect(rows.map(({ label, isCollapsed }) => [label.name, isCollapsed])).toEqual([
      ['Home', false],
      ['Garden', true],
      ['Work', false],
    ]);
  });
});

describe('the search in the list of tags', () => {
  it('finds Watering with "WATER", and says that it is in Home › Garden', () => {
    const found = toFoundLabels({ labels, kind: 'tag', search: ' WATER' });

    expect(found.map(({ label, path }) => [label.name, path])).toEqual([
      ['Watering', 'Home › Garden'],
    ]);
  });
});

describe('the names of a task’s category and tags', () => {
  it('gives the tag names in the order of the list, and leaves out a deleted tag', () => {
    const tagIds = [workId, gardenId, 'a1b2c3d4-0000-4000-8000-000000000099'];

    const names = toTaskLabelNames(labels, { categoryId: newId, tagIds });

    expect(names).toEqual({ category: 'Health', tags: ['Garden', 'Work'] });
  });
});
