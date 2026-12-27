import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openRunList, readRunList } from '../_fixtures/routine-run/run-list';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a routine that cannot start while another one runs', () => {
  it('keeps Housework running when Errands has nothing to play', async () => {
    const { actor } = openRunList({ Housework: [toTask('Vacuum', 60 * 60)], Errands: [] });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'running',
      waiting: [],
      message: { type: 'nothingPlays', routineName: 'Errands' },
    });
    actor.stop();
  });

  it('keeps Housework running when the other routine does not exist', async () => {
    const { actor } = openRunList({ Housework: [toTask('Vacuum', 60 * 60)] });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Deleted routine', runId: 'deleted-run' });
    await vi.advanceTimersByTimeAsync(0);
    const refused = readRunList(actor);
    actor.send({ type: 'messageClosed' });

    expect(refused).toEqual({
      shown: 'Housework',
      phase: 'running',
      waiting: [],
      message: { type: 'notFound' },
    });
    expect(readRunList(actor).message).toBeNull();
    actor.stop();
  });

  it('keeps Housework running when Errands cannot be loaded', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: 'unreachable',
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runRequested', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'running',
      waiting: [],
      message: { type: 'loadFailed' },
    });
    actor.stop();
  });

  it('starts and switches nothing when the address of another run is opened', async () => {
    const { actor } = openRunList({
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    });
    actor.send({ type: 'runRequested', routineId: 'Housework', runId: 'housework-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'runOpened', routineId: 'Errands', runId: 'errands-run' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(actor)).toEqual({
      shown: 'Housework',
      phase: 'running',
      waiting: [],
      message: null,
    });
    actor.stop();
  });
});
