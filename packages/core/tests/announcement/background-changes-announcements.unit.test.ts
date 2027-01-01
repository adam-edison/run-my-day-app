import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openingDay, isSoundAhead, toFollowedRuns } from '../../src/announcement/announcement';
import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import {
  openRunAt,
  playUntil,
  startByHand,
  startRoutine,
  toSoakTask,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what a run says when a background step meets loops, a pause, or a stop', () => {
  it('says each loop of "Soak" in the background, and then "Resuming" once', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 25]]);
    const { actor } = await openRunAt('09:00', { Housework: [toSoakTask(), vacuum] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    await playUntil('09:31');

    expect(listener.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Soak',
      '09:00:03 Vacuum',
      '09:10:00 Soak',
      '09:25:00 Resuming Curtains',
      '09:25:01 Rinse',
      '09:30:00 Housework complete',
    ]);
    actor.stop();
  });

  it('says only the step that really starts, when Wash and "Sweep" end at the same moment', async () => {
    const tidy = toStepTask('Tidy', [
      ['Dust', 20],
      ['Sweep', 25],
      ['Mop', 10],
    ]);
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask(), tidy] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    await playUntil('09:56');

    expect(listener.readHeard().slice(4)).toEqual([
      '09:25:00 Sweep',
      '09:50:00 Resuming Laundry',
      '09:50:01 Load dryer',
      '09:55:00 Mop',
    ]);
    actor.stop();
  });

  it('says "Resuming Laundry" only after you resume, when Wash ends during a pause', async () => {
    const tidy = toStepTask('Tidy', [
      ['Sweep', 50],
      ['Mop', 10],
    ]);
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask(), tidy] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:45');
    actor.send({ type: 'paused' });

    await playUntil('10:00');
    const duringPause = listener.readHeard();
    actor.send({ type: 'resumed' });
    await playUntil('10:11');

    expect(duringPause).toHaveLength(4);
    expect(listener.readHeard().slice(4)).toEqual([
      '10:10:00 Resuming Laundry',
      '10:10:01 Load dryer',
    ]);
    actor.stop();
  });

  it('says "Resuming Laundry" without the name of Housework, when nothing runs after a stop', async () => {
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask()] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('09:11');
    const snapshot = actor.getSnapshot();
    const isAwake = isSoundAhead(toFollowedRuns(snapshot, openingDay));

    await playUntil('09:56');

    expect(isAwake).toBe(true);
    expect(listener.readHeard().slice(3)).toEqual([
      '09:50:00 Resuming Laundry',
      '09:50:01 Load dryer',
    ]);
    actor.stop();
  });

  it('says no "Resuming" for a returning task that has it off', async () => {
    const laundry = { ...toWashingTask(), announcesResuming: false };
    const { actor } = await openRunAt('09:00', { Housework: [laundry] });
    const listener = new BackgroundListener(actor);
    await startByHand(actor, { type: 'task', id: laundry.id });

    await playUntil('09:56');

    expect(listener.readHeard()).toEqual([
      '09:00:00 Load washer',
      '09:05:00 Wash',
      '09:50:00 Load dryer',
    ]);
    actor.stop();
  });

  it('says "Resuming Laundry" after a stop when the timer for the end of "Wash" is 2 ms late', async () => {
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask()] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('09:11');
    vi.setSystemTime(Date.now() + 2);

    await playUntil('09:56');

    expect(listener.readHeard().slice(3)).toEqual([
      '09:50:00 Resuming Laundry',
      '09:50:01 Load dryer',
    ]);
    actor.stop();
  });
});
