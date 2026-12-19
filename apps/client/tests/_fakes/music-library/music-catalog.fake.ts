import type {
  CatalogTrack,
  MusicFolder,
  MusicLibrarySummary,
} from '@run-my-day/core/music-library';
import type { MusicCatalogInterface } from '@run-my-day/core/music-library-screen';

export class MusicCatalogFake implements MusicCatalogInterface {
  private folders: MusicFolder[];
  private tracks: CatalogTrack[] = [];

  constructor(folders: MusicFolder[] = []) {
    this.folders = folders;
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    return { folders: this.folders, trackCount: this.tracks.length };
  }

  async addFolder(folder: MusicFolder): Promise<void> {
    this.folders = [...this.folders, folder];
  }

  async removeFolder(folderId: string): Promise<void> {
    this.folders = this.folders.filter(({ id }) => id !== folderId);
    this.tracks = this.tracks.filter(track => track.folderId !== folderId);
  }

  async replaceFolderTracks(folderId: string, tracks: CatalogTrack[]): Promise<void> {
    const otherTracks = this.tracks.filter(track => track.folderId !== folderId);
    this.tracks = [...otherTracks, ...tracks];
  }
}
