import { assertEvent } from 'xstate';

import { toggleKey } from '../editor/keyed-draft.helpers';
import type { TaskEditorPieceInput } from './task-editor.domain';

export function toToggledSelection({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'stepToggled');
  const selectedKeys = toggleKey(context.selectedKeys, event.key);
  return { selectedKeys };
}

export function toAllSelected({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'allSelected');
  return { selectedKeys: event.keys };
}
