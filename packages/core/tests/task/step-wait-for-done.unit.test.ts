import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';
import {
  addStepDraft,
  pasteStepDrafts,
  toStepRequests,
} from '../../src/task-editor/step-draft.helpers';
import { isDoneStepChanged, keepStepSettings } from '../../src/task/task-progress.helpers';

describe('wait for done on a step', () => {
  it('gives a new step in the task editor wait for done off', () => {
    const steps = addStepDraft([], 'new-step');

    expect(toStepRequests(steps)).toEqual([
      {
        id: 'new-step',
        title: 'Step 1',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });

  it('pastes a copied step with wait for done on as a new step with wait for done on', () => {
    const pack = {
      key: 'pack',
      title: 'Pack gym bag',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: true,
      groupId: null,
      status: 'done' as const,
    };

    const pasted = pasteStepDrafts([pack], {
      position: { type: 'end' },
      copiedSteps: [pack],
      toKey: () => 'pasted',
    });

    expect(pasted.at(-1)).toEqual({ ...pack, key: 'pasted', status: 'ready' });
  });

  it('keeps the saved setting of a step saved without one, and gives a new step wait for done off', () => {
    const packId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: packId,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const stepRequests = [
      { id: packId, title: 'Pack gym bag', estimateSeconds: 300 },
      { title: 'Put on shoes', estimateSeconds: 60 },
      { title: 'Fill water bottle', estimateSeconds: 60, waitForDone: true },
    ];

    expect(keepStepSettings(savedSteps, stepRequests)).toEqual([
      { id: packId, title: 'Pack gym bag', estimateSeconds: 300, loopCount: 1, waitForDone: true },
      { title: 'Put on shoes', estimateSeconds: 60, loopCount: 1, waitForDone: false },
      { title: 'Fill water bottle', estimateSeconds: 60, loopCount: 1, waitForDone: true },
    ]);
  });

  it('counts a changed setting on a done step as a change to that done step', () => {
    const packId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const doneStep = {
      id: packId,
      title: 'Pack gym bag',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'done' as const,
      timeSpentSeconds: 435,
    };
    const turnedOn = { id: packId, title: 'Pack gym bag', estimateSeconds: 300, loopCount: 1 };

    expect(isDoneStepChanged([doneStep], [{ ...turnedOn, waitForDone: true }])).toBe(true);
    expect(isDoneStepChanged([doneStep], [{ ...turnedOn, waitForDone: false }])).toBe(false);
  });

  it('records turning on wait for done for "Pack gym bag" as a step edit with the old and new value', () => {
    const turnOn = {
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      before: {
        type: 'present' as const,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
      },
      after: {
        type: 'present' as const,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
      },
    };

    expect(toStepEditAction([], turnOn, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'step',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'edited',
        changes: { waitForDone: { old: false, new: true } },
      },
    });
  });
});
