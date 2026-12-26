import { moveDown, moveUp } from '../_fixtures/task-editor/move-item';
import { describe, expect, it } from 'vitest';

import {
  moveDraftItem,
  toDropPlace,
  toGroupDropPlace,
  toMovePlaces,
} from '../../src/task-editor/step-moves.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toOutline, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const round = { key: 'round', name: 'Round', loopCount: 8, position: 0 };

describe('moving steps across the edges of a group', () => {
  it('moves "Warm up" down into "Round", through it, and out at the other end', () => {
    const steps = [toGroupedStep('Warm up', null), toGroupedStep('Work', 'round')];
    const start = toTaskDraft(steps, [{ ...round, position: 1 }]);

    const entered = moveDown(start, 'Warm up', ['round']);
    const passed = moveDown(entered, 'Warm up', ['round']);
    const left = moveDown(passed, 'Warm up', ['round']);

    expect([entered, passed, left].map(toOutline)).toEqual([
      ['Round: Warm up', 'Round: Work'],
      ['Round: Work', 'Round: Warm up'],
      ['Round: Work', 'Warm up'],
    ]);
    expect(toMovePlaces(left, { key: 'Warm up', openGroupKeys: ['round'] }).down).toBeNull();
  });

  it('moves a step past a collapsed group', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const start = toTaskDraft(steps, [round]);

    expect(toOutline(moveUp(start, 'Set break', []))).toEqual(['Set break', 'Round: Work']);
  });

  it('keeps "Round" in its place, empty, when its only step moves below "Set break"', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const start = toTaskDraft(steps, [round]);

    const moved = moveDraftItem(start, 'Work', { groupKey: null, index: 2 });

    expect(toOutline(moved)).toEqual(['Round: empty', 'Set break', 'Work']);
    expect(moved.groups).toEqual([round]);
  });

  it('moves the whole group below "Set break" with its steps', () => {
    const steps = [
      toGroupedStep('Work', 'round'),
      toGroupedStep('Rest', 'round'),
      toGroupedStep('Set break', null),
    ];
    const start = toTaskDraft(steps, [round]);

    const moved = moveDown(start, 'round', ['round']);

    expect(toOutline(moved)).toEqual(['Set break', 'Round: Work', 'Round: Rest']);
    expect(moved.groups).toEqual([{ ...round, position: 1 }]);
  });
});

describe('dropping a dragged row', () => {
  it('puts "Set break" inside "Round" when it is dropped between the group and its end', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);
    const rowKeys = ['round', 'Work', 'Set break', 'round:end'];

    expect(toDropPlace(draft, 'Set break', rowKeys)).toEqual({ groupKey: 'round', index: 1 });
  });

  it('puts "Warm up" inside the empty group "Round" when it is dropped between the group and its end', () => {
    const steps = [toGroupedStep('Squats', null), toGroupedStep('Warm up', null)];
    const draft = toTaskDraft(steps, [{ ...round, position: 2 }]);
    const rowKeys = ['Squats', 'round', 'Warm up', 'round:end'];

    const place = toDropPlace(draft, 'Warm up', rowKeys);

    expect(toOutline(moveDraftItem(draft, 'Warm up', place))).toEqual(['Squats', 'Round: Warm up']);
  });

  it('puts "Work" outside "Round" when it is dropped below the end of the group', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);
    const rowKeys = ['round', 'round:end', 'Work', 'Set break'];

    expect(toDropPlace(draft, 'Work', rowKeys)).toEqual({ groupKey: null, index: 1 });
  });

  it('puts a dragged group after the group it is dropped inside', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Plank', 'core')];
    const core = { key: 'core', name: 'Core', loopCount: 1, position: 1 };
    const draft = toTaskDraft(steps, [round, core]);
    const rowKeys = ['Work', 'round:end', 'core', 'Plank', 'round', 'core:end'];

    expect(toDropPlace(draft, 'round', rowKeys)).toEqual({ groupKey: null, index: 1 });
  });

  it('puts "Sweep" after "Dishes" when the row between them was deleted during the drag', () => {
    const steps = [toGroupedStep('Sweep', null), toGroupedStep('Dishes', null)];
    const draft = toTaskDraft(steps, []);
    const rowKeys = ['Dishes', 'Floor', 'Sweep'];

    expect(toDropPlace(draft, 'Sweep', rowKeys)).toEqual({ groupKey: null, index: 1 });
  });
});

describe('dropping a step onto a group', () => {
  it('leaves "Set break" in its place when "Round" was deleted during the drag', () => {
    const steps = [toGroupedStep('Work', null), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, []);

    const place = toGroupDropPlace(draft, 'Set break', { groupKey: 'round', isOpen: false });

    expect(toOutline(moveDraftItem(draft, 'Set break', place))).toEqual(['Work', 'Set break']);
  });

  it('puts "Set break" last in the collapsed group "Round"', () => {
    const steps = [
      toGroupedStep('Work', 'round'),
      toGroupedStep('Rest', 'round'),
      toGroupedStep('Set break', null),
    ];
    const draft = toTaskDraft(steps, [round]);

    const place = toGroupDropPlace(draft, 'Set break', { groupKey: 'round', isOpen: false });

    expect(toOutline(moveDraftItem(draft, 'Set break', place))).toEqual([
      'Round: Work',
      'Round: Rest',
      'Round: Set break',
    ]);
  });

  it('puts "Set break" first in the open group "Round", next to the row it is dropped on', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);

    const place = toGroupDropPlace(draft, 'Set break', { groupKey: 'round', isOpen: true });

    expect(toOutline(moveDraftItem(draft, 'Set break', place))).toEqual([
      'Round: Set break',
      'Round: Work',
    ]);
  });

  it('puts "Warm up" in the empty group "Round" below it', () => {
    const draft = toTaskDraft([toGroupedStep('Warm up', null)], [{ ...round, position: 1 }]);

    const place = toGroupDropPlace(draft, 'Warm up', { groupKey: 'round', isOpen: true });

    expect(toOutline(moveDraftItem(draft, 'Warm up', place))).toEqual(['Round: Warm up']);
  });
});

describe('a step that joins or leaves a started group', () => {
  it('joins "Round" at round 3, and starts at no finished rounds again when it leaves', () => {
    const work = { ...toGroupedStep('Work', 'round'), finishedRounds: 3 };
    const rest = { ...toGroupedStep('Rest', 'round'), finishedRounds: 2 };
    const start = toTaskDraft([work, rest, toGroupedStep('Shake out', null)], [round]);

    const joined = moveDraftItem(start, 'Shake out', { groupKey: 'round', index: 2 });
    const left = moveDraftItem(joined, 'Shake out', { groupKey: null, index: 1 });

    expect(joined.steps.map(step => step.finishedRounds)).toEqual([3, 2, 2]);
    expect(left.steps.map(step => step.finishedRounds)).toEqual([3, 2, 0]);
  });

  it('keeps the rounds of a step that moves inside its own group', () => {
    const work = { ...toGroupedStep('Work', 'round'), finishedRounds: 3 };
    const rest = { ...toGroupedStep('Rest', 'round'), finishedRounds: 2 };
    const start = toTaskDraft([work, rest], [round]);

    const moved = moveDraftItem(start, 'Work', { groupKey: 'round', index: 1 });

    expect(moved.steps.map(step => [step.title, step.finishedRounds])).toEqual([
      ['Rest', 2],
      ['Work', 3],
    ]);
  });
});
