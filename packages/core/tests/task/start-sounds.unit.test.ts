import { describe, expect, it } from 'vitest';

import { toStepChanges, toStepEditAction } from '../../src/activity-log/activity-log';
import { toTaskTexts } from '../../src/announcement/announcement';
import { pasteItems, toCopiedItems } from '../../src/task-editor/step-paste.helpers';
import {
  isDoneStepChanged,
  isLockedTaskEdited,
  type StartSound,
  stepRequestSchema,
  toStartSounds,
} from '../../src/task/task';
import { toTwoDeviceStep } from '../_fixtures/sync/two-device-task';
import { plankId, toPlankTask } from '../_fixtures/task/start-sounds';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const whistleId = '9c8b7a6d-5e4f-4d3c-8b2a-1f0e9d8c7b01';
const announcement: StartSound = { id: plankId, type: 'announcement' };
const whistle: StartSound = {
  id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01',
  type: 'ownSound',
  ownSoundId: whistleId,
};
const ownSounds = [{ id: whistleId, createdAt: '2026-12-10T10:00:00.000Z', name: 'Whistle' }];

describe('the list of sounds of a step', () => {
  it('holds only the announcement for a step that has no list yet, and stays empty when you emptied it', () => {
    expect(toStartSounds({ id: plankId })).toEqual([announcement]);
    expect(toStartSounds({ id: plankId, startSounds: [] })).toEqual([]);
  });

  it('refuses a second announcement and an unknown built-in sound', () => {
    const step = { id: plankId, title: 'Plank', estimateSeconds: 60 };
    const second = { id: whistleId, type: 'announcement' };
    const unknown = { id: whistleId, type: 'builtInSound', name: 'gong' };

    const results = [[announcement], [announcement, second], [unknown]].map(
      startSounds => stepRequestSchema.safeParse({ ...step, startSounds }).success
    );

    expect(results).toEqual([true, false, false]);
  });

  it('pastes a copied step with its sounds, each as a new item, and with an announcement of its own', () => {
    const plank = { ...toGroupedStep('Plank', null), startSounds: [whistle, announcement] };

    const [pasted] = pasteItems(toTaskDraft([]), {
      position: { type: 'end' },
      copiedItems: toPlainItems([plank]),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted).toMatchObject({
      key: 'pasted-0',
      startSounds: [
        { id: 'pasted-1', type: 'ownSound', ownSoundId: whistleId },
        { id: 'pasted-0', type: 'announcement' },
      ],
    });
  });

  it('pastes a copied group with the sounds of each step', () => {
    const plank = { ...toGroupedStep('Plank', 'round'), startSounds: [whistle] };
    const rest = { ...toGroupedStep('Rest', 'round'), startSounds: [] };
    const draft = toTaskDraft(
      [plank, rest],
      [{ key: 'round', name: 'Round', loopCount: 8, position: 0 }]
    );

    const { steps } = pasteItems(draft, {
      position: { type: 'end' },
      copiedItems: toCopiedItems(draft, ['round']),
      toKey: toKeyMaker('new'),
    });

    expect(steps.slice(2).map(({ title, startSounds }) => [title, startSounds])).toEqual([
      ['Plank', [{ id: expect.any(String), type: 'ownSound', ownSoundId: whistleId }]],
      ['Rest', []],
    ]);
  });

  it('cannot change on a done step', () => {
    const done = { ...toTwoDeviceStep(plankId, 'Plank'), status: 'done' as const };
    const same = {
      id: plankId,
      title: 'Plank',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
    };

    expect(isDoneStepChanged([done], [{ ...same, startSounds: [announcement, whistle] }])).toBe(
      true
    );
    expect(isDoneStepChanged([done], [{ ...same, startSounds: [announcement] }])).toBe(false);
  });

  it('cannot change in a Canceled task', () => {
    const canceled = { ...toPlankTask(), status: 'canceled' as const };

    expect(isLockedTaskEdited(canceled, toPlankTask([announcement, whistle]))).toBe(true);
    expect(isLockedTaskEdited(canceled, toPlankTask([announcement]))).toBe(false);
  });

  it('prepares no speech for a step without its announcement', () => {
    const task = { ...toPlankTask([whistle]), announcesResuming: false };

    expect(toTaskTexts(task)).toEqual([]);
  });
});

describe('the sounds of a step in the activity log', () => {
  it('records the whole old list and the whole new list with the name of each sound', () => {
    const [change] = toStepChanges({
      before: toPlankTask(),
      after: toPlankTask([announcement, whistle, { id: whistleId, type: 'vibration' }]),
      ownSounds,
    });

    expect(toStepEditAction([], change!, '2026-12-12T11:00:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-12T11:00:00.000Z',
        itemType: 'step',
        itemId: plankId,
        eventType: 'edited',
        changes: {
          startSounds: {
            old: [{ type: 'announcement' }],
            new: [
              { type: 'announcement' },
              { type: 'sound', name: 'Whistle' },
              { type: 'vibration' },
            ],
          },
        },
      },
    });
  });

  it('records nothing when the step gets the list that it already has', () => {
    expect(
      toStepChanges({ before: toPlankTask(), after: toPlankTask([announcement]), ownSounds })
    ).toEqual([]);
  });
});
