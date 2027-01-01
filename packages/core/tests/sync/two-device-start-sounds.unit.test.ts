import { describe, expect, it } from 'vitest';

import { toAcceptance } from '../../src/sync/accepted-save.helpers';
import type { StartSound } from '../../src/task/task';
import { saveOnServer } from '../_fixtures/sync/two-device-task';
import { plankId, toPlankChanges, toPlankTask } from '../_fixtures/task/start-sounds';

const whistleId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01';
const magicId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02';
const announcement: StartSound = { id: plankId, type: 'announcement' };
const whistle: StartSound = {
  id: whistleId,
  type: 'ownSound',
  ownSoundId: '9c8b7a6d-5e4f-4d3c-8b2a-1f0e9d8c7b01',
};
const magic: StartSound = { id: magicId, type: 'builtInSound', name: 'magic' };

const task = { id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', editEventId: null };

describe('the sounds of one step changed on two devices', () => {
  it('keeps the whistle of the laptop and "Magic" of the phone', () => {
    const laptopSaved = saveOnServer(toPlankTask(), {
      stepChanges: toPlankChanges({
        added: [whistle],
        deletedIds: [],
        order: { ids: [plankId, whistleId], isReordered: false },
      }),
    });
    const both = saveOnServer(laptopSaved, {
      stepChanges: toPlankChanges({
        added: [magic],
        deletedIds: [],
        order: { ids: [plankId, magicId], isReordered: false },
      }),
    });

    expect(both.steps[0]?.startSounds).toEqual([announcement, magic, whistle]);
  });

  it('keeps one announcement when both devices add it again', () => {
    const addAnnouncement = toPlankChanges({
      added: [announcement],
      deletedIds: [],
      order: { ids: [whistleId, plankId], isReordered: false },
    });

    const once = saveOnServer(toPlankTask([whistle]), { stepChanges: addAnnouncement });
    const twice = saveOnServer(once, { stepChanges: addAnnouncement });

    expect(twice.steps[0]?.startSounds).toEqual([whistle, announcement]);
  });

  it('keeps the order that the server receives last', () => {
    const laptopSaved = saveOnServer(toPlankTask([announcement, whistle, magic]), {
      stepChanges: toPlankChanges({
        added: [],
        deletedIds: [],
        order: { ids: [whistleId, plankId, magicId], isReordered: true },
      }),
    });
    const both = saveOnServer(laptopSaved, {
      stepChanges: toPlankChanges({
        added: [],
        deletedIds: [],
        order: { ids: [magicId, plankId, whistleId], isReordered: true },
      }),
    });

    expect(both.steps[0]?.startSounds).toEqual([magic, announcement, whistle]);
  });

  it('keeps a new sound of one device and a new title of the other', () => {
    const renamed = saveOnServer(toPlankTask(), {
      stepChanges: {
        groups: { added: [], changed: [], deletedIds: [] },
        steps: { added: [], changed: [{ id: plankId, title: 'Long plank' }], deletedIds: [] },
      },
    });
    const both = saveOnServer(renamed, {
      stepChanges: toPlankChanges({ added: [magic], deletedIds: [] }),
    });

    expect(both.steps).toMatchObject([{ title: 'Long plank', startSounds: [announcement, magic] }]);
  });
});

describe('a refused save of the sounds of a step', () => {
  it('keeps only the sound that a newer accepted save did not remove', () => {
    const refused = {
      id: 'refused',
      refusal: 'taskLocked',
      change: {
        type: 'updateTask' as const,
        request: {
          ...task,
          stepChanges: toPlankChanges({ added: [whistle, magic], deletedIds: [] }),
        },
      },
    };
    const accepted = {
      id: 'accepted',
      change: {
        type: 'updateTask' as const,
        request: { ...task, stepChanges: toPlankChanges({ added: [], deletedIds: [whistleId] }) },
      },
    };

    const { shortened, removedIds } = toAcceptance(
      [refused, { ...accepted, refusal: null }],
      accepted
    );

    expect(removedIds).toEqual(['accepted']);
    expect(shortened).toMatchObject([
      {
        id: 'refused',
        change: {
          request: { stepChanges: toPlankChanges({ added: [magic], deletedIds: [] }) },
        },
      },
    ]);
  });

  it('forgets the refused save when the accepted save has the same sound', () => {
    const request = {
      ...task,
      stepChanges: toPlankChanges({ added: [magic], deletedIds: [] }),
    };
    const change = { type: 'updateTask' as const, request };
    const accepted = { id: 'accepted', change };

    const acceptance = toAcceptance(
      [
        { id: 'refused', refusal: 'taskLocked', change },
        { ...accepted, refusal: null },
      ],
      accepted
    );

    expect(acceptance).toEqual({
      removedIds: ['accepted', 'refused'],
      shortened: [],
      requeuedIds: [],
    });
  });
});
