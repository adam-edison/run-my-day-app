import { describe, expect, it } from 'vitest';

import { toLabelledTaskCount, toLabelTaskCounts } from '../../src/label/label';
import { gardenId, homeId, toCategory, toTag, workId } from '../_fixtures/label/labels';

const labels = [
  toCategory(workId, 'Work'),
  toTag(homeId, 'Home'),
  toTag(gardenId, 'Garden', { parentId: homeId }),
];

describe('the number of tasks of a category or a tag', () => {
  it('counts a task with Garden for Home too, and counts a task with both tags once', () => {
    const tasks = [
      { status: 'ready' as const, categoryId: workId, tagIds: [gardenId] },
      { status: 'done' as const, categoryId: null, tagIds: [homeId, gardenId] },
    ];

    expect(toLabelTaskCounts(labels, tasks)).toEqual({
      [workId]: 1,
      [homeId]: 2,
      [gardenId]: 2,
    });
  });

  it('leaves an archived task out of the count, because no view shows it', () => {
    const tasks = [{ status: 'archived' as const, categoryId: workId, tagIds: [homeId] }];

    expect(toLabelTaskCounts(labels, tasks)).toEqual({ [workId]: 0, [homeId]: 0, [gardenId]: 0 });
  });

  it('counts only the tasks that have Home itself, with archived ones, for the delete question', () => {
    const tasks = [
      { status: 'archived' as const, categoryId: null, tagIds: [homeId] },
      { status: 'ready' as const, categoryId: null, tagIds: [homeId] },
      { status: 'ready' as const, categoryId: null, tagIds: [gardenId] },
    ];

    expect(toLabelledTaskCount(tasks, homeId)).toBe(2);
  });
});
