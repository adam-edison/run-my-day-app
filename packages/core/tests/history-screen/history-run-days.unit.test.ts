import { describe, expect, it } from 'vitest';

import {
  toRunEndedEvent,
  toRunHistoryDetails,
  toRunHistoryRows,
  toRunStartedEvent,
  toStepRunEvent,
  toTaskWithSteps,
} from '../_fixtures/history-screen/run-history';

describe('History days with a routine run', () => {
  it('shows the run end with its step count, each step run at its start time with its routine, and the run start, newest first', () => {
    const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const stretchId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';
    const showerId = '7f8a9b0c-1d2e-4f3a-8b4c-5d6e7f8a9b0c';
    const events = [
      toRunStartedEvent(runId, 'Morning routine', '2026-03-03T07:00:00.000Z'),
      toStepRunEvent(runId, {
        stepId: stretchId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:00:00.000Z',
        estimateSeconds: 600,
        realSeconds: 720,
      }),
      toStepRunEvent(runId, {
        stepId: showerId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:12:00.000Z',
        estimateSeconds: 600,
        realSeconds: 45,
      }),
      toRunEndedEvent(runId, 'Morning routine', '2026-03-03T07:24:00.000Z'),
    ];
    const tasks = [
      toTaskWithSteps([
        { id: stretchId, title: 'Stretch' },
        { id: showerId, title: 'Shower' },
      ]),
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'all', search: '' });

    expect(rows).toEqual([
      ['07:24', 'Morning routine', 'routine', null, 'Done · 2 steps'],
      ['07:12', 'Shower', 'step', 'Morning routine', 'est 10 min · real 45 s · Done'],
      ['07:00', 'Stretch', 'step', 'Morning routine', 'est 10 min · real 12 min · Done'],
      ['07:00', 'Morning routine', 'routine', null, 'Run started'],
    ]);
  });

  it('shows only the run start and end under the routines filter', () => {
    const runId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
    const stepId = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e';
    const events = [
      toRunStartedEvent(runId, 'Evening', '2026-03-03T08:00:00.000Z'),
      toStepRunEvent(runId, {
        stepId,
        routineName: 'Evening',
        startedAt: '2026-03-03T08:00:00.000Z',
        estimateSeconds: 120,
        realSeconds: 120,
      }),
      toRunEndedEvent(runId, 'Evening', '2026-03-03T08:02:00.000Z'),
    ];
    const tasks = [toTaskWithSteps([{ id: stepId, title: 'Brush teeth' }])];

    const rows = toRunHistoryRows({ events, tasks, kind: 'routine', search: '' });

    expect(rows).toEqual([
      ['08:02', 'Evening', 'routine', null, 'Done · 1 step'],
      ['08:00', 'Evening', 'routine', null, 'Run started'],
    ]);
  });

  it('finds the Stretch step run by searching its title under the steps filter', () => {
    const runId = '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e7f';
    const stretchId = '4d5e6f7a-8b9c-4d0e-9f1a-3b4c5d6e7f8a';
    const plankId = '5e6f7a8b-9c0d-4e1f-8a2b-4c5d6e7f8a9b';
    const events = [
      toStepRunEvent(runId, {
        stepId: stretchId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:00:00.000Z',
        estimateSeconds: 600,
        realSeconds: 720,
      }),
      toStepRunEvent(runId, {
        stepId: plankId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:12:00.000Z',
        estimateSeconds: 60,
        realSeconds: 60,
      }),
    ];
    const tasks = [
      toTaskWithSteps([
        { id: stretchId, title: 'Stretch' },
        { id: plankId, title: 'Side plank' },
      ]),
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: 'stretch' });

    expect(rows).toEqual([
      ['07:00', 'Stretch', 'step', 'Morning routine', 'est 10 min · real 12 min · Done'],
    ]);
  });

  it('finds the step run of Evening by searching its routine name under the steps filter', () => {
    const morningRunId = '6f7a8b9c-0d1e-4f2a-9b3c-5d6e7f8a9b0c';
    const eveningRunId = '7a8b9c0d-1e2f-4a3b-8c4d-6e7f8a9b0c1d';
    const stretchId = '8b9c0d1e-2f3a-4b4c-9d5e-7f8a9b0c1d2e';
    const teethId = '9c0d1e2f-3a4b-4c5d-8e6f-8a9b0c1d2e3f';
    const events = [
      toStepRunEvent(morningRunId, {
        stepId: stretchId,
        routineName: 'Morning routine',
        startedAt: '2026-03-03T07:00:00.000Z',
        estimateSeconds: 600,
        realSeconds: 600,
      }),
      toStepRunEvent(eveningRunId, {
        stepId: teethId,
        routineName: 'Evening',
        startedAt: '2026-03-03T09:00:00.000Z',
        estimateSeconds: 120,
        realSeconds: 90,
      }),
    ];
    const tasks = [
      toTaskWithSteps([
        { id: stretchId, title: 'Stretch' },
        { id: teethId, title: 'Brush teeth' },
      ]),
    ];

    const rows = toRunHistoryRows({ events, tasks, kind: 'step', search: 'evening' });

    expect(rows).toEqual([
      ['09:00', 'Brush teeth', 'step', 'Evening', 'est 2 min · real 1 min 30 s · Done'],
    ]);
  });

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
        'Routine · Run ended · Today · Tue 3 Mar · 08:02',
        [
          { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
          { label: 'Outcome', type: 'value', value: { type: 'text', text: 'Complete' } },
        ],
      ],
      [
        'Step · Run · Today · Tue 3 Mar · 08:00',
        [
          { label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } },
          { label: 'Estimate', type: 'value', value: { type: 'text', text: '2 min' } },
          { label: 'Real time', type: 'value', value: { type: 'text', text: '1 min 30 s' } },
          { label: 'Outcome', type: 'value', value: { type: 'text', text: 'Done' } },
        ],
      ],
      [
        'Routine · Run started · Today · Tue 3 Mar · 08:00',
        [{ label: 'Routine', type: 'value', value: { type: 'text', text: 'Evening' } }],
      ],
    ]);
  });
});
