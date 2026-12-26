import type {
  FolderAccessAnswer,
  MusicFolderAccessInterface,
  MusicFolderPick,
  MusicFolderSupport,
  OpenedMusicFolder,
} from '@run-my-day/core/music-library-screen';

export class MusicFolderAccessClient implements MusicFolderAccessInterface {
  readSupport(): MusicFolderSupport {
    return 'unsupported';
  }

  async pickFolder(): Promise<MusicFolderPick> {
    return { type: 'canceled' };
  }

  async forgetFolder(): Promise<void> {}

  async requestAccess(): Promise<FolderAccessAnswer> {
    return 'refused';
  }

  async openFolders(folderIds: string[]): Promise<OpenedMusicFolder[]> {
    return folderIds.map(() => ({ type: 'notOpened', problem: 'notFound' }));
  }
}
