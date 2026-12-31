import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { emptyLists } from '../_fixtures/block-run/block-apis';
import { toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T06:50:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a block that the running device does not start', () => {
  it('waits on the laptop for "Run here" while the phone is off, and starts there by itself the next day', async () => {
    const shower = toTask('Shower', 1200);
    const routine = toRoutine('Morning routine', [shower]);
    const today = toTimedEvent('today', 'Morning', ['07:00', '07:30']);
    const tomorrow = {
      kind: 'timed' as const,
      googleEventId: 'tomorrow',
      title: 'Morning',
      startsAt: '2026-12-29T07:00:00.000Z',
      endsAt: '2026-12-29T07:30:00.000Z',
    };
    const { phone, laptop } = openPhoneAndLaptop(
      { Stretch: [toTask('Stretch', 300)] },
      {
        ...emptyLists,
        tasks: [shower],
        routines: [routine],
        blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([today, tomorrow]),
      }
    );
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.turnOff();
    const beforeSeven = laptop.read();
    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const atSeven = laptop.read();

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const afterPress = laptop.read();
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE);

    expect(beforeSeven).toMatchObject({ phase: 'idle', elsewhere: null });
    expect(atSeven).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(afterPress).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
  });

  it('is no longer offered when its event ends', async () => {
    const shower = toTask('Shower', 1200);
    const routine = toRoutine('Morning routine', [shower]);
    const { phone, laptop } = openPhoneAndLaptop(
      { Stretch: [toTask('Stretch', 300)] },
      {
        ...emptyLists,
        tasks: [shower],
        routines: [routine],
        blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      }
    );
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.turnOff();
    await vi.advanceTimersByTimeAsync(37 * MINUTE);
    const beforeEnd = laptop.read();

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(beforeEnd).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(laptop.read()).toMatchObject({ phase: 'idle', elsewhere: null });
  });

  it('is not offered when it has nothing to play', async () => {
    const { phone, laptop } = openPhoneAndLaptop(
      { Stretch: [toTask('Stretch', 300)] },
      {
        ...emptyLists,
        blocks: [toTestBlock('Morning', { entries: [] })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      }
    );
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.turnOff();

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(laptop.read()).toMatchObject({ phase: 'idle', elsewhere: null });
  });

  it('shows one bar when the phone went off in a block that is over, and the block of the next event is on', async () => {
    const shower = toTask('Shower', 1200);
    const routine = toRoutine('Morning routine', [shower]);
    const { phone, laptop } = openPhoneAndLaptop(
      { Stretch: [toTask('Stretch', 300)] },
      {
        ...emptyLists,
        tasks: [shower],
        routines: [routine],
        blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([
          toTimedEvent('first', 'Morning', ['07:00', '07:30']),
          toTimedEvent('second', 'Morning', ['08:00', '08:30']),
        ]),
      }
    );
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(11 * MINUTE);
    phone.turnOff();
    const inFirst = laptop.readRunsElsewhere().map(({ name }) => name);
    await vi.advanceTimersByTimeAsync(33 * MINUTE);
    const between = laptop.readRunsElsewhere();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);
    const inSecond = laptop.readRunsElsewhere().map(({ name }) => name);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);

    expect(inFirst).toEqual(['Morning']);
    expect(between).toEqual([]);
    expect(inSecond).toEqual(['Morning']);
    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', waiting: [] });
  });

  it('moves the one run of the phone when the phone started it before you press "Run here"', async () => {
    const shower = toTask('Shower', 1200);
    const routine = toRoutine('Morning routine', [shower]);
    const { phone, laptop, server } = openPhoneAndLaptop(
      { Stretch: [toTask('Stretch', 300)] },
      {
        ...emptyLists,
        tasks: [shower],
        routines: [routine],
        blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      }
    );
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.goOffline();
    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const whilePhoneIsOffline = laptop.readRunsElsewhere().map(({ name }) => name);

    phone.goOnline();
    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(1000);

    expect(whilePhoneIsOffline).toEqual(['Morning']);
    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(server.stored?.runs.map(({ name }) => name)).toEqual(['Morning']);
  });
});
