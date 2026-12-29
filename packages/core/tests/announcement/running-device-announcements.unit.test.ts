import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { playUntil, toStepTask, toWashingTask } from '../_fixtures/routine-run/background-run';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what the phone and the laptop say when a run moves', () => {
  it('says the steps only on the phone while the phone runs them', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toStepTask('Vacuum', [['Vacuum', 10]])],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);

    phone.start('Housework');
    await playUntil('09:11');

    expect(onPhone.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Vacuum, 10 minutes',
      '09:10:00 Housework complete',
    ]);
    expect(onLaptop.readHeard()).toEqual([]);
  });

  it('says on the laptop only what starts after "Run here", and nothing more on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [
        toWashingTask(),
        toStepTask('Tidy', [
          ['Vacuum', 40],
          ['Dust', 10],
        ]),
      ],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);
    phone.start('Housework');
    await playUntil('09:10');
    laptop.runHere('Housework');
    await playUntil('09:11');
    const onLaptopAfterMove = onLaptop.readHeard();

    await playUntil('09:56');

    expect(onLaptopAfterMove).toEqual([]);
    expect(onLaptop.readHeard()).toEqual([
      '09:45:00 Dust, 10 minutes',
      '09:55:00 Resuming Laundry',
      '09:55:01 Load dryer, 5 minutes',
    ]);
    expect(onPhone.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Load washer, 5 minutes',
      '09:05:00 Wash, 45 minutes',
      '09:05:01 Vacuum, 40 minutes',
    ]);
  });

  it('says the start of Stretch on the laptop when it starts there, and stops the sentence on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 5]])],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);
    phone.start('Housework');
    await vi.advanceTimersByTimeAsync(500);

    laptop.start('Stretch');
    await vi.advanceTimersByTimeAsync(100);
    const plannedOnPhone = onPhone.readPlanned();
    await playUntil('09:04');

    expect(plannedOnPhone).toEqual([]);
    expect(onLaptop.readHeard()).toEqual(['09:00:00 Stretch', '09:00:01 Hamstrings, 5 minutes']);
  });
});
