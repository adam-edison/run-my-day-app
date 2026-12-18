import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('task view properties', () => {
  it('matches "due today" by your day at 1:00 on calendar Friday, a 02:00 Friday due time included', () => {
    const tasks = [
      toViewTask({ title: 'Pay rent', due: { date: '2026-12-17', time: null } }),
      toViewTask({ title: 'Book flight', due: { date: '2026-12-18', time: '02:00' } }),
      toViewTask({ title: 'Fix sink', due: null }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'due' as const,
      operator: 'is' as const,
      value: { daysFromToday: 0 },
    };

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [condition] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-18T06:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay rent', 'Book flight']);
  });

  it('matches tasks without a due date with "is empty"', () => {
    const tasks = [
      toViewTask({ title: 'Pay rent', due: { date: '2026-12-17', time: null } }),
      toViewTask({ title: 'Fix sink', due: null }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'due' as const,
      operator: 'isEmpty' as const,
    };

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [condition] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Fix sink']);
  });

  it('matches a created date on or after December 10 by your day', () => {
    const tasks = [
      toViewTask({ title: 'Late Wednesday', createdAt: '2026-12-10T08:30:00.000Z' }),
      toViewTask({ title: 'Thursday', createdAt: '2026-12-11T15:00:00.000Z' }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'createdAt' as const,
      operator: 'isOnOrAfter' as const,
      value: '2026-12-10',
    };

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [condition] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Thursday']);
  });

  it('matches titles without regard to letter case', () => {
    const tasks = [toViewTask({ title: 'Call Bank' }), toViewTask({ title: 'Call the dentist' })];
    const conditions = [
      {
        type: 'condition' as const,
        property: 'title' as const,
        operator: 'startsWith' as const,
        value: 'call',
      },
      {
        type: 'condition' as const,
        property: 'title' as const,
        operator: 'doesNotContain' as const,
        value: 'DENTIST',
      },
    ];

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Call Bank']);
  });

  it('matches the estimate in seconds and the number of steps', () => {
    const step = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Dishes',
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      status: 'ready' as const,
      timeSpentSeconds: null,
    };
    const tasks = [
      toViewTask({ title: 'Clean kitchen', steps: [step, { ...step, id: crypto.randomUUID() }] }),
      toViewTask({
        title: 'Water plants',
        steps: [{ ...step, estimateSeconds: 1500, loopCount: 1, waitForDone: false }],
      }),
      toViewTask({
        title: 'Take vitamins',
        steps: [{ ...step, estimateSeconds: 60, loopCount: 1, waitForDone: false }],
      }),
    ];
    const conditions = [
      {
        type: 'condition' as const,
        property: 'estimate' as const,
        operator: 'greaterThanOrEqualTo' as const,
        value: 1200,
      },
      {
        type: 'condition' as const,
        property: 'steps' as const,
        operator: 'lessThan' as const,
        value: 2,
      },
    ];

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Water plants']);
  });

  it('includes or excludes the tasks that belong to a routine', () => {
    const stretch = toViewTask({ title: 'Stretch' });
    const callBank = toViewTask({ title: 'Call bank' });
    const context = toNewYorkContext('2026-12-15T15:00:00.000Z', [stretch]);
    const included = toTaskViewTasks(
      {
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'routine', operator: 'is', value: true }],
        },
        sorts: [],
      },
      [stretch, callBank],
      context
    );
    const excluded = toTaskViewTasks(
      {
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'routine', operator: 'is', value: false }],
        },
        sorts: [],
      },
      [stretch, callBank],
      context
    );

    expect(toTitles(included)).toEqual(['Stretch']);
    expect(toTitles(excluded)).toEqual(['Call bank']);
  });

  it('matches high and urgent priority with "is any of", and sorts urgent first', () => {
    const tasks = [
      toViewTask({ title: 'Reply to boss', priority: 'high' }),
      toViewTask({ title: 'Newsletter', priority: 'none' }),
      toViewTask({ title: 'Fix outage', priority: 'urgent' }),
      toViewTask({ title: 'Invoice', priority: 'low' }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'priority' as const,
      operator: 'isAnyOf' as const,
      value: ['high', 'urgent'],
    };

    const shown = toTaskViewTasks(
      {
        filter: { type: 'group', match: 'all', conditions: [condition] },
        sorts: [{ property: 'priority', direction: 'descending' }],
      },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Fix outage', 'Reply to boss']);
  });

  it('matches recurring tasks with "repeat is true"', () => {
    const tasks = [
      toViewTask({
        title: 'Water plants',
        due: { date: '2026-12-14', time: null },
        repeat: { type: 'completionDate', interval: 2, unit: 'days', ends: { type: 'never' } },
      }),
      toViewTask({ title: 'Fix sink' }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'repeat' as const,
      operator: 'is' as const,
      value: true,
    };

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [condition] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Water plants']);
  });
});
