import { describe, expect, it } from 'vitest';

import { toAllKeys } from '../../src/task-editor/step-selection.helpers';
import {
  toDefaultOpenGroupKeys,
  toStepInsertRows,
  toStepListRows,
} from '../../src/task-editor/step-list-rows.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

const round = { key: 'round', name: 'Round', loopCount: 8, position: 0 };

describe('the rows of the step list', () => {
  it('lists an open group with its steps and its end, and a collapsed group as one row', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);

    const openKeys = toStepListRows(draft, ['round']).map(row => row.key);
    const collapsedKeys = toStepListRows(draft, []).map(row => row.key);

    expect(openKeys).toEqual(['round', 'Work', 'round:end', 'Set break']);
    expect(collapsedKeys).toEqual(['round', 'Set break']);
  });

  it('shows 9 of 16 for "Work" with 2 loops, after 4 rounds and 1 loop of "Round" x 8', () => {
    const work = {
      ...toGroupedStep('Work', 'round'),
      loopCount: 2,
      finishedRounds: 4,
      finishedLoops: 1,
    };
    const draft = toTaskDraft([work, toGroupedStep('Rest', 'round')], [round]);

    const texts = toStepListRows(draft, ['round']).map(row =>
      row.type === 'step' ? row.loopsText : row.type
    );

    expect(texts).toEqual(['group', '9 of 16', '', 'groupEnd']);
  });

  it('shows the loop count of a step with loops that has no finished loop', () => {
    const pushUps = { ...toGroupedStep('Push-ups', null), loopCount: 3 };
    const draft = toTaskDraft([pushUps, toGroupedStep('Rest', null)], []);

    const texts = toStepListRows(draft, []).map(row => (row.type === 'step' ? row.loopsText : ''));

    expect(texts).toEqual(['3', '']);
  });

  it('stripes every second row, and gives the end of a group the stripe of the row above it', () => {
    const steps = [
      toGroupedStep('Work', 'round'),
      toGroupedStep('Rest', 'round'),
      toGroupedStep('Set break', null),
    ];
    const draft = toTaskDraft(steps, [round]);

    const rows = toStepListRows(draft, ['round']).map(row => [row.key, row.isStriped]);

    expect(rows).toEqual([
      ['round', false],
      ['Work', true],
      ['Rest', false],
      ['round:end', false],
      ['Set break', true],
    ]);
  });

  it('puts gaps inside and outside an open group, and only around a collapsed one', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];
    const draft = toTaskDraft(steps, [round]);

    const [openRows, collapsedRows] = [['round'], []].map(openGroupKeys =>
      toStepInsertRows(draft, openGroupKeys).map(row => (row.type === 'gap' ? row.label : row.key))
    );

    expect(openRows).toEqual([
      'Insert before the group Round',
      'round',
      'Insert in the group Round before Work',
      'Work',
      'Insert at the end of the group Round',
      'round:end',
      'Insert before Set break',
      'Set break',
      'Insert at the end',
    ]);
    expect(collapsedRows).toEqual([
      'Insert before the group Round',
      'round',
      'Insert before Set break',
      'Set break',
      'Insert at the end',
    ]);
  });

  it('opens the groups made in this visit and the group of the step in the address', () => {
    const core = { ...round, key: 'core', position: 1 };
    const pasted = { ...round, key: 'pasted', position: 2 };
    const steps = ['round', 'core', 'pasted'].map(key => toGroupedStep(`${key} step`, key));
    const draft = toTaskDraft(steps, [round, core, pasted]);

    const openKeys = toDefaultOpenGroupKeys(draft, {
      knownGroupKeys: ['round', 'core'],
      shownStepKey: 'core step',
    });

    expect(openKeys).toEqual(['core', 'pasted']);
  });

  it('selects every group and every step with All', () => {
    const steps = [toGroupedStep('Work', 'round'), toGroupedStep('Set break', null)];

    expect(toAllKeys(toTaskDraft(steps, [round]))).toEqual(['round', 'Work', 'Set break']);
  });
});
