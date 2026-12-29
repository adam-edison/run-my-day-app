import type { ChangedTrackListInterface } from '@run-my-day/core/changed-tracks-screen';
import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
import type {
  CatalogTrack,
  MusicFolder,
  MusicFolderProblem,
  MusicLibrarySummary,
  PickedMusicFolder,
  UnaddedFile,
} from '@run-my-day/core/music-library';
import type {
  FolderScanResult,
  MusicCatalogInterface,
} from '@run-my-day/core/music-library-screen';
import type { PlayedCatalogInterface } from '@run-my-day/core/music-player';
import type { ChangedTrack, TrackFile } from '@run-my-day/core/track-file';

export class MusicCatalogFake
  implements
    MusicCatalogInterface,
    TrackCatalogInterface,
    ChangedTrackListInterface,
    PlayedCatalogInterface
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

  async saveScan(results: FolderScanResult[]): Promise<void> {
    const problems = new Map<string, MusicFolderProblem>();
    const unaddedFiles: UnaddedFile[] = [];
    let trackCount = 0;

    for (const result of results) {
      if (result.type === 'read') {
        trackCount += result.tracks.length;
        unaddedFiles.push(...result.unaddedFiles);
      } else {
        problems.set(result.folderId, result.problem);
      }
    }

    const folders = this.summary.folders.map(folder => ({
      ...folder,
      problem: problems.get(folder.id) ?? null,
    }));
    this.summary = { folders, trackCount, unaddedFiles };
  }
}
