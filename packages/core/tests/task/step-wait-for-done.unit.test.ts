import { describe, expect, it } from 'vitest';

import { toStepEditAction } from '../../src/activity-log/step-events.helpers';
import { toHistoryDays } from '../../src/history-screen/history-screen';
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
      { id: 'new-step', title: 'Step 1', estimateSeconds: 300, loopCount: 1, waitForDone: false },
    ]);
  });

  it('pastes a copied step with wait for done on as a new step with wait for done on', () => {
    const pack = {
      key: 'pack',
      title: 'Pack gym bag',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: true,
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

  it('shows the setting turned on and off in History', () => {
    const packId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const shoesId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const step = { estimateSeconds: 300, loopCount: 1, status: 'ready' as const };
    const days = toHistoryDays({
      events: [
        {
          id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
          occurredAt: '2026-12-12T11:01:00.000Z',
          itemType: 'step' as const,
          itemId: packId,
          eventType: 'edited' as const,
          changes: { waitForDone: { old: false, new: true } },
        },
        {
          id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T11:02:00.000Z',
          itemType: 'step' as const,
          itemId: shoesId,
          eventType: 'edited' as const,
          changes: { waitForDone: { old: true, new: false } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          title: 'Get ready for the gym',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          due: null,
          repeat: null,
          steps: [
            {
              ...step,
              id: packId,
              title: 'Pack gym bag',
              waitForDone: true,
              timeSpentSeconds: null,
            },
            {
              ...step,
              id: shoesId,
              title: 'Put on shoes',
              waitForDone: false,
              timeSpentSeconds: null,
            },
          ],
        },
      ],
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'UTC',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T12:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    const rows = days[0]?.entries.map(({ title, change, details }) => [
      title,
      change,
      details.fields,
    ]);
    expect(rows).toEqual([
      [
        'Put on shoes',
        'Edited',
        [
          {
            label: 'Wait for done',
            type: 'change',
            before: { type: 'text', text: 'On' },
            after: { type: 'text', text: 'Off' },
          },
        ],
      ],
      [
        'Pack gym bag',
        'Edited',
        [
          {
            label: 'Wait for done',
            type: 'change',
            before: { type: 'text', text: 'Off' },
            after: { type: 'text', text: 'On' },
          },
        ],
      ],
    ]);
  });
});
