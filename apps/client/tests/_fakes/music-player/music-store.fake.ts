import type { MusicPlace, MusicStoreInterface, SavedMusic } from '@run-my-day/core/music-player';

export class MusicStoreFake implements MusicStoreInterface {
  saved: SavedMusic[];

  constructor(saved: SavedMusic[] = []) {
    this.saved = saved;
  }

  async readMusic(): Promise<SavedMusic[]> {
    return this.saved;
  }

  async saveTracks({ source, tracks }: Pick<SavedMusic, 'source' | 'tracks'>): Promise<void> {
    const nothingHeard = { seconds: 0, heardSeconds: 0, isPlayRecorded: false };
    this.saved = [{ source, tracks, index: 0, ...nothingHeard, heldByRun: null }];
  }

  async savePlace(place: MusicPlace): Promise<void> {
    this.saved = this.saved.map(music => ({ ...music, ...place }));
  }

  async removeMusic(): Promise<void> {
    this.saved = [];
  }
}
