import { describe, expect, it } from 'vitest';

import {
  toRunEndedEvent,
  toRunHistoryDetails,
  toRunStartedEvent,
  toStepRunEvent,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

describe('Details of a routine run in History', () => {
  it('shows the run details of the run start, the step run, and the run end', () => {
    const runId = '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f';
    const stepId = '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a';
    const events = [
      toRunStartedEvent(runId, 'Evening', '2026-03-03T08:00:00.000Z'),
      toStepRunEvent(runId, {
        stepId,
        routineName: 'Evening',
        startedAt: '2026-03-03T08:00:00.000Z',
        estimateSeconds: 120,
        realSeconds: 90,
      }),
      toRunEndedEvent(runId, 'Evening', '2026-03-03T08:02:00.000Z'),
    ];
    const tasks = [toTaskWithSteps([{ id: stepId, title: 'Brush teeth' }])];

    const details = toRunHistoryDetails({ events, tasks, kind: 'all', search: '' });

    expect(details).toEqual([
      [
        'Routine, Today, Tue, Mar 3, 08:02',
        [
          { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
          { label: 'Started', type: 'value', value: { type: 'text', text: '08:00' } },
          { label: 'Done', type: 'value', value: { type: 'text', text: '1 step' } },
          { label: 'Result', type: 'value', value: { type: 'text', text: 'Complete' } },
        ],
      ],
      [
        'Step, Today, Tue, Mar 3, 08:00',
        [
          { label: 'Task', type: 'value', value: { type: 'text', text: 'Get ready' } },
          { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
          { label: 'Length', type: 'value', value: { type: 'text', text: '2 min' } },
          { label: 'Time spent', type: 'value', value: { type: 'text', text: '1 min 30 s' } },
          { label: 'Result', type: 'value', value: { type: 'text', text: 'Done' } },
        ],
      ],
      [
        'Routine, Today, Tue, Mar 3, 08:00',
        [{ label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } }],
      ],
    ]);
  });

  it('opens a run that ended after midnight to its start with the day it started', () => {
    const runId = '4d5e6f7a-8b9c-4d0e-8f1a-3c4d5e6f7a8b';
    const events = [
      toRunStartedEvent(runId, 'Evening', '2026-03-02T23:50:00.000Z'),
      toRunEndedEvent(runId, 'Evening', '2026-03-03T08:02:00.000Z'),
    ];

    const [endDetails] = toRunHistoryDetails({ events, tasks: [], kind: 'all', search: '' });

    expect(endDetails).toEqual([
      'Routine, Today, Tue, Mar 3, 08:02',
      [
        { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
        {
          label: 'Started',
          type: 'value',
          value: { type: 'text', text: 'Yesterday, Mon, Mar 2, 23:50' },
        },
        { label: 'Done', type: 'value', value: { type: 'text', text: '0 steps' } },
        { label: 'Result', type: 'value', value: { type: 'text', text: 'Complete' } },
      ],
    ]);
  });

  it('opens a run end without its start when the start is no longer in the log', () => {
    const runId = '5e6f7a8b-9c0d-4e1f-8a2b-4d5e6f7a8b9c';
    const events = [toRunEndedEvent(runId, 'Evening', '2026-03-03T08:02:00.000Z')];

    const [endDetails] = toRunHistoryDetails({ events, tasks: [], kind: 'all', search: '' });

    expect(endDetails).toEqual([
      'Routine, Today, Tue, Mar 3, 08:02',
      [
        { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
        { label: 'Done', type: 'value', value: { type: 'text', text: '0 steps' } },
        { label: 'Result', type: 'value', value: { type: 'text', text: 'Complete' } },
      ],
    ]);
  });
});
