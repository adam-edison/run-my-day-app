import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';
import { toStepRequests } from '../../src/task-editor/step-draft.helpers';
import { addStepItem } from '../../src/task-editor/step-group-draft.helpers';
import { pasteItems } from '../../src/task-editor/step-paste.helpers';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';
import { isDoneStepChanged } from '../../src/task/done-step.helpers';
import { keepStepSettings } from '../../src/task/task-progress.helpers';

describe('wait for done on a step', () => {
  it('gives a new step in the task editor wait for done on', () => {
    const steps = addStepItem(
      toTaskDraft([]),
      { type: 'step', key: 'new-step', title: 'Step 1', estimateSeconds: 300, loopCount: 1 },
      null
    ).steps;

    expect(toStepRequests(steps)).toEqual([
      {
        id: 'new-step',
        title: 'Step 1',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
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
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };

    const pasted = pasteItems(toTaskDraft([pack]), {
      position: { type: 'end' },
      copiedItems: toPlainItems([pack]),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted.at(-1)).toEqual({ ...pack, key: 'pasted-0', status: 'ready' });
  });

  it('keeps the saved setting of a step saved without one, and gives a new step wait for done on', () => {
    const packId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: packId,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const stepRequests = [
      { id: packId, title: 'Pack gym bag', estimateSeconds: 300 },
      { title: 'Put on shoes', estimateSeconds: 60 },
      { title: 'Fill water bottle', estimateSeconds: 60, waitForDone: true },
    ];

    expect(keepStepSettings(savedSteps, stepRequests)).toEqual([
      {
        id: packId,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
      },
      {
        title: 'Put on shoes',
        estimateSeconds: 60,
        loopCount: 1,
        waitForDone: true,
        runsInBackground: false,
      },
      {
        title: 'Fill water bottle',
        estimateSeconds: 60,
        loopCount: 1,
        waitForDone: true,
        runsInBackground: false,
      },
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
      finishedRounds: 0,
      finishedLoops: 0,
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
        announcesStart: true,
      },
      after: {
        type: 'present' as const,
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
        announcesStart: true,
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
