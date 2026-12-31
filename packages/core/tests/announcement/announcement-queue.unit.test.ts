import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('announcements that wait for each other', () => {
  it('says "Make bed" half a second after "Morning routine" ends', async () => {
    const makeBed = toTaskWithSteps('Make bed', [{ title: 'Make bed', estimateSeconds: 60 }]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Morning routine', [makeBed]), {
      'Morning routine': 1.5,
      'Make bed': 1,
    });

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayed()).toEqual(['07:00:00 Morning routine', '07:00:02 Make bed']);
    actor.stop();
  });

  it('says each one after the one before it, also when its step is already over', async () => {
    const circuit = toTaskWithSteps('Circuit', [
      { title: 'Breathe in', estimateSeconds: 2 },
      { title: 'Breathe out', estimateSeconds: 2 },
      { title: 'Rest', estimateSeconds: 60 },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Workout', [circuit]), {
      Workout: 3,
      'Breathe in': 3,
      'Breathe out': 3,
      Rest: 3,
    });

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Workout',
      '07:00:03 Breathe in',
      '07:00:07 Breathe out',
      '07:00:10 Rest',
    ]);
    actor.stop();
  });
});

describe('speech that is not ready', () => {
  it('plays the default sound in place of "Dishes", and nothing when the speech is ready 3 seconds later', async () => {
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const routine = { ...toRoutine('Cleaning', [dishes]), announcesStart: false };
    const { actor, listener } = await startAnnouncedRun(routine, {});

    await vi.advanceTimersByTimeAsync(3 * SECOND);
    listener.addSpeech('Dishes', 2);
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(listener.readPlayed()).toEqual(['07:00:00 default sound']);
    actor.stop();
  });

  it('plays one sound for each of two missing announcements, and says a later one that is ready in time', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {});

    await vi.advanceTimersByTimeAsync(30 * SECOND);
    listener.addSpeech('Floor', 2);
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 default sound',
      '07:00:01 default sound',
      '07:01:00 Floor',
    ]);
    actor.stop();
  });
});

describe('announcements around a pause', () => {
  it('says "Morning routine" again from its beginning when you resume, then "Shower"', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 600 }]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Morning routine', [shower]), {
      'Morning routine': 2,
      Shower: 2,
      'Morning routine complete': 2,
    });

    await vi.advanceTimersByTimeAsync(SECOND);
    const playedBefore = listener.readPlayed();
    actor.send({ type: 'paused' });
    const plannedDuring = listener.readPlanned();
    await vi.advanceTimersByTimeAsync(5 * MINUTE - SECOND);
    actor.send({ type: 'resumed' });

    expect(playedBefore).toEqual(['07:00:00 Morning routine']);
    expect(plannedDuring).toEqual(['waits: Morning routine', 'waits: Shower']);
    expect(listener.readPlanned()).toEqual([
      '07:05:00 Morning routine',
      '07:05:02 Shower',
      '07:14:59 Morning routine complete',
    ]);
    actor.stop();
  });

  it('does not repeat a sentence that ended before the pause, and moves the next one to after a timed pause', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 60, waitForDone: true },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 1,
      Dishes: 3,
      Floor: 1,
    });

    await vi.advanceTimersByTimeAsync(2 * SECOND);
    actor.send({ type: 'paused', lengthSeconds: 300 });
    const plannedDuring = listener.readPlanned();
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    expect(plannedDuring).toEqual(['07:00:00 Cleaning', '07:05:02 Dishes', '07:06:00 Floor']);
    expect(listener.readPlayed()).toEqual(plannedDuring);
    actor.stop();
  });

  it('says only the next step when you confirm done during the pause', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 60, waitForDone: true },
    ]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 2,
      Dishes: 2,
      Floor: 2,
    });

    await vi.advanceTimersByTimeAsync(SECOND);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'doneConfirmed' });

    expect(listener.readPlanned()).toEqual(['07:01:01 Floor']);
    actor.stop();
  });

  it('says only the end of the routine when you skip the last step during a timed pause', async () => {
    const chores = toTaskWithSteps('Chores', [{ title: 'Dishes', estimateSeconds: 60 }]);
    const { actor, listener } = await startAnnouncedRun(toRoutine('Cleaning', [chores]), {
      Cleaning: 2,
      Dishes: 2,
      'Cleaning complete': 2,
    });

    await vi.advanceTimersByTimeAsync(SECOND);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'stepSkipped' });

    expect(listener.readPlanned()).toEqual(['07:01:01 Cleaning complete']);
    actor.stop();
  });
});
