import { describe, expect, it } from 'vitest';

import { toRoutineOutline } from '../../src/routine/routine-outline.helpers';
import { toRoutineSummaryText } from '../../src/routine/routine-summary.helpers';
import { toRoutineMembers, toRoutineTaskIds } from '../../src/routine/routine-views.helpers';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import {
  listViewTitles,
  toFilter,
  toRoutineWithViews,
  toSavedRoutine,
  toView,
} from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toNewYorkContext, toTimedTask, toViewTask } from '../_fixtures/task-view/view-tasks';

const context = toNewYorkContext('2026-12-16T15:00:00.000Z');

const inRoutine = { property: 'routine' as const, operator: 'is' as const, value: true };

const notInRoutine = { property: 'routine' as const, operator: 'is' as const, value: false };

describe('tasks that belong to a routine through a task view', () => {
  it('keeps Fix lamp in Loose ends view, which is in Morning routine, and counts it as in a routine', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const fixLamp = toViewTask({ title: 'Fix lamp' });
    const looseEnds = toView('Loose ends view', { filter: toFilter(notInRoutine) });
    const routinesView = toView('In routines', { filter: toFilter(inRoutine) });
    const morning = toSavedRoutine('Morning routine', [makeBed, looseEnds]);

    const titles = listViewTitles([looseEnds, routinesView], {
      tasks: [makeBed, fixLamp],
      routines: [morning],
      context,
    });

    expect(titles).toEqual([['Fix lamp'], ['Fix lamp', 'Make bed']]);
  });

  it('shows only Make bed in First view and Second view, which both ask for tasks in a routine', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const fixLamp = toViewTask({ title: 'Fix lamp' });
    const first = toView('First view', { filter: toFilter(inRoutine) });
    const second = toView('Second view', { filter: toFilter(inRoutine) });
    const morning = toSavedRoutine('Morning routine', [makeBed, first, second]);

    const titles = listViewTitles([first, second], {
      tasks: [makeBed, fixLamp],
      routines: [morning],
      context,
    });

    expect(titles).toEqual([['Make bed'], ['Make bed']]);
  });

  it('gives the same answer in every order of two views that ask for opposite things', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const fixLamp = toViewTask({ title: 'Fix lamp' });
    const members = toView('Members view', { filter: toFilter(inRoutine) });
    const looseEnds = toView('Loose ends view', { filter: toFilter(notInRoutine) });
    const tasks = [makeBed, fixLamp];
    const one = toSavedRoutine('Morning routine', [makeBed, members, looseEnds]);
    const other = toSavedRoutine('Morning routine', [looseEnds, members, makeBed]);

    const titles = listViewTitles([members, looseEnds], { tasks, routines: [one], context });
    const reversedTitles = listViewTitles([looseEnds, members], {
      tasks,
      routines: [other],
      context,
    });

    expect(titles).toEqual([['Fix lamp', 'Make bed'], ['Fix lamp']]);
    expect(reversedTitles).toEqual([['Fix lamp'], ['Fix lamp', 'Make bed']]);
  });

  it('works out each view once when 50 views in a routine ask about each other', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const views = Array.from({ length: 50 }, (_, index) =>
      toView(`View ${index}`, { filter: toFilter(index % 2 === 0 ? inRoutine : notInRoutine) })
    );
    const members = toRoutineMembers([toSavedRoutine('Morning routine', views)], views);
    const asked: string[] = [];

    const taskIds = toRoutineTaskIds(
      members,
      (view, routineTaskIds) => {
        asked.push(view.id);
        const tasks = toTaskViewTasks(view, [makeBed], { ...context, routineTaskIds });
        return tasks.map(task => task.id);
      },
      null
    );

    expect([...taskIds]).toEqual([makeBed.id]);
    expect(asked).toHaveLength(50);
  });

  it('finds the condition inside a nested group', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const fixLamp = toViewTask({ title: 'Fix lamp' });
    const nested = toView('Nested view', {
      filter: { type: 'group', match: 'all', conditions: [toFilter(notInRoutine)] },
    });
    const morning = toSavedRoutine('Morning routine', [makeBed, nested]);

    expect(
      listViewTitles([nested], { tasks: [makeBed, fixLamp], routines: [morning], context })
    ).toEqual([['Fix lamp']]);
  });

  it('counts a task that the limit of the view leaves out', () => {
    const dust = toViewTask({ title: 'Dust' });
    const vacuum = toViewTask({ title: 'Vacuum' });
    const cleaning = toView('Cleaning view', { limit: { unit: 'tasks', count: 1 } });
    const routinesView = toView('In routines', { filter: toFilter(inRoutine) });
    const morning = toSavedRoutine('Morning routine', [cleaning]);

    const [, titles] = listViewTitles([cleaning, routinesView], {
      tasks: [dust, vacuum],
      routines: [morning],
      context,
    });

    expect(titles).toEqual(['Dust', 'Vacuum']);
  });

  it('ignores a view that is in no routine', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const fixLamp = toViewTask({ title: 'Fix lamp' });
    const everything = toView('Everything view');
    const routinesView = toView('In routines', { filter: toFilter(inRoutine) });
    const morning = toSavedRoutine('Morning routine', [makeBed]);

    const [, titles] = listViewTitles([everything, routinesView], {
      tasks: [makeBed, fixLamp],
      routines: [morning],
      context,
    });

    expect(titles).toEqual(['Make bed']);
  });
});

