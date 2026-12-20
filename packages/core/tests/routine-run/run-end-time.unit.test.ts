import { afterEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunEndText } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  startRun,
  startRunWithSettings,
  toInterruptedTask,
  toMarkedDone,
} from '../_fixtures/routine-run/routine-run';

const MINUTE = 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

describe('the end time of a run', () => {
  it('ends 07:50, then 07:48 after Make bed is done 2 min early, and still 07:48 when Shower runs out', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T12:30:00.000Z') });
    const makeBed = toTask('Make bed', 5 * 60);
    const shower = toTask('Shower', 10 * 60);
    const dress = toTask('Dress', 5 * 60);
    const actor = startRun([makeBed, shower, dress], toMarkedDone(makeBed));
    await vi.advanceTimersByTimeAsync(0);
    const atStart = toRunEndText(toRoutineRunState(actor.getSnapshot()), Date.now());

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const afterDone = toRunEndText(toRoutineRunState(actor.getSnapshot()), Date.now());

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());
    const afterShower = toRunEndText(state, Date.now());

    expect([atStart, afterDone, afterShower]).toEqual(['07:50', '07:48', '07:48']);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Dress');
    actor.stop();
  });

  it('ends 2 min from now for a step of 5 min resumed at 3 min, and 7 min from now with a 5 min step after it', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
    const packGymBag = toInterruptedTask(toTask('Pack gym bag', 5 * 60), 3 * 60);
    const vitamins = toTask('Vitamins', 5 * 60);
    const alone = startRun([packGymBag], toMarkedDone(packGymBag));
    const withVitamins = startRun([packGymBag, vitamins], toMarkedDone(packGymBag));
    await vi.advanceTimersByTimeAsync(0);

    const aloneText = toRunEndText(toRoutineRunState(alone.getSnapshot()), Date.now());
    const withVitaminsState = toRoutineRunState(withVitamins.getSnapshot());

    expect(aloneText).toBe('07:02');
    expect(toRunEndText(withVitaminsState, Date.now())).toBe('07:07');
    alone.stop();
    withVitamins.stop();
  });

  it('shows the time in the stored time zone, not the device time zone', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T12:30:00.000Z') });
    const makeBed = toTask('Make bed', 5 * 60);
    const actor = startRunWithSettings(
      [makeBed],
      [
        {
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          timeZoneMode: 'fixed',
          dayStartsAt: '04:00',
          timeZone: 'America/Los_Angeles',
          firstDayOfWeek: 'monday',
        },
      ]
    );
    await vi.advanceTimersByTimeAsync(0);

    const text = toRunEndText(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect(text).toBe('04:35');
    actor.stop();
  });

  it('shows the minute the clock reads at the end, so 07:52:59 reads 07:52', () => {
    const state = {
      steps: [
        {
          taskId: 't',
          taskTitle: 'Shower',
          stepId: 's',
          stepTitle: 'Shower',
          estimateSeconds: 600,
          elapsedSeconds: 0,
          waitForDone: false,
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-16T12:52:59.000Z'),
      timeZone: 'America/New_York',
    };

    const text = toRunEndText(state, Date.parse('2026-12-16T12:45:00.000Z'));

    expect(text).toBe('07:52');
  });

  it('counts a step past its countdown as 0 time left, so the end time moves with the clock', () => {
    const state = {
      steps: [
        {
          taskId: 't1',
          taskTitle: 'Pack',
          stepId: 's1',
          stepTitle: 'Pack',
          estimateSeconds: 300,
          elapsedSeconds: 0,
          waitForDone: false,
        },
        {
          taskId: 't2',
          taskTitle: 'Go',
          stepId: 's2',
          stepTitle: 'Go',
          estimateSeconds: 600,
          elapsedSeconds: 0,
          waitForDone: false,
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-16T12:05:00.000Z'),
      timeZone: 'America/New_York',
    };

    const text = toRunEndText(state, Date.parse('2026-12-16T12:07:00.000Z'));

    expect(text).toBe('07:17');
  });

  it('shows an end time after midnight as the clock time, with no day', () => {
    const state = {
      steps: [
        {
          taskId: 't',
          taskTitle: 'Read',
          stepId: 's',
          stepTitle: 'Read',
          estimateSeconds: 900,
          elapsedSeconds: 0,
          waitForDone: false,
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-17T05:05:00.000Z'),
      timeZone: 'America/New_York',
    };

    const text = toRunEndText(state, Date.parse('2026-12-17T04:50:00.000Z'));

    expect(text).toBe('00:05');
  });
});
