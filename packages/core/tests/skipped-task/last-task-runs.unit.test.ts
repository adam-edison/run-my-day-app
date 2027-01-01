import { describe, expect, it } from 'vitest';

import {
  type LastTaskRun,
  toLastTaskRuns,
  toNewestTaskRuns,
} from '../../src/skipped-task/skipped-task';

const place = { loopNumber: 1, groups: [] };

describe('the last run of a task', () => {
  it('is the run that played it last, also when an older run skipped one of its steps', () => {
    const play = { stepId: 'pour', place };

    const runs = toLastTaskRuns([
      {
        ...play,
        runId: 'paused',
        taskId: 'plants',
        playedAt: Date.UTC(2026, 11, 28, 7, 0),
        reason: 'skipped',
      },
      {
        ...play,
        runId: 'newer',
        taskId: 'plants',
        playedAt: Date.UTC(2026, 11, 28, 7, 5),
        reason: null,
      },
      {
        ...play,
        runId: 'paused',
        taskId: 'dishes',
        playedAt: Date.UTC(2026, 11, 28, 7, 9),
        reason: 'skipped',
      },
    ]);

    expect(runs).toEqual([
      { taskId: 'plants', runId: 'newer', playedAt: '2026-12-28T07:05:00.000Z', skip: null },
      {
        taskId: 'dishes',
        runId: 'paused',
        playedAt: '2026-12-28T07:09:00.000Z',
        skip: { reason: 'skipped', skippedAt: '2026-12-28T07:09:00.000Z' },
      },
    ]);
  });

  it('has no skip when the skipped step played again in the same run and finished', () => {
    const play = { runId: 'run', taskId: 'plants', stepId: 'pour', place };

    const runs = toLastTaskRuns([
      { ...play, playedAt: Date.UTC(2026, 11, 28, 7, 0), reason: 'skipped' },
      { ...play, playedAt: Date.UTC(2026, 11, 28, 7, 5), reason: null },
    ]);

    expect(runs).toEqual([
      { taskId: 'plants', runId: 'run', playedAt: '2026-12-28T07:05:00.000Z', skip: null },
    ]);
  });

  it('comes from this device or from the server, whichever played the task later', () => {
    const skip = { reason: 'skipped' as const, skippedAt: '2026-12-28T07:00:00.000Z' };
    const earlier: LastTaskRun = {
      taskId: 'plants',
      runId: 'morning',
      playedAt: '2026-12-28T07:00:00.000Z',
      skip,
    };
    const later: LastTaskRun = {
      ...earlier,
      runId: 'evening',
      playedAt: '2026-12-28T09:00:00.000Z',
      skip: null,
    };
    const dishes: LastTaskRun = { ...earlier, taskId: 'dishes' };

    expect(toNewestTaskRuns([earlier, dishes], [later])).toEqual([later, dishes]);
    expect(toNewestTaskRuns([later], [earlier, dishes])).toEqual([later, dishes]);
  });

  it('keeps the skip of a run that ended while a later step of the task runs in the background', () => {
    const skip = { reason: 'skipped' as const, skippedAt: '2026-12-28T07:00:00.000Z' };
    const ended: LastTaskRun = {
      taskId: 'laundry',
      runId: 'morning',
      playedAt: '2026-12-28T07:00:00.000Z',
      skip,
    };
    const inBackground: LastTaskRun = { ...ended, skip: null };
    const laterSkip = { ...skip, skippedAt: '2026-12-28T07:20:00.000Z' };
    const skippedLater: LastTaskRun = { ...ended, playedAt: laterSkip.skippedAt, skip: laterSkip };

    expect(toNewestTaskRuns([ended], [inBackground])).toEqual([ended]);
    expect(toNewestTaskRuns([ended], [skippedLater])).toEqual([skippedLater]);
  });
});
