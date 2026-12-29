import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  playUntil,
  readBackground,
  readCurrent,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a task in the background when another device becomes the running device', () => {
  it('moves to the laptop with "Run here", and returns there and not on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
    });
    phone.start('Housework');
    await playUntil('09:10');

    laptop.runHere('Housework');
    await playUntil('09:11');
    const laptopBackground = readBackground(laptop.actor);
    const phoneBackground = readBackground(phone.actor);
    await playUntil('10:06');

    expect(laptopBackground).toEqual(['Wash, 39 min']);
    expect(phoneBackground).toEqual([]);
    expect(readCurrent(laptop.actor)).toBe('Housework: Load dryer, running');
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Housework' });
  });

  it('moves after its run was stopped, when Stretch starts on the laptop', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 50]])],
    });
    phone.start('Housework');
    await playUntil('09:10');
    phone.actor.send({ type: 'stopConfirmed' });
    await playUntil('09:20');

    laptop.start('Stretch');
    await playUntil('09:21');
    const duringStretch = [readCurrent(laptop.actor), ...readBackground(laptop.actor)];
    await playUntil('10:11');

    expect(duringStretch).toEqual(['Stretch: Hamstrings, running', 'Wash, 29 min']);
    expect(readCurrent(laptop.actor)).toBe('Stretch: Load dryer, running');
    expect(phone.read()).toMatchObject({ phase: 'stopped', elsewhere: 'Stretch' });
  });

  it('is left alone when Housework starts again on the laptop', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
    });
    phone.start('Housework');
    await playUntil('09:10');
    phone.actor.send({ type: 'stopConfirmed' });
    await playUntil('09:20');

    laptop.start('Housework');
    await playUntil('09:21');

    expect(readCurrent(laptop.actor)).toBe('Housework: Vacuum, running');
    expect(readBackground(laptop.actor)).toEqual(['Wash, 29 min']);
  });

  it('moves when the phone was offline and Stretch started later on the laptop', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 30]])],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Housework');
    await playUntil('09:10');
    laptop.start('Stretch');
    await playUntil('09:20');

    phone.goOnline();
    laptop.goOnline();
    await playUntil('09:21');

    expect(laptop.read()).toMatchObject({ shown: 'Stretch', waiting: ['Housework'] });
    expect(readBackground(laptop.actor)).toEqual(['Wash, 29 min']);
    expect(readBackground(phone.actor)).toEqual([]);
  });

  it('does not return a second time when the phone connects after the laptop finished it', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [
        toWashingTask(),
        toStepTask('Vacuum', [['Vacuum', 45]]),
        toStepTask('Dust', [['Dust', 60]]),
      ],
    });
    phone.start('Housework');
    await playUntil('09:10');
    phone.turnOff();
    laptop.runHere('Housework');
    await playUntil('10:05');
    const afterLaundry = readCurrent(laptop.actor);

    phone.goOnline();
    await playUntil('10:10');

    expect(afterLaundry).toBe('Housework: Dust, running');
    expect(readCurrent(laptop.actor)).toBe('Housework: Dust, running');
    expect(readBackground(laptop.actor)).toEqual([]);
  });
});

describe('a run that waits for a task in the background', () => {
  it('moves to the laptop with "Run here", and Load dryer starts there', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Housework: [toWashingTask()] });
    phone.start('Housework');
    await playUntil('09:10');

    laptop.runHere('Housework');
    await playUntil('09:11');
    const beforeReturn = laptop.read();
    await playUntil('09:51');

    expect(beforeReturn).toMatchObject({ shown: 'Housework', phase: 'waiting' });
    expect(readCurrent(laptop.actor)).toBe('Housework: Load dryer, running');
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Housework' });
  });

  it('has no bar on the laptop while the phone runs Stretch', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toWashingTask()],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 20]])],
    });
    phone.start('Housework');
    await playUntil('09:10');

    phone.start('Stretch');
    await playUntil('09:11');

    expect(laptop.readRunsElsewhere()).toEqual([
      { runId: 'Stretch on phone', name: 'Stretch', isPaused: false },
    ]);
  });
});
