import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';
import {
  toRunEndedEvent,
  toRunHistoryRows,
  toRunStartedEvent,
  toRunStoppedEvent,
  toStepRunEvent,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

describe('Search of History by texts that the rows no longer show', () => {
  it('finds a run end by its result and its number of done steps', () => {
    const firstRunId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
    const secondRunId = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e';
    const events = [
      toStepRunEvent(firstRunId, {
        stepId: '7a8b9c0d-1e2f-4a3b-9c4d-6f7a8b9c0d1e',
        routineName: 'Evening',
        startedAt: '2026-03-03T08:00:00.000Z',
        estimateSeconds: 120,
        realSeconds: 90,
      }),
      toRunEndedEvent(firstRunId, 'Evening', '2026-03-03T08:02:00.000Z'),
      toRunStoppedEvent(secondRunId, 'Evening', '2026-03-03T09:00:00.000Z'),
    ];

    const byResult = toRunHistoryRows({ events, tasks: [], kind: 'all', search: 'incomplete' });
    const byCount = toRunHistoryRows({ events, tasks: [], kind: 'all', search: '1 step' });

    expect(byResult).toEqual([['09:00', 'Evening', 'routine', 'Run ended']]);
    expect(byCount).toEqual([['08:02', 'Evening', 'routine', 'Run ended']]);
  });

  it('finds the start and the end of a run, and no step run, by the word "run"', () => {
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

    const rows = toRunHistoryRows({ events, tasks, kind: 'all', search: 'run' });

    expect(rows).toEqual([
      ['08:02', 'Evening', 'routine', 'Run ended'],
      ['08:00', 'Evening', 'routine', 'Run started'],
    ]);
  });

  it('finds a finished loop by its time', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'loopEnded',
          changes: { finishedLoops: { old: 0, new: 1 }, loopTotal: 3, timeSpentSeconds: 180 },
        },
        {
          id: '6f7a8b9c-0d1e-4f2a-9b3c-4d5e6f7a8b9c',
          occurredAt: '2026-12-12T10:10:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'loopEnded',
          changes: { finishedLoops: { old: 1, new: 2 }, loopTotal: 3, timeSpentSeconds: 120 },
        },
      ],
      tasks: [],
      routines: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T12:00:00.000Z',
      filter: { search: '3 min', kind: 'all', range: 'allTime' },
    });

    expect(days.flatMap(day => day.entries.map(entry => entry.change))).toEqual([
      'Loop 1 of 3 finished',
    ]);
  });
});
