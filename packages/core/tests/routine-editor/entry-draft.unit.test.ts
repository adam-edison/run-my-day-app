import { describe, expect, it } from 'vitest';

import { toMatchingTasks } from '../../src/routine-editor/entry-draft.helpers';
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
});
