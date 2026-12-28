import { describe, expect, it } from 'vitest';

import { deleteLabel, withReplacedFilterLabels } from '../../src/label/label';
import { toNewTaskValues } from '../../src/task-view-picker/new-task-values.helpers';
import type { TaskViewCondition } from '../../src/task-view/task-view.domain';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { gardenId, homeId, toCategory, toTag, workId } from '../_fixtures/label/labels';
import { toAllFilter } from '../_fixtures/task-view/view-filters';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

const callsId = 'a1b2c3d4-0000-4000-8000-000000000021';
const townId = 'a1b2c3d4-0000-4000-8000-000000000022';

const filterLabels = [
  toTag(homeId, 'Home'),
  toTag(gardenId, 'Garden', { parentId: homeId }),
  toCategory(workId, 'Work'),
];
const filterTasks = [
  toViewTask({ title: 'Fix gate', tagIds: [homeId] }),
  toViewTask({ title: 'Water plants', tagIds: [gardenId] }),
  toViewTask({ title: 'Send report', categoryId: workId }),
];

const defaults = {
  status: 'inbox' as const,
  priority: 'none' as const,
  categoryId: null,
  tagIds: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};
const viewLabels = [
  toCategory(homeId, 'Home'),
  toCategory(workId, 'Work'),
  toTag(callsId, 'Calls'),
  toTag(townId, 'Town'),
];

describe('a task view that filters by tag or category', () => {
  it.each<[string, Omit<TaskViewCondition, 'type'>, string[]]>([
    [
      'tag is any of (Home)',
      { property: 'tags', operator: 'isAnyOf', value: [homeId] },
      ['Fix gate', 'Water plants'],
    ],
    [
      'tag is any of (Garden)',
      { property: 'tags', operator: 'isAnyOf', value: [gardenId] },
      ['Water plants'],
    ],
    [
      'tag is none of (Home)',
      { property: 'tags', operator: 'isNoneOf', value: [homeId] },
      ['Send report'],
    ],
    ['tag is empty', { property: 'tags', operator: 'isEmpty' }, ['Send report']],
    [
      'category is any of (Work)',
      { property: 'category', operator: 'isAnyOf', value: [workId] },
      ['Send report'],
    ],
    [
      'category is none of (Work)',
      { property: 'category', operator: 'isNoneOf', value: [workId] },
      ['Fix gate', 'Water plants'],
    ],
    ['category is not empty', { property: 'category', operator: 'isNotEmpty' }, ['Send report']],
  ])('for "%s" with %j shows %j', (_name, condition, expected) => {
    const context = { ...toNewYorkContext('2026-12-15T15:00:00.000Z'), labels: filterLabels };
    const query = { filter: toAllFilter(condition), sorts: [] };

    const shown = toTaskViewTasks(query, filterTasks, context);

    expect(toTitles(shown)).toEqual(expected);
  });
});

describe('deleting the tags that the task view "Errands" lists', () => {
  it('keeps "tag is any of (Town)" after Calls is deleted, and only "status is Ready" after Town is deleted', () => {
    const labels = [toTag(callsId, 'Calls'), toTag(townId, 'Town')];
    const isReady = { property: 'status' as const, operator: 'is' as const, value: 'ready' };
    const errands = toAllFilter(
      { property: 'tags', operator: 'isAnyOf', value: [callsId, townId] },
      isReady
    );

    const withoutCalls = deleteLabel(labels, { id: callsId });
    const callsReplacements = withoutCalls.type === 'changed' ? withoutCalls.replacements : [];
    const afterCalls = withReplacedFilterLabels(errands, callsReplacements);
    const afterTown = withReplacedFilterLabels(afterCalls, [{ id: townId, newId: null }]);

    expect(afterCalls).toEqual(
      toAllFilter({ property: 'tags', operator: 'isAnyOf', value: [townId] }, isReady)
    );
    expect(afterTown).toEqual(toAllFilter(isReady));
  });

  it('removes a group that is left with no conditions', () => {
    const group = toAllFilter({ property: 'tags', operator: 'isNoneOf', value: [townId] });
    const filter = { type: 'group' as const, match: 'all' as const, conditions: [group] };

    const after = withReplacedFilterLabels(filter, [{ id: townId, newId: null }]);

    expect(after.conditions).toEqual([]);
  });
});

describe('the category and the tag a new task takes from a task view', () => {
  it('takes Home for "category is any of (Home, Work)", and Calls for "tag is any of (Calls, Town)"', () => {
    const filter = toAllFilter(
      { property: 'category', operator: 'isAnyOf', value: [homeId, workId] },
      { property: 'tags', operator: 'isAnyOf', value: [callsId, townId] }
    );

    const values = toNewTaskValues({ filter, defaults, labels: viewLabels, today: '2026-12-16' });

    expect([values.categoryId, values.tagIds]).toEqual([homeId, [callsId]]);
  });
});
