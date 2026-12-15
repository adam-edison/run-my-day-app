import { describe, expect, it } from 'vitest';

import { refreshEntryDrafts, toMatchingTasks } from '../../src/routine-editor/entry-draft.helpers';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';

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

    const morningTitles = refreshEntryDrafts(morning, remainingTasks).map(({ task }) => task.title);
    const eveningTitles = refreshEntryDrafts(evening, remainingTasks).map(({ task }) => task.title);

    expect(morningTitles).toEqual(['Pack gym bag', 'Vitamins']);
    expect(eveningTitles).toEqual(['Read']);
  });
});
