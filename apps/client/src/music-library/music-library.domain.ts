import type { MusicFolder } from '@run-my-day/core/music-library';
import type { MusicLibraryScreenState, TagsRead } from '@run-my-day/core/music-library-screen';
import type { ComponentType, PropsWithChildren } from 'react';

import type { DeviceDataInterface } from '../device-data/device-data.domain';
import type { IconProps } from '../form/form.domain';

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
