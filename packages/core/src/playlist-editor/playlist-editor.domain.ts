import type { EditorDrafts, EditorPhase, EntryListEvent } from '../editor/editor.domain';
import type { ListDraft } from '../editor/list-draft.domain';
import type {
  Playlist,
  PlaylistApiInterface,
  PlaylistOrder,
  PlaylistRejection,
  PlaylistTrack,
} from '../playlist/playlist.domain';
import type { SaveStatus, SaveTiming } from '../task-editor/task-editor.domain';

export interface PlaylistEntryDraft {
  key: string;
  track: PlaylistTrack;
}

export interface PlaylistDraft extends ListDraft<PlaylistEntryDraft> {
  order: PlaylistOrder;
}

export interface KeptPlaylistDraft {
  saved: PlaylistDraft;
  draft: PlaylistDraft;
}

export type PlaylistEditorApiInterface = Omit<
  PlaylistApiInterface,
  'listPlaylists' | 'createPlaylist'
>;

export type PlaylistArchiveChange = 'archive' | 'restore';

export type PlaylistEditorPhase = Exclude<EditorPhase, 'confirmingArchive'>;

export interface PlaylistEditorContext extends EditorDrafts<PlaylistDraft> {
  playlistId: string;
  heldPlaylist: Playlist | null;
  nameError: string | null;
  isArchived: boolean;
  rejection: PlaylistRejection | null;
  unconfirmedChange: PlaylistArchiveChange | null;
  finishedChange: PlaylistArchiveChange | null;
  selectedKeys: string[];
  retryCount: number;
  isLeaving: boolean;
}

export type PlaylistEditorEvent =
  | { type: 'retried' }
  | { type: 'loaded'; playlist: Playlist }
  | { type: 'loadRefused'; rejection: PlaylistRejection }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'itemRefreshed'; playlist: Playlist }
  | { type: 'refreshFailed' }
  | { type: 'nameChanged'; name: string }
  | { type: 'orderChosen'; order: PlaylistOrder }
  | { type: 'trackAdded'; key: string; track: PlaylistTrack }
  | ({ type: 'draftRestored' } & KeptPlaylistDraft)
  | { type: 'draftChanged'; draft: PlaylistDraft; timing: SaveTiming }
  | EntryListEvent
  | { type: 'saved'; playlist: Playlist }
  | { type: 'saveRefused'; rejection: PlaylistRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'leaveRequested' }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'archiveRequested' }
  | { type: 'restoreRequested' }
  | { type: 'archiveSaved'; change: PlaylistArchiveChange }
  | { type: 'archiveRefused'; rejection: PlaylistRejection }
  | { type: 'archiveUnconfirmed'; change: PlaylistArchiveChange };

export interface PlaylistEditorMachineTypes {
  context: PlaylistEditorContext;
  events: PlaylistEditorEvent;
}

export interface PlaylistEditorPieceInput {
  context: PlaylistEditorContext;
  event: PlaylistEditorEvent;
}

export interface PlaylistEditorState
  extends
    PlaylistDraft,
    Pick<
      PlaylistEditorContext,
      | 'nameError'
      | 'isArchived'
      | 'rejection'
      | 'unconfirmedChange'
      | 'finishedChange'
      | 'selectedKeys'
    > {
  phase: PlaylistEditorPhase;
  saveStatus: SaveStatus;
  isSelecting: boolean;
  isLeaveBlocked: boolean;
}
