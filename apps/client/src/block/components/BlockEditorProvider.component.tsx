import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import type { BlockEditorProviderProps } from '../block.domain';
import { BlockEditorContext } from '../block-editor.context';
import { useBlockEditor } from '../hooks/use-block-editor.hook';

export function BlockEditorProvider({ id, onDone, children }: BlockEditorProviderProps) {
  const editor = useBlockEditor(id, onDone);

  return (
    <BlockEditorContext value={editor}>
      {children}
      <EditorConfirmations
        archiveTitle="Archive this block?"
        archiveDetail="Its calendar events stop starting it."
        phase={editor.state.phase}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </BlockEditorContext>
  );
}
