import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('task list items', () => {
  it('keeps a task due yesterday due today until 4:00, and labels it by its calendar date', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-17', time: null },
    };

    const items = toTaskListItems({
      tasks: [task],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(items).toEqual([{ ...task, dueStatus: 'dueToday', dueText: 'due 17 Dec' }]);
  });

  it('converts a device time zone alias before deciding the day', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-18', time: null },
    };

    const items = toTaskListItems({
      tasks: [task],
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
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-17', time: null },
    };

    const items = toTaskListItems({
      tasks: [task],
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
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-18', time: '09:00' },
    };

    const items = toTaskListItems({
      tasks: [task],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: 'overdue', dueText: 'due today 09:00' },
    ]);
  });

  it('shows the date, the time, and the year only when it is not this year', () => {
    const steps = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
    ];
    const tasks = [
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        createdAt: '2026-12-10T10:00:00.000Z',
        title: 'Pay rent',
        steps,
        due: { date: '2026-12-16', time: '17:00' },
      },
      {
        id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22',
        createdAt: '2026-12-10T10:00:00.000Z',
        title: 'Renew passport',
        steps,
        due: { date: '2027-01-04', time: null },
      },
      {
        id: '7fae8d20-af5c-4c65-af40-2c3b6b9c1e33',
        createdAt: '2026-12-10T10:00:00.000Z',
        title: 'Water plants',
        steps,
        due: null,
      },
    ];

    const items = toTaskListItems({
      tasks,
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(({ dueStatus, dueText }) => ({ dueStatus, dueText }))).toEqual([
      { dueStatus: 'overdue', dueText: 'due 16 Dec 17:00' },
      { dueStatus: 'dueLater', dueText: 'due 4 Jan 2027' },
      { dueStatus: null, dueText: null },
    ]);
  });

  it('says today for a task due at 01:01 today after a day start of 2:00, and marks it overdue', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Sample overdue task',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Sample', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-12', time: '01:01' },
    };

    const items = toTaskListItems({
      tasks: [task],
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
      { dueStatus: 'overdue', dueText: 'due today 01:01' },
    ]);
  });

  it('says tomorrow for a task due on the next calendar date', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
      due: { date: '2026-12-19', time: '08:00' },
    };

    const items = toTaskListItems({
      tasks: [task],
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(item => item.dueText)).toEqual(['due tomorrow 08:00']);
  });
});
