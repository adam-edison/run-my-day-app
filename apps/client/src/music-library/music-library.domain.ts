import type {
  LibraryTrack,
  TrackPage,
  TrackProperty,
  TrackSortProperty,
  TracksPerPage,
} from '@run-my-day/core/library-screen';
import type { MusicFolder } from '@run-my-day/core/music-library';
import type { MusicLibraryScreenState, TagsRead } from '@run-my-day/core/music-library-screen';
import type { ComponentType, PropsWithChildren } from 'react';

import type { DeviceDataInterface } from '../device-data/device-data.domain';
import type { IconProps } from '../form/form.domain';
import type { ListToolsProps } from '../list-query/list-query.domain';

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

export interface FolderFile {
  path: string;
  handle: FileSystemFileHandle;
}

export type MusicLibraryProviderProps = PropsWithChildren<{ isShown: boolean }>;

export interface MusicLibraryButtonProps {
  title: string;
  label?: string;
  icon?: ComponentType<IconProps>;
  variant: 'primary' | 'secondary' | 'plain';
  isDisabled: boolean;
  isBusy?: boolean;
  onPress: () => void;
}

export interface MusicFolderListProps {
  state: MusicLibraryScreenState;
  addFolder: () => void;
  removeFolder: (folderId: string) => void;
  scan: () => void;
}

export interface MusicFolderRowProps {
  folder: MusicFolder;
  isDisabled: boolean;
  onRemove: () => void;
}

export interface TracksPerPageInterface {
  read(): TracksPerPage;
  save(choice: TracksPerPage): void;
}

export interface TracksPerPageState {
  tracksPerPage: TracksPerPage;
  chooseTracksPerPage: (choice: TracksPerPage) => void;
}

export interface TracksPerPageMenuProps {
  unit?: string;
}

export type LibraryView = 'loading' | 'loadFailed' | 'empty' | 'noMatch' | 'tracks';

export type LibraryToolsProps = ListToolsProps<TrackProperty, TrackSortProperty>;

export interface LibraryHeaderProps {
  view: LibraryView;
  countText: string;
  toolsProps: LibraryToolsProps;
}

export interface LibraryFooterProps {
  view: LibraryView;
  page: TrackPage;
  foundCount: number;
  onChoosePage: (pageNumber: number) => void;
  onRetry: () => void;
}

export type TrackPagerProps = Omit<LibraryFooterProps, 'view' | 'onRetry'>;

export interface TrackRowProps {
  track: LibraryTrack;
}
