import type { Playlist } from '@run-my-day/core/playlist';

import { PlaylistApiFake } from './playlist-api.fake';

export class FailingPlaylistListApiFake extends PlaylistApiFake {
  private hasFailed = false;

  override async listPlaylists(): Promise<Playlist[]> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw new Error('The server cannot be reached');
    }

    return super.listPlaylists();
  }
}
