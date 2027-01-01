import { describe, expect, it } from 'vitest';

import type { SavedRoutine } from '../../src/routine/routine';
import { saveRoutineOnServer } from '../_fixtures/sync/two-device-routine';
import { saveOnServer, toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const nothing = { added: [], changed: [], deletedIds: [] };

describe('announcement settings changed on one device and another field on the other', () => {
  it('keeps the start of a step off and its new title', () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);

    const turnedOff = saveOnServer(task, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: dishesId, announcesStart: false }] },
      },
    });
    const both = saveOnServer(turnedOff, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: dishesId, title: 'Wash dishes' }] },
      },
    });

    expect(both.steps).toMatchObject([{ title: 'Wash dishes', announcesStart: false }]);
  });

  it('keeps "Resuming" of a task off and its new title', () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);

    const turnedOff = saveOnServer(task, { announcesResuming: false });
    const both = saveOnServer(turnedOff, { title: 'Clean the kitchen' });

    expect(both).toMatchObject({ title: 'Clean the kitchen', announcesResuming: false });
  });

  it('keeps the start of a routine off, its end off, and its new name', () => {
    const routine: SavedRoutine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-15T06:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: null,
      entries: [],
    };

    const startOff = saveRoutineOnServer(routine, [], { announcesStart: false });
    const renamed = saveRoutineOnServer(startOff, [], { name: 'Early routine' });
    const all = saveRoutineOnServer(renamed, [], { announcesEnd: false });

    expect(all).toMatchObject({
      name: 'Early routine',
      announcesStart: false,
      announcesEnd: false,
    });
  });

  it('keeps the choice for the music from one device and its level from the other', () => {
    const routine: SavedRoutine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-15T06:00:00.000Z',
      name: 'Morning routine',
      isArchived: false,
      lastRunAt: null,
      entries: [],
    };

    const paused = saveRoutineOnServer(routine, [], { announcementMusic: 'pause' });
    const lowered = saveRoutineOnServer(paused, [], { loweredMusicPercent: 25 });
    const all = saveRoutineOnServer(lowered, [], { rewindsMusic: true });
    const last = saveRoutineOnServer(all, [], { announcementMusic: 'lower' });

    expect(all).toMatchObject({
      announcementMusic: 'pause',
      loweredMusicPercent: 25,
      rewindsMusic: true,
    });
    expect(last).toMatchObject({ announcementMusic: 'lower', loweredMusicPercent: 25 });
  });
});
