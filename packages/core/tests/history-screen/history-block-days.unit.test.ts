import { describe, expect, it } from 'vitest';

import { toRunEndedEvents, toRunStartedEvent } from '../../src/routine-run/routine-run';
import {
  toRunHistoryDetails,
  toRunHistoryRows,
  toTaskWithSteps,
  withEventIds,
} from '../_fixtures/history-screen/run-history';

const blockId = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';
const taskId = '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f';

describe('History days with a block', () => {
  it('shows a row for each start, end, and restart of the block under the blocks filter', () => {
    const morning = {
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      blockId,
      blockName: 'Morning',
    };
    const again = { ...morning, runId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e' };
    const changes = { stepRuns: [], pauseChanges: [], extensions: [] };
    const events = withEventIds([
      toRunStartedEvent({ ...morning, startedAt: '2026-03-03T07:00:00.000Z', isRestart: false }),
      ...toRunEndedEvents({ ...morning, ...changes, endedAt: '2026-03-03T07:30:00.000Z' }),
      toRunStartedEvent({ ...again, startedAt: '2026-03-03T07:40:00.000Z', isRestart: true }),
      ...toRunEndedEvents({ ...again, ...changes, endedAt: '2026-03-03T08:00:00.000Z' }),
      toRunStartedEvent({
        runId: '5e6f7a8b-9c0d-4e1f-8a2b-4c5d6e7f8a9b',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Evening',
        startedAt: '2026-03-03T09:00:00.000Z',
      }),
    ]);

    const rows = toRunHistoryRows({ events, tasks: [], kind: 'block', search: '' });

    expect(rows).toEqual([
      ['08:00', 'Morning', 'block', 'Ended'],
      ['07:40', 'Morning', 'block', 'Restarted'],
      ['07:30', 'Morning', 'block', 'Ended'],
      ['07:00', 'Morning', 'block', 'Started'],
    ]);
  });

  it('shows the start time in the details of an end, and the block of a step in the details of the step', () => {
    const run = { runId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f', blockId, blockName: 'Morning' };
    const stepId = '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a';
    const events = withEventIds([
      toRunStartedEvent({ ...run, startedAt: '2026-03-03T07:00:00.000Z', isRestart: false }),
      ...toRunEndedEvents({
        ...run,
        endedAt: '2026-03-03T07:30:00.000Z',
        stepRuns: [
          {
            taskId,
            stepId,
            startedAt: '2026-03-03T07:01:00.000Z',
            estimateSeconds: 120,
            realSeconds: 90,
            outcome: 'done',
          },
        ],
        pauseChanges: [],
        extensions: [],
      }),
    ]);
    const tasks = [toTaskWithSteps([{ id: stepId, title: 'Brush teeth' }])];

    const details = toRunHistoryDetails({ events, tasks, kind: 'all', search: '' });

    expect(details).toEqual([
      [
        'Block, Today, Tue, Mar 3, 07:30',
        [
          { label: 'Block', type: 'value', value: { type: 'text', text: 'Morning' } },
          { label: 'Started', type: 'value', value: { type: 'text', text: '07:00' } },
        ],
      ],
      [
        'Step, Today, Tue, Mar 3, 07:01',
        [
          { label: 'Task', type: 'value', value: { type: 'text', text: 'Get ready' } },
          { label: 'Block', type: 'value', value: { type: 'text', text: 'Morning' } },
          { label: 'Length', type: 'value', value: { type: 'text', text: '2 min' } },
          { label: 'Time spent', type: 'value', value: { type: 'text', text: '1 min 30 s' } },
          { label: 'Result', type: 'value', value: { type: 'text', text: 'Done' } },
        ],
      ],
      [
        'Block, Today, Tue, Mar 3, 07:00',
        [{ label: 'Block', type: 'value', value: { type: 'text', text: 'Morning' } }],
      ],
    ]);
  });

  it('finds the step of a routine in a block by the name of the block', () => {
    const stepId = '7a8b9c0d-1e2f-4a3b-9c4d-6f7a8b9c0d1e';
    const events = withEventIds(
      toRunEndedEvents({
        runId: '6f7a8b9c-0d1e-4f2a-8b3c-5e6f7a8b9c0d',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Get up',
        block: { id: blockId, name: 'Morning' },
        endedAt: '2026-03-03T07:30:00.000Z',
        outcome: 'complete',
        stepRuns: [
          {
            taskId,
            stepId,
            startedAt: '2026-03-03T07:00:00.000Z',
            estimateSeconds: 120,
            realSeconds: 120,
            outcome: 'done',
          },
        ],
        pauseChanges: [],
        extensions: [],
      })
    );
    const tasks = [toTaskWithSteps([{ id: stepId, title: 'Stretch' }])];

    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: 'morning' });

    expect(rows).toEqual([['07:00', 'Stretch', 'step', '2 min']]);
  });
});
