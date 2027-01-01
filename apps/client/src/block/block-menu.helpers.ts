import Archive from 'lucide-react-native/icons/archive';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';
import Calendar from 'lucide-react-native/icons/calendar';

import type { EditorMenuItem } from '../form/editor.domain';
import type { useBlockEditor } from './hooks/use-block-editor.hook';

export function toBlockMenuItems(
  { state, requestArchive, restore }: ReturnType<typeof useBlockEditor>,
  onOpenPlan: () => void
): EditorMenuItem[] {
  const isDisabled = state.phase !== 'ready';
  return [
    { label: 'Plan', icon: Calendar, onPress: onOpenPlan },
    state.isArchived
      ? { label: 'Restore block', icon: ArchiveRestore, isDisabled, onPress: restore }
      : { label: 'Archive block', icon: Archive, isDisabled, onPress: requestArchive },
  ];
}
