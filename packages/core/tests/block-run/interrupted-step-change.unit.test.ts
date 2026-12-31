import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKitchenDay, shortenCounters } from '../_fixtures/block-run/kitchen-day';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Counters", interrupted at 1 minute, whose estimate you change to 30 seconds', () => {
  it('ends at once in the next block, and "Floor" starts', async () => {
    const day = createKitchenDay();
    await day.openAt('09:00');
    await day.playUntil('09:05');
    const interrupted = day.readStep('Counters');

    await day.change({ tasks: shortenCounters(day.lists.tasks, false) });
    const changed = day.readStep('Counters');
    await day.playUntil('10:00');
    await vi.advanceTimersByTimeAsync(1000);

    expect(interrupted).toMatchObject({ status: 'interrupted', elapsedSeconds: 60 });
    expect(changed).toMatchObject({ status: 'interrupted', elapsedSeconds: 60 });
    expect(day.readStep('Counters')?.status).toBe('done');
    expect(day.now).toBe('Kitchen: Floor, running');
    day.close();
  });

  it('starts at 30 seconds of overtime in the next block with wait for done', async () => {
    const day = createKitchenDay();
    await day.openAt('09:00');
    await day.playUntil('09:05');

    await day.change({ tasks: shortenCounters(day.lists.tasks, true) });
    await day.playUntil('10:00');
    const overtimeSeconds = (Date.now() - day.state.currentEndsAt) / 1000;

    expect(day.now).toBe('Kitchen: Counters, running');
    expect(overtimeSeconds).toBe(30);
    day.close();
  });
});
