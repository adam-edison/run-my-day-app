import { ClosableToast } from '../../layout/components/ClosableToast.component';
import type { OpenTask } from '../open-task.domain';
import { UNDO_SPLIT_LABEL } from '../step-split.messages';
import { CompletionToast } from './CompletionToast.component';
import { UndoToast } from './UndoToast.component';

export function TaskEditorToast({ editor }: Pick<OpenTask, 'editor'>) {
  const { state, completion, dropNotice, splitNotice } = editor;

  if (dropNotice.message) {
    return <ClosableToast message={dropNotice.message} onClose={dropNotice.close} />;
  }

  if (splitNotice.message !== null) {
    return (
      <UndoToast
        message={splitNotice.message}
        undoLabel={UNDO_SPLIT_LABEL}
        canUndo={state.canUndo}
        onUndo={editor.undo}
        onClose={splitNotice.close}
      />
    );
  }

  return (
    <CompletionToast
      message={completion.message}
      canUndo={state.canUndo}
      onUndo={editor.undo}
      onClose={editor.closeCompletion}
    />
  );
}
