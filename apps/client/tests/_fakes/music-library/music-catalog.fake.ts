import type {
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

export class MusicCatalogFake implements MusicCatalogInterface {
  private summary: MusicLibrarySummary;

  constructor(folders: MusicFolder[] = [], unaddedFiles: UnaddedFile[] = []) {
    this.summary = { folders, trackCount: 0, unaddedFiles };
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    return this.summary;
  }

  async addFolder(folder: PickedMusicFolder): Promise<void> {
    const folders = [...this.summary.folders, { ...folder, problem: null }];
    this.summary = { ...this.summary, folders };
  }

  async removeFolder(folderId: string): Promise<void> {
    const folders = this.summary.folders.filter(({ id }) => id !== folderId);
    this.summary = { ...this.summary, folders };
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
