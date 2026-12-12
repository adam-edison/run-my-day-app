import { assertEvent } from 'xstate';

import type { TaskEditorPieceInput } from './task-editor.domain';

export function hasSelectedSteps({ context }: TaskEditorPieceInput): boolean {
  return context.selectedKeys.length > 0;
}

export function toToggledSelection({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'stepToggled');
  const isSelected = context.selectedKeys.includes(event.key);
  const selectedKeys = isSelected
    ? context.selectedKeys.filter(key => key !== event.key)
    : [...context.selectedKeys, event.key];

  return { selectedKeys };
}

export function toAllSelected({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'allSelected');
  return { selectedKeys: event.keys };
}
