import { describe, expect, it } from 'vitest';

import { toKeptCopy } from '../../src/sync/kept-copy.helpers';

describe('server copy with refused items kept', () => {
  it('keeps the device version of a refused task and takes the server version of the others', () => {
    const vitamins = {
      id: '4a2b3c4d-0000-4000-8000-000000000001',
      createdAt: '2026-12-16T10:00:00.000Z',
      title: 'Vitamins',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [],
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
    };
    const payRent = { ...vitamins, id: '4a2b3c4d-0000-4000-8000-000000000002', title: 'Pay rent' };
    const server = {
      tasks: [vitamins, { ...payRent, title: 'Pay March rent' }],
      routines: [],
    };
    const device = { tasks: [{ ...vitamins, title: 'Take vitamins' }, payRent], routines: [] };

    const kept = toKeptCopy(server, device, [vitamins.id]);

    expect(kept.tasks.map(task => task.title)).toEqual(['Take vitamins', 'Pay March rent']);
  });

  it('takes the server version of a refused routine that would now contain itself', () => {
    const cleaning = {
      id: '5a2b3c4d-0000-4000-8000-000000000001',
      createdAt: '2026-12-16T10:00:00.000Z',
      isArchived: false,
      lastRunAt: null,
      name: 'Cleaning routine',
      entries: [],
    };
    const weekday = {
      id: '5a2b3c4d-0000-4000-8000-000000000002',
      createdAt: '2026-12-16T10:00:00.000Z',
      isArchived: false,
      lastRunAt: null,
      name: 'Weekday routine',
      entries: [],
    };
    const morning = {
      id: '5a2b3c4d-0000-4000-8000-000000000003',
      createdAt: '2026-12-16T10:00:00.000Z',
      isArchived: false,
      lastRunAt: null,
      name: 'Morning routine',
      entries: [{ id: '5a2b3c4d-0000-4000-8000-000000000011', routineId: cleaning.id }],
    };
    const serverWeekday = {
      ...weekday,
      entries: [{ id: '5a2b3c4d-0000-4000-8000-000000000012', routineId: morning.id }],
    };
    const deviceCleaning = {
      ...cleaning,
      entries: [{ id: '5a2b3c4d-0000-4000-8000-000000000013', routineId: weekday.id }],
    };
    const server = { tasks: [], routines: [cleaning, serverWeekday, morning] };
    const device = { tasks: [], routines: [deviceCleaning, weekday, morning] };

    const kept = toKeptCopy(server, device, [cleaning.id]);

    expect(kept.routines).toEqual([cleaning, serverWeekday, morning]);
  });
});
