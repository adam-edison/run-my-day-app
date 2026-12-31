import { describe, expect, it } from 'vitest';

import { toRoutineOutline, toTaskOutline } from '../../src/routine/routine-outline.helpers';

const work = { id: 'work', title: 'Work', estimateSeconds: 300, loopCount: 3, groupId: null };
const rest = { id: 'rest', title: 'Rest', estimateSeconds: 300, loopCount: 1, groupId: null };
const tabata = { id: 'tabata', title: 'Tabata', groups: [], steps: [work, rest] };
const stretch = {
  id: 'stretch',
  title: 'Stretch',
  groups: [],
  steps: [{ id: 'stretch-step', title: '', estimateSeconds: 120, loopCount: 1, groupId: null }],
};
const circuit = { id: 'circuit', name: 'Circuit', entries: [{ id: 'e1', task: tabata }] };
const morning = {
  id: 'morning',
  name: 'Morning routine',
  entries: [
    { id: 'e2', routine: circuit },
    { id: 'e3', task: stretch },
  ],
};

describe('routine outline', () => {
  it('lists the Morning routine, Circuit, Tabata, its steps, and Stretch with their depths', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.map(line => [line.depth, line.kind, line.name])).toEqual([
      [0, 'routine', 'Morning routine'],
      [1, 'routine', 'Circuit'],
      [2, 'task', 'Tabata'],
      [3, 'step', 'Work'],
      [3, 'step', 'Rest'],
      [1, 'task', 'Stretch'],
      [2, 'step', 'Step 1'],
    ]);
  });

  it('lists the push-up workout with "Rep" inside "Set", each with its loops and its time', () => {
    const step = { loopCount: 1, estimateSeconds: 2 };
    const workout = {
      id: 'workout',
      title: 'Push-up workout',
      groups: [
        { id: 'set', name: 'Set', loopCount: 3, position: 0 },
        { id: 'rep', name: 'Rep', loopCount: 10, position: 0, parentGroupId: 'set' },
      ],
      steps: [
        { ...step, id: 'down', title: 'Down', groupId: 'rep' },
        { ...step, id: 'up', title: 'Up', groupId: 'rep' },
        { ...step, id: 'rest', title: 'Rest', estimateSeconds: 60, groupId: 'set' },
      ],
    };

    const lines = toTaskOutline(workout, { kind: 'task', id: 'workout' });

    expect(
      lines.map(line => [line.depth, line.name, line.loopCount, line.estimateSeconds])
    ).toEqual([
      [0, 'Push-up workout', null, 300],
      [1, 'Set', 3, 300],
      [2, 'Rep', 10, 40],
      [3, 'Down', null, 2],
      [3, 'Up', null, 2],
      [2, 'Rest', null, 60],
    ]);
  });

  it('counts the loops of a step in its time and in the times above it', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.map(line => line.estimateSeconds)).toEqual([1320, 1200, 1200, 900, 300, 120, 120]);
  });

  it('shows a loop count only on a step looped more than once', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.map(line => line.loopCount)).toEqual([null, null, null, 3, null, null, null]);
  });

  it('marks only the Tabata line as the place the developer is', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.filter(line => line.isHere).map(line => line.name)).toEqual(['Tabata']);
  });

  it('marks the Morning routine line when its own editor is open', () => {
    const lines = toRoutineOutline(morning, { kind: 'routine', id: 'morning' });

    expect(lines.filter(line => line.isHere).map(line => line.name)).toEqual(['Morning routine']);
  });

  it('gives each line the routines above it as its trail', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.map(line => [line.name, line.trail])).toEqual([
      ['Morning routine', []],
      ['Circuit', ['morning']],
      ['Tabata', ['morning', 'circuit']],
      ['Work', ['morning', 'circuit']],
      ['Rest', ['morning', 'circuit']],
      ['Stretch', ['morning']],
      ['Step 1', ['morning']],
    ]);
  });

  it('names the task of every step line', () => {
    const lines = toRoutineOutline(morning, { kind: 'task', id: 'tabata' });

    expect(lines.filter(line => line.kind === 'step').map(line => line.taskId)).toEqual([
      'tabata',
      'tabata',
      'stretch',
    ]);
  });

  it('lists only the task and its steps for a task outside any routine', () => {
    const lines = toTaskOutline(tabata, { kind: 'task', id: 'tabata' });

    expect(lines.map(line => [line.depth, line.kind, line.name, line.isHere])).toEqual([
      [0, 'task', 'Tabata', true],
      [1, 'step', 'Work', false],
      [1, 'step', 'Rest', false],
    ]);
    expect(lines.map(line => line.trail)).toEqual([[], [], []]);
  });
});
