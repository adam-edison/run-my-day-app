import { describe, expect, it } from 'vitest';

import { toLastProgressEventIds, toStepsFinishedEvents } from '../../src/activity-log/activity-log';
import { activityEventSchema } from '../../src/activity-log/activity-log.domain';
import { completeAllSteps, markStepDone } from '../../src/task/task-progress.helpers';

const pushUpsId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const workout = {
  id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
  createdAt: '2026-12-10T10:00:00.000Z',
  lastCompletedAt: null,
  completionCount: 0,
  title: 'Workout',
  status: 'ready' as const,
  priority: 'none' as const,
  notes: '',
  groups: [],
  due: null,
  repeat: null,
  steps: [
    {
      id: pushUpsId,
      title: '10 push-ups',
      estimateSeconds: 120,
      loopCount: 3,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    },
  ],
};

describe('the event of each finished loop', () => {
  it('records loop 1 with 3 min, then loops 2 and 3 with 2 min each when the task is completed', () => {
    const request = { stepId: pushUpsId, timeSpentSeconds: 180 };
    const checked = { ...workout, steps: markStepDone(workout.steps, [], request) };
    const completed = {
      ...workout,
      status: 'done' as const,
      steps: completeAllSteps(checked.steps, []),
    };

    const first = toStepsFinishedEvents(workout, checked, '2026-12-10T15:00:00.000Z');
    const later = toStepsFinishedEvents(checked, completed, '2026-12-10T15:10:00.000Z');

    expect(first.map(event => event.changes)).toEqual([
      { finishedLoops: { old: 0, new: 1 }, loopTotal: 3, timeSpentSeconds: 180 },
    ]);
    expect(later.map(event => event.changes)).toEqual([
      { finishedLoops: { old: 1, new: 2 }, loopTotal: 3, timeSpentSeconds: 120 },
      {
        finishedLoops: { old: 2, new: 3 },
        loopTotal: 3,
        timeSpentSeconds: 120,
        status: { old: 'ready', new: 'done' },
      },
      { status: { old: 'ready', new: 'done' } },
    ]);
  });

  it('finds the events of loops 2 and 3 when their completion is undone', () => {
    const request = { stepId: pushUpsId, timeSpentSeconds: 180 };
    const checked = { ...workout, steps: markStepDone(workout.steps, [], request) };
    const completed = { ...workout, steps: completeAllSteps(checked.steps, []) };
    const events = [
      ...toStepsFinishedEvents(workout, checked, '2026-12-10T15:00:00.000Z'),
      ...toStepsFinishedEvents(checked, completed, '2026-12-10T15:10:00.000Z'),
    ].map((event, index) =>
      activityEventSchema.parse({ ...event, id: `3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5${index}` })
    );

    expect(toLastProgressEventIds(events, checked)).toEqual([
      '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f51',
      '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f52',
    ]);
  });
});
