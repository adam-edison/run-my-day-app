import type { ChangedTrackListInterface } from '@run-my-day/core/changed-tracks-screen';
import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
import type {
  CatalogTrack,
  MusicFolder,
  MusicLibrarySummary,
  PickedMusicFolder,
  UnaddedFile,
} from '@run-my-day/core/music-library';
import type {
  FileScanResult,
  FolderScanResult,
  MusicCatalogInterface,
  SavedFile,
} from '@run-my-day/core/music-library-screen';
import type { MusicFile, PlayableLibraryInterface } from '@run-my-day/core/music-player';
import type { ChangedTrack, TrackFile } from '@run-my-day/core/track-file';

export class MusicCatalogFake
  implements
    MusicCatalogInterface,
    TrackCatalogInterface,
    ChangedTrackListInterface,
    PlayableLibraryInterface
{
  private summary: MusicLibrarySummary;
  private tracks: CatalogTrack[];

  constructor(
    folders: MusicFolder[] = [],
    unaddedFiles: UnaddedFile[] = [],
    tracks: CatalogTrack[] = []
  ) {
    this.summary = { folders, trackCount: tracks.length, unaddedFiles };
    this.tracks = tracks;
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    return this.summary;
  }

  async listTracks(): Promise<CatalogTrack[]> {
    return this.tracks;
  }

  async listPlayableTracks(): Promise<CatalogTrack[]> {
    return this.tracks.filter(track => !track.isMissing);
  }

  async listTrackFiles(): Promise<TrackFile[]> {
    return [];
  }

  async listChangedTracks(): Promise<ChangedTrack[]> {
    return [];
  }

  async addFolder(folder: PickedMusicFolder): Promise<void> {
    const folders = [...this.summary.folders, { ...folder, problem: null }];
    this.summary = { ...this.summary, folders };
  }

  async removeFolder(folderId: string): Promise<void> {
    const folders = this.summary.folders.filter(({ id }) => id !== folderId);
    this.summary = { ...this.summary, folders };
    this.tracks = this.tracks.filter(track => track.folderId !== folderId);
  }

  async startFolderScan(): Promise<void> {
    return;
  }

  async readSavedFiles(): Promise<SavedFile[]> {
    return [];
  }

  async saveFile({ scannedFile }: FileScanResult, scannedAt: string): Promise<void> {
    const { path } = scannedFile.type === 'track' ? scannedFile.track : scannedFile.file;
    this.removeFiles(savedPath => savedPath === path);

    if (scannedFile.type === 'track') {
      this.tracks = [
        ...this.tracks,
        { ...scannedFile.track, addedAt: scannedAt, isMissing: false },
      ];
      this.summary = { ...this.summary, trackCount: this.tracks.length };
    } else {
      const unaddedFiles = [...this.summary.unaddedFiles, scannedFile.file];
      this.summary = { ...this.summary, unaddedFiles };
    }
  }

  async finishScan(results: FolderScanResult[]): Promise<void> {
    const problems = new Map(
      results.map(result => [result.folderId, result.type === 'read' ? null : result.problem])
    );
    const folders = this.summary.folders.map(folder => ({
      ...folder,
      problem: problems.get(folder.id) ?? null,
    }));
    this.summary = { ...this.summary, folders };
  }

  async matchPlaylistTracks(): Promise<void> {
    return;
  }

  async forgetFile({ path }: MusicFile): Promise<void> {
    this.tracks = this.tracks.map(track =>
      track.path === path ? { ...track, isMissing: true } : track
    );
  }

  async restoreFile({ path }: MusicFile): Promise<void> {
    this.tracks = this.tracks.map(track =>
      track.path === path ? { ...track, isMissing: false } : track
    );
  }

  async clearTracks(): Promise<void> {
    this.removeFiles(() => true);
  }

  private removeFiles(isRemoved: (path: string) => boolean): void {
    const unaddedFiles = this.summary.unaddedFiles.filter(({ path }) => !isRemoved(path));
    this.tracks = this.tracks.filter(({ path }) => !isRemoved(path));
    this.summary = { ...this.summary, unaddedFiles, trackCount: this.tracks.length };
  }
}
