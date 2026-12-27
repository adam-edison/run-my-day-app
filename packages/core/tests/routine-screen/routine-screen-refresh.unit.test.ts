import { describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import { createRoutineScreenMachine } from '../../src/routine-screen/routine-screen.machine';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine screen refresh', () => {
  it('keeps the shown routines while it loads them again, and then shows the new one', async () => {
    const morning = toRoutine('Morning routine', []);
    const evening = toRoutine('Evening routine', []);
    const listRoutines = vi
      .fn()
      .mockResolvedValueOnce([morning])
      .mockResolvedValueOnce([morning, evening]);
    const machine = createRoutineScreenMachine({ listRoutines, createRoutine: vi.fn() });
    const actor = createActor(machine).start();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    actor.send({ type: 'refreshed' });
    const during = actor.getSnapshot();
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(during.value).toBe('loading');
    expect(during.context.routines.map(routine => routine.name)).toEqual(['Morning routine']);
    expect(actor.getSnapshot().context.routines.map(routine => routine.name)).toEqual([
      'Morning routine',
      'Evening routine',
    ]);
    actor.stop();
  });

  it('shows the answer of the second load when a refresh comes during the first load', async () => {
    const evening = toRoutine('Evening routine', []);
    const listRoutines = vi
      .fn()
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce([evening]);
    const machine = createRoutineScreenMachine({ listRoutines, createRoutine: vi.fn() });
    const actor = createActor(machine).start();

    actor.send({ type: 'refreshed' });
    await waitFor(actor, snapshot => snapshot.value === 'ready');

    expect(actor.getSnapshot().context.routines.map(routine => routine.name)).toEqual([
      'Evening routine',
    ]);
    actor.stop();
  });
});
