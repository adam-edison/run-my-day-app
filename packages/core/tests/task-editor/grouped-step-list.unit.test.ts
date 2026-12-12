import { describe, expect, it } from 'vitest';

import { toGroupRequests } from '../../src/task-editor/group-draft.helpers';
import { deleteStepDraft, pasteStepDrafts } from '../../src/task-editor/step-draft.helpers';

describe('steps in groups in the task editor', () => {
  it('pastes a copied step into the group of the step it is pasted after', () => {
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
        key: 'stretch',
        title: 'Stretch',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'work',
      copiedSteps: [
        {
          key: 'stretch',
          title: 'Stretch',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          groupKey: null,
        },
      ],
      toKey: index => `new-${index + 1}`,
    });

    expect(pasted.map(step => [step.title, step.groupKey])).toEqual([
      ['Work', 'round'],
      ['Stretch', 'round'],
      ['Stretch', null],
    ]);
  });

  it('leaves a group out of the saved groups after its last step is deleted', () => {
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
    ];
    const groups = [{ key: 'warm-up', title: 'Warm-up', loopCount: 1, parentKey: null }];

    const deletion = deleteStepDraft(steps, 'lunges');
    const remaining = deletion.type === 'deleted' ? deletion.steps : steps;

    expect(toGroupRequests({ steps: remaining, groups })).toEqual([]);
  });

  it('sends a saved group with its ID and a new group without one, outer group first', () => {
    const steps = [
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: '1a2b3c4d-0000-4000-8000-000000000002',
      },
    ];
    const groups = [
      {
        key: '1a2b3c4d-0000-4000-8000-000000000002',
        id: '1a2b3c4d-0000-4000-8000-000000000002',
        title: 'Round',
        loopCount: 8,
        parentKey: 'new-group-1',
      },
      { key: 'new-group-1', title: 'Set', loopCount: 3, parentKey: null },
    ];

    expect(toGroupRequests({ steps, groups })).toEqual([
      { key: 'new-group-1', title: 'Set', loopCount: 3, parentKey: null },
      {
        id: '1a2b3c4d-0000-4000-8000-000000000002',
        key: '1a2b3c4d-0000-4000-8000-000000000002',
        title: 'Round',
        loopCount: 8,
        parentKey: 'new-group-1',
      },
    ]);
  });
});
