import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toMorningDay } from '../_fixtures/announcement/morning-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the warning before a block ends', () => {
  it('says the time left when you resume after the warning fell due', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');
    await day.send({ type: 'paused' });
    await day.playUntil('07:27');

    const heardWhilePaused = listener.readHeard();
    await day.send({ type: 'resumed' });
    await day.playUntil('07:28');

    expect(heardWhilePaused).toEqual([
      '07:00:00 Morning',
      '07:00:01 Morning routine',
      '07:00:03 Stretch',
    ]);
    expect(listener.readHeard().slice(3)).toEqual(['07:27:00 Morning ends in 3 minutes']);
    day.close();
  });

  it('says that the block ended when it ends during the pause', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');
    await day.send({ type: 'paused' });

    await day.playUntil('07:31');

    expect(listener.readHeard().slice(3)).toEqual(['07:30:00 Morning ended']);
    day.close();
  });

  it('says "less than 1 minute" when you resume 30 seconds before the end', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');
    await day.send({ type: 'paused' });
    await day.playUntil('07:29:30');

    await day.send({ type: 'resumed' });
    await day.playUntil('07:29:40');

    expect(listener.readHeard().slice(3)).toEqual(['07:29:30 Morning ends in less than 1 minute']);
    day.close();
  });

  it('plays after a pause with a length, also when a second pause replaced the first one', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:24');
    await day.send({ type: 'paused', lengthSeconds: 240 });
    await day.playUntil('07:26');

    await day.send({ type: 'paused', lengthSeconds: 120 });
    const planned = listener.readPlanned().slice(3);
    await day.playUntil('07:29');

    expect(planned).toEqual(['07:28:00 Morning ends in 2 minutes', '07:30:00 Morning ended']);
    expect(listener.readHeard().slice(3)).toEqual(['07:28:00 Morning ends in 2 minutes']);
    day.close();
  });

  it('stays silent when you press Done during the pause in which it fell due', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');
    await day.send({ type: 'paused' });
    await day.playUntil('07:27');

    await day.send({ type: 'doneConfirmed' });
    await day.playUntil('07:29');

    expect(listener.readHeard().slice(3)).toEqual(['07:27:00 Pack']);
    day.close();
  });

  it('does not repeat the warning that a pause cut off when you press Done', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:25:00.400');
    await day.send({ type: 'paused' });
    await day.playUntil('07:26');

    await day.send({ type: 'doneConfirmed' });
    const planned = listener.readPlanned();

    expect(planned.at(-2)).toBe('07:26:00 Pack');
    expect(planned.at(-1)).toBe('07:30:00 Morning ended');
    day.close();
  });

  it('plays when the block starts, after the first step, in a block that is too short for it', async () => {
    const day = toMorningDay(['07:00', '07:03'], 300);
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:04');

    expect(listener.readHeard()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Morning routine',
      '07:00:03 Stretch',
      '07:00:04 Morning ends in 3 minutes',
      '07:03:00 Morning ended',
    ]);
    day.close();
  });

  it('plays at once when you move the end of the event closer than the warning', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:20');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '07:23'])]);
    await day.playUntil('07:24');

    expect(listener.readHeard().slice(3)).toEqual([
      '07:20:00 Morning ends in 3 minutes',
      '07:23:00 Morning ended',
    ]);
    day.close();
  });

  it('plays again before the new end when you make the event longer', async () => {
    const day = toMorningDay(['07:00', '07:30'], 300);
    await day.openAt('06:59');
    const listener = day.listen();
    await day.playUntil('07:26');

    await day.changeEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);
    await day.playUntil('07:56');

    expect(listener.readHeard().slice(3)).toEqual([
      '07:25:00 Morning ends in 5 minutes',
      '07:55:00 Morning ends in 5 minutes',
    ]);
    day.close();
  });

  it('says a length with seconds in full', async () => {
    const day = toMorningDay(['07:00', '07:30'], 90);
    await day.openAt('06:59');
    const listener = day.listen();

    await day.playUntil('07:29');

    expect(listener.readHeard().slice(3)).toEqual(['07:28:30 Morning ends in 1 minute 30 seconds']);
    day.close();
  });
});
