import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toMediaActionText, toRunNotification } from '../../src/media-buttons/media-buttons';
import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startStoppableRun, waitingForDone } from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the notification of a run', () => {
  it('shows the step, "7:41 left" with the routine, and 139 of 600 seconds played', async () => {
    const { actor } = startStoppableRun([toTask('Shower', 600)]);
    await vi.advanceTimersByTimeAsync(139 * SECOND);

    const notification = toRunNotification(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect(notification).toEqual({
      title: 'Do it',
      text: '7:41 left · Morning routine',
      lengthSeconds: 600,
      playedSeconds: 139,
    });
    actor.stop();
  });

  it('shows "Paused", and the played time stays the same during the pause', async () => {
    const { actor } = startStoppableRun([toTask('Shower', 600)]);
    await vi.advanceTimersByTimeAsync(139 * SECOND);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(300 * SECOND);

    const notification = toRunNotification(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect(notification).toMatchObject({ text: 'Paused · Morning routine', playedSeconds: 139 });
    actor.stop();
  });

  it('shows "0:30 over" and a full bar when a step runs 30 seconds over', async () => {
    const { actor } = startStoppableRun([waitingForDone(toTask('Shower', 60))]);
    await vi.advanceTimersByTimeAsync(90 * SECOND);

    const notification = toRunNotification(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect(notification).toMatchObject({
      text: '0:30 over · Morning routine',
      lengthSeconds: 60,
      playedSeconds: 60,
    });
    actor.stop();
  });

  it('shows an empty bar of 11 min when you add 1 min at the start of a step of 10 min', async () => {
    const { actor } = startStoppableRun([toTask('Shower', 600)]);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'extended', addedSeconds: 60 });
    await vi.advanceTimersByTimeAsync(0);

    const notification = toRunNotification(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect(notification).toMatchObject({
      text: '11:00 left · Morning routine',
      lengthSeconds: 660,
      playedSeconds: 0,
    });
    actor.stop();
  });
});

describe('the text of an action in Settings', () => {
  it('shows the length of a set pause and of added time', () => {
    const texts = [
      toMediaActionText({ type: 'addTime', lengthSeconds: 60 }),
      toMediaActionText({ type: 'addTime', lengthSeconds: 90 }),
      toMediaActionText({ type: 'pauseForSetTime', lengthSeconds: 600 }),
      toMediaActionText({ type: 'skipTask' }),
    ];

    expect(texts).toEqual([
      'Add 1 min',
      'Add 1 min 30 s',
      'Pause for 10 min',
      'Skip the whole task',
    ]);
  });
});
