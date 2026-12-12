import { describe, expect, it } from 'vitest';

import {
  changeGroupLoopCountDraft,
  renameGroupDraft,
  ungroupDraft,
} from '../../src/task-editor/group-draft.helpers';

describe('editing groups in the task editor', () => {
  it('renames a group on one line and sets its loop count', () => {
    const groups = [{ key: 'round', title: 'Group 1', loopCount: 1, parentKey: null }];

    const renamed = renameGroupDraft(groups, 'round', 'Round\n');
    const looped = changeGroupLoopCountDraft(renamed, 'round', 8);

    expect(looped).toEqual([{ key: 'round', title: 'Round ', loopCount: 8, parentKey: null }]);
  });

  it('removes Round from Set and keeps its steps in Set', () => {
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

    const ungrouped = ungroupDraft({ steps, groups }, 'round');

    expect(ungrouped.steps.map(step => step.groupKey)).toEqual(['set', 'set']);
    expect(ungrouped.groups).toEqual([{ key: 'set', title: 'Set', loopCount: 3, parentKey: null }]);
  });

  it('removes Set and moves Round and Set break to the top level', () => {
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

    const ungrouped = ungroupDraft({ steps, groups }, 'set');

    expect(ungrouped.steps.map(step => step.groupKey)).toEqual(['round', null]);
    expect(ungrouped.groups).toEqual([
      { key: 'round', title: 'Round', loopCount: 8, parentKey: null },
    ]);
  });
});
