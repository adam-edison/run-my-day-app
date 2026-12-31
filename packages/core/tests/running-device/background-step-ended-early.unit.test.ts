import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endByHand,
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

describe('a step in the background that you end early on the phone', () => {
  it.each(['backgroundDone', 'backgroundSkipped'] as const)(
    'does not come back when the phone connects after %s',
    async type => {
      const { phone, server } = openPhoneAndLaptop({
        Evening: [toStepTask('Dishwasher', [['Run it', 90, 'background']])],
      });
      phone.start('Evening');
      await playUntil('09:09');
      phone.goOffline();
      await playUntil('09:10');
      endByHand(phone.actor, type);
      await playUntil('09:12');

      phone.goOnline();
      await playUntil('09:13');

      expect(readBackground(phone.actor)).toEqual([]);
      expect(server.stored?.background).toEqual([]);
      await playUntil('10:31');
      expect(server.endedRunIds).toEqual(['Evening on phone']);
    }
  );

  it('does not come back after you stopped its run', async () => {
    const { phone, server } = openPhoneAndLaptop({
      Evening: [toStepTask('Dishwasher', [['Run it', 90, 'background']])],
    });
    phone.start('Evening');
    await playUntil('09:09');
    phone.actor.send({ type: 'stopConfirmed' });
    await playUntil('09:10');
    phone.goOffline();
    endByHand(phone.actor, 'backgroundDone');
    await playUntil('09:12');

    phone.goOnline();
    await playUntil('09:13');

    expect(readBackground(phone.actor)).toEqual([]);
    expect(server.stored?.background).toEqual([]);
  });

  it('does not play Wash and Load dryer again after both are done without a connection', async () => {
    const { phone, server } = openPhoneAndLaptop({ Housework: [toWashingTask()] });
    phone.start('Housework');
    await playUntil('09:09');
    phone.goOffline();
    await playUntil('09:10');
    endByHand(phone.actor, 'backgroundDone');
    await playUntil('09:16');

    phone.goOnline();
    await playUntil('09:17');

    expect(readCurrent(phone.actor)).toBe('Housework: nothing, complete');
    expect(readBackground(phone.actor)).toEqual([]);
    expect(server.stored?.background).toEqual([]);
  });

  it('keeps Dry in the background after Wash is done and the phone connects', async () => {
    const towels = toStepTask('Towels', [
      ['Wash', 45, 'background'],
      ['Dry', 60, 'background'],
      ['Fold', 5],
    ]);
    const { phone, server } = openPhoneAndLaptop({ Housework: [towels] });
    phone.start('Housework');
    await playUntil('09:09');
    phone.goOffline();
    await playUntil('09:10');
    endByHand(phone.actor, 'backgroundDone');
    await playUntil('09:12');

    phone.goOnline();
    await playUntil('09:13');

    expect(readBackground(phone.actor)).toEqual(['Dry, 57 min']);
    expect(server.stored?.background).toHaveLength(1);
  });

  it('does not come back on the laptop, where you ended it, when the phone connects', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Evening: [toStepTask('Dishwasher', [['Run it', 90, 'background']])],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 50]])],
    });
    phone.start('Evening');
    await playUntil('09:09');
    phone.actor.send({ type: 'stopConfirmed' });
    await playUntil('09:10');
    phone.goOffline();
    laptop.start('Stretch');
    await playUntil('09:15');
    endByHand(laptop.actor, 'backgroundDone');
    await playUntil('09:20');

    phone.goOnline();
    await playUntil('09:21');

    expect(readBackground(laptop.actor)).toEqual([]);
    expect(readCurrent(laptop.actor)).toBe('Stretch: Hamstrings, running');
  });
});
