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
    this.saved = [{ source, tracks, index: 0, seconds: 0, isHeldByRun: false }];
  }

  async savePlace(place: MusicPlace): Promise<void> {
    this.saved = this.saved.map(music => ({ ...music, ...place }));
  }

  async removeMusic(): Promise<void> {
    this.saved = [];
  }
}
