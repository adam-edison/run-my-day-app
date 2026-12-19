import type {
  CatalogTrack,
  MusicFolder,
  MusicLibrarySummary,
  ReadFileTags,
} from '../../../src/music-library/music-library.domain';
import type {
  MusicCatalogInterface,
  MusicFolderAccessInterface,
  MusicFolderPick,
  OpenedMusicFolder,
} from '../../../src/music-library-screen/music-library-screen.domain';

export class MemoryMusicCatalog implements MusicCatalogInterface {
  folders: MusicFolder[] = [];
  tracks: CatalogTrack[] = [];

  async readSummary(): Promise<MusicLibrarySummary> {
    return { folders: [...this.folders], trackCount: this.tracks.length };
  }

  async addFolder(folder: MusicFolder): Promise<void> {
    this.folders.push(folder);
  }

  async removeFolder(folderId: string): Promise<void> {
    this.folders = this.folders.filter(folder => folder.id !== folderId);
    this.tracks = this.tracks.filter(track => track.folderId !== folderId);
  }

  async replaceFolderTracks(folderId: string, tracks: CatalogTrack[]): Promise<void> {
    this.tracks = [...this.tracks.filter(track => track.folderId !== folderId), ...tracks];
  }
}

type FakeFile = { path: string; tags: ReadFileTags | 'unreadable' };

export class FakeMusicFolderAccess implements MusicFolderAccessInterface {
  pickCount = 0;
  nextPick: MusicFolderPick = { type: 'canceled' };
  forgottenIds: string[] = [];
  private readonly folders = new Map<string, FakeFile[] | 'refused'>();

  setFolder(folderId: string, files: FakeFile[] | 'refused'): void {
    this.folders.set(folderId, files);
  }

  deleteFolder(folderId: string): void {
    this.folders.delete(folderId);
  }

  async pickFolder(): Promise<MusicFolderPick> {
    this.pickCount += 1;
    return this.nextPick;
  }

  async forgetFolder(folderId: string): Promise<void> {
    this.forgottenIds.push(folderId);
  }

  async openFolder(folderId: string): Promise<OpenedMusicFolder> {
    const files = this.folders.get(folderId);

    if (files === undefined) {
      return { type: 'missing' };
    }

    if (files === 'refused') {
      return { type: 'refused' };
    }

    return { type: 'opened', files: files.map(toFileEntry) };
  }
}

function toFileEntry({ path, tags }: FakeFile) {
  return {
    path,
    readTags: async (): Promise<ReadFileTags> => {
      if (tags === 'unreadable') {
        throw new Error('The file ended before its tags');
      }

      return tags;
    },
  };
}
