import { describe, expect, it } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  toRunHistoryDetails,
  toRunHistoryRows,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

const stepId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';

const changes = {
  runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
  routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
  routineName: 'Morning routine',
  taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
};

const events: ActivityEvent[] = [
  {
    id: '1a2b3c4d-5e6f-4a7b-8c8d-9e0f1a2b3c4d',
    occurredAt: '2026-03-03T07:04:00.000Z',
    itemType: 'step',
    itemId: stepId,
    eventType: 'paused',
    changes: { ...changes, lengthSeconds: null },
  },
  {
    id: '2b3c4d5e-6f7a-4b8c-9d9e-0f1a2b3c4d5e',
    occurredAt: '2026-03-03T07:06:00.000Z',
    itemType: 'step',
    itemId: stepId,
    eventType: 'resumed',
    changes,
  },
  {
    id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
    occurredAt: '2026-03-03T07:08:00.000Z',
    itemType: 'step',
    itemId: stepId,
    eventType: 'paused',
    changes: { ...changes, lengthSeconds: 5400 },
  },
];

const tasks = [toTaskWithSteps([{ id: stepId, title: 'Dishes' }])];

describe('History days with a paused run', () => {
  it('shows each pause as Paused and each resume as Resumed on the step', () => {
    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: '' });

    expect(rows).toEqual([
      ['07:08', 'Dishes', 'step', 'Paused'],
      ['07:06', 'Dishes', 'step', 'Resumed'],
      ['07:04', 'Dishes', 'step', 'Paused'],
    ]);
  });

  it('opens a timed pause to its length, and a resume and a pause without a length to only the task and the routine', () => {
    const task = { label: 'Task', type: 'value', value: { type: 'text', text: 'Get ready' } };
    const routine = {
      label: 'Routine',
      type: 'value',
      value: { type: 'text', text: 'Morning routine' },
    };
    const length = { label: 'Length', type: 'value', value: { type: 'text', text: '1 h 30 min' } };

    const details = toRunHistoryDetails({ events, tasks, kind: 'step', search: '' });

    expect(details).toEqual([
      ['Step, Today, Tue, Mar 3, 07:08', [task, routine, length]],
      ['Step, Today, Tue, Mar 3, 07:06', [task, routine]],
      ['Step, Today, Tue, Mar 3, 07:04', [task, routine]],
    ]);
  });

  it('finds only the Paused rows in a search for "paused", and every row in a search for the routine', () => {
    const paused = toRunHistoryRows({ events, tasks, kind: 'all', search: 'paused' });
    const ofRoutine = toRunHistoryRows({ events, tasks, kind: 'all', search: 'morning' });

    expect(paused.map(([time]) => time)).toEqual(['07:08', '07:04']);
    expect(ofRoutine.map(([time]) => time)).toEqual(['07:08', '07:06', '07:04']);
  });
});
