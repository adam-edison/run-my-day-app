import { describe, expect, it } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import { toTaskHistoryEntries } from '../_fixtures/history-screen/task-history';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';

const meditate = {
  ...toTwoDeviceTask('Meditate', [toTwoDeviceStep('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01', 'Sit')]),
  extraCompletions: true,
};
const event = { itemType: 'task' as const, itemId: meditate.id };
const extraCompletion: ActivityEvent = {
  ...event,
  id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
  occurredAt: '2026-12-18T10:00:00.000Z',
  eventType: 'extraCompletion',
  changes: { due: { date: '2026-12-24', time: null, isOptional: false } },
};

describe('extra completions in History', () => {
  it('shows "Extra completion" on the task, with its due date in the details', () => {
    const [entry] = toTaskHistoryEntries(meditate, [extraCompletion]);

    expect(entry).toMatchObject({ title: 'Meditate', kind: 'task', change: 'Extra completion' });
    expect(entry?.details.fields).toEqual([
      { label: 'Due', type: 'value', value: { type: 'text', text: 'Dec 24' } },
    ]);
  });

  it('finds the entry by "extra", and not by "done"', () => {
    const found = toTaskHistoryEntries(meditate, [extraCompletion], 'extra');
    const notFound = toTaskHistoryEntries(meditate, [extraCompletion], 'done');

    expect(found.map(entry => entry.title)).toEqual(['Meditate']);
    expect(notFound).toEqual([]);
  });

  it('shows the setting that went from Off to On in the details of the edit', () => {
    const [entry] = toTaskHistoryEntries(meditate, [
      {
        ...event,
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt: '2026-12-18T09:00:00.000Z',
        eventType: 'edited',
        changes: { extraCompletions: { old: false, new: true } },
      },
    ]);

    expect(entry).toMatchObject({ change: 'Edited' });
    expect(entry?.details.fields).toEqual([
      {
        label: 'Extra completions',
        type: 'change',
        before: { type: 'text', text: 'Off' },
        after: { type: 'text', text: 'On' },
      },
    ]);
  });
});
