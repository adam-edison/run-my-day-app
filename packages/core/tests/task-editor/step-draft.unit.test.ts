import { describe, expect, it } from 'vitest';

import {
  addStepDraft,
  changeStepEstimateDraft,
  renameStepDraft,
  toStepDrafts,
} from '../../src/task-editor/step-draft.helpers';

describe('step drafts in the task editor', () => {
  it('keys each loaded step by its ID', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      {
        id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'done' as const,
        timeSpentSeconds: 540,
        groupId: null,
      },
    ];

    expect(toStepDrafts(steps)).toEqual([
      {
        key: id,
        id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'done',
        groupKey: null,
      },
    ]);
  });

  it('adds a step titled with its number and a 5-minute estimate at the end', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(addStepDraft(steps, 'new-1')).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'new-1',
        title: 'Step 2',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ]);
  });

  it('renames only the chosen step', () => {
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
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(renameStepDraft(steps, 'floor', 'Mop floor')).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'floor',
        title: 'Mop floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ]);
  });

  it('changes only the estimate of the chosen step', () => {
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
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(changeStepEstimateDraft(steps, 'floor', 90)).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 90,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ]);
  });

  it('joins pasted lines of a step title with spaces', () => {
    const steps = [
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(renameStepDraft(steps, 'counters', 'Step C\nStep D')).toEqual([
      {
        key: 'counters',
        title: 'Step C Step D',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ]);
  });
});
