import { toMovePlaces } from '@run-my-day/core/task-editor';

import type { MoveHandlers, StepRowsContext } from './step-list-row.domain';

export function toMoveHandlers(
  { groups, steps, openGroupKeys, stepActions }: StepRowsContext,
  key: string
): MoveHandlers {
  const { up, down } = toMovePlaces({ groups, steps }, { key, openGroupKeys });
  return {
    onMoveUp: up === null ? null : () => stepActions.moveItem(key, up),
    onMoveDown: down === null ? null : () => stepActions.moveItem(key, down),
  };
}
