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
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
    };
    const device = {
      tasks: [{ ...vitamins, title: 'Take vitamins' }, payRent],
      routines: [],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
    };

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
    const noOthers = {
      labels: [],
      ownSounds: [],
      tasks: [],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
    };
    const server = { ...noOthers, routines: [cleaning, serverWeekday, morning] };
    const device = { ...noOthers, routines: [deviceCleaning, weekday, morning] };

    const kept = toKeptCopy(server, device, [cleaning.id]);

    expect(kept.routines).toEqual([cleaning, serverWeekday, morning]);
  });

  it('keeps the device order of a view whose order was refused, and drops a view that the server no longer has', () => {
    const payRentId = '6a2b3c4d-0000-4000-8000-000000000011';
    const buyMilkId = '6a2b3c4d-0000-4000-8000-000000000012';
    const errands = {
      id: '6a2b3c4d-0000-4000-8000-000000000001',
      createdAt: '2026-12-16T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder: [payRentId, buyMilkId],
      limit: null,
    };
    const reading = { ...errands, id: '6a2b3c4d-0000-4000-8000-000000000002', name: 'Reading' };
    const deviceErrands = { ...errands, manualOrder: [buyMilkId, payRentId] };
    const noOthers = {
      labels: [],
      ownSounds: [],
      tasks: [],
      routines: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
    };
    const server = { ...noOthers, taskViews: [errands] };
    const device = { ...noOthers, taskViews: [deviceErrands, reading] };

    const kept = toKeptCopy(server, device, [errands.id]);

    expect(kept.taskViews).toEqual([deviceErrands]);
  });

  it('keeps the device name of a playlist whose rename was refused, and takes the server name of the other', () => {
    const kitchen = {
      id: '7a2b3c4d-0000-4000-8000-000000000001',
      createdAt: '2026-12-16T10:00:00.000Z',
      name: 'Kitchen',
      isArchived: false,
      order: 'inOrder' as const,
      entries: [],
    };
    const focus = { ...kitchen, id: '7a2b3c4d-0000-4000-8000-000000000002', name: 'Focus' };
    const noOthers = {
      labels: [],
      ownSounds: [],
      tasks: [],
      routines: [],
      taskViews: [],
      blocks: [],
      playedTracks: [],
    };
    const server = { ...noOthers, playlists: [kitchen, { ...focus, name: 'Deep focus' }] };
    const device = { ...noOthers, playlists: [{ ...kitchen, name: 'Cooking' }, focus] };

    const kept = toKeptCopy(server, device, [kitchen.id]);

    expect(kept.playlists.map(playlist => playlist.name)).toEqual(['Cooking', 'Deep focus']);
  });
});
