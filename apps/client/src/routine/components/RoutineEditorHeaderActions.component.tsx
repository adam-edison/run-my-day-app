import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { RoutineEditorHeaderActionsProps } from '../routine.domain';

export function RoutineEditorHeaderActions({
  phase,
  onLeave,
  onClose,
}: RoutineEditorHeaderActionsProps) {
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';

  useScreenHeaderActions({
    start: (
      <IconButton
        label="Back to routines"
        icon={ArrowLeft}
        disabled={phase === 'confirmingLeave'}
        onPress={isLoaded ? onLeave : onClose}
      />
    ),
    end: null,
  });

  return null;
}
