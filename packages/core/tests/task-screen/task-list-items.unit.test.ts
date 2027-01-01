import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('task list items', () => {
  it('keeps a task due yesterday due today until 4:00, and labels it Today', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      title: 'Pay rent',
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
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(items).toEqual([{ ...task, dueStatus: 'dueToday', dueText: 'Today', skipText: null }]);
  });

  it('converts a device time zone alias before deciding the day', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      title: 'Pay rent',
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
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Asia/Calcutta',
      now: '2026-12-17T22:30:00.000Z',
    });

    expect(items.map(item => item.dueStatus)).toEqual(['dueToday']);
  });

  it('uses the saved time zone in place of the device time zone', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      title: 'Pay rent',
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
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'automatic',
          timeZone: 'Europe/London',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(items.map(item => item.dueStatus)).toEqual(['overdue']);
  });

  it('keeps saying today for a task due today at 09:00 after it becomes overdue', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      title: 'Pay rent',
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
      due: { date: '2026-12-18', time: '09:00', isOptional: false },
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
      { dueStatus: 'overdue', dueText: 'Today 09:00' },
    ]);
  });

  it('keeps the due date of "Pay rent", due Monday, but is overdue on Tuesday only while its status is not terminal or archived', () => {
    const payRent = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      priority: 'none' as const,
      notes: '',
      groups: [],
      title: 'Pay rent',
      steps: [],
      due: { date: '2026-12-21', time: null, isOptional: false },
      repeat: null,
    };

    const items = toTaskListItems({
      tasks: [
        { ...payRent, status: 'ready' },
        { ...payRent, status: 'canceled' },
        { ...payRent, status: 'done' },
        { ...payRent, status: 'archived' },
      ],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-22T15:00:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: 'overdue', dueText: 'Mon' },
      { dueStatus: null, dueText: 'Mon' },
      { dueStatus: null, dueText: 'Mon' },
      { dueStatus: null, dueText: 'Mon' },
    ]);
  });
});
