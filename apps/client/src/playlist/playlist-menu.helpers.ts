import Archive from 'lucide-react-native/icons/archive';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';

import type { EditorMenuItem } from '../form/editor.domain';
import type { usePlaylistEditor } from './hooks/use-playlist-editor.hook';

export function toPlaylistMenuItems({
  state,
  archive,
  restore,
}: ReturnType<typeof usePlaylistEditor>): EditorMenuItem[] {
  const isDisabled = state.phase !== 'ready';
  return state.isArchived
    ? [{ label: 'Restore playlist', icon: ArchiveRestore, isDisabled, onPress: restore }]
    : [{ label: 'Archive playlist', icon: Archive, isDisabled, onPress: archive }];
}
