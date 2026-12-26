import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  firstMediaButtons,
  type MediaAction,
  toMediaRunEvents,
} from '../../src/media-buttons/media-buttons';
import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { pressMediaButton, readStepAndTime } from '../_fixtures/media-buttons/media-button-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startStoppableRun } from '../_fixtures/routine-run/routine-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('media buttons during a run', () => {
  it('pauses, resumes, adds 3 min, does nothing, finishes Shower, and skips Stretch', async () => {
    const buttons = {
      ...firstMediaButtons,
      previousTrack: { type: 'addTime' as const, lengthSeconds: 180 },
      fastForward: { type: 'skipStep' as const },
    };
    const tasks = [toTask('Shower', 600), toTask('Stretch', 300), toTask('Vitamins', 60)];
    const { actor, runLogApi } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(0);
    const atStart = readStepAndTime(actor);

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    pressMediaButton(actor, buttons.playPause);
    const paused = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    pressMediaButton(actor, buttons.playPause);
    const resumed = readStepAndTime(actor);
    pressMediaButton(actor, buttons.previousTrack);
    const extended = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(MINUTE);
    pressMediaButton(actor, buttons.rewind);
    const afterNothing = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    pressMediaButton(actor, buttons.nextTrack);
    const afterDone = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(MINUTE);
    pressMediaButton(actor, buttons.fastForward);
    const afterSkip = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect([atStart, paused, resumed, extended, afterNothing, afterDone, afterSkip]).toEqual([
      ['Shower', 'running', '10:00'],
      ['Shower', 'paused', '8:00'],
      ['Shower', 'running', '8:00'],
      ['Shower', 'running', '11:00'],
      ['Shower', 'running', '10:00'],
      ['Stretch', 'running', '5:00'],
      ['Vitamins', 'running', '1:00'],
    ]);
    const stepRuns = runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns;
    expect(stepRuns?.map(run => run.outcome)).toEqual(['done', 'skipped', 'done']);
    actor.stop();
  });

  it('stops the run at once', async () => {
    const { actor } = startStoppableRun([toTask('Shower', 600)]);
    await vi.advanceTimersByTimeAsync(MINUTE);

    pressMediaButton(actor, { type: 'stopRun' });

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('stopped');
    actor.stop();
  });

  it('starts a pause of 10 min from now when pressed during a pause', async () => {
    const { actor } = startStoppableRun([toTask('Shower', 600)]);
    await vi.advanceTimersByTimeAsync(MINUTE);
    pressMediaButton(actor, { type: 'pauseOrResume' });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    pressMediaButton(actor, { type: 'pauseForSetTime', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(10 * MINUTE - 1000);
    const beforeEnd = readStepAndTime(actor);
    await vi.advanceTimersByTimeAsync(1000);

    expect([beforeEnd, readStepAndTime(actor)]).toEqual([
      ['Shower', 'paused', '9:00'],
      ['Shower', 'running', '9:00'],
    ]);
    actor.stop();
  });

  it('sends the event of the control on the run screen for each action, and none for the screen or nothing', () => {
    const actions: MediaAction[] = [
      { type: 'markStepDone' },
      { type: 'pauseOrResume' },
      { type: 'pauseForSetTime', lengthSeconds: 90 },
      { type: 'addTime', lengthSeconds: 90 },
      { type: 'skipStep' },
      { type: 'skipTask' },
      { type: 'stopRun' },
      { type: 'toggleScreenOn' },
      { type: 'doNothing' },
    ];

    expect(actions.map(action => toMediaRunEvents(action, { pausedAt: null }))).toEqual([
      [{ type: 'doneConfirmed' }],
      [{ type: 'paused' }],
      [{ type: 'paused', lengthSeconds: 90 }],
      [{ type: 'extended', addedSeconds: 90 }],
      [{ type: 'stepSkipped' }],
      [{ type: 'taskSkipped' }],
      [{ type: 'stopConfirmed' }],
      [],
      [],
    ]);
  });
});
