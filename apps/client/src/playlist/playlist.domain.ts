import type { CatalogTrack } from '@run-my-day/core/music-library';
import type {
  Playlist,
  PlaylistApiInterface,
  PlaylistOrder,
  PlaylistTrack,
} from '@run-my-day/core/playlist';
import type { PlaylistEditorState } from '@run-my-day/core/playlist-editor';

import type { ShownEntry } from '../music-library/music-library.domain';
import type { PlaylistPlayer } from '../music-player/music-player.domain';
import type { EntryActions } from '../form/row-controls.domain';
import type { Notice } from '../layout/screen.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface PlaylistApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type PlaylistServerInterface = Omit<PlaylistApiInterface, 'listPlaylists' | 'getPlaylist'>;

export const highlightMilliseconds = 5000;

export const playlistTrackHeight = 48;

export interface NewPlaylistInput {
  onAdded: (id: string) => void;
  onUnconfirmed: () => void;
}

export interface NewPlaylistDialogProps {
  isOpen: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  addedName: string | null;
  onChangeName: (name: string) => void;
  onAdd: () => void;
  onAddNext: () => void;
  onClose: () => void;
}

export interface PlaylistsLineProps {
  foundCount: number;
  playlistCount: number;
  search: string;
  onSearch: (text: string) => void;
  onAdd: () => void;
}

export interface PlaylistRowProps {
  playlist: Playlist;
  isStriped: boolean;
  isHighlighted: boolean;
}

export interface ArchivedPlaylistRowProps {
  playlist: Playlist;
  index: number;
}

export interface ArchivedPlaylistsLinkProps {
  count: number;
  isStriped: boolean;
}

export interface PlaylistLoadMessageProps {
  phase: 'loading' | 'loadFailed';
  onRetry: () => void;
}

export interface PlaylistEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface PlaylistEditorMessageProps {
  phase: 'loading' | 'loadFailed';
  error: string | null;
  onRetry: () => void;
}

export interface PlaylistTrackListProps {
  state: PlaylistEditorState;
  canEdit: boolean;
  player: PlaylistPlayer;
  entryActions: EntryActions;
  onOpenTracks: () => void;
}

export interface PlaylistTrackRowProps {
  entry: ShownEntry;
  index: number;
  canEdit: boolean;
  isArchived: boolean;
  isSelected: boolean;
  player: PlaylistPlayer;
  onMoveEntry: (key: string, toIndex: number) => void;
  onToggleSelected: ((key: string) => void) | null;
}

export interface PlaylistOrderRowProps {
  order: PlaylistOrder;
  canEdit: boolean;
  onChoose: (order: PlaylistOrder) => void;
}

export interface TrackTextProps {
  track: PlaylistTrack;
  isCurrent?: boolean;
  isMissing?: boolean;
}

export interface TrackAdderProps {
  notice: Notice;
  onAdd: (track: CatalogTrack) => void;
}

export interface AddTracksSheetProps extends TrackAdderProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface AddTrackRowProps {
  track: CatalogTrack;
  index: number;
  onAdd: (track: CatalogTrack) => void;
}

export interface PlaylistPickerProps {
  track: CatalogTrack;
  onAdded: (playlist: Playlist) => void;
}

export interface PlaylistPickerSheetProps extends Pick<PlaylistPickerProps, 'onAdded'> {
  track: CatalogTrack | null;
  onClose: () => void;
}

export interface PlaylistChoiceRowProps {
  playlist: Playlist;
  isDisabled: boolean;
  onPress: () => void;
}
