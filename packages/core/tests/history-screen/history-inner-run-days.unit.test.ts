import { describe, expect, it } from 'vitest';

import {
  toInnerRunEndedEvent,
  toRunEndedEvent,
  toRunHistoryDetails,
  toRunHistoryRows,
  toRunStartedEvent,
  toStepRunEvent,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

describe('History days with a run of a routine inside a routine', () => {
  it('shows the start and end of Cleaning routine between those of Morning routine, each with its own done steps', () => {
    const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const cleaningRunId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
    const makeBedId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';
    const wipeId = '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c';
    const events = [
      toRunStartedEvent(morningRunId, 'Morning routine', '2026-03-03T08:00:00.000Z'),
      toStepRunEvent(morningRunId, {
        stepId: makeBedId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T08:00:00.000Z',
        estimateSeconds: 300,
        realSeconds: 300,
      }),
      toRunStartedEvent(cleaningRunId, 'Cleaning routine', '2026-03-03T08:05:00.000Z'),
      toStepRunEvent(morningRunId, {
        stepId: wipeId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T08:05:00.000Z',
        estimateSeconds: 600,
        realSeconds: 600,
      }),
      toInnerRunEndedEvent(
        { runId: cleaningRunId, routineName: 'Cleaning routine', doneStepCount: 1 },
        '2026-03-03T08:15:00.000Z'
      ),
      toRunEndedEvent(morningRunId, 'Morning routine', '2026-03-03T08:15:00.000Z'),
    ];
    const tasks = [
      toTaskWithSteps([
        { id: makeBedId, title: 'Make bed' },
        { id: wipeId, title: 'Wipe counter' },
      ]),
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'routine', search: '' });
    const [morningEnd, cleaningEnd] = toRunHistoryDetails({
      events,
      tasks,
      kind: 'routine',
      search: '',
    });

    expect(rows).toEqual([
      ['08:15', 'Morning routine', 'routine', 'Run ended'],
      ['08:15', 'Cleaning routine', 'routine', 'Run ended'],
      ['08:05', 'Cleaning routine', 'routine', 'Run started'],
      ['08:00', 'Morning routine', 'routine', 'Run started'],
    ]);
    expect(morningEnd?.[1]).toContainEqual({
      label: 'Done',
      type: 'value',
      value: { type: 'text', text: '2 steps' },
    });
    expect(cleaningEnd).toEqual([
      'Routine, Today, Tue, Mar 3, 08:15',
      [
        { label: 'Routine', type: 'value', value: { type: 'text', text: 'Cleaning routine' } },
        { label: 'Started', type: 'value', value: { type: 'text', text: '08:05' } },
        { label: 'Done', type: 'value', value: { type: 'text', text: '1 step' } },
        { label: 'Result', type: 'value', value: { type: 'text', text: 'Complete' } },
      ],
    ]);
  });

  it('shows the done steps of Cleaning routine while Morning routine still runs', () => {
    const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const cleaningRunId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
    const events = [
      toRunStartedEvent(morningRunId, 'Morning routine', '2026-03-03T08:00:00.000Z'),
      toRunStartedEvent(cleaningRunId, 'Cleaning routine', '2026-03-03T08:05:00.000Z'),
      toInnerRunEndedEvent(
        { runId: cleaningRunId, routineName: 'Cleaning routine', doneStepCount: 2 },
        '2026-03-03T08:15:00.000Z'
      ),
    ];

    const [cleaningEnd] = toRunHistoryDetails({ events, tasks: [], kind: 'all', search: '' });

    expect(cleaningEnd?.[1]).toContainEqual({
      label: 'Done',
      type: 'value',
      value: { type: 'text', text: '2 steps' },
    });
  });
});
