import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Trash2 from 'lucide-react-native/icons/trash-2';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { TaskEditorHeaderActionsProps } from '../task.domain';

export function TaskEditorHeaderActions({
  phase,
  onLeave,
  onClose,
  onDelete,
}: TaskEditorHeaderActionsProps) {
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const canAct = phase === 'ready' || !isLoaded;

  useScreenHeaderActions({
    start: (
      <IconButton
        label="Back to tasks"
        icon={ArrowLeft}
        disabled={!canAct}
        onPress={isLoaded ? onLeave : onClose}
      />
    ),
    end: isLoaded ? (
      <IconButton label="Delete task" icon={Trash2} disabled={!canAct} onPress={onDelete} />
    ) : null,
  });

  return null;
}
