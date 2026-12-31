import type {
  FolderAccessAnswer,
  FolderListing,
  MusicFolderAccessInterface,
  MusicFolderPick,
  MusicFolderSupport,
  OpenedMusicFolder,
  TagsRead,
} from '@run-my-day/core/music-library-screen';

type FakeFiles = Record<string, TagsRead | Promise<TagsRead>>;

export class MusicFolderAccessFake implements MusicFolderAccessInterface {
  private readonly picks: MusicFolderPick[];
  private readonly filesByFolder: Record<string, FakeFiles | 'refused'>;

  constructor(
    picks: MusicFolderPick[] = [],
    filesByFolder: Record<string, FakeFiles | 'refused'> = {}
  ) {
    this.picks = picks;
    this.filesByFolder = filesByFolder;
  }

  readSupport(): MusicFolderSupport {
    return 'supported';
  }

  async pickFolder(): Promise<MusicFolderPick> {
    return this.picks.shift() ?? { type: 'canceled' };
  }

  async forgetFolder(): Promise<void> {}

  async requestAccess(folderId: string): Promise<FolderAccessAnswer> {
    return this.filesByFolder[folderId] === 'refused' ? 'refused' : 'allowed';
  }

  async openFolders(folderIds: string[], listing: FolderListing): Promise<OpenedMusicFolder[]> {
    const { length } = folderIds;
    listing.reportFolders({ checkedCount: length, foundCount: length });
    return folderIds.map(folderId => toOpenedFolder(this.filesByFolder[folderId]));
  }
}

const version = { size: 100, modifiedAt: 1 };

function toOpenedFolder(files: FakeFiles | 'refused' | undefined): OpenedMusicFolder {
  if (files === undefined || files === 'refused') {
    return { type: 'notOpened', problem: files === undefined ? 'notFound' : 'noAccess' };
  }

  const entries = Object.entries(files).map(([path, read]) => ({
    path,
    open: async () => ({ type: 'opened' as const, version, readTags: async () => read }),
  }));
  return { type: 'opened', files: entries, checkAccess: async () => 'open' };
}
