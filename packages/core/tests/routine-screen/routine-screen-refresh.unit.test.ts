import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createRoutineScreenMachine } from '../../src/routine-screen/routine-screen.machine';
import { HeldRoutineApi } from '../_fixtures/routine-screen/held-routine-api';

describe('routine screen refresh', () => {
  it('loads the routines again after a save when a refresh came during the save', async () => {
    const routineApi = new HeldRoutineApi();
    const actor = createActor(createRoutineScreenMachine(routineApi, { clearName: vi.fn() }));
    actor.start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'submitted', name: 'Morning routine' });
    actor.send({ type: 'refreshed' });
    routineApi.finishSave();
    await waitFor(actor, snapshot => snapshot.value === 'loading');
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(routineApi.listCount).toBe(2);
    actor.stop();
  });

  it('loads the routines once when no refresh came during the save', async () => {
    const routineApi = new HeldRoutineApi();
    const actor = createActor(createRoutineScreenMachine(routineApi, { clearName: vi.fn() }));
    actor.start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'submitted', name: 'Morning routine' });
    routineApi.finishSave();
    await waitFor(actor, snapshot => snapshot.context.routines.length === 1);

    expect([actor.getSnapshot().value, routineApi.listCount]).toEqual(['ready', 1]);
    actor.stop();
  });
});
