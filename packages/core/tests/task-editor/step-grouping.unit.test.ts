import { describe, expect, it } from 'vitest';

import { groupStepDrafts } from '../../src/task-editor/group-draft.helpers';

describe('grouping steps in the task editor', () => {
  it('groups Work and Rest, then groups that group with Set break to build the Tabata task', () => {
    const steps = [
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 10,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'break',
        title: 'Set break',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    const round = groupStepDrafts({ steps, groups: [] }, ['work', 'rest'], 'new-group-1');
    const set =
      round.type === 'grouped'
        ? groupStepDrafts(round, ['work', 'rest', 'break'], 'new-group-2')
        : round;

    expect(set.type === 'grouped' && set.steps.map(step => step.groupKey)).toEqual([
      'new-group-1',
      'new-group-1',
      'new-group-2',
    ]);
    expect(set.type === 'grouped' && set.groups).toEqual([
      { key: 'new-group-1', title: 'Group 1', loopCount: 1, parentKey: 'new-group-2' },
      { key: 'new-group-2', title: 'Group 2', loopCount: 1, parentKey: null },
    ]);
  });

  it('nests a new group inside a group when the selected steps all belong to it', () => {
    const steps = [
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'set',
      },
      {
        key: 'rest',
        title: 'Rest',
        estimateSeconds: 10,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'set',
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
    const groups = [{ key: 'set', title: 'Set', loopCount: 3, parentKey: null }];

    const grouped = groupStepDrafts({ steps, groups }, ['work', 'rest'], 'new-group-1');

    expect(grouped.type === 'grouped' && grouped.steps.map(step => step.groupKey)).toEqual([
      'new-group-1',
      'new-group-1',
      'set',
    ]);
    expect(grouped.type === 'grouped' && grouped.groups).toEqual([
      { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
      { key: 'new-group-1', title: 'Group 2', loopCount: 1, parentKey: 'set' },
    ]);
  });

  it('refuses to group steps that are not next to each other', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(groupStepDrafts({ steps, groups: [] }, ['dishes', 'floor'], 'new-group-1')).toEqual({
      type: 'refused',
    });
  });

  it('refuses to group a step with only part of another group', () => {
    const steps = [
      {
        key: 'jog',
        title: 'Jog',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'lunges',
        title: 'Lunges',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'warm-up',
      },
      {
        key: 'squats',
        title: 'Squats',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'warm-up',
      },
    ];
    const groups = [{ key: 'warm-up', title: 'Warm-up', loopCount: 1, parentKey: null }];

    expect(groupStepDrafts({ steps, groups }, ['jog', 'lunges'], 'new-group-1')).toEqual({
      type: 'refused',
    });
  });
});
