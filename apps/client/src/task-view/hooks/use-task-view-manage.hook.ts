import type {
  TaskViewPickerEvent,
  TaskViewPickerSnapshot,
} from '@run-my-day/core/task-view-picker';

import { useRef, useState } from 'react';

import type { DeleteViewProps, RenameViewProps } from '../task-view.domain';
import {
  DELETE_FAILED_MESSAGE,
  RENAME_FAILED_MESSAGE,
  VIEW_DELETED_ELSEWHERE_MESSAGE,
} from '../task-view.messages';
import { useViewBlocksText } from './use-view-blocks-text.hook';

export function useTaskViewManage(
  snapshot: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
) {
  const { context } = snapshot;
  const managedViewId = useRef<string | null>(null);
  const [focusReturnViewId, setFocusReturnViewId] = useState<string | null>(null);

  const blocksText = useViewBlocksText(context.deletingViewId);

  const renameViewProps: RenameViewProps = {
    isOpen: context.renamingViewId !== null,
    isSaving: snapshot.matches({ ready: { rename: 'renaming' } }),
    name: context.renameName,
    nameProblem: context.renameProblem,
    problem: toRenameFailure(context.isRenamedViewMissing, context.hasRenameFailed),
    onClose: () => send({ type: 'renameClosed' }),
    onPressOutside: () => send({ type: 'renameLeft' }),
    onNameChange: name => send({ type: 'renameNameChanged', name }),
    onSave: () => send({ type: 'renameRequested' }),
    onDismiss: () => setFocusReturnViewId(managedViewId.current),
  };

  const deleteViewProps: DeleteViewProps = {
    isOpen: context.deletingViewId !== null && blocksText !== null,
    detail: blocksText ?? '',
    isDeleting: snapshot.matches({ ready: { delete: 'deleting' } }),
    problem: context.hasDeleteFailed ? DELETE_FAILED_MESSAGE : null,
    onConfirm: () => send({ type: 'deleteConfirmed' }),
    onCancel: () => send({ type: 'deleteClosed' }),
    onDismiss: () => setFocusReturnViewId(managedViewId.current),
  };

  return {
    renameViewProps,
    deleteViewProps,
    focusReturnViewId,
    clearFocusReturn: () => setFocusReturnViewId(null),
    renameView(id: string): void {
      managedViewId.current = id;
      send({ type: 'renameOpened', id });
    },
    deleteView(id: string): void {
      managedViewId.current = id;
      send({ type: 'deleteOpened', id });
    },
  };
}

function toRenameFailure(isRenamedViewMissing: boolean, hasRenameFailed: boolean): string | null {
  if (isRenamedViewMissing) {
    return VIEW_DELETED_ELSEWHERE_MESSAGE;
  }

  return hasRenameFailed ? RENAME_FAILED_MESSAGE : null;
}
