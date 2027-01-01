import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScrollToTop } from '../../layout/hooks/use-scroll-to-top.hook';
import { useBackLabel } from '../../navigation/hooks/use-back-label.hook';
import type { BlockEditorScreenProps } from '../block.domain';
import { toBlockMenuItems } from '../block-menu.helpers';
import { toBlockEditorError } from '../block.messages';
import { useBlockEditor } from '../hooks/use-block-editor.hook';
import { useBlockLists } from '../hooks/use-block-lists.hook';
import { BlockEditorForm } from './BlockEditorForm.component';
import { BlockEditorMessage } from './BlockEditorMessage.component';

export function BlockEditorScreen({ id, onDone }: BlockEditorScreenProps) {
  const editor = useBlockEditor(id, onDone);
  const { hasFailed, moment, refresh } = useBlockLists();
  const { state } = editor;
  const { phase, isArchived, saveStatus } = state;
  useScreenTitle(state.name);
  const showReason = useScrollToTop();
  useScreenSaveStatus(saveStatus, isArchived ? 'Archived, read-only' : null, showReason);
  const backLabel = useBackLabel('blocks');

  if (phase === 'done') {
    return null;
  }

  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';

  return (
    <>
      <EditorHeaderActions
        phase={phase}
        backLabel={backLabel}
        undoControls={isArchived ? null : editor.undoControls}
        menuItems={toBlockMenuItems(editor)}
        onLeave={editor.requestLeave}
        onClose={onDone}
      />
      {isLoaded && moment !== null ? (
        <BlockEditorForm id={id} editor={editor} moment={moment} />
      ) : (
        <BlockEditorMessage
          hasFailed={hasFailed || phase === 'loadFailed'}
          error={toBlockEditorError(state.problem, null)}
          onRetry={() => {
            editor.retryLoad();
            refresh();
          }}
        />
      )}
    </>
  );
}
