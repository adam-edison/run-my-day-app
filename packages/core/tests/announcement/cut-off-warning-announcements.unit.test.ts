import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toMorningDay } from '../_fixtures/announcement/morning-day';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a warning that a pause cuts off', () => {
  it('says the time that is left when you resume', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:25:00.400');
    await day.send({ type: 'paused' });
    await day.playUntil('07:27');

    await day.send({ type: 'resumed' });

    expect(listener.readPlanned().slice(-2)).toEqual([
      '07:27:00 Morning ends in 3 minutes',
      '07:30:00 Morning ended',
    ]);
    day.close();
  });

  it('says the time that is left after a pause with a length', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:25:00.400');

    await day.send({ type: 'paused', lengthSeconds: 120 });
    const planned = listener.readPlanned();
    await day.playUntil('07:28');

    expect(planned.slice(-2)).toEqual([
      '07:27:00 Morning ends in 2 minutes',
      '07:30:00 Morning ended',
    ]);
    expect(listener.readHeard().at(-1)).toBe('07:27:00 Morning ends in 2 minutes');
    day.close();
  });

  it('is not said any more when the block ends during the pause', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:25:00.400');
    await day.send({ type: 'paused' });

    await day.playUntil('07:31');

    expect(listener.readHeard().slice(-2)).toEqual([
      '07:25:00 Morning ends in 5 minutes',
      '07:30:00 Morning ended',
    ]);
    day.close();
  });
});
