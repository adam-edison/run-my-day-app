import { describe, expect, it } from 'vitest';

import {
  refreshEntryDrafts,
  toMatchingEntries,
} from '../../src/routine-editor/entry-draft.helpers';
import { toEntryNames, toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('matching tasks and routines for the add field', () => {
  it('lists the tasks whose titles contain the typed text, ignoring case', () => {
    const tasks = [toTask('Pack gym bag', 300), toTask('Shower', 600), toTask('Gym', 3600)];

    const matches = toMatchingEntries({ tasks, routines: [], views: [], text: ' GYM ' });

    expect(toEntryNames(matches)).toEqual(['Pack gym bag', 'Gym']);
  });

  it('leaves out the archived task "Old gym plan" and the archived routine "Gym routine"', () => {
    const tasks = [
      toTask('Pack gym bag', 300),
      { ...toTask('Old gym plan', 300), status: 'archived' as const },
    ];
    const routines = [
      { ...toRoutine('Gym routine', []), isArchived: true },
      toRoutine('Gym warm-up', []),
    ];

    const matches = toMatchingEntries({ tasks, routines, views: [], text: 'gym' });

    expect(toEntryNames(matches)).toEqual(['Pack gym bag', 'Gym warm-up']);
  });

  it('lists every task and routine while the field is blank, including Done and Canceled tasks', () => {
    const tasks = [
      toTask('Shower', 600),
      { ...toTask('Pay rent', 300), status: 'done' as const },
      { ...toTask('Fix bike', 900), status: 'canceled' as const },
    ];
    const routines = [toRoutine('Fresh start', [])];

    const matches = toMatchingEntries({ tasks, routines, views: [], text: '   ' });

    expect(toEntryNames(matches)).toEqual(['Shower', 'Pay rent', 'Fix bike', 'Fresh start']);
  });

  it('lists every matching task before the matching routines, with no limit', () => {
    const tasks = ['Run 1', 'Run 2', 'Run 3', 'Run 4'].map(title => toTask(title, 600));
    const routines = [toRoutine('Run routine A', []), toRoutine('Run routine B', [])];

    const matches = toMatchingEntries({ tasks, routines, views: [], text: 'run' });

    expect(toEntryNames(matches)).toEqual([
      'Run 1',
      'Run 2',
      'Run 3',
      'Run 4',
      'Run routine A',
      'Run routine B',
    ]);
  });

  it('lists the open routine and the routines that contain it, so the add shows why it is refused', () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const morning = toRoutine('Morning routine', [cleaning]);
    const evening = toRoutine('Evening routine', []);
    const routines = [cleaning, morning, evening];

    const matches = toMatchingEntries({ tasks: [], routines, views: [], text: 'routine' });

    expect(toEntryNames(matches)).toEqual([
      'Cleaning routine',
      'Morning routine',
      'Evening routine',
    ]);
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
    const remaining = { tasks: [packBag, vitamins, read], routines: [], views: [] };

    const morningTitles = toEntryNames(refreshEntryDrafts(morning, remaining));
    const eveningTitles = toEntryNames(refreshEntryDrafts(evening, remaining));

    expect(morningTitles).toEqual(['Pack gym bag', 'Vitamins']);
    expect(eveningTitles).toEqual(['Read']);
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

    const refreshed = refreshEntryDrafts(entries, {
      tasks: [shower],
      routines: [changedCleaning],
      views: [],
    });

    expect(toEntryNames(refreshed)).toEqual(['Shower', 'Kitchen cleaning']);
  });
});
