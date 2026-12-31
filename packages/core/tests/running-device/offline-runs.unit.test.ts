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

describe('Stretch, started offline on the phone at 09:00, after Laundry started offline on the laptop at 09:05', () => {
  it('has 15 of 20 min left when it was paused on the phone from 09:06 to 09:16', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    phone.actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('has 15 of 20 min left when it is paused on the phone since 09:08', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    phone.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(12 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('has 17 of 20 min left when it is paused on the phone since 09:03', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    phone.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(17 * MINUTE);
  });

  it('has 15 of 20 min left when the app on the phone was closed from 09:10 to 09:15', async () => {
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
    phone.actor.send({ type: 'closed' });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.actor.send({ type: 'opened' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('has 15 of 20 min left when the app on the phone was closed from 09:01 to 09:04', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'closed' });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    phone.actor.send({ type: 'opened' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('has 15 of 20 min left when the app on the phone is closed since 09:02', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    phone.actor.send({ type: 'closed' });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());
    expect(currentEndsAt - Date.now()).toBe(15 * MINUTE);
  });

  it('waits at "Calves" since 09:30, with "Hamstrings" done at 09:20, when the phone is off since 09:02', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Stretch: [toTask('Hamstrings', 20 * 60), toTask('Calves', 15 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    laptop.goOffline();
    phone.turnOff();
    await vi.advanceTimersByTimeAsync(28 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const beforeResume = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Stretch on phone' });
    await vi.advanceTimersByTimeAsync(0);

    const state = toRoutineRunState(laptop.actor.getSnapshot());
    expect(beforeResume).toMatchObject({ shown: 'Laundry', waiting: ['Stretch'] });
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Calves');
    expect(state.currentEndsAt - Date.now()).toBe(5 * MINUTE);
  });

  it('comes back before Housework, which the laptop paused at 08:50, when Laundry is done', async () => {
    vi.setSystemTime(new Date('2026-12-16T08:45:00.000Z'));
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toTask('Sweep', 30 * 60)],
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Laundry: [toTask('Laundry', 60 * 60)],
    });
    phone.goOffline();
    laptop.goOffline();
    laptop.start('Housework');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    laptop.start('Laundry');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    phone.goOnline();
    laptop.goOnline();
    await vi.advanceTimersByTimeAsync(0);
    laptop.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({
      shown: 'Stretch',
      phase: 'paused',
      waiting: ['Housework'],
    });
  });
});
