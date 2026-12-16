import { describe, expect, it } from 'vitest';

import {
  refreshEntryDrafts,
  toMatchingRoutines,
  toMatchingTasks,
} from '../../src/routine-editor/entry-draft.helpers';
import { toEntryNames, toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('matching tasks for the add field', () => {
  it('lists the tasks whose titles contain the typed text, ignoring case', () => {
    const tasks = [toTask('Pack gym bag', 300), toTask('Shower', 600), toTask('Gym', 3600)];

    const titles = toMatchingTasks(tasks, ' GYM ').map(task => task.title);

    expect(titles).toEqual(['Pack gym bag', 'Gym']);
  });

  it('lists no tasks while the field is blank', () => {
    const tasks = [toTask('Shower', 600)];

    expect(toMatchingTasks(tasks, '   ')).toEqual([]);
  });

  it('lists at most five matching tasks', () => {
    const tasks = ['Run 1', 'Run 2', 'Run 3', 'Run 4', 'Run 5', 'Run 6'].map(title =>
      toTask(title, 600)
    );

    const titles = toMatchingTasks(tasks, 'run').map(task => task.title);

    expect(titles).toEqual(['Run 1', 'Run 2', 'Run 3', 'Run 4', 'Run 5']);
  });
});

describe('entries after a task is deleted', () => {
  it('removes the deleted task from every routine and keeps the other entries in order', () => {
    const shower = toTask('Shower', 600);
    const packBag = toTask('Pack gym bag', 300);
    const vitamins = toTask('Vitamins', 60);
    const read = toTask('Read', 1200);
    const morning = [shower, packBag, vitamins].map(task => ({ key: task.title, task }));
    const evening = [shower, read].map(task => ({ key: task.title, task }));
    const remainingTasks = [packBag, vitamins, read];

    const morningTitles = toEntryNames(refreshEntryDrafts(morning, remainingTasks, []));
    const eveningTitles = toEntryNames(refreshEntryDrafts(evening, remainingTasks, []));

    expect(morningTitles).toEqual(['Pack gym bag', 'Vitamins']);
    expect(eveningTitles).toEqual(['Read']);
  });
});

describe('matching routines for the add field', () => {
  it('lists the other routines whose names contain the typed text, ignoring case', () => {
    const morning = toRoutine('Morning routine', []);
    const cleaning = toRoutine('Cleaning routine', []);
    const evening = toRoutine('Evening wind-down', []);

    const names = toMatchingRoutines([morning, cleaning, evening], morning.id, 'ROUTINE');

    expect(names.map(routine => routine.name)).toEqual(['Cleaning routine']);
  });

  it('leaves out every routine that contains the open routine, directly or through others', () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const morning = toRoutine('Morning routine', [cleaning]);
    const weekday = toRoutine('Weekday routine', [morning]);
    const evening = toRoutine('Evening routine', []);

    const names = toMatchingRoutines([cleaning, morning, weekday, evening], cleaning.id, 'routine');

    expect(names.map(routine => routine.name)).toEqual(['Evening routine']);
  });
});

describe('entries after a routine changes elsewhere', () => {
  it('takes the inner routine as it is now, and drops an inner routine that is gone', () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const laundry = toRoutine('Laundry routine', []);
    const shower = toTask('Shower', 600);
    const entries = [
      { key: 'a', task: shower },
      { key: 'b', routine: cleaning },
      { key: 'c', routine: laundry },
    ];
    const changedCleaning = { ...cleaning, name: 'Kitchen cleaning' };

    const refreshed = refreshEntryDrafts(entries, [shower], [changedCleaning]);

    expect(toEntryNames(refreshed)).toEqual(['Shower', 'Kitchen cleaning']);
  });
});
