import { describe, expect, it } from 'vitest';

import {
  toFoundChoices,
  toPickedTasks,
  toTaskViewChoices,
} from '../../src/task-view-picker/picked-tasks.helpers';
import { toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('tasks picked by a view and a search', () => {
  it('finds "Clean kitchen" by its step "Dishes" and "Wash dishes" by its title', () => {
    const step = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Dishes',
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const tasks = [
      toViewTask({ title: 'Clean kitchen', steps: [step] }),
      toViewTask({ title: 'Wash dishes' }),
      toViewTask({ title: 'Pay rent' }),
    ];

    const picked = toPickedTasks({
      tasks,
      view: null,
      search: '  DISH ',
      routineTaskIds: [],
      skippedTasks: [],
      labels: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-15T15:00:00.000Z',
    });

    expect(toTitles(picked)).toEqual(['Clean kitchen', 'Wash dishes']);
  });

  it('keeps the tasks that match both the chosen view and the search, and every task for All tasks with no search', () => {
    const tasks = [
      toViewTask({ title: 'Reply to boss', status: 'started' }),
      toViewTask({ title: 'Reply to Sam', status: 'ready' }),
      toViewTask({ title: 'Call the dentist', status: 'ready' }),
    ];
    const startedView = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-01T15:00:00.000Z',
      name: 'Started',
      manualOrder: [],
      limit: null,
      filter: {
        type: 'group' as const,
        match: 'all' as const,
        conditions: [
          {
            type: 'condition' as const,
            property: 'status' as const,
            operator: 'is' as const,
            value: 'started',
          },
        ],
      },
      sorts: [],
    };
    const input = {
      tasks,
      search: 'reply',
      routineTaskIds: [],
      skippedTasks: [],
      labels: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-15T15:00:00.000Z',
    };

    const inView = toPickedTasks({ ...input, view: startedView });
    const inAllTasks = toPickedTasks({ ...input, view: null, search: '' });

    expect(toTitles(inView)).toEqual(['Reply to boss']);
    expect(toTitles(inAllTasks)).toEqual(['Reply to boss', 'Reply to Sam', 'Call the dentist']);
  });

  it('counts the tasks of each view without the search, and finds views by name', () => {
    const tasks = [
      toViewTask({ title: 'Reply to boss', status: 'started' }),
      toViewTask({ title: 'Pay rent', status: 'ready' }),
    ];
    const views = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Not started',
        manualOrder: [],
        limit: null,
        filter: {
          type: 'group' as const,
          match: 'all' as const,
          conditions: [
            {
              type: 'condition' as const,
              property: 'status' as const,
              operator: 'isNot' as const,
              value: 'started',
            },
          ],
        },
        sorts: [],
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Not ready',
        manualOrder: [],
        limit: null,
        filter: {
          type: 'group' as const,
          match: 'all' as const,
          conditions: [
            {
              type: 'condition' as const,
              property: 'status' as const,
              operator: 'isNot' as const,
              value: 'ready',
            },
          ],
        },
        sorts: [],
      },
    ];

    const choices = toTaskViewChoices(views, {
      tasks,
      view: null,
      search: 'boss',
      routineTaskIds: [],
      skippedTasks: [],
      labels: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-15T15:00:00.000Z',
    });

    expect(choices.map(({ name, count }) => [name, count])).toEqual([
      ['Not started', 1],
      ['Not ready', 1],
    ]);
    expect(toFoundChoices(choices, ' ready').map(choice => choice.name)).toEqual(['Not ready']);
  });
});
