import Archive from 'lucide-react-native/icons/archive';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';
import CheckCheck from 'lucide-react-native/icons/check-check';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';

import type { EditorMenuItem } from '../form/editor.domain';
import type { useRoutineEditor } from './hooks/use-routine-editor.hook';

export function toRoutineMenuItems(
  { state, entryActions, restore, requestArchive }: ReturnType<typeof useRoutineEditor>,
  outlineItem: EditorMenuItem,
  onOpenSettings: () => void
): EditorMenuItem[] {
  const { phase, isArchived, entries } = state;
  const isDisabled = phase !== 'ready';
  const selectItem = {
    label: 'Select',
    icon: CheckCheck,
    isDisabled,
    onPress: entryActions.startSelecting,
  };
  const archiveItem = isArchived
    ? { label: 'Restore routine', icon: ArchiveRestore, isDisabled, onPress: restore }
    : { label: 'Archive routine', icon: Archive, isDisabled, onPress: requestArchive };
  const settingsItem = {
    label: 'Routine settings',
    icon: SlidersHorizontal,
    onPress: onOpenSettings,
  };
  return [
    ...(!isArchived && entries.length > 0 ? [selectItem] : []),
    outlineItem,
    archiveItem,
    ...(isArchived ? [] : [settingsItem]),
  ];
}
