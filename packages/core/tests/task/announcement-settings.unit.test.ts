import { describe, expect, it } from 'vitest';

import { mergeTaskEditedChanges } from '../../src/activity-log/task-edit-changes.helpers';
import { toStepEditAction } from '../../src/activity-log/step-events.helpers';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';
import { changeStepAnnouncesStartDraft } from '../../src/task-editor/step-draft.helpers';
import { pasteItems } from '../../src/task-editor/step-paste.helpers';
import { isLockedTaskEdited } from '../../src/task/task-lock.helpers';
import { isDoneStepChanged } from '../../src/task/done-step.helpers';
import { keepStepSettings } from '../../src/task/task-progress.helpers';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const putWeightsDownId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const lungesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('the start announcement setting of a step', () => {
  it('turns the start of only the chosen step off', () => {
    const squats = toGroupedStep('Squats', null);
    const putWeightsDown = toGroupedStep('Put weights down', null);

    const changed = changeStepAnnouncesStartDraft(
      [squats, putWeightsDown],
      putWeightsDown.key,
      false
    );

    expect(changed).toEqual([squats, { ...putWeightsDown, announcesStart: false }]);
  });

  it('pastes a copied step with its start off as a new step with its start off', () => {
    const putWeightsDown = { ...toGroupedStep('Put weights down', null), announcesStart: false };

    const pasted = pasteItems(toTaskDraft([]), {
      position: { type: 'end' },
      copiedItems: toPlainItems([putWeightsDown]),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted).toEqual([{ ...putWeightsDown, key: 'pasted-0' }]);
  });

  it('keeps the saved setting of a step saved without one, and takes a sent one', () => {
    const saved = [
      { ...toTwoDeviceStep(putWeightsDownId, 'Put weights down'), announcesStart: false },
      { ...toTwoDeviceStep(lungesId, 'Lunges'), announcesStart: true },
    ];
    const requests = [
      { id: putWeightsDownId, title: 'Put the weights down', estimateSeconds: 30 },
      { id: lungesId, title: 'Lunges', estimateSeconds: 300, announcesStart: false },
    ];

    const settings = keepStepSettings(saved, requests).map(step => step.announcesStart);

    expect(settings).toEqual([false, false]);
  });

  it('counts turning the start off on a Done step as a change to that step, but not a missing setting', () => {
    const done = { ...toTwoDeviceStep(lungesId, 'Lunges'), status: 'done' as const };
    const request = { id: lungesId, title: 'Lunges', estimateSeconds: 300, loopCount: 1 };

    const turnedOff = [{ ...request, waitForDone: false, announcesStart: false }];
    const turnedOn = [{ ...request, waitForDone: false, announcesStart: true }];

    expect(isDoneStepChanged([done], turnedOff)).toBe(true);
    expect(isDoneStepChanged([done], turnedOn)).toBe(false);
  });

  it('records turning the start off as one edit of the step with the old and new value', () => {
    const before = {
      type: 'present' as const,
      title: 'Put weights down',
      estimateSeconds: 30,
      loopCount: 1,
      waitForDone: false,
      announcesStart: true,
    };
    const change = {
      stepId: putWeightsDownId,
      before,
      after: { ...before, announcesStart: false },
    };

    expect(toStepEditAction([], change, '2026-12-12T11:01:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'step',
        itemId: putWeightsDownId,
        eventType: 'edited',
        changes: { announcesStart: { old: true, new: false } },
      },
    });
  });
});

describe('the "Resuming" setting of a task', () => {
  it('locks the setting of an Archived task, and counts a missing setting as on', () => {
    const task = {
      ...toTwoDeviceTask('Write report', [toTwoDeviceStep(lungesId, 'Draft')]),
      status: 'archived' as const,
    };

    expect(isLockedTaskEdited(task, { ...task, announcesResuming: false })).toBe(true);
    expect(isLockedTaskEdited(task, { ...task, announcesResuming: true })).toBe(false);
  });

  it('records turning the setting off as one edit of the task, and nothing for a missing setting that is on', () => {
    const before = toTwoDeviceTask('Write report', [toTwoDeviceStep(lungesId, 'Draft')]);
    const savedAt = '2026-12-12T11:01:00.000Z';

    expect(toTaskEditedEvents(before, { ...before, announcesResuming: true }, savedAt)).toEqual([]);
    expect(toTaskEditedEvents(before, { ...before, announcesResuming: false }, savedAt)).toEqual([
      {
        occurredAt: savedAt,
        itemType: 'task',
        itemId: before.id,
        eventType: 'edited',
        changes: { announcesResuming: { old: true, new: false } },
      },
    ]);
  });

  it('keeps the title change of one editing session, and drops the setting turned off and on again', () => {
    const earlier = {
      title: { old: 'Report', new: 'Write report' },
      announcesResuming: { old: true, new: false },
    };

    expect(
      mergeTaskEditedChanges(earlier, { announcesResuming: { old: false, new: true } })
    ).toEqual({ title: { old: 'Report', new: 'Write report' } });
  });
});
