import type { CatalogTrack } from '@run-my-day/core/music-library';
import { type PlaylistTrack, toPlaylistTrack } from '@run-my-day/core/playlist';
import {
  type FilePlays,
  type FilePlaysInterface,
  findFilePlays,
  type TrackPlayRecorderInterface,
} from '@run-my-day/core/track-play';

import { readEarlierDetails } from '../../music-library/earlier-details';
import { readTracks } from '../../music-library/catalog-tracks';
import { readTrackFiles } from '../../music-library/track-files';
import type { DeviceClientInput } from '../device-data.domain';

export class DeviceTrackPlayClient implements TrackPlayRecorderInterface, FilePlaysInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async recordPlay(track: PlaylistTrack): Promise<void> {
    const { deviceLoader, ids, clock } = this.device;
    const { store } = await deviceLoader.whenOpen();
    const id = ids.createId();
    const request = { id, playedAt: clock.now().toISOString(), track };
    const change = { type: 'recordPlay' as const, request };
    store.savePlay(request, { entry: { id, change }, itemId: id });
    deviceLoader.queueChange();
  }

  async readFilePlays(file: CatalogTrack): Promise<FilePlays> {
    const { database, store } = await this.device.deviceLoader.whenOpen();
    const details = toPlaylistTrack(file);
    return findFilePlays({
      file,
      entries: store.readPlaylists().flatMap(playlist => playlist.entries),
      savedFiles: readTrackFiles(database),
      tracks: readTracks(database),
      playedTracks: store.readPlayedTracks(),
      earlierDetails: readEarlierDetails(database, details),
    });
  }
}
