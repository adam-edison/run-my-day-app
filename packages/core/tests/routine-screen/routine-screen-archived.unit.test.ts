import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createRoutineScreenMachine } from '../../src/routine-screen/routine-screen.machine';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('archived routines on the Routines page', () => {
  it('lists the Morning routine and leaves out the archived Cleaning routine', async () => {
    const morning = toRoutine('Morning routine', []);
    const cleaning = { ...toRoutine('Cleaning routine', []), isArchived: true };
    const routineApi = {
      listRoutines: vi.fn().mockResolvedValue([morning, cleaning]),
      createRoutine: vi.fn(),
    };
    const actor = createActor(createRoutineScreenMachine(routineApi, { clearName: vi.fn() }));
    actor.start();

    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.routines.map(routine => routine.name)).toEqual([
      'Morning routine',
    ]);
    actor.stop();
  });
});
