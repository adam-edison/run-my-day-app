import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toPlannedAnnouncements } from '../../src/announcement/run-announcements.helpers';
import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { openRunsByHand, toStepSource, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('announcements of a run that you start by hand', () => {
  it('says each step of a task, and no routine start or complete', async () => {
    const task = toTaskOf('Post office', [
      { title: 'Buy stamps', estimateSeconds: 60 },
      { title: 'Mail the letter', estimateSeconds: 120 },
    ]);
    const { actor, start } = openRunsByHand(task);

    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(0);

    const run = toRoutineRunState(actor.getSnapshot());
    expect(toPlannedAnnouncements(run).map(({ text }) => text)).toEqual([
      'Buy stamps, 1 minute',
      'Mail the letter, 2 minutes',
    ]);
    actor.stop();
  });

  it('says "Resuming" for a task that is partly done', async () => {
    const task = toTaskOf('Post office', [
      { title: 'Buy stamps', status: 'done' },
      { title: 'Mail the letter', estimateSeconds: 120 },
    ]);
    const { actor, start } = openRunsByHand(task);

    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(0);

    const run = toRoutineRunState(actor.getSnapshot());
    expect(toPlannedAnnouncements(run).map(({ text }) => text)).toEqual([
      'Resuming Post office',
      'Mail the letter, 2 minutes',
    ]);
    actor.stop();
  });

  it('says only the start of a step that you start alone', async () => {
    const task = toTaskOf('Post office', [
      { title: 'Buy stamps', status: 'done' },
      { title: 'Mail the letter', estimateSeconds: 120 },
    ]);
    const { actor, start } = openRunsByHand(task);

    start(toStepSource(task, 'Mail the letter'));
    await vi.advanceTimersByTimeAsync(0);

    const run = toRoutineRunState(actor.getSnapshot());
    expect(toPlannedAnnouncements(run).map(({ text }) => text)).toEqual([
      'Mail the letter, 2 minutes',
    ]);
    actor.stop();
  });
});
