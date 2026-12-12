import { describe, expect, it } from 'vitest';

import {
  toStepListEstimateSeconds,
  toStepListRows,
} from '../../src/task-editor/group-draft.helpers';

describe('the step list of the task editor', () => {
  it('shows Set, Round inside it, Work and Rest inside Round, Set break, and which rows can move', () => {
    const steps = [
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'round',
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 10,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'round',
      },
      {
        key: 'break',
        title: 'Set break',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'set',
      },
    ];
    const groups = [
      { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
      { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
    ];

    const rows = toStepListRows({ steps, groups });

    expect(
      rows.map(row =>
        row.type === 'group'
          ? [row.group.title, row.depth, row.estimateSeconds]
          : [row.step.title, row.depth, row.index]
      )
    ).toEqual([
      ['Set', 0, 900],
      ['Round', 1, 240],
      ['Work', 2, 0],
      ['Rest', 2, 1],
      ['Set break', 1, 2],
    ]);
    expect(rows.map(row => [row.canMoveUp, row.canMoveDown])).toEqual([
      [false, false],
      [true, true],
      [true, true],
      [true, true],
      [true, true],
    ]);
    expect(toStepListEstimateSeconds({ steps, groups })).toBe(900);
  });
});
