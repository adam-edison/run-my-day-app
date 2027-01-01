import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';
import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';
import { toStepListRows } from '../../src/task-editor/step-list-rows.helpers';
import { pasteItems } from '../../src/task-editor/step-paste.helpers';
import { applyStepChanges, toStepChanges } from '../../src/task/step-changes.helpers';
import { isDoneStepChanged } from '../../src/task/done-step.helpers';
import { keepStepSettings } from '../../src/task/task-progress.helpers';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const washId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

describe('a step that runs in the background', () => {
  it('pastes a copy of Wash that runs in the background too', () => {
    const wash = {
      key: 'wash',
      title: 'Wash',
      estimateSeconds: 2700,
      loopCount: 1,
      waitForDone: false,
      runsInBackground: true,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };

    const pasted = pasteItems(toTaskDraft([wash]), {
      position: { type: 'end' },
      copiedItems: toPlainItems([wash]),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted.at(-1)).toEqual({ ...wash, key: 'pasted-0' });
  });

  it('keeps the setting of Wash when a save does not name it, and leaves it off for a new step', () => {
    const wash = {
      id: washId,
      title: 'Wash',
      estimateSeconds: 2700,
      loopCount: 1,
      waitForDone: false,
      runsInBackground: true,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };

    const kept = keepStepSettings(
      [wash],
      [
        { id: washId, title: 'Wash', estimateSeconds: 2700 },
        { title: 'Fold', estimateSeconds: 600 },
      ]
    );

    expect(kept.map(step => [step.title, step.runsInBackground])).toEqual([
      ['Wash', true],
      ['Fold', false],
    ]);
  });

  it('counts turning it on for a done step as a change, and not a save of an older step without the setting', () => {
    const wash = {
      id: washId,
      title: 'Wash',
      estimateSeconds: 2700,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'done' as const,
      timeSpentSeconds: 2700,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const request = { id: washId, title: 'Wash', estimateSeconds: 2700 };

    const unchanged = keepStepSettings([wash], [request]);
    const turnedOn = keepStepSettings([wash], [{ ...request, runsInBackground: true }]);

    expect(isDoneStepChanged([wash], unchanged)).toBe(false);
    expect(isDoneStepChanged([wash], turnedOn)).toBe(true);
  });

  it('keeps the setting from one device and the new name from another', () => {
    const before = {
      groups: [],
      steps: [
        {
          id: washId,
          title: 'Wash',
          estimateSeconds: 2700,
          runsInBackground: false,
          groupId: null,
        },
      ],
    };
    const onPhone = {
      groups: [],
      steps: [
        { id: washId, title: 'Wash', estimateSeconds: 2700, runsInBackground: true, groupId: null },
      ],
    };
    const onLaptop = {
      groups: [],
      steps: [
        {
          id: washId,
          title: 'Wash towels',
          estimateSeconds: 2700,
          runsInBackground: false,
          groupId: null,
        },
      ],
    };

    const phoneChanges = toStepChanges(before, onPhone);
    const merged = applyStepChanges(onLaptop, phoneChanges);

    expect(merged.steps).toMatchObject([{ title: 'Wash towels', runsInBackground: true }]);
  });

  it('records turning it on in the activity log', () => {
    const wash = {
      type: 'present' as const,
      title: 'Wash',
      estimateSeconds: 2700,
      loopCount: 1,
      waitForDone: false,
      announcesStart: true,
    };

    const action = toStepEditAction(
      [],
      { stepId: washId, before: wash, after: { ...wash, runsInBackground: true } },
      '2026-12-16T09:00:00.000Z'
    );

    expect(action).toMatchObject({
      event: { eventType: 'edited', changes: { runsInBackground: { old: false, new: true } } },
    });
  });

  it('shows the setting of a deleted step in History', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'step',
          itemId: washId,
          eventType: 'deleted',
          changes: {
            title: { old: 'Wash', new: null },
            estimateSeconds: { old: 2700, new: null },
            loopCount: { old: 1, new: null },
            waitForDone: { old: false, new: null },
            runsInBackground: { old: true, new: null },
          },
        },
      ],
      routines: [],
      tasks: [],
      goingStepRuns: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(listHistoryEntries(days)[0]?.details.fields).toContainEqual({
      label: 'Runs in the background',
      type: 'value',
      value: { type: 'text', text: 'On' },
    });
  });

  it('shows no mark for wait for done on the row of a step that runs in the background', () => {
    const step = {
      title: 'Wash',
      estimateSeconds: 2700,
      loopCount: 1,
      waitForDone: true,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const draft = toTaskDraft([
      { ...step, key: 'wash', runsInBackground: true },
      { ...step, key: 'fold' },
    ]);

    const marks = toStepListRows(draft, []).map(row => row.type === 'step' && row.isWaiting);

    expect(marks).toEqual([false, true]);
  });
});
