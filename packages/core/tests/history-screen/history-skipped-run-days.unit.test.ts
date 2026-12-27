import { describe, expect, it } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  toRunHistoryDetails,
  toRunHistoryRows,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

const stepId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';

const events: ActivityEvent[] = [
  {
    id: '1a2b3c4d-5e6f-4a7b-8c8d-9e0f1a2b3c4d',
    occurredAt: '2026-03-03T07:04:00.000Z',
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      estimateSeconds: 600,
      realSeconds: 0,
      outcome: 'skipped',
    },
  },
];

const tasks = [toTaskWithSteps([{ id: stepId, title: 'Stretch' }])];

describe('History days with a skipped step', () => {
  it('shows Skipped instead of the real time, and finds the row in a search for "skipped"', () => {
    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: 'skipped' });

    expect(rows).toEqual([['07:04', 'Stretch', 'step', 'Skipped']]);
  });

  it('opens Stretch to its estimate of 10 min, a real time of 0 min, and the result Skipped', () => {
    const [[, fields] = []] = toRunHistoryDetails({ events, tasks, kind: 'step', search: '' });

    expect(fields?.slice(2)).toEqual([
      { label: 'Length', type: 'value', value: { type: 'text', text: '10 min' } },
      { label: 'Time spent', type: 'value', value: { type: 'text', text: '0 min' } },
      { label: 'Result', type: 'value', value: { type: 'text', text: 'Skipped' } },
    ]);
  });
});
