import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('due text in task list items', () => {
  it('names a weekday up to 6 days before or after today, and gives other dates a month and day', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay rent',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const dueDates = [
      { date: '2026-12-11', time: null, isOptional: false },
      { date: '2026-12-12', time: '17:00', isOptional: false },
      { date: '2026-12-18', time: null, isOptional: false },
      { date: '2026-12-24', time: '08:30', isOptional: false },
      { date: '2026-12-25', time: null, isOptional: false },
      { date: '2027-01-04', time: null, isOptional: false },
      { date: '2025-12-18', time: null, isOptional: false },
    ];
    const tasks = dueDates.map((due, index) => ({
      id: `5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c1${index}`,
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      title: 'Pay rent',
      steps,
      groups: [],
      due,
      repeat: null,
    }));

    const items = toTaskListItems({
      tasks,
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: 'overdue', dueText: 'Dec 11' },
      { dueStatus: 'overdue', dueText: 'Sat 17:00' },
      { dueStatus: 'dueToday', dueText: 'Today' },
      { dueStatus: 'dueLater', dueText: 'Thu 08:30' },
      { dueStatus: 'dueLater', dueText: 'Dec 25' },
      { dueStatus: 'dueLater', dueText: 'Jan 4 2027' },
      { dueStatus: 'overdue', dueText: 'Dec 18 2025' },
    ]);
  });

  it('shows no due text for a task without a due date', () => {
    const task = {
      id: '7fae8d20-af5c-4c65-af40-2c3b6b9c1e33',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      title: 'Water plants',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: null, dueText: null },
    ]);
  });

  it('gives the weekday of a task due at 01:01 today after a day start of 2:00, and marks it overdue', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Sample overdue task',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Sample',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: { date: '2026-12-12', time: '01:01', isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '02:00',
          timeZoneMode: 'automatic',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-12T08:14:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: 'overdue', dueText: 'Sat 01:01' },
    ]);
  });

  it('says tomorrow, with no date, for a task due the next day', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: { date: '2026-12-19', time: '08:00', isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(item => item.dueText)).toEqual(['Tomorrow 08:00']);
  });
});
