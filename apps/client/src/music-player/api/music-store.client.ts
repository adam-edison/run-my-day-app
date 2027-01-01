import type {
  MusicPlace,
  MusicStoreInterface,
  QueuedMusic,
  QueuedTrack,
  SavedMusic,
} from '@run-my-day/core/music-player';
import { asc, eq } from 'drizzle-orm';

import type {
  DeviceDatabase,
  DeviceDataInterface,
  DeviceTransaction,
} from '../../device-data/device-data.domain';
import type { MusicStoreClientInput } from '../music-player.domain';
import { musicPlace, queuedMusic } from '../music-player.schema';

const ROWS_PER_PAGE = 500;

const OWN_MUSIC_KEY = '';

export class MusicStoreClient implements MusicStoreInterface {
  private readonly deviceData: DeviceDataInterface;

  constructor({ deviceData }: MusicStoreClientInput) {
    this.deviceData = deviceData;
  }

  async readMusic(): Promise<SavedMusic[]> {
    const { database } = await this.deviceData.whenOpen();
    const places = database.select().from(musicPlace).all();
    return places.map(({ layerKey, trackIndex, ...place }) => ({
      ...place,
      layerKey: layerKey === OWN_MUSIC_KEY ? null : layerKey,
      index: trackIndex,
      tracks: readTracks(database, layerKey),
    }));
  }

  async saveTracks({ layerKey, source, tracks }: QueuedMusic): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const key = layerKey ?? OWN_MUSIC_KEY;
    const place = { layerKey: key, source, trackIndex: 0, seconds: 0 };
    database.transaction(transaction => {
      deleteMusic(transaction, key);

      for (let start = 0; start < tracks.length; start += ROWS_PER_PAGE) {
        const page = tracks.slice(start, start + ROWS_PER_PAGE);
        const rows = page.map((queued, offset) => ({
          layerKey: key,
          position: start + offset,
          queued,
        }));
        transaction.insert(queuedMusic).values(rows).run();
      }

      transaction.insert(musicPlace).values(place).run();
    });
  }

  async savePlace({ layerKey, index, ...place }: MusicPlace): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const isPlaceOfLayer = eq(musicPlace.layerKey, layerKey ?? OWN_MUSIC_KEY);
    database
      .update(musicPlace)
      .set({ trackIndex: index, ...place })
      .where(isPlaceOfLayer)
      .run();
  }

  async removeMusic(layerKey: string | null): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => deleteMusic(transaction, layerKey ?? OWN_MUSIC_KEY));
  }

  async clearMusic(): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      transaction.delete(musicPlace).run();
      transaction.delete(queuedMusic).run();
    });
  }
}

function deleteMusic(transaction: DeviceTransaction, layerKey: string): void {
  const isPlaceOfLayer = eq(musicPlace.layerKey, layerKey);
  const isTrackOfLayer = eq(queuedMusic.layerKey, layerKey);
  transaction.delete(musicPlace).where(isPlaceOfLayer).run();
  transaction.delete(queuedMusic).where(isTrackOfLayer).run();
}

function readTracks(database: DeviceDatabase, layerKey: string): QueuedTrack[] {
  const isTrackOfLayer = eq(queuedMusic.layerKey, layerKey);
  const tracks: QueuedTrack[] = [];
  const byPosition = asc(queuedMusic.position);
  let page: { queued: QueuedTrack }[];

  do {
    page = database
      .select({ queued: queuedMusic.queued })
      .from(queuedMusic)
      .where(isTrackOfLayer)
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
