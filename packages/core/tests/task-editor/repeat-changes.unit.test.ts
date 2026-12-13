import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';
import { emptyRepeatDraft } from '../../src/task/task';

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
      repeat: { ...emptyRepeatDraft, preset: 'weekly' },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
      ends: { type: 'never' },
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
        ...emptyRepeatDraft,
        preset: 'custom',
        type: 'completionDate',
        interval: ' 7 ',
        unit: 'days',
        days: ['friday'],
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'completionDate',
      interval: 7,
      unit: 'days',
      ends: { type: 'never' },
    });
  });

  it('saves chosen days in week order, and the 2nd Tuesday from a due date on Tuesday the 9th', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [
      {
        key: stepId,
        title: 'Push-ups',
        estimateSeconds: 300,
        status: 'ready' as const,
      },
    ];
    const weekly = parseTaskChanges({
      title: 'Push-ups',
      status: 'ready',
      steps,
      due: { date: '2026-06-01', time: '' },
      repeat: {
        ...emptyRepeatDraft,
        preset: 'custom',
        unit: 'weeks',
        days: ['friday', 'monday', 'wednesday'],
      },
    });
    const monthly = parseTaskChanges({
      title: 'Push-ups',
      status: 'ready',
      steps,
      due: { date: '2026-06-09', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'custom', unit: 'months', monthlyOn: 'position' },
    });

    expect([weekly.data?.repeat, monthly.data?.repeat]).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: 2, day: 'tuesday' },
        },
        ends: { type: 'never' },
      },
    ]);
  });

  it('asks for a due date for a repeat and a whole number for its interval', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [
      {
        key: stepId,
        title: 'Water plants',
        estimateSeconds: 300,
        status: 'ready' as const,
      },
    ];
    const noDue = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps,
      due: { date: '', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'daily' },
    });
    const badInterval = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps,
      due: { date: '2026-06-01', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'custom', interval: '1.5' },
    });

    expect(toTaskChangeErrors(noDue.error?.issues ?? [])).toMatchObject({
      dueDateError: 'Enter a due date for this repeat.',
      repeatError: null,
    });
    expect(toTaskChangeErrors(badInterval.error?.issues ?? [])).toMatchObject({
      dueDateError: null,
      repeatError: 'Enter how often it repeats as a whole number, such as 7.',
    });
  });

  it('names the times left and Skip weekends in their errors', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [
      { key: stepId, title: 'Water plants', estimateSeconds: 300, status: 'ready' as const },
    ];
    const noTimesLeft = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps,
      due: { date: '2026-06-01', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'afterCount', endCount: '0' },
    });
    const sameWeekday = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps,
      due: { date: '2026-06-01', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'custom', interval: '14', skipWeekends: true },
    });

    expect(toTaskChangeErrors(noTimesLeft.error?.issues ?? [])).toMatchObject({
      repeatError: 'Enter the times left as a number from 1 to 999.',
    });
    expect(toTaskChangeErrors(sameWeekday.error?.issues ?? [])).toMatchObject({
      repeatError:
        'Every 7, 14, or 21 days always lands on the same day of the week. ' +
        'Turn off Skip weekends or change the number.',
    });
  });
});
