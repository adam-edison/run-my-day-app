import {
  type RunListActor,
  toRoutineRunState,
  toRunListState,
} from '../../../src/routine-run/routine-run';
import { toView } from '../routine/routine-views';
import { taggedCleaning } from './view-run';

export function toKitchenCare(minutes: number) {
  return toView('Kitchen care view', {
    filter: taggedCleaning,
    limit: { unit: 'minutes', count: minutes },
  });
}

export function readMessage(actor: RunListActor) {
  return toRunListState(actor.getSnapshot()).message;
}

export function readUnplayed(actor: RunListActor): string[] {
  const { tooLongSteps } = toRoutineRunState(actor.getSnapshot());
  return tooLongSteps.map(step => step.stepTitle);
}
