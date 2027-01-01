import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { emptyLists } from '../_fixtures/block-run/block-apis';
import { toCalendarRead } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T22:30:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

it('plays a routine that you start on the phone during Sleep, after the laptop went off', async () => {
  const { phone, laptop } = openPhoneAndLaptop(
    { Stretch: [toTask('Stretch', 300)], Night: [toTask('Read', 3600)] },
    {
      ...emptyLists,
      calendarRead: toCalendarRead([toTimedEvent('sleep', 'Sleep', ['23:00', '2026-12-29T07:00'])]),
    }
  );
  laptop.start('Stretch');
  await vi.advanceTimersByTimeAsync(MINUTE);
  laptop.actor.send({ type: 'stopConfirmed' });
  await vi.advanceTimersByTimeAsync(9 * MINUTE);
  laptop.turnOff();
  await vi.advanceTimersByTimeAsync(260 * MINUTE);

  phone.start('Night');
  await vi.advanceTimersByTimeAsync(MINUTE);

  expect(phone.read()).toMatchObject({ shown: 'Night', phase: 'running' });
});
