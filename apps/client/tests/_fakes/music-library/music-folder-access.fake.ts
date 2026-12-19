import type { ReadFileTags } from '@run-my-day/core/music-library';
import type {
  MusicFolderAccessInterface,
  MusicFolderPick,
  OpenedMusicFolder,
} from '@run-my-day/core/music-library-screen';

export class MusicFolderAccessFake implements MusicFolderAccessInterface {
  private readonly picks: MusicFolderPick[];
  private readonly filesByFolder: Record<string, Record<string, ReadFileTags>>;

  constructor(
    picks: MusicFolderPick[],
    filesByFolder: Record<string, Record<string, ReadFileTags>> = {}
  ) {
    this.picks = picks;
    this.filesByFolder = filesByFolder;
  }

  async pickFolder(): Promise<MusicFolderPick> {
    return this.picks.shift() ?? { type: 'canceled' };
  }

  async forgetFolder(): Promise<void> {}

  async openFolder(folderId: string): Promise<OpenedMusicFolder> {
    const files = this.filesByFolder[folderId];

    if (files === undefined) {
      return { type: 'missing' };
    }

    const entries = Object.entries(files).map(([path, tags]) => ({
      path,
      readTags: async () => tags,
    }));
    return { type: 'opened', files: entries };
  }
}
