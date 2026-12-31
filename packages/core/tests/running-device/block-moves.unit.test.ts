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

describe('a block on two devices', () => {
  it('starts on the running device only, and on the next day on the laptop that took over', async () => {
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
    await vi.advanceTimersByTimeAsync(10 * MINUTE + 1000);
    const atSeven = [phone.read(), laptop.read()];
    await vi.advanceTimersByTimeAsync(12 * MINUTE);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const afterMove = [phone.read(), laptop.read()];
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE - 12 * MINUTE);

    expect(atSeven).toMatchObject([
      { shown: 'Morning', phase: 'running', elsewhere: null },
      { shown: '', phase: 'idle', elsewhere: 'Morning' },
    ]);
    expect(afterMove).toMatchObject([
      { shown: '', phase: 'idle', elsewhere: 'Morning' },
      { shown: 'Morning', phase: 'running', elsewhere: null },
    ]);
    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
    expect(phone.read()).toMatchObject({ shown: '', phase: 'idle', elsewhere: 'Morning' });
  });

  it('ends on the laptop with its event after "Run here", and starts on no device again', async () => {
    const shower = toTask('Shower', 3600);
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
    await vi.advanceTimersByTimeAsync(12 * MINUTE);
    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(27 * MINUTE);
    const beforeEnd = laptop.read();

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    laptop.actor.send({ type: 'itemsChanged' });
    phone.actor.send({ type: 'itemsChanged' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(beforeEnd).toMatchObject({ shown: 'Morning', phase: 'running' });
    expect(laptop.read()).toMatchObject({ phase: 'stopped', waiting: [], elsewhere: null });
    expect(phone.read()).toMatchObject({ phase: 'idle', waiting: [], elsewhere: null });
  });

  it('keeps one run when both devices start the block before one is the running device', async () => {
    const shower = toTask('Shower', 1200);
    const routine = toRoutine('Morning routine', [shower]);
    const { phone, laptop, server } = openPhoneAndLaptop(
      {},
      {
        ...emptyLists,
        tasks: [shower],
        routines: [routine],
        blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
        calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
      }
    );

    await vi.advanceTimersByTimeAsync(11 * MINUTE);

    const phases = [phone.read().phase, laptop.read().phase];
    expect([...phases].sort()).toEqual(['idle', 'running']);
    expect(server.stored?.runs.map(({ name }) => name)).toEqual(['Morning']);
  });
});
