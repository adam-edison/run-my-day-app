import { assertEvent } from 'xstate';

import { toggleStepKey } from './step-selection.helpers';
import type { TaskEditorPieceInput } from './task-editor.domain';

export function toToggledSelection({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'stepToggled');
  const selectedKeys = toggleStepKey(context.draft, context.selectedKeys, event.key);
  return { selectedKeys };
}

export function toAllSelected({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'allSelected');
  return { selectedKeys: event.keys };
}
