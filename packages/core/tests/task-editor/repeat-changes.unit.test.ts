import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';

describe('repeat in the task editor', () => {
  it('saves the Weekly preset as weekly on the day of the week of the due date', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const changes = parseTaskChanges({
      title: 'Take out recycling',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-12-15', time: '' },
      repeat: {
        preset: 'weekly',
        interval: '1',
        unit: 'weeks',
        days: [],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '',
      },
    });

    expect(changes.data?.repeat).toEqual({
      rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
      startDate: '2026-12-15',
    });
  });

  it('saves a custom repeat 7 days after completion', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const changes = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: ' 7 ',
        unit: 'daysAfterCompletion',
        days: ['friday'],
        monthlyOn: 'position',
        dayOfMonth: 1,
        month: 1,
        position: 2,
        positionDay: 'tuesday',
        startDate: '2026-06-01',
      },
    });

    expect(changes.data?.repeat).toEqual({
      rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
      startDate: '2026-06-01',
    });
  });

  it('saves chosen days in week order and the 2nd Tuesday of each month', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const weekly = parseTaskChanges({
      title: 'Push-ups',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Push-ups',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1',
        unit: 'weeks',
        days: ['friday', 'monday', 'wednesday'],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '2026-06-09',
      },
    });
    const monthly = parseTaskChanges({
      title: 'Team meeting',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Team meeting',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-06-09', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1',
        unit: 'months',
        days: [],
        monthlyOn: 'position',
        dayOfMonth: 1,
        month: 1,
        position: 2,
        positionDay: 'tuesday',
        startDate: '2026-06-09',
      },
    });

    expect([weekly.data?.repeat?.rule, monthly.data?.repeat?.rule]).toEqual([
      { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
      {
        frequency: 'monthly',
        interval: 1,
        on: { type: 'position', position: 2, day: 'tuesday' },
      },
    ]);
  });

  it('asks for a due date for a repeat and a whole number for its interval', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const noDue = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '', time: '' },
      repeat: {
        preset: 'daily',
        interval: '1',
        unit: 'weeks',
        days: [],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '2026-06-01',
      },
    });
    const badInterval = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1.5',
        unit: 'weeks',
        days: [],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '2026-06-01',
      },
    });

    expect(toTaskChangeErrors(noDue.error?.issues ?? [])).toMatchObject({
      dueDateError: 'Enter a due date for this repeat.',
      repeatError: null,
    });
    expect(toTaskChangeErrors(badInterval.error?.issues ?? [])).toMatchObject({
      dueDateError: null,
      repeatError: 'Enter a whole number, such as 7.',
    });
  });
});
