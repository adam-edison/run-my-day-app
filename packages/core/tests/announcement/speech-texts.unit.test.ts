import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRunnableTexts, toSpeechTexts } from '../../src/announcement/announcement';
import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toSavedRoutine, toTextsByTask } from '../_fixtures/announcement/runnable-items';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the order in which speech is prepared', () => {
  it('takes what is left of the current run first, then the routines, then the other tasks, each text once', async () => {
    const chores = toTaskWithSteps('Chores', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Counters', estimateSeconds: 60, waitForDone: true },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const rent = toTaskWithSteps('Pay rent', [{ title: 'Pay', estimateSeconds: 300 }]);
    const shower = toTaskWithSteps('Shower', [{ title: 'Wash', estimateSeconds: 600 }]);
    const cleaning = toRoutine('Cleaning', [chores]);
    const { actor } = await startAnnouncedRun(cleaning, {});
    await vi.advanceTimersByTimeAsync(MINUTE);
    const run = toRoutineRunState(actor.getSnapshot());

    const runnableTexts = toRunnableTexts({
      routines: [toSavedRoutine('Morning', [shower]), toSavedRoutine('Cleaning', [chores])],
      textsByTask: toTextsByTask([rent, shower, chores]),
    });
    const texts = toSpeechTexts(run, runnableTexts);

    expect(texts).toEqual([
      'Counters, 1 minute',
      'Floor, 1 minute',
      'Cleaning complete',
      'Morning',
      'Wash, 10 minutes',
      'Resuming Shower',
      'Morning complete',
      'Cleaning',
      'Dishes, 1 minute',
      'Resuming Chores',
      'Pay, 5 minutes',
      'Resuming Pay rent',
    ]);
    actor.stop();
  });

  it('leaves out archived routines, tasks that cannot run, and announcements that are off', () => {
    const quiet = {
      ...toTaskWithSteps('Quiet', [
        { title: 'Read', estimateSeconds: 60, announcesStart: false },
        { title: 'Write', estimateSeconds: 60 },
      ]),
      announcesResuming: false,
    };
    const canceled = {
      ...toTaskWithSteps('Old', [{ title: 'Old', estimateSeconds: 60 }]),
      status: 'canceled' as const,
    };
    const evening = { ...toSavedRoutine('Evening', [quiet]), announcesStart: false };
    const archived = { ...toSavedRoutine('Old routine', []), isArchived: true };

    const texts = toRunnableTexts({
      routines: [evening, archived],
      textsByTask: toTextsByTask([quiet, canceled]),
    });

    expect(texts).toEqual(['Write, 1 minute', 'Evening complete']);
  });
});
