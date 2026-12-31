import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readHistory, toLoggedEvents } from '../_fixtures/history-screen/played-history';
import {
  openRunAt,
  playUntil,
  startByHand,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { toStepSource } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run in History that ends a background step of an earlier run', () => {
  it('has the name and the start of the task that you started', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const vacuum = toStepTask('Vacuum', [['Vacuum', 60]]);
    const tidy = toStepTask('Tidy', [
      ['Wipe', 20],
      ['Sweep', 5],
    ]);
    const { actor, runLogApi } = await openRunAt('10:00', {
      Housework: [laundry, vacuum],
      Errands: [tidy],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:02');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('10:03');
    await startByHand(actor, { type: 'task', id: tidy.id });
    await playUntil('10:40');

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [laundry, vacuum, tidy],
      pressed: ['Tidy', 'Laundry'],
    });

    expect(rows.slice(0, 5)).toEqual([
      '10:03 Tidy: Complete, 40 min',
      '  Laundry: 10 min',
      '    Wash: 10 min',
      '  Wipe: 20 min',
      '  Laundry: 5 min',
    ]);
    expect(rows).toContain('  Sweep: 5 min');
    actor.stop();
  });

  it('starts when the task returns alone, and not when its background step started', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const vacuum = toStepTask('Vacuum', [['Vacuum', 60]]);
    const { actor, runLogApi } = await openRunAt('10:00', { Housework: [laundry, vacuum] });
    await startRoutine(actor, 'Housework');
    await playUntil('10:02');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('10:16');

    const rows = readHistory({ events: toLoggedEvents(runLogApi), tasks: [laundry, vacuum] });

    expect(rows).toEqual(['10:10 Housework: Complete, 15 min', '10:00 Housework: Stopped, 2 min']);
    actor.stop();
  });
});

describe('a run in History that had nothing to play', () => {
  it('has no row when you start a step of a task that is in the background', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const vacuum = toStepTask('Vacuum', [['Vacuum', 60]]);
    const { actor, runLogApi } = await openRunAt('10:00', { Housework: [laundry, vacuum] });
    await startRoutine(actor, 'Housework');
    await playUntil('10:01');

    await startByHand(actor, toStepSource(laundry, 'Fold'));
    await playUntil('10:02');

    const rows = readHistory({ events: toLoggedEvents(runLogApi), tasks: [laundry, vacuum] });

    expect(rows).toEqual(['10:00 Housework: In progress']);
    actor.stop();
  });
});
