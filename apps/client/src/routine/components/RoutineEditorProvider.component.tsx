import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { useRoutineEditor } from '../hooks/use-routine-editor.hook';
import { RoutineEditorContext } from '../routine-editor.context';
import type { RoutineEditorProviderProps } from '../routine.domain';

export function RoutineEditorProvider({ id, onDone, children }: RoutineEditorProviderProps) {
  const editor = useRoutineEditor(id, onDone);

  return (
    <RoutineEditorContext value={editor}>
      {children}
      <EditorConfirmations
        archiveTitle="Archive this routine?"
        phase={editor.state.phase}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </RoutineEditorContext>
  );
}
