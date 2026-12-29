import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Stretch, which the laptop knew before the phone finished "Hamstrings" offline at 09:04', () => {
  it('waits at "Calves" with 14 of 15 min left when the phone connects first', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60), toTask('Calves', 15 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.goOffline();
    laptop.goOffline();
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    const laptopRuns = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { steps, currentIndex, currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(laptopRuns).toMatchObject({ shown: 'Laundry', waiting: ['Stretch'], elsewhere: null });
    expect(steps[currentIndex]?.taskTitle).toBe('Calves');
    expect(currentEndsAt - Date.now()).toBe(14 * MINUTE);
  });

  it('waits at "Calves" with 14 of 15 min left when the laptop connects first', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60), toTask('Calves', 15 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.goOffline();
    laptop.goOffline();
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    const laptopRuns = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { steps, currentIndex, currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(laptopRuns).toMatchObject({ shown: 'Laundry', waiting: ['Stretch'], elsewhere: null });
    expect(steps[currentIndex]?.taskTitle).toBe('Calves');
    expect(currentEndsAt - Date.now()).toBe(14 * MINUTE);
  });
});
