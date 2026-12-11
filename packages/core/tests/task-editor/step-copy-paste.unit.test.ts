import { describe, expect, it } from 'vitest';

import { pasteStepDrafts, toSelectedStepDrafts } from '../../src/task-editor/step-draft.helpers';

describe('copy and paste of step drafts', () => {
  it('lists the selected steps in list order, whatever order they were selected in', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const copied = toSelectedStepDrafts(steps, ['floor', 'dishes']);

    expect(copied.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('pastes copied steps after the chosen step, in their copied order, as new steps', () => {
    const steps = [
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const copied = [
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'counters',
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'pasted-0',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'pasted-1',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
    ]);
  });

  it('pastes after the last step at the end of the list', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const copied = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'floor',
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Dishes', 'Floor', 'Dishes']);
  });

  it('leaves the steps unchanged when the chosen step is no longer in the list', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];
    const copied = [
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'counters',
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ]);
  });
});
