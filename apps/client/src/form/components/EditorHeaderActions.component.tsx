import Archive from 'lucide-react-native/icons/archive';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from './IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { EditorHeaderActionsProps } from '../editor.domain';

export function EditorHeaderActions({
  phase,
  backLabel,
  archiveLabel,
  isArchived,
  canArchive,
  onLeave,
  onClose,
  onArchive,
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
      <IconButton
        label={archiveLabel}
        icon={isArchived ? ArchiveRestore : Archive}
        isInBar
        disabled={!canAct || !canArchive}
        onPress={onArchive}
      />
    ) : null,
  });

  return null;
}
