import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toSoakTask,
  toStepTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the second loop of "Soak" in the background', () => {
  it('is said after you stop the run', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 25]]);
    const { actor } = await openRunAt('09:00', { Housework: [toSoakTask(), vacuum] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:05');
    actor.send({ type: 'stopConfirmed' });

    await playUntil('09:21');

    expect(listener.readHeard().slice(3)).toEqual([
      '09:10:00 Soak, 10 minutes',
      '09:20:00 Resuming Curtains',
      '09:20:01 Rinse, 5 minutes',
    ]);
    actor.stop();
  });

  it('is said while its run waits behind another run', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 25]]);
    const stretch = toStepTask('Stretch', [['Stretch', 9]]);
    const { actor } = await openRunAt('09:00', {
      Housework: [toSoakTask(), vacuum],
      Morning: [stretch],
    });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:05');
    await startRoutine(actor, 'Morning');

    await playUntil('09:11');

    expect(listener.readHeard().slice(3)).toEqual([
      '09:05:00 Morning',
      '09:05:01 Stretch, 9 minutes',
      '09:10:00 Soak, 10 minutes',
    ]);
    actor.stop();
  });

  it('is not said during a pause or after it, when it starts during the pause', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 25]]);
    const { actor } = await openRunAt('09:00', { Housework: [toSoakTask(), vacuum] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:09');
    actor.send({ type: 'paused' });
    await playUntil('09:12');
    actor.send({ type: 'resumed' });

    await playUntil('09:20');

    expect(listener.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Soak, 10 minutes',
      '09:00:02 Vacuum, 25 minutes',
    ]);
    actor.stop();
  });

  it('is planned from the start of the first loop, after the sentence of a step that starts at the same moment', async () => {
    const tidy = toStepTask('Tidy', [
      ['Dust', 10],
      ['Sweep', 25],
    ]);
    const { actor } = await openRunAt('09:00', { Housework: [toSoakTask(), tidy] });
    const listener = new BackgroundListener(actor);

    await startRoutine(actor, 'Housework');
    const planned = listener.readPlanned();
    await playUntil('09:11');

    expect(planned).toContain('09:10:01 Soak, 10 minutes');
    expect(listener.readHeard().slice(3)).toEqual([
      '09:10:00 Sweep, 25 minutes',
      '09:10:01 Soak, 10 minutes',
    ]);
    actor.stop();
  });
});