describe('a routine with a task view', () => {
  it('counts the tasks up to the limit in its estimate, without the Done task Mop', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const dust = toViewTask({ title: 'Dust' });
    const mop = toViewTask({ title: 'Mop', status: 'done' });
    const vacuum = toViewTask({ title: 'Vacuum' });
    const wash = toViewTask({ title: 'Wash' });
    const cleaning = toView('Cleaning view', {
      filter: toFilter({ property: 'title', operator: 'isNot', value: 'Make bed' }),
      limit: { unit: 'tasks', count: 2 },
    });
    const tasks = [makeBed, dust, mop, vacuum, wash];
    const morning = toRoutineWithViews('Morning routine', [makeBed, cleaning], { tasks, context });

    expect(toRoutineSummaryText(morning.entries)).toBe('3 tasks, 3 steps, 15 min');
  });

  it('counts Dust of today with a limit of 15 minutes, and not Vacuum, which is due the next day', () => {
    const later = { date: '2026-12-17', time: null, isOptional: false };
    const vacuum = { ...toTimedTask('Vacuum', 5), due: later };
    const dust = toTimedTask('Dust', 10);
    const cleaning = toView('Cleaning view', { limit: { unit: 'minutes', count: 15 } });
    const tasks = [dust, vacuum];
    const morning = toRoutineWithViews('Morning routine', [cleaning], { tasks, context });

    const lines = toRoutineOutline(morning, { kind: 'routine', id: morning.id });

    expect(toRoutineSummaryText(morning.entries)).toBe('1 task, 1 step, 10 min');
    expect(lines.filter(line => line.kind === 'task').map(line => line.name)).toEqual(['Dust']);
  });

  it('takes at most the 60 minutes of the limit, although Write report takes 100 minutes', () => {
    const write = toStepTask('Write report', [
      ['Outline', 25],
      ['Draft', 25],
      ['Revise', 25],
      ['Send', 25],
    ]);
    const deepWork = toView('Deep work view', { limit: { unit: 'minutes', count: 60 } });
    const work = toRoutineWithViews('Work routine', [deepWork], { tasks: [write], context });

    expect(toRoutineSummaryText(work.entries)).toBe('1 task, 4 steps, 1 h');
  });

  it('takes the 10 minutes of the limit for Clean dishwasher, also with Run the cleaner of 15 minutes', () => {
    const dishwasher = toStepTask('Clean dishwasher', [
      ['Empty filter', 5],
      ['Run the cleaner', 15],
      ['Wipe door', 3],
    ]);
    const care = toView('Kitchen care view', { limit: { unit: 'minutes', count: 10 } });
    const morning = toRoutineWithViews('Morning routine', [care], { tasks: [dishwasher], context });

    expect(toRoutineSummaryText(morning.entries)).toBe('1 task, 3 steps, 10 min');
  });

  it('shows the view in its outline with its tasks one level deeper', () => {
    const makeBed = toViewTask({ title: 'Make bed' });
    const dust = toViewTask({ title: 'Dust' });
    const cleaning = toView('Cleaning view', {
      filter: toFilter({ property: 'title', operator: 'is', value: 'Dust' }),
    });
    const tasks = [makeBed, dust];
    const morning = toRoutineWithViews('Morning routine', [makeBed, cleaning], { tasks, context });

    const lines = toRoutineOutline(morning, { kind: 'routine', id: morning.id });

    expect(lines.map(({ kind, name, depth }) => [kind, name, depth])).toEqual([
      ['routine', 'Morning routine', 0],
      ['task', 'Make bed', 1],
      ['step', 'Make bed', 2],
      ['view', 'Cleaning view', 1],
      ['task', 'Dust', 2],
      ['step', 'Dust', 3],
    ]);
  });
});
