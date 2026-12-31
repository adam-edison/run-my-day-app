import type { PlaylistEntryDraft } from '@run-my-day/core/playlist-editor';
import type {
  LibraryList,
  LibraryTrack,
  TrackDay,
  TrackDetailProperty,
  TrackPage,
  TrackProperty,
  TrackQueryProperty,
  TrackSortProperty,
  TracksPerPage,
} from '@run-my-day/core/library-screen';
import type { MusicFolder } from '@run-my-day/core/music-library';
import type { MusicLibraryScreenState, TagsRead } from '@run-my-day/core/music-library-screen';
import type { ChangedTrack } from '@run-my-day/core/track-file';
import type { ComponentType, PropsWithChildren } from 'react';

import type { LibraryPlayer } from '../music-player/music-player.domain';
import type { DeviceDataInterface } from '../device-data/device-data.domain';
import type { IconProps } from '../form/form.domain';
import type {
  QueryLineProps,
  QueryMenuProps,
  QuerySheetsProps,
} from '../list-query/list-query.domain';
import type { catalogTracks, scannedFiles, unaddedFiles } from './music-library.schema';

export type OpenScan = 'started' | 'finished';

export interface FolderScanState {
  openFolderIds: string[];
  startedFolderIds: string[];
}

export interface FilePlace {
  folderId: string;
  path: string;
}

export type FileTable = typeof catalogTracks | typeof unaddedFiles | typeof scannedFiles;

export interface MusicCatalogClientInput {
  deviceData: DeviceDataInterface;
}

export interface MusicTagsInterface {
  readTags(file: Blob): Promise<TagsRead>;
}

export interface FolderHandle extends FileSystemDirectoryHandle {
  requestPermission(options: { mode: 'read' }): Promise<PermissionState>;
}

export interface FolderPickerWindow {
  showDirectoryPicker?: (options: { mode: 'read'; startIn: 'music' }) => Promise<FolderHandle>;
}

export interface FolderHandleStoreInterface {
  read(folderId: string): Promise<FolderHandle | null>;
  save(folderId: string, handle: FolderHandle): Promise<void>;
  remove(folderId: string): Promise<void>;
}

export interface MusicFolderAccessClientInput {
  tags?: MusicTagsInterface;
  handles?: FolderHandleStoreInterface;
}

export type FolderAccess =
  { type: 'allowed'; handle: FolderHandle } | { type: 'refused' } | { type: 'notFound' };

export type FolderOverlap = 'same' | 'inside' | 'contains' | 'none';

export type MusicLibraryProviderProps = PropsWithChildren<{ isShown: boolean }>;

export interface MusicLibraryButtonProps {
  title: string;
  label?: string;
  icon?: ComponentType<IconProps>;
  iconSize?: number;
  variant: 'primary' | 'secondary' | 'plain';
  isSmall?: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export interface MusicFolderListProps {
  state: MusicLibraryScreenState;
  addFolder: () => void;
  removeFolder: (folderId: string) => void;
  scan: () => void;
  stopScan: () => void;
}

export interface ClearLibraryDialogProps {
  trackCount: number;
  isOpen: boolean;
  onClear: () => void;
  onClose: () => void;
}

export interface MusicFolderRowProps {
  folder: MusicFolder;
  isDisabled: boolean;
  onRemove: () => void;
}

export interface ChangedTrackRowProps {
  track: ChangedTrack;
  index: number;
}

export interface TracksPerPageInterface {
  read(): TracksPerPage;
  save(choice: TracksPerPage): void;
}

export interface TracksPerPageState {
  tracksPerPage: TracksPerPage;
  chooseTracksPerPage: (choice: TracksPerPage) => void;
}

export type LibraryView = 'loading' | 'loadFailed' | 'empty' | 'noMatch' | 'tracks';

type LibraryQueryProps = Pick<
  QuerySheetsProps<TrackProperty, TrackSortProperty>,
  'filterBuilderProps' | 'sortListProps'
>;

export interface LibraryQuery extends LibraryQueryProps {
  search: string;
  conditionCount: number;
  onSearch: (text: string) => void;
  onClear: () => void;
}

export interface LibraryLineProps extends Omit<QueryMenuProps, 'renderOtherItems'> {
  list: LibraryList;
  count: number;
  foundText: string;
  search: string;
  onSearch: (text: string) => void;
  onChooseList: (list: LibraryList) => void;
}

export interface LibraryTrackListProps {
  library: LibraryTracksView;
  counts: Omit<QueryLineProps, 'sortText' | 'children'>;
  onClear: () => void;
}

interface LibraryTracksView {
  view: LibraryView;
  player: LibraryPlayer;
  page: TrackPage;
  scrollResetKey: string;
  foundCount: number;
  queryProperties: TrackQueryProperty[];
  trackDay: TrackDay;
  retry: () => void;
  choosePage: (pageNumber: number) => void;
}

export interface LibraryTabsProps {
  list: LibraryList;
  count: number;
  onChoose: (list: LibraryList) => void;
}

export interface MusicFoldersItemProps {
  closeMenu: () => void;
}

export interface LibraryMessageProps {
  view: Exclude<LibraryView, 'tracks'>;
  onRetry: () => void;
}

export interface TrackPagerProps {
  page: TrackPage;
  foundCount: number;
  onChoosePage: (pageNumber: number) => void;
}

export interface TrackRowProps {
  track: LibraryTrack;
  index: number;
  queryText: string;
  player: LibraryPlayer;
  onOpen: (track: LibraryTrack) => void;
  onPickPlaylist: (track: LibraryTrack) => void;
}

export interface TrackRowTextProps extends Pick<TrackRowProps, 'track' | 'queryText'> {
  isCurrent: boolean;
}

export interface TrackDetail {
  property: TrackDetailProperty;
  label: string;
}

export interface TrackDetailValue {
  label: string;
  text: string;
}

export interface TrackDetailLineProps {
  values: TrackDetailValue[];
}

export interface TrackPlaysLineProps {
  track: LibraryTrack;
  day: TrackDay;
}

export interface ShownEntry extends PlaylistEntryDraft {
  isMissing: boolean;
}

export interface TrackDetailsDialogProps {
  track: LibraryTrack | null;
  day: TrackDay;
  onClose: () => void;
}
