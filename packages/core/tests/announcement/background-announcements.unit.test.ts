import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isSoundAhead } from '../../src/announcement/announcement';
import { listRunStates } from '../../src/routine-run/routine-run';
import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toLaundry,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what a run says about tasks in the background', () => {
  it('says "Resuming Laundry" and "Load dryer, 5 minutes" at 09:52, when "Wipe counters" ends', async () => {
    const tidy = toStepTask('Tidy', [
      ['Sweep', 20],
      ['Wipe counters', 27],
      ['Dust', 60],
    ]);
    const { actor } = await openRunAt('09:00', { Housework: [toLaundry(), tidy] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    await playUntil('09:58');

    expect(listener.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Load washer, 5 minutes',
      '09:05:00 Wash, 45 minutes',
      '09:05:01 Sweep, 20 minutes',
      '09:25:00 Wipe counters, 27 minutes',
      '09:52:00 Resuming Laundry',
      '09:52:01 Load dryer, 5 minutes',
      '09:57:00 Dry, 1 hour 30 minutes',
      '09:57:01 Dust, 1 hour',
    ]);
    actor.stop();
  });

  it('plans "Wash" and "Vacuum" before "Load washer" ends', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 60]]);
    const { actor } = await openRunAt('09:00', { Housework: [toLaundry(), vacuum] });
    const listener = new BackgroundListener(actor);

    await startRoutine(actor, 'Housework');

    expect(listener.readPlanned()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Load washer, 5 minutes',
      '09:05:00 Wash, 45 minutes',
      '09:05:01 Vacuum, 1 hour',
    ]);
    actor.stop();
  });

  it('says "Resuming Laundry" in Stretch, after "Hamstrings", while Housework is paused', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 22],
          ['Shoulders', 10],
        ]),
      ],
    });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await playUntil('09:30');
    await startRoutine(actor, 'Stretch');

    await playUntil('09:58');

    expect(listener.readHeard().slice(4)).toEqual([
      '09:30:00 Stretch',
      '09:30:01 Hamstrings, 22 minutes',
      '09:52:00 Resuming Laundry',
      '09:52:01 Load dryer, 5 minutes',
      '09:57:00 Dry, 1 hour 30 minutes',
      '09:57:01 Shoulders, 10 minutes',
    ]);
    actor.stop();
  });

  it('says nothing about the end while it waits for Wash, and then goes on with "Load dryer"', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 25]]);
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask(), vacuum] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    await playUntil('09:31');
    const whileWaiting = listener.readHeard();
    const isAwake = isSoundAhead({ runs: listRunStates(actor.getSnapshot()), background: [] });
    await playUntil('09:56');

    expect(whileWaiting).toEqual([
      '09:00:00 Housework',
      '09:00:01 Load washer, 5 minutes',
      '09:05:00 Wash, 45 minutes',
      '09:05:01 Vacuum, 25 minutes',
    ]);
    expect(isAwake).toBe(true);
    expect(listener.readHeard().slice(4)).toEqual([
      '09:50:00 Resuming Laundry',
      '09:50:01 Load dryer, 5 minutes',
      '09:55:00 Housework complete',
    ]);
    actor.stop();
  });

  it('says that Evening is complete at 20:40, when "Run it" ends and nothing returns', async () => {
    const dishwasher = toStepTask('Dishwasher', [
      ['Load it', 10],
      ['Run it', 90, 'background'],
    ]);
    const { actor } = await openRunAt('19:00', { Evening: [dishwasher] });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Evening');

    await playUntil('20:41');

    expect(listener.readHeard()).toEqual([
      '19:00:00 Evening',
      '19:00:01 Load it, 10 minutes',
      '19:10:00 Run it, 1 hour 30 minutes',
      '20:40:00 Evening complete',
    ]);
    actor.stop();
  });

  it('says that the inner routine Dishes is complete at 08:25, in the middle of "Shower"', async () => {
    const dishwasher = toStepTask('Dishwasher', [
      ['Load it', 5],
      ['Run it', 20, 'background'],
    ]);
    const { actor } = await openRunAt('08:00', {
      'Morning routine': [
        toRoutine('Dishes', [dishwasher]),
        toStepTask('Shower', [['Shower', 30]]),
      ],
    });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Morning routine');

    await playUntil('08:36');

    expect(listener.readHeard()).toEqual([
      '08:00:00 Morning routine',
      '08:00:01 Dishes',
      '08:00:02 Load it, 5 minutes',
      '08:05:00 Run it, 20 minutes',
      '08:05:01 Shower, 30 minutes',
      '08:25:00 Dishes complete',
      '08:35:00 Morning routine complete',
    ]);
    actor.stop();
  });

  it('says the start and the end of the inner routine Housework once, when its Laundry returns after "Shower"', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 10]]);
    const { actor } = await openRunAt('08:00', {
      'Morning routine': [
        toRoutine('Housework', [toWashingTask(), vacuum]),
        toStepTask('Shower', [['Shower', 40]]),
        toStepTask('Breakfast', [['Breakfast', 15]]),
      ],
    });
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Morning routine');

    await playUntil('09:16');

    expect(listener.readHeard()).toEqual([
      '08:00:00 Morning routine',
      '08:00:01 Housework',
      '08:00:02 Load washer, 5 minutes',
      '08:05:00 Wash, 45 minutes',
      '08:05:01 Vacuum, 10 minutes',
      '08:15:00 Shower, 40 minutes',
      '08:55:00 Resuming Laundry',
      '08:55:01 Load dryer, 5 minutes',
      '09:00:00 Housework complete',
      '09:00:01 Breakfast, 15 minutes',
      '09:15:00 Morning routine complete',
    ]);
    actor.stop();
  });
});
