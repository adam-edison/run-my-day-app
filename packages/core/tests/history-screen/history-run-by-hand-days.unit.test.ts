import { describe, expect, it } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  toField,
  toRunHistoryDetails,
  toRunHistoryRows,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const taskId = '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f';
const stepId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';

const stepRun: ActivityEvent = {
  id: '2b3c4d5e-6f7a-4b8c-9d9e-0f1a2b3c4d5e',
  occurredAt: '2026-03-03T10:00:00.000Z',
  itemType: 'step',
  itemId: stepId,
  eventType: 'run',
  changes: { runId, taskId, estimateSeconds: 1200, realSeconds: 2100, outcome: 'done' },
};

const tasks = [toTaskWithSteps([{ id: stepId, title: 'Buy stamps' }])];

describe('History days with a run by hand', () => {
  it('shows the start and the 35 min of Buy stamps, with their task and no routine', () => {
    const events: ActivityEvent[] = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c8d-9e0f1a2b3c4d',
        occurredAt: '2026-03-03T10:00:00.000Z',
        itemType: 'step',
        itemId: stepId,
        eventType: 'runStarted',
        changes: { runId, taskId },
      },
      stepRun,
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: '' });
    const details = toRunHistoryDetails({ events, tasks, kind: 'step', search: '' });

    expect(rows).toEqual([
      ['10:00', 'Buy stamps', 'step', '35 min'],
      ['10:00', 'Buy stamps', 'step', 'Run started'],
    ]);
    expect(details).toEqual([
      [
        'Step, Today, Tue, Mar 3, 10:00',
        [
          toField('Task', 'Get ready'),
          toField('Length', '20 min'),
          toField('Time spent', '35 min'),
          toField('Result', 'Done'),
        ],
      ],
      ['Step, Today, Tue, Mar 3, 10:00', [toField('Task', 'Get ready')]],
    ]);
  });

  it('shows the end of the run of Get ready with its start and its 1 finished step', () => {
    const events: ActivityEvent[] = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c8d-9e0f1a2b3c4d',
        occurredAt: '2026-03-03T10:00:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'runStarted',
        changes: { runId },
      },
      stepRun,
      {
        id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        occurredAt: '2026-03-03T10:35:00.000Z',
        itemType: 'task',
        itemId: taskId,
        eventType: 'runEnded',
        changes: { runId, outcome: 'complete' },
      },
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'task', search: '' });
    const details = toRunHistoryDetails({ events, tasks, kind: 'task', search: '' });

    expect(rows).toEqual([
      ['10:35', 'Get ready', 'task', 'Run ended'],
      ['10:00', 'Get ready', 'task', 'Run started'],
    ]);
    expect(details).toEqual([
      [
        'Task, Today, Tue, Mar 3, 10:35',
        [toField('Started', '10:00'), toField('Done', '1 step'), toField('Result', 'Complete')],
      ],
      ['Task, Today, Tue, Mar 3, 10:00', []],
    ]);
  });
});
