import type {
  TaskViewPickerEvent,
  TaskViewPickerSnapshot,
} from '@run-my-day/core/task-view-picker';

import type { DeleteViewProps, RenameViewProps } from '../task-view.domain';
import { DELETE_FAILED_MESSAGE, RENAME_FAILED_MESSAGE } from '../task-view.messages';

export function useTaskViewManage(
  snapshot: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
) {
  const { context } = snapshot;

  const renameViewProps: RenameViewProps = {
    isOpen: context.renamingViewId !== null,
    isSaving: snapshot.matches({ ready: { rename: 'renaming' } }),
    name: context.renameName,
    nameProblem: context.renameProblem,
    problem: context.hasRenameFailed ? RENAME_FAILED_MESSAGE : null,
    onClose: () => send({ type: 'renameClosed' }),
    onNameChange: name => send({ type: 'renameNameChanged', name }),
    onSave: () => send({ type: 'renameRequested' }),
  };

  const deleteViewProps: DeleteViewProps = {
    isOpen: context.deletingViewId !== null,
    isDeleting: snapshot.matches({ ready: { delete: 'deleting' } }),
    problem: context.hasDeleteFailed ? DELETE_FAILED_MESSAGE : null,
    onConfirm: () => send({ type: 'deleteConfirmed' }),
    onCancel: () => send({ type: 'deleteClosed' }),
  };

  return {
    renameViewProps,
    deleteViewProps,
    renameView: (id: string) => send({ type: 'renameOpened', id }),
    deleteView: (id: string) => send({ type: 'deleteOpened', id }),
  };
}
