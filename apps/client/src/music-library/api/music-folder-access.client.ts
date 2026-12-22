import type {
  MusicFolderAccessInterface,
  MusicFolderPick,
  OpenedMusicFolder,
} from '@run-my-day/core/music-library-screen';

export class MusicFolderAccessClient implements MusicFolderAccessInterface {
  isSupported(): boolean {
    return false;
  }

  async pickFolder(): Promise<MusicFolderPick> {
    return { type: 'canceled' };
  }

  async forgetFolder(): Promise<void> {}

  async openFolders(folderIds: string[]): Promise<OpenedMusicFolder[]> {
    return folderIds.map(() => ({ type: 'notOpened', problem: 'notFound' }));
  }
}
