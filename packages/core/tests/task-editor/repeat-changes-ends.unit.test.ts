import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';
import { emptyRepeatDraft } from '../../src/task/task';

describe('repeat settings and ends in the task editor', () => {
  it('saves every 3 days skipping weekends, ending after 5 times', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const changes = parseTaskChanges({
      title: 'Stretch',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Stretch',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-12-16', time: '' },
      repeat: {
        ...emptyRepeatDraft,
        preset: 'custom',
        interval: '3',
        unit: 'days',
        skipWeekends: true,
        ends: 'afterCount',
        endCount: '5',
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'dueDates',
      rule: { frequency: 'daily', interval: 3, skipWeekends: true },
      ends: { type: 'afterCount', count: 5 },
    });
  });

  it('saves the Daily preset ending on December 31, 2026', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const changes = parseTaskChanges({
      title: 'Stretch',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Stretch',
          estimateSeconds: 300,
          status: 'ready',
        },
      ],
      due: { date: '2026-12-16', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'onDate', endDate: '2026-12-31' },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'dueDates',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'onDate', date: '2026-12-31' },
    });
  });

  it('saves specific dates once each, in date order', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const changes = parseTaskChanges({
      title: 'Dentist',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Dentist',
          estimateSeconds: 3600,
          status: 'ready',
        },
      ],
      due: { date: '2026-12-16', time: '' },
      repeat: {
        ...emptyRepeatDraft,
        preset: 'custom',
        type: 'specificDates',
        dates: ['2027-04-19', '2026-12-16', '2027-04-19', '2027-03-03'],
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'specificDates',
      dates: ['2026-12-16', '2027-03-03', '2027-04-19'],
    });
  });

  it('asks for the end date, and for at least one day of the week', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [
      {
        key: stepId,
        title: 'Stretch',
        estimateSeconds: 300,
        status: 'ready' as const,
      },
    ];
    const noEndDate = parseTaskChanges({
      title: 'Stretch',
      status: 'ready',
      steps,
      due: { date: '2026-12-16', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'onDate', endDate: '' },
    });
    const noDays = parseTaskChanges({
      title: 'Stretch',
      status: 'ready',
      steps,
      due: { date: '2026-12-16', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'custom', unit: 'weeks', days: [] },
    });

    expect(toTaskChangeErrors(noEndDate.error?.issues ?? [])).toMatchObject({
      repeatError: 'Enter the end date.',
    });
    expect(toTaskChangeErrors(noDays.error?.issues ?? [])).toMatchObject({
      repeatError: 'Choose at least one day.',
    });
  });
});
