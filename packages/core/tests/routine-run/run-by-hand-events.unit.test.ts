import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log';
import { toRunEndedEvents, toRunStartedEvent } from '../../src/routine-run/routine-run';
import { runEndRecordSchema, runStartRecordSchema } from '../../src/routine-run/run-record.domain';

describe('events of a run by hand', () => {
  it('builds the start of the run of Buy stamps on the step, with its task and no routine', () => {
    const record = runStartRecordSchema.parse({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      startedAt: '2026-12-28T19:00:00.000Z',
    });

    const event = newActivityEventSchema.parse(toRunStartedEvent(record));

    expect(event).toEqual({
      occurredAt: '2026-12-28T19:00:00.000Z',
      itemType: 'step',
      itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      eventType: 'runStarted',
      changes: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      },
    });
  });

  it('builds the pause, the resume, and the step run of Buy stamps, and no end of the run', () => {
    const record = runEndRecordSchema.parse({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      endedAt: '2026-12-28T19:41:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          startedAt: '2026-12-28T19:00:00.000Z',
          estimateSeconds: 1200,
          realSeconds: 2100,
          outcome: 'done',
          pausedSeconds: 360,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '0:buy-stamps',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      ],
      pauseChanges: [
        {
          type: 'paused',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          occurredAt: '2026-12-28T19:10:00.000Z',
          lengthSeconds: null,
        },
        {
          type: 'resumed',
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          occurredAt: '2026-12-28T19:16:00.000Z',
        },
      ],
    });

    const events = toRunEndedEvents(record).map(event => newActivityEventSchema.parse(event));

    const fields = { itemType: 'step', itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a' };
    const changes = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
    };
    expect(events).toEqual([
      {
        ...fields,
        occurredAt: '2026-12-28T19:10:00.000Z',
        eventType: 'paused',
        changes: { ...changes, lengthSeconds: null },
      },
      { ...fields, occurredAt: '2026-12-28T19:16:00.000Z', eventType: 'resumed', changes },
      {
        ...fields,
        occurredAt: '2026-12-28T19:00:00.000Z',
        eventType: 'run',
        changes: {
          ...changes,
          estimateSeconds: 1200,
          realSeconds: 2100,
          outcome: 'done',
          pausedSeconds: 360,
          addedSeconds: 0,
          place: {
            position: 0,
            entryKey: '0:buy-stamps',
            routines: [],
            groups: [],
            loopNumber: 1,
            loopCount: 1,
          },
        },
      },
    ]);
  });

  it('builds the start and the end of the run of Clean kitchen on the task', () => {
    const run = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
    };
    const start = runStartRecordSchema.parse({ ...run, startedAt: '2026-12-28T19:00:00.000Z' });
    const end = runEndRecordSchema.parse({
      ...run,
      endedAt: '2026-12-28T19:15:00.000Z',
      outcome: 'incomplete',
      stepRuns: [],
    });

    const events = [toRunStartedEvent(start), ...toRunEndedEvents(end)];

    expect(events.map(event => newActivityEventSchema.parse(event))).toEqual([
      {
        occurredAt: '2026-12-28T19:00:00.000Z',
        itemType: 'task',
        itemId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        eventType: 'runStarted',
        changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a' },
      },
      {
        occurredAt: '2026-12-28T19:15:00.000Z',
        itemType: 'task',
        itemId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        eventType: 'runEnded',
        changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', outcome: 'incomplete' },
      },
    ]);
  });
});
