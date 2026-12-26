import { type MediaAction, toMediaRunEvents } from '../../../src/media-buttons/media-buttons';
import {
  type RoutineRunActor,
  toCountdownText,
  toRoutineRunState,
  toStepTimeLeft,
} from '../../../src/routine-run/routine-run';

export function pressMediaButton(actor: RoutineRunActor, action: MediaAction): void {
  const state = toRoutineRunState(actor.getSnapshot());
  toMediaRunEvents(action, state).forEach(event => actor.send(event));
}

export function readStepAndTime(actor: RoutineRunActor) {
  const state = toRoutineRunState(actor.getSnapshot());
  const timeText = toCountdownText(toStepTimeLeft(state, Date.now()));
  return [state.steps[state.currentIndex]?.taskTitle, state.phase, timeText];
}
