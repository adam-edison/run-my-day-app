import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listGoingStepRuns } from '../../src/routine-run/routine-run';
import { readHistory, toLoggedEvents } from '../_fixtures/history-screen/played-history';
import { toTabataSets } from '../_fixtures/history-screen/tabata-sets';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { openRunsByHand, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('how a run in History ended', () => {
  it('shows a stop during an inner routine in one row', async () => {
    const cleaning = toRoutine('Cleaning', [toStepTask('Counters', [['Wipe', 5]])]);
    const { actor, runLogApi } = await openRunAt('10:00', { Evening: [cleaning] });
    await startRoutine(actor, 'Evening');
    await playUntil('10:02');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('10:03');

    const rows = readHistory({ events: toLoggedEvents(runLogApi), pressed: ['Evening'] });

    expect(rows).toEqual(['10:00 Evening: Stopped, 2 min', '  Cleaning: 2 min']);
    actor.stop();
  });

  it('says Skipped at a skipped task and all its rows, and Complete at the run', async () => {
    const tabata = toTabataSets();
    const read = toStepTask('Read', [['Read', 10]]);
    const { actor, runLogApi } = await openRunAt('10:00', { Evening: [tabata, read] });
    await startRoutine(actor, 'Evening');
    actor.send({ type: 'taskSkipped' });
    await playUntil('10:10');

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [tabata, read],
      pressed: ['Evening', 'Tabata'],
    });

    expect(rows).toEqual([
      '10:00 Evening: Complete, 10 min',
      '  Tabata: Skipped',
      '    Set 1 of 3: Skipped',
      '      Round 1 of 2: Skipped',
      '        Work: Skipped',
      '        Rest: Skipped',
      '      Set break: Skipped',
      '  Read: 10 min',
    ]);
    actor.stop();
  });

  it('shows no time for a run in which you skipped everything', async () => {
    const read = toTaskOf('Read', [{ title: 'Read' }]);
    const { actor, runLogApi, start } = openRunsByHand(read);
    start({ type: 'task', id: read.id });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'taskSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    const rows = readHistory({ events: toLoggedEvents(runLogApi), tasks: [read] });

    expect(rows).toEqual(['10:00 Read: Complete']);
    actor.stop();
  });

  it('begins the next run of a stopped task at the round of the stop', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(12_000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(48_000);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(6000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [tabata],
      pressed: ['Tabata'],
    });

    expect(rows).toEqual([
      '10:01 Tabata: Stopped, 6 s',
      '  Set 1 of 3: 6 s',
      '    Round 2 of 2: 6 s',
      '      Work: 5 s',
      '      Rest: Stopped at 1 s',
      '10:00 Tabata: Stopped, 12 s',
    ]);
    actor.stop();
  });

  it('says In progress while the run goes, and opens to the steps completed so far', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(7000);

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [tabata],
      goingStepRuns: listGoingStepRuns(actor.getSnapshot()),
      pressed: ['Tabata'],
    });

    expect(rows).toEqual([
      '10:00 Tabata: In progress',
      '  Set 1 of 3: 5 s',
      '    Round 1 of 2: 5 s',
      '      Work: 5 s',
    ]);
    actor.stop();
  });
});
