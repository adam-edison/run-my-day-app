import type {
  MusicFolderAccessInterface,
  MusicFolderPick,
  OpenedMusicFolder,
} from '@run-my-day/core/music-library-screen';

export class MusicFolderAccessClient implements MusicFolderAccessInterface {
  async pickFolder(): Promise<MusicFolderPick> {
    return { type: 'canceled' };
  }

  async forgetFolder(): Promise<void> {}

  async openFolder(): Promise<OpenedMusicFolder> {
    return { type: 'missing' };
  }
}
