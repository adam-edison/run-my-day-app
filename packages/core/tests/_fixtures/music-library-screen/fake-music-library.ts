import type {
  CatalogTrack,
  MusicFolder,
  MusicFolderProblem,
  MusicLibrarySummary,
  PickedMusicFolder,
  UnaddedFile,
} from '../../../src/music-library/music-library.domain';
import { toCatalogTracks } from '../../../src/music-library/music-library.helpers';
import type {
  FolderAccessAnswer,
  FolderScanResult,
  MusicCatalogInterface,
  MusicFolderAccessInterface,
  MusicFolderPick,
  MusicFolderSupport,
  OpenedMusicFolder,
  TagsRead,
} from '../../../src/music-library-screen/music-library-screen.domain';

export class MemoryMusicCatalog implements MusicCatalogInterface {
  folders: MusicFolder[];
  tracks: CatalogTrack[] = [];
  unaddedFiles: UnaddedFile[] = [];

  constructor(folderNames: string[] = []) {
    this.folders = folderNames.map(name => ({ id: name, name, problem: null }));
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    const { folders, tracks, unaddedFiles } = this;
    return { folders, trackCount: tracks.length, unaddedFiles };
  }

  async addFolder(folder: PickedMusicFolder): Promise<void> {
    this.folders = [...this.folders, { ...folder, problem: null }];
  }

  async removeFolder(folderId: string): Promise<void> {
    this.folders = this.folders.filter(folder => folder.id !== folderId);
    this.removeFiles(folderId);
  }

  async saveScan(results: FolderScanResult[], scannedAt: string): Promise<void> {
    results.forEach(result => this.saveFolder(result, scannedAt));
  }

  private saveFolder(result: FolderScanResult, scannedAt: string): void {
    const problem = result.type === 'read' ? null : result.problem;
    this.folders = this.folders.map(folder =>
      folder.id === result.folderId ? { ...folder, problem } : folder
    );

    if (result.type === 'read') {
      this.removeFiles(result.folderId);
      const tracks = toCatalogTracks(result.tracks, { addedAtByPath: new Map(), scannedAt });
      this.tracks.push(...tracks);
      this.unaddedFiles.push(...result.unaddedFiles);
    }
  }

  private removeFiles(folderId: string): void {
    this.tracks = this.tracks.filter(track => track.folderId !== folderId);
    this.unaddedFiles = this.unaddedFiles.filter(file => file.folderId !== folderId);
  }
}

export class FakeMusicFolderAccess implements MusicFolderAccessInterface {
  pickCount = 0;
  nextPick: MusicFolderPick = { type: 'canceled' };
  forgottenIds: string[] = [];
  accessAnswer: FolderAccessAnswer = 'allowed';
  askedIds: string[] = [];
  private readonly folders = new Map<string, OpenedMusicFolder>();

  setFolder(
    folderId: string,
    files: Record<string, TagsRead | Promise<TagsRead>>,
    access: MusicFolderProblem | 'open' = 'open'
  ): void {
    const entries = Object.entries(files).map(([path, read]) => ({
      path,
      readTags: async () => read,
    }));
    const opened = { files: entries, checkAccess: async () => access };
    this.folders.set(folderId, { type: 'opened', ...opened });
  }

  refuseFolder(folderId: string): void {
    this.folders.set(folderId, { type: 'notOpened', problem: 'noAccess' });
  }

  readSupport(): MusicFolderSupport {
    return 'supported';
  }

  async pickFolder(): Promise<MusicFolderPick> {
    this.pickCount += 1;
    return this.nextPick;
  }

  async forgetFolder(folderId: string): Promise<void> {
    this.forgottenIds.push(folderId);
  }

  async requestAccess(folderId: string): Promise<FolderAccessAnswer> {
    this.askedIds.push(folderId);
    return this.accessAnswer;
  }

  async openFolders(folderIds: string[]): Promise<OpenedMusicFolder[]> {
    return folderIds.map(
      folderId => this.folders.get(folderId) ?? { type: 'notOpened', problem: 'notFound' }
    );
  }
}

export function holdTagsRead() {
  const finishers: ((read: TagsRead) => void)[] = [];
  const heldRead = new Promise<TagsRead>(resolve => {
    finishers.push(resolve);
  });
  return {
    heldRead,
    finishRead(read: TagsRead): void {
      finishers.forEach(finish => finish(read));
    },
  };
}
