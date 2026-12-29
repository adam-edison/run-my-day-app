import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startLoggedRun, toRecordedName, toRunLines } from '../_fixtures/routine-run/logged-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T08:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a routine inside a routine', () => {
  it('starts Cleaning routine at 08:05 with Wipe counter, and completes it at 08:15 with Sweep floor', async () => {
    const cleaning = toRoutine('Cleaning routine', [
      toTask('Wipe counter', 5 * 60),
      toTask('Sweep floor', 5 * 60),
    ]);
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 5 * 60),
      cleaning,
      toTask('Shower', 10 * 60),
    ]);
    const { actor, runLogApi } = startLoggedRun(morning);

    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    const duringMakeBed = toRunLines(runLogApi);
    await vi.advanceTimersByTimeAsync(MINUTE);
    const duringWipeCounter = toRunLines(runLogApi);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    expect(duringMakeBed).toEqual(['08:00 Morning routine started']);
    expect(duringWipeCounter).toEqual([
      '08:00 Morning routine started',
      '08:05 Cleaning routine started',
    ]);
    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:05 Cleaning routine started',
      '08:15 Cleaning routine complete',
      '08:25 Morning routine complete',
    ]);
    expect(runLogApi.recordRunStart.mock.calls[1]?.[0]).toMatchObject({ routineId: cleaning.id });
    actor.stop();
  });

  it('ends each run with its own done steps, and leaves out a skipped step', async () => {
    const dishes = toRoutine('Dishes routine', [toTask('Load dishwasher', 60)]);
    const cleaning = toRoutine('Cleaning routine', [
      toTask('Wipe counter', 60),
      dishes,
      toTask('Sweep floor', 60),
    ]);
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 60),
      cleaning,
      toTask('Shower', 60),
    ]);
    const { actor, runLogApi } = startLoggedRun(morning);

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'taskSkipped' });
    await vi.advanceTimersByTimeAsync(0);
    const ends = runLogApi.recordRunEnd.mock.calls.map(([record]) => [
      toRecordedName(record),
      record.doneStepCount,
    ]);

    expect(ends).toEqual([
      ['Dishes routine', 1],
      ['Cleaning routine', 2],
    ]);
    actor.stop();
  });

  it('records no run of Cleaning routine when Morning routine stops during Make bed', async () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 60)]);
    const morning = toRoutine('Morning routine', [toTask('Make bed', 5 * 60), cleaning]);
    const { actor, runLogApi } = startLoggedRun(morning);
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:01 Morning routine incomplete',
    ]);
    actor.stop();
  });

  it('ends both runs as incomplete when Morning routine stops during Wipe counter', async () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]);
    const morning = toRoutine('Morning routine', [toTask('Make bed', 5 * 60), cleaning]);
    const { actor, runLogApi } = startLoggedRun(morning);
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:05 Cleaning routine started',
      '08:07 Cleaning routine incomplete',
      '08:07 Morning routine incomplete',
    ]);
    actor.stop();
  });

  it('completes the run of Cleaning routine when its only task is skipped, and starts Shower', async () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]);
    const morning = toRoutine('Morning routine', [cleaning, toTask('Shower', 5 * 60)]);
    const { actor, runLogApi } = startLoggedRun(morning);
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'taskSkipped' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Shower');
    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Cleaning routine started',
      '08:01 Cleaning routine complete',
    ]);
    actor.stop();
  });

  it('records no run of Cleaning routine when none of its tasks is due', async () => {
    const mop = {
      ...toTask('Mop', 60),
      due: { date: '2026-12-20', time: null, isOptional: false },
    };
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 60),
      toRoutine('Cleaning routine', [mop]),
    ]);
    const { actor, runLogApi } = startLoggedRun(morning);

    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:01 Morning routine complete',
    ]);
    actor.stop();
  });

  it('starts the first inner run with the outer run, starts the next one when it ends, and ends the last one with the outer run', async () => {
    const morning = toRoutine('Morning routine', [
      toRoutine('Cleaning routine', [toTask('Wipe counter', 60)]),
      toRoutine('Stretch routine', [toTask('Hamstrings', 60)]),
    ]);
    const { actor, runLogApi } = startLoggedRun(morning);

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Cleaning routine started',
      '08:01 Cleaning routine complete',
      '08:01 Stretch routine started',
      '08:02 Stretch routine complete',
      '08:02 Morning routine complete',
    ]);
    actor.stop();
  });

  it('gives Cleaning routine two runs when Morning routine holds it twice', async () => {
    const cleaning = toRoutine('Cleaning routine', [
      {
        ...toTask('Wipe counter', 60),
        due: { date: '2026-12-09', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'never' },
        },
      },
    ]);
    const { actor, runLogApi } = startLoggedRun(toRoutine('Morning routine', [cleaning, cleaning]));

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Cleaning routine started',
      '08:01 Cleaning routine complete',
      '08:01 Cleaning routine started',
      '08:02 Cleaning routine complete',
      '08:02 Morning routine complete',
    ]);
    actor.stop();
  });
});
