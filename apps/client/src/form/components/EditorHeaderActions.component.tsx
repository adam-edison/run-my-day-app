import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Redo2 from 'lucide-react-native/icons/redo-2';
import Undo2 from 'lucide-react-native/icons/undo-2';

import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { EditorHeaderActionsProps } from '../editor.domain';
import { EditorMenu } from './EditorMenu.component';
import { IconButton } from './IconButton.component';

export function EditorHeaderActions({
  phase,
  backLabel,
  undoControls,
  menuItems,
  onLeave,
  onClose,
}: EditorHeaderActionsProps) {
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const canAct = phase === 'ready' || !isLoaded;
  const { canUndo, canRedo, onUndo, onRedo } = undoControls;

  useScreenHeaderActions({
    start: (
      <IconButton
        label={backLabel}
        icon={ArrowLeft}
        isInBar
        disabled={!canAct}
        onPress={isLoaded ? onLeave : onClose}
      />
    ),
    end: isLoaded ? (
      <>
        <IconButton label="Undo" icon={Undo2} isInBar disabled={!canUndo} onPress={onUndo} />
        <IconButton label="Redo" icon={Redo2} isInBar disabled={!canRedo} onPress={onRedo} />
        <EditorMenu items={menuItems} />
      </>
    ) : null,
  });

  return null;
}
