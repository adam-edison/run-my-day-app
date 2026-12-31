import { describe, expect, it } from 'vitest';

import { toRunEndedEvents, toRunStartedEvent } from '../../src/routine-run/routine-run';

describe('routine run events', () => {
  it('builds the run start event of Morning routine at 07:00 with its name', () => {
    const event = toRunStartedEvent({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      startedAt: '2026-03-03T07:00:00.000Z',
    });

    expect(event).toEqual({
      occurredAt: '2026-03-03T07:00:00.000Z',
      itemType: 'routine',
      itemId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      eventType: 'runStarted',
      changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', routineName: 'Morning routine' },
    });
  });

  it('builds a step run for each finished step, est 10 min, real 12 min, Done, and a complete end, from the finished run', () => {
    const events = toRunEndedEvents({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-03-03T07:24:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          startedAt: '2026-03-03T07:00:00.000Z',
          estimateSeconds: 600,
          realSeconds: 720,
          outcome: 'done',
          pausedSeconds: 0,
          addedSeconds: 120,
          place: {
            position: 0,
            entryKey: '0:4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
        {
          taskId: '6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
          stepId: '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c',
          startedAt: '2026-03-03T07:12:00.000Z',
          estimateSeconds: 600,
          realSeconds: 720,
          outcome: 'done',
          pausedSeconds: 20,
          addedSeconds: 0,
          place: {
            position: 1,
            entryKey: '1:6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      ],
      pauseChanges: [],
      extensions: [],
    });

    expect(events).toEqual([
      {
        occurredAt: '2026-03-03T07:00:00.000Z',
        itemType: 'step',
        itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        eventType: 'run',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          estimateSeconds: 600,
          realSeconds: 720,
          outcome: 'done',
          pausedSeconds: 0,
          addedSeconds: 120,
          place: {
            position: 0,
            entryKey: '0:4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      },
      {
        occurredAt: '2026-03-03T07:12:00.000Z',
        itemType: 'step',
        itemId: '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c',
        eventType: 'run',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
          estimateSeconds: 600,
          realSeconds: 720,
          outcome: 'done',
          pausedSeconds: 20,
          addedSeconds: 0,
          place: {
            position: 1,
            entryKey: '1:6e7f8a9b-0c1d-4e2f-9a3b-4c5d6e7f8a9b',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      },
      {
        occurredAt: '2026-03-03T07:24:00.000Z',
        itemType: 'routine',
        itemId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        eventType: 'runEnded',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineName: 'Morning routine',
          outcome: 'complete',
        },
      },
    ]);
  });

  it('builds Paused with its 10 min and Resumed for Dishes', () => {
    const events = toRunEndedEvents({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-03-03T10:16:00.000Z',
      outcome: 'incomplete',
      stepRuns: [],
      pauseChanges: [
        {
          type: 'paused',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          occurredAt: '2026-03-03T10:00:00.000Z',
          lengthSeconds: 600,
        },
        {
          type: 'resumed',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          occurredAt: '2026-03-03T10:10:00.000Z',
        },
      ],
      extensions: [],
    });

    expect(events.map(event => event.eventType)).toEqual(['paused', 'resumed', 'runEnded']);
    expect(events.slice(0, 2)).toEqual([
      {
        occurredAt: '2026-03-03T10:00:00.000Z',
        itemType: 'step',
        itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        eventType: 'paused',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          lengthSeconds: 600,
        },
      },
      {
        occurredAt: '2026-03-03T10:10:00.000Z',
        itemType: 'step',
        itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        eventType: 'resumed',
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          routineName: 'Morning routine',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        },
      },
    ]);
  });

  it('builds only the complete end when no step played', () => {
    const events = toRunEndedEvents({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-03-03T07:00:00.000Z',
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    });

    expect(events.map(event => event.eventType)).toEqual(['runEnded']);
  });
});
