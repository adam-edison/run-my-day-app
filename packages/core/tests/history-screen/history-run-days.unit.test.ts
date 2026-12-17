import { describe, expect, it } from 'vitest';

import { toRunHistoryRows } from '../_fixtures/history-screen/run-history';

const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const taskId = '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f';
const stretchId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';
const showerId = '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c';

const events = [
  {
    id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    occurredAt: '2026-03-03T07:00:00.000Z',
    itemType: 'routine' as const,
    itemId: routineId,
    eventType: 'runStarted' as const,
    changes: { runId, routineName: 'Morning routine' },
  },
  {
    id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
    occurredAt: '2026-03-03T07:00:00.000Z',
    itemType: 'step' as const,
    itemId: stretchId,
    eventType: 'run' as const,
    changes: {
      runId,
      routineId,
      routineName: 'Morning routine',
      taskId,
      estimateSeconds: 600,
      realSeconds: 720,
      outcome: 'done' as const,
    },
  },
  {
    id: '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e7f',
    occurredAt: '2026-03-03T07:12:00.000Z',
    itemType: 'step' as const,
    itemId: showerId,
    eventType: 'run' as const,
    changes: {
      runId,
      routineId,
      routineName: 'Morning routine',
      taskId,
      estimateSeconds: 600,
      realSeconds: 45,
      outcome: 'done' as const,
    },
  },
  {
    id: '4d5e6f7a-8b9c-4d0e-9f1a-3b4c5d6e7f8a',
    occurredAt: '2026-03-03T07:24:00.000Z',
    itemType: 'routine' as const,
    itemId: routineId,
    eventType: 'runEnded' as const,
    changes: { runId, routineName: 'Morning routine', outcome: 'complete' as const },
  },
];

const tasks = [
  {
    id: taskId,
    createdAt: '2026-03-01T10:00:00.000Z',
    title: 'Get ready',
    status: 'done' as const,
    priority: 'none' as const,
    due: null,
    repeat: null,
    steps: [
      {
        id: stretchId,
        title: 'Stretch',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
      {
        id: showerId,
        title: 'Shower',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'done' as const,
        timeSpentSeconds: 45,
      },
    ],
  },
];

describe('History days with a routine run', () => {
  it('shows the run end with its step count, each step run at its start time with its routine, and the run start, newest first', () => {
    expect(toRunHistoryRows({ events, tasks, kind: 'all', search: '' })).toEqual([
      ['7:24', 'Morning routine', 'routine', null, 'Run complete · 2 steps'],
      ['7:12', 'Shower', 'step', 'Morning routine', 'est 10 min · real 45 s · Done'],
      ['7:00', 'Stretch', 'step', 'Morning routine', 'est 10 min · real 12 min · Done'],
      ['7:00', 'Morning routine', 'routine', null, 'Run started'],
    ]);
  });

  it('shows only the run start and end under the routines filter', () => {
    expect(
      toRunHistoryRows({ events, tasks, kind: 'routine', search: '' }).map(
        ([, , , , change]) => change
      )
    ).toEqual(['Run complete · 2 steps', 'Run started']);
  });

  it('finds the Stretch step run by searching its title under the steps filter', () => {
    expect(toRunHistoryRows({ events, tasks, kind: 'step', search: 'stretch' })).toEqual([
      ['7:00', 'Stretch', 'step', 'Morning routine', 'est 10 min · real 12 min · Done'],
    ]);
  });

  it('finds both step runs by searching their routine name under the steps filter', () => {
    expect(
      toRunHistoryRows({ events, tasks, kind: 'step', search: 'morning' }).map(([, title]) => title)
    ).toEqual(['Shower', 'Stretch']);
  });
});
