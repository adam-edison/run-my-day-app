import { describe, expect, it } from 'vitest';

import { toRunOutline } from '../../src/routine-run/routine-run';
import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import { toRows, toTabata } from '../_fixtures/routine-run/tabata';

const now = '2026-12-16T12:00:00.000Z';

describe('the outline of a run', () => {
  it('opens only the routine, the task, and the group around "Rest" of round 3, and counts the steps of the others', () => {
    const circuit = toRoutine('Circuit', [toTabata(8, { work: 3, rest: 2 })]);
    const breakfast = toTask('Breakfast', 600);
    const entries = [
      { id: 'circuit', routine: circuit },
      { id: 'breakfast', task: breakfast },
    ];
    const routine = { ...toRoutine('Morning routine', []), entries };
    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    const lines = toRunOutline(
      { steps, currentIndex: 0, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set()
    );

    expect(lines.map(line => [line.depth, line.name, line.detail, line.phase, line.fold])).toEqual([
      [0, 'Circuit', '3 steps', 'left', 'keptOpen'],
      [1, 'Tabata', '3 steps', 'left', 'keptOpen'],
      [2, 'Round', '3 of 8', 'left', 'keptOpen'],
      [3, 'Work', '', 'done', 'none'],
      [3, 'Rest', '', 'current', 'none'],
      [2, 'Set break', '', 'left', 'none'],
      [0, 'Breakfast', '1 step', 'left', 'closed'],
    ]);
    expect(lines.find(line => line.name === 'Round')?.estimateSeconds).toBe(240);
  });

  it('opens a task and its group that you press, and keeps the rest closed', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const routine = toRoutine('Morning routine', [toTask('Shower', 60), tabata]);
    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;
    const closed = toRunOutline(
      { steps, currentIndex: 0, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set()
    );
    const taskKey = closed.find(line => line.name === 'Tabata')?.key ?? '';

    const withTask = toRunOutline(
      { steps, currentIndex: 0, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set([taskKey])
    );
    const groupKey = withTask.find(line => line.name === 'Round')?.key ?? '';
    const withGroup = toRunOutline(
      { steps, currentIndex: 0, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set([taskKey, groupKey])
    );

    expect(toRows(closed).slice(2)).toEqual([['Tabata', '3 steps', 'closed']]);
    expect(toRows(withTask).slice(2)).toEqual([
      ['Tabata', '3 steps', 'open'],
      ['Round', '8 loops', 'closed'],
      ['Set break', '', 'none'],
    ]);
    expect(toRows(withGroup).slice(3)).toEqual([
      ['Round', '8 loops', 'open'],
      ['Work', '', 'none'],
      ['Rest', '', 'none'],
      ['Set break', '', 'none'],
    ]);
  });

  it('opens a later group in the task of the current step, closes it when you press it, and closes the task that is over', () => {
    const tabata = toTabata(8, { work: 0, rest: 0 });
    const [work, rest, setBreak] = tabata.steps;
    const steps = [setBreak, work, rest].flatMap(step => (step === undefined ? [] : [step]));
    const groups = tabata.groups.map(group => ({ ...group, position: 1 }));
    const workout = { ...tabata, steps, groups };
    const routine = toRoutine('Morning routine', [toTask('Shower', 60), workout]);
    const runSteps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    const atFirst = toRunOutline(
      {
        steps: runSteps,
        currentIndex: 1,
        skippedIndexes: [],
        runId: 'morning-run',
        background: [],
      },
      new Set()
    );
    const groupKey = atFirst.find(line => line.name === 'Round')?.key ?? '';
    const pressed = toRunOutline(
      {
        steps: runSteps,
        currentIndex: 1,
        skippedIndexes: [],
        runId: 'morning-run',
        background: [],
      },
      new Set([groupKey])
    );

    expect(toRows(atFirst)).toEqual([
      ['Shower', '1 step', 'closed'],
      ['Tabata', '3 steps', 'keptOpen'],
      ['Set break', '', 'none'],
      ['Round', '8 loops', 'open'],
      ['Work', '', 'none'],
      ['Rest', '', 'none'],
    ]);
    expect(toRows(pressed).slice(3)).toEqual([['Round', '8 loops', 'closed']]);
  });

  it('shows the loop of the current step, every loop of a done step, and the number of loops of a later step', () => {
    const task = toTask('Workout', 60);
    const [step] = task.steps;
    const names = ['Squats', 'Push-ups', 'Lunges'];
    const loopedSteps =
      step === undefined
        ? []
        : names.map(title => ({ ...step, id: title, title, loopCount: 3, estimateSeconds: 60 }));
    const routine = toRoutine('Morning routine', [{ ...task, steps: loopedSteps }]);
    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    const lines = toRunOutline(
      { steps, currentIndex: 4, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set()
    );

    expect(lines.map(line => [line.name, line.detail, line.phase])).toEqual([
      ['Workout', '3 steps', 'left'],
      ['Squats', '3 of 3', 'done'],
      ['Push-ups', 'loop 2 of 3', 'current'],
      ['Lunges', '3 loops', 'left'],
    ]);
  });

  it('shows two different routines named "Stretch" as two lines', () => {
    const tabata = toTabata(1, { work: 0, rest: 0 });
    const neck = { ...toRoutine('Stretch', [{ ...tabata, id: 'neck', title: 'Neck' }]), id: 'a' };
    const legs = { ...toRoutine('Stretch', [{ ...tabata, id: 'legs', title: 'Legs' }]), id: 'b' };
    const entries = [
      { id: 'first', routine: neck },
      { id: 'second', routine: legs },
    ];
    const routine = { ...toRoutine('Evening routine', []), entries };
    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    const lines = toRunOutline(
      { steps, currentIndex: 0, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set()
    );

    const topLines = lines.filter(line => line.kind === 'routine' || line.kind === 'task');
    expect(topLines.map(line => [line.depth, line.name, line.fold])).toEqual([
      [0, 'Stretch', 'keptOpen'],
      [1, 'Neck', 'keptOpen'],
      [0, 'Stretch', 'closed'],
    ]);
  });

  it('keeps "Round" open at 2 of 2 and marks it done once the run is at "Set break"', () => {
    const routine = toRoutine('Morning routine', [toTabata(2, { work: 0, rest: 0 })]);
    const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;

    const lines = toRunOutline(
      { steps, currentIndex: 4, skippedIndexes: [], runId: 'morning-run', background: [] },
      new Set()
    );

    expect(lines.slice(1).map(line => [line.name, line.detail, line.phase, line.fold])).toEqual([
      ['Round', '2 of 2', 'done', 'open'],
      ['Work', '', 'done', 'none'],
      ['Rest', '', 'done', 'none'],
      ['Set break', '', 'current', 'none'],
    ]);
  });
});
