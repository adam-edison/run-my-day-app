import { describe, expect, it } from 'vitest';

import { toFilterCountText, toSortCountText } from '../../src/list-query/list-query.messages';
import { toViewLabel } from '../../src/task-view/task-view.messages';

describe('the texts of the lines above a task list', () => {
  it('counts one filter and two filters', () => {
    expect([toFilterCountText(1), toFilterCountText(2)]).toEqual(['1 filter', '2 filters']);
  });

  it('counts one sort and three sorts', () => {
    expect([toSortCountText(1), toSortCountText(3)]).toEqual(['1 sort', '3 sorts']);
  });

  it('names the view with its number of tasks once the tasks are loaded', () => {
    const labels = [null, 0, 1, 12].map(count => toViewLabel('All tasks', count));

    expect(labels).toEqual([
      'View, All tasks',
      'View, All tasks, 0 tasks',
      'View, All tasks, 1 task',
      'View, All tasks, 12 tasks',
    ]);
  });
});
