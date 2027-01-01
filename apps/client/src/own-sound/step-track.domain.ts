import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { PlayableLibraryInterface } from '@run-my-day/core/music-player';
import type { FolderAccessAnswer } from '@run-my-day/core/music-library-screen';
import type { StartSound } from '@run-my-day/core/task';

import type { MusicFilesInterface } from '../music-player/music-player.domain';

export type StepTrack = Extract<StartSound, { type: 'track' }>;

export interface TrackSoundStoreInterface {
  readTrackSound(track: StepTrack): Promise<ArrayBuffer | null>;
}

export interface StepTrackFilesInterface extends TrackSoundStoreInterface {
  findFiles(tracks: StepTrack[]): Promise<ReadonlyMap<string, CatalogTrack>>;
  requestAccess(folderIds: string[]): Promise<FolderAccessAnswer>;
}

export interface FoundTrackFiles {
  lookedUpIds: ReadonlySet<string>;
  files: ReadonlyMap<string, CatalogTrack>;
}

export interface StepTrackClientInput {
  musicCatalog: Pick<PlayableLibraryInterface, 'listPlayableTracks' | 'listTrackFiles'>;
  musicFolderAccess: MusicFilesInterface & {
    requestAccess(folderId: string): Promise<FolderAccessAnswer>;
  };
}
