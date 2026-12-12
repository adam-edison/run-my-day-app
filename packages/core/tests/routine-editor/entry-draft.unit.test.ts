import { describe, expect, it } from 'vitest';

import {
  addEntryDraft,
  moveEntryDraft,
  removeEntryDraft,
  toEntryDrafts,
  toEntryRequests,
} from '../../src/routine-editor/entry-draft.helpers';

describe('entry drafts in the routine editor', () => {
  it('keys each loaded entry by its ID', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const entries = [{ id, task }];

    expect(toEntryDrafts(entries)).toEqual([{ key: id, id, task }]);
  });

  it('adds a task as a new entry at the end', () => {
    const shower = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const vitamins = { ...shower, id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Vitamins' };
    const entries = [{ key: 'shower', id: 'shower', task: shower }];

    expect(addEntryDraft(entries, { task: vitamins }, 'new-1')).toEqual([
      { key: 'shower', id: 'shower', task: shower },
      { key: 'new-1', task: vitamins },
    ]);
  });

  it('moves the last entry to the top', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const entries = [
      { key: 'shower', task },
      { key: 'gym-bag', task: { ...task, title: 'Pack gym bag' } },
      { key: 'vitamins', task: { ...task, title: 'Vitamins' } },
    ];

    const moved = moveEntryDraft(entries, 'vitamins', 0);

    expect(moved.map(entry => entry.key)).toEqual(['vitamins', 'shower', 'gym-bag']);
  });

  it('keeps the order when the new position is outside the list', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const entries = [
      { key: 'shower', task },
      { key: 'vitamins', task: { ...task, title: 'Vitamins' } },
    ];

    expect(moveEntryDraft(entries, 'vitamins', 2)).toBe(entries);
  });

  it('removes only the chosen entry, even the last one', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const entries = [
      { key: 'first', task },
      { key: 'second', task },
    ];

    const removed = removeEntryDraft(entries, 'first');

    expect(removed).toEqual([{ key: 'second', task }]);
    expect(removeEntryDraft(removed, 'second')).toEqual([]);
  });

  it('sends the saved entry IDs and each entry task ID in order', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const entries = [
      { key: 'new-1', task },
      {
        key: 'shower',
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        task,
      },
    ];

    expect(toEntryRequests(entries)).toEqual([
      { taskId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' },
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        taskId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      },
    ]);
  });

  it('adds a routine as a new entry and sends its routine ID', () => {
    const cleaning = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Cleaning routine',
      entries: [],
    };

    const entries = addEntryDraft([], { routine: cleaning }, 'new-1');

    expect(entries).toEqual([{ key: 'new-1', routine: cleaning }]);
    expect(toEntryRequests(entries)).toEqual([
      { routineId: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071' },
    ]);
  });
});
