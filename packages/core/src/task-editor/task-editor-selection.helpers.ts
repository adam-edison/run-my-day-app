import { assertEvent } from 'xstate';

import type { TaskEditorPieceInput } from './task-editor.domain';

export function toToggledSelection({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'stepToggled');
  const selectedKeys = toggleKey(context.selectedKeys, event.key);
  return { selectedKeys };
}

export function toggleKey(keys: string[], toggledKey: string): string[] {
  return keys.includes(toggledKey) ? keys.filter(key => key !== toggledKey) : [...keys, toggledKey];
}

export function toAllSelected({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'allSelected');
  return { selectedKeys: event.keys };
}
