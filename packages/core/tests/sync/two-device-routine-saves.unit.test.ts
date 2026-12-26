import { describe, expect, it } from 'vitest';

import type { SavedRoutine } from '../../src/routine/routine';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { saveRoutineOnServer } from '../_fixtures/sync/two-device-routine';

const showerEntryId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const vitaminsEntryId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('saves of one routine from two devices', () => {
  it('keeps an added entry from one device and a new name from the other', () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine: SavedRoutine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-15T06:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: null,
      entries: [{ id: showerEntryId, taskId: shower.id }],
    };

    const added = saveRoutineOnServer(routine, [shower, vitamins], {
      entryChanges: {
        added: [{ id: vitaminsEntryId, taskId: vitamins.id }],
        deletedIds: [],
        order: { ids: [showerEntryId, vitaminsEntryId], isReordered: false },
      },
    });
    const both = saveRoutineOnServer(added, [shower, vitamins], { name: 'Early routine' });

    expect(both.name).toBe('Early routine');
    expect(both.entries).toEqual([
      { id: showerEntryId, taskId: shower.id },
      { id: vitaminsEntryId, taskId: vitamins.id },
    ]);
  });

  it('keeps an entry removed when the other device moves it', () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine: SavedRoutine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-15T06:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: null,
      entries: [
        { id: showerEntryId, taskId: shower.id },
        { id: vitaminsEntryId, taskId: vitamins.id },
      ],
    };

    const removed = saveRoutineOnServer(routine, [shower, vitamins], {
      entryChanges: { added: [], deletedIds: [vitaminsEntryId] },
    });
    const both = saveRoutineOnServer(removed, [shower, vitamins], {
      entryChanges: {
        added: [],
        deletedIds: [],
        order: { ids: [vitaminsEntryId, showerEntryId], isReordered: true },
      },
    });

    expect(both.entries).toEqual([{ id: showerEntryId, taskId: shower.id }]);
  });
});
