import { waitFor } from 'xstate';

import type { RoutineRunState } from './routine-run.domain';
import type { RunListActor } from './run-list.domain';
import { toRoutineRunState } from './run-list-state.helpers';

export async function moveRunHere(actor: RunListActor): Promise<RoutineRunState> {
  actor.send({ type: 'runHere' });
  const snapshot = await waitFor(actor, current => !current.matches({ open: 'moving' }));
  return toRoutineRunState(snapshot);
}
