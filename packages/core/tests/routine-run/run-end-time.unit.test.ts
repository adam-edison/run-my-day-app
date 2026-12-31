import { afterEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunEndText } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  readEndText,
  startRun,
  startRunWithSettings,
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

  it('moves from 07:50 to 07:56 during a pause of 6 min, and stays 07:56 after it resumes', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T12:30:00.000Z') });
    const dishes = toTask('Dishes', 10 * 60);
    const counters = toTask('Counters', 10 * 60);
    const actor = startRun([dishes, counters], toMarkedDone(dishes));
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused' });
    const atPause = readEndText(actor);
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const afterPause = readEndText(actor);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect([atPause, afterPause, readEndText(actor)]).toEqual(['07:50', '07:56', '07:56']);
    actor.stop();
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
          entryKey: 't',
          routines: [],
          taskId: 't',
          taskTitle: 'Shower',
          completionCount: 0,
          stepId: 's',
          stepTitle: 'Shower',
          estimateSeconds: 600,
          waitForDone: false,
          loopNumber: 1,
          loopCount: 1,
          groups: [],
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-16T12:52:59.000Z'),
      viewEndsAt: Infinity,
      pausedAt: null,
      timeZone: 'America/New_York',
      runId: 'morning-run',
      background: [],
      blockEndsAt: null,
    };

    const text = toRunEndText(state, Date.parse('2026-12-16T12:45:00.000Z'));

    expect(text).toBe('07:52');
  });

  it('counts a step past its countdown as 0 time left, so the end time moves with the clock', () => {
    const state = {
      steps: [
        {
          entryKey: 't1',
          routines: [],
          taskId: 't1',
          taskTitle: 'Pack',
          completionCount: 0,
          stepId: 's1',
          stepTitle: 'Pack',
          estimateSeconds: 300,
          waitForDone: false,
          loopNumber: 1,
          loopCount: 1,
          groups: [],
        },
        {
          entryKey: 't2',
          routines: [],
          taskId: 't2',
          taskTitle: 'Go',
          completionCount: 0,
          stepId: 's2',
          stepTitle: 'Go',
          estimateSeconds: 600,
          waitForDone: false,
          loopNumber: 1,
          loopCount: 1,
          groups: [],
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-16T12:05:00.000Z'),
      viewEndsAt: Infinity,
      pausedAt: null,
      timeZone: 'America/New_York',
      runId: 'morning-run',
      background: [],
      blockEndsAt: null,
    };

    const text = toRunEndText(state, Date.parse('2026-12-16T12:07:00.000Z'));

    expect(text).toBe('07:17');
  });

  it('shows an end time after midnight as the clock time, with no day', () => {
    const state = {
      steps: [
        {
          entryKey: 't',
          routines: [],
          taskId: 't',
          taskTitle: 'Read',
          completionCount: 0,
          stepId: 's',
          stepTitle: 'Read',
          estimateSeconds: 900,
          waitForDone: false,
          loopNumber: 1,
          loopCount: 1,
          groups: [],
        },
      ],
      currentIndex: 0,
      currentEndsAt: Date.parse('2026-12-17T05:05:00.000Z'),
      viewEndsAt: Infinity,
      pausedAt: null,
      timeZone: 'America/New_York',
      runId: 'morning-run',
      background: [],
      blockEndsAt: null,
    };

    const text = toRunEndText(state, Date.parse('2026-12-17T04:50:00.000Z'));

    expect(text).toBe('00:05');
  });
});
