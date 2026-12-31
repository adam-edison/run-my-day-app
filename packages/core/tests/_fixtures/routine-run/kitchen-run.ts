import { vi } from 'vitest';

import { type RunListActor, toRoutineRunState } from '../../../src/routine-run/routine-run';
import { toTask } from '../routine-editor/ready-routine-editor';
import { openRunList, toRunRequest } from './run-list';

export async function startKitchen() {
  const { actor } = openRunList({
    Kitchen: [toTask('Dishes', 600), toTask('Counters', 300), toTask('Floor', 1200)],
  });
  actor.send(toRunRequest('Kitchen', 'kitchen-run'));
  await vi.advanceTimersByTimeAsync(0);
  return actor;
}

export function readCurrentStep(actor: RunListActor): string | undefined {
  const { steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
  return steps[currentIndex]?.taskTitle;
}
