import type {
  MusicPlace,
  MusicStoreInterface,
  QueuedTrack,
  SavedMusic,
} from '@run-my-day/core/music-player';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceDataInterface } from '../../device-data/device-data.domain';
import type { MusicStoreClientInput } from '../music-player.domain';
import { musicPlace, queuedMusic } from '../music-player.schema';

const ROWS_PER_PAGE = 500;

export class MusicStoreClient implements MusicStoreInterface {
  private readonly deviceData: DeviceDataInterface;

  constructor({ deviceData }: MusicStoreClientInput) {
    this.deviceData = deviceData;
  }

  async readMusic(): Promise<SavedMusic[]> {
    const { database } = await this.deviceData.whenOpen();
    const places = database.select().from(musicPlace).all();
    const tracks = places.length === 0 ? [] : readTracks(database);
    return places.map(({ id: _id, trackIndex, ...place }) => ({
      ...place,
      index: trackIndex,
      tracks,
    }));
  }

  async saveTracks({ source, tracks }: Pick<SavedMusic, 'source' | 'tracks'>): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const place = { id: 1, source, trackIndex: 0, seconds: 0 };
    database.transaction(transaction => {
      transaction.delete(musicPlace).run();
      transaction.delete(queuedMusic).run();

      for (let start = 0; start < tracks.length; start += ROWS_PER_PAGE) {
        const page = tracks.slice(start, start + ROWS_PER_PAGE);
        const rows = page.map((queued, offset) => ({ position: start + offset, queued }));
        transaction.insert(queuedMusic).values(rows).run();
      }

      transaction.insert(musicPlace).values(place).run();
    });
  }

  async savePlace({ index, ...place }: MusicPlace): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database
      .update(musicPlace)
      .set({ trackIndex: index, ...place })
      .run();
  }

  async removeMusic(): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      transaction.delete(musicPlace).run();
      transaction.delete(queuedMusic).run();
    });
  }
}

function readTracks(database: DeviceDatabase): QueuedTrack[] {
  const tracks: QueuedTrack[] = [];
  const byPosition = asc(queuedMusic.position);
  let page: { queued: QueuedTrack }[];

  do {
    page = database
      .select({ queued: queuedMusic.queued })
      .from(queuedMusic)
      .orderBy(byPosition)
      .limit(ROWS_PER_PAGE)
      .offset(tracks.length)
      .all();
    tracks.push(...page.map(({ queued }) => toQueuedFields(queued)));
  } while (page.length === ROWS_PER_PAGE);

  return tracks;
}

function toQueuedFields(queued: QueuedTrack): QueuedTrack {
  return { ...queued, playlistTrack: queued.playlistTrack ?? null };
}
