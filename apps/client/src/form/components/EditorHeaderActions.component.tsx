import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Trash2 from 'lucide-react-native/icons/trash-2';

import { IconButton } from './IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { EditorHeaderActionsProps } from '../editor.domain';

export function EditorHeaderActions({
  phase,
  backLabel,
  deleteLabel,
  onLeave,
  onClose,
  onDelete,
}: EditorHeaderActionsProps) {
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const canAct = phase === 'ready' || !isLoaded;

  useScreenHeaderActions({
    start: (
      <IconButton
        label={backLabel}
        icon={ArrowLeft}
        disabled={!canAct}
        onPress={isLoaded ? onLeave : onClose}
      />
    ),
    end: isLoaded ? (
      <IconButton label={deleteLabel} icon={Trash2} disabled={!canAct} onPress={onDelete} />
    ) : null,
  });

  return null;
}
