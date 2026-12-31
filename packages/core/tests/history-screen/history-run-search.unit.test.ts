import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import {
  createHistoryScreenMachine,
  emptyHistoryLists,
} from '../../src/history-screen/history-screen';
import { playEvening } from '../_fixtures/history-screen/evening-run';
import { readHistory } from '../_fixtures/history-screen/played-history';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the search of History inside a run', () => {
  it('opens the run at the matching step, with only the rows around it and their full times', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'rest' })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Workout: 4 min',
      '    Legs 1 of 2: 2 min',
      '      Rest: 1 min',
      '    Legs 2 of 2: 2 min',
      '      Rest: 1 min',
    ]);
  });

  it('finds the skipped step by the word "skipped"', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'SKIPPED' })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Workout: 4 min',
      '    Stretch: Skipped',
    ]);
  });

  it('keeps everything inside a group, a task, or an inner routine that matches by its own name', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'legs 2' })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Workout: 4 min',
      '    Legs 2 of 2: 2 min',
      '      Squats: 1 min',
      '      Rest: 1 min',
    ]);
    expect(readHistory({ ...history, search: 'cleaning', pressed: ['Cleaning'] })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Cleaning: 5 min',
      '    Counters: 5 min',
    ]);
  });

  it('shows a run that matches only by its own name closed, with everything inside', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'evening' })).toEqual([
      '10:00 Evening: Complete, 9 min',
    ]);
    expect(readHistory({ ...history, search: 'evening', pressed: ['Evening'] })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Workout: 4 min',
      '  Cleaning: 5 min',
    ]);
  });

  it('opens the run at a task that matches, and keeps everything inside the task', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'workout', pressed: ['Workout'] })).toEqual([
      '10:00 Evening: Complete, 9 min',
      '  Workout: 4 min',
      '    Legs 1 of 2: 2 min',
      '      Squats: 1 min',
      '      Rest: 1 min',
      '    Legs 2 of 2: 2 min',
      '      Squats: 1 min',
      '      Rest: 1 min',
      '    Stretch: Skipped',
    ]);
  });

  it('shows nothing for text that nothing has', async () => {
    const history = await playEvening();

    expect(readHistory({ ...history, search: 'swimming' })).toEqual([]);
  });
});

describe('the rows that you press in History', () => {
  it('stay open after a search, while each new search starts with its own rows', async () => {
    const apis = {
      historyApi: { listActivityLog: async () => [] },
      taskApi: { listTasks: async () => [] },
      routineApi: { listRoutines: async () => [] },
      dayAndTimeApi: { listDayAndTimeHistory: async () => [] },
    };
    const actor = createActor(createHistoryScreenMachine(apis, emptyHistoryLists));
    actor.start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'rowPressed', id: 'evening' });
    actor.send({ type: 'rowPressed', id: 'morning' });
    actor.send({ type: 'rowPressed', id: 'morning' });
    actor.send({ type: 'searched', search: 'rest' });
    actor.send({ type: 'rowPressed', id: 'evening/0' });
    const inSearch = actor.getSnapshot().context;
    actor.send({ type: 'searched', search: 'rest day' });
    const inNextSearch = actor.getSnapshot().context;

    expect([inSearch.pressedIds, inSearch.pressedIdsInSearch]).toEqual([
      ['evening'],
      ['evening/0'],
    ]);
    expect([inNextSearch.pressedIds, inNextSearch.pressedIdsInSearch]).toEqual([['evening'], []]);
    actor.stop();
  });
});
