import Play from 'lucide-react-native/icons/play';
import { useState } from 'react';
import { View } from 'react-native';

import { FIELD_ERROR_LEAVE_REASON } from '../../form/autosave.messages';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { EditorHeading } from '../../form/components/EditorHeading.component';
import { IconButton } from '../../form/components/IconButton.component';
import { LeaveConfirmation } from '../../form/components/LeaveConfirmation.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScrollToTop } from '../../layout/hooks/use-scroll-to-top.hook';
import { usePlaylistPlayer } from '../../music-player/hooks/use-playlist-player.hook';
import { useBackLabel } from '../../navigation/hooks/use-back-label.hook';
import { usePlaylistEditor } from '../hooks/use-playlist-editor.hook';
import { toPlaylistMenuItems } from '../playlist-menu.helpers';
import type { PlaylistEditorScreenProps } from '../playlist.domain';
import { toPlaylistEditorError } from '../playlist.messages';
import { AddTracksSheet } from './AddTracksSheet.component';
import { PlaylistEditorMessage } from './PlaylistEditorMessage.component';
import { PlaylistOrderRow } from './PlaylistOrderRow.component';
import { PlaylistTrackList } from './PlaylistTrackList.component';

export function PlaylistEditorScreen({ id, onDone }: PlaylistEditorScreenProps) {
  const editor = usePlaylistEditor(id, onDone);
  const { state } = editor;
  const { phase, isArchived, order, entries } = state;
  const player = usePlaylistPlayer({ id, order, places: entries });
  const [isAddingTracks, setIsAddingTracks] = useState(false);
  useScreenTitle(state.name);
  const showReason = useScrollToTop();
  useScreenSaveStatus(state.saveStatus, isArchived ? 'Archived, read-only' : null, showReason);
  const backLabel = useBackLabel('playlists');
  const canEdit = phase === 'ready' && !isArchived;
  const error = toPlaylistEditorError(state.rejection, state.unconfirmedChange);

  if (phase === 'done') {
    return null;
  }

  return (
    <>
      <EditorHeaderActions
        phase={phase}
        backLabel={backLabel}
        undoControls={null}
        menuItems={toPlaylistMenuItems(editor)}
        extraAction={
          <IconButton
            label={`Play ${state.name}`}
            icon={Play}
            isInBar
            disabled={player.isAppSpeaking}
            onPress={player.playAll}
          />
        }
        onLeave={editor.requestLeave}
        onClose={onDone}
      />
      {phase === 'loading' || phase === 'loadFailed' ? (
        <PlaylistEditorMessage phase={phase} error={error} onRetry={editor.retryLoad} />
      ) : (
        <View role="form" aria-label="Edit playlist">
          <EditorHeading
            name={state.name}
            nameError={state.nameError}
            reasons={[error]}
            canEdit={canEdit}
            onChangeName={editor.changeName}
          />
          <PlaylistOrderRow order={order} canEdit={canEdit} onChoose={editor.chooseOrder} />
          <PlaylistTrackList
            state={state}
            canEdit={canEdit}
            player={player}
            entryActions={editor.entryActions}
            onOpenTracks={() => setIsAddingTracks(true)}
          />
          <AddTracksSheet
            isOpen={isAddingTracks && !isArchived}
            notice={editor.addedNotice}
            onAdd={editor.addTrack}
            onClose={() => setIsAddingTracks(false)}
          />
          <LeaveConfirmation
            isOpen={phase === 'confirmingLeave'}
            reason={FIELD_ERROR_LEAVE_REASON}
            onLeave={editor.leaveWithoutChange}
            onCancel={editor.cancelLeave}
          />
        </View>
      )}
    </>
  );
}
