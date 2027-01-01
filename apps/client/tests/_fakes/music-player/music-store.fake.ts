import type {
  MusicPlace,
  MusicStoreInterface,
  QueuedMusic,
  SavedMusic,
} from '@run-my-day/core/music-player';

export class MusicStoreFake implements MusicStoreInterface {
  saved: SavedMusic[];

  constructor(saved: SavedMusic[] = []) {
    this.saved = saved;
  }

  async readMusic(): Promise<SavedMusic[]> {
    return this.saved;
  }

  async saveTracks(music: QueuedMusic): Promise<void> {
    const nothingHeard = { seconds: 0, heardSeconds: 0, isPlayRecorded: false };
    const place = { index: 0, ...nothingHeard, heldByRun: null, isWanted: false };
    const others = this.saved.filter(({ layerKey }) => layerKey !== music.layerKey);
    this.saved = [...others, { ...music, ...place }];
  }

  async savePlace(place: MusicPlace): Promise<void> {
    this.saved = this.saved.map(music =>
      music.layerKey === place.layerKey ? { ...music, ...place } : music
    );
  }

  async removeMusic(layerKey: string | null): Promise<void> {
    this.saved = this.saved.filter(music => music.layerKey !== layerKey);
  }

  async clearMusic(): Promise<void> {
    this.saved = [];
  }
}
