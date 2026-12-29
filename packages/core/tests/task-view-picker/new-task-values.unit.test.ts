import { describe, expect, it } from 'vitest';

import {
  toNewTaskValues,
  withNewTaskValues,
} from '../../src/task-view-picker/new-task-values.helpers';
import { recentlyAddedTaskView } from '../../src/task-view-picker/built-in-task-views.domain';
import type { TaskViewGroup } from '../../src/task-view/task-view.domain';
import { toAllFilter } from '../_fixtures/task-view/view-filters';

const defaults = {
  status: 'ready' as const,
  priority: 'none' as const,
  categoryId: null,
  tagIds: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};

const today = '2026-12-16';

describe('the values a new task takes from the view filter', () => {
  it('keeps Ready, no priority, and no due date for a view whose filter has no conditions', () => {
    const values = toNewTaskValues({ filter: toAllFilter(), defaults, labels: [], today });

    expect(values).toEqual({
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    });
  });

  it('keeps Ready, no priority, and no due date for the Recently Added view', () => {
    const { filter } = recentlyAddedTaskView;

    const values = toNewTaskValues({ filter, defaults, labels: [], today });

    expect(values).toEqual({
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    });
  });

  it('takes Started for "status is Started"', () => {
    const filter = toAllFilter({ property: 'status', operator: 'is', value: 'started' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).status).toBe('started');
  });

  it('keeps Ready, the default, for "status is any of (Started, Ready)"', () => {
    const filter = toAllFilter({
      property: 'status',
      operator: 'isAnyOf',
      value: ['started', 'ready'],
    });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).status).toBe('ready');
  });

  it('keeps Ready and takes High for "priority is High"', () => {
    const filter = toAllFilter({ property: 'priority', operator: 'is', value: 'high' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today })).toEqual({
      status: 'ready',
      priority: 'high',
      categoryId: null,
      tagIds: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    });
  });

  it('takes today, December 16, for "due is not empty"', () => {
    const filter = toAllFilter({ property: 'due', operator: 'isNotEmpty' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).due).toEqual({
      date: '2026-12-16',
      time: '',
      isOptional: false,
    });
  });

  it('takes today, December 16, for "due before Friday"', () => {
    const filter = toAllFilter({ property: 'due', operator: 'isBefore', value: '2026-12-18' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).due).toEqual({
      date: '2026-12-16',
      time: '',
      isOptional: false,
    });
  });

  it('takes December 24 for "due is December 24"', () => {
    const filter = toAllFilter({ property: 'due', operator: 'is', value: '2026-12-24' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).due).toEqual({
      date: '2026-12-24',
      time: '',
      isOptional: false,
    });
  });

  it('keeps no due date for "due is empty"', () => {
    const filter = toAllFilter({ property: 'due', operator: 'isEmpty' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).due).toEqual({
      date: '',
      time: '',
      isOptional: false,
    });
  });

  it('keeps Ready for "status is Done", because a new task cannot be Done', () => {
    const filter = toAllFilter({ property: 'status', operator: 'is', value: 'done' });

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).status).toBe('ready');
  });

  it('takes Started and a due date 2 days from today from conditions inside a nested group', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [
        toAllFilter(
          { property: 'status', operator: 'is', value: 'started' },
          { property: 'due', operator: 'is', value: { daysFromToday: 2 } }
        ),
      ],
    };

    expect(toNewTaskValues({ filter, defaults, labels: [], today })).toEqual({
      status: 'started',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      due: { date: '2026-12-18', time: '', isOptional: false },
      repeat: null,
    });
  });

  it('takes Started, which matches both "status is not Canceled" and "status is Started"', () => {
    const filter = toAllFilter(
      { property: 'status', operator: 'isNot', value: 'canceled' },
      { property: 'status', operator: 'is', value: 'started' }
    );

    expect(toNewTaskValues({ filter, defaults, labels: [], today }).status).toBe('started');
  });

  it('keeps Started chosen before adding in a "status is Ready" view', () => {
    const filter = toAllFilter({ property: 'status', operator: 'is', value: 'ready' });
    const values = toNewTaskValues({ filter, defaults, labels: [], today });
    const draft = { ...defaults, title: 'Call bank', status: 'started' as const };

    const added = withNewTaskValues(draft, ['status'], values);

    expect(added.status).toBe('started');
  });

  it('takes the view values for every field not chosen before adding', () => {
    const filter = toAllFilter(
      { property: 'status', operator: 'is', value: 'started' },
      { property: 'due', operator: 'isNotEmpty' }
    );
    const values = toNewTaskValues({ filter, defaults, labels: [], today });
    const draft = { ...defaults, title: 'Pay rent', priority: 'high' as const };

    const added = withNewTaskValues(draft, ['priority'], values);

    expect(added).toEqual({
      title: 'Pay rent',
      status: 'started',
      priority: 'high',
      categoryId: null,
      tagIds: [],
      due: { date: '2026-12-16', time: '', isOptional: false },
      repeat: null,
    });
  });

  it('keeps the due date and repeat chosen before adding in a "repeat is checked" view', () => {
    const filter = toAllFilter({ property: 'repeat', operator: 'is', value: true });
    const values = toNewTaskValues({ filter, defaults, labels: [], today });
    const draft = {
      ...defaults,
      title: 'Water plants',
      due: { date: '2026-12-20', time: '', isOptional: false },
    };

    const added = withNewTaskValues(draft, ['due'], values);

    expect(added).toEqual({ ...draft, status: 'ready', priority: 'none', repeat: null });
  });
});
