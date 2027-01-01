import type { CompletionToastProps } from '../completion.domain';
import { UndoToast } from './UndoToast.component';

export function CompletionToast(props: CompletionToastProps) {
  return <UndoToast {...props} undoLabel="Undo the completion" />;
}
