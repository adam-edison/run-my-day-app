import type { DueCalendarSettings } from '@run-my-day/core/due-dialog';
import { toDueHere, toNextDueText } from '@run-my-day/core/task';
import type { TaskEditorState } from '@run-my-day/core/task-editor';

import type { CompletionView } from './completion.domain';

export function toCompletionView(
  state: TaskEditorState,
  { moment, today }: DueCalendarSettings
): CompletionView {
  const { completionPhase } = state;
  const isMoving = completionPhase === 'moving';
  return {
    status: isMoving ? 'done' : state.status,
    completedDue: isMoving ? state.completedDue : null,
    isSlidingIn: completionPhase === 'moved',
    message: completionPhase === 'hidden' ? null : toCompletionMessage(state, { moment, today }),
  };
}

function toCompletionMessage(
  { completionPhase, due }: TaskEditorState,
  { moment, today }: Pick<DueCalendarSettings, 'moment' | 'today'>
): string {
  if (due.date === '') {
    return 'Completed. It is Ready again.';
  }

  const dueHere = toDueHere({ ...due, time: due.time === '' ? null : due.time }, moment);
  const dueText = toNextDueText({ due: dueHere, today });
  return completionPhase === 'stayed'
    ? `Completed. Still due ${dueText}.`
    : `Completed. Next due ${dueText}.`;
}
