import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const eventMemory = { blocks: [], toldEventIds: [] };

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Run here"', () => {
  it('moves a run that is still going at the same time left, and the phone stops it without recording its end', async () => {
    const { phone, laptop, server } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 10 * 60)],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(7 * MINUTE + 10 * SECOND);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(currentEndsAt - Date.now()).toBe(2 * MINUTE + 50 * SECOND);
    expect(phone.read()).toMatchObject({ shown: '', phase: 'idle', elsewhere: 'Morning' });
    expect(server.endedRunIds).toEqual([]);
  });

  it('counts the time since the battery of the phone died at 07:05, so the next step has 8 of 10 min left at 07:12', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 10 * 60), toTask('Dress', 10 * 60)],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.turnOff();
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(SECOND);
    const state = toRoutineRunState(laptop.actor.getSnapshot());

    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running' });
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Dress');
    expect(state.currentEndsAt - Date.now()).toBe(8 * MINUTE - SECOND);
  });

  it('runs a paused run, and the run that waits below it moves along and stays paused', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toTask('Vacuum', 60 * 60)],
      Morning: [toTask('Shower', 10 * 60)],
    });
    phone.start('Housework');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({
      shown: 'Morning',
      phase: 'running',
      waiting: ['Housework'],
    });
  });

  it('ends a timed pause of the phone at once, with the time left from before the pause', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 10 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(laptop.read().phase).toBe('running');
    expect(currentEndsAt - Date.now()).toBe(9 * MINUTE);
  });

  it('wins over the phone that is offline, also when the phone connects later', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 30 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.goOffline();
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.goOnline();
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', waiting: [] });
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
  });

  it('wins although the clock of the phone is 2 min ahead', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 30 * 60)] });
    vi.setSystemTime(new Date('2026-12-16T07:02:00.000Z'));
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(0);
    vi.setSystemTime(new Date('2026-12-16T07:00:30.000Z'));

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running' });
    expect(phone.read()).toMatchObject({ elsewhere: 'Morning' });
  });

  it('keeps the run when an answer from before the move arrives after it', async () => {
    const { phone, laptop, server } = openPhoneAndLaptop({ Morning: [toTask('Shower', 10 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    const beforeMove = server.stored;
    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);

    laptop.actor.send({
      type: 'runsRead',
      runs: [],
      background: [],
      eventMemory,
      elsewhere: beforeMove,
    });

    expect(laptop.read()).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
  });

  it('does nothing when the run ended on the phone before the laptop heard of it', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 10 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    const [morning] = laptop.readRunsElsewhere();
    laptop.goOffline();
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    laptop.goOnline();
    laptop.actor.send({ type: 'runHere', runId: morning?.runId ?? '' });
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({ phase: 'idle', waiting: [], elsewhere: null });
  });
});

describe('starting a run on another device', () => {
  it('pauses Morning on the laptop when Errands starts there, and Morning keeps its 6 min', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 10 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    laptop.start('Errands');
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const during = laptop.read();
    laptop.actor.send({ type: 'runResumed', runId: 'Morning on phone' });
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(during).toMatchObject({ shown: 'Errands', phase: 'running', waiting: ['Morning'] });
    expect(phone.read()).toMatchObject({ phase: 'idle', elsewhere: 'Morning' });
    expect(currentEndsAt - Date.now()).toBe(6 * MINUTE);
  });

  it('continues Morning where the phone was when you start Morning on the laptop', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Make bed', 5 * 60), toTask('Shower', 10 * 60)],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const { phase, steps, currentIndex } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(phase).toBe('running');
    expect(steps[currentIndex]?.taskTitle).toBe('Shower');
    expect(laptop.read().waiting).toEqual([]);
  });

  it('leaves Morning on the phone when no task of Errands plays now', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 10 * 60)],
      Errands: [],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);

    laptop.start('Errands');
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(phone.read()).toMatchObject({ shown: 'Morning', phase: 'running', elsewhere: null });
    expect(laptop.read()).toMatchObject({ phase: 'complete', elsewhere: 'Morning' });
  });
});

describe('the end of a run', () => {
  it('takes "Run here" away from the laptop', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 10 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);

    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({ phase: 'idle', elsewhere: null });
  });

  it('on the laptop also ends the run on the phone, which was offline', async () => {
    const { phone, laptop } = openPhoneAndLaptop({ Morning: [toTask('Shower', 30 * 60)] });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.goOffline();
    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    laptop.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    phone.goOnline();
    await vi.advanceTimersByTimeAsync(0);

    expect(phone.read()).toMatchObject({ phase: 'idle', waiting: [], elsewhere: null });
    expect(laptop.read()).toMatchObject({ phase: 'complete', waiting: [], elsewhere: null });
  });
});
