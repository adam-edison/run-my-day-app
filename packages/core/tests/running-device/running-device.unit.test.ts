import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the running device', () => {
  it('is the phone at 07:00, and the laptop after "Run here" at 07:12, with the 5 min left of the last save', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 15 * 60)],
      Stretch: [toTask('Hamstrings', 10 * 60)],
    });

    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const laptopWhileOnPhone = laptop.read();
    phone.turnOff();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const laptopAfterBatteryDied = laptop.read();
    laptop.actor.send({ type: 'runHere' });
    await vi.advanceTimersByTimeAsync(0);
    const laptopAfterRunHere = laptop.read();
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    const timeLeft = currentEndsAt - Date.now();

    expect(laptopWhileOnPhone).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(laptopAfterBatteryDied).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(laptopAfterRunHere).toMatchObject({
      shown: 'Morning',
      phase: 'running',
      elsewhere: null,
    });
    expect(timeLeft).toBe(5 * MINUTE);
  });

  it('stays the laptop the next day at 07:00, and becomes the phone when Stretch starts on it at 12:00', async () => {
    const { phone, laptop, server } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 15 * 60)],
      Stretch: [toTask('Hamstrings', 10 * 60)],
    });
    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE);
    const nextMorning = server.stored?.deviceId;

    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * 60 * MINUTE);
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(0);

    expect(nextMorning).toBe('laptop');
    expect(server.stored?.deviceId).toBe('phone');
    expect(phone.read()).toMatchObject({ shown: 'Stretch', phase: 'running', elsewhere: null });
    expect(laptop.read()).toMatchObject({ elsewhere: 'Stretch', waiting: [] });
  });

  it('is the laptop after both were offline, with Stretch paused from 09:05 and "Hamstrings" done', async () => {
    vi.setSystemTime(new Date('2026-12-16T09:00:00.000Z'));
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60), toTask('Calves', 15 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();

    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    const laptopRuns = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);
    const { steps, currentIndex, currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(laptopRuns).toMatchObject({
      shown: 'Laundry',
      phase: 'running',
      waiting: ['Stretch'],
      elsewhere: null,
    });
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Stretch' });
    expect(steps[currentIndex]?.taskTitle).toBe('Calves');
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('is the laptop too when the laptop connects before the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    laptop.goOnline();
    phone.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    const laptopRuns = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(laptopRuns).toMatchObject({ shown: 'Laundry', waiting: ['Stretch'], elsewhere: null });
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Stretch' });
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });
});
