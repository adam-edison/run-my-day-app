import { describe, expect, it } from 'vitest';

import {
  toRunHistoryDetails,
  toRunHistoryRows,
  toRunStartedEvent,
  toRunStoppedEvent,
  toStepRunEvent,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

describe('History days with a stopped routine run', () => {
  it('shows a stopped run as Incomplete with its one done step, and its Pack gym bag stretch as Interrupted', () => {
    const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const showerId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';
    const packId = '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c';
    const events = [
      toRunStartedEvent(runId, 'Morning routine', '2026-03-03T07:20:00.000Z'),
      toStepRunEvent(runId, {
        stepId: showerId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:20:00.000Z',
        estimateSeconds: 600,
        realSeconds: 600,
      }),
      toStepRunEvent(runId, {
        stepId: packId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:30:00.000Z',
        estimateSeconds: 300,
        realSeconds: 180,
        outcome: 'interrupted',
      }),
      toRunStoppedEvent(runId, 'Morning routine', '2026-03-03T07:33:00.000Z'),
    ];
    const tasks = [
      toTaskWithSteps([
        { id: showerId, title: 'Shower' },
        { id: packId, title: 'Pack gym bag' },
      ]),
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'all', search: '' });
    const [stoppedDetails] = toRunHistoryDetails({ events, tasks, kind: 'all', search: '' });

    expect(rows).toEqual([
      ['07:33', 'Morning routine', 'routine', null, 'Incomplete · 1 step'],
      ['07:30', 'Pack gym bag', 'step', 'Morning routine', 'est 5 min · real 3 min · Interrupted'],
      ['07:20', 'Shower', 'step', 'Morning routine', 'est 10 min · real 10 min · Done'],
      ['07:20', 'Morning routine', 'routine', null, 'Run started'],
    ]);
    expect(stoppedDetails).toEqual([
      'Routine · Run ended · Today · Tue 3 Mar · 07:33',
      [
        { label: 'Routine', type: 'value', value: { type: 'text', text: 'Morning routine' } },
        { label: 'Outcome', type: 'value', value: { type: 'text', text: 'Incomplete' } },
      ],
    ]);
  });
});
