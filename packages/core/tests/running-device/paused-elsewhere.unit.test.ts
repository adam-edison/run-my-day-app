import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run that is paused on another device', () => {
  it('runs on the laptop after "Run here", and Stretch pauses and moves along', async () => {
    const { phone, laptop, server } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 30 * 60)],
      Stretch: [toTask('Hamstrings', 10 * 60)],
    });
    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    const beforeRunHere = laptop.readRunsElsewhere();

    laptop.runHere('Morning');
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(laptop.actor.getSnapshot());

    expect(beforeRunHere).toMatchObject([
      { routineName: 'Stretch', isPaused: false },
      { routineName: 'Morning', isPaused: true },
    ]);
    expect(laptop.read()).toMatchObject({
      shown: 'Morning',
      phase: 'running',
      waiting: ['Stretch'],
    });
    expect(currentEndsAt - Date.now()).toBe(25 * MINUTE);
    expect(phone.read().phase).toBe('idle');
    expect(phone.readRunsElsewhere()).toMatchObject([
      { routineName: 'Morning', isPaused: false },
      { routineName: 'Stretch', isPaused: true },
    ]);
    expect(server.endedRunIds).toEqual([]);
  });

  it('is the only bar on the laptop after Stretch completes on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 30 * 60)],
      Stretch: [toTask('Hamstrings', 5 * 60)],
    });
    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(5 * MINUTE + SECOND);

    expect(laptop.readRunsElsewhere()).toMatchObject([{ routineName: 'Morning', isPaused: true }]);
    expect(phone.read()).toMatchObject({ shown: 'Morning', phase: 'paused' });
  });

  it('stays on the phone when it ended there before the laptop heard of it', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 30 * 60)],
      Stretch: [toTask('Hamstrings', 10 * 60)],
    });
    phone.start('Morning');
    await vi.advanceTimersByTimeAsync(MINUTE);
    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(MINUTE);
    const [, morning] = laptop.readRunsElsewhere();
    phone.actor.send({ type: 'runResumed', runId: morning?.runId ?? '' });
    phone.actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    laptop.actor.send({ type: 'runHere', runId: morning?.runId ?? '' });
    await vi.advanceTimersByTimeAsync(0);

    expect(laptop.read()).toMatchObject({ phase: 'idle', elsewhere: 'Stretch' });
    expect(phone.read()).toMatchObject({ shown: 'Stretch', phase: 'paused' });
  });
});
