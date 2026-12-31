import CheckCheck from 'lucide-react-native/icons/check-check';
import Plus from 'lucide-react-native/icons/plus';
import { View } from 'react-native';

import { SelectionBar } from '../../form/components/SelectionBar.component';
import { SortableEntryList } from '../../form/components/SortableEntryList.component';
import { WordButton } from '../../form/components/WordButton.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useShownEntries } from '../../music-library/hooks/use-shown-entries.hook';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import type { PlaylistTrackListProps } from '../playlist.domain';
import { toTracksText } from '../playlist.messages';
import { PlaylistTrackRow } from './PlaylistTrackRow.component';

export function PlaylistTrackList({
  state,
  canEdit,
  player,
  entryActions,
  onOpenTracks,
}: PlaylistTrackListProps) {
  const { entries, isArchived, isSelecting, selectedKeys } = state;
  const { startSelecting, stopSelecting } = entryActions;
  const shownEntries = useShownEntries(entries);
  useScreenTools(
    isSelecting ? (
      <SelectionBar
        label="Selected tracks"
        removeLabel="Remove from playlist"
        undoControls={null}
        selectedCount={selectedKeys.length}
        entryCount={entries.length}
        canEdit={canEdit}
        entryActions={entryActions}
      />
    ) : null
  );

  return (
    <View>
      <SectionHeader title="Tracks" detail={toTracksText(shownEntries)}>
        {!isArchived && (
          <>
            <WordButton
              text="Select"
              icon={CheckCheck}
              isDisabled={!canEdit || entries.length === 0}
              onPress={isSelecting ? stopSelecting : startSelecting}
            />
            <WordButton
              text="Add"
              label="Add tracks"
              icon={Plus}
              isStrong
              isDisabled={!canEdit}
              onPress={onOpenTracks}
            />
          </>
        )}
      </SectionHeader>
      {entries.length === 0 ? (
        <PageNote>No tracks yet.</PageNote>
      ) : (
        <SortableEntryList
          label="Tracks in this playlist"
          entries={shownEntries}
          canSort={canEdit}
          entryActions={entryActions}
          renderEntry={(entry, index) => (
            <PlaylistTrackRow
              entry={entry}
              index={index}
              canEdit={canEdit && !isSelecting}
              isArchived={isArchived}
              isSelected={selectedKeys.includes(entry.key)}
              player={player}
              onMoveEntry={entryActions.moveEntry}
              onToggleSelected={isSelecting ? entryActions.toggleEntry : null}
            />
          )}
        />
      )}
    </View>
  );
}
