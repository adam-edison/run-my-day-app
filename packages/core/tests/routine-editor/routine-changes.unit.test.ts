import { describe, expect, it } from 'vitest';

import {
  findDraftCycle,
  hasRoutineChanges,
  parseRoutineChanges,
} from '../../src/routine-editor/routine-changes.helpers';

describe('routine changes', () => {
  it('finds no change in a routine as it was loaded', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const routine = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task }],
    };
    const entries = [
      {
        key: 'shower',
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        loopCount: 1,
        task,
      },
    ];

    expect(hasRoutineChanges(routine, { name: 'Morning routine', entries })).toBe(false);
  });

  it('finds a change when two entries swap places', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const vitamins = { ...task, id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Vitamins' };
    const routine = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [
        { id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task },
        { id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8bad22', loopCount: 1, task: vitamins },
      ],
    };
    const entries = [
      { key: 'b', id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8bad22', loopCount: 1, task: vitamins },
      { key: 'a', id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task },
    ];

    expect(hasRoutineChanges(routine, { name: 'Morning routine', entries })).toBe(true);
  });

  it('finds a change when an entry loops 3 times', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Push-ups',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const routine = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Circuit routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task }],
    };
    const entries = [{ key: 'a', id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 3, task }];

    expect(hasRoutineChanges(routine, { name: 'Circuit routine', entries })).toBe(true);
  });

  it('refuses an entry loop count of 0', () => {
    const task = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Push-ups',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [],
    };
    const entries = [{ key: 'new-1', loopCount: 0, task }];

    const changes = parseRoutineChanges({ name: 'Circuit routine', entries });

    expect(changes.error?.issues.map(issue => issue.path)).toEqual([['entries', 0, 'loopCount']]);
  });

  it('finds Morning routine inside its own draft, named without surrounding spaces', () => {
    const morning = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const entries = [{ key: 'new-1', loopCount: 1, routine: morning }];

    const cycle = findDraftCycle('9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071', {
      name: '  Morning  ',
      entries,
    });

    expect(cycle).toEqual(['Morning', 'Morning routine']);
  });

  it('refuses a name with only spaces', () => {
    const changes = parseRoutineChanges({ name: '   ', entries: [] });

    expect(changes.error?.issues.map(issue => issue.message)).toEqual(['Enter a name.']);
  });

  it('trims the name of a routine with no entries', () => {
    const changes = parseRoutineChanges({ name: '  Morning routine  ', entries: [] });

    expect(changes.data).toEqual({ name: 'Morning routine', entries: [] });
  });
});
