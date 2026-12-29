import { describe, expect, it } from 'vitest';

import { toCurrentRun } from '../../src/routine-run/saved-run.helpers';

describe('a run that an older app saved', () => {
  it('reads the one group of each step as a list of groups', () => {
    const step = {
      entryKey: 'tabata-entry',
      routines: [],
      taskId: 'tabata',
      taskTitle: 'Tabata',
      completionCount: 0,
      stepId: 'work',
      stepTitle: 'Work',
      estimateSeconds: 20,
      waitForDone: false,
      loopNumber: 1,
      loopCount: 1,
    };
    const round = {
      id: 'round',
      name: 'Round',
      roundNumber: 2,
      roundCount: 8,
      estimateSeconds: 240,
    };

    const run = toCurrentRun({
      runId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      source: { type: 'task', id: 'tabata' },
      name: 'Tabata',
      timeZone: 'America/New_York',
      steps: [
        { ...step, group: round },
        { ...step, stepId: 'break', group: null },
        { ...step, stepId: 'rest', groups: [round] },
      ],
      currentIndex: 0,
      currentStartedAt: 0,
      pausedAt: null,
      pausedMilliseconds: 0,
      runStartedAt: '2026-12-16T07:00:00.000Z',
      stepRuns: [],
      saves: [],
      savedAt: 0,
    });

    expect(run.steps).toEqual([
      { ...step, groups: [round] },
      { ...step, stepId: 'break', groups: [] },
      { ...step, stepId: 'rest', groups: [round] },
    ]);
  });
});
