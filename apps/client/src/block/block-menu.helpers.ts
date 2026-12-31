import Archive from 'lucide-react-native/icons/archive';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';

import type { EditorMenuItem } from '../form/editor.domain';
import type { useBlockEditor } from './hooks/use-block-editor.hook';

export function toBlockMenuItems({
  state,
  requestArchive,
  restore,
}: ReturnType<typeof useBlockEditor>): EditorMenuItem[] {
  const isDisabled = state.phase !== 'ready';
  return state.isArchived
    ? [{ label: 'Restore block', icon: ArchiveRestore, isDisabled, onPress: restore }]
    : [{ label: 'Archive block', icon: Archive, isDisabled, onPress: requestArchive }];
}
