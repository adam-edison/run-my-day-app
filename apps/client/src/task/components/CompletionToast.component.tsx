import type { CompletionToastProps } from '../completion.domain';
import { UndoToast } from './UndoToast.component';

export function CompletionToast({ nextDueText, canUndo, onUndo, onClose }: CompletionToastProps) {
  return (
    <UndoToast
      message={nextDueText === null ? null : `Completed. Next due ${nextDueText}.`}
      undoLabel="Undo the completion"
      hasUndo
      canUndo={canUndo}
      onUndo={onUndo}
      onClose={onClose}
    />
  );
}
