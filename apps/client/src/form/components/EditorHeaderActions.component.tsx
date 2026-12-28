import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { EditorHeaderActionsProps } from '../editor.domain';
import { BarUndoRedo } from './BarUndoRedo.component';
import { EditorMenu } from './EditorMenu.component';
import { IconButton } from './IconButton.component';

export function EditorHeaderActions({
  phase,
  backLabel,
  undoControls,
  menuItems,
  extraAction,
  onLeave,
  onClose,
}: EditorHeaderActionsProps) {
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const canAct = phase === 'ready' || !isLoaded;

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
        {undoControls !== null && <BarUndoRedo {...undoControls} />}
        {extraAction}
        <EditorMenu items={menuItems} />
      </>
    ) : null,
  });

  return null;
}
